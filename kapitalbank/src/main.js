import { createFilm } from './film.js';
import { initChat } from './chat.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ch = $$('[data-ch]'), solid = $$('.solid,footer'), head = $('header');
const narrow = matchMedia('(max-width:899px)'), touch = matchMedia('(pointer:coarse)').matches;
let film = null;
try { film = createFilm($('#film'), { still: calm, lite: touch }); } catch (e) { document.documentElement.classList.add('nogl'); }

let geo = [], box = [], vh = 1;
function measure() { vh = $('.pin').offsetHeight || innerHeight; geo = ch.map((el, i) => { const t = el.offsetTop, len = Math.max(1, el.offsetHeight - vh); const nx = ch[i + 1]; return { t, len, gap: nx ? nx.offsetTop - t - el.offsetHeight > 4 : false }; }); box = solid.map(e => { const t = e.offsetTop; return [t, t + e.offsetHeight, e]; }); if (film) film.size(); }
function uAt(y) {
  for (let i = geo.length - 1; i >= 0; i--) { const g = geo[i]; if (y >= g.t || i === 0) {
    const p = (y - g.t) / g.len; if (p <= 1 || i === geo.length - 1) return i + .7 * clamp(p);
    const n = geo[i + 1]; if (g.gap) { const k = (y - (n.t - vh * 1.15)) / (vh * 1.15); return k <= 0 ? i + .7 : i + 1 - .08 * (1 - k); }
    return i + .7 + .3 * clamp((y - g.t - g.len) / (n.t - g.t - g.len));
  } } return 0;
}
const scrollToU = (i, p) => scrollTo({ top: geo[i].t + geo[i].len * p, behavior: calm ? 'auto' : 'smooth' });

