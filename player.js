"use strict";
// One player for every screen. The sound plays everywhere unless the visitor muted
// it, and that choice is remembered. Browsers hold sound back until the first click
// or key press, so it starts on that. The About page opens inside the timeline page
// (an iframe), where it uses the timeline's player: the music never stops.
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
      get quiet() { return off || !me.sound || me.sound.ctx.state !== "running"; },
      begin() {                                             // play, unless muted; safe to call again and again
        if (off) return;
        try {
          if (!me.sound) {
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
        off = !me.quiet;
        try { off ? localStorage.muted = "1" : localStorage.removeItem("muted"); } catch (e) { /* private mode */ }
        if (off) { me.sound.mute(true); tell(); } else me.begin();
      },
      watch(f) { watchers.add(f); return () => watchers.delete(f); },
    };
    document.addEventListener("visibilitychange", () => {   // another tab or a locked phone: pause
      if (!me.sound) return;
      if (document.hidden) me.sound.ctx.suspend(); else if (!off) me.begin();
    });
    return me;
  };
  const player = window.Player = host || make();

  const label = () => document.querySelectorAll(".mutebtn").forEach(b => {
    const say = t(player.quiet ? "Turn sound on" : "Mute");
    if (!b.firstElementChild) b.innerHTML = ICON;
    b.title = say; b.setAttribute("aria-label", say); b.classList.toggle("off", player.quiet);
  });
  const stop = player.watch(label);
  addEventListener("pagehide", () => { if (host) stop(); });
  addEventListener("lang", label);
  document.addEventListener("click", e => {
    if (e.target.closest(".mutebtn")) player.toggle(); else if (player.quiet) player.begin();
  }, true);
  document.addEventListener("keydown", e => { if (player.quiet && e.key !== "m" && !e.target.closest(".mutebtn")) player.begin(); }, true);
  label();
})();
