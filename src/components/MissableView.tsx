import React, { useMemo, useState } from 'react';
import type { CatalogueItem, MissableQuestGroup, UserEntry } from '../types';
import { CategoryIcon, CheckIcon, NoteIcon } from './Icons';
import cardBackdropUrl from '../assets/card-backdrop.jpg';

interface MissableViewProps {
  questGroups: MissableQuestGroup[];
  missableNotes: string[];
  itemsById: Record<string, CatalogueItem>;
  entries: Record<string, UserEntry>;
  picVersions: Record<string, number>;
  selectedId: string | null;
  spoilersHidden: boolean;
  searchQuery: string;
  onSelect: (id: string) => void;
  onToggleCollected: (id: string) => void;
}

export const MissableView: React.FC<MissableViewProps> = ({
  questGroups,
  missableNotes,
  itemsById,
  entries,
  picVersions,
  selectedId,
  spoilersHidden,
  searchQuery,
  onSelect,
  onToggleCollected
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'left' | 'done'>('all');
  const q = searchQuery.trim().toLowerCase();

  const { filteredGroups, totalItems, doneItems, permanentCount } = useMemo(() => {
    let total = 0;
    let done = 0;
    let perm = 0;

    const mapped = questGroups
      .map((group, originalIndex) => {
        const allValid = group.itemIds
          .map((id) => itemsById[id])
          .filter((it): it is CatalogueItem => Boolean(it));

        for (const it of allValid) {
          total += 1;
          if (entries[it.id]?.collected) done += 1;
          if (!it.dogtownVendorAvailable) perm += 1;
        }

        const matchedItems = allValid.filter((it) => {
          const isDone = Boolean(entries[it.id]?.collected);
          if (statusFilter === 'left' && isDone) return false;
          if (statusFilter === 'done' && !isDone) return false;
          if (!q) return true;
          const note = (entries[it.id]?.note || '').toLowerCase();
          return (
            it.name.toLowerCase().includes(q) ||
            group.quest.toLowerCase().includes(q) ||
            note.includes(q)
          );
        });

        return {
          ...group,
          originalIndex,
          allValid,
          matchedItems
        };
      })
      .filter((g) => g.matchedItems.length > 0);

    return {
      filteredGroups: mapped,
      totalItems: total,
      doneItems: done,
      permanentCount: perm
    };
  }, [entries, itemsById, q, questGroups, statusFilter]);

  const leftItems = Math.max(0, totalItems - doneItems);

  return (
    <div className="miss-page">
      {/* Clear, Plain-English Top Bar */}
      <div className="miss-toolbar">
        <div className="miss-toolbar-info">
          <div className="miss-toolbar-headline">
            <strong>{leftItems === 0 ? 'All missable items collected' : `${leftItems} missable left`}</strong>
            <span className="miss-toolbar-sep">·</span>
            <span className="mono">
              {doneItems}/{totalItems} done
            </span>
            {permanentCount > 0 && (
              <>
                <span className="miss-toolbar-sep">·</span>
                <span className="miss-perm-hint">
                  {permanentCount} permanently missable (not sold in Dogtown)
                </span>
              </>
            )}
          </div>
          {missableNotes.length > 0 && !spoilersHidden && (
            <div className="miss-toolbar-note">
              Play through these quests in order. Items tagged <strong>Dogtown Vendor</strong> can
              still be bought from Herold Lowe (Phantom Liberty) if missed; items tagged{' '}
              <strong>Permanent Miss</strong> cannot be recovered.
            </div>
          )}
        </div>

        <div className="segmented" role="group" aria-label="Missable status filter">
          {(
            [
              ['all', 'All'],
              ['left', 'Left'],
              ['done', 'Collected']
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              className={`seg-btn${statusFilter === val ? ' active' : ''}`}
              onClick={() => setStatusFilter(val)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filteredGroups.length === 0 ? (
        <div className="empty-state">No missable items match the current filter.</div>
      ) : (
        <div className="miss-timeline">
          {filteredGroups.map((group) => {
            const groupDone = group.allValid.filter((it) => entries[it.id]?.collected).length;
            const groupComplete = group.allValid.length > 0 && groupDone >= group.allValid.length;

            return (
              <section
                key={group.quest}
                className={`miss-card${groupComplete ? ' is-complete' : ''}`}
              >
                <div className="miss-card-head">
                  <div className="miss-card-head-left">
                    <span className="miss-step-num mono">
                      {String(group.originalIndex + 1).padStart(2, '0')}
                    </span>
                    <div className="miss-card-head-text">
                      <div className="miss-quest-title">
                        {spoilersHidden
                          ? `Quest ${String(group.originalIndex + 1).padStart(2, '0')} (Hidden)`
                          : group.quest}
                      </div>
                      {group.note && !spoilersHidden && (
                        <div className="miss-quest-note">{group.note}</div>
                      )}
                    </div>
                  </div>
                  <span className="miss-group-count mono">
                    {groupDone}/{group.allValid.length}
                  </span>
                </div>

                <div className="miss-card-items">
                  {group.matchedItems.map((item) => {
                    const entry = entries[item.id];
                    const collected = Boolean(entry?.collected);
                    const hasNote = Boolean(entry?.note && entry.note.trim().length > 0);
                    const isSelected = selectedId === item.id;
                    const picture = entry?.picture || '';
                    const v = picVersions[item.id] || 0;

                    return (
                      <div
                        key={item.id}
                        data-item-id={item.id}
                        className={`miss-item-row${isSelected ? ' selected' : ''}${
                          collected ? ' is-done' : ''
                        }`}
                        onClick={() => onSelect(item.id)}
                      >
                        <button
                          type="button"
                          className={`list-check${collected ? ' checked' : ''}`}
                          title={collected ? 'Mark uncollected' : 'Mark collected'}
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleCollected(item.id);
                          }}
                        >
                          <CheckIcon size={11} />
                        </button>

                        <div className="miss-thumb">
                          <img
                            src={cardBackdropUrl}
                            alt=""
                            aria-hidden="true"
                            className="miss-thumb-bg"
                          />
                          {picture ? (
                            <img
                              src={`cp-pic://${encodeURIComponent(picture)}?v=${v}`}
                              alt={item.name}
                              className="miss-thumb-fg"
                              loading="lazy"
                            />
                          ) : (
                            <CategoryIcon category={item.category} size={16} className="miss-thumb-icon" />
                          )}
                        </div>

                        <div className="miss-item-info">
                          <div className="miss-item-name">{item.name}</div>
                          <div className="miss-item-sub">
                            {item.category}
                            {item.subType ? ` · ${item.subType}` : ''}
                            {item.stashWall ? " · V's Stash Wall" : ''}
                          </div>
                        </div>

                        <div className="miss-item-right">
                          {item.dogtownVendorAvailable ? (
                            <span
                              className="mj-tag is-cyan"
                              title="If missed, you can still buy this from Herold Lowe in Dogtown (Phantom Liberty)"
                            >
                              Dogtown Vendor
                            </span>
                          ) : (
                            <span
                              className="mj-tag is-danger"
                              title="Cannot be recovered later — grab it during this quest!"
                            >
                              Permanent Miss
                            </span>
                          )}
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
  );
};
