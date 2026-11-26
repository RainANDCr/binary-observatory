import { BitWidth } from '../types';

export interface IntegerRange {
  min: bigint;
  max: bigint;
}

export function getModulus(width: BitWidth): bigint {
  return 1n << BigInt(width);
}

export function getMask(width: BitWidth): bigint {
  return (1n << BigInt(width)) - 1n;
}

export function getUnsignedRange(width: BitWidth): IntegerRange {
  return {
    min: 0n,
    max: (1n << BigInt(width)) - 1n,
  };
}

export function getTwosComplementRange(width: BitWidth): IntegerRange {
  const half = 1n << BigInt(width - 1);
  return {
    min: -half,
    max: half - 1n,
  };
}

export function getSignMagnitudeRange(width: BitWidth): IntegerRange {
  const maxMag = (1n << BigInt(width - 1)) - 1n;
  return {
    min: -maxMag,
    max: maxMag,
  };
}

export function getOnesComplementRange(width: BitWidth): IntegerRange {
  return getSignMagnitudeRange(width);
}
