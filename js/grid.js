/* Prata · the grid button
   Draws the twelve columns and every vertical space the page really uses.
   Nothing here is typed in by hand: each band is read from the computed styles of the live page,
   then checked against the four allowed values. Anything else is counted as "off". */
(function () {
  'use strict';
  const { $, $$, frame, PHONE, store } = P;
  const scale = () => PHONE() ? [10, 20, 60, 120] : [10, 20, 80, 160];
  const HUE = ['#e4003a', '#ff8a00', '#0a7cff', '#00a35c'], OFF = '#ff00d4';
  const tool = document.createElement('div'); tool.className = 'tool'; tool.innerHTML = '<button type="button" class="g" aria-pressed="false">Grid</button>'; document.body.append(tool);
  const btn = $('.g', tool), key = document.createElement('span'); key.className = 'key num'; key.hidden = true; tool.append(key);
  const extra = []; let cv = null, cx = null, on = false, items = [], tick = 0;

  function scan() {
    items = [];
    $$('main *, .foot, .foot *').forEach(e => {
      if (e.closest('.field,svg,canvas,select,.sr,[hidden]') || /^(BR|OPTION|IMG|INPUT|TEXTAREA)$/.test(e.tagName) || e.offsetParent === null && getComputedStyle(e).position !== 'fixed' && getComputedStyle(e).position !== 'sticky') return;
      const c = getComputedStyle(e); if (c.visibility === 'hidden') return;
      const n = k => Math.round(parseFloat(c[k]) * 10) / 10 || 0;
      const push = (k, v) => { if (v > .5) items.push({ e, k, v }); };
      push('pt', n('paddingTop')); push('pb', n('paddingBottom')); push('mt', n('marginTop')); push('mb', n('marginBottom'));
      if (/grid|flex/.test(c.display) && n('rowGap') > 0 && e.children.length > 1) {
        const kids = [...e.children].filter(k => k.offsetParent !== null).map(k => k.getBoundingClientRect()).sort((a, b) => a.top - b.top);
        let bottom = -1e9, rows = 0; kids.forEach(r => { if (r.top >= bottom - 1 && bottom > -1e8) rows++; bottom = Math.max(bottom, r.bottom); });
        for (let i = 0; i < rows; i++) items.push({ e, k: 'rg', v: n('rowGap'), i });
      }
    });
    legend();
  }
  function legend() {
    const S = scale(), count = S.map(() => 0); let off = new Map();
    items.forEach(o => { const i = S.findIndex(s => Math.abs(s - o.v) < .6); if (i < 0) off.set(o.v, (off.get(o.v) || 0) + 1); else count[i]++; });
    tool._audit = { count: Object.fromEntries(S.map((s, i) => [s, count[i]])), off: [...off.entries()] };
    key.innerHTML = S.map((s, i) => `<b><i style="background:${HUE[i]}"></i>${s}</b>`).join('') + (off.size ? `<b><i style="background:${OFF}"></i>${[...off.keys()].join(', ')}</b>` : '');
  }
  const hue = v => { const i = scale().findIndex(s => Math.abs(s - v) < .6); return i < 0 ? OFF : HUE[i]; };
  function band(x, y, w, h, v) {
    if (h < 1 || w < 1 || y > innerHeight || y + h < 0) return;
    cx.fillStyle = hue(v); cx.globalAlpha = .16; cx.fillRect(x, y, w, h); cx.globalAlpha = 1;
    const t = String(Math.round(v * 10) / 10); cx.font = '10px FreeSans,Helvetica,Arial'; const tw = cx.measureText(t).width + 6, th = 12, lx = Math.max(x, 0), ly = y + h / 2 - th / 2;
    cx.fillStyle = hue(v); cx.fillRect(lx, ly, tw, th); cx.fillStyle = '#fff'; cx.fillText(t, lx + 3, ly + 9.5);
  }
  function draw() {
    if (!on) return; const W = innerWidth, H = innerHeight, k = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(W * k) || cv.height !== Math.round(H * k)) { cv.width = Math.round(W * k); cv.height = Math.round(H * k); }
    cx.setTransform(k, 0, 0, k, 0, 0); cx.clearRect(0, 0, W, H);
    const n = PHONE() ? 4 : 12, c = (W - 40 - (n - 1) * 20) / n;
    for (let i = 0; i < n; i++) { const x = 20 + i * (c + 20); cx.fillStyle = i % 3 === 0 ? 'rgba(228,0,58,.10)' : 'rgba(228,0,58,.05)'; cx.fillRect(x, 0, c, H); cx.fillStyle = 'rgba(228,0,58,.7)'; cx.font = '9px FreeSans,Helvetica,Arial'; cx.fillText(i + 1, x + 2, H - 6); }
    items.forEach(o => {
      const r = o.e.getBoundingClientRect(); if (r.bottom < -200 || r.top > H + 200) return;
      if (o.k === 'pt') band(r.left, r.top, r.width, o.v, o.v);
      else if (o.k === 'pb') band(r.left, r.bottom - o.v, r.width, o.v, o.v);
      else if (o.k === 'mt') band(r.left, r.top - o.v, r.width, o.v, o.v);
      else if (o.k === 'mb') band(r.left, r.bottom, r.width, o.v, o.v);
      else {
        const kids = [...o.e.children].filter(x => x.offsetParent !== null).map(x => x.getBoundingClientRect()).sort((a, b) => a.top - b.top); let bottom = -1e9, j = 0;
        for (const q of kids) { if (q.top >= bottom - 1 && bottom > -1e8) { if (j === o.i) { band(r.left, q.top - o.v, r.width, o.v, o.v); break; } j++; } bottom = Math.max(bottom, q.bottom); }
      }
    });
    extra.forEach(f => (f() || []).forEach(b => band(b.x, b.y, b.w, b.h, b.h)));
  }
  function toggle(v = !on) {
    on = v; btn.setAttribute('aria-pressed', on); key.hidden = !on; store.set('prata-grid', on ? 1 : '');
    if (on) { cv = document.createElement('canvas'); cv.className = 'gridlines'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv); cx = cv.getContext('2d'); scan(); }
    else if (cv) { cv.remove(); cv = null; }
  }
  btn.addEventListener('click', () => toggle());
  addEventListener('keydown', e => { if (/^g$/i.test(e.key) && !e.metaKey && !e.ctrlKey && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) toggle(); });
  addEventListener('resize', () => on && scan());
  frame.push(() => { if (!on) return; if (++tick % 40 === 0) scan(); draw(); });
  window.Tool = { el: tool, extra, toggle, audit() { scan(); return tool._audit; } };
  if (store.get('prata-grid')) toggle(true);
})();
