// SPDX-License-Identifier: GPL-3.0-or-later
// Recent models. They are kept in this artifact's own database, privately for each person. Where that isn't available, in this browser.
const LS = 'minsky-web-recent-v1', PART = 180000, MOST = 60, DB = 100 * 1048576; // text per document, parts per model, room in the artifact
export const R = { list: [], where: 'wait', err: '', on: new Set };
const tell = () => R.on.forEach(f => { try { f(); } catch (e) { console.warn(e); } });
export const hash = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return (b >>> 0).toString(36) + (a >>> 0).toString(36); };
export const newId = () => 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pack = async t => { if (typeof CompressionStream === 'undefined') return ['t', t]; const b = new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return ['g', btoa(s)]; };
const unpack = async (z, t) => { if (z !== 'g') return t; const s = atob(t), b = Uint8Array.from(s, c => c.charCodeAt(0)); return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); };
// places to keep them, each with the same calls. In the browser: its database, or the small text store when that is shut off
const text = { name: 'browser', list: async () => JSON.parse(localStorage.getItem(LS) || '[]'), meta: async (m, all) => localStorage.setItem(LS, JSON.stringify(all)), put: async (k, d) => localStorage.setItem(LS + ':' + k, d), get: async k => localStorage.getItem(LS + ':' + k), del: async k => localStorage.removeItem(LS + ':' + k), drop: async (id, all) => localStorage.setItem(LS, JSON.stringify(all)), wipe: async () => localStorage.removeItem(LS) };
const openIdb = () => new Promise((ok, no) => { const q = indexedDB.open('minsky-web', 1); q.onupgradeneeded = () => { q.result.createObjectStore('meta', { keyPath: 'id' }); q.result.createObjectStore('body'); }; q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); q.onblocked = () => no(Error('blocked')); });
const idbBox = async () => { const db = await openIdb(), run = (st, rw, f) => new Promise((ok, no) => { const t = db.transaction(st, rw ? 'readwrite' : 'readonly'), q = f(t.objectStore(st)); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error || q.error); }); const B = { name: 'browser', list: () => run('meta', 0, s => s.getAll()), meta: m => run('meta', 1, s => s.put(m)), put: (k, d) => run('body', 1, s => s.put(d, k)), get: k => run('body', 0, s => s.get(k)), del: k => run('body', 1, s => s.delete(k)), drop: id => run('meta', 1, s => s.delete(id)), wipe: () => run('meta', 1, s => s.clear()) };
  for (const m of await text.list().catch(() => [])) { for (const k of parts(m)) { await B.put(k, await text.get(k)); } await B.meta(m); for (const k of parts(m)) await text.del(k); } await text.wipe().catch(() => { }); return B; };
