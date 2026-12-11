import { useEffect, useRef } from 'react';
import { fireConfetti } from '../celebrate.js';
import { secondsLeft, useGame, useNow } from '../store.js';

/** Confetti only when the round *changes* to revealed, not on a page refresh. */
function useConfettiOnReveal(status) {
  const prev = useRef(status);
  useEffect(() => {
    if (status === 'revealed' && prev.current !== 'revealed') fireConfetti();
    prev.current = status;
  }, [status]);
}

function emojiSizeClass(count) {
  if (count <= 3) return 'xl';
  if (count <= 6) return 'lg';
  if (count <= 12) return 'md';
  if (count <= 24) return 'sm';
  return 'xs';
}

function BigTimer({ seconds }) {
  const label = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  return <div className={`big-timer ${seconds <= 10 ? 'urgent' : ''}`}>{label}</div>;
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
  const { projects, round } = useGame();
  const now = useNow();
  const project = projects.find((p) => p.id === round.projectId);
  const left = secondsLeft(round, now);
  const status = round.status !== 'idle' && !project ? 'idle' : round.status;
  useConfettiOnReveal(status);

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
            <p className="mono muted">{left === 0 ? "$ exit 0  # time's up" : '$ guess --project ???'}</p>
            <BigTimer seconds={left ?? 0} />
          </div>
          {left === 0 && <div className="banner red">⏰ Time's up! Final guesses!</div>}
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
          {round.emojis.length > 0 && <div className="reveal-emojis">{round.emojis.join(' ')}</div>}
        </div>
      )}
    </main>
  );
}
