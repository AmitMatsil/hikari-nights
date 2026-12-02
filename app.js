"use strict";
// The festival timeline: scrolling moves through drawings.json, the pinned wall
// paints whichever drawing you stop on, and every drawing passed leaves a star.
const GW = 30, GH = 36, OFF = 31, STEP = 90, TITLE = 700;
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const $ = id => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const DAYS_HE = ["שני", "שלישי", "רביעי", "חמישי", "שישי"], LETTERS = "בגדהו";
const nightName = k => LANG === "he" ? "הלילה של " + DAYS_HE[k] : DAYS[k] + " night";
const shortDay = k => LANG === "he" ? LETTERS[k] + "׳" : DAYS[k].slice(0, 3);
const shape = s => LANG === "he" && site.he[s] || s;
const num = n => n.toLocaleString("en-US");

let site, items = [], total = 0, cur = -1, shown = null, entered = false;
let anim = null, settle = 0, playing = false, playTimer = 0, sound = null, travel = 0;

// ---- data ------------------------------------------------------------- //
function prepare() {
  const first = site.drawings[0].t;
  const day0 = Math.floor((first + 7200 - 21600) / 86400);
  site.drawings.forEach((d, i) => d.i = i);                 // its place in the list: numbers (d.n) have gaps
  for (const d of site.drawings) {
    const b = atob(d.e);
    d.ev = new Uint16Array(b.length / 2);
    for (let i = 0; i < d.ev.length; i++) d.ev[i] = b.charCodeAt(2 * i) | b.charCodeAt(2 * i + 1) << 8;
    delete d.e;
    const local = new Date((d.t + 7200) * 1000);          // Israel time, UTC+2 in November
    d.hour = local.getUTCHours() + local.getUTCMinutes() / 60;
    d.clock = local.toISOString().slice(11, 16);
    // a night runs 06:00-06:00; the last few on Saturday morning belong to Friday's
    d.night = Math.min(4, Math.floor((d.t + 7200 - 21600) / 86400) - day0);
    d.grid = new Uint8Array(GW * GH).fill(OFF);
    for (const v of d.ev) d.grid[(v >> 5 & 63) * GW + (v & 31)] = v >> 11;
    const n = {};
    for (const c of d.grid) if (c !== OFF) n[c] = (n[c] || 0) + 1;
    d.main = +Object.keys(n).sort((a, b) => n[b] - n[a])[0];
    // the star's place: scattered, but the same on every visit
    const r = k => { const s = Math.sin(d.n * k) * 43758.5453; return s - Math.floor(s); };
    d.star = { x: r(12.9898), y: Math.pow(r(78.233), 1.15) * .86, s: .8 + r(39.425) * 1.5, p: r(4.1) * 6.28 };
  }
  let night = -1, y = 0;
  for (const d of site.drawings) {
    if (d.night !== night) {
      night = d.night;
      items.push({ night, y, h: TITLE, title: DAYS[night].slice(0, 3), hour: d.hour, t: d.t, passed: d.i });
      y += TITLE;
    }
    items.push({ night, y, h: STEP, d, hour: d.hour, t: d.t, passed: d.i + 1 });
    y += STEP;
  }
  total = y;
}

// ---- the wall ---------------------------------------------------------- //
const wall = $("wall"), wctx = wall.getContext("2d"), gctx = $("glow").getContext("2d");
let cell = 10, pal = [];
const view = new Uint8Array(GW * GH).fill(255), glow = gctx.createImageData(GW, GH);

function sizeWall() {
  const dpr = Math.min(devicePixelRatio || 1, 2.5);
  cell = Math.max(6, Math.round($("wallbox").clientWidth * dpr / GW));
  wall.width = cell * GW; wall.height = cell * GH;
  stamps = makeStamps(cell);
  const old = view.slice(); view.fill(255);
  paint(old.map(c => c === 255 ? OFF : c));
}

// One square of the real wall: a bit of horizontal LED strip with three lights
// on it, and the dark gap to the next strip. Drawn once per colour, then stamped.
let stamps = [];
function makeStamps(cell) {
  const one = rgb => {
    const s = Object.assign(document.createElement("canvas"), { width: cell, height: cell }), c = s.getContext("2d"), m = cell / 2;
    c.fillStyle = "#0b0708"; c.fillRect(0, 0, cell, cell);
    if (rgb) {
      const g = c.createLinearGradient(0, 0, 0, cell), k = a => `rgba(${rgb},${a})`;
      for (const [p, a] of [[0, .16], [.22, .42], [.32, 1], [.68, 1], [.78, .42], [1, .16]]) g.addColorStop(p, k(a));
      c.fillStyle = g; c.fillRect(0, 0, cell, cell);
    } else { c.fillStyle = "#3d2a26"; c.fillRect(0, m - cell * .09, cell, cell * .18); }
    for (const x of [1, 3, 5]) {
      c.fillStyle = rgb ? `rgb(${rgb.map(v => Math.round(v + (255 - v) * .72))})` : "#6a4f46";
      c.beginPath(); c.arc(x * cell / 6, m, cell * (rgb ? .115 : .06), 0, 7); c.fill();
    }
    return s;
  };
  const all = pal.map(p => one(p.rgb));
  all[OFF] = one(null); all[OFF + 1] = one([255, 255, 255]);
  return all;
}

function led(i, c, head) {
  wctx.drawImage(stamps[head ? OFF + 1 : c], i % GW * cell, (i / GW | 0) * cell);
  const rgb = c === OFF ? [10, 10, 18] : pal[c].rgb, o = i * 4;
  glow.data[o] = rgb[0]; glow.data[o + 1] = rgb[1]; glow.data[o + 2] = rgb[2]; glow.data[o + 3] = c === OFF ? 60 : 255;
}

function paint(grid) {
  for (let i = 0; i < grid.length; i++) if (view[i] !== grid[i]) { view[i] = grid[i]; led(i, grid[i]); }
  gctx.putImageData(glow, 0, 0);
}

// these read badly at 3 squares wide once they're this big
const WIDE = { M: ["10001", "11011", "10101", "10001", "10001"], W: ["10001", "10001", "10101", "11011", "10001"],
  N: ["1001", "1101", "1011", "1001", "1001"], O: ["111", "101", "101", "101", "111"] };

// ... and the day's letter, when the page is in Hebrew
const HEBREW = { ב: ["11110", "00010", "00010", "00010", "11111"], ג: ["0110", "0010", "0010", "0110", "1001"], ד: ["11111", "00010", "00010", "00010", "00010"],
  ה: ["11111", "00001", "10001", "10001", "10001"], ו: ["11", "01", "01", "01", "01"] };
