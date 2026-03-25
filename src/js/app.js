/**
 * app.js — Main application entry point
 *
 * Wires together the DB, note state, and UI modules.
 * Handles all event listeners, keyboard shortcuts, and app lifecycle.
 */

import { openDB, getPref, setPref } from './db.js';
import {
  notes, setNotes, setActiveId, setSearchQuery,
  activeId, createNote as newNote, saveActiveNote,
  removeNote, getActive, filteredNotes,
} from './notes.js';
import { renderSidebar, updateStats, setSaveStatus, showEmpty, hideEmpty, showToast, revealUI } from './ui.js';

/* ── DOM references ── */
const editor         = document.getElementById('editor');
const noteTitleInput = document.getElementById('note-title-input');
const searchInput    = document.getElementById('searchInput');
const sidebar        = document.getElementById('sidebar');
const overlay        = document.getElementById('overlay');
const ctxMenu        = document.getElementById('ctxMenu');

/* ── Local state ── */
let isSidebarOpen = true;
let ctxTargetId   = null;
let autoSaveTimer = null;

/* ── Expose notes to ui.js via window bridge ── */
window.__writerState = { get notes() { return notes; } };

/* ─────────────────────────────────────────────
   Sidebar
   ───────────────────────────────────────────── */

function openSidebar() {
  isSidebarOpen = true;
  sidebar.classList.add('open');
  if (window.innerWidth < 900) {
    overlay.classList.add('show');
    requestAnimationFrame(() => overlay.classList.add('visible'));
  }
}

function closeSidebar() {
  isSidebarOpen = false;
  sidebar.classList.remove('open');
  overlay.classList.remove('visible');
  setTimeout(() => overlay.classList.remove('show'), 300);
}

function toggleSidebar() {
  if (window.innerWidth >= 900) {
    if (isSidebarOpen) { sidebar.classList.add('closed'); isSidebarOpen = false; }
    else               { sidebar.classList.remove('closed'); isSidebarOpen = true; }
  } else {
    isSidebarOpen ? closeSidebar() : openSidebar();
  }
}

/* ─────────────────────────────────────────────
   Note selection
   ───────────────────────────────────────────── */

function selectNote(id) {
  if (activeId === id) return;
  setActiveId(id);
  const note = getActive();
  if (!note) return;

  hideEmpty();
  editor.value        = note.body;
  noteTitleInput.value = note.title;
  updateStats();
  refresh();

  if (window.innerWidth < 900) closeSidebar();
  setTimeout(() => editor.focus(), 50);
}

/* ─────────────────────────────────────────────
   Create / delete notes
   ───────────────────────────────────────────── */

async function handleCreateNote() {
  const note = await newNote();
  refresh();
  selectNote(note.id);
  noteTitleInput.focus();
  noteTitleInput.select();
}

async function handleDeleteNote(id) {
  const wasActive = await removeNote(id);
  if (wasActive) {
    editor.value        = '';
    noteTitleInput.value = '';
    updateStats();
  }
  refresh();
  if (!getActive()) showEmpty();
  showToast('Note deleted');
}

/* ─────────────────────────────────────────────
   Auto-save
   ───────────────────────────────────────────── */

function scheduleSave() {
  setSaveStatus('saving');
  clearTimeout(autoSaveTimer);
  autoSaveTimer = setTimeout(async () => {
    await saveActiveNote(noteTitleInput.value, editor.value);
    refresh();
    setSaveStatus('saved');
  }, 800);
}

/* ─────────────────────────────────────────────
   Render
   ───────────────────────────────────────────── */

function refresh() {
  renderSidebar(selectNote, showCtxMenu);
}

/* ─────────────────────────────────────────────
   Dark mode
   ───────────────────────────────────────────── */

function setDark(val) {
  document.body.classList.toggle('dark', val);
  setPref('dark', val);
}

/* ─────────────────────────────────────────────
   Context menu
   ───────────────────────────────────────────── */

function showCtxMenu(x, y, id) {
  ctxTargetId        = id;
  ctxMenu.style.left = Math.min(x, window.innerWidth  - 180) + 'px';
  ctxMenu.style.top  = Math.min(y, window.innerHeight - 100) + 'px';
  ctxMenu.classList.add('show');
}

function hideCtxMenu() { ctxMenu.classList.remove('show'); }

/* ─────────────────────────────────────────────
   Event listeners
   ───────────────────────────────────────────── */

// Buttons
document.getElementById('btnNew').addEventListener('click', handleCreateNote);
document.getElementById('btnStart').addEventListener('click', handleCreateNote);
document.getElementById('btnMenu').addEventListener('click', toggleSidebar);
document.getElementById('btnDark').addEventListener('click', async () => {
  setDark(!document.body.classList.contains('dark'));
});
document.getElementById('btnDelete').addEventListener('click', () => {
  if (activeId) handleDeleteNote(activeId);
});

// Overlay (mobile)
overlay.addEventListener('click', closeSidebar);

// Editor input
editor.addEventListener('input', () => {
  updateStats();
  scheduleSave();
  revealUI();
});
editor.addEventListener('focus', revealUI);
editor.addEventListener('scroll', revealUI);

// Title input
noteTitleInput.addEventListener('input', scheduleSave);

// Search
searchInput.addEventListener('input', (e) => {
  setSearchQuery(e.target.value);
  refresh();
});

// Context menu actions
document.getElementById('ctxRename').addEventListener('click', () => {
  if (ctxTargetId) {
    selectNote(ctxTargetId);
    setTimeout(() => { noteTitleInput.focus(); noteTitleInput.select(); }, 100);
  }
  hideCtxMenu();
});

document.getElementById('ctxDelete').addEventListener('click', () => {
  if (ctxTargetId) handleDeleteNote(ctxTargetId);
  hideCtxMenu();
});

// Close context menu on outside click
document.addEventListener('click', (e) => {
  if (!ctxMenu.contains(e.target)) hideCtxMenu();
});

// UI reveal on mouse near edges
document.addEventListener('mousemove', (e) => {
  if (e.clientY < 80 || e.clientY > window.innerHeight - 60) revealUI();
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key === 'n')  { e.preventDefault(); handleCreateNote(); }
  if (mod && e.key === '\\') { e.preventDefault(); toggleSidebar(); }
  if (mod && e.key === 'f')  { e.preventDefault(); searchInput.focus(); searchInput.select(); }
  if (e.key === 'Escape')    { hideCtxMenu(); }
});

/* ─────────────────────────────────────────────
   Init
   ───────────────────────────────────────────── */

async function init() {
  await openDB();

  const stored = await import('./db.js').then((m) => m.getAllNotes());
  setNotes(stored.sort((a, b) => b.updatedAt - a.updatedAt));

  const dark   = await getPref('dark');
  if (dark === true) setDark(true);

  const lastId = await getPref('lastNote');

  refresh();

  if (notes.length > 0) {
    const startId = (lastId && notes.find((n) => n.id === lastId)) ? lastId : notes[0].id;
    selectNote(startId);
  } else {
    showEmpty();
  }

  // Persist last-opened note periodically
  setInterval(() => {
    if (activeId) setPref('lastNote', activeId);
  }, 5000);
}

init().catch(console.error);
