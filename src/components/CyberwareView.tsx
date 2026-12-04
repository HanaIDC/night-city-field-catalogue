import React, { useEffect, useMemo, useRef, useState } from 'react';
import { usePersistedState } from '../utils/usePersistedState';
import type { CyberwareItem, CyberwareSlot, CyberwareTier, Rarity, SortMode, UserEntry } from '../types';
import { CheckIcon, CloseIcon, NoteIcon } from './Icons';

interface CyberwareViewProps {
  items: CyberwareItem[];
  entries: Record<string, UserEntry>;
  maxCapacity: number;
  perkAmbidextrous: boolean;
  perkLicenseToChrome: boolean;
  searchQuery: string;
  onChangeMaxCapacity: (next: number) => void;
  onChangePerks: (patch: { perkAmbidextrous?: boolean; perkLicenseToChrome?: boolean }) => void;
  onToggleEquipped: (id: string) => void;
  onReplaceEquipped: (unequipIds: string[], equipId: string) => void;
  onNotify: (msg: string) => void;
  onChangeTier: (id: string, tier: CyberwareTier) => Promise<void>;
  onSaveNote: (id: string, note: string) => Promise<void>;
}

function getAvailableTiers(cw: CyberwareItem): CyberwareTier[] {
  if (cw.availableTiers && cw.availableTiers.length > 0) return cw.availableTiers;
  return cw.iconic ? ['T5', 'T5+', 'T5++'] : ['T1', 'T2', 'T3', 'T4', 'T5', 'T5+', 'T5++'];
}

function getScaledStats(
  cw: CyberwareItem,
  tier: CyberwareTier
): { capacity: number; ram: number; capBonus: number } {
  const capBonus = cw.tierCapBonus?.[tier] ?? 0;
  const capacity = cw.tierCapacity?.[tier] ?? cw.capacity;
  const ram = cw.tierRam?.[tier] ?? cw.ram;
  return { capacity, ram, capBonus };
}

function getSlotLimit(
  slot: CyberwareSlot,
  perkAmbidextrous: boolean,
  perkLicenseToChrome: boolean
): number {
  switch (slot) {
    case 'Operating System':
    case 'Arms':
    case 'Face':
    case 'Legs':
      return 1;
    case 'Hands':
      return perkAmbidextrous ? 2 : 1;
    case 'Skeleton':
      return perkLicenseToChrome ? 3 : 2;
    case 'Frontal Cortex':
    case 'Nervous System':
    case 'Circulatory System':
    case 'Integumentary System':
      return 3;
  }
}

const TIERS: Array<{ id: CyberwareTier; rarity: Rarity; label: string; unlock: string }> = [
  { id: 'T1', rarity: 'Common', label: 'Tier 1 · Common', unlock: 'Lvl 1+' },
  { id: 'T1+', rarity: 'Common', label: 'Tier 1+ · Common', unlock: 'Upgrade' },
  { id: 'T2', rarity: 'Uncommon', label: 'Tier 2 · Uncommon', unlock: 'Lvl 10+' },
  { id: 'T2+', rarity: 'Uncommon', label: 'Tier 2+ · Uncommon', unlock: 'Upgrade' },
  { id: 'T3', rarity: 'Rare', label: 'Tier 3 · Rare', unlock: 'Lvl 20+' },
  { id: 'T3+', rarity: 'Rare', label: 'Tier 3+ · Rare', unlock: 'Upgrade' },
  { id: 'T4', rarity: 'Epic', label: 'Tier 4 · Epic', unlock: 'Lvl 30+' },
  { id: 'T4+', rarity: 'Epic', label: 'Tier 4+ · Epic', unlock: 'Upgrade' },
  { id: 'T5', rarity: 'Legendary', label: 'Tier 5 · Legendary', unlock: 'Lvl 40+' },
  { id: 'T5+', rarity: 'Legendary', label: 'Tier 5+ · Legendary', unlock: 'Upgrade' },
  { id: 'T5++', rarity: 'Legendary', label: 'Tier 5++ · Legendary', unlock: 'Max (PL)' }
];

function rarityForTier(tier: CyberwareTier | '' | undefined, fallback: Rarity): Rarity {
  const found = TIERS.find((t) => t.id === tier);
  return found ? found.rarity : fallback;
}

function defaultTierForRarity(r: Rarity): CyberwareTier {
  switch (r) {
    case 'Common':
      return 'T1';
    case 'Uncommon':
      return 'T2';
    case 'Rare':
      return 'T3';
    case 'Epic':
      return 'T4';
    default:
      return 'T5';
  }
}

