// SPDX-License-Identifier: GPL-3.0-or-later
// Feedback loops: which quantities feed back on themselves, whether the loop amplifies or dampens a change, and how strongly at each moment.
import { refs, compile, RESERVED } from './engine.js';
export function graph(sys) {
  const D = sys.defs, N = sys.names.filter(n => D[n].kind !== 'param' && !sys.shape?.[n]?.length), on = new Set(N), E = [];
  for (const y of N) { const a = D[y].kind === 'stock' ? D[y].dA : D[y].a; if (a) for (const x of refs(a)) if (on.has(x)) E.push({ x, y, s: D[y].kind === 'stock' }); }
  return { N, E, tables: sys.names.some(n => sys.shape?.[n]?.length) };
}
// every loop, visiting each variable once (Johnson's method); null when there are more than `cap`
function every(N, out, cap) {
  const id = new Map(N.map((n, i) => [n, i])), A = N.map(n => out[n].map(e => [id.get(e.y), e])), R = []; let steps = 0;
  for (let s = 0; s < N.length; s++) { const live = reach(A, s); if (!live.has(s)) continue; const st = new Uint8Array(N.length), B = N.map(() => new Set), path = []; const free = u => { const q = [u]; while (q.length) { const v = q.pop(); if (!st[v]) continue; st[v] = 0; q.push(...B[v]); B[v].clear(); } };
    const go = v => { let f = false; st[v] = 1; for (const [w, e] of A[v]) { if (w < s || !live.has(w)) continue; if (++steps > 4e5) throw 0; path.push(e); if (w === s) { R.push([...path]); f = true; if (R.length > cap) throw 0; } else if (!st[w] && go(w)) f = true; path.pop(); } if (f) free(v); else for (const [w] of A[v]) if (w >= s && live.has(w)) B[w].add(v); return f; };
    try { go(s); } catch (e) { if (e === 0) return null; throw e; } } return R;
}
// the nodes from s upward that both follow s and lead back to it
function reach(A, s) { const F = new Set, q = [s]; while (q.length) for (const [w] of A[q.pop()]) if (w >= s && !F.has(w)) { F.add(w); q.push(w); } if (!F.has(s)) return new Set; const back = {}; for (const v of F) for (const [w] of A[v]) if (F.has(w)) (back[w] ||= []).push(v); const G = new Set([s]), r = [s]; while (r.length) for (const w of back[r.pop()] || []) if (!G.has(w)) { G.add(w); r.push(w); } return G; }
// in tightly knit models: the shortest loop through each link
function shortest(out, E) { const seen = new Set, R = []; for (const e of E) { const from = new Map([[e.y, null]]), q = [e.y]; for (let i = 0; i < q.length && !from.has(e.x); i++) for (const f of out[q[i]]) if (!from.has(f.y)) { from.set(f.y, f); q.push(f.y); } if (!from.has(e.x)) continue; const p = [e]; let v = e.x; const b = []; while (v !== e.y) { const f = from.get(v); b.push(f); v = f.x; } p.push(...b.reverse()); const k = p.map(z => z.x + '>' + z.y).sort().join(); if (!seen.has(k)) { seen.add(k); R.push(p); } } return R; }
export function findLoops(sys, cap = 400) {
  const G = graph(sys), out = Object.fromEntries(G.N.map(n => [n, []])); G.E.forEach(e => out[e.x].push(e)); const all = every(G.N, out, cap), L = (all || shortest(out, G.E)).map(p => { const i = Math.max(0, p.findIndex(e => sys.defs[e.x].kind === 'stock')); return [...p.slice(i), ...p.slice(0, i)]; });
  return { ...G, loops: L.map(p => ({ p, order: p.filter(e => e.s).length })).filter(l => l.order), all: !!all };
}
// effect of a small rise in x on y (or on the growth of y, when y is a stock), with everything else held where it is
export function gains(sys, run, L, tb = {}, m = 360) {
  const T = run.t.length, idx = Array.from({ length: Math.min(m, T) }, (_, i) => Math.round(i * (T - 1) / Math.max(1, Math.min(m, T) - 1))), used = new Set(L.loops.flatMap(l => l.p)), fn = {}, peak = {};
  const at = (n, i) => run.v[n] ? run.v[n][Math.min(i, run.v[n].length - 1)] : NaN;
  for (const e of used) { const d = sys.defs[e.y]; try { fn[e.y] ||= compile(e.s ? d.dA : d.a, n => X => X(n), tb); } catch { fn[e.y] = null; } peak[e.x] ??= run.v[e.x] ? run.v[e.x].reduce((a, v) => Number.isFinite(v) ? Math.max(a, Math.abs(v)) : a, 0) : 0; }
  for (const e of used) { const f = fn[e.y], P = peak[e.x] || 1; e.g = idx.map(i => { if (!f) return NaN; const x = at(e.x, i), h = Math.max(Math.abs(x) * 1e-5, P * 1e-7), t = run.t[i], go = d => +f(n => n === e.x ? x + d : at(n, i), t); try { return (go(h) - go(-h)) / (2 * h); } catch { return NaN; } }); }
  for (const l of L.loops) { l.rate = idx.map((_, k) => { let g = 1; for (const e of l.p) g *= e.g[k]; return Math.sign(g) * Math.abs(g) ** (1 / l.order); }); const f = l.rate.filter(Number.isFinite).map(Math.abs); l.mean = f.length ? f.reduce((a, b) => a + b, 0) / f.length : 0; const s = new Set(l.rate.filter(v => Number.isFinite(v) && Math.abs(v) > 1e-9).map(Math.sign)); l.flips = s.size > 1; }
  L.loops.sort((a, b) => b.mean - a.mean); L.loops.forEach((l, i) => l.id = i + 1); L.idx = idx; return L;
}
