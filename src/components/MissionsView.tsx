import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { CatalogueItem, MissionItem, MissionType, SortMode, UserEntry } from '../types';
import { renderWithMonoCodes } from '../utils/formatText';
import { MISSION_DECISIONS } from '../utils/branchRules';
import { normalizeQuestTitle } from '../utils/missionLinks';
import { usePersistedState } from '../utils/usePersistedState';
import { CheckIcon, CloseIcon, NoteIcon } from './Icons';
import { TriFilterButton, matchesTriFilter, type TriFilterState } from './TriFilterButton';

interface MissionsViewProps {
  missions: MissionItem[];
  itemsById: Record<string, CatalogueItem>;
  itemsByMissionId: Record<string, CatalogueItem[]>;
  blockedMissionsByNorm: Record<string, string>;
  blockedItemsById: Record<string, string>;
  decisions: Record<string, string>;
  onSetDecision: (key: string, value: string) => void;
  entries: Record<string, UserEntry>;
  searchQuery: string;
  spoilersHidden: boolean;
  initialSelectedId?: string | null;
  onClearInitialSelected?: () => void;
  onToggleDone: (id: string) => void;
  onOpenCatalogueItem: (itemId: string) => void;
  onSaveNote: (id: string, note: string) => Promise<void>;
}

const EMPTY_ENTRY: UserEntry = { collected: false, note: '', picture: '' };

