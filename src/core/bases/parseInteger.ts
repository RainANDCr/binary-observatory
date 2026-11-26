import { Radix, Result } from '../types';

export interface ParsedInteger {
  value: bigint;
  isNegative: boolean;
  isNegativeZero: boolean;
  normalizedDigits: string;
  base: Radix;
}

const RADIX_PATTERNS: Record<Radix, { regex: RegExp; allowedDesc: string }> = {
  2: { regex: /^[01]+$/, allowedDesc: '0 或 1' },
  8: { regex: /^[0-7]+$/, allowedDesc: '0–7' },
  10: { regex: /^[0-9]+$/, allowedDesc: '0–9' },
  16: { regex: /^[0-9a-fA-F]+$/, allowedDesc: '0–9、A–F、a–f' },
};

const MAX_ABS_VALUE = (1n << 256n) - 1n;

export function parseIntegerStrict(rawInput: string, base: Radix): Result<ParsedInteger> {
  const trimmed = rawInput.trim();
  if (trimmed.length === 0) {
    return {
      ok: false,
      error: {
        code: 'EMPTY_INPUT',
        message: '请输入数值',
        detail: '当前输入为空，请输入合法的整数。',
      },
    };
  }

  let isNegative = false;
  let body = trimmed;
  if (body.startsWith('-')) {
    isNegative = true;
    body = body.slice(1);
  } else if (body.startsWith('+')) {
    body = body.slice(1);
  }

  if (body.length === 0) {
    return {
      ok: false,
      error: {
        code: 'INVALID_FORMAT',
        message: '缺少数字部分',
        detail: '仅有正负号不是合法的整数输入。',
      },
    };
  }

  const rule = RADIX_PATTERNS[base];
  if (!rule.regex.test(body)) {
    const invalidChars = Array.from(new Set(body.split('').filter((ch) => !rule.regex.test(ch)))).join('、');
    return {
      ok: false,
      error: {
        code: 'INVALID_CHARACTER',
        message: `${base} 进制输入包含非法字符：${invalidChars}`,
        detail: `${base} 进制仅接受字符 ${rule.allowedDesc}，系统不会静默删除非法字符。`,
      },
    };
  }

  const upperBody = body.toUpperCase();
  const baseBig = BigInt(base);
  let magnitude = 0n;
  for (let i = 0; i < upperBody.length; i++) {
    const digit = parseInt(upperBody[i], base);
    magnitude = magnitude * baseBig + BigInt(digit);
    if (magnitude > MAX_ABS_VALUE) {
      return {
        ok: false,
        error: {
          code: 'OUT_OF_RANGE',
          message: '数值超出进制转换器支持范围（最大 256 位无符号幅值）',
          detail: '请缩短输入位数以保证步骤展示与计算性能。',
        },
      };
    }
  }

  const isNegativeZero = isNegative && magnitude === 0n;
  const value = isNegative && magnitude !== 0n ? -magnitude : magnitude;

  return {
    ok: true,
    data: {
      value,
      isNegative: value < 0n,
      isNegativeZero,
      normalizedDigits: upperBody.replace(/^0+(?=[0-9A-F])/, ''),
      base,
    },
  };
}
