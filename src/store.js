// Game state lives in localStorage so the Play window (laptop) and the
// Display window (projector) stay in sync. Other windows hear changes via the
// browser's `storage` event; the window that made the change hears our own
// custom event (the `storage` event never fires in the window that wrote).
import { useEffect, useState, useSyncExternalStore } from 'react';

const KEY = 'emoji-pictionary:v1';
const LOCAL_EVENT = 'emoji-pictionary:change';

export const DEFAULT_ROUND_SECONDS = 90;
export const MIN_ROUND_SECONDS = 10;
export const MAX_ROUND_SECONDS = 600;

const clampSeconds = (n) => {
  const v = Math.round(Number(n));
  if (!Number.isFinite(v)) return DEFAULT_ROUND_SECONDS;
  return Math.min(MAX_ROUND_SECONDS, Math.max(MIN_ROUND_SECONDS, v));
};

export const formatTime = (secs) => `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;

export const BONUS_SECONDS = 30;

const EMPTY_ROUND = {
  status: 'idle', projectId: null, emojis: [], endsAt: null,
  pausedRemaining: null, // ms left when paused; null while the clock runs
  bonusAt: null, // when +30s was last added (the display flashes it)
};
// status: 'idle' -> 'selected' -> 'running' -> 'revealed'
// "Time's up" is derived: status === 'running', not paused, and now >= endsAt.

const DEFAULT_SETTINGS = { roundSeconds: DEFAULT_ROUND_SECONDS };
// Editable in Setup. Projects point at a team by id; teamId null = "No team".
const DEFAULT_TEAMS = [
  { id: 'ent', name: 'ENT' },
  { id: 'gno', name: 'GNO' },
  { id: 'biz', name: 'BIZ' },
];
const DEFAULT_STATE = {
  projects: [], teams: DEFAULT_TEAMS, round: EMPTY_ROUND, settings: DEFAULT_SETTINGS,
};

let cachedRaw;
let cachedState = DEFAULT_STATE;

function read() {
  const raw = localStorage.getItem(KEY);
  if (raw === cachedRaw) return cachedState;
  cachedRaw = raw;
  try {
    const parsed = raw ? JSON.parse(raw) : {};
    cachedState = {
      projects: Array.isArray(parsed.projects)
        ? parsed.projects.map((p) => ({ ...p, teamId: p.teamId ?? null }))
        : [],
      teams: Array.isArray(parsed.teams) ? parsed.teams : DEFAULT_TEAMS,
      round: { ...EMPTY_ROUND, ...(parsed.round || {}) },
      settings: { roundSeconds: clampSeconds(parsed.settings?.roundSeconds ?? DEFAULT_ROUND_SECONDS) },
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
  const ms = round.pausedRemaining ?? round.endsAt - now;
  return Math.max(0, Math.ceil(ms / 1000));
}

export const isPaused = (round) => round.status === 'running' && round.pausedRemaining != null;

const newId = () =>
  (crypto.randomUUID && crypto.randomUUID()) || `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const cleanName = (name) => String(name ?? '').trim().replace(/\s+/g, ' ');

// ---------- Teams ----------

export const teamName = (teams, teamId) => teams.find((t) => t.id === teamId)?.name ?? null;

export function addTeam(name) {
  const clean = cleanName(name);
  if (!clean) return;
  update((s) =>
    s.teams.some((t) => t.name.toLowerCase() === clean.toLowerCase())
      ? s
      : { ...s, teams: [...s.teams, { id: newId(), name: clean }] },
  );
}

export function renameTeam(id, name) {
  const clean = cleanName(name);
  if (!clean) return;
  update((s) => ({ ...s, teams: s.teams.map((t) => (t.id === id ? { ...t, name: clean } : t)) }));
}

/** Deleting a team keeps its projects; they move to "No team". */
export function deleteTeam(id) {
  update((s) => ({
    ...s,
    teams: s.teams.filter((t) => t.id !== id),
    projects: s.projects.map((p) => (p.teamId === id ? { ...p, teamId: null } : p)),
  }));
}

export function setProjectTeam(projectId, teamId) {
  update((s) => ({
    ...s,
    projects: s.projects.map((p) => (p.id === projectId ? { ...p, teamId: teamId || null } : p)),
  }));
}

// ---------- Projects ----------

/**
 * items: project names, or { name, team } where team is a team *name*
 * (from an export file; missing teams are created) or null for "No team".
 * Plain names, and items without a team, go to defaultTeamId.
 * Duplicate project names are skipped.
 */
