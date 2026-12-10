// Small pure helpers shared by the core: calendar dates as YYYY-MM-DD strings (no time-zone drift), money, hashing.

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isIsoDate(s) {
  if (typeof s !== 'string') return false;
  const m = ISO.exec(s);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

const toUtc = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
const fromUtc = (d) => d.toISOString().slice(0, 10);

/** Adds whole months; the 31st of a month moves to the last day of a shorter one. */
export function addMonths(iso, months) {
  const [y, m, d] = iso.split('-').map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, last));
  return fromUtc(target);
}

export function addDays(iso, days) {
  const d = toUtc(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return fromUtc(d);
}

export function monthsBetween(a, b) {
  const [ya, ma] = a.split('-').map(Number);
  const [yb, mb] = b.split('-').map(Number);
  return (yb - ya) * 12 + (mb - ma);
}

/** The calendar day of a Date in the local zone, as YYYY-MM-DD. */
export function localDay(date) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

/** "Mar 14, 2019" (the demo spec's date form) to "2019-03-14"; null stays null. */
export function fromDemoDate(s) {
  if (s == null) return null;
  const d = new Date(`${s} 12:00`);
  if (Number.isNaN(d.getTime())) throw new Error(`Not a date: ${s}`);
  return localDay(d);
}

/** "Dec 9, 2026, 10:32 AM" (the demo spec's datetime form) to an ISO timestamp. */
export function fromDemoDateTime(s) {
  const d = new Date(s.replace(/,\s*(\d{1,2}:\d{2}\s*[AP]M)$/, ' $1'));
  if (Number.isNaN(d.getTime())) throw new Error(`Not a date and time: ${s}`);
  return d.toISOString();
}

export const round2 = (n) => Math.round(n * 100) / 100;

export const isMoney = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && round2(n) === n;

export function formatMoney(n) {
  return `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** Stable JSON: object keys sorted, so equal content always gives the same string. */
export function stableJson(v) {
  if (Array.isArray(v)) return `[${v.map(stableJson).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${stableJson(v[k])}`).join(',')}}`;
  return JSON.stringify(v);
}

/** FNV-1a, 32-bit, hex. A content fingerprint for idempotency checks, not a security hash. */
export function fingerprint(v) {
  const s = stableJson(v);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