function letter(k) {
  const g = new Uint8Array(GW * GH).fill(OFF), rows = HEBREW[LETTERS[k]], z = 4, x0 = (GW - rows[0].length * z) >> 1;
  rows.forEach((row, y) => [...row].forEach((bit, x) => { if (bit === "1") for (let i = 0; i < z * z; i++) g[(8 + y * z + (i / z | 0)) * GW + x0 + x * z + i % z] = y % site.palette.length; }));
  return g;
}

function word(text) {                                      // in the wall's own 3x5 font, twice the size
  const g = new Uint8Array(GW * GH).fill(OFF), w = [...text.toUpperCase()].map(c => WIDE[c] || site.font[c]);
  let x = (GW - 2 * (w.reduce((a, r) => a + r[0].length + 1, 0) - 1)) >> 1;
  w.forEach((rows, k) => {
    rows.forEach((row, ry) => [...row].forEach((bit, rx) => {
      if (bit === "1") for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) g[(13 + 2 * ry + b) * GW + x + 2 * rx + a] = k % site.palette.length;
    }));
    x += 2 * (rows[0].length + 1);
  });
  return g;
}

const replayMs = d => Math.max(500, Math.min(playing ? 1700 : 3200, d.ev.length * 9));

function replay(d) {
  const g = new Uint8Array(GW * GH).fill(OFF);
  view.fill(255); paint(g);
  anim = { d, g, done: 0, t0: performance.now(), ms: replayMs(d), head: -1 };
}

function stepReplay(now) {
  if (!anim) return;
  const { d, g } = anim, n = d.ev.length, upto = Math.min(n, Math.ceil(n * (now - anim.t0) / anim.ms));
  for (; anim.done < upto; anim.done++) { const v = d.ev[anim.done]; g[(v >> 5 & 63) * GW + (v & 31)] = v >> 11; }
  if (anim.head >= 0) view[anim.head] = 255;
  paint(g);
  if (anim.done >= n) {
    anim = null;
    if (sound) sound.swell(d.main);
    return;
  }
  if (anim.done) { const v = d.ev[anim.done - 1]; anim.head = (v >> 5 & 63) * GW + (v & 31); led(anim.head, g[anim.head], true); }
}

// ---- moving through time ------------------------------------------------ //
function at(y) {
  let a = 0, b = items.length - 1;
  while (a < b) { const m = (a + b + 1) >> 1; if (items[m].y <= y) a = m; else b = m - 1; }
  return a;
}

function show(i) {
  if (i === cur) return;
  cur = i;
  const it = items[i], d = it.d;
  anim = null;
  $("download").disabled = !d;
  paint(d ? d.grid : LANG === "he" ? letter(it.night) : word(it.title));
  [...$("nights").children].slice(0, 5).forEach((b, k) => b.setAttribute("aria-current", k === it.night));
  caption(it);
  clearTimeout(settle);
  settle = setTimeout(settled, playing ? 0 : 170);         // flinging shows finished pictures only
}

function caption(it) {
  const d = it.d, he = LANG === "he";
  if (d) {
    $("when").textContent = `${nightName(d.night)} · ${d.clock} · #${d.n}`;
    if (d.s) $("saw").replaceChildren(t("the wall saw: "), Object.assign(document.createElement("b"), { textContent: shape(d.s) }));
    else $("saw").textContent = t("the wall had no idea");
    $("path").textContent = t(["path rebuilt from the finished picture", "drawn in the real order", "path partly rebuilt"][d.r]);
    wall.setAttribute("aria-label", `${he ? "ציור" : "Drawing"} ${d.n}: ${d.s ? shape(d.s) : t("not recognized")}`);
  } else {
    const of = site.drawings.filter(x => x.night === it.night), hours = {};
    for (const x of of) { const h = x.clock.slice(0, 2); hours[h] = (hours[h] || 0) + 1; }
    const top = Object.keys(hours).sort((a, b) => hours[b] - hours[a])[0];
    $("when").textContent = nightName(it.night);
    $("saw").textContent = `${num(of.length)} ${t("drawings")}`;
    $("path").textContent = he ? `הכי עמוס מ-${top}:00, עם ${hours[top]} ציורים` : `busiest from ${top}:00, with ${hours[top]}`;
    wall.setAttribute("aria-label", nightName(it.night));
  }
  scrub.setAttribute("aria-valuetext", $("when").textContent);
}

// Everything this file wrote itself, again in the other language
function relabel() {
  [...$("nights").children].slice(0, 5).forEach((b, k) => { b.textContent = shortDay(k); b.setAttribute("aria-label", nightName(k)); });
  document.querySelectorAll("#finder [data-night]").forEach(b => b.textContent = shortDay(+b.dataset.night));
  $("play").textContent = t(playing ? "Pause" : "Play");
  $("end").replaceChildren(); buildEnd();
  if ($("finder").open) fillFinder(finderNight);
  document.title = LANG === "he" ? "היקארי: חמישה לילות של ציורים" : "Hikari: five nights of drawings";
  if (cur < 0) return;
  caption(items[cur]);
  if (!items[cur].d) paint(LANG === "he" ? letter(items[cur].night) : word(items[cur].title));
}

function settled() {
  const it = items[cur];
  if (!entered || !it) return;
  if (it.d) history.replaceState(null, "", "#" + it.d.n);
  else if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  if (it.d && !calm.matches) replay(it.d);
}

let lastY = 0;
function onScroll() {
  const y = scrollY;
  travel = Math.min(1, travel + Math.abs(y - lastY) / 2500);
  lastY = y;
  show(at(Math.max(0, Math.min(total - 1, y))));
  document.documentElement.classList.toggle("ended", y > total - 40);
  for (const id of ["stage", "ground", "playa"]) $(id).classList.toggle("away", y > total - 40);
}

// a place in time as one number: item 12, halfway through = 12.5
const placeAt = y => { const i = at(y), it = items[i]; return i + Math.min(.999, Math.max(0, y - it.y) / it.h); };
const yFor = f => { const i = Math.max(0, Math.min(items.length - 1, Math.floor(f))); return items[i].y + Math.min(.999, Math.max(0, f - i)) * items[i].h; };

const go = i => scrollTo(0, yFor(Math.max(0, Math.min(items.length - 1, i)) + .5));
const goTo = n => { const i = items.findIndex(it => it.d && it.d.n === n); if (i >= 0) go(i); return i >= 0; };

// ---- the timeline below the wall ------------------------------------------ //
// Both parts only ever move scrollY, so they can't disagree with the page.
const THUMB = 44, strip = $("strip"), tctx = strip.getContext("2d"), scrub = $("scrub");
let atlas = null, stripW = 0, drag = null, glide = 0, brushed = 0;

function brush(drawings) {                                // the hand moved the timeline: a chime per drawing or so
  if (!drawings || !sound || muted) return;
  brushed += drawings;
  if (Math.abs(brushed) >= 1) { sound.chime(brushed); brushed = 0; }
}

