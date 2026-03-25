/**
 * db.js — IndexedDB storage layer
 *
 * Handles all persistence for notes and user preferences.
 * Uses a single database ("folio-notes") with two object stores:
 *   - notes: keyed by id, indexed by updatedAt
 *   - prefs: key/value store for user settings
 */

const DB_NAME    = 'writer-th';
const DB_VERSION = 1;

let _db = null;

/**
 * Open (or upgrade) the IndexedDB database.
 * @returns {Promise<IDBDatabase>}
 */
export function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('notes')) {
        const store = db.createObjectStore('notes', { keyPath: 'id' });
        store.createIndex('updatedAt', 'updatedAt');
      }
      if (!db.objectStoreNames.contains('prefs')) {
        db.createObjectStore('prefs', { keyPath: 'key' });
      }
    };

    req.onsuccess = (e) => {
      _db = e.target.result;
      resolve(_db);
    };

    req.onerror = () => reject(req.error);
  });
}

/** @returns {IDBObjectStore} */
function store(name, mode = 'readonly') {
  return _db.transaction(name, mode).objectStore(name);
}

/* ── Notes ── */

/** Retrieve all notes from the store. */
export function getAllNotes() {
  return new Promise((resolve, reject) => {
    const req = store('notes').getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror  = () => reject(req.error);
  });
}

/** Insert or update a note. */
export function putNote(note) {
  return new Promise((resolve, reject) => {
    const req = store('notes', 'readwrite').put(note);
    req.onsuccess = () => resolve();
    req.onerror   = () => reject(req.error);
  });
}

/** Delete a note by id. */
export function deleteNote(id) {
  return new Promise((resolve, reject) => {
    const req = store('notes', 'readwrite').delete(id);
    req.onsuccess = () => resolve();
    req.onerror   = () => reject(req.error);
  });
}

/* ── Preferences ── */

/** Get a preference value by key. Returns null if not found. */
export function getPref(key) {
  return new Promise((resolve) => {
    const req = store('prefs').get(key);
    req.onsuccess = () => resolve(req.result?.value ?? null);
    req.onerror   = () => resolve(null);
  });
}

/** Set a preference value. */
export function setPref(key, value) {
  return new Promise((resolve) => {
    store('prefs', 'readwrite').put({ key, value });
    resolve();
  });
}
