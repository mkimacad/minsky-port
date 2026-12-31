// SPDX-License-Identifier: GPL-3.0-or-later
// Model engine: expressions, Godley-table accounting, ODE integration.
// Model shape:
// {title, notes, sim:{t0,tmax,dt,method,reverse}, vars:{name:{kind:'param'|'flow'|'stock',expr,init,min,max,step,note,x,y}},
//  tables:[{title,x,y,cols:[{name,cls}],rows:[{label,init,cells:[]}]}], plots:[{title,x,y,series:[]}], lookup:{name:[[x,y]]}}

import { TF, BLOBS, tcompile, isTensor, union, conform, axN, reseed } from './tensor.js';

export const FUNCS = {
  sqrt: x => Math.sqrt(x), exp: Math.exp, ln: Math.log, log: (x, b) => b === undefined ? Math.log(x) : Math.log(x) / Math.log(b),
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round, frac: x => x - Math.floor(x),
  min: Math.min, max: Math.max, not: x => x > .5 ? 0 : 1, gamma: x => gamma(x), fact: x => gamma(x + 1), sign: Math.sign,
  if: (c, a, b) => c > .5 ? a : b, initially: a => a, noise: (sd, k) => Math.sqrt(-2 * Math.log(1 - hash(sd, k, 1))) * Math.cos(2 * Math.PI * hash(sd, k, 2)), noise01: (sd, k) => hash(sd, k, 3), delayed: null, ddt: null, lookup: null,
};
for (const f of TF) FUNCS[f] = null;
// repeatable noise: the same seed and step number always give the same draw
function hash(a, b, c) { let h = Math.imul(Math.round(a * 1e4) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(Math.round(b) + 0x7f4a7c15, 0xc2b2ae35) ^ Math.imul(c, 0x27d4eb2f); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296; }
function gamma(z) {
  if (z < .5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
  z -= 1; const g = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  let x = .99999999999980993; g.forEach((c, i) => x += c / (z + i + 1)); const t = z + 7.5;
  return Math.sqrt(2 * Math.PI) * t ** (z + .5) * Math.exp(-t) * x;
}

// ---- expression parser ----
const num = v => ({ k: 'n', v }), vr = (name, lag = 0) => ({ k: 'v', name, lag }), fn = (name, ...args) => ({ k: 'f', name, args });
export const mk = {
  num, vr, fn,
  add: (a, b) => is(a, 0) ? b : is(b, 0) ? a : both(a, b) ? num(a.v + b.v) : { k: 'b', op: '+', a, b },
  sub: (a, b) => is(b, 0) ? a : is(a, 0) ? mk.neg(b) : both(a, b) ? num(a.v - b.v) : { k: 'b', op: '-', a, b },
  mul: (a, b) => is(a, 0) || is(b, 0) ? num(0) : is(a, 1) ? b : is(b, 1) ? a : is(a, -1) ? mk.neg(b) : both(a, b) ? num(a.v * b.v) : { k: 'b', op: '*', a, b },
  div: (a, b) => is(a, 0) ? num(0) : is(b, 1) ? a : { k: 'b', op: '/', a, b },
  pow: (a, b) => is(b, 1) ? a : is(b, 0) ? num(1) : { k: 'b', op: '^', a, b },
  neg: a => a.k === 'n' ? num(-a.v) : a.k === 'u' ? a.a : { k: 'u', a },
  bin: (op, a, b) => ({ k: 'b', op, a, b }),
};
const is = (a, v) => a.k === 'n' && a.v === v, both = (a, b) => a.k === 'n' && b.k === 'n';
const TOK = /\s*(?:((?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)|([\p{L}_][\p{L}\p{N}_]*)|"([^"]*)"|(<=|>=|==|!=|&&|\|\||[-+*/^()<>,=]))/uy;
export function parse(src, dsge = false, loose = false) {
  const t = []; TOK.lastIndex = 0; const s = String(src).trimEnd();
  while (TOK.lastIndex < s.length) {
    const at = TOK.lastIndex, m = TOK.exec(s);
    if (!m) throw Error(`Can't read “${s.slice(at, at + 12).trim()}”`);
    t.push(m[1] !== undefined ? { n: +m[1] } : m[2] ? { i: m[2] } : m[3] !== undefined ? { s: m[3] } : { o: m[4] });
  }
  let p = 0; const pk = o => t[p] && t[p].o === o, eat = o => pk(o) && ++p, need = o => { if (!eat(o)) throw Error(`Expected “${o}”` + (t[p] ? ` before “${t[p].o ?? t[p].i ?? t[p].n}”` : ' at the end')); };
  const lv = [['||'], ['&&'], ['==', '!=', '<', '<=', '>', '>='], ['+', '-'], ['*', '/']];
  const bin = l => { if (l === lv.length) return un(); let a = bin(l + 1); while (t[p] && lv[l].includes(t[p].o)) { const op = t[p++].o, b = bin(l + 1); a = { k: 'b', op, a, b }; } return a; };
  const un = () => eat('-') ? { k: 'u', a: un() } : eat('+') ? un() : pw();
  const pw = () => { const a = at(); return eat('^') ? { k: 'b', op: '^', a, b: un() } : a; };
  const at = () => {
    const x = t[p++]; if (!x) throw Error('The formula ends too early');
    if (x.n !== undefined) return num(x.n); if (x.s !== undefined) return { k: 's', v: x.s };
    if (x.o === '(') { const a = bin(0); need(')'); return a; }
    if (!x.i) throw Error(`Unexpected “${x.o}”`);
    if (pk('(')) {
      if (dsge && !(x.i in FUNCS && x.i !== 'gamma')) {
        let q = p + 1, sg = 1; if (t[q]?.o === '-') { sg = -1; q++; } else if (t[q]?.o === '+') q++;
        if (Number.isInteger(t[q]?.n) && t[q + 1]?.o === ')') { p = q + 2; return vr(x.i, sg * t[q].n); }
      }
      if (!(x.i in FUNCS) && !loose) throw Error(`“${x.i}” is not a function`);
      p++; const args = []; if (!pk(')')) do args.push(bin(0)); while (eat(',')); need(')'); return { k: 'f', name: x.i, args };
    }
    return vr(x.i);
  };
  if (!t.length) throw Error('Empty formula');
  let r = bin(0);
  if (dsge && eat('=')) r = mk.sub(r, bin(0));
  if (p < t.length) throw Error(`Unexpected “${t[p].o ?? t[p].i ?? t[p].n}”`);
  return r;
}
export function walk(a, f) { f(a); if (a.k === 'b') { walk(a.a, f); walk(a.b, f); } else if (a.k === 'u') walk(a.a, f); else if (a.k === 'f') a.args.forEach(x => walk(x, f)); }
export function map(a, f) {
  const r = f(a); if (r) return r;
  return a.k === 'b' ? { ...a, a: map(a.a, f), b: map(a.b, f) } : a.k === 'u' ? { ...a, a: map(a.a, f) } : a.k === 'f' ? { ...a, args: a.args.map(x => map(x, f)) } : a;
}
export const RESERVED = new Set(['time', 'PI', 'INF']);
export function refs(a) { const s = new Set; walk(a, n => { if (n.k === 'v' && !RESERVED.has(n.name)) s.add(n.name); if (n.k === 'f' && n.name === 'lookup' && n.args[0]?.k === 'v') n.args[0].tab = 1; }); walk(a, n => { if (n.k === 'v' && n.tab) s.delete(n.name); }); return s; }
const PREC = { '||': 1, '&&': 2, '==': 3, '!=': 3, '<': 3, '<=': 3, '>': 3, '>=': 3, '+': 4, '-': 4, '*': 5, '/': 5, '^': 7 };
export function show(a, up = 0, right = false) {
  if (a.k === 'n') { const s = String(+a.v.toPrecision(12)); return a.v < 0 && up ? `(${s})` : s; }
  if (a.k === 's') return `"${a.v}"`;
  if (a.k === 'v') return a.name + (a.lag ? `(${a.lag > 0 ? '+' : ''}${a.lag})` : '');
  if (a.k === 'u') { const s = '-' + show(a.a, 6); return up > 3 ? `(${s})` : s; }
  if (a.k === 'f') return `${a.name}(${a.args.map(x => show(x)).join(', ')})`;
  const p = PREC[a.op], s = show(a.a, a.op === '^' ? p + 1 : p) + (p > 5 ? '^' : p === 5 ? a.op : ` ${a.op} `) + show(a.b, p, true);
  return p < up || (p === up && right && !(a.op === '+' && up === 4 && false)) ? `(${s})` : s;
}

// ---- compile an AST to a closure over a value array X and time ----
export function compile(a, idx, tables = {}) {
  const c = x => compile(x, idx, tables);
  switch (a.k) {
    case 'n': { const v = a.v; return () => v; }
    case 'v': { if (a.name === 'time') return (X, t) => t; if (a.name === 'PI') return () => Math.PI; if (a.name === 'INF') return () => Infinity; const i = idx(a.name, a.lag); if (typeof i === 'function') return i; return X => X[i]; }
    case 'u': { const f = c(a.a); return (X, t) => -f(X, t); }
    case 'f': {
      if (a.name === 'lookup') { const T = tables[a.args[0]?.name]; if (!T) throw Error(`No data table called “${a.args[0]?.name}”`); const x = c(a.args[1]); return (X, t) => interp(T, x(X, t)); }
      if (a.name === 'ddt') throw Error('ddt() was not expanded');
      const f = FUNCS[a.name], A = a.args.map(c), [p, q, r] = A;
      const want = { if: 3, initially: 2, noise: 2, noise01: 2, delayed: 3, min: null, max: null, log: null }[a.name]; if (want === undefined && A.length !== 1 || want && A.length !== want || !A.length) throw Error(`${a.name}() has the wrong number of inputs`);
      if (a.name === 'initially') return p;
      if (a.name === 'delayed') { if (!tables.$hold) return r; const H = { f: p, t: [], v: [] }; tables.$hold.push(H); return (X, t) => { const at = t - q(X, t), n = H.t.length; if (!n || at < H.t[0] - 1e-9) return r(X, t); if (at >= H.t[n - 1]) return H.v[n - 1]; let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; H.t[m] <= at + 1e-9 ? lo = m : hi = m; } return H.v[lo] + (H.v[hi] - H.v[lo]) * Math.max(0, at - H.t[lo]) / (H.t[hi] - H.t[lo]); }; }
      if (!f) throw Error(`${a.name}() can’t be used here`);
      if (a.name === 'if') return (X, t) => p(X, t) > .5 ? q(X, t) : r(X, t);
      return A.length === 1 ? (X, t) => f(p(X, t)) : A.length === 2 ? (X, t) => f(p(X, t), q(X, t)) : (X, t) => f(...A.map(g => g(X, t)));
    }
  }
  const f = c(a.a), g = c(a.b);
  switch (a.op) {
    case '+': return (X, t) => f(X, t) + g(X, t); case '-': return (X, t) => f(X, t) - g(X, t);
    case '*': return (X, t) => f(X, t) * g(X, t); case '/': return (X, t) => f(X, t) / g(X, t);
    case '^': return (X, t) => Math.pow(f(X, t), g(X, t));
    case '<': return (X, t) => +(f(X, t) < g(X, t)); case '<=': return (X, t) => +(f(X, t) <= g(X, t));
    case '>': return (X, t) => +(f(X, t) > g(X, t)); case '>=': return (X, t) => +(f(X, t) >= g(X, t));
    case '==': return (X, t) => +(f(X, t) === g(X, t)); case '!=': return (X, t) => +(f(X, t) !== g(X, t));
    case '&&': return (X, t) => +(f(X, t) > .5 && g(X, t) > .5); case '||': return (X, t) => +(f(X, t) > .5 || g(X, t) > .5);
  }
}
export function interp(T, x) {
  if (!T.length) return NaN; if (x <= T[0][0]) return T[0][1]; const n = T.length - 1; if (x >= T[n][0]) return T[n][1];
  let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; T[m][0] <= x ? lo = m : hi = m; }
  const [a, b] = T[lo], [c, d] = T[hi]; return b + (d - b) * (x - a) / (c - a);
}

