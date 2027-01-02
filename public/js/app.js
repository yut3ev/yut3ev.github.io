/* Pac-Man portfolio — SPA front-end (yutaev) */
(function () {
  const { ghostSVG, fruitSVG, FRUITS, COLORS } = window.PacSprites;
  const app = document.getElementById('app');
  const live = []; // things to destroy on route change
  let SITE = null;
  let RAW_DATA = null;
  let STATIC_MODE = false;
  let SPLIT_DATA = false;
  const POST_CACHE = new Map();
  let POST_VIEWS = {};
  let LANG = localStorage.getItem('pm_lang') === 'ar' ? 'ar' : 'en';
  let THEME = localStorage.getItem('pm_theme') === 'light' ? 'light' : 'dark';
  const normPath = (p) => {
    const s = String(p || '/').trim();
    return s.length > 1 ? s.replace(/\/+$/, '') || '/' : '/';
  };

  // ------------------------------------------------------------ i18n
  const I18N = {
    en: {
      nav_home: 'HOME', nav_about: 'ABOUT', nav_writeups: 'WRITEUPS', nav_projects: 'PROJECTS',
      nav_hof: 'HOF', nav_certs: 'CERTS', nav_cv: 'CV', nav_play: 'PLAY',
      p1_ready: 'PLAYER 1 · READY!', press_start: '▶ PRESS START', insert_coin: 'INSERT COIN',
      cv: 'CV', char_select: '— CHARACTER SELECT —', player: 'PLAYER', cls: 'CLASS',
      region: 'REGION', writeups: 'WRITEUPS', bonus_items: 'BONUS ITEMS',
      scoreboard: 'SCOREBOARD', latest_writeups: 'LATEST WRITEUPS', projects: 'PROJECTS',
      hof_title: 'HALL OF FAME', certs: 'CERTIFICATES', skills: 'SKILLS',
      view_all: 'VIEW ALL ▸', contact_title: 'INSERT COIN<br>TO CONTINUE',
      contact_desc: "Got a security assessment, a bug bounty collaboration or an incident that needs investigating? Let's talk.",
      about_me: 'ABOUT ME', download_cv: 'DOWNLOAD CV', email_me: 'EMAIL ME',
      power_ups: 'POWER-UPS', experience: 'EXPERIENCE',
      writeups_desc: 'Bug bounty reports, CTF walkthroughs and DFIR investigations. Each ghost colour is a category.',
      projects_desc: "Tools, research and things I've built. Every project is a new level.",
      hof_desc: 'Hall of Fame recognitions, CVEs and responsible vulnerability disclosures.',
      certs_desc: 'Bonus items collected along the way.',
      play_title: 'ARCADE MODE', play_desc: 'Take a break from hunting bugs — hunt some ghosts instead.',
      play_hint: 'ARROWS / WASD TO MOVE · SWIPE ON MOBILE<br>P = PAUSE · ENTER = START / RESTART',
      search_ph: 'search the maze...', all: 'ALL', clear: '✕ CLEAR',
      no_writeups: 'NO WRITEUPS YET', no_projects: 'NO PROJECTS YET', no_certs: 'NO BONUS ITEMS YET',
      no_hof: 'NO HALL OF FAME ENTRIES YET', no_results: 'NO GHOSTS FOUND<br>TRY ANOTHER SEARCH',
      back_to: '◂ BACK TO', min_read: 'MIN READ', prev: '◂ PREVIOUS', next: 'NEXT ▸',
      source: 'SOURCE', live_demo: 'LIVE DEMO', verify: 'VERIFY ▸', view_pdf: 'VIEW PDF',
      view_report: 'ADVISORY ▸', share: 'SHARE', copy_link: 'COPY LINK', copied: 'LINK COPIED!',
      related: 'RELATED WRITEUPS', comments: 'COMMENTS',
      game_over: 'GAME OVER', eaten_msg: 'THIS PAGE WAS EATEN BY A GHOST',
      continue_q: 'CONTINUE?', continue_btn: '▶ CONTINUE', map: '— MAP —',
      cv_title: 'INTERACTIVE CV', cv_sub: 'Auto-synced with /admin — ready to print or save as an ATS-friendly A4 PDF.',
      print_pdf: 'DOWNLOAD / PRINT PDF', ats_mode: 'ATS WHITE', arcade_mode: 'ARCADE DARK',
      static_pdf: 'UPLOADED PDF', cv_summary: 'SUMMARY', cv_exp: 'EXPERIENCE', cv_edu: 'EDUCATION',
      cv_skills: 'SKILLS & TOOLS', cv_hof: 'HALL OF FAME & CVES', cv_projects: 'PROJECTS',
      cv_certs: 'CERTIFICATES', cv_writeups: 'SELECTED WRITEUPS', cv_sections: 'SECTIONS',
      pgp_title: 'PGP & SECURITY.TXT', pgp_sub: 'Encrypted communication key & RFC 9116 vulnerability disclosure policy.',
      pgp_fp: 'FINGERPRINT', copy_fp: 'COPY FINGERPRINT', copy_key: 'COPY PUBLIC KEY',
      dl_asc: 'DOWNLOAD .ASC', pgp_key_lbl: 'ASCII-ARMORED PUBLIC KEY',
      pgp_empty: 'No PGP public key configured yet. Add your key and fingerprint from /admin → Profile & Texts.',
      pgp_usage: 'IMPORT VIA GPG', sectxt_lbl: 'RFC 9116 · /.WELL-KNOWN/SECURITY.TXT', view_raw: 'VIEW RAW',
      views_lbl: 'VIEWS', focus_on: 'FOCUS', focus_off: 'EXIT FOCUS',
      save_post: 'SAVE', saved_post: 'SAVED', saved_chip: '★ SAVED',
      series_lbl: 'SERIES', part_of: 'PART', of_lbl: 'OF',
      platforms_title: 'SECURITY PLATFORMS', react_lbl: 'REACT',
    },
    ar: {
      nav_home: 'الرئيسية', nav_about: 'عني', nav_writeups: 'المقالات', nav_projects: 'المشاريع',
      nav_hof: 'لوحة الشرف', nav_certs: 'الشهادات', nav_cv: 'الـ CV', nav_play: 'العب',
      p1_ready: 'اللاعب 1 · جاهز!', press_start: '▶ ابدأ التصفح', insert_coin: 'تواصل معي',
      cv: 'السيرة الذاتية', char_select: '— بيانات اللاعب —', player: 'الاسم', cls: 'التخصص',
      region: 'الموقع', writeups: 'المقالات', bonus_items: 'الشهادات',
      scoreboard: 'لوحة النتائج', latest_writeups: 'أحدث المقالات والرايتبس', projects: 'المشاريع',
      hof_title: 'لوحة الشرف والثغرات', certs: 'الشهادات', skills: 'المهارات',
      view_all: 'عرض الكل ◂', contact_title: 'مستعد للتحدي الجاي؟<br>خلينا نتكلم',
      contact_desc: 'عندك فحص أمني، تعاون في Bug Bounty، أو حادثة سيبرانية محتاجة تحقيق رقمي؟ ابعتلي رسالة.',
      about_me: 'نبذة عني', download_cv: 'تحميل الـ CV', email_me: 'راسلني',
      power_ups: 'المهارات والتقنيات', experience: 'الخبرات',
      writeups_desc: 'تقارير ثغرات، شروحات CTF، وتحقيقات رقمية DFIR. يدعم المقالات بالعربي والإنجليزي تلقائياً.',
      projects_desc: 'أدوات وسكريبتات ومشاريع أمنية قمت ببنائها.',
      hof_desc: 'الشركات والمنصات التي كرّمت تقاريري الأمنية وثغرات الـ CVE.',
      certs_desc: 'الشهادات الاحترافية التي حصلت عليها في المجال.',
      play_title: 'وضع الأركيد', play_desc: 'خد استراحة من صيد الثغرات واصطاد الأشباح في باك مان.',
      play_hint: 'الأسهم أو WASD للتحرك · السحب على الموبايل<br>P = إيقاف مؤقت · ENTER = بداية / إعادة',
      search_ph: 'ابحث في الموقع...', all: 'الكل', clear: '✕ مسح',
      no_writeups: 'لا توجد مقالات بعد', no_projects: 'لا توجد مشاريع بعد', no_certs: 'لا توجد شهادات بعد',
      no_hof: 'لا توجد سجلات في لوحة الشرف بعد', no_results: 'لا توجد نتائج مطابقة<br>جرّب بحثاً آخر',
      back_to: '▸ العودة إلى', min_read: 'دقيقة قراءة', prev: '▸ السابق', next: 'التالي ◂',
      source: 'الكود', live_demo: 'معاينة', verify: 'تحقق ◂', view_pdf: 'عرض PDF',
      view_report: 'التقرير ◂', share: 'مشاركة', copy_link: 'نسخ الرابط', copied: 'تم نسخ الرابط!',
      related: 'مقالات مشابهة', comments: 'التعليقات',
      game_over: 'انتهت اللعبة', eaten_msg: 'الصفحة دي غير موجودة',
      continue_q: 'العودة للرئيسية؟', continue_btn: '▶ الرئيسية', map: '— الفهرس —',
      cv_title: 'السيرة الذاتية', cv_sub: 'تتحدث تلقائياً من لوحة الأدمن وجاهزة للطباعة أو الحفظ كـ PDF بمقاس A4.',
      print_pdf: 'تحميل / طباعة PDF', ats_mode: 'نسخة بيضاء ATS', arcade_mode: 'ثيم الأركيد',
      static_pdf: 'نسخة PDF مرفوعة', cv_summary: 'نبذة', cv_exp: 'الخبرات', cv_edu: 'التعليم',
      cv_skills: 'المهارات والأدوات', cv_hof: 'لوحة الشرف والثغرات', cv_projects: 'المشاريع',
      cv_certs: 'الشهادات', cv_writeups: 'أبرز المقالات والرايتبس', cv_sections: 'الأقسام',
      pgp_title: 'مفتاح PGP و SECURITY.TXT', pgp_sub: 'مفتاح التواصل المشفّر وملف الإفصاح الأمني القياسي RFC 9116.',
      pgp_fp: 'البصمة (FINGERPRINT)', copy_fp: 'نسخ البصمة', copy_key: 'نسخ المفتاح العام',
      dl_asc: 'تحميل .ASC', pgp_key_lbl: 'المفتاح العام (PGP PUBLIC KEY)',
      pgp_empty: 'لم يتم إضافة مفتاح PGP بعد. أضف المفتاح العام والبصمة من /admin → Profile & Texts.',
      pgp_usage: 'الاستيراد عبر GPG', sectxt_lbl: 'ملف /.WELL-KNOWN/SECURITY.TXT', view_raw: 'عرض الخام',
      views_lbl: 'مشاهدة', focus_on: 'تركيز', focus_off: 'إنهاء التركيز',
      save_post: 'حفظ', saved_post: 'محفوظ', saved_chip: '★ المحفوظة',
      series_lbl: 'سلسلة', part_of: 'الجزء', of_lbl: 'من',
      platforms_title: 'منصات الأمن السيبراني', react_lbl: 'تفاعل',
    },
  };
  const t = (k) => (I18N[LANG] && I18N[LANG][k]) || I18N.en[k] || k;

  // ------------------------------------------------------------ utils
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => { u = String(u || '').trim(); if (!u) return '#'; return /^(https?:\/\/|mailto:|tel:|\/)/i.test(u) ? esc(u) : esc('https://' + u); };
  const iconCls = (c) => (/^[a-z0-9 -]+$/i.test(c || '') ? c : 'fa-solid fa-link');
  const pad = (n, l = 6) => String(n).padStart(l, '0');
  const byDate = (a, b) => String(b.date || '').localeCompare(String(a.date || ''));
  const calcReadTime = (md) => Math.max(1, Math.round(String(md || '').split(/\s+/).filter(Boolean).length / 200));
  const sanitizeHtml = (html) => (window.DOMPurify ? window.DOMPurify.sanitize(String(html || ''), { USE_PROFILES: { html: true } }) : String(html || ''));
  const parseMd = (md) => sanitizeHtml(window.marked ? window.marked.parse(String(md || ''), { gfm: true }) : `<pre>${esc(md || '')}</pre>`)
    .replace(/<img(?![^>]*\bloading=)/gi, '<img loading="lazy" decoding="async"');
  const isArabic = (s) => {
    const str = String(s || '');
    const ar = (str.match(/[\u0600-\u06FF]/g) || []).length;
    const en = (str.match(/[A-Za-z]/g) || []).length;
    return ar > 0 && ar >= en * 0.25;
  };
  const fmtDate = (d) => {
    if (!d) return '';
    const x = new Date(d);
    if (isNaN(x)) return esc(d);
    return x.toLocaleDateString(LANG === 'ar' ? 'ar-EG' : 'en-US', { year: 'numeric', month: 'short', day: '2-digit' }).toUpperCase();
  };
  const CATS = { 'Bug Bounty': COLORS.blinky, THM: COLORS.blinky, CTF: COLORS.inky, OSINT: COLORS.inky, DFIR: COLORS.clyde, Research: COLORS.pinky };
  const catColor = (c) => CATS[c] || COLORS.pac;
  const pickLang = (o, k) => (LANG === 'ar' && o && o[k + '_ar']) ? o[k + '_ar'] : (o?.[k] || '');
  const SEV_COLORS = { Critical: '#ff2b2b', High: '#ff7a33', Medium: COLORS.pac, Low: '#3dff7a', Info: COLORS.inky };
  const sevColor = (s) => SEV_COLORS[s] || COLORS.pac;
  const slug = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
  const lvl = (i) => `LEVEL ${String(i + 1).padStart(2, '0')}`;

  function toast(msg) {
    const el = $('#toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2200);
  }
  async function getJSON(url) {
    const r = await fetch(url, { credentials: 'same-origin' });
    if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
    return r.json();
  }

  // ------------------------------------------------------------ partials
  const socialLinks = (list = SITE.socials) => list.map((s) =>
    `<a class="social" href="${safeUrl(s.url)}" target="_blank" rel="noopener me" title="${esc(s.platform)}" aria-label="${esc(s.platform)}"><i class="${iconCls(s.icon)}"></i></a>`).join('')
    + `<a class="social" href="/rss.xml" target="_blank" rel="noopener" title="RSS Feed" aria-label="RSS Feed"><i class="fa-solid fa-rss"></i></a>`;

  const secHead = (title, color, link, linkText = t('view_all')) => `
    <div class="sec-head reveal">${ghostSVG(color, 28)}<h2>${title}</h2><span class="dots-line"></span>${link ? `<a href="${link}">${linkText}</a>` : ''}</div>`;

  const ghostRow = (size = 30) => [COLORS.blinky, COLORS.pinky, COLORS.inky, COLORS.clyde].map((c) => ghostSVG(c, size, 'left')).join('');

  const getBookmarks = () => {
    try { return JSON.parse(localStorage.getItem('pm_bookmarks') || '[]') || []; } catch { return []; }
  };
  const isBookmarked = (slugVal) => getBookmarks().includes(slugVal);
  const toggleBookmark = (slugVal) => {
    let arr = getBookmarks();
    const had = arr.includes(slugVal);
    arr = had ? arr.filter((x) => x !== slugVal) : [...arr, slugVal];
    try { localStorage.setItem('pm_bookmarks', JSON.stringify(arr)); } catch { /* ignore */ }
    return !had;
  };
  let mermaidPromise = null;
  function loadMermaid() {
    if (window.mermaid) return Promise.resolve(window.mermaid);
    if (mermaidPromise) return mermaidPromise;
    mermaidPromise = new Promise((resolve, reject) => {
      const sc = document.createElement('script');
      sc.src = 'https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.min.js';
      sc.onload = () => {
        window.mermaid.initialize({
          startOnLoad: false,
          theme: 'dark',
          securityLevel: 'strict',
          themeVariables: {
            background: '#04041a',
            primaryColor: '#0e0e3a',
            primaryTextColor: '#ffe600',
            primaryBorderColor: '#2121de',
            lineColor: '#00ffff',
            secondaryColor: '#1a0a2e',
            tertiaryColor: '#05051a',
          },
        });
        resolve(window.mermaid);
      };
      sc.onerror = reject;
      document.head.appendChild(sc);
    });
    return mermaidPromise;
  }

  function safeBadgeEmbed(v) {
    const raw = String(v || '').trim();
    if (!raw) return '';
    const tokMatch = raw.match(/https:\/\/tryhackme\.com\/badge\/t\/([0-9a-f]{32,128})(?:\/embed)?/i);
    if (tokMatch) {
      return `https://tryhackme.com/badge/t/${tokMatch[1]}/embed`;
    }
    if (/^\d{3,12}$/.test(raw)) {
      return `https://tryhackme.com/api/v2/badges/public-profile?userPublicId=${raw}`;
    }
    if (/^https:\/\/tryhackme\.com\/api\/v2\/badges\/public-profile\?userPublicId=\d+$/i.test(raw)) {
      return raw;
    }
    return '';
  }

  function platformsBlock() {
    const list = SITE.platforms || [];
    if (!list.length) return '';
    return `<section class="section container">${secHead(t('platforms_title'), '#3dff7a')}
      <div class="plat-grid">
        ${list.map((p) => {
          const c = /^#[0-9a-f]{3,8}$/i.test(p.color || '') ? p.color : COLORS.inky;
          const statsStr = String(p.stats || '').trim();
          const hasParts = statsStr.includes('·') && !/Edit your/i.test(statsStr);
          const statsHtml = !statsStr ? '' : hasParts
            ? `<div class="plat-metrics">${statsStr.split('·').map((m) => m.trim()).filter(Boolean).map((m) => `<span class="plat-metric">${esc(m)}</span>`).join('')}</div>`
            : `<p class="plat-stats">${esc(statsStr)}</p>`;
          const embed = safeBadgeEmbed(p.embedUrl);
          const headHtml = `<div class="plat-head">
              <div class="plat-id">
                <div class="plat-ico"><i class="${iconCls(p.icon || 'fa-solid fa-shield-halved')}"></i></div>
                <div class="plat-titles">
                  <b>${esc(p.name)}</b>
                  ${p.handle ? `<span class="plat-handle">${esc(p.handle)}</span>` : ''}
                </div>
              </div>
              ${p.rank ? `<span class="plat-rank">${esc(p.rank)}</span>` : ''}
            </div>`;
          if (embed) {
            return `<div class="maze-box plat-card reveal" style="--accent:${c}">
              ${headHtml}
              <div class="plat-embed"><iframe src="${esc(embed)}" title="${esc(p.name)} Live Badge" loading="lazy" referrerpolicy="no-referrer" scrolling="no" class="plat-embed-frame"></iframe></div>
              ${statsHtml}
              <a class="plat-foot plat-foot-link" href="${safeUrl(p.url)}" target="_blank" rel="noopener">
                <span>${esc(p.handle || p.name)}</span>
                <span class="plat-go" aria-hidden="true">PROFILE ↗</span>
              </a>
            </div>`;
          }
          return `<a class="maze-box plat-card reveal" href="${safeUrl(p.url)}" target="_blank" rel="noopener" style="--accent:${c}">
            ${headHtml}
            ${statsHtml}
            <div class="plat-foot">
              <span>${esc(p.handle || p.name)}</span>
              <span class="plat-go" aria-hidden="true">PROFILE ↗</span>
            </div>
          </a>`;
        }).join('')}
      </div></section>`;
  }

  function writeupCard(w) {
    const c = catColor(w.category);
    const title = pickLang(w, 'title');
    const summary = pickLang(w, 'summary');
    const rtl = (LANG === 'ar' && !!(w.title_ar || w.summary_ar)) || isArabic(title + ' ' + summary);
    return `<a class="card reveal ${rtl ? 'rtl' : ''}" ${rtl ? 'dir="rtl"' : ''} href="/writeups/${encodeURIComponent(w.slug)}" style="--accent:${c}">
      ${w.cover ? `<div class="card-img"><img src="${esc(w.cover)}" alt="" width="960" height="540" loading="lazy" decoding="async"></div>` : ''}
      <div class="card-body">
        <div class="card-meta"><span class="badge">${ghostSVG(c, 12)} ${esc(w.category || 'WRITEUP')}</span>
          ${w.difficulty ? `<span class="diff diff-${slug(w.difficulty)}">${esc(w.difficulty)}</span>` : ''}
          ${w.series ? `<span class="series-tag"><i class="fa-solid fa-layer-group"></i> ${esc(w.series)}</span>` : ''}
          ${w.platform ? `<span class="meta-dim">${esc(w.platform)}</span>` : ''}</div>
        <h3>${esc(title)}</h3>
        <p>${esc(summary)}</p>
        ${(w.tags || []).length ? `<div class="tags">${w.tags.slice(0, 5).map((tg) => `<span class="tag">#${esc(tg)}</span>`).join('')}</div>` : ''}
        <div class="card-foot"><span>${fmtDate(w.date)}</span><span class="views-pill" data-views-path="/writeups/${esc(w.slug)}"><i class="fa-regular fa-eye"></i> ${POST_VIEWS[`/writeups/${w.slug}`] ?? 0}</span><span>${w.readTime || 1} ${t('min_read')}</span></div>
      </div>
      <div class="eat-track"><span class="eat-pac pac" style="--s:16px"></span></div>
    </a>`;
  }

  function projectCard(p, i) {
    const colors = [COLORS.pac, COLORS.inky, COLORS.pinky, COLORS.clyde, COLORS.blinky];
    const c = colors[i % colors.length];
    const rtl = isArabic(p.title + ' ' + p.summary);
    return `<a class="card reveal ${rtl ? 'rtl' : ''}" ${rtl ? 'dir="rtl"' : ''} href="/projects/${encodeURIComponent(p.slug)}" style="--accent:${c}">
      ${p.image ? `<div class="card-img"><img src="${esc(p.image)}" alt="" width="960" height="540" loading="lazy" decoding="async"></div>` : ''}
      <div class="card-body">
        <div class="card-level"><span class="proj-lvl">${lvl(i)}</span>${p.featured ? '<span class="proj-feat">★ FEATURED</span>' : ''}</div>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.summary)}</p>
        ${(p.tags || []).length ? `<div class="tags">${p.tags.slice(0, 6).map((tg) => `<span class="tag">${esc(tg)}</span>`).join('')}</div>` : ''}
        <div class="card-foot"><span>${fmtDate(p.date)}</span><span class="views-pill" data-views-path="/projects/${esc(p.slug)}"><i class="fa-regular fa-eye"></i> ${POST_VIEWS[`/projects/${p.slug}`] ?? 0}</span><span class="proj-links">${p.github ? '<span class="proj-src"><i class="fa-brands fa-github"></i> CODE</span>' : ''}${p.demo ? '<span class="proj-src"><i class="fa-solid fa-arrow-up-right-from-square"></i> LIVE</span>' : ''}</span></div>
      </div>
      <div class="eat-track"><span class="eat-pac pac" style="--s:16px"></span></div>
    </a>`;
  }

  function hofCard(h) {
    const c = sevColor(h.severity);
    const sevCls = `sev-${slug(h.severity || 'medium')}`;
    const rtl = isArabic(h.title + ' ' + h.notes);
    return `<div class="card hof-card reveal ${rtl ? 'rtl' : ''}" ${rtl ? 'dir="rtl"' : ''} style="--accent:${c}">
      <div class="hof-top">
        <div class="hof-logo">${h.logo ? `<img src="${esc(h.logo)}" alt="${esc(h.company)}" loading="lazy" decoding="async">` : ghostSVG(c, 28)}</div>
        <div>
          <div class="hof-company">${esc(h.company || 'Program')}</div>
          <div class="hof-badges">
            ${h.severity ? `<span class="sev ${sevCls}">${esc(h.severity)}</span>` : ''}
            ${h.cve ? `<span class="cve-pill">${esc(h.cve)}</span>` : ''}
            ${h.bounty ? `<span class="bounty-pill">${esc(h.bounty)}</span>` : ''}
          </div>
        </div>
      </div>
      <h3>${esc(h.title || '')}</h3>
      ${h.notes ? `<p class="hof-notes">${esc(h.notes)}</p>` : ''}
      <div class="hof-foot">
        <span>${fmtDate(h.date)}</span>
        ${h.url ? `<a class="btn btn-sm btn-cyan" href="${safeUrl(h.url)}" target="_blank" rel="noopener">${t('view_report')}</a>` : ''}
      </div>
    </div>`;
  }

  function certCard(c, i) {
    const f = FRUITS[i % FRUITS.length];
    const isPdf = /\.pdf$/i.test(c.image || '');
    const rawId = String(c.credentialId || '').trim();
    const shortId = rawId.length > 18 ? `${rawId.slice(0, 14)}…` : rawId;
    return `<div class="card cert reveal" style="--accent:${COLORS.pinky}">
      <div class="cert-head">
        <div class="cert-fruit">${fruitSVG(i, 30)}</div>
        <span class="cert-pts">★ ${f.pts} PTS</span>
      </div>
      ${c.image && !isPdf ? `<img class="cert-thumb" src="${esc(c.image)}" alt="${esc(c.title)}" width="400" height="240" loading="lazy" decoding="async" data-zoom>` : ''}
      <h3>${esc(c.title)}</h3>
      ${c.issuer ? `<div class="cert-issuer"><i class="fa-solid fa-award"></i> ${esc(c.issuer)}</div>` : ''}
      <div class="cert-foot">
        <span class="cert-date"${rawId ? ` title="${esc(rawId)}"` : ''}>${fmtDate(c.date)}${shortId ? ` · ID ${esc(shortId)}` : ''}</span>
        <div class="cert-actions">
          ${c.url ? `<a class="btn btn-sm btn-pink" href="${safeUrl(c.url)}" target="_blank" rel="noopener">${t('verify')}</a>` : ''}
          ${isPdf ? `<a class="btn btn-sm btn-cyan" href="${esc(c.image)}" target="_blank" rel="noopener">${t('view_pdf')}</a>` : ''}
          ${!c.url && !isPdf ? '<span class="cert-verified"><i class="fa-solid fa-circle-check"></i> CERTIFIED</span>' : ''}
        </div>
      </div>
    </div>`;
  }

  function skillsBlock() {
    const groups = {};
    for (const s of SITE.skills) (groups[s.category || 'Skills'] ||= []).push(s);
    const colors = [COLORS.pac, COLORS.inky, COLORS.pinky, COLORS.clyde];
    return `<div class="skills-grid">${Object.entries(groups).map(([g, list], i) => {
      const c = colors[i % 4];
      return `<div class="maze-box skill-group reveal" style="--accent:${c}">
        <div class="sg-head">
          <div class="sg-title">
            <span class="sg-ico">${ghostSVG(c, 20)}</span>
            <h3>${esc(g).toUpperCase()}</h3>
          </div>
          <span class="sg-avg">${list.length}</span>
        </div>
        <ul class="sg-list">
          ${list.map((s) => `<li class="skill"><span class="skill-dot" aria-hidden="true">▸</span><span class="skill-name">${esc(s.name)}</span></li>`).join('')}
        </ul>
      </div>`;
    }).join('')}</div>`;
  }

  function experienceBlock() {
    if (!SITE.experience.length) return '';
    const cols = [COLORS.pac, COLORS.inky, COLORS.pinky, COLORS.clyde];
    return `<div class="maze-box hs-table reveal">
      <div class="hs-head">
        <h3>— HIGH SCORES —</h3>
        <span class="hs-count">${SITE.experience.length} ${SITE.experience.length === 1 ? 'ENTRY' : 'ENTRIES'}</span>
      </div>
      <div class="hs-list">
        ${SITE.experience.map((e, i) => `
          <div class="hs-row" style="--rc:${cols[i % 4]}">
            <div class="hs-rank">${['1ST', '2ND', '3RD'][i] || (i + 1) + 'TH'}</div>
            <div class="hs-main">
              <div class="hs-top">
                <div class="hs-role">${esc(e.role)} ${e.company ? `<span class="hs-co">${e.url ? `<a href="${safeUrl(e.url)}" target="_blank" rel="noopener">${esc(e.company)}</a>` : esc(e.company)}</span>` : ''}</div>
                ${e.period ? `<span class="hs-period">${esc(e.period)}</span>` : ''}
              </div>
              ${e.description ? `<div class="hs-desc">${esc(e.description)}</div>` : ''}
            </div>
          </div>`).join('')}
      </div>
    </div>`;
  }

  function contactBlock() {
    const s = SITE.settings;
    return `<section class="section container" id="contact">
      <div class="maze-box contact reveal">
        <div class="ghost-row">${ghostRow(34)}</div>
        <h2>${t('contact_title')}</h2>
        <p>${t('contact_desc')}</p>
        ${s.email ? `<a class="btn btn-pac" href="mailto:${esc(s.email)}"><i class="fa-solid fa-envelope"></i> ${esc(s.email)}</a>` : ''}
        <div class="socials">${socialLinks()}</div>
      </div></section>`;
  }

  function charCard() {
    const s = SITE.settings;
    const handle = '@' + String(s.siteName || 'yutaev').trim().toUpperCase();
    const isEgypt = /egypt|مصر/i.test(String(s.location || ''));
    const egFlag = '<svg class="cc-flag" viewBox="0 0 18 12" width="18" height="12" aria-hidden="true"><rect width="18" height="4" fill="#ce1126"/><rect y="4" width="18" height="4" fill="#ffffff"/><rect y="8" width="18" height="4" fill="#000000"/><path d="M9 4.5 L9.8 6 L9 7.5 L8.2 6 Z" fill="#c09300"/></svg>';
    const topSkills = [...(SITE.skills || [])]
      .sort((a, b) => (Number(b.level) || 0) - (Number(a.level) || 0))
      .slice(0, 3);
    const ghostDefs = [
      [COLORS.blinky, 'BLINKY · OFFENSIVE'],
      [COLORS.pinky, 'PINKY · BUG BOUNTY'],
      [COLORS.inky, 'INKY · DFIR'],
      [COLORS.clyde, 'CLYDE · RESEARCH'],
    ];
    return `<div class="maze-box char-card">
      <div class="cc-head">
        <span class="cc-handle">${esc(handle)}</span>
      </div>

      <div class="cc-stage">
        <div class="cc-ring"></div>
        <div class="char-avatar">
          ${s.avatar
            ? `<img src="${esc(s.avatar)}" alt="${esc(s.name)}" width="256" height="256" fetchpriority="high" decoding="async">`
            : `<svg class="cc-pac-svg" viewBox="0 0 120 120" width="116" height="116" fill="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
                <circle cx="60" cy="60" r="52" stroke="#2121de" stroke-opacity=".45" stroke-width="1.5" stroke-dasharray="4 4"/>
                <path d="M48 60 L72 44 A29 29 0 1 0 72 76 Z" fill="#ffe600"/>
                <polygon points="46,40 52,43.5 46,47" fill="#060922"/>
                <circle cx="76" cy="60" r="3.4" fill="#00ffff"/>
                <circle cx="89" cy="60" r="3.2" fill="#ffb8ae"/>
                <circle cx="101" cy="60" r="2.8" fill="#ffb8ae" opacity=".75"/>
              </svg>`}
        </div>
      </div>

      <div class="cc-identity">
        <h2 class="cc-name">${esc(s.name)}</h2>
        <div class="cc-meta">
          <span class="cc-class">${esc(s.title)}</span>
          ${s.location ? `<span class="cc-loc">${isEgypt ? egFlag : '<i class="fa-solid fa-location-dot"></i>'} ${esc(s.location)}</span>` : ''}
        </div>
      </div>

      <div class="cc-metrics">
        <a class="cc-tile" href="/writeups" style="--mc:${COLORS.blinky}"><b>${SITE.writeups.length}</b><span>${t('writeups')}</span></a>
        <a class="cc-tile" href="/hof" style="--mc:${COLORS.clyde}"><b>${(SITE.hof || []).length}</b><span>HOF</span></a>
        <a class="cc-tile" href="/certificates" style="--mc:${COLORS.inky}"><b>${SITE.certificates.length}</b><span>${t('certs')}</span></a>
      </div>

      ${topSkills.length ? `<div class="cc-tags">
        ${topSkills.map((sk) => `<span class="cc-tag"><i>▸</i>${esc(sk.name)}</span>`).join('')}
      </div>` : ''}

      <div class="cc-patrol" aria-label="Squad ghosts">
        ${ghostDefs.map(([col, tip]) => `<span class="cc-g" title="${esc(tip)}">${ghostSVG(col, 24, 'left')}</span>`).join('')}
      </div>
    </div>`;
  }

  // ------------------------------------------------------------ views
  function viewHome() {
    const s = SITE.settings;
    const writeups = [...SITE.writeups].sort(byDate);
    const latest = [...writeups.filter((w) => w.featured), ...writeups.filter((w) => !w.featured)].slice(0, 3);
    const projects = [...SITE.projects].sort(byDate);
    const featured = [...projects.filter((p) => p.featured), ...projects.filter((p) => !p.featured)].slice(0, 3);
    const hof = [...(SITE.hof || [])].sort(byDate).slice(0, 3);

    app.innerHTML = `
    <section class="hero container">
      <div class="hero-grid">
        <div class="hero-text">
          <p class="p1">${t('p1_ready')}</p>
          <h1 class="hero-name">${esc(s.name)}</h1>
          <p class="hero-role">&gt; <span id="typed"></span><span class="caret">█</span></p>
          <p class="hero-tagline">${esc(s.tagline)}</p>
          ${s.available ? `<p class="status">${esc(s.availableText)}</p><br>` : ''}
          <div class="hero-cta">
            <a class="btn btn-pac" href="/writeups" id="hero-start">${t('press_start')}</a>
            <a class="btn btn-cyan" href="#contact">${t('insert_coin')}</a>
            <a class="btn btn-pink" href="/cv"><i class="fa-solid fa-file-lines"></i> ${t('cv')}</a>
          </div>
          <div class="socials">${socialLinks()}</div>
        </div>
        ${charCard()}
      </div>
      <div class="stage"><canvas id="intermission"></canvas></div>
    </section>

    <section class="section container">
      ${secHead(t('scoreboard'), COLORS.clyde)}
      <div class="scoreboard">
        ${[
          [SITE.writeups.length, t('writeups'), COLORS.blinky, '/writeups', 'STAGE 01'],
          [SITE.projects.length, t('projects'), COLORS.pinky, '/projects', 'STAGE 02'],
          [(SITE.hof || []).length, t('hof_title'), COLORS.inky, '/hof', 'STAGE 03'],
          [SITE.certificates.length, t('certs'), COLORS.clyde, '/certificates', 'STAGE 04'],
        ].map(([n, l, c, href, tag]) => `
          <a class="maze-box score-box reveal" href="${href}" style="--sc:${c}">
            <div class="sb-top">
              <span class="sb-tag">${tag}</span>
              <span class="sb-ico">${ghostSVG(c, 26)}</span>
            </div>
            <div class="sb-mid">
              <b data-count="${n}">0</b>
              <div class="sb-bar" aria-hidden="true"><i></i></div>
            </div>
            <div class="sb-foot">
              <span class="sb-lbl">${l}</span>
              <span class="sb-go" aria-hidden="true">▸</span>
            </div>
          </a>`).join('')}
      </div>
    </section>

    <section class="section container">
      ${secHead(t('latest_writeups'), COLORS.blinky, '/writeups')}
      ${latest.length ? `<div class="grid">${latest.map(writeupCard).join('')}</div>` : emptyMsg(t('no_writeups'))}
    </section>

    ${featured.length ? `<section class="section container">
      ${secHead(t('projects'), COLORS.pinky, '/projects')}
      <div class="grid">${featured.map(projectCard).join('')}</div>
    </section>` : ''}

    ${hof.length ? `<section class="section container">
      ${secHead(t('hof_title'), COLORS.clyde, '/hof')}
      <div class="grid">${hof.map(hofCard).join('')}</div>
    </section>` : ''}

    ${platformsBlock()}

    ${SITE.certificates.length ? `<section class="section container">
      ${secHead(t('certs'), COLORS.inky, '/certificates')}
      <div class="grid">${SITE.certificates.slice(0, 3).map(certCard).join('')}</div>
    </section>` : ''}

    ${contactBlock()}`;

    $('#hero-start')?.addEventListener('click', () => window.PacSfx?.start());
    live.push(new window.Intermission($('#intermission')));
    typeRoles(s.roles && s.roles.length ? s.roles : [s.title]);
  }

  function viewAbout() {
    const s = SITE.settings;
    const rtl = isArabic(s.about || '');
    app.innerHTML = `
    <section class="container page-head"><h1>${ghostSVG(COLORS.pac, 34)} ${t('about_me')}</h1><p>${esc(s.tagline)}</p></section>
    <section class="section container" style="padding-top:30px">
      <div class="about-grid">
        <div class="maze-box about-text prose reveal ${rtl ? 'rtl' : ''}" ${rtl ? 'dir="rtl"' : ''}>${SITE.aboutHtml}
          <div class="post-links">
            <a class="btn btn-pac" href="/cv"><i class="fa-solid fa-file-lines"></i> ${t('download_cv')}</a>
            ${s.email ? `<a class="btn btn-cyan" href="mailto:${esc(s.email)}"><i class="fa-solid fa-envelope"></i> ${t('email_me')}</a>` : ''}
          </div>
        </div>
        ${charCard()}
      </div>
    </section>
    ${SITE.skills.length ? `<section class="section container">${secHead(t('power_ups'), COLORS.inky)}${skillsBlock()}</section>` : ''}
    ${platformsBlock()}
    ${SITE.experience.length ? `<section class="section container">${secHead(t('experience'), COLORS.blinky)}${experienceBlock()}</section>` : ''}
    ${contactBlock()}`;
  }

  function viewWriteups() {
    const params = new URLSearchParams(location.search);
    let cat = params.get('category') || 'ALL';
    let tag = params.get('tag') || '';
    let q = '';
    const all = [...SITE.writeups].sort(byDate);
    const cats = ['ALL', ...new Set(all.map((w) => w.category).filter(Boolean)), '__SAVED__'];

    app.innerHTML = `
    <section class="container page-head"><h1>${ghostSVG(COLORS.blinky, 34)} ${t('nav_writeups')}</h1>
      <p>${t('writeups_desc')}</p></section>
    <section class="container">
      <div class="filters" id="filters">
        ${cats.map((c) => c === '__SAVED__'
          ? `<button class="chip" data-cat="__SAVED__" style="--accent:${COLORS.pac}">${t('saved_chip')} (${getBookmarks().length})</button>`
          : `<button class="chip" data-cat="${esc(c)}" style="--accent:${c === 'ALL' ? COLORS.pac : catColor(c)}">${c === 'ALL' ? '<span class="pac" style="--s:12px"></span>' : ghostSVG(catColor(c), 14)} ${esc(c === 'ALL' ? t('all') : c.toUpperCase())}</button>`).join('')}
        <label class="search"><i class="fa-solid fa-magnifying-glass" style="color:var(--pac)"></i><input id="q" placeholder="${t('search_ph')}" autocomplete="off"></label>
      </div>
      <div id="tag-info"></div>
      <div id="list"></div>
    </section>`;

    const draw = () => {
      $$('.chip', app).forEach((b) => b.classList.toggle('on', b.dataset.cat === cat));
      const ql = q.toLowerCase();
      const bm = cat === '__SAVED__' ? new Set(getBookmarks()) : null;
      const list = all.filter((w) => (cat === 'ALL' || (cat === '__SAVED__' ? bm.has(w.slug) : w.category === cat))
        && (!tag || (w.tags || []).includes(tag))
        && (!ql || [w.title, w.title_ar, w.summary, w.summary_ar, w.platform, w.series, ...(w.tags || [])].join(' ').toLowerCase().includes(ql)));
      $('#tag-info').innerHTML = tag ? `<p style="margin:-10px 0 20px"><span class="tag">#${esc(tag)}</span> <a href="#" id="clear-tag" style="font-family:var(--pixel);font-size:8px;margin-inline-start:8px">${t('clear')}</a></p>` : '';
      $('#list').innerHTML = list.length ? `<div class="grid">${list.map(writeupCard).join('')}</div>` : emptyMsg(t('no_results'));
      const ct = $('#clear-tag'); if (ct) ct.onclick = (e) => { e.preventDefault(); tag = ''; history.replaceState(null, '', '/writeups'); draw(); };
      reveal();
    };
    $('#filters').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) { window.PacSfx?.click(); cat = b.dataset.cat; draw(); } });
    $('#q').addEventListener('input', (e) => { q = e.target.value; draw(); });
    draw();
  }

  function viewProjects() {
    const list = [...SITE.projects].sort(byDate);
    app.innerHTML = `
    <section class="container page-head"><h1>${ghostSVG(COLORS.pinky, 34)} ${t('projects')}</h1><p>${t('projects_desc')}</p></section>
    <section class="section container" style="padding-top:30px">
      ${list.length ? `<div class="grid">${list.map(projectCard).join('')}</div>` : emptyMsg(t('no_projects'))}
    </section>`;
  }

  function viewHof() {
    const all = [...(SITE.hof || [])].sort(byDate);
    let sev = 'ALL';
    let q = '';
    const sevs = ['ALL', ...new Set(all.map((h) => h.severity).filter(Boolean))];
    app.innerHTML = `
    <section class="container page-head"><h1>${ghostSVG(COLORS.clyde, 34)} ${t('hof_title')}</h1><p>${t('hof_desc')}</p></section>
    <section class="container">
      ${all.length ? `
      <div class="filters" id="hof-filters">
        ${sevs.map((s) => `<button class="chip" data-sev="${esc(s)}" style="--accent:${s === 'ALL' ? COLORS.pac : sevColor(s)}">${esc(s === 'ALL' ? t('all') : s.toUpperCase())}</button>`).join('')}
        <label class="search"><i class="fa-solid fa-magnifying-glass" style="color:var(--pac)"></i><input id="hof-q" placeholder="${t('search_ph')}" autocomplete="off"></label>
      </div>` : ''}
      <div id="hof-list"></div>
    </section>`;
    const draw = () => {
      $$('.chip', app).forEach((b) => b.classList.toggle('on', b.dataset.sev === sev));
      const ql = q.toLowerCase();
      const list = all.filter((h) => (sev === 'ALL' || h.severity === sev)
        && (!ql || [h.company, h.title, h.cve, h.bounty, h.notes].join(' ').toLowerCase().includes(ql)));
      $('#hof-list').innerHTML = list.length ? `<div class="grid">${list.map(hofCard).join('')}</div>` : emptyMsg(all.length ? t('no_results') : t('no_hof'));
      reveal();
    };
    $('#hof-filters')?.addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) { window.PacSfx?.click(); sev = b.dataset.sev; draw(); } });
    $('#hof-q')?.addEventListener('input', (e) => { q = e.target.value; draw(); });
    draw();
  }

  function viewCerts() {
    app.innerHTML = `
    <section class="container page-head"><h1>${fruitSVG(0, 36)} ${t('certs')}</h1><p>${t('certs_desc')}</p></section>
    <section class="section container" style="padding-top:30px">
      ${SITE.certificates.length ? `<div class="grid">${SITE.certificates.map(certCard).join('')}</div>` : emptyMsg(t('no_certs'))}
    </section>`;
  }

  function viewCv() {
    const s = SITE.settings || {};
    const siteUrl = String(s.siteUrl || location.origin).replace(/\/+$/, '');
    const roles = (s.roles && s.roles.length ? s.roles : [s.title]).filter(Boolean);
    const skillGroups = {};
    for (const sk of (SITE.skills || [])) (skillGroups[sk.category || 'Skills'] ||= []).push(sk);
    const exp = SITE.experience || [];
    const hof = [...(SITE.hof || [])].sort(byDate);
    const projects = [...(SITE.projects || [])].sort(byDate).slice(0, 6);
    const certs = [...(SITE.certificates || [])].sort(byDate);
    const writeups = [...(SITE.writeups || [])].sort(byDate).slice(0, 6);
    const hasRealEmail = s.email && !/^you@example\.com$/i.test(String(s.email).trim());
    const summaryHtml = String(SITE.aboutHtml || '').replace(/<p>\s*<em>Edit this text[^<]*<\/em>\s*<\/p>/gi, '');
    const summaryRtl = isArabic(s.about || '');

    document.title = `CV — ${s.siteName || 'yutaev'} (${s.name || ''})`;
    const secs = [
      ['summary', t('cv_summary'), Boolean(summaryHtml)],
      ['exp', t('cv_exp'), exp.length > 0],
      ['edu', t('cv_edu'), Boolean(s.education)],
      ['skills', t('cv_skills'), Object.keys(skillGroups).length > 0],
      ['hof', t('cv_hof'), hof.length > 0],
      ['projects', t('cv_projects'), projects.length > 0],
      ['certs', t('cv_certs'), certs.length > 0],
      ['writeups', t('cv_writeups'), writeups.length > 0],
    ];

    app.innerHTML = `
    <section class="container page-head no-print">
      <h1><i class="fa-solid fa-file-lines" style="color:var(--pac)"></i> ${t('cv_title')}</h1>
      <p>${t('cv_sub')}</p>
    </section>

    <section class="container cv-wrap">
      <div class="maze-box cv-toolbar no-print">
        <div class="cv-toolbar-btns">
          <button type="button" class="btn btn-pac btn-sm" id="cv-print"><i class="fa-solid fa-print"></i> ${t('print_pdf')}</button>
          <button type="button" class="btn btn-cyan btn-sm" id="cv-theme"><i class="fa-solid fa-circle-half-stroke"></i> ${t('ats_mode')}</button>
          ${s.resume ? `<a class="btn btn-pink btn-sm" href="${safeUrl(s.resume)}" target="_blank" rel="noopener"><i class="fa-solid fa-file-pdf"></i> ${t('static_pdf')}</a>` : ''}
        </div>
        <div class="cv-toggles">
          <span class="cv-tog-lbl">${t('cv_sections')}:</span>
          ${secs.filter((x) => x[2]).map(([k, label]) => `<label><input type="checkbox" data-cv-sec="${k}" checked> ${esc(label)}</label>`).join('')}
        </div>
      </div>

      <article id="cv-sheet" class="maze-box cv-sheet">
        <header class="cv-header">
          ${s.avatar ? `<img class="cv-avatar" src="${safeUrl(s.avatar)}" alt="${esc(s.name)}" decoding="async">` : ''}
          <div class="cv-id">
            <h1>${esc(s.name || 'Muhamed Ashraf')}</h1>
            <p class="cv-roles">${esc(roles.join(' · '))}</p>
            <div class="cv-contact" dir="ltr">
              ${s.location ? `<span><i class="fa-solid fa-location-dot"></i> ${esc(s.location)}</span>` : ''}
              ${hasRealEmail ? `<a href="mailto:${esc(s.email)}"><i class="fa-solid fa-envelope"></i> ${esc(s.email)}</a>` : ''}
              <a href="${safeUrl(siteUrl)}" target="_blank" rel="noopener"><i class="fa-solid fa-globe"></i> ${esc(siteUrl.replace(/^https?:\/\//, ''))}</a>
              ${(SITE.socials || []).slice(0, 5).map((so) => `<a href="${safeUrl(so.url)}" target="_blank" rel="noopener"><i class="${iconCls(so.icon)}"></i> ${esc(so.platform)}</a>`).join('')}
            </div>
          </div>
        </header>

        ${summaryHtml ? `<section class="cv-sec" data-sec="summary">
          <h2 class="cv-sec-head">${t('cv_summary')}</h2>
          <div class="cv-summary ${summaryRtl ? 'rtl' : ''}" dir="${summaryRtl ? 'rtl' : 'ltr'}">${summaryHtml}</div>
        </section>` : ''}

        ${exp.length ? `<section class="cv-sec" data-sec="exp">
          <h2 class="cv-sec-head">${t('cv_exp')}</h2>
          ${exp.map((e) => `<div class="cv-item" dir="ltr">
            <div class="cv-item-top">
              <b>${esc(e.role)}${e.company ? ` — <span>${e.url ? `<a href="${safeUrl(e.url)}" target="_blank" rel="noopener">${esc(e.company)}</a>` : esc(e.company)}</span>` : ''}</b>
              <em class="cv-date">${esc(e.period)}</em>
            </div>
            ${e.description ? `<p>${esc(e.description)}</p>` : ''}
          </div>`).join('')}
        </section>` : ''}

        ${s.education ? `<section class="cv-sec" data-sec="edu">
          <h2 class="cv-sec-head">${t('cv_edu')}</h2>
          <div class="cv-item" dir="ltr">
            <div class="cv-item-top">
              <b>${esc(s.education)}</b>
            </div>
          </div>
        </section>` : ''}

        ${Object.keys(skillGroups).length ? `<section class="cv-sec" data-sec="skills">
          <h2 class="cv-sec-head">${t('cv_skills')}</h2>
          <div class="cv-skills-cols" dir="ltr">
            ${Object.entries(skillGroups).map(([cat, list]) => `<div class="cv-skill-cat">
              <h3>${esc(cat)}</h3>
              <div class="cv-skill-pills">
                ${list.map((sk) => `<span class="cv-pill">${esc(sk.name)}</span>`).join('')}
              </div>
            </div>`).join('')}
          </div>
        </section>` : ''}

        ${hof.length ? `<section class="cv-sec" data-sec="hof">
          <h2 class="cv-sec-head">${t('cv_hof')}</h2>
          ${hof.map((h) => `<div class="cv-item">
            <div class="cv-item-top">
              <b>${esc(h.company)} — ${esc(h.title)}</b>
              <em class="cv-date">${[h.severity, h.cve, h.bounty, fmtDate(h.date)].filter(Boolean).map(esc).join(' · ')}</em>
            </div>
            ${h.notes ? `<p>${esc(h.notes)}</p>` : ''}
          </div>`).join('')}
        </section>` : ''}

        ${projects.length ? `<section class="cv-sec" data-sec="projects">
          <h2 class="cv-sec-head">${t('cv_projects')}</h2>
          ${projects.map((p) => `<div class="cv-item">
            <div class="cv-item-top">
              <b>${esc(p.title)}${p.github ? ` — <a href="${safeUrl(p.github)}" target="_blank" rel="noopener">${esc(p.github.replace(/^https?:\/\/(www\.)?/, ''))}</a>` : ''}</b>
              <em class="cv-date">${fmtDate(p.date)}</em>
            </div>
            ${p.summary ? `<p>${esc(p.summary)}</p>` : ''}
            ${(p.tags || []).length ? `<div class="cv-inline-tags">${p.tags.slice(0, 6).map((tg) => esc(tg)).join(' · ')}</div>` : ''}
          </div>`).join('')}
        </section>` : ''}

        ${certs.length ? `<section class="cv-sec" data-sec="certs">
          <h2 class="cv-sec-head">${t('cv_certs')}</h2>
          <div class="cv-cert-grid" dir="ltr">
            ${certs.map((c) => `<div class="cv-item cv-cert-item">
              <b>${esc(c.title)}</b>
              <div class="cv-cert-sub">${esc(c.issuer || '')}${c.date ? ` · ${fmtDate(c.date)}` : ''}${c.credentialId ? ` · ID: ${esc(c.credentialId)}` : ''}</div>
            </div>`).join('')}
          </div>
        </section>` : ''}

        ${writeups.length ? `<section class="cv-sec" data-sec="writeups">
          <h2 class="cv-sec-head">${t('cv_writeups')}</h2>
          ${writeups.map((w) => `<div class="cv-item">
            <div class="cv-item-top">
              <b><a href="${safeUrl(`${siteUrl}/writeups/${encodeURIComponent(w.slug)}`)}" target="_blank" rel="noopener">${esc(pickLang(w, 'title'))}</a></b>
              <em class="cv-date">${[w.category, w.platform, fmtDate(w.date)].filter(Boolean).map(esc).join(' · ')}</em>
            </div>
          </div>`).join('')}
        </section>` : ''}

        <footer class="cv-foot">
          ${esc(s.name || '')} · ${esc(siteUrl)}
        </footer>
      </article>
    </section>`;

    const sheet = $('#cv-sheet');
    const themeBtn = $('#cv-theme');
    let light = localStorage.getItem('pm_cv_light') === '1';
    const applyTheme = () => {
      sheet.classList.toggle('cv-light', light);
      themeBtn.innerHTML = `<i class="fa-solid fa-circle-half-stroke"></i> ${light ? t('arcade_mode') : t('ats_mode')}`;
    };
    applyTheme();
    themeBtn.addEventListener('click', () => {
      light = !light;
      localStorage.setItem('pm_cv_light', light ? '1' : '0');
      window.PacSfx?.click();
      applyTheme();
    });
    $('#cv-print').addEventListener('click', () => {
      window.PacSfx?.click();
      window.print();
    });
    $$('[data-cv-sec]', app).forEach((chk) => chk.addEventListener('change', () => {
      const sec = sheet.querySelector(`[data-sec="${chk.dataset.cvSec}"]`);
      if (sec) sec.hidden = !chk.checked;
    }));
  }

  function viewPgp() {
    const s = SITE.settings || {};
    const siteUrl = String(s.siteUrl || location.origin).replace(/\/+$/, '');
    const fp = String(s.pgpFingerprint || '').trim();
    const key = String(s.pgpPublicKey || '').trim();
    const secTxt = [
      `Contact: ${s.email ? `mailto:${s.email}` : `${siteUrl}/#contact`}`,
      `Expires: ${s.securityExpires || '2027-12-30T23:59:59.000Z'}`,
      `Encryption: ${siteUrl}/pgp-key.asc`,
      'Preferred-Languages: en, ar',
      `Canonical: ${siteUrl}/.well-known/security.txt`,
      `Acknowledgments: ${siteUrl}/hof/`,
    ].join('\n');
    const gpgCmd = `curl -sL ${siteUrl}/pgp-key.asc | gpg --import`;

    document.title = `PGP & Security — ${s.siteName || 'yutaev'}`;
    app.innerHTML = `
    <section class="container page-head">
      <h1><i class="fa-solid fa-key" style="color:var(--pac)"></i> ${t('pgp_title')}</h1>
      <p>${t('pgp_sub')}</p>
    </section>

    <section class="container pgp-wrap">
      <div class="maze-box pgp-card">
        <h2><i class="fa-solid fa-fingerprint"></i> ${t('pgp_fp')}</h2>
        <div class="pgp-fp" dir="ltr"><code>${fp ? esc(fp) : 'NOT CONFIGURED YET'}</code></div>
        ${fp ? `<div class="pgp-actions"><button type="button" class="btn btn-sm btn-pac" data-copy-txt="${esc(fp)}"><i class="fa-solid fa-copy"></i> ${t('copy_fp')}</button></div>` : ''}
      </div>

      <div class="maze-box pgp-card">
        <h2><i class="fa-solid fa-lock"></i> ${t('pgp_key_lbl')}</h2>
        ${key ? `
          <pre class="pgp-pre" dir="ltr"><code>${esc(key)}</code></pre>
          <div class="pgp-actions">
            <button type="button" class="btn btn-sm btn-pac" data-copy-txt="${esc(key)}"><i class="fa-solid fa-copy"></i> ${t('copy_key')}</button>
            <a class="btn btn-sm btn-cyan" href="/pgp-key.asc" download="yutaev-pgp.asc"><i class="fa-solid fa-download"></i> ${t('dl_asc')}</a>
          </div>
          <h2 style="margin-top:24px"><i class="fa-solid fa-terminal"></i> ${t('pgp_usage')}</h2>
          <pre class="pgp-pre pgp-cmd" dir="ltr"><code>${esc(gpgCmd)}</code></pre>
          <div class="pgp-actions">
            <button type="button" class="btn btn-sm btn-pink" data-copy-txt="${esc(gpgCmd)}"><i class="fa-solid fa-copy"></i> COPY CMD</button>
          </div>
        ` : `<p class="pgp-empty">${t('pgp_empty')}</p>`}
      </div>

      <div class="maze-box pgp-card">
        <h2><i class="fa-solid fa-shield-halved"></i> ${t('sectxt_lbl')}</h2>
        <pre class="pgp-pre" dir="ltr"><code>${esc(secTxt)}</code></pre>
        <div class="pgp-actions">
          <a class="btn btn-sm btn-cyan" href="/.well-known/security.txt" target="_blank" rel="noopener"><i class="fa-solid fa-up-right-from-square"></i> ${t('view_raw')}</a>
          <button type="button" class="btn btn-sm btn-pac" data-copy-txt="${esc(secTxt)}"><i class="fa-solid fa-copy"></i> COPY</button>
        </div>
      </div>
    </section>`;

    $$('[data-copy-txt]', app).forEach((b) => b.addEventListener('click', () => {
      navigator.clipboard.writeText(b.dataset.copyTxt).then(() => {
        window.PacSfx?.click();
        toast(t('copied'));
      });
    }));
  }

  function getRelatedWriteups(current) {
    const curTags = new Set((current.tags || []).map((x) => x.toLowerCase()));
    return SITE.writeups
      .filter((w) => w.slug !== current.slug)
      .map((w) => {
        let score = 0;
        if (current.category && w.category === current.category) score += 2;
        for (const tg of (w.tags || [])) if (curTags.has(tg.toLowerCase())) score += 1;
        return { w, score };
      })
      .sort((a, b) => b.score - a.score || String(b.w.date || '').localeCompare(String(a.w.date || '')))
      .slice(0, 3)
      .map((x) => x.w);
  }

  function mountGiscus(container) {
    const s = SITE.settings || {};
    if (!container || !s.giscusEnabled || !s.giscusRepo || !s.giscusRepoId || !s.giscusCategoryId) return;
    const sc = document.createElement('script');
    sc.src = 'https://giscus.app/client.js';
    sc.async = true;
    sc.crossOrigin = 'anonymous';
    sc.setAttribute('data-repo', s.giscusRepo);
    sc.setAttribute('data-repo-id', s.giscusRepoId);
    sc.setAttribute('data-category', s.giscusCategory || 'General');
    sc.setAttribute('data-category-id', s.giscusCategoryId);
    sc.setAttribute('data-mapping', 'pathname');
    sc.setAttribute('data-strict', '0');
    sc.setAttribute('data-reactions-enabled', '1');
    sc.setAttribute('data-emit-metadata', '0');
    sc.setAttribute('data-input-position', 'top');
    sc.setAttribute('data-theme', THEME === 'light' ? 'light' : 'dark_high_contrast');
    sc.setAttribute('data-lang', LANG === 'ar' ? 'ar' : 'en');
    container.appendChild(sc);
  }

  async function viewPost(kind, slugParam) {
    let item;
    if (STATIC_MODE) {
      if (SPLIT_DATA) {
        const cacheKey = `${kind}:${slugParam}`;
        if (POST_CACHE.has(cacheKey)) {
          item = POST_CACHE.get(cacheKey);
        } else {
          app.innerHTML = '<div class="loading"><span class="pac" style="--s:34px"></span><p>LOADING...</p></div>';
          try {
            const av = $('meta[name="asset-ver"]')?.content;
            const rawItem = await getJSON(`/data/${kind}/${encodeURIComponent(slugParam)}.json${av ? `?v=${av}` : ''}`);
            item = {
              ...rawItem,
              html: parseMd(rawItem.content),
              html_ar: rawItem.content_ar ? parseMd(rawItem.content_ar) : '',
              readTime: rawItem.readTime || calcReadTime(rawItem.content),
            };
            POST_CACHE.set(cacheKey, item);
          } catch (e) { return view404(); }
        }
      } else if (RAW_DATA) {
        const list = (RAW_DATA[kind] || []).filter((x) => x.published !== false).sort(byDate);
        const idx = list.findIndex((x) => x.slug === slugParam);
        if (idx < 0) return view404();
        const it = list[idx];
        const brief = (x) => (x ? { title: x.title, title_ar: x.title_ar || '', slug: x.slug } : null);
        item = { ...it, html: parseMd(it.content), html_ar: it.content_ar ? parseMd(it.content_ar) : '', readTime: calcReadTime(it.content), newer: brief(list[idx - 1]), older: brief(list[idx + 1]) };
      } else {
        return view404();
      }
    } else {
      try {
        item = await getJSON(`/api/${kind}/${encodeURIComponent(slugParam)}`);
        if (item?.html) item.html = sanitizeHtml(item.html);
        if (item?.html_ar) item.html_ar = sanitizeHtml(item.html_ar);
      } catch (e) { return view404(); }
    }
    const isW = kind === 'writeups';
    if (isW) window.PacAch?.unlock('first_blood');
    const c = isW ? catColor(item.category) : COLORS.pac;
    const cover = isW ? item.cover : item.image;
    const hasAr = isW && !!item.content_ar;
    const displayTitle = pickLang(item, 'title');
    const displaySummary = pickLang(item, 'summary');
    const displayMd = (LANG === 'ar' && hasAr) ? item.content_ar : (item.content || '');
    const displayHtml = (LANG === 'ar' && item.html_ar) ? item.html_ar : item.html;
    const showCover = cover && !String(displayMd || '').includes(cover);
    const postRtl = (LANG === 'ar' && hasAr) || isArabic((displayTitle || '') + ' ' + (displaySummary || '') + ' ' + String(displayMd || '').slice(0, 200));
    const shareUrl = encodeURIComponent(location.href);
    const shareTitle = encodeURIComponent(`${displayTitle} — ${SITE.settings.siteName || 'yutaev'}`);
    const related = isW ? getRelatedWriteups(item) : [];
    const showGiscus = isW && SITE.settings.giscusEnabled && SITE.settings.giscusRepo && SITE.settings.giscusRepoId && SITE.settings.giscusCategoryId;
    const seriesList = isW && item.series
      ? SITE.writeups.filter((w) => w.series === item.series).sort((a, b) => (Number(a.seriesOrder) || 999) - (Number(b.seriesOrder) || 999) || String(a.date || '').localeCompare(String(b.date || '')))
      : [];
    const seriesIdx = seriesList.findIndex((w) => w.slug === item.slug);
    const savedNow = isW && isBookmarked(item.slug);
    const curFont = Math.max(13, Math.min(22, Number(localStorage.getItem('pm_font_size')) || 15.5));
    const telBase = String(SITE?.settings?.telemetryUrl || '').trim().replace(/\/+$/, '');
    const postPath = `/${kind}/${item.slug}`;

    document.title = `${displayTitle} — ${SITE.settings.siteName || SITE.settings.name}`;
    app.innerHTML = `
    <article class="container">
      <a class="back no-focus" href="/${kind}">${t('back_to')} ${isW ? t('nav_writeups') : t('nav_projects')}</a>
      <header class="maze-box post-head ${postRtl ? 'rtl' : ''}" ${postRtl ? 'dir="rtl"' : ''} style="--accent:${c}">
        <div class="card-meta">
          ${isW ? `<span class="badge">${ghostSVG(c, 12)} ${esc(item.category || 'WRITEUP')}</span>` : `<span class="badge">${ghostSVG(COLORS.pinky, 12)} PROJECT</span>`}
          ${item.difficulty ? `<span class="diff diff-${slug(item.difficulty)}">${esc(item.difficulty)}</span>` : ''}
          ${item.platform ? `<span class="meta-dim">${esc(item.platform)}</span>` : ''}
          ${item.published === false ? '<span class="diff diff-hard">DRAFT</span>' : ''}
        </div>
        <h1>${esc(displayTitle)}</h1>
        ${displaySummary ? `<p class="summary">${esc(displaySummary)}</p>` : ''}
        <div class="post-meta">
          ${item.date ? `<span><i class="fa-regular fa-calendar"></i>${fmtDate(item.date)}</span>` : ''}
          <span><i class="fa-regular fa-clock"></i>${item.readTime} ${t('min_read')}</span>
          <span data-views-path="/${kind}/${esc(item.slug)}" data-views-label="1"><i class="fa-regular fa-eye"></i> ${POST_VIEWS[`/${kind}/${item.slug}`] ?? 0} ${t('views_lbl')}</span>
          <span><i class="fa-solid fa-user-secret"></i>${esc(SITE.settings.name)}</span>
        </div>
        ${(item.tags || []).length ? `<div class="tags">${item.tags.map((tg) => isW ? `<a class="tag" href="/writeups?tag=${encodeURIComponent(tg)}">#${esc(tg)}</a>` : `<span class="tag">${esc(tg)}</span>`).join('')}</div>` : ''}
        ${!isW && (item.github || item.demo) ? `<div class="post-links">
          ${item.github ? `<a class="btn btn-pac btn-sm" href="${safeUrl(item.github)}" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i> ${t('source')}</a>` : ''}
          ${item.demo ? `<a class="btn btn-cyan btn-sm" href="${safeUrl(item.demo)}" target="_blank" rel="noopener"><i class="fa-solid fa-play"></i> ${t('live_demo')}</a>` : ''}</div>` : ''}
      </header>
      <div class="read-tools">
        ${hasAr ? `<button type="button" class="btn btn-sm btn-pac" id="post-lang-btn"><i class="fa-solid fa-language"></i> ${LANG === 'ar' ? 'Read in English' : 'اقرأ بالمصري'}</button>` : ''}
        <button type="button" class="btn btn-sm btn-cyan" id="focus-btn"><i class="fa-solid fa-expand"></i> ${t('focus_on')}</button>
        <div class="font-btns">
          <button type="button" class="btn btn-sm btn-pink" id="font-dec" aria-label="Decrease font">A-</button>
          <span id="font-val">${Math.round(curFont)}px</span>
          <button type="button" class="btn btn-sm btn-pink" id="font-inc" aria-label="Increase font">A+</button>
        </div>
        ${isW ? `<button type="button" class="btn btn-sm ${savedNow ? 'btn-pac' : 'btn-cyan'}" id="bm-btn"><i class="fa-${savedNow ? 'solid' : 'regular'} fa-bookmark"></i> ${savedNow ? t('saved_post') : t('save_post')}</button>` : ''}
      </div>
      ${seriesList.length > 1 ? `<div class="maze-box series-box ${postRtl ? 'rtl' : ''}" ${postRtl ? 'dir="rtl"' : ''}>
        <div class="series-head"><i class="fa-solid fa-layer-group"></i> <b>${t('series_lbl')}: ${esc(item.series)}</b> <span>${t('part_of')} ${seriesIdx + 1} ${t('of_lbl')} ${seriesList.length}</span></div>
        <ol class="series-list">
          ${seriesList.map((sw, i) => `<li class="${sw.slug === item.slug ? 'cur' : ''}">
            ${sw.slug === item.slug ? `<span>${i + 1}. ${esc(pickLang(sw, 'title'))}</span>` : `<a href="/writeups/${encodeURIComponent(sw.slug)}">${i + 1}. ${esc(pickLang(sw, 'title'))}</a>`}
          </li>`).join('')}
        </ol>
      </div>` : ''}
      ${showCover ? `<div class="post-cover"><img src="${esc(cover)}" alt="" decoding="async"></div>` : ''}
      <div class="post-layout" id="post-layout">
        <aside class="maze-box toc ${postRtl ? 'rtl' : ''}" id="toc"></aside>
        <div class="prose ${postRtl ? 'rtl' : ''}" ${postRtl ? 'dir="rtl"' : ''} id="prose" style="font-size:${curFont}px">${displayHtml}</div>
      </div>

      ${isW && telBase ? `<div class="maze-box react-bar">
        <span class="share-label"><i class="fa-solid fa-heart"></i> ${t('react_lbl')}</span>
        <div class="react-btns">
          <button type="button" class="react-btn" data-react="like">👍 <b>0</b></button>
          <button type="button" class="react-btn" data-react="heart">❤️ <b>0</b></button>
          <button type="button" class="react-btn" data-react="fire">🔥 <b>0</b></button>
          <button type="button" class="react-btn" data-react="ghost">👻 <b>0</b></button>
        </div>
      </div>` : ''}

      <div class="maze-box share-bar">
        <span class="share-label"><i class="fa-solid fa-share-nodes"></i> ${t('share')}</span>
        <div class="share-btns">
          <button type="button" class="btn btn-sm btn-pac" id="copy-post-link"><i class="fa-solid fa-link"></i> ${t('copy_link')}</button>
          <a class="btn btn-sm btn-cyan share-ext" href="https://twitter.com/intent/tweet?text=${shareTitle}&url=${shareUrl}" target="_blank" rel="noopener"><i class="fa-brands fa-x-twitter"></i> X</a>
          <a class="btn btn-sm btn-pink share-ext" href="https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}" target="_blank" rel="noopener"><i class="fa-brands fa-linkedin-in"></i> LINKEDIN</a>
          <a class="btn btn-sm btn-cyan share-ext" href="https://t.me/share/url?url=${shareUrl}&text=${shareTitle}" target="_blank" rel="noopener"><i class="fa-brands fa-telegram"></i> TELEGRAM</a>
        </div>
      </div>

      <nav class="post-nav">
        ${item.older ? `<a class="maze-box prev" href="/${kind}/${encodeURIComponent(item.older.slug)}"><span>${t('prev')}</span>${esc(pickLang(item.older, 'title'))}</a>` : '<span></span>'}
        ${item.newer ? `<a class="maze-box next" href="/${kind}/${encodeURIComponent(item.newer.slug)}"><span>${t('next')}</span>${esc(pickLang(item.newer, 'title'))}</a>` : ''}
      </nav>

      ${related.length ? `<section class="related-sec">
        ${secHead(t('related'), COLORS.pinky, '/writeups')}
        <div class="grid">${related.map(writeupCard).join('')}</div>
      </section>` : ''}

      ${showGiscus ? `<section class="maze-box comments-box">
        <h3><i class="fa-solid fa-comments"></i> ${t('comments')}</h3>
        <div id="giscus-wrap"></div>
      </section>` : ''}
    </article>`;

    // Per-post language toggle (EN / Egyptian AR)
    $('#post-lang-btn')?.addEventListener('click', () => {
      LANG = LANG === 'ar' ? 'en' : 'ar';
      localStorage.setItem('pm_lang', LANG);
      window.PacSfx?.click();
      renderChrome();
      loadPostViews();
      render();
    });

    // Focus mode toggle
    const focusBtn = $('#focus-btn');
    const toggleFocus = () => {
      const on = document.body.classList.toggle('focus-mode');
      focusBtn.innerHTML = `<i class="fa-solid fa-${on ? 'compress' : 'expand'}"></i> ${on ? t('focus_off') : t('focus_on')}`;
      window.PacSfx?.click();
    };
    focusBtn?.addEventListener('click', toggleFocus);
    live.push({ destroy: () => document.body.classList.remove('focus-mode') });

    // Font size controls
    let fSize = curFont;
    const setFont = (v) => {
      fSize = Math.max(13, Math.min(22, v));
      localStorage.setItem('pm_font_size', String(fSize));
      const pr = $('#prose');
      if (pr) pr.style.fontSize = `${fSize}px`;
      const fv = $('#font-val');
      if (fv) fv.textContent = `${Math.round(fSize)}px`;
    };
    $('#font-dec')?.addEventListener('click', () => setFont(fSize - 1));
    $('#font-inc')?.addEventListener('click', () => setFont(fSize + 1));

    // Bookmark toggle
    $('#bm-btn')?.addEventListener('click', (e) => {
      const nowSaved = toggleBookmark(item.slug);
      const b = e.currentTarget;
      b.className = `btn btn-sm ${nowSaved ? 'btn-pac' : 'btn-cyan'}`;
      b.innerHTML = `<i class="fa-${nowSaved ? 'solid' : 'regular'} fa-bookmark"></i> ${nowSaved ? t('saved_post') : t('save_post')}`;
      window.PacSfx?.click();
      toast(nowSaved ? t('saved_post') : 'REMOVED FROM SAVED');
    });

    // Live reactions
    if (isW && telBase) {
      const paintReacts = (counts = {}, mine = []) => {
        const mSet = new Set(mine);
        $$('.react-btn', app).forEach((b) => {
          const k = b.dataset.react;
          b.classList.toggle('on', mSet.has(k));
          const cntEl = b.querySelector('b');
          if (cntEl) cntEl.textContent = counts[k] ?? 0;
        });
      };
      fetch(`${telBase}/api/reactions?path=${encodeURIComponent(postPath)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (d?.ok) paintReacts(d.counts, d.mine); })
        .catch(() => { /* ignore */ });
      $$('.react-btn', app).forEach((b) => b.addEventListener('click', async () => {
        b.disabled = true;
        try {
          const r = await fetch(`${telBase}/api/reactions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ path: postPath, kind: b.dataset.react }),
          });
          const d = await r.json().catch(() => ({}));
          if (d?.ok) {
            window.PacSfx?.click();
            paintReacts(d.counts, d.mine);
          }
        } catch { /* ignore */ } finally {
          b.disabled = false;
        }
      }));
    }

    $('#copy-post-link')?.addEventListener('click', () => {
      navigator.clipboard.writeText(location.href).then(() => {
        window.PacSfx?.click();
        window.PacAch?.unlock('sharer');
        toast(t('copied'));
      });
    });
    $$('.share-ext', app).forEach((el) => el.addEventListener('click', () => {
      window.PacSfx?.click();
      window.PacAch?.unlock('sharer');
    }));
    enhanceProse($('#prose'));
    buildToc();
    readProgress(isW);
    if (showGiscus) mountGiscus($('#giscus-wrap'));
  }

  function viewPlay() {
    app.innerHTML = `
    <section class="container page-head" style="text-align:center"><h1 style="justify-content:center"><span class="pac" style="--s:30px"></span> ${t('play_title')}</h1>
      <p style="margin:0 auto">${t('play_desc')}</p></section>
    <section class="section container" style="padding-top:30px">
      <div class="maze-box play-wrap">
        <div class="play-hud"><span class="c-red">SCORE<b id="g-score">0</b></span><span class="c-cyan">HIGH<b id="g-best">0</b></span><span class="lives" id="g-lives"></span></div>
        <canvas id="game"></canvas>
        <div class="dpad">
          <button class="up" data-d="up" aria-label="Up">▲</button><button class="left" data-d="left" aria-label="Left">◀</button>
          <button class="down" data-d="down" aria-label="Down">▼</button><button class="right" data-d="right" aria-label="Right">▶</button>
        </div>
      </div>
      <p class="play-hint">${t('play_hint')}</p>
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
    document.title = `GAME OVER — ${SITE.settings.siteName || 'yutaev'}`;
    app.innerHTML = `<section class="container gameover">
      <div class="ghost-row">${ghostRow(44)}</div>
      <h1>${t('game_over')}</h1><p>${t('eaten_msg')}</p>
      <p>${t('continue_q')} <span class="count" id="count">9</span></p>
      <div><a class="btn btn-pac" href="/">${t('continue_btn')}</a></div></section>`;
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
    const step = (ts) => { const p = Math.min(1, (ts - t0) / 900); el.textContent = pad(Math.round(to * p), 2); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  function enhanceProse(root) {
    if (!root) return;
    $$('p, h1, h2, h3, h4, li, blockquote', root).forEach((el) => {
      if (!el.closest('pre')) el.setAttribute('dir', 'auto');
    });
    const LANG_MAP = {
      sh: 'BASH', shell: 'BASH', bash: 'BASH', zsh: 'ZSH',
      py: 'PYTHON', python: 'PYTHON',
      cpp: 'C++', 'c++': 'C++', c: 'C',
      js: 'JS', javascript: 'JS', ts: 'TS', typescript: 'TS',
      ps1: 'POWERSHELL', powershell: 'POWERSHELL',
      txt: 'TEXT', text: 'TEXT', plaintext: 'TEXT',
      yml: 'YAML', yaml: 'YAML', md: 'MARKDOWN', markdown: 'MARKDOWN',
    };
    const fmtLang = (raw) => {
      const k = String(raw || '').toLowerCase();
      return LANG_MAP[k] || (k ? k.toUpperCase() : 'CODE');
    };
    const copyText = async (text) => {
      if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text);
      }
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } finally { ta.remove(); }
    };
    $$('pre', root).forEach((pre) => {
      const codeEl = pre.querySelector('code');
      if (codeEl && codeEl.classList.contains('language-mermaid')) return;
      if (pre.querySelector('.code-bar')) return;
      pre.setAttribute('dir', 'ltr');
      const m = codeEl ? codeEl.className.match(/language-([a-z0-9+#-]+)/i) : null;
      const langLabel = m ? fmtLang(m[1]) : 'CODE';
      const bar = document.createElement('div');
      bar.className = 'code-bar';
      bar.setAttribute('dir', 'ltr');
      bar.innerHTML = `<div class="code-bar-left"><span class="code-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="code-lang">${esc(langLabel)}</span></div><button type="button" class="copy-btn" aria-label="Copy code"><i class="fa-regular fa-copy"></i> <span>COPY</span></button>`;
      const b = bar.querySelector('.copy-btn');
      let resetTimer = 0;
      b.onclick = () => {
        const raw = (codeEl ? codeEl.textContent : pre.textContent).replace(/\n$/, '');
        copyText(raw).then(() => {
          window.PacSfx?.click();
          b.classList.add('copied');
          b.innerHTML = '<i class="fa-solid fa-check"></i> <span>COPIED!</span>';
          clearTimeout(resetTimer);
          resetTimer = setTimeout(() => {
            b.classList.remove('copied');
            b.innerHTML = '<i class="fa-regular fa-copy"></i> <span>COPY</span>';
          }, 1500);
        }).catch(() => {});
      };
      pre.insertBefore(bar, pre.firstChild);
    });
    $$('a[href^="http"]', root).forEach((a) => { a.target = '_blank'; a.rel = 'noopener'; });
    $$('img', root).forEach((img) => { img.loading = 'lazy'; img.dataset.zoom = 1; });
    const hl = () => {
      if (!window.hljs) return;
      $$('pre code', root).forEach((c) => {
        if (c.classList.contains('language-mermaid')) return;
        window.hljs.highlightElement(c);
        const langEl = c.closest('pre')?.querySelector('.code-lang');
        if (langEl && langEl.textContent === 'CODE' && c.result?.language) {
          langEl.textContent = fmtLang(c.result.language);
        }
      });
    };
    if (window.hljs) hl(); else window.addEventListener('load', hl, { once: true });

    // Lazy Mermaid.js diagram rendering
    const mBlocks = $$('pre code.language-mermaid', root);
    if (mBlocks.length) {
      loadMermaid().then(async (mm) => {
        for (let i = 0; i < mBlocks.length; i++) {
          const codeEl = mBlocks[i];
          const pre = codeEl.closest('pre');
          const src = codeEl.textContent || '';
          const wrap = document.createElement('div');
          wrap.className = 'maze-box mermaid-wrap';
          wrap.setAttribute('dir', 'ltr');
          try {
            const { svg } = await mm.render(`mm-${Date.now()}-${i}`, src);
            wrap.innerHTML = svg;
            pre.replaceWith(wrap);
          } catch { /* leave raw code block on syntax error */ }
        }
      }).catch(() => { /* ignore offline */ });
    }
  }

  function buildToc() {
    const prose = $('#prose'); const toc = $('#toc');
    const hs = $$('h2, h3', prose);
    if (hs.length < 2) { toc.remove(); $('#post-layout').classList.add('no-toc'); return; }
    const used = {};
    hs.forEach((h) => { let id = slug(h.textContent) || 'section'; if (used[id]) id += '-' + used[id]++; else used[id] = 1; h.id = id; });
    toc.innerHTML = `<h4>${t('map')}</h4>${hs.map((h) => `<a href="#${h.id}" class="${h.tagName.toLowerCase()}">${esc(h.textContent)}</a>`).join('')}`;
    toc.addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); document.getElementById(a.getAttribute('href').slice(1))?.scrollIntoView({ behavior: 'smooth' }); });
    const links = $$('a', toc);
    const obs = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting) { links.forEach((l) => l.classList.toggle('active', l.getAttribute('href') === '#' + en.target.id)); }
    }), { rootMargin: '-20% 0px -70% 0px' });
    hs.forEach((h) => obs.observe(h));
    live.push({ destroy: () => obs.disconnect() });
  }

  function readProgress(isWriteup = false) {
    const bar = $('#readbar'); const eat = $('.rb-eaten', bar); const pac = $('.rb-pac', bar);
    bar.hidden = false;
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, h.scrollTop / max)) : 1;
      eat.style.transform = `scaleX(${p})`;
      pac.style.transform = `translate3d(${p * Math.max(0, bar.clientWidth - 16)}px, 0, 0)`;
      if (isWriteup && p >= 0.94) window.PacAch?.unlock('bookworm');
    };
    const on = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', on, { passive: true });
    live.push({
      destroy: () => {
        window.removeEventListener('scroll', on);
        if (rafId) cancelAnimationFrame(rafId);
        bar.hidden = true;
      },
    });
  }

  // ------------------------------------------------------------ chrome
  function applyLang() {
    document.documentElement.lang = LANG;
    document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
    const lb = $('#lang-btn');
    if (lb) {
      lb.textContent = LANG === 'ar' ? 'EN' : 'AR';
      lb.setAttribute('aria-label', LANG === 'ar' ? 'EN — Switch to English' : 'AR — Switch to Arabic');
    }
    $$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  }
  function updateSfxBtn() {
    const b = $('#sfx-btn');
    if (!b || !window.PacSfx) return;
    const m = window.PacSfx.isMuted();
    b.classList.toggle('muted', m);
    b.innerHTML = `<i class="fa-solid ${m ? 'fa-volume-xmark' : 'fa-volume-high'}"></i>`;
  }
  function updateHud() {
    const best = Number(localStorage.getItem('pm_best')) || 0;
    $('#score').textContent = pad(best, 2);
    const hi = SITE.writeups.length * 1600 + SITE.projects.length * 800 + (SITE.hof || []).length * 600 + SITE.certificates.length * 400 + SITE.skills.length * 50;
    $('#hiscore').textContent = pad(Math.max(hi, best));
    window.PacAch?.updateCount();
  }
  function applyTheme() {
    document.documentElement.dataset.theme = THEME;
    const tb = $('#theme-btn');
    if (tb) {
      tb.innerHTML = `<i class="fa-solid ${THEME === 'light' ? 'fa-moon' : 'fa-sun'}"></i>`;
      tb.title = THEME === 'light' ? 'Switch to Night Mode' : 'Switch to Day Mode';
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME === 'light' ? '#f4f6ff' : '#000000');
  }
  function syncGiscusTheme() {
    const iframe = document.querySelector('iframe.giscus-frame');
    if (!iframe?.contentWindow) return;
    iframe.contentWindow.postMessage(
      { giscus: { setConfig: { theme: THEME === 'light' ? 'light' : 'dark_high_contrast' } } },
      'https://giscus.app'
    );
  }
  function renderChrome() {
    const s = SITE.settings;
    applyTheme();
    applyLang();
    updateSfxBtn();
    const brandRaw = String(s.siteName || 'YUTAEV').trim().toUpperCase();
    const parts = brandRaw.split(/[\s.]+/).filter(Boolean);
    $('#brand-name').innerHTML = parts.length > 1 ? `${esc(parts[0])}<em>.</em>${esc(parts.slice(1).join(''))}` : esc(brandRaw);
    updateHud();
    $('#footer').innerHTML = `
      <div class="footer-maze"><span class="pac" style="--s:18px"></span>${[COLORS.blinky, COLORS.pinky, COLORS.inky, COLORS.clyde].map((c, i) => `<span class="fg" style="animation-delay:${(i + 1) * 0.45}s">${ghostSVG(c, 20)}</span>`).join('')}</div>
      <div class="container footer-inner">
        <p>© ${new Date().getFullYear()} <b>${esc(s.siteName || s.name)}</b> · ${esc(s.name)}<br>${esc(s.footerText || '')}</p>
        <div class="socials">${socialLinks()}</div>
        <p>CREDIT 01 · <a href="/pgp">PGP</a> · <a href="/.well-known/security.txt" target="_blank" rel="noopener">SECURITY.TXT</a> · <a href="/play">${t('nav_play')} ▸</a></p>
      </div>`;
  }

  // ------------------------------------------------------------ telemetry & live views
  function refreshViewsDom(targetPath = null) {
    $$('[data-views-path]').forEach((el) => {
      const p = normPath(el.dataset.viewsPath);
      if (targetPath && p !== normPath(targetPath)) return;
      const n = POST_VIEWS[p] ?? 0;
      el.innerHTML = el.dataset.viewsLabel
        ? `<i class="fa-regular fa-eye"></i> ${n} ${t('views_lbl')}`
        : `<i class="fa-regular fa-eye"></i> ${n}`;
    });
  }
  function loadPostViews() {
    const base = String(SITE?.settings?.telemetryUrl || '').trim().replace(/\/+$/, '');
    if (!base) return;
    fetch(`${base}/api/views`).then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (!d?.ok || !d.views) return;
      POST_VIEWS = d.views;
      refreshViewsDom();
    }).catch(() => { /* silent */ });
  }

  let lastHitPath = '';
  let lastHitAt = 0;
  function sendTelemetry(pathname) {
    const base = String(SITE?.settings?.telemetryUrl || '').trim().replace(/\/+$/, '');
    if (!base) return;
    const cleanP = normPath(pathname);
    const now = Date.now();
    if (cleanP === lastHitPath && now - lastHitAt < 2500) return;
    lastHitPath = cleanP;
    lastHitAt = now;
    fetch(`${base}/api/hit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: cleanP, referrer: document.referrer || '' }),
      keepalive: true,
    }).then(async (r) => {
      if (r.ok && /^\/(writeups|projects)\//.test(cleanP)) {
        POST_VIEWS[cleanP] = (POST_VIEWS[cleanP] || 0) + 1;
        refreshViewsDom(cleanP);
      } else if (r.status === 403) {
        const j = await r.json().catch(() => ({}));
        if (j.blocked) {
          app.innerHTML = `<section class="container gameover">
            <div class="ghost-row">${ghostRow(44)}</div>
            <h1>ACCESS DENIED</h1><p>YOUR IP HAS BEEN BLOCKED BY THE ADMIN</p>
          </section>`;
        }
      }
    }).catch(() => { /* silent */ });
  }

  // ------------------------------------------------------------ router
  const routes = [
    [/^\/$/, viewHome],
    [/^\/about\/?$/, viewAbout],
    [/^\/writeups\/?$/, viewWriteups],
    [/^\/writeups\/([^/]+)\/?$/, (s) => viewPost('writeups', s)],
    [/^\/projects\/?$/, viewProjects],
    [/^\/projects\/([^/]+)\/?$/, (s) => viewPost('projects', s)],
    [/^\/hof\/?$/, viewHof],
    [/^\/certificates\/?$/, viewCerts],
    [/^\/cv\/?$/, viewCv],
    [/^\/pgp\/?$/, viewPgp],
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
    if (matched) {
      window.PacAch?.trackPage(p);
      sendTelemetry(p);
    }
    if (location.hash) setTimeout(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 50);
    else window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    reveal();
  }

  function navigate(url) { history.pushState(null, '', url); render(); }

  document.addEventListener('click', (e) => {
    const zoom = e.target.closest('[data-zoom]');
    if (zoom) { const lb = $('#lightbox'); $('img', lb).src = zoom.src; lb.hidden = false; return; }
    const a = e.target.closest('a');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || /^\/(admin|uploads|api|\.well-known|rss\.xml|sitemap\.xml|robots\.txt|pgp-key\.asc)/.test(url.pathname) || /\.\w{2,4}$/.test(url.pathname)) return;
    if (url.pathname === location.pathname && url.search === location.search && url.hash) {
      e.preventDefault(); document.getElementById(url.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }); return;
    }
    e.preventDefault(); window.PacSfx?.click(); navigate(url.pathname + url.search + url.hash);
  });
  window.addEventListener('popstate', render);
  $('#lightbox').addEventListener('click', () => { $('#lightbox').hidden = true; });
  $('#nav-toggle').addEventListener('click', () => {
    const open = $('#nav-links').classList.toggle('open');
    $('#nav-toggle').setAttribute('aria-expanded', String(open));
  });
  $('#sfx-btn').addEventListener('click', () => { window.PacSfx?.toggleMute(); updateSfxBtn(); });
  $('#theme-btn').addEventListener('click', () => {
    THEME = THEME === 'light' ? 'dark' : 'light';
    localStorage.setItem('pm_theme', THEME);
    window.PacSfx?.click();
    applyTheme();
    syncGiscusTheme();
  });
  $('#lang-btn').addEventListener('click', () => {
    LANG = LANG === 'ar' ? 'en' : 'ar';
    localStorage.setItem('pm_lang', LANG);
    window.PacSfx?.click();
    renderChrome();
    loadPostViews();
    render();
  });
  $('#ach-btn').addEventListener('click', () => window.PacAch?.openModal());
  const bttBtn = $('#btt-btn');
  if (bttBtn) {
    let bttRaf = 0;
    const syncBtt = () => {
      bttRaf = 0;
      bttBtn.classList.toggle('show', window.scrollY > 360);
    };
    window.addEventListener('scroll', () => {
      if (!bttRaf) bttRaf = requestAnimationFrame(syncBtt);
    }, { passive: true });
    bttBtn.addEventListener('click', () => {
      window.PacSfx?.click();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    syncBtt();
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      $('#lightbox').hidden = true;
      const am = $('#ach-modal');
      if (am) am.hidden = true;
    }
  });

  // Konami code -> power pellet mode + secret achievement
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let kpos = 0;
  document.addEventListener('keydown', (e) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kpos = (key === KONAMI[kpos]) ? kpos + 1 : (key === KONAMI[0] ? 1 : 0);
    if (kpos === KONAMI.length) {
      kpos = 0;
      document.body.classList.toggle('frightened');
      window.PacSfx?.pellet();
      window.PacAch?.unlock('konami_master');
      toast(document.body.classList.contains('frightened') ? 'POWER PELLET ACTIVATED!' : 'GHOSTS RECOVERED');
    }
  });

  // boot screen (once per session, home only, fast LCP)
  function boot() {
    const b = $('#boot');
    if (sessionStorage.getItem('pm_booted') || matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.webdriver || location.pathname !== '/') { b.remove(); return; }
    sessionStorage.setItem('pm_booted', 1);
    const done = () => { b.classList.add('hide'); setTimeout(() => b.remove(), 350); };
    b.addEventListener('click', done); setTimeout(done, 650);
  }

  (async function init() {
    applyTheme();
    boot();
    const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    let loadedLocal = false;
    if (isLocal) {
      try {
        const r = await fetch('/api/site', { credentials: 'same-origin' });
        const ct = r.headers.get('content-type') || '';
        if (r.ok && ct.includes('application/json')) {
          SITE = await r.json();
          if (SITE?.aboutHtml) SITE.aboutHtml = sanitizeHtml(SITE.aboutHtml);
          loadedLocal = true;
        }
      } catch { /* fall through to static JSON */ }
    }
    if (!loadedLocal) {
      try {
        const av = $('meta[name="asset-ver"]')?.content;
        const qs = av ? `?v=${av}` : '';
        let raw;
        try {
          raw = await getJSON(`/data/site-index.json${qs}`);
          SPLIT_DATA = true;
        } catch (err) {
          if (err && err.status === 404) {
            raw = await getJSON(`/data/site.json${qs}`);
            RAW_DATA = raw;
            SPLIT_DATA = false;
          } else {
            throw err;
          }
        }
        STATIC_MODE = true;
        const pubList = (arr) => (arr || [])
          .filter((x) => x.published !== false)
          .map(({ content, content_ar, ...rest }) => ({
            ...rest,
            readTime: rest.readTime || calcReadTime(content),
          }));
        SITE = {
          settings: raw.settings || {},
          aboutHtml: parseMd(raw.settings?.about || ''),
          socials: raw.socials || [],
          skills: raw.skills || [],
          experience: raw.experience || [],
          certificates: raw.certificates || [],
          hof: raw.hof || [],
          platforms: raw.platforms || [],
          projects: pubList(raw.projects),
          writeups: pubList(raw.writeups),
        };
      } catch (e) {
        app.innerHTML = '<section class="container gameover"><h1>ERROR</h1><p>COULD NOT LOAD THE MAZE. REFRESH TO RETRY.</p></section>';
        return;
      }
    }
    renderChrome();
    loadPostViews();
    render();
  })();
})();
