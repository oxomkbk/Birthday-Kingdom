// Local-only persistence (IndexedDB). Photos, voice messages, music, wishes and cards never leave the device.
const DB = 'birthday-kingdom';
const STORES = ['photos', 'media', 'wishes', 'cards', 'kv'];

let dbp = null;
function db() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB, 2);
    r.onupgradeneeded = () => { for (const s of STORES) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode);
    const s = t.objectStore(store);
    const out = fn(s);
    t.oncomplete = () => res(out && 'result' in out ? out.result : out);
    t.onerror = () => rej(t.error);
  });
}

export const Storage = {
  async all(store) { try { return (await tx(store, 'readonly', s => s.getAll())) || []; } catch { return []; } },
  async put(store, obj) { try { await tx(store, 'readwrite', s => s.put(obj)); } catch (e) { console.warn('storage', e); } },
  async del(store, id) { try { await tx(store, 'readwrite', s => s.delete(id)); } catch { /* ignore */ } },
  async get(store, id) { try { return await tx(store, 'readonly', s => s.get(id)); } catch { return null; } },
  uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); },
};

// small synchronous progress store
const PKEY = 'bk-progress-v1';
export const Progress = {
  data: (() => { try { return JSON.parse(localStorage.getItem(PKEY)) || {}; } catch { return {}; } })(),
  get(k, d) { return this.data[k] ?? d; },
  set(k, v) { this.data[k] = v; localStorage.setItem(PKEY, JSON.stringify(this.data)); },
  reset() { this.data = {}; localStorage.removeItem(PKEY); },
};
