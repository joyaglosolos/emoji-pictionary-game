import { useState } from 'react';
import { Link } from 'react-router-dom';
import EmojiPicker from 'emoji-picker-react';
import { openDisplay } from '../App.jsx';
import { playFanfare } from '../celebrate.js';
import {
  ROUND_SECONDS,
  addEmoji,
  clearEmojis,
  removeEmojiAt,
  resetRound,
  reveal,
  secondsLeft,
  selectProject,
  startTimer,
  useGame,
  useNow,
} from '../store.js';

function Timer({ seconds }) {
  const s = seconds ?? ROUND_SECONDS;
  const label = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  return <span className={`timer ${s <= 10 ? 'urgent' : ''} ${s === 0 ? 'done' : ''}`}>{label}</span>;
}

function PickProject({ projects }) {
  const [showPlayed, setShowPlayed] = useState(true);
  const visible = showPlayed ? projects : projects.filter((p) => !p.played);

  if (projects.length === 0) {
    return (
      <section className="card">
        <h2>No projects yet</h2>
        <p className="muted">
          Add the 2026 projects first in <Link to="/setup">Setup</Link>.
        </p>
      </section>
    );
  }

  return (
    <section>
      <div className="row spread">
        <h2>Pick your project (keep it secret 🤫)</h2>
        <label className="muted small check">
          <input type="checkbox" checked={showPlayed} onChange={(e) => setShowPlayed(e.target.checked)} /> show played
        </label>
      </div>
      <div className="project-grid">
        {visible.map((p) => (
          <button
            key={p.id}
            className={`project-card ${p.played ? 'played' : ''}`}
            onClick={() => selectProject(p.id)}
          >
            {p.name}
            {p.played && <span className="tag">played</span>}
          </button>
        ))}
      </div>
    </section>
  );
}

export default function Play() {
  const { projects, round } = useGame();
  const now = useNow();
  const project = projects.find((p) => p.id === round.projectId);
  const left = secondsLeft(round, now);
  const running = round.status === 'running' && left > 0;
  const timeUp = round.status === 'running' && left === 0;

  // The selected project was deleted in Setup: fall back to picking.
  const status = round.status !== 'idle' && !project ? 'idle' : round.status;

  return (
    <main className="page">
      <div className="row spread">
        <p className="muted mono">$ git commit -m "🤔"</p>
        <div className="row">
          <button className="btn small ghost" onClick={openDisplay}>Open display ↗</button>
          {status !== 'idle' && (
            <button
              className="btn small danger"
              onClick={() => confirm('Reset this round? The project goes back to the pool.') && resetRound()}
            >
              Reset round
            </button>
          )}
        </div>
      </div>

      {status === 'idle' && <PickProject projects={projects} />}

      {status !== 'idle' && project && (
        <>
          <section className="card play-head">
            <div>
              <p className="muted small">Your project</p>
              <h2 className="project-name">{project.name}</h2>
            </div>
            <Timer seconds={left} />
          </section>

          {status === 'selected' && (
            <section className="card center">
              <p className="lead">
                The display says <b>“Project has been selected!”</b>. When you're ready, start the clock: you
                get {ROUND_SECONDS} seconds to describe it in emoji.
              </p>
              <div className="row center">
                <button className="btn primary big" onClick={startTimer}>▶ Start timer</button>
                <button className="btn ghost" onClick={resetRound}>Pick a different project</button>
              </div>
            </section>
          )}

          {(round.status === 'running' || status === 'revealed') && (
            <section className="card">
              <div className="row spread">
                <h2>
                  Your emoji <span className="muted">({round.emojis.length})</span>
                </h2>
                {running && (
                  <div className="row">
                    <button
                      className="btn small ghost"
                      disabled={!round.emojis.length}
                      onClick={() => removeEmojiAt(round.emojis.length - 1)}
                    >
                      ⌫ Undo last
                    </button>
                    <button className="btn small ghost" disabled={!round.emojis.length} onClick={clearEmojis}>
                      Clear
                    </button>
                  </div>
                )}
              </div>
              <div className="emoji-tray">
                {round.emojis.length === 0 && <span className="muted">Pick emoji below…</span>}
                {round.emojis.map((e, i) => (
                  <button
                    key={i}
                    className="tray-emoji"
                    title={running ? 'Click to remove' : undefined}
                    disabled={!running}
                    onClick={() => removeEmojiAt(i)}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </section>
          )}

          {running && (
            <section className="picker-wrap">
              <EmojiPicker
                colorScheme="dark"
                width="100%"
                height={420}
                previewConfig={{ showPreview: false }}
                autoFocusSearch
                onEmojiClick={(data) => addEmoji(data.emoji)}
              />
            </section>
          )}

          {timeUp && (
            <section className="card center">
              <h2 className="red">⏰ Time's up! Emoji are locked.</h2>
              <p className="muted">Let the room make their final guesses, then reveal.</p>
            </section>
          )}

          {(running || timeUp) && (
            <div className="row center">
              <button
                className="btn gold big"
                onClick={() => {
                  reveal();
                  playFanfare();
                }}
              >
                🏆 Reveal the project
              </button>
            </div>
          )}

          {status === 'revealed' && (
            <section className="card center">
              <h2 className="gold">Revealed on the display: {project.name}</h2>
              <button className="btn primary big" onClick={resetRound}>Next player →</button>
            </section>
          )}
        </>
      )}
    </main>
  );
}
