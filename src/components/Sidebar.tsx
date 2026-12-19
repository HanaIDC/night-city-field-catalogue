import React, { useState } from 'react';
import type { CatalogueItem, Category, UserEntry } from '../types';
import { CategoryIcon, ChevronIcon } from './Icons';
import { TriFilterButton, type TriFilterState } from './TriFilterButton';

export type WeaponSubView = 'all' | 'stash' | 'non-stash-legendary';
export type VehicleSubView = 'all' | 'quest-free' | 'autofixer';

export interface FilterState {
  category: Category | 'All';
  subType: string;
  weaponView: WeaponSubView;
  vehicleView: VehicleSubView;
  collectedStatus: 'all' | 'collected' | 'uncollected';
  missableOnly: TriFilterState;
  choiceLockedOnly: TriFilterState;
  phantomLibertyOnly: TriFilterState;
  stashWallOnly: TriFilterState;
  dogtownVendorOnly: TriFilterState;
  blockedOnly: TriFilterState;
  hasNoteOnly: TriFilterState;
}

interface SidebarProps {
  items: CatalogueItem[];
  entries: Record<string, UserEntry>;
  blockedItemsById?: Record<string, string>;
  filters: FilterState;
  onChangeFilters: (next: Partial<FilterState>) => void;
  onResetFilters: () => void;
}

const CATEGORIES: Category[] = ['Weapons', 'Vehicles', 'Capacity Shards'];

