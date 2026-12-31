/* Prata · film
   One idea moves on this site: a print flexes while it is moved and lies flat when it rests.
   A sheet is a photograph on a fine mesh. Near the reading line, speed lifts the mesh towards you. */
(function () {
  'use strict';
  const VS = `#version 300 es
  layout(location=0) in vec2 a; uniform vec4 uRect; uniform vec2 uView, uC; uniform float uBump, uR; out vec2 v;
  const float CAM = 600.;
  void main(){ v = a; vec2 p = uRect.xy + a * uRect.zw;
    float t = clamp(1. - abs(p.y - uC.y) / uR, 0., 1.);
    float z = smoothstep(0., 1., t) * uBump;
    p = uC + (p - uC) * CAM / (CAM - z);
    gl_Position = vec4((p / uView * 2. - 1.) * vec2(1., -1.), 0., 1.); }`;
  const FS = `#version 300 es
  precision highp float; in vec2 v; out vec4 o; uniform sampler2D A, B; uniform float uF, uCrop, uSat, uA;
  void main(){ vec2 u = vec2((v.x - .5) * uCrop + .5, v.y + uF); vec2 gx = dFdx(v) , gy = dFdy(v);
    vec4 k = uF == 0. || u.y < 1. ? textureGrad(A, u, gx, gy) : textureGrad(B, u - vec2(0., 1.), gx, gy); vec3 c = k.rgb;
    o = vec4(mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, uSat), k.a) * uA; }`;
  const NX = 12, NY = 32;

  class Film {
    constructor(cv, src) {
      this.cv = cv; this.src = src; this.t = new Map(); this.W = this.H = 0; this.bump = 0;
      const gl = this.gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
      if (!gl) { this.ctx = cv.getContext('2d'); return; }
      const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error('[film]', gl.getShaderInfoLog(o)); return o; };
      const p = this.p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
      const u = this.u = {}; ['uRect', 'uView', 'uC', 'uBump', 'uR', 'A', 'B', 'uF', 'uCrop', 'uSat', 'uA'].forEach(n => u[n] = gl.getUniformLocation(p, n));
      const pts = [], ix = [];
      for (let y = 0; y <= NY; y++) for (let x = 0; x <= NX; x++) pts.push(x / NX, y / NY);
      for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const i = y * (NX + 1) + x; ix.push(i, i + 1, i + NX + 1, i + 1, i + NX + 2, i + NX + 1); }
      this.n = ix.length;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform1i(u.A, 0); gl.uniform1i(u.B, 1);
      this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    }
    load(id) {
      let o = this.t.get(id); if (o) return o;
      o = { ok: 0, born: 0 }; this.t.set(id, o);
      const im = o.im = new Image(); im.decoding = 'async'; im.onload = () => this.fill(o); im.src = this.src(id); return o;
    }
    // put(id, canvas): a drawn sheet, such as a letter, travels like a photograph
    put(id, cv) { const o = { ok: 0, born: 0, im: cv }; this.t.set(id, o); this.fill(o, 1); o.born = -1e4; }
    fill(o, alpha) {
      const gl = this.gl;
      if (gl) {
        o.tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.tex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!alpha); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, o.im); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        this.aniso && gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      }
      o.ok = 1; o.born = performance.now(); this.dirty = true;
    }
    size(w, h) {
      const k = Math.min(devicePixelRatio || 1, 2), W = Math.round(w * k), H = Math.round(h * k);
      this.W = w; this.H = h; this.k = k; if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; } this.dirty = true;
    }
    begin() {
      const { gl, ctx } = this; this.live = false;
      if (gl) { gl.viewport(0, 0, this.cv.width, this.cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(this.u.uView, this.W, this.H); }
      else { ctx.setTransform(this.k, 0, 0, this.k, 0, 0); ctx.clearRect(0, 0, this.W, this.H); }
    }
    /* s: {id, next, f, x, y, w, h, crop, sat, a, cx}   b: {bump, fy, r} */
    draw(s, b) {
      if (s.w < 1 || s.h < 1 || s.a === 0) return;
      if (s.y > this.H + 200 || s.y + s.h < -200 || s.x > this.W + 100 || s.x + s.w < -100) return;
      const A = this.load(s.id), B = s.f && s.next ? this.load(s.next) : A; if (!A.ok) return;
      const age = Math.min(1, (performance.now() - A.born) / 500), a = (s.a ?? 1) * age; if (age < 1) this.live = true;
      const gl = this.gl;
      if (!gl) { const c = this.ctx; c.save(); c.globalAlpha = a; c.filter = `grayscale(${1 - (s.sat ?? 1)})`; c.beginPath(); c.rect(s.x, s.y, s.w, s.h); c.clip(); const f = s.f || 0, k = s.crop ?? 1, put = (im, y) => { const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height; c.drawImage(im, w * (1 - k) / 2, 0, w * k, h, s.x, y, s.w, s.h); }; put(A.im, s.y - f * s.h); f && B.ok && put(B.im, s.y + (1 - f) * s.h); c.restore(); return; }
      const u = this.u;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.tex); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.ok ? B.tex : A.tex);
      gl.uniform4f(u.uRect, s.x, s.y, s.w, s.h); gl.uniform2f(u.uC, s.cx ?? s.x + s.w / 2, b.fy); gl.uniform1f(u.uBump, b.bump); gl.uniform1f(u.uR, b.r);
      gl.uniform1f(u.uF, s.f || 0); gl.uniform1f(u.uCrop, s.crop ?? 1); gl.uniform1f(u.uSat, s.sat ?? 1); gl.uniform1f(u.uA, a);
      gl.drawElements(gl.TRIANGLES, this.n, gl.UNSIGNED_SHORT, 0);
    }
  }
  window.Film = Film;
})();
