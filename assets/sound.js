/* Мөнгөн үдэш — all sound is synthesised here with Web Audio (no audio files, no copyrighted music).
   The only melody is "Jingle Bells" (J. L. Pierpont, 1857), which is in the public domain.
   Browsers allow sound only after the viewer touches the page, so SND.unlock() runs on the first tap/key. */
(function () {
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null, master = null, noiseBuf = null, musicBus = null, musicTimer = 0, musicOn = false;
  let muted = false;
  try { muted = localStorage.getItem('mu26_mute') === '1'; } catch (e) {}

  function init() {
    if (ctx || !AC) return ctx;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9;
    master.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }
  function unlock() { init(); if (ctx && ctx.state === 'suspended') ctx.resume(); }
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, unlock, { capture: true, passive: true }));
  const ready = () => { init(); return ctx && ctx.state !== 'closed'; };
  const now = () => ctx.currentTime;
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);   // MIDI note → Hz

  /* ── building blocks ─────────────────────────────── */
  function bell(t, f, dur, vol, out) {
    const car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain();
    car.type = 'sine'; car.frequency.value = f;
    mod.type = 'sine'; mod.frequency.value = f * 3.5;
    mg.gain.setValueAtTime(f * 2.2, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + dur);
    mod.connect(mg); mg.connect(car.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    car.connect(g); g.connect(out || master);
    car.start(t); mod.start(t); car.stop(t + dur + 0.05); mod.stop(t + dur + 0.05);
  }
  function noise(t, dur, vol, type, freq, q, out) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = type || 'highpass'; f.frequency.value = freq || 6000; f.Q.value = q || 0.7;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out || master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
    return f;
  }
  function tone(t, f, dur, vol, type, cutoff, out) {
    const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = type || 'sawtooth'; o.frequency.value = f;
    fl.type = 'lowpass'; fl.frequency.setValueAtTime(cutoff * 0.4, t); fl.frequency.linearRampToValueAtTime(cutoff, t + 0.06); fl.frequency.exponentialRampToValueAtTime(cutoff * 0.5, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.04); g.gain.setValueAtTime(vol, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(fl); fl.connect(g); g.connect(out || master); o.start(t); o.stop(t + dur + 0.05);
  }

  /* ── effects ─────────────────────────────────────── */
  const SND = {
    unlock,
    get muted() { return muted; },
    setMuted(m) {
      muted = !!m; try { localStorage.setItem('mu26_mute', muted ? '1' : '0'); } catch (e) {}
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, now(), 0.05);
    },
    chime() { if (!ready()) return; const t = now(); [84, 88, 91, 96, 100].forEach((n, i) => bell(t + i * 0.07, hz(n), 1.6, 0.16)); },
    shimmer(len) {
      if (!ready()) return; const t = now(), L = len || 1.4, scale = [96, 98, 100, 103, 105, 108, 110];
      for (let i = 0; i < 18; i++) bell(t + Math.random() * L, hz(scale[i % scale.length]), 0.9, 0.05 + Math.random() * 0.05);
      noise(t, L, 0.05, 'highpass', 9000);
    },
    whoosh() {
      if (!ready()) return; const t = now();
      const f = noise(t, 0.9, 0.35, 'bandpass', 400, 1.2);
      f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(5000, t + 0.8);
    },
    pop() { if (!ready()) return; const t = now(); tone(t, 140, 0.18, 0.4, 'sine', 600); noise(t, 0.08, 0.25, 'highpass', 2500); },
    tick(p) { if (!ready()) return; const t = now(); bell(t, 1400 + (p || Math.random()) * 900, 0.12, 0.09); },
    roll(on) {
      if (!ready()) return;
      if (on) {
        if (SND._roll) return;
        const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
        s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.8;
        g.gain.value = 0.0001; g.gain.exponentialRampToValueAtTime(0.18, now() + 0.4);
        lfo.frequency.value = 18; lg.gain.value = 0.07; lfo.connect(lg); lg.connect(g.gain);
        s.connect(f); f.connect(g); g.connect(master); s.start(); lfo.start();
        SND._roll = { s, g, lfo };
      } else if (SND._roll) {
        const r = SND._roll; SND._roll = null;
        r.g.gain.cancelScheduledValues(now()); r.g.gain.setTargetAtTime(0.0001, now(), 0.04);
        setTimeout(() => { try { r.s.stop(); r.lfo.stop(); } catch (e) {} }, 300);
      }
    },
    fanfare() {
      if (!ready()) return; const t = now();
      // timpani + cymbal
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.5);
      g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9); o.connect(g); g.connect(master); o.start(t); o.stop(t + 1);
      noise(t, 2.2, 0.16, 'highpass', 5000);
      // brass call: G4 C5 E5 | G5 ... then C major chord
      [[67, 0, .16], [72, .16, .16], [76, .32, .16], [79, .48, .5]].forEach(([n, d, l]) => { tone(t + d, hz(n), l + .1, .16, 'sawtooth', 2600); tone(t + d, hz(n - 12), l + .1, .08, 'square', 1400); });
      [60, 64, 67, 72, 76].forEach(n => tone(t + 1.0, hz(n), 1.6, .09, 'sawtooth', 2200));
      noise(t + 1.0, 2.4, 0.14, 'highpass', 6000);
      [84, 88, 91, 96].forEach((n, i) => bell(t + 1.0 + i * 0.08, hz(n), 1.8, 0.12));
    },
    /* Jingle Bells chorus — public domain (1857). */
    music(on) {
      if (!ready()) return false;
      if (on === undefined) on = !musicOn;
      if (!on) {
        musicOn = false; clearTimeout(musicTimer);
        if (musicBus) { const b = musicBus; b.gain.setTargetAtTime(0.0001, now(), 0.15); setTimeout(() => b.disconnect(), 900); musicBus = null; }
        return false;
      }
      if (musicOn) return true;
      musicOn = true; musicBus = ctx.createGain(); musicBus.gain.value = 0.55; musicBus.connect(master);
      const q = 0.3;  // seconds per beat
      const A = [[76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, .5], [76, 4]];
      const B1 = [[77, 1], [77, 1], [77, 1.5], [77, .5], [77, 1], [76, 1], [76, 1], [76, .5], [76, .5], [76, 1], [74, 1], [74, 1], [76, 1], [74, 2], [79, 2]];
      const B2 = [[77, 1], [77, 1], [77, 1.5], [77, .5], [77, 1], [76, 1], [76, 1], [76, .5], [76, .5], [79, 1], [79, 1], [77, 1], [74, 1], [72, 4]];
      const melody = A.concat(B1, A, B2);
      const chords = [48, 48, 48, 48, 53, 48, 55, 55, 48, 48, 48, 48, 53, 48, 55, 48]; // one root per bar (C C C C F C G G …)
      function loop(start) {
        if (!musicOn || !musicBus) return;
        let t = start;
        for (const [n, d] of melody) { bell(t, hz(n), Math.max(0.5, d * q * 1.6), 0.13, musicBus); t += d * q; }
        chords.forEach((r, i) => {
          const bt = start + i * 4 * q;
          bell(bt, hz(r), 1.4, 0.07, musicBus); bell(bt + 2 * q, hz(r + 7), 1.0, 0.05, musicBus);
          for (let b = 0; b < 8; b++) noise(bt + b * q / 2, 0.09, b % 2 ? 0.03 : 0.05, 'highpass', 7000, 0.7, musicBus);
        });
        const len = t - start;
        musicTimer = setTimeout(() => loop(start + len), Math.max(0, (start + len - now() - 0.4) * 1000));
      }
      loop(now() + 0.1);
      return true;
    },
    /* one bright phrase of the chorus ("Jingle bells, jingle bells, jingle all the way") */
    phrase() {
      if (!ready()) return; const t0 = now() + 0.05, q = 0.26;
      let t = t0;
      [[76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, .5], [76, 3]].forEach(([n, d]) => { bell(t, hz(n), Math.max(.5, d * q * 1.8), .15); bell(t, hz(n - 12), Math.max(.5, d * q * 1.6), .05); t += d * q; });
      for (let b = 0; b < 26; b++) noise(t0 + b * q / 2, 0.09, b % 2 ? 0.035 : 0.06, 'highpass', 7000);
      [60, 64, 67].forEach(n => bell(t0, hz(n), 2.2, .05));
    },
    get playing() { return musicOn; }
  };

  /* A small round mute/music button any page can drop in: SND.button(el, { music: true }) */
  SND.button = function (el, o) {
    o = o || {};
    const ICON = {
      off: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
      on: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19.5 5.5a9 9 0 0 1 0 13"/></svg>',
      note: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>'
    };
    function paint() { el.innerHTML = muted ? ICON.off : (o.music && musicOn ? ICON.note : ICON.on); el.setAttribute('aria-label', muted ? 'Дуу асаах' : 'Дуу унтраах'); el.setAttribute('aria-pressed', String(!muted)); }
    el.addEventListener('click', () => {
      unlock();
      if (o.music) {
        if (muted) { SND.setMuted(false); SND.music(true); }
        else if (musicOn) { SND.music(false); SND.setMuted(true); }
        else SND.music(true);
      } else SND.setMuted(!muted);
      paint();
    });
    paint();
    return paint;
  };
  window.SND = SND;
})();
