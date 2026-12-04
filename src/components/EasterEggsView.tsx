import React, { useEffect, useMemo, useRef, useState } from 'react';
import { usePersistedState } from '../utils/usePersistedState';
import type { CatalogueItem, EasterEggItem, MapData, SortMode, UserEntry } from '../types';
import { renderWithMonoCodes } from '../utils/formatText';
import { CheckIcon, CloseIcon, EyeIcon, ImageIcon, NoteIcon, TrashIcon } from './Icons';
import { MiniMapPreview } from './MiniMapPreview';

interface EasterEggsViewProps {
  items: EasterEggItem[];
  itemsById: Record<string, CatalogueItem>;
  entries: Record<string, UserEntry>;
  picVersions: Record<string, number>;
  mapData: MapData;
  searchQuery: string;
  spoilersHidden: boolean;
  initialSelectedId?: string | null;
  onOpenFullMap: (pinId: string) => void;
  onOpenCatalogueItem: (itemId: string) => void;
  onToggleFound: (id: string) => void;
  onSaveNote: (id: string, note: string) => Promise<void>;
  onPickPicture: (id: string) => Promise<void>;
  onDropPicture: (id: string, file: File) => Promise<void>;
  onRemovePicture: (id: string) => Promise<void>;
}

const EMPTY_ENTRY: UserEntry = { collected: false, note: '', picture: '' };

