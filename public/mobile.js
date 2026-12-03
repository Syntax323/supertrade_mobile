/* Phone shell around the shared app. Loaded after app.js (see src/main.js).
   Adds the bottom tab bar, turns the Trade button into a floating one, opens the
   documentation as in-app pages, and keeps desktop-only features (windows, split view,
   multichart) switched off. */
(() => {
  const $ = (s) => document.querySelector(s);
  document.body.classList.add('mobile');

  /* 1% of the real visible height (dvh is missing from older Android WebViews) */
  const setVh = () => document.documentElement.style.setProperty('--vh', innerHeight / 100 + 'px');
  setVh();
  window.addEventListener('resize', setVh);
  window.addEventListener('orientationchange', setVh);

  /* bottom tab bar drives the (hidden) desktop tab buttons, so every existing tab handler still runs */
  const nav = $('#mnav');
  nav.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tab]');
    if (!b) return;
    const t = document.querySelector('.tabs button[data-tab="' + b.dataset.tab + '"]');
    if (t) t.click();
    $('main').scrollTop = 0;
  });
  const syncNav = () => {
    const on = document.querySelector('.tabs button.on');
    nav.querySelectorAll('button').forEach((b) => b.classList.toggle('on', !!on && b.dataset.tab === on.dataset.tab));
    if (on) document.body.dataset.tab = on.dataset.tab;
  };
  new MutationObserver(syncNav).observe($('.tabs'), { subtree: true, attributes: true, attributeFilter: ['class'] });
  syncNav();

  /* the header sits outside the scrolling area, so a vertical drag on it is passed on to the page (with a little momentum) */
  (() => {
    const top = $('#top'), main = $('main');
    if (!top || !main) return;
    let y0 = null, last = 0, t = 0, v = 0, raf = 0, moved = false;
    const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
    top.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) { y0 = null; return; }
      stop(); y0 = last = e.touches[0].clientY; t = performance.now(); v = 0; moved = false;
    }, { passive: true });
    top.addEventListener('touchmove', (e) => {
      if (y0 == null) return;
      const y = e.touches[0].clientY, now = performance.now(), dt = Math.max(1, now - t);
      if (!moved && Math.abs(y - y0) < 6) return;
      moved = true;
      v = (last - y) / dt * 0.7 + v * 0.3;
      main.scrollTop += last - y; last = y; t = now;
      if (e.cancelable) e.preventDefault();
    }, { passive: false });
    const end = () => {
      if (y0 == null) return;
      y0 = null;
      if (!moved || Math.abs(v) < 0.1) return;
      let vel = v * 16;
      const step = () => { main.scrollTop += vel; vel *= 0.95; if (Math.abs(vel) > 0.4) raf = requestAnimationFrame(step); else raf = 0; };
      raf = requestAnimationFrame(step);
    };
    top.addEventListener('touchend', end);
    top.addEventListener('touchcancel', end);
  })();

  /* the Trade button floats above the tab bar */
  const fb = $('#tradebtn');
  fb.classList.add('fab');
  document.body.appendChild(fb);

  /* documentation and learning guide are normal pages (Back returns to the app) */
  const page = (sel, url) => {
    const b = $(sel);
    if (!b) return;
    b.addEventListener('click', (e) => { e.stopImmediatePropagation(); e.preventDefault(); location.href = url; }, true);
  };
  page('#menudocs', 'docs.html');
  page('#menulearn', 'learn.html');

  /* helpers: funnel icon button, and a dropdown that mirrors a row of buttons and drives the originals */
  const FUNNEL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4-2v-4z"/></svg>';
  const iconBtn = (id, label) => {
    const b = document.createElement('button');
    b.id = id; b.type = 'button'; b.className = 'btn ibtn'; b.title = label; b.setAttribute('aria-label', label); b.innerHTML = FUNNEL;
    return b;
  };
  const DDS = [];
  document.addEventListener('click', () => DDS.forEach((m) => { m.hidden = true; }));
  const ddFrom = (src, { pre = '', fmt = (t) => t } = {}) => {
    const wrap = document.createElement('div'), btn = document.createElement('button'), menu = document.createElement('div');
    wrap.className = 'dd'; btn.className = 'btn'; btn.type = 'button'; menu.className = 'ddm'; menu.hidden = true;
    wrap.append(btn, menu); DDS.push(menu);
    const sync = () => {
      const on = src.querySelector('button.on');
      btn.textContent = pre + (on ? fmt(on.textContent.trim()) : '…');
      menu.innerHTML = '';
      [...src.querySelectorAll('button')].forEach((b) => {
        const it = document.createElement('button');
        it.type = 'button'; it.className = 'it' + (b.classList.contains('on') ? ' on' : ''); it.textContent = b.textContent.trim();
        it.addEventListener('click', () => { menu.hidden = true; b.click(); });
        menu.appendChild(it);
      });
    };
    new MutationObserver(sync).observe(src, { subtree: true, attributes: true, attributeFilter: ['class'], childList: true });
    sync();
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = menu.hidden;
      DDS.forEach((m) => { m.hidden = true; });
      menu.hidden = !open;
      if (open) { const on = menu.querySelector('.on'); if (on) on.scrollIntoView({ block: 'center' }); }
    });
    return { wrap, menu, btn };
  };
  const toggleMenu = (btn, menu) => btn.addEventListener('click', () => { const o = menu.classList.toggle('mopen'); btn.classList.toggle('on', o); });

  /* header: the status / Alpaca error text sits on the right of the market open/closed line */
  (() => {
    const top = $('#top'), mkt = $('#mkt'), st = $('#status');
    if (!top || !mkt || !st) return;
    const r2 = document.createElement('div');
    r2.id = 'hrow2';
    top.appendChild(r2);
    r2.append(mkt, st);
  })();

  /* chart: Line/Candles, candle size and range become three dropdown buttons that drive the original buttons */
  (() => {
    const ctl = $('#ctype') && $('#ctype').parentElement;
    if (!ctl) return;
    const row = document.createElement('div');
    row.id = 'cdd';
    [['#ctype', ''], ['#ivl', 'Size: '], ['#ranges', 'Range: ']].forEach(([sel, pre]) => row.appendChild(ddFrom($(sel), { pre }).wrap));
    ctl.insertBefore(row, ctl.firstChild);
  })();

  /* chart page: search + holdings become a bottom sheet that shows only search until swiped up */
  (() => {
    const as = $('#t-charts > aside');
    if (!as) return;
    const h = document.createElement('div');
    h.className = 'shh'; h.innerHTML = '<i></i>';
    as.prepend(h);
    let userOpen = false, drag = null;
    const COLLAPSED = 84, maxH = () => Math.round(innerHeight * 0.62);
    const animateTo = (open) => {
      as.style.transition = 'height .24s cubic-bezier(.2,.8,.2,1)';
      as.style.height = (open ? maxH() : COLLAPSED) + 'px';
      as.classList.toggle('mopen', open); userOpen = open;
      const done = () => { as.style.height = ''; as.style.transition = ''; as.style.overflowY = ''; };
      let fin = false;
      const once = () => { if (!fin) { fin = true; done(); } };
      as.addEventListener('transitionend', once, { once: true });
      setTimeout(once, 320);
    };
    const set = (o) => { as.classList.toggle('mopen', o); userOpen = o; };
    h.addEventListener('pointerdown', (e) => {
      drag = { y0: e.clientY, h0: as.getBoundingClientRect().height, last: e.clientY, t: performance.now(), v: 0, moved: 0 };
      as.style.transition = 'none'; as.style.overflowY = 'hidden';
      try { h.setPointerCapture(e.pointerId); } catch (_) {}
    });
    h.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const now = performance.now(), dt = Math.max(1, now - drag.t);
      drag.v = (e.clientY - drag.last) / dt * 0.6 + drag.v * 0.4; drag.last = e.clientY; drag.t = now;
      drag.moved = Math.max(drag.moved, Math.abs(e.clientY - drag.y0));
      const nh = Math.max(COLLAPSED, Math.min(maxH(), drag.h0 - (e.clientY - drag.y0)));
      as.style.height = nh + 'px';
    });
    const release = (e) => {
      if (!drag) return;
      const d = drag; drag = null;
      if (d.moved < 8) { animateTo(!as.classList.contains('mopen')); return; }
      const cur = as.getBoundingClientRect().height, mid = (COLLAPSED + maxH()) / 2;
      let open = cur > mid;
      if (d.v < -0.35) open = true; else if (d.v > 0.35) open = false;
      animateTo(open);
    };
    h.addEventListener('pointerup', release);
    h.addEventListener('pointercancel', release);
    const res = $('#results');
    new MutationObserver(() => {
      if (res.children.length) as.classList.add('mopen');
      else if (!userOpen) as.classList.remove('mopen');
    }).observe(res, { childList: true });
    as.addEventListener('click', (e) => {
      if (e.target.closest('[data-sym]')) setTimeout(() => { const q = $('#q'); if (q) q.blur(); set(false); }, 60);
    });
  })();

  /* heatmap: the extra filters sit behind one closed funnel button */
  (() => {
    const ctlEl = $('#hmctl');
    if (!ctlEl) return;
    const btn = iconBtn('hmmenu', 'Filters');
    ctlEl.parentElement.insertBefore(btn, ctlEl);
    toggleMenu(btn, ctlEl);
  })();

  /* screener: presets on one row with the funnel button inline; the rest sits behind that menu */
  (() => {
    const pre = $('#scpre');
    if (!pre) return;
    const labels = { all: 'All', gain: 'Gainers', loss: 'Losers', active: 'Active', m1: '1M', ytd: 'YTD' };
    pre.querySelectorAll('button').forEach((b) => { const l = labels[b.dataset.p]; if (l) { b.title = b.textContent; b.textContent = l; } });
    const btn = iconBtn('scmbtn', 'Filters');
    const row = document.createElement('div');
    row.id = 'screw';
    pre.before(row);
    row.append(pre, btn);
    const menu = document.createElement('div');
    menu.id = 'scmenu';
    ['#scq', '#scsec', '#sccap', '#scp1', '#scp2', '#scref'].forEach((q) => { const e = $(q); if (e) menu.appendChild(e); });
    const cnt = $('#sccnt');
    if (cnt) row.after(cnt);
    (cnt || row).after(menu);
    toggleMenu(btn, menu);
  })();

  /* news: one line with Source dropdown, funnel (Market / My holdings / Symbols) and a refresh icon; Yahoo page link removed */
  (() => {
    const src = $('#nsrc'), scope = $('#nscope'), ref = $('#nref');
    if (!src || !scope || !ref) return;
    const link = src.querySelector('.seglink');
    if (link) link.remove();
    const bar = src.parentElement;
    const row = document.createElement('div');
    row.id = 'nrow';
    const dd = ddFrom(src, { fmt: (t) => t.replace(/\s*\(.*\)/, '') });
    const fb = iconBtn('nfbtn', 'Filters');
    ref.textContent = '⟳'; ref.title = 'Refresh'; ref.setAttribute('aria-label', 'Refresh news'); ref.classList.add('ibtn');
    row.append(dd.wrap, fb, ref);
    const menu = document.createElement('div');
    menu.id = 'nmenu';
    menu.append(scope);
    const sym = $('#nsym');
    if (sym) menu.append(sym);
    bar.prepend(menu);
    bar.prepend(row);
    toggleMenu(fb, menu);
  })();

  /* news articles open in the in-app browser tab (Android) instead of leaving the app */
  const nl = $('#newslist');
  if (nl) nl.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || !window.platform || typeof window.platform.openExternal !== 'function') return;
    e.preventDefault();
    window.platform.openExternal(a.href);
  });

  /* no multichart / split view on the phone */
  try { if (S.multi && typeof setMulti === 'function') setMulti(false); } catch (_) {}

  /* the trading sheet: taller toggle, and bring the chart into view above it */
  const closeFull = () => document.body.classList.remove('tfull');
  $('#texp').addEventListener('click', () => document.body.classList.toggle('tfull'));
  /* keep the Positions / Orders / History tabs pinned under the sheet header while the list scrolls */
  const setThh = () => { const t = $('#trade .thd'); if (t && t.offsetHeight) $('#trade').style.setProperty('--thh', Math.max(0, t.offsetHeight - 10) + 'px'); };
  window.addEventListener('resize', setThh);
  new MutationObserver(setThh).observe($('#trade'), { attributes: true, attributeFilter: ['hidden', 'class'] });
  const baseOpen = window.tradeOpen;
  if (typeof baseOpen === 'function') {
    window.tradeOpen = function (on) {
      baseOpen.apply(this, arguments);
      if (!on) closeFull();
      else if (S.tab === 'charts') setTimeout(() => { const c = $('.cvwrap'); if (c) c.scrollIntoView({ block: 'start' }); }, 200);
    };
  }
})();
