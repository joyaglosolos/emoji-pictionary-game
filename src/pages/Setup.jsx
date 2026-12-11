import { useEffect, useRef, useState } from 'react';
import {
  MAX_ROUND_SECONDS,
  MIN_ROUND_SECONDS,
  addProjects,
  addTeam,
  clearAllProjects,
  deleteProject,
  deleteTeam,
  exportProjects,
  formatTime,
  importProjects,
  renameProject,
  renameTeam,
  resetAllPlayed,
  setPlayed,
  setProjectTeam,
  setRoundSeconds,
  teamName,
  useGame,
} from '../store.js';

const PRESETS = [60, 90, 120, 180];

function RoundTimerSetting({ seconds }) {
  const [custom, setCustom] = useState(String(seconds));
  useEffect(() => setCustom(String(seconds)), [seconds]);
  const dirty = Number(custom) !== seconds;

  return (
    <section className="card">
      <div className="row spread">
        <h2>Round timer</h2>
        <span className="timer small-timer">{formatTime(seconds)}</span>
      </div>
      <div className="row">
        {PRESETS.map((p) => (
          <button
            key={p}
            className={`btn small ${p === seconds ? 'primary' : ''}`}
            onClick={() => setRoundSeconds(p)}
          >
            {formatTime(p)}
          </button>
        ))}
      </div>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          setRoundSeconds(custom);
        }}
      >
        <label className="muted small" htmlFor="custom-seconds">Custom (seconds)</label>
        <input
          id="custom-seconds"
          type="number"
          min={MIN_ROUND_SECONDS}
          max={MAX_ROUND_SECONDS}
          step={1}
          style={{ width: '7rem' }}
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
        />
        <button className="btn small" type="submit" disabled={!dirty || custom === ''}>Set</button>
      </form>
      <p className="muted small">
        Applies from the next <b>Start timer</b>. A round already running keeps its time.
      </p>
    </section>
  );
}

const NO_TEAM = '';

function TeamSelect({ teams, value, onChange, className = '', id }) {
  return (
    <select id={id} className={`select ${className}`} value={value ?? NO_TEAM} onChange={(e) => onChange(e.target.value || null)}>
      {teams.map((t) => (
        <option key={t.id} value={t.id}>{t.name}</option>
      ))}
      <option value={NO_TEAM}>No team</option>
    </select>
  );
}

function InlineRename({ value, onSave, onCancel }) {
  const [name, setName] = useState(value);
  return (
    <form
      className="row grow"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(name);
      }}
    >
      <input className="grow" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
      <button className="btn small primary" type="submit" disabled={!name.trim()}>Save</button>
      <button className="btn small ghost" type="button" onClick={onCancel}>Cancel</button>
    </form>
  );
}

function TeamsCard({ teams, projects }) {
  const [editing, setEditing] = useState(null);
  const [newTeam, setNewTeam] = useState('');

  return (
    <section className="card">
      <h2>Teams</h2>
      <p className="muted small">Players pick their team first and only see that team's projects.</p>
      <ul className="project-list compact">
        {teams.map((t) => {
          const count = projects.filter((p) => p.teamId === t.id).length;
          return (
            <li key={t.id} className="project-row">
              {editing === t.id ? (
                <InlineRename
                  value={t.name}
                  onSave={(name) => {
                    renameTeam(t.id, name);
                    setEditing(null);
                  }}
                  onCancel={() => setEditing(null)}
                />
              ) : (
                <>
                  <span className="grow">
                    <b>{t.name}</b> <span className="muted small">({count} project{count === 1 ? '' : 's'})</span>
                  </span>
                  <button className="btn small ghost" onClick={() => setEditing(t.id)}>Rename</button>
                  <button
                    className="btn small danger"
                    onClick={() =>
                      confirm(
                        count
                          ? `Delete team "${t.name}"? Its ${count} project(s) are kept and move to "No team".`
                          : `Delete team "${t.name}"?`,
                      ) && deleteTeam(t.id)
                    }
                  >
                    Delete
                  </button>
                </>
              )}
            </li>
          );
        })}
      </ul>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          addTeam(newTeam);
          setNewTeam('');
        }}
      >
        <input className="grow" placeholder="New team, e.g. QA" value={newTeam} onChange={(e) => setNewTeam(e.target.value)} />
        <button className="btn" type="submit" disabled={!newTeam.trim()}>Add team</button>
      </form>
    </section>
  );
}

