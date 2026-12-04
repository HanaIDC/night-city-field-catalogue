import React from 'react';

export type TriFilterState = 'off' | 'include' | 'exclude';

export function nextTriState(current: TriFilterState): TriFilterState {
  if (current === 'off') return 'include';
  if (current === 'include') return 'exclude';
  return 'off';
}

export function matchesTriFilter(state: TriFilterState, value: boolean): boolean {
  if (state === 'include') return value;
  if (state === 'exclude') return !value;
  return true;
}

interface TriFilterButtonProps {
  label: string;
  state: TriFilterState;
  onToggle: (next: TriFilterState) => void;
  title?: string;
}

export const TriFilterButton: React.FC<TriFilterButtonProps> = ({
  label,
  state,
  onToggle,
  title
}) => {
  const modeHint =
    state === 'include'
      ? 'Selected (showing only matching) — click to cut off'
      : state === 'exclude'
        ? 'Cut off (hiding matching) — click to clear'
        : 'Not selected — click to include, click again to cut off';

  return (
    <button
      type="button"
      className={`tri-filter tri-${state}`}
      onClick={() => onToggle(nextTriState(state))}
      title={title ? `${title} · ${modeHint}` : modeHint}
      aria-pressed={state !== 'off'}
    >
      <span className="tri-box" aria-hidden="true">
        {state === 'include' ? '✓' : state === 'exclude' ? '✕' : ''}
      </span>
      <span className="tri-label">{label}</span>
      {state !== 'off' && (
        <span className="tri-mode">{state === 'include' ? 'ON' : 'CUT'}</span>
      )}
    </button>
  );
};
