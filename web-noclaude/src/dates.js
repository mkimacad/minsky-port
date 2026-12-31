// SPDX-License-Identifier: GPL-3.0-or-later
// Dates as axis labels. One way to write each kind: 2020 · 2020-Q1 · 2020-03 · 2020-W05 · 2020-01-31 · 2020-01-31 14:00. Sorted as text they are in time order.
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], NM = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const p2 = n => String(n).padStart(2, '0'), DAY = 864e5, utc = (y, m, d) => { const t = new Date(0); t.setUTCFullYear(y, m - 1, d); return +t; }, mon = s => MON.indexOf(s.slice(0, 3).toLowerCase()) + 1, full = y => y.length === 2 ? (+y < 70 ? 2000 : 1900) + +y : +y;
const day = (y, m, d) => { y = +y; m = +m; d = +d; if (!(m >= 1 && m <= 12 && d >= 1 && d <= new Date(Date.UTC(2000 + (y % 400), m, 0)).getUTCDate())) return null; return `${String(y).padStart(4, '0')}-${p2(m)}-${p2(d)}`; };
const month = (y, m) => m >= 1 && m <= 12 ? `${String(y).padStart(4, '0')}-${p2(m)}` : null;
const weekOf = t => { const d = new Date(t), th = t + (4 - (d.getUTCDay() || 7)) * DAY, y = new Date(th).getUTCFullYear(), w = 1 + Math.floor((th - Date.UTC(y, 0, 1)) / DAY / 7); return `${y}-W${p2(w)}`; };
const weekStart = (y, w) => { const j4 = Date.UTC(y, 0, 4); return j4 - ((new Date(j4).getUTCDay() || 7) - 1) * DAY + (w - 1) * 7 * DAY; };
const clock = (d, h, mi, s, ap, z) => { h = +h; mi = +(mi || 0); if (h > 24 || mi > 59) return null; if (ap) h = h % 12 + (/p/i.test(ap) ? 12 : 0); let t = utc(...d.split('-')) + h * 36e5 + mi * 6e4; if (z && !/z/i.test(z)) { const q = /([+-])(\d{2}):?(\d{2})?/.exec(z); t -= (q[1] === '-' ? -1 : 1) * (+q[2] * 60 + +(q[3] || 0)) * 6e4; } const x = new Date(t).toISOString(); return x.slice(11, 19) === '00:00:00' ? x.slice(0, 10) : x.slice(0, 10) + ' ' + x.slice(11, 16); };
// order: 'dmy' or 'mdy' for 03/04/2020; loose: also take bare digits such as 20200131 or 202001
export function toDate(s, order = 'dmy', loose) {
  s = String(s).trim().replace(/\s+/g, ' ').replace(/^(mon|tue|wed|thu|fri|sat|sun)[a-z]*,? /i, ''); let m;
  if (m = /^(.*?\d)(?:T| )(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)? ?([ap]\.?m\.?)? ?(Z|UTC|[+-]\d{2}:?\d{2})?$/i.exec(s)) { const d = toDate(m[1], order, true); return d && /^\d{4}-\d\d-\d\d$/.test(d) ? clock(d, m[2], m[3], m[4], m[5], m[6]) : null; }
  if (/^\d{4}$/.test(s)) return s;
  if (m = /^(\d{4})[-/. ]?Q([1-4])$/i.exec(s) || (m = /^Q([1-4])[-/. ]?(\d{4})$/i.exec(s)) && [0, m[2], m[1]]) return `${m[1]}-Q${m[2]}`;
  if (m = /^(\d{4})-?W(\d{1,2})$/i.exec(s)) return m[2] >= 1 && m[2] <= 53 ? `${m[1]}-W${p2(m[2])}` : null;
  if (m = /^(\d{4})[-/. ]?M(\d{1,2})$/i.exec(s) || /^(\d{4})[-/](\d{1,2})$/.exec(s)) return month(m[1], +m[2]);
  if (m = /^(\d{1,2})[/.-](\d{4})$/.exec(s)) return month(m[2], +m[1]);
  if (m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s)) return day(m[1], m[2], m[3]);
  if (m = /^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4}|\d{2})$/.exec(s)) return order === 'mdy' ? day(full(m[3]), m[1], m[2]) : day(full(m[3]), m[2], m[1]);
  if (loose && (m = /^(\d{4})(\d{2})(\d{2})$/.exec(s))) return day(m[1], m[2], m[3]); if (loose && (m = /^((?:1[5-9]|2[01])\d{2})(\d{2})$/.exec(s))) return month(m[1], +m[2]);
  const W = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?', R = (a, b = '') => new RegExp('^' + a + W + b + '$', 'i').exec(s);
  if (m = R('(\\d{1,2})(?:st|nd|rd|th)?[-/ ]?', '[-/ ,]*(\\d{4}|\\d{2})')) return day(full(m[3]), mon(m[2]), m[1]); if (m = R('', ' ?(\\d{1,2})(?:st|nd|rd|th)?,? (\\d{4})')) return day(m[3], mon(m[1]), m[2]);
  if (m = R('', '[-/ ,]*(\\d{4}|\\d{2})')) return month(full(m[2]), mon(m[1])); if (m = R('(\\d{4})[-/ ]?')) return month(m[1], mon(m[2])); return null;
}
const RX = /^(\d{4})(?:-(?:Q([1-4])|W(\d\d)|(\d\d)(?:-(\d\d)(?: (\d\d):(\d\d))?)?))?$/;
const read = l => { const m = RX.exec(l); if (!m) return null; const y = +m[1]; return m[2] ? { k: 'quarter', y, t: utc(y, m[2] * 3 - 2, 1) } : m[3] ? { k: 'week', y, t: weekStart(y, +m[3]) } : m[4] ? { k: m[6] ? 'time' : m[5] ? 'day' : 'month', y, t: utc(y, +m[4], +(m[5] || 1)) + (m[6] ? m[6] * 36e5 + m[7] * 6e4 : 0) } : { k: 'year', y, t: utc(y, 1, 1) }; };
// a list of labels is a date axis when all are written the same way (plain years are ordinary numbers and are not counted)
const memo = new WeakMap; export const dateKind = L => { if (!L.length) return null; if (memo.has(L)) return memo.get(L); let k = null; for (const l of L) { const r = read(l); if (!r || k && r.k !== k) { k = null; break; } k = r.k; } k = k === 'year' ? null : k; memo.set(L, k); return k; };
export const dateVal = l => { const r = read(l); if (!r) return NaN; if (r.k === 'month') return r.y + (+l.slice(5) - 1) / 12; if (r.k === 'quarter') return r.y + (l[6] - 1) / 4; const y = new Date(r.t).getUTCFullYear(), a = utc(y, 1, 1); return y + (r.t - a) / (utc(y + 1, 1, 1) - a); };
export const PERIODS = ['day', 'week', 'month', 'quarter', 'year'], coarser = k => k === 'week' ? ['month', 'quarter', 'year'] : PERIODS.slice(k === 'time' ? 0 : PERIODS.indexOf(k) + 1);
export const period = (l, p) => { const r = read(l), t = r.k === 'week' ? r.t + 3 * DAY : r.t; if (p === 'week') return weekOf(t); const d = new Date(t), y = String(d.getUTCFullYear()).padStart(4, '0'), m = d.getUTCMonth(); return p === 'year' ? y : p === 'quarter' ? `${y}-Q${1 + Math.floor(m / 3)}` : p === 'month' ? `${y}-${p2(m + 1)}` : `${y}-${p2(m + 1)}-${p2(d.getUTCDate())}`; };
export const dateText = l => { const m = RX.exec(l); return !m ? l : m[2] ? `Q${m[2]} ${m[1]}` : m[3] ? `Week ${+m[3]}, ${m[1]}` : m[4] ? `${m[5] ? +m[5] + ' ' : ''}${NM[m[4] - 1]} ${m[1]}${m[6] ? ` ${m[6]}:${m[7]}` : ''}` : l; };
// what a column of text is: dates or not, and whether 03/04/2020 could be read two ways
export function sniff(L, loose) {
  const v = [...new Set(L.map(x => String(x).trim()).filter(Boolean))]; if (!v.length || v.every(x => /^\d{4}$/.test(x))) return null; let a = 0, b = 0, sl = false; for (const x of v) { const m = /^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4}|\d{2})\b/.exec(x); if (m) { sl = true; if (+m[1] > 12) a++; if (+m[2] > 12) b++; } }
  const US = typeof navigator !== 'undefined' && /^en-(US|PH)$/i.test(navigator.language || ''), order = a >= b && a ? 'dmy' : b ? 'mdy' : US ? 'mdy' : 'dmy', ok = v.filter(x => toDate(x, order, loose)).length / v.length; return ok >= .95 ? { order, unsure: sl && !a && !b, slash: sl } : null;
}
