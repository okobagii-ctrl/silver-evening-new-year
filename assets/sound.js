/* Мөнгөн үдэш — sound.
   • Background music everywhere: "Countdown" (Christmas Music by Infraction, assets/countdown.mp3), looped without a gap
     and coloured a little differently for each place (guest phone, entrance board, prize-draw screen).
   • Effects and the prize-draw music are synthesised here with Web Audio and written for this site.
   • "Jingle Bells" (J. L. Pierpont, 1857, public domain) is kept only as a fallback if the mp3 cannot load.
   Browsers allow sound only after the viewer touches the page, so SND.unlock() runs on the first tap/key. */
(function () {
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null, master = null, noiseBuf = null, musicBus = null, musicTimer = 0, musicOn = false;
  let trOn = false;
  let muted = false;
  try { muted = localStorage.getItem('mu26_mute') === '1'; } catch (e) {}

  function init() {
    if (ctx || !AC) return ctx;
    // 'playback' asks for larger audio buffers: a little more delay, but no crackling on weak Android screens
    try { ctx = new AC({ latencyHint: 'playback' }); } catch (e) { ctx = new AC(); }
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
      for (let i = 0; i < 8; i++) bell(t + Math.random() * L, hz(scale[i % scale.length]), 0.9, 0.06 + Math.random() * 0.05);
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
    /* Jingle Bells chorus — public domain (1857). Fallback only. */
    jingle(on) {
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
    get playing() { return musicOn || trOn; }
  };

  /* ── Background track: "Countdown" ───────────────────────────────────────────
     The song is in C major at 122 BPM. Bars 9–48 (19.76 s → 59.11 s, exactly 80 beats) repeat with a short
     equal-power crossfade, so it plays on for as long as needed. Each place gets its own colour. */
  // cd: the Countdown song (loops bars 9–48). xm: the draw track, looped whole on a beat boundary (A = 0, lead = 0).
  const TRACKS = {
    cd: { url: 'assets/countdown.mp3', A: 19.761, B: 59.107, lead: 0.45, xf: 0.45, beat: 0.491825, beat0: 0.088 },
    xm: { url: 'assets/draw.mp3', A: 0, B: 73.932, lead: 0, xf: 0.45, beat: 0.412869, beat0: 1.68 }
  };
  let TR = TRACKS.cd;
  const MODES = {
    guest: { vol: 0.62, lp: 20000, hs: 0, wet: 0.0 },     // the song as it is
    board: { vol: 0.40, lp: 2300, hs: -2, wet: 0.25 },    // soft and warm in the background at the door
    greet: { vol: 0.78, lp: 16000, hs: 2.5, wet: 0.12 },  // opens up bright while a guest is greeted
    draw: { vol: 0.80, lp: 20000, hs: 3.5, wet: 0.38 }    // big and bright in the hall
  };
  const bufs = {}, trLoading = {};
  let trName = 'cd', trNodes = null, trTimer = 0, trNext = 0, trMode = 'guest', trDuck = false, trSegs = [], trFail = false;
  const UP = new Float32Array(64), DOWN = new Float32Array(64);
  for (let i = 0; i < 64; i++) { const x = i / 63; UP[i] = Math.sin(x * Math.PI / 2); DOWN[i] = Math.cos(x * Math.PI / 2); }
  function trChain() {
    if (trNodes) return trNodes;
    // a light hall echo (one delay line) instead of a reverb: it costs almost nothing on weak devices
    const input = ctx.createGain(), lp = ctx.createBiquadFilter(), hs = ctx.createBiquadFilter(), out = ctx.createGain(), dl = ctx.createDelay(1), fb = ctx.createGain(), dlp = ctx.createBiquadFilter(), wet = ctx.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 20000; lp.Q.value = 0.5;
    hs.type = 'highshelf'; hs.frequency.value = 5000; hs.gain.value = 0;
    dl.delayTime.value = 0.123; fb.gain.value = 0.32; dlp.type = 'lowpass'; dlp.frequency.value = 2600;
    out.gain.value = 0.0001; wet.gain.value = 0;
    input.connect(lp); lp.connect(hs); hs.connect(out); out.connect(master);
    out.connect(dl); dl.connect(dlp); dlp.connect(fb); fb.connect(dl); dlp.connect(wet); wet.connect(master);
    return (trNodes = { input, lp, hs, out, wet });
  }
  function trApply(tc) {
    if (!trNodes) return; const m = MODES[trMode] || MODES.guest, t = now(), c = tc || 0.5;
    trNodes.out.gain.setTargetAtTime(trOn && !trDuck ? m.vol : 0.0001, t, c);
    trNodes.lp.frequency.setTargetAtTime(m.lp, t, c); trNodes.hs.gain.setTargetAtTime(m.hs, t, c); trNodes.wet.gain.setTargetAtTime(m.wet, t, c);
  }
  function trLoad(name) {
    name = name || trName; const cfg = TRACKS[name];
    if (bufs[name]) return Promise.resolve(bufs[name]);
    if (!trLoading[name]) trLoading[name] = fetch(cfg.url).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
      .then(ab => new Promise((res, rej) => { const p = ctx.decodeAudioData(ab, res, rej); if (p && p.catch) p.catch(rej); }))
      .then(b => (bufs[name] = b)).catch(e => { trLoading[name] = null; throw e; });
    return trLoading[name];
  }
  // switch the song (the old one fades out quickly); the new one starts from its own beginning
  function trSwitch(name) {
    if (name === trName) return;
    const old = trSegs.slice(); trSegs = []; clearTimeout(trTimer);
    old.forEach(x => { try { x.g.gain.setTargetAtTime(0.0001, now(), 0.04); } catch (e) {} setTimeout(() => { try { x.src.stop(); } catch (e) {} }, 300); });
    trName = name; TR = TRACKS[name];
  }
  // one pass through [from, B]; returns the time the next pass must start (A − xf) so both meet at A ≡ B
  function trSeg(when, from, fadeIn) {
    const src = ctx.createBufferSource(), g = ctx.createGain(), dur = TR.B - from;
    src.buffer = bufs[trName]; src.connect(g); g.connect(trChain().input);
    if (fadeIn) g.gain.setValueCurveAtTime(UP, when, TR.xf); else g.gain.setValueAtTime(1, when);
    g.gain.setValueCurveAtTime(DOWN, when + dur - TR.xf, TR.xf);
    src.start(when, from, dur); src.stop(when + dur + 0.05);
    const seg = { src, g, when, from }; trSegs.push(seg);
    src.onended = () => { trSegs = trSegs.filter(x => x !== seg); try { g.disconnect(); } catch (e) {} };
    return when + dur - TR.xf;
  }
  function trPump() {
    clearTimeout(trTimer); if (!trOn || !bufs[trName]) return;
    while (trNext < now() + 50) trNext = trSeg(trNext, TR.A - TR.lead, true);
    trTimer = setTimeout(trPump, 12000);
  }
  function trStart() {
    if (trSegs.length) { trPump(); return; }
    trChain(); trNext = trSeg(now() + 0.08, 0, false); trPump(); trApply(0.8);
  }
  function trStop() {
    trOn = false; clearTimeout(trTimer); if (!trNodes) return; trApply(0.25);
    const old = trSegs.slice(); setTimeout(() => { if (trOn) return; old.forEach(x => { try { x.src.stop(); } catch (e) {} }); }, 1500);
    trSegs = [];
  }
  Object.assign(SND, {
    /* fetch and decode the song early (before the first tap), so nothing heavy happens while effects play */
    preload() { if (!AC || trFail) return; try { init(); trLoad('cd').catch(() => {}); trLoad('xm').catch(() => {}); } catch (e) {} },
    /* Background song in a given place: 'guest' | 'board' | 'greet' | 'draw'. Safe to call again to change the colour. */
    track(mode) {
      if (mode) trMode = mode;
      const want = trMode === 'draw' ? 'xm' : 'cd';
      if (!ready()) return Promise.resolve(false);
      if (trFail) { musicOn || SND.jingle(true); return Promise.resolve(false); }
      trOn = true; trDuck = false; trApply();
      trSwitch(want);
      return trLoad(want).then(() => { if (trOn && trName === want) { trStart(); trApply(); } return true; })
        .catch(() => { trFail = true; trOn = false; if (!muted) SND.jingle(true); return false; });
    },
    trackMode(mode, tc) { trMode = mode; trApply(tc); },
    duck(on, tc) { trDuck = !!on; trApply(tc || (on ? 0.25 : 1.2)); },
    music(on) {
      if (on === undefined) on = !SND.playing;
      if (on) return SND.track();
      trStop(); SND.jingle(false); return false;
    },
    /* beat number of the background song right now (−1 if silent) — lets lights pulse on the beat */
    beat() {
      if (!trOn || !ctx || !trSegs.length) return -1;
      const t = now() - (ctx.outputLatency || ctx.baseLatency || 0);
      let seg = null; for (const x of trSegs) if (x.when <= t && (!seg || x.when > seg.when)) seg = x;
      if (!seg) return -1;
      const pos = seg.from + (t - seg.when);
      return Math.floor((pos - TR.beat0) / TR.beat);
    },
    /* a bright bell glissando that sits on top of the song (C major) */
    sparkle(vol) {
      if (!ready()) return; const t = now(), v = vol || 0.11;
      [72, 76, 79, 84, 88, 91, 96, 100].forEach((n, i) => bell(t + i * 0.055, hz(n), 1.5, v * (0.7 + i * 0.05)));
      noise(t, 1.2, 0.04, 'highpass', 9000);
    },
    /* soft "pa-pam" when the invitation card comes up */
    reveal() {
      if (!ready()) return; const t = now();
      [[60, 0], [67, 0], [72, 0], [76, 0.16], [79, 0.16], [84, 0.16]].forEach(([n, d]) => bell(t + d, hz(n), 2.4, 0.07));
      tone(t, hz(48), 1.6, 0.08, 'triangle', 900);
    }
  });

  /* ── Prize-draw music (written for this site) ───────────────────────────────
     Every step of the name roulette is one note: arpeggios over Am–F–C–G, kick on each 4th step, clap on the 8th,
     a rising swell, and a slow-down (ritardando) as the winner approaches. Lights use the same clock. */
  function kick(t, v, out) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    o.connect(g); g.connect(out || master); o.start(t); o.stop(t + 0.36);
  }
  function tom(t, f, v, out) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    o.connect(g); g.connect(out || master); o.start(t); o.stop(t + 0.65);
  }
  const PROG = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62], [57, 60, 64], [53, 57, 60], [50, 53, 57], [55, 59, 62]]; // Am F C G Am F Dm G
  const ARP = [0, 1, 2, 3, 2, 1, 2, 3];
  /* plan the steps: n steps, returns absolute times (audio clock) */
  function plan(n, t0) {
    const T = [], a = 0.072, b = 0.48, p = 3.1; let t = t0;
    for (let i = 0; i < n; i++) { T.push(t); t += a + b * Math.pow(i / (n - 1), p); }
    return T;
  }
  SND.roulette = function (n, onStep, onDone) {
    const audio = ready() && ctx.state === 'running';
    const clock = audio ? () => ctx.currentTime : () => performance.now() / 1000;
    const T = plan(n, clock() + 0.15);
    const end = T[n - 1];
    let bus = null, k = 0, sched = 0;
    // notes are created just before they are due (look-ahead 0.3 s), never all at once — keeps weak devices smooth
    function note(i) {
      const t = T[i], iv = i < n - 1 ? T[i + 1] - t : 0.8, last = i >= n - 8;
      const ch = last ? PROG[7] : PROG[Math.floor(i / 8) % 8];
      const tones = [ch[0], ch[1], ch[2], ch[0] + 12];
      bell(t, hz(tones[ARP[i % 8]] + 12), Math.min(0.8, 0.22 + iv * 2), 0.12 + (i / n) * 0.05, bus);
      if (i % 2 === 0 || iv > 0.12) noise(t, 0.03, 0.04, 'highpass', 8500, 0.7, bus);
      if (i % 4 === 0) kick(t, 0.75, bus);
      if (i % 8 === 4 && !last) noise(t, 0.1, 0.11, 'bandpass', 1600, 0.9, bus);
      if (i % 8 === 0 && !last) { tone(t, hz(ch[0] - 12), Math.min(2.2, iv * 8.5), 0.12, 'sawtooth', 520, bus); tone(t, hz(ch[1] + 12), Math.min(2.2, iv * 8.5), 0.03, 'sawtooth', 1400, bus); }
      if (last) tom(t, hz(43 + (i - (n - 8))), 0.4, bus);
    }
    if (audio) {
      bus = ctx.createGain(); bus.gain.value = 0.95; bus.connect(master);
      const sw = ctx.createBufferSource(), sf = ctx.createBiquadFilter(), sg = ctx.createGain();
      sw.buffer = noiseBuf; sw.loop = true; sf.type = 'bandpass'; sf.Q.value = 1.4;
      sf.frequency.setValueAtTime(350, T[0]); sf.frequency.exponentialRampToValueAtTime(5200, end);
      sg.gain.setValueAtTime(0.0001, T[0]); sg.gain.exponentialRampToValueAtTime(0.08, end - 0.05); sg.gain.exponentialRampToValueAtTime(0.0001, end + 0.2);
      sw.connect(sf); sf.connect(sg); sg.connect(bus); sw.start(T[0]); sw.stop(end + 0.3);
      const pump = () => { while (k < n && T[k] < ctx.currentTime + 0.3) note(k++); if (k >= n) clearInterval(sched); };
      pump(); sched = setInterval(pump, 40);
      setTimeout(() => { try { bus.disconnect(); } catch (e) {} }, (end - clock() + 3) * 1000);
    }
    const lat = audio ? (ctx.outputLatency || ctx.baseLatency || 0) : 0;
    let i = 0, stopped = false;
    (function frame() {
      if (stopped) return;
      const t = clock() - lat + 0.008;
      while (i < n && t >= T[i]) { onStep(i, i < n - 1 ? T[i + 1] - T[i] : 0); i++; }
      if (i < n) requestAnimationFrame(frame);
      else setTimeout(() => onDone && onDone(), 120);
    })();
    return { duration: end - clock(), stop() { stopped = true; clearInterval(sched); } };
  };

  /* drum roll that grows for `len` seconds while the winning code swells on screen */
  SND.suspense = function (len) {
    if (!ready()) return; const t = now(), L = len || 1.6;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.9;
    f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(2600, t + L);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.26, t + L); g.gain.setValueAtTime(0.0001, t + L + 0.01);
    lfo.frequency.setValueAtTime(14, t); lfo.frequency.linearRampToValueAtTime(26, t + L); lg.gain.value = 0.5;
    const am = ctx.createGain(); am.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain);
    s.connect(f); f.connect(am); am.connect(g); g.connect(master); s.start(t); lfo.start(t); s.stop(t + L + 0.05); lfo.stop(t + L + 0.05);
    // rising tone underneath
    const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(hz(43), t); o.frequency.exponentialRampToValueAtTime(hz(55), t + L);
    const of = ctx.createBiquadFilter(); of.type = 'lowpass'; of.frequency.setValueAtTime(300, t); of.frequency.exponentialRampToValueAtTime(2400, t + L);
    og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.09, t + L); og.gain.setValueAtTime(0.0001, t + L + 0.01);
    o.connect(of); of.connect(og); og.connect(master); o.start(t); o.stop(t + L + 0.05);
  };
  /* the explosion: deep boom, blast, crash — then a big C-major brass fanfare with bells */
  SND.boom = function () {
    if (!ready()) return; const t = now();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(28, t + 1.4);
    g.gain.setValueAtTime(1.0, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2); o.connect(g); g.connect(master); o.start(t); o.stop(t + 2.3);
    kick(t, 1);
    noise(t, 1.6, 0.55, 'lowpass', 900, 0.5);
    noise(t, 3.2, 0.22, 'highpass', 3500, 0.6);
    const b = t + 0.35;
    // brass: C – F – G – C (each chord stacked over three octaves)
    [[[48, 60, 64, 67, 72], 0, 0.42], [[53, 65, 69, 72, 77], 0.45, 0.42], [[55, 67, 71, 74, 79], 0.9, 0.42], [[48, 60, 64, 67, 72, 76, 79, 84], 1.38, 2.6]]
      .forEach(([ch, d, l]) => { ch.forEach((m, j) => tone(b + d, hz(m), l, j < 1 ? 0.12 : 0.07, 'sawtooth', 2800)); kick(b + d, 0.7); noise(b + d, l * 0.8, 0.12, 'highpass', 5500); });
    [84, 88, 91, 96, 100, 103].forEach((m, i) => bell(b + 1.38 + i * 0.07, hz(m), 2, 0.1));
  };
  /* A small round mute/music button any page can drop in: SND.button(el, { music: true }) */
  SND.button = function (el, o) {
    o = o || {};
    const ICON = {
      off: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
      on: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19.5 5.5a9 9 0 0 1 0 13"/></svg>',
      note: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>'
    };
    function paint() { el.innerHTML = muted ? ICON.off : (o.music && SND.playing ? ICON.note : ICON.on); el.setAttribute('aria-label', muted ? 'Дуу асаах' : 'Дуу унтраах'); el.setAttribute('aria-pressed', String(!muted)); }
    el.addEventListener('click', () => {
      unlock();
      if (o.music) {
        if (muted) { SND.setMuted(false); SND.music(true); }
        else if (SND.playing) { SND.music(false); SND.setMuted(true); }
        else SND.music(true);
      } else SND.setMuted(!muted);
      paint();
    });
    paint();
    return paint;
  };
  window.SND = SND;
})();
