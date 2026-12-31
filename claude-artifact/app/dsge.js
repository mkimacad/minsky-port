// SPDX-License-Identifier: GPL-3.0-or-later
// DSGE models: read Dynare-style text, linearise, solve, and compare stock-flow closures.
import { parse, mk, map, walk, diff, compile, lu } from './engine.js';

export function parseMod(src) {
  let s = String(src).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(\/\/|%).*$/gm, ' ');
  if (/@#/.test(s)) throw Error('Dynare macros (@#…) are not supported. Paste the expanded model.');
  const M = { vars: [], exo: [], params: [], eqs: [], init: {}, shocks: {}, linear: false, ss: [] }, tags = [];
  s = s.replace(/\$[^$]*\$/g, ' ');
  const names = t => t.replace(/\([^)]*\)/g, ' ').split(/[\s,]+/).filter(Boolean);
  let block = null; const loc = {};
  const ex = (t, what) => { try { return map(parse(t, true), n => n.k === 'v' && n.name === 'inf' ? mk.num(1e30) : null); } catch (e) { throw Error(`${what}: ${e.message}`); } };
  const local = a => map(a, n => { if (n.k !== 'v' || !loc[n.name]) return null; return n.lag ? map(loc[n.name], q => q.k === 'v' && !isP(q.name) ? mk.vr(q.name, q.lag + n.lag) : null) : loc[n.name]; });
  const isP = n => M.params.some(p => p.name === n);
  for (let st of s.split(';')) {
    st = st.trim(); if (!st) continue; let m;
    if (block) {
      if (/^end$/i.test(st)) { block = null; continue; }
      if (block === 'model') {
        let name = ''; st = st.replace(/^\s*\[([^\]]*)\]/, (_, t) => { name = /name\s*=\s*'([^']*)'/.exec(t)?.[1] || ''; return ''; }).trim(); if (!st) continue;
        if (st[0] === '#') { m = /^#\s*(\w+)\s*=([\s\S]*)$/.exec(st); if (!m) throw Error(`Can't read “${st.slice(0, 40)}”`); loc[m[1]] = local(ex(m[2], m[1])); continue; }
        const n = M.eqs.length + 1; st = st.replace(/STEADY_STATE\s*\(\s*(\w+)\s*\)/gi, '$1(-99)');
        M.eqs.push({ name: name || `Equation ${n}`, text: st.replace(/\s+/g, ' ').replace(/(\w+)\(-99\)/g, 'STEADY_STATE($1)'), a: local(ex(st, name || `Equation ${n}`)) });
      } else if (block === 'init' || block === 'ss') { m = /^(\w+)\s*=([\s\S]+)$/.exec(st); if (m) (block === 'ss' ? M.ss.push([m[1], ex(m[2], m[1])]) : M.init[m[1]] = ex(m[2], m[1])); }
      else if (block === 'shocks') { if (m = /^var\s+(\w+)\s*=([\s\S]+)$/.exec(st)) M.shocks[m[1]] = mk.fn('sqrt', ex(m[2], m[1])); else if (m = /^var\s+(\w+)$/.exec(st)) M.shocks._ = m[1]; else if ((m = /^stderr\s+([\s\S]+)$/.exec(st)) && M.shocks._) M.shocks[M.shocks._] = ex(m[1], 'stderr'); }
      continue;
    }
    if (m = /^var\s+([\s\S]+)$/.exec(st)) M.vars.push(...names(m[1])); else if (m = /^varexo\s+([\s\S]+)$/.exec(st)) M.exo.push(...names(m[1]));
    else if (m = /^parameters\s+([\s\S]+)$/.exec(st)) names(m[1]).forEach(n => M.params.push({ name: n, a: null }));
    else if (/^predetermined_variables/.test(st)) throw Error('predetermined_variables is not supported. Shift those variables to Dynare’s default end-of-period timing.');
    else if (m = /^model\s*(\([^)]*\))?\s*$/.exec(st)) { block = 'model'; M.linear = /linear/.test(m[1] || ''); }
    else if (/^initval/.test(st)) block = 'init'; else if (/^steady_state_model/.test(st)) block = 'ss'; else if (/^shocks/.test(st)) block = 'shocks'; else if (/^(endval|histval|estimated_params|observation_trends|optim_weights)\b/.test(st) && !/=/.test(st)) block = 'skip';
    else if (m = /^(\w+)\s*=([\s\S]+)$/.exec(st)) { const p = M.params.find(p => p.name === m[1]), a = ex(m[2], m[1]); if (p) p.a = a; else M.params.push({ name: m[1], a }); }
  }
  delete M.shocks._;
  if (block) throw Error('A block is missing its “end;”'); if (!M.vars.length) throw Error('No variables found. Declare them with “var … ;”'); if (!M.eqs.length) throw Error('No equations found. Put them between “model;” and “end;”');
  const un = M.params.filter(p => !p.a).map(p => p.name); if (un.length) throw Error(`No value given for ${un.join(', ')}`);
  const known = new Set([...M.vars, ...M.exo, ...M.params.map(p => p.name)]), miss = new Set; M.eqs.forEach(e => walk(e.a, n => { if (n.k === 'v' && !known.has(n.name)) miss.add(n.name); })); if (miss.size) throw Error(`Not declared: ${[...miss].join(', ')}`);
  if (M.eqs.length !== M.vars.length) throw Error(`${M.vars.length} variables but ${M.eqs.length} equations`);
  return M;
}

