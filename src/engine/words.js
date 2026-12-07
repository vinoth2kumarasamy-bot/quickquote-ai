// Amount in words using the Indian numbering system (lakh, crore).
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function below100(n) {
  if (n < 20) return ONES[n];
  return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
}
function below1000(n) {
  const h = Math.floor(n / 100), r = n % 100;
  return [h ? `${ONES[h]} Hundred` : '', r ? below100(r) : ''].filter(Boolean).join(' ');
}

export function numberToWords(value) {
  let n = BigInt(value);
  if (n === 0n) return 'Zero';
  const parts = [];
  const crore = n / 10000000n; n %= 10000000n;
  const lakh = Number(n / 100000n); n %= 100000n;
  const thousand = Number(n / 1000n); n %= 1000n;
  const rest = Number(n);
  if (crore > 0n) parts.push(`${numberToWords(crore)} Crore`);
  if (lakh) parts.push(`${below100(lakh)} Lakh`);
  if (thousand) parts.push(`${below100(thousand)} Thousand`);
  if (rest) parts.push(below1000(rest));
  return parts.join(' ');
}

/** paise (BigInt) -> "Rupees ... and ... Paise Only" */
export function amountInWords(paise, { major = 'Rupees', minor = 'Paise' } = {}) {
  const p = BigInt(paise);
  const rupees = p / 100n, ps = Number(p % 100n);
  let out = `${major} ${numberToWords(rupees)}`;
  if (ps) out += ` and ${below100(ps)} ${minor}`;
  return `${out} Only`;
}
