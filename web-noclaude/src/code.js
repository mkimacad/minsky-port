// SPDX-License-Identifier: GPL-3.0-or-later
// Script exports: R (deSolve), C++ (nothing else needed) and Modelica, plus reading flat Modelica models.
import { build, parse, FUNCS } from './engine.js';
import { ident } from './mky.js';
import { ifWords, settle } from './sdfun.js';
const line = s => String(s || '').replace(/\s+/g, ' ').trim(), num = v => Number.isFinite(v) ? String(v) : null;
function base(M, lang) { const s = build(M); if (s.err.length) throw Error('fix the problems listed on the Diagram tab first'); if (s.tensors) throw Error(`${lang} export covers single-number variables only, and this model has tables of values`); const v = s.reset({}, M.sim.t0 || 0), X = s.flows(M.sim.t0 || 0, v), val = x => num(x) ?? (() => { throw Error('a starting value isn’t a finite number'); })(); return { s, T: M.lookup || {}, st: s.stocks, v: [...v].map(val), par: s.names.filter(n => s.defs[n].kind === 'param').map(n => [n, val(X[s.ix[n]]), line(M.vars[n]?.note)]), fl: s.order.map(n => [n, s.defs[n].a2]), d: s.stocks.map(n => s.defs[n].d2), t0: M.sim.t0, t1: M.sim.tmax, title: line(M.title) || 'Model' }; }
// o: {name(n), time, pi, inf, pow(a,b), num(v), call(f,args), lookup(table,x), cond(c,a,b)}. Each expression can be asked for as a number (N) or as a yes/no (B).
function printer(o, lang) {
  const LG = { '&&': o.and || '&&', '||': o.or || '||', '!=': o.ne || '!=' }, isB = a => a.k === 'b' && /[<>=!&|]/.test(a.op) || a.k === 'f' && a.name === 'not';
  const B = a => !isB(a) ? `(${N(a)} > ${o.num(.5)})` : a.k === 'f' ? `${o.not || '!'}(${B(a.args[0])})` : a.op === '&&' || a.op === '||' ? `(${B(a.a)} ${LG[a.op]} ${B(a.b)})` : `(${N(a.a)} ${LG[a.op] || a.op} ${N(a.b)})`;
  const N = a => { if (isB(a)) return o.bool(B(a)); if (a.k === 'n') return a.v < 0 ? `(${o.num(a.v)})` : o.num(a.v); if (a.k === 'v') return a.name === 'time' ? o.time : a.name === 'PI' ? o.pi : a.name === 'INF' ? o.inf : o.name(a.name); if (a.k === 'u') return `(-${N(a.a)})`; if (a.k === 'b') return a.op === '^' ? o.pow(N(a.a), N(a.b)) : `(${N(a.a)} ${a.op} ${N(a.b)})`;
    const F = a.name, A = a.args; if (F === 'lookup') return o.lookup(A[0].name, N(A[1])); if (F === 'if') return o.cond(B(A[0]), N(A[1]), N(A[2])); const Z = A.map(N); if (F === 'initially') return Z[0]; if (F === 'log' && Z[1]) return `(${o.call('ln', [Z[0]])} / ${o.call('ln', [Z[1]])})`; if (F === 'log') return o.call('ln', Z); if (F === 'frac') return `(${Z[0]} - ${o.call('floor', Z)})`; if (F === 'fact') return o.call('gamma', [`${Z[0]} + ${o.num(1)}`]) || (() => { throw Error(`fact() can’t be exported to ${lang}`); })(); if (F === 'min' || F === 'max') return Z.reduce((x, y) => o.call(F, [x, y])); const r = !['noise', 'noise01', 'delayed', 'ddt'].includes(F) && o.call(F, Z); if (!r) throw Error(`${F}() can’t be exported to ${lang}`); return r; };
  return N;
}
// names that are safe in the target language and don't collide with one another
const namer = (words, ok = x => x) => { const m = {}, used = new Set; return n => m[n] ??= (() => { let b = ok(n), r = words.test(b) ? b + '_' : b; while (used.has(r)) r += '_'; used.add(r); return r; })(); };
const pickP = (M, b) => { const all = new Set([...b.st, ...b.fl.map(f => f[0])]); return (M.plots?.find(p => p.series?.some(n => all.has(n)))?.series || b.st).filter(n => all.has(n)).slice(0, 6); };

