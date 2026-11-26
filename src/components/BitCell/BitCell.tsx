import React from 'react';

export type BitRole = 'default' | 'sign' | 'exponent' | 'fraction' | 'filled' | 'shifted-out';

export interface BitCellProps {
  bit: '0' | '1';
  bitIndex: number;
  role?: BitRole;
  editable?: boolean;
  highlighted?: boolean;
  error?: boolean;
  compact?: boolean;
  showIndex?: boolean;
  weightLabel?: string;
  onToggle?: () => void;
  onSelect?: () => void;
}

export const BitCell: React.FC<BitCellProps> = ({
  bit,
  bitIndex,
  role = 'default',
  editable = false,
  highlighted = false,
  error = false,
  compact = false,
  showIndex = true,
  weightLabel,
  onToggle,
  onSelect,
}) => {
  const classes = [
    'bit-cell',
    bit === '1' ? 'is-one' : 'is-zero',
    compact ? 'compact' : '',
    editable ? 'editable' : '',
    role !== 'default' ? `role-${role}` : '',
    highlighted ? 'is-highlighted' : '',
    error ? 'is-error' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const handleClick = () => {
    if (editable && onToggle) {
      onToggle();
    } else if (onSelect) {
      onSelect();
    }
  };

  return (
    <div className="bit-cell-wrap">
      {showIndex && <span className="bit-index">{bitIndex}</span>}
      <button
        type="button"
        className={classes}
        onClick={handleClick}
        disabled={!editable && !onSelect}
        aria-label={`Bit ${bitIndex}, 值 ${bit}${editable ? '，点击翻转' : ''}`}
        title={`bit ${bitIndex}${weightLabel ? ` (${weightLabel})` : ''}`}
      >
        {bit}
      </button>
      {weightLabel && <span className="bit-weight">{weightLabel}</span>}
    </div>
  );
};
