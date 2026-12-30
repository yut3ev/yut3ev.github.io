/* Hero "intermission" cut-scene: ghosts chase Pac-Man, he eats the power pellet, then hunts them back. */
(function (g) {
  const { drawPac, drawGhost, COLORS } = g.PacSprites;

  class Intermission {
    constructor(canvas) {
      this.c = canvas;
      this.ctx = canvas.getContext('2d');
      this.colors = [COLORS.blinky, COLORS.pinky, COLORS.inky, COLORS.clyde];
      this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.visible = true;
      this.raf = 0;
      this.onResize = () => {
        if ((this.c.clientWidth || 0) === this.w) return;
        this.fit();
      };
      this.onVis = () => this.syncLoop();
      window.addEventListener('resize', this.onResize, { passive: true });
      document.addEventListener('visibilitychange', this.onVis);
      this.fit();
      this.last = performance.now();
      if (this.reduced) {
        this.pac.x = this.w / 2;
        this.draw();
      } else {
        if ('IntersectionObserver' in window) {
          this.io = new IntersectionObserver((entries) => {
            this.visible = !!entries[0]?.isIntersecting;
            this.syncLoop();
          }, { threshold: 0 });
          this.io.observe(this.c);
        }
        this.syncLoop();
      }
    }
    syncLoop() {
      if (this.reduced) return;
      const shouldRun = this.visible && !document.hidden;
      if (shouldRun && !this.raf) {
        this.last = performance.now();
        this.raf = requestAnimationFrame((t) => this.loop(t));
      } else if (!shouldRun && this.raf) {
        cancelAnimationFrame(this.raf);
        this.raf = 0;
      }
    }
    fit() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = this.c.clientWidth || 600; this.h = this.c.clientHeight || 90;
      this.c.width = this.w * dpr; this.c.height = this.h * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.start();
    }
    start() {
      this.phase = 'chase'; this.t = 0; this.ft = 0; this.eaten = 0;
      this.pac = { x: -30 };
      this.ghosts = this.colors.map((c, i) => ({ x: -95 - i * 38, color: c, alive: true, eyes: false, pop: 0, score: 0 }));
      this.dots = [];
      for (let x = 24; x < this.w - 56; x += 24) this.dots.push(x);
      this.pellet = this.w - 34; this.pelletOn = true;
    }
    loop(now) {
      if (!this.visible || document.hidden) { this.raf = 0; return; }
      const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
      this.update(dt); this.draw();
      this.raf = requestAnimationFrame((t) => this.loop(t));
    }
    update(dt) {
      this.t += dt; const sp = Math.max(120, this.w / 7);
      if (this.phase === 'chase') {
        this.pac.x += sp * dt;
        this.ghosts.forEach((gh) => { gh.x += sp * dt; });
        this.dots = this.dots.filter((d) => d > this.pac.x);
        if (this.pac.x >= this.pellet) { this.pelletOn = false; this.phase = 'hunt'; this.ft = 0; }
      } else {
        this.ft += dt;
        this.pac.x -= sp * 1.2 * dt;
        this.ghosts.forEach((gh) => {
          if (gh.alive) {
            gh.x -= sp * 0.55 * dt;
            if (Math.abs(gh.x - this.pac.x) < 14) {
              gh.alive = false; gh.eyes = true; this.eaten += 1;
              gh.score = 100 * 2 ** this.eaten; gh.pop = 0.7; gh.popX = gh.x;
            }
            if (gh.x < -40) { gh.alive = false; gh.eyes = false; }
          } else if (gh.eyes) {
            gh.pop -= dt;
            if (gh.pop <= 0) gh.x += sp * 2.4 * dt;
          }
        });
        if (this.pac.x < -60 && this.ghosts.every((gh) => !gh.alive && (!gh.eyes || gh.x > this.w + 30))) this.start();
      }
    }
    draw() {
      const { ctx, w, h } = this; const cy = h / 2;
      const light = document.documentElement.dataset.theme === 'light';
      ctx.clearRect(0, 0, w, h);
      // corridor walls
      ctx.strokeStyle = light ? '#1d35d4' : '#2121de'; ctx.lineWidth = 2;
      for (const y of [6, 12, h - 12, h - 6]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      // dots
      ctx.fillStyle = light ? '#d96b00' : '#ffb8ae';
      for (const d of this.dots) ctx.fillRect(d - 2, cy - 2, 4, 4);
      if (this.pelletOn && Math.floor(this.t * 4) % 2 === 0) { ctx.beginPath(); ctx.arc(this.pellet, cy, 7, 0, Math.PI * 2); ctx.fill(); }
      // ghosts
      const flash = this.phase === 'hunt' && this.ft > 1.6 && Math.floor(this.ft * 6) % 2 === 0;
      for (const gh of this.ghosts) {
        if (gh.alive) {
          drawGhost(ctx, gh.x, cy, 30, gh.color, { x: this.phase === 'chase' ? 1 : -1, y: 0 }, this.phase === 'hunt' ? 'fright' : 'normal', this.t, flash);
        } else if (gh.eyes) {
          if (gh.pop > 0) {
            ctx.fillStyle = light ? '#0077b6' : '#00ffff'; ctx.font = '10px "Press Start 2P", monospace'; ctx.textAlign = 'center';
            ctx.fillText(String(gh.score), gh.popX, cy + 5);
          } else drawGhost(ctx, gh.x, cy, 30, gh.color, { x: 1, y: 0 }, 'eaten', this.t);
        }
      }
      // pac
      const mouth = Math.abs(Math.sin(this.t * 14));
      const pr = this.phase === 'hunt' ? 18 : 15;
      drawPac(ctx, this.pac.x, cy, pr, { x: this.phase === 'chase' ? 1 : -1, y: 0 }, mouth);
      if (light) {
        const dir = this.phase === 'chase' ? 1 : -1;
        const ang = Math.atan2(0, dir);
        const m = Math.max(0.02, mouth) * Math.PI * 0.27;
        ctx.strokeStyle = '#1d35d4'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(this.pac.x, cy);
        ctx.arc(this.pac.x, cy, pr, ang + m, ang + Math.PI * 2 - m);
        ctx.closePath(); ctx.stroke();
      }
    }
    destroy() {
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.io?.disconnect();
      window.removeEventListener('resize', this.onResize);
      document.removeEventListener('visibilitychange', this.onVis);
    }
  }

  g.Intermission = Intermission;
})(window);