// --- списки, которые ведёт прокрутка
const lists = $$('[data-steps]').map(el => { const c = ch.indexOf(el.closest('[data-ch]')), it = $$('li', el); it.forEach((li, i) => $('button', li).addEventListener('click', () => scrollToU(c, (i + .4) / it.length))); const bars = document.createElement('div'); bars.className = 'bars'; const fills = it.map((li, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', $('button', li).textContent); b.innerHTML = '<i><b></b></i>'; b.addEventListener('click', () => scrollToU(c, (i + .4) / it.length)); bars.append(b); return $('b', b); }); el.before(bars); return { c, it, fills, on: -1, pv: -1 }; });
const fig = { dep: $('#n-dep'), rep: $('#n-rep'), left: $('#n-left') };
const plural = n => n % 10 === 1 && n % 100 !== 11 ? 'платёж' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? 'платежа' : 'платежей';
function set(el, t) { if (el && el.textContent !== t) el.textContent = t; }
function ui(u) {
  ch.forEach((el, i) => { const d = u - i, o = film ? clamp((d + .2) / .12) * (i === ch.length - 1 ? 1 : 1 - clamp((d - .73) / .1)) : 1, c = $('.copy', el); c.style.opacity = o; c.style.visibility = o < .02 ? 'hidden' : 'visible'; });
  lists.forEach(l => { const p = clamp((u - l.c) / .7), n = Math.min(l.it.length - 1, p * l.it.length | 0); if (narrow.matches && Math.abs(p - l.pv) > .002) { l.pv = p; l.fills.forEach((f, i) => { f.style.transform = `scaleX(${clamp(p * l.it.length - i).toFixed(3)})`; }); } if (n !== l.on) { l.on = n; l.it.forEach((li, i) => { li.classList.toggle('on', i === n); $('button', li).setAttribute('aria-expanded', i === n); }); } });
  set(fig.dep, String(Math.round(4 + 12 * clamp((u - 3) / .5))));
  const n = Math.min(9, Math.max(1, Math.round(1.2 + 8.4 * clamp((u - 5) / .7 * 1.15) - .45))); set(fig.rep, String(n)); set(fig.left, `Осталось: ${12 - n} ${plural(12 - n)}`);
  let th = 'dark', bar = false; const Y = scrollY, sb = box.find(b => b[0] <= Y + 44 && b[1] > Y + 44), s = sb && sb[2];
  if (s) { th = s.dataset.t; bar = true; } else th = (u > 1.86 && u < 3.86) || (u > 6.86 && u < 9.76) ? 'light' : 'dark';
  if (head.dataset.t !== th) head.dataset.t = th; head.classList.toggle('bar', bar);
}
const dock = $('#dock'); let dk = -2;
function dockTo(u) { // действие текущей главы всегда под большим пальцем
  let i = -1; if (narrow.matches && !box.some(b => b[0] < scrollY + innerHeight - 60 && b[1] > scrollY + innerHeight - 60)) { const n = Math.floor(u + .16), d = u - n; if (d < .76 || n === ch.length - 1) i = n; }
  if (i === dk) return; dk = i; const src = i < 0 ? [] : $$('.copy .btn', ch[i]); dock.classList.remove('in'); dock.inert = !src.length; if (!src.length) return;
  dock.replaceChildren(...src.map(b => b.cloneNode(true))); void dock.offsetWidth; dock.classList.add('in');
}
let ly = 0, hid = false; addEventListener('scroll', () => { const y = scrollY, d = y - ly; if (Math.abs(d) < 8) return; ly = y; const h = narrow.matches && d > 0 && y > 160 && !head.classList.contains('open'); if (h !== hid) { hid = h; head.classList.toggle('up', h); } }, { passive: true });
let odd = 0, slow = 0, us = 0, last = 0, dirty = true, t0 = 0;
function frame(t) {
  requestAnimationFrame(frame); const raw = t - last, dt = Math.min(.05, (t - last) / 1000 || .016); last = t; if (!t0) t0 = t;
  const u = uAt(scrollY); const far = Math.abs(u - us) > 1.6; us = calm || far ? u : us + (u - us) * (1 - Math.exp(-dt * (touch ? 10 : 7))); if (Math.abs(u - us) < 1e-4) us = u;
  ui(us); dockTo(us); if (!film) return;
  const cover = box.some(b => b[0] <= scrollY && b[1] >= scrollY + innerHeight); if (cover || document.hidden) return;
  if (!calm) { const k = clamp((t - t0 - 250) / 1900); film.power(us > .6 ? 1 : k < .12 ? (k > .05 ? .35 : 0) : k < .2 ? .08 : .08 + .92 * (1 - Math.pow(1 - (k - .2) / .8, 3))); }
  if (touch && us === u && (odd ^= 1)) return; // на телефоне в покое хватает 30 кадров в секунду
  slow = clamp(slow + (raw > 30 && raw < 400 ? 1 : -1.5), 0, 60); if (slow > 45 && film.q > .5) { slow = 0; film.quality(film.q * .8); } // слабое устройство: снижаем чёткость, а не плавность
  film.draw(us, calm ? 0 : t / 1000);
}
addEventListener('resize', measure); new ResizeObserver(measure).observe(document.body);
if (matchMedia('(hover:hover)').matches && film) addEventListener('pointermove', e => film.pointer(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1), { passive: true });
measure(); us = uAt(scrollY); (film ? film.ready : Promise.resolve()).then(() => { document.documentElement.classList.add('ready'); requestAnimationFrame(frame); });
window.KB = { film, uAt, get geo() { return geo; }, ui };

// --- меню
const menu = $('#menu'), mb = $('#menub'); const tog = o => { menu.hidden = !o; mb.setAttribute('aria-expanded', o); mb.setAttribute('aria-label', o ? 'Закрыть меню' : 'Открыть меню'); document.documentElement.classList.toggle('locked', o); head.classList.toggle('open', o); if (o) menu.focus({ preventScroll: true }); };
mb.addEventListener('click', () => tog(menu.hidden)); addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { tog(false); mb.focus(); } });
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); const id = a.getAttribute('href').slice(1); if (!menu.hidden) tog(false); if (!id) return; const el = document.getElementById(id); if (!el) return; const i = ch.indexOf(el); i >= 0 ? scrollTo({ top: geo[i].t + (i ? geo[i].len * .25 : 0), behavior: calm ? 'auto' : 'smooth' }) : el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); });

