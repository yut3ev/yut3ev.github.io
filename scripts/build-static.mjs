// Generates static SEO-ready HTML pages (with Open Graph meta tags & auto 1200x630 Pac-Man OG PNG cards),
// sitemap.xml, rss.xml, robots.txt, /.well-known/security.txt, and /pgp-key.asc into _site/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const OUT_DIR = path.join(ROOT, '_site');
const OG_DIR = path.join(OUT_DIR, 'og');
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

const CAT_COLORS = {
  'Bug Bounty': '#ff0000',
  CTF: '#00ffff',
  DFIR: '#ffb852',
  Research: '#ffb8ff',
  PROJECT: '#ffb8ff',
};

function wrapLines(text, maxChars, maxLines) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length <= maxChars) {
      cur = (cur + ' ' + w).trim();
    } else {
      if (cur) lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    lines[maxLines - 1] = lines[maxLines - 1].replace(/[.,;:\s]*$/, '') + '…';
  }
  return lines;
}

function ghostSvgInline(x, y, color) {
  return `<g transform="translate(${x},${y}) scale(2.8)">
    <path fill="${color}" d="M1 14V6.5a6 6 0 0 1 12 0V14l-2-2-2 2-2-2-2 2-2-2-2 2z"/>
    <circle cx="4.6" cy="6" r="1.9" fill="#fff"/>
    <circle cx="9.4" cy="6" r="1.9" fill="#fff"/>
    <circle cx="4.1" cy="6.2" r="1" fill="#2121de"/>
    <circle cx="8.9" cy="6.2" r="1" fill="#2121de"/>
  </g>`;
}

