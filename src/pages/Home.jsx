import { Link } from 'react-router-dom';
import { openDisplay } from '../App.jsx';
import { useGame } from '../store.js';

export default function Home() {
  const { projects } = useGame();

  return (
    <main className="page narrow">
      <p className="muted mono">$ ./start-icebreaker --game 1</p>
      <h1>
        Emoji Project <span className="gold">Pictionary</span>
      </h1>
      <p className="lead">
        Pick a 2026 project, describe it using only emoji, and let the room guess. You have 1 minute 30 seconds.
      </p>

      <ol className="steps">
        <li>
          <Link to="/setup">Setup</Link>: add the 2026 projects ({projects.length} so far).
        </li>
        <li>
          <button className="link" onClick={openDisplay}>Open the display</button> and drag that window to the
          projector (press <kbd>F11</kbd> for full screen).
        </li>
        <li>
          On the laptop, open <Link to="/play">Play</Link>. Each player picks a project, starts the timer and
          picks emoji.
        </li>
      </ol>

      <div className="row">
        <Link className="btn primary" to="/play">▶ Play</Link>
        <button className="btn" onClick={openDisplay}>Open display ↗</button>
        <Link className="btn ghost" to="/setup">Setup projects</Link>
      </div>
    </main>
  );
}
