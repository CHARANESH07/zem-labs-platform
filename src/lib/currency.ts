// INR money handling. Amounts are stored as integer paise (1 INR = 100 paise).

export function paiseToRupees(paise: number): number {
  return paise / 100;
}

export function rupeesToPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) return 0;
  return Math.round(rupees * 100);
}

// Indian digit grouping: 1,00,000 not 100,000
export function groupIndianDigits(whole: string): string {
  if (whole.length <= 3) return whole;
  const last3 = whole.slice(-3);
  let rest = whole.slice(0, -3);
  rest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${rest},${last3}`;
}

export function formatPaise(paise: number, withSymbol = true): string {
  const sign = paise < 0 ? "-" : "";
  const abs = Math.abs(paise);
  const whole = Math.floor(abs / 100).toString();
  const frac = abs % 100;
  const grouped = groupIndianDigits(whole);
  const body = frac === 0 ? grouped : `${grouped}.${String(frac).padStart(2, "0")}`;
  return `${sign}${withSymbol ? "₹" : ""}${body}`;
}

export function formatRupees(rupees: number, withSymbol = true): string {
  return formatPaise(rupeesToPaise(rupees), withSymbol);
}

// --- Amount in words (Indian numbering: crore, lakh, thousand) ---
const ONES = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
  "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
  "Seventeen", "Eighteen", "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function twoDigits(n: number): string {
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return TENS[t] + (o ? ` ${ONES[o]}` : "");
}

function threeDigits(n: number): string {
  const h = Math.floor(n / 100);
  const rest = n % 100;
  let out = "";
  if (h) out += `${ONES[h]} Hundred`;
  if (rest) out += (out ? " " : "") + twoDigits(rest);
  return out;
}

export function numberToWordsInr(paise: number): string {
  const sign = paise < 0 ? "Minus " : "";
  const abs = Math.abs(paise);
  const rupees = Math.floor(abs / 100);
  const paisePart = abs % 100;

  let out = "";
  const crore = Math.floor(rupees / 10000000);
  let rem = rupees % 10000000;
  const lakh = Math.floor(rem / 100000);
  rem = rem % 100000;
  const thousand = Math.floor(rem / 1000);
  rem = rem % 1000;
  const hundred = threeDigits(rem);

  if (crore) out += `${numberToWordsInr(crore * 100)} Crore`;
  if (lakh) out += (out ? " " : "") + `${twoDigits(lakh)} Lakh`;
  if (thousand) out += (out ? " " : "") + `${twoDigits(thousand)} Thousand`;
  if (hundred) out += (out ? " " : "") + hundred;

  let words = `${sign}${out || "Zero"} Rupees`;
  if (paisePart) {
    words += ` and ${twoDigits(paisePart)} Paise`;
  }
  return `${words} Only`;
}

// Basic email/GSTIN shape helpers
export function isEmailLike(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

export function isGstinLike(v: string): boolean {
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/.test(v.toUpperCase());
}