function buildTimeline() {
  atlas = Object.assign(document.createElement("canvas"), { width: GW * 40, height: GH * Math.ceil(site.drawings.length / 40) });
  const x = atlas.getContext("2d"), im = x.createImageData(GW, GH);
  site.drawings.forEach((d, k) => {
    d.grid.forEach((v, i) => im.data.set(v === OFF ? [7, 7, 14, 255] : [...pal[v].rgb, 255], i * 4));
    x.putImageData(im, k % 40 * GW, (k / 40 | 0) * GH);
  });
  scrub.max = items.length - 1;
  scrub.oninput = () => { setPlay(false); glide = 0; brush(+scrub.value - cur); go(+scrub.value); };
  strip.onpointerdown = e => {
    if (e.button) return;
    setPlay(false); glide = 0;
    strip.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, x0: e.clientX, f: placeAt(scrollY), t: e.timeStamp, v: 0 };
  };
  strip.onpointermove = e => {
    if (!drag) return;
    const step = (drag.x - e.clientX) / THUMB, dt = Math.max(1, e.timeStamp - drag.t);
    drag.v = .6 * drag.v + .4 * step / dt * 16;
    drag.f = Math.max(0, Math.min(items.length - .01, drag.f + step));
    brush(step);
    drag.x = e.clientX; drag.t = e.timeStamp;
    scrollTo(0, yFor(drag.f));
  };
  strip.onpointerup = e => {
    if (!drag) return;
    if (Math.abs(e.clientX - drag.x0) < 5) go(Math.floor(placeAt(scrollY) + (e.clientX - strip.getBoundingClientRect().left - stripW / 2) / THUMB));
    else if (e.timeStamp - drag.t < 60 && !calm.matches) glide = Math.max(-.8, Math.min(.8, drag.v));   // a hard flick: about 16 drawings
    drag = null;
  };
  strip.onpointercancel = () => drag = null;
  strip.addEventListener("wheel", e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;      // up and down still scrolls the page
    e.preventDefault(); glide = 0;
    brush(e.deltaX / THUMB);
    scrollTo(0, yFor(Math.max(0, Math.min(items.length - .01, placeAt(scrollY) + e.deltaX / THUMB))));
  }, { passive: false });
}

function sizeTimeline() {
  const dpr = Math.min(devicePixelRatio || 1, 2), bars = $("bars"), b = bars.getContext("2d");
  stripW = strip.clientWidth;
  strip.width = stripW * dpr; strip.height = 68 * dpr;
  tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // the whole festival: the sky of each moment, and a line per drawing in its main colour
  const w = bars.width = bars.clientWidth * dpr, h = bars.height = 28 * dpr, px = w / items.length;
  items.forEach((it, i) => {
    b.fillStyle = `rgb(${skyAt(it.hour)[1].map(v => Math.round(v * .75))})`;
    b.fillRect(i * px, 0, px + 1, h);
  });
  items.forEach((it, i) => {
    if (!it.d) { b.fillStyle = "#fff"; b.fillRect(i * px, 0, Math.max(2, px), h); return; }
    const size = Math.min(1, .12 + Math.sqrt(it.d.grid.reduce((n, c) => n + (c !== OFF), 0) / 500) * .8);
    b.fillStyle = pal[it.d.main].hex;
    b.fillRect(i * px, h * (1 - size), Math.max(1, px), h * size);
  });
}

function drawTimeline(frames) {                             // frames: time since the last one, in 60ths of a second
  if (glide) {
    const f = placeAt(scrollY) + glide * frames;
    glide *= Math.pow(.95, frames);
    if (Math.abs(glide) < .015 || f < 0 || f >= items.length) glide = 0;
    else { brush(glide * frames); scrollTo(0, yFor(f)); }
  }
  if (!stripW || scrollY > total - 40) return;
  const f = placeAt(Math.max(0, scrollY)), c = tctx, mid = stripW / 2, reach = Math.ceil(mid / THUMB) + 1;
  if (document.activeElement !== scrub || +scrub.value !== cur) scrub.value = cur;
  c.clearRect(0, 0, stripW, 68);
  c.imageSmoothingEnabled = false;
  c.textAlign = "center"; c.font = "600 11px ui-monospace, Menlo, monospace";
  for (let i = Math.max(0, Math.floor(f) - reach); i <= Math.min(items.length - 1, Math.floor(f) + reach); i++) {
    const it = items[i], x = mid + (i + .5 - f) * THUMB, on = i === cur;
    c.globalAlpha = on ? 1 : Math.max(.12, .85 - Math.abs(x - mid) / mid * .7);
    if (it.d) {
      const k = it.d.i, w = on ? 42 : 36, h = w * 1.2;
      c.drawImage(atlas, k % 40 * GW, (k / 40 | 0) * GH, GW, GH, x - w / 2, 26 - h / 2, w, h);
      if (on) { c.strokeStyle = "#fff"; c.lineWidth = 2; c.strokeRect(x - w / 2, 26 - h / 2, w, h); }
      const before = items[i - 1];
      if (!before.d || before.d.clock.slice(0, 2) !== it.d.clock.slice(0, 2)) { c.fillStyle = "#fff"; c.fillText(it.d.clock, x, 65); }
    } else { c.fillStyle = "#fff"; c.fillText(LANG === "he" ? shortDay(it.night) : it.title.toUpperCase(), x, 30); }
  }
  c.globalAlpha = 1;
}

function setPlay(on) {
  playing = on;
  clearTimeout(playTimer);
  $("play").textContent = t(on ? "Pause" : "Play");
  $("play").setAttribute("aria-pressed", on);
  if (on) playNext(400);
}
function playNext(wait) {
  playTimer = setTimeout(() => {
    if (!playing) return;
    if (cur >= items.length - 1) { setPlay(false); $("end").scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" }); return; }
    go(cur + 1);
    const it = items[cur + 1];
    playNext(it && it.d ? (calm.matches ? 0 : replayMs(it.d)) + 750 : 2200);
  }, wait);
}

// ---- the sky: Israel in early November ---------------------------------- //
const SKY = [[0, "04051a", "160c36"], [4.8, "04051a", "160c36"], [5.7, "1a1a4a", "a8506f"], [6.5, "3a5a92", "e0a070"], [8.5, "2e6299", "7fadc6"],
  [15.3, "2e6299", "86aec2"], [16.6, "383f80", "e5843f"], [17.4, "17133d", "77325f"], [18.6, "04051a", "160c36"], [24, "04051a", "160c36"]];
const hex = s => [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16));
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const light = h => h < 5 || h > 18.2 ? 0 : h < 7.5 ? (h - 5) / 2.5 : h > 15.8 ? (18.2 - h) / 2.4 : 1;
const sky = $("sky"), sctx = sky.getContext("2d");
let hz = 400, hzHome = 400;                                // where the desert meets the sky, now and in the story
const starY = d => d.star.y * hz * 1.12;

