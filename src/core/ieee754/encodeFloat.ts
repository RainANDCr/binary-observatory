import { FloatPrecision, Result } from '../types';
import { FLOAT_SPECS } from './classifyFloat';
import { DecodedIEEE754, decodeFloatBits } from './decodeFloat';

export function encodeFloatFromNumber(
  num: number,
  precision: FloatPrecision
): DecodedIEEE754 {
  const buf = new ArrayBuffer(precision === 'binary32' ? 4 : 8);
  const view = new DataView(buf);
  let bits: string;

  if (precision === 'binary32') {
    view.setFloat32(0, num, false);
    const u32 = view.getUint32(0, false);
    bits = u32.toString(2).padStart(32, '0');
  } else {
    view.setFloat64(0, num, false);
    const u64 = view.getBigUint64(0, false);
    bits = u64.toString(2).padStart(64, '0');
  }

  const decoded = decodeFloatBits(bits, precision);
  if (!decoded.ok) {
    throw new Error('Internal IEEE 754 decode error');
  }
  return decoded.data;
}

export function encodeFloatFromDecimalInput(
  rawInput: string,
  precision: FloatPrecision
): Result<DecodedIEEE754> {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: {
        code: 'EMPTY_INPUT',
        message: '请输入十进制浮点数、Infinity、-Infinity 或 NaN',
      },
    };
  }

  const lower = trimmed.toLowerCase();
  if (lower === 'nan') {
    // Canonical quiet NaN bit pattern (explicitly labeled)
    const canonicalNanBits =
      precision === 'binary32'
        ? '0' + '1'.repeat(8) + '1' + '0'.repeat(22)
        : '0' + '1'.repeat(11) + '1' + '0'.repeat(51);
    return decodeFloatBits(canonicalNanBits, precision);
  }
  if (lower === 'infinity' || lower === '+infinity' || lower === 'inf' || lower === '+inf') {
    return { ok: true, data: encodeFloatFromNumber(Infinity, precision) };
  }
  if (lower === '-infinity' || lower === '-inf') {
    return { ok: true, data: encodeFloatFromNumber(-Infinity, precision) };
  }

  // Strict decimal float syntax check (including scientific notation)
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(trimmed)) {
    return {
      ok: false,
      error: {
        code: 'INVALID_FORMAT',
        message: '浮点数格式无效',
        detail: '请输入合法的十进制小数或科学计数法（如 0.1、-13.25、1.4e-45、Infinity、NaN）。',
      },
    };
  }

  const num = Number(trimmed);
  if (Number.isNaN(num)) {
    return {
      ok: false,
      error: { code: 'INVALID_FORMAT', message: '无法解析为有效浮点数' },
    };
  }

  // Preserve -0 explicitly when user inputs "-0" or "-0.0"
  const effectiveNum = num === 0 && trimmed.startsWith('-') ? -0 : num;
  return { ok: true, data: encodeFloatFromNumber(effectiveNum, precision) };
}

export function encodeFloatFromHexInput(
  rawHex: string,
  precision: FloatPrecision
): Result<DecodedIEEE754> {
  const spec = FLOAT_SPECS[precision];
  const expectedHexLen = spec.totalBits / 4;
  const cleaned = rawHex.trim().replace(/^0[xX]/, '').replace(/\s+/g, '');
  if (!cleaned) {
    return {
      ok: false,
      error: {
        code: 'EMPTY_INPUT',
        message: `请输入 ${expectedHexLen} 位十六进制位模式`,
      },
    };
  }
  if (!/^[0-9a-fA-F]+$/.test(cleaned)) {
    return {
      ok: false,
      error: {
        code: 'INVALID_CHARACTER',
        message: '十六进制位模式包含非法字符',
        detail: '仅允许 0–9、A–F、a–f（可选 0x 前缀）。',
      },
    };
  }
  if (cleaned.length !== expectedHexLen) {
    return {
      ok: false,
      error: {
        code: 'INVALID_FORMAT',
        message: `${precision} 的十六进制位模式应恰好为 ${expectedHexLen} 个十六进制字符（当前为 ${cleaned.length} 个）`,
      },
    };
  }

  const bits = BigInt(`0x${cleaned}`).toString(2).padStart(spec.totalBits, '0');
  return decodeFloatBits(bits, precision);
}
