// SPDX-License-Identifier: GPL-3.0-or-later
// Read and write desktop Minsky .mky files (schemas 2 and 3), and export LaTeX / MATLAB.
import { parse, mk, map, show, walk, refs, RESERVED, FUNCS, build, parseCell, cellStr, simple } from './engine.js';
import { BLOBS, TF, axN } from './tensor.js';
let blobN = 0; export const addBlob = (ax, val) => { const id = 'd' + Date.now().toString(36) + blobN++; BLOBS[id] = { ax, val }; return id; };
// tensor data is stored as zlib-compressed bytes in base 85
const pump = async (bytes, S) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(S)).arrayBuffer());
async function unpack(t) {
  t = t.replace(/\s/g, '').replace(/~/g, ']'); const b = []; for (let i = 0; i < t.length; i += 5) { const c = t.slice(i, i + 5), n = c.length; let v = 0; for (let k = 0; k < 5; k++) v = v * 85 + (k < n ? c.charCodeAt(k) - 33 : 84); for (let k = 0; k < (n < 5 ? n - 1 : 4); k++) b.push(Math.floor(v / 2 ** (24 - 8 * k)) & 255); }
  const u = await pump(Uint8Array.from(b), new DecompressionStream('deflate')), D = new DataView(u.buffer); let p = 0; const n64 = () => { const v = Number(D.getBigUint64(p, true)); p += 8; if (v > 1e8) throw Error('damaged data'); return v; }, st = () => { const n = n64(), s = new TextDecoder().decode(u.subarray(p, p + n)); p += n; return s; };
  const n = n64(), val = Array.from({ length: n }, () => { const v = D.getFloat64(p, true); p += 8; return v; }), idx = Array.from({ length: n64() }, n64), ax = Array.from({ length: n64() }, () => { const name = st(), type = D.getInt32(p, true); p += 4; st(); const lab = Array.from({ length: n64() }, st); return { name, lab: type === 2 ? lab.map(x => String(+x)) : lab.map(x => x.replace(/T00:00:00$/, '')) }; });
  const N = axN(ax), o = new Float64Array(N).fill(NaN); idx.length ? idx.forEach((j, i) => o[j] = val[i]) : o.set(val.slice(0, N)); return addBlob(ax, o);
}
async function pack({ ax, val }) {
  const b = [], n64 = v => { const a = new DataView(new ArrayBuffer(8)); a.setBigUint64(0, BigInt(v), true); b.push(new Uint8Array(a.buffer)); }, st = s => { const e = new TextEncoder().encode(s); n64(e.length); b.push(e); }; n64(val.length); b.push(new Uint8Array(Float64Array.from(val).buffer)); n64(0); n64(ax.length); ax.forEach(a => { st(a.name); const num = a.lab.every(x => x !== '' && Number.isFinite(+x)); b.push(new Uint8Array(Int32Array.of(num ? 2 : 0).buffer)); st(''); n64(a.lab.length); a.lab.forEach(st); });
  const z = await pump(new Blob(b), new CompressionStream('deflate')); let t = ''; for (let i = 0; i < z.length; i += 4) { const n = Math.min(4, z.length - i); let v = 0; for (let k = 0; k < 4; k++) v = v * 256 + (z[i + k] ?? 0); let c = ''; for (let k = 0; k < 5; k++) { c = String.fromCharCode(v % 85 + 33) + c; v = Math.floor(v / 85); } t += c.slice(0, n + 1); } return t.replace(/\]/g, '~');
}

