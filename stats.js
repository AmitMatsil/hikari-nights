"use strict";
// The festival in eight pictures. Each card is a 1080x1350 canvas (Instagram's 4:5),
// so the one on the page and the one people download are the same picture.
(() => {
  // What the wall missed or misread, counted by eye (3 Dec 2026, see festival-stats.md)
  const EYE = {
    heart: [7, 33, 190, 222, 229, 244, 279, 354, 372, 439, 440, 494, 496, 554, 555, 557, 575, 576, 577, 593, 608, 633, 666, 674, 686, 687, 703, 712, 726, 727, 800, 879,
      96, 819, 117, 120, 148, 185, 205, 253, 394, 451, 572, 623, 665, 818, 866, 871, 882, 1172, 783],
    "smiley face": [166, 220, 257, 258, 425, 456, 469, 485, 564, 603, 622, 728, 729, 835, 849, 858, 859, 913, 922, 988, 989, 1093, 1214, 108, 165, 197, 358, 401, 479, 569,
      670, 867, 897, 930, 980, 1098],
    penis: [152, 330, 337, 414, 455, 457, 460, 522, 590, 856, 878, 887, 896, 901, 932, 938, 952, 1047, 1064, 1115, 1152, 1157, 1167, 1168, 1169, 1170],
  };
  const W = 1080, H = 1350, M = 64, FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
  const INK = "#f2f0ff", SOFT = "#b9b4d6", LINE = "#35305a", PANEL = "#0f0d24", GOLD = "#c98500", BLUE = "#3987e5";   // gold/blue: validated pair on PANEL
  const he = () => LANG === "he", L = (en, heb) => he() ? heb : en, num = n => n.toLocaleString("en-US");
  const NIGHTS = () => he() ? ["שני", "שלישי", "רביעי", "חמישי", "שישי"] : ["Mon", "Tue", "Wed", "Thu", "Fri"];
  const COLOURS = { "#ff3dcb": ["Pink", "ורוד"], "#9b3dff": ["Purple", "סגול"], "#3d6bff": ["Blue", "כחול"], "#ffd23d": ["Yellow", "צהוב"], "#ff4d4d": ["Red", "אדום"],
    "#3dd6ff": ["Light blue", "תכלת"], "#3dff9b": ["Green", "ירוק"], "#ff8a3d": ["Orange", "כתום"], "#8b4a1c": ["Brown", "חום"], "#ffffff": ["White", "לבן"] };
  let site, D, byShape, perHour, perColour, logo;

  function prepare(data) {
    site = data;
    const day0 = Math.floor((site.drawings[0].t + 7200 - 21600) / 86400), seen = Object.fromEntries(site.drawings.map(d => [d.n, d]));
    perHour = Array.from({ length: 5 }, () => Array(24).fill(0)); perColour = {};
    D = site.drawings.map(d => {
      const b = atob(d.e), g = new Uint8Array(1080).fill(31), local = d.t + 7200, night = Math.floor((local - 21600) / 86400) - day0;
      for (let i = 0; i < b.length; i += 2) { const v = b.charCodeAt(i) | b.charCodeAt(i + 1) << 8; g[(v >> 5 & 63) * 30 + (v & 31)] = v >> 11; }
      for (const c of g) if (c < 31) perColour[site.palette[c]] = (perColour[site.palette[c]] || 0) + 1;
      if (night < 5) perHour[night][Math.floor((local - 21600) % 86400 / 3600)]++;   // a night runs 06:00-06:00; Saturday morning's last 3 are in no row
      return { n: d.n, s: d.s, g };
    });
    byShape = Object.fromEntries(Object.entries(EYE).map(([s, more]) => {
      const list = D.filter(d => d.s === s || more.includes(d.n));
      return [s, { list, got: D.filter(d => d.s === s).length, all: list.length }];
    }));
  }

  // ---- drawing helpers: x is measured from the side the language starts on ---- //
  const side = (x, w = 0) => he() ? W - x - w : x;
  function words(c, text, x, y, size, o = {}) {
    c.font = `${o.weight || 400} ${size}px ${FONT}`; c.fillStyle = o.ink || INK; c.direction = he() ? "rtl" : "ltr";
    const end = o.align === "end", mid = o.align === "center";
    c.textAlign = mid ? "center" : (end !== he()) ? "right" : "left";
    let line = "", top = y;
    const put = s => { c.fillText(s, mid ? x : side(x), top); top += size * 1.22; };
    for (const w of text.split(" ")) { const next = line ? line + " " + w : w; if (o.wide && c.measureText(next).width > o.wide && line) { put(line); line = w; } else line = next; }
    put(line);
    return top;
  }
  function page(c, title, sub) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#080720"); g.addColorStop(1, "#1a1033");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const top = words(c, title, M, 138, 88, { weight: 750, wide: W - 2 * M }), y = words(c, sub, M, top - 22, 40, { ink: SOFT, wide: W - 2 * M });
    if (logo.naturalWidth) c.drawImage(logo, side(M, 76), H - 112, 76, 76);
    words(c, L("Hikari-E · Midburn 2026", "היקארי-E · מידברן 2026"), M + 96, H - 62, 36, { ink: SOFT });
    c.font = `600 36px ${FONT}`; c.fillStyle = INK; c.direction = "ltr"; c.textAlign = he() ? "left" : "right"; c.fillText("@hikari_torii", side(W - M), H - 62);
    return y;                                               // where the picture can start
  }
  function thumb(c, d, x, y, w, h, crop) {
    let x0 = 0, y0 = 0, cw = 30, ch = 36;
    if (crop) {                                             // zoom in on what was drawn
      let a = 30, b = 36, e = 0, f = 0;
      d.g.forEach((v, i) => { if (v < 31) { const px = i % 30, py = i / 30 | 0; a = Math.min(a, px); e = Math.max(e, px); b = Math.min(b, py); f = Math.max(f, py); } });
      const s = Math.max(12, e - a + 3, f - b + 3); x0 = (a + e + 1 - s) / 2; y0 = (b + f + 1 - s) / 2; cw = ch = s;
    }
    c.fillStyle = "#06060f"; c.fillRect(x, y, w, h);
    const z = Math.min(w / cw, h / ch), ox = x + (w - z * cw) / 2, oy = y + (h - z * ch) / 2;
    d.g.forEach((v, i) => { if (v < 31) { c.fillStyle = site.palette[v]; c.fillRect(ox + (i % 30 - x0) * z, oy + ((i / 30 | 0) - y0) * z, z + .4, z + .4); } });
  }
  function grid(c, list, top, hits, crop, gap) {
    const aw = W - 2 * M, ah = H - 160 - top, ratio = crop ? 1 : 1.2;
    let best = 0, cols = 1;
    for (let k = 1; k <= list.length; k++) { const w = (aw + gap) / k - gap; if (Math.ceil(list.length / k) * (w * ratio + gap) - gap <= ah) { best = w; cols = k; break; } }
    const h = best * ratio;
    list.forEach((d, i) => {
      const x = side(M + (i % cols) * (best + gap), best), y = top + (i / cols | 0) * (h + gap);
      thumb(c, d, x, y, best, h, crop);
      hits.push({ x, y, w: best, h, tip: `#${d.n}${d.s ? " · " + (he() && site.he[d.s] || d.s) : ""}` });
    });
  }
  // a bar: square at the baseline, rounded at the data end
  function bar(c, x, y, w, h, fill, round) {
    const r = round ? Math.min(12, w / 2) : 0, px = side(x, w);
    c.fillStyle = fill; c.beginPath(); c.roundRect(px, y, w, h, he() ? [r, 0, 0, r] : [0, r, r, 0]); c.fill();
  }

  const shapeCard = (s, en, heb) => ({
    title: () => { const x = byShape[s]; return L(`${x.all} ${en}`, `${x.all} ${heb}`); },
    draw(c, hits) { const x = byShape[s], y = page(c, this.title(), L(`The wall recognized ${x.got}. We found the rest by eye.`, `הקיר זיהה ${x.got} מהם. את השאר מצאנו בעין.`)); grid(c, x.list, y + 6, hits, true, 10); },
  });

  const CARDS = {
    all: {
      title: () => L(`${num(D.length)} drawings`, `${num(D.length)} ציורים`),
      draw(c, hits) { grid(c, D, page(c, this.title(), L("All of them, in order, from five nights at Midburn 2026.", "כולם, לפי הסדר, מחמישה לילות במידברן 2026.")) + 6, hits, false, 3); },
    },
    hearts: shapeCard("heart", "hearts", "לבבות"),
    faces: shapeCard("smiley face", "smiling faces", "פרצופים מחייכים"),
    penises: shapeCard("penis", "penises", "בולבולים"),
    won: {
      title: () => L("Hearts won", "הלבבות ניצחו"),
      draw(c, hits) {
        const rows = [["heart", "Hearts", "לבבות"], ["smiley face", "Smiling faces", "פרצופים מחייכים"], ["penis", "Penises", "בולבולים"]].map(([s, a, b]) => ({ ...byShape[s], name: L(a, b) }));
        const sum = rows.reduce((n, r) => n + r.all, 0), missed = sum - rows.reduce((n, r) => n + r.got, 0);
        let y = page(c, this.title(), L(`The wall didn't recognize ${missed} of these ${sum} drawings. We counted them by eye.`, `הקיר לא זיהה ${missed} מתוך ${sum} הציורים האלה. ספרנו אותם בעין.`)) + 26;
        let lx = M;
        for (const [fill, text] of [[GOLD, L("Recognized by the wall", "הקיר זיהה")], [BLUE, L("Missed or misread", "הקיר פספס או טעה")]]) {
          c.fillStyle = fill; c.fillRect(side(lx, 30), y - 28, 30, 30); words(c, text, lx + 44, y, 36, { ink: SOFT }); lx += 44 + c.measureText(text).width + 48;
        }
        const top = y + 76, step = (H - 190 - top) / 3, full = W - 2 * M - 120, max = rows[0].all;
        rows.forEach((r, i) => {
          const yy = top + i * step + 34, a = r.got / max * full, b = (r.all - r.got) / max * full, h = 72;
          words(c, r.name, M, yy, 46, { weight: 600 });
          bar(c, M, yy + 26, a - 3, h, GOLD); bar(c, M + a + 3, yy + 26, b - 3, h, BLUE, true);
          words(c, String(r.all), M + a + b + 22, yy + 26 + h / 2 + 22, 62, { weight: 700 });
          c.fillStyle = "#14100a"; for (const [x0, wide, n, ink] of [[M, a, r.got, "#14100a"], [M + a, b, r.all - r.got, "#ffffff"]]) if (wide > 90) words(c, String(n), x0 + 20, yy + 26 + h / 2 + 14, 40, { weight: 600, ink });
          hits.push({ x: side(M, a), y: yy + 26, w: a, h, tip: `${r.name}: ${r.got} ${L("recognized", "זוהו")}` }, { x: side(M + a, b), y: yy + 26, w: b, h, tip: `${r.name}: ${r.all - r.got} ${L("missed", "פוספסו")}` });
        });
      },
    },
    awake: {
      title: () => L("When the wall was awake", "מתי הקיר היה ער"),
      draw(c, hits) {
        const max = Math.max(...perHour.flat()), n = perHour.findIndex(r => r.includes(max)), hr = perHour[n].indexOf(max);
        const clock = k => String((k + 6) % 24).padStart(2, "0") + ":00";
        const y = page(c, this.title(), L(`Drawings in each hour, night by night. The peak: ${max}, on ${["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"][n]} night from ${clock(hr)}.`, `ציורים בכל שעה. השיא: ${max}, בליל ${NIGHTS()[n]} מ-${clock(hr)}.`)) + 34;
        const left = 190, cw = (W - M - left) / 5, top = y + 22, col = i => left + (he() ? 4 - i : i) * cw, ch = (H - 240 - top) / 24, shade = v => v ? `rgb(${[[62, 45, 16], [255, 210, 61]].reduce((a, b) => a.map((p, i) => Math.round(p + (b[i] - p) * v / max)))})` : "#17142f";
        c.direction = "ltr";
        NIGHTS().forEach((d, i) => { c.font = `600 36px ${FONT}`; c.fillStyle = INK; c.textAlign = "center"; c.fillText(d, col(i) + cw / 2, y); });
        for (let k = 0; k < 24; k++) {
          const yy = top + k * ch;
          if (k % 3 === 0) { c.font = `400 34px ${FONT}`; c.fillStyle = SOFT; c.textAlign = "right"; c.fillText(clock(k), left - 18, yy + ch / 2 + 12); }
          for (let i = 0; i < 5; i++) {
            const v = perHour[i][k]; c.fillStyle = shade(v); c.fillRect(col(i) + 3, yy + 2, cw - 6, ch - 4);
            hits.push({ x: col(i), y: yy, w: cw, h: ch, tip: `${NIGHTS()[i]} · ${clock(k)} · ${v} ${L("drawings", "ציורים")}` });
          }
        }
        c.font = `700 30px ${FONT}`; c.fillStyle = "#14100a"; c.textAlign = "center"; c.fillText(max, col(n) + cw / 2, top + (hr + .5) * ch + 11);
        const ly = H - 186; c.textAlign = "right"; c.font = `400 34px ${FONT}`; c.fillStyle = SOFT; c.fillText("0", left + 30, ly + 22);
        for (let i = 0; i <= 6; i++) { c.fillStyle = shade(max * i / 6); c.fillRect(left + 46 + i * 56, ly - 4, 52, 28); }
        c.textAlign = "left"; c.fillStyle = SOFT; c.fillText(String(max), left + 46 + 7 * 56 + 10, ly + 22);
      },
    },
    colours: {
      title: () => L("The colours people used", "הצבעים שאנשים בחרו"),
      draw(c, hits) {
        const rows = Object.entries(perColour).sort((a, b) => b[1] - a[1]), sum = rows.reduce((n, r) => n + r[1], 0), max = rows[0][1];
        const top = page(c, this.title(), L(`At least ${num(sum)} squares of light, by colour.`, `לפחות ${num(sum)} ריבועים של אור, לפי צבע.`)) + 10, step = (H - 160 - top) / rows.length, x = M + 220, full = W - M - x - 160;
        rows.forEach(([hex, n], i) => {
          const yy = top + i * step, w = n / max * full, h = Math.min(62, step - 22), name = COLOURS[hex] ? L(...COLOURS[hex]) : hex;
          words(c, name, M, yy + h / 2 + 14, 40); bar(c, x, yy, w, h, hex, true); words(c, num(n), x + w + 18, yy + h / 2 + 14, 40, { weight: 600 });
          hits.push({ x: side(x, w), y: yy, w, h, tip: `${name}: ${num(n)} (${Math.round(100 * n / sum)}%)` });
        });
      },
    },
    never: {
      title: () => L(`${site.stats.never.length} shapes nobody got`, `${site.stats.never.length} צורות שלא זוהו`),
      draw(c, hits) {
        const { known, never } = site.stats, got = known - never.length, cols = 14, gap = 10, s = (W - 2 * M + gap) / cols - gap;
        const y = page(c, this.title(), L(`The wall knew ${known} shapes. It recognized the bright ones at least once.`, `הקיר הכיר ${known} צורות. המוארות זוהו לפחות פעם אחת.`)) + 10;
        for (let i = 0; i < known; i++) {
          const x = side(M + i % cols * (s + gap), s), yy = y + (i / cols | 0) * (s + gap), lit = i < got;
          c.fillStyle = lit ? GOLD : "#221d42"; c.fillRect(x, yy, s, s);
          hits.push({ x, y: yy, w: s, h: s, tip: lit ? L("recognized", "זוהתה") : he() ? site.he[never[i - got]] : never[i - got] });
        }
        const pick = ["pikachu", "penguin", "giraffe", "poop", "eggplant", "watermelon", "eiffel tower", "dragon", "burger", "wizard hat"].filter(k => never.includes(k)).map(k => he() ? site.he[k] : k.replace(/^(pikachu|eiffel)/, w => w[0].toUpperCase() + w.slice(1)));
        const ty = y + Math.ceil(known / cols) * (s + gap) + 58;
        words(c, L("Never recognized: ", "לא זוהו אף פעם: ") + pick.join(", ") + L(" and more.", " ועוד."), M, ty, 42, { wide: W - 2 * M });
      },
    },
  };

  // ---- on the page ------------------------------------------------------------ //
  const box = document.getElementById("gallery"), tip = Object.assign(document.createElement("div"), { id: "tip", hidden: true });
  const el = (tag, o = {}) => Object.assign(document.createElement(tag), o), file = id => `hikari-${id}-${LANG}.png`;
  const blob = canvas => new Promise((ok, no) => canvas.toBlob(b => b ? ok(b) : no(new Error("no picture")), "image/png"));
  const PHONE = /iP(hone|ad|od)|Android/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

  async function save(ids) {                                // phones get the share sheet (Save Image); computers get files
    try {
      const files = await Promise.all(ids.map(async id => new File([await blob(box.querySelector(`[data-card="${id}"] canvas`))], file(id), { type: "image/png" })));
      if (PHONE && navigator.canShare && navigator.canShare({ files }))
        try { await navigator.share({ files }); return; } catch (e) { if (e.name === "AbortError") return; }   // refused, not cancelled: download instead
      for (const f of files) {
        const a = el("a", { href: URL.createObjectURL(f), download: f.name });
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        if (files.length > 1) await new Promise(r => setTimeout(r, 450));
      }
    } catch (e) { console.error("stats:", e.message); }
  }

  function render() {
    const at = box.scrollLeft;
    box.replaceChildren(...Object.entries(CARDS).map(([id, card]) => {
      const fig = el("figure"), canvas = el("canvas", { width: W, height: H }), hits = [];
      fig.dataset.card = id;
      card.draw(canvas.getContext("2d"), hits);
      canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", card.title());
      const move = e => {
        const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
        const hit = hits.find(h => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h);
        tip.hidden = !hit; if (!hit) return;
        tip.textContent = hit.tip; tip.dir = he() ? "rtl" : "ltr";
        tip.style.left = Math.min(innerWidth - tip.offsetWidth - 8, Math.max(8, e.clientX - tip.offsetWidth / 2)) + "px"; tip.style.top = Math.max(8, e.clientY - 52) + "px";
      };
      canvas.addEventListener("pointermove", move); canvas.addEventListener("click", move); canvas.addEventListener("pointerleave", () => tip.hidden = true);
      const b = el("button", { className: "pill", textContent: L("Download", "הורדה") });
      b.setAttribute("aria-label", `${L("Download", "הורדה")}: ${card.title()}`); b.onclick = () => save([id]);
      fig.append(canvas, b);
      return fig;
    }));
    box.scrollLeft = at;
    // the same numbers as tables, for anyone who can't see or hover the pictures
    const table = (title, head, rows) => { const t = el("table"), cap = el("caption", { textContent: title }); t.append(cap); [head, ...rows].forEach((r, i) => { const tr = el("tr"); r.forEach((v, k) => tr.append(el(i && k ? "td" : "th", { textContent: v }))); t.append(tr); }); return t; };
    document.getElementById("tables").replaceChildren(
      table(L("Hearts, smiling faces and penises", "לבבות, פרצופים מחייכים ובולבולים"), ["", L("Recognized", "זוהו"), L("Missed", "פוספסו"), L("Total", "סך הכול")],
        [["heart", "Hearts", "לבבות"], ["smiley face", "Smiling faces", "פרצופים מחייכים"], ["penis", "Penises", "בולבולים"]].map(([s, a, b]) => [L(a, b), byShape[s].got, byShape[s].all - byShape[s].got, byShape[s].all])),
      table(L("Squares of light by colour", "ריבועים של אור לפי צבע"), [L("Colour", "צבע"), L("Squares", "ריבועים")], Object.entries(perColour).sort((a, b) => b[1] - a[1]).map(([h, n]) => [L(...COLOURS[h]), num(n)])),
      table(L("Drawings in each hour (3 more came after 06:00 on Saturday)", "ציורים בכל שעה (עוד 3 הגיעו אחרי 06:00 בשבת)"), ["", ...NIGHTS()], Array.from({ length: 24 }, (_, k) => [String((k + 6) % 24).padStart(2, "0") + ":00", ...perHour.map(r => r[k])])),
      el("p", { textContent: L("Never recognized: ", "לא זוהו אף פעם: ") + site.stats.never.map(k => he() ? site.he[k] : k).join(", ") }));
  }

  document.body.append(tip);
  document.getElementById("saveall").onclick = () => save(Object.keys(CARDS));
  window.showStats = async data => {
    prepare(data);
    logo = new Image(); await new Promise(ok => { logo.onload = logo.onerror = ok; logo.src = "logo.png"; });   // not decode(): it waits forever in a page nobody sees
    render();
    addEventListener("lang", render);
  };
})();
