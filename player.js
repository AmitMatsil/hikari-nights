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

  const make = () => {
    let off = false;                                        // the visitor muted it
    try { off = localStorage.muted === "1"; } catch (e) { /* private mode */ }
    const watchers = new Set(), tell = () => watchers.forEach(f => f());
    const me = {
      sound: null,
      get off() { return off; },                            // what the visitor chose: what the buttons show
      get quiet() { return off || !me.sound || me.sound.ctx.state !== "running"; },
      begin() {                                             // play, unless muted; safe to call again and again
        if (off) return;
        try {
          if (!me.sound) {
            // an iPhone's silent switch mutes web audio unless the page says it's playback
            if (navigator.audioSession) navigator.audioSession.type = "playback";
            me.sound = new CosmicSound(new (window.AudioContext || window.webkitAudioContext)());
            me.sound.ctx.onstatechange = tell;
            me.sound.start();
          }
          me.sound.mute(false);
          if (me.sound.ctx.state !== "running") me.sound.ctx.resume().then(tell, () => {});
        } catch (e) { me.sound = null; }                    // no sound here: everything else works the same
        tell();
      },
      toggle() {
        off = !off;
        try { off ? localStorage.muted = "1" : localStorage.removeItem("muted"); } catch (e) { /* private mode */ }
        if (!off) me.begin(); else { if (me.sound) me.sound.mute(true); tell(); }
      },
      watch(f) { watchers.add(f); return () => watchers.delete(f); },
    };
    document.addEventListener("visibilitychange", () => {   // another tab or a locked phone: pause
      if (!document.hidden) me.begin(); else if (me.sound) me.sound.ctx.suspend();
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
  for (const kind of ["pointerdown", "pointerup", "touchend", "click", "keydown"])
    document.addEventListener(kind, e => { if (player.quiet && !player.off && !onMute(e) && e.key !== "m") player.begin(); }, { capture: true, passive: true });
  if (!host && !document.hidden) player.begin();
  label();
})();