export const MissionsView: React.FC<MissionsViewProps> = ({
  missions,
  itemsById,
  itemsByMissionId,
  blockedMissionsByNorm,
  blockedItemsById,
  decisions,
  onSetDecision,
  entries,
  searchQuery,
  spoilersHidden,
  initialSelectedId,
  onClearInitialSelected,
  onToggleDone,
  onOpenCatalogueItem,
  onSaveNote
}) => {
  const [typeFilter, setTypeFilter] = usePersistedState<MissionType | 'All'>('missions_type', 'All');
  const [statusFilter, setStatusFilter] = usePersistedState<'all' | 'left' | 'done'>('missions_status', 'all');
  const [sortMode, setSortMode] = usePersistedState<SortMode>('missions_sort', 'order');
  const [plFilter, setPlFilter] = usePersistedState<TriFilterState>('missions_pl', 'off');
  const [hasLootFilter, setHasLootFilter] = usePersistedState<TriFilterState>('missions_loot', 'off');
  const [hasChoiceFilter, setHasChoiceFilter] = usePersistedState<TriFilterState>('missions_choice', 'off');
  const [choiceLockedFilter, setChoiceLockedFilter] = usePersistedState<TriFilterState>('missions_gated', 'off');
  const [blockedFilter, setBlockedFilter] = usePersistedState<TriFilterState>('missions_blocked', 'off');
  const [hasNoteFilter, setHasNoteFilter] = usePersistedState<TriFilterState>('missions_note', 'off');
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId || null);

  const resetAllMissionFilters = () => {
    setTypeFilter('All');
    setStatusFilter('all');
    setPlFilter('off');
    setHasLootFilter('off');
    setHasChoiceFilter('off');
    setChoiceLockedFilter('off');
    setBlockedFilter('off');
    setHasNoteFilter('off');
  };

  useEffect(() => {
    if (!initialSelectedId) return;
    setSelectedId(initialSelectedId);
    resetAllMissionFilters();
    window.setTimeout(() => {
      const el = document.querySelector(`[data-mission-id="${CSS.escape(initialSelectedId)}"]`);
      el?.scrollIntoView({ block: 'center' });
    }, 40);
    onClearInitialSelected?.();
  }, [initialSelectedId]);

  const missionsById = useMemo(() => {
    const map: Record<string, MissionItem> = {};
    for (const m of missions) map[m.id] = m;
    return map;
  }, [missions]);

  const jumpToMission = (id: string) => {
    setSelectedId(id);
    resetAllMissionFilters();
    window.setTimeout(() => {
      const el = document.querySelector(`[data-mission-id="${CSS.escape(id)}"]`);
      el?.scrollIntoView({ block: 'center' });
    }, 40);
  };

  // Side note state for selected mission
  const selectedMission = useMemo(
    () => (selectedId ? missions.find((m) => m.id === selectedId) || null : null),
    [missions, selectedId]
  );
  const selectedEntry = selectedMission
    ? entries[selectedMission.id] || EMPTY_ENTRY
    : EMPTY_ENTRY;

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
  }, [selectedMission?.id, selectedEntry.note]);

  const handleNoteChange = (val: string) => {
    if (!selectedMission) return;
    setNoteDraft(val);
    setSaveState('saving');
    if (timerRef.current) window.clearTimeout(timerRef.current);
    const id = selectedMission.id;
    timerRef.current = window.setTimeout(async () => {
      timerRef.current = null;
      await onSaveNote(id, val);
      setSaveState('saved');
    }, 250);
  };

  const isMissionBlocked = (m: MissionItem) =>
    Boolean(blockedMissionsByNorm[normalizeQuestTitle(m.name)]);
  const getMissionBlockReason = (m: MissionItem) =>
    blockedMissionsByNorm[normalizeQuestTitle(m.name)] || '';

  const obtainableMissions = missions.filter((m) => !isMissionBlocked(m));
  const totalCount = obtainableMissions.length;
  const totalDone = obtainableMissions.filter((m) => entries[m.id]?.collected).length;
  const pct = totalCount > 0 ? Math.round((totalDone / totalCount) * 100) : 0;

  const typeCounts = useMemo(() => {
    const types: MissionType[] = [
      'Main Job',
      'Side Job',
      'Minor Job',
      'Gig',
      'Tarot',
      'Cyberpsycho'
    ];
    return types.map((t) => {
      const list = missions.filter((m) => m.type === t && !blockedMissionsByNorm[normalizeQuestTitle(m.name)]);
      const done = list.filter((m) => entries[m.id]?.collected).length;
      const label =
        t === 'Tarot'
          ? 'Tarot Cards'
          : t === 'Cyberpsycho'
            ? 'Cyberpsychos'
            : `${t}s`;
      return { type: t, label, done, total: list.length };
    });
  }, [blockedMissionsByNorm, entries, missions]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return missions.filter((m) => {
      if (typeFilter !== 'All' && m.type !== typeFilter) return false;
      const e = entries[m.id];
      const done = Boolean(e?.collected);
      const note = e?.note || '';
      if (statusFilter === 'done' && !done) return false;
      if (statusFilter === 'left' && done) return false;
      if (!matchesTriFilter(plFilter, Boolean(m.phantomLiberty))) return false;
      if (!matchesTriFilter(hasLootFilter, (itemsByMissionId[m.id]?.length || 0) > 0)) return false;
      if (!matchesTriFilter(hasChoiceFilter, Boolean(m.choiceWarning))) return false;
      if (!matchesTriFilter(choiceLockedFilter, Boolean(m.choiceLocked))) return false;
      if (!matchesTriFilter(blockedFilter, Boolean(blockedMissionsByNorm[normalizeQuestTitle(m.name)]))) return false;
      if (!matchesTriFilter(hasNoteFilter, note.trim().length > 0)) return false;
      if (q) {
        const linkedNames = (itemsByMissionId[m.id] || []).map((i) => i.name.toLowerCase()).join(' ');
        const hit =
          m.name.toLowerCase().includes(q) ||
          m.group.toLowerCase().includes(q) ||
          m.location.toLowerCase().includes(q) ||
          (m.choiceWarning || '').toLowerCase().includes(q) ||
          (m.unlockCondition || '').toLowerCase().includes(q) ||
          linkedNames.includes(q) ||
          note.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [blockedFilter, blockedMissionsByNorm, choiceLockedFilter, entries, hasChoiceFilter, hasLootFilter, hasNoteFilter, itemsByMissionId, missions, plFilter, searchQuery, statusFilter, typeFilter]);

  const hasActiveMissionFilters =
    typeFilter !== 'All' ||
    statusFilter !== 'all' ||
    plFilter !== 'off' ||
    hasLootFilter !== 'off' ||
    hasChoiceFilter !== 'off' ||
    choiceLockedFilter !== 'off' ||
    blockedFilter !== 'off' ||
    hasNoteFilter !== 'off';

  const sortedFiltered = useMemo(() => {
    const arr = [...filtered];
    if (sortMode === 'az') arr.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortMode === 'za') arr.sort((a, b) => b.name.localeCompare(a.name));
    return arr;
  }, [filtered, sortMode]);

  // Group filtered missions preserving original order when sortMode === 'order'
  const groups = useMemo(() => {
    if (sortMode !== 'order') {
      return [
        {
          label: sortMode === 'az' ? 'Alphabetical (A → Z)' : 'Alphabetical (Z → A)',
          type: 'Main Job' as MissionType,
          items: sortedFiltered
        }
      ];
    }
    const map = new Map<string, { label: string; type: MissionType; items: MissionItem[] }>();
    for (const m of sortedFiltered) {
      const key = `${m.type}::${m.group}`;
      if (!map.has(key)) {
        map.set(key, { label: m.group, type: m.type, items: [] });
      }
      map.get(key)!.items.push(m);
    }
    return Array.from(map.values());
  }, [sortMode, sortedFiltered]);

  return (
    <div className="workspace" style={{ flex: 1 }}>
      <aside className="sidebar" aria-label="Mission progress and filters">
        <div>
          <div className="sidebar-section-label">100% Completion</div>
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
          <div className="sidebar-section-label">Mission Types</div>
          <div className="cat-list">
            <button
              type="button"
              className={`cat-btn${typeFilter === 'All' ? ' active' : ''}`}
              onClick={() => setTypeFilter('All')}
            >
              <span>All missions</span>
              <span className="cat-count">
                {totalDone}/{totalCount}
              </span>
            </button>
            {typeCounts.map((tc) => (
              <button
                key={tc.type}
                type="button"
                className={`cat-btn${typeFilter === tc.type ? ' active' : ''}`}
                onClick={() => setTypeFilter(tc.type)}
              >
                <span>{tc.label}</span>
                <span className="cat-count">
                  {tc.done}/{tc.total}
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
            <div className="status-pills" role="group" aria-label="Mission status filter">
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
              label="Phantom Liberty"
              state={plFilter}
              onToggle={setPlFilter}
              title="Phantom Liberty / Dogtown missions"
            />

            <TriFilterButton
              label="Has collectibles"
              state={hasLootFilter}
              onToggle={setHasLootFilter}
              title="Missions with linked weapons, vehicles, or outfits"
            />

            <TriFilterButton
              label="Choice-locked loot"
              state={hasChoiceFilter}
              onToggle={setHasChoiceFilter}
              title="Missions where your choices can lock out loot"
            />

            <TriFilterButton
              label="2nd / Choice-gated"
              state={choiceLockedFilter}
              onToggle={setChoiceLockedFilter}
              title="2nd / follow-up missions unlocked only by a specific prior choice or lifepath"
            />

            <TriFilterButton
              label="Blocked on playthrough"
              state={blockedFilter}
              onToggle={setBlockedFilter}
              title="Missions blocked by your lifepath or recorded choices"
            />

            <TriFilterButton
              label="Has a side note"
              state={hasNoteFilter}
              onToggle={setHasNoteFilter}
            />

            {hasActiveMissionFilters && (
              <button type="button" className="clear-filters-btn" onClick={resetAllMissionFilters}>
                Clear filters
              </button>
            )}
          </div>
        </div>
      </aside>

      <main className="main-area">
        <div className="main-header">
          <div className="main-title">
            <span>{typeFilter === 'All' ? 'All Missions & Activities' : `${typeFilter}s`}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="segmented" role="group" aria-label="Sort missions">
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
          {groups.length === 0 ? (
            <div className="empty-state">No missions match the current filters.</div>
          ) : (
            <div className="missable-wrap">
              {groups.map((g) => {
                const doneCount = g.items.filter((m) => entries[m.id]?.collected).length;
                return (
                  <section key={`${g.type}-${g.label}`} className="missable-quest-card">
                    <div className="missable-quest-header">
                      <div className="missable-quest-left">
                        <span className="mini-tag">{g.type}</span>
                        <span className="missable-quest-name">
                          {spoilersHidden ? `${g.type} Group (Hidden)` : g.label}
                        </span>
                      </div>
                      <span className="cat-count">
                        {doneCount}/{g.items.length}
                      </span>
                    </div>

                    <div>
                      {g.items.map((m) => {
                        const e = entries[m.id];
                        const done = Boolean(e?.collected);
                        const hasNote = Boolean(e?.note && e.note.trim().length > 0);
                        const isSelected = selectedId === m.id;
                        const blockReason = getMissionBlockReason(m);
                        const isBlocked = Boolean(blockReason);
                        const linkedItems = itemsByMissionId[m.id] || [];
                        const linkedDone = linkedItems.filter(
                          (it) => entries[it.id]?.collected
                        ).length;
                        const hasMissableLoot = linkedItems.some((it) => it.missable);

                        return (
                          <div
                            key={m.id}
                            data-mission-id={m.id}
                            title={blockReason || undefined}
                            className={`missable-item-row${isSelected ? ' selected' : ''}${
                              done ? ' collected' : ''
                            }${isBlocked ? ' blocked-mission-row' : ''}`}
                            onClick={() => setSelectedId(m.id)}
                          >
                            {isBlocked ? (
                              <span className="list-blocked-x" title={blockReason}>
                                ✕
                              </span>
                            ) : (
                              <button
                                type="button"
                                className={`list-check${done ? ' checked' : ''}`}
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  onToggleDone(m.id);
                                }}
                                aria-label={done ? `Mark ${m.name} incomplete` : `Mark ${m.name} complete`}
                              >
                                <CheckIcon size={11} />
                              </button>
                            )}

                            <div className="missable-item-main">
                              <div className="missable-item-name">
                                {spoilersHidden && !done ? 'Mission title hidden' : m.name}
                              </div>
                              {isBlocked ? (
                                <div className="missable-item-sub" style={{ color: 'var(--danger)' }}>
                                  {blockReason}
                                </div>
                              ) : (
                                (m.location || m.objective) &&
                                !spoilersHidden && (
                                  <div className="missable-item-sub">
                                    {[m.location, m.objective].filter(Boolean).join(' · ')}
                                  </div>
                                )
                              )}
                            </div>

                            <div className="list-flags">
                              {isBlocked && (
                                <span className="mini-tag blocked-tag">Blocked</span>
                              )}
                              {m.choiceLocked && (
                                <span
                                  className="mini-tag"
                                  title={m.unlockCondition || 'Unlocked by a specific choice or lifepath'}
                                >
                                  2nd
                                </span>
                              )}
                              {m.choiceWarning && (
                                <span
                                  className="mini-tag loot-missable"
                                  title="Choices in this mission affect loot or lockouts"
                                >
                                  Choice
                                </span>
                              )}
                              {linkedItems.length > 0 && (
                                <span
                                  className={`mini-tag${hasMissableLoot ? ' loot-missable' : ''}`}
                                  title={`${linkedDone}/${linkedItems.length} collectibles in this mission`}
                                >
                                  {linkedDone}/{linkedItems.length} loot
                                </span>
                              )}
                              {m.phantomLiberty && <span className="mini-tag">PL</span>}
                              {hasNote && (
                                <span className="note-marker" title="Has side note">
                                  <NoteIcon size={13} />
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
      </main>

      {selectedMission && (
        <aside className="inspector" aria-label="Mission details">
          <div className="inspector-top">
            <span className="inspector-breadcrumb">
              {selectedMission.type} / {selectedMission.group}
            </span>
            <button
              type="button"
              className="inspector-close"
              onClick={() => setSelectedId(null)}
              aria-label="Close panel"
            >
              <CloseIcon size={14} />
            </button>
          </div>

          <div key={selectedMission.id} className="inspector-scroll">
            <div className="inspector-title-row">
              <h2 className="inspector-name">{selectedMission.name}</h2>
              <button
                type="button"
                className={`collected-toggle${selectedEntry.collected ? ' checked' : ''}`}
                onClick={() => onToggleDone(selectedMission.id)}
              >
                <CheckIcon size={13} />
                {selectedEntry.collected ? 'Completed' : 'Mark done'}
              </button>
            </div>

            <table className="meta-table">
              <tbody>
                <tr>
                  <th>Type</th>
                  <td>{selectedMission.type}</td>
                </tr>
                <tr>
                  <th>Group</th>
                  <td>{selectedMission.group}</td>
                </tr>
                <tr>
                  <th>Location</th>
                  <td>
                    {selectedMission.location || (
                      <span style={{ color: 'var(--text-muted)' }}>—</span>
                    )}
                  </td>
                </tr>
                {selectedMission.objective && (
                  <tr>
                    <th>Objective</th>
                    <td>{selectedMission.objective}</td>
                  </tr>
                )}
                <tr>
                  <th>Phantom Liberty</th>
                  <td>{selectedMission.phantomLiberty ? 'Yes' : 'No'}</td>
                </tr>
              </tbody>
            </table>

            {getMissionBlockReason(selectedMission) && (
              <div className="blocked-callout">
                <div className="blocked-callout-title">✕ Blocked on This Playthrough</div>
                <div className="choice-callout-body">
                  {getMissionBlockReason(selectedMission)}
                </div>
              </div>
            )}

            {MISSION_DECISIONS.filter(
              (d) => d.missionNormName === normalizeQuestTitle(selectedMission.name)
            ).map((def) => {
              const currentVal = decisions[def.key] || '';
              return (
                <div key={def.key} className="decision-box">
                  <div className="section-heading">
                    <span>Your Choice (Auto-tracks lockouts)</span>
                    {currentVal && (
                      <button
                        type="button"
                        className="clear-filters-btn"
                        onClick={() => onSetDecision(def.key, '')}
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <div className="decision-prompt">{def.prompt}</div>
                  <div className="decision-options">
                    {def.options.map((opt) => {
                      const active = currentVal === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          className={`decision-btn${active ? ' active' : ''}`}
                          onClick={() => onSetDecision(def.key, active ? '' : opt.value)}
                        >
                          <span className="decision-mark">{active ? '✓' : '○'}</span>
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {(selectedMission.unlockDetails || selectedMission.unlockCondition) &&
              !spoilersHidden && (
                <div className="choice-callout unlock-after">
                  <div className="choice-callout-title">2nd / Choice-Gated Unlock</div>

                  {selectedMission.unlockDetails ? (
                    <div className="unlock-structured">
                      {selectedMission.unlockDetails.prereqMissionIds &&
                        selectedMission.unlockDetails.prereqMissionIds.length > 0 && (
                          <div className="unlock-row">
                            <div className="unlock-sublabel">Triggered from mission</div>
                            <div className="linked-list">
                              {selectedMission.unlockDetails.prereqMissionIds.map((mid) => {
                                const pm = missionsById[mid];
                                if (!pm) return null;
                                const pDone = Boolean(entries[pm.id]?.collected);
                                return (
                                  <button
                                    key={pm.id}
                                    type="button"
                                    className={`link-chip${pDone ? ' done' : ''}`}
                                    onClick={() => jumpToMission(pm.id)}
                                  >
                                    <span>{pm.name}</span>
                                    <span className="link-chip-meta">
                                      {pDone ? 'Done' : 'Open →'}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                      <div className="unlock-row">
                        <div className="unlock-sublabel">How to unlock / prevent missing it</div>
                        <div className="choice-callout-body">
                          {renderWithMonoCodes(selectedMission.unlockDetails.howToPrevent)}
                        </div>
                      </div>

                      {selectedMission.unlockDetails.gainedItemIds &&
                        selectedMission.unlockDetails.gainedItemIds.length > 0 && (
                          <div className="unlock-row">
                            <div className="unlock-sublabel">Connected loot (you gain)</div>
                            <div className="linked-list">
                              {selectedMission.unlockDetails.gainedItemIds.map((iid) => {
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
                                      {got ? 'Collected' : 'Item →'}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                      {((selectedMission.unlockDetails.lostItemIds?.length || 0) > 0 ||
                        (selectedMission.unlockDetails.lostMissionIds?.length || 0) > 0) && (
                        <div className="unlock-row">
                          <div className="unlock-sublabel unlock-loss-label">
                            Locked out / lost if you choose this branch
                          </div>
                          <div className="linked-list">
                            {(selectedMission.unlockDetails.lostItemIds || []).map((iid) => {
                              const it = itemsById[iid];
                              if (!it) return null;
                              return (
                                <button
                                  key={it.id}
                                  type="button"
                                  className="link-chip loss-chip"
                                  onClick={() => onOpenCatalogueItem(it.id)}
                                >
                                  <span>{it.name}</span>
                                  <span className="link-chip-meta loss-meta">Lost item →</span>
                                </button>
                              );
                            })}
                            {(selectedMission.unlockDetails.lostMissionIds || []).map((mid) => {
                              const lm = missionsById[mid];
                              if (!lm) return null;
                              return (
                                <button
                                  key={lm.id}
                                  type="button"
                                  className="link-chip loss-chip"
                                  onClick={() => jumpToMission(lm.id)}
                                >
                                  <span>{lm.name}</span>
                                  <span className="link-chip-meta loss-meta">Lost mission →</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="choice-callout-body">{selectedMission.unlockCondition}</div>
                  )}
                </div>
              )}

            {selectedMission.choiceWarning && !spoilersHidden && (
              <div className="choice-callout">
                <div className="choice-callout-title">Choice &amp; Loot Warning</div>
                <div className="choice-callout-body">{selectedMission.choiceWarning}</div>
              </div>
            )}

            {(itemsByMissionId[selectedMission.id] || []).length > 0 && (
              <div className="section-block">
                <div className="section-heading">
                  <span>
                    Collectibles in this mission ({
                      (itemsByMissionId[selectedMission.id] || []).filter(
                        (it) => entries[it.id]?.collected
                      ).length
                    }/{(itemsByMissionId[selectedMission.id] || []).length})
                  </span>
                </div>
                <div className="linked-items-box">
                  {(itemsByMissionId[selectedMission.id] || []).map((it) => {
                    const got = Boolean(entries[it.id]?.collected);
                    const itemBlock = blockedItemsById[it.id] || '';
                    const tag = itemBlock
                      ? 'Blocked on playthrough'
                      : it.missable
                        ? 'Missable'
                        : it.acquisitionType === 'choice'
                          ? 'Choice-locked'
                          : it.acquisitionType === 'unlock-after'
                            ? 'Unlocks after (not missable)'
                            : '';
                    return (
                      <div
                        key={it.id}
                        className={`linked-item-row${got ? ' done' : ''}${
                          itemBlock ? ' blocked-linked-item' : ''
                        }`}
                        title={itemBlock || undefined}
                        onClick={() => onOpenCatalogueItem(it.id)}
                      >
                        {itemBlock ? (
                          <span className="list-blocked-x" title={itemBlock}>
                            ✕
                          </span>
                        ) : (
                          <button
                            type="button"
                            className={`list-check${got ? ' checked' : ''}`}
                            onClick={(ev) => {
                              ev.stopPropagation();
                              onToggleDone(it.id);
                            }}
                            title={got ? 'Mark uncollected' : 'Mark collected'}
                          >
                            <CheckIcon size={11} />
                          </button>
                        )}
                        <div className="linked-item-info">
                          <div className="linked-item-name">{it.name}</div>
                          <div className="linked-item-sub">
                            {it.subType || it.category}
                            {tag ? ` · ${tag}` : ''}
                          </div>
                        </div>
                        <span className="link-chip-meta">View →</span>
                      </div>
                    );
                  })}
                </div>
              </div>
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
                value={noteDraft}
                onChange={(e) => handleNoteChange(e.target.value)}
                placeholder="Track choices, endings, or reminders for this mission..."
              />
            </div>
          </div>
        </aside>
      )}
    </div>
  );
};
