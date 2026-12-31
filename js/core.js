/* Prata · core: bar and loader, scroll, the ground of the page, page changes, the close */
(function () {
  'use strict';
  const C = window.CONTENT, d = document, root = d.documentElement, G = window.gsap;
  const $ = (s, el = d) => el.querySelector(s), $$ = (s, el = d) => [...el.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, PHONE = () => innerWidth <= 900;
  const eur = n => '€' + n.toLocaleString('en-GB'), range = l => eur(l.lo) + '–' + l.hi.toLocaleString('en-GB');
  const TOUCH = matchMedia('(hover: none)').matches;
  const lot = id => C.lots.find(l => l.id === id || l.no === id), by = l => C.artists[l.ar];
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  const cl = k => Math.max(0, Math.min(1, k)), sm = k => k * k * (3 - 2 * k), lerp = (a, b, k) => a + (b - a) * k;
  CustomEase.create('hop', '0.9, 0, 0.1, 1');
  const BASE = window.PRATA_BASE || '', IMG = window.PRATA_IMG || {};
  const src = (k, small) => IMG[(small ? 's/' : '') + k] || `${BASE}img/${small ? 's/' : ''}${k}.webp`;

  const hash = h => { try { history.replaceState(null, '', h || location.pathname + location.search); } catch (e) {} };

  /* ---------- scroll ---------- */
  let lenis = null, vel = 0;
  if (!RM && window.Lenis) { lenis = new Lenis({ lerp: .1, wheelMultiplier: .9 }); G.ticker.lagSmoothing(0); }
  const to = (y, o) => lenis ? lenis.scrollTo(y, Object.assign({ duration: 1.4 }, o)) : (typeof y === 'number' ? scrollTo(0, y) : y.scrollIntoView());
  const frame = []; let last = performance.now(), py = scrollY;
  G.ticker.add(t => {
    lenis && lenis.raf(t * 1000);
    const now = performance.now(), dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now;
    const y = scrollY, v = (y - py) / dt; py = y; vel += (v - vel) * (1 - Math.exp(-dt * 9)); if (Math.abs(vel) < 2) vel = 0;
    for (const f of frame) f(dt, y, vel);
  });

  /* ---------- text swap: the old line lifts out, the new one rises in ---------- */
  function swap(el, html) {
    if (!el || el._h === html) return; el._h = html;
    if (RM) { el.innerHTML = html; return; }
    G.killTweensOf(el);
    G.timeline().to(el, { yPercent: -20, opacity: 0, duration: .22, ease: 'power2.in' }).call(() => { el.innerHTML = html; }).fromTo(el, { yPercent: 30, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .7, ease: 'expo.out' });
  }

  /* ---------- pictures ---------- */
  const pic = (k, o = {}) => {
    const l = lot(k), alt = l ? `${l.alt}. ${l.title}, ${by(l).name}, ${l.year}` : (o.alt || '');
    const tag = o.href ? 'a' : 'span';
    return `<${tag} class="pic"${o.href ? ` href="${o.href}"` : ''}><img src="${src(k, 1)}" alt="${esc(alt)}" width="440" height="550" loading="lazy" draggable="false"></${tag}>`;
  };
  const work = (l, o = {}) => `<li class="work" data-id="${l.id}"${o.attr || ''}>
      <span class="n t2 num">${l.no}</span>${pic(l.no, { href: (o.base || '') + '#' + l.id })}
      <span class="words"><span>${esc(l.title)}</span><br><span class="soft">${esc(by(l).name)}</span>${o.price ? `<br><span class="soft num">${range(l)}</span>` : ''}</span></li>`;
  // turn(el, no): the next picture comes up from below inside the same frame, wherever the last one had got to
  function turn(e, no) {
    if (e.dataset.no === no) return; e.dataset.no = no;
    const b = new Image(); b.alt = ''; b.src = src(no, 1); if (RM) return e.replaceChildren(b);
    b.decode().catch(() => {}).then(() => {
      if (e.dataset.no !== no) return; const a = e.lastElementChild; [...e.children].forEach(x => { G.killTweensOf(x); x !== a && x.remove(); });
      const at = +G.getProperty(a, 'yPercent') || 0; e.append(b); const o = { duration: .9, ease: 'expo.out' };
      G.fromTo(b, { yPercent: at + 100 }, { yPercent: 0, ...o }); G.fromTo(a, { yPercent: at }, { yPercent: -100, ...o, onComplete: () => a.remove() });
    });
  }

  /* ---------- what lies under the bar decides its colour; the silver light is drawn only while it can be seen ---------- */
  function under() {
    const secs = $$('.dark'), field = $('.field');
    frame.push(() => {
      const f = field && field.getBoundingClientRect(), in_ = r => r.top <= 38 && r.bottom > 38;
      root.classList.toggle('on-dark', (!!P.night && !root.classList.contains('loading')) || secs.some(s => in_(s.getBoundingClientRect())) || !!(f && in_(f)));
      f && root.classList.toggle('on-sky', f.top < innerHeight && f.bottom > 0);
    });
  }

  /* ---------- bar and loader ---------- */
  const MARK = '<svg viewBox="0 0 774 359" aria-hidden="true"><path d="M75.37 179.33 255.03 359h-75.37L0 179.33 179.33 0h75.37L75.37 179.33Z"/><path fill-rule="evenodd" d="M649.56 179.33 469.9 359H303.2L123.54 179.33 302.87 0h167.36l179.33 179.33Zm-441.97 0 178.96 178.96 178.96-178.96L386.55.37 207.59 179.33Z"/><path d="M773.1 179.33 593.43 359h-75.37l179.67-179.67L518.4 0h75.37L773.1 179.33Z"/><circle cx="386.72" cy="179.5" r="83.21"/></svg>';
  let FIRST = !RM && !root.classList.contains('entering'); try { if (sessionStorage.getItem('prata-skip-loader')) FIRST = false; } catch (e) {}
  let go, up; const ready = new Promise(r => go = r), lift = new Promise(r => up = r); // lift: the bar leaves the foot of the window; ready: it has arrived
  const waits = [];
  function bar(page) {
    const h = d.createElement('header'); h.className = 'bar grid';
    const a = (f, t) => `<a href="${f}"${f === page ? ' aria-current="page"' : ''}>${t}</a>`;
    h.innerHTML = `<div class="strip"><a class="brand pad" href="index.html" aria-label="Prata, home">${MARK}<span>Prata</span></a><nav aria-label="Main">${a('auctions.html', 'Sale 07')}${a('sell.html', 'Sell')}</nav></div>
      <a class="strip" href="auctions.html"><span class="name pad">Wet Paint</span><span class="when">Bidding 14–21 January 2027</span></a>`;
    d.body.prepend(h);
    if (!FIRST) { root.classList.remove('loading'); up(); go(); return; }
    const own = !!$('#hero'); // the home page brings its own first screen up with the bar
    root.classList.add('loading'); lenis && lenis.stop(); scrollTo(0, 0);
    const st = { p: 0 }, tl = G.timeline({ delay: .2 });
    const set = () => h.style.setProperty('--p', st.p + '%');
    const stops = [18 + Math.random() * 16, 52 + Math.random() * 20, 100];
    stops.forEach(p => tl.to(st, { p, duration: .7, ease: 'hop', onUpdate: set }));
    // the bar waits at the foot until the first pictures are here, four seconds at the most
    tl.addPause('+=0', () => Promise.race([Promise.all(waits), new Promise(r => setTimeout(r, 4000))]).then(() => tl.play()));
    tl.call(() => { root.classList.remove('loading'); own ? up() : G.set('main', { opacity: 0 }); G.from(h.querySelectorAll('.strip>*'), { opacity: 0, duration: .8, ease: 'power2.out', delay: .9 }); })
      .fromTo(h, { y: () => innerHeight - 40 - h.offsetHeight }, { y: 0, duration: 1.4, ease: 'hop', clearProps: 'transform' })
      .to(own ? {} : 'main', { opacity: 1, duration: .8, ease: 'power2.out', clearProps: own ? '' : 'opacity' }, '-=.5').call(() => { lenis && lenis.start(); go(); }, null, '-=.7');
  }

  /* ---------- page changes ---------- */
  function curtain() {
    const c = d.createElement('div'); c.className = 'curtain'; c.setAttribute('aria-hidden', 'true'); d.body.append(c);
    if (root.classList.contains('entering')) { if (RM) root.classList.remove('entering'); else G.fromTo(c, { yPercent: 0, y: 0 }, { yPercent: -100, duration: 1, ease: 'hop', delay: .1, onStart: () => root.classList.remove('entering'), onComplete: () => G.set(c, { yPercent: 100 }) }); }
    d.addEventListener('click', e => {
      const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return;
      const h = a.getAttribute('href'), here = window.PRATA_PAGE || location.pathname.split('/').pop() || 'index.html';
      const m = h.match(/^([\w-]+\.html)?(#[\w-]+)?$/); if (!m) return;
      if (!m[1] || m[1] === here) { e.preventDefault(); if (/^#lot-/.test(m[2] || '')) return dispatchEvent(new CustomEvent('prata:lot', { detail: m[2].slice(1) })); const t = m[2] ? $(m[2]) : 0; if (t !== null) to(t); return; }
      if (window.PRATA_GO) { e.preventDefault(); return window.PRATA_GO(h); }
      if (RM) return; e.preventDefault(); try { sessionStorage.setItem('prata-curtain', '1'); } catch (x) {}
      G.fromTo(c, { yPercent: 100, y: 0 }, { yPercent: 0, duration: .8, ease: 'hop', onComplete: () => { location.href = h; } });
    });
    addEventListener('pageshow', e => { if (e.persisted) { G.set(c, { yPercent: 100 }); root.classList.remove('entering'); } });
  }

  /* ---------- the close: silver light that stands still, one card passing over it, the address ---------- */
  function close() {
    const el = $('#close'); if (!el) return; const sell = el.dataset.to === 'sell';
    el.innerHTML = `<div class="field"><a class="card" href="${sell ? 'sell.html' : 'auctions.html'}"><span class="ln t2"><span>${sell ? 'Sale 08' : 'Sale 07'}</span><i></i><span>${sell ? 'Sell a work' : 'Wet Paint'}</span></span></a></div>
      <div class="foot grid"><p class="a1">Prata<br>Rua do Século 41<br>1200-433 Lisbon</p><p class="a4">Monday to Saturday<br>11:00–19:00</p><p class="a7"><a href="mailto:viewing@prata.house">viewing@prata.house</a><br><a href="tel:+351213461070">+351 213 461 070</a></p><p class="a10 soft">A fictional house. The artists and lots are invented, the pictures are from Pexels. Site by LAIN.</p></div>`;
    const cv = d.createElement('canvas'); cv.className = 'sky'; cv.setAttribute('aria-hidden', 'true'); $('main').prepend(cv); gradient(cv, $('.field', el));
    const f = $('.foot', el); new ResizeObserver(() => el.style.setProperty('--foot', f.offsetHeight + 'px')).observe(f);
  }
  const FRAG = `precision highp float;uniform float t;uniform vec2 r;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float g(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
float b(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.02+7.3;a*=.5;}return v;}
void main(){vec2 u=gl_FragCoord.xy/r;float s=t*.03;vec2 p=(u-.5)*vec2(r.x/r.y,1.);
p=mat2(.94,.34,-.34,.94)*p;vec2 w=vec2(p.x*.42,p.y*1.7);
vec2 q=vec2(b(w+vec2(0.,s)),b(w+vec2(5.2,1.3)-s));float f=b(w*vec2(.8,1.5)+2.1*q+vec2(1.7,s*.6));
float l=smoothstep(.18,.82,f*.95+.22*(p.x*.9+.25));l=mix(.07,.86,l);
l+=(g(gl_FragCoord.xy+floor(t*18.)*vec2(7.1,3.7))-.5)*.055;gl_FragColor=vec4(vec3(l),1.);}`;
  // drawn off screen and copied: a WebGL canvas that is partly covered by the page is cut wrongly by some compositors
  function gradient(out, field) {
    const cv = d.createElement('canvas'), cx = out.getContext('2d', { alpha: false }), gl = cv.getContext('webgl', { antialias: false, alpha: false }); if (!gl) return;
    const p = gl.createProgram(), s = (k, x) => { const o = gl.createShader(k); gl.shaderSource(o, x); gl.compileShader(o); gl.attachShader(p, o); };
    s(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'); s(gl.FRAGMENT_SHADER, FRAG); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return;
    gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const T = gl.getUniformLocation(p, 't'), R = gl.getUniformLocation(p, 'r'); let on = false;
    const size = () => { const k = Math.min(1.25, devicePixelRatio || 1); cv.width = out.width = out.clientWidth * k; cv.height = out.height = out.clientHeight * k; gl.viewport(0, 0, cv.width, cv.height); draw(); };
    const draw = () => { gl.uniform1f(T, 20 + (RM ? 0 : performance.now() / 1000)); gl.uniform2f(R, cv.width, cv.height); gl.drawArrays(gl.TRIANGLES, 0, 3); cx.drawImage(cv, 0, 0); };
    size(); addEventListener('resize', size); if (RM) return;
    new IntersectionObserver(e => { on = e[0].isIntersecting; }).observe(field); let half = 0; frame.push(() => { if (on && (half ^= 1)) draw(); });
  }

  function boot(page, fn) {
    bar(page); curtain(); close();
    try { fn && fn(); } catch (e) { console.error('[prata]', e); }
    under(); lenis && lenis.resize();
    // no hand to hover with: the picture in the middle of the screen has the colour
    if (TOUCH) { const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('lit', e.isIntersecting)), { rootMargin: '-38% 0px -38% 0px' }); $$('.pic').forEach(e => io.observe(e)); }
    const at = window.PRATA_HASH || location.hash; if (/^#[a-z][\w-]*$/.test(at) && !/^#lot-/.test(at) && $(at)) setTimeout(() => to($(at), { immediate: true }), 80);
  }
  window.P = { C, $, $$, esc, RM, PHONE, TOUCH, G, eur, range, lot, by, store, cl, sm, lerp, src, pic, work, turn, swap, frame, to, ready, lift, wait: p => waits.push(p), boot, hash, lenis: () => lenis, first: () => FIRST };
})();
