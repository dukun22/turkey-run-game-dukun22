// TRAudio — synthesized Web Audio sounds for Turkey Run. No audio files:
// every sound is built from oscillators and filtered noise at run time.
'use strict';

var TRAudio = (function () {
  var ctx = null;
  var master = null;
  var muted = false;

  // Create the audio context lazily, on the first user gesture if possible.
  // Headless or gesture-less calls must never throw: everything is guarded.
  function ensure() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    } catch (e) {
      ctx = null;
    }
    return ctx;
  }

  // One oscillator note with an optional pitch slide.
  function tone(freq, dur, type, vol, delay, slideTo) {
    if (muted) return;
    var c = ensure();
    if (!c || !master) return;
    try {
      var t0 = c.currentTime + (delay || 0);
      var osc = c.createOscillator();
      var g = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch (e) { /* sound is decoration; never break the game */ }
  }

  // A burst of filtered noise (hiss, thud body, footsteps).
  function noiseBurst(dur, vol, filterFreq, delay, type) {
    if (muted) return;
    var c = ensure();
    if (!c || !master) return;
    try {
      var t0 = c.currentTime + (delay || 0);
      var len = Math.max(1, Math.floor(c.sampleRate * dur));
      var buf = c.createBuffer(1, len, c.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = c.createBufferSource();
      src.buffer = buf;
      var filter = c.createBiquadFilter();
      filter.type = type || 'bandpass';
      filter.frequency.value = filterFreq || 1200;
      filter.Q.value = 0.8;
      var g = c.createGain();
      g.gain.setValueAtTime(vol || 0.2, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(master);
      src.start(t0);
    } catch (e) { /* decoration only */ }
  }

  // --- the named sounds -------------------------------------------------

  // The turkey's gobble: three quick descending clucks.
  function gobble() {
    tone(620, 0.09, 'square', 0.22, 0, 380);
    tone(540, 0.09, 'square', 0.22, 0.1, 330);
    tone(470, 0.14, 'square', 0.24, 0.2, 260);
  }

  // A soft running step, alternating pitch so it never drones.
  var stepHigh = false;
  function step() {
    stepHigh = !stepHigh;
    noiseBurst(0.05, 0.10, stepHigh ? 900 : 650, 0, 'lowpass');
  }

  // Oven flames: a longer airy hiss.
  function hiss() {
    noiseBurst(0.45, 0.16, 3200, 0, 'highpass');
  }

  // A hit: low thud plus a startled squawk.
  function thud() {
    tone(140, 0.18, 'sine', 0.5, 0, 55);
    noiseBurst(0.12, 0.22, 500, 0, 'lowpass');
    tone(760, 0.12, 'square', 0.18, 0.02, 420);
  }

  // The farmer is close: two urgent notes.
  function alarm() {
    tone(880, 0.1, 'triangle', 0.25, 0);
    tone(660, 0.14, 'triangle', 0.25, 0.12);
  }

  // A picked-up snack: a bright pop.
  function pop() {
    tone(980, 0.07, 'sine', 0.25, 0, 1500);
  }

  // Escaped! An ascending little fanfare.
  function jingle() {
    var notes = [523, 659, 784, 1047, 1319];
    for (var i = 0; i < notes.length; i++) {
      tone(notes[i], 0.22, 'triangle', 0.3, i * 0.13);
    }
    tone(1568, 0.5, 'triangle', 0.22, 0.68);
  }

  // Caught: a short descending sigh.
  function caughtSound() {
    tone(392, 0.25, 'sawtooth', 0.16, 0, 300);
    tone(311, 0.3, 'sawtooth', 0.16, 0.24, 220);
    tone(233, 0.5, 'sawtooth', 0.16, 0.5, 150);
  }

  return {
    unlock: ensure,
    gobble: gobble,
    step: step,
    hiss: hiss,
    thud: thud,
    alarm: alarm,
    pop: pop,
    jingle: jingle,
    caughtSound: caughtSound,
    toggleMute: function () { muted = !muted; return muted; }
  };
})();

window.TRAudio = TRAudio;