export const Sidebar: React.FC<SidebarProps> = ({
  items,
  entries,
  blockedItemsById,
  filters,
  onChangeFilters,
  onResetFilters
}) => {
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({
    Weapons: true,
    Vehicles: false
  });
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeAdvancedFilterCount = [
    filters.missableOnly,
    filters.choiceLockedOnly,
    filters.phantomLibertyOnly,
    filters.dogtownVendorOnly,
    filters.blockedOnly,
    filters.hasNoteOnly
  ].filter((v) => v !== 'off').length;

  // True 100% collectibles target: 30 V's Stash Wall weapons + obtainable Vehicles + Capacity Shards
  const goalItems = items.filter(
    (it) =>
      !blockedItemsById?.[it.id] &&
      (it.category !== 'Weapons' || Boolean(it.stashWall))
  );
  const totalCount = goalItems.length;
  const totalCollected = goalItems.filter((it) => entries[it.id]?.collected).length;

  const getCategoryStats = (cat: Category) => {
    const list = items.filter((i) => i.category === cat);
    const availList = list.filter((i) => !blockedItemsById?.[i.id]);
    // For Weapons category progress, the 100% goal is V's Stash Wall (30 guns)
    const goalList = cat === 'Weapons' ? availList.filter((i) => Boolean(i.stashWall)) : availList;
    const done = goalList.filter((i) => entries[i.id]?.collected).length;
    const subTypeOrder: string[] = [];
    for (const it of list) {
      if (it.subType && !subTypeOrder.includes(it.subType)) {
        subTypeOrder.push(it.subType);
      }
    }
    const subTypes = subTypeOrder.map((st) => {
      const stAvail = availList.filter((i) => i.subType === st);
      const stDone = stAvail.filter((i) => entries[i.id]?.collected).length;
      return { name: st, done: stDone, total: stAvail.length };
    });
    return { done, total: goalList.length, subTypes };
  };

  const hasActiveFilters =
    filters.category !== 'All' ||
    filters.subType !== '' ||
    filters.weaponView !== 'all' ||
    filters.vehicleView !== 'all' ||
    filters.collectedStatus !== 'all' ||
    filters.missableOnly !== 'off' ||
    filters.choiceLockedOnly !== 'off' ||
    filters.phantomLibertyOnly !== 'off' ||
    filters.dogtownVendorOnly !== 'off' ||
    filters.blockedOnly !== 'off' ||
    filters.hasNoteOnly !== 'off';

  return (
    <aside className="sidebar" aria-label="Categories and filters">
      <div>
        <div className="sidebar-section-label">Categories</div>
        <div className="cat-list">
          <div className="cat-row">
            <span style={{ width: 18 }} />
            <button
              type="button"
              className={`cat-btn${filters.category === 'All' ? ' active' : ''}`}
              onClick={() =>
                onChangeFilters({ category: 'All', subType: '', weaponView: 'all', vehicleView: 'all' })
              }
            >
              <span>All items</span>
              <span className="cat-count">
                {totalCollected}/{totalCount}
              </span>
            </button>
          </div>

          {CATEGORIES.map((cat) => {
            const stats = getCategoryStats(cat);
            const hasSub = stats.subTypes.length > 0;
            const isOpen = Boolean(expandedCats[cat]);
            const isCatActive = filters.category === cat && filters.subType === '';

            return (
              <React.Fragment key={cat}>
                <div className="cat-row">
                  {hasSub ? (
                    <button
                      type="button"
                      className="cat-expand"
                      aria-label={`Toggle ${cat} sub-types`}
                      onClick={() =>
                        setExpandedCats((prev) => ({ ...prev, [cat]: !prev[cat] }))
                      }
                    >
                      <ChevronIcon open={isOpen} size={11} />
                    </button>
                  ) : (
                    <span style={{ width: 18 }} />
                  )}
                  <button
                    type="button"
                    className={`cat-btn${isCatActive ? ' active' : ''}`}
                    onClick={() =>
                      onChangeFilters({
                        category: cat,
                        subType: '',
                        ...(cat !== 'Weapons' ? { weaponView: 'all' } : {}),
                        ...(cat !== 'Vehicles' ? { vehicleView: 'all' } : {})
                      })
                    }
                  >
                    <span className="cat-label-with-icon">
                      <CategoryIcon category={cat} size={14} className="cat-row-icon" />
                      <span>{cat}</span>
                    </span>
                    <span className="cat-count">
                      {stats.done}/{stats.total}
                    </span>
                  </button>
                </div>

                {hasSub && isOpen && (
                  <div className="subcat-list">
                    {stats.subTypes.map((st) => {
                      const isSubActive =
                        filters.category === cat && filters.subType === st.name;
                      return (
                        <button
                          key={st.name}
                          type="button"
                          className={`subcat-btn${isSubActive ? ' active' : ''}`}
                          onClick={() =>
                            onChangeFilters({ category: cat, subType: st.name })
                          }
                          title={st.name}
                        >
                          <span>{st.name}</span>
                          <span className="cat-count">
                            {st.done}/{st.total}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      <div>
        <div className="sidebar-section-label">
          <span>Status</span>
          {hasActiveFilters && (
            <button type="button" className="sidebar-reset-inline" onClick={onResetFilters}>
              Reset
            </button>
          )}
        </div>
        <div className="filter-group">
          <div className="status-pills" role="group" aria-label="Collected filter">
            {(
              [
                ['all', 'All'],
                ['uncollected', 'Left'],
                ['collected', 'Done']
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className={`status-pill${filters.collectedStatus === val ? ' active' : ''}`}
                onClick={() => onChangeFilters({ collectedStatus: val })}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className={`filters-drawer-toggle${filtersOpen || activeAdvancedFilterCount > 0 ? ' active' : ''}`}
            onClick={() => setFiltersOpen((o) => !o)}
            aria-expanded={filtersOpen}
          >
            <span className="cat-label-with-icon">
              <ChevronIcon open={filtersOpen} size={11} />
              <span>Filters</span>
            </span>
            {activeAdvancedFilterCount > 0 ? (
              <span className="filter-active-badge mono">{activeAdvancedFilterCount}</span>
            ) : (
              <span className="filter-hint">✓ on · ✕ cut</span>
            )}
          </button>

          {filtersOpen && (
            <div className="filters-drawer-body">
              <TriFilterButton
                label="Missable"
                state={filters.missableOnly}
                onToggle={(missableOnly) => onChangeFilters({ missableOnly })}
                title="Items that can be permanently missed"
              />

              <TriFilterButton
                label="Choice-locked"
                state={filters.choiceLockedOnly}
                onToggle={(choiceLockedOnly) => onChangeFilters({ choiceLockedOnly })}
                title="Items that depend on a specific quest choice or route"
              />

              <TriFilterButton
                label="Phantom Liberty"
                state={filters.phantomLibertyOnly}
                onToggle={(phantomLibertyOnly) => onChangeFilters({ phantomLibertyOnly })}
                title="Phantom Liberty / Dogtown items"
              />

              <TriFilterButton
                label="Dogtown Vendor (Herold)"
                state={filters.dogtownVendorOnly}
                onToggle={(dogtownVendorOnly) => onChangeFilters({ dogtownVendorOnly })}
                title="Sold by Herold Lowe at EBM Petrochem Stadium (PL)"
              />

              <TriFilterButton
                label="Blocked on playthrough"
                state={filters.blockedOnly}
                onToggle={(blockedOnly) => onChangeFilters({ blockedOnly })}
                title="Items locked out by your lifepath or recorded mission choices"
              />

              <TriFilterButton
                label="Has a side note"
                state={filters.hasNoteOnly}
                onToggle={(hasNoteOnly) => onChangeFilters({ hasNoteOnly })}
              />
            </div>
          )}
        </div>
      </div>

      <div className="sidebar-footer">
        <div className="kbd-hint">
          <span>Search</span>
          <span className="kbd">/</span>
        </div>
        <div className="kbd-hint">
          <span>Move</span>
          <span className="kbd">Arrows</span>
        </div>
        <div className="kbd-hint">
          <span>Toggle collected</span>
          <span className="kbd">Space</span>
        </div>
      </div>
    </aside>
  );
};
