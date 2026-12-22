// SADRADDIN · сайт (дизайн d7: белый, ч/б кадры, Montserrat). Общая часть всех страниц: помощники, словарь I18N,
// запросы к серверу, контент, фанат, избранное, корзина, подвал. Подключается первым; объявления ниже видны
// скриптам страниц (home.js, songs.js, shop.js, account.js, flow.js) — те завёрнуты в свои функции.
// Логика запросов перенесена из прежнего фронта (app.js, дизайн d5) без изменений.
'use strict';
  // ---------- помощники ----------
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function safeUrl(u) {
    const s = String(u || '').trim();
    // http(s), mailto, tel и адреса без схемы (#…, /…, img/…); javascript:, data: и прочие схемы — нельзя
    if (/^(https?:|mailto:|tel:)/i.test(s)) return s;
    return s && !/^[a-z][a-z0-9+.-]*:/i.test(s.replace(/[\s\u0000-\u001f]/g, '')) ? s : '#';
  }
  const isExt = u => /^https?:/i.test(String(u || '').trim());
  const href = u => (isExt(u) ? `href="${esc(safeUrl(u))}" target="_blank" rel="noopener"` : `href="${esc(safeUrl(u))}"`);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isPhone = () => matchMedia('(max-width: 760px)').matches;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* приватный режим */ } },
  };
  const ss = {
    get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* */ } },
  };
  const svg = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/></svg>',
    ch: '<svg class="am__ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  };
  // ---------- языки ----------
  const LANGS = ['ru', 'kz', 'en'];
  const LOCALE = { ru: 'ru-RU', kz: 'kk-KZ', en: 'en-GB' };
  const HTML_LANG = { ru: 'ru', kz: 'kk', en: 'en' };
  const ruPlural = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c);

  // Строки интерфейса. Ключи во всех трёх языках одинаковые. {n}, {x} — подстановки.
  const I18N = {
    ru: {
      skip: 'К содержанию', music: 'Песни', shop: 'Магазин', account: 'Кабинет', cart: 'Корзина', close: 'Закрыть',
      loading: 'Загрузка…', err: 'Не получилось — попробуйте ещё раз', notFound: 'Страница не найдена', toHome: 'На главную',
      newSong: 'Новая песня', newSingle: 'Новый сингл', watchClip: 'Смотреть клип', watch: 'Смотреть', listen: 'Слушать',
      nearest: 'Ближайший концерт', buyTicket: 'Купить билет', heroTickets: 'Билеты ›', clips: 'Клипы', prevClip: 'Предыдущий клип', nextClip: 'Следующий клип',
      photos: 'Фото', yandex: 'Яндекс Музыка', lang: 'Язык', cover: 'Обложка',
      album: 'Альбом', tracksN: n => `${n} ${ruPlural(n, 'трек', 'трека', 'треков')}`, allSongs: 'Все песни', releaseType: 'Тип релиза',
      f_all: 'Все', f_single: 'Синглы', f_feat: 'Совместные', f_live: 'Live', type_single: 'Сингл', type_feat: 'Совместный', type_live: 'Live', type_album: 'Альбом',
      merchTitle: 'Официальный мерч', cats: 'Категории', c_all: 'Все', c_wear: 'Одежда', c_acc: 'Аксессуары', c_print: 'Постеры и карточки',
      toWish: 'В избранное', soldOut: 'Нет в наличии', dropAt: 'Скоро · {x}', goods: 'Товары',
      perkDel: 'Доставка', perkDelT: 'по всему Казахстану', perkPay: 'Оплата и возврат', perkPayT: 'условия', perkHelp: 'Вопросы', perkHelpT: 'WhatsApp',
      qty: 'Количество', addToCart: 'В корзину', added: 'Добавлено в корзину', pickVariant: 'Выберите: {x}', left: 'Осталось {n} шт.', more: 'Больше', less: 'Меньше',
      cartEmpty: 'Корзина пуста', toShop: 'В магазин', checkout: 'Оформить заказ', total: 'Итого', remove: 'Убрать',
      coTitle: 'Оформление заказа', contacts: 'Контакты', name: 'Имя', phone: 'Телефон', email: 'Почта', delivery: 'Доставка', city: 'Город', address: 'Адрес',
      comment: 'Комментарий', consent: 'Согласен на обработку персональных данных и с', policy: 'политикой', news: 'Сообщать о концертах, релизах и дропах мерча',
      toPay: 'К оплате', placeOrder: 'Оформить заказ', waOrder: 'Написать в WhatsApp', free: 'бесплатно', waHello: 'Здравствуйте! Хочу заказать:',
      orderN: 'Заказ № {x}', st_pending: 'Ждёт оплаты', st_new: 'Принят', st_paid: 'Оплачен', st_packed: 'Собран', st_shipped: 'Отправлен', st_delivered: 'Получен', st_canceled: 'Отменён',
      track: 'Трек-номер', payUntil: 'Заказ ждёт оплаты до {x}', orderNew: 'Спасибо! Менеджер свяжется с вами, чтобы подтвердить заказ и оплату.', orderKeep: 'Сохраните ссылку на эту страницу — по ней виден статус заказа.',
      signIn: 'Вход', getCode: 'Получить код', authHint: 'Без пароля — пришлём код на почту.', codeSent: 'Мы отправили 6 цифр на', codeLbl: 'Код из письма', sixDigits: '6 цифр',
      confirm: 'Подтвердить', again: 'Отправить ещё раз', otherEmail: 'Другая почта', newAcc: 'Похоже, вы у нас впервые: отметьте согласие, чтобы создать аккаунт.',
      newsH: 'Новости', allNews: 'Все новости', more: 'Подробнее', subscribe: 'Подписаться', subOk: 'Готово! Вы в списке рассылки', subNote: 'Подписываясь, вы соглашаетесь получать письма. Отписаться можно в любой момент.', voteBtn: 'Голосовать', voteOk: 'Голос учтён — спасибо!', voteDone: 'Вы уже голосовали, спасибо!',
      holdCanceled: 'Бронь отменена, места вернулись в продажу', delAcc: 'Удалить аккаунт', delAccQ: 'Профиль и избранное удалятся без возможности восстановления. Купленные билеты и заказы останутся действительными, но пропадут из кабинета.', delAccYes: 'Да, удалить', delAccOk: 'Аккаунт удалён', cancel: 'Отмена', cancelHold: 'Отменить бронь', holdOpenTxt: 'У вас есть неоплаченная бронь на этот концерт.', holdOpen: 'Оплатить или отменить', cancelHoldQ: 'Точно отменить? Места вернутся в продажу.', cancelHoldYes: 'Да, отменить', doors: 'Открытие дверей', ageL: 'Возраст', payOrder: 'Оплатить',
      myTickets: 'Мои билеты', myOrders: 'Заказы мерча', wish: 'Избранное', profile: 'Профиль', logout: 'Выйти из аккаунта', accMenu: 'Меню кабинета', past: 'Прошедшие',
      ticketsBtn: 'Билеты', ticketBtn: 'Билет', noTickets: 'Билетов пока нет', noTicketsP: 'Купленные билеты появятся здесь с QR-кодом.', noOrders: 'Заказов пока нет', noOrdersP: 'Здесь будет история заказов мерча.',
      wishEmpty: 'Пока ничего не отмечено', wishEmptyP: 'Нажимайте на сердечко у вещей в магазине — они соберутся здесь.',
      save: 'Сохранить', saved: 'Сохранено', age: 'Возраст', langMail: 'Язык писем', friend: 'друг', emailRO: 'Почту сменить нельзя — это ваш вход.',
      ticketNofM: 'Билет {i} из {n}', zone: 'Зона', venue: 'Площадка', start: 'Начало', ticketHint: 'Яркость экрана на максимум · каждый билет проходит один раз',
      prevT: 'Предыдущий билет', nextT: 'Следующий билет', tk_valid: 'Действителен', tk_used: 'Прошёл', tk_void: 'Аннулирован', usedAt: 'Вход {x}',
      to_pending: 'Ждёт оплаты', to_paid: 'Оплачен', to_refunded: 'Возврат', to_conflict: 'Проверяем оплату', to_canceled: 'Отменён', to_expired: 'Бронь истекла',
      concertK: 'Концерт', date: 'Дата', tickets: 'Билеты', from: 'от {x}', perBuyer: 'В одни руки', upTo: n => `до ${n} ${ruPlural(n, 'билета', 'билетов', 'билетов')}`,
      about: 'О концерте', aboutTxt: 'Билет придёт на почту с QR-кодом и появится в кабинете. На входе его отсканируют с экрана телефона.',
      ph_soon: 'Продажа откроется {x}', ph_soldout: 'Билеты распроданы', ph_paused: 'Продажа на паузе', ph_closed: 'Продажа закончилась', partner: 'Билеты продаются на сайте партнёра',
      freeSeats: 'Свободных мест', pickHint: 'Нажмите на зону на схеме или в списке', stage: 'Сцена', notChosen: 'Не выбрана', next: 'Далее', prices: 'Цены', zones: 'Зоны',
      fewLeft: 'осталось {n}', zoneSold: 'Распродано', nTickets: n => `${n} ${ruPlural(n, 'билет', 'билета', 'билетов')}`,
      coTickets: 'Подтверждение заказа', holdInfo: 'После «К оплате» билеты держатся за вами {n} мин', getTickets: 'Получение билетов',
      ticketsHint: 'Билеты с QR-кодом придут на эту почту и появятся в кабинете в разделе «Мои билеты».', orderCost: 'Стоимость заказа', payTotal: 'Итого к оплате', change: 'Изменить выбор',
      payIn: 'Оплатите заказ в течение', pay: 'Оплатить', holdGone: 'Бронь истекла — выберите билеты заново', yourTickets: 'Ваши билеты', toTickets: 'Выбрать билеты',
      conflictTxt: 'Оплата пришла, когда бронь уже закончилась и места заняли. Мы вернём деньги — менеджер свяжется с вами.', refundedTxt: 'По заказу оформлен возврат, билеты аннулированы.',
      pendingTxt: 'Ждём подтверждения оплаты. Страница обновится сама.', mailSent: 'Копия билетов отправлена на почту.',
      qTitle: 'Очередь за билетами', q_soon: 'Комната ожидания откроется {x}', q_lobby: 'Вы в комнате ожидания',
      q_lobbyP: 'В {x} места в очереди разыграем случайно между всеми, кто здесь. Не закрывайте страницу.', q_inLobby: 'В комнате: {n}',
      q_ahead: 'Перед вами', q_eta: 'Примерно {n} мин', q_wait: 'Не закрывайте страницу — она обновляется сама.', q_admitted: 'Ваша очередь!', q_admittedP: 'Выберите билеты до {x}',
      q_paused: 'Очередь на паузе. Ваше место сохранено.', q_soldout: 'Билеты распроданы', q_expired: 'Время на покупку вышло', q_rejoin: 'Встать в очередь снова', q_join: 'Встать в очередь',
      fe: { seat_taken: 'Эти места уже заняли — выберите другие', seats: 'Выберите места на схеме', email: 'Проверьте e-mail', consent: 'Отметьте согласие на обработку данных', code_wrong: 'Неверный код', code_expired: 'Код устарел — запросите новый', too_many: 'Слишком много попыток. Попробуйте через 15 минут', phone: 'Проверьте номер телефона', age: 'Возраст — числом от 10 до 99', auth: 'Войдите ещё раз', name: 'Укажите имя', address: 'Укажите город и адрес доставки', empty: 'Корзина пуста', not_found: 'Товар больше не продаётся — уберите его из корзины', variant: 'Выберите вариант товара заново', unavailable: 'Товар сейчас не продаётся', out_of_stock: 'Столько штук не осталось — уменьшите количество', payment: 'Оплата временно недоступна, попробуйте позже', sold_out: 'В этой зоне не осталось столько мест', limit: 'Превышен лимит билетов в одни руки', qty: 'Проверьте количество билетов', zone: 'Выберите зону', sale_soon: 'Продажа ещё не открылась', sale_paused: 'Продажа на паузе', sale_closed: 'Продажа закончилась', sale_soldout: 'Билеты распроданы', sale_off: 'Билеты на этот концерт здесь не продаются', queue: 'Сначала нужно пройти очередь' },
    },
    kz: {
      skip: 'Мазмұнға өту', music: 'Әндер', shop: 'Дүкен', account: 'Кабинет', cart: 'Себет', close: 'Жабу',
      loading: 'Жүктелуде…', err: 'Болмады — қайталап көріңіз', notFound: 'Бет табылмады', toHome: 'Басты бетке',
      newSong: 'Жаңа ән', newSingle: 'Жаңа сингл', watchClip: 'Клипті көру', watch: 'Көру', listen: 'Тыңдау',
      nearest: 'Жақын концерт', buyTicket: 'Билет сатып алу', heroTickets: 'Билеттер ›', clips: 'Клиптер', prevClip: 'Алдыңғы клип', nextClip: 'Келесі клип',
      photos: 'Фото', yandex: 'Яндекс Музыка', lang: 'Тіл', cover: 'Мұқаба',
      album: 'Альбом', tracksN: n => `${n} трек`, allSongs: 'Барлық әндер', releaseType: 'Релиз түрі',
      f_all: 'Барлығы', f_single: 'Синглдар', f_feat: 'Бірлескен', f_live: 'Live', type_single: 'Сингл', type_feat: 'Бірлескен', type_live: 'Live', type_album: 'Альбом',
      merchTitle: 'Ресми мерч', cats: 'Санаттар', c_all: 'Барлығы', c_wear: 'Киім', c_acc: 'Аксессуарлар', c_print: 'Постерлер мен карточкалар',
      toWish: 'Таңдаулыға', soldOut: 'Қоймада жоқ', dropAt: 'Жақында · {x}', goods: 'Тауарлар',
      perkDel: 'Жеткізу', perkDelT: 'бүкіл Қазақстан бойынша', perkPay: 'Төлем және қайтару', perkPayT: 'шарттар', perkHelp: 'Сұрақтар', perkHelpT: 'WhatsApp',
      qty: 'Саны', addToCart: 'Себетке', added: 'Себетке қосылды', pickVariant: 'Таңдаңыз: {x}', left: '{n} дана қалды', more: 'Көбірек', less: 'Азырақ',
      cartEmpty: 'Себет бос', toShop: 'Дүкенге', checkout: 'Тапсырыс беру', total: 'Барлығы', remove: 'Алып тастау',
      coTitle: 'Тапсырысты рәсімдеу', contacts: 'Байланыс', name: 'Аты', phone: 'Телефон', email: 'Пошта', delivery: 'Жеткізу', city: 'Қала', address: 'Мекенжай',
      comment: 'Түсініктеме', consent: 'Дербес деректерді өңдеуге келісемін және келісемін:', policy: 'саясат', news: 'Концерттер, релиздер мен мерч дроптары туралы хабарлау',
      toPay: 'Төлеуге', placeOrder: 'Тапсырыс беру', waOrder: 'WhatsApp-қа жазу', free: 'тегін', waHello: 'Сәлеметсіз бе! Тапсырыс бергім келеді:',
      orderN: 'Тапсырыс № {x}', st_pending: 'Төлем күтілуде', st_new: 'Қабылданды', st_paid: 'Төленді', st_packed: 'Жиналды', st_shipped: 'Жіберілді', st_delivered: 'Алынды', st_canceled: 'Бас тартылды',
      track: 'Трек-нөмір', payUntil: 'Тапсырыс {x} дейін төлемді күтеді', orderNew: 'Рақмет! Тапсырыс пен төлемді растау үшін менеджер сізбен хабарласады.', orderKeep: 'Осы беттің сілтемесін сақтаңыз — тапсырыс күйі осында көрінеді.',
      signIn: 'Кіру', getCode: 'Код алу', authHint: 'Құпиясөзсіз — поштаға код жібереміз.', codeSent: '6 цифрды мына поштаға жібердік:', codeLbl: 'Хаттағы код', sixDigits: '6 цифр',
      confirm: 'Растау', again: 'Қайта жіберу', otherEmail: 'Басқа пошта', newAcc: 'Сіз бізде алғаш рет сияқтысыз: аккаунт ашу үшін келісімді белгілеңіз.',
      newsH: 'Жаңалықтар', allNews: 'Барлық жаңалықтар', more: 'Толығырақ', subscribe: 'Жазылу', subOk: 'Дайын! Сіз жазылым тізіміндесіз', subNote: 'Жазылу арқылы хат алуға келісесіз. Кез келген уақытта бас тартуға болады.', voteBtn: 'Дауыс беру', voteOk: 'Дауысыңыз есептелді — рақмет!', voteDone: 'Сіз дауыс бердіңіз, рақмет!',
      holdCanceled: 'Бронь тоқтатылды, орындар қайта сатылымда', delAcc: 'Аккаунтты жою', delAccQ: 'Профиль мен таңдаулылар біржола жойылады. Сатып алынған билеттер мен тапсырыстар жарамды күйінде қалады, бірақ кабинеттен жоғалады.', delAccYes: 'Иә, жою', delAccOk: 'Аккаунт жойылды', cancel: 'Бас тарту', cancelHold: 'Броньды тоқтату', holdOpenTxt: 'Сізде осы концертке төленбеген бронь бар.', holdOpen: 'Төлеу немесе тоқтату', cancelHoldQ: 'Шынымен тоқтатасыз ба? Орындар қайта сатылымға шығады.', cancelHoldYes: 'Иә, тоқтату', doors: 'Есіктің ашылуы', ageL: 'Жас шегі', payOrder: 'Төлеу',
      myTickets: 'Менің билеттерім', myOrders: 'Мерч тапсырыстары', wish: 'Таңдаулы', profile: 'Профиль', logout: 'Аккаунттан шығу', accMenu: 'Кабинет мәзірі', past: 'Өткендер',
      ticketsBtn: 'Билеттер', ticketBtn: 'Билет', noTickets: 'Әзірге билет жоқ', noTicketsP: 'Сатып алған билеттер осында QR-кодпен шығады.', noOrders: 'Әзірге тапсырыс жоқ', noOrdersP: 'Мұнда мерч тапсырыстарының тарихы болады.',
      wishEmpty: 'Әзірге ештеңе белгіленбеген', wishEmptyP: 'Дүкендегі заттардың жүрекшесін басыңыз — олар осында жиналады.',
      save: 'Сақтау', saved: 'Сақталды', age: 'Жасы', langMail: 'Хат тілі', friend: 'дос', emailRO: 'Поштаны өзгертуге болмайды — бұл сіздің кіруіңіз.',
      ticketNofM: 'Билет {i} / {n}', zone: 'Аймақ', venue: 'Алаң', start: 'Басталуы', ticketHint: 'Экран жарықтығын барынша көтеріңіз · әр билет бір рет өтеді',
      prevT: 'Алдыңғы билет', nextT: 'Келесі билет', tk_valid: 'Жарамды', tk_used: 'Өтті', tk_void: 'Жойылған', usedAt: 'Кіру {x}',
      to_pending: 'Төлем күтілуде', to_paid: 'Төленді', to_refunded: 'Қайтарылды', to_conflict: 'Төлемді тексеріп жатырмыз', to_canceled: 'Бас тартылды', to_expired: 'Бронь мерзімі өтті',
      concertK: 'Концерт', date: 'Күні', tickets: 'Билеттер', from: '{x} бастап', perBuyer: 'Бір адамға', upTo: n => `${n} билетке дейін`,
      about: 'Концерт туралы', aboutTxt: 'Билет поштаға QR-кодпен келеді және кабинетте шығады. Кіре берісте оны телефон экранынан сканерлейді.',
      ph_soon: 'Сатылым {x} ашылады', ph_soldout: 'Билеттер сатылып кетті', ph_paused: 'Сатылым тоқтатылды', ph_closed: 'Сатылым аяқталды', partner: 'Билеттер серіктес сайтында сатылады',
      freeSeats: 'Бос орындар', pickHint: 'Сызбадағы немесе тізімдегі аймақты басыңыз', stage: 'Сахна', notChosen: 'Таңдалмаған', next: 'Әрі қарай', prices: 'Бағалар', zones: 'Аймақтар',
      fewLeft: '{n} қалды', zoneSold: 'Сатылып кетті', nTickets: n => `${n} билет`,
      coTickets: 'Тапсырысты растау', holdInfo: '«Төлеуге» басқаннан кейін билеттер {n} минут сізге сақталады', getTickets: 'Билеттерді алу',
      ticketsHint: 'QR-коды бар билеттер осы поштаға келеді және кабинеттегі «Менің билеттерім» бөлімінде шығады.', orderCost: 'Тапсырыс құны', payTotal: 'Төлеуге барлығы', change: 'Таңдауды өзгерту',
      payIn: 'Тапсырысты төлеңіз:', pay: 'Төлеу', holdGone: 'Бронь мерзімі өтті — билеттерді қайта таңдаңыз', yourTickets: 'Сіздің билеттеріңіз', toTickets: 'Билет таңдау',
      conflictTxt: 'Төлем бронь аяқталғаннан кейін келді, орындар бос емес. Ақшаны қайтарамыз — менеджер хабарласады.', refundedTxt: 'Тапсырыс бойынша қайтару рәсімделді, билеттер жойылды.',
      pendingTxt: 'Төлемнің расталуын күтеміз. Бет өзі жаңарады.', mailSent: 'Билеттердің көшірмесі поштаға жіберілді.',
      qTitle: 'Билет кезегі', q_soon: 'Күту бөлмесі {x} ашылады', q_lobby: 'Сіз күту бөлмесіндесіз',
      q_lobbyP: '{x} кезектегі орындар осындағылардың арасында кездейсоқ ойнатылады. Бетті жаппаңыз.', q_inLobby: 'Бөлмеде: {n}',
      q_ahead: 'Алдыңызда', q_eta: 'Шамамен {n} мин', q_wait: 'Бетті жаппаңыз — ол өзі жаңарады.', q_admitted: 'Сіздің кезегіңіз!', q_admittedP: 'Билеттерді {x} дейін таңдаңыз',
      q_paused: 'Кезек тоқтатылды. Орныңыз сақталған.', q_soldout: 'Билеттер сатылып кетті', q_expired: 'Сатып алу уақыты бітті', q_rejoin: 'Кезекке қайта тұру', q_join: 'Кезекке тұру',
      fe: { seat_taken: 'Бұл орындарды біреу алып қойды — басқасын таңдаңыз', seats: 'Сызбадан орын таңдаңыз', email: 'E-mail-ді тексеріңіз', consent: 'Деректерді өңдеуге келісімді белгілеңіз', code_wrong: 'Код қате', code_expired: 'Кодтың мерзімі өтті — жаңасын сұраңыз', too_many: 'Әрекет тым көп. 15 минуттан кейін қайталаңыз', phone: 'Телефон нөмірін тексеріңіз', age: 'Жасы — 10-нан 99-ға дейінгі сан', auth: 'Қайта кіріңіз', name: 'Атыңызды жазыңыз', address: 'Қала мен жеткізу мекенжайын жазыңыз', empty: 'Себет бос', not_found: 'Тауар енді сатылмайды — оны себеттен алып тастаңыз', variant: 'Тауар нұсқасын қайта таңдаңыз', unavailable: 'Тауар қазір сатылмайды', out_of_stock: 'Мұнша дана қалмады — санын азайтыңыз', payment: 'Төлем уақытша қолжетімсіз, кейінірек қайталаңыз', sold_out: 'Бұл аймақта мұнша орын қалмады', limit: 'Бір адамға билет лимитінен асып кетті', qty: 'Билет санын тексеріңіз', zone: 'Аймақты таңдаңыз', sale_soon: 'Сатылым әлі ашылған жоқ', sale_paused: 'Сатылым тоқтатылды', sale_closed: 'Сатылым аяқталды', sale_soldout: 'Билеттер сатылып кетті', sale_off: 'Бұл концертке билеттер мұнда сатылмайды', queue: 'Алдымен кезектен өту керек' },
    },
    en: {
      skip: 'Skip to content', music: 'Music', shop: 'Shop', account: 'Account', cart: 'Cart', close: 'Close',
      loading: 'Loading…', err: 'Something went wrong — please try again', notFound: 'Page not found', toHome: 'Home',
      newSong: 'New song', newSingle: 'New single', watchClip: 'Watch the video', watch: 'Watch', listen: 'Listen',
      nearest: 'Next show', buyTicket: 'Buy tickets', heroTickets: 'Tickets ›', clips: 'Videos', prevClip: 'Previous video', nextClip: 'Next video',
      photos: 'Photos', yandex: 'Yandex Music', lang: 'Language', cover: 'Cover',
      album: 'Album', tracksN: n => `${n} ${n === 1 ? 'track' : 'tracks'}`, allSongs: 'All songs', releaseType: 'Release type',
      f_all: 'All', f_single: 'Singles', f_feat: 'Collabs', f_live: 'Live', type_single: 'Single', type_feat: 'Collab', type_live: 'Live', type_album: 'Album',
      merchTitle: 'Official merch', cats: 'Categories', c_all: 'All', c_wear: 'Clothing', c_acc: 'Accessories', c_print: 'Posters & cards',
      toWish: 'Add to wishlist', soldOut: 'Sold out', dropAt: 'Coming · {x}', goods: 'Items',
      perkDel: 'Delivery', perkDelT: 'across Kazakhstan', perkPay: 'Payment & returns', perkPayT: 'terms', perkHelp: 'Questions', perkHelpT: 'WhatsApp',
      qty: 'Quantity', addToCart: 'Add to cart', added: 'Added to cart', pickVariant: 'Choose: {x}', left: 'Only {n} left', more: 'More', less: 'Less',
      cartEmpty: 'Your cart is empty', toShop: 'Go to shop', checkout: 'Checkout', total: 'Total', remove: 'Remove',
      coTitle: 'Checkout', contacts: 'Contacts', name: 'Name', phone: 'Phone', email: 'Email', delivery: 'Delivery', city: 'City', address: 'Address',
      comment: 'Comment', consent: 'I agree to the processing of my personal data and the', policy: 'privacy policy', news: 'Tell me about shows, releases and merch drops',
      toPay: 'Pay', placeOrder: 'Place order', waOrder: 'Message on WhatsApp', free: 'free', waHello: 'Hello! I would like to order:',
      orderN: 'Order № {x}', st_pending: 'Awaiting payment', st_new: 'Received', st_paid: 'Paid', st_packed: 'Packed', st_shipped: 'Shipped', st_delivered: 'Delivered', st_canceled: 'Cancelled',
      track: 'Tracking number', payUntil: 'Awaiting payment until {x}', orderNew: 'Thank you! A manager will contact you to confirm the order and payment.', orderKeep: 'Save the link to this page — it shows your order status.',
      signIn: 'Sign in', getCode: 'Get a code', authHint: 'No password — we will email you a code.', codeSent: 'We sent 6 digits to', codeLbl: 'Code from the email', sixDigits: '6 digits',
      confirm: 'Confirm', again: 'Send again', otherEmail: 'Different email', newAcc: 'Looks like you are new here: tick the consent box to create an account.',
      newsH: 'News', allNews: 'All news', more: 'More', subscribe: 'Subscribe', subOk: "Done! You're on the list", subNote: 'By subscribing you agree to receive emails. You can unsubscribe at any time.', voteBtn: 'Vote', voteOk: 'Vote counted — thank you!', voteDone: 'You have already voted, thank you!',
      holdCanceled: 'Reservation cancelled, the seats are back on sale', delAcc: 'Delete account', delAccQ: 'Your profile and wishlist will be deleted for good. Tickets and orders you bought stay valid but disappear from your account.', delAccYes: 'Yes, delete', delAccOk: 'Account deleted', cancel: 'Keep', cancelHold: 'Cancel reservation', holdOpenTxt: 'You have an unpaid reservation for this concert.', holdOpen: 'Pay or cancel', cancelHoldQ: 'Cancel for sure? The seats go back on sale.', cancelHoldYes: 'Yes, cancel', doors: 'Doors open', ageL: 'Age limit', payOrder: 'Pay',
      myTickets: 'My tickets', myOrders: 'Merch orders', wish: 'Wishlist', profile: 'Profile', logout: 'Sign out', accMenu: 'Account menu', past: 'Past',
      ticketsBtn: 'Tickets', ticketBtn: 'Ticket', noTickets: 'No tickets yet', noTicketsP: 'Tickets you buy will appear here with a QR code.', noOrders: 'No orders yet', noOrdersP: 'Your merch orders will appear here.',
      wishEmpty: 'Nothing saved yet', wishEmptyP: 'Tap the heart on items in the shop — they will gather here.',
      save: 'Save', saved: 'Saved', age: 'Age', langMail: 'Email language', friend: 'friend', emailRO: 'The email cannot be changed — it is how you sign in.',
      ticketNofM: 'Ticket {i} of {n}', zone: 'Zone', venue: 'Venue', start: 'Starts', ticketHint: 'Turn screen brightness up · each ticket scans once',
      prevT: 'Previous ticket', nextT: 'Next ticket', tk_valid: 'Valid', tk_used: 'Used', tk_void: 'Void', usedAt: 'Entered {x}',
      to_pending: 'Awaiting payment', to_paid: 'Paid', to_refunded: 'Refunded', to_conflict: 'Checking payment', to_canceled: 'Cancelled', to_expired: 'Hold expired',
      concertK: 'Concert', date: 'Date', tickets: 'Tickets', from: 'from {x}', perBuyer: 'Per person', upTo: n => `up to ${n} tickets`,
      about: 'About the show', aboutTxt: 'Your ticket arrives by email with a QR code and appears in your account. It is scanned from your phone screen at the entrance.',
      ph_soon: 'Sales open {x}', ph_soldout: 'Sold out', ph_paused: 'Sales are paused', ph_closed: 'Sales have ended', partner: 'Tickets are sold on a partner site',
      freeSeats: 'Available', pickHint: 'Tap a zone on the map or in the list', stage: 'Stage', notChosen: 'Not chosen', next: 'Next', prices: 'Prices', zones: 'Zones',
      fewLeft: '{n} left', zoneSold: 'Sold out', nTickets: n => `${n} ${n === 1 ? 'ticket' : 'tickets'}`,
      coTickets: 'Confirm your order', holdInfo: 'After you press “Pay”, tickets are held for you for {n} min', getTickets: 'Ticket delivery',
      ticketsHint: 'Tickets with a QR code will be sent to this email and appear in “My tickets” in your account.', orderCost: 'Order cost', payTotal: 'Total to pay', change: 'Change selection',
      payIn: 'Pay for your order within', pay: 'Pay', holdGone: 'The hold has expired — choose tickets again', yourTickets: 'Your tickets', toTickets: 'Choose tickets',
      conflictTxt: 'The payment arrived after the hold ended and the seats were taken. We will refund you — a manager will be in touch.', refundedTxt: 'This order was refunded and the tickets are void.',
      pendingTxt: 'Waiting for payment confirmation. This page updates itself.', mailSent: 'A copy of the tickets was sent by email.',
      qTitle: 'Ticket queue', q_soon: 'The waiting room opens {x}', q_lobby: 'You are in the waiting room',
      q_lobbyP: 'At {x} queue places are drawn at random among everyone here. Keep this page open.', q_inLobby: 'In the room: {n}',
      q_ahead: 'Ahead of you', q_eta: 'About {n} min', q_wait: 'Keep this page open — it updates itself.', q_admitted: 'It’s your turn!', q_admittedP: 'Choose tickets before {x}',
      q_paused: 'The queue is paused. Your place is saved.', q_soldout: 'Sold out', q_expired: 'Your time to buy ran out', q_rejoin: 'Join the queue again', q_join: 'Join the queue',
      fe: { seat_taken: 'Those seats were just taken — please pick others', seats: 'Pick your seats on the map', email: 'Check your email address', consent: 'Please tick the consent box', code_wrong: 'Wrong code', code_expired: 'The code has expired — request a new one', too_many: 'Too many attempts. Try again in 15 minutes', phone: 'Check the phone number', age: 'Age must be a number from 10 to 99', auth: 'Please sign in again', name: 'Enter your name', address: 'Enter your city and delivery address', empty: 'Your cart is empty', not_found: 'This item is no longer sold — remove it from the cart', variant: 'Please choose the item option again', unavailable: 'This item is not on sale right now', out_of_stock: 'Not enough left — reduce the quantity', payment: 'Payment is temporarily unavailable, try again later', sold_out: 'Not enough seats left in this zone', limit: 'Ticket limit per person exceeded', qty: 'Check the number of tickets', zone: 'Choose a zone', sale_soon: 'Sales have not opened yet', sale_paused: 'Sales are paused', sale_closed: 'Sales have ended', sale_soldout: 'Sold out', sale_off: 'Tickets for this show are not sold here', queue: 'Please go through the queue first' },
    },
  };

  // Строки страниц d7 (ключи во всех трёх языках одинаковые)
  Object.assign(I18N.ru, {
    concerts: 'Концерты', concert: 'Концерт', partners: 'Партнёры', becomePartner: 'Стать партнёром', socials: 'Соцсети', toTopAria: 'Sadraddin — на главную',
    sections: 'Разделы', accNav: 'Аккаунт', footNav: 'Подвал', scrollDown: 'Листать вниз', doorsAt: 'вход с {x}', albumX: 'Альбом {x}',
    joinH: 'Регистрация', joinP: 'Билеты раньше всех, новые песни и дропы мерча — письмом на почту. Вход в кабинет по коду, без пароля.',
    register: 'Зарегистрироваться', joined: 'Готово! Вы в списке фанатов', toAccount: 'В кабинет', newsShort: 'Получать рассылку о концертах и релизах',
    shopKicker: 'Официальный мерч', shopLead: 'Худи, футболки, шоппер, постеры, стикеры и фотокарточки. Доставка по Казахстану.', seeAll: 'Смотреть всё', allMerch: 'Весь мерч',
    c_clothes: 'Одежда', c_accessories: 'Аксессуары', c_posters: 'Постеры', color: 'Цвет', size: 'Размер', deliveryAtCo: 'Доставка считается при оформлении',
    shopInfoDel: 'По Казахстану', shopInfoPay: 'Условия оплаты и возврата', newTag: 'Новинка',
    addedWish: 'Добавлено в избранное', removedWish: 'Убрано из избранного', back: 'Назад',
    navHome: 'Главная', recHintTouch: '⟷ Листайте пластинку', afisha: 'Афиша', newAlbum: 'Новый альбом', zoomIn: 'Приблизить', zoomOut: 'Отдалить', zoomAll: 'Весь зал', seat: 'Место', remove: 'убрать', plusOne: 'Больше', seatFree: 'Свободно', seatMine: 'Ваше', seatTaken: 'Занято', seatsAria: 'Места в зоне', rowSeat: 'Ряд {r}, место {s}', rowSeats: 'ряд {r}: {s}', payWay: 'Оплата', payWays: 'Оплатите на защищённой странице платёжной системы — Kaspi QR или картой.', docHome: 'SADRADDIN — официальный сайт', recAria: 'Новые песни', onDisc: 'Песни на пластинке', recHint: '⟷ Крутите колесом или тащите пластинку', listenOn: 'Слушать на', clip: 'клип', allPlatforms: 'Все площадки',
    releasesN: n => `${n} ${ruPlural(n, 'релиз', 'релиза', 'релизов')}`, featShort: 'Фит', sideA: 'Сторона A',
    fanCab: 'Кабинет фаната', loginLead: 'Без пароля: пришлём код на почту. Здесь будут ваши билеты с QR-кодом, заказы мерча и избранное.',
    codeTo: 'Код отправлен на', changeMail: 'Изменить', signInBtn: 'Войти', codeSix: 'Код — 6 цифр из письма', signedIn: 'Вы вошли',
    namePh: 'Как к вам обращаться', newsSw: 'Новости и анонсы концертов', newsSwP: 'Письмо раз в пару недель, отписаться — одной кнопкой',
    pcs: 'шт.', openTickets: 'Открыть билеты', dlTicket: 'Скачать билет', dlTickets: 'Скачать билеты (PDF)', pdfWait: 'Готовим файл…', pdfFail: 'Не получилось. Попробуйте ещё раз', pdfHint: 'Покажите QR на входе — с экрана или на бумаге · проход один раз', pastShow: 'Концерт прошёл', ticketsN: n => `${n} ${ruPlural(n, 'билет', 'билета', 'билетов')}`,
  });
  Object.assign(I18N.kz, {
    concerts: 'Концерттер', concert: 'Концерт', partners: 'Серіктестер', becomePartner: 'Серіктес болу', socials: 'Әлеуметтік желілер', toTopAria: 'Sadraddin — басты бетке',
    sections: 'Бөлімдер', accNav: 'Аккаунт', footNav: 'Төменгі мәзір', scrollDown: 'Төмен айналдыру', doorsAt: 'кіру {x} бастап', albumX: '{x} альбомы',
    joinH: 'Тіркелу', joinP: 'Билеттер бәрінен бұрын, жаңа әндер мен мерч дроптары — поштаға хат болып келеді. Кабинетке кіру кодпен, құпиясөзсіз.',
    register: 'Тіркелу', joined: 'Дайын! Сіз фанаттар тізіміндесіз', toAccount: 'Кабинетке', newsShort: 'Концерттер мен релиздер туралы хат алу',
    shopKicker: 'Ресми мерч', shopLead: 'Худи, футболкалар, шоппер, постерлер, стикерлер мен фотокарточкалар. Қазақстан бойынша жеткізу.', seeAll: 'Барлығын көру', allMerch: 'Барлық мерч',
    c_clothes: 'Киім', c_accessories: 'Аксессуарлар', c_posters: 'Постерлер', color: 'Түсі', size: 'Өлшемі', deliveryAtCo: 'Жеткізу тапсырыс беру кезінде есептеледі',
    shopInfoDel: 'Қазақстан бойынша', shopInfoPay: 'Төлем және қайтару шарттары', newTag: 'Жаңа',
    addedWish: 'Таңдаулыға қосылды', removedWish: 'Таңдаулыдан алынды', back: 'Артқа',
    navHome: 'Басты', recHintTouch: '⟷ Пластинканы сырғытыңыз', afisha: 'Афиша', newAlbum: 'Жаңа альбом', zoomIn: 'Жақындату', zoomOut: 'Алыстату', zoomAll: 'Бүкіл зал', seat: 'Орын', remove: 'алып тастау', plusOne: 'Көбірек', seatFree: 'Бос', seatMine: 'Сіздікі', seatTaken: 'Бос емес', seatsAria: 'Аймақтағы орындар', rowSeat: '{r}-қатар, {s}-орын', rowSeats: '{r}-қатар: {s}', payWay: 'Төлем', payWays: 'Төлем жүйесінің қорғалған бетінде Kaspi QR немесе картамен төлеңіз.', docHome: 'SADRADDIN — ресми сайт', recAria: 'Жаңа әндер', onDisc: 'Пластинкадағы әндер', recHint: '⟷ Дөңгелекпен айналдырыңыз немесе пластинканы тартыңыз', listenOn: 'Тыңдау', clip: 'клип', allPlatforms: 'Барлық алаңдар',
    releasesN: n => `${n} релиз`, featShort: 'Фит', sideA: 'A жағы',
    fanCab: 'Фанат кабинеті', loginLead: 'Құпиясөзсіз: поштаға код жібереміз. Мұнда QR-коды бар билеттеріңіз, мерч тапсырыстары мен таңдаулылар болады.',
    codeTo: 'Код жіберілді:', changeMail: 'Өзгерту', signInBtn: 'Кіру', codeSix: 'Код — хаттағы 6 цифр', signedIn: 'Сіз кірдіңіз',
    namePh: 'Сізге қалай жүгінейік', newsSw: 'Жаңалықтар мен концерт анонстары', newsSwP: 'Екі аптада бір хат, бір батырмамен бас тартуға болады',
    pcs: 'дана', openTickets: 'Билеттерді ашу', dlTicket: 'Билетті жүктеу', dlTickets: 'Билеттерді жүктеу (PDF)', pdfWait: 'Файл дайындалып жатыр…', pdfFail: 'Болмады. Қайта көріңіз', pdfHint: 'Кіреберісте QR көрсетіңіз — экраннан не қағаздан · бір рет өтеді', pastShow: 'Концерт өтті', ticketsN: n => `${n} билет`,
  });
  Object.assign(I18N.en, {
    concerts: 'Concerts', concert: 'Concert', partners: 'Partners', becomePartner: 'Become a partner', socials: 'Socials', toTopAria: 'Sadraddin — home',
    sections: 'Sections', accNav: 'Account', footNav: 'Footer', scrollDown: 'Scroll down', doorsAt: 'doors {x}', albumX: '{x} album',
    joinH: 'Sign up', joinP: 'Tickets before everyone else, new songs and merch drops — straight to your inbox. Sign in with a code, no password.',
    register: 'Sign up', joined: "Done! You're on the fan list", toAccount: 'Go to account', newsShort: 'Email me about shows and releases',
    shopKicker: 'Official merch', shopLead: 'Hoodies, tees, a tote, posters, stickers and photo cards. Delivery across Kazakhstan.', seeAll: 'See all', allMerch: 'All merch',
    c_clothes: 'Clothing', c_accessories: 'Accessories', c_posters: 'Posters', color: 'Colour', size: 'Size', deliveryAtCo: 'Delivery is calculated at checkout',
    shopInfoDel: 'Across Kazakhstan', shopInfoPay: 'Payment and return terms', newTag: 'New',
    addedWish: 'Added to wishlist', removedWish: 'Removed from wishlist', back: 'Back',
    navHome: 'Home', recHintTouch: '⟷ Swipe the record', afisha: 'Featured', zoomIn: 'Zoom in', zoomOut: 'Zoom out', zoomAll: 'Whole hall', seat: 'Seat', remove: 'remove', plusOne: 'More', seatFree: 'Free', seatMine: 'Yours', seatTaken: 'Taken', seatsAria: 'Seats in the zone', rowSeat: 'Row {r}, seat {s}', rowSeats: 'row {r}: {s}', payWay: 'Payment', payWays: 'Pay on the payment provider’s secure page — Kaspi QR or card.', newAlbum: 'New album', docHome: 'SADRADDIN — official website', recAria: 'New songs', onDisc: 'Songs on the record', recHint: '⟷ Scroll or drag the record', listenOn: 'Listen on', clip: 'video', allPlatforms: 'All platforms',
    releasesN: n => `${n} ${n === 1 ? 'release' : 'releases'}`, featShort: 'Feat', sideA: 'Side A',
    fanCab: 'Fan account', loginLead: 'No password: we will email you a code. Your QR tickets, merch orders and wishlist live here.',
    codeTo: 'Code sent to', changeMail: 'Change', signInBtn: 'Sign in', codeSix: 'The code is 6 digits from the email', signedIn: 'You are signed in',
    namePh: 'What should we call you', newsSw: 'News and show announcements', newsSwP: 'One email every couple of weeks, unsubscribe in one click',
    pcs: 'pcs', openTickets: 'Open tickets', dlTicket: 'Download ticket', dlTickets: 'Download tickets (PDF)', pdfWait: 'Preparing the file…', pdfFail: 'It didn’t work. Try again', pdfHint: 'Show the QR at the door, on screen or printed · scans once', pastShow: 'The show has passed', ticketsN: n => `${n} ${n === 1 ? 'ticket' : 'tickets'}`,
  });

  const S = {
    lang: 'ru', c: null, fan: undefined, stock: {},
    cart: store.get('sdr_cart', []), wish: store.get('sdr_wish', []),
  };
  // t('key') или t('key', {n: 2, x: '…'})
  function t(key, v = {}) {
    let s = I18N[S.lang][key] ?? I18N.ru[key] ?? key;
    if (typeof s === 'function') return s(v.n);
    if (typeof s !== 'string') return s;
    return s.replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? ''));
  }
  // перевод поля контента: title → title_kz / title_en, иначе русский
  const tr = (o, k) => (o ? (S.lang !== 'ru' && o[`${k}_${S.lang}`]) || o[k] || '' : '');
  const money = n => `${Number(n || 0).toLocaleString('ru-RU').replace(/,/g, ' ')} ₸`;
  const toDate = v => { if (!v) return null; const d = new Date(/T/.test(v) ? v : `${v}T00:00`); return Number.isNaN(+d) ? null : d; };
  // Даты. Числовые и казахские собираем сами: браузеры форматируют kk-KZ по-разному («02-14», «M02»)
  const KZ_M = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'];
  const KZ_W = ['жексенбі', 'дүйсенбі', 'сейсенбі', 'сәрсенбі', 'бейсенбі', 'жұма', 'сенбі'];
  const KZ_WS = ['жс', 'дс', 'сс', 'ср', 'бс', 'жм', 'сб'];
  const p2 = n => String(n).padStart(2, '0');
  function fmt(d, o) {
    if (!d) return '';
    if (o.hour) return `${p2(d.getHours())}:${p2(d.getMinutes())}`;
    if (o.month !== 'long' && !o.weekday) {
      const sep = S.lang === 'en' ? '/' : '.';
      const y = o.year === '2-digit' ? p2(d.getFullYear() % 100) : o.year ? d.getFullYear() : '';
      return [p2(d.getDate()), p2(d.getMonth() + 1), y].filter(Boolean).join(sep);
    }
    if (S.lang === 'kz') {
      if (o.weekday) return (o.weekday === 'long' ? KZ_W : KZ_WS)[d.getDay()];
      return [o.day && d.getDate(), KZ_M[d.getMonth()], o.year && `${d.getFullYear()} ж.`].filter(Boolean).join(' ');
    }
    return new Intl.DateTimeFormat(LOCALE[S.lang], o).format(d);
  }
  const dShort = d => fmt(d, { day: '2-digit', month: '2-digit', year: 'numeric' });
  const dLong = d => fmt(d, { day: 'numeric', month: 'long' });
  const hm = d => fmt(d, { hour: '2-digit', minute: '2-digit', hour12: false });
  const wday = (d, w = 'long') => fmt(d, { weekday: w });
  // месяц в родительном падеже («февраля»), как в дате «14 февраля»
  const monthG = d => fmt(d, { day: 'numeric', month: 'long' }).replace(/\d+/, '').replace(/[.,]/g, '').trim();
  const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
  const feMsg = e => t('fe')[e?.code] || t('err');

  // ---------- сервер ----------
  async function api(path, opt = {}) {
    const r = await fetch(path, {
      method: opt.method || (opt.body ? 'POST' : 'GET'),
      headers: opt.body ? { 'Content-Type': 'application/json' } : {},
      body: opt.body ? JSON.stringify(opt.body) : undefined,
      credentials: 'same-origin', cache: 'no-store',
    });
    let d = {};
    try { d = await r.json(); } catch { /* не JSON */ }
    if (!r.ok) throw Object.assign(new Error(d.error || String(r.status)), { status: r.status, code: d.error, data: d });
    return d;
  }
  // Откуда пришёл человек (UTM, сайт-источник) — запоминаем первый заход, отправляем при регистрации и покупке
  (function captureSource() {
    try {
      if (localStorage.getItem('sdr_src')) return;
      const p = new URLSearchParams(location.search), src = {};
      for (const k of ['utm_source', 'utm_medium', 'utm_campaign']) if (p.get(k)) src[k] = p.get(k).slice(0, 120);
      if (document.referrer && !document.referrer.startsWith(location.origin)) src.referrer = document.referrer.slice(0, 300);
      if (Object.keys(src).length) localStorage.setItem('sdr_src', JSON.stringify(src));
    } catch { /* приватный режим */ }
  })();
  const source = () => store.get('sdr_src', {});
  let fanReq = null;
  function loadFan(force) {
    if (S.fan !== undefined && !force) return Promise.resolve(S.fan);
    fanReq = fanReq || api('/api/fan/me').then(d => { S.fan = d.fan; return syncWish(); }, () => { S.fan = null; }).finally(() => { fanReq = null; });
    return fanReq.then(() => S.fan);
  }

  // ---------- кадры ----------
  // Свои кадры (единая обработка) для клипов; для остальных — превью YouTube
  const STILL = { WTvvFaIBGAY: 'f-radost', '4GMma91oyXk': 'f-melodrama', IcUBBHMmBUA: 'f-sagynysh-bakr', CNDVWqDgnVM: 'f-bolme-2', bmcCyK7V_Z0: 'f-zeiin-eyes', wLDHhCXXmMo: 'f-qolymnan' };
  const YT_LOCAL = ['4GMma91oyXk', 'CNDVWqDgnVM', 'Cl_vCTFgA74', 'FWjAymJGs_o', 'IcUBBHMmBUA', 'W5gnjUBbCC8', 'WTvvFaIBGAY', 'bmcCyK7V_Z0', 'j-7ompTGTEE', 'wLDHhCXXmMo'];
  const still = id => (STILL[id] ? `img/${STILL[id]}.jpg` : YT_LOCAL.includes(id) ? `img/yt-${id}.jpg` : `https://i.ytimg.com/vi/${id}/hqdefault.jpg`);
  // адрес картинки целиком: url() внутри CSS-переменной иначе считается от папки стилей
  const abs = u => { try { return new URL(u, location.href).href; } catch { return u; } };
  const ytId = v => { const s = String(v || ''); const m = /(?:youtu\.be\/|[?&]v=|embed\/)([\w-]{11})/.exec(s); return m ? m[1] : /^[\w-]{11}$/.test(s) ? s : ''; };
  const CONCERT_IMG = ['img/f-pink-stage.jpg', 'img/f-live-stage.jpg', 'img/f-live-arms.jpg', 'img/f-zeiin-hug.jpg'];
  const concertImg = c => CONCERT_IMG[[...String(c?.id || '')].reduce((a, ch) => a + ch.charCodeAt(0), 0) % CONCERT_IMG.length];
  // Ссылки на площадки: прямая из админки (поля релиза), если пусто — поиск по названию
  const platforms = (q, r = {}) => {
    const find = encodeURIComponent(`Sadraddin ${q}`);
    return [
      ['Apple Music', r.appleMusic || `https://music.apple.com/kz/search?term=${find}`],
      ['Spotify', r.spotify || `https://open.spotify.com/search/${find}`],
      ['YouTube Music', r.youtubeMusic],
      [t('yandex'), r.yandex || `https://music.yandex.kz/search?text=${find}`],
    ].filter(x => x[1]);
  };

  // ---------- контент ----------
  const C = () => S.c || {};
  const upcoming = () => (C().concerts || []).filter(c => !c.hidden && toDate(c.date) && +toDate(c.date) > Date.now() - 6 * 3600e3)
    .sort((a, b) => toDate(a.date) - toDate(b.date));
  const products = () => (C().merch || []).filter(p => !p.hidden);
  const findProduct = id => products().find(p => p.id === id);
  const images = p => String(p.images || '').split(/\n+/).map(s => s.trim()).filter(Boolean);
  // Категория товара — по названию (в контенте поля «категория» пока нет)
  const CATS = { clothes: 'wear', accessories: 'acc', posters: 'print' };
  // категория из админки; у старых товаров без неё — по названию
  const catOf = p => CATS[p.category] || (/худи|футбол|свитш|кепк|шапк|hood|tee|shirt/i.test(p.name) ? 'wear' : /постер|карточ|фото|poster|card/i.test(p.name) ? 'print' : 'acc');
  function parseOptions(str) {
    return String(str || '').split('|').map(g => g.trim()).filter(Boolean).map(g => {
      const i = g.indexOf(':');
      return { label: i > -1 ? g.slice(0, i).trim() : '', values: (i > -1 ? g.slice(i + 1) : g).split(',').map(s => s.trim()).filter(Boolean) };
    }).filter(g => g.values.length);
  }
  const optGroups = p => { const ru = parseOptions(p.options), loc = parseOptions(tr(p, 'options')); return ru.map((g, i) => ({ ...g, loc: loc[i] && loc[i].values.length === g.values.length ? loc[i] : g })); };
  // остаток варианта: null — без ограничения
  const stockOf = (pid, variant) => { const m = S.stock[pid]; return m && variant in m ? m[variant] : null; };
  const onSale = p => !(p.soldOut || !(Number(p.price) > 0) || (p.dropAt && Date.parse(p.dropAt) > Date.now()));
  function soldOutAll(p) {
    if (p.soldOut) return true;
    const m = S.stock[p.id];
    if (!m) return false;
    const vars = optGroups(p).reduce((acc, g) => acc.flatMap(a => g.values.map(v => (a ? `${a} / ${v}` : v))), ['']);
    return vars.every(v => v in m && m[v] <= 0);
  }
  const loadStock = () => api('/api/shop/stock').then(d => { S.stock = d.stock || {}; }, () => {});
  const isWish = id => S.wish.includes(id);
  const paintWish = () => { $$('[data-fav]').forEach(b => b.setAttribute('aria-pressed', isWish(b.dataset.fav))); paintCounts(); };
  function toggleWish(id) {
    S.wish = isWish(id) ? S.wish.filter(x => x !== id) : [...S.wish, id];
    store.set('sdr_wish', S.wish);
    paintWish();
    if (S.fan) putWish();
  }
  // Избранное вошедшего фаната живёт на сервере. sdr_wish_of — чей список лежит в этом браузере:
  // гостевой (пусто) при входе складываем с серверным, свой — заменяем серверным
  const saveWish = ids => { S.wish = ids; store.set('sdr_wish', ids); paintWish(); };
  const putWish = () => api('/api/fan/favorites', { method: 'PUT', body: { ids: S.wish } }).catch(() => {});
  async function syncWish() {
    if (!S.fan) return;
    try {
      const { ids } = await api('/api/fan/favorites');
      const owner = store.get('sdr_wish_of', ''), guest = owner ? [] : S.wish.filter(x => !ids.includes(x));
      saveWish([...ids, ...guest]);
      store.set('sdr_wish_of', S.fan.email);
      if (guest.length) await putWish();
    } catch { /* без сети остаётся список из браузера */ }
  }
  // вышел или удалил аккаунт — на этом устройстве его списка не оставляем
  const forgetWish = () => { saveWish([]); store.set('sdr_wish_of', ''); };
  // ---------- корзина (шторка справа, хранится в браузере) ----------
  function saveCart() { store.set('sdr_cart', S.cart); paintCounts(); }
  function addToCart(id, variant, qty) {
    const it = S.cart.find(i => i.id === id && i.variant === variant);
    if (it) it.qty = Math.min(10, it.qty + qty); else S.cart.push({ id, variant, qty });
    saveCart();
  }
  // подпись варианта на языке посетителя: «Белый / M» → «White / M»
  function variantLabel(p, variant) {
    if (!variant) return '';
    const g = optGroups(p), parts = variant.split(' / ');
    return parts.map((v, i) => { const gi = g[i]; const k = gi ? gi.values.indexOf(v) : -1; return k > -1 ? gi.loc.values[k] : v; }).join(' · ');
  }
  const cartLines = () => S.cart.map(i => ({ ...i, p: findProduct(i.id) })).filter(i => i.p);
  const cartTotal = () => cartLines().reduce((s, i) => s + i.p.price * i.qty, 0);
  function md(text) {
    const blocks = esc(text).split(/\n{2,}/).map(b => b.trim()).filter(Boolean);
    return blocks.map(b => `<p>${b
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, x, u) => `<a class="ln" ${href(u.replace(/&amp;/g, '&'))}>${x}</a>`)
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>').replace(/\n/g, '<br>')}</p>`).join('');
  }
  // QR-код рисуем библиотекой qrcode-generator (/assets/vendor/qrcode.js), грузится только когда на странице есть билет
  let qrLib = null;
  function loadQr() {
    return qrLib ??= new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = '/assets/vendor/qrcode.js'; s.onload = () => ok(window.qrcode); s.onerror = () => { qrLib = null; no(new Error('qr')); };
      document.head.append(s);
    });
  }
  function drawQrs(root = document) {
    const els = $$('[data-qr]:not([data-qr-done])', root);
    if (!els.length) return;
    loadQr().then(qrcode => els.forEach(el => {
      const q = qrcode(0, 'M');
      q.addData(el.dataset.qr); q.make();
      el.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
      el.dataset.qrDone = '1';
    }), () => { els.forEach(el => { el.textContent = el.dataset.qr; }); });
  }

  // ====================================================================
  // ОБЩЕЕ ДЛЯ СТРАНИЦ d7: адреса, тексты по data-t, шапка со счётчиками, подвал, сообщение внизу
  // ====================================================================
  const ST = () => C().settings || {};
  // Страницы d7 — отдельные файлы; шаги покупки, заказ, билеты, очередь и тексты — flow.html#/…
  // Сервер присылает ссылки вида <frontBase>#/order/… — index.html передаёт их сюда (см. routeOut)
  const flowUrl = h => `flow.html#/${h}`;
  const policyLink = () => `<a class="ln" href="${flowUrl('p/privacy')}" target="_blank">${esc(t('policy'))}</a>`;
  // Фото концерта: чёрно-белые кадры d7
  const CONCERT_D7 = ['img/p10.jpg', 'img/p8.jpg', 'img/p6.jpg'];
  const concertPhoto = c => CONCERT_D7[[...String(c?.id || '')].reduce((a, ch) => a + ch.charCodeAt(0), 0) % CONCERT_D7.length];

  // Тексты разметки: data-t="ключ" — текст, data-t-ph — подсказка в поле, data-t-al — aria-label
  function applyI18n(root = document) {
    document.documentElement.lang = HTML_LANG[S.lang];
    $$('[data-t]', root).forEach(el => { el.textContent = t(el.dataset.t); });
    $$('[data-t-ph]', root).forEach(el => { el.placeholder = t(el.dataset.tPh); });
    $$('[data-t-al]', root).forEach(el => { el.setAttribute('aria-label', t(el.dataset.tAl)); });
    const tt = $('title[data-tt]');
    if (tt) document.title = tt.dataset.tt === 'home' ? t('docHome') : `${t(tt.dataset.tt)} — Sadraddin`;
  }
  // Счётчики в шапке: избранное и корзина (есть не на всех страницах)
  function paintCounts() {
    const n = S.cart.reduce((s, i) => s + i.qty, 0);
    const c = $('#cartN'), f = $('#favN');
    if (c) c.textContent = n || '';
    if (f) f.textContent = S.wish.length || '';
  }
  let toastT = 0;
  function toast(msg) {
    let el = $('#toast');
    if (!el) { document.body.insertAdjacentHTML('beforeend', '<div class="toast" id="toast" role="status" aria-live="polite"></div>'); el = $('#toast'); }
    el.textContent = msg; el.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600);
  }
  // Язык в шапке: на широком экране RU · KZ · EN в ряд, на телефоне — кнопка с текущим языком и список под ней.
  // Выбор языка ловит общий обработчик [data-lang] ниже.
  function renderTopLang() {
    const r = $('.top__r');
    if (!r || $('.top__lang', r)) return;
    r.insertAdjacentHTML('afterbegin', `<div class="top__lang" role="group" aria-label="${esc(t('lang'))}">
      <button type="button" class="top__cur" aria-expanded="false" aria-label="${esc(t('lang'))}: ${S.lang.toUpperCase()}">${S.lang.toUpperCase()}<i aria-hidden="true"></i></button>
      <div class="top__langs">${LANGS.map(l => `<button type="button" data-lang="${l}" lang="${HTML_LANG[l]}" aria-pressed="${l === S.lang}">${l.toUpperCase()}</button>`).join('')}</div>
    </div>`);
    const box = $('.top__lang', r), cur = $('.top__cur', box);
    const set = on => { box.classList.toggle('open', on); cur.setAttribute('aria-expanded', on); document.body.classList.toggle('lang-open', on); };
    cur.addEventListener('click', () => set(!box.classList.contains('open')));
    document.addEventListener('click', e => { if (!box.contains(e.target)) set(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && box.classList.contains('open')) { set(false); cur.focus(); } });
  }
  // Нижнее меню на телефоне (вид — в mobile.css, на широком экране скрыто)
  const TAB_ICONS = {
    home: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    shop: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    account: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  };
  function renderTabbar() {
    if ($('.tabbar')) return;
    const page = location.pathname.split('/').pop() || 'index.html';
    const tabs = [['index.html', 'home', 'navHome'], ['songs.html', 'music', 'music'], ['shop.html', 'shop', 'shop'], ['account.html', 'account', 'account']];
    document.body.insertAdjacentHTML('beforeend', `<nav class="tabbar" aria-label="${esc(t('sections'))}">${tabs.map(([url, icon, key]) =>
      `<a href="${url}"${url === page ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${TAB_ICONS[icon]}</svg><span>${esc(t(key))}</span></a>`).join('')}</nav>`);
  }
  // Контакт: номер с WhatsApp → wa.me, иначе почта → mailto, иначе tel:
  const contactUrl = c => (c.whatsapp && c.phone ? `https://wa.me/${String(c.phone).replace(/\D/g, '')}` : c.email ? `mailto:${c.email}` : `tel:${String(c.phone).replace(/[^\d+]/g, '')}`);
  const SOC = ['instagram', 'tiktok', 'youtube', 'telegram', 'vk', 'twitch'];
  function renderFoot() {
    const el = $('#foot');
    if (!el) return;
    const s = ST(), soc = (C().socials || []).filter(x => SOC.includes(x.type) && x.url);
    const pages = (C().pages || []).filter(p => p.inFooter);
    const con = (C().contacts || []).filter(c => c.phone || c.email);
    el.innerHTML = `<div class="wrap foot__grid">
      <p class="foot__mark"><i class="sar" aria-hidden="true"></i>Sadraddin</p>
      <nav class="foot__nav" aria-label="${esc(t('footNav'))}">
        <a href="songs.html">${esc(t('music'))}</a><a href="shop.html">${esc(t('shop'))}</a><a href="${flowUrl('concerts')}">${esc(t('concerts'))}</a><a href="account.html">${esc(t('account'))}</a>
      </nav>
      ${soc.length || con.length ? `<div class="foot__side">
      ${soc.length ? `<div class="soc"><p class="cap soc__h">${esc(t('socials'))}</p><ul class="soc__list">${soc.map(x => `<li><a ${href(x.url)} aria-label="${esc(x.label || x.type)}" title="${esc(x.label || x.type)}"><svg aria-hidden="true"><use href="img/social.svg#${x.type}"/></svg></a></li>`).join('')}</ul></div>` : ''}
      ${con.length ? `<div class="fcon"><p class="cap soc__h">${esc(t('contacts'))}</p><ul class="fcon__list">${con.map(c => `<li><span class="cap">${esc(tr(c, 'label'))}</span><a ${href(contactUrl(c))}>${esc(c.phone || c.email)}</a></li>`).join('')}</ul></div>` : ''}
      </div>` : ''}
      <div class="foot__lang" role="group" aria-label="${esc(t('lang'))}">${LANGS.map(l => `<button type="button" data-lang="${l}" lang="${HTML_LANG[l]}" aria-pressed="${l === S.lang}">${l.toUpperCase()}</button>`).join('')}</div>
    </div>
    <div class="wrap foot__legal"><span>${esc(tr(s, 'footerText') || `© ${new Date().getFullYear()} ${s.siteName || 'Sadraddin'}`)}</span>
      <span>${[tr(s, 'legalName') ? esc(tr(s, 'legalName')) : '', ...pages.map(p => `<a href="${flowUrl(`p/${encodeURIComponent(p.slug)}`)}">${esc(tr(p, 'title'))}</a>`)].filter(Boolean).join(' · ')}</span></div>`;
  }
  // Язык: запоминаем и перерисовываем страницу целиком — так проще и надёжнее
  document.addEventListener('click', e => {
    const l = e.target.closest('[data-lang]');
    if (!l || l.dataset.lang === S.lang) return;
    e.preventDefault();
    store.set('sdr_lang', l.dataset.lang);
    location.reload();
  });

  // Цвета из админки («Цвета сайта»): тема = themes[id = activeTheme] или первая. У темы bg, text, accent (hex).
  // Ставим CSS-переменные d7 на <html>; линии, приглушённый текст и серые плашки d7.css выводит из них сам.
  // Нет тем или цвет не hex — остаются белые цвета d7 из d7.css.
  const hex = v => { const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(v || '').trim()); if (!m) return null; let h = m[1]; if (h.length === 3) h = h.replace(/./g, x => x + x); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
  const luma = rgb => { const [r, g, b] = rgb.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  // текст на кнопке — чёрный или белый, у кого контраст с акцентом выше (WCAG)
  const onColor = rgb => { const L = luma(rgb); return (L + 0.05) / 0.05 >= 1.05 / (L + 0.05) ? '#0b0b0b' : '#ffffff'; };
  function applyTheme(c) {
    const list = Array.isArray(c.themes) ? c.themes : [];
    const th = list.find(x => x && x.id === c.activeTheme) || list[0];
    const bg = hex(th?.bg), tx = hex(th?.text);
    if (!bg || !tx) return;
    const ac = hex(th.accent) || tx, st = document.documentElement.style, css = a => `rgb(${a.join(' ')})`;
    st.setProperty('--bg', css(bg)); st.setProperty('--text', css(tx)); st.setProperty('--accent', css(ac));
    st.setProperty('--on-accent', onColor(ac));
    st.setProperty('--bg-rgb', bg.join(' ')); st.setProperty('--text-rgb', tx.join(' '));
    document.documentElement.dataset.mode = luma(bg) > 0.18 ? 'light' : 'dark';
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = css(bg);
  }

  // Старт: контент с сервера, цвета, язык, тексты, подвал. Страницы ждут SDR_READY.
  const SDR_READY = (async () => {
    try { S.c = await api('/api/content'); } catch { S.c = {}; }
    applyTheme(S.c);
    const saved = store.get('sdr_lang', null);
    S.lang = LANGS.includes(saved) ? saved : LANGS.includes(ST().defaultLang) ? ST().defaultLang : 'ru';
    applyI18n();
    renderTopLang();
    renderFoot();
    renderTabbar();
    paintCounts();
    return S.c;
  })();
