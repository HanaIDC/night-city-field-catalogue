import React, { useState } from 'react';
import type { CatalogueItem, Lifepath, PlaythroughProfile } from '../types';
import { TrashIcon } from './Icons';

interface ProfilePickerProps {
  profiles: PlaythroughProfile[];
  activeProfileId: string;
  catalogueItems: CatalogueItem[];
  askOnStartup: boolean;
  canClose: boolean;
  onSelectProfile: (profileId: string, askOnStartup: boolean) => Promise<void>;
  onCreateProfile: (name: string, lifepath: Lifepath) => Promise<void>;
  onDeleteProfile: (profileId: string) => Promise<void>;
  onCancel?: () => void;
}

const LIFEPATHS: Lifepath[] = ['Streetkid', 'Corpo', 'Nomad'];

export const ProfilePicker: React.FC<ProfilePickerProps> = ({
  profiles,
  activeProfileId,
  catalogueItems,
  askOnStartup,
  canClose,
  onSelectProfile,
  onCreateProfile,
  onDeleteProfile,
  onCancel
}) => {
  const [rememberChoice, setRememberChoice] = useState(!askOnStartup);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newLifepath, setNewLifepath] = useState<Lifepath>('Streetkid');

  const itemIdSet = new Set(catalogueItems.map((i) => i.id));
  const totalItems = catalogueItems.length;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    await onCreateProfile(trimmed, newLifepath);
    setNewName('');
    setCreating(false);
  };

  return (
    <div className="profile-overlay" role="dialog" aria-modal="true" aria-label="Choose playthrough">
      <div className="profile-modal">
        <div className="profile-header">
          <div>
            <h1 className="profile-title">Choose Playthrough</h1>
            <p className="profile-subtitle">
              Progress and notes are separate per save. Item pictures are shared.
            </p>
          </div>
          {canClose && onCancel && (
            <button type="button" className="tool-btn" onClick={onCancel}>
              Cancel
            </button>
          )}
        </div>

        <div className="profile-grid">
          {profiles.map((p) => {
            const collectedCount = Object.entries(p.entries || {}).filter(
              ([id, e]) => itemIdSet.has(id) && e?.collected
            ).length;
            const isCurrent = p.id === activeProfileId;

            return (
              <div
                key={p.id}
                className={`profile-card${isCurrent ? ' current' : ''}`}
                onClick={() => onSelectProfile(p.id, !rememberChoice)}
              >
                <div className="profile-card-top">
                  <span className="mini-tag">{p.lifepath}</span>
                  {profiles.length > 1 && (
                    <button
                      type="button"
                      className="profile-del-btn"
                      title={`Delete ${p.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteProfile(p.id);
                      }}
                    >
                      <TrashIcon size={12} />
                    </button>
                  )}
                </div>
                <div className="profile-card-name">{p.name}</div>
                <div className="profile-card-meta mono">
                  {collectedCount} / {totalItems} items
                </div>
              </div>
            );
          })}

          {!creating ? (
            <button
              type="button"
              className="profile-card profile-add-card"
              onClick={() => setCreating(true)}
            >
              <span className="profile-add-plus">+</span>
              <span>New playthrough</span>
            </button>
          ) : (
            <form className="profile-card profile-form-card" onSubmit={handleCreate}>
              <input
                type="text"
                className="search-input"
                style={{ paddingLeft: 9 }}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Corpo Netrunner"
                autoFocus
              />
              <div className="status-pills">
                {LIFEPATHS.map((lp) => (
                  <button
                    key={lp}
                    type="button"
                    className={`status-pill${newLifepath === lp ? ' active' : ''}`}
                    onClick={() => setNewLifepath(lp)}
                  >
                    {lp}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="submit" className="tool-btn active" style={{ flex: 1, justifyContent: 'center' }}>
                  Create
                </button>
                <button
                  type="button"
                  className="tool-btn"
                  onClick={() => {
                    setCreating(false);
                    setNewName('');
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="profile-footer">
          <label className="check-filter">
            <input
              type="checkbox"
              checked={rememberChoice}
              onChange={(e) => setRememberChoice(e.target.checked)}
            />
            <span>Skip this screen on startup (you can still switch anytime under Data)</span>
          </label>
        </div>
      </div>
    </div>
  );
};