export function system(M) {
  const V = [...M.vars], E = M.eqs.map(e => e.a), exo = new Set(M.exo), endo = new Set(V), aux = {};
  const chain = (n, l) => { // x(-2) → aux(-1)
    const s = l < 0 ? -1 : 1, nm = `${n}__${s < 0 ? 'L' : 'F'}${Math.abs(l)}`; if (!aux[nm]) { aux[nm] = 1; V.push(nm); E.push(null); const at = E.length - 1; E[at] = mk.sub(mk.vr(nm), Math.abs(l) === 1 ? mk.vr(n, s) : mk.vr(chain(n, l - s), s)); } return nm; };
  const xe = n => { const nm = n + '__X'; if (!aux[nm]) { aux[nm] = 1; V.push(nm); E.push(mk.sub(mk.vr(nm), mk.vr(n))); } return nm; };
  for (let i = 0; i < M.eqs.length; i++) E[i] = map(E[i], n => { if (n.k !== 'v' || !n.lag || n.lag === -99) return null; if (exo.has(n.name)) { const x = xe(n.name); return Math.abs(n.lag) === 1 ? mk.vr(x, n.lag) : mk.vr(chain(x, n.lag - Math.sign(n.lag)), Math.sign(n.lag)); } return endo.has(n.name) && Math.abs(n.lag) > 1 ? mk.vr(chain(n.name, n.lag - Math.sign(n.lag)), Math.sign(n.lag)) : null; });
  const all = [...V, ...M.exo, ...M.params.map(p => p.name)], ix = Object.fromEntries(all.map((n, i) => [n, i])), C = a => compile(a, n => ix[n]), n = V.length;
  const res = E.map(C), jac = [];
  E.forEach((e, r) => { const S = {}; walk(e, q => { if (q.k === 'v' && ix[q.name] < n + M.exo.length) S[q.name + '|' + q.lag] = q; }); for (const q of Object.values(S)) jac.push({ r, c: ix[q.name], lag: q.lag, a: null, f: C(diff(e, z => mk.num(+(z.name === q.name && z.lag === q.lag)))) }); });
  const pf = M.params.map(p => C(p.a)), initF = Object.entries(M.init).filter(([k]) => k in ix).map(([k, a]) => [ix[k], C(a)]), sh = M.exo.map(e => M.shocks[e] ? C(M.shocks[e]) : () => .01);
  let guess = null, stack = null;
  // The whole path at once, with the equations as they are: no straight-line approximation. Newton's method on every quarter together,
  // with the first-order solution closing the far end, where the economy is almost back to normal.
  const full = (X, P, sk, size, start, H) => {
    if (!stack) { const at = (nm, l) => { const i = ix[nm]; return i >= n + M.exo.length ? Z => Z.par[i] : i >= n ? (Z, t) => t === 0 && i - n === Z.sk && !l ? Z.size : 0 : l === -99 ? Z => Z.par[i] : (Z, t) => Z.v[(t + l + 1) * n + i]; }, K = a => compile(a, at); stack = { res: E.map(K), jac: [] }; E.forEach((e, r) => { const S = {}; walk(e, q => { if (q.k === 'v' && ix[q.name] < n && q.lag !== -99) S[q.name + '|' + q.lag] = q; }); for (const q of Object.values(S)) stack.jac.push({ r, c: ix[q.name], lag: q.lag, f: K(diff(e, z => mk.num(+(z.name === q.name && z.lag === q.lag)))) }); }); }
    const N = Math.max(H + 1, 90), Z = { par: X, sk, size, v: new Float64Array((N + 2) * n) }, v = Z.v; for (let i = 0; i < n; i++) { v[i] = X[i]; for (let t = 0; t <= N; t++) v[(t + 1) * n + i] = X[i] + start[t * n + i]; }
    const close = () => { for (let i = 0; i < n; i++) { let s = X[i]; for (let j = 0; j < n; j++) s += P[i * n + j] * (v[N * n + j] - X[j]); v[(N + 1) * n + i] = s; } }, R = new Float64Array(N * n), eval_ = () => { close(); let m = 0; for (let t = 0; t < N; t++) for (let r = 0; r < n; r++) { const q = R[t * n + r] = stack.res[r](Z, t); if (!Number.isFinite(q)) return Infinity; m = Math.max(m, Math.abs(q)); } return m; };
    let e = eval_(); for (let it = 0; it < 60 && e > 1e-11; it++) {
      const Hs = [], gs = []; for (let t = 0; t < N; t++) { const A = new Float64Array(n * n), B = new Float64Array(n * n), Cc = new Float64Array(n * n), b = new Float64Array(n); for (const j of stack.jac) (j.lag === 1 ? A : j.lag === -1 ? Cc : B)[j.r * n + j.c] += j.f(Z, t); let D = t === N - 1 ? add(B, mul(A, P, n)) : B; for (let i = 0; i < n; i++) b[i] = -R[t * n + i]; if (t) { D = add(D, mul(Cc, Hs[t - 1], n), -1); for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) if (Cc[i * n + k]) b[i] -= Cc[i * n + k] * gs[t - 1][k]; } const L = lu(D, n); if (!L.ok) return null; gs.push(L.solve(b)); Hs.push(t === N - 1 ? null : L.solve(A, n)); }
      const dx = new Float64Array(N * n); for (let t = N - 1; t >= 0; t--) for (let i = 0; i < n; i++) { let s = gs[t][i]; if (t < N - 1) for (let j = 0; j < n; j++) s -= Hs[t][i * n + j] * dx[(t + 1) * n + j]; dx[t * n + i] = s; }
      const old = v.slice(); let a = 1, ok = false; for (; a > 1e-5; a /= 2) { for (let i = 0; i < N * n; i++) v[n + i] = old[n + i] + a * dx[i]; const e2 = eval_(); if (e2 < e) { e = e2; ok = true; break; } } if (!ok) { v.set(old); e = eval_(); break; }
    }
    if (!(e < 1e-7)) return null; return Object.fromEntries(V.map((nm, i) => [nm, Float64Array.from({ length: H + 1 }, (_, t) => v[(t + 1) * n + i] - X[i])]));
  };
  return { V, ix, n, M, solve(over = {}, raw) {
    const X = new Float64Array(all.length); M.params.forEach((p, i) => X[ix[p.name]] = p.name in over ? over[p.name] : pf[i](X, 0));
    // steady state
    let st = null, last = Infinity;
    const tries = M.linear ? [null] : [0, guess, .5].filter(g => g !== null);
    for (const g of tries) {
      for (let i = 0; i < n; i++) X[i] = M.linear ? 0 : 1; if (!M.linear) { initF.forEach(([i, f]) => X[i] = f(X, 0)); if (M.ss.length) { const L = { ...ix }; const ext = {}; for (const [k, a] of M.ss) { const v = compile(a, q => q in ix ? ix[q] : () => ext[q])(X, 0); if (k in ix) X[ix[k]] = v; else ext[k] = v; } } }
      if (g && g.length) X.set(g.subarray(0, n)); else if (g) for (let i = 0; i < n; i++) X[i] *= g;
      const R = () => Float64Array.from(res, f => f(X, 0)), nrm = r => r.reduce((a, b) => Math.max(a, Math.abs(b)), 0); let r = R(), e = nrm(r);
      for (let it = 0; it < 120 && e > 1e-12; it++) {
        const J = new Float64Array(n * n); for (const j of jac) if (j.c < n) J[j.r * n + j.c] += j.f(X, 0); const L = lu(J, n); if (!L.ok && !M.linear) break; const d = L.solve(r.map(v => -v)); if (!d.every(Number.isFinite)) break;
        const o = X.slice(0, n); let a = 1, ok = false; while (a > 1e-6) { for (let i = 0; i < n; i++) X[i] = o[i] + a * d[i]; const r2 = R(), e2 = nrm(r2); if (e2 < e) { r = r2; e = e2; ok = true; break; } a /= 2; } if (!ok) { X.set(o); break; }
      }
      last = Math.min(last, e); if (e < 1e-8) { st = X.slice(0, n); break; }
    }
    if (!st) return { status: 'nosteady', msg: `No steady state found (closest residual ${last.toExponential(1)}). Check the initval block.` };
    guess = st;
    const A = new Float64Array(n * n), B = new Float64Array(n * n), Cc = new Float64Array(n * n), D = new Float64Array(n * M.exo.length), m = M.exo.length;
    for (const j of jac) { if (j.lag === -99) continue; const v = j.f(X, 0); if (!Number.isFinite(v)) return { status: 'nosteady', msg: 'The equations can’t be differentiated at the steady state.' }; if (j.c >= n) D[j.r * m + j.c - n] += v; else (j.lag === 1 ? A : j.lag === -1 ? Cc : B)[j.r * n + j.c] += v; }
    if (raw) return { A, B, C: Cc, n };
    const s = quad(A, B, Cc, n); if (!s) return { status: 'nosolution', msg: 'No unique stable path exists.' };
    const G = add(mul(A, s, n), B), Lg = lu(G, n); if (!Lg.ok) return { status: 'nosolution', msg: 'The system is singular.' };
    const Q = Lg.solve(D.map(v => -v), m), F = Lg.solve(A.map(v => -v), n), rp = rho(s, n), rf = rho(F, n);
    const status = rp > 1 + 1e-6 ? 'explosive' : rf > 1 - 1e-7 ? 'indeterminate' : 'ok';
    const par = {}; M.params.forEach(p => par[p.name] = X[ix[p.name]]);
    return { status, P: s, Q, ss: st, par, root: rp, fwd: rf, sd: sh.map(f => f(X, 0)), unit: rp > 1 - 1e-6,
      msg: { explosive: `No stable path: something grows without limit.`, indeterminate: 'Many paths fit: expectations are not pinned down.', ok: '' }[status],
      // same shape as irf(), from the full nonlinear equations; null when no such path was found
      full(sk = 0, size, H = 24) { if (M.linear) return this.irf(sk, size, H); const key = sk + '|' + size + '|' + H; this._f ||= {}; if (!(key in this._f)) { const N = Math.max(H + 1, 90), r = this.irf(sk, size, N), s0 = new Float64Array((N + 1) * n); V.forEach((nm, i) => { for (let t = 0; t <= N; t++) s0[t * n + i] = r[nm][t]; }); try { this._f[key] = full(X, s, sk, size, s0, H); } catch { this._f[key] = null; } } return this._f[key]; },
      irf(sk = 0, size, H = 24) { const o = V.map(() => new Float64Array(H + 1)); let x = new Float64Array(n); for (let i = 0; i < n; i++) x[i] = Q[i * m + sk] * size; for (let h = 0; h <= H; h++) { for (let i = 0; i < n; i++) o[i][h] = x[i]; const y = new Float64Array(n); for (let i = 0; i < n; i++) { let v = 0; for (let j = 0; j < n; j++) v += s[i * n + j] * x[j]; y[i] = v; } x = y; } return Object.fromEntries(V.map((v, i) => [v, o[i]])); } };
  } };
}
const mul = (A, B, n) => { const R = new Float64Array(n * n); for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { const f = A[i * n + k]; if (f) for (let j = 0; j < n; j++) R[i * n + j] += f * B[k * n + j]; } return R; };
const add = (A, B, s = 1) => A.map((v, i) => v + s * B[i]), nm = A => { let m = 0; for (const v of A) { const a = Math.abs(v); if (!(a <= m)) m = a; } return m; };
export function rho(M, n) { let A = Float64Array.from(M), lg = 0, p = 1; for (let k = 0; k < 24; k++) { const s = nm(A); if (!s) return 0; if (!Number.isFinite(s)) return Infinity; lg += Math.log(s) / p; A = mul(A.map(v => v / s), A.map(v => v / s), n); p *= 2; } return Math.exp(lg + Math.log(nm(A) || 1e-300) / p); }
// Solve A P² + B P + C = 0: cyclic reduction first, plain time iteration if that fails
function quad(A, B, C, n) {
  const good = P => P && P.every(Number.isFinite) && nm(add(add(mul(A, mul(P, P, n), n), mul(B, P, n)), C)) < 1e-8 * (1 + nm(P) ** 2);
  let a0 = C, a1 = B, a2 = A, bh = B, P = null;
  for (let it = 0; it < 40; it++) { const L = lu(a1, n); if (!L.ok) break; const U = L.solve(Float64Array.from(a0), n), W = L.solve(Float64Array.from(a2), n), a2U = mul(a2, U, n); if (!a2U.every(Number.isFinite)) break; const n1 = add(add(a1, mul(a0, W, n), -1), a2U, -1); bh = add(bh, a2U, -1); const m0 = mul(a0, U, n).map(v => -v), m2 = mul(a2, W, n).map(v => -v); a0 = m0; a2 = m2; a1 = n1; if (nm(a2U) < 1e-14) { const Lh = lu(bh, n); if (Lh.ok) P = Lh.solve(C.map(v => -v), n); break; } }
  if (good(P)) return P;
  P = new Float64Array(n * n); for (let it = 0; it < 1200; it++) { const L = lu(add(mul(A, P, n), B), n); if (!L.ok) return null; const N = L.solve(C.map(v => -v), n), d = nm(add(N, P, -1)); P = N; if (!Number.isFinite(d)) return null; if (d < 1e-13 * (1 + nm(P))) break; }
  return good(P) ? P : null;
}