// ---- symbolic derivative; D(node) gives the derivative of a variable ----
export function diff(a, D) {
  const d = x => diff(x, D), { add, sub, mul, div, pow, neg } = mk;
  if (a.k === 'n') return num(0); if (a.k === 'v') return D(a); if (a.k === 'u') return neg(d(a.a));
  if (a.k === 'b') {
    const da = d(a.a), db = d(a.b);
    switch (a.op) {
      case '+': return add(da, db); case '-': return sub(da, db);
      case '*': return add(mul(da, a.b), mul(a.a, db));
      case '/': return is(db, 0) ? div(da, a.b) : div(sub(mul(a.b, da), mul(a.a, db)), pow(a.b, num(2)));
      // power rule kept apart from the exp(y ln x) form, so negative and zero bases differentiate correctly
      case '^': { const c = a.b.k === 'n' ? num(a.b.v - 1) : sub(a.b, num(1)), base = mul(mul(a.b, pow(a.a, c)), da); return is(db, 0) ? base : add(base, mul(mul(a, fn('ln', a.a)), db)); }
      default: return num(0);
    }
  }
  const [x, y, z] = a.args, dx = x && a.name !== 'lookup' ? d(x) : num(0), one = num(1);
  const g = { sqrt: () => div(num(.5), a), exp: () => a, ln: () => div(one, x), sin: () => fn('cos', x), cos: () => neg(fn('sin', x)), tan: () => add(one, pow(a, num(2))),
    asin: () => div(one, fn('sqrt', sub(one, pow(x, num(2))))), acos: () => neg(div(one, fn('sqrt', sub(one, pow(x, num(2)))))), atan: () => div(one, add(one, pow(x, num(2)))),
    sinh: () => fn('cosh', x), cosh: () => fn('sinh', x), tanh: () => sub(one, pow(a, num(2))), abs: () => fn('sign', x), frac: () => one, floor: () => num(0), ceil: () => num(0), round: () => num(0), sign: () => num(0), not: () => num(0) }[a.name];
  if (g) return is(dx, 0) ? num(0) : mul(g(), dx);
  if (a.name === 'log') return y ? diff(div(fn('ln', x), fn('ln', y)), D) : div(dx, x);
  if (a.name === 'if') return fn('if', x, d(y), d(z)); if (a.name === 'initially') return dx;
  if (['sum', 'mean', 'runningSum', 'runningAv', 'difference', 'differencePlus', 'at', 'between', 'slice'].includes(a.name) || a.name === 'rollup' && !['max', 'min'].includes(a.args[3]?.v)) return { ...a, args: [dx, ...a.args.slice(1)] };
  if (a.name === 'min' || a.name === 'max') return a.args.slice(1).reduce((acc, b) => { const nx = fn(a.name, acc.e, b); return { e: nx, d: fn('if', { k: 'b', op: a.name === 'min' ? '<=' : '>=', a: acc.e, b }, acc.d, d(b)) }; }, { e: x, d: dx }).d;
  throw Error(`${a.name}() can't be differentiated`);
}

