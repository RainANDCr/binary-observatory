import { BitwiseWidth, CalculationStep, Result } from '../types';
import { bitsToHex } from '../format/formatBits';
import { getMask, getModulus } from '../integers/ranges';
import { validateBitString } from '../integers/decodeSigned';

export type BinaryBitwiseOp = 'AND' | 'OR' | 'XOR';
export type UnaryBitwiseOp = 'NOT';
export type BitwiseOp = BinaryBitwiseOp | UnaryBitwiseOp | 'SHL' | 'LSR' | 'ASR';

export interface BitOperationDetail {
  bitIndex: number; // width - 1 down to 0
  bitA: '0' | '1';
  bitB?: '0' | '1';
  resultBit: '0' | '1';
  explanation: string;
}

export interface BitwiseOpResult {
  op: BinaryBitwiseOp | UnaryBitwiseOp;
  width: BitwiseWidth;
  bitsA: string;
  bitsB?: string;
  resultBits: string;
  hex: string;
  unsignedValue: bigint;
  signedValue: bigint;
  bitDetails: BitOperationDetail[];
  steps: CalculationStep[];
}

function toSigned(unsignedVal: bigint, width: BitwiseWidth): bigint {
  const half = 1n << BigInt(width - 1);
  const mod = getModulus(width);
  return unsignedVal >= half ? unsignedVal - mod : unsignedVal;
}

export function computeBitwiseBinary(
  op: BinaryBitwiseOp,
  rawBitsA: string,
  rawBitsB: string,
  width: BitwiseWidth
): Result<BitwiseOpResult> {
  const validA = validateBitString(rawBitsA, width);
  if (!validA.ok) return validA;
  const validB = validateBitString(rawBitsB, width);
  if (!validB.ok) return validB;

  const bitsA = validA.data;
  const bitsB = validB.data;
  const mask = getMask(width);
  const valA = BigInt(`0b${bitsA}`) & mask;
  const valB = BigInt(`0b${bitsB}`) & mask;

  let resVal: bigint;
  switch (op) {
    case 'AND':
      resVal = (valA & valB) & mask;
      break;
    case 'OR':
      resVal = (valA | valB) & mask;
      break;
    case 'XOR':
      resVal = (valA ^ valB) & mask;
      break;
  }

  const resultBits = resVal.toString(2).padStart(width, '0');
  const bitDetails: BitOperationDetail[] = [];

  for (let i = 0; i < width; i++) {
    const bitIndex = width - 1 - i;
    const a = bitsA[i] as '0' | '1';
    const b = bitsB[i] as '0' | '1';
    const r = resultBits[i] as '0' | '1';
    let explanation = '';
    if (op === 'AND') {
      explanation = r === '1' ? '两位都为 1，按位与结果为 1' : `A=${a}, B=${b}，至少有一位为 0，结果为 0`;
    } else if (op === 'OR') {
      explanation = r === '1' ? `A=${a}, B=${b}，至少有一位为 1，按位或结果为 1` : '两位都为 0，结果为 0';
    } else {
      explanation = r === '1' ? `A=${a} ≠ B=${b}，两位不同，按位异或结果为 1` : `A=${a} = B=${b}，两位相同，结果为 0`;
    }
    bitDetails.push({ bitIndex, bitA: a, bitB: b, resultBit: r, explanation });
  }

  const opSymbol = op === 'AND' ? '&' : op === 'OR' ? '|' : '^';
  const steps: CalculationStep[] = [
    {
      title: `按位对齐（${width} 位）`,
      detail: `将操作数 A 与 B 在 ${width} 位宽度内从高位 bit ${width - 1} 到低位 bit 0 逐位对齐。`,
      highlight: 'info',
    },
    {
      title: `执行逐位 ${op}（${opSymbol}）`,
      detail:
        op === 'AND'
          ? '规则：两位同时为 1 时结果为 1，否则为 0（常用于掩码提取特定位）。'
          : op === 'OR'
          ? '规则：任一位为 1 时结果为 1，全 0 时为 0（常用于将特定位置 1）。'
          : '规则：两位不同为 1，相同为 0（常用于翻转特定位或检测差异）。',
      bits: resultBits,
      highlight: 'accent',
    },
    {
      title: '结果多视角解释',
      detail: `结果位串按无符号解释为 ${resVal.toString(10)}，按 ${width} 位补码解释为 ${toSigned(resVal, width).toString(10)}，十六进制为 0x${bitsToHex(resultBits)}。`,
      highlight: 'success',
    },
  ];

  return {
    ok: true,
    data: {
      op,
      width,
      bitsA,
      bitsB,
      resultBits,
      hex: bitsToHex(resultBits),
      unsignedValue: resVal,
      signedValue: toSigned(resVal, width),
      bitDetails,
      steps,
    },
  };
}

export function computeBitwiseNot(
  rawBitsA: string,
  width: BitwiseWidth
): Result<BitwiseOpResult> {
  const validA = validateBitString(rawBitsA, width);
  if (!validA.ok) return validA;

  const bitsA = validA.data;
  const mask = getMask(width);
  const valA = BigInt(`0b${bitsA}`) & mask;
  const resVal = (~valA) & mask;
  const resultBits = resVal.toString(2).padStart(width, '0');

  const bitDetails: BitOperationDetail[] = [];
  for (let i = 0; i < width; i++) {
    const bitIndex = width - 1 - i;
    const a = bitsA[i] as '0' | '1';
    const r = resultBits[i] as '0' | '1';
    bitDetails.push({
      bitIndex,
      bitA: a,
      resultBit: r,
      explanation: `bit ${bitIndex} 从 ${a} 翻转为 ${r}`,
    });
  }

  const steps: CalculationStep[] = [
    {
      title: `限定 ${width} 位内按位取反（~）`,
      detail: `在固定位宽 ${width} 位内将每一个 0 变为 1、每一个 1 变为 0。使用 BigInt 与 ${width} 位掩码计算，不受 JavaScript 32 位位运算限制。`,
      bits: resultBits,
      highlight: 'accent',
    },
    {
      title: '结果解释',
      detail: `无符号解释为 ${resVal.toString(10)}，补码解释为 ${toSigned(resVal, width).toString(10)}（在补码中 ~x = -x - 1）。`,
      highlight: 'success',
    },
  ];

  return {
    ok: true,
    data: {
      op: 'NOT',
      width,
      bitsA,
      resultBits,
      hex: bitsToHex(resultBits),
      unsignedValue: resVal,
      signedValue: toSigned(resVal, width),
      bitDetails,
      steps,
    },
  };
}
