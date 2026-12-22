// Шаги покупки и служебные страницы d7 (flow.html#/…): оформление мерча, заказ, концерт, выбор зоны, подтверждение,
// билеты с QR, очередь, текстовые страницы и контакты. Логика и запросы — из прежнего фронта (app.js) без изменений,
// внешний вид — d7 (flow.css). Общие помощники, словарь и данные — core.js.
(() => {
  'use strict';
  const DEFAULT_DELIVERY = [{ id: 'kz', name: 'Доставка по Казахстану', name_kz: 'Қазақстан бойынша жеткізу', name_en: 'Delivery across Kazakhstan', price: 0, address: true }];
  const deliveries = () => { const l = (C().delivery || []).filter(d => d && d.id && !d.hidden); return l.length ? l : DEFAULT_DELIVERY; };
  async function viewCheckout() {
    await Promise.all([loadStock(), loadFan()]);
    const lines = cartLines();
    if (!lines.length) return { page: true, html: `<section class="co wrap"><div class="empty"><h1 class="empty__h">${esc(t('cartEmpty'))}</h1><a class="btn-o cap" href="shop.html">${esc(t('toShop'))}</a></div></section>` };
    const ms = C().merchSettings || {}, mode = ms.checkoutMode || 'order', f = S.fan || {}, dl = deliveries();
    const note = tr(ms, 'checkoutNote');
    return {
      page: true,
      html: `<section class="co wrap" aria-labelledby="co-h">
        <h1 class="co__h" id="co-h">${esc(t('coTitle'))}</h1>
        <form class="co__grid" novalidate>
          <div class="co__col">
            <div class="box">
              <p class="co__lh">${esc(t('contacts'))}</p>
              <div class="pro__grid">
                <label class="fld"><span class="cap">${esc(t('name'))}</span><input name="name" autocomplete="name" required minlength="2" value="${esc(f.name)}"></label>
                <label class="fld"><span class="cap">${esc(t('phone'))}</span><input name="phone" type="tel" autocomplete="tel" inputmode="tel" required placeholder="+7" value="${esc(f.phone)}"></label>
                <label class="fld fld--w"><span class="cap">${esc(t('email'))}</span><input name="email" type="email" autocomplete="email" inputmode="email" required placeholder="you@mail.kz" value="${esc(f.email)}"></label>
              </div>
            </div>
            <div class="box">
              <p class="co__lh">${esc(t('delivery'))}</p>
              ${dl.length > 1 ? `<div class="co__dl">${dl.map((d, i) => `<label class="chk chk--r"><input type="radio" name="delivery" value="${esc(d.id)}"${i ? '' : ' checked'}><span>${esc(tr(d, 'name'))} · ${esc(d.price ? money(d.price) : t('free'))}</span></label>`).join('')}</div>` : `<p class="co__hint">${esc(tr(dl[0], 'name'))} · ${esc(dl[0].price ? money(dl[0].price) : t('free'))}</p><input type="hidden" name="delivery" value="${esc(dl[0].id)}">`}
              <div class="pro__grid" data-addr>
                <label class="fld"><span class="cap">${esc(t('city'))}</span><input name="city" autocomplete="address-level2" value="${esc(f.city)}"></label>
                <label class="fld"><span class="cap">${esc(t('address'))}</span><input name="address" autocomplete="street-address"></label>
                <label class="fld fld--w"><span class="cap">${esc(t('comment'))}</span><input name="comment"></label>
              </div>
            </div>
          </div>
          <div class="co__col">
            <div class="box">
              <ul class="mo__items">${lines.map(i => `<li><span class="mo__img">${images(i.p)[0] ? `<img src="${esc(images(i.p)[0])}" alt="">` : ''}</span><span><b>${esc(tr(i.p, 'name'))}</b><small>${esc([variantLabel(i.p, i.variant), `× ${i.qty}`].filter(Boolean).join(' · '))}</small></span><span>${esc(money(i.p.price * i.qty))}</span></li>`).join('')}</ul>
              <p class="co__row co__total"><span>${esc(t('total'))}</span><b data-sum>${esc(money(cartTotal()))}</b></p>
            </div>
            <label class="chk"><input type="checkbox" name="consent" required><span>${esc(t('consent'))} ${policyLink()}</span></label>
            <label class="chk"><input type="checkbox" name="newsletter"${f.newsletter ? ' checked' : ''}><span>${esc(t('news'))}</span></label>
            ${note && mode !== 'pay' ? `<p class="co__hint">${esc(note)}</p>` : ''}
            <p class="au__err" aria-live="polite"></p>
            <button class="btn co__go">${esc(mode === 'pay' ? t('toPay') : mode === 'whatsapp' ? t('waOrder') : t('placeOrder'))}</button>
          </div>
        </form>
      </section>`,
      mount() {
        const form = $('.co__grid'), errEl = $('.au__err', form);
        const sync = () => {
          const d = dl.find(x => x.id === form.delivery.value) || dl[0];
          $('[data-addr]').hidden = d.address === false;
          $('[data-sum]').textContent = money(cartTotal() + (Number(d.price) || 0));
        };
        form.addEventListener('change', sync); sync();
        form.addEventListener('submit', async e => {
          e.preventDefault();
          errEl.textContent = '';
          const fd = Object.fromEntries(new FormData(form));
          if (mode === 'whatsapp') {
            const txt = [t('waHello'), ...cartLines().map(i => `• ${i.p.name}${i.variant ? ` (${i.variant})` : ''} × ${i.qty}`), `${t('total')}: ${money(cartTotal())}`, `${fd.name || ''} ${fd.phone || ''}`, [fd.city, fd.address].filter(Boolean).join(', ')].join('\n');
            location.href = `https://wa.me/${String(ms.whatsapp || '').replace(/\D/g, '')}?text=${encodeURIComponent(txt)}`;
            return;
          }
          const btn = $('.co__go'); btn.disabled = true;
          try {
            const r = await api('/api/shop/checkout', { body: {
              buyer: { name: fd.name, phone: fd.phone, email: fd.email, city: fd.city, address: fd.address, comment: fd.comment, consent: form.consent.checked },
              delivery: fd.delivery, items: S.cart.map(i => ({ id: i.id, variant: i.variant, qty: i.qty })), lang: S.lang, newsletter: form.newsletter.checked, source: source(),
            } });
            // при онлайн-оплате корзину чистим только когда заказ оплачен (viewOrder): оплата могла не пройти
            if (r.redirectUrl) { ss.set('sdr_cart_order', r.id); location.href = r.redirectUrl; return; }
            S.cart = []; saveCart();
            location.hash = `#/order/${r.id}?t=${encodeURIComponent(r.token)}`;
          } catch (err) {
            btn.disabled = false;
            errEl.textContent = feMsg(err);
          }
        });
      },
    };
  }

  // ---------- страница заказа мерча (и в кабинете) ----------
  const STEPS = ['paid', 'packed', 'shipped', 'delivered'];
  function orderCard(o, { big } = {}) {
    const at = toDate(o.at), k = STEPS.indexOf(o.status);
    return `<article class="mo">
      <header class="mo__h"><div><p class="cap">${esc(t('orderN', { x: o.number }))}</p><p class="mo__date">${esc(fmt(at, { day: 'numeric', month: 'long', year: 'numeric' }))}</p></div><p class="mo__st cap${o.status === 'canceled' ? ' bad' : ''}">${esc(t(`st_${o.status}`))}</p></header>
      ${o.status !== 'canceled' ? `<ol class="steps" aria-label="${esc(t(`st_${o.status}`))}">${STEPS.map((s, i) => `<li class="${i <= k ? 'done' : ''}${i === k ? ' now' : ''}"><i></i><span class="cap">${esc(t(`st_${s}`))}</span></li>`).join('')}</ol>` : ''}
      ${o.status === 'pending' && o.expiresAt ? `<p class="mo__track">${esc(t('payUntil', { x: hm(toDate(o.expiresAt)) }))}</p>` : ''}
      ${big && o.status === 'new' ? `<p class="mo__track">${esc(t('orderNew'))}</p>` : ''}
      ${o.tracking ? `<p class="mo__track">${esc(t('track'))}: <b>${esc(o.tracking)}</b></p>` : ''}
      <ul class="mo__items">${(o.items || []).map(i => { const p = findProduct(i.productId); const img = p && images(p)[0]; return `<li><span class="mo__img">${img ? `<img src="${esc(img)}" alt="">` : ''}</span><span><b>${esc((p && tr(p, 'name')) || i.title || i.name)}</b><small>${esc([i.label || i.variant, `× ${i.qty}`].filter(Boolean).join(' · '))}</small></span><span>${esc(money(i.price * i.qty))}</span></li>`; }).join('')}</ul>
      ${o.delivery ? `<p class="mo__sum mo__sum--s"><span>${esc(o.delivery)}</span><span>${esc(o.deliveryPrice ? money(o.deliveryPrice) : t('free'))}</span></p>` : ''}
      <p class="mo__sum"><span>${esc(t('total'))}</span><b>${esc(money(o.total))}</b></p>
      ${o.status === 'pending' && o.payUrl ? `<a class="btn mo__pay" href="${esc(safeUrl(o.payUrl))}">${esc(t('payOrder'))}</a>` : ''}
    </article>`;
  }
  async function viewOrder(id, q) {
    let o;
    try { o = (await api(`/api/shop/order/${encodeURIComponent(id)}?t=${encodeURIComponent(q.get('t') || '')}`)).order; } catch { return viewNotFound(); }
    if (ss.get('sdr_cart_order') === id && !['pending', 'canceled'].includes(o.status)) { S.cart = []; saveCart(); ss.set('sdr_cart_order', null); }
    return {
      page: true,
      html: `<section class="ord wrap">${orderCard(o, { big: true })}<p class="co__hint">${esc(t('orderKeep'))}</p><a class="btn-o cap" href="shop.html">${esc(t('toShop'))}</a></section>`,
      mount(alive) {
        // ждём оплату — переспрашиваем статус
        if (o.status === 'pending') setTimeout(() => { if (alive()) route(true); }, 5000);
      },
    };
  }
  function viewPage(slug) {
    const p = (C().pages || []).find(x => x.slug === slug);
    if (!p) return viewNotFound();
    return { page: true, html: `<article class="txt wrap"><h1 class="txt__h">${esc(tr(p, 'title'))}</h1><div class="txt__b">${md(tr(p, 'body'))}</div></article>` };
  }
  function viewContacts() {
    const list = C().contacts || [];
    return {
      page: true,
      html: `<article class="txt wrap"><h1 class="txt__h">${esc({ ru: 'Контакты', kz: 'Байланыс', en: 'Contacts' }[S.lang])}</h1>
        <ul class="tracks tracks--go txt__c">${list.map(c => `<li><a ${href(c.whatsapp && c.phone ? `https://wa.me/${c.phone.replace(/\D/g, '')}` : c.email ? `mailto:${c.email}` : `tel:${String(c.phone).replace(/\s/g, '')}`)}><span><small class="cap">${esc(tr(c, 'label'))}</small>${esc(c.phone || c.email)}</span><em>→</em></a></li>`).join('')}</ul></article>`,
    };
  }
  const viewNotFound = () => ({ page: true, html: `<section class="empty wrap"><h1 class="empty__h">${esc(t('notFound'))}</h1><a class="btn-o cap" href="index.html">${esc(t('toHome'))}</a></section>` });
  function ptCard(o, tk, i, n) {
    const c = o.concert || {}, d = toDate(c.date);
    return `<article class="pt${tk.status !== 'valid' ? ' pt--off' : ''}">
      <div class="pt__ph">${c.ticketImg && safeUrl(c.ticketImg) !== '#' ? `<img class="own" src="${esc(safeUrl(c.ticketImg))}" alt="" data-still="${esc(concertPhoto(c))}" onerror="this.onerror=null;this.className='';this.src=this.dataset.still">` : `<img src="${esc(concertPhoto(c))}" alt="">`}
        <p class="pt__brand"><i class="sar" aria-hidden="true"></i><span class="cap">SADRADDIN</span><span class="cap pt__tour">${esc(tr(c, 'title') || 'Live')}</span></p>
        <h2 class="pt__city">${esc(tr(c, 'city'))}</h2></div>
      <p class="pt__date"><b>${d ? d.getDate() : ''}</b><span><span class="pt__mon">${esc(monthG(d))} ${d ? d.getFullYear() : ''}</span><small class="pt__wd">${esc(wday(d))} · ${esc(hm(d))}</small></span></p>
      <dl class="pt__f"><div><dt class="cap">${esc(t('zone'))}</dt><dd>${esc(o.zone ? tr(o.zone, 'name') : '')}</dd></div>${tk.seat ? `<div><dt class="cap">${esc(t('seat'))}</dt><dd>${esc(t('rowSeat', { r: tk.seat.split('-')[0], s: tk.seat.split('-')[1] }))}</dd></div>` : ''}<div><dt class="cap">${esc(t('venue'))}</dt><dd>${esc(tr(c, 'venue'))}</dd></div></dl>
      <div class="pt__cut" aria-hidden="true"></div>
      <div class="pt__q">${tk.status === 'void' ? '<span class="pt__qr pt__qr--x" aria-hidden="true">×</span>' : `<span class="pt__qr" data-qr="${esc(tk.code)}" role="img" aria-label="QR"></span>`}
        <p><b class="pt__i">${esc(t('ticketNofM', { i, n }))}</b><span class="pt__no">№ ${esc(o.number)}-${String(tk.seq).padStart(2, '0')}</span><span class="pt__who">${esc(tk.status === 'valid' ? (S.fan?.name || o.name || '') : tk.status === 'used' ? t('usedAt', { x: tk.usedAt ? hm(toDate(tk.usedAt)) : '' }) : t('tk_void'))}</span></p></div>
      ${tk.status === 'valid' && n > 1 ? `<button type="button" class="pt__dl cap" data-dl="${tk.seq}">${esc(t('dlTicket'))}</button>` : ''}
    </article>`;
  }
  const findConcert = id => (C().concerts || []).find(c => c.id === id && !c.hidden);
  const ticketInfo = id => api(`/api/tickets/${encodeURIComponent(id)}`).catch(() => ({ phase: 'off' }));
  const evh = (c, small) => {
    const d = toDate(c.date);
    return `<a class="evh${small ? ' evh--s' : ''}" href="#/concert/${esc(c.id)}">
      <span class="evh__img"><img src="${esc(concertPhoto(c))}" alt=""><i class="sar"></i></span>
      <span class="evh__t"><b>Sadraddin · ${esc(tr(c, 'title') || tr(c, 'city'))}</b><span>${esc(fmt(d, { day: '2-digit', month: '2-digit', year: '2-digit' }))} · ${esc(hm(d))}</span><span class="evh__m">${esc([tr(c, 'venue'), tr(c, 'city')].filter(Boolean).join(', '))}</span></span>
    </a>`;
  };
  const phaseText = info => (info.phase === 'soon' ? t('ph_soon', { x: `${dLong(toDate(info.opensAt))}, ${hm(toDate(info.opensAt))}` }) : t(`ph_${info.phase}`));
  // «Купить билет» на карточке концерта: если включена очередь — сначала в очередь, иначе к схеме зала
  // через /go/ticket: сервер считает переход и сам решает — очередь или схема зала
  function goBuy(id) { location.hash = `#/tickets/${encodeURIComponent(id)}`; }

  async function viewConcert(id) {
    const c = findConcert(id);
    if (!c) return viewNotFound();
    const own = c.ticketMode === 'own', info = own ? await ticketInfo(id) : { phase: 'off' };
    const d = toDate(c.date), zones = info.zones || [];
    const minPrice = zones.length ? Math.min(...zones.map(z => z.price)) : Number(c.priceFrom) || 0;
    const ended = +d < Date.now() - 6 * 3600e3;
    let buy;
    if (own && info.phase === 'open') buy = `<button type="button" class="btn" data-buy>${esc(t('buyTicket'))}</button>`;
    else if (own && info.phase !== 'off') buy = `<p class="ev__s ev__ph">${esc(phaseText(info))}</p>`;
    else if (!own && isExt(c.ticketUrl) && !ended && !c.soldOut) buy = `<a class="btn" href="${esc(c.ticketUrl)}" target="_blank" rel="noopener">${esc(tr(c, 'ticketLabel') || t('buyTicket'))}</a><p class="ev__s">${esc(t('partner'))}</p>`;
    else buy = `<p class="ev__s ev__ph">${esc(c.soldOut ? t('ph_soldout') : t('ph_closed'))}</p>`;
    const place = [tr(c, 'venue'), tr(c, 'city')].filter(Boolean).join(', ');
    return {
      page: true,
      html: `<section class="ev wrap" aria-labelledby="ev-h">
        <div class="ev__poster" aria-hidden="true"><img src="${esc(concertPhoto(c))}" alt="">
          <span class="ev__pc ev__pc--t cap">${esc(tr(c, 'title') || 'Sadraddin')} · ${d.getFullYear()}</span><i class="sar"></i>
          <span class="ev__pc ev__pc--b"><b>${esc(tr(c, 'city'))}</b><span class="cap">${esc(fmt(d, { day: '2-digit', month: '2-digit' }))} · ${esc(tr(c, 'venue'))}</span></span></div>
        <div class="ev__info">
          <p class="cap ev__kind">${esc(t('concertK'))}${c.demo ? ' · demo' : ''}${c.ageLimit ? `<span class="age">${esc(c.ageLimit)}</span>` : ''}</p>
          <h1 class="ev__h" id="ev-h">Sadraddin${tr(c, 'title') ? `<br>${esc(tr(c, 'title'))}` : ''}</h1>
          <a class="ev__place ln" href="https://2gis.kz/search/${encodeURIComponent(place)}" target="_blank" rel="noopener">${svg.pin}${esc(place)}</a>
          <div class="ev__buy">
            <div><p class="cap ev__l">${esc(t('date'))}</p><p class="ev__big">${esc(dLong(d))}</p><p class="ev__s">${esc(hm(d))} · ${esc(cap1(wday(d)))}</p></div>
            <div class="ev__price"><p class="cap ev__l">${esc(t('tickets'))}</p>${minPrice ? `<p class="ev__big">${esc(t('from', { x: money(minPrice) }))}</p>` : ''}${buy}</div>
          </div>
          ${c.doorsAt || info.perBuyer ? `<dl class="ev__facts">${[[c.doorsAt, 'doors'], [info.perBuyer && t('upTo', { n: info.perBuyer }), 'perBuyer']].filter(x => x[0]).map(([v, k]) => `<div><dt class="cap">${esc(t(k))}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
        </div>
      </section>
      ${own || tr(c, 'description') ? `<section class="ev-about wrap" aria-labelledby="about-h"><h2 class="cap" id="about-h">${esc(t('about'))}</h2>${md(tr(c, 'description'))}${own ? `<p>${esc(t('aboutTxt'))}</p>` : ''}</section>` : ''}`,
      mount() { const b = $('[data-buy]'); if (b) b.onclick = () => { b.disabled = true; goBuy(id); }; },
    };
  }

  // Зона на схеме арены: из админки (z.mapKey), если не указано — по названию
  function mapKey(z) {
    if (z.mapKey) return z.mapKey.length === 1 ? z.mapKey.toUpperCase() : z.mapKey;
    const n = `${z.name} ${z.name_en || ''}`.toLowerCase();
    if (/vip|ложа|ложи/.test(n)) return 'vip';
    if (/фан|fan/.test(n)) return 'fan';
    if (/танц|партер|dance|floor/.test(n)) return 'dance';
    const m = /(?:трибуна|сектор|stand|sector)\s*([a-h])\b/i.exec(n);
    return m ? m[1].toUpperCase() : null;
  }
  // Своя схема зала из раздела «Площадки»: SVG от админа. Чистим (без скриптов и чужих стилей),
  // сектор = элемент с data-z="ключ" или id="z-ключ"; цвет и подсветку задаёт сайт.
  const SHAPES = 'path, rect, polygon, polyline, circle, ellipse';
  async function loadVenueSvg(venue) {
    if (!venue || !/^\/[^/]/.test(String(venue.svg || ''))) return null; // только файл с нашего сайта
    try {
      const doc = new DOMParser().parseFromString(await (await fetch(venue.svg)).text(), 'image/svg+xml');
      const svg = doc.documentElement;
      if (svg.nodeName !== 'svg' || doc.querySelector('parsererror')) return null;
      svg.querySelectorAll('script, foreignObject, iframe, object, embed, animate, animateTransform, set, use, style, image').forEach(n => n.remove());
      svg.querySelectorAll('*').forEach(n => [...n.attributes].forEach(a => { if (/^on/i.test(a.name) || /href/i.test(a.name) || /javascript:/i.test(a.value)) n.removeAttribute(a.name); }));
      const vbv = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
      const ok = vbv.length === 4 && vbv.every(Number.isFinite) && vbv[2] > 0 && vbv[3] > 0;
      const secs = [...svg.querySelectorAll('[data-z], [id^="z-"]')];
      if (!secs.length) return null;
      secs.forEach(el => {
        const key = String(el.getAttribute('data-z') || el.id.slice(2)).toLowerCase();
        let g = el;
        if (el.nodeName !== 'g') { g = doc.createElementNS('http://www.w3.org/2000/svg', 'g'); el.replaceWith(g); g.appendChild(el); }
        g.setAttribute('data-z', key); g.setAttribute('class', 'z');
        g.querySelectorAll('*').forEach(n => ['fill', 'stroke', 'style', 'opacity'].forEach(a => n.removeAttribute(a)));
      });
      svg.setAttribute('class', 'arena'); svg.setAttribute('role', 'img');
      svg.removeAttribute('width'); svg.removeAttribute('height');
      if (!ok) return null;
      return { html: svg.outerHTML, vb: vbv };
    } catch { return null; }
  }

  const ARENA = `<svg class="arena" viewBox="40 20 820 580" role="img">
    <g class="stage"><rect x="330" y="34" width="240" height="44"/><text x="450" y="62">{stage}</text></g>
    <g class="z" data-z="fan"><rect x="312" y="96" width="276" height="72"/><text x="450" y="137">Fan</text></g>
    <g class="z" data-z="dance"><rect x="282" y="180" width="336" height="168"/><text x="450" y="268">Floor</text></g>
    <g class="z" data-z="A"><path d="M705.7 78.1 A330 272 0 0 1 776.5 210.7 L705.3 220.3 A258 206 0 0 0 649.9 119.8Z"/><text x="719" y="159">A</text></g>
    <g class="z" data-z="B"><path d="M777.7 218.3 A330 272 0 0 1 751.0 361.5 L685.3 334.4 A258 206 0 0 0 706.2 226.0Z"/><text x="741" y="291">B</text></g>
    <g class="z" data-z="C"><path d="M747.1 368.4 A330 272 0 0 1 631.2 477.3 L591.6 422.2 A258 206 0 0 0 682.3 339.7Z"/><text x="671" y="413">C</text></g>
    <g class="z" data-z="D"><path d="M623.4 481.4 A330 272 0 0 1 454.6 522.0 L453.6 456.0 A258 206 0 0 0 585.6 425.3Z"/><text x="532" y="484">D</text></g>
    <g class="z" data-z="E"><path d="M445.4 522.0 A330 272 0 0 1 276.6 481.4 L314.4 425.3 A258 206 0 0 0 446.4 456.0Z"/><text x="368" y="484">E</text></g>
    <g class="z" data-z="F"><path d="M268.8 477.3 A330 272 0 0 1 152.9 368.4 L217.7 339.7 A258 206 0 0 0 308.4 422.2Z"/><text x="229" y="413">F</text></g>
    <g class="z" data-z="G"><path d="M149.0 361.5 A330 272 0 0 1 122.3 218.3 L193.8 226.0 A258 206 0 0 0 214.7 334.4Z"/><text x="159" y="291">G</text></g>
    <g class="z" data-z="H"><path d="M123.5 210.7 A330 272 0 0 1 194.3 78.1 L250.1 119.8 A258 206 0 0 0 194.7 220.3Z"/><text x="181" y="159">H</text></g>
    <g class="z" data-z="vip"><path d="M622.8 520.2 A368 306 0 0 1 277.2 520.2 L289.4 500.8 A342 284 0 0 0 610.6 500.8Z"/><text x="450" y="549" class="sm">VIP</text></g>
  </svg>`;

  // своя неоплаченная бронь на этот концерт (ушёл со страницы оплаты) — иначе свои же места выглядят занятыми
  async function myHold(id) {
    const h = store.get('sdr_last_tickets');
    if (!h || h.concertId !== id || !h.id) return null;
    try { return (await api(`/api/tickets/order/${encodeURIComponent(h.id)}?t=${encodeURIComponent(h.t || '')}`)).order.status === 'pending' ? h.hash : null; } catch { return null; }
  }
  async function viewTickets(id) {
    const c = findConcert(id);
    if (!c) return viewNotFound();
    const info = await ticketInfo(id);
    if (info.phase !== 'open') {
      return { page: true, html: `<section class="tix wrap">${evh(c)}<div class="empty"><h1 class="empty__h">${esc(info.phase === 'off' ? t('fe').sale_off : phaseText(info))}</h1><a class="btn-o cap" href="#/concert/${esc(id)}">${esc(t('concertK'))}</a></div></section>` };
    }
    const venue = (C().venues || []).find(v => v.id === c.venueId);
    const [custom, hold] = await Promise.all([loadVenueSvg(venue), myHold(id)]);
    const zones = info.zones, tiers = [...new Set(zones.map(z => z.price))].sort((a, b) => a - b).slice(0, 7);
    const tier = z => Math.min(7, tiers.indexOf(z.price) + 1 || 7);
    const keyed = Object.fromEntries(zones.map(z => [z.id, custom ? (z.mapKey || '').toLowerCase() : mapKey(z)]).filter(x => x[1]));
    const used = new Set(Object.values(keyed)), hasMap = used.size > 0;
    const prev = ss.get('sdr_tsel');
    let sel = prev?.concertId === id ? zones.find(z => z.id === prev.zoneId && !z.soldOut) || null : null;
    let qty = sel ? prev.qty : 1, filter = null;
    let seats = sel && Array.isArray(prev.seats) ? prev.seats.slice() : [], taken = new Set(), seatTimer = 0;
    const seated = z => Array.isArray(z?.rows) && z.rows.length > 0;
    const seatTxt = list => { const by = {}; list.forEach(k => { const [r, n] = k.split('-'); (by[r] = by[r] || []).push(+n); });
      return Object.keys(by).sort((a, b) => a - b).map(r => t('rowSeats', { r, s: by[r].sort((a, b) => a - b).join(', ') })).join(' · '); };
    const maxQ = () => Math.min(info.perBuyer, sel?.left ?? info.perBuyer);
    const leftTxt = z => (z.soldOut ? t('zoneSold') : z.left != null ? t('fewLeft', { n: z.left }) : '');
    return {
      page: true,
      html: `<section class="tix wrap" aria-label="${esc(t('tickets'))}">
        ${evh(c)}
        ${hold ? `<div class="box timer">${svg.clock}<p><span>${esc(t('holdOpenTxt'))}</span> <a class="ln" href="${esc(hold)}">${esc(t('holdOpen'))}</a></p></div>` : ''}
        <div class="hall${hasMap ? '' : ' hall--list'}">
          <div class="hall__map">
            <div class="chips" role="group" aria-label="${esc(t('prices'))}">${tiers.map((p, i) => `<button type="button" class="chip" data-t="${i + 1}" aria-pressed="false"><i class="t${i + 1}"></i>${esc(money(p))}</button>`).join('')}</div>
            ${hasMap ? `<div class="zoom" role="group" aria-label="${esc(t('zoomAll'))}"><button type="button" data-zoom="in" aria-label="${esc(t('zoomIn'))}">+</button><button type="button" data-zoom="out" aria-label="${esc(t('zoomOut'))}">−</button><button type="button" data-zoom="all" class="zoom__all cap" hidden>${esc(t('zoomAll'))}</button></div>` : ''}
            ${hasMap ? (custom ? custom.html : ARENA.replace('{stage}', esc(t('stage')))) : ''}
            ${hasMap ? `<p class="hall__note cap">${esc(t('pickHint'))}</p>` : ''}
            ${hasMap ? `<p class="sdir cap" hidden aria-hidden="true"><i>↑</i>${esc(t('stage'))}</p>` : ''}
            <p class="seats__key" hidden><span><i class="sk"></i>${esc(t('seatFree'))}</span><span><i class="sk on"></i>${esc(t('seatMine'))}</span><span><i class="sk x"></i>${esc(t('seatTaken'))}</span></p>
          </div>
          <aside class="zones" aria-label="${esc(t('zones'))}">
            <p class="zones__h"><span>${esc(t('zones'))}</span><b>${zones.filter(z => !z.soldOut).length}</b></p>
            <ul class="zones__list">${zones.map(z => `<li><button type="button" class="zr${z.soldOut ? ' out' : ''}" data-zid="${esc(z.id)}"${z.soldOut ? ' disabled' : ''}>
              <span class="zr__top"><i class="t${tier(z)}"></i><b>${esc(tr(z, 'name'))}</b><span>${esc(z.soldOut ? t('zoneSold') : money(z.price))}</span></span>
              ${tr(z, 'note') || leftTxt(z) ? `<span class="zr__m">${esc([tr(z, 'note'), z.soldOut ? '' : leftTxt(z)].filter(Boolean).join(' · '))}</span>` : ''}</button></li>`).join('')}</ul>
          </aside>
        </div>
      </section>
      <div class="bar" aria-live="polite"><div class="bar__in wrap">
        <p class="bar__z"><span class="cap">${esc(t('zone'))}</span><b></b></p>
        <div class="bar__picks" hidden></div>
        <div class="qty" role="group" aria-label="${esc(t('qty'))}"><button type="button" class="qty__b" data-d="-1" aria-label="${esc(t('less'))}">−</button><output class="qty__n">1</output><button type="button" class="qty__b" data-d="1" aria-label="${esc(t('plusOne'))}">+</button></div>
        <p class="bar__sum"><span class="cap">${esc(t('total'))}</span><b>—</b></p>
        <a class="btn bar__go" href="#/tickets/${esc(id)}/pay" aria-disabled="true">${esc(t('next'))}</a>
      </div></div>`,
      mount() {
        // раскрасить зоны на схеме
        $$('.arena .z').forEach(g => {
          const z = zones.find(x => keyed[x.id] && String(keyed[x.id]).toLowerCase() === g.dataset.z.toLowerCase());
          if (!z) { g.classList.add('out', 'none'); return; }
          g.dataset.zid = z.id;
          g.classList.add(`t${tier(z)}`); if (z.soldOut) g.classList.add('out');
          g.setAttribute('tabindex', z.soldOut ? '-1' : '0'); g.setAttribute('role', 'button');
          g.setAttribute('aria-label', `${tr(z, 'name')}, ${z.soldOut ? t('zoneSold') : money(z.price)}`);
          let tx = $('text', g);
          if (!tx) { tx = document.createElementNS('http://www.w3.org/2000/svg', 'text'); const b = g.getBBox(); tx.setAttribute('x', b.x + b.width / 2); tx.setAttribute('y', b.y + b.height / 2 + 5); g.appendChild(tx); }
          tx.textContent = g.dataset.z.length === 1 ? g.dataset.z.toUpperCase() : tr(z, 'name');
        });
        const render = () => {
          $$('[data-zid]').forEach(el => el.classList.toggle('on', el.dataset.zid === sel?.id));
          $$('.arena .z').forEach(g => g.classList.toggle('dim', !!filter && !g.classList.contains(`t${filter}`)));
          $$('.zr').forEach(b => { b.closest('li').hidden = !!filter && !b.querySelector(`.t${filter}`); });
          $$('.chip').forEach(ch => ch.setAttribute('aria-pressed', ch.dataset.t === String(filter)));
          const st = seated(sel), n = st ? seats.length : qty;
          $('.bar__z b').textContent = sel ? tr(sel, 'name') : t('notChosen');
          // места: «2 билета: сумма» и карточки «ряд, место · зона · цена» с крестиком
          const picks = $('.bar__picks');
          picks.hidden = !(st && seats.length);
          $('.bar__z').hidden = st && seats.length > 0;
          picks.innerHTML = st && seats.length ? `<p class="picks__h">${esc(t('nTickets', { n: seats.length }))}: <b>${esc(money(sel.price * seats.length))}</b></p>
            <ul class="picks">${seats.map(k => { const [r, c] = k.split('-'); return `<li><button type="button" class="pick" data-rm="${esc(k)}" aria-label="${esc(t('rowSeat', { r, s: c }))} — ${esc(t('remove'))}"><span><b>${esc(t('rowSeat', { r, s: c }))}</b><small>${esc(tr(sel, 'name'))} · ${esc(money(sel.price))}</small></span><i aria-hidden="true">×</i></button></li>`; }).join('')}</ul>` : '';
          $('.bar__sum').hidden = st && seats.length > 0;
          $('.qty').hidden = st;
          $('.qty__n').textContent = qty;
          $('.bar__sum b').textContent = sel && n ? money(sel.price * n) : '—';
          $('.qty__b[data-d="-1"]').disabled = qty <= 1;
          $('.qty__b[data-d="1"]').disabled = !sel || qty >= maxQ();
          $('.bar__go').setAttribute('aria-disabled', !sel || !n);
          paintSeats();
          $('.bar').classList.toggle('on', !!sel);
        };
        // масштаб схемы: плавно меняем viewBox; выбор зоны приближает её, «Весь зал» возвращает.
        // Места — точками прямо в секторе, как в настоящем зале: ряд 1 ближе к сцене, номера рядов по краям.
        const NS = 'http://www.w3.org/2000/svg', mapEl = $('.hall__map'), keyEl = $('.seats__key'), dirEl = $('.sdir');
        let svgEl = $('.arena'), HOME = custom ? custom.vb : [40, 20, 820, 580], layer = null;
        let vb = HOME.slice(), anim = 0;
        const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const zoomed = () => vb[2] < HOME[2] - 1;
        // где сцена: центр элемента .stage / [data-stage] / #stage на схеме
        const stagePt = () => { const s = svgEl && svgEl.querySelector('.stage, [data-stage], #stage'); if (!s) return null; const b = s.getBBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
        // стрелка «Сцена» у края схемы, когда сцена за кадром
        const placeDir = () => {
          const sc = stagePt();
          if (!dirEl || !sc || !svgEl) return;
          const pad = vb[2] * .02, inView = sc[0] > vb[0] - pad && sc[0] < vb[0] + vb[2] + pad && sc[1] > vb[1] - pad && sc[1] < vb[1] + vb[3] + pad;
          dirEl.hidden = inView || !zoomed();
          if (dirEl.hidden) return;
          const sr = svgEl.getBoundingClientRect(), mr = mapEl.getBoundingClientRect();
          const k = Math.min(sr.width / vb[2], sr.height / vb[3]);
          const dx = (sc[0] - (vb[0] + vb[2] / 2)) * k, dy = (sc[1] - (vb[1] + vb[3] / 2)) * k;
          const hw = sr.width / 2 - 46, hh = sr.height / 2 - 22;
          const s = Math.min(hw / Math.max(Math.abs(dx), 1e-6), hh / Math.max(Math.abs(dy), 1e-6));
          dirEl.style.left = `${sr.left - mr.left + sr.width / 2 + dx * s}px`;
          dirEl.style.top = `${sr.top - mr.top + sr.height / 2 + dy * s}px`;
          $('i', dirEl).style.transform = `rotate(${Math.atan2(dy, dx) * 180 / Math.PI + 90}deg)`;
        };
        const setVb = v => {
          vb = v; if (!svgEl) return;
          svgEl.setAttribute('viewBox', v.map(n => n.toFixed(1)).join(' '));
          const all = $('.zoom__all'); if (all) all.hidden = !zoomed();
          svgEl.classList.toggle('far', !zoomed() || v[2] > HOME[2] * .62);
          svgEl.classList.toggle('pan', zoomed());
          placeDir();
        };
        const flyTo = to => {
          if (!svgEl) return;
          cancelAnimationFrame(anim);
          const from = vb.slice(), t0 = performance.now(), dur = reduce ? 0 : 650;
          const step = now => {
            const k = dur ? Math.min(1, (now - t0) / dur) : 1, e = 1 - Math.pow(1 - k, 3);
            setVb(from.map((f, i) => f + (to[i] - f) * e));
            if (k < 1) anim = requestAnimationFrame(step);
          };
          anim = requestAnimationFrame(step);
        };
        const MINW = () => HOME[2] * (seated(sel) ? .14 : .27);
        const frame = (cx, cy, w) => { w = Math.max(MINW(), Math.min(HOME[2], w)); const h = w * HOME[3] / HOME[2];
          return [Math.max(HOME[0], Math.min(HOME[0] + HOME[2] - w, cx - w / 2)), Math.max(HOME[1], Math.min(HOME[1] + HOME[3] - h, cy - h / 2)), w, h]; };
        const zoneG = zid => svgEl && $(`.arena .z[data-zid="${CSS.escape(zid)}"]`);
        const zoomZone = zid => {
          const g = zoneG(zid); if (!g) return;
          const b = g.getBBox(), m = seated(sel) ? (mapEl.clientWidth < 600 ? .72 : 1.45) : 2.4;
          flyTo(frame(b.x + b.width / 2, b.y + b.height / 2, Math.max(b.width * m, b.height * m * HOME[2] / HOME[3])));
        };
        $$('[data-zoom]').forEach(b => b.addEventListener('click', () => {
          const z = b.dataset.zoom;
          if (z === 'all') return flyTo(HOME.slice());
          const w = vb[2] * (z === 'in' ? .7 : 1.43);
          flyTo(w >= HOME[2] - 1 ? HOME.slice() : frame(vb[0] + vb[2] / 2, vb[1] + vb[3] / 2, w));
        }));
        // перетаскивание приближенной схемы пальцем / мышью
        let drag = null, dragged = false;
        const bindPan = () => {
          if (!svgEl) return;
          svgEl.addEventListener('pointerdown', e => { if (!zoomed() || e.button) return; drag = { x: e.clientX, y: e.clientY, vb: vb.slice() }; dragged = false; });
          svgEl.addEventListener('pointermove', e => {
            if (!drag) return;
            const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
            if (!dragged && Math.hypot(dx, dy) < 6) return;
            if (!dragged) { dragged = true; svgEl.setPointerCapture(e.pointerId); }
            cancelAnimationFrame(anim);
            const r = svgEl.getBoundingClientRect(), k = Math.min(r.width / drag.vb[2], r.height / drag.vb[3]);
            const w = drag.vb[2], h = drag.vb[3];
            setVb([Math.max(HOME[0], Math.min(HOME[0] + HOME[2] - w, drag.vb[0] - dx / k)), Math.max(HOME[1], Math.min(HOME[1] + HOME[3] - h, drag.vb[1] - dy / k)), w, h]);
          });
          const end = () => { drag = null; setTimeout(() => { dragged = false; }); };
          svgEl.addEventListener('pointerup', end); svgEl.addEventListener('pointercancel', end);
          svgEl.addEventListener('click', e => { if (dragged) { e.stopPropagation(); e.preventDefault(); } }, true);
        };
        bindPan();
        addEventListener('resize', placeDir);

        // сектор-кольцо встроенной схемы: «M внешняя дуга L внутренняя дуга Z» вокруг центра арены
        const C0 = [450, 250];
        const ringOf = g => {
          const p = $('path', g); if (custom || !p) return null;
          const n = (p.getAttribute('d').match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
          if (n.length !== 18) return null;
          const ang = (x, y, rx, ry) => Math.atan2((y - C0[1]) / ry, (x - C0[0]) / rx);
          const o = [n[2], n[3]], i = [n[11], n[12]];
          let a0 = ang(n[0], n[1], o[0], o[1]), a1 = ang(n[7], n[8], o[0], o[1]);
          if (a1 < a0) a1 += Math.PI * 2;
          return { o, i, a0, a1 };
        };
        // точки мест: [{k, x, y}], радиус точки и подписи рядов
        const seatPlan = (z, g) => {
          const rows = z.rows, n = rows.length, pts = [], labels = [];
          const ring = g && ringOf(g);
          let r;
          if (ring) {
            const depth = Math.min(ring.o[0] - ring.i[0], ring.o[1] - ring.i[1]), rowGap = depth / n;
            const span = ring.a1 - ring.a0, padA = span * .03;
            let seatGap = Infinity;
            rows.forEach((cnt, i) => {
              const f = (i + .5) / n, rx = ring.i[0] + f * (ring.o[0] - ring.i[0]), ry = ring.i[1] + f * (ring.o[1] - ring.i[1]);
              const st = (span - 2 * padA) / cnt;
              seatGap = Math.min(seatGap, st * (rx + ry) / 2);
              const at = a => [C0[0] + rx * Math.cos(a), C0[1] + ry * Math.sin(a)];
              for (let j = 0; j < cnt; j++) { const [x, y] = at(ring.a0 + padA + (j + .5) * st); pts.push({ k: `${i + 1}-${j + 1}`, x, y }); }
              labels.push({ n: i + 1, p: at(ring.a0 + padA - st * .9) }, { n: i + 1, p: at(ring.a1 - padA + st * .9) });
            });
            r = Math.min(rowGap, seatGap) * .3;
          } else {
            // прямоугольная зона / своя схема: ряды поперёк направления к сцене, ряд 1 — ближний к сцене
            const b = g ? g.getBBox() : { x: 0, y: 0, width: 100, height: 100 }, sc = stagePt() || [b.x + b.width / 2, -1e6];
            const cx = b.x + b.width / 2, cy = b.y + b.height / 2, vert = Math.abs(sc[1] - cy) >= Math.abs(sc[0] - cx);
            const along = vert ? b.width : b.height, across = vert ? b.height : b.width, toward = vert ? sc[1] < cy : sc[0] < cx;
            const inA = along * .06, inB = across * .08, maxC = Math.max(...rows);
            const rowGap = (across - 2 * inB) / n, seatGap = (along - 2 * inA) / maxC;
            r = Math.min(rowGap, seatGap) * .3;
            rows.forEach((cnt, i) => {
              const d = inB + (toward ? i + .5 : n - i - .5) * rowGap, w = seatGap * cnt, s0 = (along - w) / 2;
              const P = (u, v) => vert ? [b.x + u, b.y + v] : [b.x + v, b.y + u];
              for (let j = 0; j < cnt; j++) { const [x, y] = P(s0 + (j + .5) * seatGap, d); pts.push({ k: `${i + 1}-${j + 1}`, x, y }); }
              labels.push({ n: i + 1, p: P(s0 - seatGap * .9, d) }, { n: i + 1, p: P(s0 + w + seatGap * .9, d) });
            });
          }
          // место 1 — слева, если сидеть лицом к сцене
          const sc = stagePt();
          if (sc) {
            const byRow = {}; pts.forEach(p => (byRow[p.k.split('-')[0]] = byRow[p.k.split('-')[0]] || []).push(p));
            Object.values(byRow).forEach(row => {
              if (row.length < 2) return;
              const a = row[0], b = row[row.length - 1], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
              const fx = sc[0] - mx, fy = sc[1] - my, lx = fy, ly = -fx;
              if ((a.x - b.x) * lx + (a.y - b.y) * ly < 0) { const xy = row.map(p => [p.x, p.y]).reverse(); row.forEach((p, i) => { p.x = xy[i][0]; p.y = xy[i][1]; }); }
            });
          }
          return { pts, labels, r };
        };
        const loadTaken = async () => {
          if (!seated(sel)) return;
          try { taken = new Set((await api(`/api/tickets/${encodeURIComponent(id)}/seats?zone=${encodeURIComponent(sel.id)}`)).taken || []); } catch { /* оставим что было */ }
          const lost = seats.filter(k => taken.has(k));
          if (lost.length) { seats = seats.filter(k => !taken.has(k)); toast(t('fe').seat_taken); }
          render();
        };
        const paintSeats = () => layer && $$('.st', layer).forEach(el => {
          const k = el.dataset.s, on = seats.includes(k), x = taken.has(k) && !on;
          el.classList.toggle('on', on); el.classList.toggle('x', x);
          el.setAttribute('aria-pressed', on); el.setAttribute('aria-disabled', x);
          el.setAttribute('tabindex', x ? '-1' : '0');
        });
        // зал без схемы, а у зоны есть места: своя маленькая схема «сцена + ряды»
        const ownSvg = z => {
          const n = z.rows.length, w = Math.max(...z.rows) * 12 + 40, h = n * 12 + 60;
          mapEl.insertAdjacentHTML('beforeend', `<svg class="arena seatmap" viewBox="0 0 ${w} ${h}" role="img"><g class="stage"><rect x="${w * .2}" y="6" width="${w * .6}" height="18" rx="3"/><text x="${w / 2}" y="19">${esc(t('stage'))}</text></g><g class="z on" data-zid="${esc(z.id)}"><rect x="10" y="34" width="${w - 20}" height="${h - 40}" fill="none" stroke="none"/></g></svg>`);
          svgEl = $('.seatmap'); HOME = [0, 0, w, h]; vb = HOME.slice(); bindPan();
        };
        const clearSeats = () => { layer?.remove(); layer = null; keyEl.hidden = true; $('.hall').classList.remove('seating'); clearInterval(seatTimer); };
        const openSeats = z => {
          clearSeats();
          if (!seated(z)) return;
          if (!zoneG(z.id) && !svgEl) ownSvg(z);
          const g = zoneG(z.id);
          const { pts, labels, r } = seatPlan(z, g);
          layer = document.createElementNS(NS, 'g');
          layer.setAttribute('class', `sl t${tier(z)}`); layer.setAttribute('role', 'group'); layer.setAttribute('aria-label', `${t('seatsAria')}: ${tr(z, 'name')}`);
          const fs = Math.max(r * 1.7, 2.5);
          layer.innerHTML = labels.map(l => `<text class="sl__n" x="${l.p[0].toFixed(1)}" y="${(l.p[1] + fs * .36).toFixed(1)}" style="font-size:${fs.toFixed(2)}px">${l.n}</text>`).join('')
            + pts.map(p => { const [rr, ss] = p.k.split('-'); return `<g class="st" data-s="${p.k}" role="button" tabindex="0" aria-label="${esc(t('rowSeat', { r: rr, s: ss }))}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})"><circle r="${(r * 1.5).toFixed(2)}" class="st__hit"/><circle r="${r.toFixed(2)}" class="st__d"/></g>`; }).join('');
          svgEl.appendChild(layer);
          keyEl.hidden = false; $('.hall').classList.add('seating');
          loadTaken();
          seatTimer = setInterval(() => { if (!document.body.contains(layer)) return clearInterval(seatTimer); loadTaken(); }, 15000);
        };
        const toggleSeat = el => {
          if (!el || el.classList.contains('x')) return;
          const k = el.dataset.s;
          if (seats.includes(k)) seats = seats.filter(x => x !== k);
          else if (seats.length >= Math.min(info.perBuyer, 10)) { toast(t('upTo', { n: info.perBuyer })); return; }
          else seats.push(k);
          render();
        };
        // подсказка «Ряд 5 · Место 6 · цена» при наведении мышью
        const tip = document.createElement('p'); tip.className = 'stip'; tip.hidden = true; mapEl.appendChild(tip);
        mapEl.addEventListener('pointerover', e => {
          const el = e.target.closest('.st');
          if (!el || e.pointerType !== 'mouse' || drag) { tip.hidden = true; return; }
          const [rr, ss] = el.dataset.s.split('-'), x = el.classList.contains('x');
          tip.textContent = `${t('rowSeat', { r: rr, s: ss })} · ${x ? t('seatTaken') : money(sel.price)}`;
          const b = $('.st__d', el).getBoundingClientRect(), m = mapEl.getBoundingClientRect();
          tip.style.left = `${b.left - m.left + b.width / 2}px`; tip.style.top = `${b.top - m.top - 6}px`; tip.hidden = false;
        });
        mapEl.addEventListener('pointerout', e => { if (e.target.closest('.st')) tip.hidden = true; });
        mapEl.addEventListener('click', e => { const el = e.target.closest('.st'); if (el) { e.stopPropagation(); toggleSeat(el); } });
        mapEl.addEventListener('keydown', e => { const el = e.target.closest('.st'); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggleSeat(el); } });
        const pick = zid => { const z = zones.find(x => x.id === zid); if (!z || z.soldOut) return;
          if (sel === z && layer) { if (!zoomed() || vb[2] > HOME[2] * .62) zoomZone(zid); return; }
          if (sel !== z) seats = []; sel = z; qty = Math.max(1, Math.min(qty, maxQ())); render(); openSeats(z); zoomZone(zid); };
        $('#main').addEventListener('click', e => {
          const z = e.target.closest('[data-zid]'); if (z) pick(z.dataset.zid);
          const ch = e.target.closest('.chip'); if (ch) { filter = filter === +ch.dataset.t ? null : +ch.dataset.t; render(); }
          const rm = e.target.closest('[data-rm]'); if (rm) { seats = seats.filter(x => x !== rm.dataset.rm); render(); return; }
          const q = e.target.closest('.qty__b'); if (q && sel) { qty = Math.max(1, Math.min(maxQ(), qty + +q.dataset.d)); render(); }
        });
        $$('.arena .z').forEach(g => g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(g.dataset.zid); } }));
        $('.bar__go').addEventListener('click', e => {
          if (!sel) { e.preventDefault(); return; }
          if (seated(sel) && !seats.length) { e.preventDefault(); return; }
          ss.set('sdr_tsel', { concertId: id, zoneId: sel.id, qty: seated(sel) ? seats.length : qty, seats: seated(sel) ? seats : null });
        });
        render();
        if (sel) { openSeats(sel); zoomZone(sel.id); }
      },
    };
  }

  // шаг 2: контакты и «К оплате» (бронь создаётся на сервере в момент нажатия)
  async function viewTicketPay(id) {
    const c = findConcert(id), s = ss.get('sdr_tsel');
    if (!c) return viewNotFound();
    const [info] = await Promise.all([ticketInfo(id), loadFan()]);
    const z = info.zones?.find(x => x.id === s?.zoneId);
    if (info.phase !== 'open' || !z || s.concertId !== id) { location.replace(`#/tickets/${id}`); return { page: true, html: '' }; }
    const seatList = Array.isArray(s.seats) ? s.seats : [], qty = seatList.length || s.qty, f = S.fan || {};
    if (Array.isArray(z.rows) && z.rows.length && !seatList.length) { location.replace(`#/tickets/${id}`); return { page: true, html: '' }; }
    return {
      page: true,
      html: `<section class="co wrap" aria-labelledby="co-h">
        <h1 class="co__h" id="co-h">${esc(t('coTickets'))}</h1>
        <form class="co__grid" novalidate>
          <div class="co__col">
            <div class="box timer">${svg.clock}<p><span>${esc(t('holdInfo', { n: info.holdMin }))}</span></p></div>
            <div class="box">${evh(c, true)}</div>
            <div class="box">
              <p class="co__lh"><span class="co__cnt">${esc(t('nTickets', { n: qty }))}</span></p>
              <ul class="co__lines">${seatList.length ? seatList.map(k => { const [r, n] = k.split('-'); return `<li class="co__row"><span>${esc(tr(z, 'name'))}<small>${esc(t('rowSeat', { r, s: n }))}</small></span><b>${esc(money(z.price))}</b></li>`; }).join('')
                : `<li class="co__row"><span>${esc(tr(z, 'name'))}<small>${esc(money(z.price))} × ${qty}</small></span><b>${esc(money(z.price * qty))}</b></li>`}</ul>
              <p class="co__row co__total"><span>${esc(t('orderCost'))}</span><b>${esc(money(z.price * qty))}</b></p>
            </div>
          </div>
          <div class="co__col">
            <div class="box">
              <p class="co__lh">${esc(t('getTickets'))}</p>
              <div class="pro__grid">
                <label class="fld"><span class="cap">${esc(t('name'))}</span><input name="name" autocomplete="name" required value="${esc(f.name)}"></label>
                <label class="fld"><span class="cap">${esc(t('phone'))}</span><input name="phone" type="tel" autocomplete="tel" inputmode="tel" required placeholder="+7" value="${esc(f.phone)}"></label>
                <label class="fld fld--w"><span class="cap">${esc(t('email'))}</span><input name="email" type="email" autocomplete="email" inputmode="email" required placeholder="you@mail.kz" value="${esc(f.email)}"></label>
              </div>
              <p class="co__hint">${esc(t('ticketsHint'))}</p>
            </div>
            <label class="chk"><input type="checkbox" name="consent"><span>${esc(t('consent'))} ${policyLink()}</span></label>
            <label class="chk"><input type="checkbox" name="newsletter"${f.newsletter ? ' checked' : ''}><span>${esc(t('news'))}</span></label>
            <div class="box co__way"><p class="co__lh">${esc(t('payWay'))}</p><p class="co__ways"><span class="pm">Kaspi QR</span><span class="pm">Visa · Mastercard</span></p><p class="co__hint">${esc(t('payWays'))}</p></div>
            <p class="box co__row co__pay"><span>${esc(t('payTotal'))}</span><b>${esc(money(z.price * qty))}</b></p>
            <p class="au__err" aria-live="polite"></p>
            <button class="btn co__go">${esc(t('toPay'))}</button>
            <a class="co__cancel cap ln" href="#/tickets/${esc(id)}">${esc(t('change'))}</a>
          </div>
        </form>
      </section>`,
      mount() {
        const form = $('.co__grid'), errEl = $('.au__err', form), btn = $('.co__go');
        form.addEventListener('submit', async e => {
          e.preventDefault();
          errEl.textContent = '';
          btn.disabled = true;
          try {
            const r = await api(`/api/tickets/${encodeURIComponent(id)}/checkout`, { body: {
              zoneId: z.id, qty, ...(seatList.length ? { seats: seatList } : {}), buyer: { name: form.name.value, phone: form.phone.value, email: form.email.value, consent: form.consent.checked },
              lang: S.lang, newsletter: form.newsletter.checked, source: source(),
            } });
            const tok = new URLSearchParams(String(r.returnUrl || '').split('?')[1] || '').get('t') || '';
            ss.set(`sdr_pay_${r.id}`, r.redirectUrl || null);
            store.set('sdr_last_tickets', { concertId: id, hash: `#/ticket/${r.id}?t=${encodeURIComponent(tok)}`, id: r.id, t: tok });
            if (r.redirectUrl) location.href = r.redirectUrl;
            else location.hash = `#/ticket/${r.id}?t=${encodeURIComponent(tok)}`;
          } catch (err) {
            btn.disabled = false;
            if (err.code === 'queue') { location.hash = `#/queue/${id}`; return; }
            if (err.code === 'seat_taken') { ss.set('sdr_tsel', { ...s, seats: seatList.filter(k => !(err.data?.seats || []).includes(k)) }); toast(t('fe').seat_taken); location.hash = `#/tickets/${id}`; return; }
            errEl.textContent = feMsg(err) + (err.code === 'limit' && err.data?.limit ? ` (${err.data.limit})` : '');
          }
        });
      },
    };
  }

  // Вопрос перед необратимым действием: кнопка → «точно?» → да / отмена
  function mountAsk(onYes) {
    const box = $('.ask'); if (!box) return;
    const open = $('[data-ask]', box), q = $('.ask__q', box), yes = $('[data-yes]', box);
    const show = on => { q.hidden = !on; open.hidden = on; };
    open.onclick = () => show(true);
    $('[data-no]', box).onclick = () => show(false);
    yes.onclick = async () => {
      yes.disabled = true;
      try { await onYes(); } catch (err) { $('.au__err', box).textContent = feMsg(err); yes.disabled = false; }
    };
  }

  // Билеты заказа по ссылке из письма: #/ticket/<заказ>?t=<секрет>
  async function viewTicketOrder(id, q) {
    let o;
    try { o = (await api(`/api/tickets/order/${encodeURIComponent(id)}?t=${encodeURIComponent(q.get('t') || '')}`)).order; } catch { return viewNotFound(); }
    const c = o.concert, payUrl = o.payUrl || ss.get(`sdr_pay_${id}`);
    const exp = o.expiresAt ? toDate(o.expiresAt) : null;
    let body;
    if (o.status === 'paid') body = `${o.tickets.some(tk => tk.status === 'valid') ? `<button type="button" class="btn tko__dl" data-dl="all">${esc(t(o.tickets.length > 1 ? 'dlTickets' : 'dlTicket'))}</button>` : ''}<div class="pts">${o.tickets.map((tk, i) => ptCard(o, tk, i + 1, o.tickets.length)).join('')}</div><p class="tv__hint">${esc(t('ticketHint'))}</p>`;
    else if (o.status === 'pending') body = `<div class="box timer">${svg.clock}<p><span>${esc(t('payIn'))}</span><b class="timer__t">--:--</b></p></div><p class="co__hint">${esc(t('pendingTxt'))}</p>${payUrl ? `<a class="btn" href="${esc(safeUrl(payUrl))}">${esc(t('pay'))}</a>` : ''}<div class="ask"><button type="button" class="ln cap" data-ask>${esc(t('cancelHold'))}</button><div class="ask__q" hidden><p class="co__hint">${esc(t('cancelHoldQ'))}</p><p class="ask__a"><button type="button" class="btn-o cap" data-yes>${esc(t('cancelHoldYes'))}</button><button type="button" class="ln cap" data-no>${esc(t('cancel'))}</button></p><p class="au__err" aria-live="polite"></p></div></div>`;
    else if (o.status === 'conflict') body = `<p class="co__hint">${esc(t('conflictTxt'))}</p>`;
    else if (o.status === 'refunded') body = `<p class="co__hint">${esc(t('refundedTxt'))}</p>`;
    else body = `<p class="co__hint">${esc(t(o.status === 'canceled' ? 'holdCanceled' : 'holdGone'))}</p>${c ? `<a class="btn" href="#/tickets/${esc(c.id)}">${esc(t('toTickets'))}</a>` : ''}`;
    return {
      page: true,
      html: `<section class="tko wrap">
        ${c ? evh({ ...c, ticketMode: 'own' }) : ''}
        <header class="mo__h"><div><p class="cap">${esc(t('orderN', { x: o.number }))}</p><p class="mo__date">${esc(o.zone ? tr(o.zone, 'name') : '')} × ${o.qty} · ${esc(money(o.total))}</p>${Array.isArray(o.seats) && o.seats.length ? `<p class="mo__date">${esc(o.seats.map(k => t('rowSeat', { r: k.split('-')[0], s: k.split('-')[1] })).join(' · '))}</p>` : ''}</div><p class="mo__st cap${o.status === 'paid' ? ' ok' : ''}">${esc(t(`to_${o.status}`))}</p></header>
        ${o.status === 'paid' ? `<h1 class="acc__t">${esc(t('yourTickets'))}</h1>` : ''}
        ${body}
      </section>`,
      mount(alive) {
        $$('[data-dl]').forEach(b => { b.onclick = () => saveTickets(b, o, b.dataset.dl === 'all' ? undefined : Number(b.dataset.dl)); });
        if (o.status !== 'pending') return;
        const tick = () => {
          if (!alive()) return clearInterval(iv);
          const s = Math.max(0, Math.round((exp - Date.now()) / 1000));
          const el = $('.timer__t'); if (el) el.textContent = `${String(s / 60 | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
        };
        const iv = setInterval(tick, 1000); tick();
        // ждём webhook об оплате — переспрашиваем (пока открыт вопрос об отмене, экран не перерисовываем)
        const poll = () => setTimeout(() => { if (!alive()) return; if ($('.ask__q') && !$('.ask__q').hidden) return poll(); route(true); }, 5000);
        poll();
        mountAsk(async () => {
          try { await api(`/api/tickets/order/${encodeURIComponent(id)}/cancel`, { body: { t: q.get('t') || '' } }); } catch (err) { if (err.code !== 'not_pending') throw err; }
          ss.set(`sdr_pay_${id}`, null);
          route(true);
        });
      },
    };
  }

  // Очередь за билетами: #/queue/<концерт>. Сервер сам говорит, как часто спрашивать (poll)
  function viewQueue(id) {
    const c = findConcert(id);
    if (!c) return viewNotFound();
    return {
      page: true,
      html: `<section class="q wrap" aria-live="polite">${evh(c)}<div class="q__b"><p class="cap">${esc(t('qTitle'))}</p><div class="q__s"><p class="co__hint">${esc(t('loading'))}</p></div></div></section>`,
      mount(alive) {
        let timer = 0, ticker = 0, st = null;
        const box = () => $('.q__s');
        const until = iso => { const s = Math.max(0, Math.round((Date.parse(iso) - Date.now()) / 1000)); return `${String(s / 60 | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
        const draw = () => {
          const d = st; if (!d || !box()) return;
          const when = iso => `${dLong(toDate(iso))}, ${hm(toDate(iso))}`;
          let h;
          if (d.state === 'admitted') h = `<h1 class="q__h">${esc(t('q_admitted'))}</h1><p class="co__hint">${esc(t('q_admittedP', { x: hm(toDate(d.expiresAt)) }))} · <b class="timer__t">${until(d.expiresAt)}</b></p><a class="btn" href="#/tickets/${esc(id)}">${esc(t('toTickets'))}</a>`;
          else if (d.state === 'expired') h = `<h1 class="q__h">${esc(t('q_expired'))}</h1><button type="button" class="btn" data-join>${esc(t('q_rejoin'))}</button>`;
          else if (d.phase === 'off') { location.replace(`#/tickets/${id}`); return; }
          else if (d.phase === 'soldout') h = `<h1 class="q__h">${esc(t('q_soldout'))}</h1>`;
          else if (d.phase === 'soon') h = `<h1 class="q__h">${esc(t('q_soon', { x: when(d.opensAt) }))}</h1><p class="co__hint">${esc(t('q_wait'))}</p>`;
          else if (d.phase === 'paused') h = `<h1 class="q__h">${esc(t('q_paused'))}</h1>`;
          else if (d.phase === 'lobby' || (d.state === 'waiting' && d.ahead == null)) h = `<h1 class="q__h">${esc(t('q_lobby'))}</h1><p class="co__hint">${esc(t('q_lobbyP', { x: hm(toDate(d.saleAt)) }))}</p>${d.lobby ? `<p class="cap q__m">${esc(t('q_inLobby', { n: d.lobby.toLocaleString('ru-RU') }))}</p>` : ''}`;
          else if (d.state === 'waiting') h = `<p class="cap">${esc(t('q_ahead'))}</p><p class="q__n">${esc(d.ahead.toLocaleString('ru-RU'))}</p><p class="co__hint">${esc(t('q_eta', { n: Math.max(1, Math.round(d.etaSec / 60)) }))} · ${esc(t('q_wait'))}</p>`;
          else h = `<button type="button" class="btn" data-join>${esc(t('q_join'))}</button>`;
          box().innerHTML = h;
          const j = $('[data-join]'); if (j) j.onclick = () => ask(true);
        };
        const ask = async join => {
          clearTimeout(timer);
          if (!alive()) return;
          try { st = await api(`/api/queue/${encodeURIComponent(id)}${join ? '/join' : ''}`, join ? { body: {} } : {}); }
          catch (e) { if (box()) box().innerHTML = `<p class="au__err">${esc(feMsg(e))}</p>`; timer = setTimeout(() => ask(false), 10000); return; }
          if (!alive()) return;
          draw();
          // ещё не в очереди, а она открыта — встаём
          if (!join && !st.state && ['lobby', 'open'].includes(st.phase)) return ask(true);
          if (st.poll) timer = setTimeout(() => ask(false), st.poll * 1000);
        };
        ticker = setInterval(() => { if (!alive()) { clearInterval(ticker); clearTimeout(timer); return; } const el = $('.q .timer__t'); if (el && st?.expiresAt) el.textContent = until(st.expiresAt); }, 1000);
        ask(false);
      },
    };
  }

  function resolve2(p, q) {
    switch (p[0]) {
      case 'account': return viewAccount(p[1]);
      case 'concert': return viewConcert(p[1]);
      case 'tickets': return p[2] === 'pay' ? viewTicketPay(p[1]) : viewTickets(p[1]);
      case 'ticket': return viewTicketOrder(p[1], q);
      case 'queue': return Promise.resolve(viewQueue(p[1]));
      default: return Promise.resolve(viewNotFound());
    }
  }

  // ====================================================================
  // РОУТЕР flow.html#/…
  // ====================================================================
  function viewConcerts() {
    const c = upcoming().find(x => !x.demo) || upcoming()[0];
    if (c) return viewConcert(c.id);
    return Promise.resolve({ page: true, html: `<section class="empty wrap"><h1 class="empty__h">${esc(t('concerts'))}</h1><p class="empty__p">${esc(t('ph_closed'))}</p><a class="btn-o cap" href="index.html">${esc(t('toHome'))}</a></section>` });
  }
  function resolve(p, q) {
    switch (p[0] || '') {
      case 'checkout': return viewCheckout();
      case 'order': return viewOrder(p[1], q);
      case 'p': return Promise.resolve(viewPage(p[1]));
      case 'contacts': return Promise.resolve(viewContacts());
      case 'concerts': return viewConcerts();
      case 'account': location.replace('account.html'); return Promise.resolve({ html: '' });
      case 'merch': location.replace(p[1] ? `shop.html#${p[1]}` : 'shop.html'); return Promise.resolve({ html: '' });
      case 'music': location.replace('songs.html'); return Promise.resolve({ html: '' });
      case '': location.replace('index.html'); return Promise.resolve({ html: '' });
      default: return resolve2(p, q);
    }
  }
  let gen = 0, lastPath = '';
  async function route(keepScroll) {
    const raw = location.hash.replace(/^#\/?/, '');
    const [path, query = ''] = raw.split('?');
    const q = new URLSearchParams(query), parts = path.split('/').filter(Boolean).map(decodeURIComponent);
    const my = ++gen, alive = () => my === gen;
    const v = await resolve(parts, q).catch(e => { console.error(e); return viewNotFound(); });
    if (!alive()) return;
    const main = $('#main');
    main.innerHTML = v.html;
    const h1 = $('h1', main);
    document.title = `${h1 ? h1.textContent.trim() : ''}${h1 ? ' — ' : ''}SADRADDIN`;
    if (!keepScroll || path !== lastPath) scrollTo(0, 0);
    lastPath = path;
    v.mount?.(alive);
    drawQrs(main);
  }
  addEventListener('hashchange', () => route());
  SDR_READY.then(() => { route(); loadFan(); });
})();
