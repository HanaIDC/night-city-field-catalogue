import React from 'react';
import type { CatalogueItem, UserEntry } from '../types';
import { CategoryIcon, CheckIcon, NoteIcon } from './Icons';
import cardBackdropUrl from '../assets/card-backdrop.jpg';

interface ItemGridProps {
  items: CatalogueItem[];
  entries: Record<string, UserEntry>;
  blockedItemsById: Record<string, string>;
  selectedId: string | null;
  picVersions: Record<string, number>;
  onSelect: (id: string) => void;
  onToggleCollected: (id: string) => void;
}

export const ItemGrid: React.FC<ItemGridProps> = ({
  items,
  entries,
  blockedItemsById,
  selectedId,
  picVersions,
  onSelect,
  onToggleCollected
}) => {
  if (items.length === 0) {
    return <div className="empty-state">No items match the current search and filters.</div>;
  }

  return (
    <div className="item-grid" role="grid" aria-label="Collectibles grid">
      {items.map((item) => {
        const entry = entries[item.id];
        const collected = Boolean(entry?.collected);
        const hasNote = Boolean(entry?.note && entry.note.trim().length > 0);
        const picture = entry?.picture || '';
        const isSelected = selectedId === item.id;
        const v = picVersions[item.id] || 0;
        const blockReason = blockedItemsById[item.id] || '';
        const isBlocked = Boolean(blockReason);

        return (
          <div
            key={item.id}
            data-item-id={item.id}
            data-rarity={(item.rarity || 'Common').toLowerCase()}
            className={`item-card${isSelected ? ' selected' : ''}${collected ? ' collected' : ''}${
              isBlocked ? ' blocked-card' : ''
            }`}
            title={blockReason || undefined}
            onClick={() => onSelect(item.id)}
            role="gridcell"
            aria-selected={isSelected}
          >
            <div className="card-pic-wrap">
              <img
                className="card-backdrop-img"
                src={cardBackdropUrl}
                alt=""
                aria-hidden="true"
                draggable={false}
              />
              {picture ? (
                <img
                  className="card-pic-img"
                  src={`cp-pic://${encodeURIComponent(picture)}?v=${v}`}
                  alt={item.name}
                  loading="lazy"
                />
              ) : (
                <div className="pic-placeholder">
                  <CategoryIcon category={item.category} size={22} />
                  <span className="pic-placeholder-name">{item.name}</span>
                </div>
              )}

              {isBlocked ? (
                <span className="card-blocked-badge" title={blockReason}>
                  ✕
                </span>
              ) : (
                <button
                  type="button"
                  className={`card-check-btn${collected ? ' checked' : ''}`}
                  title={collected ? 'Mark uncollected (Space)' : 'Mark collected (Space)'}
                  aria-label={collected ? `Mark ${item.name} uncollected` : `Mark ${item.name} collected`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleCollected(item.id);
                  }}
                >
                  <CheckIcon size={12} />
                </button>
              )}

              {(item.missable || item.phantomLiberty) && (
                <div className="card-badges">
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
                </div>
              )}
            </div>

            <div className="card-body">
              <div className="card-title-wrap">
                <div className="card-title-line">
                  {item.rarity && (
                    <span
                      className={`card-rarity-dot rarity-dot-${item.rarity.toLowerCase()}`}
                      title={item.rarity}
                      aria-hidden="true"
                    />
                  )}
                  <div className="card-title">{item.name}</div>
                </div>
                <div className="card-sub">{item.subType || item.category}</div>
              </div>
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
  );
};
