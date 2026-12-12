import { supabase } from './supabase';

const writes = new Map();
const syncs = new Map();
let database;
let legacyImport;

function openDatabase() {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('sable-projects', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('works', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      database = undefined;
      reject(request.error);
    };
  });
  return database;
}

async function access(mode, operation) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('works', mode);
    const request = operation(tx.objectStore('works'));
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error || request.error || new Error('Project storage is unavailable.'));
  });
}

function importLegacyWorks() {
  legacyImport ??= (async () => {
    const raw = localStorage.getItem('sable_works');
    if (!raw) return;
    const legacy = JSON.parse(raw);
    if (!Array.isArray(legacy) || legacy.some((work) => !work?.html)) return;

    for (const [index, work] of legacy.entries()) {
      const id = `local-${work.savedAt || 0}-${index}`;
      await access('readwrite', (store) => {
        const request = store.get(id);
        request.onsuccess = () => {
          if (!request.result) store.add({ ...work, id, owner: null });
        };
        return request;
      });
    }
    if (localStorage.getItem('sable_works') === raw) localStorage.removeItem('sable_works');
  })().catch((error) => {
    legacyImport = undefined;
    throw error;
  });
  return legacyImport;
}

function cloudWork(row) {
  return {
    id: row.id,
    owner: row.user_id,
    title: row.title,
    html: row.html,
    savedAt: row.workspace?.updatedAt || Date.parse(row.created_at),
    workspace: row.workspace,
  };
}

function selectCloudWorks(owner) {
  return supabase.from('works').select('*').eq('user_id', owner);
}

function newest(local, cloud) {
  if (!local) return cloud;
  if (!cloud?.workspace) return local;
  return cloud.savedAt > local.savedAt ? cloud : local;
}

export async function loadWorks(owner) {
  await importLegacyWorks();
  await Promise.allSettled(writes.values());
  const local = (await access('readonly', (store) => store.getAll())).filter((work) => work.owner === null || work.owner === owner);
  if (!owner || !supabase) return local.sort((a, b) => b.savedAt - a.savedAt);

  const { data, error } = await selectCloudWorks(owner);
  if (error && !local.length) throw new Error(error.message);
  const works = new Map(local.map((work) => [work.id, work]));
  for (const row of data || []) {
    const cloud = cloudWork(row);
    works.set(cloud.id, newest(works.get(cloud.id), cloud));
  }
  return [...works.values()].sort((a, b) => b.savedAt - a.savedAt);
}

export async function loadWork(owner, id, { preferLocal = false } = {}) {
  await importLegacyWorks();
  await writes.get(id)?.catch(() => {});
  const record = await access('readonly', (store) => store.get(id));
  const local = record && (record.owner === null || record.owner === owner) ? record : null;
  if (local?.owner === null || !owner || !supabase || (preferLocal && local)) return local;
  const { data, error } = await selectCloudWorks(owner).eq('id', id).maybeSingle();
  if (error && !local) throw new Error(error.message);
  return newest(local, data ? cloudWork(data) : null);
}

function enqueue(queue, id, action) {
  const next = (queue.get(id) || Promise.resolve()).catch(() => {}).then(action);
  queue.set(id, next);
  const clear = () => {
    if (queue.get(id) === next) queue.delete(id);
  };
  next.then(clear, clear);
  return next;
}

export function saveWorkLocally(work) {
  return enqueue(writes, work.id, () => access('readwrite', (store) => store.put(work)));
}

export function syncWork(work) {
  if (!work.owner || !supabase) return Promise.resolve(false);
  return enqueue(syncs, work.id, async () => {
    const row = { id: work.id, user_id: work.owner, title: work.title, html: work.html };
    const { error } = await supabase.from('works').upsert({ ...row, workspace: work.workspace });
    if (error?.code === 'PGRST204' || error?.code === '42703') {
      const fallback = await supabase.from('works').upsert(row);
      if (fallback.error) throw new Error(fallback.error.message);
      return false;
    }
    if (error) throw new Error(error.message);
    return true;
  });
}

export async function deleteWork(work) {
  await writes.get(work.id)?.catch(() => {});
  await syncs.get(work.id)?.catch(() => {});
  if (work.owner && supabase) {
    const { error } = await supabase.from('works').delete().eq('id', work.id).eq('user_id', work.owner);
    if (error) throw new Error(error.message);
  }
  await access('readwrite', (store) => store.delete(work.id));
  localStorage.removeItem(`sable.workspace.canvas.${work.id}`);
}
