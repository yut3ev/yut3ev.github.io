/* Classic 8-bit Pac-Man Sound Effects powered by Web Audio API (zero external files) */
(function (g) {
  let ctx = null;
  let wakaFlip = false;
  let muted = localStorage.getItem('pm_muted') === '1';

  function getCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = g.AudioContext || g.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      try { ctx.resume(); } catch { /* ignore */ }
    }
    return ctx;
  }

  function tone(freq, dur = 0.08, type = 'square', vol = 0.06, delay = 0, freqEnd = null) {
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.015);
  }

  const PacSfx = {
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      localStorage.setItem('pm_muted', muted ? '1' : '0');
      if (!muted) this.click();
      return muted;
    },
    waka() {
      wakaFlip = !wakaFlip;
      if (wakaFlip) tone(440, 0.055, 'triangle', 0.055, 0, 290);
      else tone(330, 0.055, 'triangle', 0.055, 0, 520);
    },
    pellet() {
      tone(220, 0.12, 'square', 0.05, 0, 660);
      tone(330, 0.12, 'square', 0.045, 0.09, 880);
    },
    eatGhost() {
      tone(260, 0.07, 'square', 0.06, 0, 520);
      tone(520, 0.07, 'square', 0.06, 0.06, 1040);
      tone(780, 0.09, 'triangle', 0.06, 0.12, 1320);
    },
    die() {
      const notes = [494, 466, 440, 392, 349, 311, 262, 196];
      notes.forEach((n, i) => tone(n, 0.09, 'sawtooth', 0.05, i * 0.08, n * 0.88));
    },
    start() {
      const seq = [
        [494, 0], [988, 0.08], [740, 0.16], [622, 0.24],
        [988, 0.34], [740, 0.44], [622, 0.56],
        [523, 0.68], [1046, 0.76], [784, 0.84], [659, 0.92],
      ];
      seq.forEach(([f, d]) => tone(f, 0.075, 'square', 0.045, d));
    },
    levelClear() {
      [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.09, 'square', 0.05, i * 0.09));
    },
    click() {
      tone(660, 0.04, 'square', 0.035, 0, 880);
    },
    achievement() {
      [587, 784, 988, 1175].forEach((f, i) => tone(f, 0.09, 'square', 0.05, i * 0.07));
      tone(1568, 0.18, 'triangle', 0.06, 0.3);
    },
  };

  g.PacSfx = PacSfx;
})(window);
