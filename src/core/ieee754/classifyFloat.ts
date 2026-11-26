import { FloatPrecision } from '../types';

export type FloatCategory = 'normal' | 'subnormal' | 'zero' | 'infinity' | 'nan';

export interface FloatFormatSpec {
  precision: FloatPrecision;
  totalBits: 32 | 64;
  signBits: 1;
  exponentBits: 8 | 11;
  fractionBits: 23 | 52;
  bias: 127 | 1023;
  maxRawExponent: 255 | 2047;
  minNormalExp: -126 | -1022;
  maxNormalExp: 127 | 1023;
}

export const FLOAT_SPECS: Record<FloatPrecision, FloatFormatSpec> = {
  binary32: {
    precision: 'binary32',
    totalBits: 32,
    signBits: 1,
    exponentBits: 8,
    fractionBits: 23,
    bias: 127,
    maxRawExponent: 255,
    minNormalExp: -126,
    maxNormalExp: 127,
  },
  binary64: {
    precision: 'binary64',
    totalBits: 64,
    signBits: 1,
    exponentBits: 11,
    fractionBits: 52,
    bias: 1023,
    maxRawExponent: 2047,
    minNormalExp: -1022,
    maxNormalExp: 1023,
  },
};

export function classifyFloatFields(
  rawExponent: number,
  fractionValue: bigint,
  spec: FloatFormatSpec
): FloatCategory {
  if (rawExponent === 0) {
    return fractionValue === 0n ? 'zero' : 'subnormal';
  }
  if (rawExponent === spec.maxRawExponent) {
    return fractionValue === 0n ? 'infinity' : 'nan';
  }
  return 'normal';
}

export function getCategoryLabel(category: FloatCategory, signBit: '0' | '1'): string {
  switch (category) {
    case 'normal':
      return '正规数（Normal）';
    case 'subnormal':
      return '非正规数（Subnormal / Denormal）';
    case 'zero':
      return signBit === '1' ? '负零（-0）' : '正零（+0）';
    case 'infinity':
      return signBit === '1' ? '负无穷（-Infinity）' : '正无穷（+Infinity）';
    case 'nan':
      return '非数值（NaN）';
  }
}
