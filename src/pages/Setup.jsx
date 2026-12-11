import { useEffect, useRef, useState } from 'react';
import {
  MAX_ROUND_SECONDS,
  MIN_ROUND_SECONDS,
  addProjects,
  clearHistory,
  formatTime,
  setRoundSeconds,
  clearAllProjects,
  deleteProject,
  exportProjects,
  parseImport,
  renameProject,
  resetAllPlayed,
  setPlayed,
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

function ProjectRow({ project }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(project.name);

  const save = () => {
    renameProject(project.id, name);
    setEditing(false);
  };

  return (
    <li className={`project-row ${project.played ? 'played' : ''}`}>
      {editing ? (
        <form
          className="row grow"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} />
          <button className="btn small primary" type="submit">Save</button>
          <button
            className="btn small ghost"
            type="button"
            onClick={() => {
              setName(project.name);
              setEditing(false);
            }}
          >
            Cancel
          </button>
        </form>
      ) : (
        <>
          <span className="grow">
            {project.name}
            {project.played && <span className="tag">played</span>}
          </span>
          <button className="btn small ghost" onClick={() => setPlayed(project.id, !project.played)}>
            {project.played ? 'Mark unplayed' : 'Mark played'}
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

export default function Setup() {
  const { projects, settings, history } = useGame();
  const [single, setSingle] = useState('');
  const [bulk, setBulk] = useState('');
  const fileRef = useRef(null);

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
    addProjects(parseImport(await file.text()));
    e.target.value = '';
  };

  return (
    <main className="page">
      <p className="muted mono">$ vim projects-2026.txt</p>
      <h1>Setup: 2026 projects</h1>
      <p className="muted">
        One shared pool: any player can pick any project. Saved in this browser only, so use
        Export / Import to move the list to the presentation laptop.
      </p>

      <div className="grid-2">
        <div>
        <RoundTimerSetting seconds={settings.roundSeconds} />
        <section className="card">
          <div className="row spread">
            <h2>Recap history</h2>
            <button
              className="btn small danger"
              disabled={!history.length}
              onClick={() => confirm('Clear the recap history? (Do this after your dry run.)') && clearHistory()}
            >
              Clear recap ({history.length})
            </button>
          </div>
          <p className="muted small">
            Every reveal is saved for the recap screen. Clear it after testing so only the real rounds show.
          </p>
        </section>
        <section className="card">
          <h2>Add a project</h2>
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              addProjects([single]);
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
            rows={6}
            placeholder={'One project per line\nGNO Revamp\nMedia Library Service\n...'}
            value={bulk}
            onChange={(e) => setBulk(e.target.value)}
          />
          <div className="row">
            <button
              className="btn"
              disabled={!bulk.trim()}
              onClick={() => {
                addProjects(bulk.split(/\r?\n/));
                setBulk('');
              }}
            >
              Add all lines
            </button>
            <span className="muted small">Duplicates are skipped.</span>
          </div>

          <h2>Move the list</h2>
          <div className="row">
            <button className="btn" onClick={download} disabled={!projects.length}>Export JSON</button>
            <button className="btn" onClick={() => fileRef.current?.click()}>Import JSON / TXT</button>
            <input ref={fileRef} type="file" accept=".json,.txt,application/json,text/plain" hidden onChange={importFile} />
          </div>
        </section>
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
          {projects.length === 0 ? (
            <p className="muted">No projects yet. Add some on the left.</p>
          ) : (
            <ul className="project-list">
              {projects.map((p) => (
                <ProjectRow key={p.id} project={p} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
