"use strict";
// One player for every screen. Sound is on by default: it tries to play as the page
// opens, and where the browser holds it back it starts on the first tap, click or
// key press. Only the mute button turns it off, and that choice is remembered.
// The About page opens inside the timeline page (an iframe), where it uses the
// timeline's player: the music never stops.
(() => {
  const ICON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500Z" fill="currentColor"/><path class="on" d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/><path class="x" d="M16 9.500l5 5M21 9.500l-5 5"/></svg>';
  let host = null;
  try { host = parent !== self && parent.Player || null; } catch (e) { /* someone else's page around us */ }

  // Phones and tablets only let sound start inside a tap, and an iPhone can leave an
  // audio context made before that silent for good. So there it's made in the tap.
  const IPHONE = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const TOUCH = IPHONE || matchMedia("(pointer: coarse)").matches;

  // The iPhone's silent switch mutes web audio, but not a page that is playing an
  // <audio> element: a loop of silence keeps the music audible.
  function silence() {
    const n = 4000, b = new Uint8Array(44 + n * 2), v = new DataView(b.buffer), put = (o, s) => [...s].forEach((c, i) => b[o + i] = c.charCodeAt(0));
    put(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); put(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); put(36, "data"); v.setUint32(40, n * 2, true);
    const a = new Audio(URL.createObjectURL(new Blob([b], { type: "audio/wav" })));
    a.loop = true; a.setAttribute("playsinline", "");
    return a;
  }

  const make = () => {
    let off = false, carrier = null, checking = 0;          // off: the visitor muted it
    try { off = localStorage.muted === "1"; } catch (e) { /* private mode */ }
    const watchers = new Set(), tell = () => watchers.forEach(f => f());
    const me = {
      sound: null, log: [],
      note(x) { me.log.push(`${(performance.now() / 1000).toFixed(1)} ${x}`); if (me.log.length > 14) me.log.shift(); },
      get off() { return off; },                            // what the visitor chose: what the buttons show
      get quiet() { return off || !me.sound || me.sound.ctx.state !== "running"; },
      get carrier() { return carrier ? (carrier.paused ? "paused" : "playing") : "none"; },
      begin(why) {                                          // play, unless muted; safe to call again and again
        if (off) return;
        try {
          if (IPHONE) {
            if (navigator.audioSession) try { navigator.audioSession.type = "playback"; } catch (e) { /* older iOS */ }
            carrier = carrier || silence();
            if (carrier.paused) carrier.play().catch(e => me.note("carrier " + e.name));
          }
          if (!me.sound) {
            me.sound = new CosmicSound(new (window.AudioContext || window.webkitAudioContext)());
            me.sound.ctx.onstatechange = () => { me.note("state " + (me.sound && me.sound.ctx.state)); tell(); };
            me.sound.start();
            me.note("made on " + why);
          }
          me.sound.mute(false);
          if (me.sound.ctx.state !== "running") me.sound.ctx.resume().then(tell, e => me.note("resume " + e.name));
          check();
        } catch (e) { me.note("error " + e.message); me.sound = null; }   // no sound here: everything else works the same
        tell();
      },
      toggle() {
        // still held back by the browser: a tap on the speaker means "let me hear it"
        if (!off && me.quiet) { me.begin("speaker"); return; }
        off = !off;
        try { off ? localStorage.muted = "1" : localStorage.removeItem("muted"); } catch (e) { /* private mode */ }
        if (!off) me.begin("speaker"); else { if (me.sound) me.sound.mute(true); if (carrier) carrier.pause(); tell(); }
      },
      watch(f) { watchers.add(f); return () => watchers.delete(f); },
    };
    // A context can say "running" with its clock stopped. Then drop it: the next tap makes a new one.
    function check() {
      if (!TOUCH || checking) return;
      const s = me.sound, t0 = s.ctx.currentTime;
      checking = setTimeout(() => {
        checking = 0;
        if (me.sound !== s || off || document.hidden || s.ctx.currentTime > t0) return;
        me.note("stuck, " + s.ctx.state);
        clearInterval(s.timer); s.ctx.onstatechange = null; s.ctx.close().catch(() => {});
        me.sound = null; tell();
      }, 1200);
    }
    document.addEventListener("visibilitychange", () => {   // another tab or a locked phone: pause
      if (document.hidden) { if (me.sound) me.sound.ctx.suspend(); if (carrier) carrier.pause(); }
      else if (me.sound || !TOUCH) me.begin("return");
    });
    return me;
  };
  const player = window.Player = host || make();

  const label = () => document.querySelectorAll(".mutebtn").forEach(b => {
    const say = t(player.off ? "Turn sound on" : "Mute");
    if (!b.firstElementChild) b.innerHTML = ICON;
    b.title = say; b.setAttribute("aria-label", say); b.classList.toggle("off", player.off);
  });
  const stop = player.watch(label);
  addEventListener("pagehide", () => { if (host) stop(); });
  addEventListener("lang", label);
  const onMute = e => e.target.closest && e.target.closest(".mutebtn");
  document.addEventListener("click", e => { if (onMute(e)) player.toggle(); }, true);
  for (const kind of ["touchend", "click", "keydown"])
    document.addEventListener(kind, e => { if (player.quiet && !player.off && !onMute(e) && e.key !== "m") player.begin(kind); }, { capture: true, passive: true });
  if (!host && !TOUCH && !document.hidden) player.begin("load");
  label();

  // Add ?sound to the address to see what the sound is doing (for a phone nobody can plug in)
  if (!host && /[?&]sound\b/.test(location.search)) {
    const box = document.createElement("pre");
    box.style.cssText = "position:fixed;left:6px;right:6px;bottom:6px;z-index:99;margin:0;padding:8px 10px;background:rgba(0,0,0,.86);color:#7dffb2;font:12px/1.4 monospace;white-space:pre-wrap;pointer-events:none;border-radius:8px";
    document.body.append(box);
    let ear = null, of = null;
    setInterval(() => {
      const s = player.sound;
      if (s && of !== s) { of = s; ear = s.ctx.createAnalyser(); ear.fftSize = 2048; s.master.connect(ear); }
      const a = new Float32Array(2048); if (s) ear.getFloatTimeDomainData(a);
      box.textContent = `sound ${s ? s.ctx.state : "not made"} · clock ${s ? s.ctx.currentTime.toFixed(1) : "-"} · level ${Math.max(...a.map(Math.abs)).toFixed(3)} · gain ${s ? s.master.gain.value.toFixed(2) : "-"} · ${s ? s.ctx.sampleRate : "-"} Hz\n`
        + `muted ${player.off} · carrier ${player.carrier} · session ${navigator.audioSession ? navigator.audioSession.type : "n/a"} · iphone ${IPHONE} · touch ${TOUCH}\n`
        + `${(navigator.userAgent.match(/(OS|Version|CriOS|Chrome)[ /][\d_.]+/g) || []).join(" ")}\n${player.log.join("\n")}`;
    }, 400);
  }
})();
