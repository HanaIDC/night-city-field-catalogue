import React, { useEffect, useMemo, useState } from 'react';
import { usePersistedState } from '../utils/usePersistedState';
import { useSmoothMapViewport } from '../utils/useSmoothMapViewport';
import type { MapData, MapPin, MapPinCategory, UserEntry } from '../types';
import { renderWithMonoCodes } from '../utils/formatText';
import { CheckIcon, CloseIcon } from './Icons';
import cardBackdropUrl from '../assets/card-backdrop.jpg';

interface MapViewProps {
  mapData: MapData;
  entries: Record<string, UserEntry>;
  picVersions: Record<string, number>;
  searchQuery: string;
  focusedPinId: string | null;
  onClearFocusedPin: () => void;
  onToggleCollected: (targetId: string) => void;
  onUpdatePin: (
    pinId: string,
    patch: Partial<Pick<MapPin, 'x' | 'y' | 'xInGame' | 'yInGame'>>
  ) => Promise<void>;
  onOpenTarget: (targetId: string, targetType: 'item' | 'easter-egg') => void;
}

const PIN_CATEGORIES: MapPinCategory[] = [
  'Unmarked Weapon',
  'Unmarked Vehicle'
];

export const MapView: React.FC<MapViewProps> = ({
  mapData,
  entries,
  picVersions,
  searchQuery,
  focusedPinId,
  onClearFocusedPin,
  onToggleCollected,
  onUpdatePin,
  onOpenTarget
}) => {
  const [mapMode, setMapMode] = usePersistedState<'ingame' | 'satellite'>('map_mode', 'ingame');
  const [moveMode, setMoveMode] = useState(false);
  const [catFilter, setCatFilter] = usePersistedState<MapPinCategory | 'All'>('map_cat', 'All');
  const [hideCollected, setHideCollected] = usePersistedState('map_hide_collected', false);
  const visiblePins = useMemo(
    () =>
      mapData.pins.filter(
        (p) =>
          p.targetType === 'item' &&
          (p.category === 'Unmarked Weapon' || p.category === 'Unmarked Vehicle')
      ),
    [mapData.pins]
  );

  const [selectedPinId, setSelectedPinId] = useState<string | null>(
    focusedPinId || visiblePins[0]?.id || null
  );

  const activeLayer = useMemo(() => {
    const found = mapData.maps?.find((m) => m.id === mapMode);
    if (found) return found;
    return {
      id: 'satellite' as const,
      label: 'Satellite',
      image: mapData.mapImage,
      width: mapData.mapWidth,
      height: mapData.mapHeight
    };
  }, [mapData, mapMode]);

  const getCoords = (pin: MapPin) => {
    if (mapMode === 'ingame' && pin.xInGame !== undefined && pin.yInGame !== undefined) {
      return { x: pin.xInGame, y: pin.yInGame };
    }
    return { x: pin.x, y: pin.y };
  };

  // Smooth 120fps GPU-composited cursor-anchored Pan & Zoom
  const {
    viewportRef,
    stageRef,
    dragging,
    displayZoom,
    getCurrentScale,
    onMouseDown: handleMouseDown,
    onMouseMove: handleMouseMove,
    onMouseUp: handleMouseUp,
    zoomBy,
    resetView,
    centerOnPct
  } = useSmoothMapViewport({ initialScale: 1.25, minScale: 0.85, maxScale: 5.5, disabled: moveMode });

  const centerOnPin = (pin: MapPin, targetScale = 2.4) => {
    const coords = getCoords(pin);
    centerOnPct(coords.x, coords.y, targetScale);
  };

  useEffect(() => {
    if (!focusedPinId) return;
    const found = visiblePins.find((p) => p.id === focusedPinId);
    if (found) {
      setSelectedPinId(found.id);
      setCatFilter('All');
      setHideCollected(false);
      // Slight delay so viewport ref is measured
      window.setTimeout(() => centerOnPin(found, 2.5), 40);
      onClearFocusedPin();
    }
  }, [focusedPinId, visiblePins]);

  const filteredPins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visiblePins.filter((p) => {
      if (catFilter !== 'All' && p.category !== catFilter) return false;
      const done = Boolean(entries[p.targetId]?.collected);
      if (hideCollected && done) return false;
      if (q) {
        const hit =
          p.label.toLowerCase().includes(q) ||
          p.district.toLowerCase().includes(q) ||
          p.fastTravel.toLowerCase().includes(q) ||
          p.hint.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [catFilter, entries, hideCollected, visiblePins, searchQuery]);

  const selectedPin = useMemo(
    () => (selectedPinId ? visiblePins.find((p) => p.id === selectedPinId) || null : null),
    [visiblePins, selectedPinId]
  );

  const getPinBadge = (pin: MapPin) => {
    if (pin.category === 'Unmarked Weapon') return 'W';
    return 'V';
  };

  return (
    <div className="workspace" style={{ flex: 1 }}>
      <aside className="sidebar" aria-label="Map pins and filters">
        <div>
          <div className="sidebar-section-label">Unmarked Map Pins</div>
          <div className="cat-list">
            <button
              type="button"
              className={`cat-btn${catFilter === 'All' ? ' active' : ''}`}
              onClick={() => setCatFilter('All')}
            >
              <span>All pins</span>
              <span className="cat-count">{visiblePins.length}</span>
            </button>
            {PIN_CATEGORIES.map((c) => {
              const cnt = visiblePins.filter((p) => p.category === c).length;
              return (
                <button
                  key={c}
                  type="button"
                  className={`cat-btn${catFilter === c ? ' active' : ''}`}
                  onClick={() => setCatFilter(c)}
                >
                  <span>{c}</span>
                  <span className="cat-count">{cnt}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="filter-group">
          <label className="check-filter">
            <input
              type="checkbox"
              checked={hideCollected}
              onChange={(e) => setHideCollected(e.target.checked)}
            />
            <span>Hide collected</span>
          </label>
        </div>

        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
          <div className="sidebar-section-label">Locations ({filteredPins.length})</div>
          <div className="map-pin-list">
            {filteredPins.map((pin) => {
              const done = Boolean(entries[pin.targetId]?.collected);
              const isSel = selectedPinId === pin.id;
              return (
                <button
                  key={pin.id}
                  type="button"
                  className={`map-list-btn${isSel ? ' active' : ''}${done ? ' done' : ''}`}
                  onClick={() => {
                    setSelectedPinId(pin.id);
                    centerOnPin(pin, Math.max(getCurrentScale(), 2.3));
                  }}
                >
                  <span className="map-list-badge">{getPinBadge(pin)}</span>
                  <span className="map-list-label">{pin.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      <main className="main-area">
        <div className="main-header">
          <div className="main-title">
            <span>Night City &amp; Dogtown — Unmarked Locations</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className={`tool-btn${moveMode ? ' active' : ''}`}
              onClick={() => setMoveMode((m) => !m)}
              title="Click anywhere on the map to reposition the selected pin"
            >
              {moveMode ? 'Click map to place pin' : 'Move pin'}
            </button>
            <div className="segmented" role="group" aria-label="Map layer switcher">
              <button
                type="button"
                className={`seg-btn${mapMode === 'ingame' ? ' active' : ''}`}
                onClick={() => setMapMode('ingame')}
              >
                Road &amp; Districts
              </button>
              <button
                type="button"
                className={`seg-btn${mapMode === 'satellite' ? ' active' : ''}`}
                onClick={() => setMapMode('satellite')}
              >
                Satellite
              </button>
            </div>
            <div className="main-meta">{displayZoom}%</div>
          </div>
        </div>

        <div
          ref={viewportRef}
          className={`map-viewport${dragging ? ' dragging' : ''}`}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          <div
            ref={stageRef}
            className="map-stage"
            style={{
              aspectRatio: `${activeLayer.width} / ${activeLayer.height}`,
              cursor: moveMode ? 'crosshair' : undefined
            }}
            onClick={async (e) => {
              if (!moveMode || !selectedPinId || !stageRef.current) return;
              const rect = stageRef.current.getBoundingClientRect();
              const nx = Number((((e.clientX - rect.left) / rect.width) * 100).toFixed(2));
              const ny = Number((((e.clientY - rect.top) / rect.height) * 100).toFixed(2));
              if (nx < 0 || nx > 100 || ny < 0 || ny > 100) return;
              const patch =
                mapMode === 'ingame' ? { xInGame: nx, yInGame: ny } : { x: nx, y: ny };
              await onUpdatePin(selectedPinId, patch);
              setMoveMode(false);
            }}
          >
            <img
              src={`cp-map://${encodeURIComponent(activeLayer.image)}`}
              alt={`Night City 2077 ${activeLayer.label}`}
              className="map-img"
              draggable={false}
            />

            {filteredPins.map((pin) => {
              const done = Boolean(entries[pin.targetId]?.collected);
              const isSel = selectedPinId === pin.id;
              const coords = getCoords(pin);
              return (
                <button
                  key={pin.id}
                  type="button"
                  className={`map-pin${isSel ? ' selected' : ''}${done ? ' collected' : ''}`}
                  style={{
                    left: `${coords.x}%`,
                    top: `${coords.y}%`
                  }}
                  title={`${pin.label} — ${pin.district}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedPinId(pin.id);
                  }}
                >
                  <span>{getPinBadge(pin)}</span>
                </button>
              );
            })}
          </div>

          <div className="map-controls">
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
      </main>

      {selectedPin && (
        <aside className="inspector" aria-label="Selected map pin">
          <div className="inspector-top">
            <span className="inspector-breadcrumb">{selectedPin.category}</span>
            <button
              type="button"
              className="inspector-close"
              onClick={() => setSelectedPinId(null)}
              aria-label="Close panel"
            >
              <CloseIcon size={14} />
            </button>
          </div>

          <div className="inspector-scroll">
            {entries[selectedPin.targetId]?.picture && (
              <div className="inspector-pic-zone">
                <img
                  className="card-backdrop-img"
                  src={cardBackdropUrl}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                />
                <img
                  className="inspector-pic-img"
                  src={`cp-pic://${encodeURIComponent(
                    entries[selectedPin.targetId].picture
                  )}?v=${picVersions[selectedPin.targetId] || 0}`}
                  alt={selectedPin.label}
                />
              </div>
            )}

            <div className="inspector-title-row">
              <h2 className="inspector-name">{selectedPin.label}</h2>
              <button
                type="button"
                className={`collected-toggle${
                  entries[selectedPin.targetId]?.collected ? ' checked' : ''
                }`}
                onClick={() => onToggleCollected(selectedPin.targetId)}
              >
                <CheckIcon size={13} />
                {entries[selectedPin.targetId]?.collected ? 'Collected' : 'Collect'}
              </button>
            </div>

            <table className="meta-table">
              <tbody>
                <tr>
                  <th>District</th>
                  <td>{selectedPin.district}</td>
                </tr>
                <tr>
                  <th>Fast Travel</th>
                  <td>{selectedPin.fastTravel}</td>
                </tr>
                <tr>
                  <th>Map Coords</th>
                  <td className="mono">
                    X {selectedPin.x.toFixed(1)}% · Y {selectedPin.y.toFixed(1)}%
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="section-block">
              <div className="section-heading">
                <span>Exact spot</span>
              </div>
              <div className="directions-box">
                <div className="guide-summary">{renderWithMonoCodes(selectedPin.hint)}</div>
              </div>
            </div>

            <button
              type="button"
              className="tool-btn"
              style={{ justifyContent: 'center', height: 32 }}
              onClick={() => onOpenTarget(selectedPin.targetId, selectedPin.targetType)}
            >
              Open full guide &amp; notes
            </button>
          </div>
        </aside>
      )}
    </div>
  );
};
