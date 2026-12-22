/* d7 · Песни. Пластинка вида сверху: центр далеко под экраном, видна верхняя дуга.
   pos — номер песни под иглой (дробный), берётся из прокрутки закреплённого блока; posS — сглаженный.
   Песня i стоит под углом -90° + (i - posS)·DELTA на радиусе RI и поворачивается вместе с пластинкой. */
SDR_READY.then(() => {
  // на сенсорном экране нет колеса — своя подсказка
  if (matchMedia('(hover: none), (max-width: 760px)').matches) { const h = document.querySelector('#hint'); h.dataset.t = 'recHintTouch'; h.textContent = t('recHintTouch'); }
  const $ = (s) => document.querySelector(s);
  const TYPE = { album: t('type_album'), single: t('type_single'), live: t('type_live'), feat: t('type_feat') };
  const pad = (n) => String(n).padStart(2, '0');

  // все релизы из data/seed.json: id, название, артисты, год, тип, id клипа на YouTube, band.link, обложка
  // Релизы — из админки (раздел «Релизы»). Обложки: свои квадратные файлы d7, если есть, иначе из админки.
  const COVERS = new Set(["r-18", "r-18ac", "r-abs", "r-aiga", "r-aliya", "r-ana", "r-ant", "r-aqkoilek", "r-basqa", "r-damma", "r-eslilubish", "r-grust", "r-jauap", "r-koroleva", "r-kuz", "r-melodrama", "r-neplach", "r-nesebep", "r-qansha", "r-sura", "r-taxi", "r-tun", "r-uige", "r-zazhigalki", "sq-Cl_vCTFgA74", "sq-WTvvFaIBGAY", "sq-bmcCyK7V_Z0", "sq-wLDHhCXXmMo", "yt-318nlL8v1XE", "yt-DDsqUbCHUsw", "yt-bck8wZ6VG2Q", "yt-iFiu0cmIPlo", "yt-jDkKWX1Pvqo", "yt-kWj0ZFVOySE", "yt-v651GGhIa-Y"]);
  const cover = (r, yt) => (yt && COVERS.has(`sq-${yt}`) ? `img/covers/sq-${yt}.jpg` : COVERS.has(r.id) ? `img/covers/${r.id}.jpg`
    : yt && COVERS.has(`yt-${yt}`) ? `img/covers/yt-${yt}.jpg` : r.cover || (yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : 'img/p4.jpg'));
  const ALL = (C().releases || []).filter(r => !r.hidden).map(r => {
    const yt = ytId(r.youtube || r.url);
    return {
      id: r.id, title: tr(r, 'title'), artists: r.artists || 'Sadraddin', year: Number(r.year) || '', type: TYPE[r.type] ? r.type : 'single', yt,
      url: /youtu\.?be/.test(String(r.url || '')) ? '' : safeUrl(r.url) === '#' ? '' : r.url, desc: tr(r, 'description'), cover: safeUrl(cover(r, yt)),
      spotify: r.spotify, appleMusic: r.appleMusic, youtubeMusic: r.youtubeMusic, yandex: r.yandex,
      tracks: String(tr(r, 'tracks') || '').split('\n').map(x => x.trim()).filter(Boolean),
    };
  }).map(x => (x.tracks.length ? x : { ...x, tracks: null }));
  if (!ALL.length) return;
  const byId = Object.fromEntries(ALL.map((s) => [s.id, s]));

  // на пластинке — 8 песен
  const SG = ALL.slice(0, 8);
  const N = SG.length;
  const PHOTOS = ['img/p4.jpg', 'img/p9.jpg', 'img/p6.jpg', 'img/p10.jpg', 'img/p7.jpg', 'img/p5.jpg', 'img/p8.jpg', 'img/p4.jpg'];
  // принадлежности: [вид, x, y, поворот°, размер] — доли ширины обложки от её центра
  const LAYOUTS = [
    [['photo', -0.8, -0.04, -10, 0.36], ['year', 0.7, -0.42, 0, 0.2], ['strip', 0.62, 0.52, 6]],
    [['photo', 0.8, 0.04, 9, 0.34], ['year', -0.7, -0.4, 0, 0.2], ['strip', -0.58, 0.54, -5]],
    [['photo', -0.78, 0.2, -14, 0.34], ['year', 0.72, 0.38, 0, 0.2], ['strip', 0.5, -0.62, -8]],
  ];

  // ── ссылки на площадки ──
  // В админке у релиза есть поля spotify / appleMusic / youtubeMusic / yandex; в демо-данных они пустые,
  // поэтому здесь — поиск по названию на площадке. С заполненными полями ссылки ведут прямо на песню.
  function platforms(s) {
    const q = encodeURIComponent(`Sadraddin ${s.title}`);
    const list = [
      ['Spotify', s.spotify || `https://open.spotify.com/search/${q}`],
      ['Apple Music', s.appleMusic || `https://music.apple.com/kz/search?term=${q}`],
      [t('yandex'), s.yandex || `https://music.yandex.kz/search?text=${q}`],
      ['YouTube Music', s.youtubeMusic || `https://music.youtube.com/search?q=${q}`],
    ];
    if (s.yt) list.push(['YouTube', `https://www.youtube.com/watch?v=${s.yt}`, t('clip')]);
    if (s.url) list.push([t('allPlatforms'), s.url, 'band.link']);
    return list;
  }

  // ── DOM ──
  const stage = $('#stage'), rec = $('#rec'), itemsEl = $('#items'), copy = $('#copy');
  const disc = $('#disc'), ring = $('#ring'), dctx = disc.getContext('2d'), rctx = ring.getContext('2d');
  const cursor = $('#cursor'), hint = $('#hint');

  const items = SG.map((s, i) => {
    const el = document.createElement('div');
    el.className = 'it';
    el.setAttribute('role', 'button');
    el.tabIndex = -1;
    el.setAttribute('aria-label', s.title);
    const acc = LAYOUTS[i % 3].map(([kind, x, y, r, size], j) => {
      const a = document.createElement('div');
      a.className = 'acc-i acc-i--' + kind;
      if (kind === 'photo') a.innerHTML = `<img src="${PHOTOS[i % PHOTOS.length]}" alt="" loading="lazy">`;
      if (kind === 'year') a.textContent = s.year;
      if (kind === 'strip') a.textContent = `${{ ru: 'Сторона', kz: 'Жағы', en: 'Side' }[S.lang]} ${i < 4 ? 'A' : 'B'} · ${pad(i + 1)}`;
      el.appendChild(a);
      return { el: a, kind, x, y, r, size, s: i === 0 ? 1 : 0, v: 0, k: 90 - 12 * j, rnd: Math.random() * 2 - 1, ph: Math.random() * 6 };
    });
    const core = document.createElement('div');
    core.className = 'it__core';
    core.innerHTML = `<span class="it__vinyl" style="--lbl:url('${esc(s.cover)}')"></span><img class="it__cover" src="${esc(s.cover)}" alt="" draggable="false"><span class="it__ret"><i></i><i></i><i></i><i></i></span>`;
    el.appendChild(core);
    itemsEl.appendChild(el);
    el.addEventListener('click', () => {
      if (dragMoved) return;
      if (i === active) openDrawer(s, i); else goTo(i);
    });
    el.addEventListener('mousemove', (e) => {
      if (i !== active) return cursor.classList.remove('on');
      cursor.classList.add('on');
      cursor.style.transform = `translate(${e.clientX}px, ${e.clientY + 34}px) translate(-50%, -50%)`;
    });
    el.addEventListener('mouseleave', () => cursor.classList.remove('on'));
    return { el, core, acc, blur: -1 };
  });

  const dots = SG.map((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `${pad(i + 1)} · ${s.title}`);
    b.addEventListener('click', () => goTo(i));
    $('#dots').appendChild(b);
    return b;
  });

  // ── геометрия ──
  let W, H, DPR, mob, Rr, CX, CY, RI, IW, DELTA, SEG, heroTop, glyphs = [], numFont;
  const TEXT = 'SADRADDIN · ZEIIN · 2026 · ALMATY · QAZAQSTAN · ';

  function geo() {
    W = stage.clientWidth; H = stage.clientHeight; DPR = Math.min(2, devicePixelRatio || 1);
    mob = W < 860;
    if (mob) { Rr = 1.5 * W; CX = 0.5 * W; CY = 0.5 * H + Rr; IW = Math.min(0.56 * W, 0.3 * H); RI = Rr - 0.22 * H; DELTA = 0.9 * W / RI; }
    else { Rr = 1.45 * W; CX = 0.6 * W; CY = 0.3 * H + Rr; IW = Math.min(0.2 * W, 0.34 * H); RI = Rr - 0.3 * H; DELTA = 0.4 * W / RI; }
    SEG = 0.8 * H;
    rec.style.height = H + (N - 1) * SEG + 'px';
    heroTop = rec.getBoundingClientRect().top + scrollY;
    stage.style.setProperty('--cx', CX + 'px');
    stage.style.setProperty('--needle', (CY - Rr - 10) + 'px');
    for (const it of items) { it.el.style.width = it.el.style.height = IW + 'px'; }
    for (const it of items) for (const a of it.acc) {
      if (a.kind === 'strip') a.el.style.fontSize = Math.max(9, IW * 0.042) + 'px';
      else a.el.style.width = a.size * IW + 'px';
      if (a.kind === 'year') a.el.style.fontSize = Math.max(10, IW * 0.05) + 'px';
    }
    for (const c of [disc, ring]) { c.width = W * DPR; c.height = H * DPR; }
    // буквы надписи по краю: заранее раскладываем по всей окружности
    const fs = Math.max(12, W * 0.0105), rt = Rr - 30;
    rctx.font = `600 ${fs}px Montserrat, sans-serif`;
    numFont = `600 ${Math.max(11, W * 0.009)}px Montserrat, sans-serif`;
    glyphs = [];
    let a = 0;
    const ls = fs * 0.42;
    while (a < Math.PI * 2 - 0.02) {
      for (const ch of TEXT) {
        const w = rctx.measureText(ch).width + ls;
        glyphs.push({ ch, a: a + w / 2 / rt, f: `600 ${fs}px Montserrat, sans-serif` });
        a += w / rt;
      }
    }
    glyphs.rt = rt; glyphs.font = rctx.font;
    drawDisc();
    lastRot = NaN;
  }

  const visHalf = (r) => Math.asin(Math.min(1, (Math.max(CX, W - CX) + 40) / r)) + 0.02;

  function drawDisc() {
    const c = dctx;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.clearRect(0, 0, W, H);
    // мягкая тень пластинки на белом
    c.save();
    c.shadowColor = 'rgba(0,0,0,.28)'; c.shadowBlur = 90; c.shadowOffsetY = -16;
    c.beginPath(); c.arc(CX, CY, Rr, 0, Math.PI * 2);
    const g = c.createRadialGradient(CX, CY, Rr * 0.6, CX, CY, Rr);
    g.addColorStop(0, '#151515'); g.addColorStop(1, '#0b0b0b');
    c.fillStyle = g; c.fill();
    c.restore();
    // дорожки
    c.save();
    c.beginPath(); c.arc(CX, CY, Rr, 0, Math.PI * 2); c.clip();
    const rMin = Math.max(10, CY - H - 20);
    c.lineWidth = 1;
    let k = 0;
    for (let r = Rr - 50; r > rMin; r -= 3, k++) {
      const h = visHalf(r);
      c.strokeStyle = `rgba(255,255,255,${k % 3 === 0 ? 0.045 : 0.022})`;
      c.beginPath(); c.arc(CX, CY, r, -Math.PI / 2 - h, -Math.PI / 2 + h); c.stroke();
    }
    // гладкие промежутки между песнями (как на настоящей пластинке)
    for (const f of [0.18, 0.4, 0.62]) {
      const r = Rr - 50 - f * (Rr - 50 - rMin);
      const h = visHalf(r);
      c.strokeStyle = 'rgba(20,20,20,1)'; c.lineWidth = 7;
      c.beginPath(); c.arc(CX, CY, r, -Math.PI / 2 - h, -Math.PI / 2 + h); c.stroke();
    }
    // блик: два светлых клина у верхней точки
    if (c.createConicGradient) {
      const cg = c.createConicGradient(0, CX, CY);
      [[0, 0], [0.715, 0], [0.735, 0.1], [0.745, 0], [0.76, 0], [0.775, 0.07], [0.79, 0], [1, 0]]
        .forEach(([o, a]) => cg.addColorStop(o, `rgba(255,255,255,${a})`));
      c.fillStyle = cg; c.fillRect(0, 0, W, H);
    }
    c.restore();
    // кромка
    c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1;
    c.beginPath(); c.arc(CX, CY, Rr - 2, -Math.PI / 2 - visHalf(Rr), -Math.PI / 2 + visHalf(Rr)); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.08)';
    c.beginPath(); c.arc(CX, CY, Rr - 46, -Math.PI / 2 - visHalf(Rr), -Math.PI / 2 + visHalf(Rr)); c.stroke();
  }

  let lastRot = NaN;
  const norm = (a) => { a = (a + Math.PI / 2) % (Math.PI * 2); if (a > Math.PI) a -= Math.PI * 2; if (a < -Math.PI) a += Math.PI * 2; return a; };

  function drawRing(rot) {
    const c = rctx;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.clearRect(0, 0, W, H);
    const h = visHalf(Rr);
    // насечки по краю
    c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1;
    c.beginPath();
    const st = Math.PI / 180 * 1.5;
    const k0 = Math.ceil((-Math.PI / 2 - h - rot) / st), k1 = Math.floor((-Math.PI / 2 + h - rot) / st);
    for (let k = k0; k <= k1; k++) {
      const a = k * st + rot, long = k % 5 === 0, ca = Math.cos(a), sa = Math.sin(a);
      const r0 = Rr - 6, r1 = long ? Rr - 16 : Rr - 11;
      c.moveTo(CX + r0 * ca, CY + r0 * sa); c.lineTo(CX + r1 * ca, CY + r1 * sa);
    }
    c.stroke();
    // надпись по кругу
    c.font = glyphs.font; c.fillStyle = 'rgba(255,255,255,.3)'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const ht = visHalf(glyphs.rt);
    for (const g of glyphs) {
      const a = g.a + rot, d = norm(a);
      if (d < -ht || d > ht) continue;
      c.save();
      c.translate(CX + glyphs.rt * Math.cos(a), CY + glyphs.rt * Math.sin(a));
      c.rotate(a + Math.PI / 2);
      c.fillText(g.ch, 0, 0);
      c.restore();
    }
    // номера песен над обложками
    c.font = numFont; c.fillStyle = 'rgba(255,255,255,.55)';
    const rn = RI + IW * 0.5 + (mob ? 22 : 30);
    for (let i = 0; i < N; i++) {
      const a = -Math.PI / 2 + i * DELTA + rot, d = norm(a);
      if (Math.abs(d) > visHalf(rn)) continue;
      c.save();
      c.translate(CX + rn * Math.cos(a), CY + rn * Math.sin(a));
      c.rotate(a + Math.PI / 2);
      c.fillText(pad(i + 1), 0, 0);
      c.restore();
    }
  }

  // ── состояние и прокрутка ──
  let pos = 0, posS = 0, prevS = 0, active = -1, tween = null, dragging = false, dragMoved = false, drawerOpen = false, touched = false;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const readPos = () => { pos = clamp((scrollY - heroTop) / SEG, 0, N - 1); };
  const inHero = () => scrollY >= heroTop - 2 && scrollY <= heroTop + (N - 1) * SEG + 2;

  function scrollToPos(p) { scrollTo(0, heroTop + p * SEG); }
  function goTo(i, dur = 760) {
    i = clamp(i, 0, N - 1);
    const from = scrollY, to = heroTop + i * SEG, t0 = performance.now();
    if (Math.abs(to - from) < 1) return;
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const id = {};
    tween = id;
    const step = (now) => {
      if (tween !== id) return;
      const t = Math.min(1, (now - t0) / dur);
      scrollTo(0, from + (to - from) * ease(t));
      if (t < 1) requestAnimationFrame(step); else tween = null;
    };
    requestAnimationFrame(step);
    interacted();
  }
  function interacted() { if (!touched) { touched = true; hint.classList.add('gone'); } }

  // колесо: один жест — одна песня
  let wAcc = 0, wLock = 0;
  // пока открыта шторка, страница под ней не прокручивается (overflow:hidden ломает sticky-сцену)
  const lockScroll = (e) => { if (drawerOpen && !e.target.closest('.drawer')) e.preventDefault(); };
  addEventListener('touchmove', lockScroll, { passive: false });
  addEventListener('wheel', (e) => {
    if (drawerOpen) return lockScroll(e);
    if (!inHero() || Math.abs(e.deltaY) < Math.abs(e.deltaX) * 0.5) return;
    const dir = Math.sign(e.deltaY), cur = Math.round(pos);
    if ((dir > 0 && cur >= N - 1 && pos > N - 1.02) || (dir < 0 && cur <= 0 && pos < 0.02)) return; // края — страница едет дальше
    e.preventDefault();
    if (performance.now() < wLock) return;
    wAcc += e.deltaY;
    if (Math.abs(wAcc) > 24) { goTo(cur + dir); wAcc = 0; wLock = performance.now() + 620; }
  }, { passive: false });

  // перетаскивание пластинки
  let sx = 0, sPos = 0, lx = 0, lt = 0, vel = 0, pid = null;
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('a, button')) return;
    pid = e.pointerId; sx = lx = e.clientX; lt = performance.now(); sPos = pos; vel = 0; dragMoved = false;
  });
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid) return;
    const dx = e.clientX - sx;
    if (!dragging && Math.abs(dx) > 6) { dragging = true; dragMoved = true; tween = null; stage.setPointerCapture(pid); stage.classList.add('grab'); cursor.classList.remove('on'); interacted(); }
    if (!dragging) return;
    const now = performance.now(), arc = RI * DELTA;
    vel = 0.8 * vel + 0.2 * (-(e.clientX - lx) / arc / Math.max(1, now - lt) * 1000);
    lx = e.clientX; lt = now;
    scrollToPos(clamp(sPos - dx / arc, 0, N - 1));
  });
  const endDrag = (e) => {
    if (e.pointerId !== pid) return;
    pid = null;
    if (dragging) {
      dragging = false; stage.classList.remove('grab');
      goTo(Math.round(clamp(pos + clamp(vel * 0.22, -1.2, 1.2), 0, N - 1)), 600);
      setTimeout(() => { dragMoved = false; }, 0);
    }
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  // доводка к ближайшей песне, когда прокрутка остановилась
  let snapT = 0;
  addEventListener('scroll', () => {
    readPos();
    clearTimeout(snapT);
    snapT = setTimeout(() => {
      if (!tween && !dragging && !drawerOpen && inHero() && Math.abs(pos - Math.round(pos)) > 0.01) goTo(Math.round(pos), 500);
    }, 170);
    if (scrollY > heroTop + 30) interacted();
  }, { passive: true });

  addEventListener('keydown', (e) => {
    if (drawerOpen) { if (e.key === 'Escape') closeDrawer(); return; }
    const ae = document.activeElement;
    if (!inHero() || (ae && ae !== document.body && !ae.closest('.rec__dots'))) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(Math.round(pos) + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(Math.round(pos) - 1); }
    else if (e.key === 'Enter' && ae === document.body) openDrawer(SG[active], active);
  });

  // ── текст слева ──
  const fades = ['#sub', '#desc', '#chips', '#buy'].map((s) => $(s));
  fades.forEach((f) => f.classList.add('fade'));
  let swapT = 0;
  function fillCopy(i) {
    const s = SG[i];
    $('#title').textContent = s.title;
    $('#sub').textContent = `${TYPE[s.type]} · ${s.year}`;
    $('#desc').textContent = s.desc;
    $('#desc').hidden = !s.desc;
    $('#chips').innerHTML = [TYPE[s.type], s.year, s.artists !== 'Sadraddin' ? s.artists.replace('Sadraddin, ', 'feat. ') : '', s.tracks ? t('tracksN', { n: s.tracks.length }) : '']
      .filter(Boolean).map((c) => `<li>${c}</li>`).join('');
    const clip = $('#clip');
    clip.hidden = !s.yt;
    if (s.yt) clip.href = `https://www.youtube.com/watch?v=${s.yt}`;
    $('#idxA').textContent = pad(i + 1);
    $('#idxB').textContent = pad(N);
    $('#idxBar').style.setProperty('--p', (i + 1) / N);
  }
  function setActive(i, first) {
    if (i === active) return;
    active = i;
    items.forEach((it, k) => { it.el.classList.toggle('is-on', k === i); it.el.tabIndex = k === i ? 0 : -1; });
    dots.forEach((d, k) => d.setAttribute('aria-current', k === i ? 'true' : 'false'));
    scramble(String(SG[i].year));
    if (first) return fillCopy(i);
    clearTimeout(swapT);
    fades.forEach((f) => { f.style.transitionDelay = '0ms'; });
    copy.classList.add('out');
    swapT = setTimeout(() => {
      fillCopy(i);
      copy.classList.add('in0');
      void copy.offsetWidth;
      copy.classList.remove('out', 'in0');
      fades.forEach((f, k) => { f.style.transitionDelay = 70 * (k + 1) + 'ms'; });
    }, 300);
  }
  function scramble(to) {
    const el = $('#year'), t0 = performance.now(), chars = '0123456789';
    const run = (now) => {
      const t = (now - t0) / 300;
      el.textContent = t >= 1 ? to : [...to].map((ch, k) => (t > (k + 1) / (to.length + 1) ? ch : chars[(Math.random() * 10) | 0])).join('');
      if (t < 1) requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  }
  $('#listen').addEventListener('click', () => openDrawer(SG[active], active));

  // ── главный цикл: работает, только пока пластинка на экране ──
  let visible = true, last = performance.now();
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) { last = performance.now(); requestAnimationFrame(loop); } }).observe(rec);

  function loop(now) {
    if (!visible) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    prevS = posS;
    posS += (pos - posS) * (1 - Math.exp(-dt * 11));
    if (Math.abs(pos - posS) < 0.0005) posS = pos;
    const v = (posS - prevS) / Math.max(dt, 0.001);
    const rot = -posS * DELTA;
    if (rot !== lastRot) { drawRing(rot); lastRot = rot; }
    const blur = Math.min(7, Math.round(Math.abs(v) * 2.6 * 2) / 2);
    items.forEach((it, i) => {
      const d = i - posS, ad = Math.abs(d);
      if (ad > 1.9) { it.el.style.visibility = 'hidden'; } else {
        it.el.style.visibility = '';
        const a = -Math.PI / 2 + d * DELTA;
        const x = CX + RI * Math.cos(a), y = CY + RI * Math.sin(a);
        it.el.style.transform = `translate(${x - IW / 2}px, ${y - IW / 2}px) rotate(${a + Math.PI / 2}rad)`;
        it.el.style.opacity = 1 - Math.min(0.62, ad * 0.5);
        const b = blur < 0.5 ? 0 : blur;
        if (b !== it.blur) { it.core.style.filter = b ? `blur(${b}px)` : ''; it.blur = b; }
      }
      const target = Math.max(0, 1 - ad * 1.15);
      for (const ac of it.acc) {
        ac.v += ((target - ac.s) * ac.k - 13 * ac.v) * dt;
        ac.s += ac.v * dt;
        if (ad > 1.9 && ac.s < 0.01) continue;
        const sp = 1 + (1 - ac.s) * 0.9;
        const r = ac.r + (1 - ac.s) * 80 * ac.rnd + Math.sin(now * 0.0012 + ac.ph) * 1.2;
        ac.el.style.transform = `translate(-50%, -50%) translate(${ac.x * IW * sp}px, ${ac.y * IW * sp}px) rotate(${r}deg)`;
        ac.el.style.opacity = clamp(ac.s * 1.4, 0, 1);
      }
    });
    setActive(Math.round(posS));
    requestAnimationFrame(loop);
  }

  // ── шторка ──
  const drawer = $('#drawer'), scrim = $('#scrim');
  let lastFocus = null;
  function openDrawer(s, i) {
    if (!s) return;
    lastFocus = document.activeElement;
    $('#dLbl').textContent = i >= 0 ? `${pad(i + 1)} / ${pad(N)} · ${TYPE[s.type]}` : `${TYPE[s.type]} · ${s.year}`;
    $('#dCover').src = s.cover; $('#dLabel').src = s.cover;
    $('#dCover').alt = `${t('cover')} · ${s.title}`;
    $('#dName').textContent = s.title;
    $('#dMeta').textContent = [s.artists, s.year].filter(Boolean).join(' · ');
    $('#dPlat').innerHTML = platforms(s).map(([name, url, note]) =>
      `<li><a href="${esc(safeUrl(url))}" target="_blank" rel="noopener"><span>${esc(name)}${note ? ` <small>· ${esc(note)}</small>` : ''}</span><span aria-hidden="true">↗</span></a></li>`).join('');
    $('#dTracks').innerHTML = s.tracks ? `<p class="cap drawer__h">${esc(t('album'))}</p><ol class="tracks">${s.tracks.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : '';
    $('#dVideo').innerHTML = s.yt ? `<p class="cap drawer__h">YouTube</p><button class="vid" type="button" data-yt="${esc(s.yt)}"><img src="https://i.ytimg.com/vi/${esc(s.yt)}/hqdefault.jpg" alt="" loading="lazy"><span>▶ ${esc(t('watch'))}</span></button>` : '';
    [...$('#dIn').children].forEach((c, k) => { c.style.transitionDelay = 200 + k * 60 + 'ms'; });
    drawer.scrollTop = 0;
    scrim.hidden = false;
    drawerOpen = true;
    cursor.classList.remove('on');
    requestAnimationFrame(() => { scrim.classList.add('on'); drawer.classList.add('on'); drawer.setAttribute('aria-hidden', 'false'); });
    setTimeout(() => $('#dClose').focus({ preventScroll: true }), 80);
  }
  function closeDrawer() {
    [...$('#dIn').children].forEach((c) => { c.style.transitionDelay = '0ms'; });
    drawer.classList.remove('on'); scrim.classList.remove('on'); drawer.setAttribute('aria-hidden', 'true');
    drawerOpen = false;
    setTimeout(() => { if (!drawerOpen) { scrim.hidden = true; $('#dVideo').innerHTML = ''; } }, 750);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  $('#dClose').addEventListener('click', closeDrawer);
  scrim.addEventListener('click', closeDrawer);
  $('#dVideo').addEventListener('click', (e) => {
    const b = e.target.closest('.vid');
    if (!b || b.querySelector('iframe')) return;
    b.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0" title="YouTube" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  });
  // обложка в шторке наклоняется за курсором
  const plate = $('#plate'), tilt = $('#plateTilt');
  plate.addEventListener('mousemove', (e) => {
    const r = plate.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
    tilt.style.transform = `rotateY(${px * 24}deg) rotateX(${-py * 20}deg)`;
  });
  plate.addEventListener('mouseleave', () => { tilt.style.transform = ''; });

  // ── все песни ──
  const groups = [['2025 — 2026', (y) => y >= 2025], ['2023 — 2024', (y) => y >= 2023 && y < 2025], ['2020 — 2022', (y) => y < 2023]];
  const ys = ALL.map((x) => x.year).filter(Boolean);
  $('#allCount').textContent = `${t('releasesN', { n: ALL.length })}${ys.length ? ` · ${Math.min(...ys)} — ${Math.max(...ys)}` : ''}`;
  $('#cols').innerHTML = groups.map(([h, f]) => [h, ALL.filter((s) => f(s.year))]).filter(([, l]) => l.length).map(([h, l]) => `<div class="col"><p class="cap col__h">${h}</p>${l.map((s) =>
    `<button class="row" type="button" data-id="${esc(s.id)}"><span class="row__th"><img src="${esc(s.cover)}" alt="" loading="lazy"></span><span><span class="row__t">${esc(s.title)}</span><span class="row__m">${esc(TYPE[s.type])} · ${esc(s.year)}${s.artists !== 'Sadraddin' ? ' · feat. ' + esc(s.artists.replace(/^Sadraddin,?\s*/, '')) : ''}</span></span><span class="row__go">${esc(t('listen'))}</span></button>`).join('')}</div>`).join('');
  $('#cols').addEventListener('click', (e) => {
    const b = e.target.closest('.row');
    if (!b) return;
    const s = byId[b.dataset.id];
    openDrawer(s, SG.indexOf(s));
  });

  // ── старт ──
  function init() { geo(); readPos(); posS = pos; setActive(Math.round(pos), true); }
  addEventListener('resize', () => { geo(); readPos(); });
  init();
  if (document.fonts) document.fonts.ready.then(() => { geo(); });
  window.__songs = { goTo, openDrawer: (i) => openDrawer(SG[i], i), closeDrawer, get pos() { return pos; } };
});
