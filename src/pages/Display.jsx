import { useEffect, useRef } from 'react';
import { fireConfetti } from '../celebrate.js';
import { BONUS_SECONDS, formatTime, isPaused, secondsLeft, useGame, useNow } from '../store.js';

/** Confetti when `on` *changes* to true, not when the page is refreshed. */
function useConfettiWhen(on) {
  const prev = useRef(on);
  useEffect(() => {
    if (on && !prev.current) fireConfetti();
    prev.current = on;
  }, [on]);
}

function emojiSizeClass(count) {
  if (count <= 3) return 'xl';
  if (count <= 6) return 'lg';
  if (count <= 12) return 'md';
  if (count <= 24) return 'sm';
  return 'xs';
}

function BigTimer({ seconds, paused }) {
  return (
    <div className={`big-timer ${seconds <= 10 && !paused ? 'urgent' : ''} ${paused ? 'paused' : ''}`}>
      {formatTime(seconds)}
    </div>
  );
}

function Emojis({ emojis }) {
  return (
    <div className={`display-emojis ${emojiSizeClass(emojis.length)}`}>
      {emojis.map((e, i) => (
        <span key={`${i}-${e}`} className="pop">
          {e}
        </span>
      ))}
    </div>
  );
}

function recapColumns(n) {
  if (n <= 1) return 1;
  if (n <= 4) return 2;
  if (n <= 9) return 3;
  return 4;
}

function Recap({ history }) {
  const cols = recapColumns(history.length);
  const rows = Math.max(1, Math.ceil(history.length / cols));
  return (
    <div className="recap">
      <p className="mono muted">$ git log --since=2026 --pretty=emoji</p>
      <h1 className="recap-title">
        2026 in <span className="gold">Emoji</span>
      </h1>
      {history.length === 0 ? (
        <p className="display-sub center">No rounds played yet.</p>
      ) : (
        <div
          className={`recap-grid cols-${cols}`}
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
            // Emoji size scales with the space each card gets.
            '--re': `min(${(13 / cols).toFixed(2)}vw, ${(16 / rows).toFixed(2)}vh)`,
            '--rn': `min(${(7 / cols).toFixed(2)}vw, ${(8.5 / rows).toFixed(2)}vh)`,
          }}
        >
          {history.map((h, i) => (
            <div key={h.id} className="recap-card" style={{ animationDelay: `${i * 150}ms` }}>
              <div className={`recap-emojis ${h.emojis.length > 12 ? 'many' : ''}`}>
                {h.emojis.length ? h.emojis.join('') : '🤷'}
              </div>
              <div className="recap-name">{h.name}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Display() {
  const { projects, round, history, screen } = useGame();
  const now = useNow();
  const project = projects.find((p) => p.id === round.projectId);
  const left = secondsLeft(round, now);
  const paused = isPaused(round);
  const status = round.status !== 'idle' && !project ? 'idle' : round.status;
  const recap = screen === 'recap';
  const timeUp = status === 'running' && !paused && left === 0;
  const bonusFlash = round.bonusAt && now - round.bonusAt < 1800;

  useConfettiWhen(status === 'revealed');
  useConfettiWhen(recap);

  return (
    <main className="display">
      <div className="display-corner mono muted">~/devys/emoji-pictionary</div>

      {recap && <Recap history={history} />}

      {!recap && status === 'idle' && (
        <div className="display-center">
          <p className="mono muted">$ git checkout project --secret</p>
          <h1 className="display-title">
            Emoji Project <span className="gold">Pictionary</span>
          </h1>
          <p className="display-sub blink-cursor">Waiting for the next player</p>
        </div>
      )}

      {!recap && status === 'selected' && (
        <div className="display-center">
          <p className="mono green big-check">✔</p>
          <h1 className="display-title">Project has been selected!</h1>
          <p className="display-sub">Get ready to guess… 👀</p>
        </div>
      )}

      {!recap && status === 'running' && (
        <div className="display-play">
          <div className="row spread display-bar">
            <p className="mono muted">
              {timeUp ? "$ exit 0  # time's up" : paused ? '$ kill -STOP guess' : '$ guess --project ???'}
            </p>
            <div className="timer-wrap">
              {bonusFlash && (
                <span key={round.bonusAt} className="bonus-flash">
                  +{formatTime(BONUS_SECONDS)}
                </span>
              )}
              <BigTimer seconds={left ?? 0} paused={paused} />
            </div>
          </div>
          {timeUp && <div className="banner red">⏰ Time's up! Final guesses!</div>}
          {paused && <div className="banner blue">⏸ Paused</div>}
          {round.emojis.length === 0 ? (
            <p className="display-sub center blink-cursor">Thinking in emoji</p>
          ) : (
            <Emojis emojis={round.emojis} />
          )}
        </div>
      )}

      {!recap && status === 'revealed' && (
        <div className="display-center reveal">
          <p className="mono muted">And the project is…</p>
          <h1 className="reveal-name gold">{project.name}</h1>
          {round.emojis.length > 0 && <div className="reveal-emojis">{round.emojis.join(' ')}</div>}
        </div>
      )}
    </main>
  );
}
