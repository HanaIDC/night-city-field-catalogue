import React from 'react';
import type { CatalogueItem, MissableQuestGroup, UserEntry } from '../types';
import { CheckIcon, NoteIcon } from './Icons';

interface MissableViewProps {
  questGroups: MissableQuestGroup[];
  missableNotes: string[];
  itemsById: Record<string, CatalogueItem>;
  entries: Record<string, UserEntry>;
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
  selectedId,
  spoilersHidden,
  searchQuery,
  onSelect,
  onToggleCollected
}) => {
  const q = searchQuery.trim().toLowerCase();

  const filteredGroups = questGroups
    .map((group, originalIndex) => {
      const matchedItems = group.itemIds
        .map((id) => itemsById[id])
        .filter((it): it is CatalogueItem => Boolean(it))
        .filter((it) => {
          if (!q) return true;
          const note = (entries[it.id]?.note || '').toLowerCase();
          return (
            it.name.toLowerCase().includes(q) ||
            group.quest.toLowerCase().includes(q) ||
            note.includes(q)
          );
        });
      return { ...group, originalIndex, matchedItems };
    })
    .filter((g) => g.matchedItems.length > 0);

  return (
    <div className="missable-wrap">
      {missableNotes.length > 0 && (
        <div className="missable-notes">
          {missableNotes.map((line, idx) => (
            <div key={idx}>
              {spoilersHidden && idx > 0
                ? 'Spoiler mode active — post-quest recovery note hidden.'
                : line}
            </div>
          ))}
        </div>
      )}

      {filteredGroups.length === 0 ? (
        <div className="empty-state">No missable items match the current search.</div>
      ) : (
        filteredGroups.map((group) => {
          const doneCount = group.matchedItems.filter(
            (it) => entries[it.id]?.collected
          ).length;

          return (
            <section key={group.quest} className="missable-quest-card">
              <div className="missable-quest-header">
                <div className="missable-quest-left">
                  <span className="missable-quest-num">
                    {String(group.originalIndex + 1).padStart(2, '0')}
                  </span>
                  <span className="missable-quest-name">
                    {spoilersHidden
                      ? `Quest ${String(group.originalIndex + 1).padStart(2, '0')} (Hidden)`
                      : group.quest}
                  </span>
                </div>
                <span className="cat-count">
                  {doneCount}/{group.matchedItems.length}
                </span>
              </div>

              {group.note && !spoilersHidden && (
                <div className="missable-quest-note">{group.note}</div>
              )}

              <div>
                {group.matchedItems.map((item) => {
                  const entry = entries[item.id];
                  const collected = Boolean(entry?.collected);
                  const hasNote = Boolean(entry?.note && entry.note.trim().length > 0);
                  const isSelected = selectedId === item.id;

                  return (
                    <div
                      key={item.id}
                      data-item-id={item.id}
                      className={`missable-item-row${isSelected ? ' selected' : ''}${
                        collected ? ' collected' : ''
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

                      <div className="missable-item-main">
                        <div className="missable-item-name">{item.name}</div>
                        <div className="missable-item-sub">
                          {item.category}
                          {item.subType ? ` · ${item.subType}` : ''}
                        </div>
                      </div>

                      {hasNote && (
                        <span className="note-marker" title="Has side note">
                          <NoteIcon size={13} />
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
};