function renderOgPng({ brand, author, siteHost, category, accent, title, summary, tags = [] }) {
  const titleLines = wrapLines(title, 30, 3);
  const sumLines = wrapLines(summary, 62, 2);
  const titleY0 = 210;
  const titleSvg = titleLines.map((ln, i) =>
    `<text x="72" y="${titleY0 + i * 62}" fill="#ffffff" font-family="DejaVu Sans, Arial, sans-serif" font-size="48" font-weight="700">${escXml(ln)}</text>`
  ).join('');
  const sumY0 = titleY0 + titleLines.length * 62 + 12;
  const sumSvg = sumLines.map((ln, i) =>
    `<text x="72" y="${sumY0 + i * 34}" fill="#a8a8dc" font-family="DejaVu Sans, Arial, sans-serif" font-size="23">${escXml(ln)}</text>`
  ).join('');

  let tagX = 72;
  const tagY = Math.min(485, sumY0 + sumLines.length * 34 + 34);
  const tagSvg = (tags || []).slice(0, 4).map((tg) => {
    const label = `#${tg}`;
    const w = Math.max(82, label.length * 13 + 28);
    if (tagX + w > 1120) return '';
    const el = `<g>
      <rect x="${tagX}" y="${tagY - 26}" width="${w}" height="36" rx="8" fill="#061f26" stroke="#00ffff" stroke-width="2"/>
      <text x="${tagX + w / 2}" y="${tagY - 2}" text-anchor="middle" fill="#00ffff" font-family="DejaVu Sans Mono, monospace" font-size="18">${escXml(label)}</text>
    </g>`;
    tagX += w + 12;
    return el;
  }).join('');

  const catLabel = String(category || 'WRITEUP').toUpperCase();
  const catW = Math.max(120, catLabel.length * 14 + 44);
  const dots = [];
  for (let x = 220; x <= 760; x += 48) dots.push(`<rect x="${x}" y="553" width="10" height="10" fill="#ffb8ae"/>`);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="#000000"/>
    <defs>
      <pattern id="dotgrid" width="36" height="36" patternUnits="userSpaceOnUse">
        <circle cx="18" cy="18" r="1.6" fill="rgba(255,184,174,0.14)"/>
      </pattern>
    </defs>
    <rect width="1200" height="630" fill="url(#dotgrid)"/>
    <rect x="22" y="22" width="1156" height="586" rx="22" fill="#030318" fill-opacity="0.92" stroke="#2121de" stroke-width="6"/>
    <rect x="34" y="34" width="1132" height="562" rx="14" fill="none" stroke="#2121de" stroke-width="3"/>

    <!-- Top brand + category pill -->
    <rect x="72" y="68" width="190" height="44" rx="10" fill="#ffe600"/>
    <text x="167" y="99" text-anchor="middle" fill="#000000" font-family="DejaVu Sans Mono, monospace" font-size="24" font-weight="700">${escXml(String(brand).toUpperCase())}</text>

    <rect x="280" y="68" width="${catW}" height="44" rx="10" fill="none" stroke="${accent}" stroke-width="3"/>
    <text x="${280 + catW / 2}" y="97" text-anchor="middle" fill="${accent}" font-family="DejaVu Sans Mono, monospace" font-size="20" font-weight="700">${escXml(catLabel)}</text>

    <text x="1124" y="97" text-anchor="end" fill="#00ffff" font-family="DejaVu Sans Mono, monospace" font-size="20">${escXml(siteHost)}</text>

    <!-- Title / Summary / Tags -->
    ${titleSvg}
    ${sumSvg}
    ${tagSvg}

    <!-- Arcade Footer Lane -->
    <line x1="60" y1="520" x2="1140" y2="520" stroke="#2121de" stroke-width="3" stroke-dasharray="10,8"/>
    <path fill="#ffe600" d="M108 558 L138 540 A32 32 0 1 0 138 576 Z"/>
    ${dots.join('')}
    ${ghostSvgInline(800, 536, '#ff0000')}
    ${ghostSvgInline(852, 536, '#ffb8ff')}
    ${ghostSvgInline(904, 536, '#00ffff')}
    ${ghostSvgInline(956, 536, '#ffb852')}
    <text x="1124" y="566" text-anchor="end" fill="#9090c0" font-family="DejaVu Sans, Arial, sans-serif" font-size="21">${escXml(author)}</text>
  </svg>`;

  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: 1200 },
    font: { loadSystemFonts: true },
  });
  return resvg.render().asPng();
}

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
    extra.push('<meta property="og:image:width" content="1200">');
    extra.push('<meta property="og:image:height" content="630">');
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
fs.mkdirSync(OG_DIR, { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, '.nojekyll'), '');

// 2. Load data & template
const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
const tpl = fs.readFileSync(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
const s = data.settings || {};
const baseUrl = String(s.siteUrl || 'https://yut3ev.github.io').replace(/\/+$/, '');
const siteHost = baseUrl.replace(/^https?:\/\//i, '');
const brand = s.siteName || 'yutaev';
const author = s.name || 'Muhamed Ashraf';
const defaultDesc = s.seoDescription || s.tagline || `${brand} — ${author}`;

// Default OG PNG card
const defaultOgBuf = renderOgPng({
  brand,
  author,
  siteHost,
  category: s.title || 'CYBER SECURITY',
  accent: '#ffe600',
  title: `${author}`,
  summary: s.tagline || defaultDesc,
  tags: ['bug-bounty', 'dfir', 'pentesting'],
});
fs.writeFileSync(path.join(OG_DIR, 'default.png'), defaultOgBuf);
const defaultImg = absUrl(baseUrl, s.avatar || '/og/default.png');

// 3. Home, 404 & admin
fs.writeFileSync(path.join(OUT_DIR, 'index.html'), injectMeta(tpl, {
  title: `${brand} — ${author}`,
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
  ['writeups', `Writeups — ${brand}`, `Bug bounty reports, CTF walkthroughs and DFIR investigations by ${author}.`, '0.9'],
  ['projects', `Projects — ${brand}`, `Security tools and projects by ${author}.`, '0.8'],
  ['hof', `Hall of Fame — ${brand}`, `Hall of Fame recognitions, CVEs and responsible disclosures by ${author}.`, '0.8'],
  ['certificates', `Certificates — ${brand}`, `Certifications earned by ${author}.`, '0.7'],
  ['cv', `CV — ${brand}`, `Interactive resume & CV for ${author}.`, '0.85'],
  ['pgp', `PGP & Security — ${brand}`, `PGP Public Key and RFC 9116 security.txt for ${author}.`, '0.6'],
  ['play', `Arcade Mode — ${brand}`, `Play mini Pac-Man on ${brand}.`, '0.5'],
];
for (const [route, title, desc, priority] of sections) {
  const url = `${baseUrl}/${route}/`;
  writePage(route, injectMeta(tpl, { title, desc, url, image: defaultImg }));
  urls.push({ loc: url, lastmod: new Date().toISOString().slice(0, 10), priority });
}

// 5. Writeups (auto OG PNG card when no custom cover)
let ogCount = 1;
const writeups = (data.writeups || []).filter((w) => w.published !== false)
  .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
for (const w of writeups) {
  const url = `${baseUrl}/writeups/${encodeURIComponent(w.slug)}/`;
  let img = absUrl(baseUrl, w.cover || '');
  if (!img) {
    const fileName = `writeups-${w.slug.replace(/[^a-zA-Z0-9_-]/g, '-')}.png`;
    fs.writeFileSync(path.join(OG_DIR, fileName), renderOgPng({
      brand,
      author,
      siteHost,
      category: w.category || 'WRITEUP',
      accent: CAT_COLORS[w.category] || '#ffe600',
      title: w.title,
      summary: w.summary || '',
      tags: w.tags || [],
    }));
    img = `${baseUrl}/og/${fileName}`;
    ogCount++;
  }
  writePage(path.join('writeups', w.slug), injectMeta(tpl, {
    title: `${w.title} — ${brand}`,
    desc: w.summary || defaultDesc,
    url,
    image: img,
    type: 'article',
  }));
  urls.push({ loc: url, lastmod: (w.date || '').slice(0, 10) || new Date().toISOString().slice(0, 10), priority: '0.85' });
}

// 6. Projects (auto OG PNG card when no custom image)
const projects = (data.projects || []).filter((p) => p.published !== false)
  .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
for (const p of projects) {
  const url = `${baseUrl}/projects/${encodeURIComponent(p.slug)}/`;
  let img = absUrl(baseUrl, p.image || '');
  if (!img) {
    const fileName = `projects-${p.slug.replace(/[^a-zA-Z0-9_-]/g, '-')}.png`;
    fs.writeFileSync(path.join(OG_DIR, fileName), renderOgPng({
      brand,
      author,
      siteHost,
      category: 'PROJECT',
      accent: CAT_COLORS.PROJECT,
      title: p.title,
      summary: p.summary || '',
      tags: p.tags || [],
    }));
    img = `${baseUrl}/og/${fileName}`;
    ogCount++;
  }
  writePage(path.join('projects', p.slug), injectMeta(tpl, {
    title: `${p.title} — ${brand}`,
    desc: p.summary || defaultDesc,
    url,
    image: img,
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

console.log(`Built _site: ${urls.length} URLs, ${ogCount} OG PNG cards, ${writeups.length} writeups in rss.xml, ${projects.length} projects.`);