export function writeR(M) {
  const b = base(M, 'R'), q = namer(/^(if|else|repeat|while|function|for|next|break|in|TRUE|FALSE|NULL|Inf|NaN|NA|T|F|t|y|p|c|pi|time)$/), f = { ln: 'log', ceil: 'ceiling' };
  const N = printer({ name: q, time: 't', pi: 'pi', inf: 'Inf', num: String, and: '&', or: '|', bool: x => `as.numeric(${x})`, pow: (a, c) => `(${a} ^ ${c})`, cond: (c, x, y) => `ifelse(${c}, ${x}, ${y})`, call: (n, a) => n === 'round' ? `floor(${a} + 0.5)` : `${f[n] || n}(${a.join(', ')})`, lookup: (n, x) => `approx(table_${n}$x, table_${n}$y, xout = ${x}, rule = 2)$y` }, 'R'), out = [...b.fl.map(x => x[0])];
  return `# ${b.title}\n# Needs the deSolve package: install.packages("deSolve")\nlibrary(deSolve)\n\nparameters <- c(${b.par.length ? '\n' + b.par.map(([n, v, w], i) => `  ${q(n)} = ${v}${i < b.par.length - 1 ? ',' : ''}${w ? '  # ' + w : ''}`).join('\n') + '\n' : ''})\nstart <- c(\n${b.st.map((n, i) => `  ${q(n)} = ${b.v[i]}`).join(',\n')}\n)\n${Object.entries(b.T).map(([n, T]) => `table_${n} <- list(x = c(${T.map(p => p[0]).join(', ')}), y = c(${T.map(p => p[1]).join(', ')}))\n`).join('')}\nmodel <- function(t, y, p) {\n  with(as.list(c(y, p)), {\n${b.fl.map(([n, a]) => `    ${q(n)} <- ${N(a)}`).join('\n')}\n    rates <- c(\n${b.d.map(a => '      ' + N(a)).join(',\n')}\n    )\n    list(rates${out.length ? `, c(${out.map(n => `${q(n)} = ${q(n)}`).join(', ')})` : ''})\n  })\n}\n\ntimes <- seq(${b.t0}, ${b.t1}, length.out = 501)\nresults <- as.data.frame(ode(y = start, times = times, func = model, parms = parameters, rtol = 1e-8, atol = 1e-10))\nshow_these <- c(${pickP(M, b).map(n => `"${q(n)}"`).join(', ')})\nmatplot(results$time, results[show_these], type = "l", lty = 1, xlab = "Time", ylab = "")\nlegend("topleft", show_these, col = seq_along(show_these), lty = 1, bty = "n")\n`;
}

