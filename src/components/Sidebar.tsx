import React, { useState } from 'react';
import type { CatalogueItem, Category, UserEntry } from '../types';
import { ChevronIcon } from './Icons';
import { TriFilterButton, type TriFilterState } from './TriFilterButton';

export interface FilterState {
  category: Category | 'All';
  subType: string;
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

const CATEGORIES: Category[] = ['Weapons', 'Vehicles', 'Pets', 'Clothes', 'Capacity Shards'];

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
    Vehicles: false,
    Clothes: false
  });

  const obtainableItems = items.filter((it) => !blockedItemsById?.[it.id]);
  const totalCount = obtainableItems.length;
  const totalCollected = obtainableItems.filter((it) => entries[it.id]?.collected).length;
  const pct = totalCount > 0 ? Math.round((totalCollected / totalCount) * 100) : 0;

  const getCategoryStats = (cat: Category) => {
    const list = items.filter((i) => i.category === cat);
    const availList = list.filter((i) => !blockedItemsById?.[i.id]);
    const done = availList.filter((i) => entries[i.id]?.collected).length;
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
    return { done, total: availList.length, subTypes };
  };

  const hasActiveFilters =
    filters.category !== 'All' ||
    filters.subType !== '' ||
    filters.collectedStatus !== 'all' ||
    filters.missableOnly !== 'off' ||
    filters.choiceLockedOnly !== 'off' ||
    filters.phantomLibertyOnly !== 'off' ||
    filters.stashWallOnly !== 'off' ||
    filters.dogtownVendorOnly !== 'off' ||
    filters.blockedOnly !== 'off' ||
    filters.hasNoteOnly !== 'off';

  const wallTotal = items.filter((i) => i.stashWall).length;
  const wallDone = items.filter((i) => i.stashWall && entries[i.id]?.collected).length;

  return (
    <aside className="sidebar" aria-label="Categories and filters">
      <div>
        <div className="sidebar-section-label">Progress</div>
        <div className="progress-box">
          <div className="progress-row">
            <span key={totalCollected} className="progress-big ticker-flip">
              {totalCollected} / {totalCount}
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
        <div className="sidebar-section-label">Categories</div>
        <div className="cat-list">
          <div className="cat-row">
            <span style={{ width: 18 }} />
            <button
              type="button"
              className={`cat-btn${filters.category === 'All' ? ' active' : ''}`}
              onClick={() => onChangeFilters({ category: 'All', subType: '' })}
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
                    onClick={() => onChangeFilters({ category: cat, subType: '' })}
                  >
                    <span>{cat}</span>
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
          <span>Filters</span>
          <span className="filter-hint">✓ on · ✕ cut</span>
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
            label={`Stash Wall (${wallDone}/${wallTotal})`}
            state={filters.stashWallOnly}
            onToggle={(stashWallOnly) => onChangeFilters({ stashWallOnly })}
            title="Weapons displayed on V's apartment Stash Wall"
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

          {hasActiveFilters && (
            <button type="button" className="clear-filters-btn" onClick={onResetFilters}>
              Clear filters
            </button>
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
