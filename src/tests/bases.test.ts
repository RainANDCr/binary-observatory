import { describe, expect, it } from 'vitest';
import { convertBase, convertDecimalFractionToBinary } from '../core/bases/convertBase';

describe('Base Converter', () => {
  it('converts decimal 10 to binary 1010', () => {
    const res = convertBase('10', 10);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.binary).toBe('1010');
    expect(res.data.octal).toBe('12');
    expect(res.data.hex).toBe('A');
  });

  it('converts decimal 255 to hex FF', () => {
    const res = convertBase('255', 10);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.hex).toBe('FF');
    expect(res.data.binary).toBe('11111111');
    expect(res.data.groupedBinary).toBe('1111 1111');
  });

  it('converts binary 11111111 to decimal 255', () => {
    const res = convertBase('11111111', 2);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.decimal).toBe('255');
    expect(res.data.hex).toBe('FF');
  });

  it('converts hex 2A to decimal 42', () => {
    const res = convertBase('2A', 16);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.decimal).toBe('42');
    expect(res.data.binary).toBe('101010');
  });

  it('rejects invalid binary input 10201', () => {
    const res = convertBase('10201', 2);
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.error.code).toBe('INVALID_CHARACTER');
  });

  it('returns controlled error for empty input', () => {
    const res = convertBase('   ', 10);
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.error.code).toBe('EMPTY_INPUT');
  });

  it('handles 64-bit+ integers without precision loss', () => {
    const res = convertBase('18446744073709551615', 10);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.hex).toBe('FFFFFFFFFFFFFFFF');
    expect(res.data.binary).toBe('1'.repeat(64));
  });

  it('converts decimal fraction 0.375 exactly and detects 0.1 as repeating', () => {
    const exactRes = convertDecimalFractionToBinary('0.375');
    expect(exactRes.ok).toBe(true);
    if (exactRes.ok) {
      expect(exactRes.data.exact).toBe(true);
      expect(exactRes.data.combinedBinary).toBe('0.011');
    }

    const repRes = convertDecimalFractionToBinary('0.1', 16);
    expect(repRes.ok).toBe(true);
    if (repRes.ok) {
      expect(repRes.data.exact).toBe(false);
      expect(repRes.data.repeating).toBe(true);
      expect(repRes.data.binaryFraction.startsWith('0001100110011001')).toBe(true);
    }
  });
});
