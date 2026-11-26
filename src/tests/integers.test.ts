import { describe, expect, it } from 'vitest';
import { getTwosComplementRange, getUnsignedRange } from '../core/integers/ranges';
import { encodeUnsigned } from '../core/integers/encodeUnsigned';
import { encodeSignedFromDecimal } from '../core/integers/encodeSigned';
import { decodeBitString } from '../core/integers/decodeSigned';

describe('Integer Encoding Lab', () => {
  it('computes 8-bit unsigned and two-s complement ranges accurately', () => {
    expect(getUnsignedRange(8)).toEqual({ min: 0n, max: 255n });
    expect(getTwosComplementRange(8)).toEqual({ min: -128n, max: 127n });
  });

  it('encodes 8-bit two-s complement -1 as 11111111 and -128 as 10000000', () => {
    const minusOne = encodeSignedFromDecimal('-1', 8);
    expect(minusOne.ok).toBe(true);
    if (minusOne.ok) {
      expect(minusOne.data.twosComplement.bits).toBe('11111111');
      expect(minusOne.data.onesComplement.bits).toBe('11111110');
      expect(minusOne.data.signMagnitude.bits).toBe('10000001');
    }

    const minInt8 = encodeSignedFromDecimal('-128', 8);
    expect(minInt8.ok).toBe(true);
    if (minInt8.ok) {
      expect(minInt8.data.twosComplement.available).toBe(true);
      expect(minInt8.data.twosComplement.bits).toBe('10000000');
      expect(minInt8.data.signMagnitude.available).toBe(false);
      expect(minInt8.data.onesComplement.available).toBe(false);
    }
  });

  it('distinguishes -0 and +0 in sign-magnitude & one-s complement, while two-s complement has one zero', () => {
    const posZero = encodeSignedFromDecimal('0', 8);
    const negZero = encodeSignedFromDecimal('-0', 8);
    expect(posZero.ok && negZero.ok).toBe(true);
    if (!posZero.ok || !negZero.ok) return;

    expect(posZero.data.signMagnitude.bits).toBe('00000000');
    expect(negZero.data.signMagnitude.bits).toBe('10000000');
    expect(posZero.data.onesComplement.bits).toBe('00000000');
    expect(negZero.data.onesComplement.bits).toBe('11111111');
    expect(posZero.data.twosComplement.bits).toBe('00000000');
    expect(negZero.data.twosComplement.bits).toBe('00000000');
  });

  it('decodes bit strings back to unsigned, sign-magnitude, one-s complement, and two-s complement', () => {
    const dec = decodeBitString('10000000', 8);
    expect(dec.ok).toBe(true);
    if (!dec.ok) return;
    expect(dec.data.unsignedValue).toBe(128n);
    expect(dec.data.signMagnitude.display).toBe('-0');
    expect(dec.data.onesComplement.display).toBe('-127');
    expect(dec.data.twosComplement.display).toBe('-128');

    const decAllOnes = decodeBitString('11111111', 8);
    expect(decAllOnes.ok).toBe(true);
    if (!decAllOnes.ok) return;
    expect(decAllOnes.data.unsignedValue).toBe(255n);
    expect(decAllOnes.data.signMagnitude.display).toBe('-127');
    expect(decAllOnes.data.onesComplement.display).toBe('-0');
    expect(decAllOnes.data.twosComplement.display).toBe('-1');
  });

  it('handles 64-bit min and max boundaries without JavaScript Number precision loss', () => {
    const maxU64 = (1n << 64n) - 1n;
    const u64 = encodeUnsigned(maxU64, 64);
    expect(u64.ok).toBe(true);
    if (u64.ok) {
      expect(u64.data.bits).toBe('1'.repeat(64));
      expect(u64.data.unsignedValue).toBe(18446744073709551615n);
    }

    const minI64 = -(1n << 63n);
    const maxI64 = (1n << 63n) - 1n;
    const encMin = encodeSignedFromDecimal(minI64.toString(10), 64);
    const encMax = encodeSignedFromDecimal(maxI64.toString(10), 64);
    expect(encMin.ok && encMax.ok).toBe(true);
    if (encMin.ok && encMax.ok) {
      expect(encMin.data.twosComplement.bits).toBe('1' + '0'.repeat(63));
      expect(encMin.data.twosComplement.decodedDecimal).toBe('-9223372036854775808');
      expect(encMax.data.twosComplement.bits).toBe('0' + '1'.repeat(63));
      expect(encMax.data.twosComplement.decodedDecimal).toBe('9223372036854775807');
    }
  });
});