// The sand in front of the wall: bumps and footprints-sized dents, lit from the wall
let sandShape = "";
function makeSand() {
  const dpr = Math.min(devicePixelRatio || 1, 2), w = $("ground").clientWidth, h = $("ground").clientHeight, r = $("wallbox").getBoundingClientRect();
  const shape = [w, Math.round(h / 60), Math.round(playa.hz / 8)].join();
  if (shape === sandShape) return;                         // still fits: a phone's address bar, say
  sandShape = shape;
  const k = Math.min(dpr, 2200 / w), foot = r.bottom + r.width * .13 - playa.hz;
  for (const [id, lit] of [["sand", false], ["sand2", true]]) drawSand($(id), Math.round(w * k), Math.round(h * k), foot * k, lit);
}

function drawSand(canvas, W, H, foot, lit) {
  const c = canvas.getContext("2d"), art = SAND && SAND(W, H, foot, lit);
  if (art) { canvas.width = W; canvas.height = H; c.drawImage(art, 0, 0); return; }
  const im = sandImage(W / H);                             // no WebGL: plain bumpy sand
  canvas.width = im.width; canvas.height = im.height; c.putImageData(im, 0, 0);
}

function sandImage(shape) {                                // shape: width / height of the ground it fills
  const H = 420, W = Math.round(Math.min(1200, Math.max(420, H * shape * .9))), im = new ImageData(W, H);
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
    return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
  };
  const height = (x, y) => noise(x, y) + .55 * noise(x * 2.3 + 9, y * 2.3) + .3 * noise(x * 5.1, y * 5.1 + 4);
  for (let y = 0; y < H; y++) {
    const z = 11 / (y / H + .17);                          // far rows are squeezed, near ones wide
    for (let x = 0; x < W; x++) {
      const u = (x / W - .5) * z * 1.5 * shape + 60, slope = height(u, z * 2.2) - height(u, z * 2.2 - .13);
      const b = Math.max(.12, Math.min(1.25, .76 + slope * 1.35)), o = (y * W + x) * 4;
      im.data[o] = 218 * b; im.data[o + 1] = 187 * b; im.data[o + 2] = 163 * b; im.data[o + 3] = 255;
    }
  }
  return im;
}

// Where everything stands, for a wall at (cx, top) that is ww x wh. With room at the
// sides the pieces stand on the plain; on a phone they line up on the skyline above.
function playaAt(W, cx, top, ww, wh) {
  const side = cx - ww * .68, wide = side > 125, put = (k, x, foot, h) => ({ k, x, foot, h });
  if (wide) return { hz: top + wh * .3, wide, zin: { x: W - side * .42, h: Math.min(104, side * .36) }, pieces: [
    put("temple", side * .74, wh * .06, Math.min(wh * .25, side * .36)), put("effigy", side * .36, wh * .2, Math.min(wh * .68, side * 1.4)), put("rabbit", W - side * .8, wh * .24, Math.min(wh * .33, side * .5)),
    put("ship", W - side * .4, wh * .5, Math.min(wh * .42, side * .5)), put("cat", side * .46, wh * .6, Math.min(wh * .32, side * .42))] };
  const u = Math.max(.5, Math.min(W / 375, ww / 225, (top - ww * .085 - (W > 1000 ? 12 : 60)) / 84));
  return { hz: top - ww * .085, wide, zin: { x: W * .74, h: 60 * Math.max(1, Math.min(1.5, W / 420)) }, pieces: [
    put("temple", W * .72, 2, 34 * u), put("effigy", W * .33, 3, 82 * u), put("rabbit", W * .52, 3, 46 * u),
    put("ship", W * .89, 5, 42 * u), put("cat", W * .13, 5, 38 * u)] };
}

