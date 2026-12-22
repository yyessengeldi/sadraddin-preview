// Магазин d7: сетка товаров, страница товара (shop.html#<id>), избранное (общее с кабинетом), корзина.
// Товары, цены, варианты, переводы — из админки («Мерч»); остатки — GET /api/shop/stock; оформление — flow.html#/checkout.
// Вариант в корзине — русские значения через « / » («Белый / M»), как ждёт сервер.
SDR_READY.then(async () => {
  const pick = s => document.querySelector(s);
  await loadStock();

  // Старые фото из Tilda — на цветном фоне; для товаров из демо-набора есть вырезанные кадры d7 (ключ — id товара)
  const LOCAL = { m1: ['img/merch/tee.png', 'img/merch/tee2.png'], m2: ['img/merch/hoodie.png', 'img/merch/hoodie2.png'], m3: ['img/merch/bag.png'], m4: ['img/merch/stickers.png'], m5: ['img/merch/poster.png'], m6: ['img/merch/cards.png'] };
  const SMALL = new Set(['m4', 'm5']);
  const pics = p => { const im = images(p); return LOCAL[p.id] && (!im.length || im.every(u => /tildacdn/.test(u))) ? LOCAL[p.id] : im.map(safeUrl); };
  // Цвета вариантов → кружки. Неизвестное название — серый кружок с подписью
  const HEX = { белый: '#f7f7f7', черный: '#141414', чёрный: '#141414', серый: '#c4c4c4', синий: '#2f4fa2', голубой: '#8fa6cf', красный: '#b3261e', розовый: '#e8b4c8', зеленый: '#3d6b4a', зелёный: '#3d6b4a', бежевый: '#e6dcc8', молочный: '#f3eee2', коричневый: '#6b4a32', желтый: '#e8c547', жёлтый: '#e8c547' };
  const isColor = g => /цвет|color|түс/i.test(g.label);
  const CAT = { wear: 'clothes', acc: 'accessories', print: 'posters' };
  const cat = p => CAT[catOf(p)];
  const HEART = '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';

  const list = products();
  const byId = Object.fromEntries(list.map(p => [p.id, p]));
  const sub = p => tr(p, 'badge') || t(`c_${cat(p)}`);

  // ── сетка ──
  const cats = ['all', ...['clothes', 'accessories', 'posters'].filter(k => list.some(p => cat(p) === k))];
  pick('#tabs').innerHTML = cats.length > 2 ? cats.map(k => `<button type="button" data-c="${k}" aria-pressed="${k === 'all'}">${esc(k === 'all' ? t('c_all') : t(`c_${k}`))}</button>`).join('') : '';
  pick('#list').innerHTML = list.map(p => {
    const im = pics(p), sold = soldOutAll(p) || !onSale(p);
    const drop = p.dropAt && Date.parse(p.dropAt) > Date.now();
    const tag = drop ? t('dropAt', { x: dLong(toDate(p.dropAt)) }) : sold ? t('soldOut') : '';
    const colors = optGroups(p).find(isColor);
    return `<li class="card${sold ? ' sold' : ''}" data-cat="${cat(p)}">
      ${tag ? `<span class="card__tag">${esc(tag)}</span>` : ''}
      <button class="heart" type="button" data-fav="${esc(p.id)}" aria-pressed="${isWish(p.id)}" aria-label="${esc(t('toWish'))}: ${esc(tr(p, 'name'))}">${HEART}</button>
      <a class="card__link" href="#${esc(encodeURIComponent(p.id))}">
        <span class="card__ph${im[1] ? ' has-b' : ''}">
          ${im[0] ? `<img class="f${SMALL.has(p.id) ? ' small' : ''}" src="${esc(im[0])}" alt="${esc(tr(p, 'name'))}" loading="lazy">` : '<i class="sar" aria-hidden="true"></i>'}
          ${im[1] ? `<img class="b" src="${esc(im[1])}" alt="" loading="lazy">` : ''}
        </span>
        <span class="card__name">${esc(tr(p, 'name'))}</span>
        <span class="card__sub">${esc(sub(p))}</span>
        <span class="card__price num">${esc(money(p.price))}</span>
        ${colors ? `<span class="dots" aria-label="${esc(colors.loc.label || t('color'))}: ${esc(colors.loc.values.join(', '))}">${colors.values.map(v => `<i style="--c:${HEX[v.toLowerCase()] || '#bbb'}"></i>`).join('')}</span>` : ''}
      </a>
    </li>`;
  }).join('');

  pick('#tabs').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    $$('#tabs button').forEach(x => x.setAttribute('aria-pressed', x === b));
    $$('.card').forEach(c => c.classList.toggle('out', b.dataset.c !== 'all' && c.dataset.cat !== b.dataset.c));
  });

  document.addEventListener('click', e => {
    const f = e.target.closest('[data-fav]');
    if (f) { const on = !isWish(f.dataset.fav); toggleWish(f.dataset.fav); toast(on ? t('addedWish') : t('removedWish')); }
  });

  // ── панель корзины ──
  const scrim = pick('#scrim');
  let openEl = null, lastFocus = null;
  function openPanel(el) {
    if (openEl && openEl !== el) { openEl.classList.remove('on'); openEl.setAttribute('aria-hidden', 'true'); }
    if (!openEl) lastFocus = document.activeElement;
    openEl = el;
    scrim.hidden = false;
    requestAnimationFrame(() => { if (openEl !== el) return; scrim.classList.add('on'); el.classList.add('on'); el.setAttribute('aria-hidden', 'false'); });
    el.scrollTop = 0;
    setTimeout(() => el.querySelector('.panel__x').focus({ preventScroll: true }), 60);
  }
  function closePanel() {
    if (!openEl) return;
    openEl.classList.remove('on'); openEl.setAttribute('aria-hidden', 'true'); scrim.classList.remove('on');
    openEl = null;
    setTimeout(() => { if (!openEl) scrim.hidden = true; }, 600);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  scrim.addEventListener('click', closePanel);
  $$('[data-close]').forEach(b => b.addEventListener('click', closePanel));
  addEventListener('keydown', e => { if (e.key === 'Escape') closePanel(); });
  // страница под панелью не прокручивается
  const lock = e => { if (openEl && !e.target.closest('.panel')) e.preventDefault(); };
  addEventListener('wheel', lock, { passive: false });
  addEventListener('touchmove', lock, { passive: false });

  // ── страница товара ──
  let cur = null, groups = [], sel = [], im = [];
  const variant = () => (sel.every(Boolean) ? sel.join(' / ') : null);
  function openProduct(id) {
    const p = byId[id];
    if (!p) return;
    cur = p; im = pics(p); groups = optGroups(p);
    // цвет выбран сразу (первый в наличии), остальное — выбирает покупатель; группа из одного значения — выбрана
    sel = groups.map((g, gi) => (g.values.length === 1 ? g.values[0] : isColor(g) ? g.values[0] : null));
    pick('#pdThumbs').innerHTML = im.length > 1 ? im.map((src, k) => `<button type="button" data-img="${k}" aria-pressed="${k === 0}" aria-label="${k + 1} / ${im.length}"><img src="${esc(src)}" alt=""></button>`).join('') : '';
    showImg(0);
    pick('#pdName').textContent = tr(p, 'name');
    pick('#pdSub').textContent = sub(p);
    pick('#pdPrice').textContent = money(p.price);
    pick('#pdDesc').innerHTML = md(tr(p, 'description'));
    pick('#pdErr').textContent = '';
    pick('#pdFav').setAttribute('aria-pressed', isWish(p.id));
    renderOpts();
  }
  function showImg(k) {
    pick('#pdImg').src = im[k] || '';
    pick('#pdImg').alt = tr(cur, 'name');
    $$('#pdThumbs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.img == k));
  }
  function renderOpts() {
    const p = cur, canBuy = onSale(p) && !soldOutAll(p);
    pick('#pdOpts').innerHTML = groups.map((g, gi) => {
      const label = g.loc.label || g.label || t('size'), shown = sel[gi] ? g.loc.values[g.values.indexOf(sel[gi])] : '';
      const btn = (v, vi) => {
        const test = sel.map((s, i) => (i === gi ? v : s));
        const off = test.every(Boolean) && stockOf(p.id, test.join(' / ')) === 0;
        return isColor(g)
          ? `<button class="sw${off ? ' off' : ''}" type="button" data-g="${gi}" data-v="${esc(v)}" aria-pressed="${v === sel[gi]}" aria-label="${esc(g.loc.values[vi])}"><i style="--c:${HEX[v.toLowerCase()] || '#bbb'}"></i></button>`
          : `<button class="chip${off ? ' off' : ''}" type="button" data-g="${gi}" data-v="${esc(v)}" aria-pressed="${v === sel[gi]}">${esc(g.loc.values[vi])}</button>`;
      };
      return `<div class="opt"><p class="opt__h"><span>${esc(label)}</span><b>${esc(shown)}</b></p><div class="opt__row">${g.values.map(btn).join('')}</div></div>`;
    }).join('');
    const v = variant(), left = v === null ? null : stockOf(p.id, v);
    pick('#pdAdd').disabled = !canBuy || left === 0;
    pick('#pdAdd').textContent = canBuy && left !== 0 ? t('addToCart') : t('soldOut');
    if (left !== null && left > 0 && left <= 5) pick('#pdErr').textContent = t('left', { n: left });
  }
  pick('#pd').addEventListener('click', e => {
    const o = e.target.closest('[data-g]'), th = e.target.closest('[data-img]');
    if (o) { sel[+o.dataset.g] = o.dataset.v; pick('#pdErr').textContent = ''; renderOpts(); }
    if (th) showImg(Number(th.dataset.img));
  });
  pick('#pdFav').addEventListener('click', () => { const on = !isWish(cur.id); toggleWish(cur.id); pick('#pdFav').setAttribute('aria-pressed', on); toast(on ? t('addedWish') : t('removedWish')); });
  pick('#pdAdd').addEventListener('click', () => {
    const miss = groups.findIndex((g, i) => !sel[i]);
    if (miss > -1) { pick('#pdErr').textContent = t('pickVariant', { x: (groups[miss].loc.label || groups[miss].label).toLowerCase() }); pick('#pdErr').scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    addToCart(cur.id, variant(), 1);
    const b = pick('#cartBtn'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
    renderCart();
    openPanel(pick('#cart'));
  });

  // ── корзина ──
  function renderCart() {
    const lines = cartLines();
    pick('#cartList').innerHTML = lines.length ? lines.map(l => {
      const k = S.cart.findIndex(c => c.id === l.id && c.variant === l.variant);
      return `<li><img src="${esc(pics(l.p)[0] || '')}" alt=""><div><b>${esc(tr(l.p, 'name'))}</b><small>${esc(variantLabel(l.p, l.variant))}</small>
        <span class="qty"><button type="button" data-q="${k}" data-d="-1" aria-label="${esc(t('less'))}">−</button><span>${l.qty}</span><button type="button" data-q="${k}" data-d="1" aria-label="${esc(t('more'))}"${l.qty >= 10 ? ' disabled' : ''}>+</button></span></div>
        <div style="text-align:right"><span class="cart__price num">${esc(money(l.p.price * l.qty))}</span><br><button class="cart__rm" type="button" data-rm="${k}">${esc(t('remove'))}</button></div></li>`;
    }).join('') : `<li class="cart__empty" style="display:block">${esc(t('cartEmpty'))}</li>`;
    pick('#cartSum').textContent = money(cartTotal());
    pick('#cartFoot').hidden = !lines.length;
  }
  pick('#cartList').addEventListener('click', e => {
    const q = e.target.closest('[data-q]'), r = e.target.closest('[data-rm]');
    if (q) { const l = S.cart[q.dataset.q]; l.qty = Math.max(1, Math.min(10, l.qty + Number(q.dataset.d))); }
    if (r) S.cart.splice(Number(r.dataset.rm), 1);
    if (q || r) { saveCart(); renderCart(); }
  });
  pick('#cartBtn').addEventListener('click', e => { e.preventDefault(); renderCart(); openPanel(pick('#cart')); });
  pick('#checkout').addEventListener('click', () => { location.href = flowUrl('checkout'); });

  // строки под описанием: доставка, оплата, вопросы
  const ms = C().merchSettings || {}, dl = (C().delivery || []).filter(d => d && !d.hidden);
  pick('#pdInfo').innerHTML = [
    [t('perkDel'), dl.length ? dl.map(d => tr(d, 'name')).join(' · ') : t('shopInfoDel')],
    [t('perkPay'), `<a class="link" href="${flowUrl('p/payment')}">${esc(t('perkPayT'))}</a>`, true],
    ms.whatsapp && [t('perkHelp'), `<a class="link" href="https://wa.me/${esc(ms.whatsapp.replace(/\D/g, ''))}" target="_blank" rel="noopener">WhatsApp</a>`, true],
  ].filter(Boolean).map(([k, v, raw]) => `<li><span>${esc(k)}</span><span>${raw ? v : esc(v)}</span></li>`).join('');

  // ── адрес страницы: #<id товара> — страница товара, #cart — корзина, иначе каталог ──
  // «Назад» в браузере возвращает в каталог на то же место.
  const catalog = pick('#catalog'), page = pick('#pd'), listTitle = () => `${t('shop')} — Sadraddin`;
  let listY = 0, fromList = false;
  const onScroll = () => document.body.classList.toggle('scrolled', !page.hidden || scrollY > 40); // после баннера (и на странице товара) шапка — белая полоса
  const jump = y => scrollTo({ top: y, behavior: 'instant' });
  function route(initial) {
    const h = decodeURIComponent(location.hash.slice(1));
    closePanel();
    if (byId[h]) {
      if (page.hidden && !initial) { listY = scrollY; fromList = true; }
      openProduct(h);
      catalog.hidden = true; page.hidden = false;
      document.title = `${tr(byId[h], 'name')} — Sadraddin`;
      jump(0);
      if (!initial) pick('#pdName').focus({ preventScroll: true });
    } else if (!page.hidden) {
      page.hidden = true; catalog.hidden = false;
      document.title = listTitle();
      jump(listY);
    }
    if (h === 'cart') { renderCart(); openPanel(pick('#cart')); }
    onScroll();
  }
  pick('#pdBack').addEventListener('click', e => {
    e.preventDefault();
    if (fromList) { history.back(); return; }
    history.pushState(null, '', 'shop.html'); // пришли по прямой ссылке
    route();
  });
  history.scrollRestoration = 'manual';
  addEventListener('hashchange', () => route());
  addEventListener('popstate', () => route());
  addEventListener('scroll', onScroll, { passive: true });
  paintCounts();
  route(true);
});
