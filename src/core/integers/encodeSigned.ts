import { BitWidth, CalculationStep, Result, SignedEncoding } from '../types';
import { bitsToHex, formatSignedZero } from '../format/formatBits';
import { parseIntegerStrict } from '../bases/parseInteger';
import {
  getMask,
  getModulus,
  getOnesComplementRange,
  getSignMagnitudeRange,
  getTwosComplementRange,
  IntegerRange,
} from './ranges';

export interface SingleSignedEncodingView {
  encoding: SignedEncoding;
  label: string;
  englishLabel: string;
  available: boolean;
  outOfRange: boolean;
  wrapped: boolean;
  bits: string;
  signBit: '0' | '1' | '';
  magnitudeBits: string;
  hex: string;
  decodedDecimal: string;
  isNegativeZero: boolean;
  range: IntegerRange;
  steps: CalculationStep[];
  reason?: string;
}

export interface SignedEncodingsComparison {
  width: BitWidth;
  inputText: string;
  inputValue: bigint;
  inputIsNegativeZero: boolean;
  signMagnitude: SingleSignedEncodingView;
  onesComplement: SingleSignedEncodingView;
  twosComplement: SingleSignedEncodingView;
}

function flipBits(bits: string): string {
  let out = '';
  for (let i = 0; i < bits.length; i++) {
    out += bits[i] === '0' ? '1' : '0';
  }
  return out;
}

function buildSignMagnitude(
  value: bigint,
  isNegativeZero: boolean,
  width: BitWidth
): SingleSignedEncodingView {
  const range = getSignMagnitudeRange(width);
  const outOfRange = value < range.min || value > range.max;
  if (outOfRange) {
    return {
      encoding: 'sign-magnitude',
      label: '原码',
      englishLabel: 'Sign-Magnitude',
      available: false,
      outOfRange: true,
      wrapped: false,
      bits: '',
      signBit: '',
      magnitudeBits: '',
      hex: '',
      decodedDecimal: '',
      isNegativeZero: false,
      range,
      reason: `${value.toString(10)} 超出 ${width} 位原码可表示范围 [${range.min.toString(10)}, ${range.max.toString(10)}]（例如 -2^(${width - 1}) 无法用原码表示）。`,
      steps: [
        {
          title: '范围检查失败',
          detail: `${width} 位原码保留 1 位符号位和 ${width - 1} 位数值位，最大幅值为 2^${width - 1} - 1 = ${range.max.toString(10)}。`,
          highlight: 'danger',
        },
      ],
    };
  }

  const isNeg = value < 0n || isNegativeZero;
  const absVal = value < 0n ? -value : value;
  const signBit: '0' | '1' = isNeg ? '1' : '0';
  const magnitudeBits = absVal.toString(2).padStart(width - 1, '0');
  const bits = signBit + magnitudeBits;
  const steps: CalculationStep[] = [
    {
      title: '1. 确定符号位（Sign Bit）',
      detail: isNeg
        ? `${isNegativeZero ? '-0' : value.toString(10)} 带负号，最高位符号位设为 1。`
        : `${value.toString(10)} 为非负数，最高位符号位设为 0。`,
      bits: signBit,
      highlight: 'info',
    },
    {
      title: `2. 展开 ${width - 1} 位绝对值`,
      detail: `取绝对值 |${formatSignedZero(value, isNegativeZero)}| = ${absVal.toString(10)}，写成 ${width - 1} 位二进制：${magnitudeBits}。`,
      bits: magnitudeBits,
      highlight: 'accent',
    },
    {
      title: '3. 拼接原码',
      detail: `符号位 ${signBit} 与数值位 ${magnitudeBits} 直接拼接得到原码。${isNegativeZero ? '注意：原码存在 +0 (000...0) 与 -0 (100...0) 两种零。' : ''}`,
      bits,
      highlight: 'success',
    },
  ];

  return {
    encoding: 'sign-magnitude',
    label: '原码',
    englishLabel: 'Sign-Magnitude',
    available: true,
    outOfRange: false,
    wrapped: false,
    bits,
    signBit,
    magnitudeBits,
    hex: bitsToHex(bits),
    decodedDecimal: formatSignedZero(value, isNegativeZero),
    isNegativeZero,
    range,
    steps,
  };
}

