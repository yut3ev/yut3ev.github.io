import express from 'express';
import multer from 'multer';
import { marked } from 'marked';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  loadDB, saveDB, hashPassword, verifyPassword, newSecret,
  COLLECTIONS, UPLOAD_DIR, ROOT_DIR, PW_FILE,
} from './lib/store.js';

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const SESSION_HOURS = 12;
const COOKIE = 'pm_session';

const { db, initialPassword } = loadDB();
if (initialPassword) {
  if (!process.env.ADMIN_PASSWORD) fs.writeFileSync(PW_FILE, initialPassword + '\n');
  console.log('\n  ==============================================');
  console.log('   ADMIN PASSWORD: ' + initialPassword);
  console.log('   (also saved in data/initial-admin-password.txt)');
  console.log('   Change it from /admin -> Security');
  console.log('  ==============================================\n');
}

marked.setOptions({ gfm: true });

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
const SETTINGS_FIELDS = ['siteName', 'name', 'title', 'roles', 'tagline', 'about', 'avatar', 'location', 'education', 'email', 'resume',
  'available', 'availableText', 'seoDescription', 'footerText',
  'siteUrl', 'telemetryUrl', 'pgpFingerprint', 'pgpPublicKey', 'securityExpires',
  'giscusEnabled', 'giscusRepo', 'giscusRepoId', 'giscusCategory', 'giscusCategoryId'];

