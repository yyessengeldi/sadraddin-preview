// Скачивание билетов файлом PDF (кабинет и страница билетов). Всё рисуется в браузере: каждый билет —
// страница с картинкой (canvas → JPEG), PDF собирается вручную, без библиотек и без запросов к серверу.
// Картинкой — чтобы казахские и русские буквы выглядели одинаково на любом телефоне.
// downloadTickets(заказ из /api/tickets/order или /api/fan/tickets, seq — один билет; без него все действующие)
(() => {
  const W = 1080, H = 1920;
  const FONT = 'Montserrat, system-ui, sans-serif';

  const loadImg = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  // своё фото билета из админки; чужой адрес — только если сервер разрешает (CORS), иначе PDF не соберётся — тогда фото d7
  const loadTicketImg = async c => {
    const u = safeUrl(c.ticketImg);
    if (u && u !== '#') {
      const img = await new Promise(ok => { const i = new Image(); if (new URL(u, location.href).origin !== location.origin) i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; });
      if (img) { img.own = true; return img; } // своё фото — в цвете
    }
    return loadImg(concertPhoto(c));
  };

  // строка, которая всегда помещается в ширину max: сначала уменьшаем шрифт, потом обрезаем
  function text(x, str, left, top, { size, weight = 400, color = '#0b0b0b', max = W - 160, align = 'left', spacing = 0 }) {
    let s = String(str ?? '');
    if ('letterSpacing' in x) x.letterSpacing = `${spacing}px`;
    const set = () => { x.font = `${weight} ${size}px ${FONT}`; };
    set();
    while (x.measureText(s).width > max && size > 24) { size -= 2; set(); }
    while (x.measureText(s).width > max && s.length > 2) s = `${s.slice(0, -2)}…`;
    x.fillStyle = color; x.textAlign = align; x.textBaseline = 'alphabetic';
    x.fillText(s, left, top);
  }

  function header(x, photo, logo, c) {
    const h = 560;
    x.fillStyle = '#0b0b0b'; x.fillRect(0, 0, W, h);
    if (photo) {
      const k = Math.max(W / photo.width, h / photo.height), pw = photo.width * k, ph = photo.height * k;
      x.save(); x.beginPath(); x.rect(0, 0, W, h); x.clip();
      x.drawImage(photo, (W - pw) / 2, (h - ph) / 3, pw, ph);
      if (!photo.own) { x.globalCompositeOperation = 'saturation'; x.fillStyle = '#000'; x.fillRect(0, 0, W, h); } // фото d7 — ч/б
      x.restore();
    }
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(.45, 'rgba(0,0,0,.15)'); g.addColorStop(1, 'rgba(0,0,0,.8)');
    x.fillStyle = g; x.fillRect(0, 0, W, h);
    let left = 80;
    if (logo) { // знак Sar белым
      const m = document.createElement('canvas'); m.width = 80; m.height = Math.round(80 * logo.height / logo.width);
      const mx = m.getContext('2d');
      mx.drawImage(logo, 0, 0, m.width, m.height); mx.globalCompositeOperation = 'source-in'; mx.fillStyle = '#fff'; mx.fillRect(0, 0, m.width, m.height);
      x.drawImage(m, left, 70); left += 104;
    }
    text(x, 'SADRADDIN', left, 115, { size: 30, weight: 600, color: '#fff', spacing: 9 });
    text(x, tr(c, 'title') || 'Live', 80, 420, { size: 38, weight: 500, color: '#fff' });
    text(x, tr(c, 'city'), 80, 515, { size: 96, weight: 500, color: '#fff' });
  }

  function page(x, { o, tk, i, n, photo, logo, qrcode }) {
    const c = o.concert || {}, d = toDate(c.date), full = findFull(c.id);
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    header(x, photo, logo, c);

    if (d) {
      const day = String(d.getDate());
      text(x, day, 80, 710, { size: 130, max: 220 });
      x.font = `400 130px ${FONT}`;
      const left = 80 + x.measureText(day).width + 36;
      text(x, `${monthG(d)} ${d.getFullYear()}`, left, 655, { size: 46, max: W - left - 80 });
      text(x, `${wday(d)} · ${hm(d)}`, left, 710, { size: 38, color: '#6b6b6b', max: W - left - 80 });
    }
    x.fillStyle = '#e4e4e4'; x.fillRect(80, 755, W - 160, 2);

    const field = (label, value, left, top, max) => {
      text(x, String(label).toUpperCase(), left, top, { size: 24, weight: 600, color: '#6b6b6b', max, spacing: 3 });
      text(x, value || '—', left, top + 52, { size: 40, weight: 500, max });
    };
    const [row, seat] = tk.seat ? tk.seat.split('-') : [];
    field(t('zone'), o.zone ? tr(o.zone, 'name') : '', 80, 815, 430);
    if (tk.seat) field(t('seat'), t('rowSeat', { r: row, s: seat }), 560, 815, 440);
    else if (full.ageLimit) field(t('ageL'), full.ageLimit, 560, 815, 440);
    field(t('venue'), tr(c, 'venue'), 80, 925, W - 160);
    if (full.doorsAt) field(t('doors'), full.doorsAt, 80, 1035, 430);
    if (tk.seat && full.ageLimit) field(t('ageL'), full.ageLimit, 560, 1035, 440);

    x.strokeStyle = '#bdbdbd'; x.lineWidth = 2; x.setLineDash([14, 12]);
    x.beginPath(); x.moveTo(80, 1130); x.lineTo(W - 80, 1130); x.stroke(); x.setLineDash([]);

    const q = qrcode(0, 'M');
    q.addData(tk.code); q.make();
    const mods = q.getModuleCount(), cell = Math.floor(560 / mods), size = cell * mods, qx = Math.round((W - size) / 2), qy = 1170 + Math.round((560 - size) / 2);
    x.fillStyle = '#000';
    for (let r = 0; r < mods; r++) for (let col = 0; col < mods; col++) if (q.isDark(r, col)) x.fillRect(qx + col * cell, qy + r * cell, cell, cell);

    text(x, t('ticketNofM', { i, n }), W / 2, 1785, { size: 36, weight: 600, align: 'center' });
    text(x, [`№ ${o.number}-${String(tk.seq).padStart(2, '0')}`, S.fan?.name].filter(Boolean).join(' · '), W / 2, 1835, { size: 30, color: '#6b6b6b', align: 'center' });
    text(x, t('pdfHint'), W / 2, 1885, { size: 24, color: '#6b6b6b', align: 'center' });
  }
  // двери и возраст есть только в контенте сайта (если показ концертов включён)
  const findFull = id => (C().concerts || []).find(c => c.id === id) || {};

  // PDF из картинок: 1 — каталог, 2 — список страниц, дальше на каждую страницу три объекта (страница, команды, JPEG)
  function pdf(jpegs) {
    const enc = new TextEncoder(), parts = [], offsets = [];
    let len = 0;
    const push = v => { const b = typeof v === 'string' ? enc.encode(v) : v; parts.push(b); len += b.length; };
    const obj = (id, dict, stream) => {
      offsets[id] = len;
      push(`${id} 0 obj\n${dict}\n`);
      if (stream) { push('stream\n'); push(stream); push('\nendstream\n'); }
      push('endobj\n');
    };
    const PW = 360, PH = 640; // размер страницы в пунктах, пропорция как у картинки
    push('%PDF-1.4\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, `<< /Type /Pages /Count ${jpegs.length} /Kids [${jpegs.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`);
    jpegs.forEach((jpg, i) => {
      const id = 3 + i * 3, draw = `q ${PW} 0 0 ${PH} 0 0 cm /Im0 Do Q`;
      obj(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im0 ${id + 2} 0 R >> >> /Contents ${id + 1} 0 R >>`);
      obj(id + 1, `<< /Length ${draw.length} >>`, draw);
      obj(id + 2, `<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>`, jpg);
    });
    const count = 3 + jpegs.length * 3, xref = len;
    push(`xref\n0 ${count}\n0000000000 65535 f \n`);
    for (let id = 1; id < count; id++) push(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
    push(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(parts, { type: 'application/pdf' });
  }

  async function downloadTickets(o, seq) {
    const all = o.tickets || [];
    const list = all.filter(tk => tk.status === 'valid' && (seq == null || tk.seq === seq));
    if (!list.length) throw new Error('no_tickets');
    const c = o.concert || {};
    // шрифт должен загрузиться до рисования, с казахскими и русскими буквами
    const sample = 'SADRADDIN Билет Қазақ әғқңөұүһі 0123456789 №';
    const [qrcode, photo, logo] = await Promise.all([
      loadQr(), loadTicketImg(c), loadImg('img/sar.png'),
      ...[400, 500, 600].map(w => document.fonts?.load(`${w} 40px Montserrat`, sample).catch(() => {})),
    ]);
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    const x = canvas.getContext('2d');
    const jpegs = [];
    for (const tk of list) {
      page(x, { o, tk, i: all.indexOf(tk) + 1, n: all.length, photo, logo, qrcode });
      const blob = await new Promise((ok, no) => canvas.toBlob(b => (b ? ok(b) : no(new Error('canvas'))), 'image/jpeg', .92));
      jpegs.push(new Uint8Array(await blob.arrayBuffer()));
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(pdf(jpegs));
    a.download = `sadraddin-${o.number}${seq == null ? '' : `-${String(seq).padStart(2, '0')}`}.pdf`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }

  // кнопка: пока файл готовится — «Готовим файл…», при ошибке — сообщение на кнопке
  window.saveTickets = async (btn, order, seq) => {
    const label = btn.textContent;
    btn.disabled = true; btn.textContent = t('pdfWait');
    try { await downloadTickets(order, seq); btn.textContent = label; }
    catch (e) { console.error(e); btn.textContent = t('pdfFail'); setTimeout(() => { btn.textContent = label; }, 4000); }
    btn.disabled = false;
  };
})();