export function writeCpp(M) {
  const b = base(M, 'C++'), q = namer(/^(alignas|alignof|and|asm|auto|bool|break|case|catch|char|class|const|continue|default|delete|do|double|else|enum|explicit|export|extern|false|float|for|friend|goto|if|inline|int|long|mutable|namespace|new|not|operator|or|private|protected|public|register|return|short|signed|sizeof|static|struct|switch|template|this|throw|true|try|typedef|typename|union|unsigned|using|virtual|void|volatile|while|xor|std|main|t|y|dy|j\d|y\d|gamma|flows|rates|table|NS|NF)$/), f = { ln: 'std::log', gamma: 'std::tgamma', sign: 'sign_of' }, d = v => /[.e]/i.test(String(v)) ? String(v) : v + '.0';
  const N = printer({ name: q, time: 't', pi: '3.141592653589793', inf: 'INFINITY', num: d, bool: x => `(${x} ? 1.0 : 0.0)`, pow: (a, c) => `std::pow(${a}, ${c})`, cond: (c, x, y) => `(${c} ? ${x} : ${y})`, call: (n, a) => n === 'round' ? `std::floor(${a} + 0.5)` : `${f[n] || 'std::' + n}(${a.join(', ')})`, lookup: (n, x) => `table(table_${n}, ${x})` }, 'C++');
  return `// ${b.title}
// Build and run:  g++ -O2 -std=c++17 model.cpp -o model && ./model > results.csv
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <utility>
#include <vector>

constexpr int NS = ${b.st.length}, NF = ${b.fl.length};
using State = std::array<double, NS>;
using Table = std::vector<std::pair<double, double>>;
[[maybe_unused]] static double sign_of(double x) { return (x > 0) - (x < 0); }
[[maybe_unused]] static double table(const Table& T, double x) {
  if (x <= T.front().first) return T.front().second;
  for (size_t i = 1; i < T.size(); i++)
    if (x <= T[i].first) return T[i - 1].second + (T[i].second - T[i - 1].second) * (x - T[i - 1].first) / (T[i].first - T[i - 1].first);
  return T.back().second;
}
${Object.entries(b.T).map(([n, T]) => `static const Table table_${n} = {${T.map(p => `{${d(p[0])}, ${d(p[1])}}`).join(', ')}};\n`).join('')}
// Parameters
${b.par.map(([n, v, w]) => `[[maybe_unused]] static double ${q(n)} = ${d(v)};${w ? '  // ' + w : ''}`).join('\n')}

// Works out every flow, and the rate of change of every stock.
static void rates(double t, const State& y, State& dy, double* flows = nullptr) {
  (void)t;
${b.st.map((n, i) => `  [[maybe_unused]] const double ${q(n)} = y[${i}];`).join('\n')}
${b.fl.map(([n, a]) => `  [[maybe_unused]] const double ${q(n)} = ${N(a)};`).join('\n')}
${b.d.map((a, i) => `  dy[${i}] = ${N(a)};  // ${q(b.st[i])}`).join('\n')}
  if (flows) {
${b.fl.map(([n], i) => `    flows[${i}] = ${q(n)};`).join('\n')}
  }
}

// Dormand-Prince 4(5) with an adaptive step
static bool advance(State& y, double t, const double end, double& h) {
  static const double A[7][6] = {{0}, {1.0/5}, {3.0/40, 9.0/40}, {44.0/45, -56.0/15, 32.0/9}, {19372.0/6561, -25360.0/2187, 64448.0/6561, -212.0/729}, {9017.0/3168, -355.0/33, 46732.0/5247, 49.0/176, -5103.0/18656}, {35.0/384, 0, 500.0/1113, 125.0/192, -2187.0/6784, 11.0/84}};
  static const double C[7] = {0, 0.2, 0.3, 0.8, 8.0/9, 1, 1}, E[7] = {71.0/57600, 0, -71.0/16695, 71.0/1920, -17253.0/339200, 22.0/525, -1.0/40};
  while (t < end - 1e-12 * std::fabs(end)) {
    h = std::min(h, end - t);
    State k[7], z = y;
    for (int s = 0; s < 7; s++) {
      z = y;
      for (int j = 0; j < s; j++) for (int i = 0; i < NS; i++) z[i] += h * A[s][j] * k[j][i];
      rates(t + C[s] * h, z, k[s]);
    }
    double err = 0;
    for (int i = 0; i < NS; i++) {
      double e = 0;
      for (int s = 0; s < 7; s++) e += E[s] * k[s][i];
      err = std::max(err, std::fabs(h * e) / (1e-10 + 1e-8 * std::max(std::fabs(y[i]), std::fabs(z[i]))));
    }
    if (!std::isfinite(err)) { if ((h /= 10) < 1e-14) return false; continue; }
    if (err <= 1 || h < 1e-13) { t += h; y = z; }
    h *= std::clamp(0.9 * std::pow(err + 1e-12, -0.2), 0.2, 5.0);
  }
  return true;
}

