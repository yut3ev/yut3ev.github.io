// Generates static SEO-ready HTML pages (with Open Graph meta tags), sitemap.xml, rss.xml, and robots.txt into _site/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const OUT_DIR = path.join(ROOT, '_site');
const DATA_FILE = path.join(PUBLIC_DIR, 'data', 'site.json');

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const escXml = (s) => esc(s);
const absUrl = (base, p) => {
  if (!p) return '';
  if (/^https?:\/\//i.test(p)) return p;
  return base.replace(/\/+$/, '') + '/' + String(p).replace(/^\/+/, '');
};

function injectMeta(template, { title, desc, url, image = '', type = 'website' }) {
  let html = template;
  const t = esc(title);
  const d = esc(desc);
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${t}</title>`);
  html = html.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${d}">`);
  html = html.replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${t}">`);
  html = html.replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${d}">`);
  html = html.replace(/<meta property="og:type" content="[^"]*">/, `<meta property="og:type" content="${type}">`);

  const extra = [
    `<link rel="canonical" href="${esc(url)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">`,
    `<meta name="twitter:title" content="${t}">`,
    `<meta name="twitter:description" content="${d}">`,
  ];
  if (image) {
    extra.push(`<meta property="og:image" content="${esc(image)}">`);
    extra.push(`<meta name="twitter:image" content="${esc(image)}">`);
  }
  html = html.replace('</head>', `  ${extra.join('\n  ')}\n</head>`);
  return html;
}

function writePage(relDir, html) {
  const dir = path.join(OUT_DIR, relDir);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
}

// 1. Copy public -> _site
fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.cpSync(PUBLIC_DIR, OUT_DIR, { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, '.nojekyll'), '');

// 2. Load data & template
const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
const tpl = fs.readFileSync(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
const s = data.settings || {};
const baseUrl = String(s.siteUrl || 'https://yut3ev.github.io').replace(/\/+$/, '');
const brand = s.siteName || 'yutaev';
const defaultDesc = s.seoDescription || s.tagline || `${brand} — ${s.name || ''}`;
const defaultImg = absUrl(baseUrl, s.avatar || '');

// 3. Home, 404 & admin
fs.writeFileSync(path.join(OUT_DIR, 'index.html'), injectMeta(tpl, {
  title: `${brand} — ${s.name || 'Portfolio'}`,
  desc: defaultDesc,
  url: `${baseUrl}/`,
  image: defaultImg,
}));
fs.copyFileSync(path.join(OUT_DIR, 'index.html'), path.join(OUT_DIR, '404.html'));
fs.mkdirSync(path.join(OUT_DIR, 'admin'), { recursive: true });
fs.copyFileSync(path.join(OUT_DIR, 'admin.html'), path.join(OUT_DIR, 'admin', 'index.html'));

// 4. Static section routes
const urls = [{ loc: `${baseUrl}/`, lastmod: new Date().toISOString().slice(0, 10), priority: '1.0' }];
const sections = [
  ['about', `About — ${brand}`, s.tagline || defaultDesc, '0.8'],
  ['writeups', `Writeups — ${brand}`, `Bug bounty reports, CTF walkthroughs and DFIR investigations by ${s.name || brand}.`, '0.9'],
  ['projects', `Projects — ${brand}`, `Security tools and projects by ${s.name || brand}.`, '0.8'],
  ['hof', `Hall of Fame — ${brand}`, `Hall of Fame recognitions, CVEs and responsible disclosures by ${s.name || brand}.`, '0.8'],
  ['certificates', `Certificates — ${brand}`, `Certifications earned by ${s.name || brand}.`, '0.7'],
  ['cv', `CV — ${brand}`, `Interactive resume & CV for ${s.name || brand}.`, '0.85'],
  ['pgp', `PGP & Security — ${brand}`, `PGP Public Key and RFC 9116 security.txt for ${s.name || brand}.`, '0.6'],
  ['play', `Arcade Mode — ${brand}`, `Play mini Pac-Man on ${brand}.`, '0.5'],
];
for (const [route, title, desc, priority] of sections) {
  const url = `${baseUrl}/${route}/`;
  writePage(route, injectMeta(tpl, { title, desc, url, image: defaultImg }));
  urls.push({ loc: url, lastmod: new Date().toISOString().slice(0, 10), priority });
}

// 5. Writeups
const writeups = (data.writeups || []).filter((w) => w.published !== false)
  .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
for (const w of writeups) {
  const url = `${baseUrl}/writeups/${encodeURIComponent(w.slug)}/`;
  writePage(path.join('writeups', w.slug), injectMeta(tpl, {
    title: `${w.title} — ${brand}`,
    desc: w.summary || defaultDesc,
    url,
    image: absUrl(baseUrl, w.cover || s.avatar || ''),
    type: 'article',
  }));
  urls.push({ loc: url, lastmod: (w.date || '').slice(0, 10) || new Date().toISOString().slice(0, 10), priority: '0.85' });
}

// 6. Projects
const projects = (data.projects || []).filter((p) => p.published !== false)
  .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
for (const p of projects) {
  const url = `${baseUrl}/projects/${encodeURIComponent(p.slug)}/`;
  writePage(path.join('projects', p.slug), injectMeta(tpl, {
    title: `${p.title} — ${brand}`,
    desc: p.summary || defaultDesc,
    url,
    image: absUrl(baseUrl, p.image || s.avatar || ''),
    type: 'article',
  }));
  urls.push({ loc: url, lastmod: (p.date || '').slice(0, 10) || new Date().toISOString().slice(0, 10), priority: '0.8' });
}

// 7. sitemap.xml
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url>
    <loc>${escXml(u.loc)}</loc>
    <lastmod>${escXml(u.lastmod)}</lastmod>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(OUT_DIR, 'sitemap.xml'), sitemap);