export const EasterEggsView: React.FC<EasterEggsViewProps> = ({
  items,
  itemsById,
  entries,
  picVersions,
  mapData,
  searchQuery,
  spoilersHidden,
  initialSelectedId,
  onOpenFullMap,
  onOpenCatalogueItem,
  onToggleFound,
  onSaveNote,
  onPickPicture,
  onDropPicture,
  onRemovePicture
}) => {
  const [statusFilter, setStatusFilter] = usePersistedState<'all' | 'left' | 'done'>('eggs_status', 'all');
  const [sortMode, setSortMode] = usePersistedState<SortMode>('eggs_sort', 'order');
  const [missableOnly, setMissableOnly] = usePersistedState('eggs_missable', false);
  const [plOnly, setPlOnly] = usePersistedState('eggs_pl', false);
  const [hasNoteOnly, setHasNoteOnly] = usePersistedState('eggs_note', false);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedId || items[0]?.id || null
  );
  const [dragOver, setDragOver] = useState(false);
  const [revealedHere, setRevealedHere] = useState(false);

  useEffect(() => {
    if (initialSelectedId) setSelectedId(initialSelectedId);
  }, [initialSelectedId]);

  const totalCount = items.length;
  const totalFound = items.filter((e) => entries[e.id]?.collected).length;
  const pct = totalCount > 0 ? Math.round((totalFound / totalCount) * 100) : 0;

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = items.filter((egg) => {
      const entry = entries[egg.id];
      const done = Boolean(entry?.collected);
      const note = entry?.note || '';
      if (statusFilter === 'done' && !done) return false;
      if (statusFilter === 'left' && done) return false;
      if (missableOnly && !egg.missable) return false;
      if (plOnly && !egg.phantomLiberty) return false;
      if (hasNoteOnly && note.trim().length === 0) return false;
      if (q) {
        const hit =
          egg.name.toLowerCase().includes(q) ||
          egg.reference.toLowerCase().includes(q) ||
          egg.district.toLowerCase().includes(q) ||
          (egg.fastTravel || '').toLowerCase().includes(q) ||
          egg.reward.toLowerCase().includes(q) ||
          egg.howToDoIt.toLowerCase().includes(q) ||
          note.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
    if (sortMode === 'az') return [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sortMode === 'za') return [...list].sort((a, b) => b.name.localeCompare(a.name));
    return list;
  }, [entries, hasNoteOnly, items, missableOnly, plOnly, searchQuery, sortMode, statusFilter]);

  const selectedEgg = useMemo(
    () => (selectedId ? items.find((i) => i.id === selectedId) || null : null),
    [items, selectedId]
  );
  const selectedEntry = selectedEgg ? entries[selectedEgg.id] || EMPTY_ENTRY : EMPTY_ENTRY;

  const [noteDraft, setNoteDraft] = useState('');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setNoteDraft(selectedEntry.note || '');
    setSaveState('idle');
    setRevealedHere(false);
  }, [selectedEgg?.id, selectedEntry.note]);

  const handleNoteChange = (val: string) => {
    if (!selectedEgg) return;
    setNoteDraft(val);
    setSaveState('saving');
    if (timerRef.current) window.clearTimeout(timerRef.current);
    const id = selectedEgg.id;
    timerRef.current = window.setTimeout(async () => {
      timerRef.current = null;
      await onSaveNote(id, val);
      setSaveState('saved');
    }, 250);
  };

  const hideSpoilers = spoilersHidden && !revealedHere;

  return (
    <div className="workspace" style={{ flex: 1 }}>
      <aside className="sidebar" aria-label="Easter egg progress and filters">
        <div>
          <div className="sidebar-section-label">Easter Eggs Found</div>
          <div className="progress-box">
            <div className="progress-row">
              <span className="progress-big">
                {totalFound} / {totalCount}
              </span>
              <span className="progress-pct">{pct}%</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>

        <div>
          <div className="sidebar-section-label">Filters</div>
          <div className="filter-group">
            <div className="status-pills" role="group">
              {(
                [
                  ['all', 'All'],
                  ['left', 'Left'],
                  ['done', 'Found']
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
            <label className="check-filter">
              <input
                type="checkbox"
                checked={missableOnly}
                onChange={(e) => setMissableOnly(e.target.checked)}
              />
              <span>Missable only</span>
            </label>
            <label className="check-filter">
              <input
                type="checkbox"
                checked={plOnly}
                onChange={(e) => setPlOnly(e.target.checked)}
              />
              <span>Phantom Liberty</span>
            </label>
            <label className="check-filter">
              <input
                type="checkbox"
                checked={hasNoteOnly}
                onChange={(e) => setHasNoteOnly(e.target.checked)}
              />
              <span>Has a side note</span>
            </label>
          </div>
        </div>

        <div className="sidebar-footer">
          <span>Click any card for exact</span>
          <span>Fast Travel, Map &amp; Steps</span>
        </div>
      </aside>

      <main className="main-area">
        <div className="main-header">
          <div className="main-title">
            <span>Easter Eggs &amp; Secret Quests</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="segmented" role="group" aria-label="Sort easter eggs">
              {(
                [
                  ['order', 'In Order'],
                  ['az', 'A–Z'],
                  ['za', 'Z–A']
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  className={`seg-btn${sortMode === mode ? ' active' : ''}`}
                  onClick={() => setSortMode(mode)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="main-meta">{filtered.length} shown</div>
          </div>
        </div>

        <div className="main-scroll">
          {filtered.length === 0 ? (
            <div className="empty-state">No easter eggs match the current search.</div>
          ) : (
            <div className="ee-grid">
              {filtered.map((egg) => {
                const e = entries[egg.id];
                const done = Boolean(e?.collected);
                const hasNote = Boolean(e?.note && e.note.trim().length > 0);
                const picture = e?.picture || '';
                const isSelected = selectedId === egg.id;
                const v = picVersions[egg.id] || 0;

                return (
                  <div
                    key={egg.id}
                    className={`item-card ee-card${isSelected ? ' selected' : ''}${
                      done ? ' collected' : ''
                    }`}
                    onClick={() => setSelectedId(egg.id)}
                  >
                    <div className="card-pic-wrap">
                      {picture ? (
                        <img
                          className="card-pic-img"
                          src={`cp-pic://${encodeURIComponent(picture)}?v=${v}`}
                          alt={egg.name}
                          loading="lazy"
                        />
                      ) : (
                        <div className="pic-placeholder">
                          <ImageIcon size={22} />
                          <span className="pic-placeholder-name">{egg.name}</span>
                        </div>
                      )}

                      <button
                        type="button"
                        className={`card-check-btn${done ? ' checked' : ''}`}
                        title={done ? 'Mark unfound' : 'Mark found'}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          onToggleFound(egg.id);
                        }}
                      >
                        <CheckIcon size={12} />
                      </button>

                      {(egg.missable || egg.phantomLiberty) && (
                        <div className="card-badges">
                          {egg.missable && (
                            <span className="mini-tag" title="Missable">
                              M
                            </span>
                          )}
                          {egg.phantomLiberty && (
                            <span className="mini-tag" title="Phantom Liberty">
                              PL
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="ee-card-body">
                      <div className="ee-card-top">
                        <div className="card-title">{egg.name}</div>
                        {hasNote && (
                          <span className="note-marker" title="Has side note">
                            <NoteIcon size={13} />
                          </span>
                        )}
                      </div>
                      <div className="ee-card-meta">
                        <span className="ee-meta-key">Where:</span> {egg.district}
                      </div>
                      <div className="ee-card-meta">
                        <span className="ee-meta-key">Reward:</span> {egg.reward}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {selectedEgg && (
        <aside className="inspector" aria-label="Easter egg guide">
          <div className="inspector-top">
            <span className="inspector-breadcrumb">Easter Egg / {selectedEgg.reference}</span>
            <button
              type="button"
              className="inspector-close"
              onClick={() => setSelectedId(null)}
              aria-label="Close panel"
            >
              <CloseIcon size={14} />
            </button>
          </div>

          <div className="inspector-scroll">
            <div>
              <div
                className={`inspector-pic-zone${dragOver ? ' drag-over' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                }}
                onDrop={async (e) => {
                  e.preventDefault();
                  setDragOver(false);
                  const f = e.dataTransfer.files?.[0];
                  if (f) await onDropPicture(selectedEgg.id, f);
                }}
              >
                {selectedEntry.picture ? (
                  <img
                    className="inspector-pic-img"
                    src={`cp-pic://${encodeURIComponent(selectedEntry.picture)}?v=${
                      picVersions[selectedEgg.id] || 0
                    }`}
                    alt={selectedEgg.name}
                  />
                ) : (
                  <div className="pic-placeholder">
                    <ImageIcon size={24} />
                    <span className="pic-placeholder-name">{selectedEgg.name}</span>
                  </div>
                )}
              </div>

              <div className="pic-actions">
                <div className="pic-btn-group">
                  <button
                    type="button"
                    className="btn-small"
                    onClick={() => onPickPicture(selectedEgg.id)}
                  >
                    <ImageIcon size={12} />
                    {selectedEntry.picture ? 'Replace' : 'Add screenshot'}
                  </button>
                  {selectedEntry.picture && (
                    <button
                      type="button"
                      className="btn-small danger"
                      onClick={() => onRemovePicture(selectedEgg.id)}
                    >
                      <TrashIcon size={12} />
                      Remove
                    </button>
                  )}
                </div>
                <span className="pic-hint">Drop image</span>
              </div>
            </div>

            <div className="inspector-title-row">
              <h2 className="inspector-name">{selectedEgg.name}</h2>
              <button
                type="button"
                className={`collected-toggle${selectedEntry.collected ? ' checked' : ''}`}
                onClick={() => onToggleFound(selectedEgg.id)}
              >
                <CheckIcon size={13} />
                {selectedEntry.collected ? 'Found' : 'Mark found'}
              </button>
            </div>

            {/* Clear Location & Reward Summary Table */}
            <table className="meta-table">
              <tbody>
                <tr>
                  <th>Reference</th>
                  <td>{selectedEgg.reference}</td>
                </tr>
                <tr>
                  <th>Fast Travel</th>
                  <td>{selectedEgg.fastTravel || selectedEgg.district}</td>
                </tr>
                <tr>
                  <th>District</th>
                  <td>{selectedEgg.district}</td>
                </tr>
                <tr>
                  <th>Reward</th>
                  <td>{selectedEgg.reward}</td>
                </tr>
                <tr>
                  <th>Missable</th>
                  <td>{selectedEgg.missable ? 'Yes' : 'No'}</td>
                </tr>
              </tbody>
            </table>

            {!hideSpoilers &&
              selectedEgg.rewardItemIds &&
              selectedEgg.rewardItemIds.length > 0 && (
                <div className="section-block">
                  <div className="section-heading">
                    <span>Linked Catalogue Rewards</span>
                  </div>
                  <div className="linked-list">
                    {selectedEgg.rewardItemIds.map((iid) => {
                      const it = itemsById[iid];
                      if (!it) return null;
                      const got = Boolean(entries[it.id]?.collected);
                      return (
                        <button
                          key={it.id}
                          type="button"
                          className={`link-chip${got ? ' done' : ''}`}
                          onClick={() => onOpenCatalogueItem(it.id)}
                        >
                          <span>{it.name}</span>
                          <span className="link-chip-meta">
                            {got ? 'Collected' : 'View in Catalogue →'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

            {!hideSpoilers && (
              <MiniMapPreview
                mapData={mapData}
                pins={mapData.pins.filter((p) => p.targetId === selectedEgg.id)}
                onOpenFullMap={onOpenFullMap}
              />
            )}

            <div className="section-block">
              <div className="section-heading">
                <span>Step-by-step walkthrough</span>
              </div>
              <div className="directions-box">
                {hideSpoilers ? (
                  <button
                    type="button"
                    className="spoiler-mask"
                    onClick={() => setRevealedHere(true)}
                  >
                    <EyeIcon size={12} /> Walkthrough hidden — click to reveal
                  </button>
                ) : (
                  renderWithMonoCodes(selectedEgg.howToDoIt)
                )}
              </div>
            </div>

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
                value={noteDraft}
                onChange={(e) => handleNoteChange(e.target.value)}
                placeholder="Track which Balatro Jokers you've picked up or add your own notes..."
              />
            </div>
          </div>
        </aside>
      )}
    </div>
  );
};
