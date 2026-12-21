/* Мөнгөн үдэш — hall floor plan (schematic). PLAN.svg({ target, here, callout }) returns SVG markup.
   Layout (from the organiser's reference drawing): main entrance on the right of the foyer; welcome board beside
   the hall door; changing rooms (men's, women's) in the foyer's lower-left corner; photo corner beside them;
   stage + screen in front of the tables; WC and smoking room on the left. */
(function () {
  const F = 'font-family="IN,Inter,sans-serif"';
  // 15 tables: 5 + 5 + 5
  const ROWS = [[150, 5, 110], [250, 5, 110], [350, 5, 110]];
  const TABLES = [];
  // numbering runs right-to-left in each row, so the diagram matches the real hall (table 1 on the right)
  for (const [y, n, g] of ROWS) for (let i = 0; i < n; i++) TABLES.push({ x: 450 - (n - 1) * g / 2 + (n - 1 - i) * g, y });
  const AISLE = { 150: 200, 250: 300, 350: 400 };
  const BOARD = { x: 494, y: 466 };

  const txt = (x, y, s, o = {}) => `<text x="${x}" y="${y}" text-anchor="${o.a || 'middle'}" ${F} font-size="${o.s || 13}" font-weight="${o.w || 400}" fill="${o.c || '#6b6266'}">${s}</text>`;
  const room = (x, y, w, h, lines, fill = '#eef0f2') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${fill}" stroke="#cfd3d7"/>` +
    lines.map((t, i) => txt(x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * 15 + 5, t, { s: 12 })).join('');

  function svg(o) {
    o = o || {};
    const target = +o.target || 0;
    let s = `<svg viewBox="0 0 870 640" role="img" aria-label="Танхимын схем" style="display:block;width:100%;height:auto">` +
      `<rect width="870" height="640" fill="#fff"/>` +
      // hall
      `<rect x="120" y="20" width="660" height="420" rx="4" fill="#fbfbfc" stroke="#aeb3b9" stroke-width="1.6"/>` +
      `<rect x="300" y="28" width="300" height="10" rx="2" fill="#1c1416"/>` + txt(450, 36, 'ДЭЛГЭЦ', { s: 8, c: '#fff' }) +
      `<rect x="310" y="44" width="280" height="50" rx="4" fill="#7e0f1c"/>` + txt(450, 75, 'Тайз', { s: 15, w: 600, c: '#fff' }) +
      txt(450, 432, 'Хүлээн авалтын заал', { s: 12 }) +
      // left rooms
      `<rect x="78" y="70" width="42" height="270" fill="#f3f4f5" stroke="#dfe1e4"/>` + `<path d="M120 300v26" stroke="#fff" stroke-width="5"/>` +
      room(2, 70, 76, 84, ['00', 'Ариун', 'цэвэр']) + room(2, 166, 76, 84, ['Тамхины', 'өрөө']) +
      `<path d="M78 100v24M78 196v24" stroke="#fff" stroke-width="4"/>` +
      // foyer — laid out as in the organiser's reference drawing
      `<rect x="120" y="440" width="660" height="190" rx="4" fill="#f7f7f8" stroke="#aeb3b9" stroke-width="1.6"/>` +
      txt(683, 556, 'Үүдний танхим', { s: 12 }) +
      // hall door (gap) + label
      `<path d="M382 440h66" stroke="#f7f7f8" stroke-width="5"/>` + `<path d="M382 436v8M448 436v8" stroke="#7e0f1c" stroke-width="2"/>` +
      txt(415, 458, 'Танхимын хаалга', { s: 11, c: '#7e0f1c', w: 600 }) +
      // changing rooms in the lower-left corner: men's, then women's
      `<rect x="121" y="555" width="230" height="74" fill="#eef0f2"/>` +
      `<path d="M121 555H351V629M236 555V629" fill="none" stroke="#8f959b" stroke-width="3"/>` +
      `<path d="M134 555h22M324 555h22" stroke="#eef0f2" stroke-width="5"/>` +
      `<path d="M156 555a22 22 0 0 0-22-22M324 555a22 22 0 0 1 22-22" fill="none" stroke="#a7acb2" stroke-width="1" stroke-dasharray="3 3"/><path d="M134 555v-22M346 555v-22" stroke="#7e0f1c" stroke-width="2"/>` +
      txt(178, 590, 'Эрэгтэй', { s: 12, w: 600, c: '#4a4246' }) + txt(178, 606, 'хувцас солих өрөө', { s: 10.5 }) +
      txt(293, 590, 'Эмэгтэй', { s: 12, w: 600, c: '#4a4246' }) + txt(293, 606, 'хувцас солих өрөө', { s: 10.5 }) +
      // photo corner next to them, along the bottom wall
      `<rect x="362" y="584" width="210" height="34" rx="3" fill="#f6e7e9" stroke="#e2c4c8"/>` + txt(467, 606, 'Зураг авах булан', { s: 12, c: '#7e0f1c', w: 600 }) +
      `<rect x="362" y="620" width="210" height="6" rx="2" fill="#b9bec4"/>` +
      // main entrance on the right
      `<path d="M780 474v36" stroke="#f7f7f8" stroke-width="5"/>` +
      `<path d="M858 492h-62" stroke="#a3162b" stroke-width="2.4"/><path d="M806 484l-11 8 11 8" fill="none" stroke="#a3162b" stroke-width="2.4" stroke-linejoin="round"/>` +
      txt(826, 520, 'Гол орц', { s: 12, w: 600, c: '#a3162b' }) +
      // welcome board beside the hall door
      `<rect x="${BOARD.x - 12}" y="${BOARD.y - 18}" width="24" height="34" rx="3" fill="#a3162b" stroke="#7e0f1c"/>` +
      `<rect x="${BOARD.x - 8}" y="${BOARD.y - 14}" width="16" height="22" rx="1.5" fill="#fff" opacity=".9"/>` +
      txt(BOARD.x + 20, BOARD.y - 4, 'Угтах самбар', { a: 'start', s: 12, w: 600, c: '#1c1416' });
    if (o.callout) s += txt(BOARD.x + 20, BOARD.y + 12, 'Урилгын кодоо оруулж ширээгээ', { a: 'start', s: 11, c: '#a3162b' }) + txt(BOARD.x + 20, BOARD.y + 26, 'заалгуулж, ирцээ бүртгүүлнэ үү', { a: 'start', s: 11, c: '#a3162b' });
    const t = TABLES[target - 1];
    if (t) {
      const ay = AISLE[t.y];
      s += `<path class="route" d="M858 492H415V${ay}H${t.x}V${t.y + 27}" fill="none" stroke="#a3162b" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="9 8"/>`;
    }
    TABLES.forEach((p, i) => {
      const on = i + 1 === target, dim = target && !on;
      if (on) s += `<circle class="ring" cx="${p.x}" cy="${p.y}" r="27" fill="none" stroke="#a3162b" stroke-width="3"/>`;
      if (!target) for (let j = 0; j < 10; j++) { const a = j / 10 * 6.283; s += `<circle cx="${(p.x + Math.cos(a) * 31).toFixed(1)}" cy="${(p.y + Math.sin(a) * 31).toFixed(1)}" r="3.1" fill="#cfd3d7"/>`; }
      s += `<circle cx="${p.x}" cy="${p.y}" r="${on ? 29 : 23}" fill="${on ? '#a3162b' : '#fff'}" stroke="${on ? '#a3162b' : (dim ? '#d5d8dc' : '#a3162b')}" stroke-width="1.6"/>` +
        txt(p.x, p.y + (on ? 7 : 5), i + 1, { s: on ? 21 : 14, w: 600, c: on ? '#fff' : (dim ? '#a7acb2' : '#7e0f1c') });
    });
    if (o.here) s += `<circle cx="${BOARD.x}" cy="${BOARD.y + 26}" r="6" fill="#1c1416"/>` + txt(BOARD.x + 20, BOARD.y + 30, 'Та энд', { a: 'start', s: 13, w: 600, c: '#1c1416' });
    return s + '</svg>';
  }
  window.PLAN = { svg, tables: TABLES.length };
})();
