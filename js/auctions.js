/* Prata · sale 07 */
P.boot('auctions.html', () => {
  const { C, $, $$, esc, RM, PHONE, TOUCH, G, eur, range, lot, by, cl, sm, lerp, src, pic, work, swap, frame, to, ready, store } = P;
  const L = C.lots, N = L.length, clampI = i => Math.max(0, Math.min(N - 1, i));

  /* ================= 1 · the strip: fourteen prints pass from below, the middle one opens; the one under the hand takes its colour ================= */
  const show = $('#show'), stage = $('.stage', show), film = new Film($('.film-hero', show), k => src(k));
  const nTi = $('#nTi'), nBy = $('#nBy'), nGo = $('#nGo'), hit = $('#openNow');
  let W = 0, H = 0, X0 = 0, pw = 0, ph = 0, now = -1, entry = RM ? 1 : 0, trav = 0, y0 = 0, ly = NaN, bump = 0;
  L.forEach(l => film.load(l.no));
  const OPEN = 1.3, R = L.map(() => ({ x: 0, y: 0, w: 0, h: 0, hue: 0 })); let mx = -1, my = -1, over = -1; // R: where each print is now, and how much colour it has
  const at = (x, y) => R.findIndex(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
  stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(), t = e.target.closest('a,p,h1'); if (e.pointerType === 'mouse') { mx = t ? -1 : e.clientX - r.left; my = t ? -1 : e.clientY - r.top; } }, { passive: true });
  stage.addEventListener('pointerleave', () => { mx = my = -1; });
  stage.addEventListener('click', e => { if (e.target.closest('a,p,h1')) return; const r = stage.getBoundingClientRect(), i = at(e.clientX - r.left, e.clientY - r.top); if (i >= 0) open(L[i].id); });
  const size = () => { W = stage.clientWidth; H = stage.clientHeight; const c = PHONE() ? (W - 100) / 4 : (W - 260) / 12; pw = 2 * c + 20; ph = pw * 1.25; X0 = PHONE() ? W - 20 - pw / 2 : W / 2; film.size(W, H); };
  size(); addEventListener('resize', size);
  const ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const say = i => { if (i === now) return; now = i; const l = L[i]; swap(nTi, esc(l.title)); swap(nBy, `<span class="num">${l.no}</span><br><span class="soft">${esc(by(l).name)}, ${l.year}<br><span class="num">${range(l)}</span></span>`); nGo.href = hit.href = '#' + l.id; };
  ready.then(() => G.to({ e: entry }, { e: 1, duration: RM ? 0 : 2.2, ease: 'hop', delay: P.first() ? 0 : .3, onUpdate() { entry = this.targets()[0].e; } }));
  frame.push(dt => {
    const r = stage.getBoundingClientRect(); if (r.bottom < 0) return;
    const goal = cl(scrollY / (show.offsetHeight - H)); trav += (goal - trav) * (RM ? 1 : 1 - Math.exp(-dt * 7)); if (Math.abs(goal - trav) < 1e-5) trav = goal;
    const st = ph + 20, start = H / 2 + ph, y = start * (1 - entry) - trav * (N - 1) * st;
    const speed = Math.abs(y - y0) / dt; y0 = y;
    bump += ((RM ? 0 : Math.min(speed / 2200, 1) * 220) - bump) * (1 - Math.exp(-dt * 4.7)); if (bump < .05) bump = 0;
    let warm = false; const was = over; over = mx < 0 ? -1 : at(mx, my); if (over !== was) stage.style.cursor = over < 0 ? '' : 'pointer';
    R.forEach((r, i) => { const c = over === i || (now === i && (TOUCH || document.activeElement === hit)) ? 1 : 0, o = r.hue; r.hue += (c - o) * (1 - Math.exp(-dt * 9)); if (Math.abs(c - r.hue) < .004) r.hue = c; if (r.hue !== o) warm = true; });
    say(over >= 0 ? over : clampI(Math.round(-y / st)));
    if (y === ly && !warm && !bump && !film.dirty && !film.live) return; ly = y; film.dirty = false;
    film.begin(); const B = { bump, fy: H / 2, r: H * .5 };
    L.forEach((l, i) => { const m = y + i * st, h = ss(-H * .42, -ph * .1, m) * (1 - ss(ph * .1, H * .42, m)), k = (1 + h * (OPEN - 1)) / OPEN, r = R[i]; r.x = X0 - pw * k / 2; r.y = H / 2 + m - ph / 2; r.w = pw * k; r.h = ph; film.draw({ id: l.no, x: r.x, y: r.y, w: r.w, h: r.h, crop: k, sat: r.hue, cx: X0 }, B); });
  });

  /* ================= 2 · the wall ================= */
  const grid = $('#grid'), kinds = $('#kinds'), ORDER = ['painting', 'photograph', 'print'];
  const AT = [1, 4, 7, 10, 4, 10, 1, 4, 10, 1, 7, 4, 7, 10]; // four, two, three, two, three: the empty places are part of the wall
  const cnt = k => L.filter(l => l.kind === k).length;
  kinds.innerHTML = `<button type="button" data-k="" aria-pressed="true">All ${N}</button>` + ORDER.map(k => `<button type="button" data-k="${k}" aria-pressed="false">${esc(C.kinds[k])} ${cnt(k)}</button>`).join('');
  grid.innerHTML = L.map((l, i) => work(l, { price: 1, attr: ` data-k="${l.kind}" style="--at:${AT[i]}"` })).join('') +
    `<li class="side"><span class="pic" id="sidePic" data-no="001"><img src="${src('001', 1)}" alt="" width="440" height="550"></span></li><li class="rows">${L.map(l => `<a class="row" href="#${l.id}" data-no="${l.no}" data-k="${l.kind}"><span class="ti"><span class="num">${l.no}</span><span>${esc(l.title)}</span></span><span class="by">${esc(by(l).name)}</span><span class="es num">${range(l)}${l.vat === 'import' ? ' †' : ''}</span></a>`).join('')}</li>`;
  const fresh = () => { P.lenis() && P.lenis().resize(); };
  const filter = k => { $$('button', kinds).forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); $$('[data-k]', grid).forEach(e => e.hidden = !!k && e.dataset.k !== k); grid.classList.toggle('some', !!k); fresh(); };
  kinds.addEventListener('click', e => { const b = e.target.closest('button'); b && filter(b.dataset.k); });
  $$('[data-view]', $('.tools')).forEach(b => b.addEventListener('click', () => { $$('[data-view]', $('.tools')).forEach(x => x.setAttribute('aria-pressed', x === b)); grid.dataset.view = b.dataset.view; fresh(); }));
  const side = $('#sidePic'), turn = e => { const r = e.target.closest('.row'); r && P.turn(side, r.dataset.no); }; grid.addEventListener('pointerover', turn); grid.addEventListener('focusin', turn);

  /* ================= 3 · one lot ================= */
  const view = $('#view'), vb = $('#vBody'), vNo = $('#vNo'); let cur = -1, back = null;
  const live = (() => { const n = Date.now(); return n < Date.parse(C.sale.opens) ? 'soon' : n < Date.parse(C.sale.lastCloses) ? 'live' : 'closed'; })();
  const stepOf = v => (C.increments.find(i => v >= i.from && (i.to == null || v < i.to)) || C.increments[0]).step;
  const first = l => { const s = l.lo * .7, k = stepOf(s); return Math.round(s / k) * k; };
  function fill(i, dir) {
    const l = L[i], p = by(l), hh = `19:${String(+l.no - 1).padStart(2, '0')}`; const swapPic = cur >= 0; cur = i;
    vNo.textContent = `${l.no} of 014`;
    const text = `<div class="a1 stack" data-t><h2 class="t2" id="vTi">${esc(l.title)}</h2><p>${esc(p.name)}, ${l.year}<br><span class="soft">Born ${p.born}, ${esc(p.city)}</span></p><p class="soft meas">${esc(l.note)}</p></div>`;
    const facts = `<div class="a10 stack" data-t>
      <dl class="facts"><dt>Medium</dt><dd>${esc(l.medium)}</dd>${l.sheet ? `<dt>Image</dt><dd class="num">${esc(l.image)}</dd><dt>Sheet</dt><dd class="num">${esc(l.sheet)}</dd><dt>Edition</dt><dd>${esc(l.edition)}</dd>` : `<dt>Size</dt><dd class="num">${esc(l.image)}</dd>`}<dt>Condition</dt><dd>${esc(l.condition)}</dd><dt>From</dt><dd>${l.provenance.map(esc).join('<br>')}</dd>${l.exhibited.length ? `<dt>Shown</dt><dd>${l.exhibited.map(esc).join('<br>')}</dd>` : ''}</dl>
      <dl class="facts"><dt>Estimate</dt><dd class="num">${range(l)}${l.vat === 'import' ? ' †' : ''}</dd><dt>Starts at</dt><dd class="num">${eur(first(l))}</dd><dt>Closes</dt><dd class="num">21 January, ${hh}</dd></dl>
      <form class="bidline" onsubmit="return false"><label class="sr" for="bid">Your bid in euros</label><input id="bid" inputmode="numeric" placeholder="${eur(first(l))}" ${live !== 'live' ? 'disabled' : ''}><button type="submit" ${live !== 'live' ? 'disabled' : ''}>Place bid</button></form>
      <p class="soft" id="bidMsg" role="status">${live === 'soon' ? 'Bidding opens 14 January 2027, 10:00.' : live === 'closed' ? 'Sale 07 has closed.' : 'This is a demonstration. No bid leaves your browser.'}</p></div>`;
    let fr = $('.frame', vb);
    if (!fr) vb.innerHTML = text + `<div class="frame${TOUCH ? ' lit' : ''}"><img src="${src(l.no)}" alt="${esc(l.alt)}"></div>` + facts;
    else {
      $$('[data-t]', vb).forEach(e => e.remove()); fr.insertAdjacentHTML('beforebegin', text); fr.insertAdjacentHTML('afterend', facts);
      const a = fr.lastElementChild, b = new Image(); b.alt = l.alt; b.src = src(l.no);
      if (RM) { fr.innerHTML = ''; fr.append(b); } else { G.killTweensOf(fr.children); [...fr.children].slice(0, -1).forEach(x => x.remove()); fr.append(b); G.fromTo(b, { yPercent: 100 * dir }, { yPercent: 0, duration: 1, ease: 'hop' }); G.fromTo(a, { yPercent: 0 }, { yPercent: -100 * dir, duration: 1, ease: 'hop', onComplete: () => a.remove() }); G.from($$('[data-t]', vb), { opacity: 0, duration: .6, delay: .5, ease: 'power2.out' }); }
    }
    $('.bidline', vb).addEventListener('submit', () => { const v = +$('#bid').value.replace(/\D/g, ''), m = first(l); $('#bidMsg').textContent = v >= m ? `You are the highest bidder at ${eur(v)}. This is a demonstration.` : `The lowest bid now is ${eur(m)}.`; });
    P.hash('#' + l.id);
  }
  function open(id) {
    const i = L.findIndex(l => l.id === id); if (i < 0) return; if (!view.hidden) return fill(i, i > cur ? 1 : -1);
    back = document.activeElement; cur = -1; vb.innerHTML = ''; view.hidden = false; view.scrollTop = 0; document.documentElement.style.overflow = 'hidden'; P.lenis() && P.lenis().stop(); fill(i, 1);
    if (!RM) G.fromTo(view, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: .9, ease: 'hop', clearProps: 'clipPath' }); $('#vClose').focus({ preventScroll: true });
  }
  function shut() {
    const end = () => { view.hidden = true; document.documentElement.style.overflow = ''; P.lenis() && P.lenis().start(); P.hash(''); back && back.focus && back.focus({ preventScroll: true }); };
    RM ? end() : G.fromTo(view, { clipPath: 'inset(0 0 0% 0)' }, { clipPath: 'inset(0 0 100% 0)', duration: .8, ease: 'hop', onComplete: () => { end(); view.style.clipPath = ''; } });
  }
  addEventListener('prata:lot', e => open(e.detail));
  const go = d => fill((cur + d + N) % N, d);
  $('#vPrev').addEventListener('click', () => go(-1)); $('#vNext').addEventListener('click', () => go(1)); $('#vClose').addEventListener('click', shut);
  addEventListener('keydown', e => { if (view.hidden) return; if (e.key === 'Escape') return shut(); if (/INPUT/.test(document.activeElement?.tagName)) return; if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); });
  view.addEventListener('keydown', e => { if (e.key !== 'Tab') return; const f = $$('button:not([disabled]),input:not([disabled]),a[href]', view), a = document.activeElement; if (e.shiftKey && a === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } });
  const hash = () => { const h = (window.PRATA_HASH || location.hash).slice(1); window.PRATA_HASH = ''; if (/^lot-\d{3}$/.test(h)) open(h); else if (ORDER.includes(h)) { filter(h); to($('#lots')); } };
  addEventListener('hashchange', () => view.hidden && hash()); ready.then(() => setTimeout(hash, 200));
});
