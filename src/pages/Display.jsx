import { useEffect, useRef } from 'react';
import { fireConfetti } from '../celebrate.js';
import { BONUS_SECONDS, formatTime, isPaused, secondsLeft, teamName, useGame, useNow } from '../store.js';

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

export default function Display() {
  const { projects, teams, round } = useGame();
  const now = useNow();
  const project = projects.find((p) => p.id === round.projectId);
  const left = secondsLeft(round, now);
  const paused = isPaused(round);
  const status = round.status !== 'idle' && !project ? 'idle' : round.status;
  const timeUp = status === 'running' && !paused && left === 0;
  const bonusFlash = round.bonusAt && now - round.bonusAt < 1800;

  useConfettiWhen(status === 'revealed');

  return (
    <main className="display">
      <div className="display-corner mono muted">~/devys/emoji-pictionary</div>

      {status === 'idle' && (
        <div className="display-center">
          <p className="mono muted">$ git checkout project --secret</p>
          <h1 className="display-title">
            Emoji Project <span className="gold">Pictionary</span>
          </h1>
          <p className="display-sub blink-cursor">Waiting for the next player</p>
        </div>
      )}

      {status === 'selected' && (
        <div className="display-center">
          <p className="mono green big-check">✔</p>
          <h1 className="display-title">Project has been selected!</h1>
          <p className="display-sub">Get ready to guess… 👀</p>
        </div>
      )}

      {status === 'running' && (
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

      {status === 'revealed' && (
        <div className="display-center reveal">
          <p className="mono muted">And the project is…</p>
          <h1 className="reveal-name gold">{project.name}</h1>
          {teamName(teams, project.teamId) && <p className="reveal-team mono">{teamName(teams, project.teamId)}</p>}
          {round.emojis.length > 0 && <div className="reveal-emojis">{round.emojis.join(' ')}</div>}
        </div>
      )}
    </main>
  );
}
