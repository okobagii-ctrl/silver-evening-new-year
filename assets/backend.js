/* Мөнгөн үдэш — shared attendance & draw store.
   With SHEET_URL set, everything goes to the organiser's Google Sheet (Apps Script web app),
   so both entrance screens and the admin see one list. Without it, a local demo runs on this device. */
(function () {
  const SHEET_URL = 'https://script.google.com/macros/s/AKfycbx41NUc11twhRJKtTViXSsw78nT-hz7mlMlBgIXo3k-HuV5t6tKfAbfJ-SusbJycGE/exec';
  // Without a Sheet, the guest list comes from assets/admin.enc.json, which opens only with the admin password.
  let DEMO = null;
  async function openAdminList(p) {
    const d = await (await fetch('assets/admin.enc.json', { cache: 'no-cache' })).json();
    const unhex = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
    const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(p), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(d.salt), iterations: d.iter }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    try { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(d.iv) }, key, unb64(d.ct)))); }
    catch (e) { return null; }
  }

  const LS = { pass: 'mu26_pass', queue: 'mu26_queue', demo: 'mu26_demo_db', dev: 'mu26_device' };
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const sget = k => { try { return sessionStorage.getItem(k) || get(k, ''); } catch (e) { return get(k, ''); } };

  let pass = sget(LS.pass);
  const mode = SHEET_URL ? 'sheet' : 'demo';

  // The Sheet keeps only check-ins and winners; names come from the encrypted list, opened with the same password.
  async function withGuests(r) {
    if (!DEMO) DEMO = await openAdminList(pass);
    if (!DEMO) throw Object.assign(new Error('auth'), { auth: true, src: 'list' });
    r.guests = DEMO; return r;
  }
  async function call(a, body) {
    if (mode === 'demo') return demo(a, body || {});
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 15000);
    try {
      const r = body
        ? await fetch(SHEET_URL, { method: 'POST', body: JSON.stringify(Object.assign({ a, p: pass }, body)), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: ctl.signal })
        : await fetch(SHEET_URL + '?a=' + a + '&p=' + encodeURIComponent(pass) + '&t=' + Date.now(), { signal: ctl.signal });
      const j = await r.json();
      if (!j.ok) throw Object.assign(new Error(j.error || 'error'), { auth: j.error === 'auth', src: 'sheet' });
      return a === 'checkin' ? j : withGuests(j);
    } finally { clearTimeout(to); }
  }

  async function demo(a, b) {
    if (!DEMO) DEMO = await openAdminList(pass);
    if (!DEMO) throw Object.assign(new Error('auth'), { auth: true });
    const db = get(LS.demo, { arrivals: {}, winners: [] });
    if (a === 'checkin') { const first = !db.arrivals[b.c]; if (first) db.arrivals[b.c] = b.at || Date.now(); set(LS.demo, db); return { ok: true, first }; }
    if (a === 'undo') { delete db.arrivals[b.c]; set(LS.demo, db); }
    if (a === 'win' && !db.winners.some(w => w.c === b.c)) { db.winners.push({ c: b.c, at: Date.now() }); set(LS.demo, db); }
    if (a === 'resetwin') { db.winners = []; set(LS.demo, db); }
    return { ok: true, guests: DEMO, arrivals: db.arrivals, winners: db.winners };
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
      pass = p; DEMO = null;
      try { await call('list'); } catch (e) { pass = ''; DEMO = null; if (e.auth) return e.src || 'list'; throw e; }
      try { sessionStorage.setItem(LS.pass, p); } catch (e) {}
      if (remember) set(LS.pass, p);
      return true;
    },
    logout() { pass = ''; DEMO = null; try { sessionStorage.removeItem(LS.pass); } catch (e) {} try { localStorage.removeItem(LS.pass); } catch (e) {} },
    check: p => p === pass,
    // the last good list stays on this device, so the draw still opens when the connection is down
    list: () => call('list').then(r => { try { sessionStorage.setItem('mu26_list', JSON.stringify(r)); } catch (e) {} return r; })
      .catch(e => { if (!e.auth) { try { const s = sessionStorage.getItem('mu26_list'); if (s) return JSON.parse(s); } catch (x) {} } throw e; }),
    checkin(c) { enqueue({ a: 'checkin', c, at: Date.now(), dev: get(LS.dev, '') }); },
    undo: c => call('undo', { c }),
    win: c => call('win', { c }).catch(() => { enqueue({ a: 'win', c }); return null; }),
    resetWins: () => call('resetwin', {}),
    flush
  };
})();