// 8. rss.xml (published writeups)
const rssItems = writeups.map((w) => {
  const link = `${baseUrl}/writeups/${encodeURIComponent(w.slug)}/`;
  const pubDate = w.date && !isNaN(new Date(w.date)) ? new Date(w.date).toUTCString() : new Date().toUTCString();
  return `    <item>
      <title>${escXml(w.title)}</title>
      <link>${escXml(link)}</link>
      <guid isPermaLink="true">${escXml(link)}</guid>
      <description>${escXml(w.summary || '')}</description>
      ${w.category ? `<category>${escXml(w.category)}</category>` : ''}
      <pubDate>${pubDate}</pubDate>
    </item>`;
}).join('\n');

const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escXml(`${brand} — Writeups`)}</title>
    <link>${escXml(`${baseUrl}/`)}</link>
    <description>${escXml(defaultDesc)}</description>
    <language>en</language>
    <atom:link href="${escXml(`${baseUrl}/rss.xml`)}" rel="self" type="application/rss+xml" />
${rssItems}
  </channel>
</rss>
`;
fs.writeFileSync(path.join(OUT_DIR, 'rss.xml'), rss);

// 9. robots.txt
const robots = `User-agent: *
Allow: /
Disallow: /admin

Sitemap: ${baseUrl}/sitemap.xml
`;
fs.writeFileSync(path.join(OUT_DIR, 'robots.txt'), robots);

// 10. RFC 9116 /.well-known/security.txt & /pgp-key.asc
const wkDir = path.join(OUT_DIR, '.well-known');
fs.mkdirSync(wkDir, { recursive: true });
const secContact = s.email ? `mailto:${s.email}` : `${baseUrl}/#contact`;
const secExpires = s.securityExpires || '2027-12-30T23:59:59.000Z';
const secTxt = [
  `Contact: ${secContact}`,
  `Expires: ${secExpires}`,
  `Encryption: ${baseUrl}/pgp-key.asc`,
  'Preferred-Languages: en, ar',
  `Canonical: ${baseUrl}/.well-known/security.txt`,
  `Acknowledgments: ${baseUrl}/hof/`,
].join('\n') + '\n';
fs.writeFileSync(path.join(wkDir, 'security.txt'), secTxt);

const pgpKey = String(s.pgpPublicKey || '').trim()
  || '# PGP public key not configured yet.\n# Add your ASCII-armored key from /admin -> Profile & Texts.\n';
fs.writeFileSync(path.join(OUT_DIR, 'pgp-key.asc'), pgpKey + '\n');

console.log(`Built _site: ${urls.length} URLs, ${writeups.length} writeups in rss.xml, ${projects.length} projects, security.txt & pgp-key.asc.`);
