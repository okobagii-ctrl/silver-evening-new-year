/* Мөнгөн үдэш — glitter snow, silver firs, garland, sparkle burst. No dependencies. */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ── Glitter snow on a fixed canvas ───────────────────────────── */
  function snow(canvas, opts) {
    opts = Object.assign({ density: 1 }, opts || {});
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1, parts = [], bursts = [], raf = 0, last = 0;
    function size() {
      dpr = Math.min(2, devicePixelRatio || 1);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(260, (W * H) / 9000) * opts.density);
      while (parts.length < n) parts.push(make(true));
      parts.length = n;
    }
    function make(anyY) {
      const glint = Math.random() < 0.22;
      return { x: rnd(0, W), y: anyY ? rnd(-H * 0.1, H) : rnd(-40, -5), r: glint ? rnd(2.5, 6) : rnd(0.7, 3), glint,
        vy: rnd(12, 42), sway: rnd(8, 26), ph: rnd(0, 6.28), sp: rnd(0.4, 1.3), tw: rnd(1.5, 4), a: rnd(0.45, 1) };
    }
    function star(x, y, r, a) {
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
      ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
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
          ctx.fillStyle = '#ffffff'; star(x, p.y, p.r, a);
          ctx.fillStyle = '#e8ecf0'; star(x, p.y, p.r * 0.45, a);
        } else {
          ctx.globalAlpha = p.a * 0.85; ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(x, p.y, p.r, 0, 6.283); ctx.fill();
        }
      }
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i]; b.t += dt;
        if (b.t > b.life) { bursts.splice(i, 1); continue; }
        for (const s of b.s) {
          s.vx *= 0.985; s.vy = s.vy * 0.985 + 60 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
          const a = Math.max(0, 1 - b.t / b.life);
          ctx.fillStyle = s.c; star(s.x, s.y, s.r * (0.6 + 0.4 * Math.sin(b.t * 18 + s.r)), a);
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }
    function burst(x, y, n) {
      const s = [];
      for (let i = 0; i < (n || 90); i++) {
        const ang = rnd(0, 6.283), v = rnd(120, 520);
        s.push({ x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - 120, r: rnd(2, 6), c: Math.random() < 0.18 ? '#ff4d63' : (Math.random() < 0.5 ? '#ffffff' : '#d7dbe0') });
      }
      bursts.push({ s, t: 0, life: 1.8 });
      if (reduce) { /* no motion: nothing */ }
    }
    new ResizeObserver(size).observe(canvas);
    size();
    if (reduce) { frame(0); cancelAnimationFrame(raf); }
    else raf = requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', () => {
      if (reduce) return;
      if (document.hidden) cancelAnimationFrame(raf); else { last = 0; raf = requestAnimationFrame(frame); }
    });
    return { burst: reduce ? () => {} : burst };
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
      `<circle cx="${x}" cy="${y}" r="${i % 3 ? 6 : 7.5}" fill="${i % 2 ? '#c4142e' : '#e8ebee'}" stroke="${i % 2 ? '#8e0d20' : '#9aa0a6'}" stroke-width=".8"/><circle cx="${x - 2}" cy="${y - 2.4}" r="1.8" fill="#fff" opacity=".85"/>`).join('') : '';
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

  /* ── Garland of hanging baubles + light string, fitted to a width ─ */
  function garland(el) {
    function draw() {
      const W = Math.max(320, el.clientWidth), H = 120;
      const n = Math.max(4, Math.round(W / 150));
      let path = 'M0 10', bulbs = '', hang = '';
      for (let i = 0; i < n; i++) {
        const x0 = (W / n) * i, x1 = (W / n) * (i + 1), mx = (x0 + x1) / 2;
        path += ` Q${mx} 44 ${x1} 10`;
        for (let k = 1; k < 6; k++) {
          const t = k / 6, x = x0 + (x1 - x0) * t, y = (1 - t) * (1 - t) * 10 + 2 * (1 - t) * t * 44 + t * t * 10;
          bulbs += `<circle class="tw" style="animation-delay:${((i * 6 + k) * 0.29) % 2.4}s" cx="${x.toFixed(1)}" cy="${(y + 3).toFixed(1)}" r="3" fill="${k % 3 === 0 ? '#ffd6dc' : '#ffffff'}"/>`;
        }
        if (i % 2 === 0) {
          const len = 38 + (i * 17) % 40, red = i % 4 === 0;
          hang += `<line x1="${mx}" y1="26" x2="${mx}" y2="${26 + len}" stroke="#c9cdd2" stroke-width="1"/>` +
            `<circle cx="${mx}" cy="${26 + len + 13}" r="13" fill="${red ? '#c4142e' : '#e8ebee'}" stroke="${red ? '#8e0d20' : '#9aa0a6'}"/>` +
            `<path d="M${mx - 13} ${26 + len + 13}h26" stroke="${red ? '#ffffff' : '#a3162b'}" stroke-width="1.6" opacity=".55"/>` +
            `<rect x="${mx - 4}" y="${26 + len - 2}" width="8" height="5" rx="1" fill="#c9cdd2"/>` +
            `<circle cx="${mx - 4}" cy="${26 + len + 8}" r="3" fill="#fff" opacity=".8"/>`;
        }
      }
      el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" aria-hidden="true" style="display:block">` +
        `<path d="${path}" fill="none" stroke="#e3e6e9" stroke-width="1.4" opacity=".8"/>${hang}${bulbs}</svg>`;
    }
    new ResizeObserver(draw).observe(el); draw();
  }

  window.FX = { snow, tree, garland, reduce };
})();