function ProjectRow({ project, teams }) {
  const [editing, setEditing] = useState(false);

  return (
    <li className={`project-row ${project.played ? 'played' : ''}`}>
      {editing ? (
        <InlineRename
          value={project.name}
          onSave={(name) => {
            renameProject(project.id, name);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <>
          <span className="grow">
            {project.name}
            {project.played && <span className="tag">played</span>}
          </span>
          <TeamSelect
            className="small"
            teams={teams}
            value={project.teamId}
            onChange={(teamId) => setProjectTeam(project.id, teamId)}
          />
          <button
            className="btn small ghost"
            title={project.played ? 'Mark unplayed' : 'Mark played'}
            onClick={() => setPlayed(project.id, !project.played)}
          >
            {project.played ? '↺' : '✓'}
          </button>
          <button className="btn small ghost" onClick={() => setEditing(true)}>Edit</button>
          <button
            className="btn small danger"
            onClick={() => confirm(`Delete "${project.name}"?`) && deleteProject(project.id)}
          >
            Delete
          </button>
        </>
      )}
    </li>
  );
}

function TeamGroup({ title, projects, teams, warn }) {
  const left = projects.filter((p) => !p.played).length;
  return (
    <div className={`team-group ${warn ? 'warn' : ''}`}>
      <h3>
        {title} <span className="muted small">({left} left / {projects.length})</span>
      </h3>
      {warn && (
        <p className="small warn-text">
          ⚠ Players can't see these. Pick a team for each one.
        </p>
      )}
      {projects.length === 0 ? (
        <p className="muted small">No projects yet.</p>
      ) : (
        <ul className="project-list">
          {projects.map((p) => (
            <ProjectRow key={p.id} project={p} teams={teams} />
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Setup() {
  const { projects, teams, settings } = useGame();
  const [single, setSingle] = useState('');
  const [bulk, setBulk] = useState('');
  const [target, setTarget] = useState(teams[0]?.id ?? null);
  const fileRef = useRef(null);

  // If the chosen team is deleted, fall back to the first team.
  const targetTeam = teams.some((t) => t.id === target) || target === null ? target : (teams[0]?.id ?? null);
  const noTeam = projects.filter((p) => !teams.some((t) => t.id === p.teamId));

  const download = () => {
    const blob = new Blob([exportProjects()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'pictionary-projects.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    importProjects(await file.text(), targetTeam);
    e.target.value = '';
  };

  return (
    <main className="page">
      <p className="muted mono">$ vim projects-2026.txt</p>
      <h1>Setup: 2026 projects</h1>
      <p className="muted">
        Players only see their own team's projects. Saved in this browser only, so use Export / Import to move
        the list to the presentation laptop. <b>Players shouldn't open this page.</b>
      </p>

      <div className="grid-2">
        <div>
          <section className="card">
            <h2>Add projects</h2>
            <div className="row">
              <label className="muted small" htmlFor="target-team">Add to team</label>
              <TeamSelect id="target-team" teams={teams} value={targetTeam} onChange={setTarget} />
            </div>
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault();
                addProjects([single], targetTeam);
                setSingle('');
              }}
            >
              <input
                className="grow"
                placeholder="e.g. GNO Revamp"
                value={single}
                onChange={(e) => setSingle(e.target.value)}
              />
              <button className="btn primary" type="submit" disabled={!single.trim()}>Add</button>
            </form>

            <h2>Bulk paste</h2>
            <textarea
              rows={5}
              placeholder={'One project per line\nGNO Revamp\nMedia Library Service\n...'}
              value={bulk}
              onChange={(e) => setBulk(e.target.value)}
            />
            <div className="row">
              <button
                className="btn"
                disabled={!bulk.trim()}
                onClick={() => {
                  addProjects(bulk.split(/\r?\n/), targetTeam);
                  setBulk('');
                }}
              >
                Add all lines to {teamName(teams, targetTeam) ?? 'No team'}
              </button>
              <span className="muted small">Duplicates are skipped.</span>
            </div>

            <h2>Move the list</h2>
            <div className="row">
              <button className="btn" onClick={download} disabled={!projects.length}>Export JSON</button>
              <button className="btn" onClick={() => fileRef.current?.click()}>Import JSON / TXT</button>
              <input ref={fileRef} type="file" accept=".json,.txt,application/json,text/plain" hidden onChange={importFile} />
            </div>
            <p className="muted small">
              Exports keep teams. Plain-text files go to the team selected above.
            </p>
          </section>

          <TeamsCard teams={teams} projects={projects} />
          <RoundTimerSetting seconds={settings.roundSeconds} />
        </div>

        <section className="card">
          <div className="row spread">
            <h2>
              Projects <span className="muted">({projects.filter((p) => !p.played).length} left / {projects.length})</span>
            </h2>
            <div className="row">
              <button className="btn small ghost" onClick={resetAllPlayed} disabled={!projects.some((p) => p.played)}>
                Reset played
              </button>
              <button
                className="btn small danger"
                disabled={!projects.length}
                onClick={() => confirm('Delete ALL projects and reset the round?') && clearAllProjects()}
              >
                Clear all
              </button>
            </div>
          </div>
          {noTeam.length > 0 && <TeamGroup title="No team" projects={noTeam} teams={teams} warn />}
          {teams.map((t) => (
            <TeamGroup key={t.id} title={t.name} projects={projects.filter((p) => p.teamId === t.id)} teams={teams} />
          ))}
        </section>
      </div>
    </main>
  );
}
