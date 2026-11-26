import { BitWidth, CalculationStep, Result } from '../types';
import { bitsToHex } from '../format/formatBits';
import {
  getMask,
  getModulus,
  getTwosComplementRange,
  getUnsignedRange,
  IntegerRange,
} from '../integers/ranges';

export type ArithmeticOp = 'ADD' | 'SUB';
export type ArithmeticMode = 'unsigned' | 'signed';

export interface RippleCarryBit {
  bitIndex: number;
  bitA: '0' | '1';
  bitB: '0' | '1';
  carryIn: '0' | '1';
  sumBit: '0' | '1';
  carryOut: '0' | '1';
}

export interface FixedArithmeticResult {
  width: BitWidth;
  mode: ArithmeticMode;
  op: ArithmeticOp;
  operandA: bigint;
  operandB: bigint;
  range: IntegerRange;
  bitsA: string;
  bitsB: string;
  effectiveAddendB: string; // for SUB, shows ~B (with carryIn=1) or two's complement of B
  exactMathResult: bigint;
  fixedBits: string;
  fixedHex: string;
  fixedUnsignedValue: bigint;
  fixedSignedValue: bigint;
  interpretedResult: bigint;
  carryOut: boolean; // MSB carry out of bit n-1 (from adder)
  borrowOut: boolean; // Unsigned subtraction borrow (A < B)
  carryIntoSign: boolean; // Carry into bit n-1
  unsignedOverflow: boolean;
  signedOverflow: boolean;
  overflow: boolean; // overflow under the selected mode
  rippleBits: RippleCarryBit[];
  steps: CalculationStep[];
}

function encodeModBits(val: bigint, width: BitWidth): string {
  const mod = getModulus(width);
  const mask = getMask(width);
  return ((((val % mod) + mod) % mod) & mask).toString(2).padStart(width, '0');
}