function buildOnesComplement(
  value: bigint,
  isNegativeZero: boolean,
  width: BitWidth
): SingleSignedEncodingView {
  const range = getOnesComplementRange(width);
  const outOfRange = value < range.min || value > range.max;
  if (outOfRange) {
    return {
      encoding: 'ones-complement',
      label: '反码',
      englishLabel: "One's Complement",
      available: false,
      outOfRange: true,
      wrapped: false,
      bits: '',
      signBit: '',
      magnitudeBits: '',
      hex: '',
      decodedDecimal: '',
      isNegativeZero: false,
      range,
      reason: `${value.toString(10)} 超出 ${width} 位反码可表示范围 [${range.min.toString(10)}, ${range.max.toString(10)}]。`,
      steps: [
        {
          title: '范围检查失败',
          detail: `${width} 位反码的范围与原码相同，为 [${range.min.toString(10)}, ${range.max.toString(10)}]，无法表示 ${value.toString(10)}。`,
          highlight: 'danger',
        },
      ],
    };
  }

  const isNeg = value < 0n || isNegativeZero;
  const absVal = value < 0n ? -value : value;
  const posBits = absVal.toString(2).padStart(width, '0');
  const bits = isNeg ? flipBits(posBits) : posBits;
  const signBit = bits[0] as '0' | '1';
  const magnitudeBits = bits.slice(1);

  const steps: CalculationStep[] = isNeg
    ? [
        {
          title: '1. 先写出对应正数（绝对值）的位串',
          detail: `|${formatSignedZero(value, isNegativeZero)}| = ${absVal.toString(10)} 的 ${width} 位二进制表示为 ${posBits}。`,
          bits: posBits,
          highlight: 'info',
        },
        {
          title: '2. 按位取反得到反码',
          detail: `对 ${posBits} 的每一位（含符号位）执行 0↔1 翻转，等价于原码保持符号位为 1、数值位按位取反。${isNegativeZero ? '全 1 位串即为反码的 -0。' : ''}`,
          bits,
          highlight: 'success',
        },
      ]
    : [
        {
          title: '正数与 +0 的反码与原码相同',
          detail: `非负数 ${value.toString(10)} 直接表示为 ${width} 位二进制，最高位为 0。`,
          bits,
          highlight: 'success',
        },
      ];

  return {
    encoding: 'ones-complement',
    label: '反码',
    englishLabel: "One's Complement",
    available: true,
    outOfRange: false,
    wrapped: false,
    bits,
    signBit,
    magnitudeBits,
    hex: bitsToHex(bits),
    decodedDecimal: formatSignedZero(value, isNegativeZero),
    isNegativeZero,
    range,
    steps,
  };
}

