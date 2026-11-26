import { describe, expect, it } from 'vitest';
import {
  encodeFloatFromDecimalInput,
  encodeFloatFromHexInput,
} from '../core/ieee754/encodeFloat';
import { decodeFloatBits } from '../core/ieee754/decodeFloat';

describe('IEEE 754 Floating-Point Lab', () => {
  it('encodes binary32 0.5 and 0.375 with known IEEE 754 bit patterns', () => {
    const half = encodeFloatFromDecimalInput('0.5', 'binary32');
    expect(half.ok).toBe(true);
    if (half.ok) {
      expect(half.data.hex).toBe('3F000000');
      expect(half.data.signBit).toBe('0');
      expect(half.data.rawExponent).toBe(126);
      expect(half.data.effectiveExponent).toBe(-1);
      expect(half.data.category).toBe('normal');
      expect(half.data.exactDecimal).toBe('0.5');
    }

    const threeEighths = encodeFloatFromDecimalInput('0.375', 'binary32');
    expect(threeEighths.ok).toBe(true);
    if (threeEighths.ok) {
      expect(threeEighths.data.hex).toBe('3EC00000');
      expect(threeEighths.data.effectiveExponent).toBe(-2);
      expect(threeEighths.data.exactDecimal).toBe('0.375');
    }
  });

  it('shows roundTiesToEven bit pattern and exact stored decimal for 0.1 in binary32 and binary64', () => {
    const f32 = encodeFloatFromDecimalInput('0.1', 'binary32');
    expect(f32.ok).toBe(true);
    if (f32.ok) {
      // Standard IEEE 754 binary32 for 0.1 is 0x3DCCCCCD (rounded up, not truncated 0x3DCCCCCC!)
      expect(f32.data.hex).toBe('3DCCCCCD');
      expect(f32.data.exactDecimal).toBe('0.100000001490116119384765625');
    }

    const f64 = encodeFloatFromDecimalInput('0.1', 'binary64');
    expect(f64.ok).toBe(true);
    if (f64.ok) {
      // Standard IEEE 754 binary64 for 0.1 is 0x3FB999999999999A
      expect(f64.data.hex).toBe('3FB999999999999A');
      expect(f64.data.exactDecimal).toBe(
        '0.1000000000000000055511151231257827021181583404541015625'
      );
    }
  });

  it('distinguishes +0 and -0 in binary32 and binary64', () => {
    const pz32 = encodeFloatFromDecimalInput('0', 'binary32');
    const nz32 = encodeFloatFromDecimalInput('-0', 'binary32');
    expect(pz32.ok && nz32.ok).toBe(true);
    if (pz32.ok && nz32.ok) {
      expect(pz32.data.hex).toBe('00000000');
      expect(nz32.data.hex).toBe('80000000');
      expect(pz32.data.category).toBe('zero');
      expect(nz32.data.category).toBe('zero');
      expect(nz32.data.signBit).toBe('1');
    }
  });

  it('classifies Infinity, -Infinity, and NaN accurately', () => {
    const inf = encodeFloatFromDecimalInput('Infinity', 'binary32');
    const ninf = encodeFloatFromDecimalInput('-Infinity', 'binary32');
    const nan = encodeFloatFromDecimalInput('NaN', 'binary32');
    expect(inf.ok && ninf.ok && nan.ok).toBe(true);
    if (inf.ok && ninf.ok && nan.ok) {
      expect(inf.data.hex).toBe('7F800000');
      expect(inf.data.category).toBe('infinity');
      expect(ninf.data.hex).toBe('FF800000');
      expect(ninf.data.category).toBe('infinity');
      expect(nan.data.category).toBe('nan');
      expect(nan.data.nanKind).toBe('quiet');
    }
  });

  it('handles normal/subnormal boundary and max finite binary32 values', () => {
    // Smallest positive subnormal binary32: 0x00000001 = 2^-149
    const minSub = encodeFloatFromHexInput('00000001', 'binary32');
    expect(minSub.ok).toBe(true);
    if (minSub.ok) {
      expect(minSub.data.category).toBe('subnormal');
      expect(minSub.data.effectiveExponent).toBe(-126);
      expect(minSub.data.implicitBit).toBe(0);
    }

    // Smallest positive normal binary32: 0x00800000 = 2^-126
    const minNorm = encodeFloatFromHexInput('00800000', 'binary32');
    expect(minNorm.ok).toBe(true);
    if (minNorm.ok) {
      expect(minNorm.data.category).toBe('normal');
      expect(minNorm.data.effectiveExponent).toBe(-126);
      expect(minNorm.data.implicitBit).toBe(1);
    }

    // Largest finite binary32: 0x7F7FFFFF
    const maxFin = decodeFloatBits('0' + '11111110' + '1'.repeat(23), 'binary32');
    expect(maxFin.ok).toBe(true);
    if (maxFin.ok) {
      expect(maxFin.data.hex).toBe('7F7FFFFF');
      expect(maxFin.data.category).toBe('normal');
      expect(maxFin.data.effectiveExponent).toBe(127);
    }
  });
});