let browser = text;
const artifact = (db, uid) => { const M = db.collection('data/users/' + uid), B = db.collection('data/users/' + uid + '/lists/bodies'); return { name: 'artifact', list: async () => (await M.get()).docs.map(d => ({ ...d.data(), id: d.id })).filter(m => m.kind), meta: m => { const { id, ...r } = m; return M.doc(id).set(r); }, put: (k, d) => B.doc(k).set({ d }), get: async k => (await B.doc(k).get()).data()?.d, del: k => B.doc(k).delete(), drop: id => M.doc(id).delete() }; };
let box = null, chain = Promise.resolve(); const wait = new Map; const queue = f => chain = chain.then(f).catch(e => { console.warn(e); });
const sort = () => R.list.sort((a, b) => b.at - a.at), once = async f => { try { return await f(); } catch (e) { if (e?.code !== 'unavailable') throw e; await new Promise(r => setTimeout(r, 700 + Math.random() * 800)); return f(); } };
const why = e => e?.code === 'quota_exceeded' || e?.name === 'QuotaExceededError' ? 'Storage is full, so new changes aren’t being saved. Delete some models you no longer need.' : e?.message === 'big' ? 'This model is too large to keep here. Save it as a file instead.' : 'The last change couldn’t be saved here.';
const parts = m => Array.from({ length: m.n || 0 }, (_, i) => `${m.id}_${m.ver}_${i}`);
async function write(id, job) {
  const old = R.list.find(m => m.id === id), text = JSON.stringify(job.data()), h = hash(text); if (old && old.hash === h && !job.touch) return; const meta = { ...old, ...job.meta(), id, at: Date.now(), made: old?.made || Date.now() }; if (old?.from) meta.from = old.from;
  try {
    if (!old || old.hash !== h) { const [z, t] = await pack(text), n = Math.ceil(t.length / PART); if (n > MOST) throw Error('big'); Object.assign(meta, { z, n, ver: Date.now().toString(36), size: t.length, hash: h }); const P = parts(meta); try { for (let i = 0; i < n; i++) await once(() => box.put(P[i], t.slice(i * PART, (i + 1) * PART))); await once(() => box.meta(meta, [meta, ...R.list.filter(m => m.id !== id)])); } catch (e) { for (const k of P) box.del(k)?.catch?.(() => { }); throw e; } if (old) for (const k of parts(old)) await box.del(k).catch(() => { }); }
    else await once(() => box.meta(meta, [meta, ...R.list.filter(m => m.id !== id)]));
    R.list = [meta, ...R.list.filter(m => m.id !== id)]; sort(); R.err = '';
  } catch (e) { R.err = why(e); if (box.name === 'artifact' && ['invalid_argument', 'revoked', 'not_granted', 'capability_disabled', 'capability_removed'].includes(e?.code)) { await use(browser); wait.set(id, job); go(id, 0); } }
  tell();
}
const go = (id, ms) => { const j = wait.get(id); if (!j) return; clearTimeout(j.t); j.t = setTimeout(() => flush(id), ms); };
const flush = id => { const j = wait.get(id); if (!j || !box) return; clearTimeout(j.t); wait.delete(id); queue(() => write(id, j)); };
// remember a model: data() gives what to store, meta() what the list shows. A burst of edits becomes one write.
export function remember(id, data, meta, touch) { const j = wait.get(id); if (j) clearTimeout(j.t); wait.set(id, { data, meta, touch: touch || j?.touch }); go(id, touch ? 200 : 1800); }
export const same = (kind, h) => R.list.find(m => m.kind === kind && m.hash === h)?.id;
export async function openRecent(id) { flush(id); await chain; const m = R.list.find(x => x.id === id); if (!m) throw Error('it is no longer saved'); let t = ''; for (const k of parts(m)) { const d = await once(() => box.get(k)); if (typeof d !== 'string') throw Error('part of it is missing'); t += d; } return { meta: m, data: JSON.parse(await unpack(m.z, t)) }; }
export function forget(id) { const j = wait.get(id); if (j) { clearTimeout(j.t); wait.delete(id); } return queue(async () => { const m = R.list.find(x => x.id === id); if (!m) return; const rest = R.list.filter(x => x.id !== id); try { await once(() => box.drop(id, rest)); R.list = rest; R.err = ''; for (const k of parts(m)) await box.del(k).catch(() => { }); } catch { R.err = 'That model couldn’t be deleted. Try again.'; } tell(); }); }
export const room = () => ({ used: R.list.reduce((a, m) => a + (m.size || 0), 0), of: R.where === 'artifact' ? DB : 5 * 1048576 });
async function use(b) { let L; try { L = await b.list(); } catch (e) { if (b === browser) { box = null; R.where = 'none'; tell(); return; } throw e; } box = b; R.where = b.name; R.list = L.filter(m => m && m.id && m.kind); sort(); tell(); for (const id of wait.keys()) flush(id); }
async function start() {
  try { browser = await idbBox(); } catch { }
  const lim = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r('late'), ms))]), find = (async () => { if (!window.claude?.use) return null; const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]), uid = db && user ? await user.id() : null; return uid ? artifact(db, uid) : null; })().catch(() => null);
  // models kept in the browser while the artifact's storage was away move across once it answers
  const move = async a => { const was = box === browser ? [...R.list] : (await browser.list().catch(() => [])); await chain; await use(a); for (const m of was) { if (R.list.some(x => x.id === m.id && x.at >= m.at)) { for (const k of parts(m)) await browser.del(k); continue; } try { const P = parts(m); for (const k of P) await once(async () => a.put(k, await browser.get(k))); await once(() => a.meta(m)); R.list = [m, ...R.list.filter(x => x.id !== m.id)]; for (const k of P) await browser.del(k); } catch (e) { R.err = why(e); return tell(); } } if (was.length) { await browser.wipe(); sort(); tell(); } };
  const a = await lim(find, 6000); if (a && a !== 'late') { try { return await move(a); } catch (e) { console.warn(e); } } await use(browser); if (a === 'late') find.then(x => x && move(x)).catch(() => { });
}
addEventListener('visibilitychange', () => { if (document.hidden) for (const id of [...wait.keys()]) flush(id); }); addEventListener('pagehide', () => { for (const id of [...wait.keys()]) flush(id); });
start();