// ---------------------------------------------------------------- helpers
const escHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const readTime = (md) => Math.max(1, Math.round(String(md || '').split(/\s+/).filter(Boolean).length / 200));
const toTags = (v) => (Array.isArray(v) ? v : String(v || '').split(','))
  .map((t) => String(t).trim().replace(/^#/, '')).filter(Boolean).slice(0, 20);

function slugify(s) {
  return String(s || '').toLowerCase().normalize('NFKD')
    .replace(/[^\p{L}\p{N}\s-]/gu, '').trim()
    .replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'item';
}
function uniqueSlug(col, base, selfId) {
  let s = base; let n = 2;
  while (db[col].some((x) => x.slug === s && x.id !== selfId)) s = `${base}-${n++}`;
  return s;
}
function clean(col, body = {}, existing = {}) {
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
const publicList = (items) => items
  .filter((i) => i.published !== false)
  .map(({ content, content_ar, ...rest }) => ({ ...rest, readTime: readTime(content) }));

// ---------------------------------------------------------------- auth
function getCookie(req, name) {
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > -1 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}
const sign = (p) => crypto.createHmac('sha256', db.auth.secret).update(p).digest('base64url');
function makeToken() {
  const p = `${Date.now() + SESSION_HOURS * 3600e3}.${crypto.randomBytes(8).toString('hex')}`;
  return `${p}.${sign(p)}`;
}
function isAuthed(req) {
  const t = getCookie(req, COOKIE);
  if (!t) return false;
  const i = t.lastIndexOf('.');
  if (i < 0) return false;
  const p = t.slice(0, i); const s = t.slice(i + 1);
  const exp = Number(p.split('.')[0]);
  if (!exp || exp < Date.now()) return false;
  const e = sign(p);
  return s.length === e.length && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(e));
}
function setSession(req, res, token, maxAge) {
  const secure = req.secure ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; HttpOnly; Path=/; SameSite=Strict; Max-Age=${maxAge}${secure}`);
}
function requireAdmin(req, res, next) {
  if (!isAuthed(req)) return res.status(401).json({ error: 'Unauthorized' });
  if (req.method !== 'GET' && req.get('x-requested-with') !== 'pacman') return res.status(403).json({ error: 'Forbidden' });
  next();
}
function colGuard(req, res, next) {
  if (!COLLECTIONS.includes(req.params.col)) return res.status(404).json({ error: 'Unknown collection' });
  next();
}

// ---------------------------------------------------------------- app
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use(express.json({ limit: '10mb' }));

// ---- public API
app.get('/api/site', (req, res) => {
  res.json({
    settings: db.settings,
    aboutHtml: marked.parse(db.settings.about || ''),
    socials: db.socials,
    skills: db.skills,
    experience: db.experience,
    certificates: db.certificates,
    hof: db.hof,
    platforms: db.platforms,
    projects: publicList(db.projects),
    writeups: publicList(db.writeups),
  });
});

app.get('/api/:col(writeups|projects)/:slug', (req, res) => {
  const { col, slug } = req.params;
  const admin = isAuthed(req);
  const list = db[col].filter((x) => admin || x.published !== false)
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const idx = list.findIndex((x) => x.slug === slug);
  if (idx < 0) return res.status(404).json({ error: 'Not found' });
  const item = list[idx];
  const brief = (x) => (x ? { title: x.title, title_ar: x.title_ar || '', slug: x.slug } : null);
  res.json({
    ...item,
    html: marked.parse(item.content || ''),
    html_ar: item.content_ar ? marked.parse(item.content_ar) : '',
    readTime: readTime(item.content),
    newer: brief(list[idx - 1]),
    older: brief(list[idx + 1]),
  });
});

// ---- auth API
const attempts = new Map();
app.post('/api/login', (req, res) => {
  const ip = req.ip;
  const a = attempts.get(ip) || { n: 0, until: 0 };
  if (a.until > Date.now()) {
    return res.status(429).json({ error: `Too many attempts. Try again in ${Math.ceil((a.until - Date.now()) / 60000)} min.` });
  }
  if (!verifyPassword(req.body?.password || '', db.auth)) {
    a.n += 1;
    if (a.n >= 5) { a.until = Date.now() + 15 * 60e3; a.n = 0; }
    attempts.set(ip, a);
    return res.status(401).json({ error: 'GAME OVER — wrong password' });
  }
  attempts.delete(ip);
  setSession(req, res, makeToken(), SESSION_HOURS * 3600);
  res.json({ ok: true });
});
app.post('/api/logout', (req, res) => { setSession(req, res, '', 0); res.json({ ok: true }); });
app.get('/api/me', (req, res) => res.json({ admin: isAuthed(req) }));

// ---- admin API
app.get('/api/admin/data', requireAdmin, (req, res) => {
  const { auth, ...rest } = db;
  res.json({ ...rest, meta: { initialPassword: fs.existsSync(PW_FILE) } });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  for (const k of SETTINGS_FIELDS) {
    if (!(k in req.body)) continue;
    let v = req.body[k];
    if (k === 'roles') v = (Array.isArray(v) ? v : String(v || '').split('\n')).map((s) => String(s).trim()).filter(Boolean);
    else if (k === 'available' || k === 'giscusEnabled') v = Boolean(v);
    else v = String(v ?? '');
    db.settings[k] = v;
  }
  saveDB(db);
  res.json(db.settings);
});

const ALLOWED_EXT = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.pdf', '.ico', '.avif']);
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, ALLOWED_EXT.has(path.extname(file.originalname).toLowerCase())),
});
app.post('/api/admin/upload', requireAdmin, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'File type not allowed (png, jpg, gif, webp, avif, pdf)' });
  res.json({ url: `/uploads/${req.file.filename}`, name: req.file.originalname });
});
app.get('/api/admin/uploads', requireAdmin, (req, res) => {
  const files = fs.readdirSync(UPLOAD_DIR).filter((f) => !f.startsWith('.')).map((f) => {
    const st = fs.statSync(path.join(UPLOAD_DIR, f));
    return { name: f, url: `/uploads/${f}`, size: st.size, time: st.mtimeMs };
  }).sort((a, b) => b.time - a.time);
  res.json(files);
});
app.delete('/api/admin/uploads/:name', requireAdmin, (req, res) => {
  const name = req.params.name;
  if (!/^[\w.-]+$/.test(name)) return res.status(400).json({ error: 'Bad name' });
  const p = path.join(UPLOAD_DIR, name);
  if (fs.existsSync(p)) fs.unlinkSync(p);
  res.json({ ok: true });
});

app.post('/api/admin/preview', requireAdmin, (req, res) => {
  res.json({ html: marked.parse(String(req.body?.markdown || '')) });
});

app.post('/api/admin/password', requireAdmin, (req, res) => {
  const { current, next } = req.body || {};
  if (!verifyPassword(current || '', db.auth)) return res.status(400).json({ error: 'Current password is wrong' });
  if (!next || String(next).length < 8) return res.status(400).json({ error: 'New password must be at least 8 characters' });
  db.auth = { ...hashPassword(next), secret: newSecret() };
  saveDB(db);
  if (fs.existsSync(PW_FILE)) fs.unlinkSync(PW_FILE);
  setSession(req, res, makeToken(), SESSION_HOURS * 3600);
  res.json({ ok: true });
});

app.get('/api/admin/export', requireAdmin, (req, res) => {
  const { auth, ...rest } = db;
  res.setHeader('Content-Disposition', `attachment; filename="site-backup-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json(rest);
});
app.post('/api/admin/import', requireAdmin, (req, res) => {
  const data = req.body || {};
  if (typeof data !== 'object' || !data.settings) return res.status(400).json({ error: 'Invalid backup file' });
  db.settings = data.settings;
  for (const c of COLLECTIONS) if (Array.isArray(data[c])) db[c] = data[c].map((x) => ({ ...x, id: x.id || crypto.randomUUID() }));
  saveDB(db);
  res.json({ ok: true });
});

app.post('/api/admin/:col/reorder', requireAdmin, colGuard, (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
  const col = req.params.col;
  const map = new Map(db[col].map((x) => [x.id, x]));
  const ordered = ids.map((i) => map.get(i)).filter(Boolean);
  const rest = db[col].filter((x) => !ids.includes(x.id));
  db[col] = [...ordered, ...rest];
  saveDB(db);
  res.json(db[col]);
});
app.post('/api/admin/:col', requireAdmin, colGuard, (req, res) => {
  const col = req.params.col;
  const item = { id: crypto.randomUUID(), ...clean(col, req.body) };
  db[col].unshift(item);
  saveDB(db);
  res.json(item);
});
app.put('/api/admin/:col/:id', requireAdmin, colGuard, (req, res) => {
  const col = req.params.col;
  const i = db[col].findIndex((x) => x.id === req.params.id);
  if (i < 0) return res.status(404).json({ error: 'Not found' });
  db[col][i] = { ...db[col][i], ...clean(col, req.body, db[col][i]) };
  saveDB(db);
  res.json(db[col][i]);
});
app.delete('/api/admin/:col/:id', requireAdmin, colGuard, (req, res) => {
  const col = req.params.col;
  db[col] = db[col].filter((x) => x.id !== req.params.id);
  saveDB(db);
  res.json({ ok: true });
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// ---- RFC 9116 security.txt & PGP public key
app.get('/.well-known/security.txt', (req, res) => {
  const s = db.settings || {};
  const base = String(s.siteUrl || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
  const contact = s.email ? `mailto:${s.email}` : `${base}/#contact`;
  const expires = s.securityExpires || '2027-12-30T23:59:59.000Z';
  const lines = [
    `Contact: ${contact}`,
    `Expires: ${expires}`,
    `Encryption: ${base}/pgp-key.asc`,
    'Preferred-Languages: en, ar',
    `Canonical: ${base}/.well-known/security.txt`,
    `Acknowledgments: ${base}/hof/`,
  ];
  res.type('text/plain; charset=utf-8').send(lines.join('\n') + '\n');
});
app.get('/pgp-key.asc', (req, res) => {
  const key = String(db.settings?.pgpPublicKey || '').trim();
  const body = key || '# PGP public key not configured yet.\n# Add your ASCII-armored key from /admin -> Profile & Texts.\n';
  res.type('text/plain; charset=utf-8').send(body + '\n');
});

// ---- static
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));
app.use('/uploads', express.static(path.join(PUBLIC_DIR, 'uploads'), { maxAge: '7d' }));
app.use(express.static(PUBLIC_DIR, { index: false }));

app.get(['/admin', '/admin/*'], (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'admin.html')));

const INDEX = fs.readFileSync(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
app.get('*', (req, res) => {
  const s = db.settings;
  const brand = s.siteName || 'yutaev';
  let title = `${brand} — ${s.name || 'Portfolio'}`;
  let desc = s.seoDescription || s.tagline || '';
  const m = req.path.match(/^\/(writeups|projects)\/([^/]+)/);
  if (m) {
    let slug = m[2];
    try { slug = decodeURIComponent(slug); } catch { /* ignore */ }
    const it = db[m[1]].find((x) => x.slug === slug);
    if (it) { title = `${it.title} — ${brand}`; desc = it.summary || desc; }
  }
  const safeTitle = escHtml(title);
  const safeDesc = escHtml(desc);
  const html = INDEX
    .replace(/<title>[^<]*<\/title>/, `<title>${safeTitle}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${safeDesc}">`)
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${safeTitle}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${safeDesc}">`);
  res.type('html').send(html);
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

app.listen(PORT, () => {
  console.log(`  PAC-SITE running  ->  http://localhost:${PORT}`);
  console.log(`  Admin panel       ->  http://localhost:${PORT}/admin`);
});
