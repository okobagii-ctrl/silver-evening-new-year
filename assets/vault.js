/* Мөнгөн үдэш — guest records are encrypted with each guest's 4-digit code.
   The site holds no readable names: a record opens only with the right code (PBKDF2 → AES-GCM). */
(function () {
  let data = null, loading = null;
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const unhex = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  function load() {
    if (data) return Promise.resolve(data);
    if (!loading) loading = fetch('assets/guests.enc.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('guests'); return r.json(); })
      .then(j => (data = j)).catch(e => { loading = null; throw e; });
    return loading;
  }
  async function open(code) {
    code = String(code || '').replace(/\D/g, '');
    if (code.length !== 4) return null;
    const d = await load();
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(d.salt), iterations: d.iter }, base, 384));
    const item = d.items[hex(bits.slice(0, 16))];
    if (!item) return null;
    const key = await crypto.subtle.importKey('raw', bits.slice(16, 48), 'AES-GCM', false, ['decrypt']);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(item[0]) }, key, unb64(item[1]));
    const r = JSON.parse(new TextDecoder().decode(pt));
    return { code: r.c, name: r.n, dept: r.d, table: +r.t || 0, msg: r.m || '', big: r.b || '' };
  }
  window.VAULT = { load, open, count: () => load().then(d => Object.keys(d.items).length) };
})();
