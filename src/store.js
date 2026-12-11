// Game state lives in localStorage so the Play window (laptop) and the
// Display window (projector) stay in sync. Other windows hear changes via the
// browser's `storage` event; the window that made the change hears our own
// custom event (the `storage` event never fires in the window that wrote).
import { useEffect, useState, useSyncExternalStore } from 'react';

const KEY = 'emoji-pictionary:v1';
const LOCAL_EVENT = 'emoji-pictionary:change';

export const ROUND_SECONDS = 60;

const EMPTY_ROUND = { status: 'idle', projectId: null, emojis: [], endsAt: null };
// status: 'idle' -> 'selected' -> 'running' -> 'revealed'
// "Time's up" is derived: status === 'running' and now >= endsAt.

const DEFAULT_STATE = { projects: [], round: EMPTY_ROUND };

let cachedRaw;
let cachedState = DEFAULT_STATE;

function read() {
  const raw = localStorage.getItem(KEY);
  if (raw === cachedRaw) return cachedState;
  cachedRaw = raw;
  try {
    const parsed = raw ? JSON.parse(raw) : {};
    cachedState = {
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      round: { ...EMPTY_ROUND, ...(parsed.round || {}) },
    };
  } catch {
    cachedState = DEFAULT_STATE;
  }
  return cachedState;
}

function write(next) {
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(LOCAL_EVENT));
}

function update(fn) {
  write(fn(read()));
}

function subscribe(callback) {
  const onStorage = (e) => {
    if (e.key === KEY || e.key === null) callback();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(LOCAL_EVENT, callback);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(LOCAL_EVENT, callback);
  };
}

export function useGame() {
  return useSyncExternalStore(subscribe, read);
}

/** Re-renders every `ms` so countdowns stay live. */
export function useNow(ms = 200) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

export function secondsLeft(round, now) {
  if (round.status !== 'running' || !round.endsAt) return null;
  return Math.max(0, Math.ceil((round.endsAt - now) / 1000));
}

const newId = () =>
  (crypto.randomUUID && crypto.randomUUID()) || `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const cleanName = (name) => String(name ?? '').trim().replace(/\s+/g, ' ');

// ---------- Projects ----------

export function addProjects(names) {
  update((s) => {
    const existing = new Set(s.projects.map((p) => p.name.toLowerCase()));
    const added = [];
    for (const n of names) {
      const name = cleanName(n);
      if (!name || existing.has(name.toLowerCase())) continue;
      existing.add(name.toLowerCase());
      added.push({ id: newId(), name, played: false });
    }
    return { ...s, projects: [...s.projects, ...added] };
  });
}

export function renameProject(id, name) {
  const clean = cleanName(name);
  if (!clean) return;
  update((s) => ({
    ...s,
    projects: s.projects.map((p) => (p.id === id ? { ...p, name: clean } : p)),
  }));
}

export function deleteProject(id) {
  update((s) => ({
    projects: s.projects.filter((p) => p.id !== id),
    round: s.round.projectId === id ? EMPTY_ROUND : s.round,
  }));
}

export function setPlayed(id, played) {
  update((s) => ({
    ...s,
    projects: s.projects.map((p) => (p.id === id ? { ...p, played } : p)),
  }));
}

export function resetAllPlayed() {
  update((s) => ({ ...s, projects: s.projects.map((p) => ({ ...p, played: false })) }));
}

export function clearAllProjects() {
  write({ projects: [], round: EMPTY_ROUND });
}

export function exportProjects() {
  return JSON.stringify(
    { type: 'emoji-pictionary-projects', projects: read().projects.map((p) => p.name) },
    null,
    2,
  );
}

/** Accepts our export format, a plain JSON array of names, or one name per line. */
export function parseImport(text) {
  try {
    const data = JSON.parse(text);
    const list = Array.isArray(data) ? data : data?.projects;
    if (Array.isArray(list)) return list.map((x) => (typeof x === 'string' ? x : x?.name)).filter(Boolean);
  } catch {
    /* not JSON: fall through to plain lines */
  }
  return text.split(/\r?\n/);
}

// ---------- Round ----------

export function selectProject(projectId) {
  update((s) => ({ ...s, round: { ...EMPTY_ROUND, status: 'selected', projectId } }));
}

export function startTimer() {
  update((s) => ({
    ...s,
    round: { ...s.round, status: 'running', endsAt: Date.now() + ROUND_SECONDS * 1000 },
  }));
}

function canEditEmojis(round) {
  return round.status === 'running' && Date.now() < round.endsAt;
}

export function addEmoji(emoji) {
  update((s) => (canEditEmojis(s.round) ? { ...s, round: { ...s.round, emojis: [...s.round.emojis, emoji] } } : s));
}

export function removeEmojiAt(index) {
  update((s) =>
    canEditEmojis(s.round)
      ? { ...s, round: { ...s.round, emojis: s.round.emojis.filter((_, i) => i !== index) } }
      : s,
  );
}

export function clearEmojis() {
  update((s) => (canEditEmojis(s.round) ? { ...s, round: { ...s.round, emojis: [] } } : s));
}

export function reveal() {
  update((s) => ({
    projects: s.projects.map((p) => (p.id === s.round.projectId ? { ...p, played: true } : p)),
    round: { ...s.round, status: 'revealed' },
  }));
}

/** Next round, or abandon the current one. */
export function resetRound() {
  update((s) => ({ ...s, round: EMPTY_ROUND }));
}
