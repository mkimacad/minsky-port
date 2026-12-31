// SPDX-License-Identifier: GPL-3.0-or-later
// Units: parse, infer and check. A unit is a map base -> power; null means “not stated”.
import { walk, parse, simple } from './engine.js';
const NONE = /^(1|none|dmnl|dimensionless|fraction|percent|ratio|-)$/i, canon = s => { s = s.trim(); if (s.length > 2) s = s.toLowerCase(); if (s === 'people' || s === 'persons') return 'person'; return s.length > 3 && /[^s]s$/i.test(s) ? s.slice(0, -1) : s; };
export function parseUnits(s) {
  s = String(s ?? '').trim(); if (!s) return null; if (NONE.test(s)) return {}; const u = {}; let sign = 1, depth = [];
  const re = /\s*(?:([\p{L}$€£¥%#°][\p{L}\p{N}_$€£¥%#° ]*?|\d+)\s*(?:\^\s*\(?\s*(-?\d+(?:\.\d+)?(?:\/\d+)?)\s*\)?)?(?=\s*(?:[*·/()]|$|\s[\p{L}$€£¥%#°]))|([*·/()]))/uy; let at = 0, next = 1;
  while (at < s.length && s.slice(at).trim()) { re.lastIndex = at; const m = re.exec(s); if (!m) throw Error(`Can’t read the unit “${s}”`); at = re.lastIndex; if (m[3]) { if (m[3] === '/') next = -1; else if (m[3] === '(') { depth.push(sign); sign *= next; next = 1; } else if (m[3] === ')') { sign = depth.pop() ?? 1; next = 1; } continue; } const p = m[2] ? (q => q.length > 1 ? q[0] / q[1] : +q[0])(m[2].split('/')) : 1; if (!NONE.test(m[1].trim())) for (const w of m[1].trim().split(/\s+/)) { const k = canon(w); u[k] = (u[k] || 0) + sign * next * p; } next = 1; }
  for (const k in u) if (!u[k]) delete u[k]; return u;
}
const pow = (a, p) => a && Object.fromEntries(Object.entries(a).map(([k, v]) => [k, v * p]).filter(e => Math.abs(e[1]) > 1e-12)), mul = (a, b, p = 1) => { if (!a || !b) return null; const r = { ...a }; for (const k in b) { r[k] = (r[k] || 0) + p * b[k]; if (Math.abs(r[k]) < 1e-12) delete r[k]; } return r; };
export const eqU = (a, b) => { const k = new Set([...Object.keys(a), ...Object.keys(b)]); for (const x of k) if (Math.abs((a[x] || 0) - (b[x] || 0)) > 1e-9) return false; return true; };
export const showUnits = u => { if (!u) return ''; const e = Object.entries(u), t = ([k, v]) => k + (Math.abs(v) === 1 ? '' : '^' + +Math.abs(v).toFixed(3)), n = e.filter(x => x[1] > 0).map(t).join(' '), d = e.filter(x => x[1] < 0).map(t); return !e.length ? 'no units' : (n || '1') + (d.length ? '/' + (d.length > 1 ? `(${d.join(' ')})` : d[0]) : ''); };
const DLESS = new Set(['exp', 'ln', 'log', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh', 'gamma', 'fact', 'not']);
export function checkUnits(M, sys) {
  const out = {}, issues = [], seen = new Set, decl = {}, say = (name, msg) => { const k = name + msg; if (!seen.has(k)) { seen.add(k); issues.push({ name, msg, unit: true }); } };
  for (const n of sys.names) { try { decl[n] = parseUnits(M.vars[n]?.units ?? M.units?.[n]); } catch (e) { say(n, `${n}: ${e.message}`); decl[n] = null; } } let time = null; try { time = parseUnits(M.sim?.timeUnit); } catch (e) { say('', 'Time unit: ' + e.message); }
  const any = Object.values(decl).some(Boolean); if (!any) return { units: decl, issues: [], any };
  const busy = new Set, get = n => { if (n in out) return out[n]; if (decl[n]) return out[n] = decl[n]; const d = sys.defs[n]; if (!d || d.kind !== 'flow' || busy.has(n)) return null; busy.add(n); const u = inf(d.a, null); busy.delete(n); return out[n] = u; };
  const lit = a => { let p = true; walk(a, n => { if (n.k === 'v') p = false; }); return p; }; // a bare number carries whatever unit its place needs
  const zero = lit, val = a => a.k === 'n' ? a.v : a.k === 'u' && a.a.k === 'n' ? -a.a.v : undefined, S = showUnits;
  const agree = (a, b, x, y, w, op) => { if (zero(x)) return b; if (zero(y)) return a; if (a && b && !eqU(a, b)) { if (w) say(w, `${w}: ${op} mixes ${S(a)} with ${S(b)}`); return a; } return a || b; };
  const inf = (a, w) => { // w: the variable to blame, or null when only inferring
    if (a.k === 'n') return {}; if (a.k === 'v') return a.name === 'time' ? time : a.name === 'PI' ? {} : a.name === 'INF' ? null : get(a.name); if (a.k === 'u') return inf(a.a, w);
    if (a.k === 'b') { const x = inf(a.a, w), y = inf(a.b, w); switch (a.op) { case '*': return mul(x, y); case '/': return mul(x, y, -1); case '+': case '-': return agree(x, y, a.a, a.b, w, a.op === '+' ? 'adding' : 'subtracting');
      case '^': { const p = val(a.b); if (y && Object.keys(y).length && w) say(w, `${w}: an exponent has units ${S(y)}`); if (p !== undefined) return pow(x, p); if (x && Object.keys(x).length && w) say(w, `${w}: ${S(x)} is raised to a power that can change`); return x && !Object.keys(x).length ? {} : null; }
      case '&&': case '||': return {}; default: agree(x, y, a.a, a.b, w, 'comparing'); return {}; } }
    if (a.k !== 'f') return null; const A = a.args.filter(x => x.k !== 's'), U = A.map((x, i) => a.name === 'lookup' && !i ? null : inf(x, w)), F = a.name;
    if (DLESS.has(F)) { U.forEach(u => { if (u && Object.keys(u).length && w) say(w, `${w}: ${F}() needs a pure number but gets ${S(u)}`); }); return {}; }
    if (F === 'sqrt') return pow(U[0], .5); if (F === 'min' || F === 'max' || F === 'merge' || F === 'meld') return U.reduce((p, u, i) => i ? agree(p, u, A[i - 1], A[i], w, F + '()') : u); if (F === 'if') return agree(U[1], U[2], A[1], A[2], w, 'if()'); if (F === 'delayed') return agree(U[0], U[2], A[0], A[2], w, 'delayed()'); if (F === 'initially') return agree(U[0], U[1], A[0], A[1], w, 'the starting value');
    if (F === 'ddt') return mul(U[0], time, -1); if (['sign', 'any', 'all', 'infIndex', 'supIndex', 'index', 'size', 'shape', 'correlation', 'histogram', 'iota', 'rand', 'eye', 'noise', 'noise01'].includes(F)) return {}; if (F === 'lookup' || F === 'product' || F === 'runningProduct') return U[0] && !Object.keys(U[0]).length ? {} : null; if (F === 'moment') return pow(U[0], val(A[1]) ?? 2); if (F === 'covariance' || F === 'innerProduct' || F === 'outerProduct') return U[1] === undefined ? null : mul(U[0], U[1]); return U[0] ?? null;
  };
  for (const n of sys.names) { const d = sys.defs[n], u = decl[n]; if (d.kind === 'flow') { const r = inf(d.a, n); out[n] = u || r; if (u && r && !eqU(u, r) && !lit(d.a)) say(n, `${n} is declared as ${S(u)}, but its formula gives ${S(r)}`); }
    else if (d.kind === 'stock') { const v = get(n) ?? decl[n]; if (d.godley) { for (const f of Object.keys(d.godley.flows)) { const r = mul(simple(f) ? get(f) : inf(parse(f), n), time); if (r && v && !eqU(r, v)) say(n, `${n} is in ${S(v)}, but ${f} adds ${S(r)} to it`); else if (!v && r) out[n] ??= r; } } else { const r = lit(d.dA) ? null : mul(inf(d.dA, n), time); if (r && v && !eqU(r, v)) say(n, `${n} is in ${S(v)}, but its rate of change gives ${S(r)}`); else if (!v && r) out[n] = r; } if (!lit(d.init)) { const i = inf(d.init, n); if (i && v && !eqU(i, v)) say(n, `${n} starts from a value in ${S(i)}, not ${S(v)}`); } } }
  for (const n of sys.names) out[n] ??= decl[n]; if (!M.sim?.timeUnit && sys.stocks.some(n => decl[n])) issues.unshift({ name: '', unit: true, msg: 'Set the time unit under “Run settings” so that stocks can be checked against flows' }); return { units: out, issues, any };
}
