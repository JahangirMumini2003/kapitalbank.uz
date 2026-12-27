// Ассистент. Отвечает по тексту страницы. Чтобы подключить модель банка, задайте
// window.KB_AI = async ({ text, history, section }) => ({ text, links: [[подпись, адрес]], chips: [...] })
const $ = (s, r = document) => r.querySelector(s);
const E = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const CALL = ['Позвонить 1340', 'tel:1340'];
const LEAD = ['Оставить заявку', '#lead'];

export function initChat({ FX, section, calm }) {
  const f = (n, d = 0) => n.toLocaleString('ru-RU', { maximumFractionDigits: d }).replace(/\u202f/g, '\u00a0');
  const CUR = { USD: /доллар|бакс|usd|dollar|\$/, EUR: /евро|eur|€/, RUB: /рубл|rub|₽/, GBP: /фунт|стерлинг|gbp|£/, CHF: /франк|chf/, JPY: /иен|йен|jpy|¥/, KZT: /тенге|тэнге|kzt|₸/ };
  const GEN = { USD: 'долларов', EUR: 'евро', RUB: 'рублей', GBP: 'фунтов', CHF: 'франков', JPY: 'иен', KZT: 'тенге' };
  const SUM = /(^|[^а-я])(сум|сумов|сума|сўм|som|so'm|uzs)(?![а-яa-z])/;
  const rate = c => FX.find(r => r[0] === c);

  // [тема, признаки, ответ, ссылки, подсказки]
  const T = {
    cards: { k: [[/карт|karta|card/, 3], [/visa|виза|mastercard|uzcard|humo/, 2], [/пластик/, 2]], t: 'Картой Капиталбанка можно платить, переводить и управлять деньгами каждый день. Выпуск Visa Gold стоит 0 сум.', l: [['Показать карты', '#cards'], LEAD], c: ['Моментальная карта Visa', 'Как подключить Apple Pay?', 'Потерял карту'] },
    instant: { k: [[/моментальн|сразу|срочн.*карт/, 5]], t: 'Моментальную пластиковую карту Visa можно получить в отделении банка.', l: [['Показать на сайте', '#extra'], CALL], c: ['Адреса отделений', 'Visa Gold'] },
    lost: { k: [[/потерял|потеря|украл|украден|утер|заблокир|блокиров/, 9]], t: 'Заблокируйте карту как можно скорее: позвоните 1340. Из-за границы звоните +998 (71) 200-15-15. Поддержка работает круглосуточно. Номер карты и коды из SMS сюда не пишите.', l: [CALL, ['Позвонить из-за границы', 'tel:+998712001515']], c: ['Как перевыпустить карту?'] },
    reissue: { k: [[/перевыпус|замен.*карт|новую карту вместо/, 8]], t: 'На странице есть раздел о перевыпуске карты Visa Kapitalbank, он в блоке для нерезидентов. Порядок для вашей карты подскажут по номеру 1340.', l: [['Открыть раздел', '#nonres'], CALL], c: [] },
    pay: { k: [[/apple|эпл|айфон|iphone/, 6], [/бесконтакт|nfc/, 4]], t: 'Apple Pay позволяет платить картой Капиталбанка на любом устройстве Apple. Карта добавляется в приложении «Кошелёк» на iPhone.', l: [['Показать Apple Pay', '#applepay']], c: ['Какие есть акции?', 'Скачать приложение'] },
    deposits: { k: [[/вклад|депозит(?!ар)|omonat|deposit/, 5], [/накоп|сбереж|скопить|приумнож/, 4]], t: 'Ставка по вкладам: до 16% годовых. Точная ставка зависит от условий вклада. Напишите сумму, и я посчитаю, сколько может получиться за год.', l: [['Показать вклады', '#deposits'], LEAD], c: ['Вклад 10 млн сум', 'Золотые слитки'] },
    credits: { k: [[/кредит|займ|заем|kredit|loan|рассроч/, 5], [/взять деньги|нужны деньги|занять/, 5]], t: 'Кредит можно получить на любые цели, сумма до 3 млрд сум. Ставки и срока на этой странице нет, поэтому платёж я не считаю, чтобы не ошибиться. Условия рассчитает специалист.', l: [['Показать кредиты', '#credits'], LEAD], c: ['Ипотека', 'Как погасить кредит?'] },
    repay: { k: [[/погас|погаш|выплат|внести плат|оплат.*кредит|платеж по кредит/, 8]], t: 'Кредит можно погасить на сайте или в мобильном приложении.', l: [['Показать погашение', '#repay'], ['Скачать приложение', '#final']], c: ['Скачать приложение', 'Позвать сотрудника'] },
    mortgage: { k: [[/ипотек|ипотеч|ipoteka|mortgage|жиль|квартир|купить дом|комфортный дом/, 8]], t: 'Для покупки квартиры или дома есть кредит «Комфортный дом». Ставку, срок и первый взнос назовёт специалист.', l: [['Показать на сайте', '#extra'], LEAD], c: ['Позвать сотрудника'] },
    transfers: { k: [[/перевод|перевест|переслать|отправить ден|transfer|o'tkaz|visa direct/, 5], [/за границу|за рубеж/, 4]], t: 'Деньги можно отправить за границу: близким или в оплату услуг. В приложении выберите валюту и страну назначения. Комиссию и лимиты для вашей страны уточните по номеру 1340.', l: [['Показать переводы', '#transfers'], CALL], c: ['Курс валют', 'Скачать приложение'] },
    topup: { k: [[/пополн|внести налич|положить налич/, 7]], t: 'Счёт можно пополнить в банкомате без карты, нужен только телефон.', l: [['Показать, как это выглядит', '#benefits']], c: ['Где банкоматы?', 'Скачать приложение'] },
    app: { k: [[/приложени|скачат|установ|app store|google play|appgallery|qr|ilova/, 5]], t: 'В приложении Kapitalbank есть переводы, платежи, вклады, карты и обмен валют. Оно есть в App Store, Google Play и AppGallery.', l: [['Как скачать', '#final']], c: ['Пополнение без карты', 'Как погасить кредит?'] },
    promo: { k: [[/акци|приз|розыгрыш|марафон|подар|скидк|кэшбэк|кешбэк|macbook|бонус/, 6]], t: 'Сейчас на странице шесть акций. Среди них призы от Visa Kapitalbank, «Новогодний марафон», MacBook Air или iPhone 18 Pro за оплату смартфоном с Mastercard и кофе в подарок.', l: [['Показать акции', '#promo']], c: ['Как подключить Apple Pay?'] },
    cells: { k: [[/ячейк|сейф|депозитар|хранени/, 8]], t: 'В банке есть депозитарные ячейки: в них можно безопасно хранить документы и ценности. Свободные ячейки и цену уточните по номеру 1340.', l: [['Показать на сайте', '#extra'], CALL], c: ['Золотые слитки'] },
    gold: { k: [[/золот|слит(о)?к|gold bar/, 5]], t: 'В банке можно купить золотые слитки. Цена меняется, на этой странице её нет. Актуальную цену назовут по номеру 1340.', l: [['Показать на сайте', '#extra'], CALL], c: ['Вклады', 'Депозитарные ячейки'] },
    incl: { k: [[/инклюз|инвалид|пандус|слабовид|незряч|глух/, 8]], t: 'Банк стремится дать равные возможности всем клиентам. В меню сайта есть версия для слабовидящих. Какие отделения оборудованы, подскажут по номеру 1340.', l: [['Показать на сайте', '#extra'], CALL], c: ['Адреса отделений'] },
    branch: { k: [[/отделен|филиал|адрес|банкомат|рядом|где наход|график|часы работ|режим работ|до скольки|filial/, 5]], t: 'Адресов и часов работы на главной странице нет. Они в разделах «Отделения» и «Банкоматы», а ближайшее отделение подскажут по номеру 1340.', l: [CALL], c: ['Все контакты', 'Пополнение без карты'] },
    contacts: { k: [[/контакт|телефон банк|номер банк|позвон|горяч|колл|call|почт|email|e-mail|связат|aloqa/, 6], [/телефон|номер/, 2]], t: 'Частным лицам: 1340 или +998 (71) 200-15-15.\nБизнесу: 1278 или +998 (78) 148-40-08.\nПочта: customer_support@kapitalbank.uz', l: [CALL, ['Бизнесу: 1278', 'tel:1278'], ['Написать', 'mailto:customer_support@kapitalbank.uz']], c: ['Адреса отделений', 'Оставить заявку'] },
    human: { k: [[/оператор|сотрудник|человек|консультант|менеджер|специалист|живой/, 7]], t: 'Позвоните 1340, поддержка работает круглосуточно. Или оставьте заявку, и вам перезвонят.', l: [CALL, LEAD], c: [] },
    lead: { k: [[/заявк|консультац|перезвон|стать клиент|открыть счет|откры(ть|вать) сч/, 7]], t: 'Оставьте имя и телефон в форме, специалист свяжется с вами.', l: [['Открыть форму', '#lead'], CALL], c: [] },
    biz: { k: [[/бизнес|юрлиц|юридическ|компани|ип |ооо|предприним|корпоратив|зарплатн/, 6]], t: 'Для бизнеса отдельная линия: 1278 или +998 (78) 148-40-08. В меню сайта есть разделы для малого, среднего и крупного бизнеса.', l: [['Позвонить 1278', 'tel:1278'], LEAD], c: [] },
    nonres: { k: [[/нерезидент|иностран|гражданин|паспорт друг|foreigner/, 8]], t: 'Для нерезидентов на сайте есть отдельная инструкция. Нужные документы подскажут по номеру 1340.', l: [['Открыть раздел', '#nonres'], CALL], c: ['Как перевыпустить карту?'] },
    trust: { k: [[/рейтинг|надежн|наград|лиценз|безопасно ли|moody|s&p|сколько лет/, 6]], t: 'Рейтинги банка: BB от S&P Global и Ba3 от Moody’s, прогноз «Стабильный». Лицензия Центрального банка №69 от 25 декабря 2021 г. В год 25-летия банк получил пять наград Visa.', l: [['Показать рейтинги', '#awards']], c: ['Вклады'] },
    safe: { k: [[/мошен|обман|развод|код из|смс|sms|пин|pin|cvv|cvc|подозрит|списал|взлом/, 10]], t: 'Никому не сообщайте PIN, CVV и коды из SMS, даже если собеседник называет себя сотрудником банка. Если деньги списали без вас или вы уже назвали код, сразу звоните 1340.', l: [CALL], c: ['Потерял карту'] },
    login: { k: [[/онлайн-банк|онлайн банк|личн.*кабинет|войти|логин|парол/, 7]], t: 'Вход в онлайн-банк: кнопка вверху страницы, на телефоне она в меню. Если не получается войти, позвоните 1340. Пароль сюда не пишите.', l: [CALL], c: ['Скачать приложение'] },
    lang: { k: [[/язык|узбек|o'zbek|english|на английск/, 6]], t: 'Язык сайта переключается вверху страницы. Я пока отвечаю на русском.', l: [], c: [] },
    who: { k: [[/кто ты|ты бот|ты робот|что (ты )?умеешь|чем поможешь|помоги|помощь/, 6]], t: 'Я Капи, ИИ-помощник Капиталбанка. Знаю про карты, вклады, кредиты и переводы, умею считать обмен, даю контакты и показываю нужное место на странице.', l: [], c: ['Курс доллара', 'Вклады', 'Все контакты'] },
    hi: { k: [[/^(привет|здравств|добрый|доброе|салом|салам|assalom|salom|hello|hi)/, 3]], t: 'Привет! Что подсказать?', l: [], c: ['Курс доллара', 'Выбрать карту', 'Все контакты'] },
    thx: { k: [[/спасибо|благодар|рахмат|rahmat|thanks/, 4]], t: 'Рад помочь! Если что, я здесь.', l: [], c: [] },
  };
  const SEC = { // раздел на экране: подпись кнопки и подсказки
    top: ['Спросить Капи', ['Курс доллара', 'Выбрать карту', 'Открыть вклад', 'Все контакты']], applepay: ['Спросить об Apple Pay', ['Как подключить Apple Pay?', 'Выбрать карту']], cards: ['Спросить о картах', ['Visa Gold', 'Моментальная карта Visa', 'Потерял карту']],
    deposits: ['Спросить о вкладах', ['Вклад 10 млн сум', 'Ставка по вкладам']], credits: ['Спросить о кредитах', ['Сумма кредита', 'Ипотека']], repay: ['Спросить о погашении', ['Как погасить кредит?']], fx: ['Спросить о курсе', ['500 долларов в сумах', 'Курс евро', '1 млн сум в долларах']], promo: ['Спросить об акциях', ['Какие есть акции?']],
    transfers: ['Спросить о переводах', ['Перевод за границу', 'Курс валют']], benefits: ['Спросить Капи', ['Пополнение без карты', 'Скачать приложение']], app: ['Спросить о приложении', ['Скачать приложение']], extra: ['Спросить Капи', ['Ипотека', 'Депозитарные ячейки', 'Золотые слитки']], lead: ['Спросить Капи', ['Все контакты', 'Позвать сотрудника']], awards: ['Спросить о банке', ['Рейтинги банка', 'Лицензия']], nonres: ['Спросить Капи', ['Я нерезидент']], final: ['Спросить о приложении', ['Скачать приложение', 'Все контакты']] };
  const SECT = { deposits: 'deposits', credits: 'credits', repay: 'repay', cards: 'cards', transfers: 'transfers', applepay: 'pay', app: 'app' };
  let topic = null; const history = [];

  function number(s) { // «1 200,5 тыс», «10 млн»
    const m = s.match(/(\d[\d\s]*(?:[.,]\d+)?)\s*(тыс|млн|миллион|млрд|миллиард|к(?![а-я])|k(?![a-z])|mln|ming)?/); if (!m) return 0;
    let raw = m[1].replace(/\s/g, ''); raw = /^\d{1,3}([.,]\d{3})+$/.test(raw) ? raw.replace(/[.,]/g, '') : raw.replace(',', '.');
    const k = m[2] || ''; return +raw * (/тыс|^к$|^k$|ming/.test(k) ? 1e3 : /млрд|миллиард/.test(k) ? 1e9 : /млн|миллион|mln/.test(k) ? 1e6 : 1);
  }
  function fxAnswer(q, cs, n) {
    const L = [['Открыть конвертер', '#fx']], d = 'Курс в филиалах на 26.12.2026.';
    if (!cs.length) return { text: d + ' Покупка и продажа, сум:', table: FX.slice(0, 4).map(r => [r[0], f(r[2]), f(r[3])]), links: L, chips: ['500 долларов в сумах', 'Курс рубля'] };
    const c = cs[0], r = rate(c);
    if (!n) return { text: d, table: [[c, f(r[2]), f(r[3])]], links: L, chips: [`500 ${GEN[c]} в сумах`, `1 млн сум в ${c}`] };
    if (cs.length > 1) { const b = rate(cs[1]); return { text: `${f(n, 2)} ${c} при обмене через сумы: примерно ${f(n * r[2] / b[3], 2)} ${cs[1]}. ${d}`, links: L, chips: [] }; }
    const s = q.search(SUM), p = q.search(CUR[c]), near = q.search(/\d/);
    if (s >= 0 && s < p && s > near) return { text: `На ${f(n)} сум можно купить ${f(n / r[3], 2)} ${c}. Банк продаёт по ${f(r[3])} сум. ${d}`, links: L, chips: [`Курс ${c}`] };
    return { text: `Если продаёте ${f(n, 2)} ${c}, получите ${f(n * r[2])} сум.\nЕсли покупаете ${f(n, 2)} ${c}, заплатите ${f(n * r[3])} сум.\n${d}`, links: L, chips: [`1 млн сум в ${c}`] };
  }
  const out = (k, extra) => { topic = k; const a = T[k]; return { text: extra || a.t, links: a.l, chips: a.c }; };
  function answer(text) {
    const q = text.toLowerCase().replace(/ё/g, 'е').replace(/[’ʻ‘`]/g, "'").replace(/\s+/g, ' ').trim(), n = number(q);
    const cs = Object.keys(CUR).filter(c => CUR[c].test(q)).sort((a, b) => q.search(CUR[a]) - q.search(CUR[b]));
    let best = null, top = 0; for (const k in T) { let s = 0; for (const [re, w] of T[k].k) if (re.test(q)) s += w; if (s > top) { top = s; best = k; } }
    if (['safe', 'lost'].includes(best)) return out(best);
    const fx = /курс|обмен|конверт|валют|kurs|valyuta/.test(q);
    if (fx || (cs.length && !(top >= 5 && !n)) && !['transfers', 'deposits', 'credits', 'mortgage'].includes(best)) { topic = 'fx'; return fxAnswer(q, cs, n); }
    if (topic === 'fx' && !best && n && SUM.test(q)) return fxAnswer(q + ' usd', ['USD'], n);
    const ctx = topic && T[topic] ? topic : SECT[section()];
    if (n && cs.length && (best === 'deposits' || best === 'credits')) return out(best, best === 'deposits' ? 'Ставка до 16% годовых указана на странице без валюты вклада, поэтому валютный вклад я не считаю. Условия подскажут по номеру 1340.' : 'На странице указан предел в сумах: до 3 млрд. Условия по кредиту в валюте подскажут по номеру 1340.');
    if (n >= 1e4 && (best === 'deposits' || !best && ctx === 'deposits')) return out('deposits', `С ${f(n)} сум за год может набраться до ${f(n * .16)} сум процентов. Это максимум: расчёт по ставке 16% на полный год, без капитализации. Ставка вашего вклада может быть ниже.`);
    if (n >= 1e6 && (best === 'credits' || !best && ctx === 'credits')) return out('credits', n > 3e9 ? 'На странице указан предел: до 3 млрд сум. По сумме больше поговорите со специалистом.' : `${f(n)} сум укладывается в предел: банк выдаёт до 3 млрд сум. Ставку и платёж рассчитает специалист.`);
    if (best) return out(best);
    if (/ставк|процент|услови|сколько|сумм|документ|срок|подробн|лимит|комисси|как это|как оформ/.test(q)) {
      if (/ставк|процент/.test(q) && !['deposits', 'credits', 'mortgage'].includes(ctx)) return { text: 'Ставка по вкладам до 16% годовых. Ставку по кредиту назовёт специалист. Что вас интересует?', links: [], chips: ['Вклады', 'Кредиты'] };
      if (ctx && /ставк|процент|сколько|сумм|подробн/.test(q)) return out(ctx);
      if (ctx) return { text: 'Таких подробностей у меня нет, а гадать не буду. Точно ответят по номеру 1340, или оставьте заявку.', links: [CALL, LEAD], chips: T[ctx].c };
    }
    return { text: 'Этого я не знаю, а выдумывать не буду. Спросите иначе или наберите 1340: там ответят в любое время.', links: [CALL, LEAD], chips: ['Что ты умеешь?', 'Все контакты'] };
  }

  // ---------- окно
  const box = $('#ai'), fab = $('#aib'), log = $('#ailog'), form = $('#aif'), inp = $('#aii'), chips = $('#aic'), lab = $('#ail'); let busy = false, started = false, hurry = false, chain = Promise.resolve();
  const wait = ms => new Promise(r => setTimeout(r, calm || hurry ? 0 : ms)), down = () => { log.scrollTop = log.scrollHeight; };
  function setChips(L) { chips.replaceChildren(...L.map(t => { const b = E('button', '', t); b.type = 'button'; b.onclick = () => send(t); return b; })); chips.hidden = !L.length; down(); }
  async function say(r) {
    const m = E('div', 'am'), p = E('p'); m.append(p); log.append(m);
    for (const w of r.text.match(/\+998 \(\d\d\) [\d-]+[^\s]*[ \n]*|[^ \n]+[ \n]*/g) || []) { p.append(E('span', w[0] === '+' ? 'nw' : '', w)); if (!calm && !hurry) { down(); await wait(22); } }
    if (r.table) { const t = E('table'), h = E('tr'); ['Валюта', 'Покупка', 'Продажа'].forEach(x => { const c = E('th', '', x); c.scope = 'col'; h.append(c); }); t.append(h); r.table.forEach(x => { const tr = E('tr'); x.forEach(v => tr.append(E('td', '', v))); t.append(tr); }); m.append(t); }
    if (r.links && r.links.length) { const d = E('div', 'al'); r.links.forEach(([t, h], i) => { if (!/^(#|tel:|mailto:|https:)/.test(h)) return; const a = E('a', i ? '' : 'p', t); a.href = h; if (h[0] === '#') a.addEventListener('click', () => toggle(false, false)); d.append(a); }); m.append(d); }
    down();
  }
  function send(text) { text = text.trim(); if (!text) return; inp.value = ''; setChips([]); if (busy) hurry = true; chain = chain.then(() => run(text)); }
  async function run(text) {
    busy = true; hurry = false; setChips([]);
    const secret = /(?:\d[ -]?){15,18}\d/.test(text), shown = text.replace(/(?:\d[ -]?){15,18}\d/g, '•••• •••• •••• ••••'); log.append(E('div', 'um', shown)); down();
    const th = E('div', 'th'); th.setAttribute('aria-label', 'Капи думает'); th.append(E('i'), E('i'), E('i')); await wait(160); log.append(th); down(); let r;
    if (secret) { r = { text: 'Похоже на номер карты. Я скрыл его и не использую. Никогда не пишите номер, CVV и коды в чат. Если данные увидел кто-то чужой, позвоните 1340.', links: [CALL], chips: ['Потерял карту'] }; await wait(500); }
    else { try { r = window.KB_AI ? await window.KB_AI({ text, history: history.slice(-12), section: section() }) : null; } catch (e) { r = null; } if (!r || !r.text) { r = answer(text); await wait(520); } }
    history.push({ role: 'user', text: shown }, { role: 'assistant', text: r.text }); th.remove(); await say(r); setChips((r.chips || []).filter(c => c.toLowerCase() !== text.toLowerCase())); busy = false;
  }
  async function toggle(o, focus = true) {
    box.hidden = !o; fab.hidden = o; fab.setAttribute('aria-expanded', o); document.documentElement.classList.toggle('chat', o);
    if (o) { if (focus && matchMedia('(hover:hover)').matches) inp.focus({ preventScroll: true }); if (!started) { started = true; busy = true; await (chain = say({ text: 'Привет, я Капи! Расскажу про карты, вклады и кредиты, посчитаю обмен или найду нужный контакт. С чего начнём?' })); if (hurry) return; busy = false; } if (!busy && (!history.length)) setChips((SEC[section()] || SEC.top)[1]); down(); }
    else if (focus) fab.focus({ preventScroll: true });
  }
  fab.addEventListener('click', () => toggle(true)); $('#aix').addEventListener('click', () => toggle(false));
  form.addEventListener('submit', e => { e.preventDefault(); send(inp.value); });
  box.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); toggle(false); } });
  // глаза следят за курсором
  if (!calm && matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { [fab, box].forEach(el => { const v = el.querySelector('.kf'); if (!v || el.hidden) return; const r = v.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, d = Math.hypot(x, y) || 1, k = Math.min(1, d / 160) * 4; v.style.setProperty('--x', (x / d * k).toFixed(2) + 'px'); v.style.setProperty('--y', (y / d * k * .8).toFixed(2) + 'px'); }); }, { passive: true });
  fab.classList.add('hey'); setTimeout(() => fab.classList.remove('hey'), 6000);
  if (window.visualViewport) { const vv = visualViewport, fit = () => { const kb = Math.max(0, innerHeight - vv.height - vv.offsetTop); box.style.bottom = kb > 80 ? kb + 8 + 'px' : ''; box.style.maxHeight = kb > 80 ? vv.height - 16 + 'px' : ''; down(); }; vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
  let cur = ''; setInterval(() => { const s = section(); if (s !== cur) { cur = s; const t = (SEC[s] || SEC.top)[0]; if (lab.textContent !== t) lab.textContent = t; } }, 400);
  return { answer, reset: () => { topic = null; } };
}
