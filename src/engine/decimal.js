// Exact decimal arithmetic using integers (BigInt). No floating point anywhere.
// Money is stored as paise (1 rupee = 100 paise). Quantity as thousandths.
// Percentages as basis points (1% = 100).

export class InputError extends Error {}

/** Parse a user-typed decimal string into a BigInt scaled by 10^scale. */
export function parseScaled(input, scale, label = 'Value') {
  const text = String(input ?? '').trim().replace(/,/g, '');
  if (text === '') throw new InputError(`${label} is required`);
  if (!/^\d+(\.\d+)?$/.test(text)) throw new InputError(`${label} must be a positive number`);
  const [whole, frac = ''] = text.split('.');
  if (frac.length > scale) throw new InputError(`${label} allows at most ${scale} decimal places`);
  return BigInt(whole + frac.padEnd(scale, '0'));
}

export const parseMoney = (v, label = 'Amount') => parseScaled(v, 2, label);
export const parseQty = (v, label = 'Quantity') => parseScaled(v, 3, label);
export const parsePercent = (v, label = 'Percentage') => {
  const bp = parseScaled(v, 2, label);
  if (bp > 10000n) throw new InputError(`${label} cannot exceed 100`);
  return bp;
};

/** Integer division rounding half up (non-negative values only). */
export function divRound(n, d) {
  if (n < 0n || d <= 0n) throw new InputError('Negative values are not supported');
  return (2n * n + d) / (2n * d);
}

/** Format paise as an Indian-grouped rupee string, e.g. 12345678 -> "1,23,456.78". */
export function formatINR(paise, symbol = '') {
  const neg = paise < 0n;
  const abs = neg ? -paise : paise;
  const rupees = (abs / 100n).toString();
  const pp = (abs % 100n).toString().padStart(2, '0');
  let grouped;
  if (rupees.length <= 3) grouped = rupees;
  else {
    const last3 = rupees.slice(-3);
    const rest = rupees.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    grouped = `${rest},${last3}`;
  }
  return `${neg ? '-' : ''}${symbol}${grouped}.${pp}`;
}