let playa = null;
const pcanvas = $("playa"), pctx = pcanvas.getContext("2d");
function placeLand() {                                     // the wall stands on the sand at every screen size
  const r = $("wallbox").getBoundingClientRect(), css = document.documentElement.style, dpr = Math.min(devicePixelRatio || 1, 2);
  playa = playaAt(innerWidth, r.left + r.width / 2, r.top, r.width, r.height);
  hzHome = playa.hz;
  css.setProperty("--base", hzHome + "px");
  css.setProperty("--foot", r.bottom + r.width * .1 - hzHome + "px");
  pcanvas.width = skyW * dpr; pcanvas.height = skyH * dpr;
  pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function drawPieces(c, W, H, dpr, pieces, hz, day, t, turn) {
  for (const { k, x, foot, h } of pieces) {
    const p = PLAYA[k], w = h * p.w / p.h, y = hz + foot, beat = .85 + .15 * Math.sin(t * .8 + x);
    if (day < .98) {                                       // its light on the sand and in the dust
      c.save(); c.translate(x, y); c.scale(1, .22);
      let g = c.createRadialGradient(0, 0, 0, 0, 0, w * .95);
      g.addColorStop(0, `rgba(${p.glow},${.5 * beat * (1 - day)})`); g.addColorStop(1, `rgba(${p.glow},0)`);
      c.fillStyle = g; c.fillRect(-w, -w, 2 * w, 2 * w); c.restore();
      const r = Math.max(w, h) * .72;
      g = c.createRadialGradient(x, y - h * .5, 0, x, y - h * .5, r);
      g.addColorStop(0, `rgba(${p.glow},${.2 * beat * (1 - day)})`); g.addColorStop(1, `rgba(${p.glow},0)`);
      c.fillStyle = g; c.fillRect(x - r, y - h * .5 - r, 2 * r, 2 * r);
    } else { c.fillStyle = "rgba(60,38,24,.25)"; c.beginPath(); c.ellipse(x, y, w * .52, h * .045, 0, 0, 7); c.fill(); }
    if (PLAYA3D) continue;
    const draw = (img, alpha) => { c.globalAlpha = alpha; c.drawImage(img, x - w / 2, y - h, w, h * (p.h + 8) / p.h * .985); c.globalAlpha = 1; };
    draw(day > .5 ? p.day : p.night, 1);
    const other = day > .5 ? 1 - day : day;                // dawn and dusk: a bit of both
    if (other > .02) draw(day > .5 ? p.night : p.day, other);
  }
  const art = PLAYA3D && PLAYA3D.render(pieces, W, H, dpr, hz, day, t, turn);
  if (art) c.drawImage(art, 0, 0, W, H);
}

// The 3D pieces lean toward the pointer and turn a little as time goes by
let pointer = 0, lean = 0;
addEventListener("pointermove", e => { if (e.pointerType === "mouse") pointer = e.clientX / innerWidth - .5; }, { passive: true });

function groundLight(grid) {
  let n = 0; const s = [0, 0, 0];
  for (const c of grid) if (c < OFF) { n++; pal[c].rgb.forEach((v, k) => s[k] += v); }
  const p = Math.min(1.1, .5 + Math.sqrt(n / 500));        // more squares lit, more light on the ground
  return `rgb(${s.map(v => Math.round(Math.min(255, ((n ? v / n : 90) * .55 + 120) * p)))})`;
}

function lightSand() {
  $("tint").style.backgroundColor = groundLight(view);
  $("dark").style.opacity = (.9 - day * .62).toFixed(2);
  $("lit").style.opacity = (1 - day * .75).toFixed(2);
}

// Har Tzin, its outline traced from a photo taken at the festival: x from its middle
// and y up from its foot, both in mountain heights. Its cap is cliff down to .73.
const ZIN = [[-3.7, .1], [-2.76, .21], [-1.98, .31], [-1.65, .45], [-1.26, .67], [-1.19, .84], [-1.07, .92], [-.98, .995], [-.4, 1], [.3, .99], [.99, 1], [1.1, .93],
  [1.34, .78], [1.39, .72], [1.57, .56], [1.79, .41], [2.04, .26], [2.46, .18], [3.18, .08], [4.18, 0]];
function drawZin(c, hz, day, z) {
  const X = x => z.x + x * z.h, Y = y => hz - y * z.h, tone = (n, d) => `rgb(${mix(n, d, day).map(Math.round)})`;
  const g = c.createLinearGradient(0, Y(1), 0, Y(0));
  g.addColorStop(0, tone([44, 44, 72], [226, 190, 140])); g.addColorStop(.27, tone([38, 38, 64], [198, 160, 118]));
  g.addColorStop(.3, tone([33, 34, 59], [216, 208, 194])); g.addColorStop(1, tone([17, 18, 36], [186, 166, 148]));
  c.save();
  c.beginPath(); c.moveTo(X(-5.5), hz); for (const [x, y] of ZIN) c.lineTo(X(x), Y(y)); c.closePath();
  c.fillStyle = g; c.fill(); c.clip();
  const sunny = c.createLinearGradient(X(-1.3), 0, X(1.5), 0);                              // the left of the cap catches the light
  sunny.addColorStop(0, `rgba(255,226,170,${.5 * day})`); sunny.addColorStop(.3, `rgba(255,226,170,${.12 * day})`); sunny.addColorStop(.6, "rgba(60,50,60,0)"); sunny.addColorStop(1, `rgba(60,50,60,${.24 * day})`);
  c.fillStyle = sunny; c.fillRect(X(-5.5), Y(1), 10 * z.h, z.h);
  c.strokeStyle = tone([22, 23, 43], [138, 112, 88]); c.lineWidth = Math.max(.7, z.h / 110);
  c.beginPath();
  for (const y of [.95, .9, .86, .81, .77, .73]) for (let x = -1.4; x <= 1.45; x += .05) { const q = Y(y + .007 * Math.sin(x * 19 + y * 90)); x > -1.4 ? c.lineTo(X(x), q) : c.moveTo(X(x), q); }
  c.stroke(); c.globalAlpha = .55; c.beginPath();
  for (let i = 0; i < 40; i++) {                                                             // gullies, fanning out down the slope
    const x = -1.25 + i * .066, n = Math.sin(i * 12.9) * .5 + .5;
    c.moveTo(X(x), Y(.71 - .05 * n)); c.quadraticCurveTo(X(x * 1.1 + .02 * n), Y(.5), X(x * (1.3 + .2 * n)), Y(.3 - .12 * n));
  }
  for (const y of [.26, .22]) { c.moveTo(X(-2.4), Y(y - .03)); for (let x = -2.4; x < 2.4; x += .1) c.lineTo(X(x), Y(y + .012 * Math.sin(x * 9 + y * 50))); }
  c.stroke(); c.restore();
}

// The cliffs around it
const CAMPS = [[.02, "#59c8ff", 3], [.07, "#ffd36b", 2], [.2, "#ffb84d", 3], [.27, "#ff7a3d", 2], [.43, "#49e0d0", 2], [.47, "#ffd36b", 2],
  [.58, "#ff4d6a", 2], [.62, "#ffd98a", 3], [.67, "#ffb84d", 2], [.79, "#ffe0a0", 2], [.95, "#ff5fd0", 3], [.985, "#4dff9b", 2]];
function drawLand(c, w, H, hz, day, { wide, zin }, k = 1) {
  const tone = (n, d, k = 1) => `rgb(${mix(n, d, day).map(v => Math.round(v * k))})`, up = wide ? 1 : .62 * k;
  const ridge = (pts, fill) => { c.fillStyle = fill; c.beginPath(); c.moveTo(0, H); for (const [x, y] of pts) c.lineTo(x * w, hz - y * up); c.lineTo(w, H); c.fill(); };
  c.globalAlpha = 1;
  ridge([[0, 88], [.07, 84], [.18, 70], [.3, 66], [.44, 44], [.6, 34], [.7, 30], [.83, 24], [1, 20]], tone([12, 13, 28], [171, 150, 138]));
  const cliff = [[0, 68], [.06, 60], [.14, 56], [.22, 41], [.29, 38], [.38, 22], [.5, 12], [.66, 9], [.8, 7], [1, 6]];
  ridge(cliff, tone([9, 10, 22], [186, 156, 130]));
  c.save(); c.beginPath(); c.moveTo(0, hz); for (const [x, y] of cliff) c.lineTo(x * w, hz - y * up); c.lineTo(w, hz); c.clip();
  c.strokeStyle = tone([17, 18, 36], [147, 117, 95]); c.lineWidth = 1.2; c.beginPath();      // its strata
  for (let i = 0; i < 9; i++) for (let x = 0; x <= w; x += 16) {
    const y = hz - (i * 7 + 4 + (1 - x / w) * 10 + 2.5 * Math.sin(x / 47 + i * 2) + 1.5 * Math.sin(x / 13 + i)) * up;
    x ? c.lineTo(x, y) : c.moveTo(x, y);
  }
  c.stroke(); c.restore();
  drawZin(c, hz, day, zin);
  c.fillStyle = tone([7, 7, 15], [176, 146, 120]); c.fillRect(0, hz, w, H - hz);
  c.globalAlpha = 1 - day * .9;
  for (const [x, col, r] of CAMPS) {
    const y = hz - 1 + (x * 97 % 1) * (wide ? 8 : 3), g = c.createRadialGradient(x * w, y, 0, x * w, y, r * 2.4);
    g.addColorStop(0, "#fff"); g.addColorStop(.22, col); g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g; c.fillRect(x * w - r * 3, y - r * 3, r * 6, r * 6);
  }
  c.globalAlpha = 1;
}

let top3 = hex("04051a"), low3 = hex("160c36"), day = 0, skyW = 0, skyH = 0;

function sizeSky() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  skyW = sky.clientWidth; skyH = sky.clientHeight;
  sky.width = skyW * dpr; sky.height = skyH * dpr;
  sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function skyAt(h) {                                         // [top, horizon] colours at this hour
  let k = 0;
  while (k < SKY.length - 2 && SKY[k + 1][0] <= h) k++;
  const [a, b] = [SKY[k], SKY[k + 1]], p = (h - a[0]) / (b[0] - a[0]);
  return [mix(hex(a[1]), hex(b[1]), p), mix(hex(a[2]), hex(b[2]), p)];
}

// The sun by day; by night the moon as it was that night: waning, from about half
// lit on Monday to a sliver on Saturday (new moon came on 9 November).
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14) / 1000, MONTH = 29.530588 * 86400;
function drawSunMoon(c, W, hz, h, t, { wide, zin }, k = 1) {
  // quick behind the wall, slow in the open sky at the sides; it rises and sets on the hills
  const near = wide ? 92 : 60 * k, far = zin.h + 6 * k;      // up over the left cliffs, down onto Har Tzin
  const place = p => { const q = 2 * p - 1, ridge = near + (far - near) * Math.max(0, Math.min(1, p)), e = wide ? Math.sign(q) * Math.sqrt(Math.abs(q)) : q; return [W * (.5 + .44 * e), hz - ridge - Math.sin(Math.PI * Math.max(0, Math.min(1, p))) * (hz - ridge) * (wide ? .74 : .42) + Math.max(0, p - 1, -p) * 1300 * k]; };
  const halo = (x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.35, `rgba(${col},${a * .3})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const sun = (h - 5.85) / 11.05, R = (wide ? 22 : 13) * k;
  if (sun > -.1 && sun < 1.1) {
    const [x, y] = place(sun), low = Math.max(0, 1 - Math.sin(Math.PI * Math.max(0, Math.min(1, sun))) * 1.7), warm = mix([255, 244, 214], [255, 138, 52], low).map(Math.round);
    halo(x, y, R * (7 + 6 * low), warm, .75); halo(x, y, R * 2.4, [255, 236, 190], .8);
    c.fillStyle = `rgb(${mix([255, 252, 238], [255, 206, 120], low).map(Math.round)})`; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill();
  }
  const night = ((h + 24 - 17.2) % 24) / 12.5, M = R * .92;
  if (night < 1) {
    const [x, y] = place(night), age = ((t - NEW_MOON) % MONTH) / MONTH, lit = (1 - Math.cos(age * 2 * Math.PI)) / 2, fade = Math.min(1, night * 9, (1 - night) * 9), side = age > .5 ? -1 : 1;
    c.save(); c.globalAlpha = fade;
    halo(x, y, M * 6, [176, 196, 255], .16 + .32 * lit);
    c.translate(x, y); c.rotate(-.35);
    c.fillStyle = "#23263f"; c.beginPath(); c.arc(0, 0, M, 0, 7); c.fill();                  // the dark part, faintly seen
    c.fillStyle = "#f4efdc"; c.beginPath(); c.arc(0, 0, M, -Math.PI / 2, Math.PI / 2, side < 0);
    c.ellipse(0, 0, Math.abs(1 - 2 * lit) * M, M, 0, Math.PI / 2, -Math.PI / 2, lit < .5 ? side > 0 : side < 0); c.fill();
    c.clip(); c.fillStyle = "rgba(150,146,140,.5)";
    for (const [a, b, q] of [[-.5, -.35, .24], [-.62, .2, .17], [-.15, .45, .2], [.3, -.2, .28], [.45, .4, .13]]) { c.beginPath(); c.arc(a * M, b * M, q * M, 0, 7); c.fill(); }
    c.restore();
  }
}

function drawSky(now) {
  const over = scrollY > total - 40, h = over || cur < 0 ? 1 : items[cur].hour;
  const [hi, lo] = skyAt(h);
  top3 = mix(top3, hi, .06);
  low3 = mix(low3, lo, .06);
  day += (light(h) - day) * .06;
  const g = sctx.createLinearGradient(0, 0, 0, skyH);
  g.addColorStop(0, `rgb(${top3.map(Math.round)})`); g.addColorStop(1, `rgb(${low3.map(Math.round)})`);
  sctx.globalAlpha = 1; sctx.fillStyle = g; sctx.fillRect(0, 0, skyW, skyH);
  const passed = !items.length ? 0 : over ? site.drawings.length : cur < 0 ? 0 : items[cur].passed;
  const dim = 1 - day * .8, t = calm.matches ? 0 : now / 1000, streak = calm.matches ? 0 : travel * 46;
  for (let i = 0; i < passed; i++) {
    const d = site.drawings[i], s = d.star, fresh = Math.max(0, 1 - (passed - 1 - i) / 6);
    sctx.globalAlpha = dim * Math.min(1, .5 + .3 * Math.sin(t * .9 + s.p) + fresh * .5);
    sctx.fillStyle = pal[d.main].hex;
    const r = s.s + fresh * 3;
    sctx.fillRect(s.x * skyW - r / 2, starY(d) - r / 2 - streak * s.s / 2, r, r + streak * s.s);
  }
  const when = over ? site.drawings[site.drawings.length - 1].t : cur < 0 ? 0 : items[cur].t;
  sctx.globalAlpha = 1;
  if (when) drawSunMoon(sctx, skyW, over ? (playa.wide ? 230 : 150) : hz, h, when, playa);
  hz += ((over ? skyH * 1.1 : hzHome) - hz) * (calm.matches ? 1 : .05);   // at the end the view tilts up to the stars
  drawLand(sctx, skyW, skyH, hz, day, playa);
  if (playa) { pctx.clearRect(0, 0, skyW, skyH); if (hz < skyH + 40) {
    lean += (pointer * .7 + .2 * Math.sin(scrollY / 2600) - lean) * .05;
    drawPieces(pctx, skyW, skyH, pcanvas.width / skyW, playa.pieces, hz, day, t, calm.matches ? 0 : lean);
  } }
}

let tick = 0, lastFrame = 0;
function loop(now) {
  if (aboutFrame) { requestAnimationFrame(loop); return; }    // nobody sees the timeline now
  travel *= .94;
  stepReplay(now);
  drawSky(now);
  drawTimeline(Math.min(4, (now - lastFrame) / 16.7));
  lastFrame = now;
  if (tick++ % 12 === 0) lightSand();
  if (sound) { sound.travel(travel); sound.daylight(day); }
  requestAnimationFrame(loop);
}

// ---- find yours, share, the end ------------------------------------------ //
let finderNight = -1;
function fillFinder(night) {
  finderNight = night;
  [...document.querySelectorAll("#finder header [data-night]")].forEach(b => b.setAttribute("aria-current", +b.dataset.night === night));
  const box = $("grid"); box.replaceChildren(); $("finder").scrollTop = 0;
  let hour = "", row = null;
  for (const d of site.drawings.filter(x => x.night === night)) {
    if (d.clock.slice(0, 2) !== hour) {
      hour = d.clock.slice(0, 2);
      box.append(Object.assign(document.createElement("h4"), { textContent: hour + ":00" }), row = document.createElement("div"));
    }
    const b = document.createElement("button"), c = document.createElement("canvas");
    b.setAttribute("aria-label", `${LANG === "he" ? "ציור" : "Drawing"} ${d.n}, ${d.clock}${d.s ? ", " + shape(d.s) : ""}`);
    b.title = `#${d.n} · ${d.clock}`;
    c.width = GW; c.height = GH;
    const x = c.getContext("2d"), im = x.createImageData(GW, GH);
    d.grid.forEach((v, i) => im.data.set(v === OFF ? [5, 5, 12, 255] : [...pal[v].rgb, 255], i * 4));
    x.putImageData(im, 0, 0);
    b.append(c);
    b.onclick = () => { $("finder").close(); goTo(d.n); };
    row.append(b);
  }
}

