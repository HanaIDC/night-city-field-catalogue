import React from 'react';
import type { CatalogueItem, UserEntry } from '../types';
import { CheckIcon, NoteIcon } from './Icons';

interface ItemListProps {
  items: CatalogueItem[];
  entries: Record<string, UserEntry>;
  blockedItemsById: Record<string, string>;
  selectedId: string | null;
  spoilersHidden: boolean;
  onSelect: (id: string) => void;
  onToggleCollected: (id: string) => void;
}

export const ItemList: React.FC<ItemListProps> = ({
  items,
  entries,
  blockedItemsById,
  selectedId,
  spoilersHidden,
  onSelect,
  onToggleCollected
}) => {
  if (items.length === 0) {
    return <div className="empty-state">No items match the current search and filters.</div>;
  }

  return (
    <table className="item-table">
      <thead>
        <tr>
          <th style={{ width: 34 }}></th>
          <th>Name</th>
          <th style={{ width: 170 }}>Type</th>
          <th>Quest</th>
          <th style={{ width: 115 }}>Requirement</th>
          <th style={{ width: 82 }}>Flags</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => {
          const entry = entries[item.id];
          const collected = Boolean(entry?.collected);
          const hasNote = Boolean(entry?.note && entry.note.trim().length > 0);
          const isSelected = selectedId === item.id;
          const blockReason = blockedItemsById[item.id] || '';
          const isBlocked = Boolean(blockReason);

          return (
            <tr
              key={item.id}
              data-item-id={item.id}
              data-rarity={(item.rarity || 'Common').toLowerCase()}
              className={`list-row${isSelected ? ' selected' : ''}${collected ? ' collected' : ''}${
                isBlocked ? ' blocked-row' : ''
              }`}
              title={blockReason || undefined}
              onClick={() => onSelect(item.id)}
            >
              <td>
                {isBlocked ? (
                  <span className="list-blocked-x" title={blockReason}>
                    ✕
                  </span>
                ) : (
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
                )}
              </td>
              <td className="list-name">{item.name}</td>
              <td className="list-muted">{item.subType || item.category}</td>
              <td className="list-muted">
                {item.quest ? (spoilersHidden ? 'Hidden' : item.quest) : '—'}
              </td>
              <td className="list-muted mono">{item.requirement || '—'}</td>
              <td>
                <div className="list-flags">
                  {item.missable && (
                    <span className="mini-tag" title="Missable">
                      M
                    </span>
                  )}
                  {item.phantomLiberty && (
                    <span className="mini-tag" title="Phantom Liberty">
                      PL
                    </span>
                  )}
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
  );
};
