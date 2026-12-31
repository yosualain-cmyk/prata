/* Prata · sell */
P.boot('sell.html', () => {
  const { $, $$, esc, RM, PHONE, TOUCH, G, eur, sm, cl, src, frame, ready } = P;

  /* 1 · one place on the wall, five rooms, one after another from below */
  const stage = $('.stage'), film = new Film($('.film-hero'), k => src(k)), ROOMS = ['x1', 'x2', '009', 'x3'];
  let W = 0, H = 0, w = 0, top = 0, pos = RM ? 0 : -1.3, goal = 0, bump = 0, lp = NaN, t = 0, on = RM, hand = TOUCH, hot = +TOUCH; const size = () => { W = stage.clientWidth; H = stage.clientHeight; const c = PHONE() ? (W - 100) / 4 : (W - 260) / 12; w = 2 * c + 20; film.size(W, H); top = PHONE() ? Math.max(0, $('.a1', stage).getBoundingClientRect().bottom - stage.getBoundingClientRect().top + 20) : 0; };
  size(); addEventListener('resize', size); ready.then(() => { size(); on = true; });
  if (!TOUCH) { stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); hand = Math.abs(e.clientX - r.left - W / 2) < w / 2 && Math.abs(e.clientY - r.top - H / 2) < w * .625; }, { passive: true }); stage.addEventListener('pointerleave', () => { hand = false; }); }
  frame.push(dt => {
    if (stage.getBoundingClientRect().bottom < 0 || !on) return; const was = pos;
    if (!RM) { t += dt; if (t > 4) { t = 0; goal++; } pos += (goal - pos) * (1 - Math.exp(-dt * (pos < 0 ? 3 : 4.5))); if (Math.abs(goal - pos) < .0005) pos = goal; }
    const v = Math.abs(pos - was) / dt; bump += ((RM ? 0 : Math.min(v / 3.5, 1) * 120) - bump) * (1 - Math.exp(-dt * 5)); if (bump < .05) bump = 0;
    const heat = hot; hot += (hand - hot) * (1 - Math.exp(-dt * 9)); if (Math.abs(hand - hot) < .004) hot = +hand;
    if (pos === lp && hot === heat && !bump && !film.dirty && !film.live) return; lp = pos; film.dirty = false; const n = ROOMS.length, i = Math.floor(pos), f = pos - i, h = w * 1.25, y = Math.max(top, (H - h) / 2); /* on a small phone it stays below the words */ film.begin();
    film.draw({ id: ROOMS[((i % n) + n) % n], next: ROOMS[(((i + 1) % n) + n) % n], f: pos < 0 ? 0 : f, x: W / 2 - w / 2, y: y + (pos < 0 ? -pos * H : 0), w, h, sat: hot }, { bump, fy: H / 2, r: h });
  });

  /* 3 · the fees, worked out */
  const cIn = $('#cIn'), rate = h => h <= 5000 ? .15 : h <= 20000 ? .12 : .10;
  const calc = () => { const h = +cIn.value; $('#cHam').textContent = eur(h); $('#cOut').textContent = eur(h - Math.round(h * rate(h)) - 120 - Math.round(h * .015)); }; cIn.addEventListener('input', calc); calc();

  /* 4 · the form writes the entry */
  const F = [['name', 'Your name *', 'text', 'name'], ['email', 'Email *', 'email', 'email'], ['ph', 'Artist *'], ['ti', 'Title'], ['ye', 'Year'], ['si', 'Size, height × width'], ['ed', 'Medium'], ['im', 'Image, JPG or PNG', 'file']];
  $('#form').innerHTML = F.map(([k, l, ty = 'text', ac]) => `<div class="fld"><label for="f-${k}">${l}</label><input id="f-${k}" type="${ty}"${ac ? ` autocomplete="${ac}"` : ''}${ty === 'file' ? ' accept="image/png,image/jpeg"' : ''}${/\*/.test(l) ? ' required' : ''}><span class="err" id="e-${k}" aria-live="polite"></span></div>`).join('') +
    `<div class="fld wide"><label for="f-no">Where it has been</label><textarea id="f-no"></textarea><span class="err"></span></div><p class="wide"><button class="go" type="submit">Send</button></p>`;
  const bind = (k, o, d, pre = '') => { const i = $('#f-' + k), u = () => { $(o).textContent = i.value.trim() ? pre + i.value.trim() : d; }; i.addEventListener('input', u); u(); };
  bind('ti', '#pTi', 'Title'); bind('ph', '#pPh', 'Artist'); bind('ye', '#pYe', '', ', '); bind('si', '#pSi', 'Size');
  $('#f-im').addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; if (f.size > 1e7) { $('#e-im').textContent = 'That file is over 10 MB.'; return; } $('#e-im').textContent = ''; const im = new Image(); im.alt = 'Your image'; im.src = URL.createObjectURL(f); $('#minePic').replaceChildren(im); $('#minePic').hidden = false; });
  $('#form').addEventListener('submit', e => {
    e.preventDefault(); let bad = null;
    [['name', 'Please add your name.'], ['email', 'Please add an email we can reply to.'], ['ph', 'Please add the artist.']].forEach(([k, m]) => { const i = $('#f-' + k), ok = k === 'email' ? /^\S+@\S+\.\S+$/.test(i.value) : i.value.trim(); $('#e-' + k).textContent = ok ? '' : m; i.setAttribute('aria-invalid', !ok); if (!ok && !bad) bad = i; });
    if (bad) return bad.focus(); const D = $('#done');
    D.innerHTML = `<p class="wide">Thank you. In a real house we would reply within five working days. This is a demonstration, so nothing was sent.</p>`; $('#form').hidden = true; D.hidden = false; D.focus();
  });

  /* 5 · questions, answered in the open */
  $('#qa').innerHTML = [['Who sets the estimate?', 'A specialist, after seeing the work. You agree it in writing before the catalogue is published.'], ['Can I set a reserve?', 'Yes. It is confidential and never above the low estimate.'], ['What if it does not sell?', 'There is no commission. You pay the photography fee and the insurance, and we return the work.']].map(([q, a], i) => `<div class="a${4 + i * 3} stack"><h3>${q}</h3><p class="soft meas">${a}</p></div>`).join('');
});
