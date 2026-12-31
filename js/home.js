/* Prata · home */
P.boot('index.html', () => {
  const { C, $, $$, esc, RM, PHONE, G, range, by, work, swap, frame, lift } = P;
  const L = C.lots, N = L.length;

  /* ================= 1 · the orb: the whole sale, turned by hand (js/orb.js) ================= */
  const hero = $('#hero'), stage = $('.stage', hero), now = $('#now'), prev = $('#prev'), next = $('#next');
  const orb = window.orb = new Orb($('.film-hero', hero), L.map(l => l.no), id => `img/o/${PHONE() ? 's/' : ''}${id}.webp`), E = { r: RM ? 1 : 0, up: RM ? 0 : 1, live: RM };
  const VIEW = [3.46, .16]; orb.set(...VIEW); // the view it opens on: Lot 003, the woman in the black hat, in the middle
  const boxes = () => { const s = stage.getBoundingClientRect(); return $$('.foot2 p', hero).map(e => { const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); return [r.left - s.left, r.top - s.top, r.width, r.height]; }); };
  const measure = () => { orb.size(stage.clientWidth, stage.clientHeight); const s = stage.getBoundingClientRect(), H = s.height, edge = f => Math.max(...$$(f + '>*', hero).map(e => { const r = e.getBoundingClientRect(); return f === '.top' ? r.bottom - s.top : s.bottom - r.top; }));
    // prints leave through paper: at the top just under the words, at the bottom along the edge (on a phone above the words)
    const T = edge('.top'), B = edge('.foot2'); orb.words(boxes(), [T, T + (PHONE() ? 60 : 100), ...(PHONE() ? [B, B + 60] : [0, H * .24])]); }; measure(); document.fonts && document.fonts.ready.then(measure); addEventListener('resize', measure);
  const words = l => `<a href="auctions.html#${l.id}"><span class="num">${l.no}</span><br>${esc(l.title)}<br><span class="soft">${esc(by(l).name)}, ${l.year}<br><span class="num">${range(l)}</span></span></a>`;
  if (!RM) stage.classList.add('hush');
  // they come up behind the bar as one stack, then the stack opens into a sphere
  lift.then(() => { if (RM) return; const d = P.first() ? 0 : .35, tl = G.timeline({ delay: d }), t = { a: -1.9 };
    tl.to(E, { up: 0, duration: 1.4, ease: 'hop' }, .05).to(E, { r: 1, duration: 2.1, ease: 'expo.inOut' }, .95).to(t, { a: 0, duration: 2.7, ease: 'power3.inOut', onUpdate() { orb.set(...VIEW, t.a); } }, .85)
      .call(() => { E.live = true; }, null, 3.55).call(() => { G.fromTo('#hero .corner', { opacity: 0 }, { opacity: 1, duration: .8, ease: 'power2.out', clearProps: 'opacity' }); stage.classList.remove('hush'); }, null, 2.6); });
  let ly = scrollY, lot = -1, idle = 0;
  frame.push((dt, y) => {
    const dy = y - ly; ly = y; if (stage.getBoundingClientRect().bottom < 0) return;
    orb.open = .015 + .985 * E.r; orb.up = E.up; if (dy && !RM) { orb.push(0, -dy * Orb.SET.wheel); if (orb.over >= 0) { orb.over = -1; stage.classList.remove('on'); } } // scrolling rolls it, prints travel upwards
    idle += dt; orb.lit = P.TOUCH && E.live; orb.step(dt, !RM && E.live && orb.over < 0 && idle > 0); orb.draw();
    const i = orb.over >= 0 ? orb.items[orb.over].lot : orb.items[orb.front].lot; if (i !== lot && (E.live || E.r > .9)) { lot = i; swap(now, words(L[i])); setTimeout(() => orb.words(boxes()), 320); }
  });

  /* the hand: drag to turn, let go and it runs on; a click opens the lot */
  let down = null; const free = e => !e.target.closest('a,button');
  stage.addEventListener('pointerdown', e => { if (!E.live || e.button || !free(e)) return; down = { x: e.clientX, y: e.clientY, far: 0 }; orb.grab(); orb.over = -1; stage.classList.add('held'); if (e.pointerType === 'mouse') stage.setPointerCapture(e.pointerId); });
  addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse' && !RM) { orb.cur.x = e.clientX / innerWidth * 2 - 1; orb.cur.y = 1 - e.clientY / innerHeight * 2; }
    if (down) { const x = e.clientX - (down.lx ?? down.x), y = e.clientY - (down.ly ?? down.y); down.lx = e.clientX; down.ly = e.clientY; down.far += Math.hypot(x, y); orb.pull(x, e.pointerType === 'mouse' ? y : 0); return; }
    if (e.pointerType !== 'mouse' || !E.live) return; const r = stage.getBoundingClientRect(); orb.over = stage.contains(e.target) && free(e) ? orb.at(e.clientX - r.left, e.clientY - r.top) : -1; stage.classList.toggle('on', orb.over >= 0);
  }, { passive: true });
  const drop = e => { if (!down) return; const d = down; down = null; orb.let(); stage.classList.remove('held');
    if (e.type !== 'pointerup' || d.far > 6) return; const r = stage.getBoundingClientRect(), i = orb.at(e.clientX - r.left, e.clientY - r.top); if (i < 0) return; orb.v.x = orb.v.y = 0; const a = document.createElement('a'); a.href = 'auctions.html#' + L[orb.items[i].lot].id; a.hidden = true; stage.append(a); a.click(); a.remove(); };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop); stage.addEventListener('pointerleave', () => { if (!down) { orb.over = -1; stage.classList.remove('on'); } }); stage.addEventListener('dragstart', e => e.preventDefault());
  const go = d => { orb.over = -1; idle = -3; orb.show((orb.items[orb.front].lot + d + N) % N); }; prev.addEventListener('click', () => go(-1)); next.addEventListener('click', () => go(1));
  P.wait(orb.load());

  /* ================= 3 · the wall ================= */
  const PHS = C.artists, cells = $('#cells'), names = $('#names'), bio = $('#bio');
  cells.innerHTML = PHS.map((p, i) => work(P.lot(p.lots[0]), { base: 'auctions.html', attr: ` data-i="${i}"` })).join('');
  names.innerHTML = PHS.map((p, i) => `<li><button type="button" data-i="${i}" aria-pressed="false">${esc(p.name)}</button></li>`).join('');
  const CITIES = PHS.map(p => p.city).join(', ') + '.'; bio.innerHTML = CITIES;
  let picked = -1, t = 0;
  const pick = i => { clearTimeout(t); if (i === picked) return; picked = i; cells.classList.toggle('pick', i >= 0); $$('.work', cells).forEach((w, k) => w.classList.toggle('on', k === i)); lit(); swap(bio, i < 0 ? CITIES : esc(PHS[i].bio)); };
  let row = -1; const btns = $$('button', names);
  const lit = () => btns.forEach((b, i) => { const on = picked >= 0 ? i === picked : Math.floor(i / 3) === row; b.classList.toggle('on', on); b.setAttribute('aria-pressed', i === picked); });
  const off = () => { clearTimeout(t); t = setTimeout(() => pick(-1), 160); };
  names.addEventListener('pointerover', e => { const b = e.target.closest('button'); b && e.pointerType === 'mouse' && pick(+b.dataset.i); }); names.addEventListener('pointerleave', off);
  names.addEventListener('click', e => { const b = e.target.closest('button'); b && pick(+b.dataset.i === picked ? -1 : +b.dataset.i); });
  cells.addEventListener('pointerover', e => { const w = e.target.closest('.work'); w && e.pointerType === 'mouse' && e.target.closest('a') && pick(+w.dataset.i); }); cells.addEventListener('pointerleave', off);
  // the names of the row you are reading are white
  const W3 = $$('.work', cells);
  frame.push(() => { let r = -1, best = 1e9; for (let i = 0; i < 9; i += 3) { const q = W3[i].getBoundingClientRect(), k = Math.abs(q.top + q.height * .6 - innerHeight * .5); if (k < best) { best = k; r = i / 3; } } if (r !== row) { row = r; picked < 0 && lit(); } });

  /* ================= 4 · the lots ================= */
  $('#rows').innerHTML = L.map(l => `<a class="row" href="auctions.html#${l.id}" data-no="${l.no}"><span class="ti"><span class="num">${l.no}</span><span>${esc(l.title)}</span></span><span class="by">${esc(by(l).name)}</span><span class="es num">${range(l)}</span></a>`).join('');
  const ix = $('#ixPic'); $('#rows').addEventListener('pointerover', e => { const r = e.target.closest('.row'); if (r) P.turn(ix, r.dataset.no); }); $('#rows').addEventListener('focusin', e => { const r = e.target.closest('.row'); if (r) P.turn(ix, r.dataset.no); });

});
