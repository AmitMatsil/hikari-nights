"use strict";
// Space ambience made live with Web Audio: a low drone, slow drifting chords, a
// wind that rises while you travel through time, rare far-away notes, and a soft
// swell when a drawing is finished. No files, so no music rights.
// Most of it sits between 250 and 2000 Hz on purpose: earbuds, laptops and phones
// barely play the deep end. sound-check.html measures that, offline.
class CosmicSound {
  constructor(ctx) {
    this.ctx = ctx;
    this.level = 1.1;
    this.day = 0;
    this.lastSwell = -9;
    this.chord = 0;
    const c = ctx, t = c.currentTime;
    this.master = c.createGain();
    this.master.gain.value = 0;
    const limit = c.createDynamicsCompressor();
    limit.threshold.value = -14; limit.ratio.value = 8;
    this.master.connect(limit).connect(c.destination);

    // a hall the size of a desert: seven seconds of fading noise
    const len = c.sampleRate * 7, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0, lp = 0; i < len; i++) {
        const k = i / len;
        lp += ((Math.random() * 2 - 1) - lp) * (.5 - .42 * k);     // the tail gets darker
        d[i] = lp * Math.pow(1 - k, 2.6) * Math.min(1, i / 900);
      }
    }
    const hall = c.createConvolver(); hall.buffer = ir;
    this.hall = c.createGain(); this.hall.gain.value = .9;
    this.hall.connect(hall).connect(this.master);
    this.dry = c.createGain(); this.dry.gain.value = .5;
    this.dry.connect(this.master);

    this.tone = c.createBiquadFilter();                             // opens toward daylight
    this.tone.type = "lowpass"; this.tone.frequency.value = 1500; this.tone.Q.value = .6;
    this.tone.connect(this.hall); this.tone.connect(this.dry);

    for (const [f, g] of [[55, .06], [55.17, .05], [110.2, .05], [220.3, .05], [329.8, .03], [440.7, .018]]) {   // drone on A
      const o = c.createOscillator(), a = c.createGain();
      o.frequency.value = f; a.gain.value = g;
      this.lfo(.03 + f / 4000, g * .4, a.gain);
      o.connect(a).connect(this.dry); o.start(t);
    }

    const n = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), nd = n.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const noise = c.createBufferSource(); noise.buffer = n; noise.loop = true;
    this.windBand = c.createBiquadFilter(); this.windBand.type = "bandpass";
    this.windBand.frequency.value = 620; this.windBand.Q.value = 1.4;
    this.lfo(.05, 240, this.windBand.frequency);
    this.wind = c.createGain(); this.wind.gain.value = .05;
    noise.connect(this.windBand).connect(this.wind).connect(this.hall);
    noise.start(t);
  }

  lfo(hz, depth, param) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.frequency.value = hz; g.gain.value = depth;
    o.connect(g).connect(param); o.start();
  }

  note(f, at, attack, hold, release, gain, type, out) {
    const c = this.ctx, a = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : null;
    a.gain.setValueAtTime(0, at);
    a.gain.linearRampToValueAtTime(gain, at + attack);
    a.gain.setValueAtTime(gain, at + attack + hold);
    a.gain.exponentialRampToValueAtTime(.0001, at + attack + hold + release);
    for (const cents of [-6, 6]) {
      const o = c.createOscillator();
      o.type = type; o.frequency.value = f; o.detune.value = cents;
      o.connect(a); o.start(at); o.stop(at + attack + hold + release + .1);
    }
    if (p) { p.pan.value = Math.random() * 1.4 - .7; a.connect(p).connect(out); } else a.connect(out);
  }

  // Am9, Fmaj7, Cmaj9, Em7: all share notes with A minor pentatonic
  chordAt(at) {
    const chords = [[110, 164.81, 246.94, 261.63], [87.31, 174.61, 220, 329.63], [130.81, 196, 293.66, 329.63], [82.41, 164.81, 196, 293.66]];
    const c = chords[this.chord++ % 4];
    this.note(c[0], at, 5, 6, 8, .03, "sawtooth", this.tone);
    for (const f of c.slice(1)) this.note(f * 2, at, 5, 6, 8, .034, "sawtooth", this.tone);
  }

  starAt(at) {
    const f = [880, 1046.5, 1318.5, 1568, 1760][Math.random() * 5 | 0];
    // a far-away bell with two fading echoes
    for (const [wait, g] of [[0, 1], [.75, .5], [1.5, .25]]) this.note(f, at + wait, .03, .02, 3, (.05 + .02 * this.day) * g, "sine", this.hall);
  }

  // Schedules everything up to `until` (offline tests pass the whole length)
  schedule(until) {
    while (this.nextChord < until) { this.chordAt(this.nextChord); this.nextChord += 13; }
    while (this.nextStar < until) { this.starAt(this.nextStar); this.nextStar += 3 + Math.random() * 4; }
  }

  start() {
    const t = this.ctx.currentTime;
    this.nextChord = t + .1; this.nextStar = t + 4;
    this.master.gain.setValueAtTime(0, t);
    this.master.gain.linearRampToValueAtTime(this.level, t + .8);
    this.hushed = false;
    // a rising chord straight away, so you know the sound is on
    [440, 523.25, 659.25, 880, 1318.5].forEach((f, i) => this.note(f, t + .1 + i * .28, .25, .3, 4, .07, "triangle", this.hall));
    this.schedule(t + 3);
    this.timer = setInterval(() => this.schedule(this.ctx.currentTime + 3), 1000);
  }

  // Moving the timeline brushes a row of glass chimes: up the scale going forward,
  // down going back, far apart enough to stay calm however fast the hand is.
  chime(direction) {
    const t = this.ctx.currentTime;
    if (this.ctx.state !== "running" || t - (this.lastChime || 0) < .16) return;
    this.lastChime = t;
    const scale = [440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
    this.step = ((this.step === undefined ? 3 : this.step) + (direction > 0 ? 1 : -1) + scale.length) % scale.length;
    const f = scale[this.step];
    this.note(f, t, .025, .02, 2.6, .042, "sine", this.hall);
    this.note(f * 2.76, t, .01, .01, .7, .006, "sine", this.hall);
  }

  mute(on) {
    if (on === this.hushed) return;                                 // already so: leave the fade alone
    this.hushed = on;
    const g = this.master.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(on ? 0 : this.level, t + (on ? .3 : .9));
  }

  daylight(d) {
    if (Math.abs(d - this.day) < .02) return;
    this.day = d;
    this.tone.frequency.setTargetAtTime(1500 + 1300 * d, this.ctx.currentTime, 1.5);
  }

  travel(v) {
    if (v < .01 && !this.moving) return;
    this.moving = v >= .01;
    this.wind.gain.setTargetAtTime(.05 + .3 * v, this.ctx.currentTime, .25);
  }

  swell(colour) {                                                   // each colour has its own note
    const t = this.ctx.currentTime;
    if (t - this.lastSwell < 2) return;
    this.lastSwell = t;
    const f = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 196, 659.25][colour % 10];
    this.note(f * 2, t, .5, .2, 3.5, .07, "triangle", this.hall);
    this.note(f * 3, t + .25, .7, .1, 3.5, .03, "sine", this.hall);
  }
}
