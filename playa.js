"use strict";
// What stood around the wall at Midburn 2026, drawn by hand from photos: the
// wooden cat (Meowrage), the rabbit that wanted to fly, the effigy (Merkavah),
// the shell temple and the spaceship. Each is an SVG, once by day, once by night.
const PLAYA = {
  cat: { w: 340, h: 170, glow: "255,168,84", svg(day) {
    const wood = day ? ["#b98a58", "#8a5f38"] : ["#e2a368", "#7d4a26"], gap = day ? "#5d3d22" : "#ffd79a";
    const body = "M22 152C6 138 8 112 22 92C34 76 38 66 36 52C34 34 46 22 62 22C80 21 94 32 94 48C93 62 86 70 88 82C104 80 128 84 150 92C176 100 196 112 206 126C230 134 270 142 334 150C338 154 334 159 326 158C280 156 232 154 196 152C176 160 150 160 128 152L60 158Z";
    let slats = "";
    for (let x = 8; x < 215; x += 8.4) {                 // strips of plywood that follow the body
      const b = 7 * Math.sin(x / 23);
      slats += `<path d="M${x} 10C${x + 9 + b} 50 ${x - 8 + b} 84 ${x + 7} 118S${x - 2} 150 ${x + 4} 166" stroke-width="${5.2 + 1.2 * Math.sin(x / 7)}"/>`;
    }
    for (let x = 216; x < 335; x += 9) slats += `<path d="M${x} 130L${x + 4} 165" stroke-width="6"/>`;
    return `<defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${wood[1]}"/><stop offset=".6" stop-color="${wood[0]}"/><stop offset="1" stop-color="${day ? wood[1] : "#ffc27a"}"/></linearGradient><clipPath id="c"><path d="${body}"/></clipPath></defs>
      <g stroke="${day ? "#7c5531" : "#8d5a33"}" stroke-width="3.2" stroke-linecap="round"><path d="M40 34L32 4M45 29L41 0M51 26L50 6M82 28L92 6M87 32L99 12M91 37L103 20"/></g>
      <path d="${body}" fill="${gap}"/><g clip-path="url(#c)" fill="none" stroke="url(#a)" stroke-linecap="round">${slats}</g>
      <path d="${body}" fill="none" stroke="${wood[1]}" stroke-width="2"/>
      <ellipse cx="54" cy="46" rx="6" ry="4" fill="${day ? "#3b2615" : "#2a170a"}"/><ellipse cx="78" cy="46" rx="6" ry="4" fill="${day ? "#3b2615" : "#2a170a"}"/><path d="M62 57L70 57L66 62Z" fill="#2a170a"/>
      ${[[58, 152, 24], [128, 150, 27]].map(([x, y, r]) => `<g fill="${wood[0]}" stroke="${wood[1]}" stroke-width="1.6"><ellipse cx="${x}" cy="${y}" rx="${r}" ry="13"/><ellipse cx="${x - 5}" cy="${y + 1}" rx="${r * .72}" ry="9.500" fill="none"/><ellipse cx="${x - 9}" cy="${y + 2}" rx="${r * .42}" ry="6" fill="none"/></g>`).join("")}`;
  } },

  rabbit: { w: 220, h: 236, glow: "140,110,255", svg(day) {
    const skin = day ? "#8b6b50" : "#2b2426", line = day ? "#e7d3b8" : "#f1efff", ear = day ? "#d8b588" : "#ffd58a";
    const head = "M8 98L24 80L50 72L92 66L128 76L146 98L154 160L160 224L30 228L34 188L50 168L46 152L22 134L10 116Z";
    return `<defs><radialGradient id="e"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#7f7bff"/><stop offset="1" stop-color="#5b2bff" stop-opacity="0"/></radialGradient></defs>
      <path d="M76 70L80 24L98 34L114 72Z" fill="${skin}"/><path d="M82 64L86 34L95 40L106 68Z" fill="${ear}"/>
      <path d="M124 88L176 12L216 2L200 50L140 96Z" fill="${skin}"/><path d="M136 84L180 20L208 9L194 46L146 86Z" fill="${ear}"/>
      <path d="M146 86L180 20M152 78L196 32M166 58L204 22" stroke="${skin}" stroke-width="1.6"/>
      <path d="${head}" fill="${skin}"/>
      <path d="M8 98L60 104L92 66M60 104L46 152L98 138L60 104L128 76M98 138L146 98M98 138L154 160L110 178L98 138L74 184L34 188M74 184L110 178L96 226M110 178L160 224M74 184L50 227M24 80L60 104M50 168L74 184M154 160L136 226M22 134L60 104" fill="none" stroke="${line}" stroke-width="${day ? 1.1 : 1.9}" stroke-linejoin="round"/>
      <path d="M14 112L26 108L28 120L18 122Z" fill="${day ? "#f5efe4" : "#fff"}"/>
      ${day ? "" : '<circle cx="104" cy="94" r="40" fill="url(#e)"/>'}<ellipse cx="104" cy="93" rx="11" ry="8" fill="${day ? "#2b1c12" : "#cfe1ff"}"/><circle cx="105" cy="93" r="4.500" fill="#140b22"/>
      <path d="M26 227H164" stroke="${line}" stroke-width="${day ? 1 : 4}"/>`;
  } },

  effigy: { w: 170, h: 420, glow: "255,92,150", svg(day) {
    const top = day ? "#b68f67" : "#b04bff", mid = day ? "#a77c53" : "#ff5a9e", low = day ? "#8f6642" : "#ff9a3d", bone = day ? "#6f4c30" : "#ffe3f3";
    const man = "M50 88C40 94 36 112 33 138L18 184L24 190L40 158C42 200 50 260 64 318L84 318L86 112C80 94 62 84 50 88Z";
    const woman = "M120 84C132 90 138 108 141 134L154 186L148 192L134 158C134 206 122 262 108 318L84 318L84 112C92 94 106 80 120 84Z";
    const rays = (x, y, a0, a1) => Array.from({ length: 9 }, (_, i) => { const a = (a0 + (a1 - a0) * i / 8) * Math.PI / 180, r = 34 + 8 * (i % 2); return `M${x + 12 * Math.cos(a)} ${y - 12 * Math.sin(a)}L${x + r * Math.cos(a)} ${y - r * Math.sin(a)}`; }).join("");
    let lattice = "";
    for (let y = 80; y < 330; y += 13) lattice += `M14 ${y}L156 ${y + 34}M14 ${y + 34}L156 ${y}`;
    const wheel = x => `<g fill="none" stroke="${low}" stroke-width="2.4"><circle cx="${x}" cy="364" r="46"/><circle cx="${x}" cy="364" r="32"/><circle cx="${x}" cy="364" r="17"/>${Array.from({ length: 16 }, (_, i) => `<path d="M${x} 364L${x + 46 * Math.cos(i * .3927)} ${364 + 46 * Math.sin(i * .3927)}"/>`).join("")}</g>${Array.from({ length: 8 }, (_, i) => `<circle cx="${x + 39 * Math.cos(i * .785)}" cy="${364 + 39 * Math.sin(i * .785)}" r="3" fill="${bone}"/>`).join("")}`;
    return `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset=".55" stop-color="${mid}"/><stop offset="1" stop-color="${low}"/></linearGradient><clipPath id="m"><path d="${man}${woman}"/></clipPath></defs>
      <g fill="${day ? "#7a5738" : "#4a1630"}"><circle cx="46" cy="364" r="46"/><circle cx="124" cy="364" r="46"/></g>${wheel(46)}${wheel(124)}
      <path d="${man}${woman}" fill="url(#g)"/><g clip-path="url(#m)"><path d="${lattice}" stroke="${day ? "#5c3f28" : "#40102c"}" stroke-width="1.8" opacity=".75"/></g>
      <g stroke="${day ? "#6b4a2f" : "#5a1c50"}" stroke-width="2.2" fill="none"><path d="M104 120L98 300M112 118L107 296M120 118L115 288M128 122L122 268M135 128L129 240"/></g>
      <g fill="${day ? "#8a6543" : "#3a1230"}" stroke="url(#g)" stroke-width="2"><ellipse cx="55" cy="74" rx="13" ry="16"/><path d="M106 70C106 56 130 54 132 68L144 74L130 80C126 92 108 90 106 70Z"/></g>
      <path d="${rays(52, 62, 60, 195)}${rays(120, 60, -10, 125)}" stroke="${day ? "#a98259" : "#d774ff"}" stroke-width="4.500"/>
      <path d="M85 112V40" stroke="${day ? "#7a5738" : "#8f7dff"}" stroke-width="4"/>
      <path d="M85 4L91 20L107 22L95 33L99 49L85 41L71 49L75 33L63 22L79 20Z" fill="${day ? "#c9a77e" : "#b9b0ff"}"/>
      ${day ? "" : [[52, 130], [60, 180], [66, 236], [112, 150], [108, 214], [96, 262], [76, 290], [124, 190], [46, 160]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.400" fill="#fff"/>`).join("")}`;
  } },

  temple: { w: 400, h: 200, glow: "255,140,70", svg(day) {
    const a = day ? "#c08a58" : "#c9703a", b = day ? "#8a5a36" : "#5a2a18", burnt = "#1c100b";
    // one tall cone, then walls that lean and shrink as the shell unwinds
    const sheets = [[262, 396, 336, 46], [214, 356, 290, 70], [166, 306, 238, 96], [114, 250, 180, 124]];
    const planks = (l, r, t, h) => { let d = ""; for (let i = 1; i < 16; i++) d += `M${l + (r - l) * i / 16} 198L${t - 14 + 28 * i / 16} ${198 - h}`; return d; };
    const rag = (t, h) => `M${t - 14} ${206 - h}L${t - 16} ${192 - h}L${t - 9} ${199 - h}L${t - 5} ${188 - h}L${t} ${198 - h}L${t + 5} ${189 - h}L${t + 9} ${199 - h}L${t + 15} ${192 - h}L${t + 14} ${206 - h}Z`;
    return `<defs><linearGradient id="t" x1="0" x2="1"><stop offset="0" stop-color="${b}"/><stop offset=".42" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
      ${sheets.map(([l, r, t, h]) => `<path d="M${l} 198C${l + 12} ${198 - h * .5} ${t - 20} ${198 - h * .8} ${t - 14} ${198 - h}L${t + 14} ${200 - h}C${t + 26} ${198 - h * .6} ${r - 16} ${198 - h * .25} ${r} 198Z" fill="url(#t)"/><path d="${planks(l, r, t, h)}" stroke="${b}" stroke-width="1.300" opacity=".7"/><path d="${rag(t, h)}" fill="${burnt}"/>`).join("")}
      <path d="M6 198L62 18L98 18L160 198Z" fill="url(#t)"/><path d="M18 198L65 18M32 198L69 18M46 198L73 18M60 198L77 18M74 198L80 18M88 198L84 18M102 198L87 18M116 198L90 18M130 198L93 18M145 198L96 18" stroke="${b}" stroke-width="1.500" opacity=".75"/>
      <path d="M58 30L56 8L64 18L69 2L76 16L83 4L88 17L96 6L102 30Z" fill="${burnt}"/>
      <path d="M96 198C96 160 106 140 116 140C126 142 132 170 134 198Z" fill="${day ? "#2c1a10" : "#ffb765"}"/>${day ? "" : '<path d="M186 198C188 176 196 166 202 168C208 170 210 184 212 198ZM246 198C247 184 253 177 258 178C264 180 265 190 266 198Z" fill="#ff9c4a"/>'}`;
  } },

  ship: { w: 566, h: 340, glow: "126,92,255", svg(day) {
    const c = day ? { hi: "#c3c9cf", face: "#a4abb2", side: "#8d949c", low: "#7f868e", dark: "#4c5259", edge: "#d5dade", pink: "#e0386a", neon: "#b8c4cc" }
                  : { hi: "#7a68d8", face: "#9a86ff", side: "#7c68e6", low: "#5f4cc4", dark: "#2b2170", edge: "#49c4ff", pink: "#ff2f8e", neon: "#58e1ff" };
    const box = (x, y, w, h, f = c.dark) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" opacity="${f === c.dark ? .55 : 1}"/>`;
    const lines = (x, y, w, n, f, step = 5) => Array.from({ length: n }, (_, i) => `<rect x="${x}" y="${y + i * step}" width="${w}" height="${step - 2}" fill="${f}"/>`).join("");
    const fan = [34, 28, 22, 16].map(r => `<path d="M${Array.from({ length: 8 }, (_, i) => `${(347 + r * Math.cos(.3927 + i * .7854)).toFixed(1)} ${(188 + r * Math.sin(.3927 + i * .7854)).toFixed(1)}`).join("L")}Z"/>`).join("");
    const dish = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c.hi}" stroke="${c.edge}" stroke-width="1.500"/><circle cx="${x}" cy="${y}" r="${r * .35}" fill="${c.dark}"/>`;
    return `<path d="M244 90L240 60" stroke="${c.dark}" stroke-width="7"/>
      <circle cx="250" cy="40" r="35" fill="${day ? "#c6d3de" : "rgba(60,90,255,.16)"}" stroke="${day ? "#7d8791" : "#5d8bff"}" stroke-width="${day ? 3 : 5}"/><path d="M250 74L228 36" stroke="${day ? "#5b636b" : "#8fb4ff"}" stroke-width="3"/><circle cx="228" cy="36" r="4" fill="${day ? "#5b636b" : "#fff"}"/>
      <g fill="${c.low}" stroke="${c.dark}" stroke-width="1.500"><path d="M42 334L42 300L84 260L96 270L60 304L60 334ZM556 340L552 306L510 264L498 274L534 310L536 340Z"/></g>
      <path d="M63 99L192 90L168 144L7 141Z" fill="${c.side}"/><path d="M192 90L420 93L459 145L168 144Z" fill="${c.hi}"/><path d="M420 93L513 117L564 159L459 145Z" fill="${c.side}"/>
      <path d="M7 141L168 144L165 240L6 222Z" fill="${c.side}"/><path d="M168 144L459 145L456 240L165 240Z" fill="${c.face}"/><path d="M459 145L564 159L563 237L456 240Z" fill="${c.side}"/>
      <path d="M6 222L165 240L183 327L54 297Z" fill="${c.low}"/><path d="M165 240L456 240L417 332L183 327Z" fill="${c.side}"/><path d="M456 240L563 237L528 297L417 332Z" fill="${c.low}"/>
      ${box(196, 162, 24, 32)}${box(392, 162, 30, 46)}${box(250, 154, 46, 24)}${box(254, 182, 36, 26)}${box(98, 168, 18, 16)}${box(96, 196, 18, 24)}${box(122, 192, 24, 28)}${box(472, 168, 14, 50)}${box(200, 256, 26, 36)}${box(262, 258, 96, 44)}${box(384, 258, 20, 34)}${box(98, 252, 8, 34)}${box(112, 254, 8, 40)}${box(70, 106, 34, 22)}${box(134, 104, 30, 24)}${box(206, 106, 20, 16)}${box(366, 102, 24, 22)}${box(394, 104, 18, 18)}
      ${lines(48, 164, 34, 9, day ? "#dfe3e6" : "#ffb2ec")}${lines(258, 158, 30, 4, c.neon)}${lines(498, 168, 20, 10, c.neon)}${lines(530, 176, 12, 5, day ? "#dfe3e6" : "#ffb2ec")}<circle cx="272" cy="196" r="8" fill="none" stroke="${c.neon}" stroke-width="3"/>
      <g fill="none" stroke="${day ? "#6c737b" : c.pink}" stroke-width="3.400">${fan}</g><path d="M309 188H385M347 150V226M320 161L374 215M320 215L374 161" stroke="${c.face}" stroke-width="3"/><circle cx="347" cy="188" r="11" fill="${c.face}"/>
      <g fill="none" stroke="${c.pink}" stroke-width="5"><path d="M134 92L128 112L110 138L130 150L156 156L160 228L166 258M266 92L272 118L296 138H316M324 138H334M342 138H352M306 252H382V302M438 154H482M8 214L44 290M22 120L60 100M494 130L508 146L560 156"/></g><path d="M236 194h11v28h-11ZM306 160l18 -18v8l-18 18Z" fill="${c.pink}"/>
      ${dish(100, 110, 13)}${dish(306, 112, 21)}${dish(492, 122, 12)}
      <g fill="none" stroke="${c.edge}" stroke-width="${day ? 1.6 : 4}" stroke-linejoin="round"><path d="M63 99L7 141L6 222L54 297M192 90L168 144L165 240L183 327M420 93L459 145L456 240L417 332M513 117L564 159L563 237L528 297M183 327H417"/></g><path d="M7 141L168 144L459 145L564 159M6 222L165 240L456 240L563 237" fill="none" stroke="${c.dark}" stroke-width="1.500" opacity=".7"/>`;
  } },
};

// The pieces as pictures, ready to draw: PLAYA.cat.night, PLAYA.cat.day ...
const playaReady = Promise.all(Object.entries(PLAYA).flatMap(([, p]) => ["day", "night"].map(when => {
  const img = p[when] = new Image(p.w * 2, p.h * 2);
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ${p.w + 8} ${p.h + 8}" width="${p.w * 2}" height="${p.h * 2}">${p.svg(when === "day")}</svg>`);
  return img.decode();
})));
