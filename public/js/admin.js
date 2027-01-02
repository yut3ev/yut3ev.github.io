/* Pac-Man Admin Dashboard — Dual Mode (Local Express API or GitHub Pages Contents API) */
(function () {
  // Clickjacking defense (GitHub Pages does not allow X-Frame-Options headers)
  if (window.top !== window.self) {
    try { window.top.location = window.self.location; } catch {
      document.documentElement.innerHTML = '';
      return;
    }
  }
  const { ghostSVG, COLORS } = window.PacSprites;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => {
    const s = String(u ?? '').trim();
    if (!s) return '#';
    if (/^(https?:\/\/|\/)/i.test(s) && !/^\/\//.test(s)) return esc(s);
    return '#';
  };
  const sanitizeHtml = (html) => (window.DOMPurify ? window.DOMPurify.sanitize(String(html || ''), { USE_PROFILES: { html: true } }) : esc(html || ''));
  const fmtBytes = (b) => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(2) + ' MB';

  const GH_DATA_PATH = 'public/data/site.json';
  const GH_UPLOADS_DIR = 'public/uploads';
  const GH_STORE_KEY = 'pm_gh_auth';
  const TEL_STORE_KEY = 'pm_telemetry_key';

  let MODE = 'local'; // 'local' | 'github'
  let GH = { repo: 'yut3ev/yut3ev.github.io', branch: 'main', token: '', sha: '' };
  let DATA = null;
  let TAB = 'dashboard';
  let UPLOADS = [];
  let DRAFT_TIMER = null;

  const FIELDS = {
    projects: ['title', 'slug', 'summary', 'content', 'tags', 'image', 'github', 'demo', 'date', 'featured', 'published'],
    writeups: ['title', 'slug', 'summary', 'content', 'title_ar', 'summary_ar', 'content_ar', 'category', 'platform', 'difficulty', 'tags', 'cover', 'date', 'series', 'seriesOrder', 'featured', 'published'],
    certificates: ['title', 'issuer', 'date', 'credentialId', 'url', 'image'],
    hof: ['company', 'title', 'cve', 'severity', 'bounty', 'date', 'url', 'logo', 'notes'],
    platforms: ['name', 'handle', 'rank', 'stats', 'url', 'color', 'icon', 'embedUrl'],
    socials: ['platform', 'url', 'icon'],
    skills: ['name', 'category', 'level'],
    experience: ['role', 'company', 'period', 'description', 'url'],
  };
  const SLUGGED = new Set(['projects', 'writeups']);
  const COLLECTIONS = ['projects', 'writeups', 'certificates', 'hof', 'platforms', 'socials', 'skills', 'experience'];

  const TABS = [
    { id: 'dashboard', label: 'DASHBOARD', icon: 'fa-solid fa-gauge-high', color: COLORS.pac },
    { id: 'profile', label: 'PROFILE & TEXTS', icon: 'fa-solid fa-user-astronaut', color: COLORS.inky },
    { id: 'analytics', label: 'ANALYTICS & SECURITY', icon: 'fa-solid fa-chart-line', color: '#3dff7a' },
    { id: 'writeups', label: 'WRITEUPS', icon: 'fa-solid fa-skull-crossbones', color: COLORS.blinky, col: 'writeups' },
    { id: 'projects', label: 'PROJECTS', icon: 'fa-solid fa-code', color: COLORS.pinky, col: 'projects' },
    { id: 'hof', label: 'HALL OF FAME', icon: 'fa-solid fa-shield-halved', color: COLORS.clyde, col: 'hof' },
    { id: 'platforms', label: 'PLATFORMS', icon: 'fa-solid fa-gamepad', color: '#3dff7a', col: 'platforms' },
    { id: 'certificates', label: 'CERTIFICATES', icon: 'fa-solid fa-award', color: COLORS.inky, col: 'certificates' },
    { id: 'socials', label: 'SOCIALS', icon: 'fa-solid fa-share-nodes', color: COLORS.clyde, col: 'socials' },
    { id: 'skills', label: 'SKILLS', icon: 'fa-solid fa-bolt', color: COLORS.pac, col: 'skills' },
    { id: 'experience', label: 'EXPERIENCE', icon: 'fa-solid fa-briefcase', color: COLORS.inky, col: 'experience' },
    { id: 'uploads', label: 'MEDIA / UPLOADS', icon: 'fa-solid fa-images', color: COLORS.pinky },
    { id: 'security', label: 'SECURITY & BACKUP', icon: 'fa-solid fa-shield-halved', color: COLORS.clyde },
  ];

  const SOCIAL_PRESETS = [
    { label: 'GitHub', icon: 'fa-brands fa-github' },
    { label: 'LinkedIn', icon: 'fa-brands fa-linkedin-in' },
    { label: 'X / Twitter', icon: 'fa-brands fa-x-twitter' },
    { label: 'HackerOne', icon: 'fa-solid fa-bug' },
    { label: 'Bugcrowd', icon: 'fa-solid fa-shield-virus' },
    { label: 'TryHackMe', icon: 'fa-solid fa-flag' },
    { label: 'HackTheBox', icon: 'fa-solid fa-cube' },
    { label: 'Medium', icon: 'fa-brands fa-medium' },
    { label: 'YouTube', icon: 'fa-brands fa-youtube' },
    { label: 'Telegram', icon: 'fa-brands fa-telegram' },
    { label: 'Discord', icon: 'fa-brands fa-discord' },
    { label: 'Website', icon: 'fa-solid fa-globe' },
  ];

  // ------------------------------------------------------------ helpers
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
  const toTags = (v) => (Array.isArray(v) ? v : String(v || '').split(','))
    .map((t) => String(t).trim().replace(/^#/, '')).filter(Boolean).slice(0, 20);
  function slugify(s) {
    return String(s || '').toLowerCase().normalize('NFKD')
      .replace(/[^\p{L}\p{N}\s-]/gu, '').trim()
      .replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'item';
  }
  function uniqueSlug(col, base, selfId) {
    let s = base; let n = 2;
    while ((DATA[col] || []).some((x) => x.slug === s && x.id !== selfId)) s = `${base}-${n++}`;
    return s;
  }
  function cleanItem(col, body = {}, existing = {}) {
    const out = {};
    for (const f of FIELDS[col]) {
      if (!(f in body)) continue;
      let v = body[f];
      if (f === 'tags') v = toTags(v);
      else if (f === 'featured' || f === 'published') v = Boolean(v);
      else if (f === 'level') v = Math.max(0, Math.min(100, Number(v) || 0));
      else if (f === 'seriesOrder') v = Math.max(0, parseInt(v, 10) || 0);
      else v = typeof v === 'string' ? v : String(v ?? '');
      out[f] = v;
    }
    if (SLUGGED.has(col)) {
      const raw = 'slug' in body ? body.slug : existing.slug;
      out.slug = uniqueSlug(col, slugify(raw || out.title || existing.title), existing.id);
      if (!('published' in out) && existing.published === undefined) out.published = true;
    }
    return out;
  }

  function toBase64Utf8(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  }
  function fromBase64Utf8(b64) {
    const bin = atob(String(b64 || '').replace(/\s/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => {
        const s = String(r.result || '');
        resolve(s.includes(',') ? s.split(',')[1] : s);
      };
      r.onerror = () => reject(new Error('Could not read file'));
      r.readAsDataURL(file);
    });
  }
  function safeFileName(name) {
    const m = String(name || 'file').match(/\.([a-z0-9]{1,8})$/i);
    const ext = m ? '.' + m[1].toLowerCase() : '';
    const base = String(name || 'file').replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'file';
    return `${Date.now()}-${base}${ext}`;
  }

  function toast(msg, isErr = false) {
    const t = $('#toast');
    t.textContent = msg;
    t.style.borderColor = isErr ? COLORS.blinky : COLORS.wall;
    t.style.color = isErr ? COLORS.blinky : COLORS.pac;
    t.classList.add('show');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => t.classList.remove('show'), 2800);
  }

  // ------------------------------------------------------------ GitHub API helpers
  function loadSavedGh() {
    try {
      const raw = sessionStorage.getItem(GH_STORE_KEY) || localStorage.getItem(GH_STORE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }
  function saveGhAuth(obj, remember) {
    const s = JSON.stringify({ repo: obj.repo, branch: obj.branch, token: obj.token });
    sessionStorage.setItem(GH_STORE_KEY, s);
    if (remember) localStorage.setItem(GH_STORE_KEY, s);
    else localStorage.removeItem(GH_STORE_KEY);
  }
  function clearGhAuth() {
    sessionStorage.removeItem(GH_STORE_KEY);
    localStorage.removeItem(GH_STORE_KEY);
    GH.token = '';
    GH.sha = '';
  }
  async function ghReq(path, opts = {}) {
    const r = await fetch(`https://api.github.com${path}`, {
      ...opts,
      headers: {
        Authorization: `Bearer ${GH.token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
        ...(opts.headers || {}),
      },
    });
    if (r.status === 401) {
      clearGhAuth();
      showLogin();
      throw new Error('GitHub token is invalid or expired');
    }
    const ct = r.headers.get('content-type') || '';
    const data = ct.includes('application/json') ? await r.json() : await r.text();
    if (!r.ok) {
      const msg = (data && data.message) ? data.message : `GitHub HTTP ${r.status}`;
      throw new Error(msg);
    }
    return data;
  }
  async function ghLoadSite() {
    const repoInfo = await ghReq(`/repos/${GH.repo}`);
    if (repoInfo?.permissions && repoInfo.permissions.push !== true) {
      throw new Error('This token does not have write (push) permission on this repository. Grant Contents: Read and write.');
    }
    const file = await ghReq(`/repos/${GH.repo}/contents/${GH_DATA_PATH}?ref=${encodeURIComponent(GH.branch)}`);
    GH.sha = file.sha;
    const parsed = JSON.parse(fromBase64Utf8(file.content));
    parsed.settings ||= {};
    for (const c of COLLECTIONS) if (!Array.isArray(parsed[c])) parsed[c] = [];
    parsed.meta = { github: true };
    return parsed;
  }
  async function ghSaveSite(message) {
    const { meta, auth, ...clean } = DATA;
    const res = await ghReq(`/repos/${GH.repo}/contents/${GH_DATA_PATH}`, {
      method: 'PUT',
      body: JSON.stringify({
        message: message || 'chore(admin): update site content',
        content: toBase64Utf8(JSON.stringify(clean, null, 2) + '\n'),
        sha: GH.sha || undefined,
        branch: GH.branch,
      }),
    });
    if (res?.content?.sha) GH.sha = res.content.sha;
    return res;
  }

  // ------------------------------------------------------------ Unified API
  async function localApi(url, opts = {}) {
    const method = (opts.method || 'GET').toUpperCase();
    const headers = { ...(opts.headers || {}) };
    if (method !== 'GET') headers['X-Requested-With'] = 'pacman';
    let body = opts.body;
    if (body && !(body instanceof FormData) && typeof body !== 'string') {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(body);
    }
    const r = await fetch(url, { ...opts, method, headers, body, credentials: 'same-origin' });
    if (r.status === 401 && url !== '/api/login') {
      showLogin();
      throw new Error('Session expired — please login again');
    }
    const ct = r.headers.get('content-type') || '';
    const payload = ct.includes('application/json') ? await r.json() : await r.text();
    if (!r.ok) throw new Error(payload?.error || `HTTP ${r.status}`);
    return payload;
  }

  async function api(url, opts = {}) {
    if (MODE === 'local') return localApi(url, opts);

    // GitHub Pages mode emulator backed by GitHub Contents API
    const method = (opts.method || 'GET').toUpperCase();
    const body = opts.body && typeof opts.body === 'string' ? JSON.parse(opts.body) : opts.body;

    if (url === '/api/admin/preview' && method === 'POST') {
      const raw = window.marked ? window.marked.parse(String(body?.markdown || ''), { gfm: true }) : `<pre>${esc(body?.markdown || '')}</pre>`;
      return { html: sanitizeHtml(raw) };
    }
    if (url === '/api/admin/settings' && method === 'PUT') {
      const allowed = ['siteName', 'name', 'title', 'roles', 'tagline', 'about', 'avatar', 'location', 'education', 'email', 'resume', 'available', 'availableText', 'seoDescription', 'footerText', 'siteUrl', 'telemetryUrl', 'pgpFingerprint', 'pgpPublicKey', 'securityExpires', 'giscusEnabled', 'giscusRepo', 'giscusRepoId', 'giscusCategory', 'giscusCategoryId'];
      for (const k of allowed) {
        if (!(k in body)) continue;
        let v = body[k];
        if (k === 'roles') v = (Array.isArray(v) ? v : String(v || '').split('\n')).map((s) => String(s).trim()).filter(Boolean);
        else if (k === 'available' || k === 'giscusEnabled') v = Boolean(v);
        else v = String(v ?? '');
        DATA.settings[k] = v;
      }
      await ghSaveSite('chore(admin): update profile settings');
      return DATA.settings;
    }
    if (url === '/api/admin/uploads' && method === 'GET') {
      try {
        const items = await ghReq(`/repos/${GH.repo}/contents/${GH_UPLOADS_DIR}?ref=${encodeURIComponent(GH.branch)}`);
        if (!Array.isArray(items)) return [];
        return items.filter((f) => f.type === 'file' && f.name !== '.gitkeep')
          .map((f) => ({ name: f.name, sha: f.sha, url: `/uploads/${f.name}`, size: f.size || 0 }))
          .sort((a, b) => b.name.localeCompare(a.name));
      } catch (e) {
        if (String(e.message).includes('Not Found')) return [];
        throw e;
      }
    }
    if (url.startsWith('/api/admin/uploads/') && method === 'DELETE') {
      const name = decodeURIComponent(url.slice('/api/admin/uploads/'.length));
      const found = UPLOADS.find((x) => x.name === name);
      if (!found?.sha) throw new Error('File SHA not found — reload Media tab');
      await ghReq(`/repos/${GH.repo}/contents/${GH_UPLOADS_DIR}/${encodeURIComponent(name)}`, {
        method: 'DELETE',
        body: JSON.stringify({ message: `chore(admin): delete ${name}`, sha: found.sha, branch: GH.branch }),
      });
      return { ok: true };
    }
    if (url === '/api/admin/import' && method === 'POST') {
      if (typeof body !== 'object' || !body.settings) throw new Error('Invalid backup file');
      DATA.settings = body.settings;
      for (const c of COLLECTIONS) {
        if (Array.isArray(body[c])) DATA[c] = body[c].map((x) => ({ ...x, id: x.id || uuid() }));
      }
      await ghSaveSite('chore(admin): import backup JSON');
      return { ok: true };
    }
    const reorderM = url.match(/^\/api\/admin\/([a-z]+)\/reorder$/);
    if (reorderM && method === 'POST') {
      const col = reorderM[1];
      const ids = Array.isArray(body?.ids) ? body.ids : [];
      const map = new Map(DATA[col].map((x) => [x.id, x]));
      DATA[col] = [...ids.map((i) => map.get(i)).filter(Boolean), ...DATA[col].filter((x) => !ids.includes(x.id))];
      await ghSaveSite(`chore(admin): reorder ${col}`);
      return DATA[col];
    }
    const itemM = url.match(/^\/api\/admin\/([a-z]+)\/([^/]+)$/);
    if (itemM) {
      const col = itemM[1];
      const id = decodeURIComponent(itemM[2]);
      if (method === 'PUT') {
        const i = DATA[col].findIndex((x) => x.id === id);
        if (i < 0) throw new Error('Not found');
        DATA[col][i] = { ...DATA[col][i], ...cleanItem(col, body, DATA[col][i]) };
        await ghSaveSite(`chore(admin): update ${col} item`);
        return DATA[col][i];
      }
      if (method === 'DELETE') {
        DATA[col] = DATA[col].filter((x) => x.id !== id);
        await ghSaveSite(`chore(admin): delete ${col} item`);
        return { ok: true };
      }
    }
    const createM = url.match(/^\/api\/admin\/([a-z]+)$/);
    if (createM && method === 'POST') {
      const col = createM[1];
      const item = { id: uuid(), ...cleanItem(col, body) };
      DATA[col].unshift(item);
      await ghSaveSite(`chore(admin): add ${col} item`);
      return item;
    }
    if (url === '/api/admin/data' && method === 'GET') {
      return ghLoadSite();
    }
    throw new Error(`Unsupported operation in GitHub mode: ${method} ${url}`);
  }

  async function uploadFile(file) {
    if (MODE === 'local') {
      const fd = new FormData();
      fd.append('file', file);
      return localApi('/api/admin/upload', { method: 'POST', body: fd });
    }
    const fname = safeFileName(file.name);
    const b64 = await fileToBase64(file);
    await ghReq(`/repos/${GH.repo}/contents/${GH_UPLOADS_DIR}/${encodeURIComponent(fname)}`, {
      method: 'PUT',
      body: JSON.stringify({
        message: `chore(admin): upload ${fname}`,
        content: b64,
        branch: GH.branch,
      }),
    });
    return { url: `/uploads/${fname}`, name: fname };
  }

  // ------------------------------------------------------------ view state
  function showLogin() {
    $('#dash-view').hidden = true;
    $('#login-view').hidden = false;
    const isGh = MODE === 'github';
    $('#login-form').hidden = isGh;
    $('#gh-login-form').hidden = !isGh;
    $('#login-sub').textContent = isGh ? 'CONNECT WITH GITHUB TOKEN' : 'INSERT PASSWORD TO CONTINUE';
    $('#login-err').hidden = true;
    $('#gh-login-err').hidden = true;
    if (isGh) {
      const saved = loadSavedGh();
      if (saved) {
        $('#gh-repo').value = saved.repo || 'yut3ev/yut3ev.github.io';
        $('#gh-branch').value = saved.branch || 'main';
      }
    } else {
      $('#login-pw').value = '';
    }
  }

  function showDash() {
    $('#login-view').hidden = true;
    $('#dash-view').hidden = false;
    const badge = $('#mode-badge');
    badge.hidden = false;
    badge.textContent = MODE === 'github' ? 'GITHUB PAGES' : 'LOCAL';
    badge.classList.toggle('gh', MODE === 'github');
    $('#pw-warn').hidden = MODE === 'github' || !DATA?.meta?.initialPassword;
    renderNav();
    renderTab();
    resetIdle();
  }

  function openModal(title, html) {
    $('#modal-title').textContent = title;
    $('#modal-body').innerHTML = html;
    $('#modal').hidden = false;
  }
  function closeModal() {
    $('#modal').hidden = true;
    $('#modal-body').innerHTML = '';
  }

  function renderNav() {
    $('#adm-nav').innerHTML = TABS.map((t) => {
      const cnt = t.col ? (DATA[t.col]?.length || 0) : '';
      return `<button type="button" class="adm-tab ${t.id === TAB ? 'active' : ''}" data-tab="${t.id}" style="--tab-c:${t.color}">
        <i class="${t.icon}"></i><span>${t.label}</span>${cnt !== '' ? `<span class="count">${cnt}</span>` : ''}
      </button>`;
    }).join('');
    $('#adm-stats').textContent = `${DATA.writeups.length}W · ${DATA.projects.length}P · ${DATA.certificates.length}C`;
  }

  function goTab(id) {
    TAB = id;
    $('#sidebar').classList.remove('open');
    renderNav();
    renderTab();
    window.scrollTo(0, 0);
  }

  const savedToast = (base) => toast(MODE === 'github' ? `${base} — COMMITTED TO GITHUB (PAGES UPDATES IN ~30s)` : base);

  // ------------------------------------------------------------ reusable widgets
  function uploadField({ name, label, value = '', accept = 'image/*', hint = '' }) {
    const isImg = value && /\.(png|jpe?g|gif|webp|avif)$/i.test(value);
    const isPdf = value && /\.pdf$/i.test(value);
    return `<div class="field">
      <label>${esc(label)}</label>
      <div class="upload-row">
        <input type="text" name="${name}" value="${esc(value)}" placeholder="/uploads/... or https://...">
        <input type="file" class="hidden-file" data-upload-for="${name}" accept="${esc(accept)}">
        <button type="button" class="btn btn-cyan btn-sm" data-pick="${name}"><i class="fa-solid fa-upload"></i> UPLOAD</button>
      </div>
      ${hint ? `<span class="hint">${esc(hint)}</span>` : ''}
      <div class="upload-preview" data-prev-for="${name}">
        ${isImg ? `<img src="${safeUrl(value)}" alt="">` : isPdf ? `<a href="${safeUrl(value)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-file-pdf"></i> VIEW PDF</a>` : ''}
      </div>
    </div>`;
  }

  function bindUploadFields(root) {
    $$('[data-pick]', root).forEach((btn) => {
      const target = btn.dataset.pick;
      const fileInp = root.querySelector(`[data-upload-for="${target}"]`);
      const textInp = root.querySelector(`[name="${target}"]`);
      const prev = root.querySelector(`[data-prev-for="${target}"]`);
      const updatePrev = () => {
        const v = textInp.value.trim();
        if (!v) prev.innerHTML = '';
        else if (/\.pdf$/i.test(v)) prev.innerHTML = `<a href="${safeUrl(v)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-file-pdf"></i> VIEW PDF</a>`;
        else if (/^(\/|https?:\/\/)/i.test(v) && !/^\/\//.test(v)) prev.innerHTML = `<img src="${safeUrl(v)}" alt="">`;
        else prev.innerHTML = '';
      };
      textInp.addEventListener('input', updatePrev);
      btn.addEventListener('click', () => fileInp.click());
      fileInp.addEventListener('change', async () => {
        const file = fileInp.files[0];
        if (!file) return;
        btn.disabled = true;
        try {
          const res = await uploadFile(file);
          textInp.value = res.url;
          updatePrev();
          savedToast('FILE UPLOADED!');
        } catch (err) {
          toast(err.message, true);
        } finally {
          btn.disabled = false;
          fileInp.value = '';
        }
      });
    });
  }

  function mdEditor({ name, label, value = '' }) {
    return `<div class="field span-2">
      <label>${esc(label)}</label>
      <div class="md-box" data-md="${name}">
        <div class="md-bar">
          <div class="md-tabs">
            <button type="button" class="md-tab active" data-md-mode="write">WRITE</button>
            <button type="button" class="md-tab" data-md-mode="preview">PREVIEW</button>
          </div>
          <div class="md-tools">
            <button type="button" class="md-tool" data-ins="bold" title="Bold">B</button>
            <button type="button" class="md-tool" data-ins="h2" title="Heading">H2</button>
            <button type="button" class="md-tool" data-ins="code" title="Code block">{ }</button>
            <button type="button" class="md-tool" data-ins="mermaid" title="Mermaid Diagram"><i class="fa-solid fa-diagram-project"></i></button>
            <button type="button" class="md-tool" data-ins="link" title="Link"><i class="fa-solid fa-link"></i></button>
            <input type="file" class="hidden-file" data-md-file accept="image/*">
            <button type="button" class="md-tool" data-ins="img" title="Upload & insert image"><i class="fa-solid fa-image"></i> IMG</button>
          </div>
        </div>
        <textarea class="md-area" name="${name}" dir="auto" placeholder="Write using Markdown (English or Arabic)...">${esc(value)}</textarea>
        <div class="md-preview prose" dir="auto" hidden></div>
      </div>
    </div>`;
  }

  function bindMdEditors(root, onChange) {
    $$('[data-md]', root).forEach((box) => {
      const ta = box.querySelector('textarea');
      const prev = box.querySelector('.md-preview');
      const fileInp = box.querySelector('[data-md-file]');
      const insertAtCursor = (before, after = '', placeholder = '') => {
        const s = ta.selectionStart ?? ta.value.length;
        const e = ta.selectionEnd ?? s;
        const sel = ta.value.slice(s, e) || placeholder;
        ta.value = ta.value.slice(0, s) + before + sel + after + ta.value.slice(e);
        ta.focus();
        ta.selectionStart = s + before.length;
        ta.selectionEnd = s + before.length + sel.length;
        ta.dispatchEvent(new Event('input', { bubbles: true }));
      };
      const uploadAndInsert = async (file) => {
        if (!file || !file.type.startsWith('image/')) return;
        toast('UPLOADING IMAGE...');
        try {
          const res = await uploadFile(file);
          insertAtCursor(`\n![${(file.name || 'image').replace(/\.[^.]+$/, '')}](${res.url})\n`);
          savedToast('IMAGE INSERTED!');
        } catch (err) {
          toast(err.message, true);
        }
      };
      box.querySelectorAll('[data-md-mode]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const mode = btn.dataset.mdMode;
          box.querySelectorAll('[data-md-mode]').forEach((b) => b.classList.toggle('active', b === btn));
          if (mode === 'write') {
            prev.hidden = true;
            ta.hidden = false;
          } else {
            ta.hidden = true;
            prev.hidden = false;
            prev.innerHTML = '<p style="color:var(--dim)">Rendering preview...</p>';
            try {
              const res = await api('/api/admin/preview', { method: 'POST', body: { markdown: ta.value } });
              prev.innerHTML = sanitizeHtml(res.html) || '<p style="color:var(--dim)"><em>Nothing to preview.</em></p>';
            } catch (err) {
              prev.innerHTML = `<p class="c-red">${esc(err.message)}</p>`;
            }
          }
        });
      });
      box.querySelectorAll('[data-ins]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = btn.dataset.ins;
          if (k === 'bold') insertAtCursor('**', '**', 'text');
          else if (k === 'h2') insertAtCursor('\n## ', '\n', 'Heading');
          else if (k === 'code') insertAtCursor('\n```bash\n', '\n```\n', 'command');
          else if (k === 'mermaid') insertAtCursor('\n```mermaid\nflowchart LR\n  A[Recon] --> B[Exploit]\n  B --> C[Report]\n', '\n```\n', '');
          else if (k === 'link') insertAtCursor('[', '](https://)', 'link text');
          else if (k === 'img') fileInp.click();
        });
      });
      fileInp.addEventListener('change', async () => {
        const file = fileInp.files[0];
        if (file) await uploadAndInsert(file);
        fileInp.value = '';
      });
      // Drag & drop image upload
      box.addEventListener('dragover', (e) => {
        e.preventDefault();
        box.classList.add('drag-over');
      });
      box.addEventListener('dragleave', () => box.classList.remove('drag-over'));
      box.addEventListener('drop', async (e) => {
        e.preventDefault();
        box.classList.remove('drag-over');
        const files = [...(e.dataTransfer?.files || [])].filter((f) => f.type.startsWith('image/'));
        for (const f of files) await uploadAndInsert(f);
      });
      // Clipboard paste image upload
      ta.addEventListener('paste', async (e) => {
        const imgs = [...(e.clipboardData?.files || [])].filter((f) => f.type.startsWith('image/'));
        if (!imgs.length) return;
        e.preventDefault();
        for (const f of imgs) await uploadAndInsert(f);
      });
      if (onChange) ta.addEventListener('input', onChange);
    });
  }

  function parseMarkdownFile(text, filename = '') {
    const out = { content: text.replace(/\r\n/g, '\n') };
    const fm = out.content.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
    if (fm) {
      const yaml = fm[1];
      out.content = fm[2].trimStart();
      let curKey = null;
      const lines = yaml.split('\n');
      for (const line of lines) {
        const listM = line.match(/^\s*-\s+(.+)$/);
        if (listM && curKey === 'tags') {
          out.tags = [...(out.tags || []), listM[1].trim().replace(/^["']|["']$/g, '')];
          continue;
        }
        const kv = line.match(/^([A-Za-z_][A-Za-z0-9_-]*):\s*(.*)$/);
        if (!kv) continue;
        const k = kv[1].toLowerCase();
        const raw = kv[2].trim();
        curKey = k;
        if (k === 'tags') {
          if (raw.startsWith('[') && raw.endsWith(']')) {
            out.tags = raw.slice(1, -1).split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
          } else if (raw) {
            out.tags = raw.split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
          } else {
            out.tags = [];
          }
        } else {
          const val = raw.replace(/^["']|["']$/g, '');
          if (k === 'description' || k === 'excerpt') out.summary = val;
          else if (k === 'image' || k === 'cover') out.cover = val;
          else out[k] = val;
        }
      }
    }
    if (!out.title) {
      const h1 = out.content.match(/^#\s+(.+)$/m);
      if (h1) out.title = h1[1].trim();
      else if (filename) out.title = filename.replace(/\.(md|markdown|txt)$/i, '').replace(/[-_]+/g, ' ');
    }
    return out;
  }

  // ------------------------------------------------------------ tab router
  function renderTab() {
    const panel = $('#panel');
    if (TAB === 'dashboard') return renderDashboard(panel);
    if (TAB === 'profile') return renderProfile(panel);
    if (TAB === 'analytics') return renderAnalytics(panel);
    if (TAB === 'writeups') return renderCollection(panel, 'writeups');
    if (TAB === 'projects') return renderCollection(panel, 'projects');
    if (TAB === 'certificates') return renderCollection(panel, 'certificates');
    if (TAB === 'hof') return renderCollection(panel, 'hof');
    if (TAB === 'platforms') return renderCollection(panel, 'platforms');
    if (TAB === 'socials') return renderCollection(panel, 'socials');
    if (TAB === 'skills') return renderCollection(panel, 'skills');
    if (TAB === 'experience') return renderCollection(panel, 'experience');
    if (TAB === 'uploads') return renderUploads(panel);
    if (TAB === 'security') return renderSecurity(panel);
  }

  // ------------------------------------------------------------ DASHBOARD HOME
  async function renderDashboard(panel) {
    const wPub = (DATA.writeups || []).filter((x) => x.published !== false).length;
    const wDraft = (DATA.writeups || []).length - wPub;
    const pPub = (DATA.projects || []).filter((x) => x.published !== false).length;
    const pDraft = (DATA.projects || []).length - pPub;
    const hofLen = (DATA.hof || []).length;
    const certLen = (DATA.certificates || []).length;
    const recentItems = [
      ...(DATA.writeups || []).map((x) => ({ ...x, _col: 'writeups' })),
      ...(DATA.projects || []).map((x) => ({ ...x, _col: 'projects' })),
    ].sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))).slice(0, 5);

    const repoSlug = (MODE === 'github' && GH.repo) ? GH.repo : 'yut3ev/yut3ev.github.io';

    panel.innerHTML = `
      <div class="panel-head">
        <div>
          <h1>${ghostSVG(COLORS.pac, 24)} DASHBOARD HOME</h1>
          <p>Welcome back, <b>${esc(DATA.settings?.name || 'Admin')}</b> — overview of your site, traffic &amp; deploys.</p>
        </div>
        <div class="panel-actions">
          <button type="button" class="btn btn-cyan btn-sm" id="dash-refresh"><i class="fa-solid fa-rotate"></i> REFRESH</button>
        </div>
      </div>

      <div class="stat-cards">
        <div class="maze-box stat-card" style="--stat-c:${COLORS.blinky}">
          <i class="fa-solid fa-skull-crossbones"></i>
          <b>${wPub} / ${wDraft}</b>
          <span>WRITEUPS (PUB / DRAFT)</span>
        </div>
        <div class="maze-box stat-card" style="--stat-c:${COLORS.pinky}">
          <i class="fa-solid fa-code"></i>
          <b>${pPub} / ${pDraft}</b>
          <span>PROJECTS (PUB / DRAFT)</span>
        </div>
        <div class="maze-box stat-card" style="--stat-c:${COLORS.clyde}">
          <i class="fa-solid fa-trophy"></i>
          <b>${hofLen} · ${certLen}</b>
          <span>HOF · CERTIFICATES</span>
        </div>
        <div class="maze-box stat-card" style="--stat-c:#3dff7a" id="dash-visits-card">
          <i class="fa-solid fa-chart-line"></i>
          <b id="dash-visits">—</b>
          <span id="dash-visits-lbl">VISITS (24H / 30D)</span>
        </div>
      </div>

      <div class="quick-bar">
        <button type="button" class="btn btn-pac btn-sm" id="qa-writeup"><i class="fa-solid fa-plus"></i> NEW WRITEUP</button>
        <button type="button" class="btn btn-pink btn-sm" id="qa-project"><i class="fa-solid fa-plus"></i> NEW PROJECT</button>
        <button type="button" class="btn btn-cyan btn-sm" id="qa-sync"><i class="fa-brands fa-github"></i> SYNC GITHUB REPOS</button>
        <button type="button" class="btn btn-red btn-sm" id="qa-hof"><i class="fa-solid fa-shield-halved"></i> ADD HOF</button>
        <button type="button" class="btn btn-cyan btn-sm" id="qa-analytics"><i class="fa-solid fa-chart-line"></i> ANALYTICS</button>
      </div>

      <div class="two-col">
        <div class="maze-box panel-card">
          <h2><i class="fa-brands fa-github"></i> GITHUB ACTIONS DEPLOYS</h2>
          <div id="dash-deploys"><p style="color:var(--dim);font-size:13px">Loading latest deployments...</p></div>
          <div style="margin-top:12px">
            <a href="https://github.com/${esc(repoSlug)}/actions" target="_blank" rel="noopener" class="btn btn-cyan btn-sm"><i class="fa-solid fa-up-right-from-square"></i> OPEN ACTIONS</a>
          </div>
        </div>

        <div class="maze-box panel-card">
          <h2><i class="fa-solid fa-clock-rotate-left"></i> RECENT CONTENT</h2>
          ${recentItems.length ? recentItems.map((it) => `
            <div class="deploy-row">
              <div class="deploy-info">
                <div class="deploy-title">${esc(it.title || 'Untitled')}</div>
                <div class="deploy-meta">${it._col.toUpperCase()} · ${esc(it.date || '')} · ${it.published === false ? 'DRAFT' : 'PUBLISHED'}</div>
              </div>
              <button type="button" class="icon-btn" data-qa-edit="${it._col}:${esc(it.id)}" title="Edit"><i class="fa-solid fa-pen"></i></button>
            </div>`).join('') : '<p style="color:var(--dim)">No items yet.</p>'}
        </div>
      </div>`;

    $('#dash-refresh').addEventListener('click', () => renderDashboard(panel));
    $('#qa-writeup').addEventListener('click', () => openItemModal('writeups', null));
    $('#qa-project').addEventListener('click', () => openItemModal('projects', null));
    $('#qa-hof').addEventListener('click', () => openItemModal('hof', null));
    $('#qa-sync').addEventListener('click', () => openGithubSyncModal());
    $('#qa-analytics').addEventListener('click', () => goTab('analytics'));
    $$('[data-qa-edit]', panel).forEach((b) => b.addEventListener('click', () => {
      const [col, id] = b.dataset.qaEdit.split(':');
      const it = (DATA[col] || []).find((x) => x.id === id);
      if (it) openItemModal(col, it);
    }));

    // Load live visits if telemetry key saved
    const tel = getTelAuth();
    if (tel?.url && tel?.key) {
      telReq(tel.url, '/api/stats', tel.key).then((st) => {
        const el = $('#dash-visits');
        const lb = $('#dash-visits-lbl');
        if (el) el.textContent = `${st.totals?.visits24h || 0} / ${st.totals?.visits30d || 0}`;
        if (lb && st.totals?.suspicious24h > 0) lb.innerHTML = `<span class="c-red">⚠ ${st.totals.suspicious24h} FLOOD ALERTS</span>`;
      }).catch(() => {
        const lb = $('#dash-visits-lbl');
        if (lb) lb.textContent = 'KEY EXPIRED — OPEN ANALYTICS';
      });
    } else {
      const lb = $('#dash-visits-lbl');
      if (lb) lb.textContent = 'CLICK ANALYTICS TO CONNECT';
      $('#dash-visits-card').style.cursor = 'pointer';
      $('#dash-visits-card').addEventListener('click', () => goTab('analytics'));
    }

    // Load live GitHub Actions deploy runs
    try {
      const headers = { Accept: 'application/vnd.github+json' };
      if (MODE === 'github' && GH.token) headers.Authorization = `Bearer ${GH.token}`;
      const r = await fetch(`https://api.github.com/repos/${repoSlug}/actions/runs?per_page=3`, { headers });
      if (!r.ok) throw new Error(`GitHub HTTP ${r.status}`);
      const j = await r.json();
      const runs = j.workflow_runs || [];
      const box = $('#dash-deploys');
      if (!box) return;
      if (!runs.length) { box.innerHTML = '<p style="color:var(--dim)">No workflow runs yet.</p>'; return; }
      box.innerHTML = runs.map((run) => {
        const running = run.status !== 'completed';
        const ok = run.conclusion === 'success';
        const pillCls = running ? 'pill-run' : ok ? 'pill-pub' : 'pill-draft';
        const pillTxt = running ? run.status.toUpperCase() : (run.conclusion || 'DONE').toUpperCase();
        const msg = (run.head_commit?.message || run.display_title || '').split('\n')[0];
        return `<div class="deploy-row">
          <div class="deploy-info">
            <div class="deploy-title">${esc(run.name || 'Workflow')}</div>
            <div class="deploy-meta">${esc(msg.slice(0, 68))} · ${fmtTs(run.created_at)}</div>
          </div>
          <a href="${safeUrl(run.html_url)}" target="_blank" rel="noopener noreferrer" class="pill ${pillCls}">${pillTxt}</a>
        </div>`;
      }).join('');
    } catch (err) {
      const box = $('#dash-deploys');
      if (box) box.innerHTML = `<p class="c-red" style="font-size:13px">${esc(err.message)}</p>`;
    }
  }

  // ------------------------------------------------------------ PROFILE
  function renderProfile(panel) {
    const s = DATA.settings || {};
    panel.innerHTML = `
      <div class="panel-head">
        <div>
          <h1>${ghostSVG(COLORS.pac, 24)} PROFILE &amp; TEXTS</h1>
          <p>Edit your brand name, identity, hero text, bio, avatar, CV and footer.</p>
        </div>
      </div>
      <form id="profile-form" class="maze-box panel-card">
        <div class="form-grid">
          <div class="field">
            <label>SITE / BRAND NAME</label>
            <input type="text" name="siteName" value="${esc(s.siteName || 'yutaev')}" placeholder="yutaev">
          </div>
          <div class="field">
            <label>FULL NAME</label>
            <input type="text" name="name" value="${esc(s.name)}" required>
          </div>
          <div class="field">
            <label>PRIMARY TITLE</label>
            <input type="text" name="title" value="${esc(s.title)}">
          </div>
          <div class="field">
            <label>LOCATION</label>
            <input type="text" name="location" value="${esc(s.location)}">
          </div>
          <div class="field span-2">
            <label>EDUCATION / UNIVERSITY</label>
            <input type="text" name="education" value="${esc(s.education)}" placeholder="Beni-Suef University">
          </div>
          <div class="field span-2">
            <label>TYPED ROLES (ONE PER LINE)</label>
            <textarea name="roles" rows="3">${esc((s.roles || []).join('\n'))}</textarea>
          </div>
          <div class="field span-2">
            <label>HERO TAGLINE</label>
            <input type="text" name="tagline" value="${esc(s.tagline)}">
          </div>
          <div class="field span-2">
            <label>EMAIL</label>
            <input type="email" name="email" value="${esc(s.email)}">
          </div>
          ${uploadField({ name: 'avatar', label: 'AVATAR IMAGE', value: s.avatar || '', accept: 'image/*', hint: 'Square image recommended' })}
          ${uploadField({ name: 'resume', label: 'CV / RESUME (PDF)', value: s.resume || '', accept: '.pdf,application/pdf', hint: 'Optional PDF download link' })}
          <div class="field span-2">
            <div class="check-row">
              <label class="check"><input type="checkbox" name="available" ${s.available ? 'checked' : ''}> SHOW "AVAILABLE" BADGE</label>
            </div>
          </div>
          <div class="field span-2">
            <label>AVAILABLE STATUS TEXT</label>
            <input type="text" name="availableText" value="${esc(s.availableText)}">
          </div>
          ${mdEditor({ name: 'about', label: 'ABOUT BIO (MARKDOWN)', value: s.about || '' })}
          <div class="field span-2">
            <label>SEO DESCRIPTION</label>
            <input type="text" name="seoDescription" value="${esc(s.seoDescription)}">
          </div>
          <div class="field span-2">
            <label>FOOTER TEXT</label>
            <input type="text" name="footerText" value="${esc(s.footerText)}">
          </div>
          <div class="field span-2">
            <label>SITE URL (FOR SEO / SITEMAP / RSS)</label>
            <input type="url" name="siteUrl" value="${esc(s.siteUrl || 'https://yut3ev.github.io')}" placeholder="https://yut3ev.github.io">
          </div>
          <div class="field span-2">
            <label>TELEMETRY WORKER URL (CLOUDFLARE)</label>
            <input type="url" name="telemetryUrl" value="${esc(s.telemetryUrl || 'https://yutaev-telemetry.yutaev.workers.dev')}" placeholder="https://yutaev-telemetry.yutaev.workers.dev">
          </div>
          <div class="field">
            <label>PGP FINGERPRINT</label>
            <input type="text" name="pgpFingerprint" dir="ltr" value="${esc(s.pgpFingerprint || '')}" placeholder="ABCD 1234 ...">
          </div>
          <div class="field">
            <label>SECURITY.TXT EXPIRES (ISO UTC)</label>
            <input type="text" name="securityExpires" dir="ltr" value="${esc(s.securityExpires || '2027-12-30T23:59:59.000Z')}" placeholder="2027-12-30T23:59:59.000Z">
          </div>
          <div class="field span-2">
            <label>PGP PUBLIC KEY (ASCII-ARMORED)</label>
            <textarea name="pgpPublicKey" rows="6" dir="ltr" placeholder="-----BEGIN PGP PUBLIC KEY BLOCK-----&#10;...&#10;-----END PGP PUBLIC KEY BLOCK-----">${esc(s.pgpPublicKey || '')}</textarea>
          </div>
          <div class="field span-2">
            <div class="check-row">
              <label class="check"><input type="checkbox" name="giscusEnabled" ${s.giscusEnabled ? 'checked' : ''}> ENABLE GISCUS COMMENTS ON WRITEUPS</label>
            </div>
          </div>
          <div class="field">
            <label>GISCUS REPO</label>
            <input type="text" name="giscusRepo" value="${esc(s.giscusRepo || '')}" placeholder="yut3ev/yut3ev.github.io">
          </div>
          <div class="field">
            <label>GISCUS REPO ID</label>
            <input type="text" name="giscusRepoId" value="${esc(s.giscusRepoId || '')}">
          </div>
          <div class="field">
            <label>GISCUS CATEGORY</label>
            <input type="text" name="giscusCategory" value="${esc(s.giscusCategory || 'General')}">
          </div>
          <div class="field">
            <label>GISCUS CATEGORY ID</label>
            <input type="text" name="giscusCategoryId" value="${esc(s.giscusCategoryId || '')}">
          </div>
        </div>
        <div class="modal-foot">
          <button type="submit" class="btn btn-pac"><i class="fa-solid fa-floppy-disk"></i> SAVE PROFILE</button>
        </div>
      </form>`;
    bindUploadFields(panel);
    bindMdEditors(panel);
    $('#profile-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const body = {
        siteName: fd.get('siteName'),
        name: fd.get('name'),
        title: fd.get('title'),
        roles: fd.get('roles'),
        tagline: fd.get('tagline'),
        location: fd.get('location'),
        education: fd.get('education'),
        email: fd.get('email'),
        avatar: fd.get('avatar'),
        resume: fd.get('resume'),
        available: e.target.available.checked,
        availableText: fd.get('availableText'),
        about: fd.get('about'),
        seoDescription: fd.get('seoDescription'),
        footerText: fd.get('footerText'),
        siteUrl: fd.get('siteUrl'),
        telemetryUrl: fd.get('telemetryUrl'),
        pgpFingerprint: fd.get('pgpFingerprint'),
        pgpPublicKey: fd.get('pgpPublicKey'),
        securityExpires: fd.get('securityExpires'),
        giscusEnabled: e.target.giscusEnabled.checked,
        giscusRepo: fd.get('giscusRepo'),
        giscusRepoId: fd.get('giscusRepoId'),
        giscusCategory: fd.get('giscusCategory'),
        giscusCategoryId: fd.get('giscusCategoryId'),
      };
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      try {
        DATA.settings = await api('/api/admin/settings', { method: 'PUT', body });
        savedToast('PROFILE SAVED!');
      } catch (err) {
        toast(err.message, true);
      } finally {
        btn.disabled = false;
      }
    });
  }

  // ------------------------------------------------------------ COLLECTIONS
  const COL_META = {
    writeups: { title: 'WRITEUPS', singular: 'WRITEUP', color: COLORS.blinky, desc: 'Publish bug bounty reports, CTF walkthroughs, DFIR cases and research notes.' },
    projects: { title: 'PROJECTS', singular: 'PROJECT', color: COLORS.pinky, desc: 'Showcase your tools, scripts and security projects.' },
    certificates: { title: 'CERTIFICATES', singular: 'CERTIFICATE', color: COLORS.inky, desc: 'Manage your certifications and upload certificate images or PDFs.' },
    hof: { title: 'HALL OF FAME', singular: 'ENTRY', color: COLORS.clyde, desc: 'Bug Bounty Hall of Fame recognitions, CVEs and responsible disclosures.' },
    platforms: { title: 'SECURITY PLATFORMS', singular: 'PLATFORM', color: '#3dff7a', desc: 'Your HackerOne, Bugcrowd, TryHackMe, HackTheBox and CTF profiles.' },
    socials: { title: 'SOCIAL LINKS', singular: 'SOCIAL LINK', color: COLORS.clyde, desc: 'Links shown in the hero, contact box and footer.' },
    skills: { title: 'SKILLS', singular: 'SKILL', color: COLORS.pac, desc: 'Power-up bars displayed on your About page.' },
    experience: { title: 'EXPERIENCE', singular: 'EXPERIENCE', color: COLORS.inky, desc: 'High-score timeline displayed on your About page.' },
  };

  function itemRowHtml(col, item, i, len) {
    let lead = ''; let title = ''; let meta = '';
    if (col === 'writeups') {
      lead = item.cover ? `<img class="item-thumb" src="${esc(item.cover)}" alt="">` : `<div class="item-icon-box">${ghostSVG(COLORS.blinky, 22)}</div>`;
      title = item.title || 'Untitled';
      meta = `<span class="pill ${item.published === false ? 'pill-draft' : 'pill-pub'}">${item.published === false ? 'DRAFT' : 'PUBLISHED'}</span>
        ${item.featured ? '<span class="pill pill-feat">★ FEATURED</span>' : ''}
        ${item.category ? `<span class="pill pill-cat">${esc(item.category)}</span>` : ''}
        ${item.difficulty ? `<span>${esc(item.difficulty)}</span>` : ''}
        ${item.date ? `<span>${esc(item.date)}</span>` : ''}`;
    } else if (col === 'projects') {
      lead = item.image ? `<img class="item-thumb" src="${esc(item.image)}" alt="">` : `<div class="item-icon-box">${ghostSVG(COLORS.pinky, 22)}</div>`;
      title = item.title || 'Untitled';
      meta = `<span class="pill ${item.published === false ? 'pill-draft' : 'pill-pub'}">${item.published === false ? 'DRAFT' : 'PUBLISHED'}</span>
        ${item.featured ? '<span class="pill pill-feat">★ FEATURED</span>' : ''}
        ${item.date ? `<span>${esc(item.date)}</span>` : ''}
        ${(item.tags || []).slice(0, 3).map((t) => `<span>#${esc(t)}</span>`).join('')}`;
    } else if (col === 'certificates') {
      lead = item.image && !/\.pdf$/i.test(item.image)
        ? `<img class="item-thumb" src="${esc(item.image)}" alt="">`
        : `<div class="item-icon-box"><i class="fa-solid ${/\.pdf$/i.test(item.image || '') ? 'fa-file-pdf' : 'fa-award'}"></i></div>`;
      title = item.title || 'Untitled';
      meta = `<span>${esc(item.issuer || '')}</span>${item.date ? `<span>· ${esc(item.date)}</span>` : ''}`;
    } else if (col === 'hof') {
      lead = item.logo ? `<img class="item-thumb" src="${esc(item.logo)}" alt="">` : `<div class="item-icon-box">${ghostSVG(COLORS.clyde, 22)}</div>`;
      title = `${item.company || 'Program'} — ${item.title || 'Finding'}`;
      meta = `${item.severity ? `<span class="pill pill-draft">${esc(item.severity)}</span>` : ''}${item.cve ? `<span class="pill pill-cat">${esc(item.cve)}</span>` : ''}${item.bounty ? `<span>${esc(item.bounty)}</span>` : ''}${item.date ? `<span>· ${esc(item.date)}</span>` : ''}`;
    } else if (col === 'platforms') {
      const cls = /^[a-z0-9 -]+$/i.test(item.icon || '') ? item.icon : 'fa-solid fa-shield-halved';
      lead = `<div class="item-icon-box" style="color:${/^#[0-9a-f]{3,8}$/i.test(item.color || '') ? item.color : COLORS.inky}"><i class="${cls}"></i></div>`;
      title = `${item.name || 'Platform'}${item.handle ? ' · ' + item.handle : ''}`;
      meta = `${item.rank ? `<span class="pill pill-pub">${esc(item.rank)}</span>` : ''}${item.stats ? `<span>${esc(item.stats)}</span>` : ''}`;
    } else if (col === 'socials') {
      const cls = /^[a-z0-9 -]+$/i.test(item.icon || '') ? item.icon : 'fa-solid fa-link';
      lead = `<div class="item-icon-box"><i class="${cls}"></i></div>`;
      title = item.platform || 'Link';
      meta = `<span>${esc(item.url || '')}</span>`;
    } else if (col === 'skills') {
      lead = `<div class="item-icon-box" style="font-family:var(--pixel);font-size:9px;color:var(--pac)">${Number(item.level) || 0}%</div>`;
      title = item.name || 'Skill';
      meta = `<span class="pill pill-cat">${esc(item.category || 'General')}</span>`;
    } else if (col === 'experience') {
      lead = `<div class="item-icon-box" style="font-family:var(--pixel);font-size:9px;color:var(--pac)">#${i + 1}</div>`;
      title = `${item.role || 'Role'}${item.company ? ' · ' + item.company : ''}`;
      meta = `<span>${esc(item.period || '')}</span>`;
    }
    const viewHref = (col === 'writeups' || col === 'projects') && item.slug ? `/${col}/${encodeURIComponent(item.slug)}` : '';
    return `<div class="item-row">
      <div class="item-main">${lead}<div class="item-info"><div class="item-title">${esc(title)}</div><div class="item-meta">${meta}</div></div></div>
      <div class="item-btns">
        <button type="button" class="icon-btn" data-move="${i}:-1" title="Move up" ${i === 0 ? 'disabled' : ''}>▲</button>
        <button type="button" class="icon-btn" data-move="${i}:1" title="Move down" ${i === len - 1 ? 'disabled' : ''}>▼</button>
        ${viewHref ? `<a class="icon-btn" href="${viewHref}" target="_blank" rel="noopener" title="View on site"><i class="fa-solid fa-eye"></i></a>` : ''}
        <button type="button" class="icon-btn" data-edit="${esc(item.id)}" title="Edit"><i class="fa-solid fa-pen"></i></button>
        <button type="button" class="icon-btn danger" data-del="${esc(item.id)}" title="Delete"><i class="fa-solid fa-trash"></i></button>
      </div>
    </div>`;
  }

  function renderCollection(panel, col) {
    const m = COL_META[col];
    const items = DATA[col] || [];
    panel.innerHTML = `
      <div class="panel-head">
        <div>
          <h1>${ghostSVG(m.color, 24)} ${m.title}</h1>
          <p>${m.desc}</p>
        </div>
        <div class="panel-actions">
          ${col === 'projects' ? `<button type="button" class="btn btn-cyan btn-sm" id="sync-gh-btn"><i class="fa-brands fa-github"></i> SYNC GITHUB REPOS</button>` : ''}
          <button type="button" class="btn btn-pac btn-sm" id="add-btn"><i class="fa-solid fa-plus"></i> ADD ${m.singular}</button>
        </div>
      </div>
      ${items.length
        ? `<div class="item-list">${items.map((it, i) => itemRowHtml(col, it, i, items.length)).join('')}</div>`
        : `<div class="maze-box empty">${ghostSVG(COLORS.fright, 44)}<br>NO ${m.title} YET<br><span style="font-size:8px">CLICK "ADD ${m.singular}" TO CREATE ONE</span></div>`}`;

    $('#add-btn').addEventListener('click', () => openItemModal(col, null));
    $('#sync-gh-btn')?.addEventListener('click', () => openGithubSyncModal());
    $$('[data-edit]', panel).forEach((b) => b.addEventListener('click', () => {
      const item = items.find((x) => x.id === b.dataset.edit);
      if (item) openItemModal(col, item);
    }));
    $$('[data-del]', panel).forEach((b) => b.addEventListener('click', async () => {
      const item = items.find((x) => x.id === b.dataset.del);
      if (!item || !confirm(`Delete "${item.title || item.name || item.platform || item.role || 'this item'}"?`)) return;
      try {
        await api(`/api/admin/${col}/${encodeURIComponent(item.id)}`, { method: 'DELETE' });
        DATA[col] = DATA[col].filter((x) => x.id !== item.id);
        renderNav();
        renderCollection(panel, col);
        savedToast('DELETED!');
      } catch (err) {
        toast(err.message, true);
      }
    }));
    $$('[data-move]', panel).forEach((b) => b.addEventListener('click', async () => {
      const [idxS, dirS] = b.dataset.move.split(':');
      const idx = Number(idxS);
      const nextIdx = idx + Number(dirS);
      if (nextIdx < 0 || nextIdx >= items.length) return;
      const arr = [...items];
      [arr[idx], arr[nextIdx]] = [arr[nextIdx], arr[idx]];
      try {
        DATA[col] = await api(`/api/admin/${col}/reorder`, { method: 'POST', body: { ids: arr.map((x) => x.id) } });
        renderCollection(panel, col);
        savedToast('ORDER UPDATED!');
      } catch (err) {
        toast(err.message, true);
      }
    }));
  }

  function itemFormFields(col, item = {}) {
    const today = new Date().toISOString().slice(0, 10);
    if (col === 'writeups') {
      return `<div class="form-grid">
        <div class="field span-2"><label>TITLE</label><input type="text" name="title" value="${esc(item.title)}" required></div>
        <div class="field"><label>SLUG (URL)</label><input type="text" name="slug" value="${esc(item.slug)}" placeholder="auto-generated-from-title"></div>
        <div class="field"><label>DATE</label><input type="date" name="date" value="${esc(item.date || today)}"></div>
        <div class="field">
          <label>CATEGORY</label>
          <input type="text" name="category" list="cat-list" value="${esc(item.category || 'Bug Bounty')}">
          <datalist id="cat-list"><option value="THM"><option value="Bug Bounty"><option value="CTF"><option value="OSINT"><option value="DFIR"><option value="Research"></datalist>
        </div>
        <div class="field">
          <label>DIFFICULTY</label>
          <select name="difficulty">
            ${['', 'Easy', 'Medium', 'Hard', 'Insane'].map((d) => `<option value="${d}" ${item.difficulty === d ? 'selected' : ''}>${d || '— None —'}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>PLATFORM</label><input type="text" name="platform" value="${esc(item.platform)}" placeholder="HackerOne, HackTheBox, Notes..."></div>
        <div class="field"><label>TAGS (COMMA SEPARATED)</label><input type="text" name="tags" value="${esc((item.tags || []).join(', '))}" placeholder="xss, recon, dfir"></div>
        <div class="field"><label>SERIES NAME (OPTIONAL)</label><input type="text" name="series" value="${esc(item.series || '')}" placeholder="Memory Forensics 101"></div>
        <div class="field"><label>SERIES PART #</label><input type="number" name="seriesOrder" min="0" value="${Number(item.seriesOrder) || 0}"></div>
        <div class="field span-2"><label>SUMMARY</label><textarea name="summary" rows="2" placeholder="Short description shown on the card...">${esc(item.summary)}</textarea></div>
        <div class="span-2">${uploadField({ name: 'cover', label: 'COVER IMAGE', value: item.cover || '', accept: 'image/*' })}</div>
        <div class="field span-2"><div class="check-row">
          <label class="check"><input type="checkbox" name="published" ${item.published !== false ? 'checked' : ''}> PUBLISHED</label>
          <label class="check"><input type="checkbox" name="featured" ${item.featured ? 'checked' : ''}> FEATURED</label>
        </div></div>
        ${mdEditor({ name: 'content', label: 'CONTENT (MARKDOWN)', value: item.content || '' })}
        <details class="field span-2" style="margin-top:8px;padding:12px;border:1px solid rgba(33,33,222,.45);border-radius:10px;background:rgba(4,6,26,.45)">
          <summary style="cursor:pointer;font-family:var(--pixel);font-size:8px;color:var(--pac)">ARABIC TRANSLATION (EGYPTIAN AR — OPTIONAL)</summary>
          <div class="form-grid" style="margin-top:12px">
            <div class="field span-2"><label>TITLE (AR)</label><input type="text" name="title_ar" dir="rtl" value="${esc(item.title_ar || '')}"></div>
            <div class="field span-2"><label>SUMMARY (AR)</label><textarea name="summary_ar" rows="2" dir="rtl">${esc(item.summary_ar || '')}</textarea></div>
            <div class="field span-2"><label>CONTENT (MARKDOWN AR)</label><textarea name="content_ar" rows="10" dir="rtl" style="font-family:var(--mono);font-size:13px">${esc(item.content_ar || '')}</textarea></div>
          </div>
        </details>
      </div>`;
    }
    if (col === 'projects') {
      return `<div class="form-grid">
        <div class="field span-2"><label>TITLE</label><input type="text" name="title" value="${esc(item.title)}" required></div>
        <div class="field"><label>SLUG (URL)</label><input type="text" name="slug" value="${esc(item.slug)}" placeholder="auto-generated-from-title"></div>
        <div class="field"><label>DATE</label><input type="date" name="date" value="${esc(item.date || today)}"></div>
        <div class="field"><label>GITHUB URL</label><input type="url" name="github" value="${esc(item.github)}" placeholder="https://github.com/..."></div>
        <div class="field"><label>LIVE DEMO URL</label><input type="url" name="demo" value="${esc(item.demo)}" placeholder="https://..."></div>
        <div class="field span-2"><label>TAGS (COMMA SEPARATED)</label><input type="text" name="tags" value="${esc((item.tags || []).join(', '))}" placeholder="python, recon, security"></div>
        <div class="field span-2"><label>SUMMARY</label><textarea name="summary" rows="2">${esc(item.summary)}</textarea></div>
        <div class="span-2">${uploadField({ name: 'image', label: 'PROJECT IMAGE', value: item.image || '', accept: 'image/*' })}</div>
        <div class="field span-2"><div class="check-row">
          <label class="check"><input type="checkbox" name="published" ${item.published !== false ? 'checked' : ''}> PUBLISHED</label>
          <label class="check"><input type="checkbox" name="featured" ${item.featured ? 'checked' : ''}> FEATURED</label>
        </div></div>
        ${mdEditor({ name: 'content', label: 'DETAILS (MARKDOWN)', value: item.content || '' })}
      </div>`;
    }
    if (col === 'certificates') {
      return `<div class="form-grid">
        <div class="field span-2"><label>TITLE</label><input type="text" name="title" value="${esc(item.title)}" required></div>
        <div class="field"><label>ISSUER</label><input type="text" name="issuer" value="${esc(item.issuer)}" placeholder="eLearnSecurity, OffSec, HTB..."></div>
        <div class="field"><label>DATE</label><input type="date" name="date" value="${esc(item.date || today)}"></div>
        <div class="field"><label>CREDENTIAL ID</label><input type="text" name="credentialId" value="${esc(item.credentialId)}"></div>
        <div class="field"><label>VERIFICATION URL</label><input type="url" name="url" value="${esc(item.url)}" placeholder="https://..."></div>
        <div class="span-2">${uploadField({ name: 'image', label: 'CERTIFICATE IMAGE OR PDF', value: item.image || '', accept: 'image/*,.pdf,application/pdf' })}</div>
      </div>`;
    }
    if (col === 'hof') {
      return `<div class="form-grid">
        <div class="field"><label>COMPANY / PROGRAM</label><input type="text" name="company" value="${esc(item.company)}" required placeholder="Google, Meta, HackerOne..."></div>
        <div class="field"><label>SEVERITY</label>
          <select name="severity">
            ${['Critical', 'High', 'Medium', 'Low', 'Info'].map((sv) => `<option value="${sv}" ${(item.severity || 'High') === sv ? 'selected' : ''}>${sv}</option>`).join('')}
          </select>
        </div>
        <div class="field span-2"><label>VULNERABILITY / FINDING TITLE</label><input type="text" name="title" value="${esc(item.title)}" required placeholder="Stored XSS, IDOR, RCE..."></div>
        <div class="field"><label>CVE (OPTIONAL)</label><input type="text" name="cve" value="${esc(item.cve)}" placeholder="CVE-2026-XXXX"></div>
        <div class="field"><label>REWARD / RECOGNITION</label><input type="text" name="bounty" value="${esc(item.bounty)}" placeholder="Hall of Fame / Bounty Awarded"></div>
        <div class="field"><label>DATE</label><input type="date" name="date" value="${esc(item.date || today)}"></div>
        <div class="field"><label>ADVISORY / REPORT URL</label><input type="url" name="url" value="${esc(item.url)}" placeholder="https://..."></div>
        <div class="span-2">${uploadField({ name: 'logo', label: 'COMPANY LOGO (OPTIONAL)', value: item.logo || '', accept: 'image/*' })}</div>
        <div class="field span-2"><label>NOTES</label><textarea name="notes" rows="3" dir="auto" placeholder="Short summary of impact or acknowledgement...">${esc(item.notes)}</textarea></div>
      </div>`;
    }
    if (col === 'platforms') {
      return `<div class="form-grid">
        <div class="field"><label>PLATFORM NAME</label><input type="text" name="name" value="${esc(item.name)}" required placeholder="HackerOne"></div>
        <div class="field"><label>HANDLE / USERNAME</label><input type="text" name="handle" value="${esc(item.handle)}" placeholder="@yut3ev"></div>
        <div class="field"><label>RANK / BADGE</label><input type="text" name="rank" value="${esc(item.rank)}" placeholder="Top 1%, Hacker, Bug Hunter..."></div>
        <div class="field"><label>ACCENT COLOR (HEX)</label><input type="text" name="color" value="${esc(item.color || '#00ffff')}" placeholder="#3dff7a"></div>
        <div class="field span-2"><label>STATS / HIGHLIGHTS</label><input type="text" name="stats" value="${esc(item.stats)}" placeholder="Signal 4.2 · 12 Reports · 5 Badges"></div>
        <div class="field"><label>PROFILE URL</label><input type="url" name="url" value="${esc(item.url)}" required placeholder="https://..."></div>
        <div class="field"><label>ICON CLASS</label><input type="text" name="icon" value="${esc(item.icon || 'fa-solid fa-shield-halved')}" placeholder="fa-solid fa-bug"></div>
        <div class="field span-2"><label>LIVE BADGE ID / EMBED URL (OPTIONAL — TRYHACKME)</label><input type="text" name="embedUrl" value="${esc(item.embedUrl)}" placeholder="https://tryhackme.com/badge/t/.../embed (or paste TryHackMe embed script)"></div>
      </div>`;
    }
    if (col === 'socials') {
      return `<div class="form-grid">
        <div class="field"><label>PLATFORM</label><input type="text" name="platform" value="${esc(item.platform)}" required placeholder="GitHub"></div>
        <div class="field"><label>URL</label><input type="url" name="url" value="${esc(item.url)}" required placeholder="https://..."></div>
        <div class="field span-2">
          <label>FONTAWESOME ICON CLASS</label>
          <input type="text" name="icon" value="${esc(item.icon || 'fa-solid fa-link')}" placeholder="fa-brands fa-github">
          <div class="icon-presets">
            ${SOCIAL_PRESETS.map((p) => `<button type="button" class="icon-chip" data-icon-pick="${p.icon}" data-plat-pick="${esc(p.label)}"><i class="${p.icon}"></i> ${esc(p.label)}</button>`).join('')}
          </div>
        </div>
      </div>`;
    }
    if (col === 'skills') {
      const lv = item.level ?? 80;
      return `<div class="form-grid">
        <div class="field"><label>SKILL NAME</label><input type="text" name="name" value="${esc(item.name)}" required></div>
        <div class="field"><label>CATEGORY</label><input type="text" name="category" list="skill-cats" value="${esc(item.category || 'Offensive')}"><datalist id="skill-cats"><option value="Offensive"><option value="Forensics"><option value="Tools"><option value="Programming"></datalist></div>
        <div class="field span-2">
          <label>LEVEL</label>
          <div class="range-row">
            <input type="range" name="level" min="0" max="100" value="${Number(lv)}">
            <span class="range-val" id="lv-out">${Number(lv)}%</span>
          </div>
        </div>
      </div>`;
    }
    if (col === 'experience') {
      return `<div class="form-grid">
        <div class="field"><label>ROLE / TITLE</label><input type="text" name="role" value="${esc(item.role)}" required></div>
        <div class="field"><label>COMPANY / PLATFORM</label><input type="text" name="company" value="${esc(item.company)}"></div>
        <div class="field"><label>PERIOD</label><input type="text" name="period" value="${esc(item.period)}" placeholder="2024 — Present"></div>
        <div class="field"><label>URL (OPTIONAL)</label><input type="url" name="url" value="${esc(item.url)}" placeholder="https://..."></div>
        <div class="field span-2"><label>DESCRIPTION</label><textarea name="description" rows="4">${esc(item.description)}</textarea></div>
      </div>`;
    }
    return '';
  }

  function openItemModal(col, existing) {
    const m = COL_META[col];
    const isEdit = !!existing;
    const isPost = col === 'writeups' || col === 'projects';
    const draftKey = isPost ? `pm_draft_${col}_${existing?.id || 'new'}` : null;
    let savedDraft = null;
    if (draftKey) {
      try { savedDraft = JSON.parse(localStorage.getItem(draftKey) || 'null'); } catch { savedDraft = null; }
    }

    openModal(`${isEdit ? 'EDIT' : 'ADD'} ${m.singular}`, `
      ${savedDraft ? `<div class="draft-banner" id="draft-banner">
        <span><i class="fa-solid fa-floppy-disk"></i> Unsaved auto-saved draft found (${fmtTs(savedDraft._ts)}).</span>
        <div style="display:flex;gap:8px">
          <button type="button" class="btn btn-pac btn-sm" id="restore-draft">RESTORE</button>
          <button type="button" class="btn btn-red btn-sm" id="discard-draft">DISCARD</button>
        </div>
      </div>` : ''}
      ${isPost ? `<div class="editor-top-bar">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <input type="file" id="import-md-inp" class="hidden-file" accept=".md,.markdown,text/markdown,text/plain">
          <button type="button" class="btn btn-cyan btn-sm" id="import-md-btn"><i class="fa-solid fa-file-import"></i> IMPORT .MD</button>
          <span style="font-size:12px;color:var(--dim)">Supports Obsidian/YAML frontmatter · Drag &amp; drop or paste images</span>
        </div>
        <span class="autosave-lbl" id="autosave-status"></span>
      </div>` : ''}
      <form id="item-form">
        ${itemFormFields(col, existing || {})}
        <div class="modal-foot">
          <button type="button" class="btn btn-red btn-sm" data-close-modal>CANCEL</button>
          <button type="submit" class="btn btn-pac btn-sm"><i class="fa-solid fa-floppy-disk"></i> ${isEdit ? 'UPDATE' : 'CREATE'}</button>
        </div>
      </form>`);
    const bodyEl = $('#modal-body');
    const formEl = $('#item-form');

    const scheduleDraftSave = () => {
      if (!draftKey) return;
      clearTimeout(DRAFT_TIMER);
      DRAFT_TIMER = setTimeout(() => {
        const fd = new FormData(formEl);
        const snap = { _ts: Date.now() };
        for (const [k, v] of fd.entries()) {
          if (k === 'published' || k === 'featured') continue;
          snap[k] = v;
        }
        snap.published = Boolean(formEl.published?.checked);
        snap.featured = Boolean(formEl.featured?.checked);
        try {
          localStorage.setItem(draftKey, JSON.stringify(snap));
          const lbl = $('#autosave-status');
          if (lbl) lbl.textContent = `AUTO-SAVED ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
        } catch { /* ignore */ }
      }, 1200);
    };

    const applyObjToForm = (obj) => {
      for (const [k, v] of Object.entries(obj)) {
        if (k === '_ts') continue;
        const inp = formEl.elements[k];
        if (!inp) continue;
        if (inp.type === 'checkbox') inp.checked = Boolean(v);
        else if (k === 'tags' && Array.isArray(v)) inp.value = v.join(', ');
        else inp.value = String(v ?? '');
      }
      if (obj.cover && formEl.elements.image && !formEl.elements.cover) {
        formEl.elements.image.value = obj.cover;
      }
    };

    if (savedDraft) {
      $('#restore-draft')?.addEventListener('click', () => {
        applyObjToForm(savedDraft);
        $('#draft-banner')?.remove();
        toast('DRAFT RESTORED!');
      });
      $('#discard-draft')?.addEventListener('click', () => {
        localStorage.removeItem(draftKey);
        $('#draft-banner')?.remove();
        toast('DRAFT DISCARDED');
      });
    }

    if (isPost) {
      const mdInp = $('#import-md-inp');
      $('#import-md-btn')?.addEventListener('click', () => mdInp.click());
      mdInp?.addEventListener('change', async () => {
        const f = mdInp.files[0];
        if (!f) return;
        const parsed = parseMarkdownFile(await f.text(), f.name);
        applyObjToForm(parsed);
        scheduleDraftSave();
        toast(`IMPORTED ${f.name}`);
        mdInp.value = '';
      });
      formEl.addEventListener('input', scheduleDraftSave);
      formEl.addEventListener('change', scheduleDraftSave);
    }

    bindUploadFields(bodyEl);
    bindMdEditors(bodyEl, isPost ? scheduleDraftSave : null);
    const rng = bodyEl.querySelector('input[type="range"][name="level"]');
    if (rng) rng.addEventListener('input', () => { $('#lv-out').textContent = rng.value + '%'; });
    $$('[data-icon-pick]', bodyEl).forEach((b) => b.addEventListener('click', () => {
      bodyEl.querySelector('[name="icon"]').value = b.dataset.iconPick;
      const plat = bodyEl.querySelector('[name="platform"]');
      if (!plat.value.trim()) plat.value = b.dataset.platPick;
    }));

    formEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      const form = e.target;
      const fd = new FormData(form);
      const payload = {};
      for (const [k, v] of fd.entries()) {
        if (k === 'published' || k === 'featured') continue;
        payload[k] = v;
      }
      if (isPost) {
        payload.published = form.published.checked;
        payload.featured = form.featured.checked;
      }
      if (col === 'skills') payload.level = Number(payload.level) || 0;

      const btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      try {
        if (isEdit) {
          const updated = await api(`/api/admin/${col}/${encodeURIComponent(existing.id)}`, { method: 'PUT', body: payload });
          const i = DATA[col].findIndex((x) => x.id === existing.id);
          if (i >= 0) DATA[col][i] = updated;
          savedToast('UPDATED!');
        } else {
          const created = await api(`/api/admin/${col}`, { method: 'POST', body: payload });
          if (MODE === 'local') DATA[col].unshift(created);
          savedToast('CREATED!');
        }
        if (draftKey) { clearTimeout(DRAFT_TIMER); localStorage.removeItem(draftKey); }
        closeModal();
        renderNav();
        if (TAB === 'dashboard') renderDashboard($('#panel'));
        else renderCollection($('#panel'), col);
      } catch (err) {
        toast(err.message, true);
      } finally {
        btn.disabled = false;
      }
    });
  }

  // ------------------------------------------------------------ SYNC GITHUB REPOS
  async function openGithubSyncModal() {
    const defaultUser = (MODE === 'github' && GH.repo ? GH.repo.split('/')[0] : '') || 'yut3ev';
    openModal('SYNC GITHUB REPOS', `
      <form id="gh-sync-search" class="block-form">
        <input type="text" id="gh-sync-user" value="${esc(defaultUser)}" placeholder="GitHub username" required>
        <button type="submit" class="btn btn-cyan btn-sm"><i class="fa-solid fa-rotate"></i> FETCH REPOS</button>
      </form>
      <div id="gh-sync-body"><p style="color:var(--dim);font-size:13px">Loading repositories...</p></div>
      <div class="modal-foot">
        <button type="button" class="btn btn-red btn-sm" data-close-modal>CLOSE</button>
        <button type="button" class="btn btn-pac btn-sm" id="gh-sync-import" disabled><i class="fa-solid fa-download"></i> IMPORT SELECTED</button>
      </div>`);

    let fetched = [];
    const existingUrls = new Set((DATA.projects || []).map((p) => String(p.github || '').replace(/\/+$/, '').toLowerCase()));

    const loadRepos = async (user) => {
      const box = $('#gh-sync-body');
      const impBtn = $('#gh-sync-import');
      impBtn.disabled = true;
      box.innerHTML = '<p style="color:var(--dim);font-size:13px">Fetching public repos...</p>';
      try {
        const headers = { Accept: 'application/vnd.github+json' };
        if (MODE === 'github' && GH.token) headers.Authorization = `Bearer ${GH.token}`;
        const r = await fetch(`https://api.github.com/users/${encodeURIComponent(user)}/repos?sort=updated&per_page=30`, { headers });
        if (!r.ok) throw new Error(`GitHub HTTP ${r.status}`);
        fetched = (await r.json()).filter((repo) => !repo.fork);
        if (!fetched.length) {
          box.innerHTML = '<p style="color:var(--dim)">No public non-fork repositories found.</p>';
          return;
        }
        box.innerHTML = `<div class="repo-list">${fetched.map((repo, idx) => {
          const exists = existingUrls.has(String(repo.html_url || '').replace(/\/+$/, '').toLowerCase());
          return `<label class="repo-item ${exists ? 'exists' : ''}">
            <input type="checkbox" class="repo-chk" value="${idx}" ${exists ? 'disabled' : ''}>
            <div class="repo-info">
              <div class="repo-name"><span>${esc(repo.name)}</span>${exists ? '<span class="pill pill-pub">ALREADY ADDED</span>' : ''}</div>
              <div class="repo-desc">${esc(repo.description || 'No description')}</div>
              <div class="repo-meta">
                ${repo.language ? `<span>${esc(repo.language)}</span>` : ''}
                <span>★ ${repo.stargazers_count || 0}</span>
                <span>Updated ${esc((repo.pushed_at || '').slice(0, 10))}</span>
              </div>
            </div>
          </label>`;
        }).join('')}</div>`;
        $$('.repo-chk', box).forEach((chk) => chk.addEventListener('change', () => {
          impBtn.disabled = !$$('.repo-chk:checked', box).length;
        }));
      } catch (err) {
        box.innerHTML = `<p class="c-red">${esc(err.message)}</p>`;
      }
    };

    $('#gh-sync-search').addEventListener('submit', (e) => {
      e.preventDefault();
      loadRepos($('#gh-sync-user').value.trim());
    });
    $('#gh-sync-import').addEventListener('click', async () => {
      const idxs = $$('.repo-chk:checked', $('#gh-sync-body')).map((c) => Number(c.value));
      if (!idxs.length) return;
      const btn = $('#gh-sync-import');
      btn.disabled = true;
      try {
        const itemsToAdd = idxs.map((i) => {
          const r = fetched[i];
          const tags = [r.language, ...(r.topics || [])].filter(Boolean).slice(0, 8);
          return {
            title: r.name,
            summary: r.description || `Open-source project on GitHub (${r.language || 'code'}).`,
            content: `## Overview\n\n${r.description || ''}\n\n- **Language:** ${r.language || 'N/A'}\n- **Stars:** ${r.stargazers_count || 0}\n- **Repository:** [${r.full_name}](${r.html_url})${r.homepage ? `\n- **Live Demo:** [${r.homepage}](${r.homepage})` : ''}\n`,
            tags,
            image: '',
            github: r.html_url,
            demo: r.homepage || '',
            date: (r.pushed_at || new Date().toISOString()).slice(0, 10),
            featured: (r.stargazers_count || 0) >= 3,
            published: true,
          };
        });
        if (MODE === 'local') {
          for (const it of itemsToAdd) {
            const created = await localApi('/api/admin/projects', { method: 'POST', body: it });
            DATA.projects.unshift(created);
          }
        } else {
          for (const it of itemsToAdd) {
            DATA.projects.unshift({ id: uuid(), ...cleanItem('projects', it) });
          }
          await ghSaveSite(`chore(admin): sync ${itemsToAdd.length} GitHub repos`);
        }
        closeModal();
        renderNav();
        if (TAB === 'projects') renderCollection($('#panel'), 'projects');
        else if (TAB === 'dashboard') renderDashboard($('#panel'));
        savedToast(`IMPORTED ${itemsToAdd.length} REPO(S)!`);
      } catch (err) {
        toast(err.message, true);
        btn.disabled = false;
      }
    });

    loadRepos(defaultUser);
  }

  // ------------------------------------------------------------ ANALYTICS & SECURITY (CLOUDFLARE WORKER)
  function getTelAuth() {
    try {
      const raw = sessionStorage.getItem(TEL_STORE_KEY) || localStorage.getItem(TEL_STORE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }
  function saveTelAuth(url, key, remember) {
    const s = JSON.stringify({ url, key });
    sessionStorage.setItem(TEL_STORE_KEY, s);
    if (remember) localStorage.setItem(TEL_STORE_KEY, s);
    else localStorage.removeItem(TEL_STORE_KEY);
  }
  function clearTelAuth() {
    sessionStorage.removeItem(TEL_STORE_KEY);
    localStorage.removeItem(TEL_STORE_KEY);
  }
  const fmtTs = (ts) => {
    const d = new Date(Number(ts));
    return isNaN(d) ? '' : d.toLocaleString('en-GB', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  async function telReq(baseUrl, path, key, opts = {}) {
    const r = await fetch(`${baseUrl.replace(/\/+$/, '')}${path}`, {
      ...opts,
      headers: {
        Authorization: `Bearer ${key}`,
        ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
        ...(opts.headers || {}),
      },
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
    return data;
  }

  async function renderAnalytics(panel) {
    const defaultUrl = (DATA.settings?.telemetryUrl || 'https://yutaev-telemetry.yutaev.workers.dev').replace(/\/+$/, '');
    const saved = getTelAuth();

    const showConnect = (errMsg = '') => {
      panel.innerHTML = `
        <div class="panel-head">
          <div>
            <h1>${ghostSVG('#3dff7a', 24)} ANALYTICS &amp; SECURITY</h1>
            <p>Live traffic, Real IP logs (Cloudflare <code>CF-Connecting-IP</code>), flood detection and IP blocklist.</p>
          </div>
        </div>
        <div class="maze-box panel-card" style="max-width:600px">
          <h2><i class="fa-solid fa-shield-halved"></i> CONNECT TO TELEMETRY WORKER</h2>
          <form id="tel-connect-form">
            <div class="field">
              <label>CLOUDFLARE WORKER URL</label>
              <input type="url" name="url" value="${esc(saved?.url || defaultUrl)}" required>
            </div>
            <div class="field">
              <label>TELEMETRY ADMIN KEY</label>
              <input type="password" name="key" placeholder="Saved in local data/telemetry-admin-key.txt" required>
            </div>
            <div class="check-row" style="margin-bottom:16px">
              <label class="check"><input type="checkbox" name="remember"> REMEMBER ON THIS BROWSER (SESSION ONLY BY DEFAULT)</label>
            </div>
            ${errMsg ? `<p class="form-err">${esc(errMsg)}</p>` : ''}
            <button type="submit" class="btn btn-pac btn-sm"><i class="fa-solid fa-plug"></i> CONNECT &amp; LOAD STATS</button>
          </form>
        </div>`;
      $('#tel-connect-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const url = String(fd.get('url') || '').trim().replace(/\/+$/, '');
        const key = String(fd.get('key') || '').trim();
        const remember = e.target.remember.checked;
        try {
          await telReq(url, '/api/stats', key);
          saveTelAuth(url, key, remember);
          toast('TELEMETRY CONNECTED!');
          renderAnalytics(panel);
        } catch (err) {
          showConnect(err.message);
        }
      });
    };

    if (!saved?.key || !saved?.url) return showConnect();

    panel.innerHTML = `
      <div class="panel-head">
        <div>
          <h1>${ghostSVG('#3dff7a', 24)} ANALYTICS &amp; SECURITY</h1>
          <p>Loading live stats from <code>${esc(saved.url)}</code>...</p>
        </div>
      </div>`;

    let stats;
    try {
      stats = await telReq(saved.url, '/api/stats', saved.key);
    } catch (err) {
      return showConnect(err.message);
    }

    const t = stats.totals || {};
    const blockedSet = new Set((stats.blocked || []).map((b) => b.ip));

    const doBlock = async (ip, reason = 'Manual block from /admin') => {
      try {
        await telReq(saved.url, '/api/block', saved.key, { method: 'POST', body: JSON.stringify({ ip, reason }) });
        toast(`BLOCKED ${ip}`);
        renderAnalytics(panel);
      } catch (err) { toast(err.message, true); }
    };
    const doUnblock = async (ip) => {
      try {
        await telReq(saved.url, '/api/unblock', saved.key, { method: 'POST', body: JSON.stringify({ ip }) });
        toast(`UNBLOCKED ${ip}`);
        renderAnalytics(panel);
      } catch (err) { toast(err.message, true); }
    };

    panel.innerHTML = `
      <div class="panel-head">
        <div>
          <h1>${ghostSVG('#3dff7a', 24)} ANALYTICS &amp; SECURITY</h1>
          <p>Connected to <code>${esc(saved.url)}</code> · Flood limit: 25 req/min per IP.</p>
        </div>
        <div class="panel-actions">
          <button type="button" class="btn btn-cyan btn-sm" id="tel-refresh"><i class="fa-solid fa-rotate"></i> REFRESH</button>
          <button type="button" class="btn btn-pink btn-sm" id="tel-key"><i class="fa-solid fa-key"></i> CHANGE KEY</button>
          <button type="button" class="btn btn-red btn-sm" id="tel-clear30"><i class="fa-solid fa-broom"></i> CLEAR &gt;30D</button>
        </div>
      </div>

      <div class="stat-cards">
        <div class="maze-box stat-card" style="--stat-c:${COLORS.inky}"><i class="fa-solid fa-clock"></i><b>${t.visits24h || 0}</b><span>TODAY (24H)</span></div>
        <div class="maze-box stat-card" style="--stat-c:${COLORS.pinky}"><i class="fa-solid fa-calendar-week"></i><b>${t.visits7d || 0}</b><span>LAST 7 DAYS</span></div>
        <div class="maze-box stat-card" style="--stat-c:${COLORS.pac}"><i class="fa-solid fa-calendar-days"></i><b>${t.visits30d ?? t.totalVisits ?? 0}</b><span>LAST 30 DAYS</span></div>
        <div class="maze-box stat-card" style="--stat-c:${t.suspicious24h ? COLORS.blinky : '#3dff7a'}"><i class="fa-solid fa-shield-halved"></i><b>${t.uniqueIps24h || 0} · ${t.suspicious24h || 0}</b><span>UNIQUE IPS · ALERTS</span></div>
      </div>

      ${(stats.alerts || []).length ? `
      <div class="maze-box panel-card alert-banner">
        <h2><i class="fa-solid fa-skull-crossbones"></i> ACTIVE FLOOD / SUSPICIOUS ALERTS (24H)</h2>
        <div class="adm-table-wrap"><table class="adm-table">
          <thead><tr><th>IP</th><th>GEO / ISP</th><th>HITS</th><th>BLOCKED HITS</th><th>LAST SEEN</th><th>ACTION</th></tr></thead>
          <tbody>
            ${stats.alerts.map((a) => `<tr>
              <td><code>${esc(a.ip)}</code></td>
              <td>${esc([a.country, a.city].filter(Boolean).join(', '))}${a.org ? `<br><small style="color:var(--dim)">${esc(a.org)}</small>` : ''}</td>
              <td><b>${a.hits}</b></td>
              <td>${a.blocked_hits || 0}</td>
              <td>${fmtTs(a.last_ts)}</td>
              <td>${blockedSet.has(a.ip)
                ? `<button type="button" class="btn btn-sm btn-cyan" data-unblock="${esc(a.ip)}">UNBLOCK</button>`
                : `<button type="button" class="btn btn-sm btn-red" data-block="${esc(a.ip)}">BLOCK IP</button>`}</td>
            </tr>`).join('')}
          </tbody>
        </table></div>
      </div>` : ''}

      <div class="three-col">
        <div class="maze-box panel-card">
          <h2><i class="fa-solid fa-file-lines"></i> TOP PAGES (7D)</h2>
          ${(stats.topPages || []).length
            ? stats.topPages.map((p) => `<div class="bar-row"><span title="${esc(p.path)}"><code>${esc(p.path)}</code></span><b>${p.hits}</b></div>`).join('')
            : '<p style="color:var(--dim)">No data yet.</p>'}
        </div>
        <div class="maze-box panel-card">
          <h2><i class="fa-solid fa-share-from-square"></i> TOP REFERRERS (7D)</h2>
          ${(stats.topReferrers || []).length
            ? stats.topReferrers.map((rf) => `<div class="bar-row"><span title="${esc(rf.referrer)}">${esc(rf.referrer)}</span><b>${rf.hits}</b></div>`).join('')
            : '<p style="color:var(--dim)">No data yet.</p>'}
        </div>
        <div class="maze-box panel-card">
          <h2><i class="fa-solid fa-earth-africa"></i> TOP COUNTRIES (7D)</h2>
          ${(stats.topCountries || []).length
            ? stats.topCountries.map((c) => `<div class="bar-row"><span>${esc(c.country || 'XX')}</span><b>${c.hits}</b></div>`).join('')
            : '<p style="color:var(--dim)">No data yet.</p>'}
        </div>
      </div>

      <div class="maze-box panel-card">
        <h2><i class="fa-solid fa-network-wired"></i> TOP VISITOR IPS (24H)</h2>
        <div class="adm-table-wrap"><table class="adm-table">
          <thead><tr><th>REAL IP</th><th>LOCATION</th><th>ASN / ISP</th><th>HITS</th><th>REQ/MIN</th><th>FLOOD</th><th>LAST SEEN</th><th>ACTION</th></tr></thead>
          <tbody>
            ${(stats.topIps || []).length ? stats.topIps.map((x) => `<tr>
              <td><code>${esc(x.ip)}</code></td>
              <td>${esc([x.country, x.city].filter(Boolean).join(', ') || '—')}</td>
              <td class="ua-cell" title="${esc(x.org || '')}">${x.asn ? `AS${esc(x.asn)} ` : ''}${esc(x.org || '—')}</td>
              <td><b>${x.hits}</b></td>
              <td><span class="${(x.rpm || 0) >= 15 ? 'rpm-hot' : ''}">${x.rpm || 0}/m</span></td>
              <td>${x.suspicious ? `<span class="pill status-flood">${x.suspicious}</span>` : '0'}</td>
              <td>${fmtTs(x.last_ts)}</td>
              <td>${blockedSet.has(x.ip)
                ? `<button type="button" class="btn btn-sm btn-cyan" data-unblock="${esc(x.ip)}">UNBLOCK</button>`
                : `<button type="button" class="btn btn-sm btn-red" data-block="${esc(x.ip)}">BLOCK</button>`}</td>
            </tr>`).join('') : '<tr><td colspan="8" style="color:var(--dim)">No visits recorded yet.</td></tr>'}
          </tbody>
        </table></div>
      </div>

      <div class="maze-box panel-card">
        <h2><i class="fa-solid fa-heart"></i> TOP WRITEUP REACTIONS</h2>
        <div class="adm-table-wrap"><table class="adm-table">
          <thead><tr><th>PATH</th><th>👍</th><th>❤️</th><th>🔥</th><th>👻</th><th>TOTAL</th></tr></thead>
          <tbody>
            ${(stats.topReactions || []).length ? stats.topReactions.map((rx) => `<tr>
              <td><code>${esc(rx.path)}</code></td>
              <td>${rx.likes || 0}</td>
              <td>${rx.hearts || 0}</td>
              <td>${rx.fires || 0}</td>
              <td>${rx.ghosts || 0}</td>
              <td><b>${rx.total || 0}</b></td>
            </tr>`).join('') : '<tr><td colspan="6" style="color:var(--dim)">No reactions yet.</td></tr>'}
          </tbody>
        </table></div>
      </div>

      <div class="maze-box panel-card">
        <h2><i class="fa-solid fa-ban"></i> BLOCKED IPS (${(stats.blocked || []).length})</h2>
        <form id="manual-block-form" class="block-form">
          <input type="text" name="ip" placeholder="IP address (e.g. 1.2.3.4)" required>
          <input type="text" name="reason" placeholder="Reason (e.g. DDoS / Scraper)">
          <button type="submit" class="btn btn-red btn-sm"><i class="fa-solid fa-ban"></i> BLOCK IP</button>
        </form>
        <div class="adm-table-wrap"><table class="adm-table">
          <thead><tr><th>IP</th><th>REASON</th><th>DATE</th><th>ACTION</th></tr></thead>
          <tbody>
            ${(stats.blocked || []).length ? stats.blocked.map((b) => `<tr>
              <td><code>${esc(b.ip)}</code></td>
              <td>${esc(b.reason || '—')}</td>
              <td>${fmtTs(b.created_at)}</td>
              <td><button type="button" class="btn btn-sm btn-cyan" data-unblock="${esc(b.ip)}">UNBLOCK</button></td>
            </tr>`).join('') : '<tr><td colspan="4" style="color:var(--dim)">No blocked IPs.</td></tr>'}
          </tbody>
        </table></div>
      </div>

      <div class="maze-box panel-card">
        <h2><i class="fa-solid fa-list"></i> RECENT VISITOR LOG (LAST 50)</h2>
        <div class="adm-table-wrap"><table class="adm-table">
          <thead><tr><th>TIME</th><th>REAL IP</th><th>GEO</th><th>PATH</th><th>REFERRER</th><th>USER-AGENT</th><th>STATUS</th><th></th></tr></thead>
          <tbody>
            ${(stats.recent || []).length ? stats.recent.map((r) => {
              const stCls = r.blocked ? 'status-blocked' : r.suspicious ? 'status-flood' : 'status-ok';
              const stTxt = r.blocked ? 'BLOCKED' : r.suspicious ? 'FLOOD' : 'OK';
              return `<tr>
                <td style="white-space:nowrap">${fmtTs(r.ts)}</td>
                <td><code>${esc(r.ip)}</code></td>
                <td style="white-space:nowrap">${esc([r.country, r.city].filter(Boolean).join(', ') || '—')}</td>
                <td><code>${esc(r.path)}</code></td>
                <td class="ua-cell" title="${esc(r.referrer || '')}">${esc(r.referrer || '—')}</td>
                <td class="ua-cell" title="${esc(r.ua || '')}">${esc(r.ua || '—')}</td>
                <td><span class="pill ${stCls}">${stTxt}</span></td>
                <td>${blockedSet.has(r.ip)
                  ? `<button type="button" class="icon-btn" data-unblock="${esc(r.ip)}" title="Unblock"><i class="fa-solid fa-unlock"></i></button>`
                  : `<button type="button" class="icon-btn danger" data-block="${esc(r.ip)}" title="Block IP"><i class="fa-solid fa-ban"></i></button>`}</td>
              </tr>`;
            }).join('') : '<tr><td colspan="8" style="color:var(--dim)">No logs yet.</td></tr>'}
          </tbody>
        </table></div>
      </div>`;

    $('#tel-refresh').addEventListener('click', () => renderAnalytics(panel));
    $('#tel-key').addEventListener('click', () => { clearTelAuth(); showConnect(); });
    $('#tel-clear30').addEventListener('click', async () => {
      if (!confirm('Delete visit logs older than 30 days?')) return;
      try {
        await telReq(saved.url, '/api/clear', saved.key, { method: 'POST', body: JSON.stringify({ olderThanDays: 30 }) });
        toast('OLD LOGS CLEARED');
        renderAnalytics(panel);
      } catch (err) { toast(err.message, true); }
    });
    $('#manual-block-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      doBlock(String(fd.get('ip') || '').trim(), String(fd.get('reason') || '').trim() || 'Manual block');
    });
    $$('[data-block]', panel).forEach((b) => b.addEventListener('click', () => {
      if (confirm(`Block IP ${b.dataset.block}?`)) doBlock(b.dataset.block);
    }));
    $$('[data-unblock]', panel).forEach((b) => b.addEventListener('click', () => doUnblock(b.dataset.unblock)));
  }

  // ------------------------------------------------------------ UPLOADS
  async function renderUploads(panel) {
    panel.innerHTML = `
      <div class="panel-head">
        <div>
          <h1>${ghostSVG(COLORS.pinky, 24)} MEDIA / UPLOADS</h1>
          <p>Upload images or PDFs (up to 20 MB) to use inside writeups, projects and certificates.</p>
        </div>
        <div class="panel-actions">
          <input type="file" id="media-file" class="hidden-file" accept="image/*,.pdf,application/pdf" multiple>
          <button type="button" class="btn btn-pac btn-sm" id="media-up-btn"><i class="fa-solid fa-upload"></i> UPLOAD FILES</button>
        </div>
      </div>
      <div id="media-body"><p style="color:var(--dim);font-family:var(--pixel);font-size:9px">LOADING...</p></div>`;

    const drawList = () => {
      const box = $('#media-body');
      if (!UPLOADS.length) {
        box.innerHTML = `<div class="maze-box empty">${ghostSVG(COLORS.fright, 44)}<br>NO UPLOADED FILES YET</div>`;
        return;
      }
      box.innerHTML = `<div class="media-grid">${UPLOADS.map((f) => {
        const isPdf = /\.pdf$/i.test(f.name);
        return `<div class="media-card">
          <div class="media-thumb">${isPdf ? '<i class="fa-solid fa-file-pdf"></i>' : `<img src="${safeUrl(f.url)}" alt="${esc(f.name)}" loading="lazy">`}</div>
          <div class="media-info">
            <div class="media-name">${esc(f.name)}</div>
            <div class="media-size">${fmtBytes(f.size)}</div>
            <div class="media-actions">
              <button type="button" class="icon-btn" data-copy="${esc(f.url)}" title="Copy URL"><i class="fa-solid fa-link"></i></button>
              <button type="button" class="icon-btn" data-copy="${isPdf ? `[PDF](${esc(f.url)})` : `![](${esc(f.url)})`}" title="Copy Markdown"><i class="fa-brands fa-markdown"></i></button>
              <a class="icon-btn" href="${safeUrl(f.url)}" target="_blank" rel="noopener noreferrer" title="Open"><i class="fa-solid fa-up-right-from-square"></i></a>
              <button type="button" class="icon-btn danger" data-del-file="${esc(f.name)}" title="Delete"><i class="fa-solid fa-trash"></i></button>
            </div>
          </div>
        </div>`;
      }).join('')}</div>`;
      $$('[data-copy]', box).forEach((b) => b.addEventListener('click', () => {
        navigator.clipboard.writeText(b.dataset.copy).then(() => toast('COPIED!'));
      }));
      $$('[data-del-file]', box).forEach((b) => b.addEventListener('click', async () => {
        const name = b.dataset.delFile;
        if (!confirm(`Delete "${name}"?`)) return;
        try {
          await api(`/api/admin/uploads/${encodeURIComponent(name)}`, { method: 'DELETE' });
          UPLOADS = UPLOADS.filter((x) => x.name !== name);
          drawList();
          savedToast('FILE DELETED!');
        } catch (err) {
          toast(err.message, true);
        }
      }));
    };

    try {
      UPLOADS = await api('/api/admin/uploads');
      drawList();
    } catch (err) {
      $('#media-body').innerHTML = `<p class="c-red">${esc(err.message)}</p>`;
    }

    const fileInp = $('#media-file');
    $('#media-up-btn').addEventListener('click', () => fileInp.click());
    fileInp.addEventListener('change', async () => {
      const files = [...fileInp.files];
      if (!files.length) return;
      for (const f of files) {
        try {
          await uploadFile(f);
        } catch (err) {
          toast(`${f.name}: ${err.message}`, true);
        }
      }
      fileInp.value = '';
      UPLOADS = await api('/api/admin/uploads');
      drawList();
      savedToast('UPLOAD COMPLETE!');
    });
  }

  // ------------------------------------------------------------ SECURITY & BACKUP
  function renderSecurity(panel) {
    const isGh = MODE === 'github';
    panel.innerHTML = `
      <div class="panel-head">
        <div>
          <h1>${ghostSVG(COLORS.clyde, 24)} SECURITY &amp; BACKUP</h1>
          <p>${isGh ? 'Manage your GitHub connection and export / import backups.' : 'Change your admin password or export / import all site data as JSON.'}</p>
        </div>
      </div>

      ${isGh ? `
      <div class="maze-box panel-card">
        <h2><i class="fa-brands fa-github"></i> GITHUB PAGES CONNECTION</h2>
        <div class="gh-info-box">
          <div><b>Repository:</b> <code>${esc(GH.repo)}</code></div>
          <div><b>Branch:</b> <code>${esc(GH.branch)}</code></div>
          <div><b>Data file:</b> <code>${GH_DATA_PATH}</code></div>
          <div style="margin-top:8px;color:var(--dim)">Every save commits directly to GitHub. GitHub Actions rebuilds and publishes <code>https://yut3ev.github.io</code> in ~30–60 seconds.</div>
        </div>
        <div class="backup-row">
          <a href="https://github.com/${esc(GH.repo)}/actions" target="_blank" rel="noopener" class="btn btn-cyan btn-sm"><i class="fa-solid fa-play"></i> VIEW DEPLOYS</a>
          <button type="button" id="gh-refresh-btn" class="btn btn-pac btn-sm"><i class="fa-solid fa-rotate"></i> RELOAD FROM GITHUB</button>
        </div>
      </div>` : `
      <div class="maze-box panel-card">
        <h2><i class="fa-solid fa-key"></i> CHANGE ADMIN PASSWORD</h2>
        <form id="pw-form" class="form-grid">
          <div class="field"><label>CURRENT PASSWORD</label><input type="password" name="current" required></div>
          <div class="field"><label>NEW PASSWORD (MIN 8 CHARS)</label><input type="password" name="next" minlength="8" required></div>
          <div class="span-2">
            <button type="submit" class="btn btn-pac btn-sm"><i class="fa-solid fa-shield-halved"></i> UPDATE PASSWORD</button>
          </div>
        </form>
      </div>`}

      <div class="maze-box panel-card">
        <h2><i class="fa-solid fa-shield-halved"></i> ACTIVE SECURITY CONTROLS</h2>
        <div class="gh-info-box" style="border-color:#3dff7a;background:rgba(61,255,122,.05)">
          <div>✅ <b>Strict CSP &amp; No-Referrer:</b> Blocks unauthorized scripts, framing &amp; token referrer leaks.</div>
          <div>✅ <b>DOMPurify + SRI (SHA-384):</b> Sanitizes all Markdown/HTML previews &amp; pins CDN scripts.</div>
          <div>✅ <b>Clickjacking Guard:</b> Prevents embedding <code>/admin</code> inside iframes.</div>
          <div>✅ <b>Session-Only Default + 30m Idle Lock:</b> Wipes tokens automatically on tab close or inactivity.</div>
          <div>✅ <b>Worker Brute-Force Protection:</b> Locks IPs for 15 min after 5 failed Telemetry key attempts.</div>
          <div>✅ <b>Repo Write Verification:</b> Rejects tokens without push access.</div>
        </div>
        <div class="backup-row">
          <button type="button" id="lock-now-btn" class="btn btn-red btn-sm"><i class="fa-solid fa-lock"></i> LOCK NOW &amp; WIPE TOKENS</button>
        </div>
      </div>

      <div class="maze-box panel-card">
        <h2><i class="fa-solid fa-database"></i> DATA BACKUP</h2>
        <p style="color:var(--dim);margin:0 0 18px;font-size:13.5px">Export your profile, writeups, projects, certificates, socials, skills and experience as a JSON backup.</p>
        <div class="backup-row">
          <button type="button" id="export-btn" class="btn btn-cyan btn-sm"><i class="fa-solid fa-download"></i> EXPORT JSON</button>
          <input type="file" id="import-file" class="hidden-file" accept=".json,application/json">
          <button type="button" id="import-btn" class="btn btn-pink btn-sm"><i class="fa-solid fa-file-import"></i> IMPORT JSON</button>
        </div>
      </div>`;

    if (isGh) {
      $('#gh-refresh-btn').addEventListener('click', async () => {
        try {
          DATA = await ghLoadSite();
          renderNav();
          toast('RELOADED FROM GITHUB!');
        } catch (err) {
          toast(err.message, true);
        }
      });
    } else {
      $('#pw-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        try {
          await localApi('/api/admin/password', { method: 'POST', body: { current: fd.get('current'), next: fd.get('next') } });
          DATA.meta = { ...(DATA.meta || {}), initialPassword: false };
          $('#pw-warn').hidden = true;
          e.target.reset();
          toast('PASSWORD UPDATED!');
        } catch (err) {
          toast(err.message, true);
        }
      });
    }

    $('#lock-now-btn')?.addEventListener('click', () => {
      clearGhAuth();
      clearTelAuth();
      DATA = null;
      showLogin();
      toast('ALL SAVED TOKENS WIPED & LOCKED!');
    });

    $('#export-btn').addEventListener('click', () => {
      if (MODE === 'local') {
        location.href = '/api/admin/export';
        return;
      }
      const { meta, auth, ...clean } = DATA;
      const blob = new Blob([JSON.stringify(clean, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `yutaev-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    });

    const impInp = $('#import-file');
    $('#import-btn').addEventListener('click', () => impInp.click());
    impInp.addEventListener('change', async () => {
      const file = impInp.files[0];
      if (!file) return;
      if (!confirm('Importing a backup will overwrite your current site data. Continue?')) { impInp.value = ''; return; }
      try {
        const json = JSON.parse(await file.text());
        await api('/api/admin/import', { method: 'POST', body: json });
        DATA = await api('/api/admin/data');
        renderNav();
        savedToast('BACKUP IMPORTED!');
      } catch (err) {
        toast(err.message || 'Invalid JSON file', true);
      } finally {
        impInp.value = '';
      }
    });
  }

  // ------------------------------------------------------------ events & init
  $('#login-ghosts').innerHTML = [COLORS.blinky, COLORS.pinky, COLORS.inky, COLORS.clyde].map((c) => ghostSVG(c, 32, 'left')).join('');

  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = $('#login-err');
    errEl.hidden = true;
    try {
      await localApi('/api/login', { method: 'POST', body: { password: $('#login-pw').value } });
      DATA = await localApi('/api/admin/data');
      showDash();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
    }
  });

  $('#gh-login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = $('#gh-login-err');
    errEl.hidden = true;
    const repo = $('#gh-repo').value.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '').replace(/\/+$/, '');
    const branch = $('#gh-branch').value.trim() || 'main';
    const token = $('#gh-token').value.trim();
    const remember = $('#gh-remember').checked;
    GH = { repo, branch, token, sha: '' };
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      DATA = await ghLoadSite();
      saveGhAuth(GH, remember);
      showDash();
      toast('CONNECTED TO GITHUB!');
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
    } finally {
      btn.disabled = false;
    }
  });

  $('#logout-btn').addEventListener('click', async () => {
    if (MODE === 'local') {
      try { await localApi('/api/logout', { method: 'POST' }); } catch { /* ignore */ }
    }
    clearGhAuth();
    clearTelAuth();
    DATA = null;
    showLogin();
  });

  // 30-minute idle auto-lock
  let idleTimer = null;
  const resetIdle = () => {
    clearTimeout(idleTimer);
    if (!DATA) return;
    idleTimer = setTimeout(() => {
      clearGhAuth();
      clearTelAuth();
      DATA = null;
      showLogin();
      toast('SESSION LOCKED DUE TO INACTIVITY', true);
    }, 30 * 60 * 1000);
  };
  ['mousemove', 'keydown', 'click', 'touchstart'].forEach((ev) => document.addEventListener(ev, resetIdle, { passive: true }));

  $('#adm-nav').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (b) goTab(b.dataset.tab);
  });
  $('#pw-warn-btn').addEventListener('click', () => goTab('security'));
  $('#side-toggle').addEventListener('click', () => $('#sidebar').classList.toggle('open'));

  $('#modal').addEventListener('click', (e) => {
    if (e.target.closest('[data-close-modal]')) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#modal').hidden) closeModal();
  });

  (async function init() {
    try {
      const r = await fetch('/api/me', { credentials: 'same-origin' });
      const ct = r.headers.get('content-type') || '';
      if (r.ok && ct.includes('application/json')) {
        MODE = 'local';
        const me = await r.json();
        if (me.admin) {
          DATA = await localApi('/api/admin/data');
          showDash();
        } else {
          showLogin();
        }
        return;
      }
    } catch { /* static host */ }

    MODE = 'github';
    const saved = loadSavedGh();
    if (saved?.token && saved?.repo) {
      GH = { repo: saved.repo, branch: saved.branch || 'main', token: saved.token, sha: '' };
      try {
        DATA = await ghLoadSite();
        showDash();
        return;
      } catch {
        clearGhAuth();
      }
    }
    showLogin();
  })();
})();
