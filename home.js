// Главная d7: кадр первого экрана, концерт во время продажи, клипы-гармошка, регистрация фанатов.
(() => {
  const hero = $('#hero');
  // знак в шапке появляется, когда обложка ушла
  new IntersectionObserver(([e]) => document.body.classList.toggle('scrolled', !e.isIntersecting), { threshold: 0.1 }).observe(hero);

  SDR_READY.then(() => {
    heroFrame();
    concert().then(on => { if (!on) poster(); });
    clips();
    tiles();
    const mail = (C().contacts || []).find(c => c.email);
    if (mail) { $('#partnerLink').href = `mailto:${mail.email}`; $('#partnerLink').hidden = false; }
    $('#joinConsent').innerHTML = `${esc(t('consent'))} ${policyLink()}`;
    join();
  });

  // ── три фото внизу главной: картинка, подпись и ссылка из админки («Главная» → «Три фото»), пусто — как в дизайне ──
  function tiles() {
    const h = C().home || {};
    const alb = (C().releases || []).find(r => r.type === 'album');
    const def = [
      { img: 'img/p4.jpg', url: 'songs.html', label: t('music') },
      { img: 'img/p5.jpg', url: 'shop.html', label: t('shop') },
      { img: 'img/p7.jpg', url: 'songs.html#all', label: alb ? t('albumX', { x: tr(alb, 'title') }) : t('allSongs') },
    ];
    def.forEach((d, i) => {
      const n = i + 1, a = $(`#tile${n}`);
      if (!a) return;
      const img = safeUrl(String(h[`tile${n}Img`] || '').trim());
      const url = safeUrl(String(h[`tile${n}Url`] || '').trim());
      const label = String(tr(h, `tile${n}Label`) || '').trim();
      $('img', a).src = img !== '#' && img ? img : d.img;
      $('.tile__label', a).textContent = label || d.label;
      a.href = url !== '#' && url ? url : d.url;
      let ext = false;
      try { ext = new URL(a.href, location.href).origin !== location.origin; } catch (e) {}
      if (ext) { a.target = '_blank'; a.rel = 'noopener'; } else { a.removeAttribute('target'); a.removeAttribute('rel'); }
    });
  }

  // ── 1 · кадр первого экрана из админки: видео, фото по кругу, отдельный вертикальный кадр для телефона ──
  function heroFrame() {
    const h = C().home || {};
    const photos = String(h.heroPhotos || '').split('\n').map(x => x.trim()).filter(Boolean).map(safeUrl).filter(u => u !== '#');
    const phone = h.heroPhotoMobile ? safeUrl(h.heroPhotoMobile) : '';
    const video = h.heroVideo ? safeUrl(h.heroVideo) : '';
    const pic = $('#heroImg');
    // свой кадр из админки показываем в цвете (как загрузили); встроенные кадры d7 — ч/б
    if ((video && video !== '#') || photos.length || phone) pic.classList.add('own');
    if (video && video !== '#') {
      pic.innerHTML = `<video src="${esc(video)}" ${photos[0] ? `poster="${esc(photos[0])}"` : ''} muted autoplay loop playsinline aria-hidden="true"></video>`;
      return;
    }
    if (!photos.length && !phone) return;           // пусто — остаётся встроенный кадр d7
    const first = photos[0] || 'img/p8.jpg';
    pic.innerHTML = `${phone ? `<source media="(max-width: 760px)" srcset="${esc(phone)}">` : ''}<img src="${esc(first)}" alt="Sadraddin" fetchpriority="high">`;
    if (photos.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let i = 0;
    setInterval(() => {
      if (document.hidden || (phone && matchMedia('(max-width: 760px)').matches)) return;
      i = (i + 1) % photos.length;
      $('img', pic).src = photos[i];
    }, 6000);
  }

  // ── 2 · концерт: только своя продажа в фазе open / soon / paused (как в CLAUDE.md: «концерты редкие») ──
  async function concert() {
    let found = null;
    for (const c of upcoming().filter(x => x.ticketMode === 'own').slice(0, 4)) {
      try {
        const info = await api(`/api/tickets/${encodeURIComponent(c.id)}`);
        if (['open', 'soon', 'paused'].includes(info.phase)) { found = { c, info }; break; }
      } catch { /* следующий */ }
    }
    if (!found) return false;
    const { c, info } = found, d = toDate(c.date);
    const minPrice = (info.zones || []).length ? Math.min(...info.zones.map(z => z.price)) : 0;
    const note = info.phase === 'open'
      ? [minPrice && t('from', { x: money(minPrice) }), info.perBuyer && `${t('perBuyer')}: ${t('upTo', { n: info.perBuyer })}`].filter(Boolean).join(' · ')
      : info.phase === 'soon' ? t('ph_soon', { x: `${dLong(toDate(info.opensAt))}, ${hm(toDate(info.opensAt))}` }) : t(`ph_${info.phase}`);
    const sec = $('#concert');
    sec.innerHTML = `<div class="wrap sec-head sec-head--center"><h2 class="h2">${esc(t('concert'))}</h2></div>
      <div class="concert__frame">
        <img class="concert__bg" src="${esc(concertPhoto(c))}" alt="" loading="lazy">
        <div class="concert__body">
          <p class="cap">${esc(t('concert'))} · ${esc(tr(c, 'city'))}</p>
          <h3 class="concert__title">${esc(tr(c, 'title') || 'Sadraddin')}</h3>
          <p class="concert__when"><span class="num">${esc(dShort(d))}</span><i></i><span class="num">${esc(hm(d))}</span></p>
          <p class="concert__place">${esc([tr(c, 'venue'), c.doorsAt && t('doorsAt', { x: c.doorsAt }), c.ageLimit].filter(Boolean).join(' · '))}</p>
          <a class="btn btn--glow" href="${esc(flowUrl(`concert/${encodeURIComponent(c.id)}`))}">${esc(info.phase === 'open' ? t('buyTicket') : t('more'))}</a>
          ${note ? `<p class="concert__note">${esc(note)}</p>` : ''}
        </div>
      </div>`;
    sec.hidden = false;
    $('.hero__cue').setAttribute('href', '#concert');
    const frame = $('.concert__frame', sec);
    new IntersectionObserver((es, io) => es.forEach(e => { if (e.isIntersecting) { frame.classList.add('in'); io.disconnect(); } }), { threshold: 0.3 }).observe(frame);
    return true;
  }

  // ── 2б · афиша: стоит на месте концерта, когда продажи нет. Из админки («Главная» → «Афиша»): home.poster*;
  //        заголовок пуст — сама показывает свежий релиз (featuredReleaseId или самый новый). posterShow = false — блока нет ──
  function poster() {
    const h = C().home || {};
    if (h.posterShow === false) return;
    const own = String(tr(h, 'posterTitle') || '').trim();
    const rels = C().releases || [];
    const rel = own ? null : rels.find(r => r.id === h.featuredReleaseId)
      || rels.reduce((a, r) => (!a || Number(r.year) > Number(a.year) ? r : a), null);
    if (!own && !rel) return;
    const img = safeUrl(String(h.posterImg || '').trim());
    const ownImg = img && img !== '#';
    let url = safeUrl(String(h.posterUrl || '').trim());
    if (!url || url === '#') url = rel && safeUrl(rel.url) !== '#' && rel.url ? rel.url : 'songs.html';
    let ext = false;
    try { ext = new URL(url, location.href).origin !== location.origin; } catch (e) {}
    const kicker = String(tr(h, 'posterKicker') || '').trim()
      || (rel ? t(rel.type === 'album' ? 'newAlbum' : 'newSingle') : '');
    const title = own || tr(rel, 'title');
    const text = own ? String(tr(h, 'posterText') || '').trim() : [rel.artists && rel.artists !== 'Sadraddin' ? rel.artists : '', rel.year].filter(Boolean).join(' · ');
    const btn = String(tr(h, 'posterBtn') || '').trim() || (rel ? t('listen') : t('more'));
    // обложка: свои квадратные файлы d7 (как на странице песен), потом адрес из контента
    const covers = !ownImg && rel ? [rel.youtube && `img/covers/sq-${rel.youtube}.jpg`, `img/covers/${rel.id}.jpg`,
      rel.youtube && `img/covers/yt-${rel.youtube}.jpg`, rel.cover].filter(Boolean).map(safeUrl).filter(u => u !== '#') : [];
    const cover = covers[0] || '';
    const sec = $('#poster');
    sec.innerHTML = `<div class="wrap sec-head sec-head--center"><h2 class="h2">${esc(t('afisha'))}</h2></div>
      <div class="concert__frame">
        <img class="concert__bg${ownImg ? ' own' : ''}" src="${esc(ownImg ? img : 'img/p8.jpg')}" alt="" loading="lazy">
        <div class="concert__body">
          ${cover && cover !== '#' ? `<img class="poster__cover" src="${esc(cover)}" alt="${esc(`${t('cover')} · ${title}`)}" loading="lazy">` : ''}
          ${kicker ? `<p class="cap">${esc(kicker)}</p>` : ''}
          <h3 class="concert__title">${esc(title)}</h3>
          ${text ? `<p class="concert__place poster__text">${esc(text)}</p>` : ''}
          <a class="btn btn--glow" href="${esc(url)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${esc(btn)}</a>
        </div>
      </div>`;
    const cv = $('.poster__cover', sec);
    if (cv) { let k = 0; cv.onerror = () => { if (++k < covers.length) cv.src = covers[k]; else cv.remove(); }; }
    sec.hidden = false;
    $('.hero__cue').setAttribute('href', '#poster');
    const frame = $('.concert__frame', sec);
    new IntersectionObserver((es, io) => es.forEach(e => { if (e.isIntersecting) { frame.classList.add('in'); io.disconnect(); } }), { threshold: 0.3 }).observe(frame);
  }

  // ── 3 · клипы: открытая панель цветная и ведёт на YouTube; наведение / первый тап по боковой — раскрывает её ──
  function clips() {
    const rel = C().releases || [];
    const vids = (C().videos || []).filter(v => ytId(v.youtube)).slice(0, 6);
    if (!vids.length) return;
    const mid = Math.floor((vids.length - 1) / 2);
    $('#accList').innerHTML = vids.map((v, i) => {
      const id = ytId(v.youtube), title = tr(v, 'title').replace(/^Sadraddin,?\s*(—|-)\s*/i, '');
      const r = rel.find(x => ytId(x.youtube) === id);
      // своя обложка из админки (videos[].cover), иначе кадр YouTube; битая своя → тоже кадр YouTube
      const own = safeUrl(String(v.cover || '').trim()), pic = own && own !== '#' ? own : still(id);
      const meta = [r && r.artists && r.artists !== 'Sadraddin' ? `feat. ${r.artists.replace(/^Sadraddin,?\s*/, '')}` : '', r?.year || tr(v, 'kind')].filter(Boolean).join(' · ');
      return `<a class="acc__item${i === mid ? ' is-open' : ''}" role="listitem" href="https://www.youtube.com/watch?v=${esc(id)}" target="_blank" rel="noopener" aria-label="${esc(title)} — ${esc(t('watchClip'))}">
        <img src="${esc(pic)}" alt="" loading="lazy"${pic !== still(id) ? ` data-still="${esc(still(id))}"` : ''}>
        <span class="acc__tag"><small>${esc(meta)}</small><strong>${esc(title)}</strong><b>${esc(t('watchClip'))}</b></span>
      </a>`;
    }).join('');
    $$('#accList img[data-still]').forEach(im => { im.onerror = () => { im.onerror = null; im.src = im.dataset.still; }; });
    $('#clips').hidden = false;
    const items = $$('.acc__item');
    const open = it => items.forEach(x => x.classList.toggle('is-open', x === it));
    const canHover = matchMedia('(hover: hover)').matches;
    items.forEach(it => {
      if (canHover) it.addEventListener('mouseenter', () => open(it));
      it.addEventListener('focus', () => open(it));
      it.addEventListener('click', e => { // на телефоне клипы — лента: все открыты, нажатие сразу ведёт на YouTube
        if (!it.classList.contains('is-open') && !matchMedia('(max-width: 760px)').matches) { e.preventDefault(); open(it); } });
    });
  }

  // ── 6 · регистрация: код на почту → подтверждение → телефон и возраст в профиль ──
  function join() {
    const f1 = $('#joinForm'), f2 = $('#joinCode'), done = $('#joinDone');
    let email = '', extra = {};
    const msg = (f, s) => { $('.form__msg', f).textContent = s || ''; };
    loadFan().then(fan => { if (fan) { f1.hidden = true; done.hidden = false; } });
    f1.addEventListener('submit', async e => {
      e.preventDefault();
      email = f1.email.value.trim();
      const okMail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email), age = f1.age.value ? Number(f1.age.value) : null;
      f1.email.closest('.field').classList.toggle('bad', !okMail);
      f1.consent.closest('.check').classList.toggle('bad', !f1.consent.checked);
      if (!okMail) return msg(f1, t('fe').email);
      if (age !== null && !(age >= 10 && age <= 99)) return msg(f1, t('fe').age);
      const phone = f1.phone.value.trim(); // тот же порог, что на сервере (lib/fans.js): ошибка после кода потеряла бы возраст и рассылку
      f1.phone.closest('.field')?.classList.toggle('bad', !!phone && phone.replace(/\D/g, '').length < 10);
      if (phone && phone.replace(/\D/g, '').length < 10) return msg(f1, t('fe').phone);
      if (!f1.consent.checked) return msg(f1, t('fe').consent);
      extra = { phone: f1.phone.value.trim(), age, newsletter: f1.newsletter.checked };
      const b = $('button', f1); b.disabled = true; msg(f1, '');
      try {
        await api('/api/fan/code', { body: { email, lang: S.lang } });
        $('#joinTo').textContent = email;
        f1.hidden = true; f2.hidden = false; f2.code.focus();
      } catch (err) { msg(f1, feMsg(err)); }
      b.disabled = false;
    });
    f2.code.addEventListener('input', () => { f2.code.value = f2.code.value.replace(/\D/g, '').slice(0, 6); });
    f2.addEventListener('submit', async e => {
      e.preventDefault();
      if (!/^\d{6}$/.test(f2.code.value)) return msg(f2, t('codeSix'));
      const b = $('button', f2); b.disabled = true; msg(f2, '');
      try {
        const d = await api('/api/fan/verify', { body: { email, code: f2.code.value, consent: true, lang: S.lang, source: source() } });
        S.fan = d.fan;
        const patch = { newsletter: extra.newsletter };
        if (extra.phone) patch.phone = extra.phone;
        if (extra.age) patch.age = extra.age;
        try { S.fan = (await api('/api/fan/me', { method: 'PATCH', body: patch })).fan; } catch (err) { toast(feMsg(err)); }
        await syncWish();
        f2.hidden = true; done.hidden = false;
      } catch (err) { msg(f2, feMsg(err)); f2.code.value = ''; f2.code.focus(); }
      b.disabled = false;
    });
  }
})();
