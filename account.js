// Кабинет фаната d7. Вход — POST /api/fan/code + /api/fan/verify; профиль — GET|PATCH|DELETE /api/fan/me;
// билеты — /api/fan/tickets (открываются на странице билетов с QR, flow.html#/ticket/…); заказы — /api/fan/orders;
// избранное — /api/fan/favorites (общее с магазином, синхронизирует core.js).
SDR_READY.then(async () => {
  const pick = s => document.querySelector(s);
  const IC = {
    tickets: '<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z"/><path d="M14 6v12" stroke-dasharray="2 2"/>',
    orders: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    favorites: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  };
  const TITLE = { tickets: 'myTickets', orders: 'myOrders', favorites: 'wish', profile: 'profile' };
  const STEPS = ['pending', 'paid', 'packed', 'shipped', 'delivered'];
  const LOCAL = { m1: 'img/merch/tee.png', m2: 'img/merch/hoodie.png', m3: 'img/merch/bag.png', m4: 'img/merch/stickers.png', m5: 'img/merch/poster.png', m6: 'img/merch/cards.png' };
  const pic = p => { const im = images(p); return LOCAL[p?.id] && (!im.length || im.every(u => /tildacdn/.test(u))) ? LOCAL[p.id] : safeUrl(im[0] || ''); };
  let tk = [], od = [];

  await loadStock();
  await loadFan();
  $('#consentTxt') && (pick('#consentTxt').innerHTML = `${esc(t('consent'))} ${policyLink()}`);

  // ── вход: почта + согласие → 6 цифр из письма ──
  const fEmail = pick('#fEmail'), fCode = pick('#fCode');
  fEmail.addEventListener('submit', async e => {
    e.preventDefault();
    const email = fEmail.email.value.trim(), ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
    fEmail.email.closest('.field').classList.toggle('bad', !ok);
    fEmail.consent.closest('.check').classList.toggle('bad', !fEmail.consent.checked);
    if (!ok) return (pick('#eEmail').textContent = t('fe').email);
    if (!fEmail.consent.checked) return (pick('#eEmail').textContent = t('fe').consent);
    const b = pick('button', fEmail); b.disabled = true; pick('#eEmail').textContent = '';
    try {
      await api('/api/fan/code', { body: { email, lang: S.lang } });
      pick('#sentTo').textContent = email;
      fEmail.hidden = true; fCode.hidden = false;
      fCode.code.value = ''; fCode.code.focus();
    } catch (err) { pick('#eEmail').textContent = feMsg(err); }
    b.disabled = false;
  });
  pick('#chEmail').addEventListener('click', () => { fCode.hidden = true; fEmail.hidden = false; fEmail.email.focus(); });
  fCode.code.addEventListener('input', () => { fCode.code.value = fCode.code.value.replace(/\D/g, '').slice(0, 6); if (fCode.code.value.length === 6) fCode.requestSubmit(); });
  fCode.addEventListener('submit', async e => {
    e.preventDefault();
    if (!/^\d{6}$/.test(fCode.code.value)) { fCode.code.closest('.field').classList.add('bad'); pick('#eCode').textContent = t('codeSix'); return; }
    const b = pick('button[type=submit]', fCode); b.disabled = true; pick('#eCode').textContent = '';
    try {
      const d = await api('/api/fan/verify', { body: { email: pick('#sentTo').textContent, code: fCode.code.value, consent: true, lang: S.lang, source: source() } });
      S.fan = d.fan;
      await syncWish();
      fCode.reset(); fCode.hidden = true; fEmail.hidden = false; fEmail.reset();
      if (innerWidth >= 900 && !location.hash) history.replaceState(null, '', '#tickets');
      await render();
      toast(t('signedIn'));
    } catch (err) { pick('#eCode').textContent = feMsg(err); fCode.code.value = ''; fCode.code.focus(); }
    b.disabled = false;
  });

  // ── кабинет ──
  const empty = (ic, h, p, btn) => `<div class="empty"><span class="empty__ic"><svg viewBox="0 0 24 24">${IC[ic]}</svg></span><h2>${esc(h)}</h2><p>${esc(p)}</p>${btn || ''}</div>`;
  const now = Date.now();
  const visT = () => tk.filter(o => ['paid', 'pending', 'conflict', 'refunded'].includes(o.status));
  const isPast = o => o.concert && +toDate(o.concert.date) < now - 6 * 3600e3;

  function who() {
    const f = S.fan;
    pick('#whoName').textContent = f.name || t('friend');
    pick('#whoMail').textContent = f.email;
    pick('#av').textContent = (f.name || f.email || '?').trim().charAt(0).toUpperCase();
    pick('#nT').textContent = visT().filter(o => o.status === 'paid' && !isPast(o)).length || '';
    pick('#nO').textContent = od.filter(o => !['delivered', 'canceled'].includes(o.status)).length || '';
    pick('#nF').textContent = products().filter(p => isWish(p.id)).length || '';
    // карточка ближайшего концерта с продажей
    const promo = upcoming().find(c => +toDate(c.date) > now && !c.demo && (c.ticketMode === 'own' || isExt(c.ticketUrl)));
    const nx = pick('#next');
    nx.hidden = !promo;
    if (promo) {
      nx.href = flowUrl(`concert/${encodeURIComponent(promo.id)}`);
      pick('#nextImg').src = concertPhoto(promo);
      pick('#nextT').textContent = tr(promo, 'title') || 'Sadraddin';
      pick('#nextS').textContent = `${tr(promo, 'city')} · ${dLong(toDate(promo.date))}`;
    }
  }

  function ticketRow(o) {
    const c = o.concert || {}, d = toDate(c.date), past = isPast(o);
    const link = o.url ? flowUrl(o.url.slice(o.url.indexOf('#/') + 2)) : '';
    const st = past ? t('pastShow') : t(`to_${o.status}`);
    const dl = past ? 0 : (o.tickets || []).filter(x => x.status === 'valid').length;
    return `<div class="tkt-w"><a class="order tkt${past ? ' is-past' : ''}" ${link ? `href="${esc(link)}"` : ''}>
      <div class="order__top"><span class="order__no">${esc(tr(c, 'title') || 'Sadraddin')} · ${esc(tr(c, 'city'))}</span><span class="order__st">${esc(st)}</span></div>
      <p class="order__track">${esc(d ? `${dLong(d)} · ${hm(d)}` : '')}${c.venue ? ` · ${esc(tr(c, 'venue'))}` : ''}</p>
      <div class="order__line"><span></span><span>${esc(o.zone ? tr(o.zone, 'name') : '')} × ${o.qty}${Array.isArray(o.seats) && o.seats.length ? `<small>${esc(o.seats.map(k => t('rowSeat', { r: k.split('-')[0], s: k.split('-')[1] })).join(' · '))}</small>` : ''}<small>${esc(t('orderN', { x: o.number }))}</small></span><span class="num">${esc(money(o.total))}</span></div>
      ${link && !past ? `<p class="order__track"><b>${esc(o.status === 'pending' ? t('payOrder') : t('openTickets'))} →</b></p>` : ''}
    </a>${dl ? `<button type="button" class="btn btn--dark tkt__dl" data-dl="${esc(o.id)}">${esc(t(dl > 1 ? 'dlTickets' : 'dlTicket'))}</button>` : ''}</div>`;
  }
  function orderCard(o) {
    const k = STEPS.indexOf(o.status), at = toDate(o.at);
    return `<article class="order">
      <div class="order__top"><span class="order__no">${esc(t('orderN', { x: o.number }))}</span><span class="order__st">${esc(t(`st_${o.status}`))}</span></div>
      <p class="order__track">${esc(at ? fmt(at, { day: 'numeric', month: 'long', year: 'numeric' }) : '')}</p>
      ${o.status !== 'canceled' && o.status !== 'new' ? `<ol class="steps">${STEPS.map((s, i) => `<li class="${i <= k ? 'on' : ''}">${esc(t(`st_${s}`))}</li>`).join('')}</ol>` : ''}
      ${(o.items || []).map(i => { const p = findProduct(i.productId); return `<div class="order__line"><img src="${esc(pic(p))}" alt=""><span>${esc((p && tr(p, 'name')) || i.title || i.name)}<small>${esc([i.label || i.variant, `${i.qty} ${t('pcs')}`].filter(Boolean).join(' · '))}</small></span><span class="num">${esc(money(i.price * i.qty))}</span></div>`; }).join('')}
      ${o.delivery ? `<div class="order__line"><span></span><span>${esc(t('delivery'))}<small>${esc(o.delivery)}</small></span><span class="num">${esc(o.deliveryPrice ? money(o.deliveryPrice) : t('free'))}</span></div>` : ''}
      <div class="order__line"><span></span><b>${esc(t('total'))}</b><b class="num">${esc(money(o.total))}</b></div>
      ${o.tracking ? `<p class="order__track">${esc(t('track'))}: <b>${esc(o.tracking)}</b></p>` : ''}
      ${o.status === 'pending' && o.payUrl ? `<a class="btn btn--dark" href="${esc(safeUrl(o.payUrl))}">${esc(t('payOrder'))}</a>` : ''}
    </article>`;
  }

  function view(v) {
    if (v === 'tickets') {
      const l = visT();
      return l.length ? l.map(ticketRow).join('') : empty('tickets', t('noTickets'), t('noTicketsP'));
    }
    if (v === 'orders') return od.length ? od.map(orderCard).join('') : empty('orders', t('noOrders'), t('noOrdersP'), `<a class="btn btn--dark" href="shop.html#grid">${esc(t('toShop'))}</a>`);
    if (v === 'favorites') {
      const l = products().filter(p => isWish(p.id));
      if (!l.length) return empty('favorites', t('wishEmpty'), t('wishEmptyP'), `<a class="btn btn--dark" href="shop.html#grid">${esc(t('toShop'))}</a>`);
      return `<div class="favs">${l.map(p => `<div class="fav-w" style="position:relative"><a class="fav" href="shop.html#${esc(encodeURIComponent(p.id))}"><img src="${esc(pic(p))}" alt=""><b>${esc(tr(p, 'name'))}</b><small>${esc(money(p.price))}</small></a><button class="fav__x" type="button" data-rm="${esc(p.id)}" aria-label="${esc(t('remove'))}: ${esc(tr(p, 'name'))}">✕</button></div>`).join('')}</div>`;
    }
    const f = S.fan;
    return `<form class="prof" id="prof" novalidate>
      <label class="field"><span>${esc(t('name'))}</span><input name="name" autocomplete="name" value="${esc(f.name)}" placeholder="${esc(t('namePh'))}"></label>
      <label class="field"><span>${esc(t('email'))}</span><input name="email" value="${esc(f.email)}" readonly title="${esc(t('emailRO'))}"></label>
      <label class="field"><span>${esc(t('phone'))}</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" value="${esc(f.phone)}" placeholder="+7"></label>
      <label class="field"><span>${esc(t('age'))}</span><input name="age" type="number" inputmode="numeric" min="10" max="99" value="${esc(f.age)}"></label>
      <label class="field"><span>${esc(t('city'))}</span><input name="city" autocomplete="address-level2" value="${esc(f.city)}"></label>
      <label class="field"><span>${esc(t('langMail'))}</span><select name="lang">${[['ru', 'Русский'], ['kz', 'Қазақша'], ['en', 'English']].map(([k, n]) => `<option value="${k}"${k === f.lang ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="switch full"><span>${esc(t('newsSw'))}<small>${esc(t('newsSwP'))}</small></span><input type="checkbox" name="newsletter"${f.newsletter ? ' checked' : ''}></label>
      <p class="err full" id="eProf" role="alert"></p>
      <div class="prof__act full"><button class="btn btn--dark" type="submit">${esc(t('save'))}</button><button class="txt danger" type="button" id="del">${esc(t('delAcc'))}</button></div>
      <div class="ask full" id="askDel" hidden><p>${esc(t('delAccQ'))}</p><p class="prof__act"><button class="btn btn--dark" type="button" id="delYes">${esc(t('delAccYes'))}</button><button class="txt" type="button" id="delNo">${esc(t('cancel'))}</button></p></div>
    </form>`;
  }

  function show(v) {
    if (!TITLE[v]) v = 'tickets';
    $$('.menu a').forEach(a => (a.dataset.v === v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    pick('#paneH').textContent = t(TITLE[v]);
    const body = pick('#paneBody');
    body.innerHTML = view(v);
    body.style.animation = 'none'; void body.offsetWidth; body.style.animation = '';
  }

  async function render() {
    const logged = !!S.fan;
    pick('#login').hidden = logged; pick('#cab').hidden = !logged;
    if (!logged) return;
    [tk, od] = await Promise.all([
      api('/api/fan/tickets').then(d => d.orders || [], () => []),
      api('/api/fan/orders').then(d => d.orders || [], () => []),
    ]);
    who();
    const v = location.hash.slice(1);
    pick('#cab').classList.toggle('view', innerWidth < 900 && !!TITLE[v]);
    show(v);
  }

  pick('#paneBody').addEventListener('click', async e => {
    const dl = e.target.closest('[data-dl]');
    if (dl) { const o = tk.find(x => String(x.id) === dl.dataset.dl); if (o) saveTickets(dl, o); return; }
    const rm = e.target.closest('[data-rm]');
    if (rm) { toggleWish(rm.dataset.rm); who(); show('favorites'); toast(t('removedWish')); return; }
    if (e.target.id === 'del') { pick('#askDel').hidden = false; pick('#delYes').focus(); }
    if (e.target.id === 'delNo') pick('#askDel').hidden = true;
    if (e.target.id === 'delYes') {
      e.target.disabled = true;
      try {
        await api('/api/fan/me', { method: 'DELETE', body: { confirm: true } });
        S.fan = null; forgetWish(); history.replaceState(null, '', location.pathname); await render(); toast(t('delAccOk'));
      } catch (err) { pick('#eProf').textContent = feMsg(err); e.target.disabled = false; }
    }
  });
  pick('#paneBody').addEventListener('submit', async e => {
    if (e.target.id !== 'prof') return;
    e.preventDefault();
    const f = e.target, age = f.age.value ? Number(f.age.value) : '';
    if (age !== '' && !(age >= 10 && age <= 99)) { f.age.closest('.field').classList.add('bad'); pick('#eProf').textContent = t('fe').age; return; }
    f.age.closest('.field').classList.remove('bad'); pick('#eProf').textContent = '';
    try {
      const d = await api('/api/fan/me', { method: 'PATCH', body: { name: f.name.value.trim(), phone: f.phone.value.trim(), age, city: f.city.value.trim(), lang: f.lang.value, newsletter: f.newsletter.checked } });
      S.fan = d.fan; who(); toast(t('saved'));
    } catch (err) { pick('#eProf').textContent = feMsg(err); }
  });
  pick('#logout').addEventListener('click', async () => {
    await api('/api/fan/logout', { body: {} }).catch(() => {});
    S.fan = null; forgetWish();
    history.replaceState(null, '', location.pathname);
    await render(); scrollTo(0, 0);
  });
  pick('#back').addEventListener('click', () => { location.hash = ''; });
  addEventListener('hashchange', () => { if (!S.fan) return; pick('#cab').classList.toggle('view', innerWidth < 900 && !!TITLE[location.hash.slice(1)]); show(location.hash.slice(1)); if (innerWidth < 900) scrollTo(0, 0); });
  addEventListener('resize', () => { if (S.fan) pick('#cab').classList.toggle('view', innerWidth < 900 && !!TITLE[location.hash.slice(1)]); });
  await render();
});
