import { BitwiseWidth, CalculationStep, Result } from '../types';
import { bitsToHex } from '../format/formatBits';
import { getMask, getModulus } from '../integers/ranges';
import { validateBitString } from '../integers/decodeSigned';

export type ShiftOp = 'SHL' | 'LSR' | 'ASR';

export interface ShiftResult {
  op: ShiftOp;
  width: BitwiseWidth;
  bitsA: string;
  shiftAmount: number;
  resultBits: string;
  shiftedOutBits: string;
  filledBits: string;
  fillBit: '0' | '1';
  hex: string;
  unsignedValue: bigint;
  signedValue: bigint;
  steps: CalculationStep[];
}

function toSigned(unsignedVal: bigint, width: BitwiseWidth): bigint {
  const half = 1n << BigInt(width - 1);
  const mod = getModulus(width);
  return unsignedVal >= half ? unsignedVal - mod : unsignedVal;
}

export function computeShift(
  op: ShiftOp,
  rawBitsA: string,
  shiftAmount: number,
  width: BitwiseWidth
): Result<ShiftResult> {
  const validA = validateBitString(rawBitsA, width);
  if (!validA.ok) return validA;

  if (!Number.isInteger(shiftAmount) || shiftAmount < 0 || shiftAmount > width) {
    return {
      ok: false,
      error: {
        code: 'INVALID_SHIFT',
        message: `移位位数必须在 0 到 ${width} 之间的整数`,
        detail: `当前位宽为 ${width} 位，不支持负数或超过位宽的移位位数（不同编程语言对 >= 位宽的移位行为可能未定义或取模）。`,
      },
    };
  }

  const bitsA = validA.data;
  const mask = getMask(width);
  const valA = BigInt(`0b${bitsA}`) & mask;
  const signBit = bitsA[0] as '0' | '1';

  let resultBits = bitsA;
  let shiftedOutBits = '';
  let filledBits = '';
  let fillBit: '0' | '1' = '0';

  if (shiftAmount === 0) {
    resultBits = bitsA;
  } else if (op === 'SHL') {
    shiftedOutBits = bitsA.slice(0, shiftAmount);
    fillBit = '0';
    filledBits = '0'.repeat(shiftAmount);
    resultBits = bitsA.slice(shiftAmount) + filledBits;
  } else if (op === 'LSR') {
    shiftedOutBits = bitsA.slice(width - shiftAmount);
    fillBit = '0';
    filledBits = '0'.repeat(shiftAmount);
    resultBits = filledBits + bitsA.slice(0, width - shiftAmount);
  } else {
    // ASR: Arithmetic Right Shift copies sign bit
    shiftedOutBits = bitsA.slice(width - shiftAmount);
    fillBit = signBit;
    filledBits = signBit.repeat(shiftAmount);
    resultBits = filledBits + bitsA.slice(0, width - shiftAmount);
  }

  const resVal = BigInt(`0b${resultBits}`) & mask;
  const signedIn = toSigned(valA, width);
  const signedOut = toSigned(resVal, width);

  const steps: CalculationStep[] = [
    {
      title: `原始 ${width} 位位串`,
      detail: `输入无符号值 ${valA.toString(10)}，有符号补码值 ${signedIn.toString(10)}，符号位为 ${signBit}。`,
      bits: bitsA,
      highlight: 'info',
    },
  ];

  if (op === 'SHL') {
    steps.push({
      title: `逻辑左移 ${shiftAmount} 位（<<）`,
      detail: `高位（左侧）移出并丢弃 ${shiftAmount} 位：${shiftedOutBits || '无'}；低位（右侧）补入 ${shiftAmount} 个 0。`,
      bits: resultBits,
      highlight: 'accent',
    });
  } else if (op === 'LSR') {
    steps.push({
      title: `逻辑右移 ${shiftAmount} 位（>>>）`,
      detail: `低位（右侧）移出 ${shiftAmount} 位：${shiftedOutBits || '无'}；高位（左侧）一律补 0，不保留符号位（适合无符号数除以 2^${shiftAmount} 向下取整）。`,
      bits: resultBits,
      highlight: 'accent',
    });
  } else {
    steps.push({
      title: `算术右移 ${shiftAmount} 位（>>）`,
      detail: `低位（右侧）移出 ${shiftAmount} 位：${shiftedOutBits || '无'}；高位（左侧）复制原符号位 ${signBit}（共补入 ${shiftAmount} 个 ${signBit}），保持有符号数的正负号。`,
      bits: resultBits,
      highlight: 'accent',
    });
  }

  steps.push({
    title: '结果解释与语言差异提醒',
    detail: `结果无符号值 ${resVal.toString(10)}，有符号补码值 ${signedOut.toString(10)}，十六进制 0x${bitsToHex(resultBits)}。提示：C/C++ 中对有符号负数右移或左移溢出可能属于实现定义/未定义行为，Java 中 >> 为算术右移、>>> 为逻辑右移。`,
    highlight: 'success',
  });

  return {
    ok: true,
    data: {
      op,
      width,
      bitsA,
      shiftAmount,
      resultBits,
      shiftedOutBits,
      filledBits,
      fillBit,
      hex: bitsToHex(resultBits),
      unsignedValue: resVal,
      signedValue: signedOut,
      steps,
    },
  };
}