// ---- Godley cells: signed sums of coefficient × flow ----
// Cells may also hold algebra, such as (1-alpha)*Interest. It is expanded into coefficient × product terms,
// so that a row balances as an identity and not only at particular numbers. Keys are then products, e.g. "Interest*alpha".
function expand(a) {
  const one = v => new Map([['', { c: v, m: {} }]]), key = m => { const e = Object.entries(m).filter(x => x[1]).sort((x, y) => x[0] < y[0] ? -1 : 1), f = ([n, p]) => n + (Math.abs(p) === 1 ? '' : '^' + Math.abs(p)), u = e.filter(x => x[1] > 0).map(f), d = e.filter(x => x[1] < 0).map(f); return (u.join('*') || (d.length ? '1' : '')) + d.map(x => '/' + x).join(''); };
  const put = (M, c, m) => { const k = key(m), o = M.get(k); o ? o.c += c : M.set(k, { c, m }); return M; }, mulP = (A, B) => { const R = new Map; for (const x of A.values()) for (const y of B.values()) { const m = { ...x.m }; for (const n in y.m) m[n] = (m[n] || 0) + y.m[n]; put(R, x.c * y.c, m); } return R; }, atom = (s, p = 1) => new Map([[key({ [s]: p }), { c: 1, m: { [s]: p } }]]);
  if (a.k === 'n') return one(a.v); if (a.k === 'v') return atom(a.name); if (a.k === 'u') return mulP(one(-1), expand(a.a)); if (a.k === 's') throw Error('labels can’t be used in a cell'); if (a.k === 'f') return atom(show(a));
  const A = expand(a.a), B = expand(a.b), sum = s => { const R = new Map; for (const x of A.values()) put(R, x.c, x.m); for (const x of B.values()) put(R, s * x.c, x.m); return R; }, live = M => [...M.values()].filter(x => x.c);
  if (a.op === '+') return sum(1); if (a.op === '-') return sum(-1); if (a.op === '*') return mulP(A, B); if (a.op === '/') { const L = live(B); if (L.length === 1) return mulP(A, new Map([['x', { c: 1 / L[0].c, m: Object.fromEntries(Object.entries(L[0].m).map(([n, p]) => [n, -p])) }]])); return mulP(A, atom(`(${show(a.b)})`, -1)); }
  if (a.op === '^' && a.b.k === 'n' && Number.isInteger(a.b.v) && a.b.v > 0 && a.b.v < 7) { let R = one(1); for (let i = 0; i < a.b.v; i++) R = mulP(R, A); return R; } return atom(`(${show(a)})`);
}
export const simple = k => /^[\p{L}_][\p{L}\p{N}_]*$/u.test(k);
export function parseCell(s) {
  try { return parseSum(s); } catch (e) { if (Number.isFinite(+s)) throw e; }
  const t = String(s).replace(/(?<![\p{L}\p{N}_.])(\d+\.?\d*|\.\d+)\s*(?=[\p{L}_(])(?![eE][-+]?\d)/gu, '$1*'); let P; try { P = expand(parse(t)); } catch (e) { throw Error(`Can't read cell “${s}”: ${e.message}`); }
  const out = {}; for (const [k, x] of P) if (Math.abs(x.c) > 1e-12) { if (!Object.keys(x.m).length) throw Error(`Cell “${s}” needs a flow name, not a bare number`); out[k] = x.c; } return out;
}
function parseSum(s) {
  const out = {}; s = String(s ?? '').trim(); if (!s) return out;
  const re = /\s*([-+]?)\s*((?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+(?![\p{L}_]))?)?\s*\*?\s*([\p{L}_][\p{L}\p{N}_]*)?\s*/uy; let first = true;
  while (re.lastIndex < s.length) {
    const at = re.lastIndex, m = re.exec(s);
    if (!m || m[0].length === 0 || (!m[2] && !m[3]) || (!first && !m[1])) throw Error(`Can't read cell “${s}”`);
    const c = (m[1] === '-' ? -1 : 1) * (m[2] ? +m[2] : 1); if (m[3]) out[m[3]] = (out[m[3]] || 0) + c; else if (c) throw Error(`Cell “${s}” needs a flow name, not a bare number`);
    first = false; if (re.lastIndex <= at) break;
  }
  return out;
}
export function cellStr(o) {
  return Object.entries(o).filter(([, c]) => Math.abs(c) > 1e-9).map(([n, c], i) => (c < 0 ? '-' : i ? '+' : '') + (Math.abs(Math.abs(c) - 1) < 1e-9 ? '' : +Math.abs(c).toPrecision(8) + (simple(n) ? '' : '*')) + n).join(' ').replace(/ -/g, ' - ').replace(/ \+/g, ' + ');
}
export const CLS = ['asset', 'liability', 'equity'];
export const sgn = c => c === 'asset' ? 1 : -1;
// Assets − Liabilities − Equity for a row; empty object = balanced
export function rowSum(tb, row) {
  const s = {}; tb.cols.forEach((c, j) => { if (!c.name) return; for (const [n, v] of Object.entries(parseCell(row.cells[j]))) s[n] = (s[n] || 0) + sgn(c.cls) * v; });
  for (const n in s) if (Math.abs(s[n]) < 1e-9) delete s[n]; return s;
}
export function balanceEquity(tb, j) { for (const r of tb.rows) { if (r.init) continue; r.cells[j] = ''; r.cells[j] = cellStr(rowSum(tb, r)); } }

// ---- build a runnable system ----
export function build(m) {
  const err = [], warn = [], defs = {}, T = m.lookup || {};
  const bad = (name, msg) => err.push({ name, msg });
  const P = (name, s) => { try { return parse(s); } catch (e) { bad(name, `${name}: ${e.message}`); return num(NaN); } };
  for (const [n, v] of Object.entries(m.vars)) {
    if (v.data && BLOBS[v.data]) { defs[n] = { kind: 'param', init: num(NaN), data: BLOBS[v.data] }; continue; }
    if (v.kind === 'stock') defs[n] = { kind: 'stock', d: null, init: P(n, v.init || '0'), expr: v.expr };
    else if (v.kind === 'param' || !String(v.expr ?? '').trim()) defs[n] = { kind: 'param', init: P(n, v.init ?? v.expr ?? '0') };
    else defs[n] = { kind: 'flow', a: P(n, v.expr) };
  }
  // Godley columns
  const seen = {};
  (m.tables || []).forEach((tb, ti) => {
    const names = new Set;
    tb.cols.forEach((c, j) => {
      if (!c.name) { if (tb.rows.some(r => String(r.cells[j] || '').trim())) warn.push({ msg: `${tb.title}: a column with entries has no name, so it is ignored` }); return; }
      if (names.has(c.name)) return bad(c.name, `${tb.title}: “${c.name}” appears twice`); names.add(c.name);
      const flows = {}; let init;
      tb.rows.forEach(r => { try { if (r.init) init = String(r.cells[j] ?? '').trim() || init; else for (const [n, v] of Object.entries(parseCell(r.cells[j]))) flows[n] = (flows[n] || 0) + v; } catch (e) { bad(c.name, `${tb.title}: ${e.message}`); } });
      const s = seen[c.name];
      if (s) {
        if (s.n > 1) bad(c.name, `“${c.name}” is used in more than two tables`);
        if (s.cls === c.cls || s.cls === 'equity' || c.cls === 'equity') bad(c.name, `“${c.name}” must be an asset in one table and a liability in the other`);
        for (const k of new Set([...Object.keys(s.flows), ...Object.keys(flows)])) if (Math.abs((s.flows[k] || 0) - (flows[k] || 0)) > 1e-9) { bad(c.name, `“${c.name}”: ${s.tb} and ${tb.title} disagree about ${k}`); break; }
        s.n++; if (init && !s.init) s.init = init; s.tbs.push(ti);
      } else seen[c.name] = { flows, init, cls: c.cls, tb: tb.title, n: 1, tbs: [ti], label: tb.title };
    });
    tb.rows.forEach(r => { if (r.init) return; try { const s = rowSum(tb, r); if (Object.keys(s).length) warn.push({ table: ti, msg: `${tb.title}, “${r.label || 'unnamed row'}”: off by ${cellStr(s)}` }); } catch { } });
  });
  for (const [n, s] of Object.entries(seen)) {
    const v = m.vars[n]; if (v?.kind === 'stock' && String(v.expr || '').trim()) bad(n, `“${n}” is defined twice: by an integral and by ${s.tb}`);
    let d = num(0); for (const [f, c] of Object.entries(s.flows)) if (c) { const t = mk.mul(num(Math.abs(c)), simple(f) ? vr(f) : parse(f)); d = c < 0 ? mk.sub(d, t) : mk.add(d, t); }
    defs[n] = { kind: 'stock', godley: s, dA: d, init: P(n, (v?.init && !s.init ? v.init : s.init) || '0') };
  }
  for (const [n, d] of Object.entries(defs)) if (d.kind === 'stock' && !d.dA) d.dA = String(d.expr || '').trim() ? P(n, d.expr) : num(0);
  // undefined names become zero-valued parameters, as an unwired variable does in desktop Minsky
  const all = () => Object.values(defs).flatMap(d => [d.a, d.dA, d.init].filter(Boolean));
  for (const a of all()) for (const r of refs(a)) if (!defs[r]) { if (T[r]) continue; defs[r] = { kind: 'param', init: num(0), missing: true }; warn.push({ name: r, msg: `“${r}” has no definition, so it is 0` }); }
  // expand ddt()
  const inD = new Set, D = node => {
    if (node.name === 'time') return num(1); if (node.name === 'PI' || node.name === 'INF') return num(0); const d = defs[node.name];
    if (!d || d.kind === 'param') return num(0); if (d.kind === 'stock') return ex(d.dA);
    if (inD.has(node.name)) throw Error(`the derivative of ${node.name} depends on itself`); inD.add(node.name); const r = diff(ex(d.a), D); inD.delete(node.name); return r;
  };
  const ex = a => map(a, n => n.k === 'f' && n.name === 'ddt' ? diff(ex(n.args[0]), D) : null);
  for (const [n, d] of Object.entries(defs)) try { if (d.a) d.a2 = ex(d.a); if (d.dA) d.d2 = ex(d.dA); } catch (e) { bad(n, `${n}: ${e.message}`); d.a2 = num(NaN); d.d2 = num(NaN); }
  // order flows
  const order = [], st = {}, stack = [], now = a => map(a, q => q.k !== 'f' ? null : q.name === 'initially' ? now(q.args[0]) : q.name === 'delayed' ? mk.add(now(q.args[1]), now(q.args[2])) : null); // a delayed value is already known, so it can close a loop
  const visit = n => {
    if (st[n] === 2 || defs[n].kind !== 'flow') return; if (st[n] === 1) { const c = stack.slice(stack.indexOf(n)); bad(n, `Circular definition: ${[...c, n].join(' → ')}`); return; }
    st[n] = 1; stack.push(n); for (const r of refs(now(defs[n].a2))) if (defs[r]) visit(r); stack.pop(); st[n] = 2; order.push(n);
  };
  Object.keys(defs).forEach(visit);
  const names = Object.keys(defs), stocks = names.filter(n => defs[n].kind === 'stock');
  // shapes: repeat until every variable's axes settle, since stocks can depend on each other
  const shape = {}, off = {}; names.forEach(n => shape[n] = []); const init = a => map(a, n => n.k !== 'f' ? null : n.name === 'initially' ? init(n.args[1]) : n.name === 'delayed' ? init(n.args[2]) : null);
  const ref = n => defs[n] ? { ax: shape[n], n: axN(shape[n]), f: X => X.subarray(off[n], off[n] + axN(shape[n])) } : undefined, hold = [], FH = Object.assign(Object.create(FUNCS), { $hold: hold, $tab: T, $interp: interp }), TH = Object.assign(Object.create(T), { $hold: hold }), sc = a => compile(a, k => defs[k] ? off[k] : () => NaN, TH);
  const tensors = names.some(n => defs[n].data) || all().some(a => { let y = false; walk(a, q => { if (q.k === 'f' && TF.has(q.name)) y = true; }); return y; }), failed = {};
  if (tensors) { const ax = a => tcompile(a, ref, q => { try { return compile(q, () => () => 0, T); } catch { return () => 0; } }, FUNCS).ax; for (let it = 0; it < 15; it++) { let ch = false; for (const n of names) { const d = defs[n]; let s; try { reseed(); s = d.data ? d.data.ax : d.kind === 'flow' ? ax(d.a2) : d.kind === 'param' ? ax(init(d.init)) : ax(init(d.init)); if (d.kind === 'stock') try { s = union(s, ax(d.d2)); delete failed[n]; } catch (e) { failed[n] = e.message; } else delete failed[n]; } catch (e) { failed[n] = e.message; s = []; } const k = JSON.stringify; if (s.length !== shape[n].length || s.some((x, i) => x !== shape[n][i]) && k(s) !== k(shape[n])) { ch = true; } shape[n] = s; } if (!ch) break; } for (const n in failed) bad(n, `${n}: ${failed[n]}`); }
  let len = 0, dyn = 0; names.forEach(n => { off[n] = len; const k = axN(shape[n]); len += k; if (defs[n].kind !== 'param') dyn += k; }); if (dyn > 6000) bad('', `This model tracks ${dyn.toLocaleString()} changing values at once. The limit is 6,000, so summarise the data first.`);
  const X = new Float64Array(len), sI = stocks.flatMap(n => Array.from({ length: axN(shape[n]) }, (_, i) => off[n] + i)), isT = a => tensors && isTensor(a, ref), fail = ax => ({ s: () => NaN, ax });
  const C = (n, a) => { try { return shape[n].length || isT(a) ? { t: conform(tcompile(a, ref, sc, FH), shape[n]) } : { s: sc(a) }; } catch (e) { bad(n, `${n}: ${e.message}`); return fail(); } };
  const fF = order.map(n => C(n, defs[n].a2)), fI = order.map(n => off[n]), dF = dyn > 6000 ? [] : stocks.map(n => C(n, defs[n].d2)), dN = stocks.map(n => axN(shape[n])), one = tensors ? null : fF.map(f => f.s), oneD = tensors ? null : dF.map(f => f.s);
  const sys = { names, ix: off, defs, stocks, order, err, warn, seen, shape, tensors, n: sI.length };
  sys.reset = (over = {}, t0 = 0) => {
    const val = {}, busy = new Set, get = n => {
      if (n in val) return val[n]; if (n in over) return val[n] = over[n]; if (busy.has(n)) { bad(n, `The starting value of ${n} depends on itself`); return NaN; }
      busy.add(n); const d = defs[n]; let v; if (d.data) v = d.data.val; else { const a = init(d.kind === 'flow' ? d.a2 : d.init), rs = k => defs[k] ? { ax: shape[k], n: axN(shape[k]), f: () => { const q = get(k); return typeof q === 'number' ? Float64Array.of(q) : q; } } : undefined, rc = q => compile(q, k => () => defs[k] ? +(typeof get(k) === 'number' ? get(k) : NaN) : NaN, T); v = shape[n].length || isT(a) ? Float64Array.from(conform(tcompile(a, rs, rc, FUNCS), shape[n]).f(null, t0)) : rc(a)(null, t0); if (!shape[n].length && typeof v !== 'number') v = v[0]; } busy.delete(n); return val[n] = v;
    };
    X.fill(0); hold.forEach(h => { h.t.length = h.v.length = 0; }); reseed(); names.forEach(n => { if (defs[n].kind !== 'flow') try { const v = get(n); typeof v === 'number' ? X.fill(v, off[n], off[n] + axN(shape[n])) : X.set(v, off[n]); } catch (e) { bad(n, `${n}: ${e.message}`); } });
    return Float64Array.from(sI, i => X[i]);
  };
  sys.flows = (t, y) => { for (let i = 0; i < sI.length; i++) X[sI[i]] = y[i]; if (one) for (let i = 0; i < one.length; i++) X[fI[i]] = one[i](X, t); else for (let i = 0; i < fF.length; i++) { const f = fF[i]; if (f.t) X.set(f.t.f(X, t), fI[i]); else X[fI[i]] = f.s(X, t); } return X; };
  sys.hold = hold.length ? (t, y) => { sys.flows(t, y); const v = hold.map(h => h.f(X, t)); hold.forEach((h, i) => { h.t.push(t); h.v.push(v[i]); }); } : null;
  sys.rhs = (t, y, o) => { sys.flows(t, y); if (oneD) for (let i = 0; i < oneD.length; i++) o[i] = oneD[i](X, t); else for (let i = 0, k = 0; i < dF.length; k += dN[i++]) { const f = dF[i]; if (f.t) o.set(f.t.f(X, t), k); else o.fill(f.s(X, t), k, k + dN[i]); } };
  return sys;
}

// ---- integration ----
const DP = { c: [0, .2, .3, .8, 8 / 9, 1, 1], a: [[], [.2], [3 / 40, 9 / 40], [44 / 45, -56 / 15, 32 / 9], [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729], [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656], [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84]],
  e: [71 / 57600, 0, -71 / 16695, 71 / 1920, -17253 / 339200, 22 / 525, -1 / 40] };
export function simulate(sys, sim, over = {}) {
  const t0 = +sim.t0 || 0, span = Math.max(1e-9, (+sim.tmax) - t0), sg = sim.reverse ? -1 : 1, N = sim.samples || 500, n = sys.n;
  let y = sys.reset(over, t0), t = t0, steps = 0, stop = null; const deadline = Date.now() + (sim.budget || 2500);
  const ts = new Float64Array(N + 1), P = sys.names.map(nm => { const ax = sys.shape[nm], k = axN(ax), still = sys.defs[nm].kind === 'param'; return { nm, ax, k, o: sys.ix[nm], still, a: new Float64Array(ax.length ? (still ? k : k * (N + 1)) : N + 1).fill(NaN) }; });
  const rec = i => { const X = sys.flows(t, y); ts[i] = t; for (const p of P) if (!p.ax.length) p.a[i] = X[p.o]; else if (!p.still) p.a.set(X.subarray(p.o, p.o + p.k), i * p.k); else if (!i) p.a.set(X.subarray(p.o, p.o + p.k)); };
  // reversed time runs every stock backwards, Godley or integral alike
  const f = (tt, yy, o) => { sys.rhs(tt, yy, o); if (sg < 0) for (let i = 0; i < n; i++) o[i] = -o[i]; };
  rec(0); sys.hold?.(t0, y); let h = Math.min(+sim.dt || .01, span / N), i = 1; const K = Array.from({ length: 7 }, () => new Float64Array(n)), w = new Float64Array(n), z = new Float64Array(n);
  const mid = (s, h, A) => { for (let q = 0; q < n; q++) { let v = 0; for (let j = 0; j < A.length; j++) v += A[j] * K[j][q]; w[q] = y[q] + s * h * v; } };
  const fixed = hh => {
    if (sim.method === 'euler') { f(t, y, K[0]); for (let q = 0; q < n; q++) y[q] += hh * K[0][q]; }
    else if (sim.method === 'implicit') {
      f(t, y, K[0]); const J = new Float64Array(n * n), r = new Float64Array(n); z.set(y); const t1 = t + sg * hh;
      f(t1, z, K[1]); for (let c = 0; c < n; c++) { const s = z[c], e = 1e-7 * Math.max(1e-3, Math.abs(s)); z[c] = s + e; f(t1, z, K[2]); z[c] = s; for (let q = 0; q < n; q++) J[q * n + c] = (q === c ? 1 : 0) - hh / 2 * (K[2][q] - K[1][q]) / e; }
      const L = lu(J, n); for (let it = 0; it < 12; it++) { f(t1, z, K[1]); let m = 0; for (let q = 0; q < n; q++) r[q] = -(z[q] - y[q] - hh / 2 * (K[0][q] + K[1][q])); L.solve(r); for (let q = 0; q < n; q++) { z[q] += r[q]; m = Math.max(m, Math.abs(r[q]) / (1 + Math.abs(z[q]))); } if (m < 1e-11) break; }
      y.set(z);
    } else {
      f(t, y, K[0]); mid(.5, hh, [1]); f(t + sg * hh / 2, w, K[1]); mid(.5, hh, [0, 1]); f(t + sg * hh / 2, w, K[2]); mid(1, hh, [0, 0, 1]); f(t + sg * hh, w, K[3]);
      for (let q = 0; q < n; q++) y[q] += hh / 6 * (K[0][q] + 2 * K[1][q] + 2 * K[2][q] + K[3][q]);
    }
  };
  let tol = +sim.tol || 1e-9; const relax = (Date.now() + deadline) / 2; // cycles amplify small errors, so be strict unless time runs short
  outer: for (; i <= N; i++) {
    const goal = t0 + sg * span * i / N; let left = Math.abs(goal - t);
    if (n && sim.method && sim.method !== 'adaptive') {
      const m = Math.max(1, Math.ceil(left / (+sim.dt || .01) - 1e-9)), hh = left / m, base = t; for (let j = 0; j < m; j++) { fixed(hh); t = base + sg * hh * (j + 1); sys.hold?.(t, y); if (++steps % 256 === 0 && Date.now() > deadline) { stop = 'slow'; break outer; } }
    } else if (n) while (left > 1e-12 * span) {
      let hh = Math.min(h, left); f(t, y, K[0]);
      for (let s = 1; s < 7; s++) { mid(1, hh, DP.a[s]); f(t + sg * DP.c[s] * hh, w, K[s]); }
      let e = 0; for (let q = 0; q < n; q++) { let v = 0; for (let j = 0; j < 7; j++) v += DP.e[j] * K[j][q]; e = Math.max(e, Math.abs(hh * v) / (tol * (1 + Math.max(Math.abs(y[q]), Math.abs(w[q]))))); }
      if (!(e <= 1) && hh > 1e-12 * span) { h = hh * (Number.isFinite(e) ? Math.max(.2, .9 * e ** -.2) : .2); if (h < 1e-11 * span) { stop = 'blowup'; break outer; } continue; }
      y.set(w); t += sg * hh; sys.hold?.(t, y); left -= hh; const g = Math.min(4, .9 * Math.max(e, 1e-6) ** -.2); h = hh < h && g > 1 ? h : hh * g;
      if (++steps % 256 === 0) { const c = Date.now(); if (c > deadline) { stop = 'slow'; break outer; } if (c > relax) tol = Math.max(tol, 1e-6); }
    }
    t = goal; for (let q = 0; q < n; q++) if (!Number.isFinite(y[q])) { stop = 'blowup'; break outer; }
    rec(i);
  }
  const len = Math.min(i, N + 1); const v = {}, T = {}; for (const p of P) p.ax.length ? T[p.nm] = { ax: p.ax, n: p.k, v: p.a, still: p.still } : v[p.nm] = p.a.subarray(0, len);
  return { t: ts.subarray(0, len), v, T, steps, stop, tStop: t };
}

// ---- dense LU, shared with the DSGE solver ----
export function lu(A, n) {
  const M = Float64Array.from(A), p = new Int32Array(n); let ok = true;
  for (let k = 0; k < n; k++) {
    let b = k; for (let i = k + 1; i < n; i++) if (Math.abs(M[i * n + k]) > Math.abs(M[b * n + k])) b = i; p[k] = b;
    if (!(Math.abs(M[b * n + k]) > 1e-13)) { ok = false; continue; }
    if (b !== k) for (let j = 0; j < n; j++) { const s = M[k * n + j]; M[k * n + j] = M[b * n + j]; M[b * n + j] = s; }
    for (let i = k + 1; i < n; i++) { const f = M[i * n + k] /= M[k * n + k]; if (f) for (let j = k + 1; j < n; j++) M[i * n + j] -= f * M[k * n + j]; }
  }
  return { ok, solve(B, m = 1) {
    for (let k = 0; k < n; k++) if (p[k] !== k) for (let j = 0; j < m; j++) { const s = B[k * m + j]; B[k * m + j] = B[p[k] * m + j]; B[p[k] * m + j] = s; }
    for (let i = 0; i < n; i++) for (let k = 0; k < i; k++) { const f = M[i * n + k]; if (f) for (let j = 0; j < m; j++) B[i * m + j] -= f * B[k * m + j]; }
    for (let i = n - 1; i >= 0; i--) { for (let k = i + 1; k < n; k++) { const f = M[i * n + k]; if (f) for (let j = 0; j < m; j++) B[i * m + j] -= f * B[k * m + j]; } for (let j = 0; j < m; j++) B[i * m + j] /= M[i * n + i]; }
    return B;
  } };
}
