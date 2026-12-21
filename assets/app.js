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

  /* ── share: the invitation link with the official text, and a generic Story image ── */
  // The Story image carries no name and no code: the code is personal and is used in the prize draw.
  const SHARE_TEXT = 'Эрхэм хүндэт хамтрагч та бүхэн!\n«Мөнгөн үдэш» — Дохиолол холбооны II-р ангийн шинэ жилийн үдэшлэгт урьж байна.\n12 сарын 24, Пүрэв · 18:00 · Sonne Plaza, 5 давхар, B event hall.\n\nЦахим урилгаа нээхийн тулд ахлахаасаа авсан 4 оронтой кодоо оруулна уу. Энэ код азтан шалгаруулахад ашиглагдана — кодоо бусдад дамжуулахгүй байхыг анхаарна уу.';
  function flash(btn, t) { const o = btn.dataset.label || (btn.dataset.label = btn.textContent); btn.textContent = t; setTimeout(() => { btn.textContent = o; }, 2200); }
  $('shareLink').addEventListener('click', async e => {
    const b = e.currentTarget;
    if (navigator.share) { try { await navigator.share({ title: 'Мөнгөн үдэш', text: SHARE_TEXT, url: SITE }); } catch (x) {} return; }
    try { await navigator.clipboard.writeText(SHARE_TEXT + '\n' + SITE); flash(b, 'Текст, холбоос хуулагдлаа'); } catch (x) { flash(b, 'Хуулж чадсангүй'); }
  });
  async function storyImage() {
    try { await Promise.all([document.fonts.load('600 150px CG'), document.fonts.load('500 40px IN')]); } catch (e) {}
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const x = c.getContext('2d');
    const bg = x.createRadialGradient(540, 900, 100, 540, 960, 1150); bg.addColorStop(0, '#9b1428'); bg.addColorStop(0.5, '#6d0b1b'); bg.addColorStop(1, '#2a0208');
    x.fillStyle = bg; x.fillRect(0, 0, 1080, 1920);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#f3d9dd'; x.font = '600 38px IN, sans-serif'; x.fillText('ШИНЭ ЖИЛИЙН ҮДЭШЛЭГ', 540, 330);
    x.fillStyle = '#e9ecef'; x.font = 'italic 600 170px CG, Georgia, serif'; x.fillText('Мөнгөн үдэш', 540, 520);
    x.fillStyle = '#f3dfe2'; x.font = '500 44px IN, sans-serif';
    x.fillText('Дохиолол холбооны II-р анги', 540, 690);
    x.fillText('2026.12.24 · Пүрэв · 18:00', 540, 752);
    x.fillText('Sonne Plaza, 5 давхар · B event hall', 540, 814);
    const q = qrcode(0, 'M'); q.addData(SITE); q.make(); const n = q.getModuleCount(), cell = Math.floor(520 / n), qs = n * cell, pad = 36;
    const qx = (1080 - qs) / 2, qy = 1000;
    x.fillStyle = '#fff'; x.fillRect(qx - pad, qy - pad, qs + 2 * pad, qs + 2 * pad);
    x.fillStyle = '#1c1416';
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect(qx + k * cell, qy + r * cell, cell, cell);
    x.fillStyle = '#f3dfe2'; x.font = '500 38px IN, sans-serif';
    x.fillText('Цахим урилгаа нээх: камераараа уншуулна уу', 540, qy + qs + pad + 90);
    x.fillStyle = '#e9c3ca'; x.font = '600 36px IN, sans-serif';
    x.fillText(SITE.replace(/^https?:\/\//, '').replace(/\/$/, ''), 540, qy + qs + pad + 160);
    x.fillStyle = '#f3dfe2'; x.font = 'italic 500 48px CG, Georgia, serif';
    x.fillText('Ахлахаасаа 4 оронтой кодоо аваарай', 540, 1790);
    return c;
  }
  $('shareStory').addEventListener('click', async e => {
    const b = e.currentTarget; b.disabled = true;
    const c = await storyImage();
    c.toBlob(async blob => {
      b.disabled = false;
      const file = new File([blob], 'monggon-udesh-story.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Мөнгөн үдэш' }); return; } catch (x) { if (x && x.name === 'AbortError') return; } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
      flash(b, 'Зураг татагдлаа');
    }, 'image/png');
  });

  /* ── personal Story video: the guest's own invitation with the song, 9 seconds, downloadable ── */
  // The video shows the name, department and table; the code is not shown, since it is used in the prize draw.
  function drawStory(x, t, g) {
    const W = 1080, H = 1920, ease = v => 1 - Math.pow(1 - Math.min(1, Math.max(0, v)), 3);
    const al = (a, b) => ease((t - a) / (b - a));
    const bg = x.createRadialGradient(W / 2, 900, 120, W / 2, 960, 1250);
    bg.addColorStop(0, '#9b1428'); bg.addColorStop(0.5, '#6d0b1b'); bg.addColorStop(1, '#2a0208');
    x.globalAlpha = 1; x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.fillStyle = '#f5f1f3';
    for (let i = 0; i < 90; i++) {
      const sx = (i * 397) % W, sp = 30 + ((i * 37) % 60), sy = (((i * 613) % H) + (t * sp) / 1000) % H;
      x.globalAlpha = 0.25 + (i % 5) * 0.12; x.beginPath(); x.arc(sx, sy, 2 + (i % 4), 0, 6.283); x.fill();
    }
    x.textAlign = 'center'; x.textBaseline = 'middle';
    const put = (s, y, font, color, a, maxW) => {
      if (!s || a <= 0) return;
      x.save(); x.globalAlpha = a; x.fillStyle = color; x.font = font;
      if (maxW) { let sz = parseFloat(font.match(/(\d+)px/)[1]); while (x.measureText(s).width > maxW && sz > 20) { sz -= 2; x.font = font.replace(/\d+px/, sz + 'px'); } }
      x.fillText(s, W / 2, y); x.restore();
    };
    put('ШИНЭ ЖИЛИЙН ҮДЭШЛЭГ', 330, '600 38px IN, sans-serif', '#f3d9dd', al(300, 1200), 980);
    put('Мөнгөн үдэш', 520 + (1 - al(600, 1600)) * 40, 'italic 600 170px CG, Georgia, serif', '#e9ecef', al(600, 1600), 1020);
    put('Эрхэм хүндэт', 860, '500 44px IN, sans-serif', '#f3dfe2', al(1800, 2400));
    put(g.name, 990, '600 120px CG, Georgia, serif', '#ffffff', al(2000, 2800), 980);
    put(g.dept || '', 1100, '500 40px IN, sans-serif', '#f3dfe2', al(3400, 3800), 980);
    if (g.table) {
      put('Таны ширээ', 1270, '500 40px IN, sans-serif', '#f3dfe2', al(5000, 5400));
      put(String(g.table), 1490, '600 300px CG, Georgia, serif', '#ffffff', al(5300, 5900));
    }
    put('12 сарын 24 · Пүрэв · 18:00', 1680, '600 42px IN, sans-serif', '#f3dfe2', al(7000, 7400));
    put('B event hall · Sonne Plaza, 5 давхар', 1745, '500 36px IN, sans-serif', '#e9c3ca', al(7200, 7600), 980);
    put('Тавтай морил!', 1860, 'italic 600 80px CG, Georgia, serif', '#f4d27a', al(7800, 8400), 980);
  }
  async function storyVideo() {
    const b = $('storyVid'); if (!guest || b.disabled) return;
    const label = b.textContent; b.disabled = true; b.textContent = 'Бичиж байна… 9 сек';
    const g = guest;
    let actx = null, src = null, fail = false;
    try {
      await Promise.all([document.fonts.load('600 150px CG'), document.fonts.load('500 40px IN')]).catch(() => {});
      const ab = await (await fetch('assets/countdown.mp3')).arrayBuffer();
      actx = new (window.AudioContext || window.webkitAudioContext)();
      const buf = await new Promise((res, rej) => { const p = actx.decodeAudioData(ab, res, rej); if (p && p.catch) p.catch(rej); });
      const dest = actx.createMediaStreamDestination();
      src = actx.createBufferSource(); src.buffer = buf;
      const gain = actx.createGain(); gain.gain.setValueAtTime(1, actx.currentTime + 8.1); gain.gain.linearRampToValueAtTime(0, actx.currentTime + 9);
      src.connect(gain); gain.connect(dest);
      const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920; const x = cv.getContext('2d');
      const stream = new MediaStream([...cv.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
      const type = ['video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
      const rec = new MediaRecorder(stream, type ? { mimeType: type } : {});
      const chunks = []; rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      const stopped = new Promise(r => { rec.onstop = r; });
      rec.start(250); src.start(actx.currentTime + 0.05);
      const T0 = performance.now(), DUR = 9000;
      await new Promise(resolve => { const f = () => { const t = performance.now() - T0; drawStory(x, t, g); if (t < DUR) requestAnimationFrame(f); else resolve(); }; f(); });
      rec.stop(); await stopped;
      const mime = rec.mimeType || 'video/webm';
      const blob = new Blob(chunks, { type: mime });
      const file = new File([blob], 'monggon-udesh-urilga.' + (mime.includes('mp4') ? 'mp4' : 'webm'), { type: mime });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Мөнгөн үдэш' }); return; } catch (x2) { if (x2 && x2.name === 'AbortError') return; } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
    } catch (e) { fail = true; console.error("story video", e); }
    finally {
      try { src && src.stop(); } catch (x3) {} try { actx && actx.close(); } catch (x4) {}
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
