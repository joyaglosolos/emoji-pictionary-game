import { NavLink, Route, Routes, useLocation } from 'react-router-dom';
import Home from './pages/Home.jsx';
import Setup from './pages/Setup.jsx';
import Play from './pages/Play.jsx';
import Display from './pages/Display.jsx';

function TopBar() {
  return (
    <header className="topbar">
      <NavLink to="/" className="brand">
        <span className="prompt">~/devys</span> emoji-pictionary
      </NavLink>
      <nav>
        <NavLink to="/setup">setup</NavLink>
        <NavLink to="/play">play</NavLink>
        <button className="link" onClick={() => openDisplay()}>open display ↗</button>
      </nav>
    </header>
  );
}

export function openDisplay() {
  window.open('/display', 'pictionary-display', 'popup,width=1280,height=800');
}

export default function App() {
  const { pathname } = useLocation();
  const isDisplay = pathname.startsWith('/display');

  return (
    <>
      {!isDisplay && <TopBar />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/setup" element={<Setup />} />
        <Route path="/play" element={<Play />} />
        <Route path="/display" element={<Display />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </>
  );
}
