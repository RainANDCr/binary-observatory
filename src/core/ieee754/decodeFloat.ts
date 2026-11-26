import { CalculationStep, FloatPrecision, Result } from '../types';
import { bitsToHex } from '../format/formatBits';
import {
  classifyFloatFields,
  FLOAT_SPECS,
  FloatCategory,
  getCategoryLabel,
} from './classifyFloat';

export interface DecodedIEEE754 {
  precision: FloatPrecision;
  bits: string;
  signBit: '0' | '1';
  exponentBits: string;
  fractionBits: string;
  hex: string;
  rawExponent: number;
  bias: number;
  effectiveExponent: number | null;
  implicitBit: 0 | 1 | null;
  fractionValue: bigint;
  category: FloatCategory;
  categoryLabel: string;
  nanKind?: 'quiet' | 'signaling';
  jsNumber: number;
  displayValue: string;
  exactDecimal: string;
  significandBinary: string;
  reconstructionFormula: string;
  steps: CalculationStep[];
}

/**
 * Computes the exact decimal expansion of (-1)^sign * integerSignificand * 2^(exp2)
 * using pure BigInt arithmetic. Works for all finite binary32 and binary64 numbers!
 */
export function exactBinaryFloatToDecimal(
  signBit: '0' | '1',
  significandInt: bigint,
  exp2: number
): string {
  if (significandInt === 0n) {
    return signBit === '1' ? '-0' : '0';
  }
  const sign = signBit === '1' ? '-' : '';
  if (exp2 >= 0) {
    const val = significandInt << BigInt(exp2);
    return sign + val.toString(10);
  }
  // significandInt / 2^(-exp2) = significandInt * 5^(-exp2) / 10^(-exp2)
  const shift = -exp2;
  // Strip trailing factors of 2 to keep decimal representation minimal
  let sig = significandInt;
  let k = shift;
  while (k > 0 && (sig & 1n) === 0n) {
    sig >>= 1n;
    k--;
  }
  if (k === 0) {
    return sign + sig.toString(10);
  }
  const scaled = sig * 5n ** BigInt(k);
  const digits = scaled.toString(10);
  if (digits.length <= k) {
    return `${sign}0.${'0'.repeat(k - digits.length)}${digits}`;
  }
  const intPart = digits.slice(0, digits.length - k);
  const fracPart = digits.slice(digits.length - k);
  return `${sign}${intPart}.${fracPart}`;
}

function bitsToJsNumber(bits: string, precision: FloatPrecision): number {
  const buf = new ArrayBuffer(precision === 'binary32' ? 4 : 8);
  const view = new DataView(buf);
  if (precision === 'binary32') {
    view.setUint32(0, parseInt(bits, 2) >>> 0, false);
    return view.getFloat32(0, false);
  } else {
    view.setBigUint64(0, BigInt(`0b${bits}`), false);
    return view.getFloat64(0, false);
  }
}

