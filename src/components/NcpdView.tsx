import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { CatalogueItem, NcpdScanItem, NcpdScansData, NcpdScanType, UserEntry } from '../types';
import { CheckIcon, CloseIcon } from './Icons';
import { TriFilterButton, matchesTriFilter, type TriFilterState } from './TriFilterButton';
import { usePersistedState } from '../utils/usePersistedState';
import { useSmoothMapViewport } from '../utils/useSmoothMapViewport';
import ncpdBadgeUrl from '../assets/ncpd-badge.png';

interface NcpdViewProps {
  ncpdData: NcpdScansData;
  itemsById: Record<string, CatalogueItem>;
  entries: Record<string, UserEntry>;
  searchQuery: string;
  onToggleDone: (id: string) => void;
  onSaveNote: (id: string, note: string) => void;
  onUpdateScan: (
    scanId: string,
    patch: { x?: number; y?: number; xSat?: number; ySat?: number }
  ) => Promise<void>;
  onOpenCatalogueItem: (itemId: string) => void;
}

const EMPTY_ENTRY: UserEntry = { collected: false, note: '', picture: '' };

const DISTRICTS = [
  'Watson',
  'Westbrook',
  'City Center',
  'Heywood',
  'Santo Domingo',
  'Pacifica',
  'Dogtown',
  'Badlands'
];

const DISTRICT_LABELS = [
  { name: 'WATSON', sub: false, x: 20, y: 15 },
  { name: 'Northside', sub: true, x: 22, y: 11 },
  { name: 'Little China', sub: true, x: 18, y: 22 },
  { name: 'Kabuki', sub: true, x: 25, y: 20 },
  { name: 'WESTBROOK', sub: false, x: 35, y: 29 },
  { name: 'Japantown', sub: true, x: 31, y: 31 },
  { name: 'North Oak', sub: true, x: 40, y: 25 },
  { name: 'Charter Hill', sub: true, x: 37, y: 37 },
  { name: 'CITY CENTER', sub: false, x: 20, y: 38 },
  { name: 'Downtown', sub: true, x: 16, y: 36 },
  { name: 'Corpo Plaza', sub: true, x: 22, y: 40 },
  { name: 'HEYWOOD', sub: false, x: 21, y: 48 },
  { name: 'Wellsprings', sub: true, x: 13, y: 48 },
  { name: 'The Glen', sub: true, x: 20, y: 50 },
  { name: 'Vista del Rey', sub: true, x: 27, y: 44 },
  { name: 'SANTO DOMINGO', sub: false, x: 38, y: 51 },
  { name: 'Arroyo', sub: true, x: 33, y: 48 },
  { name: 'Rancho Coronado', sub: true, x: 42, y: 55 },
  { name: 'PACIFICA', sub: false, x: 10, y: 63 },
  { name: 'DOGTOWN', sub: false, x: 20, y: 61 },
  { name: 'BADLANDS', sub: false, x: 69, y: 46 },
  { name: 'Rocky Ridge', sub: true, x: 69, y: 37 },
  { name: 'Biotechnica Flats', sub: true, x: 14, y: 74 }
];

const DISTRICT_FOCUS: Record<string, { x: number; y: number; zoom: number }> = {
  Watson: { x: 22, y: 20, zoom: 2.5 },
  Westbrook: { x: 33, y: 31, zoom: 2.5 },
  'City Center': { x: 20, y: 38, zoom: 3.0 },
  Heywood: { x: 22, y: 46, zoom: 2.8 },
  'Santo Domingo': { x: 37, y: 50, zoom: 2.5 },
  Pacifica: { x: 16, y: 61, zoom: 2.8 },
  Dogtown: { x: 20, y: 60, zoom: 3.2 },
  Badlands: { x: 64, y: 48, zoom: 1.5 }
};

