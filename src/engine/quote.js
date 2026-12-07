// Quotation calculation engine. Pure functions, exact integer arithmetic.
import { divRound, parseMoney, parseQty, parsePercent, InputError } from './decimal.js';

export const GST_RATES_BP = [0n, 500n, 1200n, 1800n, 2800n];

/**
 * Calculate one line.
 * @param {{qty:bigint, rate:bigint, discountBp?:bigint, taxBp?:bigint}} line
 *   qty in thousandths, rate in paise, percentages in basis points.
 * @param {{gstEnabled:boolean, taxInclusive:boolean}} opts
 */
export function calcLine(line, { gstEnabled = true, taxInclusive = false } = {}) {
  const gross = divRound(line.rate * line.qty, 1000n);
  const discount = divRound(gross * (line.discountBp ?? 0n), 10000n); // discount before tax
  const net = gross - discount;
  const taxBp = gstEnabled ? (line.taxBp ?? 0n) : 0n;
  let taxable, tax, total;
  if (taxBp === 0n) { taxable = net; tax = 0n; total = net; }
  else if (taxInclusive) { taxable = divRound(net * 10000n, 10000n + taxBp); tax = net - taxable; total = net; }
  else { taxable = net; tax = divRound(taxable * taxBp, 10000n); total = taxable + tax; }
  return { gross, discount, taxable, tax, total, taxBp };
}

/**
 * Calculate a whole quotation.
 * settings: { gstEnabled, taxInclusive, interState, roundOff }
 * lines: array of { qty, rate, discountBp, taxBp } (bigints). Extra charges
 * (transport, installation, labour) are just lines with qty 1000n.
 */
export function calcQuote(lines, settings = {}) {
  const opts = { gstEnabled: settings.gstEnabled ?? true, taxInclusive: settings.taxInclusive ?? false };
  const results = lines.map((l) => calcLine(l, opts));
  const sum = (k) => results.reduce((a, r) => a + r[k], 0n);

  const byRate = new Map();
  for (const r of results) {
    if (r.tax === 0n && r.taxBp === 0n) continue;
    const e = byRate.get(r.taxBp) ?? { taxBp: r.taxBp, taxable: 0n, tax: 0n };
    e.taxable += r.taxable; e.tax += r.tax; byRate.set(r.taxBp, e);
  }
  const breakup = [...byRate.values()].sort((a, b) => Number(a.taxBp - b.taxBp)).map((e) => {
    if (settings.interState) return { ...e, igst: e.tax, cgst: 0n, sgst: 0n };
    const cgst = e.tax / 2n; // odd paise goes to SGST so CGST + SGST always equals tax
    return { ...e, igst: 0n, cgst, sgst: e.tax - cgst };
  });

  const subtotal = sum('gross'), discount = sum('discount'), taxable = sum('taxable'), tax = sum('tax');
  const exact = sum('total');
  const grandTotal = settings.roundOff ? divRound(exact, 100n) * 100n : exact;
  return {
    lines: results, breakup, subtotal, discount, taxable, tax,
    cgst: breakup.reduce((a, b) => a + b.cgst, 0n),
    sgst: breakup.reduce((a, b) => a + b.sgst, 0n),
    igst: breakup.reduce((a, b) => a + b.igst, 0n),
    roundOff: grandTotal - exact, grandTotal,
  };
}

/** Convert typed form text into engine input; throws InputError with a readable message. */
export function parseLine(raw, n = 1) {
  const w = (s) => `Item ${n}: ${s}`;
  try {
    return {
      qty: parseQty(raw.qty, 'Quantity'),
      rate: parseMoney(raw.rate, 'Rate'),
      discountBp: raw.discount === '' || raw.discount == null ? 0n : parsePercent(raw.discount, 'Discount'),
      taxBp: raw.tax === '' || raw.tax == null ? 0n : parsePercent(raw.tax, 'Tax'),
    };
  } catch (e) {
    if (e instanceof InputError) throw new InputError(w(e.message));
    throw e;
  }
}
