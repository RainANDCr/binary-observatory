import React from 'react';
import { BitCell, BitRole } from '../BitCell/BitCell';

export interface BitFieldProps {
  bits: string;
  editable?: boolean;
  compact?: boolean;
  showIndex?: boolean;
  showWeights?: boolean;
  groupSize?: number;
  highlightedBitIndex?: number | null;
  getRole?: (bitIndex: number, strIndex: number) => BitRole;
  onToggleBit?: (strIndex: number) => void;
  onSelectBit?: (bitIndex: number, strIndex: number) => void;
}

export const BitField: React.FC<BitFieldProps> = ({
  bits,
  editable = false,
  compact,
  showIndex = true,
  showWeights = false,
  groupSize = 4,
  highlightedBitIndex = null,
  getRole,
  onToggleBit,
  onSelectBit,
}) => {
  const width = bits.length;
  const isCompact = compact ?? width >= 32;

  const groups: Array<{ startStrIdx: number; chunk: string }> = [];
  for (let i = 0; i < width; i += groupSize) {
    groups.push({ startStrIdx: i, chunk: bits.slice(i, i + groupSize) });
  }

  return (
    <div className="bitfield-scroll">
      <div className="bitfield-row" role="group" aria-label={`${width} 位二进制位格`}>
        {groups.map((g) => (
          <div key={g.startStrIdx} className="bit-nibble">
            {g.chunk.split('').map((ch, offset) => {
              const strIdx = g.startStrIdx + offset;
              const bitIndex = width - 1 - strIdx;
              const role = getRole ? getRole(bitIndex, strIdx) : 'default';
              const weightLabel = showWeights
                ? bitIndex <= 10
                  ? `${1 << bitIndex}`
                  : `2^${bitIndex}`
                : undefined;

              return (
                <BitCell
                  key={bitIndex}
                  bit={ch === '1' ? '1' : '0'}
                  bitIndex={bitIndex}
                  role={role}
                  editable={editable}
                  compact={isCompact}
                  showIndex={showIndex}
                  weightLabel={weightLabel}
                  highlighted={highlightedBitIndex === bitIndex}
                  onToggle={onToggleBit ? () => onToggleBit(strIdx) : undefined}
                  onSelect={onSelectBit ? () => onSelectBit(bitIndex, strIdx) : undefined}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};