int main() {
  const double t0 = ${d(b.t0)}, t1 = ${d(b.t1)};
  const int rows = 500;
  State y = {${b.v.map(d).join(', ')}}, dy;
  double flows[NF + 1] = {0}, h = (t1 - t0) / rows;
  std::puts("${['time', ...b.st, ...b.fl.map(x => x[0])].join(',')}");
  for (int r = 0; r <= rows; r++) {
    const double t = t0 + (t1 - t0) * r / rows;
    rates(t, y, dy, flows);
    std::printf("%.10g", t);
    for (double v : y) std::printf(",%.10g", v);
    for (int i = 0; i < NF; i++) std::printf(",%.10g", flows[i]);
    std::printf("\\n");
    if (r < rows && !advance(y, t, t0 + (t1 - t0) * (r + 1) / rows, h)) { std::fprintf(stderr, "Stopped at t = %g: a value ran off to infinity.\\n", t); return 1; }
  }
}
`;
}

const GR = 'α alpha β beta γ gamma δ delta ε epsilon ζ zeta η eta θ theta ι iota κ kappa λ lambda μ mu ν nu ξ xi ο omicron π pi ρ rho σ sigma τ tau υ upsilon φ phi χ chi ψ psi ω omega'.split(' '), ascii = n => { let o = ''; for (const c of n) { const i = GR.indexOf(c.toLowerCase()), g = i < 0 ? null : GR[i + 1]; o += /\w/.test(c) ? c : g ? (c === c.toLowerCase() ? g : g[0].toUpperCase() + g.slice(1)) : c.normalize('NFKD').replace(/[^\w]/g, '') || 'u' + c.codePointAt(0).toString(16); } return o; };
const MOW = /^(algorithm|and|annotation|block|break|class|connect|connector|constant|constrainedby|der|discrete|each|else|elseif|elsewhen|encapsulated|end|enumeration|equation|expandable|extends|external|false|final|flow|for|function|if|import|impure|in|initial|inner|input|loop|model|not|operator|or|outer|output|package|parameter|partial|protected|public|pure|record|redeclare|replaceable|return|stream|then|true|type|when|while|within|time|interp|Real|Integer|Boolean|String|abs|sign|sqrt|exp|log|log10|sin|cos|tan|asin|acos|atan|sinh|cosh|tanh|floor|ceil|min|max|sum|product|size|fill|pre|edge|change|delay|smooth|noEvent|sample|terminal)$/;
export function writeModelica(M) {
  const b = base(M, 'Modelica'), q = namer(MOW, ascii), cm = s => s ? ` "${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"` : '', id = b.title.normalize('NFKD').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'Model', nm = (/^\d/.test(id) ? 'M' + id : id) + (MOW.test(id) ? '_' : ''), f = { ln: 'log' };
  const u = n => { const x = line(M.units?.[n] ?? M.vars[n]?.units); return x && /^[A-Za-z0-9./]+$/.test(x) && x !== '1' ? `unit = "${x}"` : ''; };
  const N = printer({ name: q, time: 'time', pi: '3.141592653589793', inf: '1e60', num: String, and: 'and', or: 'or', not: 'not ', ne: '<>', bool: x => `(if ${x} then 1.0 else 0.0)`, pow: (a, c) => `(${a}) ^ (${c})`, cond: (c, x, y) => `(if ${c} then ${x} else ${y})`, call: (n, a) => n === 'gamma' ? null : n === 'round' ? `floor(${a} + 0.5)` : `${f[n] || n}(${a.join(', ')})`, lookup: (n, x) => `interp(${x}, ${q('table_' + n)}_x, ${q('table_' + n)}_y)` }, 'Modelica'), TB = Object.entries(b.T);
  return `model ${nm}${cm(b.title)}\n${TB.length ? `  function interp "Straight lines between points, flat beyond the ends"\n    input Real x;\n    input Real xs[:];\n    input Real ys[:];\n    output Real y;\n  protected\n    Integer i;\n  algorithm\n    if x <= xs[1] then\n      y := ys[1];\n    elseif x >= xs[size(xs, 1)] then\n      y := ys[size(xs, 1)];\n    else\n      i := 2;\n      while xs[i] < x loop\n        i := i + 1;\n      end while;\n      y := ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]);\n    end if;\n  end interp;\n${TB.map(([n, T]) => `  constant Real ${q('table_' + n)}_x[${T.length}] = {${T.map(p => p[0]).join(', ')}};\n  constant Real ${q('table_' + n)}_y[${T.length}] = {${T.map(p => p[1]).join(', ')}};\n`).join('')}` : ''}${b.par.map(([n, v, w]) => `  parameter Real ${q(n)}${u(n) ? `(${u(n)})` : ''} = ${v}${cm(w)};\n`).join('')}${b.st.map((n, i) => `  Real ${q(n)}(start = ${b.v[i]}, fixed = true${u(n) ? ', ' + u(n) : ''})${cm(line(M.vars[n]?.note))};\n`).join('')}${b.fl.map(([n]) => `  Real ${q(n)}${u(n) ? `(${u(n)})` : ''}${cm(line(M.vars[n]?.note))};\n`).join('')}equation\n${b.st.map((n, i) => `  der(${q(n)}) = ${N(b.d[i])};\n`).join('')}${b.fl.map(([n, a]) => `  ${q(n)} = ${N(a)};\n`).join('')}  annotation(experiment(StartTime = ${b.t0}, StopTime = ${b.t1}, Interval = ${+((b.t1 - b.t0) / 500).toPrecision(6)}, Tolerance = 1e-8));\nend ${nm};\n`;
}

// ---- reading Modelica: one self-contained model whose equations each give one variable or one der() ----
const close = (s, i) => { let d = 0, q = null; for (; i < s.length; i++) { const c = s[i]; if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; } if (c === '"') q = c; else if ('([{'.includes(c)) d++; else if (')]}'.includes(c) && --d === 0) return i; } throw Error('a bracket is never closed'); };
const cut = (s, ch) => { const o = []; let w = '', d = 0, q = false; for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { w += c; if (c === '\\') w += s[++i] ?? ''; else if (c === '"') q = false; continue; } if (c === '"') q = true; if ('([{'.includes(c)) d++; if (')]}'.includes(c)) d--; if (c === ch && !d) { o.push(w); w = ''; } else w += c; } o.push(w); return o; };
export function readModelica(text) {
  const notes = [], M = { vars: {}, tables: [], plots: [], lookup: {}, groups: {}, units: {}, notes: '', sim: { t0: 0, tmax: 1, dt: .01, method: 'adaptive' } };
  let s = text.replace(/"(?:\\.|[^"\\])*"|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, m => m[0] === '"' ? m : ' '); const heads = [...s.matchAll(/(?:^|[\s;])(?:partial\s+)?(model|block|class)\s+(\w+|'[^']*')/g)]; if (!heads.length) throw Error('no model was found in it'); const h = heads[heads.length - 1]; if (heads.length > 1) notes.push(`The file has ${heads.length} models. ${h[2]} was opened`); s = s.slice(h.index + h[0].length); const en = s.search(new RegExp(`\\bend\\s+${h[2].replace(/[$']/g, '\\$&')}\\s*;`)); if (en < 0) throw Error(`“end ${h[2]};” is missing`); s = s.slice(0, en); M.title = h[2].replace(/'/g, '').replace(/_/g, ' '); const ds = /^\s*"((?:\\.|[^"\\])*)"/.exec(s); if (ds) { M.title = ds[1] || M.title; s = s.slice(ds[0].length); }
  // annotations carry the run settings
  for (let m; m = /\bannotation\s*\(/.exec(s);) { const e = close(s, m.index + m[0].length - 1), a = s.slice(m.index, e), g = k => { const z = new RegExp(k + '\\s*=\\s*([-+\\d.eE]+)').exec(a); return z ? +z[1] : undefined; }; if (/experiment/.test(a)) { M.sim.t0 = g('StartTime') ?? 0; M.sim.tmax = g('StopTime') ?? 1; } s = s.slice(0, m.index) + s.slice(e + 1); }
  // the table reader this app writes comes back as a table
  s = s.replace(/\bfunction\s+(\w+)[\s\S]*?\bend\s+\1\s*;/g, (m, n) => { if (n !== 'interp') throw Error(`it has its own function, ${n}(), which can’t be read`); return ''; });
  const [decl, ...rest] = s.replace(/\binitial\s+(equation|algorithm)\b/g, 'initial_$1').split(/\b(?=(?:initial_)?(?:equation|algorithm)\b)/), id = {}, used = new Set, start = {}, raw = {}, isP = new Set, tab = {}; const key = n => n.trim(), nm = n => id[key(n)] ??= (() => { let b = ident(n.replace(/'/g, '')), r = b, i = 2; while (used.has(r)) r = b + '_' + i++; used.add(r); return r; })();
  for (const d0 of cut(decl, ';')) { let d = d0.trim(); if (!d || /^(public|protected)$/.test(d)) continue; d = d.replace(/^(public|protected)\s+/, ''); if (/^extends\b/.test(d)) throw Error('it builds on another model (“extends”). Export it as one flat model first'); if (/^import\b/.test(d)) continue;
    const m = /^((?:(?:final|inner|outer|input|output|flow|stream|discrete|parameter|constant)\s+)*)([\w.]+)\s*(\[[^\]]*\])?\s+([\s\S]+)$/.exec(d); if (!m) throw Error(`“${d.slice(0, 60)}” can’t be read`); if (!/^(Real|Integer|Boolean)$|SIunits\.|Units\.(SI|NonSI)\./.test(m[2])) throw Error(`it uses a component of type ${m[2]}. Only flat models made of Real variables can be read`); const P = /parameter|constant/.test(m[1]);
    for (const c of cut(m[4], ',')) { const z = /^\s*('[^']*'|\w+)\s*(\[[^\]]*\])?\s*/.exec(c); if (!z) throw Error(`“${c.trim().slice(0, 50)}” can’t be read`); let r = c.slice(z[0].length); if (z[2] || m[3]) { const L = /=\s*\{([^{}]*)\}/.exec(r); if (!L || !/_[xy]$/.test(z[1])) throw Error(`${z[1]} is an array, which can’t be read`); tab[z[1]] = L[1].split(',').map(Number); continue; }
      const k = nm(z[1]), v = M.vars[k] = { kind: P ? 'param' : 'flow' }; if (r[0] === '(') { const e = close(r, 0); for (const a of cut(r.slice(1, e), ',')) { const g = /^\s*(?:final\s+)?(\w+)\s*=\s*([\s\S]+)$/.exec(a); if (!g) continue; if (g[1] === 'start') start[k] = g[2]; if (g[1] === 'unit') M.units[k] = g[2].replace(/"/g, '').trim(); if (P && (g[1] === 'min' || g[1] === 'max') && Number.isFinite(+g[2])) v[g[1]] = +g[2]; } r = r.slice(e + 1); } const cm = /"((?:\\.|[^"\\])*)"\s*$/.exec(r); if (cm) { v.note = cm[1].replace(/\\(.)/g, '$1'); r = r.slice(0, cm.index); } const eq = /^\s*:?=\s*([\s\S]+)$/.exec(r); if (eq) raw[k] = eq[1]; if (P) isP.add(k); if (P && !eq && start[k] === undefined) notes.push(`${k} had no value, so it starts at 0`); } }
  for (const n of Object.keys(tab)) if (/_x$/.test(n) && tab[n.slice(0, -2) + '_y']) { const k = ident(n.slice(0, -2).replace(/^table_/, '')); M.lookup[k] = tab[n].map((x, i) => [x, tab[n.slice(0, -2) + '_y'][i]]); }
  const FN = { log: 'ln', log10: 'log', ln: 'ln', integer: 'floor', div: null, noevent: '', smooth: 'smooth', homotopy: 'homotopy' };
  const conv = e => { let t = e.replace(/\binterp\s*\(/g, '\u0001('); for (let m; m = /\u0001\(/.exec(t);) { const z = close(t, m.index + 1), A = cut(t.slice(m.index + 2, z), ','), k = ident(A[1].trim().replace(/_x$/, '').replace(/^table_/, '')); t = t.slice(0, m.index) + `lookup(${k},${A[0]})` + t.slice(z + 1); }
    t = t.replace(/\bModelica\.Constants\.pi\b/g, 'PI').replace(/\bModelica\.Constants\.inf\b/g, 'INF').replace(/\bModelica\.Constants\.e\b/g, 'exp(1)').replace(/\bModelica\.Math\./g, '').replace(/<>/g, '!=').replace(/\.([-+*/^])/g, ' $1').replace(/\btrue\b/g, '1').replace(/\bfalse\b/g, '0').replace(/\band\b/g, '&&').replace(/(?<!\w)or(?!\w)/g, '||');
    for (let m; m = /\bnot\b(?!\s*\u0006)/.exec(t);) { let i = m.index + 3, d = 0; const from = i; for (; i < t.length; i++) { const c = t[i]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) { if (!d) break; d--; } else if (!d && (c === ',' || /^(&&|\|\||\b(then|else|elseif)\b)/.test(t.slice(i)))) break; } t = t.slice(0, from) + '\u0006(' + t.slice(from, i) + ')' + t.slice(i); } t = t.replace(/\u0006/g, ''); for (const [w, pick] of [['smooth', 1], ['homotopy', 0], ['noEvent', 0]]) for (let m; m = new RegExp(`\\b${w}\\s*\\(`).exec(t);) { const o = m.index + m[0].length - 1, z = close(t, o), A = cut(t.slice(o + 1, z), ','); t = t.slice(0, m.index) + `(${A[pick].replace(/^\s*(actual|simplified)\s*=/, '')})` + t.slice(z + 1); }
    for (let m; m = /(?<![\w.])(mod|rem|div)\s*\(/.exec(t);) { const o = m.index + m[0].length - 1, z = close(t, o), [a, b] = cut(t.slice(o + 1, z), ','); t = t.slice(0, m.index) + (m[1] === 'mod' ? `((${a})-(${b})*floor((${a})/(${b})))` : (() => { throw Error(m[1] + '() can’t be read'); })()) + t.slice(z + 1); }
    if (/\bpre\s*\(|\bdelay\s*\(|\bsample\s*\(|\bedge\s*\(/.test(t)) throw Error('events and delays (pre, sample, edge, delay) can’t be read');
    t = ifWords(t).replace(/'[^']*'|(?<![\d.])\b[A-Za-z_]\w*(?:\.\w+)*/g, w => { if (id[w]) return id[w]; if (w === 'time' || w === 'PI' || w === 'INF' || w === 'if' || w === 'lookup' || M.lookup[w]) return w; if (w === 'der') return 'ddt'; if (w === 'log10') return '\u0002'; const f = FN[w.toLowerCase()] ?? w; if (FUNCS[f] !== undefined) return f; throw Error(`“${w}” isn’t known`); }); for (let m; m = /\u0002\s*\(/.exec(t);) { const o = m.index + m[0].length - 1, z = close(t, o); t = t.slice(0, m.index) + `log(${t.slice(o + 1, z)},10)` + t.slice(z + 1); } return t.replace(/\s+/g, ' ').trim(); };
  const guard = (e, w) => { try { const r = conv(e); parse(r); return r; } catch (x) { throw Error(`“${line(w).slice(0, 70)}” can’t be read: ${x.message}`); } };
  const eqs = [], one = /^\s*('[^']*'|[A-Za-z_]\w*)\s*$/, der = /^\s*der\s*\(\s*('[^']*'|\w+)\s*\)\s*$/; const init = {};
  for (const r of rest) { const m = /^(initial_)?(equation|algorithm)\b([\s\S]*)$/.exec(r); if (m[2] === 'algorithm') throw Error('it has an algorithm section, which can’t be read'); if (/\bwhen\b/.test(m[3])) throw Error('it has “when” events, which can’t be read'); if (/\bend\s+(if|for)\b/.test(m[3])) throw Error('“if” and “for” blocks of equations can’t be read. An if inside a formula is fine'); if (/\bconnect\s*\(/.test(m[3])) throw Error('it is built from connected parts. Export it as one flat model first');
    for (const e0 of cut(m[3], ';')) { const e = e0.replace(/"((?:\\.|[^"\\])*)"\s*$/, '').trim(); if (!e) continue; const i = cut(e.replace(/(==|<=|>=)/g, x => ({ '==': '\u0003', '<=': '\u0004', '>=': '\u0005' })[x]), '=').map(x => x.replace(/\u0003/g, '==').replace(/\u0004/g, '<=').replace(/\u0005/g, '>=')); if (i.length !== 2) throw Error(`“${line(e).slice(0, 70)}” can’t be read`); if (m[1]) { const L = one.exec(i[0]); if (L && id[L[1]]) init[id[L[1]]] = guard(i[1], e); else notes.push(`The starting condition “${line(e).slice(0, 50)}” was skipped`); } else eqs.push([i[0], i[1], e]); } }
  const got = new Set(isP), later = []; for (const [k, e] of Object.entries(raw)) { if (isP.has(k)) M.vars[k].init = guard(e, k + ' = ' + e); else { M.vars[k].expr = guard(e, k + ' = ' + e); got.add(k); } }
  for (const [a, b, w] of eqs) { const da = der.exec(a), db = der.exec(b), x = da || db; if (x) { const k = id[x[1]]; if (!k) throw Error(`“${x[1]}” isn’t declared`); Object.assign(M.vars[k], { kind: 'stock', expr: guard(da ? b : a, w), init: init[k] ?? (start[k] !== undefined ? guard(start[k], k) : '0') }); if (init[k] === undefined && start[k] === undefined) notes.push(`${k} had no starting value, so it starts at 0`); got.add(k); } else later.push([a, b, w]); }
  for (let go = true, L = later; go;) { go = false; for (const q of [...L]) { const A = one.exec(q[0]), B = one.exec(q[1]), a = A && id[A[1]], b = B && id[B[1]], k = a && !got.has(a) ? a : b && !got.has(b) ? b : null; if (k) { M.vars[k].expr = guard(k === a ? q[1] : q[0], q[2]); got.add(k); L.splice(L.indexOf(q), 1); go = true; } } if (!go && L.length) throw Error(`“${line(L[0][2]).slice(0, 70)}” has to be solved for a variable first. Write each equation as name = formula or der(name) = formula`); if (!L.length) break; }
  for (const k in M.vars) if (isP.has(k)) M.vars[k].init ??= start[k] !== undefined ? guard(start[k], k) : '0'; else if (!got.has(k)) throw Error(`nothing sets “${k}”`); for (const k in M.vars) if (M.vars[k].kind === 'param' && !Number.isFinite(+M.vars[k].init)) M.vars[k] = { ...M.vars[k], kind: 'flow', expr: M.vars[k].init, init: undefined }; M.sim.dt = (M.sim.tmax - M.sim.t0) / 1000; settle(M); return { model: M, notes };
}
