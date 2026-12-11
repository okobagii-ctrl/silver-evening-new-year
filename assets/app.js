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
  ['garlGate', 'garlEnv', 'garlCard', 'garlBoard', 'garlDraw'].forEach(id => FX.garland($(id), { height: 170 }));
  ['bough', 'wbough', 'dbough'].forEach(id => FX.garland($(id), { height: 110, drops: false }));
  SND.button($('snd'), { music: true });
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
    err.textContent = ''; guest = g; lsSet('mu26_code', code); envelope();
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
    SND.whoosh(); setTimeout(() => SND.shimmer(1.6), 250);
    if (!SND.muted) SND.music(true);
    env.classList.add('open');
    const r = env.getBoundingClientRect();
    setTimeout(() => snow.burst(r.left + r.width / 2, r.top + r.height * 0.15, 140), 500);
    setTimeout(() => {
      const ry = $('rays'); ry.classList.remove('go'); void ry.offsetWidth; ry.classList.add('go');
      snow.burst(r.left + r.width / 2, r.top + r.height * 0.3, 200);
      snow.burst(r.left, r.top + r.height * 0.5, 80); snow.burst(r.right, r.top + r.height * 0.5, 80);
      snow.rain(320);
      env.classList.add('gone');
    }, 1450);
    setTimeout(() => card(true), 2100);
  }
  env.addEventListener('click', openEnv);
  env.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEnv(); } });
  function card(anim) {
    $('cName').textContent = guest.name;
    $('cDept').textContent = guest.dept || '';
    $('cCode').textContent = guest.code;
    show('vCard', 'guest');
    const c = $('icard'); c.classList.remove('in'); if (anim) { void c.offsetWidth; c.classList.add('in'); setTimeout(() => { const r = c.getBoundingClientRect(); snow.burst(r.left + r.width / 2, r.top + 60, 120); }, 700); }
  }
  $('replay').addEventListener('click', () => { SND.music(false); envelope(); });
  $('other').addEventListener('click', () => { SND.music(false); lsSet('mu26_code', null); guest = null; $('codeIn').value = ''; gate(); setTimeout(() => $('codeIn').focus(), 50); });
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
  function fitStage() { stage.style.setProperty('--s', Math.min(innerWidth / 1080, innerHeight / 1920)); }
  addEventListener('resize', fitStage);
  $('btl').innerHTML = FX.tree(); $('btr').innerHTML = FX.tree();
  function boardView() { fitStage(); show('vBoard', 'board'); lsSet('mu26_board', '1'); code = ''; drawDigits(); VAULT.load().catch(() => {}); }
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
    SND.chime(); setTimeout(() => SND.phrase(), 400);
    snow.burst(innerWidth / 2, innerHeight * 0.3, 180);
    setTimeout(() => { snow.burst(innerWidth * 0.18, innerHeight * 0.22, 80); snow.burst(innerWidth * 0.82, innerHeight * 0.22, 80); snow.rain(200); }, 450);
    clearTimeout(wTimer); cancelAnimationFrame(wRaf);
    const t0 = performance.now(), bar = $('wbar');
    const step = now => { const p = Math.min(1, (now - t0) / HOLD); bar.style.width = (p * 100) + '%'; if (p < 1) wRaf = requestAnimationFrame(step); };
    wRaf = requestAnimationFrame(step);
    wTimer = setTimeout(hideWelcome, HOLD);
  }
  function hideWelcome() { clearTimeout(wTimer); cancelAnimationFrame(wRaf); const w = $('welcome'); w.classList.remove('show'); w.setAttribute('aria-hidden', 'true'); }
  $('wok').addEventListener('click', hideWelcome);
  $('lock').addEventListener('click', () => askPass(() => { lsSet('mu26_board', null); location.hash = '#admin'; }));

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
  const PRIZES = 10;
  let dData = null, spinning = false;
  async function drawView() {
    show('vDraw', 'draw'); SND.music(false);
    $('dHint').textContent = 'Жагсаалт ачаалж байна…';
    try { dData = await BACKEND.list(); } catch (e) { if (e.auth) { BACKEND.logout(); location.hash = '#admin'; return; } $('dHint').textContent = 'Холбогдож чадсангүй. Интернэтээ шалгаад хуудсаа дахин ачаална уу.'; return; }
    drawRender();
  }
  const members = () => dData.guests.filter(g => g.ue).sort((a, b) => a.n.localeCompare(b.n));
  const winSet = () => new Set((dData.winners || []).map(w => w.c));
  function drawRender(newC) {
    const ws = winSet(), M = members();
    $('wall').innerHTML = M.map(g => `<span class="nm${ws.has(g.c) ? ' won' : ''}" data-c="${esc(g.c)}">${esc(g.n)}</span>`).join('');
    const W = dData.winners || [];
    $('dList').innerHTML = Array.from({ length: PRIZES }, (_, i) => {
      const w = W[i], g = w && dData.guests.find(x => x.c === w.c);
      return w ? `<li><span class="i">${i + 1}.</span><span>${esc(g ? g.n : w.c)}<small>${esc(g ? (g.d || '') + ' · ' : '')}${esc(w.c)}</small></span></li>` : `<li class="empty"><span class="i">${i + 1}.</span><span>—</span></li>`;
    }).join('');
    const left = PRIZES - W.length, pool = M.filter(g => !ws.has(g.c)).length;
    $('dPrize').innerHTML = left > 0 ? `Шагнал <b>№${W.length + 1}</b> / ${PRIZES}` : '<b>Бүх шагнал тодорлоо!</b>';
    $('dGo').disabled = spinning || left <= 0 || !pool;
    $('dHint').textContent = !M.length ? 'ҮЭ-ийн гишүүн жагсаалтад алга.' : (left > 0 ? `${pool} ҮЭ-ийн гишүүн сугалаанд оролцож байна` : '');
  }
  function spin() {
    if (spinning || !dData) return;
    const ws = winSet(), pool = members().filter(g => !ws.has(g.c));
    if (!pool.length || (dData.winners || []).length >= PRIZES) return;
    spinning = true; $('dGo').disabled = true; SND.unlock();
    const winner = pool[Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296 * pool.length)];
    const chips = [...$('wall').querySelectorAll('.nm:not(.won)')];
    const total = FX.reduce ? 1 : 56; let i = 0, prev = null;
    SND.roll(true);
    (function step() {
      if (prev) prev.classList.remove('hot');
      const el = i < total - 1 ? chips[Math.floor(Math.random() * chips.length)] : $('wall').querySelector(`[data-c="${CSS.escape(winner.c)}"]`);
      if (el) { el.classList.add('hot'); el.scrollIntoView({ block: 'nearest' }); prev = el; }
      SND.tick(i / total);
      i++;
      if (i < total) setTimeout(step, 45 + Math.pow(i / total, 3) * 420);
      else {
        SND.roll(false);
        setTimeout(() => reveal(winner), 700);
      }
    })();
  }
  async function reveal(g) {
    const n = (dData.winners || []).length + 1;
    $('wP').textContent = 'Мөнгөн шагнал №' + n;
    $('wN').textContent = g.n; $('wD').textContent = g.d || ''; $('wC').textContent = g.c;
    const w = $('winner'); w.classList.add('show'); w.setAttribute('aria-hidden', 'false');
    SND.fanfare(); setTimeout(() => SND.phrase(), 1500); setTimeout(() => SND.shimmer(2), 300);
    snow.burst(innerWidth / 2, innerHeight * 0.4, 240);
    setTimeout(() => { snow.burst(innerWidth * 0.2, innerHeight * 0.3, 120); snow.burst(innerWidth * 0.8, innerHeight * 0.3, 120); snow.rain(400); }, 350);
    setTimeout(() => snow.burst(innerWidth / 2, innerHeight * 0.25, 160), 1100);
    dData.winners = (dData.winners || []).concat({ c: g.c, at: Date.now() });
    spinning = false; drawRender(g.c);
    try { const r = await BACKEND.win(g.c); if (r && r.winners) { dData = r; drawRender(); } } catch (e) { $('dHint').textContent = 'Азтныг хадгалж чадсангүй — интернэтээ шалгана уу.'; }
  }
  $('dGo').addEventListener('click', spin);
  $('wClose').addEventListener('click', () => { const w = $('winner'); w.classList.remove('show'); w.setAttribute('aria-hidden', 'true'); });
  let armed = false;
  $('dReset').addEventListener('click', async e => {
    const b = e.currentTarget;
    if (!armed) { armed = true; b.textContent = 'Дахин дарж баталгаажуулна уу'; setTimeout(() => { armed = false; b.textContent = 'Сугалааг шинээр эхлүүлэх'; }, 4000); return; }
    armed = false; b.textContent = 'Сугалааг шинээр эхлүүлэх';
    try { dData = await BACKEND.resetWins(); } catch (x) {} drawRender();
  });

  /* ── routing ─────────────────────────────────── */
  const need = fn => { if (BACKEND.loggedIn) fn(); else location.hash = '#admin'; };
  function route() {
    const h = location.hash;
    if (h === '#admin') return adminView();
    if (h === '#attendance') return need(attView);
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
