import React from 'react';
import type { Category } from '../types';

interface IconProps {
  size?: number;
  className?: string;
}

const baseProps = (size: number, className?: string) => ({
  width: size,
  height: size,
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.4,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  className,
  'aria-hidden': true
});

export const SearchIcon: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="7" cy="7" r="4.5" />
    <path d="M10.5 10.5L14 14" />
  </svg>
);

export const GridIcon: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseProps(size, className)}>
    <rect x="2" y="2" width="4.5" height="4.5" rx="0.7" />
    <rect x="9.5" y="2" width="4.5" height="4.5" rx="0.7" />
    <rect x="2" y="9.5" width="4.5" height="4.5" rx="0.7" />
    <rect x="9.5" y="9.5" width="4.5" height="4.5" rx="0.7" />
  </svg>
);

export const ListIcon: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M2.5 4h11M2.5 8h11M2.5 12h11" />
  </svg>
);

export const EyeIcon: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M1.5 8s2.5-4.2 6.5-4.2S14.5 8 14.5 8s-2.5 4.2-6.5 4.2S1.5 8 1.5 8z" />
    <circle cx="8" cy="8" r="1.8" />
  </svg>
);

export const EyeOffIcon: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M2 2l12 12" />
    <path d="M6.4 4.1A6.6 6.6 0 0 1 8 3.8c4 0 6.5 4.2 6.5 4.2a11 11 0 0 1-2.1 2.5" />
    <path d="M4.2 5.4A11.3 11.3 0 0 0 1.5 8s2.5 4.2 6.5 4.2c.8 0 1.6-.2 2.3-.5" />
  </svg>
);

export const SunIcon: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="8" cy="8" r="2.8" />
    <path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" />
  </svg>
);

export const MoonIcon: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M13 9.7A5.4 5.4 0 0 1 6.3 3a5.5 5.5 0 1 0 6.7 6.7z" />
  </svg>
);

export const CheckIcon: React.FC<IconProps> = ({ size = 13, className }) => (
  <svg
    {...baseProps(size, className ? `tick-svg ${className}` : 'tick-svg')}
    strokeWidth={2}
  >
    <path className="tick-path" d="M3 8.2l3.2 3.2L13 4.6" />
  </svg>
);

export const NoteIcon: React.FC<IconProps> = ({ size = 13, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M3 2.2h7.5L13 4.7v9.1H3V2.2z" />
    <path d="M5.2 7h5.6M5.2 9.8h4" />
  </svg>
);

export const CloseIcon: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
  </svg>
);

export const ChevronIcon: React.FC<IconProps & { open?: boolean }> = ({
  size = 12,
  open = false,
  className
}) => (
  <svg
    {...baseProps(size, className)}
    style={{ transform: open ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 120ms ease' }}
  >
    <path d="M6 3.5L10.5 8 6 12.5" />
  </svg>
);

export const ArchiveIcon: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseProps(size, className)}>
    <rect x="2" y="2.5" width="12" height="3" rx="0.6" />
    <path d="M3 5.5v7.5h10V5.5" />
    <path d="M6.5 8.5h3" />
  </svg>
);

export const ImageIcon: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseProps(size, className)}>
    <rect x="2" y="2.5" width="12" height="11" rx="1" />
    <circle cx="5.8" cy="6.2" r="1.1" />
    <path d="M2.5 11.5l3.2-3.2 2.4 2.4 2-2 3.4 2.8" />
  </svg>
);

export const TrashIcon: React.FC<IconProps> = ({ size = 13, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M3 4.5h10M6 4.5V3h4v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" />
  </svg>
);

export const FolderIcon: React.FC<IconProps> = ({ size = 14, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M2 4.2h4.2l1.3 1.4H14v7.2H2V4.2z" />
  </svg>
);

export const CategoryIcon: React.FC<{ category: Category; size?: number; className?: string }> = ({
  category,
  size = 20,
  className
}) => {
  switch (category) {
    case 'Weapons':
      return (
        <svg {...baseProps(size, className)}>
          <path d="M2.5 6.5h9.5l1.5 1.2v1.6H9.2l-.7 3.7H6.2l.5-3.7H4l-1.5 1.2V6.5z" />
          <path d="M5 4.8h5" />
        </svg>
      );
    case 'Vehicles':
      return (
        <svg {...baseProps(size, className)}>
          <path d="M2.2 9.5l1.3-3.5h9l1.3 3.5v2.7h-1.6v-1H3.8v1H2.2V9.5z" />
          <circle cx="4.8" cy="9.5" r="0.9" />
          <circle cx="11.2" cy="9.5" r="0.9" />
        </svg>
      );
    case 'Pets':
      return (
        <svg {...baseProps(size, className)}>
          <path d="M3.5 7.5V4l2.4 1.8h4.2L12.5 4v3.5c0 2.7-2 4.8-4.5 4.8s-4.5-2.1-4.5-4.8z" />
          <circle cx="6.3" cy="8.2" r="0.5" fill="currentColor" stroke="none" />
          <circle cx="9.7" cy="8.2" r="0.5" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'Clothes':
      return (
        <svg {...baseProps(size, className)}>
          <path d="M5.5 2.5L2 5l1.8 2 1.7-1.1v7.6h5V5.9L12.2 7 14 5l-3.5-2.5a2.5 2.5 0 0 1-5 0z" />
        </svg>
      );
    case 'Capacity Shards':
      return (
        <svg {...baseProps(size, className)}>
          <rect x="4" y="2.5" width="8" height="11" rx="1" />
          <path d="M6.5 5.5h3M6.5 8h3M6.5 10.5h2" />
          <path d="M2.5 5.5H4M2.5 8H4M2.5 10.5H4M12 5.5h1.5M12 8h1.5M12 10.5h1.5" />
        </svg>
      );
  }
};
