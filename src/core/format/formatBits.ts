export function groupBinary(bits: string, groupSize = 4): string {
  const clean = bits.replace(/\s+/g, '');
  if (!clean) return '';
  const sign = clean.startsWith('-') ? '-' : '';
  const body = sign ? clean.slice(1) : clean;
  const parts: string[] = [];
  for (let i = body.length; i > 0; i -= groupSize) {
    const start = Math.max(0, i - groupSize);
    parts.unshift(body.slice(start, i));
  }
  return sign + parts.join(' ');
}

export function padBinary(bits: string, width: number): string {
  if (bits.length >= width) return bits.slice(bits.length - width);
  return bits.padStart(width, '0');
}

export function bitsToHex(bits: string): string {
  if (!bits) return '0';
  const paddedLen = Math.ceil(bits.length / 4) * 4;
  const padded = bits.padStart(paddedLen, '0');
  let hex = '';
  for (let i = 0; i < padded.length; i += 4) {
    const nibble = padded.slice(i, i + 4);
    hex += parseInt(nibble, 2).toString(16).toUpperCase();
  }
  return hex;
}

export function formatSignedZero(value: bigint, isNegativeZero = false): string {
  if (value === 0n && isNegativeZero) return '-0';
  return value.toString(10);
}

export function formatBigIntGrouped(value: bigint): string {
  const s = value.toString(10);
  const neg = s.startsWith('-');
  const digits = neg ? s.slice(1) : s;
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return neg ? `-${grouped}` : grouped;
}
