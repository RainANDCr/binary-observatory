import { describe, expect, it } from 'vitest';
import { computeBitwiseBinary, computeBitwiseNot } from '../core/bitwise/operations';
import { computeShift } from '../core/bitwise/shifts';

describe('Bitwise Lab', () => {
  it('computes 8-bit AND, OR, XOR accurately', () => {
    const andRes = computeBitwiseBinary('AND', '10101010', '11001100', 8);
    expect(andRes.ok).toBe(true);
    if (andRes.ok) expect(andRes.data.resultBits).toBe('10001000');

    const orRes = computeBitwiseBinary('OR', '10101010', '11001100', 8);
    expect(orRes.ok).toBe(true);
    if (orRes.ok) expect(orRes.data.resultBits).toBe('11101110');

    const xorRes = computeBitwiseBinary('XOR', '10101010', '11001100', 8);
    expect(xorRes.ok).toBe(true);
    if (xorRes.ok) expect(xorRes.data.resultBits).toBe('01100110');
  });

  it('flips strictly 8 bits for 8-bit NOT', () => {
    const notRes = computeBitwiseNot('10101010', 8);
    expect(notRes.ok).toBe(true);
    if (!notRes.ok) return;
    expect(notRes.data.resultBits).toBe('01010101');
    expect(notRes.data.resultBits.length).toBe(8);
    expect(notRes.data.unsignedValue).toBe(85n);
  });

  it('distinguishes logical right shift vs arithmetic right shift for negative numbers', () => {
    // 11110000 (-16 in 8-bit two's complement)
    const lsr = computeShift('LSR', '11110000', 2, 8);
    const asr = computeShift('ASR', '11110000', 2, 8);
    expect(lsr.ok && asr.ok).toBe(true);
    if (!lsr.ok || !asr.ok) return;

    expect(lsr.data.resultBits).toBe('00111100');
    expect(lsr.data.signedValue).toBe(60n);
    expect(asr.data.resultBits).toBe('11111100');
    expect(asr.data.signedValue).toBe(-4n);
  });

  it('preserves full 64-bit operations without 32-bit truncation', () => {
    const a64 = '1' + '0'.repeat(62) + '1';
    const b64 = '1' + '0'.repeat(63);
    const xor64 = computeBitwiseBinary('XOR', a64, b64, 64);
    expect(xor64.ok).toBe(true);
    if (xor64.ok) {
      expect(xor64.data.resultBits).toBe('0'.repeat(63) + '1');
      expect(xor64.data.unsignedValue).toBe(1n);
    }

    const shl64 = computeShift('SHL', '0'.repeat(63) + '1', 40, 64);
    expect(shl64.ok).toBe(true);
    if (shl64.ok) {
      expect(shl64.data.unsignedValue).toBe(1n << 40n);
    }
  });
});
