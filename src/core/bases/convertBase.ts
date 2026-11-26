import { CalculationStep, Radix, Result } from '../types';
import { groupBinary } from '../format/formatBits';
import { parseIntegerStrict } from './parseInteger';

export interface DivisionStep {
  dividend: string;
  quotient: string;
  remainder: string;
}

export interface WeightTerm {
  position: number;
  digit: string;
  digitValue: number;
  weight: string;
  contribution: string;
}

export interface GroupConversionItem {
  bits: string;
  symbol: string;
}

export interface BaseConversionResult {
  value: bigint;
  isNegative: boolean;
  fromBase: Radix;
  binary: string;
  binaryPadded: string;
  groupedBinary: string;
  octal: string;
  decimal: string;
  hex: string;
  bitLength: number;
  divisionToBinary: DivisionStep[];
  weightTerms: WeightTerm[];
  octalGroups: GroupConversionItem[];
  hexGroups: GroupConversionItem[];
  steps: CalculationStep[];
}

export interface FractionStep {
  step: number;
  before: string;
  product: string;
  integerBit: '0' | '1';
  remainder: string;
}

export interface BinaryFractionResult {
  input: string;
  isNegative: boolean;
  integerPart: string;
  binaryInteger: string;
  binaryFraction: string;
  combinedBinary: string;
  exact: boolean;
  repeating: boolean;
  repeatStartIndex: number | null;
  steps: FractionStep[];
}

function formatWithSign(digits: string, isNegative: boolean): string {
  return isNegative && digits !== '0' ? `-${digits}` : digits;
}

export function convertBase(
  rawInput: string,
  fromBase: Radix,
  displayPadWidth = 0
): Result<BaseConversionResult> {
  const parsed = parseIntegerStrict(rawInput, fromBase);
  if (!parsed.ok) return parsed;

  const { value, isNegative, normalizedDigits } = parsed.data;
  const absVal = value < 0n ? -value : value;

  const rawBinary = absVal.toString(2);
  const rawOctal = absVal.toString(8);
  const rawDecimal = absVal.toString(10);
  const rawHex = absVal.toString(16).toUpperCase();

  const targetWidth = displayPadWidth > rawBinary.length ? displayPadWidth : rawBinary.length;
  const paddedUnsignedBinary = rawBinary.padStart(targetWidth, '0');

  // Repeated division by 2 (decimal -> binary)
  const divisionToBinary: DivisionStep[] = [];
  if (absVal === 0n) {
    divisionToBinary.push({ dividend: '0', quotient: '0', remainder: '0' });
  } else {
    let q = absVal;
    while (q > 0n) {
      const nextQ = q / 2n;
      const rem = q % 2n;
      divisionToBinary.push({
        dividend: q.toString(10),
        quotient: nextQ.toString(10),
        remainder: rem.toString(10),
      });
      q = nextQ;
    }
  }

  // Positional weight expansion (fromBase -> decimal)
  const weightTerms: WeightTerm[] = [];
  const baseBig = BigInt(fromBase);
  const digits = normalizedDigits;
  for (let i = 0; i < digits.length; i++) {
    const pos = digits.length - 1 - i;
    const digit = digits[i];
    const digitValue = parseInt(digit, fromBase);
    const weight = baseBig ** BigInt(pos);
    const contribution = BigInt(digitValue) * weight;
    weightTerms.push({
      position: pos,
      digit,
      digitValue,
      weight: weight.toString(10),
      contribution: contribution.toString(10),
    });
  }

  // Grouping binary into 3-bit octal & 4-bit hex
  const octPadLen = Math.ceil(rawBinary.length / 3) * 3;
  const octPadded = rawBinary.padStart(octPadLen, '0');
  const octalGroups: GroupConversionItem[] = [];
  for (let i = 0; i < octPadded.length; i += 3) {
    const chunk = octPadded.slice(i, i + 3);
    octalGroups.push({ bits: chunk, symbol: parseInt(chunk, 2).toString(8) });
  }

  const hexPadLen = Math.ceil(rawBinary.length / 4) * 4;
  const hexPadded = rawBinary.padStart(hexPadLen, '0');
  const hexGroups: GroupConversionItem[] = [];
  for (let i = 0; i < hexPadded.length; i += 4) {
    const chunk = hexPadded.slice(i, i + 4);
    hexGroups.push({ bits: chunk, symbol: parseInt(chunk, 2).toString(16).toUpperCase() });
  }

  const steps: CalculationStep[] = [];
  if (fromBase !== 10) {
    const formulaParts = weightTerms
      .slice(0, 8)
      .map((t) => `${t.digitValue}×${fromBase}^${t.position}`);
    steps.push({
      title: `按位权展开（${fromBase} 进制 → 十进制）`,
      detail: `将每一位数字乘以基数 ${fromBase} 的对应次幂后求和，得到绝对值 ${rawDecimal}${isNegative ? '，再保留负号' : ''}。`,
      formula: `${formulaParts.join(' + ')}${weightTerms.length > 8 ? ' + ...' : ''} = ${rawDecimal}`,
      highlight: 'info',
    });
  }

  steps.push({
    title: '除 2 取余法（十进制 → 二进制）',
    detail: `将 ${rawDecimal} 不断除以 2 记录余数，共 ${divisionToBinary.length} 步，从最后一次余数逆序排列得到 ${rawBinary}。`,
    bits: rawBinary,
    highlight: 'accent',
  });

  steps.push({
    title: '按 3 位分组转八进制',
    detail: `二进制从右向左每 3 位一组（左侧不足补 0）：${octalGroups.map((g) => `${g.bits}→${g.symbol}`).join(' | ')}。`,
    formula: `${octalGroups.map((g) => g.bits).join(' ')} = (${rawOctal})₈`,
  });

  steps.push({
    title: '按 4 位分组转十六进制',
    detail: `二进制从右向左每 4 位一组（左侧不足补 0）：${hexGroups.map((g) => `${g.bits}→${g.symbol}`).join(' | ')}。`,
    formula: `${hexGroups.map((g) => g.bits).join(' ')} = (${rawHex})₁₆`,
    highlight: 'success',
  });

  return {
    ok: true,
    data: {
      value,
      isNegative,
      fromBase,
      binary: formatWithSign(rawBinary, isNegative),
      binaryPadded: formatWithSign(paddedUnsignedBinary, isNegative),
      groupedBinary: formatWithSign(groupBinary(paddedUnsignedBinary, 4), isNegative),
      octal: formatWithSign(rawOctal, isNegative),
      decimal: formatWithSign(rawDecimal, isNegative),
      hex: formatWithSign(rawHex, isNegative),
      bitLength: rawBinary.length,
      divisionToBinary,
      weightTerms,
      octalGroups,
      hexGroups,
      steps,
    },
  };
}

