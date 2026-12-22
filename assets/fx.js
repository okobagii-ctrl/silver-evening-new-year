/* Мөнгөн үдэш — glitter snow, silver firs, garland, sparkle burst. No dependencies. */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ── Glitter snow on a fixed canvas ───────────────────────────── */
  // weak devices (cheap Android screens) get fewer particles and a 1× canvas, so sound never stutters
  const LOW = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  if (LOW) document.documentElement.classList.add('low');
  const SPR = {};
  function sprite(c) {   // each star is drawn once into a small bitmap, then stamped — far cheaper than a path per flake
    if (SPR[c]) return SPR[c];
    const S = 32, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), r = S / 2 - 1, x = S / 2, y = S / 2;
    g.fillStyle = c; g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r);
    g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill();
    return (SPR[c] = cv);
  }
  const DOT = document.createElement('canvas'); DOT.width = DOT.height = 16;
  { const g = DOT.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(8, 8, 7.5, 0, 6.283); g.fill(); }
  function snow(canvas, opts) {
    opts = Object.assign({ density: 1 }, opts || {});
    if (LOW) opts.density *= 0.5;
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1, parts = [], bursts = [], raf = 0, last = 0;
    function size() {
      // soft dots need no sharp pixels: phones draw the snow at 1×, which is four times less work
      dpr = LOW || innerWidth < 900 ? 1 : Math.min(1.5, devicePixelRatio || 1);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(160, (W * H) / 11000) * opts.density);
      while (parts.length < n) parts.push(make(true));
      parts.length = n;
    }
    function make(anyY) {
      const glint = Math.random() < 0.22;
      return { x: rnd(0, W), y: anyY ? rnd(-H * 0.1, H) : rnd(-40, -5), r: glint ? rnd(2.5, 6) : rnd(0.7, 3), glint,
        vy: rnd(12, 42), sway: rnd(8, 26), ph: rnd(0, 6.28), sp: rnd(0.4, 1.3), tw: rnd(1.5, 4), a: rnd(0.45, 1) };
    }
    function star(x, y, r, a, c) {
      if (r <= 0) return;
      ctx.globalAlpha = a; ctx.drawImage(sprite(c || ctx.fillStyle), x - r, y - r, r * 2, r * 2);
    }
    function frame(t) {
      const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
      ctx.clearRect(0, 0, W, H);
      for (const p of parts) {
        p.y += p.vy * dt; p.ph += p.sp * dt;
        const x = p.x + Math.sin(p.ph) * p.sway;
        if (p.y > H + 10) Object.assign(p, make(false));
        if (p.glint) {
          const a = p.a * (0.35 + 0.65 * Math.abs(Math.sin(t / 1000 * p.tw + p.ph)));
          star(x, p.y, p.r, a, '#ffffff'); star(x, p.y, p.r * 0.45, a, '#e8ecf0');
        } else {
          ctx.globalAlpha = p.a * 0.85; ctx.drawImage(DOT, x - p.r, p.y - p.r, p.r * 2, p.r * 2);
        }
      }
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i]; b.t += dt;
        if (b.t > b.life) { bursts.splice(i, 1); continue; }
        for (const s of b.s) {
          if (b.rain) { s.x += Math.sin(b.t * 3 + s.r * 5) * 20 * dt; s.y += s.vy * dt; }
          else { s.vx *= 0.985; s.vy = s.vy * 0.985 + 60 * dt; s.x += s.vx * dt; s.y += s.vy * dt; }
          const a = b.rain ? Math.min(1, (b.life - b.t) / 0.9) : Math.max(0, 1 - b.t / b.life);
          star(s.x, s.y, s.r * (0.6 + 0.4 * Math.sin(b.t * 18 + s.r)), a, s.c);
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }
    const live = () => bursts.reduce((m, b) => m + b.s.length, 0);
    function burst(x, y, n) {
      const s = []; n = Math.round((n || 90) * (LOW ? 0.45 : 1)); n = Math.min(n, (LOW ? 500 : 1400) - live());
      for (let i = 0; i < n; i++) {
        const ang = rnd(0, 6.283), v = rnd(120, 520);
        s.push({ x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - 120, r: rnd(2, 6), c: Math.random() < 0.18 ? '#ff4d63' : (Math.random() < 0.5 ? '#ffffff' : '#d7dbe0') });
      }
      bursts.push({ s, t: 0, life: 1.8 });
      if (reduce) { /* no motion: nothing */ }
    }
    function rain(n) {
      const s = [];
      n = Math.round((n || 260) * (LOW ? 0.4 : 1)); n = Math.min(n, (LOW ? 500 : 1400) - live());
      for (let i = 0; i < n; i++) s.push({ x: rnd(0, W), y: rnd(-H * 0.9, -10), vx: 0, vy: rnd(160, 380), r: rnd(1.8, 5.5), c: Math.random() < 0.6 ? '#ffffff' : '#dfe3e7' });
      bursts.push({ s, t: 0, life: 4, rain: true });
    }
    new ResizeObserver(size).observe(canvas);
    size();
    if (reduce) { frame(0); cancelAnimationFrame(raf); }
    else raf = requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', () => {
      if (reduce) return;
      if (document.hidden) cancelAnimationFrame(raf); else { last = 0; raf = requestAnimationFrame(frame); }
    });
    return { burst: reduce ? () => {} : burst, rain: reduce ? () => {} : rain, low: LOW };
  }

  /* ── Silver fir (SVG string) ──────────────────────────────────── */
  let tid = 0;
  function tree(o) {
    o = Object.assign({ baubles: true, lights: true }, o || {});
    const id = 't' + (++tid);
    const tiers = [[34, 92, 34], [62, 128, 48], [92, 168, 62], [126, 210, 78], [162, 254, 94]];
    let body = '', shade = '';
    for (const [yt, yb, w] of tiers) {
      const cx = 100, n = 4, step = (2 * w) / n;
      let d = `M${cx} ${yt} L${cx + w} ${yb}`;
      for (let k = 0; k < n; k++) { const x1 = cx + w - step * k, x2 = x1 - step; d += ` Q${(x1 + x2) / 2} ${yb + 9} ${x2} ${yb}`; }
      d += ' Z';
      body += `<path d="${d}" fill="url(#${id}g)"/>`;
      shade += `<path d="M${cx} ${yt} L${cx + w} ${yb} Q${cx + w * 0.5} ${yb + 9} ${cx} ${yb} Z" fill="#5d636a" opacity=".28"/>`;
      shade += `<path d="M${cx} ${yt + 4} L${cx - w * 0.72} ${yb - 6}" stroke="#fff" stroke-width="1.4" opacity=".7"/>`;
    }
    const balls = o.baubles ? [[78, 104], [124, 140], [70, 178], [132, 192], [96, 152], [60, 232], [146, 238], [104, 214]].map(([x, y], i) =>
      `<circle cx="${x}" cy="${y}" r="${i % 3 ? 6 : 7.5}" fill="${i % 2 ? '#aab0b6' : '#f1f3f5'}" stroke="${i % 2 ? '#6b7177' : '#9aa0a6'}" stroke-width=".8"/><circle cx="${x - 2}" cy="${y - 2.4}" r="1.8" fill="#fff" opacity=".9"/>`).join('') : '';
    const lights = o.lights ? [[100, 60], [86, 88], [112, 120], [84, 132], [108, 170], [78, 206], [120, 182], [94, 244], [128, 226], [70, 156]].map(([x, y], i) =>
      `<circle class="tw" style="animation-delay:${(i * 0.37) % 2.4}s" cx="${x}" cy="${y}" r="2.4" fill="#fff"/>`).join('') : '';
    return `<svg viewBox="0 0 200 300" aria-hidden="true" class="${o.cls || ''}"><defs>
      <linearGradient id="${id}g" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#d5d9dd"/><stop offset="1" stop-color="#8f959b"/></linearGradient>
      <radialGradient id="${id}s"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
      <ellipse cx="100" cy="282" rx="86" ry="10" fill="#fff" opacity=".22"/>
      <rect x="92" y="252" width="16" height="26" rx="2" fill="#6e5a55"/>
      ${body}${shade}${balls}${lights}
      <circle cx="100" cy="24" r="22" fill="url(#${id}s)" opacity=".7"/>
      <path d="M100 8l4.2 9.6 10.4.9-7.9 6.9 2.4 10.2-9.1-5.4-9.1 5.4 2.4-10.2-7.9-6.9 10.4-.9z" fill="#f4f5f6" stroke="#9aa0a6" stroke-width=".8"/></svg>`;
  }

  /* ── Frosted silver pine garland with hanging baubles, fitted to a width ─ */
  function seeded(seed) { let x = seed >>> 0 || 1; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function branch(r, x0, y0, len, ang, P) {
    // stem as a gentle curve; needles fan out on both sides, three tones for depth
    const bend = (r() - 0.5) * 0.5, n = Math.round(len / 5);
    let px = x0, py = y0, a = ang;
    P.stem += `M${x0.toFixed(1)} ${y0.toFixed(1)}`;
    for (let i = 1; i <= n; i++) {
      a += bend / n; const st = len / n;
      const x = px + Math.cos(a) * st, y = py + Math.sin(a) * st;
      P.stem += `L${x.toFixed(1)} ${y.toFixed(1)}`;
      const k = 1 - i / n * 0.55, nl = (10 + r() * 7) * k;
      for (const side of [-1, 1]) {
        for (const off of [0.75, 1.15]) {
          const na = a + side * off + (r() - 0.5) * 0.25, ex = x + Math.cos(na) * nl, ey = y + Math.sin(na) * nl;
          const tone = r(); const seg = `M${x.toFixed(1)} ${y.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}`;
          if (tone < 0.38) P.dark += seg; else if (tone < 0.85) P.mid += seg; else P.light += seg;
          if (r() < 0.07) P.frost += `M${ex.toFixed(1)} ${ey.toFixed(1)}h.1`;
        }
      }
      px = x; py = y;
    }
  }
  // bauble colours follow the unit's logo: green, yellow, red, navy — plus silver
  const PAL = { s: ['#ffffff', '#e3e6e9', '#9aa0a6', '#6b7177'], g: ['#c9f5d7', '#2fb35e', '#1a7a3e', '#0d4524'], y: ['#fff4bd', '#f7c600', '#c79500', '#7d5d00'], r: ['#ffc7cb', '#ec1c24', '#a90f16', '#5e0509'], n: ['#c3cbff', '#2d3d9c', '#18245f', '#0b1236'] };
  const gradDefs = id => Object.keys(PAL).map(k => `<radialGradient id="${id}b${k}" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="${PAL[k][0]}"/><stop offset=".35" stop-color="${PAL[k][1]}"/><stop offset=".78" stop-color="${PAL[k][2]}"/><stop offset="1" stop-color="${PAL[k][3]}"/></radialGradient>`).join('');
  function bauble(id, x, y, rad, kind, col) {
    col = col || 's';
    const cap = `<rect x="${(x - rad * 0.28).toFixed(1)}" y="${(y - rad - rad * 0.32).toFixed(1)}" width="${(rad * 0.56).toFixed(1)}" height="${(rad * 0.36).toFixed(1)}" rx="1.5" fill="url(#${id}cap)"/>`;
    if (kind === 'star') return `<path transform="translate(${x} ${y}) scale(${rad / 12})" d="M0-12l3.5 7.6 8.3.9-6.2 5.6 1.8 8.2L0 6.1-7.4 10.3l1.8-8.2-6.2-5.6 8.3-.9z" fill="url(#${id}b${col})" stroke="#8f959b" stroke-width=".8"/>`;
    return cap + `<circle cx="${x}" cy="${y}" r="${rad}" fill="url(#${id}b${col})"/>` +
      (kind === 'stripe' ? `<path d="M${x - rad} ${y}q${rad} ${rad * 0.35} ${rad * 2} 0" fill="none" stroke="#fff" stroke-width="${(rad * 0.16).toFixed(1)}" opacity=".85"/><path d="M${x - rad * 0.92} ${y - rad * 0.38}q${rad * 0.92} ${rad * 0.3} ${rad * 1.84} 0M${x - rad * 0.92} ${y + rad * 0.38}q${rad * 0.92} ${rad * 0.3} ${rad * 1.84} 0" fill="none" stroke="#fff" stroke-width="${(rad * 0.07).toFixed(1)}" opacity=".7"/>` : '') +
      (kind === 'glit' ? Array.from({ length: 7 }, (_, i) => `<circle cx="${(x + Math.cos(i * 2.4) * rad * 0.55).toFixed(1)}" cy="${(y + Math.sin(i * 2.4) * rad * 0.55).toFixed(1)}" r="${(rad * 0.07).toFixed(1)}" fill="#fff"/>`).join('') : '') +
      `<ellipse cx="${(x - rad * 0.35).toFixed(1)}" cy="${(y - rad * 0.38).toFixed(1)}" rx="${(rad * 0.28).toFixed(1)}" ry="${(rad * 0.18).toFixed(1)}" fill="#fff" opacity=".9" transform="rotate(-30 ${(x - rad * 0.35).toFixed(1)} ${(y - rad * 0.38).toFixed(1)})"/>`;
  }
  let gid = 0;
  function garland(el, o) {
    o = Object.assign({ height: 170, drops: true }, o || {});
    const id = 'g' + (++gid);
    function draw() {
      const W = Math.max(320, el.clientWidth), H = o.height, r = seeded(7 + Math.round(W / 50));
      const P = { stem: '', dark: '', mid: '', light: '', frost: '' };
      // two rows of branches along the top edge, pointing down-left and down-right
      for (let x = -40; x < W + 40; x += 38) {
        branch(r, x, -6 + r() * 8, 70 + r() * 50, Math.PI * (0.18 + r() * 0.22), P);
        branch(r, x + 19, -4 + r() * 8, 60 + r() * 50, Math.PI * (0.62 + r() * 0.22), P);
      }
      for (let x = -20; x < W + 40; x += 52) branch(r, x, 8 + r() * 10, 50 + r() * 30, Math.PI * (0.35 + r() * 0.3), P);
      // lights tucked into the garland
      let lights = '';
      for (let x = 10; x < W; x += 26 + r() * 22) {
        const y = 22 + r() * 34;
        lights += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(2.2 + r() * 1.6).toFixed(1)}" fill="#fff" filter="url(#${id}glow)"/>`;
      }
      // hanging baubles on silver threads
      let drops = '';
      if (o.drops) {
        const n = Math.max(3, Math.round(W / 150)), kinds = ['plain', 'stripe', 'glit', 'star', 'plain', 'glit'], cols = ['g', 'r', 'n', 'y', 'g', 'y', 'r', 'n'];
        for (let i = 0; i < n; i++) {
          const x = (W / n) * (i + 0.5) + (r() - 0.5) * 40, len = 40 + r() * (H - 90), rad = 12 + r() * 10, kind = kinds[i % kinds.length];
          drops += `<line x1="${x.toFixed(1)}" y1="30" x2="${x.toFixed(1)}" y2="${(30 + len).toFixed(1)}" stroke="#d5d9dd" stroke-width="1"/>` +
            `<g class="sway" style="transform-origin:${x.toFixed(1)}px 30px;animation-delay:${(-r() * 4).toFixed(2)}s">${bauble(id, x, 30 + len + rad + 4, rad, kind, kind === 'star' ? 'y' : cols[i % cols.length])}</g>`;
        }
        // clusters of baubles nestled in the branches
        for (let x = 60 + r() * 60; x < W - 30; x += 170 + r() * 140) {
          const k = Math.floor(r() * 4); drops += bauble(id, x, 46 + r() * 14, 11 + r() * 5, 'plain', 'gyrn'[k]) + bauble(id, x + 20, 52 + r() * 12, 9 + r() * 4, 'glit', 'gyrn'[(k + 2) % 4]);
        }
      }
      el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" aria-hidden="true" style="display:block;overflow:visible"><defs>
        ${gradDefs(id)}
        <linearGradient id="${id}cap" x1="0" x2="1"><stop offset="0" stop-color="#8f959b"/><stop offset=".5" stop-color="#f4f5f6"/><stop offset="1" stop-color="#8f959b"/></linearGradient>
        <filter id="${id}glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <filter id="${id}sh" x="-10%" y="-10%" width="120%" height="140%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000" flood-opacity=".35"/></filter></defs>
        <g filter="url(#${id}sh)" stroke-linecap="round">
          <path d="${P.stem}" fill="none" stroke="#7d838a" stroke-width="2"/>
          <path d="${P.dark}" fill="none" stroke="#8a9097" stroke-width="1.6"/>
          <path d="${P.mid}" fill="none" stroke="#c9cdd2" stroke-width="1.5"/>
          <path d="${P.light}" fill="none" stroke="#ffffff" stroke-width="1.4"/>
          <path d="${P.frost}" fill="none" stroke="#ffffff" stroke-width="3.2"/>
        </g>${lights}${drops}</svg>`;
    }
    let lastW = 0;
    new ResizeObserver(() => { if (Math.abs(el.clientWidth - lastW) > 4) { lastW = el.clientWidth; draw(); } }).observe(el);
    draw();
  }

  /* ── Silver snowflake curtain (replaces the coloured-bauble garland) ─ */
  const F = n => (+n).toFixed(1);
  function flakePath(cx, cy, R, rot, v) {
    const br = v === 1 ? [[.45, .36], [.72, .18]] : v === 2 ? [[.3, .2], [.5, .28], [.7, .2], [.86, .1]] : [[.36, .3], [.6, .23], [.8, .13]];
    let d = '';
    for (let k = 0; k < 6; k++) {
      const a = (rot + k * 60) * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a);
      d += `M${F(cx + ux * R * .13)} ${F(cy + uy * R * .13)}L${F(cx + ux * R)} ${F(cy + uy * R)}`;
      for (const [t, l] of br) {
        const px = cx + ux * R * t, py = cy + uy * R * t;
        for (const s of [-1, 1]) { const b = a + s * 58 * Math.PI / 180; d += `M${F(px)} ${F(py)}L${F(px + Math.cos(b) * R * l)} ${F(py + Math.sin(b) * R * l)}`; }
      }
    }
    return d;
  }
  const spark = (x, y, r) => { const q = r * .11; return `M${F(x)} ${F(y - r)}Q${F(x + q)} ${F(y - q)} ${F(x + r)} ${F(y)}Q${F(x + q)} ${F(y + q)} ${F(x)} ${F(y + r)}Q${F(x - q)} ${F(y + q)} ${F(x - r)} ${F(y)}Q${F(x - q)} ${F(y - q)} ${F(x)} ${F(y - r)}Z`; };
  const silverDefs = (id, W, H) => `<linearGradient id="${id}s" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${F(W * .3)}" y2="${F(H * .6)}" spreadMethod="reflect"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#d4d7dc"/><stop offset=".6" stop-color="#9ba1a9"/><stop offset=".85" stop-color="#eceef1"/><stop offset="1" stop-color="#c3c7cd"/></linearGradient>
    <filter id="${id}g" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  function frost(el, o) {
    o = Object.assign({ height: 170, drops: true, swag: true, density: 1 }, o || {});
    const id = 'f' + (++gid);
    function draw() {
      const W = Math.max(320, el.clientWidth), H = o.height, r = seeded(11 + Math.round(W / 50));
      let band = '', sp = '', drops = '';
      if (o.swag) for (const [y0, sag, op] of [[1, 12, .95], [0, 22, .55]]) {
        const seg = Math.max(2, Math.round(W / 230)), sw = W / seg;
        let d = `M0 ${y0}`;
        for (let i = 0; i < seg; i++) d += `Q${F(i * sw + sw / 2)} ${F(y0 + 2 * sag)} ${F((i + 1) * sw)} ${y0}`;
        band += `<path d="${d}" fill="none" stroke="url(#${id}s)" stroke-width="1.4" opacity="${op}"/>`;
        for (let i = 0; i < seg; i++) for (let t = .07; t < 1; t += .1) {
          const x = i * sw + t * sw, y = y0 + 2 * sag * t * (1 - t);
          sp += `<circle cx="${F(x)}" cy="${F(y)}" r="${F(1 + r() * 1.3)}" fill="#fff" filter="url(#${id}g)"/>`;
        }
      }
      // sparkles and small flakes drifting under the band
      for (let i = 0; i < W / 16 * o.density; i++) {
        const x = r() * W, y = Math.pow(r(), 1.5) * H * .75, s = 1.6 + r() * 4.4;
        sp += r() < .55
          ? `<path d="${spark(x, y, s)}" fill="#fff" filter="url(#${id}g)"/>`
          : `<path d="${flakePath(x, y, s * 1.4, r() * 60, i % 3)}" fill="none" stroke="url(#${id}s)" stroke-width="${(s * .14).toFixed(2)}" stroke-linecap="round" opacity="${(.45 + r() * .5).toFixed(2)}"/>`;
      }
      // silver snowflakes hanging on fine threads
      if (o.drops) {
        const n = Math.max(3, Math.round(W / 120));
        for (let i = 0; i < n; i++) {
          const x = (W / n) * (i + .5) + (r() - .5) * 36, len = 24 + r() * (H - 86), R = 10 + r() * 11;
          drops += `<g class="sway" style="transform-origin:${F(x)}px 0;animation-delay:${(-r() * 4).toFixed(2)}s">` +
            `<line x1="${F(x)}" y1="0" x2="${F(x)}" y2="${F(len)}" stroke="#d5d9dd" stroke-width=".8" opacity=".75"/>` +
            `<path d="${flakePath(x, len + R, R, r() * 60, i % 3)}" fill="none" stroke="url(#${id}s)" stroke-width="${(R * .1).toFixed(2)}" stroke-linecap="round" filter="url(#${id}g)"/>` +
            `<circle cx="${F(x)}" cy="${F(len + R)}" r="${F(R * .17)}" fill="#fff"/></g>`;
        }
      }
      el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" aria-hidden="true" style="display:block;overflow:visible"><defs>${silverDefs(id, W, H)}</defs>${band}${sp}${drops}</svg>`;
    }
    let lastW = 0;
    new ResizeObserver(() => { if (Math.abs(el.clientWidth - lastW) > 4) { lastW = el.clientWidth; draw(); } }).observe(el);
    draw();
  }

  /* ── Double silver frame with notched corners and corner snowflakes (matches the printed card) ─ */
  function frame(el) {
    const id = 'fr' + (++gid);
    function draw() {
      const W = el.clientWidth, H = el.clientHeight; if (!W || !H) return;
      const i1 = 10, i2 = 16, c = 15;
      const notch = `M${i2 + c} ${i2}H${W - i2 - c}A${c} ${c} 0 0 0 ${W - i2} ${i2 + c}V${H - i2 - c}A${c} ${c} 0 0 0 ${W - i2 - c} ${H - i2}H${i2 + c}A${c} ${c} 0 0 0 ${i2} ${H - i2 - c}V${i2 + c}A${c} ${c} 0 0 0 ${i2 + c} ${i2}Z`;
      const corners = [[i2, i2], [W - i2, i2], [i2, H - i2], [W - i2, H - i2]].map(([x, y]) => `<path d="${flakePath(x, y, 9, 0, 0)}" fill="none" stroke="url(#${id}s)" stroke-width="1.1" stroke-linecap="round" filter="url(#${id}g)"/>`).join('');
      el.innerHTML = `<svg width="${W}" height="${H}" aria-hidden="true" style="display:block"><defs>${silverDefs(id, W, H)}</defs>` +
        `<rect x="${i1}" y="${i1}" width="${W - 2 * i1}" height="${H - 2 * i1}" rx="2" fill="none" stroke="url(#${id}s)" stroke-width="1.5"/>` +
        `<path d="${notch}" fill="none" stroke="url(#${id}s)" stroke-width=".8"/>${corners}</svg>`;
    }
    new ResizeObserver(draw).observe(el); draw();
  }

  window.FX = { snow, tree, garland, frost, frame, reduce };
})();
