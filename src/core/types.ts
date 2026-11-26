export type BitWidth = 4 | 8 | 16 | 32 | 64;
export type BitwiseWidth = 8 | 16 | 32 | 64;
export type Radix = 2 | 8 | 10 | 16;
export type SignedEncoding = 'sign-magnitude' | 'ones-complement' | 'twos-complement';
export type FloatPrecision = 'binary32' | 'binary64';

export type ErrorCode =
  | 'EMPTY_INPUT'
  | 'INVALID_CHARACTER'
  | 'INVALID_FORMAT'
  | 'OUT_OF_RANGE'
  | 'INVALID_WIDTH'
  | 'INVALID_SHIFT'
  | 'INVALID_BIT_STRING';

export interface CoreError {
  code: ErrorCode;
  message: string;
  detail?: string;
}

export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; error: CoreError };

export interface CalculationStep {
  title: string;
  detail: string;
  formula?: string;
  bits?: string;
  highlight?: 'info' | 'accent' | 'warning' | 'danger' | 'success';
}

export const ALL_BIT_WIDTHS: readonly BitWidth[] = [4, 8, 16, 32, 64];
export const BITWISE_WIDTHS: readonly BitwiseWidth[] = [8, 16, 32, 64];
export const ALL_RADICES: readonly Radix[] = [2, 8, 10, 16];