const ENT = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
export const un = s => s.replace(/&(#x?[\da-f]+|\w+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e] ?? m);
export const esc = s => String(s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);
export function xml(s) {
  const root = { tag: '', c: [], t: '' }, st = [root], re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>|<(\/?)([\w:]+)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>|([^<]+)/g; let m;
  while (m = re.exec(s)) {
    const top = st[st.length - 1];
    if (m[1] !== undefined) top.t += m[1]; else if (m[6] !== undefined) top.t += m[6];
    else if (m[3]) { if (m[2]) { if (st.length > 1) st.pop(); } else { const e = { tag: m[3], c: [], t: '', a: {} }; for (const q of m[4].matchAll(/([\w:]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) e.a[q[1]] = un(q[2] ?? q[3]); top.c.push(e); if (!m[5]) st.push(e); } }
  }
  return root;
}
export const kid = (e, k) => e?.c.find(x => x.tag === k);
export const kids = (e, k) => e ? e.c.filter(x => x.tag === k) : [];
const txt = (e, k) => { const x = kid(e, k); return x ? un(x.t).trim() : ''; }, ints = (e, k) => kids(kid(e, k), 'int').map(x => +x.t);
const strip = s => s.replace(/\\(mathrm|mathbf|mathit|text|verb)\b/g, '').replace(/[{}\\$/]/g, '').trim();
export function ident(s) { let r = strip(String(s).replace(/^:+/, '')).replace(/[^\p{L}\p{N}_]+/gu, '_').replace(/_+/g, '_').replace(/^_|_$/g, '') || 'x'; if (/^\p{N}/u.test(r)) r = 'v' + r; if (RESERVED.has(r)) r += '_v'; return r; }

const ZOOM = 1.5; // our nodes are larger than desktop Minsky's icons
export async function readMky(text) {
  const root = kid(xml(text), 'Minsky'); if (!root) throw Error('This is not a Minsky model file');
  const ver = +txt(root, 'schemaVersion') || 0; if (ver < 2) throw Error(`This file uses schema ${ver || 'unknown'}. Open it in desktop Minsky and save it again to update it.`);
  const items = {}, port = {}, inW = {}, group = {}, gName = {}, gUp = {}, notes = [];
  const add = (e, isG) => { const it = { e, id: +txt(e, 'id'), type: txt(e, 'type'), name: un(kid(e, 'name')?.t ?? '').trim(), ports: ints(e, 'ports'), x: +txt(e, 'x') || 0, y: +txt(e, 'y') || 0 }; items[it.id] = it; if (it.type !== 'GodleyIcon') it.ports.forEach((p, i) => port[p] = { it, i }); /* a Godley icon only borrows its variables' ports */ if (isG) gName[it.id] = it.name; };
  kids(kid(root, 'items'), 'Item').forEach(e => add(e)); const G = kids(kid(root, 'groups'), 'Group'); G.forEach(e => add(e, true));
  G.forEach(e => { const g = +txt(e, 'id'); ints(e, 'items').concat(ints(e, 'inVariables'), ints(e, 'outVariables')).forEach(i => { if (gName[i] !== undefined) gUp[i] = g; else group[i] = g; }); });
  kids(kid(root, 'wires'), 'Wire').forEach(w => { (inW[+txt(w, 'to')] ||= []).push(+txt(w, 'from')); });
  const at = it => { let { x, y } = it, g = group[it.id]; while (g !== undefined) { x = items[g].x + x; y = items[g].y + y; g = gUp[g]; } return { x: x * ZOOM, y: y * ZOOM }; };
  const isVar = it => /^Variable:/.test(it.type) && it.type !== 'Variable:constant';
  // scoping: a leading “:” looks outward for the nearest enclosing group that has the name
  const local = {}; Object.values(items).filter(isVar).forEach(it => (local[group[it.id] ?? ''] ||= new Set).add(strip(it.name.replace(/^:+/, ''))));
  const scoped = (nm, g) => { const b = strip(nm.replace(/^:+/, '')); if (nm.startsWith(':') && g !== undefined) { let u = gUp[g]; while (u !== undefined && !local[u]?.has(b)) u = gUp[u]; g = u; } return [g ?? '', b]; };
  const ids = {}, used = new Set, N = (nm, g) => { const [s, b] = scoped(nm, g), k = s + '|' + b; if (!ids[k]) { let r = ident(b); if (used.has(r)) r = ident((s !== '' ? gName[s] || 'g' : 'x') + '_' + b); let q = r, i = 2; while (used.has(q)) q = r + '_' + i++; used.add(q); ids[k] = q; } return ids[k]; };
  Object.values(items).filter(i => isVar(i) && group[i.id] === undefined).forEach(i => N(i.name)); // outer names keep their plain spelling
  const lit = (s, g) => { const c = String(s).trim(); if (!c) return '0'; if (/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(c)) return String(+c); const k = /^([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)\s*(:?[\p{L}\\].*)$/iu.exec(c); if (k) return `${k[1]}*(${lit(k[2], g)})`; return strip(c).replace(/:?[\p{L}_][\p{L}\p{N}_]*/gu, (m, i, all) => m in FUNCS && /^\s*\(/.test(all.slice(i + m.length)) ? m : N(m, g)); };
  const M = { title: txt(root, 'title'), notes: txt(root, 'description'), vars: {}, tables: [], plots: [], lookup: {}, sim: {}, groups: {} }, no = new Set, inG = it => group[it.id] === undefined ? {} : { g: 'g' + group[it.id] };
  for (const id in gName) { const p = at(items[id]); M.groups['g' + id] = { title: strip(gName[id] || '') || 'Group', ...p, ...(gUp[id] !== undefined ? { up: 'g' + gUp[id] } : {}) }; }
  const outOf = p => { const o = port[p]; if (!o) return mk.num(0); return expr(o.it, o.i); };
  const inp = (it, i) => (inW[it.ports[i]] || []).map(outOf), busy = new Set;
  const fold = (l, f, id) => l.length ? l.reduce(f) : id;
  const callG = Object.fromEntries(Object.entries(gName).map(([id, n]) => [ident(n || 'x'), +id])), kidsG = Object.fromEntries(G.map(e => [+txt(e, 'id'), { i: ints(e, 'inVariables'), o: ints(e, 'outVariables') }]));
  // a group used as a function: substitute its inputs into the definition of its output
  const inline = (id, args, depth = 0) => { const q = kidsG[id], out = items[q.o[0]]; if (!out || depth > 8) throw Error('group'); const sub = {}; q.i.forEach((v, k) => { if (items[v]) sub[N(items[v].name, group[v])] = args[k] || mk.num(0); }); const def = {}; Object.values(items).filter(it => isVar(it) && group[it.id] === id).forEach(it => { const w = inp(it, 1); if (w.length) def[N(it.name, id)] = w.reduce(mk.add); }); const go = (a, k) => map(a, n => n.k !== 'v' ? null : sub[n.name] || (def[n.name] && k < 20 ? go(def[n.name], k + 1) : null)); return go(mk.vr(N(out.name, group[out.id])), 0); };
  const f2 = n => (a, b) => mk.fn(n, a, b);
  function expr(it) {
    const g = group[it.id];
    if (isVar(it)) return mk.vr(N(it.name, g));
    if (it.type === 'VarConstant' || it.type === 'Variable:constant') { const s = txt(it.e, 'init') || it.name; try { return parse(lit(s, g)); } catch { return mk.num(0); } }
    if (it.type === 'IntOp') { const v = items[+txt(it.e, 'intVar')]; return v ? mk.vr(N(v.name, group[v.id])) : mk.num(0); }
    if (busy.has(it.id)) { notes.push('A loop of operations without a variable was cut'); return mk.num(0); }
    busy.add(it.id); try {
      const a = inp(it, 1), b = inp(it, 2), A = a[0], B = b[0], op = { DataOp: 'data', UserFunction: 'userFunction' }[it.type] || it.type.replace(/^Operation:/, '');
      if (it.type === 'SwitchIcon') { const c = A || mk.num(0), cs = it.ports.slice(2).map((_, i) => inp(it, i + 2)[0] || mk.num(0)); return cs.reduceRight((acc, x, i) => acc ? mk.fn('if', mk.bin('<', c, mk.num(i + 1)), x, acc) : x, null) || mk.num(0); }
      const sum = l => fold(l, mk.add, mk.num(0)), prod = l => fold(l, mk.mul, mk.num(1)), all = [...a, ...b];
      switch (op) {
        case 'add': return sum(all); case 'subtract': return mk.sub(sum(a), sum(b)); case 'multiply': return prod(all); case 'divide': return b.length ? { k: 'b', op: '/', a: prod(a), b: prod(b) } : prod(a);
        case 'min': case 'max': return all.length > 1 ? all.reduce(f2(op)) : A || B || mk.num(op === 'min' ? 1e308 : -1e308);
        case 'and_': return fold(all, (x, y) => mk.bin('&&', x, y), mk.num(1)); case 'or_': return fold(all, (x, y) => mk.bin('||', x, y), mk.num(0));
        case 'lt': case 'le': case 'eq': return mk.bin({ lt: '<', le: '<=', eq: '==' }[op], A || mk.num(0), B || mk.num(0));
        case 'pow': return mk.pow(A || mk.num(0), B || mk.num(1)); case 'log': return B ? mk.fn('log', A || mk.num(0), B) : mk.fn('ln', A || mk.num(0));
        case 'time': return mk.vr('time'); case 'pi': return mk.vr('PI'); case 'euler': return mk.num(Math.E); case 'zero': return mk.num(0); case 'one': return mk.num(1); case 'inf': return mk.num(1.7976931348623157e308);
        case 'percent': return mk.mul(mk.num(100), A || mk.num(0)); case 'copy': return A || mk.num(0); case 'not_': return mk.fn('not', A || mk.num(0)); case 'Gamma': return mk.fn('gamma', A || mk.num(0)); case 'differentiate': return mk.fn('ddt', A || mk.num(0));
        case 'constant': return mk.num(+txt(it.e, 'init') || 0);
        case 'data': { const T = kids(kid(it.e, 'dataOpData'), 'pair').map(p => [+txt(p, 'first'), +txt(p, 'second')]).filter(p => p.every(Number.isFinite)).sort((p, q) => p[0] - q[0]); const n = 'data_' + it.id; M.lookup[n] = T; if (!T.length) no.add('data'); return mk.fn('lookup', mk.vr(n), A || mk.vr('time')); }
        case 'userFunction': try { const e = parse(txt(it.e, 'expression').replace(/:=|;.*$/g, ''), false, true); const sub = n => n.k === 'v' ? (n.name === 'x' ? A || mk.num(0) : n.name === 'y' ? B || mk.num(0) : mk.vr(N(n.name, g))) : n.k === 'b' ? { ...n, a: sub(n.a), b: sub(n.b) } : n.k === 'u' ? { ...n, a: sub(n.a) } : n.k === 'f' ? n.name in callG ? inline(callG[n.name], n.args.map(sub)) : n.name in FUNCS ? { ...n, args: n.args.map(sub) } : (() => { throw Error(n.name); })() : n; return sub(e); } catch { no.add('user function'); return mk.num(0); }
      }
      const axs = txt(it.e, 'axis'), lab = axs ? [{ k: 's', v: axs }] : [], arg = +txt(it.e, 'arg');
      if (it.type === 'Ravel') { const R = kid(it.e, 'ravelState'), outH = new Set(kids(kid(R, 'outputHandles'), 'string').map(x => un(x.t).trim())); let e = A || mk.num(0); for (const h of kid(R, 'handleStates')?.c || []) { const s = kid(h, 'second') || h, nm = txt(h, 'first') || txt(s, 'description'); if (!nm) continue; const L = v => ({ k: 's', v }), lo = txt(s, 'minLabel'), hi = txt(s, 'maxLabel'); if (txt(s, 'displayFilterCaliper') === 'true' && lo && hi) e = mk.fn('between', e, L(nm), L(lo), L(hi)); if (outH.has(nm)) continue; const red = { sum: 'sum', prod: 'product', av: 'mean', stddev: 'stdDev', min: 'infimum', max: 'supremum' }[txt(s, 'reductionOp')] || 'sum'; e = txt(s, 'collapsed') === 'true' ? mk.fn(red, e, L(nm)) : mk.fn('at', e, L(nm), L(txt(s, 'sliceLabel'))); } return e; }
      if (op === 'bulkLinearRegression') { no.add(op); return mk.fn('linearRegression', A || mk.num(0), ...(B ? [B] : []), ...lab); }
      if (TF.has(op)) return op === 'merge' || op === 'meld' ? mk.fn(op, ...all, ...(op === 'merge' ? lab : [])) : mk.fn(op, A || mk.num(0), ...(B ? [B] : []), ...(/^(running|difference|moment|histogram|slice)/.test(op) && Number.isFinite(arg) && !(op.startsWith('running') && arg < 1) ? [mk.num(arg)] : []), ...lab);
      if (op in FUNCS && FUNCS[op]) return mk.fn(op, A || mk.num(0));
      no.add(op.replace(/_$/, '')); return A || mk.num(0);
    } finally { busy.delete(it.id); }
  }
  // definitions
  const note = it => txt(it.e, 'detailedText'), seen = {};
  const intOf = {}; Object.values(items).filter(i => i.type === 'IntOp').forEach(i => intOf[+txt(i.e, 'intVar')] = i);
  for (const it of Object.values(items).filter(isVar)) {
    const g = group[it.id], n = N(it.name, g), p = at(it), K = it.type.slice(9), w = inp(it, 1), S = kid(it.e, 'slider'), op = intOf[it.id];
    const defines = op || w.length; if (seen[n] && !defines) continue; if (seen[n] === 2) continue; seen[n] = defines ? 2 : 1;
    const uu = txt(it.e, 'units'), v = M.vars[n] = { ...p, note: note(it), ...inG(it), ...(uu ? { units: uu } : {}) }, init = lit(txt(it.e, 'init'), g);
    if (op) { const d = inp(op, 1), i0 = inp(op, 2)[0]; Object.assign(v, { kind: 'stock', expr: d.length ? show(d.reduce(mk.add)) : '0', init: i0 ? show(i0) : init, ...at(op) }); v.note ||= note(op); }
    else if (w.length) Object.assign(v, { kind: 'flow', expr: show(w.reduce(mk.add)) });
    else if (kid(it.e, 'tensorData')?.t.trim()) try { Object.assign(v, { kind: 'param', init: '0', data: await unpack(kid(it.e, 'tensorData').t) }); } catch { no.add('tensor data for ' + n); Object.assign(v, { kind: 'param', init: '0' }); }
    else if (K === 'stock' || K === 'integral') Object.assign(v, { kind: 'stock', expr: '', init });
    else Object.assign(v, { kind: 'param', init, ...(S && +txt(S, 'max') > +txt(S, 'min') ? { min: +txt(S, 'min'), max: +txt(S, 'max'), step: +txt(S, 'step') } : {}) });
  }
  const CL = { asset: 'asset', liability: 'liability', equity: 'equity', noAssetClass: 'asset' };
  let gi = 1; for (const it of Object.values(items).filter(i => i.type === 'GodleyIcon')) {
    const g = group[it.id], D = kids(kid(it.e, 'data'), 'vector').concat(kids(kid(it.e, 'data'), 'data')); let R = D.map(r => r.c.map(c => un(c.t).trim()));
    if (!R.length) { const d = kid(it.e, 'data'); R = (d?.c || []).map(r => r.c.map(c => un(c.t).trim())); }
    if (!R.length) continue; const ac = kid(it.e, 'assetClasses')?.c.map(c => c.t.trim()) || [];
    const cell = s => s.replace(/^\s*([-+]?)\s*((?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)?\s*(.*)$/i, (_, a, c, n) => n ? a + (c || '') + N(n, g) : '');
    const cols = R[0].slice(1).map((c, j) => ({ name: c ? N(c, g) : '', cls: CL[ac[j + 1]] || 'asset' })), keep = cols.map((c, j) => c.name || R.slice(1).some(r => r[j + 1]) ? j : -1).filter(j => j >= 0);
    const plain = /^Godley(item|Icon)?\d*$/i.test(it.name) || !it.name;
    const rows = R.slice(1).map(r => { const init = /^\s*initial conditions/i.test(r[0]); return { label: strip(r[0] || ''), init, cells: keep.map(j => init ? (r[j + 1] ? lit(r[j + 1], g) : '') : cell(r[j + 1] || '')) }; });
    M.tables.push({ title: plain ? `Table ${gi}` : strip(it.name), ...at(it), ...inG(it), cols: keep.map(j => cols[j]), rows }); gi++;
    keep.forEach(j => { const c = cols[j]; if (M.vars[c.name]) { const v = M.vars[c.name]; if (v.kind === 'stock' && v.expr === '') { if (v.init === '0' || !v.init) delete v.init; if (v.units) (M.units ||= {})[c.name] = v.units; } } });
  }
  for (const n in M.vars) { const v = M.vars[n]; if (v.kind === 'stock' && v.expr === '' && M.tables.some(t => t.cols.some(c => c.name === n))) { if (!v.init) delete M.vars[n]; } }
  let pi = 1; for (const it of Object.values(items).filter(i => i.type === 'PlotWidget')) {
    const n = it.ports.length - 6, L = Math.round(n / 4), S = new Set, take = (lo, hi) => { const r = []; for (let i = lo; i < hi; i++) for (const e of inp(it, i)) { let nm = e.k === 'v' ? e.name : null; if (!nm) { nm = `plot_${pi}_${i}`; M.vars[nm] = { kind: 'flow', expr: show(e), ...at(it), x: at(it).x - 160 }; } r.push(nm); } return r; };
    const ys = take(6, 6 + 2 * L), xs = take(6 + 2 * L, 6 + 4 * L).filter(x => x !== 'time'); ys.forEach(s => S.add(s)); if (S.size) M.plots.push({ title: txt(it.e, 'title') || it.name || '', ...at(it), ...inG(it), series: [...S].slice(0, 6), ...(xs[0] ? { xvar: xs[0] } : {}) }); pi++;
  }
  const rk = kid(root, 'rungeKutta'), n = k => { const v = +txt(rk, k); return Number.isFinite(v) ? v : undefined; };
  M.sim = { ...(txt(rk, 'timeUnit') ? { timeUnit: txt(rk, 'timeUnit') } : {}), t0: n('t0') || 0, tmax: n('tmax') ?? (n('t0') || 0) + 100, dt: Math.min(n('stepMax') || .01, .1), method: txt(rk, 'implicit') === 'true' ? 'implicit' : 'adaptive' };
  const live = new Set([...Object.values(M.vars), ...M.tables, ...M.plots].map(o => o.g)); for (let ch = true; ch;) { ch = false; for (const k in M.groups) if (!live.has(k) && !Object.values(M.groups).some(g => g.up === k)) { delete M.groups[k]; ch = true; } }
  if (no.size) notes.push(`Not supported yet, so passed straight through: ${[...no].join(', ')}`);
  return { model: M, notes };
}

// ---- write .mky: each formula is unfolded into operation blocks ----
// desktop Minsky's cells hold only coefficient × name, so algebraic cells become named flows first
// and a cell with several terms is split over several rows, one per term, which keeps every row balanced
function plainCells(M) {
  const C = structuredClone(M), made = {}; let i = 1; const nameOf = (k, t) => { if (simple(k)) return k; if (!made[k]) { let n; do n = 'payment_' + i++; while (C.vars[n]); made[k] = n; C.vars[n] = { kind: 'flow', expr: k, x: (t.x || 0) - 180, y: (t.y || 0) + 40 * i }; } return made[k]; };
  for (const t of C.tables || []) t.rows = t.rows.flatMap(r => { if (r.init) return [r]; const P = r.cells.map(parseCell), K = [...new Set(P.flatMap(Object.keys))]; if (K.every(simple) && P.every(p => Object.keys(p).length < 2)) return [r]; return K.map(k => ({ ...r, cells: P.map(p => p[k] ? cellStr({ [nameOf(k, t)]: p[k] }) : '') })); }); return C;
}
export async function writeMky(M) { M = plainCells(M);
  let id = 0, cur = null; const mem = {}, packed = {}; for (const n in M.vars) if (BLOBS[M.vars[n].data]) packed[n] = await pack(BLOBS[M.vars[n].data]); const items = [], wires = [], out = {}, sys = build(M), inner = (k, v) => `<${k}>${esc(v)}</${k}>`;
  const item = (type, x, y, np, extra = '', name) => { const me = id++, G0 = cur && M.groups?.[cur]; if (G0) { (mem[cur] ||= []).push(me); x -= G0.x; y -= G0.y; } const p = Array.from({ length: np }, () => id++); items.push(`<Item>${inner('id', me)}${inner('type', type)}${name !== undefined ? inner('name', name) : ''}${inner('x', Math.round(x / ZOOM * 10) / 10)}${inner('y', Math.round(y / ZOOM * 10) / 10)}<ports>${p.map(q => `<int>${q}</int>`).join('')}</ports>${extra}</Item>`); return { me, p }; };
  const wire = (a, b) => wires.push([a, b]), nm = n => ':' + n, vt = d => d.kind === 'stock' ? (d.godley ? 'stock' : 'integral') : d.kind === 'param' ? 'parameter' : 'flow';
  const vitem = (n, x, y) => item('Variable:' + vt(sys.defs[n]), x, y, vt(sys.defs[n]) === 'flow' ? 2 : 1, inner('init', M.vars[n]?.kind === 'flow' ? '0' : String(M.vars[n]?.init ?? '0')) + ((M.vars[n]?.units ?? M.units?.[n]) ? inner('units', M.vars[n]?.units ?? M.units[n]) : '') + (packed[n] ? `<tensorData><![CDATA[${packed[n]}]]></tensorData>` : ''), nm(n));
  const OP = { '+': 'add', '-': 'subtract', '*': 'multiply', '/': 'divide', '^': 'pow', '<': 'lt', '<=': 'le', '==': 'eq', '&&': 'and_', '||': 'or_' };
  const emit = (a, x, y) => { // returns an output port
    const step = 80;
    if (a.k === 'n') return item('Variable:constant', x, y, 1, inner('init', a.v), String(a.v)).p[0];
    if (a.k === 'v') return a.name === 'time' ? item('Operation:time', x, y, 1).p[0] : a.name === 'PI' ? item('Operation:pi', x, y, 1).p[0] : a.name === 'INF' ? item('Operation:inf', x, y, 1).p[0] : vitem(a.name, x, y).p[0];
    if (a.k === 'u') { const o = item('Operation:subtract', x, y, 3); wire(emit(a.a, x - step, y + 12), o.p[2]); return o.p[0]; }
    if (a.k === 'b') { let { op, a: l, b: r } = a; if (op === '>' || op === '>=') { [l, r] = [r, l]; op = op === '>' ? '<' : '<='; } if (op === '!=') return emit(mk.fn('not', mk.bin('==', l, r)), x, y); const o = item('Operation:' + OP[op], x, y, 3); wire(emit(l, x - step, y - 14), o.p[1]); wire(emit(r, x - step, y + 14), o.p[2]); return o.p[0]; }
    if (a.name === 'if') { const o = item('SwitchIcon', x, y, 4); wire(emit(a.args[0], x - step, y + 28), o.p[1]); wire(emit(a.args[2], x - step, y + 10), o.p[2]); wire(emit(a.args[1], x - step, y - 10), o.p[3]); return o.p[0]; }
    if (a.name === 'lookup') { const T = M.lookup[a.args[0].name] || [], o = item('Operation:data', x, y, 2, `<dataOpData>${T.map(p => `<pair>${inner('first', p[0])}${inner('second', p[1])}</pair>`).join('')}</dataOpData>`, a.args[0].name); wire(emit(a.args[1], x - step, y), o.p[1]); return o.p[0]; }
    if (a.name === 'initially') return emit(a.args[0], x, y); if (a.name === 'at' || a.name === 'between' || a.name === 'rollup') throw Error(`${a.name}() has no equivalent in desktop Minsky. Save in this app’s own format instead`);
    if (['iota', 'rand', 'eye', 'zero', 'one'].includes(a.name)) return item('Variable:parameter', x, y, 1, inner('init', show(a)), ':' + a.name + '_' + id).p[0];
    if (TF.has(a.name)) { const L = a.args.find(q => q.k === 's'), R = a.args.filter(q => q.k !== 's'), num = /^(running|difference|moment|histogram|slice)/.test(a.name) ? R.splice(1, 1)[0] : null, many = a.name === 'merge' || a.name === 'meld', o = item('Operation:' + a.name, x, y, many || R.length > 1 || ['innerProduct', 'outerProduct', 'gather', 'covariance', 'correlation', 'linearRegression'].includes(a.name) ? 3 : 2, (L ? inner('axis', L.v) : '') + inner('arg', num ? num.k === 'u' ? -num.a.v : num.v : a.name.startsWith('running') ? -1 : 1)); R.forEach((q, i) => wire(emit(q, x - step, y + i * 22 - 14), o.p[many ? 1 : i + 1])); return o.p[0]; }
    if (a.name === 'round') return emit(mk.fn('floor', mk.add(a.args[0], mk.num(.5))), x, y); if (a.name === 'ceil') return emit(mk.neg(mk.fn('floor', mk.neg(a.args[0]))), x, y);
    if (a.name === 'sign') return emit(mk.sub(mk.bin('<', mk.num(0), a.args[0]), mk.bin('<', a.args[0], mk.num(0))), x, y);
    if (a.name === 'log' && !a.args[1]) return emit(mk.fn('ln', a.args[0]), x, y);
    const two = a.name === 'min' || a.name === 'max' || a.name === 'log', o = item('Operation:' + ({ not: 'not_', gamma: 'Gamma', ddt: 'differentiate' }[a.name] || a.name), x, y, two ? 3 : 2);
    a.args.forEach((q, i) => wire(emit(q, x - step, y + (i ? 14 : -14) * two), o.p[two ? (i && 2) || 1 : 1])); return o.p[0];
  };
  for (const n of sys.names) {
    const d = sys.defs[n], v = M.vars[n] || {}, x = v.x || 0, y = v.y || 0; cur = v.g && M.groups?.[v.g] ? v.g : null; if (cur && !d.godley) { const c = cur; cur = null; vitem(n, x, y); cur = c; } // a copy outside the group keeps the name shared
    if (d.kind === 'flow') { const o = vitem(n, x, y); wire(emit(d.a, x - 70, y), o.p[1]); }
    else if (d.kind === 'stock' && !d.godley) { const o = item('IntOp', x, y, 3, inner('intVar', id + 4)); vitem(n, x + 45, y); wire(emit(d.dA, x - 70, y), o.p[1]); }
    else if (!d.godley) vitem(n, x, y);
  }
  (M.tables || []).forEach(t => { cur = t.g && M.groups?.[t.g] ? t.g : null; item('GodleyIcon', t.x || 0, t.y || 0, 0, `<data>${[['Flows ↓ / Stock Variables →', ...t.cols.map(c => c.name && nm(c.name))], ...t.rows.map(r => [r.init ? 'Initial Conditions' : r.label, ...r.cells.map(c => r.init ? c : String(c || '').replace(/[\p{L}_][\p{L}\p{N}_]*/u, m => m))])].map(r => `<vector>${r.map(c => inner('string', c || '')).join('')}</vector>`).join('')}</data><assetClasses><AssetClass>noAssetClass</AssetClass>${t.cols.map(c => inner('AssetClass', c.cls)).join('')}</assetClasses>`, t.title); });
  cur = null; (M.plots || []).forEach(p => { cur = p.g && M.groups?.[p.g] ? p.g : null; const L = Math.max(1, p.series.length), o = item('PlotWidget', p.x || 0, p.y || 0, 6 + 4 * L, inner('title', p.title || '')); p.series.forEach((n, i) => { if (sys.defs[n]) wire(vitem(n, (p.x || 0) - 90, (p.y || 0) + i * 30).p[0], o.p[6 + i]); }); if (p.xvar && sys.defs[p.xvar]) wire(vitem(p.xvar, p.x || 0, (p.y || 0) + 200).p[0], o.p[6 + 2 * L]); });
  cur = null; const gs = Object.keys(M.groups || {}).filter(k => mem[k] || Object.values(M.groups).some(g => g.up === k)), gid = Object.fromEntries(gs.map(k => [k, id++])), groups = gs.map(k => { const g = M.groups[k], u = M.groups[g.up]; return `<Group>${inner('id', gid[k])}${inner('type', 'Group')}${inner('name', g.title)}${inner('x', (g.x - (u?.x || 0)) / ZOOM)}${inner('y', (g.y - (u?.y || 0)) / ZOOM)}<width>200</width><height>150</height><items>${[...(mem[k] || []), ...gs.filter(j => M.groups[j].up === k).map(j => gid[j])].map(i => `<int>${i}</int>`).join('')}</items></Group>`; }).join('');
  const s = M.sim || {};
  return `<?xml version="1.0" encoding="UTF-8"?>\n<Minsky xmlns="http://minsky.sf.net/minsky"><schemaVersion>3</schemaVersion><minskyVersion>3.34.2</minskyVersion>${inner('title', M.title || '')}${inner('description', M.notes || '')}<wires>${wires.map(([a, b]) => `<Wire>${inner('id', id++)}${inner('from', a)}${inner('to', b)}</Wire>`).join('')}</wires><items>${items.join('\n')}</items><groups>${groups}</groups><rungeKutta><stepMin>0</stepMin>${inner('stepMax', s.dt || .01)}<nSteps>1</nSteps><epsRel>0.0001</epsRel><epsAbs>0.00001</epsAbs><order>4</order>${inner('implicit', s.method === 'implicit')}<simulationDelay>0</simulationDelay>${s.timeUnit ? inner('timeUnit', s.timeUnit) : ''}${inner('tmax', s.tmax || 100)}${inner('t0', s.t0 || 0)}</rungeKutta><zoomFactor>1</zoomFactor></Minsky>\n`;
}

// ---- LaTeX and MATLAB ----
const GREEK = 'alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi pi rho sigma tau upsilon phi chi psi omega Gamma Delta Theta Lambda Xi Pi Sigma Phi Psi Omega'.split(' ');
const texN = n => { const [h, ...s] = n.split('_'); const g = w => GREEK.includes(w) ? '\\' + w : w.length > 1 ? `\\mathrm{${w}}` : w; return g(h) + (s.length ? `_{${s.map(g).join(',')}}` : ''); };
export function tex(a, up = 0) {
  if (a.k === 's') return `\\text{${a.v}}`; if (a.k === 'n') return String(+a.v.toPrecision(8)); if (a.k === 'v') return a.name === 'time' ? 't' : a.name === 'PI' ? '\\pi' : texN(a.name); if (a.k === 'u') return (up > 3 ? '\\left(' : '') + '-' + tex(a.a, 6) + (up > 3 ? '\\right)' : '');
  if (a.k === 'f') { const [x, y, z] = a.args; if (a.name === 'sqrt') return `\\sqrt{${tex(x)}}`; if (a.name === 'ddt') return `\\frac{d}{dt}\\left(${tex(x)}\\right)`; if (a.name === 'if') return `\\begin{cases}${tex(y)} & ${tex(x)}\\\\ ${tex(z)} & \\text{otherwise}\\end{cases}`; return `\\operatorname{${a.name}}\\left(${a.args.map(q => tex(q)).join(', ')}\\right)`; }
  if (a.op === '/') return `\\frac{${tex(a.a)}}{${tex(a.b)}}`; if (a.op === '^') return `{${tex(a.a, 8)}}^{${tex(a.b)}}`;
  const p = { '+': 4, '-': 4, '*': 5 }[a.op] || 3, s = tex(a.a, a.a.k === 'u' && p === 4 ? 0 : p) + ({ '*': '\\,', '<=': ' \\le ', '>=': ' \\ge ', '&&': ' \\wedge ', '||': ' \\vee ' }[a.op] || ` ${a.op} `) + tex(a.b, p + (a.op === '-' ? 1 : 0)); return p < up ? `\\left(${s}\\right)` : s;
}
export function writeTex(M) { const s = build(M); return '\\documentclass{article}\n\\usepackage{amsmath}\n\\begin{document}\n' + s.names.filter(n => s.defs[n].kind !== 'param').map(n => `\\[ ${s.defs[n].kind === 'stock' ? `\\frac{d ${texN(n)}}{dt}` : texN(n)} = ${tex(s.defs[n].kind === 'stock' ? s.defs[n].dA : s.defs[n].a)} \\]`).join('\n') + '\n\\end{document}\n'; }
export function writeMatlab(M) {
  const s = build(M); if (s.tensors) throw Error('MATLAB export covers single-valued variables only, and this model has tables of values'); const v = s.reset({}, M.sim?.t0 || 0), X = s.flows(M.sim?.t0 || 0, v), m = a => {
    if (a.k === 'n') return String(a.v); if (a.k === 'v') return a.name === 'time' ? 't' : a.name === 'PI' ? 'pi' : a.name; if (a.k === 'u') return `(-${m(a.a)})`; if (a.k === 'b') return `(${m(a.a)}${a.op === '!=' ? '~=' : a.op}${m(a.b)})`;
    const A = a.args.map(m); if (a.name === 'if') return `ifelse(${A})`; if (a.name === 'ln') return `log(${A})`; if (a.name === 'log') return A[1] ? `(log(${A[0]})/log(${A[1]}))` : `log(${A[0]})`; if (a.name === 'fact') return `gamma(${A}+1)`; if (a.name === 'frac') return `(${A}-floor(${A}))`; if (a.name === 'not') return `((${A})<=0.5)`;
    if (a.name === 'min' || a.name === 'max') return A.reduce((x, y) => `${a.name}(${x},${y})`); if (a.name === 'lookup') return `interp1(${a.args[0].name}(:,1),${a.args[0].name}(:,2),min(max(${A[1]},${a.args[0].name}(1,1)),${a.args[0].name}(end,1)))`; return `${a.name}(${A})`;
  };
  const bad = s.names.filter(n => !/^[A-Za-z]\w*$/.test(n)); if (bad.length) throw Error(`MATLAB needs plain letters. Rename: ${bad.join(', ')}`);
  return `% ${(M.title || 'Model').replace(/\n/g, ' ')}\n[t,y] = ode45(@rhs, [${M.sim.t0} ${M.sim.tmax}], [${[...v].join('; ')}]);\nplot(t,y); legend(${s.stocks.map(n => `'${n.replace(/_/g, '\\_')}'`)});\n\nfunction dy = rhs(t,y)\n${s.names.filter(n => s.defs[n].kind === 'param').map(n => `  ${n} = ${X[s.ix[n]]};`).join('\n')}\n${Object.entries(M.lookup || {}).map(([n, T]) => `  ${n} = [${T.map(p => p.join(' ')).join('; ')}];`).join('\n')}\n${s.stocks.map((n, i) => `  ${n} = y(${i + 1});`).join('\n')}\n${s.order.map(n => `  ${n} = ${m(s.defs[n].a2)};`).join('\n')}\n  dy = [${s.stocks.map(n => m(s.defs[n].d2)).join('; ')}];\nend\n\nfunction r = ifelse(c,a,b)\n  if c>0.5, r=a; else, r=b; end\nend\n`;
}

export function writePython(M) {
  const s = build(M); if (s.tensors) throw Error('Python export covers single-valued variables only, and this model has tables of values'); const v = s.reset({}, M.sim?.t0 || 0), X = s.flows(M.sim?.t0 || 0, v), q = n => /^(and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield|None|True|False|t|y|np)$/.test(n) ? n + '_' : n, F = { ln: 'np.log', asin: 'np.arcsin', acos: 'np.arccos', atan: 'np.arctan', gamma: 'gamma', round: 'np.round' };
  const m = a => { if (a.k === 'n') return `${a.v}`; if (a.k === 'v') return a.name === 'time' ? 't' : a.name === 'PI' ? 'np.pi' : a.name === 'INF' ? 'np.inf' : q(a.name); if (a.k === 'u') return `(-${m(a.a)})`; if (a.k === 'b') return a.op === '&&' || a.op === '||' ? `float(${m(a.a)} > 0.5 ${a.op === '&&' ? 'and' : 'or'} ${m(a.b)} > 0.5)` : /[<>=!]/.test(a.op) ? `float(${m(a.a)} ${a.op} ${m(a.b)})` : `(${m(a.a)} ${a.op === '^' ? '**' : a.op} ${m(a.b)})`;
    const A = a.args; if (a.name === 'lookup') return `np.interp(${m(A[1])}, *${A[0].name})`; const B = A.map(m); if (a.name === 'if') return `(${B[1]} if ${B[0]} > 0.5 else ${B[2]})`; if (a.name === 'initially') return B[0]; if (a.name === 'log') return B[1] ? `(np.log(${B[0]}) / np.log(${B[1]}))` : `np.log(${B[0]})`; if (a.name === 'fact') return `gamma(${B[0]} + 1)`; if (a.name === 'frac') return `(${B[0]} % 1)`; if (a.name === 'not') return `float(${B[0]} <= 0.5)`; if (a.name === 'min' || a.name === 'max') return `${a.name}(${B.join(', ')})`; if (['noise', 'noise01', 'delayed'].includes(a.name)) throw Error(`${a.name}() can’t be exported to Python yet`); return `${F[a.name] || 'np.' + a.name}(${B.join(', ')})`; };
  const par = s.names.filter(n => s.defs[n].kind === 'param'), all = [...s.stocks, ...s.order];
  return `# ${(M.title || 'Model').replace(/\n/g, ' ')}\nimport numpy as np\nfrom math import gamma\nfrom scipy.integrate import solve_ivp\nimport matplotlib.pyplot as plt\n\n${par.map(n => `${q(n)} = ${X[s.ix[n]]}${M.vars[n]?.note ? '  # ' + M.vars[n].note.replace(/\n/g, ' ') : ''}`).join('\n')}\n${Object.entries(M.lookup || {}).map(([n, T]) => `${n} = (${JSON.stringify(T.map(p => p[0]))}, ${JSON.stringify(T.map(p => p[1]))})`).join('\n')}\n\ndef flows(t, y):\n    ${s.stocks.map(q).join(', ')}${s.stocks.length === 1 ? ',' : ''} = y\n${s.order.map(n => `    ${q(n)} = ${m(s.defs[n].a2)}`).join('\n')}\n    return dict(${all.map(n => `${q(n)}=${q(n)}`).join(', ')})\n\ndef rates(t, y):\n    globals().update({})\n    f = flows(t, y)\n    ${all.map(n => `${q(n)} = f["${q(n)}"]`).join('; ')}\n    return [${s.stocks.map(n => m(s.defs[n].d2)).join(', ')}]\n\nstart = [${[...v].join(', ')}]\nrun = solve_ivp(rates, (${M.sim.t0}, ${M.sim.tmax}), start, method="LSODA", rtol=1e-8, atol=1e-10, dense_output=True)\nt = np.linspace(${M.sim.t0}, ${M.sim.tmax}, 501)\nresults = [flows(a, run.sol(a)) for a in t]\nif __name__ == "__main__":\n    for name in ${JSON.stringify((M.plots?.[0]?.series || s.stocks).slice(0, 6).filter(n => all.includes(n)).map(q))}:\n        plt.plot(t, [r[name] for r in results], label=name)\n    plt.legend(); plt.xlabel("time"); plt.show()\n`.replace('    globals().update({})\n', '');
}
