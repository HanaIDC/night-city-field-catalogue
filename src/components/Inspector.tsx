import React, { useEffect, useRef, useState } from 'react';
import type { CatalogueItem, MapData, MapPin, MissionItem, UserEntry } from '../types';
import { renderWithMonoCodes } from '../utils/formatText';
import { CategoryIcon, CheckIcon, CloseIcon, EyeIcon, ImageIcon, TrashIcon } from './Icons';
import { MiniMapPreview } from './MiniMapPreview';
import cardBackdropUrl from '../assets/card-backdrop.jpg';

interface InspectorProps {
  item: CatalogueItem;
  entry: UserEntry;
  entries: Record<string, UserEntry>;
  blockReason?: string;
  linkedMissions: MissionItem[];
  picVersion: number;
  spoilersHidden: boolean;
  mapData: MapData;
  itemPins: MapPin[];
  onOpenFullMap: (pinId: string) => void;
  onOpenMission: (missionId: string) => void;
  onClose: () => void;
  onToggleCollected: (id: string) => void;
  onSaveNote: (id: string, note: string) => Promise<void>;
  onPickPicture: (id: string) => Promise<void>;
  onDropPicture: (id: string, file: File) => Promise<void>;
  onRemovePicture: (id: string) => Promise<void>;
}

