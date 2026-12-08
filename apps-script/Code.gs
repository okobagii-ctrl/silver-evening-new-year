/**
 * Мөнгөн үдэш — Google Sheet backend (Apps Script web app).
 * Sheets: «Зочид» (Код | Тасаг | Нэр | Ширээ | ҮЭ | Урилга), «Ирц» (Код | Цаг | Төхөөрөмж), «Азтан» (Дараалал | Код | Цаг).
 * Change ADMIN_PASSWORD below before deploying. This file lives only in your Google account.
 */
const ADMIN_PASSWORD = 'ЭНД-НУУЦ-ҮГЭЭ-БИЧНЭ';

function sheet_(name, header) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(header); sh.setFrozenRows(1); }
  return sh;
}
const G = () => sheet_('Зочид', ['Код', 'Тасаг', 'Нэр', 'Ширээ', 'ҮЭ', 'Урилга']);
const A = () => sheet_('Ирц', ['Код', 'Цаг', 'Төхөөрөмж']);
const W = () => sheet_('Азтан', ['Дараалал', 'Код', 'Цаг']);
const out_ = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const yes_ = v => /^(1|true|тийм|т|yes|y)$/i.test(String(v).trim());
const code_ = v => String(v).replace(/\D/g, '').padStart(4, '0');

function state_() {
  const g = G().getDataRange().getValues().slice(1).filter(r => r[0] !== '')
    .map(r => ({ c: code_(r[0]), d: String(r[1]), n: String(r[2]), t: Number(r[3]) || 0, ue: yes_(r[4]) }));
  const arrivals = {};
  A().getDataRange().getValues().slice(1).forEach(r => { if (r[0] !== '') { const c = code_(r[0]); const t = new Date(r[1]).getTime(); if (!arrivals[c] || t < arrivals[c]) arrivals[c] = t; } });
  const winners = W().getDataRange().getValues().slice(1).filter(r => r[1] !== '').map(r => ({ c: code_(r[1]), at: new Date(r[2]).getTime() }));
  return { ok: true, guests: g, arrivals, winners };
}

function doGet(e) {
  const p = e.parameter || {};
  if (p.p !== ADMIN_PASSWORD) return out_({ ok: false, error: 'auth' });
  if (p.a === 'list') return out_(state_());
  return out_({ ok: false, error: 'unknown' });
}

function doPost(e) {
  let b = {};
  try { b = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'bad' }); }
  if (b.p !== ADMIN_PASSWORD) return out_({ ok: false, error: 'auth' });
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const c = code_(b.c || '');
    if (b.a === 'checkin') {
      const rows = A().getDataRange().getValues().slice(1);
      const first = !rows.some(r => code_(r[0]) === c);
      if (first) A().appendRow(["'" + c, new Date(b.at || Date.now()), String(b.dev || '')]);
      return out_({ ok: true, first });
    }
    if (b.a === 'undo') {
      const sh = A(), rows = sh.getDataRange().getValues();
      for (let i = rows.length - 1; i >= 1; i--) if (code_(rows[i][0]) === c) sh.deleteRow(i + 1);
    }
    if (b.a === 'win') {
      const rows = W().getDataRange().getValues().slice(1);
      if (!rows.some(r => code_(r[1]) === c)) W().appendRow([rows.length + 1, "'" + c, new Date()]);
    }
    if (b.a === 'resetwin') { const sh = W(); if (sh.getLastRow() > 1) sh.deleteRows(2, sh.getLastRow() - 1); }
    return out_(state_());
  } finally { lock.releaseLock(); }
}
