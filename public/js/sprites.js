/* Shared Pac-Man sprites: SVG strings for the DOM + canvas draw helpers */
(function (g) {
  const COLORS = { blinky: '#ff0000', pinky: '#ffb8ff', inky: '#00ffff', clyde: '#ffb852', pac: '#ffe600', fright: '#2121ff' };

  function ghostSVG(color = COLORS.blinky, size = 28, look = 'right') {
    const lx = look === 'left' ? -0.7 : look === 'right' ? 0.7 : 0;
    const ly = look === 'down' ? 0.7 : look === 'up' ? -0.7 : 0;
    return `<svg class="ghost" width="${size}" height="${size}" viewBox="0 0 14 14" aria-hidden="true">
      <path fill="${color}" d="M1 14V6.5a6 6 0 0 1 12 0V14l-2-2-2 2-2-2-2 2-2-2-2 2z"/>
      <circle cx="4.6" cy="6" r="1.9" fill="#fff"/><circle cx="9.4" cy="6" r="1.9" fill="#fff"/>
      <circle cx="${4.6 + lx}" cy="${6.2 + ly}" r="1" fill="#2121de"/><circle cx="${9.4 + lx}" cy="${6.2 + ly}" r="1" fill="#2121de"/>
    </svg>`;
  }

  // classic bonus fruits (simplified pixel-ish shapes)
  const FRUITS = [
    { name: 'CHERRY', pts: 100, svg: '<path d="M7 2c1 2 1.5 4 0 7M7 2c2 1 3 3 3.5 6" stroke="#9b5a2a" stroke-width="1" fill="none"/><circle cx="4.5" cy="10" r="3" fill="#ff0000"/><circle cx="10.5" cy="9.5" r="3" fill="#ff0000"/><circle cx="3.6" cy="9" r=".8" fill="#fff"/><circle cx="9.6" cy="8.5" r=".8" fill="#fff"/>' },
    { name: 'STRAWBERRY', pts: 300, svg: '<path d="M7 13C2 10 1.5 6 3 4.5h8C12.5 6 12 10 7 13z" fill="#ff0000"/><path d="M3 4.5 5 2l2 1.5L9 2l2 2.5z" fill="#00c000"/><g fill="#fff"><rect x="5" y="6" width="1" height="1"/><rect x="8" y="7" width="1" height="1"/><rect x="6" y="9" width="1" height="1"/><rect x="9" y="5.5" width="1" height="1"/></g>' },
    { name: 'ORANGE', pts: 500, svg: '<circle cx="7" cy="8" r="5" fill="#ffb852"/><path d="M7 3c0-1 1-2 3-2-1 2-2 2-3 2z" fill="#00c000"/>' },
    { name: 'APPLE', pts: 700, svg: '<path d="M7 4.5C4 2.5 1 5 2 9s3.5 4.5 5 3.5c1.5 1 4 .5 5-3.5S10 2.5 7 4.5z" fill="#ff0000"/><path d="M7 4.5c0-2 1-3 2.5-3.5" stroke="#9b5a2a" stroke-width="1" fill="none"/><circle cx="4.5" cy="7" r=".9" fill="#fff"/>' },
    { name: 'MELON', pts: 1000, svg: '<ellipse cx="7" cy="8.5" rx="4.5" ry="4.5" fill="#00c000"/><path d="M7 4v9M4 5.5 5 12M10 5.5 9 12" stroke="#bfffbf" stroke-width=".6"/><path d="M7 4V2" stroke="#9b5a2a" stroke-width="1"/>' },
    { name: 'GALAXIAN', pts: 2000, svg: '<path d="M7 2 9 6h3l-3 3 1 4-3-2-3 2 1-4-3-3h3z" fill="#ffe600"/><path d="M5 6h4v2H5z" fill="#2121de"/><path d="M6 6.5h2v1H6z" fill="#ff0000"/>' },
    { name: 'BELL', pts: 3000, svg: '<path d="M7 2C4.5 2 3.5 4.5 3.5 7v3L2 11.5h10L10.5 10V7C10.5 4.5 9.5 2 7 2z" fill="#ffe600"/><circle cx="7" cy="12.5" r="1.3" fill="#00ffff"/>' },
    { name: 'KEY', pts: 5000, svg: '<rect x="4" y="1.5" width="6" height="4" rx="1.5" fill="#00ffff"/><rect x="6.4" y="5.5" width="1.2" height="7" fill="#fff"/><rect x="7.6" y="9" width="1.6" height="1" fill="#fff"/><rect x="7.6" y="11" width="1.2" height="1" fill="#fff"/>' },
  ];
  function fruitSVG(i, size = 40) {
    const f = FRUITS[i % FRUITS.length];
    return `<svg width="${size}" height="${size}" viewBox="0 0 14 14" aria-hidden="true">${f.svg}</svg>`;
  }

  // ---------------- canvas helpers
  function drawPac(ctx, cx, cy, r, dir = { x: 1, y: 0 }, mouth = 0.5, color = COLORS.pac) {
    const ang = Math.atan2(dir.y || 0, dir.x || (dir.y ? 0 : 1));
    const m = Math.max(0.02, mouth) * Math.PI * 0.27;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, ang + m, ang + Math.PI * 2 - m);
    ctx.closePath();
    ctx.fill();
  }

  function drawGhost(ctx, cx, cy, s, color, dir = { x: 1, y: 0 }, mode = 'normal', t = 0, flash = false) {
    const r = s / 2; const x = cx - r; const y = cy - r;
    if (mode !== 'eaten') {
      ctx.fillStyle = mode === 'fright' ? (flash ? '#ffffff' : COLORS.fright) : color;
      ctx.beginPath();
      ctx.arc(cx, y + r, r, Math.PI, 0);
      ctx.lineTo(x + s, y + s);
      const feet = 4; const fw = s / feet; const phase = Math.floor(t * 8) % 2;
      for (let i = 0; i <= feet * 2; i++) {
        const px = x + s - (i * fw) / 2;
        const py = y + s - (((i + phase) % 2) ? s * 0.16 : 0);
        ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    if (mode === 'fright') {
      ctx.fillStyle = flash ? '#ff0000' : '#ffb8ae';
      const e = s * 0.11;
      ctx.fillRect(cx - s * 0.2 - e / 2, cy - s * 0.12, e, e);
      ctx.fillRect(cx + s * 0.2 - e / 2, cy - s * 0.12, e, e);
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = Math.max(1, s * 0.06);
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) {
        const px = cx - s * 0.3 + (i * s * 0.6) / 6;
        const py = cy + s * 0.18 + (i % 2 ? -s * 0.06 : s * 0.02);
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.stroke();
      return;
    }
    const ex = (dir.x || 0) * s * 0.08; const ey = (dir.y || 0) * s * 0.08;
    for (const sx of [-0.2, 0.2]) {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(cx + sx * s + ex, cy - s * 0.08 + ey, s * 0.13, s * 0.17, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2121de';
      ctx.beginPath(); ctx.arc(cx + sx * s + ex * 2, cy - s * 0.08 + ey * 2, s * 0.075, 0, Math.PI * 2); ctx.fill();
    }
  }

  g.PacSprites = { COLORS, ghostSVG, fruitSVG, FRUITS, drawPac, drawGhost };
})(window);