function toast(text) {
  $("toast").textContent = text; $("toast").hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => $("toast").hidden = true, 2200);
}

async function share() {
  const it = items[cur], url = location.href.split("#")[0] + (it && it.d ? "#" + it.d.n : "");
  try {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) await navigator.share({ title: document.title, url });
    else { await navigator.clipboard.writeText(url); toast(t("Link copied")); }
  } catch (e) { if (e.name !== "AbortError") toast(url); }
}

// ---- the picture to take home ---------------------------------------------- //
// 1080x1350: the drawing on the real wall, in the desert, under the sky of its hour.
const frameArt = new Image();
function loadFrame() {
  const svg = $("frame").cloneNode(true);
  svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  svg.setAttribute("viewBox", "-60 -60 420 480"); svg.setAttribute("width", 1680); svg.setAttribute("height", 1920);
  frameArt.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
}

async function postcard(d) {
  await Promise.all([frameArt.decode(), playaReady]);
  const W = 1080, H = 1350, cell = 22, ww = cell * GW, wh = cell * GH, x0 = (W - ww) / 2, y0 = 316, k = ww / 300;
  const make = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
  const out = make(W, H), c = out.getContext("2d"), sun = light(d.hour), [hi, lo] = skyAt(d.hour);
  const land = playaAt(W, W / 2, y0, ww, wh), { hz, pieces } = land;
  land.zin = { x: W * .74, h: 156 };
  let g = c.createLinearGradient(0, 0, 0, hz);
  g.addColorStop(0, `rgb(${hi.map(Math.round)})`); g.addColorStop(1, `rgb(${lo.map(Math.round)})`);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (const o of site.drawings.slice(0, d.i + 1)) {            // the stars of everyone who drew before
    const r = o.star.s * 1.7;
    c.globalAlpha = (.45 + .4 * Math.abs(Math.sin(o.star.p))) * (1 - sun * .8);
    c.fillStyle = pal[o.main].hex; c.fillRect(o.star.x * W, o.star.y * hz * 1.12, r, r);
  }
  c.globalAlpha = 1;
  drawSunMoon(c, W, hz, d.hour, d.t, land, 2.6);
  drawLand(c, W, H, hz, sun, land, 2.6);

  const gy = hz, gh = H - gy, foot = y0 + wh + 66 - hz, sand = make(W, gh), glowing = make(W, gh);
  drawSand(sand, W, gh, foot, false); drawSand(glowing, W, gh, foot, true);
  const lit = make(W, gh), l = lit.getContext("2d");
  c.drawImage(sand, 0, gy, W, gh);
  c.globalAlpha = .9 - sun * .62; c.fillStyle = "#05040a"; c.fillRect(0, gy, W, gh);
  l.drawImage(glowing, 0, 0, W, gh);
  l.globalCompositeOperation = "multiply"; l.fillStyle = groundLight(d.grid); l.fillRect(0, 0, W, gh);
  l.globalCompositeOperation = "destination-in";
  l.setTransform(W * .62, 0, 0, 300, W / 2, foot);
  g = l.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, "#000"); g.addColorStop(.5, "rgba(0,0,0,.45)"); g.addColorStop(1, "rgba(0,0,0,0)");
  l.fillStyle = g; l.fillRect(-2, -4, 4, 8);
  c.globalAlpha = 1 - sun * .75; c.drawImage(lit, 0, gy); c.globalAlpha = 1;
  drawPieces(c, W, H, 1, pieces, hz, sun, 2, 0);

  // the glow: the drawing shrunk to a few pixels and blown up again
  const dots = make(GW + 20, GH + 20), p = dots.getContext("2d"), small = make(13, 14);
  d.grid.forEach((v, i) => { if (v !== OFF) { p.fillStyle = pal[v].hex; p.fillRect(10 + i % GW, 10 + (i / GW | 0), 1, 1); } });
  const q = small.getContext("2d"); q.imageSmoothingQuality = "high"; q.drawImage(dots, 0, 0, 13, 14);
  c.imageSmoothingQuality = "high"; c.globalCompositeOperation = "lighter"; c.globalAlpha = .9;
  c.drawImage(small, x0 - 10 * cell, y0 - 10 * cell, (GW + 20) * cell, (GH + 20) * cell);
  c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;

  const leds = makeStamps(cell);
  d.grid.forEach((v, i) => c.drawImage(leds[v], x0 + i % GW * cell, y0 + (i / GW | 0) * cell));
  c.drawImage(frameArt, x0 - 60 * k, y0 - 60 * k, 420 * k, 480 * k);
  c.textAlign = "center"; c.shadowColor = "rgba(0,0,0,.9)"; c.shadowBlur = 14;
  c.fillStyle = "#fff"; c.font = LANG === "he" ? "600 36px system-ui, Arial, sans-serif" : "600 34px ui-monospace, Menlo, Consolas, monospace";
  c.direction = LANG === "he" ? "rtl" : "ltr"; c.fillText(`${nightName(d.night)} · ${d.clock} · #${d.n}`, W / 2, H - 78); c.direction = "ltr";
  c.font = "600 26px ui-monospace, Menlo, Consolas, monospace"; c.fillText("@hikari_torii", W / 2, H - 36);
  return new Promise((ok, no) => out.toBlob(b => b ? ok(b) : no(new Error("no picture")), "image/png"));
}

