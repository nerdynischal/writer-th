/**
 * notes.js — Note state & business logic
 *
 * Manages the in-memory notes array and exposes helpers
 * for creating, selecting, and filtering notes.
 */

import { putNote, deleteNote as dbDeleteNote } from './db.js';

/** @type {Array<{id:string, title:string, body:string, createdAt:number, updatedAt:number}>} */
export let notes = [];

/** Currently active note id. */
export let activeId = null;

/** Active search query string. */
export let searchQuery = '';

/* ── Helpers ── */

/** Generate a short unique id. */
export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/** Return the currently active note object, or null. */
export function getActive() {
  return notes.find((n) => n.id === activeId) ?? null;
}

/**
 * Return notes filtered by the current search query,
 * sorted by most recently updated first.
 */
export function filteredNotes() {
  const sorted = [...notes].sort((a, b) => b.updatedAt - a.updatedAt);
  if (!searchQuery) return sorted;
  const q = searchQuery.toLowerCase();
  return sorted.filter(
    (n) => n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q)
  );
}

/* ── Mutations ── */

/** Set the active note id. */
export function setActiveId(id) { activeId = id; }

/** Set the search query string. */
export function setSearchQuery(q) { searchQuery = q; }

/** Replace the full notes array (used during init). */
export function setNotes(arr) { notes = arr; }

/**
 * Create a new blank note, persist it, and return it.
 * @returns {Promise<Object>} the new note
 */
export async function createNote() {
  const note = {
    id:        uid(),
    title:     '',
    body:      '',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  notes.unshift(note);
  await putNote(note);
  return note;
}

/**
 * Persist the current content of the active note.
 * @param {string} title
 * @param {string} body
 */
export async function saveActiveNote(title, body) {
  const note = getActive();
  if (!note) return;
  note.title     = title;
  note.body      = body;
  note.updatedAt = Date.now();
  await putNote(note);
}

/**
 * Delete a note by id and remove it from memory.
 * @param {string} id
 * @returns {Promise<boolean>} true if the deleted note was active
 */
export async function removeNote(id) {
  const wasActive = activeId === id;
  notes = notes.filter((n) => n.id !== id);
  await dbDeleteNote(id);
  if (wasActive) activeId = null;
  return wasActive;
}

/* ── Formatting ── */

/**
 * Format a timestamp into a human-readable relative date string.
 * @param {number} ts — Unix timestamp in ms
 * @returns {string}
 */
export function formatDate(ts) {
  const diff = Date.now() - ts;
  if (diff < 60_000)    return 'just now';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
  if (diff < 604_800_000) return `${Math.floor(diff / 86_400_000)}d ago`;
  return new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/** Escape a string for safe HTML insertion. */
export function escHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
