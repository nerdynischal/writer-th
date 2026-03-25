/**
 * ui.js — DOM rendering & UI state
 *
 * Handles rendering the sidebar note list, stats bar,
 * save indicator, toast notifications, and empty state.
 */

import { filteredNotes, activeId, escHtml, formatDate } from './notes.js';

/* ── DOM references ── */
const notesList    = document.getElementById('notesList');
const noteCount    = document.getElementById('noteCount');
const wordCountEl  = document.getElementById('wordCount');
const charCountEl  = document.getElementById('charCount');
const readTimeEl   = document.getElementById('readTime');
const saveDot      = document.getElementById('saveDot');
const saveStatusEl = document.getElementById('saveStatus');
const editor       = document.getElementById('editor');
const emptyState   = document.getElementById('empty-state');
const topbar       = document.getElementById('topbar');
const bottombar    = document.getElementById('bottombar');
const toastEl      = document.getElementById('toast');

/* ── Sidebar ── */

/**
 * Re-render the notes list in the sidebar.
 * @param {function} onSelect  — called with note id when a note is clicked
 * @param {function} onContext — called with (x, y, id) on right-click
 */
export function renderSidebar(onSelect, onContext) {
  const filtered = filteredNotes();
  const total    = (await_notes_length()) ;

  noteCount.textContent = `${total} note${total !== 1 ? 's' : ''}`;

  if (filtered.length === 0) {
    const msg = document.querySelector('.search-input')?.value ? 'No results' : 'No notes yet';
    notesList.innerHTML = `<div class="no-notes">${msg}</div>`;
    return;
  }

  notesList.innerHTML = filtered.map((n) => {
    const preview = n.body.replace(/\n/g, ' ').trim().slice(0, 60) || '—';
    return `
      <div class="note-item ${n.id === activeId ? 'active' : ''}"
           data-id="${n.id}"
           title="${escHtml(n.title || 'Untitled')}">
        <div class="note-title">${escHtml(n.title || 'Untitled')}</div>
        <div class="note-preview">${escHtml(preview)}</div>
        <div class="note-date">${formatDate(n.updatedAt)}</div>
      </div>
    `;
  }).join('');

  notesList.querySelectorAll('.note-item').forEach((el) => {
    el.addEventListener('click', () => onSelect(el.dataset.id));
    el.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      onContext(e.pageX, e.pageY, el.dataset.id);
    });
  });
}

/** Workaround: return current notes length via import side-effect. */
function await_notes_length() {
  const { notes } = window.__writerState ?? {};
  return notes?.length ?? 0;
}

/* ── Stats ── */

/** Update word count, char count, and reading time from editor content. */
export function updateStats() {
  const text  = editor.value;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const chars = text.length;
  const mins  = Math.ceil(words / 200) || 0;
  wordCountEl.textContent = `${words} word${words !== 1 ? 's' : ''}`;
  charCountEl.textContent = `${chars} char${chars !== 1 ? 's' : ''}`;
  readTimeEl.textContent  = `${mins} min read`;
}

/* ── Save indicator ── */

/** @param {'saving'|'saved'} status */
export function setSaveStatus(status) {
  saveDot.className          = `save-dot ${status}`;
  saveStatusEl.textContent   = status === 'saving' ? 'saving…' : 'saved';
}

/* ── Empty state ── */

/** Show the empty state and hide the editor. */
export function showEmpty() {
  editor.style.display = 'none';
  emptyState.classList.add('show');
}

/** Hide the empty state and show the editor. */
export function hideEmpty() {
  editor.style.display = 'block';
  emptyState.classList.remove('show');
}

/* ── Toast ── */

let toastTimer;

/** Show a short-lived toast notification. */
export function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2000);
}

/* ── Topbar / Bottombar reveal ── */

let uiTimer;

/** Flash the top and bottom bars into view, then auto-hide. */
export function revealUI() {
  topbar.classList.add('visible');
  bottombar.classList.add('visible');
  clearTimeout(uiTimer);
  uiTimer = setTimeout(() => {
    if (document.activeElement !== editor) {
      topbar.classList.remove('visible');
      bottombar.classList.remove('visible');
    }
  }, 2500);
}
