/* Prata · orb
   Twenty-eight prints on a sphere that can be turned by hand. The movement follows the "3D orb gallery" demo by Codegrid:
   prints at golden-angle points, always facing the viewer, larger the nearer they are, with weight when the hand lets go.
   Written straight on WebGL2, so the page does not need a 3D library for what are, in the end, flat rectangles. */
(function () {
  'use strict';
  const VS = `#version 300 es
  layout(location=0) in vec2 a; uniform vec4 R; uniform vec2 V; out vec2 u, p;
  void main(){ vec2 q = R.xy - 1. + a * (R.zw + 2.); p = q; u = (q - R.xy) / R.zw; gl_Position = vec4((q / V * 2. - 1.) * vec2(1., -1.), 0., 1.); }`;
  // R is in device pixels and never rounded: the edges are softened by how much of each pixel they cover, so slow turns do not stutter
  const FS = `#version 300 es
  precision highp float; in vec2 u, p; out vec4 o; uniform sampler2D T, N; uniform vec4 R; uniform vec3 paper; uniform vec4 F; uniform float H, A, K, D, S; uniform vec4 B[4];
  void main(){ vec2 d = min(p - R.xy, R.xy + R.zw - p) + .5; float c = clamp(d.x, 0., 1.) * clamp(d.y, 0., 1.); if (c <= 0.) discard;
    vec3 t = texture(T, clamp(u, .002, .998)).rgb; t = mix(vec3(dot(t, vec3(.2126, .7152, .0722))), t, S); float l = dot(t, vec3(.299, .587, .114)); t += (texture(N, (p - R.xy) / 256.).r - .5) * (.02 + .06 * sqrt(max(l * (1. - l), 0.)));
    float f = smoothstep(F.x, F.y, p.y) * smoothstep(F.z, F.w, H - p.y); // to paper at the top and at the bottom
    // a print grows pale where it passes behind words
    for (int i = 0; i < 4; i++) { vec2 e = max(abs(p - B[i].xy) - B[i].zw, 0.); f *= smoothstep(4. * D, 64. * D, length(e)); }
    o = vec4(mix(paper, t, f * K), 1.) * c * A; }`;
  const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const norm = q => { const l = Math.hypot(...q) || 1; return q.map(v => v / l); };
  const turn = (x, y) => norm(mul([Math.sin(x / 2), 0, 0, Math.cos(x / 2)], [0, Math.sin(y / 2), 0, Math.cos(y / 2)]));
  const apply = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
  const slerp = (a, b, k) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; const s = d < 0 ? -1 : 1; d = Math.min(1, Math.abs(d)); const t = Math.acos(d); if (t < 1e-4) return b.slice(); const p = Math.sin((1 - k) * t) / Math.sin(t), q = s * Math.sin(k * t) / Math.sin(t); return norm(a.map((v, i) => v * p + b[i] * q)); };
  const between = (a, b) => { const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; if (d < -.9999) return [0, 1, 0, 0]; return norm([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0], 1 + d]); };
  const lerp = (a, b, k) => a + (b - a) * k, cl = k => Math.max(0, Math.min(1, k));

  const SET = { radius: 4.2, camera: 10.5, fov: 45, min: .64, max: 1.42, back: .55, front: 1.42, aspect: 1.4, drag: .0055, wheel: .0022, ease: 5, friction: 3.7, parallax: .6, parallaxEase: 3.7 };

  class Orb {
    constructor(cv, ids, src) {
      this.cv = cv; this.src = src; this.q = [0, 0, 0, 1]; this.to = [0, 0, 0, 1]; this.v = { x: 0, y: 0 }; this.cur = { x: 0, y: 0 }; this.par = { x: 0, y: 0 }; this.held = false; this.moved = { x: 0, y: 0 }; this.spin = 0; this.over = -1; this.open = 1; this.up = 0; this.front = -1; this.fade = [0, 160, 0, 200];
      const n = ids.length * 2, g = Math.PI * (3 - Math.sqrt(5)), pts = []; let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) rnd();
      for (let i = 0; i < n; i++) { const y = 1 - i / (n - 1) * 2, r = Math.sqrt(1 - y * y), t = g * i; pts.push([Math.cos(t) * r, y, Math.sin(t) * r]); }
      // each photograph appears twice, whole and as a detail; the two hang on opposite sides of the sphere and are never in front together
      const free = pts.map((_, i) => i), order = ids.map((_, i) => i).sort((a, b) => ((a * 5) % ids.length) - ((b * 5) % ids.length)); this.items = [];
      order.forEach(k => { const a = free.shift(); let best = 0, far = 2; free.forEach((b, j) => { const d = pts[a][0] * pts[b][0] + pts[a][1] * pts[b][1] + pts[a][2] * pts[b][2]; if (d < far) { far = d; best = j; } }); const b = free.splice(best, 1)[0]; this.items.push({ p: pts[a], lot: k, id: ids[k] + 'a', size: lerp(SET.min, SET.max, rnd()) }, { p: pts[b], lot: k, id: ids[k] + 'b', size: lerp(SET.min, SET.max, rnd()) }); });
      this.items.forEach(o => { o.k = 1; o.hue = 0; });
      this.setup();
    }
    setup() {
      const gl = this.gl = this.cv.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!gl) { this.ctx = this.cv.getContext('2d'); return; }
      const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error('[orb]', gl.getShaderInfoLog(o)); return o; };
      const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p); const u = this.u = {}; ['R', 'V', 'T', 'N', 'paper', 'F', 'H', 'A', 'K', 'D', 'S', 'B'].forEach(n => u[n] = gl.getUniformLocation(p, n));
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1i(u.T, 0); gl.uniform1i(u.N, 1); gl.uniform3f(u.paper, 244 / 255, 244 / 255, 244 / 255); 
      const n = 256, b = new Uint8Array(n * n); for (let i = 0; i < b.length; i++) b[i] = Math.max(0, Math.min(255, 128 + 70 * (Math.random() + Math.random() + Math.random() - 1.5)));
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, n, n, 0, gl.RED, gl.UNSIGNED_BYTE, b); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    }
    load() {
      return Promise.all(this.items.map(o => new Promise(res => { const im = o.im = new Image(); im.decoding = 'async'; im.onerror = res; im.onload = () => {
        const gl = this.gl; if (gl) { o.tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
        o.ok = 1; o.age = 0; res(); }; im.src = this.src(o.id); })));
    }
    size(W, H) {
      const k = Math.min(devicePixelRatio || 1, 2); this.W = W; this.H = H; this.k = k; this.cv.width = Math.round(W * k); this.cv.height = Math.round(H * k);
      // the sphere is stretched to the window, wide on a desk and narrow on a phone, so the corners stay free for words
      const r = W / H; this.sx = r > 1 ? Math.min(1.35, r * .73) : Math.max(.52, r * 1.12); this.ks = r > 1 ? 1 : Math.max(.62, r * 1.36);
    }
    // boxes: where the words are, in window pixels [x, y, w, h]; fade: from paper to print, [top from, to, bottom from, to] measured from each edge
    words(b, fade) { if (fade) this.fade = fade; this.b = new Float32Array(16).fill(-9999); b.slice(0, 4).forEach((r, i) => this.b.set([(r[0] + r[2] / 2) * this.k, (r[1] + r[3] / 2) * this.k, r[2] / 2 * this.k, r[3] / 2 * this.k], i * 4)); }
    grab() { this.held = true; this.v.x = this.v.y = 0; }
    pull(x, y) { this.moved.x += x; this.moved.y += y; }
    let() { this.held = false; }
    // set(yaw, pitch, extra): stand still at one view, seen `extra` radians before it is reached
    set(yaw, pitch, extra = 0) { this.to = norm(mul(turn(0, extra), turn(pitch, yaw))); this.q = this.to.slice(); }
    push(x, y) { this.to = norm(mul(turn(y, x), this.to)); }
    // bring a photograph to the front by the shortest way: whichever of its two prints is nearer
    show(lot) { const c = this.items.filter(o => o.lot === lot).map(o => apply(this.to, o.p)).sort((a, b) => b[2] - a[2])[0]; this.to = norm(mul(between(c, [0, 0, 1]), this.to)); this.v.x = this.v.y = 0; }
    step(dt, idle) {
      const m = this.moved, v = this.v; let x, y;
      if (this.held) { const k = 1 - Math.exp(-dt * 17); v.x += (m.x / dt - v.x) * k; v.y += (m.y / dt - v.y) * k; x = m.x; y = m.y; } else { const f = Math.exp(-dt * SET.friction); v.x *= f; v.y *= f; x = v.x * dt; y = v.y * dt; }
      m.x = m.y = 0; this.spin += ((this.held || !idle ? 0 : 1) - this.spin) * (1 - Math.exp(-dt * 3));
      this.push(x * SET.drag + this.spin * dt * .034, y * SET.drag - this.spin * dt * .011); this.q = slerp(this.q, this.to, 1 - Math.exp(-dt * SET.ease));
      const e = 1 - Math.exp(-dt * SET.parallaxEase); this.par.x += (this.cur.x - this.par.x) * e; this.par.y += (this.cur.y - this.par.y) * e;
      this.items.forEach((o, i) => { const t = this.over < 0 || this.over === i ? 1 : .5, c = this.over === i || (this.lit && this.front === i) ? 1 : 0; o.k += (t - o.k) * (1 - Math.exp(-dt * 7)); o.hue += (c - o.hue) * (1 - Math.exp(-dt * 9)); if (o.ok) o.age = Math.min(1, o.age + dt * 2.5); });
    }
    place() {
      const { W, H, par } = this, S = SET, cam = [par.x * S.parallax, par.y * S.parallax, S.camera], l = Math.hypot(...cam), f = cam.map(v => -v / l), r = norm([-f[2], 0, f[0]]), u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], z0 = H / 2 / Math.tan(S.fov * Math.PI / 360), op = this.open;
      this.items.forEach(o => {
        const p = apply(this.q, o.p), a = [p[0] * S.radius * this.sx * op - cam[0], p[1] * S.radius * op - cam[1], p[2] * S.radius * op - cam[2]], d = a[0] * f[0] + a[1] * f[1] + a[2] * f[2], s = z0 / d, x = (a[0] * r[0] + a[1] * r[1] + a[2] * r[2]) * s, y = (a[0] * u[0] + a[1] * u[1] + a[2] * u[2]) * s;
        const near = cl((p[2] * op + 1) / 2), h = o.size * lerp(S.back, S.front, near) * s * this.ks, w = h * S.aspect; o.z = p[2]; o.near = near; o.x = W / 2 + x - w / 2; o.y = H / 2 - y - h / 2 + this.up * H * 1.12; o.w = w; o.h = h;
        o.c = p[2] - .55 * Math.hypot(p[0], p[1]);
      });
      this.sorted = [...this.items].sort((a, b) => a.z - b.z);
      let b = this.items[0]; this.items.forEach(o => { if (o.c > b.c) b = o; }); const c = this.items[this.front]; if (!c || b.c > c.c + .12) this.front = this.items.indexOf(b);
    }
    draw() {
      this.place(); const { gl, ctx, k, u, W, H } = this;
      if (gl) { gl.viewport(0, 0, this.cv.width, this.cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(u.V, this.cv.width, this.cv.height); gl.uniform1f(u.H, this.cv.height); gl.uniform4f(u.F, ...this.fade.map(v => v * k)); gl.uniform1f(u.D, k); gl.uniform4fv(u.B, this.b); gl.activeTexture(gl.TEXTURE0); } else { ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, W, H); }
      for (const o of this.sorted) {
        if (!o.ok || o.x > W || o.y > H || o.x + o.w < 0 || o.y + o.h < 0) continue; const keep = o.k * lerp(.8, 1, cl(o.near * 1.6)), a = o.age; // the far side is a little paler, like air; a late picture fades in
        if (gl) { gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.uniform4f(u.R, o.x * k, o.y * k, o.w * k, o.h * k); gl.uniform1f(u.A, a); gl.uniform1f(u.K, keep); gl.uniform1f(u.S, o.hue); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        else { ctx.globalAlpha = a; ctx.filter = `grayscale(${1 - o.hue})`; ctx.drawImage(o.im, o.x, o.y, o.w, o.h); ctx.filter = 'none'; ctx.globalAlpha = (1 - keep) * a; ctx.fillStyle = '#f4f4f4'; ctx.fillRect(o.x, o.y, o.w, o.h); ctx.globalAlpha = 1; }
      }
      if (ctx) for (const [y0, y1] of [[this.fade[0], this.fade[1]], [H - this.fade[2], H - this.fade[3]]]) { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(244,244,244,1)'); g.addColorStop(1, 'rgba(244,244,244,0)'); ctx.fillStyle = g; ctx.fillRect(0, y0 < y1 ? 0 : y1, W, y0 < y1 ? y1 : H - y1); }
      if (ctx) for (let i = 0; i < 16; i += 4) { const [x, y, w, h] = this.b.slice(i, i + 4); if (x < 0) continue; ctx.save(); ctx.shadowColor = '#f4f4f4'; ctx.shadowBlur = 40 * k; ctx.fillStyle = '#f4f4f4'; for (let j = 0; j < 3; j++) ctx.fillRect((x - w) / k - 8, (y - h) / k - 8, w * 2 / k + 16, h * 2 / k + 16); ctx.restore(); }
    }
    at(x, y) { for (let i = this.sorted.length - 1; i >= 0; i--) { const o = this.sorted[i]; if (x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h) return this.items.indexOf(o); } return -1; }
  }
  Orb.SET = SET; window.Orb = Orb;
})();
