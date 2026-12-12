// Bosch & Bilbao · mapa de deutes en dues columnes (només en memòria), resum, impressió i pestanyes en mòbil.
(() => {
  const S = window.SITE, K = window.KIT;
  const { $, $$, T, lang, esc, fmtDate } = K;
  const html = document.documentElement, hero = $('.hero');
  const data = { owe: [], owed: [] };
  let uid = 0;

  const eur = (v) => new Intl.NumberFormat(lang() === 'es' ? 'es-ES' : 'ca-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: v % 1 ? 2 : 0 }).format(v || 0);
  const num = (s) => { const v = parseFloat(String(s).replace(/\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return isFinite(v) && v > 0 ? v : 0; };

  function rowHTML(side, r, i) {
    const lg = lang(), cfg = S[side];
    const opts = (arr, sel) => arr.map((o, k) => `<option value="${k}"${k === sel ? ' selected' : ''}>${esc(o[lg])}</option>`).join('');
    const lt = side === 'owe' ? T('lType') : T('lOwedType'), ls = side === 'owe' ? T('lState') : T('lSince');
    return `<div class="row" data-id="${r.id}" role="group" aria-label="${esc(T('rowN', { n: i + 1 }))}">
      <label class="f f-type"><span>${esc(lt)}</span><select data-k="type">${opts(cfg.type, r.type)}</select></label>
      <label class="f f-amt"><span>${esc(T('lAmt'))}</span><input data-k="amt" type="text" inputmode="decimal" autocomplete="off" value="${esc(r.amt)}" placeholder="0"></label>
      <label class="f f-state"><span>${esc(ls)}</span><select data-k="state">${opts(cfg.state, r.state)}</select></label>
      <button type="button" class="del" data-del aria-label="${esc(T('del'))}">×</button>
    </div>`;
  }
  function renderSide(side) {
    const box = $(`[data-side="${side}"] [data-rows]`);
    box.innerHTML = data[side].map((r, i) => rowHTML(side, r, i)).join('');
  }
  function totals() {
    ['owe', 'owed'].forEach((s) => { $(`[data-side="${s}"] [data-total]`).textContent = eur(data[s].reduce((a, r) => a + num(r.amt), 0)); });
  }
  function summary() {
    const lg = lang(), o = data.owe, d = data.owed, box = $('#sum');
    if (!o.length && !d.length) { box.innerHTML = `<p class="sum-empty">${esc(T('empty'))}</p>`; $('#printout').innerHTML = ''; return; }
    const tot = (a) => a.reduce((x, r) => x + num(r.amt), 0);
    const lines = [];
    if (o.length) {
      let s = T('sOwe', { total: eur(tot(o)), n: o.length === 1 ? T('one') : T('many', { n: o.length }) });
      const late = o.filter((r) => r.state >= 1 && r.state <= 2).length, court = o.filter((r) => r.state === 3).length, emb = o.filter((r) => r.state === 4).length;
      const ex = [late && T('late', { n: late }), court && T('court', { n: court }), emb && T('emb', { n: emb })].filter(Boolean);
      if (ex.length) s += ' ' + K.cap(K.joinList(ex)) + '.';
      lines.push(s);
    }
    if (d.length) lines.push(T('sOwed', { total: eur(tot(d)), n: d.length === 1 ? T('oneD') : T('manyD', { n: d.length }) }));
    const hints = [];
    if (o.length && o.some((r) => r.state >= 1)) hints.push(T('hint2'));
    if (o.some((r) => r.type === 1 && r.state >= 1)) hints.push(T('hintH'));
    const docs = [...(o.length ? S.docsOwe : []), ...(d.length ? S.docsOwed : [])].map((x) => x[lg]);
    box.innerHTML = `<h3>${esc(T('sumH'))}</h3>${lines.map((l) => `<p class="sum-l">${esc(l)}</p>`).join('')}
      ${hints.map((h) => `<p class="sum-h">${esc(h)}</p>`).join('')}
      <h4>${esc(T('docsH'))}</h4><ul>${docs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <p class="sum-call">${esc(T('callIt'))}</p>`;
    // fitxa per imprimir
    const now = K.now(), cfg = (s) => S[s];
    const table = (side) => data[side].length ? `<table><thead><tr><th>${esc(side === 'owe' ? T('lType') : T('lOwedType'))}</th><th>${esc(T('lAmt'))}</th><th>${esc(side === 'owe' ? T('lState') : T('lSince'))}</th></tr></thead><tbody>${data[side].map((r) => `<tr><td>${esc(cfg(side).type[r.type][lg])}</td><td>${esc(eur(num(r.amt)))}</td><td>${esc(cfg(side).state[r.state][lg])}</td></tr>`).join('')}</tbody></table>` : '';
    $('#printout').innerHTML = `<img src="assets/brand/logo.svg" alt="" width="300"><p class="p-meta">${esc(T('pHead'))}<br>${esc(T('pDate', { d: fmtDate(now.iso) }))}</p>
      <h2>${esc(T('sumH'))}</h2>${lines.map((l) => `<p>${esc(l)}</p>`).join('')}
      ${o.length ? `<h3>${esc($('#tab-owe').textContent)}</h3>${table('owe')}` : ''}${d.length ? `<h3>${esc($('#tab-owed').textContent)}</h3>${table('owed')}` : ''}
      ${hints.map((h) => `<p>${esc(h)}</p>`).join('')}<h3>${esc(T('docsH'))}</h3><ul>${docs.map((x) => `<li>☐ ${esc(x)}</li>`).join('')}</ul>`;
  }
  const update = () => { totals(); summary(); };

  $$('.side').forEach((sideEl) => {
    const side = sideEl.dataset.side;
    sideEl.addEventListener('click', (e) => {
      if (e.target.closest('[data-add]')) {
        data[side].push({ id: ++uid, type: 0, amt: '', state: 0 });
        renderSide(side); update();
        const rows = $$('.row', sideEl); const f = rows[rows.length - 1]; if (f) $('select', f).focus();
      }
      const del = e.target.closest('[data-del]');
      if (del) {
        const id = +del.closest('.row').dataset.id, i = data[side].findIndex((r) => r.id === id);
        data[side].splice(i, 1); renderSide(side); update();
        const rows = $$('.row', sideEl); (rows[Math.min(i, rows.length - 1)] ? $('select', rows[Math.min(i, rows.length - 1)]) : $('[data-add]', sideEl)).focus();
      }
    });
    const onField = (e) => {
      const f = e.target.closest('[data-k]'); if (!f) return;
      const r = data[side].find((x) => x.id === +f.closest('.row').dataset.id); if (!r) return;
      r[f.dataset.k] = f.dataset.k === 'amt' ? f.value : +f.value; update();
    };
    sideEl.addEventListener('input', onField); sideEl.addEventListener('change', onField);
  });
  $('#print').addEventListener('click', () => { summary(); window.print(); });
  $('#clear').addEventListener('click', () => {
    if ((data.owe.length || data.owed.length) && !confirm(T('confirm'))) return;
    data.owe = []; data.owed = []; renderSide('owe'); renderSide('owed'); update();
  });

  // pestanyes (només es veuen en mòbil)
  const tabs = $$('[role="tab"]');
  function pick(tab) {
    tabs.forEach((t) => { const on = t === tab; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; $('#' + t.getAttribute('aria-controls')).classList.toggle('is-on', on); });
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length]; pick(n); n.focus(); } });
  });
  pick(tabs[0]);

  let went = false, first = true;
  const go = () => { if (!went && hero) { went = true; hero.classList.add('go'); } };
  document.addEventListener('langchange', () => {
    renderSide('owe'); renderSide('owed'); update();
    if (first) { first = false; const f = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve(); Promise.race([f, new Promise((r) => setTimeout(r, 1000))]).then(go); }
  });
  if (!html.classList.contains('anim')) go();
})();
