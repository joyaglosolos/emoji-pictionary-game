import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EmojiPicker from 'emoji-picker-react';
import { openDisplay } from '../App.jsx';
import { playFanfare } from '../celebrate.js';
import {
  BONUS_SECONDS,
  addBonusTime,
  addEmoji,
  hideRecap,
  isPaused,
  pauseTimer,
  resumeTimer,
  showRecap,
  clearEmojis,
  formatTime,
  removeEmojiAt,
  resetRound,
  reveal,
  secondsLeft,
  selectProject,
  startTimer,
  useGame,
  useNow,
} from '../store.js';

function Timer({ seconds, total }) {
  const s = seconds ?? total;
  return <span className={`timer ${s <= 10 ? 'urgent' : ''} ${s === 0 ? 'done' : ''}`}>{formatTime(s)}</span>;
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
  const { projects, round, settings, history, screen } = useGame();
  const now = useNow();
  const project = projects.find((p) => p.id === round.projectId);
  const left = secondsLeft(round, now);
  const active = round.status === 'running'; // clock started, not revealed yet
  const paused = isPaused(round);
  const running = active && !paused && left > 0; // emoji can be edited
  const timeUp = active && !paused && left === 0;

  // The project name is blurred on the laptop until "Peek" (safety net if the
  // screen is mirrored to the projector). Hide it again for every new round.
  const [showName, setShowName] = useState(false);
  useEffect(() => setShowName(false), [round.projectId]);

  // The selected project was deleted in Setup: fall back to picking.
  const status = round.status !== 'idle' && !project ? 'idle' : round.status;
  const nameVisible = showName || status === 'revealed';
  const canRecap = history.length > 0 && (status === 'idle' || status === 'revealed');

  return (
    <main className="page">
      <div className="row spread">
        <p className="muted mono">$ git commit -m "🤔"</p>
        <div className="row">
          {canRecap && screen !== 'recap' && (
            <button className="btn small" onClick={showRecap}>🎞 Show recap ({history.length})</button>
          )}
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

      {screen === 'recap' && (
        <section className="card row spread recap-banner">
          <span>
            🎞 The display is showing the <b>recap</b> of {history.length} round{history.length === 1 ? '' : 's'}.
          </span>
          <button className="btn small primary" onClick={hideRecap}>Back to the game</button>
        </section>
      )}

      {status === 'idle' && <PickProject projects={projects} />}

      {status !== 'idle' && project && (
        <>
          <section className="card play-head">
            <div className="grow">
              <p className="muted small">Your project</p>
              <div className="row">
                <h2 className={`project-name ${nameVisible ? '' : 'hidden-name'}`} aria-hidden={!nameVisible}>
                  {project.name}
                </h2>
                {status !== 'revealed' && (
                  <button className="btn small ghost" onClick={() => setShowName((v) => !v)}>
                    {showName ? '🙈 Hide' : '👁 Peek'}
                  </button>
                )}
              </div>
            </div>
            <div className="timer-box">
              <Timer seconds={left} total={settings.roundSeconds} />
              {active && (
                <div className="row">
                  {paused ? (
                    <button className="btn small primary" onClick={resumeTimer}>▶ Resume</button>
                  ) : (
                    <button className="btn small" onClick={pauseTimer} disabled={left === 0}>⏸ Pause</button>
                  )}
                  <button className="btn small" onClick={addBonusTime}>+{BONUS_SECONDS}s</button>
                </div>
              )}
            </div>
          </section>

          {status === 'selected' && (
            <section className="card center">
              <p className="lead">
                The display says <b>“Project has been selected!”</b>. When you're ready, start the clock: you
                get <b>{formatTime(settings.roundSeconds)}</b> to describe it in emoji.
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

          {paused && (
            <section className="card center">
              <h2>⏸ Paused</h2>
              <p className="muted">The clock and the emoji are frozen. Resume when the room is ready.</p>
            </section>
          )}

          {active && left > 0 && (
            <section className="picker-wrap" hidden={paused}>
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
              <p className="muted">
                Let the room make their final guesses, then reveal. Need more time? Use <b>+{BONUS_SECONDS}s</b>.
              </p>
            </section>
          )}

          {active && (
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