export function addProjects(items, defaultTeamId = null) {
  update((s) => {
    const teams = [...s.teams];
    const teamIdFor = (team) => {
      if (team === null) return null; // exported as "No team": keep it that way
      const clean = cleanName(team);
      if (!clean) return defaultTeamId;
      let t = teams.find((x) => x.name.toLowerCase() === clean.toLowerCase());
      if (!t) teams.push((t = { id: newId(), name: clean }));
      return t.id;
    };
    const existing = new Set(s.projects.map((p) => p.name.toLowerCase()));
    const added = [];
    for (const item of items) {
      const name = cleanName(typeof item === 'string' ? item : item?.name);
      if (!name || existing.has(name.toLowerCase())) continue;
      existing.add(name.toLowerCase());
      const teamId = typeof item === 'string' ? defaultTeamId : teamIdFor(item.team);
      added.push({ id: newId(), name, teamId: teamId ?? null, played: false });
    }
    return { ...s, teams, projects: [...s.projects, ...added] };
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
    ...s,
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
  update((s) => ({ ...s, projects: [], round: EMPTY_ROUND }));
}

export function exportProjects() {
  const { projects, teams } = read();
  return JSON.stringify(
    {
      type: 'emoji-pictionary-projects',
      version: 2,
      teams: teams.map((t) => t.name),
      projects: projects.map((p) => ({ name: p.name, team: teamName(teams, p.teamId) })),
    },
    null,
    2,
  );
}

/**
 * Parses an import file into addProjects() items and team names.
 * Accepts our export (old: names only; new: names + teams), a plain JSON
 * array, or one name per line.
 */
export function parseImport(text) {
  try {
    const data = JSON.parse(text);
    const list = Array.isArray(data) ? data : data?.projects;
    if (Array.isArray(list)) {
      return {
        teams: Array.isArray(data?.teams) ? data.teams.filter((t) => typeof t === 'string') : [],
        items: list
          .map((x) => (typeof x === 'string' ? x : x?.name ? { name: x.name, team: x.team } : null))
          .filter(Boolean),
      };
    }
  } catch {
    /* not JSON: fall through to plain lines */
  }
  return { teams: [], items: text.split(/\r?\n/) };
}

/** Import: create the file's teams (even empty ones), then add its projects. */
export function importProjects(text, defaultTeamId) {
  const { teams, items } = parseImport(text);
  teams.forEach(addTeam);
  addProjects(items, defaultTeamId);
}

// ---------- Settings ----------

/** Round length in seconds; takes effect on the next "Start timer". */
export function setRoundSeconds(seconds) {
  update((s) => ({ ...s, settings: { ...s.settings, roundSeconds: clampSeconds(seconds) } }));
}

// ---------- Round ----------

export function selectProject(projectId) {
  update((s) => ({ ...s, round: { ...EMPTY_ROUND, status: 'selected', projectId } }));
}

export function startTimer() {
  update((s) => ({
    ...s,
    round: {
      ...s.round,
      status: 'running',
      endsAt: Date.now() + s.settings.roundSeconds * 1000,
      pausedRemaining: null,
      bonusAt: null,
    },
  }));
}

/** Freeze the clock (only while time is left). */
export function pauseTimer() {
  update((s) => {
    const r = s.round;
    const left = r.endsAt - Date.now();
    if (r.status !== 'running' || r.pausedRemaining != null || left <= 0) return s;
    return { ...s, round: { ...r, pausedRemaining: left } };
  });
}

export function resumeTimer() {
  update((s) => {
    const r = s.round;
    if (r.status !== 'running' || r.pausedRemaining == null) return s;
    return { ...s, round: { ...r, endsAt: Date.now() + r.pausedRemaining, pausedRemaining: null } };
  });
}

/** Add 30s. Works while paused, and after time's up (it reopens the round). */
export function addBonusTime() {
  update((s) => {
    const r = s.round;
    if (r.status !== 'running') return s;
    const bonus = BONUS_SECONDS * 1000;
    const next =
      r.pausedRemaining != null
        ? { pausedRemaining: r.pausedRemaining + bonus }
        : { endsAt: Math.max(r.endsAt, Date.now()) + bonus };
    return { ...s, round: { ...r, ...next, bonusAt: Date.now() } };
  });
}

function canEditEmojis(round) {
  return round.status === 'running' && round.pausedRemaining == null && Date.now() < round.endsAt;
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
  update((s) => {
    const project = s.projects.find((p) => p.id === s.round.projectId);
    if (s.round.status === 'revealed' || !project) return s; // ignore double clicks
    return {
      ...s,
      projects: s.projects.map((p) => (p.id === project.id ? { ...p, played: true } : p)),
      round: { ...s.round, status: 'revealed', pausedRemaining: null },
    };
  });
}

/** Next round, or abandon the current one. */
export function resetRound() {
  update((s) => ({ ...s, round: EMPTY_ROUND }));
}