async function download() {
  const it = items[cur], d = it && it.d;
  if (!d) return;
  try {
    const name = `hikari-${d.n}.png`, blob = await postcard(d);
    // on an iPhone the share sheet is the way into Photos ("Save Image")
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    const file = new File([blob], name, { type: "image/png" });
    if (ios && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; }
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    toast(t("Picture saved"));
  } catch (e) { if (e.name !== "AbortError") toast(t("The picture didn't work. Try again.")); }
}

function buildEnd() {
  const s = site.stats, max = s.top[0][1], end = $("end");
  const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text || "" });
  const numbers = el("div"); numbers.id = "numbers";
  const [bday, bhour] = s.busiest[0].split(" ");
  for (const [b, label] of [[num(s.drawings), "drawings"], [num(s.scans), "scans"], [num(s.squares), "squares of light"], [num(s.recognized), "the wall recognized"],
    [s.busiest[1], LANG === "he" ? `ציורים בשעה העמוסה ביותר, יום ${DAYS_HE[DAYS.findIndex(x => x.startsWith(bday))]} מ-${bhour}` : `drawings in the busiest hour, ${bday} from ${bhour}`], [`${s.never.length} ${LANG === "he" ? "מתוך" : "of"} ${s.known}`, "shapes it knew but never spotted"]]) {
    const d = el("div"); d.append(el("b", String(b)), el("span", t(label))); numbers.append(d);
  }
  const top = el("ol"); top.id = "top";
  for (const [name, n] of s.top) {
    const li = el("li"), bar = el("i"); bar.style.width = 100 * n / max + "%";
    li.append(el("span", name === "fire" ? t("fire, stick figure") : shape(name)), bar, el("em", String(n))); top.append(li);
  }
  const credits = el("p"); credits.id = "credits"; credits.lang = "he"; credits.dir = "rtl";
  credits.textContent = "ברקע, בציור חופשי: ״מרכבא״ (רוני דואק, ליאור פלג, איתמר פלוגי) · ״הארנב שרצה לעוף״ (צור סופר) · ״חתול של ניצחון״ Meowrage (סמיון פאים) · הטמפל ״הקונכייה״ (רן שאולי, שלי גביש שרון). מידברן 2026";
  const insta = $("insta").cloneNode(true); insta.removeAttribute("id"); insta.classList.add("big");
  insta.querySelector("span").textContent = t("Follow @hikari_torii");
  const about = Object.assign(el("a", t("What was Hikari-E?")), { href: "about.html", className: "aboutbtn" });
  const logo = Object.assign(el("img"), { src: "logo.png", alt: t("Hikari logo"), width: 88, height: 88, className: "logo" });
  const back = el("button", t("Back to the first night")); back.onclick = () => scrollTo(0, 0);
  end.append(el("h2", t("Every star is a drawing")), el("p", t("Tap one to open it.")), insta, numbers,
    el("h3", t("What the wall saw most")), top, el("h3", t("Never recognized")), el("p", s.never.map(shape).join(", ")), credits, logo, back, about);
}

