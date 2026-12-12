// Kit común del lote de despachos: hora de Lloret/Blanes, abierto o cerrado (con festivos fijos y Pascua),
// cabecera con menú, barra fija en móvil, enlace activo de la navegación y correo en un solo sitio.
// Cada web define antes window.SITE = { site, email, hours:{1:[[540,840],...]}, t:{...textos propios} }.
(() => {
  const S = window.SITE || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const html = document.documentElement;
  const lang = () => (window.I18N ? I18N.get() : html.lang);
  const BASE_T = {
    openK: { ca: 'Obert ara', es: 'Abierto ahora', en: 'Open now', fr: 'Ouvert', ru: 'Сейчас открыто' },
    closedK: { ca: 'Tancat', es: 'Cerrado', en: 'Closed', fr: 'Fermé', ru: 'Закрыто' },
    holK: { ca: 'Tancat per festiu', es: 'Cerrado por festivo', en: 'Closed for the holiday', fr: 'Fermé (jour férié)', ru: 'Закрыто: праздник' },
    vClose: { ca: 'tanca a les {h}', es: 'cierra a las {h}', en: 'closes at {h}', fr: 'ferme à {h}', ru: 'закрывается в {h}' },
    vToday: { ca: 'obre avui a les {h}', es: 'abre hoy a las {h}', en: 'opens today at {h}', fr: 'ouvre aujourd’hui à {h}', ru: 'откроется сегодня в {h}' },
    vTomorrow: { ca: 'obre demà a les {h}', es: 'abre mañana a las {h}', en: 'opens tomorrow at {h}', fr: 'ouvre demain à {h}', ru: 'откроется завтра в {h}' },
    vDay: { ca: 'obre {d} a les {h}', es: 'abre el {d} a las {h}', en: 'opens {d} at {h}', fr: 'ouvre {d} à {h}', ru: 'откроется: {d}, {h}' },
    menuOpen: { ca: 'Obre el menú', es: 'Abre el menú', en: 'Open the menu', fr: 'Ouvrir le menu', ru: 'Открыть меню' },
    menuClose: { ca: 'Tanca el menú', es: 'Cierra el menú', en: 'Close the menu', fr: 'Fermer le menu', ru: 'Закрыть меню' },
    and: { ca: ' i ', es: ' y ', en: ' and ', fr: ' et ', ru: ' и ' }
  };
  const DAYS = {
    ca: ['diumenge', 'dilluns', 'dimarts', 'dimecres', 'dijous', 'divendres', 'dissabte'],
    es: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    fr: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
    ru: ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота']
  };
  const MONTHS = {
    ca: ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre'],
    es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
    ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
  };
  const T = (k, vars) => {
    const m = (S.t && S.t[k]) || BASE_T[k];
    let s = (m && (m[lang()] ?? m[Object.keys(m)[0]])) || '';
    if (vars) Object.keys(vars).forEach((v) => { s = s.split('{' + v + '}').join(vars[v]); });
    return s;
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const joinList = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + T('and') + a[a.length - 1]);

  // ---------- fechas en Europa/Madrid ----------
  function now() {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(new Date());
    const g = (t) => (parts.find((p) => p.type === t) || {}).value;
    const y = +g('year'), m = +g('month'), d = +g('day');
    return { y, m, d, wd: { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[g('weekday')], min: (+g('hour') % 24) * 60 + (+g('minute')), iso: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` };
  }
  const dayNum = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
  const isoAdd = (iso, n) => new Date((dayNum(iso) + n) * 864e5).toISOString().slice(0, 10);
  const wdOf = (iso) => new Date(dayNum(iso) * 864e5).getUTCDay();
  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
    return `${y}-${String(mo).padStart(2, '0')}-${String(da).padStart(2, '0')}`;
  }
  // festivos nacionales y de Cataluña de fecha fija + Divendres Sant y Dilluns de Pasqua (los locales no están)
  const FIXED = ['01-01', '01-06', '05-01', '06-24', '08-15', '09-11', '10-12', '11-01', '12-06', '12-08', '12-25', '12-26'];
  function isHoliday(iso) {
    if (FIXED.includes(iso.slice(5))) return true;
    const e = easter(+iso.slice(0, 4));
    return iso === isoAdd(e, -2) || iso === isoAdd(e, 1);
  }
  const fmtH = (min) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`;
  const fmtDate = (iso, withYear = true) => {
    const [y, m, d] = iso.split('-').map(Number), lg = lang();
    const mo = (MONTHS[lg] || MONTHS.es)[m - 1];
    if (lg === 'en') return `${d} ${mo}${withYear ? ' ' + y : ''}`;
    if (lg === 'ru') return `${d} ${mo}${withYear ? ' ' + y + ' г.' : ''}`;
    if (lg === 'fr') return `${d} ${mo}${withYear ? ' ' + y : ''}`;
    if (lg === 'ca') return `${d} ${/^[aeiou]/.test(mo) ? 'd’' : 'de '}${mo}${withYear ? ' de ' + y : ''}`;
    return `${d} de ${mo}${withYear ? ' de ' + y : ''}`;
  };

  function status() {
    const n = now(), hours = S.hours || {};
    const hol = isHoliday(n.iso);
    const slots = hol ? [] : (hours[n.wd] || []);
    const cur = slots.find(([a, b]) => n.min >= a && n.min < b);
    if (cur) return { open: true, k: T('openK'), v: T('vClose', { h: fmtH(cur[1]) }) };
    const k = hol ? T('holK') : T('closedK');
    const later = slots.find(([a]) => n.min < a);
    if (later) return { open: false, k, v: T('vToday', { h: fmtH(later[0]) }) };
    for (let i = 1; i <= 12; i++) {
      const iso = isoAdd(n.iso, i), wd = wdOf(iso), s = hours[wd];
      if (!s || isHoliday(iso)) continue;
      const h = fmtH(s[0][0]);
      return { open: false, k, v: i === 1 ? T('vTomorrow', { h }) : T('vDay', { d: (DAYS[lang()] || DAYS.es)[wd], h }) };
    }
    return { open: false, k, v: '' };
  }
  function renderStatus() {
    const s = status();
    $$('[data-open]').forEach((el) => { el.textContent = s.v ? `${s.k} · ${s.v}` : s.k; });
    $$('[data-open-k]').forEach((el) => { el.textContent = s.k; });
    $$('[data-open-v]').forEach((el) => { el.textContent = s.v; });
    $$('[data-state]').forEach((box) => { box.dataset.state = s.open ? 'open' : 'closed'; box.hidden = false; });
    const wd = now().wd;
    $$('[data-hours] tr').forEach((tr) => tr.classList.toggle('today', +tr.dataset.d === wd));
  }

  // ---------- cabecera y menú ----------
  const hd = $('.hd'), mb = $('.hd-menu'), menu = $('#menu'), bar = $('.bar');
  const hero = $(S.heroSel || '.hero');
  function onScroll() {
    const y = scrollY;
    if (hd) hd.classList.toggle('scrolled', y > 12);
    if (hd && S.logoSel) { const l = $(S.logoSel); const r = l ? l.getBoundingClientRect() : null; hd.classList.toggle('logo-on', !r || r.bottom < 64); }
    if (bar) {
      const ft = $('footer');
      const nearFoot = ft ? ft.getBoundingClientRect().top < innerHeight - 40 : false;
      bar.classList.toggle('on', y > innerHeight * 0.7 && !nearFoot);
    }
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll, { passive: true });
  function setMenu(open) {
    if (!menu || !mb) return;
    const was = !menu.hidden;
    menu.hidden = !open;
    mb.setAttribute('aria-expanded', String(open));
    mb.setAttribute('aria-label', T(open ? 'menuClose' : 'menuOpen'));
    html.classList.toggle('menu-open', open);
    [$('main'), $('footer'), bar].filter(Boolean).forEach((el) => { el.inert = open; });
    if (open) { const a = $('a, button', menu); if (a) a.focus(); } else if (was) mb.focus();
  }
  if (mb) mb.addEventListener('click', () => setMenu(menu.hidden));
  if (menu) menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu && !menu.hidden) setMenu(false); });

  const navLinks = $$('.hd-nav a[href^="#"]');
  if ('IntersectionObserver' in window && navLinks.length) {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) navLinks.forEach((a) => a.setAttribute('aria-current', String(a.getAttribute('href') === '#' + e.target.id))); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach((a) => { const s = document.getElementById(a.getAttribute('href').slice(1)); if (s) io.observe(s); });
    if (hero) new IntersectionObserver((es) => { if (es[0].isIntersecting) navLinks.forEach((a) => a.setAttribute('aria-current', 'false')); }, { rootMargin: '-45% 0px -50% 0px' }).observe(hero);
  }

  if (S.email) $$('[data-mail]').forEach((a) => { a.href = 'mailto:' + S.email; if (!a.children.length) a.textContent = S.email; });

  document.addEventListener('langchange', () => {
    renderStatus(); onScroll();
    if (mb) mb.setAttribute('aria-label', T(menu && !menu.hidden ? 'menuClose' : 'menuOpen'));
  });
  setInterval(renderStatus, 60 * 1000);

  window.KIT = { $, $$, T, lang, esc, cap, joinList, now, dayNum, isoAdd, wdOf, isHoliday, easter, fmtH, fmtDate, DAYS, MONTHS, status, renderStatus, setMenu };
})();