function buildTwosComplement(
  value: bigint,
  isNegativeZero: boolean,
  width: BitWidth,
  allowWrap: boolean
): SingleSignedEncodingView {
  const range = getTwosComplementRange(width);
  const outOfRange = value < range.min || value > range.max;

  if (outOfRange && !allowWrap) {
    return {
      encoding: 'twos-complement',
      label: '补码',
      englishLabel: "Two's Complement",
      available: false,
      outOfRange: true,
      wrapped: false,
      bits: '',
      signBit: '',
      magnitudeBits: '',
      hex: '',
      decodedDecimal: '',
      isNegativeZero: false,
      range,
      reason: `${value.toString(10)} 超出 ${width} 位补码范围 [${range.min.toString(10)}, ${range.max.toString(10)}]。`,
      steps: [
        {
          title: '范围检查失败',
          detail: `${width} 位补码范围是 [-2^${width - 1}, 2^${width - 1}-1]，可增大位宽或开启模 2ⁿ 截断模式观察溢出绕回。`,
          highlight: 'danger',
        },
      ],
    };
  }

  const mod = getModulus(width);
  const mask = getMask(width);
  const rawMod = (((value % mod) + mod) % mod) & mask;
  const bits = rawMod.toString(2).padStart(width, '0');
  const signBit = bits[0] as '0' | '1';
  const magnitudeBits = bits.slice(1);
  const half = 1n << BigInt(width - 1);
  const decodedVal = rawMod >= half ? rawMod - mod : rawMod;

  const steps: CalculationStep[] = [];
  if (outOfRange && allowWrap) {
    steps.push({
      title: `模 2^${width} 截断（定长绕回）`,
      detail: `${value.toString(10)} 超出 ${width} 位补码范围，保留低 ${width} 位后解释为 ${decodedVal.toString(10)}（不等于原数学整数）。`,
      formula: `${value.toString(10)} ≡ ${decodedVal.toString(10)} (mod 2^${width})`,
      highlight: 'warning',
    });
  }

  if (isNegativeZero) {
    steps.push({
      title: '补码只有唯一的零（0）',
      detail: `按“取反加一”计算 -0：000...0 取反得 111...1，再加 1 得 1_000...0，丢弃最高位进位后仍为全 0。补码不存在负零，因此能多表示一个最小负数 -2^${width - 1}。`,
      bits,
      highlight: 'info',
    });
  } else if (decodedVal >= 0n) {
    steps.push({
      title: '非负数的补码与原码相同',
      detail: `非负数 ${decodedVal.toString(10)} 直接写成 ${width} 位二进制，最高位权值 -2^${width - 1} 对应位为 0。`,
      bits,
      highlight: 'success',
    });
  } else if (decodedVal === range.min) {
    steps.push({
      title: `最小负数 -2^${width - 1} 的特殊补码`,
      detail: `在 ${width} 位补码中，最高位（符号位）的权值是 -2^${width - 1} = ${range.min.toString(10)}。因此仅最高位为 1、其余位为 0 即精确表示 ${range.min.toString(10)}。`,
      formula: `-1 × 2^${width - 1} + 0 = ${range.min.toString(10)}`,
      bits,
      highlight: 'accent',
    });
    steps.push({
      title: '注意：最小负数没有同位宽的相反数',
      detail: `对 ${range.min.toString(10)} 取相反数需要 +${half.toString(10)}，但 ${width} 位补码最大值仅为 ${range.max.toString(10)}。按位取反加一会回到 ${bits} 本身。`,
      highlight: 'warning',
    });
  } else {
    const absVal = -decodedVal;
    const posBits = absVal.toString(2).padStart(width, '0');
    const inverted = flipBits(posBits);
    steps.push({
      title: '1. 写出对应正数的位串',
      detail: `+${absVal.toString(10)} 的 ${width} 位二进制为 ${posBits}。`,
      bits: posBits,
      highlight: 'info',
    });
    steps.push({
      title: '2. 按位取反（得到反码）',
      detail: `对所有 ${width} 位按位取反，得到 ${inverted}。`,
      bits: inverted,
      highlight: 'accent',
    });
    steps.push({
      title: '3. 最低位加 1（得到补码）',
      detail: `在反码基础上加 1，等价于计算 2^${width} - ${absVal.toString(10)} = ${rawMod.toString(10)}。`,
      formula: `(${inverted})₂ + 1 = (${bits})₂`,
      bits,
      highlight: 'success',
    });
  }

  return {
    encoding: 'twos-complement',
    label: '补码',
    englishLabel: "Two's Complement",
    available: true,
    outOfRange,
    wrapped: outOfRange && allowWrap,
    bits,
    signBit,
    magnitudeBits,
    hex: bitsToHex(bits),
    decodedDecimal: decodedVal.toString(10),
    isNegativeZero: false,
    range,
    steps,
  };
}

export function encodeSignedFromDecimal(
  rawInput: string,
  width: BitWidth,
  allowWrap = false
): Result<SignedEncodingsComparison> {
  const parsed = parseIntegerStrict(rawInput, 10);
  if (!parsed.ok) return parsed;

  const { value, isNegativeZero } = parsed.data;
  const signMagnitude = buildSignMagnitude(value, isNegativeZero, width);
  const onesComplement = buildOnesComplement(value, isNegativeZero, width);
  const twosComplement = buildTwosComplement(value, isNegativeZero, width, allowWrap);

  return {
    ok: true,
    data: {
      width,
      inputText: rawInput.trim(),
      inputValue: value,
      inputIsNegativeZero: isNegativeZero,
      signMagnitude,
      onesComplement,
      twosComplement,
    },
  };
}