/**
 * Exact rational arithmetic decimal fraction to binary converter.
 * Avoids floating point error during multiply-by-2 steps.
 */
export function convertDecimalFractionToBinary(
  rawInput: string,
  maxFractionBits = 24
): Result<BinaryFractionResult> {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: { code: 'EMPTY_INPUT', message: '请输入十进制小数' },
    };
  }
  const match = /^([+-])?(\d+)(?:\.(\d+))?$/.exec(trimmed);
  if (!match) {
    return {
      ok: false,
      error: {
        code: 'INVALID_FORMAT',
        message: '请输入合法的十进制小数，例如 0.375、-13.25 或 0.1',
      },
    };
  }

  const isNegative = match[1] === '-';
  const intStr = match[2];
  const fracStr = match[3] ?? '';
  const intVal = BigInt(intStr);
  const binaryInteger = intVal.toString(2);

  if (!fracStr || /^0+$/.test(fracStr)) {
    return {
      ok: true,
      data: {
        input: trimmed,
        isNegative: isNegative && intVal !== 0n,
        integerPart: intStr,
        binaryInteger,
        binaryFraction: '0',
        combinedBinary: `${isNegative && intVal !== 0n ? '-' : ''}${binaryInteger}`,
        exact: true,
        repeating: false,
        repeatStartIndex: null,
        steps: [],
      },
    };
  }

  const denom = 10n ** BigInt(fracStr.length);
  let num = BigInt(fracStr);
  const seenRemainders = new Map<bigint, number>();
  const steps: FractionStep[] = [];
  let binaryFraction = '';
  let exact = false;
  let repeating = false;
  let repeatStartIndex: number | null = null;

  const formatFrac = (n: bigint): string => {
    const s = n.toString(10).padStart(fracStr.length, '0');
    const trimmedZero = s.replace(/0+$/, '') || '0';
    return n === 0n ? '0' : `0.${trimmedZero}`;
  };

  for (let i = 0; i < maxFractionBits; i++) {
    if (num === 0n) {
      exact = true;
      break;
    }
    if (seenRemainders.has(num) && repeatStartIndex === null) {
      repeating = true;
      repeatStartIndex = seenRemainders.get(num)!;
    }
    seenRemainders.set(num, i);

    const before = formatFrac(num);
    const doubled = num * 2n;
    const bit: '0' | '1' = doubled >= denom ? '1' : '0';
    const rem = doubled >= denom ? doubled - denom : doubled;
    const product = `${bit}.${rem.toString(10).padStart(fracStr.length, '0').replace(/0+$/, '') || '0'}`;

    steps.push({
      step: i + 1,
      before,
      product,
      integerBit: bit,
      remainder: formatFrac(rem),
    });

    binaryFraction += bit;
    num = rem;
  }

  if (num === 0n) {
    exact = true;
  } else if (seenRemainders.has(num) && repeatStartIndex === null) {
    repeating = true;
    repeatStartIndex = seenRemainders.get(num)!;
  }

  const signPrefix = isNegative ? '-' : '';
  return {
    ok: true,
    data: {
      input: trimmed,
      isNegative,
      integerPart: intStr,
      binaryInteger,
      binaryFraction,
      combinedBinary: `${signPrefix}${binaryInteger}.${binaryFraction}${exact ? '' : '...'}`,
      exact,
      repeating,
      repeatStartIndex,
      steps,
    },
  };
}
