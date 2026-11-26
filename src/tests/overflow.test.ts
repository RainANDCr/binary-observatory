import { describe, expect, it } from 'vitest';
import { computeFixedArithmetic } from '../core/overflow/detectOverflow';

describe('Overflow Lab', () => {
  it('detects 8-bit unsigned 255 + 1 overflow -> 00000000', () => {
    const res = computeFixedArithmetic(255n, 1n, 'ADD', 'unsigned', 8);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.exactMathResult).toBe(256n);
    expect(res.data.fixedBits).toBe('00000000');
    expect(res.data.interpretedResult).toBe(0n);
    expect(res.data.carryOut).toBe(true);
    expect(res.data.unsignedOverflow).toBe(true);
    expect(res.data.overflow).toBe(true);
  });

  it('detects 8-bit signed 127 + 1 overflow -> 10000000 (-128)', () => {
    const res = computeFixedArithmetic(127n, 1n, 'ADD', 'signed', 8);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.exactMathResult).toBe(128n);
    expect(res.data.fixedBits).toBe('10000000');
    expect(res.data.interpretedResult).toBe(-128n);
    expect(res.data.carryOut).toBe(false);
    expect(res.data.carryIntoSign).toBe(true);
    expect(res.data.signedOverflow).toBe(true);
    expect(res.data.overflow).toBe(true);
  });

  it('detects 8-bit signed -128 - 1 overflow -> 01111111 (+127)', () => {
    const res = computeFixedArithmetic(-128n, 1n, 'SUB', 'signed', 8);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.exactMathResult).toBe(-129n);
    expect(res.data.fixedBits).toBe('01111111');
    expect(res.data.interpretedResult).toBe(127n);
    expect(res.data.signedOverflow).toBe(true);
    expect(res.data.overflow).toBe(true);
  });

  it('distinguishes MSB carry-out from signed overflow in 8-bit signed 10 + (-3)', () => {
    const res = computeFixedArithmetic(10n, -3n, 'ADD', 'signed', 8);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.exactMathResult).toBe(7n);
    expect(res.data.interpretedResult).toBe(7n);
    expect(res.data.carryOut).toBe(true); // MSB carry is 1!
    expect(res.data.carryIntoSign).toBe(true);
    expect(res.data.signedOverflow).toBe(false); // Yet NOT a signed overflow!
    expect(res.data.overflow).toBe(false);
  });

  it('handles 8-bit signed -50 + (-50) without overflow despite carry-out', () => {
    const res = computeFixedArithmetic(-50n, -50n, 'ADD', 'signed', 8);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.interpretedResult).toBe(-100n);
    expect(res.data.carryOut).toBe(true);
    expect(res.data.signedOverflow).toBe(false);
  });
});
