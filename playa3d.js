"use strict";
// The same five pieces in 3D, with a tiny WebGL renderer of our own: no library.
// Every model is flat-shaded triangles with a day colour, a night colour and how
// much it shines by itself at night. If WebGL is missing, playa.js's drawings stay.
const PLAYA3D = (() => {
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = a => mul(a, 1 / (Math.hypot(...a) || 1)), mid = (a, b, k) => add(mul(a, 1 - k), mul(b, k));
  const TAU = Math.PI * 2, noise = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

  class Mesh {
    constructor() { this.v = []; }
    tri(a, b, c, m) { const n = unit(cross(sub(b, a), sub(c, a))); for (const p of [a, b, c]) this.v.push(...p, ...n, ...m); }
    quad(a, b, c, d, m) { this.tri(a, b, c, m); this.tri(a, c, d, m); }
    loft(rings, m) {                                        // skin over rings of equal length; m may pick per face
      for (let r = 0; r + 1 < rings.length; r++) for (let i = 0, n = rings[r].length; i < n; i++) {
        const j = (i + 1) % n; this.quad(rings[r][i], rings[r][j], rings[r + 1][j], rings[r + 1][i], typeof m === "function" ? m(r, i) : m);
      }
    }
    cap(ring, m) { const c = mul(ring.reduce(add), 1 / ring.length); ring.forEach((p, i) => this.tri(c, p, ring[(i + 1) % ring.length], m)); }
    rod(a, b, r, m, n = 4, r2 = r) {
      const d = unit(sub(b, a)), s = unit(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), u = cross(s, d);
      const ring = (c, q) => Array.from({ length: n }, (_, i) => add(c, add(mul(s, q * Math.cos(i * TAU / n)), mul(u, q * Math.sin(i * TAU / n)))));
      const A = ring(a, r), B = ring(b, r2); this.loft([A, B], m); this.cap(A, m); this.cap(B, m);
    }
    path(pts, r, m, shut) { for (let i = 0; i + (shut ? 0 : 1) < pts.length; i++) this.rod(pts[i], pts[(i + 1) % pts.length], r, m); }
    ball(c, r, m, n = 8) {
      const R = Array.from({ length: n / 2 + 1 }, (_, k) => ring(c, r * Math.sin(k * TAU / n) + 1e-4, r * Math.sin(k * TAU / n) + 1e-4, n, "y").map(p => [p[0], c[1] - r * Math.cos(k * TAU / n), p[2]]));
      this.loft(R, m);
    }
    plate(c, r1, r2, t, m, axis, n = 18) {                  // a slice of plywood
      const o = { x: [t / 2, 0, 0], y: [0, t / 2, 0], z: [0, 0, t / 2] }[axis], A = ring(sub(c, o), r1, r2, n, axis), B = ring(add(c, o), r1, r2, n, axis);
      this.loft([A, B], m); this.cap(A, m); this.cap(B, m);
    }
  }
  function ring(c, r1, r2, n, axis, turn = 0) {             // an ellipse around an axis
    return Array.from({ length: n }, (_, i) => {
      const a = i * TAU / n + turn, p = r1 * Math.cos(a), q = r2 * Math.sin(a);
      return axis === "x" ? [c[0], c[1] + p, c[2] + q] : axis === "y" ? [c[0] + p, c[1], c[2] + q] : [c[0] + p, c[1] + q, c[2]];
    });
  }
  const paint = (day, night, shine = 0) => [...rgb(day), ...rgb(night), shine];

  const make = {
    ship(m) {
      const N = 10, R = [[.7, .06], [1, .36], [1.03, .62], [.8, .8], [.02, .88]].map(([r, y]) => ring([0, y, 0], r, r, N, "y", .314));
      const hull = [paint("#858c94", "#4e3db0", .25), paint("#a7aeb5", "#7a66ea", .4), paint("#bcc3c9", "#6a56d4", .3), paint("#cbd1d6", "#5343b4", .25)];
      m.loft(R, (r, i) => i % 2 ? hull[r] : hull[r].map((v, k) => k < 6 ? v * .93 : v)); m.cap(R[0], hull[0]);
      const cyan = paint("#dde3e7", "#49d4ff", 1), pink = paint("#e0386a", "#ff2f8e", 1), dark = paint("#5a6168", "#33267e", .1), grey = paint("#8e959c", "#6453c8", .2), vent = paint("#e4e8ea", "#ffb3ee", 1);
      for (let i = 0; i < N; i += 1) {
        if (i % 2 === 0) m.path([R[0][i], R[1][i], R[2][i], R[3][i]], .013, cyan);
        const j = (i + 1) % N;
        for (let band = 0; band < 3; band++) {
          const A = R[band][i], B = R[band][j], C = R[band + 1][j], D = R[band + 1][i], out = mul(unit(cross(sub(D, A), sub(B, A))), 1), o = out[0] * A[0] + out[2] * A[2] > 0 ? out : mul(out, -1);
          const at = (u, v, h = 0) => add(mid(mid(A, B, u), mid(D, C, u), v), mul(o, h));
          const slab = (u, v, w, t, h, f) => { const p = [at(u, v, h), at(u + w, v, h), at(u + w, v + t, h), at(u, v + t, h)], q = [at(u, v), at(u + w, v), at(u + w, v + t), at(u, v + t)]; m.loft([q, p], f); m.quad(...p, f); };
          const k = i * 7 + band * 3;                       // bits and pieces bolted to the hull
          if (band === 1 && i % 5 === 2) { for (const r of [.36, .27, .18]) m.path(Array.from({ length: 8 }, (_, a) => at(.5 + r * .62 * Math.cos(.39 + a * .785), .5 + r * Math.sin(.39 + a * .785), .02)), .011, pink, true); continue; }
          for (let b = 0; b < 4; b++) { const u = .08 + .22 * b, v = .14 + .5 * noise(k + b); slab(u, v, .1 + .08 * noise(k + b * 3), .16 + .2 * noise(k + b * 5), .022 + .02 * noise(b + k), noise(k + b * 11) > .5 ? dark : grey); }
          if (band === 1) for (let s = 0; s < 5; s++) slab(i % 2 ? .12 : .62, .26 + s * .1, .2, .05, .045, i % 3 ? vent : cyan);
          if (i % 3 === 1) m.path([at(.05, .1, .02), at(.3, .5, .02), at(.3, .92, .02), at(.6, .98, .02)], .014, pink);
        }
      }
      for (let i = 0; i < 4; i++) { const a = .5 + i * TAU / 4, c = Math.cos(a), s = Math.sin(a); m.path([[c * .86, .3, s * .86], [c * 1.12, .2, s * 1.12], [c * 1.16, 0, s * 1.16]], .05, paint("#7c838a", "#5a49be", .15)); }
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5; m.plate([Math.cos(a) * .52, .86, Math.sin(a) * .52], .1, .1, .05, paint("#cfd5d9", "#8fb7ff", .6), "y", 8); }
      m.rod([0, .86, 0], [0, 1.06, 0], .022, dark);
      const tilt = p => [p[0], 1.24 + (p[1] * .94 + p[2] * .34), p[2] * .94 - p[1] * .34], rim = ring([0, 0, 0], .2, .2, 16, "z").map(tilt), cup = ring([0, 0, -.05], .1, .1, 16, "z").map(tilt);
      m.loft([rim, cup], paint("#cddae4", "#26348f", .25)); m.cap(cup, paint("#cddae4", "#26348f", .25)); m.path(rim, .014, paint("#9aa4ad", "#4f8dff", 1), true); m.rod(tilt([0, -.05, -.04]), tilt([0, .02, .2]), .01, paint("#59616a", "#a8c8ff", 1));
      return { tall: 1.46, yaw: .3 };
    },

    rabbit(m) {
      const skin = k => paint(["#8f6e52", "#7e5f46", "#9b795b"][k % 3], ["#3a3038", "#2f2730", "#453a45"][k % 3], .42), line = paint("#e9d8c0", "#f4f1ff", 1);
      const bump = (R, s) => R.map((r, k) => r.map((p, i) => add(p, mul([noise(s + k * 9 + i) - .5, noise(s + k * 5 + i * 3) - .5, noise(s + k * 3 + i * 7) - .5], .05))));
      const neck = bump([[0, .4, .37, .06], [.3, .34, .31, .06], [.6, .32, .29, .08], [.84, .28, .27, .08]].map(([y, a, b, x]) => ring([x, y, 0], a, b, 9, "y")), 3);
      const head = bump([[.46, .9, .1, .1], [.36, .94, .28, .25], [.1, .96, .33, .3], [-.22, .91, .27, .25], [-.5, .83, .19, .18], [-.72, .77, .12, .13], [-.8, .76, .05, .06]].map(([x, y, a, b]) => ring([x, y, 0], a, b, 9, "x")), 8);
      m.loft(neck, (r, i) => skin(r + i * 2)); m.loft(head, (r, i) => skin(r * 2 + i)); m.cap(head[6], line);
      for (const [R, s] of [[neck, 1], [head, 2]]) R.forEach((r, k) => r.forEach((p, i) => {   // light leaking through the seams
        if (k + 1 < R.length && (i * 2 + k + s) % 3 !== 0) m.rod(p, R[k + 1][i], .0085, line);
        if ((i + k + s) % 2) m.rod(p, r[(i + 1) % r.length], .0085, line);
        if (k + 1 < R.length && (i + k) % 4 === 1) m.rod(p, R[k + 1][(i + 1) % r.length], .0085, line);
      }));
      m.path(ring([.06, .02, 0], .46, .43, 16, "y"), .022, line, true);
      for (const z of [-1, 1]) {
        const b = [z > 0 ? .24 : .08, 1.2, z * .15], t = z > 0 ? [.92, 1.8, .36] : [.12, 1.84, -.42], c = mid(b, t, .56), d = unit(sub(t, b)), w = unit(cross(d, [0, 0, 1])), L = add(c, mul(w, .14)), Q = sub(c, mul(w, .14)), back = add(c, [.07, 0, -z * .07]), f = [0, 0, z * .012];
        for (const [p, q] of [[b, L], [L, t], [t, Q], [Q, b]]) m.tri(p, q, back, skin(1));
        const k = p => add(mid(c, p, .74), f); m.quad(k(b), k(L), k(t), k(Q), paint("#e0c195", "#ffd68c", 1)); m.path([b, L, t, Q], .016, skin(2), true);
        m.ball([-.12, 1.03, z * .265], .075, paint("#2d1d13", "#7a5cff", 1)); m.ball([-.15, 1.04, z * .315], .032, paint("#f5efe6", "#e9edff", 1), 6);
      }
      return { tall: 1.88, yaw: -.35 };
    },

    cat(m) {
      const wood = k => paint(["#b98a58", "#a97a4a", "#c79865"][k % 3], ["#d08d52", "#b87640", "#e2a468"][k % 3], .5), glow = paint("#6a4526", "#ffc46e", 1), T = .036;
      const line = (pts, x) => { let i = 0; while (i + 2 < pts.length && pts[i + 1][0] < x) i++; const [a, b] = [pts[i], pts[i + 1]], k = Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0]))), s = k * k * (3 - 2 * k); return a.map((v, j) => v + (b[j] - v) * s); };
      // x, middle height, half height, half width
      const body = [[-.62, .34, .1, .1], [-.48, .37, .34, .25], [-.1, .36, .36, .33], [.45, .31, .3, .33], [.95, .28, .28, .37], [1.3, .18, .17, .24], [1.5, .09, .08, .1]];
      const head = [[-.86, 1.04, .06, .08], [-.76, 1.06, .14, .17], [-.62, 1.1, .22, .27], [-.4, 1.12, .25, .3], [-.22, 1.1, .2, .24], [-.12, 1.06, .1, .12]], neck = [[-.62, .66, .16, .14], [-.5, .7, .4, .21], [-.26, .7, .42, .23], [-.04, .6, .34, .2], [.12, .5, .16, .14]];
      let k = 0;
      for (const [part, a, b] of [[body, -.62, 1.5], [neck, -.62, .12], [head, -.86, -.12]]) {
        const core = [];
        for (let x = a; x <= b; x += .072) { const [, y, h, w] = line(part, x); m.plate([x, y, 0], h, w, T, wood(k++), "x"); core.push(ring([x, y, 0], h * .8, w * .8, 10, "x")); }
        m.loft(core, glow);
      }
      for (let x = 1.5, i = 0; x < 2.75; x += .078, i++) { const s = 1 - (x - 1.5) / 1.6; m.plate([x, .075, .1 * Math.sin((x - 1.5) * 2.4)], .075 * s, .085 * s, T, wood(i), "x", 10); }
      for (const z of [-.27, .27]) {                        // front legs, stacked like barrels
        const core = []; for (let x = -1.02, i = 0; x < -.1; x += .068, i++) { const s = x < -.84 ? .115 : .095 + .05 * (x + 1); m.plate([x, .12, z], s, s * 1.1, T, wood(i), "x", 14); core.push(ring([x, .12, z], s * .74, s * .8, 8, "x")); } m.loft(core, glow);
        m.ball([-.7, 1.17, z * .5], .048, paint("#2c1a0d", "#fff3c4", 1), 8);
        m.tri([-.5, 1.28, z * .4], [-.36, 1.3, z * 1.02], [-.46, 1.56, z * .86], wood(1)); m.tri([-.42, 1.28, z * .4], [-.3, 1.28, z * 1], [-.46, 1.56, z * .86], wood(2));
        for (let i = 0; i < 6; i++) m.rod([-.44 + i * .012, 1.3, z * (.45 + i * .1)], [-.44 + i * .03, 1.72 - Math.abs(i - 3) * .05, z * (.62 + i * .14)], .013, wood(i), 4, .004);
      }
      m.ball([-.885, 1.06, 0], .032, paint("#2c1a0d", "#3b1d0a"), 6);
      return { tall: 1.7, yaw: .72, x: -.75 };
    },

    effigy(m) {
      const at = y => { const k = Math.max(0, Math.min(1, (y - .9) / 2.6)), n = k < .5 ? mid(rgb("#ff8c3a"), rgb("#ff4f98"), k * 2) : mid(rgb("#ff4f98"), rgb("#a94dff"), k * 2 - 1), d = mid(rgb("#8d6542"), rgb("#bd966c"), k); return s => [...d, ...n, s]; };
      const dot = paint("#e9d6bd", "#fff3fb", 1);
      for (const s of [-1, 1]) {
        const shape = [[.86, .1, .1, .1], [1.2, .14, .16, .15], [1.7, .19, .21, .19], [2.2, .22, .24, .21], [2.6, .26, .27, .19], [2.82, .25, .2, .15], [2.94, .24, .07, .07]];
        const R = shape.map(([y, x, a, b]) => ring([s * x, y, 0], a, b, 10, "y")); m.loft(R, r => at(shape[r][0])(.42));
        for (let k = 0; k + 1 < R.length; k++) for (let i = 0; i < 10; i++) { const u = at(shape[k][0] + .5)(1); m.rod(R[k][i], R[k + 1][(i + 1) % 10], .011, u); m.rod(R[k][i], R[k + 1][(i + 9) % 10], .011, u); if ((i + k * 3) % 5 === 0) m.ball(R[k][i], .03, dot, 6); }
        m.path([[s * .46, 2.74, 0], [s * .64, 2.3, .06], [s * .72, 1.86, .12]], .045, at(2.5)(.5)); m.ball([s * .73, 1.8, .13], .06, at(2.4)(.6), 6);
        m.ball([s * .25, 3.1, 0], .15, at(3)(.45), 10); m.rod([s * .34, 3.08, .04], [s * .5, 3.04, .06], .05, at(3)(.4), 5, .01);
        for (let i = 0; i < 11; i++) { const a = -.5 + i * .27, r = .42 + .07 * (i % 2), c = [s * .27, 3.14, -.03], d = [s * Math.cos(a), Math.sin(a) * .95, -.1]; m.rod(add(c, mul(d, .17)), add(c, mul(d, r)), .02, at(3.4)(.95), 4, .011); }
        for (let i = 0; i < 9; i++) m.rod([s * (.3 + i * .022), 2.78, -.2], [s * (.22 + i * .045), 1.25 + i * .07, -.24 - .02 * i], .016, at(2)(.6));   // feathers
        for (let w = 0; w < 5; w++) {                       // wheels within wheels
          const c = [s * .36, .44, 0], a = w * .63 + s * .2, hoop = Array.from({ length: 22 }, (_, i) => { const t = i * TAU / 22, p = [Math.cos(t), Math.sin(t)]; return add(c, mul([p[0] * Math.cos(a), p[1], p[0] * Math.sin(a)], .43)); });
          m.path(hoop, .017, paint("#93693f", "#ff9d45", .95), true); for (let i = w; i < 22; i += 6) m.ball(hoop[i], .028, dot, 6);
        }
        for (const y of [.2, .44, .68]) m.path(ring([s * .36, y, 0], Math.sqrt(.185 - (y - .44) ** 2), Math.sqrt(.185 - (y - .44) ** 2), 20, "y"), .013, paint("#93693f", "#ff7a4a", .9), true);
      }
      m.rod([0, 2.6, 0], [0, 3.62, 0], .025, paint("#7d5b3c", "#8f7dff", 1));
      const star = Array.from({ length: 12 }, (_, i) => { const a = i * TAU / 12 + Math.PI / 2, r = i % 2 ? .125 : .22; return [r * Math.cos(a), 3.8 + r * Math.sin(a), 0]; }), st = paint("#d3b58d", "#b9b2ff", 1);
      star.forEach((p, i) => { const q = star[(i + 1) % 12]; m.tri([0, 3.8, .06], p, q, st); m.tri([0, 3.8, -.06], p, q, st); });
      return { tall: 4.02, yaw: 0 };
    },

    temple(m) {
      const plank = k => paint(["#b98253", "#a67146", "#c8935f", "#96643d"][k % 4], ["#a9582c", "#8c4522", "#c06c38", "#7a3a1c"][k % 4], .34), burnt = paint("#1f130d", "#170b07"), glow = paint("#3a2214", "#ffac58", 1);
      const N = 26, foot = ring([0, 0, 0], .52, .52, N, "y"), top = ring([0, 1.72, 0], .13, .13, N, "y"), scorch = ring([0, 1.5, 0], .18, .18, N, "y");
      m.loft([foot, scorch], (r, i) => i === 3 || i === 4 ? glow : plank(i * 3 + (i >> 1))); m.loft([scorch, top], burnt);
      top.forEach((p, i) => m.rod(p, [p[0] * 1.15, 1.8 + .13 * noise(i + 2), p[2] * 1.15], .026, burnt, 4, .012));
      for (let i = 0; i < 104; i++) {                       // the wall unwinds, leans and sinks, plank by plank
        const k = i / 103, a = .35 + k * 5.5, r = .66 * Math.exp(.21 * (a - .35)), h = .98 * Math.pow(1 - k, .9) + .2 + .05 * noise(i), lean = .26 * h + .05;
        const c = Math.cos(a), s = Math.sin(a), w = .031 * r + .012, b = [c * r, 0, s * r], t = [c * (r - lean), h, s * (r - lean)], g = [-s * w, 0, c * w];
        const o = [c * .02, 0, s * .02], A = [sub(b, g), add(b, g), add(t, g), sub(t, g)];
        m.quad(...A.map(p => add(p, o)), plank(i * 5 + (i >> 2))); m.quad(...A.map(p => sub(p, o)), paint("#7c5233", "#e08743", .75));
        m.rod(t, add(t, [0, .05 + .07 * noise(i * 3), 0]), .024, burnt, 4, .01);
      }
      m.plate([0, .03, 0], .5, .5, .03, glow, "y");
      for (let i = 0; i < 7; i++) { const a = 1 + i * .75, r = .5 * Math.exp(.2 * a); m.ball([Math.cos(a) * r, .05, Math.sin(a) * r], .05, glow, 6); }
      return { tall: 1.9, yaw: 4.05, x: .1 };
    },
  };

  const gc = document.createElement("canvas"), gl = gc.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return null;
  const VS = `attribute vec3 p,n,d,k;attribute float g;uniform vec4 at;uniform vec4 cam;uniform vec2 px;uniform float day,side,mx,beat;varying vec3 c;
    void main(){float cy=cos(cam.x),sy=sin(cam.x),cp=cos(cam.y),sp=sin(cam.y);
    vec3 q=p;q.x+=mx;q=vec3(q.x*cy+q.z*sy,q.y,q.z*cy-q.x*sy);vec3 m=vec3(n.x*cy+n.z*sy,n.y,n.z*cy-n.x*sy);
    vec3 v=vec3(q.x,q.y*cp-q.z*sp,q.z*cp+q.y*sp);vec3 w=vec3(m.x,m.y*cp-m.z*sp,m.z*cp+m.y*sp);if(w.z<0.)w=-w;
    float z=1.-v.z/cam.z;vec2 s=at.xy+vec2(v.x,-v.y)*at.z/z;
    gl_Position=vec4((s.x/px.x*2.-1.)*z,(1.-s.y/px.y*2.)*z,(-v.z/cam.z*.5)*z,z);
    float sun=.5+.62*max(0.,dot(w,normalize(vec3(-.5,.7,.5))));
    float lamp=.3+.75*max(0.,dot(w,normalize(vec3(side,.25,.55))));
    vec3 night=k*mix(lamp,1.15*beat,g);c=mix(night,d*sun,day);}`;
  const FS = "precision mediump float;varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}";
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error("playa3d:", gl.getProgramInfoLog(prog)); return null; }
  gl.useProgram(prog); gl.enable(gl.DEPTH_TEST);
  const U = Object.fromEntries(["at", "cam", "px", "day", "side", "mx", "beat"].map(k => [k, gl.getUniformLocation(prog, k)]));
  const models = {};
  for (const k in make) {
    const m = new Mesh(), about = make[k](m), buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.v), gl.STATIC_DRAW);
    models[k] = { ...about, buf, count: m.v.length / 13 };
  }
  let lost = false;
  gc.addEventListener("webglcontextlost", e => { e.preventDefault(); lost = true; });

  // Draws pieces [{k, x, foot, h}] standing on the plain; returns the canvas to copy from
  function render(pieces, W, H, dpr, hz, day, t, turn) {
    if (lost) return null;
    const w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (gc.width !== w || gc.height !== h) { gc.width = w; gc.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.px, W, H); gl.uniform1f(U.day, day);
    for (const { k, x, foot, h } of pieces) {
      const o = models[k];
      gl.clear(gl.DEPTH_BUFFER_BIT);                        // far to near, each on top of the last
      gl.bindBuffer(gl.ARRAY_BUFFER, o.buf);
      [["p", 3, 0], ["n", 3, 3], ["d", 3, 6], ["k", 3, 9], ["g", 1, 12]].forEach(([name, size, off]) => { const a = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, size, gl.FLOAT, false, 52, off * 4); });
      gl.uniform4f(U.at, x, hz + foot, h / o.tall, 0);
      gl.uniform4f(U.cam, o.yaw + .32 * Math.sin(t * .16 + x * .01) + turn, .15, Math.max(6, o.tall * 4), 0);
      gl.uniform1f(U.side, x < W / 2 ? .8 : -.8); gl.uniform1f(U.mx, o.x || 0); gl.uniform1f(U.beat, .93 + .07 * Math.sin(t * 1.1 + x));
      gl.drawArrays(gl.TRIANGLES, 0, o.count);
    }
    return gc;
  }
  return { render, triangles: Object.fromEntries(Object.entries(models).map(([k, o]) => [k, o.count / 3])) };
})();
