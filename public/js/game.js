/* Playable mini Pac-Man (tile based) */
(function (g) {
  const { drawPac, drawGhost, COLORS } = g.PacSprites;
  const MAP = [
    '###################',
    '#........#........#',
    '#o##.###.#.###.##o#',
    '#.................#',
    '#.##.#.#####.#.##.#',
    '#....#...#...#....#',
    '####.### # ###.####',
    '   #.#   G   #.#   ',
    '####.# ##-## #.####',
    '    .  #GGG#  .    ',
    '####.# ##### #.####',
    '   #.#       #.#   ',
    '####.# ##### #.####',
    '#........#........#',
    '#.##.###.#.###.##.#',
    '#o.#.....P.....#.o#',
    '##.#.#.#####.#.#.##',
    '#....#...#...#....#',
    '#.######.#.######.#',
    '#.................#',
    '###################',
  ];
  const DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
  const DLIST = [DIRS.up, DIRS.left, DIRS.down, DIRS.right];
  const KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
  const T = 24;

  class PacGame {
    constructor(canvas, opts = {}) {
      this.c = canvas; this.ctx = canvas.getContext('2d');
      this.W = MAP[0].length; this.H = MAP.length;
      canvas.width = this.W * T; canvas.height = this.H * T;
      this.onScore = opts.onScore || (() => {});
      this.best = Number(localStorage.getItem('pm_best')) || 0;
      this.exit = { x: 9, y: 7 }; this.home = { x: 9, y: 9 };
      this.buildWalls();
      this.newGame();
      this.state = 'title';
      this.onKey = (e) => this.key(e);
      window.addEventListener('keydown', this.onKey);
      this.bindTouch();
      this.last = performance.now();
      this.raf = requestAnimationFrame((t) => this.loop(t));
    }

    // ------------------------------------------------ setup
    newGame() { this.score = 0; this.lives = 3; this.level = 1; this.resetLevel(); this.emit(); window.PacSfx?.start(); }
    resetLevel() {
      this.grid = MAP.map((r) => r.replace(/[PG]/g, ' ').split(''));
      this.dots = this.grid.flat().filter((ch) => ch === '.' || ch === 'o').length;
      this.resetActors();
    }
    resetActors() {
      this.pac = { x: 9, y: 15, dir: { x: 0, y: 0 }, next: { x: -1, y: 0 }, p: 0, face: { x: -1, y: 0 } };
      const mk = (x, y, color, corner, mode, release) => ({ x, y, color, corner, mode, release, dir: { x: -1, y: 0 }, p: 0 });
      this.ghosts = [
        mk(9, 7, COLORS.blinky, { x: this.W - 2, y: -2 }, 'scatter', 0),
        mk(9, 9, COLORS.pinky, { x: 1, y: -2 }, 'house', 1),
        mk(8, 9, COLORS.inky, { x: this.W - 1, y: this.H }, 'house', 4),
        mk(10, 9, COLORS.clyde, { x: 0, y: this.H }, 'house', 8),
      ];
      this.globalMode = 'scatter'; this.modeTime = 0; this.fright = 0; this.combo = 0;
      this.state = 'ready'; this.timer = 2; this.clock = 0; this.pops = [];
    }
    buildWalls() {
      const off = document.createElement('canvas'); off.width = this.W * T; off.height = this.H * T;
      const x = off.getContext('2d');
      const isWall = (cx, cy) => cx < 0 || cy < 0 || cx >= this.W || cy >= this.H || MAP[cy][cx] === '#';
      x.strokeStyle = '#2121de'; x.lineWidth = 2; x.lineCap = 'round';
      const inset = T * 0.32;
      for (let cy = 0; cy < this.H; cy++) {
        for (let cx = 0; cx < this.W; cx++) {
          if (MAP[cy][cx] === '-') { x.fillStyle = '#ffb8ff'; x.fillRect(cx * T, cy * T + T / 2 - 2, T, 4); continue; }
          if (MAP[cy][cx] !== '#') continue;
          const X = cx * T; const Y = cy * T;
          const seg = (x1, y1, x2, y2) => { x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke(); };
          const L = !isWall(cx - 1, cy); const R = !isWall(cx + 1, cy); const U = !isWall(cx, cy - 1); const D = !isWall(cx, cy + 1);
          const x0 = L ? X + inset : X; const x1 = R ? X + T - inset : X + T;
          const y0 = U ? Y + inset : Y; const y1 = D ? Y + T - inset : Y + T;
          if (U) seg(x0, Y + inset, x1, Y + inset);
          if (D) seg(x0, Y + T - inset, x1, Y + T - inset);
          if (L) seg(X + inset, y0, X + inset, y1);
          if (R) seg(X + T - inset, y0, X + T - inset, y1);
        }
      }
      this.wallLayer = off;
    }

    // ------------------------------------------------ input
    press(name) {
      if (this.state === 'title' || this.state === 'over') { this.newGame(); return; }
      if (DIRS[name]) this.pac.next = { ...DIRS[name] };
    }
    key(e) {
      if (KEYMAP[e.key]) { e.preventDefault(); this.press(KEYMAP[e.key]); return; }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (this.state === 'title' || this.state === 'over') this.newGame();
        else if (this.state === 'paused') this.state = 'play';
      }
      if ((e.key === 'p' || e.key === 'P') && (this.state === 'play' || this.state === 'paused')) this.state = this.state === 'play' ? 'paused' : 'play';
    }
    bindTouch() {
      let sx = 0; let sy = 0;
      this.onTS = (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; };
      this.onTE = (e) => {
        const t = e.changedTouches[0]; const dx = t.clientX - sx; const dy = t.clientY - sy;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) { if (this.state === 'title' || this.state === 'over') this.newGame(); return; }
        this.press(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
      };
      this.onClick = () => { if (this.state === 'title' || this.state === 'over') this.newGame(); };
      this.c.addEventListener('touchstart', this.onTS, { passive: true });
      this.c.addEventListener('touchend', this.onTE);
      this.c.addEventListener('click', this.onClick);
    }

    // ------------------------------------------------ helpers
    cell(x, y) { if (y < 0 || y >= this.H) return '#'; return this.grid[y][(x + this.W) % this.W]; }
    walk(x, y, gh) {
      const ch = this.cell(x, y);
      if (ch === '#') return false;
      if (ch === '-') return !!gh && (gh.mode === 'eaten' || gh.mode === 'leaving');
      return true;
    }
    pos(a) { return { x: a.x + a.dir.x * a.p, y: a.y + a.dir.y * a.p }; }
    move(a, speed, dt, decide) {
      a.p += speed * dt;
      let guard = 0;
      while (a.p >= 1 && guard++ < 4) {
        a.p -= 1;
        a.x = (a.x + a.dir.x + this.W) % this.W; a.y += a.dir.y;
        decide(a);
        if (!a.dir.x && !a.dir.y) { a.p = 0; break; }
      }
    }
    emit() {
      if (this.score > this.best) { this.best = this.score; localStorage.setItem('pm_best', this.best); }
      if (this.score >= 1000) window.PacAch?.unlock('high_roller');
      this.onScore(this.score, this.best, this.lives);
    }

    // ------------------------------------------------ update
    loop(now) {
      const dt = Math.min(0.04, (now - this.last) / 1000); this.last = now;
      this.update(dt); this.draw();
      this.raf = requestAnimationFrame((t) => this.loop(t));
    }
    update(dt) {
      this.clock += dt;
      this.pops = this.pops.filter((p) => (p.t -= dt) > 0);
      if (this.state === 'ready') { this.timer -= dt; if (this.timer <= 0) this.state = 'play'; return; }
      if (this.state === 'dying') { this.timer -= dt; if (this.timer <= 0) { if (this.lives <= 0) { this.state = 'over'; } else this.resetActors(); } return; }
      if (this.state === 'clear') { this.timer -= dt; if (this.timer <= 0) { this.level += 1; this.resetLevel(); } return; }
      if (this.state !== 'play') return;

      // global scatter/chase timer
      if (this.fright > 0) {
        this.fright -= dt;
        if (this.fright <= 0) this.ghosts.forEach((gh) => { if (gh.mode === 'fright') gh.mode = this.globalMode; });
      } else {
        this.modeTime += dt;
        const limit = this.globalMode === 'scatter' ? 7 : 20;
        if (this.modeTime > limit) {
          this.modeTime = 0; this.globalMode = this.globalMode === 'scatter' ? 'chase' : 'scatter';
          this.ghosts.forEach((gh) => { if (gh.mode === 'scatter' || gh.mode === 'chase') { gh.mode = this.globalMode; gh.dir = { x: -gh.dir.x, y: -gh.dir.y }; gh.x = (gh.x + (gh.p > 0 ? -gh.dir.x : 0) + this.W) % this.W; gh.y += gh.p > 0 ? -gh.dir.y : 0; gh.p = gh.p > 0 ? 1 - gh.p : 0; } });
        }
      }
      this.updatePac(dt);
      this.ghosts.forEach((gh) => this.updateGhost(gh, dt));
      this.collide();
    }
    updatePac(dt) {
      const a = this.pac; const n = a.next;
      if (a.dir.x || a.dir.y) {
        if (n.x === -a.dir.x && n.y === -a.dir.y) {
          a.x = (a.x + a.dir.x + this.W) % this.W; a.y += a.dir.y; a.p = 1 - a.p; a.dir = { ...n };
        }
      } else if (this.walk(a.x + n.x, a.y + n.y)) a.dir = { ...n };
      if (a.dir.x || a.dir.y) a.face = { ...a.dir };
      const speed = 7.2 + Math.min(1.5, (this.level - 1) * 0.25);
      this.move(a, speed, dt, (p) => {
        this.eat(p.x, p.y);
        if (this.walk(p.x + p.next.x, p.y + p.next.y)) p.dir = { ...p.next };
        else if (!this.walk(p.x + p.dir.x, p.y + p.dir.y)) p.dir = { x: 0, y: 0 };
      });
    }
    eat(x, y) {
      const ch = this.grid[y][x];
      if (ch === '.') { this.grid[y][x] = ' '; this.score += 10; this.dots--; window.PacSfx?.waka(); this.emit(); }
      else if (ch === 'o') {
        this.grid[y][x] = ' '; this.score += 50; this.dots--; this.combo = 0;
        window.PacSfx?.pellet();
        this.fright = Math.max(2.5, 7 - this.level * 0.6);
        this.ghosts.forEach((gh) => {
          if (gh.mode === 'scatter' || gh.mode === 'chase' || gh.mode === 'fright') {
            if (gh.mode !== 'fright' && gh.p > 0) { gh.x = (gh.x + gh.dir.x + this.W) % this.W; gh.y += gh.dir.y; gh.p = 1 - gh.p; }
            if (gh.mode !== 'fright') gh.dir = { x: -gh.dir.x, y: -gh.dir.y };
            gh.mode = 'fright';
          }
        });
        this.emit();
      }
      if (this.dots <= 0) { this.state = 'clear'; this.timer = 2.2; window.PacSfx?.levelClear(); }
    }
    target(gh) {
      const p = this.pac; const d = p.face;
      if (gh.mode === 'scatter') return gh.corner;
      if (gh.mode === 'eaten') return this.home;
      if (gh.mode === 'leaving') return this.exit;
      switch (gh.color) {
        case COLORS.pinky: return { x: p.x + d.x * 4, y: p.y + d.y * 4 };
        case COLORS.inky: { const b = this.ghosts[0]; const ax = p.x + d.x * 2; const ay = p.y + d.y * 2; return { x: ax * 2 - b.x, y: ay * 2 - b.y }; }
        case COLORS.clyde: return ((gh.x - p.x) ** 2 + (gh.y - p.y) ** 2) > 64 ? p : gh.corner;
        default: return p;
      }
    }
    choose(gh) {
      const opts = DLIST.filter((d) => {
        if (gh.mode !== 'leaving' && d.x === -gh.dir.x && d.y === -gh.dir.y) return false;
        return this.walk(gh.x + d.x, gh.y + d.y, gh);
      });
      if (!opts.length) return { x: -gh.dir.x, y: -gh.dir.y };
      if (gh.mode === 'fright') return opts[Math.floor(Math.random() * opts.length)];
      const t = this.target(gh);
      let best = opts[0]; let bd = Infinity;
      for (const d of opts) { const dx = gh.x + d.x - t.x; const dy = gh.y + d.y - t.y; const dd = dx * dx + dy * dy; if (dd < bd) { bd = dd; best = d; } }
      return { ...best };
    }
    updateGhost(gh, dt) {
      if (gh.mode === 'house') {
        gh.release -= dt;
        if (gh.release <= 0) { gh.mode = 'leaving'; gh.dir = this.choose(gh); }
        return;
      }
      let speed = 6.3 + Math.min(1.8, (this.level - 1) * 0.3);
      if (gh.mode === 'fright') speed = 3.8;
      if (gh.mode === 'eaten') speed = 13;
      if (gh.mode === 'leaving') speed = 4;
      if (gh.y === 9 && (gh.x < 4 || gh.x > 14) && gh.mode !== 'eaten') speed *= 0.6; // tunnel
      if (!gh.dir.x && !gh.dir.y) gh.dir = this.choose(gh);
      this.move(gh, speed, dt, (o) => {
        if (o.mode === 'leaving' && o.x === this.exit.x && o.y === this.exit.y) o.mode = this.fright > 0 ? this.globalMode : this.globalMode;
        if (o.mode === 'eaten' && o.x === this.home.x && o.y === this.home.y) o.mode = 'leaving';
        o.dir = this.choose(o);
      });
    }
    collide() {
      const p = this.pos(this.pac);
      for (const gh of this.ghosts) {
        if (gh.mode === 'house' || gh.mode === 'eaten') continue;
        const q = this.pos(gh);
        let dx = Math.abs(p.x - q.x); dx = Math.min(dx, this.W - dx);
        if (dx * dx + (p.y - q.y) ** 2 > 0.45) continue;
        if (gh.mode === 'fright') {
          this.combo += 1; const pts = 100 * 2 ** this.combo; this.score += pts;
          this.pops.push({ x: q.x, y: q.y, txt: String(pts), t: 0.9 });
          gh.mode = 'eaten';
          window.PacSfx?.eatGhost();
          window.PacAch?.unlock('ghost_hunter');
          this.emit();
        } else {
          this.lives -= 1; this.state = 'dying'; this.timer = 1.6;
          window.PacSfx?.die();
          this.emit();
          return;
        }
      }
    }

    // ------------------------------------------------ draw
    text(str, color, y, size = 12) {
      const { ctx } = this;
      ctx.fillStyle = color; ctx.font = `${size}px "Press Start 2P", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(str, (this.W * T) / 2, y);
    }
    draw() {
      const { ctx } = this; const t = this.clock;
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, this.c.width, this.c.height);
      if (this.state === 'clear' && Math.floor(t * 5) % 2) { ctx.filter = 'brightness(3) grayscale(1)'; }
      ctx.drawImage(this.wallLayer, 0, 0); ctx.filter = 'none';

      // dots
      for (let y = 0; y < this.H; y++) {
        for (let x = 0; x < this.W; x++) {
          const ch = this.grid[y][x];
          if (ch === '.') { ctx.fillStyle = '#ffb8ae'; ctx.fillRect(x * T + T / 2 - 2, y * T + T / 2 - 2, 4, 4); }
          else if (ch === 'o' && Math.floor(t * 4) % 2 === 0) { ctx.fillStyle = '#ffb8ae'; ctx.beginPath(); ctx.arc(x * T + T / 2, y * T + T / 2, 7, 0, Math.PI * 2); ctx.fill(); }
        }
      }
      if (this.state === 'title') {
        this.drawActors(t, true);
        ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(0, 0, this.c.width, this.c.height);
        this.text('PAC-HUNTER', COLORS.pac, 190, 20);
        this.text('PRESS ENTER', '#fff', 250, 11);
        this.text('OR TAP TO START', '#fff', 275, 11);
        if (Math.floor(t * 2) % 2) this.text('INSERT COIN', COLORS.inky, 330, 10);
        return;
      }
      this.drawActors(t);
      for (const p of this.pops) {
        ctx.fillStyle = COLORS.inky;
        ctx.font = '9px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.txt, p.x * T + T / 2, p.y * T + T / 2);
      }
      if (this.state === 'ready') this.text('READY!', COLORS.pac, 11 * T + T / 2, 13);
      if (this.state === 'paused') this.text('PAUSED', COLORS.pac, 11 * T + T / 2, 13);
      if (this.state === 'over') {
        this.text('GAME  OVER', COLORS.blinky, 11 * T + T / 2, 14);
        if (Math.floor(t * 2) % 2) this.text('ENTER / TAP', '#fff', 13 * T + T / 2, 9);
      }
      if (this.state === 'clear') this.text(`LEVEL ${this.level} CLEAR!`, COLORS.pac, 11 * T + T / 2, 11);
    }
    drawActors(t, idle) {
      const { ctx } = this;
      if (this.state !== 'clear') {
        const flashing = this.fright > 0 && this.fright < 2 && Math.floor(t * 6) % 2 === 0;
        for (const gh of this.ghosts) {
          if (this.state === 'dying' && this.timer < 1.2) break;
          const q = this.pos(gh);
          const bob = gh.mode === 'house' ? Math.sin(t * 6 + gh.x) * 3 : 0;
          drawGhost(ctx, q.x * T + T / 2, q.y * T + T / 2 + bob, T * 1.1, gh.color, gh.dir, gh.mode === 'fright' ? 'fright' : gh.mode === 'eaten' ? 'eaten' : 'normal', t, flashing);
        }
      }
      const p = this.pos(this.pac); const cx = p.x * T + T / 2; const cy = p.y * T + T / 2;
      if (this.state === 'dying') {
        const k = Math.min(1, (1.6 - this.timer) / 1.2);
        if (k < 1) { ctx.fillStyle = COLORS.pac; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, T * 0.48, -Math.PI / 2 + k * Math.PI, -Math.PI / 2 - k * Math.PI + Math.PI * 2); ctx.closePath(); ctx.fill(); }
        return;
      }
      const moving = idle || this.pac.dir.x || this.pac.dir.y;
      drawPac(ctx, cx, cy, T * 0.48, this.pac.face, moving ? Math.abs(Math.sin(t * 16)) : 0.5);
    }

    destroy() {
      cancelAnimationFrame(this.raf);
      window.removeEventListener('keydown', this.onKey);
      this.c.removeEventListener('touchstart', this.onTS);
      this.c.removeEventListener('touchend', this.onTE);
      this.c.removeEventListener('click', this.onClick);
    }
  }

  g.PacGame = PacGame;
})(window);