export function computeFixedArithmetic(
  operandA: bigint,
  operandB: bigint,
  op: ArithmeticOp,
  mode: ArithmeticMode,
  width: BitWidth
): Result<FixedArithmeticResult> {
  const range = mode === 'unsigned' ? getUnsignedRange(width) : getTwosComplementRange(width);

  if (operandA < range.min || operandA > range.max) {
    return {
      ok: false,
      error: {
        code: 'OUT_OF_RANGE',
        message: `操作数 A (${operandA.toString(10)}) 超出 ${width} 位${mode === 'unsigned' ? '无符号' : '有符号补码'}范围 [${range.min.toString(10)}, ${range.max.toString(10)}]`,
      },
    };
  }
  if (operandB < range.min || operandB > range.max) {
    return {
      ok: false,
      error: {
        code: 'OUT_OF_RANGE',
        message: `操作数 B (${operandB.toString(10)}) 超出 ${width} 位${mode === 'unsigned' ? '无符号' : '有符号补码'}范围 [${range.min.toString(10)}, ${range.max.toString(10)}]`,
      },
    };
  }

  const bitsA = encodeModBits(operandA, width);
  const bitsB = encodeModBits(operandB, width);
  const exactMathResult = op === 'ADD' ? operandA + operandB : operandA - operandB;

  // Hardware adder computes A + B (for ADD) or A + (~B) + 1 (for SUB)
  const effectiveB =
    op === 'ADD'
      ? bitsB
      : bitsB
          .split('')
          .map((ch) => (ch === '0' ? '1' : '0'))
          .join('');

  const rippleBits: RippleCarryBit[] = [];
  let carry = op === 'SUB' ? 1 : 0;
  let resultChars: string[] = new Array(width);
  let carryIntoSign = false;
  let carryOut = false;

  for (let bitIndex = 0; bitIndex < width; bitIndex++) {
    const strIdx = width - 1 - bitIndex;
    const aBit = bitsA[strIdx] === '1' ? 1 : 0;
    const bBit = effectiveB[strIdx] === '1' ? 1 : 0;
    if (bitIndex === width - 1) {
      carryIntoSign = carry === 1;
    }
    const sum = aBit + bBit + carry;
    const sumBit = (sum & 1) === 1 ? '1' : '0';
    const nextCarry = sum >= 2 ? 1 : 0;
    resultChars[strIdx] = sumBit;

    rippleBits.unshift({
      bitIndex,
      bitA: bitsA[strIdx] as '0' | '1',
      bitB: effectiveB[strIdx] as '0' | '1',
      carryIn: carry === 1 ? '1' : '0',
      sumBit,
      carryOut: nextCarry === 1 ? '1' : '0',
    });

    if (bitIndex === width - 1) {
      carryOut = nextCarry === 1;
    }
    carry = nextCarry;
  }

  const fixedBits = resultChars.join('');
  const fixedHex = bitsToHex(fixedBits);
  const mod = getModulus(width);
  const half = 1n << BigInt(width - 1);
  const fixedUnsignedValue = BigInt(`0b${fixedBits}`);
  const fixedSignedValue =
    fixedUnsignedValue >= half ? fixedUnsignedValue - mod : fixedUnsignedValue;

  const borrowOut = op === 'SUB' && !carryOut; // In A + ~B + 1, carryOut=0 means borrow occurred (unsigned A < B)
  const unsignedOverflow = op === 'ADD' ? carryOut : borrowOut;
  // Signed overflow: carryIntoSign XOR carryOut (equivalently sign rules)
  const signedOverflow = carryIntoSign !== carryOut;
  const overflow = mode === 'unsigned' ? unsignedOverflow : signedOverflow;
  const interpretedResult = mode === 'unsigned' ? fixedUnsignedValue : fixedSignedValue;

  const opSymbol = op === 'ADD' ? '+' : '-';
  const steps: CalculationStep[] = [
    {
      title: '1. 数学精确结果',
      detail: `在无限精度整数下，${operandA.toString(10)} ${opSymbol} ${operandB.toString(10)} = ${exactMathResult.toString(10)}。`,
      formula: `${operandA.toString(10)} ${opSymbol} ${operandB.toString(10)} = ${exactMathResult.toString(10)}`,
      highlight: 'info',
    },
    {
      title:
        op === 'ADD'
          ? `2. ${width} 位硬件加法器逐位相加`
          : `2. 减法转为补码加法 A + (~B) + 1`,
      detail:
        op === 'ADD'
          ? `将 ${bitsA} 与 ${bitsB} 从最低位相加，截断保留低 ${width} 位得到 ${fixedBits}。`
          : `对 B (${bitsB}) 按位取反得 ${effectiveB}，并将初始进位 Cin 设为 1，与 A (${bitsA}) 相加得 ${fixedBits}。`,
      bits: fixedBits,
      highlight: 'accent',
    },
    {
      title: '3. 进位标志与溢出标志区分',
      detail: `进入最高位的进位 C_{n-1} = ${carryIntoSign ? 1 : 0}，最高位向外进位 C_n = ${carryOut ? 1 : 0}。无符号溢出判定看 ${op === 'ADD' ? 'C_n = 1' : '借位 (C_n = 0)'} → ${unsignedOverflow ? '溢出' : '未溢出'}；有符号补码溢出判定看 C_{n-1} ⊕ C_n → ${signedOverflow ? '溢出' : '未溢出'}。`,
      formula: `C_${width - 1}=${carryIntoSign ? 1 : 0}, C_${width}=${carryOut ? 1 : 0} ⇒ Signed OF = ${signedOverflow ? 1 : 0}`,
      highlight: overflow ? 'danger' : 'success',
    },
    {
      title: overflow ? '4. 发生定长溢出（结果绕回）' : '4. 未发生溢出（结果与数学值一致）',
      detail: overflow
        ? `当前 ${mode === 'unsigned' ? '无符号' : '有符号补码'} 模式解释结果位串 ${fixedBits} 为 ${interpretedResult.toString(10)}，与数学精确值 ${exactMathResult.toString(10)} 相差 ${mod.toString(10)} 的整数倍。`
        : `结果 ${interpretedResult.toString(10)} 落在 [${range.min.toString(10)}, ${range.max.toString(10)}] 范围内，与数学结果完全一致。${mode === 'signed' && carryOut ? '注意：虽然最高位产生了进位 C_n=1，但 C_{n-1} 也为 1，因此有符号补码并未溢出！' : ''}`,
      highlight: overflow ? 'danger' : 'success',
    },
  ];

  return {
    ok: true,
    data: {
      width,
      mode,
      op,
      operandA,
      operandB,
      range,
      bitsA,
      bitsB,
      effectiveAddendB: effectiveB,
      exactMathResult,
      fixedBits,
      fixedHex,
      fixedUnsignedValue,
      fixedSignedValue,
      interpretedResult,
      carryOut,
      borrowOut,
      carryIntoSign,
      unsignedOverflow,
      signedOverflow,
      overflow,
      rippleBits,
      steps,
    },
  };
}
