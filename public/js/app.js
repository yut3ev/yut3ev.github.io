/* Pac-Man portfolio — SPA front-end */
(function () {
  const { ghostSVG, fruitSVG, FRUITS, COLORS } = window.PacSprites;
  const app = document.getElementById('app');
  const live = []; // things to destroy on route change
  let SITE = null;
  let RAW_DATA = null;
  let STATIC_MODE = false;
  const calcReadTime = (md) => Math.max(1, Math.round(String(md || '').split(/\s+/).filter(Boolean).length / 200));
  const parseMd = (md) => (window.marked ? window.marked.parse(String(md || ''), { gfm: true }) : `<pre>${esc(md || '')}</pre>`);

  // ------------------------------------------------------------ utils
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => { u = String(u || '').trim(); if (!u) return '#'; return /^(https?:\/\/|mailto:|tel:|\/)/i.test(u) ? esc(u) : esc('https://' + u); };
  const iconCls = (c) => (/^[a-z0-9 -]+$/i.test(c || '') ? c : 'fa-solid fa-link');
  const pad = (n, l = 6) => String(n).padStart(l, '0');
  const byDate = (a, b) => String(b.date || '').localeCompare(String(a.date || ''));
  const fmtDate = (d) => {
    if (!d) return '';
    const x = new Date(d);
    return isNaN(x) ? esc(d) : x.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' }).toUpperCase();
  };
  const CATS = { 'Bug Bounty': COLORS.blinky, CTF: COLORS.inky, DFIR: COLORS.clyde, Research: COLORS.pinky };
  const catColor = (c) => CATS[c] || COLORS.pac;
  const slug = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
  const lvl = (i) => `LEVEL ${String(i + 1).padStart(2, '0')}`;

  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2200);
  }
  async function getJSON(url) {
    const r = await fetch(url, { credentials: 'same-origin' });
    if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
    return r.json();
  }

  // ------------------------------------------------------------ partials
  const socialLinks = (list = SITE.socials) => list.map((s) =>
    `<a class="social" href="${safeUrl(s.url)}" target="_blank" rel="noopener me" title="${esc(s.platform)}" aria-label="${esc(s.platform)}"><i class="${iconCls(s.icon)}"></i></a>`).join('');

  const secHead = (title, color, link, linkText = 'VIEW ALL ▸') => `
    <div class="sec-head reveal">${ghostSVG(color, 28)}<h2>${title}</h2><span class="dots-line"></span>${link ? `<a href="${link}">${linkText}</a>` : ''}</div>`;

  const ghostRow = (size = 30) => [COLORS.blinky, COLORS.pinky, COLORS.inky, COLORS.clyde].map((c) => ghostSVG(c, size, 'left')).join('');

  function writeupCard(w) {
    const c = catColor(w.category);
    return `<a class="card reveal" href="/writeups/${encodeURIComponent(w.slug)}" style="--accent:${c}">
      ${w.cover ? `<div class="card-img"><img src="${esc(w.cover)}" alt="" loading="lazy"></div>` : ''}
      <div class="card-body">
        <div class="card-meta"><span class="badge">${ghostSVG(c, 12)} ${esc(w.category || 'WRITEUP')}</span>
          ${w.difficulty ? `<span class="diff diff-${slug(w.difficulty)}">${esc(w.difficulty)}</span>` : ''}
          ${w.platform ? `<span class="meta-dim">${esc(w.platform)}</span>` : ''}</div>
        <h3>${esc(w.title)}</h3>
        <p>${esc(w.summary)}</p>
        ${(w.tags || []).length ? `<div class="tags">${w.tags.slice(0, 5).map((t) => `<span class="tag">#${esc(t)}</span>`).join('')}</div>` : ''}
        <div class="card-foot"><span>${fmtDate(w.date)}</span><span>${w.readTime || 1} MIN READ</span></div>
      </div>
      <div class="eat-track"><span class="eat-pac pac" style="--s:16px"></span></div>
    </a>`;
  }

  function projectCard(p, i) {
    const colors = [COLORS.pac, COLORS.inky, COLORS.pinky, COLORS.clyde, COLORS.blinky];
    const c = colors[i % colors.length];
    return `<a class="card reveal" href="/projects/${encodeURIComponent(p.slug)}" style="--accent:${c}">
      ${p.image ? `<div class="card-img"><img src="${esc(p.image)}" alt="" loading="lazy"></div>` : ''}
      <div class="card-body">
        <div class="card-level"><span>${lvl(i)}</span>${p.featured ? '<span>★ FEATURED</span>' : ''}</div>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.summary)}</p>
        ${(p.tags || []).length ? `<div class="tags">${p.tags.slice(0, 6).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : ''}
        <div class="card-foot"><span>${fmtDate(p.date)}</span><span>${p.github ? '<i class="fa-brands fa-github"></i> ' : ''}${p.demo ? '<i class="fa-solid fa-arrow-up-right-from-square"></i>' : ''}</span></div>
      </div>
      <div class="eat-track"><span class="eat-pac pac" style="--s:16px"></span></div>
    </a>`;
  }

  function certCard(c, i) {
    const f = FRUITS[i % FRUITS.length];
    const isPdf = /\.pdf$/i.test(c.image || '');
    return `<div class="card cert reveal" style="--accent:${COLORS.pinky}">
      <div class="cert-fruit">${fruitSVG(i, 42)}</div>
      <div class="cert-pts">${f.pts} PTS</div>
      ${c.image && !isPdf ? `<img class="cert-thumb" src="${esc(c.image)}" alt="${esc(c.title)}" loading="lazy" data-zoom>` : ''}
      <h3>${esc(c.title)}</h3>
      <div class="cert-issuer">${esc(c.issuer)}</div>
      <div class="cert-date">${fmtDate(c.date)}${c.credentialId ? ` · ID ${esc(c.credentialId)}` : ''}</div>
      <div class="cert-actions">
        ${c.url ? `<a class="btn btn-sm btn-pink" href="${safeUrl(c.url)}" target="_blank" rel="noopener">VERIFY ▸</a>` : ''}
        ${isPdf ? `<a class="btn btn-sm btn-cyan" href="${esc(c.image)}" target="_blank" rel="noopener">VIEW PDF</a>` : ''}
      </div>
    </div>`;
  }

  function skillsBlock() {
    const groups = {};
    for (const s of SITE.skills) (groups[s.category || 'Skills'] ||= []).push(s);
    const colors = [COLORS.pac, COLORS.inky, COLORS.pinky, COLORS.clyde];
    return `<div class="skills-grid">${Object.entries(groups).map(([g, list], i) => `
      <div class="maze-box skill-group reveal" style="--accent:${colors[i % 4]}">
        <h3>${ghostSVG(colors[i % 4], 18)} ${esc(g).toUpperCase()}</h3>
        ${list.map((s) => `<div class="skill"><div class="skill-top"><span>${esc(s.name)}</span><span>${Number(s.level) || 0}%</span></div>
          <div class="skill-bar"><div class="skill-fill" data-w="${Math.max(0, Math.min(100, Number(s.level) || 0))}"><span class="pac"></span></div></div></div>`).join('')}
      </div>`).join('')}</div>`;
  }

  function experienceBlock() {
    if (!SITE.experience.length) return '';
    return `<div class="maze-box hs-table reveal"><h3>— HIGH SCORES —</h3>
      ${SITE.experience.map((e, i) => `<div class="hs-row">
        <div class="hs-rank">${['1ST', '2ND', '3RD'][i] || (i + 1) + 'TH'}</div>
        <div class="hs-period">${esc(e.period)}</div>
        <div><div class="hs-role">${esc(e.role)} ${e.company ? `· ${e.url ? `<a href="${safeUrl(e.url)}" target="_blank" rel="noopener">${esc(e.company)}</a>` : esc(e.company)}` : ''}</div>
        ${e.description ? `<div class="hs-desc">${esc(e.description)}</div>` : ''}</div>
      </div>`).join('')}</div>`;
  }

  function contactBlock() {
    const s = SITE.settings;
    return `<section class="section container" id="contact">
      <div class="maze-box contact reveal">
        <div class="ghost-row">${ghostRow(34)}</div>
        <h2>INSERT COIN<br>TO CONTINUE</h2>
        <p>Got a security assessment, a bug bounty collaboration or an incident that needs investigating? Let's talk.</p>
        ${s.email ? `<a class="btn btn-pac" href="mailto:${esc(s.email)}"><i class="fa-solid fa-envelope"></i> ${esc(s.email)}</a>` : ''}
        <div class="socials">${socialLinks()}</div>
      </div></section>`;
  }

  function charCard() {
    const s = SITE.settings;
    return `<div class="maze-box char-card">
      <p class="label">— CHARACTER SELECT —</p>
      <div class="char-avatar">${s.avatar ? `<img src="${esc(s.avatar)}" alt="${esc(s.name)}">` : '<span class="pac"></span>'}</div>
      <ul class="char-stats">
        <li><span>PLAYER</span><span>${esc(s.name)}</span></li>
        <li><span>CLASS</span><span>${esc(s.title)}</span></li>
        ${s.location ? `<li><span>REGION</span><span>${esc(s.location)}</span></li>` : ''}
        <li><span>WRITEUPS</span><span>${SITE.writeups.length}</span></li>
        <li><span>BONUS ITEMS</span><span>${SITE.certificates.length}</span></li>
      </ul>
      <div class="ghost-row">${ghostRow(28)}</div>
    </div>`;
  }

  // ------------------------------------------------------------ views
  function viewHome() {
    const s = SITE.settings;
    const writeups = [...SITE.writeups].sort(byDate);
    const latest = [...writeups.filter((w) => w.featured), ...writeups.filter((w) => !w.featured)].slice(0, 3);
    const projects = [...SITE.projects].sort(byDate);
    const featured = [...projects.filter((p) => p.featured), ...projects.filter((p) => !p.featured)].slice(0, 3);

    app.innerHTML = `
    <section class="hero container">
      <div class="hero-grid">
        <div class="hero-text">
          <p class="p1">PLAYER 1 · READY!</p>
          <h1 class="hero-name">${esc(s.name)}</h1>
          <p class="hero-role">&gt; <span id="typed"></span><span class="caret">█</span></p>
          <p class="hero-tagline">${esc(s.tagline)}</p>
          ${s.available ? `<p class="status"><span class="pellet-live"></span>${esc(s.availableText)}</p><br>` : ''}
          <div class="hero-cta">
            <a class="btn btn-pac" href="/writeups">▶ PRESS START</a>
            <a class="btn btn-cyan" href="#contact">INSERT COIN</a>
            ${s.resume ? `<a class="btn btn-pink" href="${esc(s.resume)}" target="_blank" rel="noopener"><i class="fa-solid fa-file-arrow-down"></i> CV</a>` : ''}
          </div>
          <div class="socials">${socialLinks()}</div>
        </div>
        ${charCard()}
      </div>
      <div class="stage"><canvas id="intermission"></canvas></div>
    </section>

    <section class="section container">
      ${secHead('SCOREBOARD', COLORS.clyde)}
      <div class="scoreboard">
        ${[[SITE.writeups.length, 'WRITEUPS', COLORS.blinky], [SITE.projects.length, 'PROJECTS', COLORS.pinky], [SITE.certificates.length, 'CERTIFICATES', COLORS.inky], [SITE.skills.length, 'SKILLS', COLORS.clyde]]
          .map(([n, l, c]) => `<div class="maze-box score-box reveal">${ghostSVG(c, 30)}<b data-count="${n}">0</b><span>${l}</span></div>`).join('')}
      </div>
    </section>

    <section class="section container">
      ${secHead('LATEST WRITEUPS', COLORS.blinky, '/writeups')}
      ${latest.length ? `<div class="grid">${latest.map(writeupCard).join('')}</div>` : emptyMsg('NO WRITEUPS YET')}
    </section>

    <section class="section container">
      ${secHead('PROJECTS', COLORS.pinky, '/projects')}
      ${featured.length ? `<div class="grid">${featured.map(projectCard).join('')}</div>` : emptyMsg('NO PROJECTS YET')}
    </section>

    ${SITE.certificates.length ? `<section class="section container">
      ${secHead('BONUS ITEMS', COLORS.inky, '/certificates')}
      <div class="grid">${SITE.certificates.slice(0, 3).map(certCard).join('')}</div>
    </section>` : ''}

    ${contactBlock()}`;

    live.push(new window.Intermission($('#intermission')));
    typeRoles(s.roles && s.roles.length ? s.roles : [s.title]);
  }

  function viewAbout() {
    const s = SITE.settings;
    app.innerHTML = `
    <section class="container page-head"><h1>${ghostSVG(COLORS.pac, 34)} ABOUT ME</h1><p>${esc(s.tagline)}</p></section>
    <section class="section container" style="padding-top:30px">
      <div class="about-grid">
        <div class="maze-box about-text prose reveal">${SITE.aboutHtml}
          <div class="post-links">
            ${s.resume ? `<a class="btn btn-pac" href="${esc(s.resume)}" target="_blank" rel="noopener"><i class="fa-solid fa-file-arrow-down"></i> DOWNLOAD CV</a>` : ''}
            ${s.email ? `<a class="btn btn-cyan" href="mailto:${esc(s.email)}"><i class="fa-solid fa-envelope"></i> EMAIL ME</a>` : ''}
          </div>
        </div>
        ${charCard()}
      </div>
    </section>
    ${SITE.skills.length ? `<section class="section container">${secHead('POWER-UPS', COLORS.inky)}${skillsBlock()}</section>` : ''}
    ${SITE.experience.length ? `<section class="section container">${secHead('EXPERIENCE', COLORS.blinky)}${experienceBlock()}</section>` : ''}
    ${contactBlock()}`;
  }

  function viewWriteups() {
    const params = new URLSearchParams(location.search);
    let cat = params.get('category') || 'ALL';
    let tag = params.get('tag') || '';
    let q = '';
    const all = [...SITE.writeups].sort(byDate);
    const cats = ['ALL', ...new Set(all.map((w) => w.category).filter(Boolean))];

    app.innerHTML = `
    <section class="container page-head"><h1>${ghostSVG(COLORS.blinky, 34)} WRITEUPS</h1>
      <p>Bug bounty reports, CTF walkthroughs and DFIR investigations. Each ghost colour is a category.</p></section>
    <section class="container">
      <div class="filters" id="filters">
        ${cats.map((c) => `<button class="chip" data-cat="${esc(c)}" style="--accent:${c === 'ALL' ? COLORS.pac : catColor(c)}">${c === 'ALL' ? '<span class="pac" style="--s:12px"></span>' : ghostSVG(catColor(c), 14)} ${esc(c).toUpperCase()}</button>`).join('')}
        <label class="search"><i class="fa-solid fa-magnifying-glass" style="color:var(--pac)"></i><input id="q" placeholder="search the maze..." autocomplete="off"></label>
      </div>
      <div id="tag-info"></div>
      <div id="list"></div>
    </section>`;

    const draw = () => {
      $$('.chip', app).forEach((b) => b.classList.toggle('on', b.dataset.cat === cat));
      const ql = q.toLowerCase();
      const list = all.filter((w) => (cat === 'ALL' || w.category === cat)
        && (!tag || (w.tags || []).includes(tag))
        && (!ql || [w.title, w.summary, w.platform, ...(w.tags || [])].join(' ').toLowerCase().includes(ql)));
      $('#tag-info').innerHTML = tag ? `<p style="margin:-10px 0 20px">Filtered by tag <span class="tag">#${esc(tag)}</span> <a href="#" id="clear-tag" style="font-family:var(--pixel);font-size:8px;margin-left:8px">✕ CLEAR</a></p>` : '';
      $('#list').innerHTML = list.length ? `<div class="grid">${list.map(writeupCard).join('')}</div>` : emptyMsg('NO GHOSTS FOUND<br>TRY ANOTHER SEARCH');
      const ct = $('#clear-tag'); if (ct) ct.onclick = (e) => { e.preventDefault(); tag = ''; history.replaceState(null, '', '/writeups'); draw(); };
      reveal();
    };
    $('#filters').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) { cat = b.dataset.cat; draw(); } });
    $('#q').addEventListener('input', (e) => { q = e.target.value; draw(); });
    draw();
  }

  function viewProjects() {
    const list = [...SITE.projects].sort(byDate);
    app.innerHTML = `
    <section class="container page-head"><h1>${ghostSVG(COLORS.pinky, 34)} PROJECTS</h1><p>Tools, research and things I've built. Every project is a new level.</p></section>
    <section class="section container" style="padding-top:30px">
      ${list.length ? `<div class="grid">${list.map(projectCard).join('')}</div>` : emptyMsg('NO PROJECTS YET')}
    </section>`;
  }

  function viewCerts() {
    app.innerHTML = `
    <section class="container page-head"><h1>${fruitSVG(0, 36)} CERTIFICATES</h1><p>Bonus items collected along the way.</p></section>
    <section class="section container" style="padding-top:30px">
      ${SITE.certificates.length ? `<div class="grid">${SITE.certificates.map(certCard).join('')}</div>` : emptyMsg('NO BONUS ITEMS YET')}
    </section>`;
  }

  async function viewPost(kind, slugParam) {
    let item;
    if (STATIC_MODE && RAW_DATA) {
      const list = (RAW_DATA[kind] || []).filter((x) => x.published !== false).sort(byDate);
      const idx = list.findIndex((x) => x.slug === slugParam);
      if (idx < 0) return view404();
      const it = list[idx];
      const brief = (x) => (x ? { title: x.title, slug: x.slug } : null);
      item = { ...it, html: parseMd(it.content), readTime: calcReadTime(it.content), newer: brief(list[idx - 1]), older: brief(list[idx + 1]) };
    } else {
      try { item = await getJSON(`/api/${kind}/${encodeURIComponent(slugParam)}`); } catch (e) { return view404(); }
    }
    const isW = kind === 'writeups';
    const c = isW ? catColor(item.category) : COLORS.pac;
    const cover = isW ? item.cover : item.image;
    document.title = `${item.title} — ${SITE.settings.siteName || SITE.settings.name}`;
    app.innerHTML = `
    <article class="container">
      <a class="back" href="/${kind}">◂ BACK TO ${kind.toUpperCase()}</a>
      <header class="maze-box post-head" style="--accent:${c}">
        <div class="card-meta">
          ${isW ? `<span class="badge">${ghostSVG(c, 12)} ${esc(item.category || 'WRITEUP')}</span>` : `<span class="badge">${ghostSVG(COLORS.pinky, 12)} PROJECT</span>`}
          ${item.difficulty ? `<span class="diff diff-${slug(item.difficulty)}">${esc(item.difficulty)}</span>` : ''}
          ${item.platform ? `<span class="meta-dim">${esc(item.platform)}</span>` : ''}
          ${item.published === false ? '<span class="diff diff-hard">DRAFT</span>' : ''}
        </div>
        <h1>${esc(item.title)}</h1>
        ${item.summary ? `<p class="summary">${esc(item.summary)}</p>` : ''}
        <div class="post-meta">
          ${item.date ? `<span><i class="fa-regular fa-calendar"></i>${fmtDate(item.date)}</span>` : ''}
          <span><i class="fa-regular fa-clock"></i>${item.readTime} MIN READ</span>
          <span><i class="fa-solid fa-user-secret"></i>${esc(SITE.settings.name)}</span>
        </div>
        ${(item.tags || []).length ? `<div class="tags">${item.tags.map((t) => isW ? `<a class="tag" href="/writeups?tag=${encodeURIComponent(t)}">#${esc(t)}</a>` : `<span class="tag">${esc(t)}</span>`).join('')}</div>` : ''}
        ${!isW && (item.github || item.demo) ? `<div class="post-links">
          ${item.github ? `<a class="btn btn-pac btn-sm" href="${safeUrl(item.github)}" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i> SOURCE</a>` : ''}
          ${item.demo ? `<a class="btn btn-cyan btn-sm" href="${safeUrl(item.demo)}" target="_blank" rel="noopener"><i class="fa-solid fa-play"></i> LIVE DEMO</a>` : ''}</div>` : ''}
      </header>
      ${cover ? `<div class="post-cover"><img src="${esc(cover)}" alt=""></div>` : ''}
      <div class="post-layout" id="post-layout">
        <aside class="maze-box toc" id="toc"></aside>
        <div class="prose" id="prose">${item.html}</div>
      </div>
      <nav class="post-nav">
        ${item.older ? `<a class="maze-box prev" href="/${kind}/${encodeURIComponent(item.older.slug)}"><span>◂ PREVIOUS</span>${esc(item.older.title)}</a>` : '<span></span>'}
        ${item.newer ? `<a class="maze-box next" href="/${kind}/${encodeURIComponent(item.newer.slug)}"><span>NEXT ▸</span>${esc(item.newer.title)}</a>` : ''}
      </nav>
    </article>`;
    enhanceProse($('#prose'));
    buildToc();
    readProgress();
  }

  function viewPlay() {
    app.innerHTML = `
    <section class="container page-head" style="text-align:center"><h1 style="justify-content:center"><span class="pac" style="--s:30px"></span> ARCADE MODE</h1>
      <p style="margin:0 auto">Take a break from hunting bugs — hunt some ghosts instead.</p></section>
    <section class="section container" style="padding-top:30px">
      <div class="maze-box play-wrap">
        <div class="play-hud"><span class="c-red">SCORE<b id="g-score">0</b></span><span class="c-cyan">HIGH<b id="g-best">0</b></span><span class="lives" id="g-lives"></span></div>
        <canvas id="game"></canvas>
        <div class="dpad">
          <button class="up" data-d="up" aria-label="Up">▲</button><button class="left" data-d="left" aria-label="Left">◀</button>
          <button class="down" data-d="down" aria-label="Down">▼</button><button class="right" data-d="right" aria-label="Right">▶</button>
        </div>
      </div>
      <p class="play-hint">ARROWS / WASD TO MOVE · SWIPE ON MOBILE<br>P = PAUSE · ENTER = START / RESTART</p>
    </section>`;
    const game = new window.PacGame($('#game'), {
      onScore: (score, best, lives) => {
        $('#g-score').textContent = score; $('#g-best').textContent = best;
        $('#g-lives').innerHTML = Array.from({ length: Math.max(0, lives) }, () => '<span class="pac" style="--s:12px"></span>').join('');
        updateHud();
      },
    });
    $$('.dpad button', app).forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); game.press(b.dataset.d); }));
    live.push(game);
  }

  function view404() {
    document.title = `GAME OVER — ${SITE.settings.name}`;
    app.innerHTML = `<section class="container gameover">
      <div class="ghost-row">${ghostRow(44)}</div>
      <h1>GAME OVER</h1><p>THIS PAGE WAS EATEN BY A GHOST</p>
      <p>CONTINUE? <span class="count" id="count">9</span></p>
      <div><a class="btn btn-pac" href="/">▶ CONTINUE</a></div></section>`;
    let n = 9;
    const iv = setInterval(() => { n -= 1; const el = $('#count'); if (el) el.textContent = n; if (n <= 0) { clearInterval(iv); navigate('/'); } }, 1000);
    live.push({ destroy: () => clearInterval(iv) });
  }

  const emptyMsg = (m) => `<div class="maze-box empty">${ghostSVG(COLORS.fright, 46)}<br>${m}</div>`;

  // ------------------------------------------------------------ effects
  function typeRoles(roles) {
    const el = $('#typed'); if (!el) return;
    let r = 0; let i = 0; let del = false; let tm;
    const tick = () => {
      const word = roles[r % roles.length];
      el.textContent = word.slice(0, i);
      if (!del && i < word.length) { i++; tm = setTimeout(tick, 70); } else if (!del) { del = true; tm = setTimeout(tick, 1600); } else if (i > 0) { i--; tm = setTimeout(tick, 35); } else { del = false; r++; tm = setTimeout(tick, 300); }
    };
    tick();
    live.push({ destroy: () => clearTimeout(tm) });
  }

  let io;
  function reveal() {
    io ||= new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target; el.classList.add('in'); io.unobserve(el);
      $$('.skill-fill', el).forEach((f) => { f.style.width = f.dataset.w + '%'; });
      $$('[data-count]', el.parentElement || el).forEach(countUp);
    }), { threshold: 0.12 });
    $$('.reveal:not(.in)').forEach((el) => io.observe(el));
  }
  function countUp(el) {
    if (el.dataset.done) return; el.dataset.done = 1;
    const to = Number(el.dataset.count) || 0; const t0 = performance.now();
    const step = (t) => { const p = Math.min(1, (t - t0) / 900); el.textContent = pad(Math.round(to * p), 2); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  function enhanceProse(root) {
    if (!root) return;
    $$('pre', root).forEach((pre) => {
      const b = document.createElement('button'); b.className = 'copy-btn'; b.textContent = 'COPY';
      b.onclick = () => { navigator.clipboard.writeText(pre.innerText.replace(/COPY$/, '').trim()).then(() => { b.textContent = 'COPIED!'; setTimeout(() => { b.textContent = 'COPY'; }, 1400); }); };
      pre.appendChild(b);
    });
    $$('a[href^="http"]', root).forEach((a) => { a.target = '_blank'; a.rel = 'noopener'; });
    $$('img', root).forEach((img) => { img.loading = 'lazy'; img.dataset.zoom = 1; });
    const hl = () => { if (window.hljs) $$('pre code', root).forEach((c) => window.hljs.highlightElement(c)); };
    if (window.hljs) hl(); else window.addEventListener('load', hl, { once: true });
  }

  function buildToc() {
    const prose = $('#prose'); const toc = $('#toc');
    const hs = $$('h2, h3', prose);
    if (hs.length < 2) { toc.remove(); $('#post-layout').classList.add('no-toc'); return; }
    const used = {};
    hs.forEach((h) => { let id = slug(h.textContent) || 'section'; if (used[id]) id += '-' + used[id]++; else used[id] = 1; h.id = id; });
    toc.innerHTML = `<h4>— MAP —</h4>${hs.map((h) => `<a href="#${h.id}" class="${h.tagName.toLowerCase()}">${esc(h.textContent)}</a>`).join('')}`;
    toc.addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); document.getElementById(a.getAttribute('href').slice(1))?.scrollIntoView({ behavior: 'smooth' }); });
    const links = $$('a', toc);
    const obs = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting) { links.forEach((l) => l.classList.toggle('active', l.getAttribute('href') === '#' + en.target.id)); }
    }), { rootMargin: '-20% 0px -70% 0px' });
    hs.forEach((h) => obs.observe(h));
    live.push({ destroy: () => obs.disconnect() });
  }

  function readProgress() {
    const bar = $('#readbar'); const eat = $('.rb-eaten', bar); const pac = $('.rb-pac', bar);
    bar.hidden = false;
    const on = () => {
      const h = document.documentElement; const max = h.scrollHeight - h.clientHeight;
      const p = max > 0 ? Math.min(1, h.scrollTop / max) : 1;
      eat.style.width = (p * 100) + '%'; pac.style.left = `calc(${p * 100}% - ${p * 16}px)`;
    };
    on(); window.addEventListener('scroll', on, { passive: true });
    live.push({ destroy: () => { window.removeEventListener('scroll', on); bar.hidden = true; } });
  }

  // ------------------------------------------------------------ chrome
  function updateHud() {
    const best = Number(localStorage.getItem('pm_best')) || 0;
    $('#score').textContent = pad(best, 2);
    const hi = SITE.writeups.length * 1600 + SITE.projects.length * 800 + SITE.certificates.length * 400 + SITE.skills.length * 50;
    $('#hiscore').textContent = pad(Math.max(hi, best));
  }
  function renderChrome() {
    const s = SITE.settings;
    const brandRaw = String(s.siteName || 'YUTAEV').trim().toUpperCase();
    const parts = brandRaw.split(/[\s.]+/).filter(Boolean);
    $('#brand-name').innerHTML = parts.length > 1 ? `${esc(parts[0])}<em>.</em>${esc(parts.slice(1).join(''))}` : esc(brandRaw);
    $('#lives').innerHTML = '<span class="pac" style="--s:12px"></span>'.repeat(3);
    updateHud();
    $('#footer').innerHTML = `
      <div class="footer-maze"><span class="pac" style="--s:18px"></span>${[COLORS.blinky, COLORS.pinky, COLORS.inky, COLORS.clyde].map((c, i) => `<span class="fg" style="animation-delay:${(i + 1) * 0.45}s">${ghostSVG(c, 20)}</span>`).join('')}</div>
      <div class="container footer-inner">
        <p>© ${new Date().getFullYear()} <b>${esc(s.siteName || s.name)}</b> · ${esc(s.name)}<br>${esc(s.footerText || '')}</p>
        <div class="socials">${socialLinks()}</div>
        <p>CREDIT 01 · <a href="/play">PLAY ▸</a></p>
      </div>`;
  }

  // ------------------------------------------------------------ router
  const routes = [
    [/^\/$/, viewHome],
    [/^\/about\/?$/, viewAbout],
    [/^\/writeups\/?$/, viewWriteups],
    [/^\/writeups\/([^/]+)\/?$/, (s) => viewPost('writeups', s)],
    [/^\/projects\/?$/, viewProjects],
    [/^\/projects\/([^/]+)\/?$/, (s) => viewPost('projects', s)],
    [/^\/certificates\/?$/, viewCerts],
    [/^\/play\/?$/, viewPlay],
  ];

  async function render() {
    while (live.length) { try { live.pop().destroy(); } catch (e) { /* noop */ } }
    $('#nav-links').classList.remove('open');
    const p = location.pathname;
    document.title = `${SITE.settings.siteName || 'yutaev'} — ${SITE.settings.name}`;
    let matched = false;
    for (const [re, fn] of routes) {
      const m = p.match(re);
      if (m) { matched = true; await fn(...m.slice(1).map((x) => { try { return decodeURIComponent(x); } catch { return x; } })); break; }
    }
    if (!matched) view404();
    $$('#nav-links a').forEach((a) => {
      const href = a.getAttribute('href');
      a.classList.toggle('active', href === '/' ? p === '/' : p.startsWith(href));
    });
    if (location.hash) setTimeout(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 50);
    else window.scrollTo(0, 0);
    reveal();
  }

  function navigate(url) { history.pushState(null, '', url); render(); }

  document.addEventListener('click', (e) => {
    const zoom = e.target.closest('[data-zoom]');
    if (zoom) { const lb = $('#lightbox'); $('img', lb).src = zoom.src; lb.hidden = false; return; }
    const a = e.target.closest('a');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || /^\/(admin|uploads|api)/.test(url.pathname) || /\.\w{2,4}$/.test(url.pathname)) return;
    if (url.pathname === location.pathname && url.search === location.search && url.hash) {
      e.preventDefault(); document.getElementById(url.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }); return;
    }
    e.preventDefault(); navigate(url.pathname + url.search + url.hash);
  });
  window.addEventListener('popstate', render);
  $('#lightbox').addEventListener('click', () => { $('#lightbox').hidden = true; });
  $('#nav-toggle').addEventListener('click', () => $('#nav-links').classList.toggle('open'));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#lightbox').hidden = true; });

  // Konami code -> power pellet mode
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let kpos = 0;
  document.addEventListener('keydown', (e) => {
    kpos = (e.key === KONAMI[kpos]) ? kpos + 1 : (e.key === KONAMI[0] ? 1 : 0);
    if (kpos === KONAMI.length) { kpos = 0; document.body.classList.toggle('frightened'); toast(document.body.classList.contains('frightened') ? 'POWER PELLET ACTIVATED!' : 'GHOSTS RECOVERED'); }
  });

  // boot screen (once per session)
  function boot() {
    const b = $('#boot');
    if (sessionStorage.getItem('pm_booted') || matchMedia('(prefers-reduced-motion: reduce)').matches) { b.remove(); return; }
    sessionStorage.setItem('pm_booted', 1);
    const done = () => { b.classList.add('hide'); setTimeout(() => b.remove(), 450); };
    b.addEventListener('click', done); setTimeout(done, 1700);
  }

  (async function init() {
    boot();
    try {
      const r = await fetch('/api/site', { credentials: 'same-origin' });
      const ct = r.headers.get('content-type') || '';
      if (r.ok && ct.includes('application/json')) {
        SITE = await r.json();
      } else {
        throw new Error('Static host');
      }
    } catch {
      try {
        const raw = await getJSON(`/data/site.json?t=${Date.now()}`);
        RAW_DATA = raw;
        STATIC_MODE = true;
        const pubList = (arr) => (arr || [])
          .filter((x) => x.published !== false)
          .map(({ content, ...rest }) => ({ ...rest, readTime: calcReadTime(content) }));
        SITE = {
          settings: raw.settings || {},
          aboutHtml: parseMd(raw.settings?.about || ''),
          socials: raw.socials || [],
          skills: raw.skills || [],
          experience: raw.experience || [],
          certificates: raw.certificates || [],
          projects: pubList(raw.projects),
          writeups: pubList(raw.writeups),
        };
      } catch (e) {
        app.innerHTML = '<section class="container gameover"><h1>ERROR</h1><p>COULD NOT LOAD THE MAZE. REFRESH TO RETRY.</p></section>';
        return;
      }
    }
    renderChrome();
    render();
  })();
})();
