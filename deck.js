"use strict";
// The whole deck of trading cards: a fan in the page, all 120 in a binder, and one card
// big, which tilts under the finger and turns over to its back. The pictures are cut
// from the printed sheets (cards/out/hikari-cards-bi.pdf): cards/deck/NNN.jpg, and
// tNNN.jpg for the small ones.
(() => {
  const TYPES = { Animals: ["#ff3dcb", "חיות"], Food: ["#ff8a3d", "אוכל"], Nature: ["#2fb36f", "טבע"], Symbols: ["#3d6bff", "סמלים"],
    Body: ["#ff4d4d", "גוף"], "Pop culture": ["#9b3dff", "פופ"], Things: ["#e0a800", "חפצים"] };
  const FAN = [33, 55, 1, 91, 75, 48, 106];                 // pizza, heart, cat, torii, pikachu, rainbow, rocket
  const $ = id => document.getElementById(id), el = (tag, o = {}) => Object.assign(document.createElement(tag), o);
  const he = () => LANG === "he", pad = n => String(n).padStart(3, "0"), big = n => `cards/deck/${pad(n)}.jpg`;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const name = c => he() ? c.he : c.en, label = c => he() ? `קלף ${c.he}, ${c.hp} HP` : `The ${c.en} card, ${c.hp} HP`;
  let deck = [], shown = [], kind = "", at = -1, back = false, lastFocus = null;

  const chime = up => { const P = window.Player; if (P && P.sound && !P.off && P.sound.ctx.state === "running") P.sound.chime(up ? 1 : -1); };

  // ---- the fan in the page ----
  function fan() {
    const box = $("fan");
    box.replaceChildren(...FAN.map((n, i) => {
      const c = deck[n - 1], k = i - (FAN.length - 1) / 2, b = el("button", { className: "fancard" });
      b.style.setProperty("--k", k); b.style.setProperty("--a", Math.abs(k) ** 1.6);
      b.style.zIndex = 10 - Math.abs(Math.round(k));
      b.append(el("img", { src: big(n), alt: "", width: 630, height: 882, loading: "lazy" }));
      b.setAttribute("aria-label", label(c));
      b.onclick = () => { open(); view(deck.indexOf(c), b); };
      return b;
    }));
  }

  // ---- the binder: every card ----
  function chips() {
    const all = [["", he() ? "הכול" : "All", deck.length, "#f2f0ff"], ...Object.entries(TYPES).map(([k, [col, h]]) => [k, he() ? h : k, deck.filter(c => c.type === k).length, col])];
    $("kinds").replaceChildren(...all.map(([k, text, n, col]) => {
      const b = el("button", { className: "chip" });
      b.style.setProperty("--c", col);
      b.append(el("i"), text, el("small", { textContent: n }));
      b.setAttribute("aria-pressed", k === kind);
      b.onclick = () => { kind = k; chips(); grid(true); };
      return b;
    }));
  }
  function grid(deal) {
    shown = deck.filter(c => !kind || c.type === kind);
    $("binder").replaceChildren(...shown.map((c, i) => {
      const b = el("button", { className: "slot" });
      b.append(el("img", { src: `cards/deck/t${pad(c.n)}.jpg`, alt: "", width: 250, height: 350, loading: i < 24 ? "eager" : "lazy", decoding: "async" }));
      b.setAttribute("aria-label", label(c));
      if (deal && !calm) { b.style.animationDelay = Math.min(i, 40) * 14 + "ms"; b.classList.add("deal"); }
      b.onclick = () => view(i, b);
      tilt(b, 10);
      return b;
    }));
    $("count").textContent = he() ? `${shown.length} קלפים` : `${shown.length} cards`;
  }
  function open() {
    if (!$("deck").hidden) return;
    lastFocus = document.activeElement;
    kind = ""; chips(); grid(true);
    $("deck").hidden = false; document.documentElement.classList.add("decked");
    $("deck").scrollTop = 0; $("closedeck").focus();
    chime(true);
  }
  function close() {
    if (at >= 0) { unview(); return; }
    $("deck").hidden = true; document.documentElement.classList.remove("decked");
    if (lastFocus) lastFocus.focus();
  }

  // ---- one card, big ----
  const card = $("big"), face = $("bigface");
  function view(i, from) {
    if (i < 0) return;
    const first = at < 0;
    at = i; back = false; card.classList.remove("flip");
    const c = shown[i];
    face.src = big(c.n); face.alt = label(c);
    $("bignum").textContent = he() ? `${c.he} · קלף ${c.n} מתוך 120` : `${c.en} · card ${c.n} of 120`;
    $("view").hidden = false;
    if (first && from && !calm) {                           // grow out of the card that was tapped
      const a = from.getBoundingClientRect(), b = card.getBoundingClientRect();
      card.animate([{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width})` }, { transform: "none" }],
        { duration: 380, easing: "cubic-bezier(.2,.8,.2,1)" });
    }
    [at - 1, at + 1].forEach(k => { if (shown[k]) el("img").src = big(shown[k].n); });   // the next ones are ready when you swipe
    if (first) { $("flip").focus(); chime(true); }
  }
  function unview() {
    $("view").hidden = true; at = -1;
    $("closedeck").focus();
  }
  function step(d) {
    if (at < 0) return;
    const k = (at + d + shown.length) % shown.length;
    if (!calm) card.animate([{ transform: `translateX(${d * 40}px) rotate(${d * 3}deg)`, opacity: .3 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "ease-out" });
    view(k);
    chime(d > 0);
  }
  function turn() { back = !back; card.classList.toggle("flip", back); chime(back); }

  // a card tilts toward the pointer and catches the light
  function tilt(t, deg) {
    t.addEventListener("pointermove", e => {
      if (calm || e.pointerType === "touch" && t !== card) return;
      const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      t.style.setProperty("--rx", (.5 - y) * deg + "deg"); t.style.setProperty("--ry", (x - .5) * deg + "deg");
      t.style.setProperty("--mx", x * 100 + "%"); t.style.setProperty("--my", y * 100 + "%"); t.classList.add("lit");
    });
    t.addEventListener("pointerleave", () => { t.style.setProperty("--rx", "0deg"); t.style.setProperty("--ry", "0deg"); t.classList.remove("lit"); });
  }

  // swipe for the next card, tap to turn it over
  let touch = null;
  card.addEventListener("pointerdown", e => { touch = { x: e.clientX, y: e.clientY, t: e.timeStamp }; });
  card.addEventListener("pointerup", e => {
    if (!touch) return;
    const dx = e.clientX - touch.x, dy = e.clientY - touch.y; touch = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step((dx < 0) !== he() ? 1 : -1);
    else if (Math.abs(dx) < 10 && Math.abs(dy) < 10) turn();
  });
  tilt(card, 22);
  $("flip").onclick = turn;
  $("prev").onclick = () => step(-1); $("next").onclick = () => step(1);
  $("closeview").onclick = unview;
  $("view").addEventListener("click", e => { if (e.target === $("view")) unview(); });
  $("closedeck").onclick = close;
  $("opendeck").onclick = open;
  addEventListener("keydown", e => {                         // first, so Escape doesn't also close the About page
    if ($("deck").hidden) return;
    if (e.key === "Escape") { e.stopImmediatePropagation(); e.preventDefault(); close(); }
    else if (at >= 0 && e.key.startsWith("Arrow") && !e.key.includes("Up") && !e.key.includes("Down")) { e.preventDefault(); step((e.key === "ArrowRight") !== he() ? 1 : -1); }
    else if (at >= 0 && (e.key === "Enter" || e.key === " ") && e.target === $("flip")) { e.preventDefault(); turn(); }
  }, true);

  fetch("cards/deck.json").then(r => r.json()).then(d => {
    deck = d; fan();
    addEventListener("lang", () => { if (!$("deck").hidden) { chips(); grid(false); } fan(); if (at >= 0) view(at); });
  });
})();
