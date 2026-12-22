/* Мөнгөн үдэш — one site: guest invitation (code → envelope → card → details), admin, board, attendance, draw. */
{
  const $ = id => document.getElementById(id);
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const hhmm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
  const SITE = location.origin + location.pathname;

  /* ── scenery ─────────────────────────────────── */
  const snow = FX.snow($('fx'), { density: 1.3 });
  const bk = $('bokeh');
  for (let i = 0; i < 16; i++) {
    const b = document.createElement('i'), s = 40 + Math.random() * 140;
    b.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${s}px;height:${s}px;animation-delay:${-Math.random() * 9}s;animation-duration:${7 + Math.random() * 6}s`;
    if (i % 4 === 0) b.className = 'r';
    bk.appendChild(b);
  }
  $('tl').innerHTML = FX.tree(); $('tr').innerHTML = FX.tree();
  ['garlGate', 'garlEnv', 'garlCard', 'garlBoard', 'dbough'].forEach(id => FX.frost($(id), { height: 170 }));
  FX.frost($('garlDraw'), { height: 130, drops: false });
  FX.frost($('wbough'), { height: 110, drops: false });
  const paintSnd = SND.button($('snd'), { music: true });
  setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(() => SND.preload(), { timeout: 3000 }) : SND.preload()), 800);
  $('plan').innerHTML = PLAN.svg({ callout: true });
  try { const q = qrcode(0, 'M'); q.addData(SITE); q.make(); $('qr').innerHTML = q.createSvgTag({ cellSize: 2, margin: 0, scalable: true }).replace('fill="black"', 'fill="#1c1416"'); } catch (e) {}

  /* ── views ───────────────────────────────────── */
  const VIEWS = ['vGate', 'vEnv', 'vCard', 'vAdmin', 'vAtt', 'vBoard', 'vDraw'];
  let current = '', timers = [];
  function show(id, mode) {
    timers.forEach(clearInterval); timers = [];
    if (current !== id) scrollTo(0, 0);
    current = id;
    VIEWS.forEach(v => { $(v).hidden = v !== id; });
    document.body.className = 'night m-' + mode;
  }
  const isGuest = () => ['vGate', 'vEnv', 'vCard'].includes(current);
  // music starts by itself on the first touch (browsers do not allow sound before that)
  ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => {
    if (isGuest() && !SND.playing && !SND.muted) SND.track('guest').then(paintSnd);
    if (current === 'vBoard') { goFull(); if (!SND.playing) SND.track('board'); }
    if (current === 'vDraw') { goFull(); if (!SND.playing) SND.track('draw'); }
  }, { capture: true, passive: true }));

  /* ── countdown to 2026-12-24 18:00 (UTC+8) ───── */
  const START = Date.UTC(2026, 11, 24, 10, 0, 0);
  const pad2 = n => String(n).padStart(2, '0');
  (function tick() {
    const ms = START - Date.now();
    if (ms <= 0) { $('ctitle').textContent = 'Үдэшлэг эхэллээ — тавтай морил!'; $('cells').hidden = true; $('total').textContent = ''; return; }
    const s = Math.floor(ms / 1000);
    $('cd').textContent = Math.floor(s / 86400); $('ch').textContent = pad2(Math.floor(s % 86400 / 3600));
    $('cm').textContent = pad2(Math.floor(s % 3600 / 60)); $('cs').textContent = pad2(s % 60);
    $('total').innerHTML = 'Нийт <b>' + Math.floor(s / 3600) + '</b> цаг үлдлээ';
    setTimeout(tick, 1000 - (Date.now() % 1000));
  })();

  /* ── guest flow ──────────────────────────────── */
  let guest = null;
  function gate() { show('vGate', 'guest'); }
  async function guestStart() {
    if (isGuest()) return;
    const saved = lsGet('mu26_code');
    if (saved) { try { const g = await VAULT.open(saved); if (g) { guest = g; return card(false); } } catch (e) {} }
    gate();
  }
  $('keyForm').addEventListener('submit', async e => {
    e.preventDefault(); SND.unlock();
    const code = $('codeIn').value.replace(/\D/g, '');
    const err = $('codeErr'), f = $('keyForm');
    if (code.length !== 4) { err.textContent = '4 оронтой кодоо бүтэн оруулна уу.'; return; }
    $('codeGo').disabled = true; err.textContent = 'Шалгаж байна…';
    let g = null;
    try { g = await VAULT.open(code); } catch (x) { err.textContent = 'Холбогдож чадсангүй. Интернэтээ шалгаад дахин оролдоно уу.'; $('codeGo').disabled = false; return; }
    $('codeGo').disabled = false;
    if (!g) { err.textContent = 'Код олдсонгүй. Тасгаасаа авсан кодоо шалгана уу.'; f.classList.remove('bad'); void f.offsetWidth; f.classList.add('bad'); SND.pop(); return; }
    err.textContent = ''; guest = g; lsSet('mu26_code', code); SND.track('guest'); envelope();
  });
  $('codeIn').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); $('codeErr').textContent = ''; });

  const env = $('env');
  let opened = false;
  function envelope() {
    $('envName').textContent = guest.name;
    env.hidden = false; env.classList.remove('open', 'gone'); opened = false;
    show('vEnv', 'guest'); SND.chime();
  }
  function openEnv() {
    if (opened) return; opened = true; SND.unlock();
    if (FX.reduce) return card(true);
    SND.track('guest'); SND.whoosh(); setTimeout(() => SND.sparkle(0.1), 250); setTimeout(() => SND.shimmer(1.4), 900);
    env.classList.add('open');
    const r = env.getBoundingClientRect();
    setTimeout(() => snow.burst(r.left + r.width / 2, r.top + r.height * 0.15, 140), 500);
    setTimeout(() => {
      const ry = $('rays'); ry.classList.remove('go'); void ry.offsetWidth; ry.classList.add('go');
      snow.burst(r.left + r.width / 2, r.top + r.height * 0.3, 140);
      snow.burst(r.left, r.top + r.height * 0.5, 60); snow.burst(r.right, r.top + r.height * 0.5, 60);
      env.classList.add('gone');
    }, 1450);
    setTimeout(() => card(true), 2100);
  }
  env.addEventListener('click', openEnv);
  env.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEnv(); } });
  let turnT = 0;
  const turn = () => { clearTimeout(turnT); $('icard').classList.toggle('turned'); };
  $('flip').addEventListener('click', turn);
  $('flip').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); turn(); } });
  $('turn').addEventListener('click', turn);
  function card(anim) {
    $('cName').textContent = guest.name;
    $('cDept').textContent = guest.dept || '';
    $('cCode').textContent = guest.code;
    show('vCard', 'guest');
    const c = $('icard'); c.classList.remove('in', 'turned'); clearTimeout(turnT);
    if (anim) { void c.offsetWidth; c.classList.add('in'); SND.reveal(); setTimeout(() => { const r = c.getBoundingClientRect(); snow.burst(r.left + r.width / 2, r.top + 60, 120); }, 700); }
    // show the front like the printed card, then turn to the personal back side
    turnT = setTimeout(() => c.classList.add('turned'), anim ? 2300 : 900);
  }
  $('replay').addEventListener('click', () => envelope());
  $('other').addEventListener('click', () => { lsSet('mu26_code', null); guest = null; $('codeIn').value = ''; gate(); setTimeout(() => $('codeIn').focus(), 50); });
  const ADDRESS = 'Sonne Plaza, 5 давхар, B event hall — 3, 4-р хорооллын эцсийн уулзвараас баруун тийш 200 метр';
  $('copy').addEventListener('click', async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(ADDRESS); b.textContent = 'Хуулагдлаа'; } catch (x) { b.textContent = 'Хуулах боломжгүй'; }
    setTimeout(() => b.textContent = 'Хаяг хуулах', 2200);
  });

  /* ── admin ───────────────────────────────────── */
  function adminView() {
    show('vAdmin', 'admin'); SND.music(false);
    const logged = BACKEND.loggedIn;
    $('loginForm').hidden = logged; $('menu').hidden = !logged;
    if (!logged) {
      $('loginHint').textContent = 'Админ нууц үгээ оруулна уу.';
      setTimeout(() => $('pass').focus(), 50);
    } else {
      $('mDot').className = 'dot ' + (BACKEND.mode === 'sheet' ? 'ok' : 'warn');
      $('mMode').textContent = BACKEND.mode === 'sheet' ? 'Google Sheet холбогдсон' : 'Туршилтын горим — өгөгдөл зөвхөн энэ төхөөрөмж дээр';
      const p = BACKEND.pending; $('mPend').textContent = p ? p + ' ирц илгээгдэхийг хүлээж байна' : '';
    }
  }
  $('loginForm').addEventListener('submit', async e => {
    e.preventDefault(); const err = $('loginErr'); err.textContent = 'Шалгаж байна…';
    try {
      const ok = await BACKEND.login($('pass').value, $('remember').checked);
      if (ok !== true) {
        err.textContent = ok === 'sheet'
          ? 'Google Sheet нууц үгийг хүлээж авсангүй: Apps Script-ийн ADMIN_PASSWORD өөр байна, эсвэл засварын дараа шинэ хувилбар (New version) нийтлээгүй байна.'
          : 'Нууц үг буруу байна.';
        return;
      }
      err.textContent = ''; $('pass').value = ''; adminView();
    } catch (x) { err.textContent = 'Google Sheet-тэй холбогдож чадсангүй (' + (x.message || 'алдаа') + '). Deploy хийхдээ «Who has access: Anyone» сонгосон эсэхийг шалгана уу.'; }
  });
  $('logout').addEventListener('click', () => { BACKEND.logout(); lsSet('mu26_board', null); adminView(); });
  $('toSite').addEventListener('click', e => { e.preventDefault(); lsSet('mu26_board', null); history.pushState('', '', location.pathname); current = ''; route(); });
  document.querySelectorAll('[data-board]').forEach(b => b.addEventListener('click', () => {
    BACKEND.setDevice(b.dataset.board); lsSet('mu26_board', '1'); location.hash = '#board';
  }));

  /* ── password dialog (leaving the board) ─────── */
  let dlgOk = null;
  function askPass(then) { dlgOk = then; $('dlgPass').value = ''; $('dlgErr').textContent = ''; $('dlg').classList.add('on'); setTimeout(() => $('dlgPass').focus(), 50); }
  $('dlgNo').addEventListener('click', () => $('dlg').classList.remove('on'));
  $('dlgForm').addEventListener('submit', e => {
    e.preventDefault();
    if (!BACKEND.check($('dlgPass').value)) { $('dlgErr').textContent = 'Нууц үг буруу байна.'; return; }
    $('dlg').classList.remove('on'); if (dlgOk) dlgOk();
  });

  /* ── board ───────────────────────────────────── */
  let code = '', wTimer = 0, wRaf = 0;
  const cells = [...$('digits').children];
  function drawDigits() { cells.forEach((c, i) => { c.textContent = code[i] || ''; c.classList.toggle('on', i === code.length); }); }
  const stage = $('bstage');
  // full screen hides the browser's tabs, address bar and Android buttons, so the stage fills the TV
  function goFull() {
    const d = document.documentElement, rq = d.requestFullscreen || d.webkitRequestFullscreen;
    if (document.fullscreenElement || document.webkitFullscreenElement || !rq) return;
    try { const p = rq.call(d, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  }
  function exitFull() { try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) {} }
  function fitStage() { stage.style.setProperty('--s', Math.min(innerWidth / 1080, innerHeight / 1920)); }
  addEventListener('resize', fitStage);
  $('btl').innerHTML = FX.tree(); $('btr').innerHTML = FX.tree();
  function boardView() { goFull(); fitStage(); show('vBoard', 'board'); SND.track('board'); lsSet('mu26_board', '1'); code = ''; drawDigits(); VAULT.load().catch(() => {}); }
  function bad(t) { $('kmsg').textContent = t; const d = $('digits'); d.classList.remove('bad'); void d.offsetWidth; d.classList.add('bad'); SND.pop(); setTimeout(() => { code = ''; drawDigits(); }, 500); }
  async function submitCode() {
    if (code.length !== 4) return bad('4 оронтой кодоо бүтэн оруулна уу.');
    const c = code; let g = null;
    try { g = await VAULT.open(c); } catch (e) { return bad('Түр алдаа гарлаа. Дахин оролдоно уу.'); }
    if (!g) return bad('«' + c + '» код олдсонгүй. Дахин оруулна уу.');
    $('kmsg').textContent = ''; code = ''; drawDigits();
    BACKEND.checkin(g.code); welcome(g);
  }
  function key(k) {
    if (current !== 'vBoard' || $('dlg').classList.contains('on')) return;
    if ($('welcome').classList.contains('show')) { if (k === 'ok') hideWelcome(); return; }
    if (k === 'del') { code = code.slice(0, -1); $('kmsg').textContent = ''; }
    else if (k === 'ok') return submitCode();
    else if (/^\d$/.test(k) && code.length < 4) { code += k; $('kmsg').textContent = ''; SND.tick(0.3 + code.length * 0.15); if (code.length === 4) setTimeout(submitCode, 200); }
    drawDigits();
  }
  $('pad').addEventListener('click', e => { const b = e.target.closest('button'); if (b) key(b.dataset.k); });
  addEventListener('keydown', e => {
    if (e.target.matches && e.target.matches('input')) return;
    if (current === 'vBoard') {
      if (/^\d$/.test(e.key)) key(e.key);
      else if (e.key === 'Backspace') key('del');
      else if (e.key === 'Enter') { e.preventDefault(); key('ok'); }
      else if (e.key === 'Escape') hideWelcome();
    } else if (current === 'vDraw' && e.code === 'Space' && !e.target.closest('button,a')) { e.preventDefault(); spin(); }
  });
  const HOLD = 60000;
  function welcome(g) {
    const nm = $('wname'); nm.textContent = '';
    let li = 0;
    g.name.split(' ').forEach((word, wi) => {
      if (wi) nm.appendChild(document.createTextNode(' '));
      const w = document.createElement('span'); w.className = 'w';
      [...word].forEach(ch => { const s = document.createElement('span'); s.textContent = ch; s.style.animationDelay = (0.35 + li++ * 0.05) + 's'; w.appendChild(s); });
      nm.appendChild(w);
    });
    nm.style.fontSize = '';
    requestAnimationFrame(() => { let f = parseFloat(getComputedStyle(nm).fontSize), n = 0; while (nm.scrollWidth > nm.clientWidth + 2 && n++ < 30) { f *= 0.94; nm.style.fontSize = f + 'px'; } });
    const wt = $('wtext'); wt.classList.toggle('big', !!g.big);
    wt.textContent = g.big || g.msg || 'Шинэ жилийн «Мөнгөн үдэш»-т тавтай морилно уу. Хамтдаа гайхалтай үдшийг өнгөрүүлцгээе.';
    $('wtab').textContent = g.table || '';
    document.querySelector('.wtable').hidden = !g.table;
    $('mplan').innerHTML = PLAN.svg({ target: g.table, here: true });
    const fl = $('flash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
    const w = $('welcome'); w.classList.add('show'); w.setAttribute('aria-hidden', 'false');
    SND.trackMode('greet', 0.35); SND.chime(); setTimeout(() => SND.sparkle(0.1), 500);
    snow.burst(innerWidth / 2, innerHeight * 0.3, 130);
    setTimeout(() => { snow.burst(innerWidth * 0.2, innerHeight * 0.22, 60); snow.burst(innerWidth * 0.8, innerHeight * 0.22, 60); }, 450);
    clearTimeout(wTimer); cancelAnimationFrame(wRaf);
    const t0 = performance.now(), bar = $('wbar');
    const step = now => { const p = Math.min(1, (now - t0) / HOLD); bar.style.width = (p * 100) + '%'; if (p < 1) wRaf = requestAnimationFrame(step); };
    wRaf = requestAnimationFrame(step);
    wTimer = setTimeout(hideWelcome, HOLD);
  }
  function hideWelcome() { if (current === 'vBoard') SND.trackMode('board', 1.5); clearTimeout(wTimer); cancelAnimationFrame(wRaf); const w = $('welcome'); w.classList.remove('show'); w.setAttribute('aria-hidden', 'true'); }
  $('wok').addEventListener('click', hideWelcome);
  const leaveBoard = () => askPass(() => { lsSet('mu26_board', null); exitFull(); location.hash = '#admin'; });
  $('lock').addEventListener('click', leaveBoard);
  $('bAdm').addEventListener('click', leaveBoard);

  /* ── attendance ──────────────────────────────── */
  let att = null, aFilter = 'all';
  async function attView() {
    show('vAtt', 'att'); SND.music(false);
    await attLoad(); timers.push(setInterval(attLoad, 10000));
  }
  async function attLoad() {
    try { att = await BACKEND.list(); $('aNote').textContent = 'Шинэчлэгдсэн: ' + hhmm(Date.now()) + (BACKEND.mode === 'demo' ? ' · туршилтын горим' : ' · Google Sheet'); }
    catch (e) { if (e.auth) { BACKEND.logout(); location.hash = '#admin'; return; } $('aNote').textContent = 'Холбогдож чадсангүй — 10 секундын дараа дахин оролдоно.'; }
    attRender();
  }
  function attRender() {
    if (!att) return;
    const G = att.guests, A = att.arrivals || {};
    const n = G.filter(g => A[g.c]).length;
    $('sIn').textContent = n; $('sOut').textContent = G.length - n; $('sAll').textContent = G.length;
    $('aBar').style.width = G.length ? (n / G.length * 100) + '%' : '0';
    const t = {};
    G.forEach(g => { if (!g.t) return; t[g.t] = t[g.t] || [0, 0]; t[g.t][1]++; if (A[g.c]) t[g.t][0]++; });
    $('aTables').innerHTML = Object.keys(t).sort((a, b) => a - b).map(k => `<span>Ширээ ${esc(k)}: <b>${t[k][0]}</b>/${t[k][1]}</span>`).join('');
    const q = $('aQ').value.trim().toLowerCase();
    const list = G.filter(g => (aFilter === 'all' || (aFilter === 'in') === !!A[g.c]) && (!q || g.c.includes(q) || g.n.toLowerCase().includes(q) || (g.d || '').toLowerCase().includes(q)))
      .sort((a, b) => (a.d || '').localeCompare(b.d || '') || a.n.localeCompare(b.n));
    $('aRows').innerHTML = list.length ? list.map(g => {
      const at = A[g.c];
      return `<tr><td class="n">${esc(g.c)}</td><td>${esc(g.n)}</td><td>${esc(g.d || '')}</td><td class="n">${esc(g.t || '—')}</td>` +
        `<td class="st ${at ? 'y' : 'no'}">${at ? 'Ирсэн ' + hhmm(at) : 'Ирээгүй'}</td>` +
        `<td class="n">${at ? `<button class="rb" type="button" data-u="${esc(g.c)}">Буцаах</button>` : `<button class="rb" type="button" data-c="${esc(g.c)}">Ирсэн болгох</button>`}</td></tr>`;
    }).join('') : `<tr><td colspan="6" class="empty">Илэрц алга.</td></tr>`;
  }
  $('aRows').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.c) { b.disabled = true; BACKEND.checkin(b.dataset.c); att.arrivals[b.dataset.c] = Date.now(); attRender(); setTimeout(attLoad, 2500); return; }
    if (b.dataset.u) {
      if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'Итгэлтэй юу?'; setTimeout(() => { if (b.isConnected) { b.classList.remove('sure'); b.textContent = 'Буцаах'; } }, 3000); return; }
      b.disabled = true; try { att = await BACKEND.undo(b.dataset.u); } catch (x) {} attRender();
    }
  });
  $('aQ').addEventListener('input', attRender);
  document.querySelector('#vAtt .seg').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    aFilter = b.dataset.f; document.querySelectorAll('#vAtt .seg button').forEach(x => x.setAttribute('aria-pressed', x === b)); attRender();
  });
  $('aCsv').addEventListener('click', () => {
    if (!att) return; const A = att.arrivals || {};
    const rows = [['Код', 'Тасаг', 'Нэр', 'Ширээ', 'Ирсэн', 'Цаг']].concat(att.guests.map(g => [g.c, g.d || '', g.n, g.t || '', A[g.c] ? 'Тийм' : 'Үгүй', A[g.c] ? hhmm(A[g.c]) : '']));
    const text = '﻿' + rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    a.download = 'Mongon udesh irts.csv'; document.body.appendChild(a); a.click(); a.remove();
  });

  /* ── draw ────────────────────────────────────── */
  const PRIZES = 9;
  // 11 vouchers of 500 000₮ and one grand prize of 1 000 000₮, drawn last
  const prizeOf = n => (n === PRIZES
    ? { short: '1 000 000₮', full: 'Номингийн 1 000 000₮-ийн эрхийн бичиг', grand: true }
    : { short: '500 000₮', full: 'Номингийн 500 000₮-ийн эрхийн бичиг', grand: false });
  let dData = null, spinning = false, lastWin = null;
  const dst = $('dstage');
  function fitDraw() { dst.style.setProperty('--ds', Math.min(innerWidth / 1920, innerHeight / 1080)); }
  addEventListener('resize', fitDraw);
  // bulbs round the marquee frame
  (function () {
    const W = 1016, H = 250, m = 17, gap = 40, pts = [];
    const run = (x0, y0, x1, y1) => { const L = Math.hypot(x1 - x0, y1 - y0), k = Math.round(L / gap); for (let i = 0; i < k; i++) pts.push([x0 + (x1 - x0) * i / k, y0 + (y1 - y0) * i / k]); };
    run(m, m, W - m, m); run(W - m, m, W - m, H - m); run(W - m, H - m, m, H - m); run(m, H - m, m, m);
    $('bulbs').innerHTML = pts.map(([x, y]) => `<i style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px"></i>`).join('');
  })();
  function pulse(strong) { const c = strong ? 'hit' : 'hit2'; dst.classList.remove('hit', 'hit2'); void dst.offsetWidth; dst.classList.add(c); }
  // idle: the bulbs and beams follow the beat of the song
  let lastBeat = -2, idleT = 0;
  function idleLights() {
    if (current !== 'vDraw') return;
    if (!spinning) {
      const b = SND.beat();
      if (b >= 0 && b !== lastBeat) { lastBeat = b; dst.dataset.ph = b & 1; if (b % 4 === 0) pulse(false); }
      else if (b < 0) { const t = Math.floor(performance.now() / 492); if (t !== idleT) { idleT = t; dst.dataset.ph = t & 1; } }
    }
    requestAnimationFrame(idleLights);
  }
  async function drawView() {
    goFull(); fitDraw(); show('vDraw', 'draw'); SND.track('draw'); requestAnimationFrame(idleLights);
    $('dHint').textContent = 'Жагсаалт ачаалж байна…';
    try { dData = await BACKEND.list(); } catch (e) { if (e.auth) { BACKEND.logout(); location.hash = '#admin'; return; } $('dHint').textContent = 'Холбогдож чадсангүй. Интернэтээ шалгаад хуудсаа дахин ачаална уу.'; return; }
    drawRender();
  }
  const members = () => dData.guests.filter(g => g.ue).sort((a, b) => a.n.localeCompare(b.n));
  const winSet = () => new Set((dData.winners || []).map(w => w.c));
  function plaque(i, W) {
    const w = W[i], g = w && dData.guests.find(x => x.c === w.c);
    if (!w) return `<li class="plq empty${prizeOf(i + 1).grand ? ' grand' : ''}"><span class="n">${i + 1}</span><span class="t"><span class="nm2">Хэн байх бол?</span></span></li>`;
    return `<li class="plq${lastWin === w.c ? ' new' : ''}${prizeOf(i + 1).grand ? ' grand' : ''}"><span class="n">${i + 1}</span><span class="t"><span class="pc">${esc(w.c)}</span><span class="nm2">${esc(g ? g.n : '')}</span><span class="dp">${esc(g && g.d ? g.d : '')}</span></span></li>`;
  }
  function fitWall() {
    const wall = $('wall'); let f = 44, n = 0;
    wall.style.setProperty('--wf', f + 'px');
    while (wall.scrollHeight > wall.clientHeight + 1 && f > 8 && n++ < 60) { f -= 0.75; wall.style.setProperty('--wf', f + 'px'); }
  }
  function fitText(el, max) { el.style.fontSize = ''; let f = parseFloat(getComputedStyle(el).fontSize), n = 0; while (el.scrollWidth > max && n++ < 40) { f *= 0.94; el.style.fontSize = f + 'px'; } }
  function setName(txt, dept, idle) {
    const el = $('dName'); el.textContent = txt; el.classList.toggle('idle', !!idle); el.classList.toggle('mcode', !idle);
    $('dDept').textContent = dept || ''; if (idle) fitText(el, 900); else el.style.fontSize = '';
  }
  function drawRender() {
    const ws = winSet(), M = members(), W = dData.winners || [];
    $('wall').innerHTML = M.slice().sort((a, b) => a.c.localeCompare(b.c)).map(g => `<span class="nm${ws.has(g.c) ? ' won' : ''}" data-c="${esc(g.c)}">${esc(g.c)}</span>`).join('');
    $('dListL').innerHTML = [0, 1, 2, 3, 4].map(i => plaque(i, W)).join('');
    $('dListR').innerHTML = [5, 6, 7, 8].map(i => plaque(i, W)).join('');
    const left = PRIZES - W.length, pool = M.filter(g => !ws.has(g.c)).length;
    $('dPrize').innerHTML = left > 0 ? `Шагнал <b>№${W.length + 1}</b> · ${PRIZES}-аас · ${prizeOf(W.length + 1).short}` : '<b>Бүх шагнал эзнээ оллоо</b>';
    if (!spinning) setName(left > 0 ? 'Азтан хэн бэ?' : 'Баяр хүргэе!', '', true);
    $('dGo').disabled = spinning || left <= 0 || !pool;
    $('dHint').textContent = !M.length ? 'ҮЭ-ийн гишүүн жагсаалтад алга.' : (left > 0 ? `${pool} ҮЭ-ийн гишүүн оролцож байна · хүн бүрт ижил боломж` : '');
    requestAnimationFrame(fitWall);
  }
  // fair pick: every remaining member has exactly the same chance (crypto random, no modulo bias)
  function fairIndex(n) {
    const lim = Math.floor(4294967296 / n) * n, a = new Uint32Array(1);
    do crypto.getRandomValues(a); while (a[0] >= lim);
    return a[0] % n;
  }
  function spin() {
    if (spinning || !dData) return;
    const ws = winSet(), pool = members().filter(g => !ws.has(g.c));
    if (!pool.length || (dData.winners || []).length >= PRIZES) return;
    spinning = true; $('dGo').disabled = true; SND.unlock();
    const winner = pool[fairIndex(pool.length)];
    const chips = [...$('wall').querySelectorAll('.nm:not(.won)')];
    const N = 64; let prev = null, prevIdx = -1;
    dst.classList.add('spin'); SND.duck(true);
    $('wall').querySelectorAll('.win').forEach(x => x.classList.remove('win'));
    SND.roulette(N, (i) => {
      if (prev) prev.classList.remove('hot');
      let el;
      if (i < N - 1) { let k; do k = Math.floor(Math.random() * chips.length); while (chips.length > 1 && k === prevIdx); prevIdx = k; el = chips[k]; }
      else el = $('wall').querySelector(`[data-c="${CSS.escape(winner.c)}"]`);
      if (el) { el.classList.add(i < N - 1 ? 'hot' : 'win'); prev = i < N - 1 ? el : null; setName(el.dataset.c, '', false); const nm = $('dName'); nm.classList.remove('flick'); void nm.offsetWidth; nm.classList.add('flick'); }
      dst.dataset.ph = i & 1; pulse(i % 4 === 0);
    }, () => { dst.classList.remove('spin'); reveal(winner); });
  }
  async function reveal(g) {
    const n = (dData.winners || []).length + 1, w = $('winner');
    const pz = prizeOf(n); $('wP').textContent = 'Шагнал №' + n + ' · ' + pz.full; w.classList.toggle('grand', pz.grand);
    $('wBig').style.visibility = '';
    $('wN').textContent = g.n; $('wD').textContent = g.d || ''; $('wC').textContent = g.c; $('wBig').textContent = g.c;
    w.classList.remove('boom'); w.classList.add('show', 'swell'); w.setAttribute('aria-hidden', 'false');
    fitText($('wN'), 1700);
    // 1) the winning code swells in the middle with a growing drum roll
    const HOLD = pz.grand ? 3200 : 1700;
    SND.suspense(HOLD / 1000);
    // 2) explosion: flash, shock rings, shaking stage, sparks — then the name and department
    setTimeout(() => {
      w.classList.add('boom'); SND.boom();
      dst.classList.remove('shake'); void dst.offsetWidth; dst.classList.add('shake');
      const cx = innerWidth / 2, cy = innerHeight * 0.5;
      snow.burst(cx, cy, pz.grand ? 200 : 150);
      setTimeout(() => { snow.burst(innerWidth * 0.22, innerHeight * 0.4, 80); snow.burst(innerWidth * 0.78, innerHeight * 0.4, 80); }, 300);
      setTimeout(() => { $('wBig').style.visibility = 'hidden'; }, 700);  // the swollen code is gone; only the name remains
      setTimeout(() => SND.duck(false), 4000);
    }, HOLD);
    dData.winners = (dData.winners || []).concat({ c: g.c, at: Date.now() });
    lastWin = g.c; spinning = false; drawRender();
    try { const r = await BACKEND.win(g.c); if (r && r.winners) { dData = r; drawRender(); } } catch (e) { $('dHint').textContent = 'Азтныг хадгалж чадсангүй — интернэтээ шалгана уу.'; }
  }
  $('dGo').addEventListener('click', spin);
  $('wClose').addEventListener('click', () => { const w = $('winner'); w.classList.remove('show', 'swell', 'boom'); w.setAttribute('aria-hidden', 'true'); lastWin = null; });
  let armed = false;
  $('dReset').addEventListener('click', async e => {
    const b = e.currentTarget;
    if (!armed) { armed = true; b.textContent = 'Дахин дарж баталгаажуулна уу'; setTimeout(() => { armed = false; b.textContent = 'Сугалааг шинээр эхлүүлэх'; }, 4000); return; }
    armed = false; b.textContent = 'Сугалааг шинээр эхлүүлэх';
    try { dData = await BACKEND.resetWins(); } catch (x) {} drawRender();
  });

  /* ── Story video: the same envelope → card the guest sees on the site, recorded with the song ──
     The envelope and the card are copied from the page itself (same pictures, fonts and layout), drawn on a
     1080×1920 canvas frame by frame and recorded. Only the personal code is hidden: it is used in the prize draw. */
  const svgImg = (el, w, h) => new Promise(res => {
    const c = el.cloneNode(true); c.setAttribute('width', Math.round(w)); c.setAttribute('height', Math.round(h));
    if (!c.getAttribute('xmlns')) c.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null);
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c));
  });
  function offscreen(node, width) {
    const h = document.createElement('div');
    h.style.cssText = 'position:fixed;left:0;top:0;opacity:0;pointer-events:none;z-index:-5;width:' + width + 'px';
    // ids are dropped from the copy, except inside drawings, whose gradients are found by id
    node.querySelectorAll('[id]').forEach(e => { if (!e.closest('svg')) e.removeAttribute('id'); }); node.removeAttribute('id');
    h.appendChild(node); document.body.appendChild(h); return h;
  }
  // pictures must be loaded before anything is measured, or their boxes have no height yet
  const imgsReady = node => Promise.all([...node.querySelectorAll('img')].map(i => (i.complete && i.naturalWidth ? Promise.resolve() : i.decode()).catch(() => {})));
  const TRANSPARENT = c => !c || c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c);
  // Paints an element and everything inside it onto x, scaled by S, with (ox, oy) as the root's top-left corner.
  async function paint(x, root, S, ox, oy, metal) {
    const o = root.getBoundingClientRect();
    const R = r => ({ x: ox + (r.left - o.left) * S, y: oy + (r.top - o.top) * S, w: r.width * S, h: r.height * S });
    const rg = document.createRange();
    async function walk(el) {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return;
      const r = R(el.getBoundingClientRect());
      const rad = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, el.getBoundingClientRect().height / 2) * S;
      if (!TRANSPARENT(cs.backgroundColor) && r.w && r.h) {
        x.save();
        if (cs.boxShadow !== 'none' && !/inset/.test(cs.boxShadow)) { x.shadowColor = 'rgba(60,30,30,.25)'; x.shadowBlur = 6 * S; x.shadowOffsetY = 2 * S; }
        x.fillStyle = cs.backgroundColor; x.beginPath(); x.roundRect(r.x, r.y, r.w, r.h, rad); x.fill(); x.restore();
        if (/inset/.test(cs.boxShadow)) { const m = cs.boxShadow.match(/rgba?\([^)]*\)/); x.strokeStyle = m ? m[0] : '#d9cfc2'; x.lineWidth = Math.max(1, S); x.beginPath(); x.roundRect(r.x + .5, r.y + .5, r.w - 1, r.h - 1, rad); x.stroke(); }
      }
      if (/linear-gradient\(90deg/.test(cs.backgroundImage) && !el.childNodes.length) {
        const g = x.createLinearGradient(r.x, 0, r.x + r.w, 0); g.addColorStop(0, 'rgba(169,174,181,0)'); g.addColorStop(.5, '#a9aeb5'); g.addColorStop(1, 'rgba(169,174,181,0)');
        x.fillStyle = g; x.fillRect(r.x, r.y, r.w, Math.max(1, r.h));
      }
      if (cs.borderTopStyle === 'dashed') { x.save(); x.strokeStyle = cs.borderTopColor; x.lineWidth = Math.max(1, parseFloat(cs.borderTopWidth) * S); x.setLineDash([3 * S, 3 * S]); x.beginPath(); x.moveTo(r.x, r.y); x.lineTo(r.x + r.w, r.y); x.stroke(); x.restore(); }
      if (el.tagName === 'IMG') {
        try { await el.decode(); } catch (e) {}
        x.save(); if (/drop-shadow/.test(cs.filter)) { x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 3 * S; x.shadowOffsetY = 1.5 * S; }
        if (el.naturalWidth) x.drawImage(el, r.x, r.y, r.w, r.h); x.restore(); return;
      }
      if (el.tagName.toLowerCase() === 'svg') { const im = await svgImg(el, r.w, r.h); if (im) x.drawImage(im, r.x, r.y, r.w, r.h); return; }
      for (const n of el.childNodes) {
        if (n.nodeType === 1) await walk(n);
        else if (n.nodeType === 3 && n.textContent.trim()) {
          const fs = parseFloat(cs.fontSize) * S, s = n.textContent;
          x.font = `${cs.fontStyle} ${cs.fontWeight} ${fs}px ${cs.fontFamily}`; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
          const clear = TRANSPARENT(cs.color) || TRANSPARENT(cs.webkitTextFillColor);
          const spaced = cs.letterSpacing !== 'normal' && parseFloat(cs.letterSpacing) > 0.5;
          const re = /\S+/g; let m;
          while ((m = re.exec(s))) {
            const parts = spaced ? [...m[0]].map((c, i) => [m.index + i, c]) : [[m.index, m[0]]];
            for (const [i0, str] of parts) {
              rg.setStart(n, i0); rg.setEnd(n, i0 + str.length);
              const rr = rg.getClientRects()[0]; if (!rr) continue;
              const b = R(rr), mm = x.measureText(str), a = mm.fontBoundingBoxAscent || fs * .8, d = mm.fontBoundingBoxDescent || fs * .2;
              x.fillStyle = clear ? metal(x, R(el.getBoundingClientRect())) : cs.color;
              x.fillText(cs.textTransform === 'uppercase' ? str.toUpperCase() : str, b.x, b.y + (b.h - (a + d)) / 2 + a);
            }
          }
        }
      }
    }
    await walk(root);
  }
  const darkMetal = (x, r) => { const g = x.createLinearGradient(0, r.y, 0, r.y + r.h); [['#7d838b', 0], ['#33373d', .32], ['#9ea4ac', .52], ['#2c3035', .72], ['#6a7078', 1]].forEach(([c, s]) => g.addColorStop(s, c)); return g; };
  const lightFoil = (x, r) => { const g = x.createLinearGradient(r.x, 0, r.x + r.w, 0); [['#9ea4aa', 0], ['#f4f5f6', .2], ['#a8aeb4', .38], ['#ffffff', .52], ['#9aa0a6', .7], ['#e3e6e9', .86], ['#9ea4aa', 1]].forEach(([c, s]) => g.addColorStop(s, c)); return g; };
  const layer = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };

  async function buildStory(g) {
    // load the font files that hold every letter used (Mongolian Ө, Ү sit in a separate file)
    const txt = (g.name || '') + (g.dept || '') + 'ӨөҮүЁё АБВГДабвгд0123456789«»·';
    try { await Promise.all(['italic 500 40px CG', 'italic 600 40px CG', '500 40px CG', '600 40px CG', '400 40px CG', '400 20px IN', '500 20px IN', '600 20px IN'].map(f => document.fonts.load(f, txt))); } catch (e) {}
    const W = 1080, H = 1920;
    // card: a copy of the invitation laid out at 400 px wide, both faces drawn once into layers
    const cardEl = $('icard').cloneNode(true); cardEl.classList.remove('in', 'turned'); cardEl.style.width = '400px'; cardEl.style.animation = 'none';
    const ch = offscreen(cardEl, 400); await imgsReady(cardEl);
    const flipEl = cardEl.querySelector('.flip'); flipEl.style.transition = 'none'; flipEl.style.transform = 'none';
    const back = cardEl.querySelector('.face.back'); back.style.transform = 'none';
    const codeB = cardEl.querySelector('.bcode b'); if (codeB) codeB.textContent = '••••';
    const CW = 700, cr = cardEl.getBoundingClientRect(), Sc = CW / cr.width, CH = cr.height * Sc;
    const front = cardEl.querySelector('.face.front');
    const radC = parseFloat(getComputedStyle(front).borderTopLeftRadius) * Sc;
    const faceLayer = async el => { const L = layer(CW, CH), x = L.getContext('2d'); x.beginPath(); x.roundRect(0, 0, CW, CH, radC); x.clip(); await paint(x, el, Sc, 0, 0, darkMetal); return L; };
    back.style.display = 'none'; const cardFront = await faceLayer(front);
    back.style.display = ''; front.style.display = 'none'; const cardBack = await faceLayer(back);
    ch.remove();
    // envelope: a copy at 460 px wide; the moving parts are drawn separately
    const envEl = $('env').cloneNode(true); envEl.classList.remove('open', 'gone'); envEl.hidden = false; envEl.style.width = '460px'; envEl.style.filter = 'none';
    envEl.querySelector('.label b').textContent = g.name;
    const eh = offscreen(envEl, 460); await imgsReady(envEl);
    const er = envEl.getBoundingClientRect(), EW = 900, Se = EW / er.width, EH = er.height * Se;
    const rel = el => { const r = el.getBoundingClientRect(); return { x: (r.left - er.left) * Se, y: (r.top - er.top) * Se, w: r.width * Se, h: r.height * Se }; };
    const innerEl = envEl.querySelector('.inner'), inner = rel(innerEl), logo = innerEl.querySelector('img'), logoR = rel(logo);
    try { await logo.decode(); } catch (e) {}
    const frontSvg = await svgImg(envEl.querySelector('svg.front'), EW, EH);
    const flapR = rel(envEl.querySelector('.flap')), flapSvg = await svgImg(envEl.querySelector('.flap svg'), flapR.w, flapR.h);
    const sealEl = envEl.querySelector('.seal'), sealR = rel(sealEl), sealSvg = await svgImg(sealEl.querySelector('svg'), sealR.w * .52, sealR.h * .52);
    const PAD = 260, labelL = layer(EW + PAD * 2, EH + PAD * 2), tapL = layer(EW + PAD * 2, EH + PAD * 2);
    await paint(labelL.getContext('2d'), envEl.querySelector('.label'), Se, PAD + rel(envEl.querySelector('.label')).x, PAD + rel(envEl.querySelector('.label')).y, lightFoil);
    const tapBtn = envEl.querySelector('.tap .btn'); tapBtn.style.animation = 'none';
    await paint(tapL.getContext('2d'), tapBtn, Se, PAD + rel(tapBtn).x, PAD + rel(tapBtn).y, lightFoil);
    eh.remove();
    // garland across the top, as on the page
    let garl = null, garlH = 0; const gs = document.querySelector('#vCard .garl svg') || document.querySelector('.garl svg');
    if (gs) { const gr = gs.getBoundingClientRect(); if (gr.width) { garlH = gr.height * W / gr.width; garl = await svgImg(gs, W, garlH); } }

    // particles (bursts and falling glitter), fixed seed so every frame is consistent
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const glitter = Array.from({ length: 80 }, () => ({ x: rnd() * W, y: rnd() * H, r: 1.5 + rnd() * 3.5, v: 40 + rnd() * 90, a: .35 + rnd() * .6, s: rnd() * 6 }));
    const bokeh = Array.from({ length: 7 }, () => ({ x: rnd() * W, y: rnd() * H, r: 60 + rnd() * 120, v: 8 + rnd() * 14, a: .08 + rnd() * .1 }));
    const bursts = [];
    const burst = (t0, cx, cy, n) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, sp = 250 + rnd() * 900; bursts.push({ t0, x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 300, r: 2 + rnd() * 5, life: 1.2 + rnd() * 1, star: rnd() < .3 }); } };

    const T_OPEN = 1200, T_GONE = T_OPEN + 1450, T_CARD = T_OPEN + 2100, T_FLIP = T_CARD + 2300, DUR = T_FLIP + 4600;
    const ECX = W / 2, ECY = 860, CX = W / 2, CY = H / 2 + 40;
    burst(T_OPEN + 500, ECX, ECY - EH * .35, 90); burst(T_GONE, ECX, ECY - EH * .2, 90); burst(T_GONE, ECX - EW / 2, ECY, 40); burst(T_GONE, ECX + EW / 2, ECY, 40);
    burst(T_CARD + 700, CX, CY - CH / 2 + 120, 90); burst(T_FLIP + 900, CX, CY - CH * .2, 70);
    const bez = (p1, p2) => t => { let a = 0, b = 1, u = t; for (let i = 0; i < 18; i++) { u = (a + b) / 2; const xx = 3 * (1 - u) * (1 - u) * u * p1[0] + 3 * (1 - u) * u * u * p2[0] + u * u * u; if (xx < t) a = u; else b = u; } return 3 * (1 - u) * (1 - u) * u * p1[1] + 3 * (1 - u) * u * u * p2[1] + u * u * u; };
    const eFlap = bez([.4, 0], [.2, 1]), eInner = bez([.3, .7], [.2, 1]), eGone = bez([.5, 0], [.3, 1]), eIn = bez([.2, .8], [.2, 1]), eFlip = bez([.3, .7], [.2, 1]);
    const prog = (t, a, d) => Math.min(1, Math.max(0, (t - a) / d));

    // everything that does not change is drawn once into its own picture; each frame only stamps pictures
    const BG = layer(W, H); { const x = BG.getContext('2d'); x.save(); x.translate(W / 2, 0); x.scale(1, .75 * H / (1.2 * W));
      const gr = x.createRadialGradient(0, 0, 0, 0, 0, 1.2 * W); gr.addColorStop(0, '#a0172b'); gr.addColorStop(.5, '#7e0f1c'); gr.addColorStop(1, '#4a0710');
      x.fillStyle = gr; x.fillRect(-W, 0, 2 * W, 4 * H); x.restore(); }
    const BOK = layer(256, 256); { const x = BOK.getContext('2d'), g2 = x.createRadialGradient(128, 128, 0, 128, 128, 128); g2.addColorStop(0, 'rgba(255,255,255,1)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g2; x.fillRect(0, 0, 256, 256); }
    const DOT = layer(32, 32); { const x = DOT.getContext('2d'); x.fillStyle = '#f5f1f3'; x.beginPath(); x.arc(16, 16, 15, 0, 6.283); x.fill(); }
    const SP = 60 * Se, EB = layer(EW + SP * 2, EH + SP * 2.6); { const x = EB.getContext('2d'); x.translate(SP, SP);
      x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 40 * Se; x.shadowOffsetY = 30 * Se;
      const gb = x.createLinearGradient(0, 0, EW * .35, EH); gb.addColorStop(0, '#b51a30'); gb.addColorStop(1, '#86101f'); x.fillStyle = gb;
      x.beginPath(); x.roundRect(0, 0, EW, EH, 8 * Se); x.fill(); }
    const CP = 80, shadowed = L => { const c = layer(CW + CP * 2, CH + CP * 2.4), x = c.getContext('2d'); x.shadowColor = 'rgba(0,0,0,.75)'; x.shadowBlur = 36 * Sc; x.shadowOffsetY = 18 * Sc; x.drawImage(L, CP, CP); return c; };
    const cardFrontS = shadowed(cardFront), cardBackS = shadowed(cardBack);
    function bg(x, t) {
      x.drawImage(BG, 0, 0);
      for (const b of bokeh) { const y = (b.y - b.v * t / 1000 + H * 2) % H; x.globalAlpha = b.a; x.drawImage(BOK, b.x - b.r, y - b.r, b.r * 2, b.r * 2); }
      x.globalAlpha = 1;
      // light rays when the envelope opens
      const pr = prog(t, T_GONE, 3200);
      if (pr > 0 && pr < 1) {
        const op = pr < .25 ? pr / .25 : 1 - (pr - .25) / .75, rot = pr * 40 * Math.PI / 180, sc = .6 + pr * .5, R = 1100 * sc;
        x.save(); x.translate(W / 2, H * .45); x.rotate(rot);
        const fade = x.createRadialGradient(0, 0, 0, 0, 0, R); fade.addColorStop(0, `rgba(255,255,255,${.16 * op})`); fade.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = fade;
        for (let k = 0; k < 20; k++) { const a0 = k * 18 * Math.PI / 180; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R, a0, a0 + 6 * Math.PI / 180); x.closePath(); x.fill(); }
        x.restore();
      }
      for (const s of glitter) { const y = (s.y + s.v * t / 1000) % H, xx = s.x + Math.sin(t / 900 + s.s) * 14; x.globalAlpha = s.a * (.6 + .4 * Math.sin(t / 300 + s.s)); x.drawImage(DOT, xx - s.r, y - s.r, s.r * 2, s.r * 2); }
      x.globalAlpha = 1;
      if (garl) x.drawImage(garl, 0, 0, W, garlH);
    }
    function envelopeAt(x, t) {
      const pg = prog(t, T_GONE, 900); if (pg >= 1) return;
      const op = 1 - prog(t, T_GONE, 700), dy = eGone(pg) * .65 * H, sc = 1 - .1 * eGone(pg);
      const pf = t < T_OPEN ? 0 : eFlap(prog(t, T_OPEN, 800)), flipped = t >= T_OPEN + 400;
      x.save(); x.globalAlpha = op; x.translate(ECX, ECY + dy); x.scale(sc, sc); x.translate(-EW / 2, -EH / 2);
      const flap = () => { const k = Math.cos(pf * Math.PI); if (Math.abs(k) < .01) return; x.save(); x.translate(flapR.x, flapR.y); x.scale(1, k); if (flapSvg) x.drawImage(flapSvg, 0, 0, flapR.w, flapR.h); x.restore(); };
      // back with its drop shadow
      x.drawImage(EB, -SP, -SP);
      if (flipped) flap();
      // the inner card slides up out of the envelope
      const iy = inner.y - inner.h * .48 * (t < T_OPEN + 500 ? 0 : eInner(prog(t, T_OPEN + 500, 1100)));
      x.save(); const gi = x.createRadialGradient(inner.x + inner.w / 2, iy, 0, inner.x + inner.w / 2, iy, inner.w * .9); gi.addColorStop(0, '#a5182d'); gi.addColorStop(1, '#6d0c18');
      x.fillStyle = gi; x.beginPath(); x.roundRect(inner.x, iy, inner.w, inner.h, 4 * Se); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = Se; x.beginPath(); x.roundRect(inner.x + 5.5 * Se, iy + 5.5 * Se, inner.w - 11 * Se, inner.h - 11 * Se, 2 * Se); x.stroke();
      if (logo.naturalWidth) x.drawImage(logo, logoR.x, iy + (logoR.y - inner.y), logoR.w, logoR.h); x.restore();
      if (frontSvg) x.drawImage(frontSvg, 0, 0, EW, EH);
      if (!flipped) flap();
      // seal
      const ps = prog(t, T_OPEN, 350);
      if (ps < 1) {
        x.save(); x.globalAlpha *= 1 - ps; x.translate(sealR.x + sealR.w / 2, sealR.y + sealR.h / 2); x.rotate(ps * 40 * Math.PI / 180); x.scale(1 - .5 * ps, 1 - .5 * ps);
        x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 12 * Se; x.shadowOffsetY = 4 * Se;
        const gs2 = x.createRadialGradient(-sealR.w * .15, -sealR.h * .2, 0, 0, 0, sealR.w / 2); gs2.addColorStop(0, '#ffffff'); gs2.addColorStop(.45, '#d5d9dd'); gs2.addColorStop(1, '#8f959b');
        x.fillStyle = gs2; x.beginPath(); x.arc(0, 0, sealR.w / 2, 0, 6.283); x.fill(); x.shadowColor = 'transparent';
        x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 3 * Se; x.beginPath(); x.arc(0, 0, sealR.w / 2 - 1.5 * Se, 0, 6.283); x.stroke();
        if (sealSvg) x.drawImage(sealSvg, -sealR.w * .26, -sealR.h * .26, sealR.w * .52, sealR.h * .52); x.restore();
      }
      x.drawImage(labelL, -PAD, -PAD);
      const pt = prog(t, T_OPEN, 300); if (pt < 1) { x.save(); x.globalAlpha *= 1 - pt; const pulse = 1 + .02 * Math.sin(t / 318); x.translate(EW / 2, EH + 78 * Se); x.scale(pulse, pulse); x.drawImage(tapL, -EW / 2 - PAD, -EH - 78 * Se - PAD); x.restore(); }
      x.restore();
    }
    function cardAt(x, t) {
      if (t < T_CARD) return;
      const pi = eIn(prog(t, T_CARD, 1100)), pf = eFlip(prog(t, T_FLIP, 900)), ang = pf * Math.PI;
      const sx = Math.abs(Math.cos(ang)), face = ang < Math.PI / 2 ? cardFront : cardBack;
      x.save(); x.globalAlpha = pi; x.translate(CX, CY + (1 - pi) * 60 * Sc); const s = .85 + .15 * pi; x.scale(s * Math.max(sx, .002), s);
      x.drawImage(face === cardFront ? cardFrontS : cardBackS, -CW / 2 - CP, -CH / 2 - CP); x.restore();
    }
    function sparks(x, t) {
      for (const p of bursts) {
        const u = (t - p.t0) / 1000; if (u < 0 || u > p.life) continue;
        const px = p.x + p.vx * u * .6, py = p.y + p.vy * u * .6 + 420 * u * u, a = 1 - u / p.life;
        x.globalAlpha = a; x.fillStyle = p.star ? '#ffffff' : '#e9ecef';
        if (p.star) { x.save(); x.translate(px, py); x.rotate(u * 3); x.fillRect(-p.r * 1.6, -p.r * .25, p.r * 3.2, p.r * .5); x.fillRect(-p.r * .25, -p.r * 1.6, p.r * .5, p.r * 3.2); x.restore(); }
        else x.drawImage(DOT, px - p.r * .7, py - p.r * .7, p.r * 1.4, p.r * 1.4);
      }
      x.globalAlpha = 1;
    }
    return { W, H, DUR, T_OPEN, frame(x, t) { bg(x, t); envelopeAt(x, t); cardAt(x, t); sparks(x, t); } };
  }

  const loadScript = src => new Promise((res, rej) => { if (window.Mp4Muxer) return res(); const e = document.createElement('script'); e.src = src; e.onload = res; e.onerror = rej; document.head.appendChild(e); });
  async function musicFor(durMs) {
    // the song, already faded in and out, rendered offline (no speaker, no live timing)
    const ab = await (await fetch('assets/countdown.mp3')).arrayBuffer();
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, SR = 48000, N = Math.ceil(SR * durMs / 1000);
    const dec = new OAC(2, SR, SR), buf = await new Promise((res, rej) => { const p = dec.decodeAudioData(ab, res, rej); if (p && p.catch) p.catch(rej); });
    const oac = new OAC(2, N, SR), src = oac.createBufferSource(), gain = oac.createGain(), end = durMs / 1000;
    src.buffer = buf; src.connect(gain); gain.connect(oac.destination);
    gain.gain.setValueAtTime(0.0001, 0); gain.gain.exponentialRampToValueAtTime(1, 0.4); gain.gain.setValueAtTime(1, end - 1); gain.gain.linearRampToValueAtTime(0, end);
    src.start(0, 0);
    return oac.startRendering();
  }
  async function encodeFrames(st, music, onProgress) {
    if (!('VideoEncoder' in window && 'AudioEncoder' in window && 'VideoFrame' in window && 'AudioData' in window)) return null;
    const FPS = 30, W = st.W, H = st.H;
    let vcfg = null;
    for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028']) {
      const c = { codec, width: W, height: H, bitrate: 10000000, framerate: FPS, avc: { format: 'avc' } };
      try { if ((await VideoEncoder.isConfigSupported(c)).supported) { vcfg = c; break; } } catch (e) {}
    }
    // AAC sound where the phone can make it (best for Instagram), otherwise Opus in the same MP4
    let acfg = null, acodec = 'aac';
    for (const [codec, mc] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) {
      const c = { codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 160000 };
      try { if ((await AudioEncoder.isConfigSupported(c)).supported) { acfg = c; acodec = mc; break; } } catch (e) {}
    }
    if (!vcfg || !acfg) return null;
    await loadScript('assets/mp4-muxer.js');
    const target = new Mp4Muxer.ArrayBufferTarget();
    const mux = new Mp4Muxer.Muxer({ target, fastStart: 'in-memory', video: { codec: 'avc', width: W, height: H, frameRate: FPS }, audio: { codec: acodec, sampleRate: 48000, numberOfChannels: 2 } });
    let err = null;
    const ve = new VideoEncoder({ output: (c, m) => mux.addVideoChunk(c, m), error: e => { err = e; } }); ve.configure(vcfg);
    const ae = new AudioEncoder({ output: (c, m) => mux.addAudioChunk(c, m), error: e => { err = e; } }); ae.configure(acfg);
    // sound
    const L = music.getChannelData(0), R = music.getChannelData(1), F = 1024;
    for (let i = 0; i < L.length; i += F) {
      const n = Math.min(F, L.length - i), d = new Float32Array(n * 2); d.set(L.subarray(i, i + n), 0); d.set(R.subarray(i, i + n), n);
      const ad = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(i / 48000 * 1e6), data: d });
      ae.encode(ad); ad.close();
    }
    // picture: every frame is drawn at its exact time, however long the phone takes to draw it
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    const N = Math.round(st.DUR / 1000 * FPS);
    for (let i = 0; i < N; i++) {
      if (err) throw err;
      st.frame(x, i * 1000 / FPS);
      const vf = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      ve.encode(vf, { keyFrame: i % 60 === 0 }); vf.close();
      if (ve.encodeQueueSize > 4) await new Promise(r => { const w = () => (ve.encodeQueueSize > 2 ? setTimeout(w, 5) : r()); w(); });
      if (i % 6 === 0) { onProgress(i / N); await new Promise(r => setTimeout(r, 0)); }
    }
    await ve.flush(); await ae.flush(); if (err) throw err;
    mux.finalize();
    return new Blob([target.buffer], { type: 'video/mp4' });
  }
  async function liveRecord(st, music, onProgress) {
    // fallback for browsers without frame-by-frame encoding: plays the scene once and records it
    const ACtx = window.AudioContext || window.webkitAudioContext, actx = new ACtx(); await actx.resume();
    const cv = document.createElement('canvas'); cv.width = st.W; cv.height = st.H; const x = cv.getContext('2d'); st.frame(x, 0);
    const dest = actx.createMediaStreamDestination(), src = actx.createBufferSource(); src.buffer = music; src.connect(dest);
    const tracks = [...cv.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()];
    const type = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
    const rec = new MediaRecorder(new MediaStream(tracks), Object.assign({ videoBitsPerSecond: 8000000 }, type ? { mimeType: type } : {}));
    const chunks = []; rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    const stopped = new Promise(r => { rec.onstop = r; });
    rec.start(250); src.start();
    const T0 = performance.now();
    await new Promise(resolve => { const f = () => { const t = performance.now() - T0; st.frame(x, Math.min(t, st.DUR)); onProgress(t / st.DUR); if (t < st.DUR) requestAnimationFrame(f); else resolve(); }; f(); });
    rec.stop(); await stopped; try { src.stop(); actx.close(); } catch (e) {}
    return new Blob(chunks, { type: (rec.mimeType || type || 'video/webm').split(';')[0] });
  }
  async function storyVideo() {
    const b = $('storyVid'); if (!guest || b.disabled) return;
    const label = b.textContent; b.disabled = true; b.textContent = 'Бэлдэж байна…';
    const g = guest; let fail = false;
    try {
      const st = await buildStory(g), music = await musicFor(st.DUR);
      const show = p => { b.textContent = 'Бичлэг хийж байна… ' + Math.min(99, Math.round(p * 100)) + '%'; };
      let blob = null;
      try { blob = await encodeFrames(st, music, show); } catch (e) { console.error('encode', e); blob = null; }
      if (!blob) blob = await liveRecord(st, music, show);
      const mime = blob.type || 'video/mp4';
      const file = new File([blob], 'Mongon-udesh-urilga.' + (mime.includes('mp4') ? 'mp4' : 'webm'), { type: mime });
      b.textContent = label;
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Мөнгөн үдэш' }); return; } catch (x2) { if (x2 && x2.name === 'AbortError') return; } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
    } catch (e) { fail = true; console.error('story video', e); }
    finally {
      b.disabled = false; b.textContent = fail ? 'Бичлэг хийж чадсангүй' : label;
      if (fail) setTimeout(() => { b.textContent = label; }, 2500);
    }
  }
  $('storyVid').addEventListener('click', storyVideo);

  /* ── routing ─────────────────────────────────── */
  const need = fn => { if (BACKEND.loggedIn) fn(); else location.hash = '#admin'; };
  function route() {
    const h = location.hash;
    if (h === '#admin') { exitFull(); return adminView(); }
    if (h === '#attendance') { exitFull(); return need(attView); }
    if (h === '#draw') return need(drawView);
    if (h === '#board') return need(boardView);
    if (lsGet('mu26_board') === '1' && BACKEND.loggedIn) { location.hash = '#board'; return; }
    if (h === '#info') { guestStart().then(() => setTimeout(() => $('info').scrollIntoView({ behavior: 'smooth' }), 60)); return; }
    guestStart();
  }
  addEventListener('hashchange', route);
  route();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
