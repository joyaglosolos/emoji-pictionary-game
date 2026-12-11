import confetti from 'canvas-confetti';

const COLORS = ['#f2c14e', '#d99e1f', '#3fb950', '#58a6ff', '#f85149', '#ffffff'];

/** Confetti: a big burst from the middle, then side cannons for ~2.5s. */
export function fireConfetti() {
  const base = { colors: COLORS, disableForReducedMotion: true, zIndex: 50 };

  confetti({ ...base, particleCount: 160, spread: 100, startVelocity: 55, origin: { y: 0.6 } });

  const end = Date.now() + 2500;
  (function frame() {
    confetti({ ...base, particleCount: 6, angle: 60, spread: 60, origin: { x: 0, y: 0.75 } });
    confetti({ ...base, particleCount: 6, angle: 120, spread: 60, origin: { x: 1, y: 0.75 } });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
}

let ctx;

/**
 * A short "ta-da!" fanfare built with the Web Audio API (no audio files).
 * Call it from a click handler so the browser allows sound.
 */
export function playFanfare() {
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();

    const t0 = ctx.currentTime + 0.05;
    const master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);

    const note = (freq, start, dur, type = 'triangle', vol = 0.5) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0, t0 + start);
      g.gain.linearRampToValueAtTime(vol, t0 + start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + start + dur);
      osc.connect(g).connect(master);
      osc.start(t0 + start);
      osc.stop(t0 + start + dur + 0.05);
    };

    // Rising arpeggio: G4 C5 E5 G5
    [392, 523.25, 659.25, 783.99].forEach((f, i) => note(f, i * 0.11, 0.25, 'square', 0.25));
    // "da-DAAA": short C6, then a held C major chord
    note(1046.5, 0.48, 0.15, 'square', 0.3);
    [523.25, 659.25, 783.99, 1046.5].forEach((f) => note(f, 0.66, 1.4, 'triangle', 0.45));
    [261.63, 130.81].forEach((f) => note(f, 0.66, 1.4, 'sine', 0.5)); // bass
  } catch {
    /* audio not available: confetti still runs */
  }
}