function NcpdBadgeIcon({ width = 20, height = 12 }: { width?: number; height?: number }) {
  return (
    <span
      className="ncpd-badge-mask"
      aria-hidden="true"
      style={{
        width,
        height,
        WebkitMaskImage: `url(${ncpdBadgeUrl})`,
        maskImage: `url(${ncpdBadgeUrl})`
      }}
    />
  );
}

function getScanPinClass(type: NcpdScanType): string {
  if (type === 'Organized Crime') return 'ncpd-pin-org';
  if (type === 'Increased Criminal Activity') return 'ncpd-pin-ica';
  if (type === 'Reported Crime') return 'ncpd-pin-rep';
  return 'ncpd-pin-assault';
}

export const NcpdView: React.FC<NcpdViewProps> = ({
  ncpdData,
  itemsById,
  entries,
  searchQuery,
  onToggleDone,
  onSaveNote,
  onUpdateScan,
  onOpenCatalogueItem
}) => {
  const [districtFilter, setDistrictFilter] = usePersistedState<string>('ncpd_district', 'All');
  const [statusFilter, setStatusFilter] = usePersistedState<'all' | 'left' | 'done'>('ncpd_status', 'all');
  const [viewMode, setViewMode] = usePersistedState<'map' | 'list'>('ncpd_view', 'map');
  const [orgFilter, setOrgFilter] = usePersistedState<TriFilterState>('ncpd_org', 'off');
  const [icaFilter, setIcaFilter] = usePersistedState<TriFilterState>('ncpd_ica', 'off');
  const [repFilter, setRepFilter] = usePersistedState<TriFilterState>('ncpd_rep', 'off');
  const [assaultFilter, setAssaultFilter] = usePersistedState<TriFilterState>('ncpd_assault', 'off');
  const [iconicFilter, setIconicFilter] = usePersistedState<TriFilterState>('ncpd_iconic', 'off');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredScan, setHoveredScan] = useState<NcpdScanItem | null>(null);
  const [moveMode, setMoveMode] = useState(false);

  const {
    viewportRef,
    stageRef,
    dragging,
    displayZoom,
    onMouseDown: handleMouseDown,
    onMouseMove: handleMouseMove,
    onMouseUp: handleMouseUp,
    zoomBy,
    resetView,
    centerOnPct,
    reapplyTransform
  } = useSmoothMapViewport({
    initialScale: 1.05,
    minScale: 0.85,
    maxScale: 5.5,
    disabled: moveMode,
    attachKey: viewMode
  });

  useEffect(() => {
    if (viewMode === 'map') {
      window.requestAnimationFrame(() => reapplyTransform());
    }
  }, [viewMode, reapplyTransform]);

  const [noteDraft, setNoteDraft] = useState('');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const timerRef = useRef<number | null>(null);

  const scans = ncpdData.scans || [];
  const totalCount = scans.length;
  const totalDone = scans.filter((s) => entries[s.id]?.collected).length;
  const pct = totalCount > 0 ? Math.round((totalDone / totalCount) * 100) : 0;

  const districtCounts = useMemo(() => {
    return DISTRICTS.map((d) => {
      const list = scans.filter((s) => s.district === d);
      const done = list.filter((s) => entries[s.id]?.collected).length;
      const trophy = list[0]?.trophy || '';
      return { district: d, done, total: list.length, trophy };
    }).filter((x) => x.total > 0);
  }, [entries, scans]);

  const filteredScans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const typeState: Record<NcpdScanType, TriFilterState> = {
      'Organized Crime': orgFilter,
      'Increased Criminal Activity': icaFilter,
      'Reported Crime': repFilter,
      'Assault in Progress': assaultFilter
    };
    const anyTypeIncluded = Object.values(typeState).some((st) => st === 'include');

    return scans.filter((s) => {
      if (districtFilter !== 'All' && s.district !== districtFilter) return false;
      const done = Boolean(entries[s.id]?.collected);
      if (statusFilter === 'done' && !done) return false;
      if (statusFilter === 'left' && done) return false;

      // Multi-select OR logic for included types, exclude logic for cut-off types
      const st = typeState[s.type];
      if (st === 'exclude') return false;
      if (anyTypeIncluded && st !== 'include') return false;

      if (!matchesTriFilter(iconicFilter, Boolean(s.linkedItemId))) return false;

      if (q) {
        const linked = s.linkedItemId ? itemsById[s.linkedItemId]?.name || '' : '';
        const hay = `${s.name} ${s.type} ${s.district} ${s.subDistrict} ${s.fastTravel || ''} ${s.location} ${s.objective || ''} ${s.reward} ${s.trophy} ${linked}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    assaultFilter,
    districtFilter,
    entries,
    icaFilter,
    iconicFilter,
    itemsById,
    orgFilter,
    repFilter,
    scans,
    searchQuery,
    statusFilter
  ]);

  const hasActiveFilters =
    districtFilter !== 'All' ||
    statusFilter !== 'all' ||
    orgFilter !== 'off' ||
    icaFilter !== 'off' ||
    repFilter !== 'off' ||
    assaultFilter !== 'off' ||
    iconicFilter !== 'off';

  const resetFilters = () => {
    setDistrictFilter('All');
    setStatusFilter('all');
    setOrgFilter('off');
    setIcaFilter('off');
    setRepFilter('off');
    setAssaultFilter('off');
    setIconicFilter('off');
    resetView();
  };

  const selectedScan = useMemo(
    () => (selectedId ? scans.find((s) => s.id === selectedId) || null : null),
    [scans, selectedId]
  );
  const selectedEntry = selectedScan ? entries[selectedScan.id] || EMPTY_ENTRY : EMPTY_ENTRY;

  useEffect(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setNoteDraft(selectedEntry.note || '');
    setSaveState('idle');
  }, [selectedScan?.id, selectedEntry.note]);

  const handleNoteChange = (val: string) => {
    if (!selectedScan) return;
    setNoteDraft(val);
    setSaveState('saving');
    if (timerRef.current) window.clearTimeout(timerRef.current);
    const id = selectedScan.id;
    timerRef.current = window.setTimeout(async () => {
      timerRef.current = null;
      await onSaveNote(id, val);
      setSaveState('saved');
    }, 250);
  };

  const centerOnCoords = (xPct: number, yPct: number, targetScale = 2.4) => {
    centerOnPct(xPct, yPct, targetScale);
  };

  const handleSelectDistrict = (d: string) => {
    setDistrictFilter(d);
    if (d === 'All') {
      resetView();
    } else if (DISTRICT_FOCUS[d]) {
      const f = DISTRICT_FOCUS[d];
      centerOnCoords(f.x, f.y, f.zoom);
    }
  };

  const groupedByDistrict = useMemo(() => {
    const map = new Map<string, NcpdScanItem[]>();
    for (const s of filteredScans) {
      if (!map.has(s.district)) map.set(s.district, []);
      map.get(s.district)!.push(s);
    }
    return Array.from(map.entries());
  }, [filteredScans]);

  const visibleMapScans = useMemo(
    () => filteredScans.filter((scan) => statusFilter === 'done' || !entries[scan.id]?.collected),
    [entries, filteredScans, statusFilter]
  );

  const jumpToNextUncleared = () => {
    const uncleared = filteredScans.filter((s) => !entries[s.id]?.collected);
    if (uncleared.length === 0) return;
    const curIdx = selectedId ? uncleared.findIndex((s) => s.id === selectedId) : -1;
    const next = uncleared[(curIdx + 1) % uncleared.length];
    setSelectedId(next.id);
    centerOnCoords(next.x, next.y, 2.8);
  };

  return (
    <div className="workspace" style={{ flex: 1 }}>
      <aside className="sidebar" aria-label="NCPD scanner districts and filters">
        <div>
          <div className="sidebar-section-label">NCPD Dispatch</div>
          <div className="progress-box">
            <div className="progress-row">
              <span key={totalDone} className="progress-big ticker-flip">
                {totalDone} / {totalCount}
              </span>
              <span key={`p-${pct}`} className="progress-pct ticker-flip">
                {pct}%
              </span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>

        <div>
          <div className="sidebar-section-label">Districts</div>
          <div className="cat-list">
            <button
              type="button"
              className={`cat-btn${districtFilter === 'All' ? ' active' : ''}`}
              onClick={() => handleSelectDistrict('All')}
            >
              <span>All Districts</span>
              <span className="cat-count">
                {totalDone}/{totalCount}
              </span>
            </button>
            {districtCounts.map((dc) => (
              <button
                key={dc.district}
                type="button"
                className={`cat-btn${districtFilter === dc.district ? ' active' : ''}`}
                onClick={() => handleSelectDistrict(dc.district)}
                title={dc.trophy ? `Trophy: ${dc.trophy}` : dc.district}
              >
                <span>{dc.district}</span>
                <span className="cat-count">
                  {dc.done}/{dc.total}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="sidebar-section-label">
            <span>Filters</span>
            <span className="filter-hint">✓ on · ✕ cut</span>
          </div>
          <div className="filter-group">
            <div className="status-pills" role="group" aria-label="NCPD completion filter">
              {(
                [
                  ['all', 'All'],
                  ['left', 'Left'],
                  ['done', 'Done']
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  className={`status-pill${statusFilter === val ? ' active' : ''}`}
                  onClick={() => setStatusFilter(val)}
                >
                  {label}
                </button>
              ))}
            </div>

            <TriFilterButton
              label="Assault in Progress"
              state={assaultFilter}
              onToggle={setAssaultFilter}
              title="Blue NCPD badge — street-level scanner hustles"
            />
            <TriFilterButton
              label="Reported Crime"
              state={repFilter}
              onToggle={setRepFilter}
              title="Orange NCPD badge — multi-step stash hunts"
            />
            <TriFilterButton
              label="Organized Crime"
              state={orgFilter}
              onToggle={setOrgFilter}
              title="Dark Red NCPD badge — gang bosses (drop Iconic weapon crafting specs)"
            />
            <TriFilterButton
              label="Dogtown ICA (PL)"
              state={icaFilter}
              onToggle={setIcaFilter}
              title="Phantom Liberty Dogtown boss encounters"
            />
            <TriFilterButton
              label="Iconic Drop (★)"
              state={iconicFilter}
              onToggle={setIconicFilter}
              title="Encounters with guaranteed Iconic weapon rewards (yellow star)"
            />

            {hasActiveFilters && (
              <button type="button" className="clear-filters-btn" onClick={resetFilters}>
                Clear filters
              </button>
            )}
          </div>
        </div>
      </aside>

      <main className="main-area">
        <div className="main-header">
          <div className="main-title">
            <span>
              NCPD Tactical Dispatch
              {districtFilter !== 'All' ? ` — ${districtFilter}` : ' — Standalone Sector Map'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {viewMode === 'map' && (
              <button
                type="button"
                className={`tool-btn${moveMode ? ' active' : ''}`}
                onClick={() => setMoveMode((m) => !m)}
                disabled={!selectedScan}
                title="Select a pin, then click anywhere on the NCPD map to reposition it"
              >
                {moveMode ? 'Click map to place pin' : 'Move pin'}
              </button>
            )}
            <div className="segmented" role="group" aria-label="NCPD view mode">
              <button
                type="button"
                className={`seg-btn${viewMode === 'map' ? ' active' : ''}`}
                onClick={() => setViewMode('map')}
              >
                Tactical Map
              </button>
              <button
                type="button"
                className={`seg-btn${viewMode === 'list' ? ' active' : ''}`}
                onClick={() => setViewMode('list')}
              >
                Checklist
              </button>
            </div>
            <div className="main-meta">
              {filteredScans.length} {filteredScans.length === 1 ? 'scan' : 'scans'}
            </div>
          </div>
        </div>

        {viewMode === 'map' ? (
          <div
            ref={viewportRef}
            className={`map-viewport ncpd-viewport${dragging ? ' dragging' : ''}`}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            <div className="ncpd-legend">
              <span className="ncpd-leg-item ncpd-leg-assault">
                <NcpdBadgeIcon width={18} height={11} /> Assault
              </span>
              <span className="ncpd-leg-item ncpd-leg-rep">
                <NcpdBadgeIcon width={18} height={11} /> Reported Crime
              </span>
              <span className="ncpd-leg-item ncpd-leg-org">
                <NcpdBadgeIcon width={18} height={11} /> Organized Crime
              </span>
              <span className="ncpd-leg-item ncpd-leg-star">
                <span className="ncpd-star-inline">★</span> Iconic Drop
              </span>
            </div>

            <div
              ref={stageRef}
              className="map-stage ncpd-stage"
              style={{
                aspectRatio: `${ncpdData.mapWidth} / ${ncpdData.mapHeight}`,
                cursor: moveMode ? 'crosshair' : undefined
              }}
              onClick={async (e) => {
                if (!moveMode || !selectedId || !stageRef.current) return;
                const rect = stageRef.current.getBoundingClientRect();
                const nx = Number((((e.clientX - rect.left) / rect.width) * 100).toFixed(2));
                const ny = Number((((e.clientY - rect.top) / rect.height) * 100).toFixed(2));
                if (nx < 0 || nx > 100 || ny < 0 || ny > 100) return;
                await onUpdateScan(selectedId, { x: nx, y: ny });
                setMoveMode(false);
              }}
            >
              <img
                src={`cp-map://${encodeURIComponent(ncpdData.mapImage)}`}
                alt="NCPD Official In-Game Night City Map"
                className="map-img"
                draggable={false}
              />

              {DISTRICT_LABELS.map((dl) => (
                <span
                  key={dl.name}
                  className={`ncpd-district-label${dl.sub ? ' sub' : ''}`}
                  style={{ left: `${dl.x}%`, top: `${dl.y}%` }}
                >
                  {dl.name}
                </span>
              ))}

              {visibleMapScans.map((scan) => {
                  const done = Boolean(entries[scan.id]?.collected);
                  const isSel = selectedId === scan.id;
                  return (
                  <button
                    key={scan.id}
                    type="button"
                    className={`map-pin ncpd-pin ${getScanPinClass(scan.type)}${isSel ? ' selected' : ''}${done ? ' collected' : ''}`}
                    style={{
                      left: `${scan.x}%`,
                      top: `${scan.y}%`
                    }}
                    onMouseEnter={() => setHoveredScan(scan)}
                    onMouseLeave={() => setHoveredScan((cur) => (cur?.id === scan.id ? null : cur))}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(scan.id);
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      onToggleDone(scan.id);
                      setHoveredScan(null);
                    }}
                  >
                    {scan.linkedItemId && (
                      <span className="ncpd-iconic-star" aria-label="Iconic drop">
                        ★
                      </span>
                    )}
                    <NcpdBadgeIcon width={22} height={13} />
                  </button>
                );
              })}
            </div>

            {hoveredScan && (
              <div className="ncpd-hover-card" role="status">
                <div className="ncpd-hover-head">
                  <span className={`mini-tag ${getScanPinClass(hoveredScan.type)}`}>
                    {hoveredScan.type}
                  </span>
                  {hoveredScan.linkedItemId && (
                    <span className="mini-tag ncpd-hover-iconic">★ Iconic Drop</span>
                  )}
                  <span className="ncpd-hover-dist">
                    {hoveredScan.subDistrict}, {hoveredScan.district}
                  </span>
                </div>
                <div className="ncpd-hover-title">{hoveredScan.name}</div>
                {hoveredScan.objective && (
                  <div className="ncpd-hover-obj">{hoveredScan.objective}</div>
                )}
                <div className="ncpd-hover-foot">
                  <span>{hoveredScan.fastTravel || hoveredScan.location}</span>
                  <span className="ncpd-hover-tip">Double-click pin to clear</span>
                </div>
              </div>
            )}

            <div className="map-controls">
              <span className="ncpd-zoom-hud">
                {displayZoom}% · {visibleMapScans.length} pins
              </span>
              <button
                type="button"
                className="tool-btn"
                onClick={jumpToNextUncleared}
                title="Fly to the next uncleared NCPD scan in this filter"
              >
                Next →
              </button>
              <button type="button" className="tool-btn" onClick={() => zoomBy(1.3)}>
                +
              </button>
              <button type="button" className="tool-btn" onClick={() => zoomBy(1 / 1.3)}>
                −
              </button>
              <button type="button" className="tool-btn" onClick={resetView}>
                Reset
              </button>
            </div>
          </div>
        ) : (
          <div className="main-scroll">
            {groupedByDistrict.length === 0 ? (
              <div className="empty-state">
                <strong>No NCPD scanner hustles match these filters.</strong>
                <span>Adjust your filters or search query.</span>
              </div>
            ) : (
              <div className="missable-wrap">
                {groupedByDistrict.map(([district, list]) => {
                  const doneInGroup = list.filter((s) => entries[s.id]?.collected).length;
                  const trophy = list[0]?.trophy;
                  return (
                    <section key={district} className="missable-quest-card">
                      <div className="missable-quest-header">
                        <div className="missable-quest-left">
                          <span className="mini-tag">{trophy || 'NCPD Sector'}</span>
                          <span className="missable-quest-name">{district}</span>
                        </div>
                        <span className="cat-count">
                          {doneInGroup}/{list.length}
                        </span>
                      </div>
                      <div>
                        {list.map((scan) => {
                          const done = Boolean(entries[scan.id]?.collected);
                          const isSel = selectedId === scan.id;
                          return (
                            <div
                              key={scan.id}
                              className={`missable-item-row${isSel ? ' selected' : ''}${done ? ' collected' : ''}`}
                              onClick={() => setSelectedId(scan.id)}
                            >
                              <button
                                type="button"
                                className={`list-check${done ? ' checked' : ''}`}
                                aria-label={done ? `Mark ${scan.name} incomplete` : `Mark ${scan.name} complete`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleDone(scan.id);
                                }}
                              >
                                <CheckIcon size={11} />
                              </button>
                              <div className="missable-item-main">
                                <div className="missable-item-name">{scan.name}</div>
                                <div className="missable-item-sub">
                                  {scan.objective ? `${scan.objective} · ` : ''}
                                  {scan.fastTravel || scan.location}
                                </div>
                              </div>
                              <div className="list-flags">
                                <span className={`mini-tag ${getScanPinClass(scan.type)}`}>
                                  {scan.type}
                                </span>
                                {scan.linkedItemId && (
                                  <span className="mini-tag" style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}>
                                    Iconic
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {selectedScan && (
        <aside className="inspector" aria-label="NCPD scan details">
          <div className="inspector-top">
            <span className="inspector-breadcrumb">
              NCPD / {selectedScan.district}
              {selectedScan.subDistrict && selectedScan.subDistrict !== selectedScan.district
                ? ` / ${selectedScan.subDistrict}`
                : ''}
            </span>
            <button
              type="button"
              className="inspector-close"
              onClick={() => setSelectedId(null)}
              title="Close panel (Esc)"
              aria-label="Close inspector"
            >
              <CloseIcon size={14} />
            </button>
          </div>

          <div key={selectedScan.id} className="inspector-scroll">
            <div className="inspector-title-row">
              <h2 className="inspector-name">{selectedScan.name}</h2>
              <button
                type="button"
                className={`collected-toggle${selectedEntry.collected ? ' checked' : ''}`}
                onClick={() => onToggleDone(selectedScan.id)}
              >
                <CheckIcon size={13} />
                {selectedEntry.collected ? 'Cleared' : 'Clear'}
              </button>
            </div>

            <table className="meta-table">
              <tbody>
                <tr>
                  <th>Type</th>
                  <td>
                    <span className={`mini-tag ${getScanPinClass(selectedScan.type)}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <NcpdBadgeIcon width={14} height={9} />
                      <span>{selectedScan.type}</span>
                    </span>
                  </td>
                </tr>
                <tr>
                  <th>District</th>
                  <td>
                    {selectedScan.subDistrict && selectedScan.subDistrict !== selectedScan.district
                      ? `${selectedScan.subDistrict}, ${selectedScan.district}`
                      : selectedScan.district}
                  </td>
                </tr>
                {selectedScan.fastTravel && (
                  <tr>
                    <th>Fast Travel</th>
                    <td>{selectedScan.fastTravel}</td>
                  </tr>
                )}
                {selectedScan.trophy && (
                  <tr>
                    <th>Trophy</th>
                    <td>{selectedScan.trophy}</td>
                  </tr>
                )}
                <tr>
                  <th>Phantom Liberty</th>
                  <td>{selectedScan.phantomLiberty ? 'Yes (Dogtown)' : 'No'}</td>
                </tr>
                {selectedScan.linkedItemId && itemsById[selectedScan.linkedItemId] && (
                  <tr>
                    <th>Iconic Drop</th>
                    <td>
                      <button
                        type="button"
                        className={`link-chip${entries[selectedScan.linkedItemId]?.collected ? ' done' : ''}`}
                        onClick={() => onOpenCatalogueItem(selectedScan.linkedItemId!)}
                        title="Open in Catalogue"
                      >
                        <span>{itemsById[selectedScan.linkedItemId].name}</span>
                        <span className="link-chip-meta">
                          {entries[selectedScan.linkedItemId]?.collected ? 'Done' : 'Catalogue →'}
                        </span>
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            {selectedScan.objective && (
              <div className="section-block">
                <div className="section-heading">
                  <span>Clearing Target (Confirm Exact Hustle)</span>
                </div>
                <div className="directions-box ncpd-target-box">
                  <div className="ncpd-target-main">{selectedScan.objective}</div>
                  <div className="ncpd-target-tip">
                    Tip: If this encounter is not active in-game yet, skip time 12h — a few NCPD hustles only spawn during Day or Night.
                  </div>
                </div>
              </div>
            )}

            {selectedScan.steps && selectedScan.steps.length > 0 && (
              <div className="section-block">
                <div className="section-heading">
                  <span>Step-by-Step Guide</span>
                </div>
                <div className="step-list">
                  {selectedScan.steps.map((step, idx) => (
                    <div key={idx} className="step-item">
                      <span className="step-num">{idx + 1}</span>
                      <span className="step-text">{step}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="section-block">
              <div className="section-heading">
                <span>Reward / Loot</span>
              </div>
              <div className="directions-box">{selectedScan.reward}</div>
            </div>

            {viewMode === 'list' && (
              <button
                type="button"
                className="btn-small"
                onClick={() => {
                  setViewMode('map');
                  window.setTimeout(() => centerOnCoords(selectedScan.x, selectedScan.y, 2.8), 60);
                }}
              >
                Show on NCPD Map →
              </button>
            )}

            <div className="section-block">
              <div className="section-heading">
                <span>My side note</span>
                <span className="save-status">
                  {saveState === 'saving'
                    ? 'Saving...'
                    : saveState === 'saved'
                      ? 'Saved'
                      : 'Autosaves'}
                </span>
              </div>
              <textarea
                className="note-textarea"
                placeholder="Write your own reminder, enemy tip, or route note..."
                value={noteDraft}
                onChange={(e) => handleNoteChange(e.target.value)}
              />
            </div>
          </div>
        </aside>
      )}
    </div>
  );
};