export const Inspector: React.FC<InspectorProps> = ({
  item,
  entry,
  entries,
  blockReason,
  linkedMissions,
  picVersion,
  spoilersHidden,
  mapData,
  itemPins,
  onOpenFullMap,
  onOpenMission,
  onClose,
  onToggleCollected,
  onSaveNote,
  onPickPicture,
  onDropPicture,
  onRemovePicture
}) => {
  const [noteDraft, setNoteDraft] = useState(entry.note || '');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [dragOver, setDragOver] = useState(false);
  const [revealedHere, setRevealedHere] = useState(false);

  const timerRef = useRef<number | null>(null);
  const lastSavedRef = useRef<string>(entry.note || '');
  const currentItemIdRef = useRef<string>(item.id);

  // Sync draft when switching items or external state changes (e.g. backup import)
  useEffect(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    currentItemIdRef.current = item.id;
    lastSavedRef.current = entry.note || '';
    setNoteDraft(entry.note || '');
    setSaveState('idle');
    setRevealedHere(false);
  }, [item.id, entry.note]);

  // Flush pending note on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleNoteChange = (nextText: string) => {
    setNoteDraft(nextText);
    setSaveState('saving');
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    const targetId = item.id;
    timerRef.current = window.setTimeout(async () => {
      timerRef.current = null;
      await onSaveNote(targetId, nextText);
      if (currentItemIdRef.current === targetId) {
        lastSavedRef.current = nextText;
        setSaveState('saved');
      }
    }, 250);
  };

  const handleNoteBlur = async () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (noteDraft !== lastSavedRef.current) {
      setSaveState('saving');
      await onSaveNote(item.id, noteDraft);
      lastSavedRef.current = noteDraft;
      setSaveState('saved');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await onDropPicture(item.id, file);
    }
  };

  const hideSpoilers = spoilersHidden && !revealedHere;

  return (
    <aside className="inspector" aria-label="Item details">
      <div className="inspector-top">
        <span className="inspector-breadcrumb">
          {item.category}
          {item.subType ? ` / ${item.subType}` : ''}
        </span>
        <button
          type="button"
          className="inspector-close"
          onClick={onClose}
          title="Close panel (Esc)"
          aria-label="Close panel"
        >
          <CloseIcon size={14} />
        </button>
      </div>

      <div key={item.id} className="inspector-scroll">
        <div>
          <div
            className={`inspector-pic-zone${dragOver ? ' drag-over' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <img
              className="card-backdrop-img"
              src={cardBackdropUrl}
              alt=""
              aria-hidden="true"
              draggable={false}
            />
            {entry.picture ? (
              <img
                className="inspector-pic-img"
                src={`cp-pic://${encodeURIComponent(entry.picture)}?v=${picVersion}`}
                alt={item.name}
              />
            ) : (
              <div className="pic-placeholder">
                <CategoryIcon category={item.category} size={30} />
                <span className="pic-placeholder-name">{item.name}</span>
              </div>
            )}
          </div>

          <div className="pic-actions">
            <div className="pic-btn-group">
              <button
                type="button"
                className="btn-small"
                onClick={() => onPickPicture(item.id)}
              >
                <ImageIcon size={12} />
                {entry.picture ? 'Replace' : 'Add picture'}
              </button>
              {entry.picture && (
                <button
                  type="button"
                  className="btn-small danger"
                  onClick={() => onRemovePicture(item.id)}
                >
                  <TrashIcon size={12} />
                  Remove
                </button>
              )}
            </div>
            <span className="pic-hint">Drop image or Ctrl+V</span>
          </div>
        </div>

        <div className="inspector-title-row">
          <h2 className="inspector-name">{item.name}</h2>
          <button
            type="button"
            className={`collected-toggle${entry.collected ? ' checked' : ''}`}
            onClick={() => onToggleCollected(item.id)}
            title="Toggle collected (Space)"
          >
            <CheckIcon size={13} />
            {entry.collected ? 'Collected' : 'Collect'}
          </button>
        </div>

        <div className="dossier-meta-grid">
          {item.rarity && (
            <div className="dossier-meta-cell">
              <span className="dossier-meta-label">Rarity</span>
              <span className={`rarity-pill rarity-${item.rarity.toLowerCase()}`}>
                {item.rarity}
              </span>
            </div>
          )}
          <div className="dossier-meta-cell">
            <span className="dossier-meta-label">Missable</span>
            <span className={`dossier-meta-val${item.missable ? ' is-warn' : ''}`}>
              {item.missable ? 'Yes' : 'No'}
            </span>
          </div>
          <div className="dossier-meta-cell">
            <span className="dossier-meta-label">Expansion</span>
            <span className="dossier-meta-val">
              {item.phantomLiberty ? 'Phantom Liberty' : 'Base Game'}
            </span>
          </div>
          {item.stashWall && (
            <div className="dossier-meta-cell">
              <span className="dossier-meta-label">Apartment Wall</span>
              <span className="dossier-meta-val is-accent">V&apos;s Stash Wall</span>
            </div>
          )}
          {item.autofixer && (
            <div className="dossier-meta-cell">
              <span className="dossier-meta-label">Source</span>
              <span className="dossier-meta-val is-accent">Autofixer</span>
            </div>
          )}
          {item.quest && (
            <div className="dossier-meta-cell dossier-meta-wide">
              <span className="dossier-meta-label">Quest</span>
              <div className="dossier-meta-val">
                {hideSpoilers ? (
                  <button
                    type="button"
                    className="spoiler-mask"
                    onClick={() => setRevealedHere(true)}
                  >
                    <EyeIcon size={12} /> Hidden — click to reveal
                  </button>
                ) : linkedMissions.length > 0 ? (
                  <div className="linked-list">
                    {linkedMissions.map((m) => {
                      const mDone = Boolean(entries[m.id]?.collected);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          className={`link-chip${mDone ? ' done' : ''}`}
                          onClick={() => onOpenMission(m.id)}
                          title="Open in Missions tab"
                        >
                          <span>{m.name}</span>
                          <span className="link-chip-meta">
                            {mDone ? 'Done' : 'Mission →'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  item.quest
                )}
              </div>
            </div>
          )}
          {item.requirement && (
            <div className="dossier-meta-cell dossier-meta-wide">
              <span className="dossier-meta-label">Requirement</span>
              <span className="dossier-meta-val mono">{item.requirement}</span>
            </div>
          )}
          {item.missable && item.missableNote && !hideSpoilers && (
            <div className="dossier-meta-cell dossier-meta-wide">
              <span className="dossier-meta-label">Missable Note</span>
              <span className="dossier-meta-val">{item.missableNote}</span>
            </div>
          )}
          {item.dogtownVendor && !hideSpoilers && (
            <div className="dossier-meta-cell dossier-meta-wide">
              <span className="dossier-meta-label">Dogtown Vendor</span>
              <span className="dossier-meta-val">{item.dogtownVendor}</span>
            </div>
          )}
        </div>

        {blockReason && (
          <div className="blocked-callout">
            <div className="blocked-callout-title">✕ Blocked on This Playthrough</div>
            <div className="choice-callout-body">{blockReason}</div>
          </div>
        )}

        {!hideSpoilers && item.choiceNote && (
          <div
            className={`choice-callout${
              item.acquisitionType === 'unlock-after' ? ' unlock-after' : ''
            }`}
          >
            <div className="choice-callout-title">
              {item.acquisitionType === 'unlock-after'
                ? 'Unlocks After Quest — Not Missable'
                : 'Choice / Route Requirement'}
            </div>
            <div className="choice-callout-body">{renderWithMonoCodes(item.choiceNote)}</div>
          </div>
        )}

        {!hideSpoilers && itemPins.length > 0 && (
          <MiniMapPreview
            mapData={mapData}
            pins={itemPins}
            onOpenFullMap={onOpenFullMap}
          />
        )}

        <div className="section-block">
          <div className="section-heading">
            <span>How to get it</span>
            {spoilersHidden && revealedHere && (
              <button
                type="button"
                className="clear-filters-btn"
                onClick={() => setRevealedHere(false)}
              >
                Hide again
              </button>
            )}
          </div>
          <div className="directions-box">
            {hideSpoilers ? (
              <button
                type="button"
                className="spoiler-mask"
                onClick={() => setRevealedHere(true)}
              >
                <EyeIcon size={12} /> Story / quest directions hidden — click to reveal
              </button>
            ) : item.howToGet ? (
              renderWithMonoCodes(item.howToGet)
            ) : (
              <span style={{ color: 'var(--text-muted)' }}>No directions listed.</span>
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
            onBlur={handleNoteBlur}
            placeholder="Write your own reminder, build note, or location tip..."
          />
        </div>
      </div>
    </aside>
  );
};