// ---- stock-flow readings ----
// reading: {mod, dials, gaps:[{id,title,why,options:[{id,label,assume,set}]}], sectors, rows:[{label,kind,item,status,gap,cells}], literal, show}
export const combos = g => g.reduce((a, x) => a.flatMap(c => x.options.map(o => ({ ...c, [x.id]: o.id }))), [{}]);
export const settings = (rd, pick, dials) => { const o = { ...dials }; for (const g of rd.gaps) Object.assign(o, g.options.find(x => x.id === pick[g.id])?.set); return o; };
export function cellPath(expr, sol, paths, M, H) {
  const lin = M.linear, V = new Set(Object.keys(paths)), idx = Object.fromEntries(Object.keys(paths).map((n, i) => [n, i])), ss = n => lin ? 0 : sol.ss[idx[n]];
  let base = false; const f = compile(parse(expr, true), (n, l) => V.has(n) ? (X, t) => ss(n) + (base || t + l < 0 || l === -99 ? 0 : paths[n][Math.min(H, t + l)]) : () => sol.par[n] ?? NaN);
  base = true; const b = f(null, 0); base = false; const o = new Float64Array(H + 1); for (let t = 0; t <= H; t++) o[t] = f(null, t) - b; o.base = b; return o;
}
export function matrix(rd, M, sol, paths, H = 24) {
  const rows = rd.rows.map(r => ({ ...r, v: Object.fromEntries(Object.entries(r.cells).map(([s, e]) => [s, cellPath(e, sol, paths, M, H)])) }));
  let scale = 0; rows.forEach(r => Object.values(r.v).forEach(p => p.forEach(x => scale = Math.max(scale, Math.abs(x))))); const tol = 1e-7 * (scale || 1);
  const sum = L => { const o = new Float64Array(H + 1); L.forEach(p => p && p.forEach((x, t) => o[t] += x)); return o; }, off = p => p.reduce((a, b) => Math.max(a, Math.abs(b)), 0);
  rows.forEach(r => { r.sum = sum(Object.values(r.v)); r.ok = off(r.sum) <= tol; });
  const cols = rd.sectors.map(s => { const c = sum(rows.map(r => r.v[s.id])); return { ...s, sum: c, ok: off(c) <= tol }; });
  return { rows, cols, scale, ok: rows.every(r => r.ok) && cols.every(c => c.ok) };
}
// does the extended model collapse back to the published one when every gap takes its literal reading?
export function reproduces(rd, orig, sys, sk, H = 24) {
  const lit = settings(rd, rd.literal, Object.fromEntries((rd.dials || []).map(d => [d.param, d.literal]))), a = orig.solve(), b = sys.solve(lit); if (a.status !== 'ok') return { ok: false, msg: 'The published model has no unique stable solution: ' + a.msg }; if (b.status !== 'ok') return { ok: false, msg: 'With literal readings the extended model does not solve: ' + b.msg };
  const e = orig.M.exo[sk], sb = sys.M.exo.indexOf(e); if (sb < 0) return { ok: false, msg: `The extended model lost the shock ${e}` }; const size = a.sd[sk], p = a.irf(sk, size, H), q = b.irf(sb, size, H); let w = 0, m = 0, at = '', n = 0;
  for (const v of orig.M.vars) if (q[v]) { n++; p[v].forEach((x, t) => { m = Math.max(m, Math.abs(x)); const d = Math.abs(x - q[v][t]); if (d > w) { w = d; at = v; } }); }
  if (!n) return { ok: false, msg: 'The two versions share no variables' }; return { ok: w <= 1e-6 * (m || 1), gap: w / (m || 1), at, msg: w <= 1e-6 * (m || 1) ? '' : `${at} differs by up to ${(100 * w / m).toPrecision(2)}% of the largest response` };
}
export function sweep(rd, sys, dials, sk, size, v, H = 24) {
  const L = combos(rd.gaps), M = sys.M, i = sys.V.indexOf(v);
  return L.map(pick => { const s = sys.solve(settings(rd, pick, dials)); if (s.status !== 'ok') return { pick, s, path: null }; let p = s.irf(sk, size, H)[v]; if (!M.linear) { const b = s.ss[i]; if (Math.abs(b) > 1e-9) p = p.map(x => 100 * x / b); } else p = Float64Array.from(p); return { pick, s, path: p }; });
}
export const MEASURE = { peak: ['Largest response', p => p.reduce((a, b) => Math.abs(b) > Math.abs(a) ? b : a, 0)], impact: ['First quarter', p => p[0]], total: ['Sum over the first 12 quarters', p => p.slice(0, 12).reduce((a, b) => a + b, 0)] };
export function influence(rd, runs, meas) { // how far the average outcome moves when one reading changes
  const f = MEASURE[meas][1], ok = runs.filter(r => r.path).map(r => ({ ...r, y: f(r.path) }));
  return rd.gaps.map(g => {
    // compare like with like: only use sets of closures that solve under every option of this gap
    const key = r => rd.gaps.filter(x => x !== g).map(x => r.pick[x.id]).join('|'), cnt = {}; ok.forEach(r => cnt[key(r)] = (cnt[key(r)] || 0) + 1);
    let use = ok.filter(r => cnt[key(r)] === g.options.length); const matched = use.length > 0; if (!matched) use = ok;
    const by = g.options.map(o => { const l = use.filter(r => r.pick[g.id] === o.id); return { o, n: l.length, mean: l.length ? l.reduce((a, r) => a + r.y, 0) / l.length : NaN, fail: runs.filter(r => r.pick[g.id] === o.id && !r.path).length }; }), m = by.map(b => b.mean).filter(Number.isFinite);
    return { g, by, matched, lo: Math.min(...m), hi: Math.max(...m), span: m.length ? Math.max(...m) - Math.min(...m) : 0 };
  }).sort((a, b) => b.span - a.span);
}
// turn a solved reading into Godley tables with every payment settled through bank deposits
export function toTables(rd, M, mx, title, H = 24) {
  const vars = {}, lookup = {}, used = new Set, id = s => { let r = s.replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, ''); if (/^\d/.test(r)) r = 'f' + r; let q = r, i = 2; while (used.has(q)) q = r + '_' + i++; used.add(q); return q; };
  const T = Object.fromEntries(rd.sectors.map(s => [s.id, { dep: id('Dep_' + s.id), nw: id('NW_' + s.id), a: {}, l: {}, rows: [] }])), bank = [], inst = {};
  for (const r of mx.rows) {
    const S = Object.keys(r.v); let resid = null; if (r.ok) { const g = s => r.v[s].reduce((a, b) => a + b, 0), pos = S.filter(s => g(s) > 0), neg = S.filter(s => g(s) <= 0); resid = S.length > 1 ? (pos.length === 1 ? pos[0] : neg.length === 1 ? neg[0] : S[S.length - 1]) : null; }
    const cell = {}, terms = []; for (const s of S) if (s !== resid) { const n = id(r.label + (S.length > 2 ? '_' + s : '')), sg = resid && r.v[resid].reduce((a, b) => a + b, 0) > 0 ? -1 : 1; lookup['path_' + n] = Array.from(r.v[s], (v, t) => [t, sg * v]); vars[n] = { kind: 'flow', expr: `lookup(path_${n}, time)`, note: `${r.label}: solution path from ${title}` }; cell[s] = [n, sg]; terms.push([n, sg]); }
    const str = (l, k = 1) => l.map(([n, s], i) => (s * k < 0 ? '-' : i ? '+' : '') + n).join(' '); const put = s => s === resid ? str(terms, -1) : str([cell[s]]), neg = s => s === resid ? str(terms) : str([cell[s]], -1);
    for (const s of S) { const t = T[s], row = { label: r.label, [t.dep]: put(s) }; if (r.kind === 'balance') { const issuer = r.issuer === s, nm = inst[r.item] ||= id(r.item); if (issuer) { t.l[nm] = 1; row[nm] = put(s); } else { if (!S.includes(r.issuer) || S.length > 2) { row[t.nw] = put(s); } else { t.a[nm] = 1; row[nm] = neg(s); } } } else row[t.nw] = put(s); t.rows.push(row); }
    bank.push({ label: r.label, ...Object.fromEntries(S.map(s => [T[s].dep, put(s)])) });
  }
  const mkT = (t, cols, rows, x, y) => ({ title: t, x, y, cols, rows: [{ label: 'Initial Conditions', init: true, cells: cols.map(() => '0') }, ...rows.map(r => ({ label: r.label, cells: cols.map(c => r[c.name] || '') }))] });
  const tables = rd.sectors.map((s, i) => { const t = T[s.id]; return mkT(s.name, [t.dep, ...Object.keys(t.a)].map(n => ({ name: n, cls: 'asset' })).concat(Object.keys(t.l).map(n => ({ name: n, cls: 'liability' })), { name: t.nw, cls: 'equity' }), t.rows, (i % 2) * 380, Math.floor(i / 2) * 165); });
  tables.push(mkT('Banks (settlement)', rd.sectors.map(s => ({ name: T[s.id].dep, cls: 'liability' })), bank, (rd.sectors.length % 2) * 380, Math.floor(rd.sectors.length / 2) * 165));
  let k = 0; for (const n in vars) { vars[n].x = -260 - (k % 2) * 190; vars[n].y = Math.floor(k / 2) * 52; k++; }
  return { title, notes: 'Built from a solved DSGE model. Amounts are changes from the steady state. Every payment settles through deposits, so each sector’s deposits stay at zero when its accounts are complete.', vars, lookup, tables, plots: [{ title: 'Net worth by sector', x: 0, y: Math.ceil((rd.sectors.length + 1) / 2) * 165 + 20, series: rd.sectors.map(s => T[s.id].nw).slice(0, 6) }], sim: { t0: 0, tmax: H, dt: .05, method: 'adaptive' } };
}