const LEFT_SLOTS: CyberwareSlot[] = [
  'Frontal Cortex',
  'Operating System',
  'Face',
  'Nervous System',
  'Circulatory System'
];

const RIGHT_SLOTS: CyberwareSlot[] = [
  'Arms',
  'Hands',
  'Skeleton',
  'Integumentary System',
  'Legs'
];

const ALL_SLOTS: CyberwareSlot[] = [...LEFT_SLOTS, ...RIGHT_SLOTS];
const EMPTY_ENTRY: UserEntry = { collected: false, note: '', picture: '' };

export const CyberwareView: React.FC<CyberwareViewProps> = ({
  items,
  entries,
  maxCapacity,
  perkAmbidextrous,
  perkLicenseToChrome,
  searchQuery,
  onChangeMaxCapacity,
  onChangePerks,
  onToggleEquipped,
  onReplaceEquipped,
  onNotify,
  onChangeTier,
  onSaveNote
}) => {
  const [slotFilter, setSlotFilter] = usePersistedState<CyberwareSlot | 'All'>('chrome_slot', 'All');
  const [sortMode, setSortMode] = usePersistedState<SortMode>('chrome_sort', 'order');
  const [equipStatus, setEquipStatus] = usePersistedState<'all' | 'equipped' | 'unequipped'>('chrome_equip', 'all');
  const [iconicOnly, setIconicOnly] = usePersistedState('chrome_iconic', false);
  const [plOnly, setPlOnly] = usePersistedState('chrome_pl', false);
  const [selectedId, setSelectedId] = useState<string | null>(items[0]?.id || null);

  const equippedItems = useMemo(
    () => items.filter((it) => entries[it.id]?.collected),
    [entries, items]
  );

  const equippedBySlot = useMemo(() => {
    const map: Record<string, CyberwareItem[]> = {};
    for (const slot of ALL_SLOTS) map[slot] = [];
    for (const it of equippedItems) {
      if (map[it.slot]) map[it.slot].push(it);
    }
    return map;
  }, [equippedItems]);

  const activeSlotsCount = ALL_SLOTS.filter((s) => equippedBySlot[s].length > 0).length;
  const activeOS = equippedBySlot['Operating System']?.[0] || null;

  const getItemTier = (cw: CyberwareItem): CyberwareTier => {
    const valid = getAvailableTiers(cw);
    const saved = entries[cw.id]?.tier as CyberwareTier | undefined;
    if (saved && valid.includes(saved)) return saved;
    const def = defaultTierForRarity(cw.rarity);
    return valid.includes(def) ? def : valid[0];
  };

  const chromeCompressorBonus = equippedItems.reduce(
    (sum, i) => sum + getScaledStats(i, getItemTier(i)).capBonus,
    0
  );
  const effectiveMaxCap = maxCapacity + chromeCompressorBonus;
  const usedCapacity = equippedItems.reduce(
    (sum, i) => sum + getScaledStats(i, getItemTier(i)).capacity,
    0
  );
  const totalRamBonus = equippedItems.reduce(
    (sum, i) => sum + getScaledStats(i, getItemTier(i)).ram,
    0
  );
  const capPct =
    effectiveMaxCap > 0 ? Math.min(100, Math.round((usedCapacity / effectiveMaxCap) * 100)) : 0;
  const overCap = usedCapacity > effectiveMaxCap;

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = items.filter((it) => {
      if (slotFilter !== 'All' && it.slot !== slotFilter) return false;
      const eq = Boolean(entries[it.id]?.collected);
      const note = entries[it.id]?.note || '';
      if (equipStatus === 'equipped' && !eq) return false;
      if (equipStatus === 'unequipped' && eq) return false;
      if (iconicOnly && !it.iconic) return false;
      if (plOnly && !it.phantomLiberty) return false;
      if (q) {
        const hit =
          it.name.toLowerCase().includes(q) ||
          it.slot.toLowerCase().includes(q) ||
          it.subType.toLowerCase().includes(q) ||
          it.effect.toLowerCase().includes(q) ||
          note.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
    if (sortMode === 'az') return [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sortMode === 'za') return [...list].sort((a, b) => b.name.localeCompare(a.name));
    return list;
  }, [entries, equipStatus, iconicOnly, items, plOnly, searchQuery, slotFilter, sortMode]);

  const selectedItem = useMemo(
    () => (selectedId ? items.find((i) => i.id === selectedId) || null : null),
    [items, selectedId]
  );
  const selectedEntry = selectedItem ? entries[selectedItem.id] || EMPTY_ENTRY : EMPTY_ENTRY;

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
  }, [selectedItem?.id, selectedEntry.note]);

  const handleNoteChange = (val: string) => {
    if (!selectedItem) return;
    setNoteDraft(val);
    setSaveState('saving');
    if (timerRef.current) window.clearTimeout(timerRef.current);
    const id = selectedItem.id;
    timerRef.current = window.setTimeout(async () => {
      timerRef.current = null;
      await onSaveNote(id, val);
      setSaveState('saved');
    }, 250);
  };

  const handleEquipClick = (cw: CyberwareItem) => {
    const isCurrentlyEquipped = Boolean(entries[cw.id]?.collected);
    if (isCurrentlyEquipped) {
      onToggleEquipped(cw.id);
      return;
    }

    const slotEquipped = equippedBySlot[cw.slot] || [];
    const limit = getSlotLimit(cw.slot, perkAmbidextrous, perkLicenseToChrome);

    if (slotEquipped.length < limit) {
      onToggleEquipped(cw.id);
      return;
    }

    // For 1-slot zones (Operating System, Arms, Face, Legs, or base Hands), swap cleanly!
    if (limit === 1) {
      onReplaceEquipped(
        slotEquipped.map((i) => i.id),
        cw.id
      );
      onNotify(`Replaced ${slotEquipped[0].name} in ${cw.slot}.`);
      return;
    }

    const hint =
      cw.slot === 'Skeleton' && !perkLicenseToChrome
        ? ' Enable "License to Chrome" for a 3rd slot or unequip one.'
        : ' Unequip one first.';
    onNotify(`${cw.slot} is full (${slotEquipped.length}/${limit}).${hint}`);
  };

  const renderSlotNode = (slot: CyberwareSlot) => {
    const eqList = equippedBySlot[slot] || [];
    const slotCap = eqList.reduce((s, i) => s + i.capacity, 0);
    const limit = getSlotLimit(slot, perkAmbidextrous, perkLicenseToChrome);
    const isActive = slotFilter === slot;
    const hasEquipped = eqList.length > 0;
    const isOverSlotLimit = eqList.length > limit;

    return (
      <button
        key={slot}
        type="button"
        className={`cw-slot-card${isActive ? ' selected' : ''}${hasEquipped ? ' equipped' : ''}`}
        onClick={() => setSlotFilter((prev) => (prev === slot ? 'All' : slot))}
      >
        <div className="cw-slot-head">
          <span className="cw-slot-name">{slot}</span>
          <span
            className="cw-slot-cap mono"
            style={{ color: isOverSlotLimit ? 'var(--danger)' : undefined }}
          >
            {eqList.length}/{limit}
            {slotCap > 0 ? ` · ${slotCap}` : ''}
          </span>
        </div>
        <div className="cw-slot-items">
          {eqList.length === 0 ? (
            <span className="cw-slot-empty">Click to browse {slot.toLowerCase()}</span>
          ) : (
            eqList.map((it) => {
              const t = entries[it.id]?.tier || defaultTierForRarity(it.rarity);
              return (
                <span key={it.id} className="cw-slot-chip">
                  {it.name} <span className="mono" style={{ opacity: 0.7 }}>({t})</span>
                </span>
              );
            })
          )}
        </div>
      </button>
    );
  };

  return (
    <div className="workspace" style={{ flex: 1 }}>
      <aside className="sidebar" aria-label="Cyberware capacity and filters">
        <div>
          <div className="sidebar-section-label">Cyberware Capacity</div>
          <div className="progress-box">
            <div className="progress-row">
              <span
                className="progress-big"
                style={{ color: overCap ? 'var(--danger)' : undefined }}
              >
                {usedCapacity} / {effectiveMaxCap}
              </span>
              <span className="progress-pct">{capPct}%</span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{
                  width: `${capPct}%`,
                  background: overCap ? 'var(--danger)' : undefined
                }}
              />
            </div>
            <div className="cap-meta-row">
              <span>Base limit:</span>
              <input
                type="number"
                className="cap-input mono"
                min={50}
                max={600}
                step={10}
                value={maxCapacity}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (!Number.isNaN(v) && v >= 50 && v <= 600) onChangeMaxCapacity(v);
                }}
              />
            </div>
            {chromeCompressorBonus > 0 && (
              <div className="cap-note">+{chromeCompressorBonus} capacity (Chrome Compressor)</div>
            )}
            <div className="cap-ram-row">
              <span>Net RAM:</span>
              <span className="mono" style={{ color: 'var(--text-primary)' }}>
                {totalRamBonus >= 0 ? `+${totalRamBonus}` : totalRamBonus} RAM
              </span>
            </div>
            <div className="cap-ram-row">
              <span>Active slots:</span>
              <span className="mono" style={{ color: 'var(--text-primary)' }}>
                {activeSlotsCount} / 10
              </span>
            </div>
          </div>
        </div>

        <div>
          <div className="sidebar-section-label">Slot Perks</div>
          <div className="filter-group">
            <label className="check-filter" title="Unlocks 2nd Hands cyberware slot">
              <input
                type="checkbox"
                checked={perkAmbidextrous}
                onChange={(e) => onChangePerks({ perkAmbidextrous: e.target.checked })}
              />
              <span>Ambidextrous (Hands 2)</span>
            </label>
            <label className="check-filter" title="Unlocks 3rd Skeleton cyberware slot">
              <input
                type="checkbox"
                checked={perkLicenseToChrome}
                onChange={(e) => onChangePerks({ perkLicenseToChrome: e.target.checked })}
              />
              <span>License to Chrome (Skel 3)</span>
            </label>
          </div>
        </div>

        <div>
          <div className="sidebar-section-label">Filters</div>
          <div className="filter-group">
            <div className="status-pills" role="group" aria-label="Equip filter">
              {(
                [
                  ['all', 'All'],
                  ['unequipped', 'Un eq.'],
                  ['equipped', 'Equip']
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  className={`status-pill${equipStatus === val ? ' active' : ''}`}
                  onClick={() => setEquipStatus(val)}
                >
                  {label}
                </button>
              ))}
            </div>
            <label className="check-filter">
              <input
                type="checkbox"
                checked={iconicOnly}
                onChange={(e) => setIconicOnly(e.target.checked)}
              />
              <span>Iconic only</span>
            </label>
            <label className="check-filter">
              <input
                type="checkbox"
                checked={plOnly}
                onChange={(e) => setPlOnly(e.target.checked)}
              />
              <span>Phantom Liberty</span>
            </label>
            {slotFilter !== 'All' && (
              <button
                type="button"
                className="clear-filters-btn"
                onClick={() => setSlotFilter('All')}
              >
                Show all slots
              </button>
            )}
          </div>
        </div>

        <div className="sidebar-footer">
          <span>Active OS:</span>
          <span style={{ color: 'var(--text-primary)' }}>
            {activeOS ? activeOS.name : 'None equipped'}
          </span>
        </div>
      </aside>

      <main className="main-area">
        <div className="main-header">
          <div className="main-title">
            <span>Ripperdoc Loadout Schematic</span>
            {slotFilter !== 'All' && <span className="main-subtitle">/ {slotFilter}</span>}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="segmented" role="group" aria-label="Sort cyberware">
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
            <div className="main-meta">
              {filtered.length} shown · {equippedItems.length} equipped
            </div>
          </div>
        </div>

        <div className="main-scroll">
          {/* Technical Anatomical Loadout Schematic */}
          <section className="cw-schematic" aria-label="Anatomical cyberware slot diagram">
            <div className="cw-slot-col">{LEFT_SLOTS.map(renderSlotNode)}</div>

            <div className="cw-body-center">
              <svg
                viewBox="0 0 180 340"
                className="cw-silhouette-svg"
                aria-hidden="true"
              >
                {/* Clean technical anatomical frame */}
                <circle cx="90" cy="40" r="21" className="cw-body-line" />
                <path
                  d="M78 61 L78 72 L52 84 L38 148 L48 152 L60 104 L64 166 L58 256 L54 322 L74 322 L82 232 L90 202 L98 232 L106 322 L126 322 L122 256 L116 166 L120 104 L132 152 L142 148 L128 84 L102 72 L102 61"
                  className="cw-body-line"
                />
                {/* Spine / Neural line */}
                <line x1="90" y1="62" x2="90" y2="188" className="cw-spine-line" />

                {/* Interactive body zone nodes */}
                {[
                  { slot: 'Frontal Cortex' as CyberwareSlot, cx: 83, cy: 31 },
                  { slot: 'Face' as CyberwareSlot, cx: 97, cy: 40 },
                  { slot: 'Operating System' as CyberwareSlot, cx: 90, cy: 84 },
                  { slot: 'Circulatory System' as CyberwareSlot, cx: 80, cy: 112 },
                  { slot: 'Nervous System' as CyberwareSlot, cx: 90, cy: 136 },
                  { slot: 'Skeleton' as CyberwareSlot, cx: 102, cy: 122 },
                  { slot: 'Integumentary System' as CyberwareSlot, cx: 90, cy: 162 },
                  { slot: 'Arms' as CyberwareSlot, cx: 130, cy: 116 },
                  { slot: 'Hands' as CyberwareSlot, cx: 138, cy: 150 },
                  { slot: 'Legs' as CyberwareSlot, cx: 112, cy: 266 }
                ].map((node) => {
                  const hasEq = (equippedBySlot[node.slot] || []).length > 0;
                  const isSel = slotFilter === node.slot;
                  return (
                    <g
                      key={node.slot}
                      className={`cw-node${hasEq ? ' equipped' : ''}${isSel ? ' selected' : ''}`}
                      onClick={() =>
                        setSlotFilter((prev) => (prev === node.slot ? 'All' : node.slot))
                      }
                    >
                      <title>{node.slot}</title>
                      <circle cx={node.cx} cy={node.cy} r={isSel ? 6.5 : 4.5} />
                    </g>
                  );
                })}
              </svg>
              <div className="cw-body-caption mono">
                {overCap ? 'OVER CAPACITY' : `CAP ${usedCapacity}/${effectiveMaxCap}`}
              </div>
            </div>

            <div className="cw-slot-col">{RIGHT_SLOTS.map(renderSlotNode)}</div>
          </section>

          {/* Filtered Cyberware Catalogue Table */}
          {filtered.length === 0 ? (
            <div className="empty-state">No cyberware matches the current filters.</div>
          ) : (
            <table className="item-table" style={{ marginTop: 14 }}>
              <thead>
                <tr>
                  <th style={{ width: 34 }}></th>
                  <th>Cyberware</th>
                  <th style={{ width: 145 }}>Slot</th>
                  <th style={{ width: 68 }}>Tier</th>
                  <th style={{ width: 76 }}>Cap</th>
                  <th style={{ width: 72 }}>RAM</th>
                  <th style={{ width: 78 }}>Flags</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((cw) => {
                  const e = entries[cw.id];
                  const eq = Boolean(e?.collected);
                  const hasNote = Boolean(e?.note && e.note.trim().length > 0);
                  const isSel = selectedId === cw.id;
                  const activeTier = getItemTier(cw);
                  const activeRarity = rarityForTier(e?.tier, cw.rarity);
                  const scaled = getScaledStats(cw, activeTier);

                  return (
                    <tr
                      key={cw.id}
                      data-rarity={activeRarity.toLowerCase()}
                      className={`list-row${isSel ? ' selected' : ''}${eq ? ' collected' : ''}`}
                      onClick={() => setSelectedId(cw.id)}
                    >
                      <td>
                        <button
                          type="button"
                          className={`list-check${eq ? ' checked' : ''}`}
                          title={eq ? 'Unequip from build' : 'Equip in build'}
                          onClick={(ev) => {
                            ev.stopPropagation();
                            handleEquipClick(cw);
                          }}
                        >
                          <CheckIcon size={11} />
                        </button>
                      </td>
                      <td className="list-name">{cw.name}</td>
                      <td className="list-muted">{cw.slot}</td>
                      <td>
                        <span className={`rarity-pill rarity-${activeRarity.toLowerCase()} mono`}>
                          {activeTier}
                        </span>
                      </td>
                      <td className="mono">
                        {scaled.capBonus > 0 ? `+${scaled.capBonus}` : scaled.capacity}
                      </td>
                      <td className="mono list-muted">
                        {scaled.ram === 0
                          ? '—'
                          : scaled.ram > 0
                            ? `+${scaled.ram}`
                            : scaled.ram}
                      </td>
                      <td>
                        <div className="list-flags">
                          {cw.iconic && <span className="mini-tag">IC</span>}
                          {cw.phantomLiberty && <span className="mini-tag">PL</span>}
                          {hasNote && (
                            <span className="note-marker" title="Has side note">
                              <NoteIcon size={13} />
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </main>

      {selectedItem && (
        <aside className="inspector" aria-label="Cyberware details">
          <div className="inspector-top">
            <span className="inspector-breadcrumb">
              {selectedItem.slot} / {selectedItem.subType}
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

          <div className="inspector-scroll">
            <div className="inspector-title-row">
              <h2 className="inspector-name">{selectedItem.name}</h2>
              <button
                type="button"
                className={`collected-toggle${selectedEntry.collected ? ' checked' : ''}`}
                onClick={() => handleEquipClick(selectedItem)}
              >
                <CheckIcon size={13} />
                {selectedEntry.collected ? 'Equipped' : 'Equip'}
              </button>
            </div>

            <div className="section-block">
              <div className="section-heading">
                <span>Select Tier &amp; Stats</span>
                <span className="save-status">
                  {(() => {
                    const valid = getAvailableTiers(selectedItem);
                    return valid.length === 3 && valid[0] === 'T5'
                      ? 'Tier 5+ only'
                      : `${valid[0]} – ${valid[valid.length - 1]}`;
                  })()}
                </span>
              </div>
              <div className="tier-table-wrap" role="radiogroup" aria-label="Select cyberware tier">
                <div className="tier-table-head">
                  <span>Tier</span>
                  <span>Cap</span>
                  <span>RAM</span>
                  <span style={{ textAlign: 'right' }}>Effect / Unlock</span>
                </div>
                {TIERS.filter((t) => getAvailableTiers(selectedItem).includes(t.id)).map((t) => {
                  const currentTier = getItemTier(selectedItem);
                  const active = currentTier === t.id;
                  const stats = getScaledStats(selectedItem, t.id);
                  const shortStat = selectedItem.tierShortStat?.[t.id];
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      className={`tier-row${active ? ' active' : ''}`}
                      onClick={() => onChangeTier(selectedItem.id, t.id)}
                    >
                      <span className="tier-row-name">
                        <span
                          className={`tier-dot rarity-dot-${t.rarity.toLowerCase()}`}
                          aria-hidden="true"
                        />
                        <span className="mono" style={{ fontWeight: 600 }}>
                          {t.id}
                        </span>
                        <span className="tier-row-rarity">{t.rarity}</span>
                      </span>
                      <span className="mono">
                        {stats.capBonus > 0 ? `+${stats.capBonus}` : stats.capacity}
                      </span>
                      <span className="mono">
                        {stats.ram === 0
                          ? '—'
                          : stats.ram > 0
                            ? `+${stats.ram}`
                            : stats.ram}
                      </span>
                      <span className="tier-row-unlock mono">
                        {shortStat || t.unlock}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {(() => {
              const selTier = getItemTier(selectedItem);
              const selScaled = getScaledStats(selectedItem, selTier);
              return (
                <table className="meta-table">
                  <tbody>
                    <tr>
                      <th>Slot</th>
                      <td>{selectedItem.slot}</td>
                    </tr>
                    <tr>
                      <th>{selScaled.capBonus > 0 ? 'Capacity Bonus' : 'Capacity Cost'}</th>
                      <td className="mono">
                        {selScaled.capBonus > 0
                          ? `+${selScaled.capBonus} (${selTier})`
                          : selScaled.capacity}
                      </td>
                    </tr>
                    <tr>
                      <th>RAM ({selTier})</th>
                      <td className="mono">
                        {selScaled.ram === 0
                          ? '—'
                          : selScaled.ram > 0
                            ? `+${selScaled.ram} RAM`
                            : `${selScaled.ram} RAM`}
                      </td>
                    </tr>
                    <tr>
                      <th>Iconic</th>
                      <td>{selectedItem.iconic ? 'Yes' : 'No'}</td>
                    </tr>
                    <tr>
                      <th>Phantom Liberty</th>
                      <td>{selectedItem.phantomLiberty ? 'Yes' : 'No'}</td>
                    </tr>
                  </tbody>
                </table>
              );
            })()}

            <div className="section-block">
              <div className="section-heading">
                <span>What it does ({getItemTier(selectedItem)})</span>
              </div>
              <div className="directions-box">
                <div className="guide-summary" style={{ whiteSpace: 'pre-line' }}>
                  {selectedItem.tierEffects?.[getItemTier(selectedItem)] || selectedItem.effect}
                </div>
              </div>
            </div>

            <div className="section-block">
              <div className="section-heading">
                <span>Where to get it</span>
              </div>
              <div className="directions-box">
                <div className="guide-summary">{selectedItem.whereToGet}</div>
              </div>
            </div>

            <div className="section-block">
              <div className="section-heading">
                <span>My build note</span>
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
                placeholder="Note synergies, perk requirements, or Ripperdoc tier..."
              />
            </div>
          </div>
        </aside>
      )}
    </div>
  );
};