export function decodeFloatBits(
  rawBits: string,
  precision: FloatPrecision
): Result<DecodedIEEE754> {
  const spec = FLOAT_SPECS[precision];
  const cleaned = rawBits.replace(/\s+/g, '');
  if (!/^[01]+$/.test(cleaned) || cleaned.length !== spec.totalBits) {
    return {
      ok: false,
      error: {
        code: 'INVALID_BIT_STRING',
        message: `${precision} 需要恰好 ${spec.totalBits} 位二进制位串`,
        detail: `当前长度为 ${cleaned.length} 位。`,
      },
    };
  }

  const signBit = cleaned[0] as '0' | '1';
  const exponentBits = cleaned.slice(1, 1 + spec.exponentBits);
  const fractionBits = cleaned.slice(1 + spec.exponentBits);
  const hex = bitsToHex(cleaned);
  const rawExponent = parseInt(exponentBits, 2);
  const fractionValue = BigInt(`0b${fractionBits}`);
  const category = classifyFloatFields(rawExponent, fractionValue, spec);
  const categoryLabel = getCategoryLabel(category, signBit);
  const jsNumber = bitsToJsNumber(cleaned, precision);

  let effectiveExponent: number | null = null;
  let implicitBit: 0 | 1 | null = null;
  let exactDecimal = '';
  let displayValue = '';
  let significandBinary = '';
  let reconstructionFormula = '';
  let nanKind: 'quiet' | 'signaling' | undefined;
  const steps: CalculationStep[] = [];

  steps.push({
    title: '1. 拆分 IEEE 754 三个字段',
    detail: `Sign = ${signBit}（${signBit === '1' ? '负号 -1' : '正号 +1'}），Exponent = ${exponentBits}（无符号值 ${rawExponent}），Fraction = ${fractionBits.slice(0, 16)}${fractionBits.length > 16 ? '...' : ''}。`,
    highlight: 'info',
  });

  if (category === 'zero') {
    effectiveExponent = null;
    implicitBit = 0;
    exactDecimal = signBit === '1' ? '-0' : '0';
    displayValue = signBit === '1' ? '-0' : '+0';
    significandBinary = `0.${fractionBits}`;
    reconstructionFormula = `(-1)^${signBit} × 0 = ${displayValue}`;
    steps.push({
      title: `2. 判定为${categoryLabel}`,
      detail: `阶码全为 0 且尾数字段全为 0。IEEE 754 保留符号位，因此 +0 (0x${'0'.repeat(spec.totalBits / 4)}) 与 -0 (0x8${'0'.repeat(spec.totalBits / 4 - 1)}) 编码不同。`,
      highlight: 'warning',
    });
  } else if (category === 'infinity') {
    exactDecimal = signBit === '1' ? '-Infinity' : '+Infinity';
    displayValue = signBit === '1' ? '-Infinity' : '+Infinity';
    significandBinary = '—';
    reconstructionFormula = signBit === '1' ? '-∞' : '+∞';
    steps.push({
      title: `2. 判定为${categoryLabel}`,
      detail: `阶码全为 1（${spec.maxRawExponent}）且尾数字段全为 0，表示带符号的无穷大。`,
      highlight: 'warning',
    });
  } else if (category === 'nan') {
    nanKind = fractionBits[0] === '1' ? 'quiet' : 'signaling';
    exactDecimal = 'NaN';
    displayValue = 'NaN';
    significandBinary = '—';
    reconstructionFormula = `NaN (${nanKind === 'quiet' ? 'Quiet NaN' : 'Signaling NaN'}, payload = 0x${bitsToHex(fractionBits)})`;
    steps.push({
      title: '2. 判定为 NaN（Not a Number）',
      detail: `阶码全为 1（${spec.maxRawExponent}）且尾数字段非零。最高尾数位为 ${fractionBits[0]}（常见 IEEE 754-2008 约定下为 ${nanKind === 'quiet' ? 'Quiet NaN' : 'Signaling NaN'}）。注意：NaN 不等于任何值，包括 NaN 自身；且不同非零尾数对应不同 payload。`,
      highlight: 'danger',
    });
  } else if (category === 'subnormal') {
    effectiveExponent = spec.minNormalExp; // 1 - bias
    implicitBit = 0;
    const exp2 = effectiveExponent - spec.fractionBits;
    exactDecimal = exactBinaryFloatToDecimal(signBit, fractionValue, exp2);
    displayValue = Object.is(jsNumber, -0) ? '-0' : String(jsNumber);
    significandBinary = `0.${fractionBits}`;
    reconstructionFormula = `(-1)^${signBit} × (0 + ${fractionValue.toString(10)} / 2^${spec.fractionBits}) × 2^(${effectiveExponent})`;
    steps.push({
      title: '2. 判定为非正规数（Subnormal）',
      detail: `阶码全为 0 但尾数字段非零。此时不添加隐含的最高位 1（隐含位为 0），实际指数固定为 1 - Bias = ${effectiveExponent}，用于实现 0 附近的渐进下溢（Gradual Underflow）。`,
      formula: reconstructionFormula,
      highlight: 'accent',
    });
    steps.push({
      title: '3. 重建精确二进制浮点值',
      detail: `该位模式在数学上精确等于 ${exactDecimal.length > 48 ? exactDecimal.slice(0, 48) + '...' : exactDecimal}（JS 常规显示：${displayValue}）。`,
      highlight: 'success',
    });
  } else {
    // normal
    effectiveExponent = rawExponent - spec.bias;
    implicitBit = 1;
    const fullSignificand = (1n << BigInt(spec.fractionBits)) + fractionValue;
    const exp2 = effectiveExponent - spec.fractionBits;
    exactDecimal = exactBinaryFloatToDecimal(signBit, fullSignificand, exp2);
    displayValue = Object.is(jsNumber, -0) ? '-0' : String(jsNumber);
    significandBinary = `1.${fractionBits}`;
    reconstructionFormula = `(-1)^${signBit} × (1 + ${fractionValue.toString(10)} / 2^${spec.fractionBits}) × 2^(${rawExponent} - ${spec.bias} = ${effectiveExponent})`;
    steps.push({
      title: '2. 计算有效指数（去除偏置 Bias）',
      detail: `阶码字段无符号值 E = ${rawExponent}（既非全 0 也非全 1），属于正规数。实际指数 e = E - Bias = ${rawExponent} - ${spec.bias} = ${effectiveExponent}。`,
      formula: `e = ${rawExponent} - ${spec.bias} = ${effectiveExponent}`,
      highlight: 'accent',
    });
    steps.push({
      title: '3. 恢复隐含前导位 1 并重建数值',
      detail: `正规数有效数 Significand = 1.${fractionBits.slice(0, 12)}${fractionBits.length > 12 ? '...' : ''}₂。乘以 2^(${effectiveExponent}) 并应用符号位。`,
      formula: reconstructionFormula,
      highlight: 'success',
    });
  }

  return {
    ok: true,
    data: {
      precision,
      bits: cleaned,
      signBit,
      exponentBits,
      fractionBits,
      hex,
      rawExponent,
      bias: spec.bias,
      effectiveExponent,
      implicitBit,
      fractionValue,
      category,
      categoryLabel,
      nanKind,
      jsNumber,
      displayValue,
      exactDecimal,
      significandBinary,
      reconstructionFormula,
      steps,
    },
  };
}
