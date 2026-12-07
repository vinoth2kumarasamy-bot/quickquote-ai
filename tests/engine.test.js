import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMoney, parseQty, parsePercent, formatINR, divRound, InputError } from '../src/engine/decimal.js';
import { calcLine, calcQuote, parseLine } from '../src/engine/quote.js';
import { amountInWords, numberToWords } from '../src/engine/words.js';

const L = (qty, rate, d = '0', t = '0') => ({ qty: parseQty(qty), rate: parseMoney(rate), discountBp: parsePercent(d), taxBp: parsePercent(t) });

test('parsing is exact and strict', () => {
  assert.equal(parseMoney('85.50'), 8550n);
  assert.equal(parseMoney('1,250'), 125000n);
  assert.equal(parseQty('2.5'), 2500n);
  assert.throws(() => parseMoney('1.234'), InputError);
  assert.throws(() => parseMoney('-5'), InputError);
  assert.throws(() => parseMoney('abc'), InputError);
  assert.throws(() => parseMoney(''), InputError);
  assert.throws(() => parsePercent('101'), InputError);
});

test('no floating point drift: 0.1 x 0.3 style values', () => {
  const r = calcLine(L('0.1', '0.30'), { gstEnabled: false });
  assert.equal(r.total, 3n); // 0.03 rupees exactly
  const big = calcLine(L('3', '0.10'), { gstEnabled: false });
  assert.equal(big.total, 30n); // 0.30 exactly, not 0.30000000000000004
});

test('rounding is half-up', () => {
  assert.equal(divRound(5n, 10n), 1n);
  assert.equal(divRound(4n, 10n), 0n);
});

test('100 m cable at 85.50 with 18% GST exclusive', () => {
  const r = calcLine(L('100', '85.50', '0', '18'));
  assert.equal(r.gross, 855000n); assert.equal(r.tax, 153900n); assert.equal(r.total, 1008900n);
});

test('discount applies before tax', () => {
  const r = calcLine(L('1', '1000', '10', '18'));
  assert.equal(r.discount, 10000n); assert.equal(r.taxable, 90000n);
  assert.equal(r.tax, 16200n); assert.equal(r.total, 106200n);
});

test('tax-inclusive prices extract tax', () => {
  const r = calcLine(L('1', '1180', '0', '18'), { taxInclusive: true });
  assert.equal(r.taxable, 100000n); assert.equal(r.tax, 18000n); assert.equal(r.total, 118000n);
});

test('GST disabled gives zero tax', () => {
  const r = calcLine(L('2', '500', '0', '18'), { gstEnabled: false });
  assert.equal(r.tax, 0n); assert.equal(r.total, 100000n);
});

test('quotation totals, CGST/SGST split always sums to tax', () => {
  const q = calcQuote([L('3', '33.33', '0', '5'), L('1', '999.99', '0', '18'), L('1', '500')], { interState: false });
  assert.equal(q.cgst + q.sgst, q.tax);
  assert.equal(q.igst, 0n);
  assert.equal(q.grandTotal, q.taxable + q.tax);
  assert.equal(q.lines.reduce((a, l) => a + l.total, 0n), q.grandTotal);
});

test('inter-state uses IGST only', () => {
  const q = calcQuote([L('1', '1000', '0', '18')], { interState: true });
  assert.equal(q.igst, 18000n); assert.equal(q.cgst, 0n); assert.equal(q.sgst, 0n);
});

test('round-off to nearest rupee', () => {
  const q = calcQuote([L('1', '100.60')], { roundOff: true, gstEnabled: false });
  assert.equal(q.grandTotal, 10100n); assert.equal(q.roundOff, 40n);
  const q2 = calcQuote([L('1', '100.40')], { roundOff: true, gstEnabled: false });
  assert.equal(q2.grandTotal, 10000n); assert.equal(q2.roundOff, -40n);
});

test('empty quotation is zero', () => {
  assert.equal(calcQuote([]).grandTotal, 0n);
});

test('Indian number formatting', () => {
  assert.equal(formatINR(12345678n), '1,23,456.78');
  assert.equal(formatINR(99900n), '999.00');
  assert.equal(formatINR(100000000n), '10,00,000.00');
  assert.equal(formatINR(5n), '0.05');
});

test('amount in words', () => {
  assert.equal(amountInWords(12345650n), 'Rupees One Lakh Twenty Three Thousand Four Hundred Fifty Six and Fifty Paise Only');
  assert.equal(amountInWords(0n), 'Rupees Zero Only');
  assert.equal(amountInWords(100n), 'Rupees One Only');
  assert.equal(numberToWords(10000000n), 'One Crore');
  assert.equal(numberToWords(1234567890n), 'One Hundred Twenty Three Crore Forty Five Lakh Sixty Seven Thousand Eight Hundred Ninety');
});

test('parseLine reports which item is wrong', () => {
  assert.throws(() => parseLine({ qty: 'x', rate: '5' }, 3), /Item 3: Quantity/);
});
