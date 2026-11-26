import { BitWidth, CalculationStep, Result } from '../types';
import { bitsToHex } from '../format/formatBits';
import { getMask, getModulus, getUnsignedRange } from './ranges';

export interface BitWeightContribution {
  bitIndex: number;
  bit: '0' | '1';
  weight: bigint;
  contribution: bigint;
}

export interface UnsignedEncodeResult {
  width: BitWidth;
  inputValue: bigint;
  bits: string;
  hex: string;
  unsignedValue: bigint;
  range: { min: bigint; max: bigint };
  outOfRange: boolean;
  wrapped: boolean;
  contributions: BitWeightContribution[];
  steps: CalculationStep[];
}

export function encodeUnsigned(
  value: bigint,
  width: BitWidth,
  allowWrap = false
): Result<UnsignedEncodeResult> {
  const range = getUnsignedRange(width);
  const outOfRange = value < range.min || value > range.max;

  if (outOfRange && !allowWrap) {
    return {
      ok: false,
      error: {
        code: 'OUT_OF_RANGE',
        message: `${value.toString(10)} 超出 ${width} 位无符号整数范围 [${range.min.toString(10)}, ${range.max.toString(10)}]`,
        detail: '可以增大位宽，或显式开启“允许模 2ⁿ 截断”以观察定长位串截断行为。',
      },
    };
  }

  const mod = getModulus(width);
  const mask = getMask(width);
  const effective = ((value % mod) + mod) % mod & mask;
  const bits = effective.toString(2).padStart(width, '0');
  const hex = bitsToHex(bits);

  const contributions: BitWeightContribution[] = [];
  for (let i = 0; i < width; i++) {
    const bitIndex = width - 1 - i;
    const bit = bits[i] as '0' | '1';
    const weight = 1n << BigInt(bitIndex);
    contributions.push({
      bitIndex,
      bit,
      weight,
      contribution: bit === '1' ? weight : 0n,
    });
  }

  const steps: CalculationStep[] = [];
  if (outOfRange) {
    steps.push({
      title: `模 2^${width} 截断`,
      detail: `输入值 ${value.toString(10)} 超出无符号范围，按模 ${mod.toString(10)} 截断后得到固定位宽值 ${effective.toString(10)}（注意：这不再等于原数学整数）。`,
      formula: `${value.toString(10)} mod 2^${width} = ${effective.toString(10)}`,
      highlight: 'warning',
    });
  }
  steps.push({
    title: `转换为 ${width} 位无符号二进制`,
    detail: `将非负整数 ${effective.toString(10)} 展开为 ${width} 位二进制，不足高位补 0。`,
    bits,
    highlight: 'accent',
  });
  const activeTerms = contributions.filter((c) => c.bit === '1');
  steps.push({
    title: '按权求和验证',
    detail:
      activeTerms.length === 0
        ? '所有位均为 0，数值为 0。'
        : `共有 ${activeTerms.length} 个 1 位，将其对应权值 2^k 相加即可还原 ${effective.toString(10)}。`,
    formula:
      activeTerms.length === 0
        ? '0'
        : `${activeTerms.slice(0, 6).map((t) => `2^${t.bitIndex}`).join(' + ')}${activeTerms.length > 6 ? ' + ...' : ''} = ${effective.toString(10)}`,
    highlight: 'success',
  });

  return {
    ok: true,
    data: {
      width,
      inputValue: value,
      bits,
      hex,
      unsignedValue: effective,
      range,
      outOfRange,
      wrapped: outOfRange && allowWrap,
      contributions,
      steps,
    },
  };
}
