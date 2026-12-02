"use strict";
// The About page: real drawings from drawings.json paint themselves on small walls.
// What the wall recognized + what it missed or misread, counted by eye on 3 Dec 2026
// (the drawings are listed in festival-stats.md)
const HEARTS = 47 + 51, SMILES = 19 + 36, PENISES = 25 + 26;
const GW = 30, GH = 36, OFF = 31, CELL = 14;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

function stars() {
  const c = document.getElementById("stars"), w = c.width = innerWidth, h = c.height = 1000, x = c.getContext("2d");
  const colours = ["#ff4d4d", "#ffd23d", "#3dff9b", "#3dd6ff", "#9b3dff", "#ff3dcb", "#ffffff"];
  for (let i = 0; i < w * .42; i++) {
    const r = k => { const s = Math.sin(i * k + 1) * 43758.5453; return s - Math.floor(s); }, y = r(78.2) * h;
    x.globalAlpha = (.25 + .6 * r(5.3)) * (1 - y / h); x.fillStyle = colours[i % 7];
    x.fillRect(r(12.9) * w, y, 1 + r(39.4) * 1.6, 1 + r(39.4) * 1.6);
  }
}

// One square of the wall: a piece of LED strip with three lights on it
function stamps(palette) {
  const one = hex => {
    const s = Object.assign(document.createElement("canvas"), { width: CELL, height: CELL }), c = s.getContext("2d");
    c.fillStyle = "#0b0708"; c.fillRect(0, 0, CELL, CELL);
    if (hex) { c.globalAlpha = .28; c.fillStyle = hex; c.fillRect(0, 0, CELL, CELL); c.globalAlpha = 1; c.fillRect(0, CELL * .28, CELL, CELL * .44); }
    else { c.fillStyle = "#3d2a26"; c.fillRect(0, CELL * .42, CELL, CELL * .16); }
    c.fillStyle = hex ? "rgba(255,255,255,.72)" : "#6a4f46";
    for (const x of [1, 3, 5]) { c.beginPath(); c.arc(x * CELL / 6, CELL / 2, CELL * (hex ? .11 : .06), 0, 7); c.fill(); }
    return s;
  };
  const all = palette.map(one); all[OFF] = one(null);
  return all;
}

function play(canvas, site, art) {
  const list = canvas.dataset.n.split(",").map(n => site.drawings.find(d => d.n === +n)), c = canvas.getContext("2d");
  const scan = "scan" in canvas.dataset, led = (i, v) => c.drawImage(art[v], i % GW * CELL, (i / GW | 0) * CELL);
  canvas.width = GW * CELL; canvas.height = GH * CELL;
  let k = 0, ev, at, t0, grid, seen = false;
  const begin = now => {
    const b = atob(list[k].e);
    ev = Array.from({ length: b.length / 2 }, (_, i) => b.charCodeAt(2 * i) | b.charCodeAt(2 * i + 1) << 8);
    grid = new Uint8Array(GW * GH).fill(OFF); at = 0; t0 = now;
    for (let i = 0; i < grid.length; i++) led(i, OFF);
  };
  const upto = n => { for (; at < n; at++) { const v = ev[at], i = (v >> 5 & 63) * GW + (v & 31); grid[i] = v >> 11; led(i, grid[i]); } };
  begin(0); upto(ev.length);
  if (calm) return;                                         // reduced motion: the finished picture stays
  new IntersectionObserver(e => { const now = e[0].isIntersecting; if (now && !seen) requestAnimationFrame(t => { begin(t); requestAnimationFrame(frame); }); seen = now; }).observe(canvas);
  function frame(now) {
    if (!seen) return;
    const paint = Math.max(1500, Math.min(4200, ev.length * 9)), hold = scan ? 3600 : 2600, t = now - t0;
    upto(Math.min(ev.length, Math.ceil(ev.length * t / paint)));
    if (scan && t > paint) {                                // the beam: down the drawing and back up
      const p = (t - paint) / 2400, row = p < 1 ? Math.round((1 - Math.abs(2 * p - 1)) * (GH - 1)) : -1;
      for (let i = 0; i < grid.length; i++) led(i, grid[i]);
      if (row >= 0) { c.fillStyle = "rgba(216,244,255,.85)"; c.fillRect(0, row * CELL, canvas.width, CELL); c.fillStyle = "rgba(90,170,210,.25)"; c.fillRect(0, (row - 2) * CELL, canvas.width, CELL * 5); }
    }
    if (t > paint + hold) { k = (k + 1) % list.length; begin(now); }
    requestAnimationFrame(frame);
  }
}

const title = () => document.title = LANG === "he" ? "על היקארי-E, מידברן 2026" : "About Hikari-E, Midburn 2026";
addEventListener("lang", title); title();
let home = null;                                            // the timeline page, when it opened us on top of itself
try { if (parent !== self && parent.closeAbout) home = parent; } catch (e) { /* not ours */ }
if (home) {
  document.addEventListener("click", e => { if (e.target.closest('a[href="./"]')) { e.preventDefault(); home.closeAbout(); } });
  addEventListener("keydown", e => { if (e.key === "Escape") home.closeAbout(); });
  addEventListener("lang", () => home.setLang(LANG));
}
stars();
fetch("drawings.json").then(r => r.json()).then(site => {
  const art = stamps(site.palette), s = site.stats, n = v => v.toLocaleString("en-US");
  document.querySelectorAll("canvas[data-n]").forEach(c => play(c, site, art));
  for (const [v, label] of [[n(s.drawings), "drawings on this site"], [n(s.scans), "presses of SCAN"], [n(s.squares), "squares of light, at least"], [s.recognized, "drawings the wall recognized"],
    [HEARTS, "hearts"], [SMILES, "smiling faces"], [PENISES, "penises"],
    [s.never.length, "shapes the wall knew but never recognized, like Pikachu and the watermelon"], [s.busiest[1], "drawings in the busiest hour, Wednesday from 02:00"]]) {
    const d = document.createElement("div");
    const dt = Object.assign(document.createElement("dt"), { textContent: t(label) });
    dt.dataset.t = label;
    d.append(dt, Object.assign(document.createElement("dd"), { textContent: v }));
    document.getElementById("facts").append(d);
  }
});
