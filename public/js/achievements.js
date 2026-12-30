/* Arcade Achievements system — stored in localStorage */
(function (g) {
  const KEY = 'pm_achievements';
  const PAGES_KEY = 'pm_pages_visited';

  const LIST = [
    {
      id: 'first_blood', icon: 'fa-solid fa-book-open', color: '#00ffff',
      en: { title: 'FIRST BLOOD', desc: 'Open and read your first writeup.' },
      ar: { title: 'أول قراءة', desc: 'افتح واقرأ أول رايتب على الموقع.' },
    },
    {
      id: 'bookworm', icon: 'fa-solid fa-scroll', color: '#ffb8ff',
      en: { title: 'MAZE SCHOLAR', desc: 'Scroll all the way to the end of a writeup.' },
      ar: { title: 'باحث المتاهة', desc: 'وصل لآخر أي رايتب قراءة كاملة.' },
    },
    {
      id: 'maze_explorer', icon: 'fa-solid fa-compass', color: '#ffe600',
      en: { title: 'MAZE EXPLORER', desc: 'Visit 5 different sections of the site.' },
      ar: { title: 'مستكشف المتاهة', desc: 'زور 5 أقسام مختلفة داخل الموقع.' },
    },
    {
      id: 'ghost_hunter', icon: 'fa-solid fa-ghost', color: '#ff0000',
      en: { title: 'GHOST HUNTER', desc: 'Eat a frightened ghost in Arcade Mode (/play).' },
      ar: { title: 'صائد الأشباح', desc: 'كل شبح أزرق في لعبة باك مان (/play).' },
    },
    {
      id: 'high_roller', icon: 'fa-solid fa-trophy', color: '#ffb852',
      en: { title: 'HIGH ROLLER', desc: 'Score 1,000+ points in Arcade Mode (/play).' },
      ar: { title: 'السكور العالي', desc: 'حقق 1000 نقطة أو أكتر في لعبة باك مان.' },
    },
    {
      id: 'konami_master', icon: 'fa-solid fa-gamepad', color: '#3dff7a',
      en: { title: 'POWER PELLET', desc: 'Activate the secret Konami Code (↑↑↓↓←→←→BA).' },
      ar: { title: 'الشفرة السرية', desc: 'فعّل كود Konami السري (↑↑↓↓←→←→BA).' },
    },
    {
      id: 'sharer', icon: 'fa-solid fa-share-nodes', color: '#00ffff',
      en: { title: 'SIGNAL BOOSTER', desc: 'Copy or share a writeup link.' },
      ar: { title: 'ناشر المعرفة', desc: 'انسخ رابط رايتب أو شاركه على السوشيال.' },
    },
  ];

  const lang = () => (localStorage.getItem('pm_lang') === 'ar' ? 'ar' : 'en');
  const getUnlocked = () => {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; }
  };
  const setUnlocked = (obj) => {
    try { localStorage.setItem(KEY, JSON.stringify(obj)); } catch { /* ignore */ }
  };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let popTimer = null;

  function updateCount() {
    const el = document.getElementById('ach-count');
    if (!el) return;
    const u = getUnlocked();
    const n = LIST.filter((a) => u[a.id]).length;
    el.textContent = `${n}/${LIST.length}`;
  }

  function showPopup(a) {
    const pop = document.getElementById('ach-pop');
    if (!pop) return;
    const l = lang();
    const t = a[l] || a.en;
    pop.innerHTML = `
      <div class="ach-pop-icon" style="color:${a.color}"><i class="${a.icon}"></i></div>
      <div class="ach-pop-text">
        <span>${l === 'ar' ? 'إنجاز جديد!' : 'ACHIEVEMENT UNLOCKED!'}</span>
        <b>${esc(t.title)}</b>
        <small>${esc(t.desc)}</small>
      </div>`;
    pop.dir = l === 'ar' ? 'rtl' : 'ltr';
    pop.hidden = false;
    requestAnimationFrame(() => pop.classList.add('show'));
    clearTimeout(popTimer);
    popTimer = setTimeout(() => {
      pop.classList.remove('show');
      setTimeout(() => { pop.hidden = true; }, 350);
    }, 3800);
  }

  const PacAch = {
    list: LIST,
    updateCount,
    unlock(id) {
      const a = LIST.find((x) => x.id === id);
      if (!a) return false;
      const u = getUnlocked();
      if (u[id]) return false;
      u[id] = Date.now();
      setUnlocked(u);
      updateCount();
      g.PacSfx?.achievement();
      showPopup(a);
      return true;
    },
    trackPage(pathname) {
      const section = '/' + String(pathname || '/').split('/').filter(Boolean)[0] || '/';
      const key = section === '/undefined' ? '/' : section;
      let visited = [];
      try { visited = JSON.parse(localStorage.getItem(PAGES_KEY) || '[]'); } catch { visited = []; }
      if (!visited.includes(key)) {
        visited.push(key);
        try { localStorage.setItem(PAGES_KEY, JSON.stringify(visited)); } catch { /* ignore */ }
      }
      if (visited.length >= 5) this.unlock('maze_explorer');
    },
    openModal() {
      const modal = document.getElementById('ach-modal');
      if (!modal) return;
      const u = getUnlocked();
      const l = lang();
      const count = LIST.filter((a) => u[a.id]).length;
      const pct = Math.round((count / LIST.length) * 100);
      modal.innerHTML = `
        <div class="maze-box ach-panel" dir="${l === 'ar' ? 'rtl' : 'ltr'}">
          <div class="ach-head">
            <h2><i class="fa-solid fa-trophy"></i> ${l === 'ar' ? 'الإنجازات والشارات' : 'ARCADE ACHIEVEMENTS'}</h2>
            <button type="button" class="icon-btn-lite" data-close-ach aria-label="Close">✕</button>
          </div>
          <div class="ach-prog">
            <span>${count} / ${LIST.length} (${pct}%)</span>
            <div class="ach-bar"><div style="width:${pct}%"></div></div>
          </div>
          <div class="ach-list">
            ${LIST.map((a) => {
              const ok = Boolean(u[a.id]);
              const t = a[l] || a.en;
              return `<div class="ach-item ${ok ? 'done' : 'locked'}">
                <div class="ach-ico" style="color:${ok ? a.color : '#555'}"><i class="${a.icon}"></i></div>
                <div class="ach-info">
                  <b>${esc(t.title)}</b>
                  <small>${esc(t.desc)}</small>
                </div>
                <span class="ach-state">${ok ? (l === 'ar' ? 'مفتوح' : 'UNLOCKED') : (l === 'ar' ? 'مغلق' : 'LOCKED')}</span>
              </div>`;
            }).join('')}
          </div>
        </div>`;
      modal.hidden = false;
      g.PacSfx?.click();
      modal.onclick = (e) => {
        if (e.target === modal || e.target.closest('[data-close-ach]')) modal.hidden = true;
      };
    },
  };

  g.PacAch = PacAch;
})(window);