// ---- start -------------------------------------------------------------- //
// player.js owns the sound; this page only plays along with it
let muted = true;
const hear = () => { sound = Player.sound; muted = Player.quiet; };
Player.watch(hear); hear();

// The About page opens on top of this one, so the music and your place both stay
let aboutFrame = null;
function openAbout() {
  if (aboutFrame) return;
  setPlay(false);
  aboutFrame = Object.assign(document.createElement("iframe"), { id: "aboutframe", src: "about.html", title: t("About Hikari") });
  aboutFrame.onload = () => aboutFrame && aboutFrame.contentWindow.focus();
  document.body.append(aboutFrame);
  document.documentElement.classList.add("reading");
  history.pushState({ about: 1 }, "");
}
function dropAbout() {
  if (!aboutFrame) return;
  aboutFrame.remove(); aboutFrame = null;
  document.documentElement.classList.remove("reading");
  lastFrame = performance.now();
}
window.closeAbout = () => history.back();                  // about.js calls this from inside
addEventListener("popstate", dropAbout);

function enter() {
  entered = true;
  document.documentElement.classList.add("inside");
  $("gate").classList.add("gone"); $("gate").inert = true;
  Player.begin("enter");
  settled();
}

function wire() {
  DAYS.forEach((name, k) => {
    const b = Object.assign(document.createElement("button"), { textContent: name.slice(0, 3) });
    b.setAttribute("aria-label", name + " night");
    b.onclick = () => go(items.findIndex(it => it.night === k));
    $("mute").before(b);
    const f = Object.assign(document.createElement("button"), { textContent: name.slice(0, 3) });
    f.dataset.night = k; f.onclick = () => fillFinder(k);
    $("closefind").before(f);
  });
  $("loud").onclick = enter;
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href="about.html"]');
    if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); openAbout(); }
  });
  $("play").onclick = () => setPlay(!playing);
  $("share").onclick = share;
  $("download").onclick = download;
  $("find").onclick = () => { setPlay(false); $("finder").showModal(); fillFinder(items[Math.max(0, cur)].night); };
  $("closefind").onclick = () => $("finder").close();
  for (const e of ["wheel", "touchmove"]) addEventListener(e, () => { glide = 0; if (playing) setPlay(false); }, { passive: true });
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("hashchange", () => goTo(+location.hash.slice(1)));
  addEventListener("resize", () => {
    if (cur >= 0 && scrollY <= total - 40) scrollTo(0, yFor(cur + .5));   // turning the phone keeps the drawing
    sizeSky(); sizeWall(); sizeTimeline(); placeLand(); makeSand(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) setPlay(false);
  });
  addEventListener("keydown", e => {
    if (!entered || $("finder").open || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target === scrub && e.key.startsWith("Arrow")) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") { setPlay(false); go(cur + (e.key === "ArrowRight" ? 1 : -1)); }
    else if (e.key === " " && e.target.tagName !== "BUTTON") { e.preventDefault(); setPlay(!playing); }
    else if (e.key === "m") Player.toggle();
  });
  addEventListener("click", e => {                          // at the end the stars are the index
    if (!entered || scrollY <= total - 40 || e.target.closest("button, a, dialog")) return;
    let best = null, near = 26 * 26;
    for (const d of site.drawings) {
      const q = (d.star.x * skyW - e.clientX) ** 2 + (starY(d) - e.clientY) ** 2;
      if (q < near) { near = q; best = d; }
    }
    if (best) goTo(best.n);
  });
}

fetch("drawings.json").then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(async data => {
  site = data;
  pal = site.palette.map(h => ({ hex: h, rgb: hex(h.slice(1)) }));
  prepare(); wire(); buildTimeline(); loadFrame(); relabel();
  addEventListener("lang", relabel);
  // the last item still needs a screen of scroll before the end section comes in
  $("track").style.height = `calc(${total}px + 100vh)`;
  history.scrollRestoration = "manual";
  sizeSky(); sizeWall(); sizeTimeline(); placeLand(); makeSand(); hz = hzHome;
  await playaReady.catch(() => {});
  if (!goTo(+location.hash.slice(1))) show(0);
  onScroll();
  requestAnimationFrame(loop);
}).catch(() => { $("gate").querySelector("p").textContent = t("The drawings didn't load. Check the connection and reload the page."); });
