import React, { useState } from 'react';

// Highlights numeric codes (like 2906, 941229, 1975, 0214, 667, 440,000, 605185) and
// structured codes (like FF:06:B5) in monospace without altering the source text.
const CODE_PATTERN = /(\bFF:06:B5\b|\b\d{3,6}\b|\b\d{1,3},\d{3}\b)/g;

const CopyableCode: React.FC<{ value: string }> = ({ value }) => {
  const [copied, setCopied] = useState(false);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(value).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1100);
    });
  };

  return (
    <code
      className={`inline-code copyable-code${copied ? ' copied' : ''}`}
      onClick={handleClick}
      title={copied ? 'Copied!' : `Click to copy ${value}`}
    >
      {copied ? 'Copied' : value}
    </code>
  );
};

function renderInlineCodes(text: string): React.ReactNode {
  const parts = text.split(CODE_PATTERN);
  return parts.map((part, idx) =>
    CODE_PATTERN.test(part) ? (
      <CopyableCode key={idx} value={part} />
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

function renderStepLine(line: string, idx: number): React.ReactNode {
  const numMatch = line.match(/^(\d+)\.\s+(.+)$/);
  if (numMatch) {
    const num = numMatch[1].padStart(2, '0');
    return (
      <div key={idx} className="guide-step">
        <span className="guide-step-num">{num}</span>
        <span className="guide-step-text">{renderInlineCodes(numMatch[2])}</span>
      </div>
    );
  }
  if (line.startsWith('- ')) {
    return (
      <div key={idx} className="guide-bullet">
        <span className="guide-bullet-mark">–</span>
        <span>{renderInlineCodes(line.slice(2))}</span>
      </div>
    );
  }
  return (
    <div key={idx} className="guide-para">
      {renderInlineCodes(line)}
    </div>
  );
}

export function renderWithMonoCodes(text: string): React.ReactNode {
  if (!text) return null;
  const lines = text.split('\n').map((l) => l.trim());

  let summary = '';
  const detailLines: string[] = [];
  const callouts: Array<{ label: string; value: string }> = [];

  for (const line of lines) {
    if (!line || line === 'Detailed guide:') continue;

    if (line.startsWith('Quick summary:')) {
      summary = line.slice('Quick summary:'.length).trim();
      continue;
    }

    const calloutMatch = line.match(/^(Missable|Fallback|Requirement):\s*(.+)$/);
    if (calloutMatch) {
      callouts.push({ label: calloutMatch[1], value: calloutMatch[2].trim() });
      continue;
    }

    detailLines.push(line);
  }

  return (
    <div className="guide-structured">
      {summary && <div className="guide-summary">{renderInlineCodes(summary)}</div>}

      {detailLines.length > 0 && (
        <div className={summary ? 'guide-section' : 'guide-section guide-section-first'}>
          <div className="guide-body">
            {detailLines.map((line, idx) => renderStepLine(line, idx))}
          </div>
        </div>
      )}

      {callouts.length > 0 && (
        <div className="guide-callouts">
          {callouts.map((c, idx) => (
            <div key={idx} className="guide-callout-row">
              <span className="guide-callout-label">{c.label}</span>
              <span className="guide-callout-val">{renderInlineCodes(c.value)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
