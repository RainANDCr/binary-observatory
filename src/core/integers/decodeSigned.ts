import { BitWidth, CalculationStep, Result } from '../types';
import { bitsToHex, formatSignedZero } from '../format/formatBits';
import { getModulus } from './ranges';

export interface DecodedBitString {
  width: BitWidth;
  bits: string;
  hex: string;
  unsignedValue: bigint;
  signMagnitude: {
    value: bigint;
    display: string;
    isNegativeZero: boolean;
    steps: CalculationStep[];
  };
  onesComplement: {
    value: bigint;
    display: string;
    isNegativeZero: boolean;
    steps: CalculationStep[];
  };
  twosComplement: {
    value: bigint;
    display: string;
    steps: CalculationStep[];
  };
}

function flipBits(bits: string): string {
  let out = '';
  for (let i = 0; i < bits.length; i++) {
    out += bits[i] === '0' ? '1' : '0';
  }
  return out;
}

export function validateBitString(rawBits: string, width: BitWidth): Result<string> {
  const cleaned = rawBits.replace(/\s+/g, '');
  if (!cleaned) {
    return {
      ok: false,
      error: {
        code: 'EMPTY_INPUT',
        message: '位串为空',
        detail: `请输入 ${width} 位由 0 和 1 组成的二进制位串。`,
      },
    };
  }
  if (!/^[01]+$/.test(cleaned)) {
    return {
      ok: false,
      error: {
        code: 'INVALID_BIT_STRING',
        message: '位串包含非二进制字符',
        detail: '二进制位串只允许包含字符 0 和 1（可含空格分隔）。',
      },
    };
  }
  if (cleaned.length !== width) {
    return {
      ok: false,
      error: {
        code: 'INVALID_BIT_STRING',
        message:
          cleaned.length < width
            ? `位数不足：当前为 ${cleaned.length} 位，需要 ${width} 位`
            : `位数超出：当前为 ${cleaned.length} 位，需要 ${width} 位`,
        detail: `请补全或调整为恰好 ${width} 位二进制位串。`,
      },
    };
  }
  return { ok: true, data: cleaned };
}

export function decodeBitString(rawBits: string, width: BitWidth): Result<DecodedBitString> {
  const valid = validateBitString(rawBits, width);
  if (!valid.ok) return valid;

  const bits = valid.data;
  const hex = bitsToHex(bits);
  const unsignedValue = BigInt(`0b${bits}`);
  const signBit = bits[0] as '0' | '1';
  const magBits = bits.slice(1);
  const magValue = magBits.length > 0 ? BigInt(`0b${magBits}`) : 0n;

  // 1. Sign-Magnitude
  const smNegZero = signBit === '1' && magValue === 0n;
  const smValue = signBit === '1' ? -magValue : magValue;
  const smDisplay = formatSignedZero(smValue, smNegZero);
  const smSteps: CalculationStep[] = [
    {
      title: '读取符号位与数值位',
      detail: `最高位符号位为 ${signBit}（${signBit === '1' ? '负' : '正'}），其余 ${width - 1} 位数值位为 ${magBits}（十进制 ${magValue.toString(10)}）。`,
      formula: `${signBit === '1' ? '-' : '+'}${magValue.toString(10)} = ${smDisplay}`,
      highlight: smNegZero ? 'warning' : 'info',
    },
  ];

  // 2. One's Complement
  const isAllOnes = /^1+$/.test(bits);
  let ocValue: bigint;
  let ocNegZero = false;
  const ocSteps: CalculationStep[] = [];
  if (signBit === '0') {
    ocValue = unsignedValue;
    ocSteps.push({
      title: '符号位为 0（非负数）',
      detail: `直接按无符号二进制读出数值：${ocValue.toString(10)}。`,
      highlight: 'info',
    });
  } else if (isAllOnes) {
    ocValue = 0n;
    ocNegZero = true;
    ocSteps.push({
      title: '全 1 位串在反码中表示 -0',
      detail: '对全 1 按位取反得全 0，因此反码将全 1 解释为负零 (-0)。',
      highlight: 'warning',
    });
  } else {
    const inverted = flipBits(bits);
    const invVal = BigInt(`0b${inverted}`);
    ocValue = -invVal;
    ocSteps.push({
      title: '符号位为 1（负数），按位取反求绝对值',
      detail: `将 ${bits} 按位取反得 ${inverted}（绝对值 ${invVal.toString(10)}），加上负号得 ${ocValue.toString(10)}。`,
      bits: inverted,
      highlight: 'accent',
    });
  }
  const ocDisplay = formatSignedZero(ocValue, ocNegZero);

  // 3. Two's Complement
  const mod = getModulus(width);
  const signWeight = 1n << BigInt(width - 1);
  const tcValue = signBit === '1' ? unsignedValue - mod : unsignedValue;
  const tcSteps: CalculationStep[] =
    signBit === '0'
      ? [
          {
            title: '符号位为 0（非负数）',
            detail: `最高位权值 -2^${width - 1} 不参与求和，直接按无符号权值读出 ${tcValue.toString(10)}。`,
            highlight: 'success',
          },
        ]
      : [
          {
            title: '按补码位权直接解码',
            detail: `最高位权值为 -2^${width - 1} = -${signWeight.toString(10)}，其余 ${width - 1} 位无符号值为 ${magValue.toString(10)}。`,
            formula: `-${signWeight.toString(10)} + ${magValue.toString(10)} = ${tcValue.toString(10)}`,
            highlight: 'success',
          },
        ];

  return {
    ok: true,
    data: {
      width,
      bits,
      hex,
      unsignedValue,
      signMagnitude: {
        value: smValue,
        display: smDisplay,
        isNegativeZero: smNegZero,
        steps: smSteps,
      },
      onesComplement: {
        value: ocValue,
        display: ocDisplay,
        isNegativeZero: ocNegZero,
        steps: ocSteps,
      },
      twosComplement: {
        value: tcValue,
        display: tcValue.toString(10),
        steps: tcSteps,
      },
    },
  };
}
