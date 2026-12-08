/* Мөнгөн үдэш — shared attendance & draw store.
   With SHEET_URL set, everything goes to the organiser's Google Sheet (Apps Script web app),
   so both entrance screens and the admin see one list. Without it, a local demo runs on this device. */
(function () {
  const SHEET_URL = '';   // ← Apps Script "Web app" URL (…/exec) goes here
  const DEMO_PASS = 'demo2026';
  const DEMO = [
    ['4827', 'Холбооны тасаг', 'Бат-Эрдэнэ', 1, 1], ['3519', 'Холбооны тасаг', 'Оюунчимэг', 1, 1], ['7064', 'Дохиоллын тасаг', 'Ганбаатар', 4, 0],
    ['2941', 'Дохиоллын тасаг', 'Сарантуяа', 7, 1], ['8356', 'Засварын тасаг', 'Төмөрбаатар', 12, 0], ['6172', 'Засварын тасаг', 'Нарантуяа', 17, 1],
    ['5408', 'Холбооны тасаг', 'Энхжаргал', 9, 1], ['1793', 'Дохиоллын тасаг', 'Мөнх-Очир', 14, 1]
  ].map(([c, d, n, t, ue]) => ({ c, d, n, t, ue: !!ue }));

  const LS = { pass: 'mu26_pass', queue: 'mu26_queue', demo: 'mu26_demo_db', dev: 'mu26_device' };
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const sget = k => { try { return sessionStorage.getItem(k) || get(k, ''); } catch (e) { return get(k, ''); } };

  let pass = sget(LS.pass);
  const mode = SHEET_URL ? 'sheet' : 'demo';

  async function call(a, body) {
    if (mode === 'demo') return demo(a, body || {});
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 15000);
    try {
      const r = body
        ? await fetch(SHEET_URL, { method: 'POST', body: JSON.stringify(Object.assign({ a, p: pass }, body)), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: ctl.signal })
        : await fetch(SHEET_URL + '?a=' + a + '&p=' + encodeURIComponent(pass) + '&t=' + Date.now(), { signal: ctl.signal });
      const j = await r.json();
      if (!j.ok) throw Object.assign(new Error(j.error || 'error'), { auth: j.error === 'auth' });
      return j;
    } finally { clearTimeout(to); }
  }

  function demo(a, b) {
    const db = get(LS.demo, { arrivals: {}, winners: [] });
    if (pass !== DEMO_PASS) return Promise.reject(Object.assign(new Error('auth'), { auth: true }));
    if (a === 'checkin') { const first = !db.arrivals[b.c]; if (first) db.arrivals[b.c] = b.at || Date.now(); set(LS.demo, db); return Promise.resolve({ ok: true, first }); }
    if (a === 'undo') { delete db.arrivals[b.c]; set(LS.demo, db); }
    if (a === 'win' && !db.winners.some(w => w.c === b.c)) { db.winners.push({ c: b.c, at: Date.now() }); set(LS.demo, db); }
    if (a === 'resetwin') { db.winners = []; set(LS.demo, db); }
    return Promise.resolve({ ok: true, guests: DEMO, arrivals: db.arrivals, winners: db.winners });
  }

  // Check-ins are queued on the device first, so a dropped connection never loses one.
  function enqueue(item) { const q = get(LS.queue, []); q.push(item); set(LS.queue, q); flush(); }
  let flushing = false;
  async function flush() {
    if (flushing || !pass) return; flushing = true;
    try {
      let q = get(LS.queue, []);
      while (q.length) {
        await call(q[0].a, q[0]);
        q = get(LS.queue, []); q.shift(); set(LS.queue, q);
      }
    } catch (e) { /* keep for next try */ } finally { flushing = false; }
  }
  setInterval(flush, 8000); addEventListener('online', flush);

  window.BACKEND = {
    mode,
    get pending() { return get(LS.queue, []).length; },
    get loggedIn() { return !!pass; },
    get device() { return get(LS.dev, ''); },
    setDevice(d) { set(LS.dev, d); },
    async login(p, remember) {
      pass = p;
      try { await call('list'); } catch (e) { pass = ''; if (e.auth) return false; throw e; }
      try { sessionStorage.setItem(LS.pass, p); } catch (e) {}
      if (remember) set(LS.pass, p);
      return true;
    },
    logout() { pass = ''; try { sessionStorage.removeItem(LS.pass); } catch (e) {} try { localStorage.removeItem(LS.pass); } catch (e) {} },
    check: p => p === pass,
    list: () => call('list'),
    checkin(c) { enqueue({ a: 'checkin', c, at: Date.now(), dev: get(LS.dev, '') }); },
    undo: c => call('undo', { c }),
    win: c => call('win', { c }),
    resetWins: () => call('resetwin', {}),
    flush
  };
})();