// --- курс валют
const FX = [['USD', 'Доллар США', 12140, 12230], ['EUR', 'Евро', 12500, 13190], ['RUB', 'Российский рубль', 119, 145], ['GBP', 'Фунт стерлингов', 15030, 16160], ['CHF', 'Швейцарский франк', 13630, 14650], ['JPY', 'Японская иена', 63, 83], ['KZT', 'Казахстанский тенге', 25, 27]];
const f = n => Math.round(n).toLocaleString('ru-RU').replace(/\u00a0|\u202f/g, ' '); let cur = 0, sell = true, chn = 0;
const inp = $('#fxa'), out = $('#fxo'), body = $('#rates');
body.innerHTML = FX.map((r, i) => `<tr data-i="${i}"><th scope="row"><button type="button"><b>${r[0]}</b><span>${r[1]}</span></button></th><td></td><td></td></tr>`).join('');
function fx() {
  const has = chn === 0, r = FX[cur], v = +inp.value.replace(/\D/g, '') || 0; $('#fxf').textContent = sell ? r[0] : 'UZS'; $('#fxt').textContent = sell ? 'UZS' : r[0];
  const x = sell ? v * r[2] : v / r[3]; out.textContent = !has ? 'нет данных' : sell ? f(x) : x.toLocaleString('ru-RU', { maximumFractionDigits: 2 }); out.classList.toggle('nd', !has); out.style.fontSize = inp.style.fontSize = (n => n > 13 ? '.5em' : n > 9 ? '.68em' : '')(Math.max(out.textContent.length, inp.value.length));
  $('#fxn').textContent = !has ? 'Курсы для этого канала банк ещё не передал' : sell ? `Банк купит у вас ${r[0]} по ${f(r[2])} сум` : `Банк продаст вам ${r[0]} по ${f(r[3])} сум`;
  $$('tr', body).forEach((tr, i) => { tr.classList.toggle('on', i === cur); $('button', tr).setAttribute('aria-pressed', i === cur); const d = $$('td', tr); d[0].textContent = has ? f(FX[i][2]) : '–'; d[1].textContent = has ? f(FX[i][3]) : '–'; });
  $$('#fxtabs button').forEach((b, i) => b.setAttribute('aria-pressed', i === chn));
}
inp.addEventListener('input', () => { const v = inp.value.replace(/\D/g, '').slice(0, 9); inp.value = v ? f(+v) : ''; fx(); });
body.addEventListener('click', e => { const tr = e.target.closest('tr'); if (tr) { cur = +tr.dataset.i; fx(); } });
$('#fxs').addEventListener('click', () => { sell = !sell; inp.value = sell ? '100' : f(1000000); fx(); });
$$('#fxtabs button').forEach((b, i) => b.addEventListener('click', () => { chn = i; fx(); })); fx();
$('#send').addEventListener('click', () => { $('#sent').textContent = 'Это макет, заявка пока никуда не уходит'; });

// --- ассистент
const secs = [...ch, ...solid.filter(e => e.id)];
const section = () => { const y = innerHeight * .5; const s = secs.find(e => { const r = e.getBoundingClientRect(); return r.top <= y && r.bottom > y; }); return s ? s.id : 'top'; };
window.KB.chat = initChat({ FX, section, calm });

// --- язык
const lb = $('#lb'), ll = $('#ll'), lng = o => { ll.hidden = !o; lb.setAttribute('aria-expanded', o); };
lb.addEventListener('click', () => { lng(ll.hidden); if (!ll.hidden) $('[aria-pressed=true]', ll).focus({ preventScroll: true }); });
$$('button', ll).forEach(x => x.addEventListener('click', () => { $$('button', ll).forEach(y => y.setAttribute('aria-pressed', y === x)); $('span', lb).textContent = x.dataset.l; lb.setAttribute('aria-label', 'Язык: ' + x.firstChild.textContent); lng(false); lb.focus({ preventScroll: true }); }));
document.addEventListener('pointerdown', e => { if (!e.target.closest('.lang')) lng(false); }); addEventListener('keydown', e => { if (e.key === 'Escape' && !ll.hidden) { lng(false); lb.focus(); } });

// --- подвал: на телефоне аккордеон, на широком экране всё раскрыто
const fa = $$('.fa');
const faSet = (el, o) => { el.classList.toggle('on', o); const b = $('button', el), l = $('.fl', el); b.setAttribute('aria-expanded', o); l.inert = !o; };
const faMode = () => fa.forEach(el => { faSet(el, !narrow.matches); $('button', el).tabIndex = narrow.matches ? 0 : -1; }); faMode(); narrow.addEventListener('change', faMode);
fa.forEach(el => $('button', el).addEventListener('click', () => { if (!narrow.matches) return; const o = !el.classList.contains('on'); fa.filter(x => x.parentNode === el.parentNode).forEach(x => faSet(x, x === el && o)); }));
