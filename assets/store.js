/* Мөнгөн үдэш — data kept only on this device (localStorage). The site's code holds no guest names. */
(function () {
  const K = { guests: 'mu26_guests', demo: 'mu26_demo', arr: 'mu26_arrivals', draw: 'mu26_draw' };
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const yes = v => v === true || v === 1 || /^(1|true|yes|тийм|т|y|гишүүн)$/i.test(String(v == null ? '' : v).trim());

  function normalise(data) {
    const list = Array.isArray(data) ? data : (data && Array.isArray(data.guests) ? data.guests : null);
    if (!list) throw new Error('«guests» жагсаалт олдсонгүй');
    const out = [], seen = new Set();
    for (const r of list) {
      const no = String(r.no == null ? '' : r.no).replace(/\D/g, '').padStart(3, '0').slice(-3);
      const name = String(r.name || '').trim();
      if (!/^\d{3}$/.test(no) || no === '000' || !name || seen.has(no)) continue;
      seen.add(no);
      out.push({ no, name, table: parseInt(r.table, 10) || 0, years: parseInt(r.years, 10) || 0, msg: String(r.msg || '').trim(), ue: yes(r.ue), paper: yes(r.paper) });
    }
    if (!out.length) throw new Error('хүчинтэй мөр алга');
    return out.sort((a, b) => a.no.localeCompare(b.no));
  }

  const DEMO = [
    { no: '001', name: 'Бат-Эрдэнэ', table: 1, years: 12, ue: true, msg: 'Арван хоёр жилийн турш дохио, холбооны ажлыг нуруун дээрээ үүрэн, хамт олноо үргэлж түшиж ирсэнд тань чин сэтгэлээсээ баярлалаа.' },
    { no: '002', name: 'Оюунчимэг', table: 1, years: 8, ue: true, msg: 'Найман жил хамт байж, ажил бүрт дулаан сэтгэл, нямбай хандлагаа шингээсэнд тань баярлалаа. Энэ үдэш Танд зориулагдсан.' },
    { no: '003', name: 'Ганбаатар', table: 4, years: 25, ue: false, msg: 'Хорин таван жилийн туршлага, ахмадын ухаанаараа биднийг удирдан чиглүүлсэнд тань гүн талархал илэрхийлье.' },
    { no: '004', name: 'Сарантуяа', table: 7, years: 3, ue: true, msg: 'Гурван жилийн дотор хамт олныхоо нэг хэсэг болж, шинэ санаа, эрч хүчээ бидэнтэй хуваалцсанд тань баярлалаа.' },
    { no: '005', name: 'Төмөрбаатар', table: 12, years: 1, ue: false, msg: 'Бидэнтэй хамт өнгөрүүлсэн анхны жилдээ ийм сайн ажилласанд баяр хүргэе. Хамтдаа олон сайхан он угтъя.' },
    { no: '006', name: 'Нарантуяа', table: 17, years: 15, ue: true, msg: 'Арван таван жилийн турш энэ хамт олны зүрх болж явсанд тань баярлалаа. Шинэ оны сайхан үдшийг хамтдаа угтъя.' },
    { no: '007', name: 'Энхжаргал', table: 9, years: 6, ue: true, msg: 'Зургаан жилийн турш хамт олондоо гэрэл гэгээ түгээсэнд тань баярлалаа.' },
    { no: '008', name: 'Мөнх-Очир', table: 14, years: 10, ue: true, msg: 'Арван жилийн турш шугам сүлжээг найдвартай ажиллуулсанд тань баярлалаа.' }
  ];

  window.STORE = {
    guests: () => get(K.guests, []),
    isDemo: () => get(K.demo, false),
    load(data) { const g = normalise(data); set(K.guests, g); set(K.demo, false); return g; },
    loadDemo() { const g = normalise(DEMO); set(K.guests, g); set(K.demo, true); return g; },
    arrivals: () => get(K.arr, {}),
    checkIn(no) { const a = get(K.arr, {}); if (!a[no]) { a[no] = Date.now(); set(K.arr, a); return true; } return false; },
    undo(no) { const a = get(K.arr, {}); delete a[no]; set(K.arr, a); },
    clearArrivals() { set(K.arr, {}); },
    winners: () => get(K.draw, []),
    addWinner(no) { const w = get(K.draw, []); if (!w.some(x => x.no === no)) { w.push({ no, at: Date.now() }); set(K.draw, w); } return w; },
    resetDraw() { set(K.draw, []); },
    onChange(fn) { addEventListener('storage', e => { if (Object.values(K).includes(e.key)) fn(e.key); }); }
  };
})();
