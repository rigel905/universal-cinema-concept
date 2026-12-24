{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const ALL = [...FILMS, ...SOON], film = id => ALL.find(f => f.id === id);
const pic = f => f.still ? STILL[f.still] : 'img/' + f.p;
const nt = n => 'NT$' + n.toLocaleString('en-US');
const DATES = [['12/25', '週五'], ['12/26', '週六'], ['12/27', '週日'], ['12/28', '週一'], ['12/29', '週二'], ['12/30', '週三'], ['12/31', '週四']];
const day = d => d + ' ' + DATES.find(x => x[0] === d)[1];

/* 影廳：席數與類型取自官網。
   第 1 廳的第 1 到 8 排依官網 App 截圖：左 4、中 12、右 4，第 5、6 排間有橫走道，第 6、7 排只有中區，座號由右往左；第 9 排以後截圖看不到，依 238 席推估。
   無障礙座位 1 排 18、20 號依官網，截圖中不開放線上選位，也不計入 238 席。
   其他影廳沒有公開座位圖，排列為示意，總數相符，中央一條走道。 */
const TYPES = {
  big: { n: '大銀幕影廳', w: 15, pitch: 1.15, d: '四座，212 到 258 席。Harkness 大型銀幕與 Dolby 7.1 聲道，第 9 廳第 6、7 排有震動座椅。' },
  biz: { n: '商務影廳', w: 9, pitch: 1.5, d: '五座，62 到 71 席。進口沙發座椅，排距加大。' },
  art: { n: '精緻藝術影廳', w: 7, pitch: 1.2, d: '四座，39 到 59 席。放映藝術、獨立製片與得獎影片。' }
};
const std = (type, front, blk, more) => ({ type, rows: [front, ...Array(more).fill(blk)], gap: 1.8 }); // 首排與其餘每排的 [左, 右] 席數
const HALLS = {
  1: { type: 'big', rows: [...Array(5).fill([4, 12, 4]), [0, 12, 0], [0, 12, 0], ...Array(5).fill([4, 12, 4]), [2, 12, 2]], gap: 1.1, cross: 5, rtl: true, desk: ['1-18', '1-20'], known: 8 },
  7: std('big', [9, 9], [10, 10], 12), 9: std('big', [6, 6], [10, 10], 10), 10: std('big', [6, 6], [10, 10], 10),
  2: std('biz', [5, 6], [6, 6], 5), 3: std('biz', [5, 6], [6, 6], 5), 5: std('biz', [5, 5], [5, 6], 5), 6: std('biz', [5, 5], [5, 6], 5), 8: std('biz', [3, 4], [5, 6], 5),
  11: std('art', [3, 4], [4, 4], 5), 12: std('art', [3, 4], [4, 4], 4), 13: std('art', [4, 5], [5, 5], 5), 15: std('art', [4, 5], [4, 5], 5)
};
/* 展開成座位表：line[排-1] 由左到右，每席有座號 c、橫向位置 x（以座位寬計）、分區 b。左區靠右、右區靠左，都貼著走道 */
const hall = n => {
  const H = HALLS[n], desk = new Set(H.desk), blk = H.rows[0].map((_, i) => Math.max(...H.rows.map(w => w[i]))), last = blk.length - 1;
  const base = blk.map((_, i) => blk.slice(0, i).reduce((a, b) => a + b, 0) + i * H.gap), wide = base[last] + blk[last], sum = w => w.reduce((a, b) => a + b, 0);
  const line = H.rows.map(w => { const all = sum(w); let k = 0; return w.flatMap((m, b) => Array.from({ length: m }, (_, i) => { k++; return { c: H.rtl ? all + 1 - k : k, x: base[b] + (b === 0 ? blk[0] - m : b === last ? 0 : (blk[b] - m) / 2) + i + 1, b }; })); });
  return { ...H, n, desk, blk, base, wide, mid: (wide + 1) / 2, line, count: H.rows.length, total: sum(H.rows.map(sum)) - desk.size, T: TYPES[H.type] };
};
const seatAt = (h, r, c) => h.line[r - 1].find(s => s.c === c);
const colAt = (h, r, c) => seatAt(h, r, c).x;
const depth = (h, r) => r - 1 + (h.cross && r > h.cross ? 1 : 0); // 橫走道佔一排的深度

/* ---------- 放映廳 3D：從指定座位的實際幾何位置看銀幕 ---------- */
const U = 100;
const seatArt = amb => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 100"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#2a252c"/><stop offset=".5" stop-color="#141216"/><stop offset="1" stop-color="#0b0a0c"/></linearGradient></defs><path d="M3 100V24Q3 5 21 4H39Q57 5 57 24V100Z" fill="url(#g)"/><path d="M3.6 40V24Q3.6 5.600 21 4.600H39Q56.400 5.600 56.400 24V40" fill="none" stroke="${amb}" stroke-opacity=".75" stroke-width="1.100"/><path d="M12 100V34Q12 26 20 26H40Q48 26 48 34V100" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="1.200"/></svg>`)}")`;
const screenArt = f => f.still ? `<img src="${pic(f)}" alt="" style="object-position:${f.pos}">` : `<img class="bl" src="img/${f.p}" alt=""><img class="po" src="img/${f.p}" alt="">`;

function theater(el, h) {
  const T = h.T, W = T.w, H = W / 2.35, rise = .32, z0 = 4 + W * .25, yF = H / 2 + 1;
  const rowW = h.wide * .6 + 1.2, X = p => (p - h.mid) * .6, z = r => z0 + depth(h, r) * T.pitch, fl = r => yF - depth(h, r) * rise;
  const px = n => (n * U).toFixed(1) + 'px';
  const deep = z(h.count) + 4, side = Math.max(rowW, W) / 2 + 1;
  let rows = '';
  const tread = (r, x, w, dz = 0) => `<div class="tread" data-r="${r}" style="width:${px(w)};height:${px(T.pitch)};transform:translate3d(${px(x)},${px(fl(r) - dz * rise)},${px(z(r) + (dz - .5) * T.pitch)}) rotateX(90deg)"></div>`;
  h.line.forEach((seats, i) => {
    const r = i + 1;
    h.blk.forEach((m, b) => {
      if (b) rows += tread(r, X(h.base[b] - h.gap + .5), h.gap * .6);
      const own = seats.filter(s => s.b === b); if (own.length) rows += `<div class="seats" data-r="${r}" style="width:${px(own.length * .6)};height:100px;transform:translate3d(${px(X(own[0].x - .5))},${px(fl(r) - 1)},${px(z(r))})"></div>`;
    });
    if (r === h.cross) rows += tread(r, -h.wide * .3, h.wide * .6, 1);
  });
  el.innerHTML = `<div class="lens"><div class="world">
    <div class="wall" style="width:${px(deep)};height:${px(H + 4)};transform:translate3d(${px(-side)},${px(-H / 2 - 2.5)},0) rotateY(-90deg)"></div>
    <div class="wall" style="width:${px(deep)};height:${px(H + 4)};transform:translate3d(${px(side)},${px(-H / 2 - 2.5)},0) rotateY(-90deg)"></div>
    <div class="floor" style="width:${px(side * 2)};height:${px(z0)};transform:translate3d(${px(-side)},${px(yF)},0) rotateX(90deg)"></div>
    <div class="scr" style="width:${px(W)};height:${px(H)};transform:translate3d(${px(-W / 2)},${px(-H / 2)},0)"></div>${rows}</div></div>`;
  const lens = el.firstChild, world = lens.firstChild; let seat = [2, h.line[1][0].c];
  world.style.transition = 'none';
  const aim = () => {
    const [r, c] = seat, w = el.clientWidth; if (!w) return;
    const x = X(colAt(h, r, c)), y = fl(r) - 1.15, d = z(r);
    const P = w * (w < 600 ? .72 : .56);
    const yaw = Math.atan(x / d) * .8, pitch = -Math.atan(y / d) * .7;
    lens.style.perspective = P + 'px';
    world.style.transform = `translateZ(${P}px) rotateX(${(-pitch * 180 / Math.PI).toFixed(2)}deg) rotateY(${(-yaw * 180 / Math.PI).toFixed(2)}deg) translate3d(${px(-x)},${px(-y)},${px(-d)})`;
    el.querySelectorAll('[data-r]').forEach(s => s.style.opacity = +s.dataset.r < r ? 1 : 0);
    if (world.style.transition) requestAnimationFrame(() => requestAnimationFrame(() => world.style.transition = ''));
  };
  const ro = new ResizeObserver(aim); ro.observe(el);
  return {
    seat(r, c) { seat = [r, c]; aim(); return { d: Math.hypot(z(r), X(colAt(h, r, c))) }; },
    show(f) { el.querySelectorAll('.seats').forEach(s => s.style.backgroundImage = seatArt(f.amb)); el.querySelector('.scr').innerHTML = screenArt(f); },
    stop() { ro.disconnect(); }
  };
}

/* ---------- 首頁 ---------- */
const stars = FILMS.filter(f => f.still);
const amb = f => document.documentElement.style.setProperty('--amb', f.amb);
const meta = f => [f.g, f.m && `${Math.floor(f.m / 60)} 小時 ${f.m % 60} 分`, f.lang].filter(Boolean).join('，');
let heroFilm = stars[0], stage = null, date = '12/25';

const SHORT = { avengers: '末日崛起', dune: '沙丘', kaoliao: '高寮大劫', hunger: '飢餓遊戲', godzilla: '哥吉拉' };
function hero(f, moved) {
  heroFilm = f; amb(f); if (!stage) { $('#slab').style.backgroundImage = `url(${pic(f)})`; $('#slab').style.backgroundPosition = f.pos; }
  $('#ht').textContent = f.t; $('#hl').textContent = f.line; $('#hm').textContent = meta(f);
  $('#hb').href = '#film-' + f.id; $('#hy').href = 'https://www.youtube.com/watch?v=' + f.yt;
  $$('#reel button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f.id));
  stage?.show(f); stage?.preload(stars[(stars.indexOf(f) + 1) % stars.length]);
  if (moved && !calm) $('.herot').animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'ease-out' });
}
$('#reel').innerHTML = stars.map(f => `<button type="button" data-f="${f.id}" aria-label="${f.t}">${SHORT[f.id]}<i></i></button>`).join('');
$('#reel').onclick = e => { const b = e.target.closest('button'); if (b) hero(film(b.dataset.f), true); };
/* 自動輪播：選中按鈕底部的進度條跑完就換下一部；游標停在切換列、鍵盤聚焦或捲離首頁螢幕時暫停 */
{
  const reel = $('#reel'), hp = $('#hp'), why = new Set(), hold = (k, on) => { why[on ? 'add' : 'delete'](k); reel.classList.toggle('hold', why.size > 0); };
  hp.hidden = calm;
  reel.addEventListener('animationend', () => hero(stars[(stars.indexOf(heroFilm) + 1) % stars.length], true));
  reel.addEventListener('pointerenter', e => e.pointerType === 'mouse' && hold('mouse', true)); reel.addEventListener('pointerleave', () => hold('mouse', false));
  reel.addEventListener('focusin', e => hold('focus', e.target.matches(':focus-visible'))); reel.addEventListener('focusout', () => hold('focus', false));
  const seen = new IntersectionObserver(x => hold('away', !x[0].isIntersecting)); seen.observe($('#slab'));
  hp.onclick = () => { const on = !why.has('user'); hold('user', on); hp.classList.toggle('off', on); hp.setAttribute('aria-label', on ? '繼續輪播' : '暫停輪播'); };
}
stage = Stage($('#stage'), $('#slab'), $('#reel'), calm);
document.body.classList.toggle('nogl', !stage);
hero(heroFilm); lens($('header'));

const chip = (f, d, [t, h], on) => `<button type="button" data-go="${f.id}|${d}|${t}|${h}" ${on ? 'aria-pressed="true"' : ''} aria-label="${f.t} ${day(d)} ${t} 第 ${h} 廳"><b>${t}</b><small>${h} 廳</small></button>`;
const dateTabs = (ds, on) => ds.map(([d, w]) => `<button type="button" data-d="${d}" aria-pressed="${d === on}"><b>${d}</b>${w}</button>`).join('');
function program() {
  $('#dates').innerHTML = dateTabs(DATES, date);
  $('#list').innerHTML = FILMS.filter(f => f.days[date]).map(f => {
    const s = f.days[date], cut = s.length > 12 ? 11 : 12;
    return `<article class="row"><a class="pic" href="#film-${f.id}" tabindex="-1" aria-hidden="true"><img src="img/${f.p}" alt=""></a>
    <div><h3><a href="#film-${f.id}">${f.t}</a></h3><p class="en">${f.e}</p><p>${meta(f)}</p></div>
    <div class="times">${s.slice(0, cut).map(x => chip(f, date, x)).join('')}${s.length > cut ? `<a class="more" href="#film-${f.id}"><span>全部<br>${s.length} 場</span></a>` : ''}</div></article>`;
  }).join('') + (date === '12/31' ? '<p class="mute" style="padding:26px 0">擷取資料時，12/31 只開放這部片預售。</p>' : '');
}
$('#dates').onclick = e => { const b = e.target.closest('button'); if (b) { date = b.dataset.d; program(); $(`#dates [data-d="${date}"]`).focus({ preventScroll: true }); } };
program();

const md = f => f.rel.match(/\d+\/(\d+\/\d+)/)[1];
$('#strip').innerHTML = SOON.filter(f => f.id !== 'godzilla-bw').map(f => `<a href="#film-${f.id}"><img src="img/${f.p}" alt=""><b>${md(f)}</b><span>${f.t}</span></a>`).join('');
const slide = n => $('#strip').scrollBy({ left: n * $('#strip').clientWidth * .7, behavior: calm ? 'auto' : 'smooth' });
$('#sp').onclick = () => slide(-1); $('#sn').onclick = () => slide(1);

function plan(h) {
  const W = h.wide + 1, H = depth(h, h.count) + 3.4; let s = `<path d="M.8 .5Q${W / 2} -.1 ${W - .8} .5" fill="none" stroke="#efebe4" stroke-width=".16"/>`;
  h.line.forEach((row, i) => row.forEach(p => s += `<circle cx="${+p.x.toFixed(2)}" cy="${depth(h, i + 1) + 2.4}" r="${h.desk.has(`${i + 1}-${p.c}`) ? '.24" fill="none" stroke="#8d868f" stroke-width=".12' : '.3'}"/>`));
  return `<svg viewBox="0 0 ${W} ${H}" fill="#8d868f" role="img" aria-label="第 ${h.n} 廳座位圖，${h.total} 席">${s}</svg>`;
}
$('#plans').innerHTML = [1, 2, 11].map(n => { const h = hall(n); return `<article>${plan(h)}<h3>${h.T.n}</h3><p>${h.T.d}</p><p class="mute">圖為第 ${n} 廳，${h.total} 席。${h.known ? `前 ${h.known} 排依官網截圖，後面為推估，空心圓是無障礙座位` : '排列為示意'}</p></article>`; }).join('');

$('#newsl').innerHTML = NEWS.slice(0, 5).map(newsRow).join('');
$('#fct').innerHTML = CONTACTS.join('');

/* ---------- 電影頁 ---------- */
function filmPage(f, d) {
  const ds = DATES.filter(x => f.days[x[0]]); d = f.days[d] ? d : ds[0]?.[0]; amb(f);
  const groups = d ? Object.entries(TYPES).map(([k, T]) => [T, f.days[d].filter(s => HALLS[s[1]].type === k)]).filter(g => g[1].length) : [];
  const facts = [['分級', f.g || '官網未標示'], ['片長', f.m && `${f.m} 分鐘`], ['語言', f.lang], ['上映', f.rel], ['導演', f.dir], ['演出', f.cast]].filter(x => x[1]);
  $('#film').innerHTML = `<div class="fhero ${f.still ? '' : 'bl'}"><img src="${pic(f)}" alt="" style="object-position:${f.pos ? f.pos.replace(/ (\d+)/, (_, y) => ' ' + Math.max(0, y - 30)) : '50% 30%'}"></div>
  <section class="band finfo"><img src="img/${f.p}" alt="${f.t} 海報"><div class="txt"><h1 tabindex="-1">${f.t}</h1><p class="mute">${f.e}</p>${f.line ? `<p class="lead">${f.line}</p>` : ''}<p>${f.story}</p><div class="herob"><a class="ghost" href="https://www.youtube.com/watch?v=${f.yt}">看預告</a>${f.gift ? '<a class="ghost" href="#news-6437">購票贈禮</a>' : ''}</div></div>
  <dl>${facts.map(x => `<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join('')}</dl></section>
  <section class="band"><div class="head"><h2>${d ? '選場次' : '場次'}</h2></div>${d ? `<div class="dates scroll" role="group" aria-label="選擇日期">${dateTabs(ds, d)}</div>
  ${groups.map(([T, s]) => `<div class="grp"><div><h3>${T.n}</h3></div><div class="times">${s.map(x => chip(f, d, x)).join('')}</div></div>`).join('')}` : `<p class="mute">${f.id === 'spirited-special' ? '12 月 27 日 13:10，只在現場售票，不開放線上選位。' : '擷取資料時，官網還沒有列出這部片的場次。'}</p>`}</section>`;
  if (d) $('#film .dates').onclick = e => { const b = e.target.closest('button'); if (b) { date = b.dataset.d; filmPage(f, date); $(`#film [data-d="${date}"]`).focus({ preventScroll: true }); } };
}

/* ---------- 全部影片 ---------- */
const NOW = new Set(['avengers', 'dune', 'godzilla-bw', 'cat', 'kaoliao', 'sakura', 'hexed', 'hunger', 'conan', 'godzilla']), PRE = new Set(['spirited', 'mayday']);
const FILTER = [['全部', () => true], ['熱映中', f => NOW.has(f.id)], ['即將上映', f => !NOW.has(f.id)], ['已開放預售', f => PRE.has(f.id)], ['闔家觀賞', f => f.g === '普遍級']];
let pick = 0;
function filmsPage() {
  const list = ALL.filter(FILTER[pick][1]).sort((a, b) => NOW.has(b.id) - NOW.has(a.id) || (NOW.has(a.id) ? 0 : new Date(a.rel.slice(0, a.rel.indexOf('（'))) - new Date(b.rel.slice(0, b.rel.indexOf('（')))));
  $('#page').innerHTML = `<div class="phead"><h1 tabindex="-1">全部影片</h1><p>熱映 ${NOW.size} 部，即將上映 ${ALL.length - NOW.size} 部。</p></div>
  <div class="seg scroll" role="group" aria-label="篩選影片" id="flt">${FILTER.map(([t, fn], i) => `<button type="button" data-i="${i}" aria-pressed="${i === pick}">${t} ${ALL.filter(fn).length}</button>`).join('')}</div>
  <div class="wall26">${list.map(f => `<a href="#film-${f.id}"><img src="img/${f.p}" alt=""><b>${f.t}</b><span class="mute">${NOW.has(f.id) ? '熱映中' : md(f) + ' 上映'}，${[f.g, f.lang.replace('版', '')].filter(Boolean).join('，')}</span></a>`).join('')}</div>`;
  $('#flt').onclick = e => { const b = e.target.closest('button'); if (b) { pick = +b.dataset.i; filmsPage(); $(`#flt [data-i="${pick}"]`).focus({ preventScroll: true }); } };
}

/* ---------- 訂票 ---------- */
const STEPS = ['場次', '選位', '票種', '餐飲', '電子票'], MAX = 8;
const FOOD = [['setA', 'A 雙人分享餐', '大爆米花、中杯冷飲兩杯', 170], ['setB', 'B 爆米花獨享餐', '中爆米花、中杯冷飲', 100], ['setC', 'C 熱狗堡套餐', '熱狗堡、中杯冷飲', 100], ['setD', 'D 吉拿棒套餐', '吉拿棒、中杯冷飲', 100], ['popL', '爆米花 大', '85oz，鹹、甜或綜合', 110], ['popM', '爆米花 中', '46oz，鹹、甜或綜合', 70], ['cold', '冷飲 中杯', '可樂、七喜、檸檬茶等，現場選', 40], ['coffee', '美式咖啡', '熱 300ml 或冰 500ml', 60], ['doom', '環球末日套餐', '單人爆米花、飲料與末日博士造型杯，憑票根加購', 299], ['sand', '厄拉科斯流沙杯', '流沙杯與《命運對峙》海報', 339]];
let S = window.claude?.hot?.data?.S || store.get('book');
window.claude?.hot?.snapshot?.(() => ({ S }));
let bookTh = null, mapSize = null;

function begin(id, d, t, h) { const same = S && S.f === id && S.d === d && S.t === t && S.h === +h && S.step < 4; S = same ? { ...S, step: 1 } : { f: id, d, t, h: +h, seats: [], n: S?.n || 2, tk: {}, food: S && S.step < 4 ? S.food : {}, step: 1 }; if (location.hash === '#book') { book(); scrollTo(0, 0); } else location.hash = 'book'; }
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) begin(...b.dataset.go.split('|')); });

/* 已售座位：依場次固定亂數，偏好中後排 */
function sold(s) {
  const h = hall(s.h), out = new Set(); let x = 7; for (const c of s.f + s.d + s.t + s.h) x = (x * 31 + c.charCodeAt(0)) >>> 0;
  const rnd = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296, fill = .12 + rnd() * .4;
  h.line.forEach((row, i) => h.blk.forEach((_, b) => { const own = row.filter(p => p.b === b), r = i + 1;
    for (let k = 0; k < own.length; k += 2) {
      const near = 1.5 - Math.abs(r / h.count - .68) * 1.7 - Math.abs(own[k].x - h.mid) / h.wide * .9;
      if (r > 1 && rnd() < fill * near) own.slice(k, k + 2).forEach(p => out.add(r + '-' + p.c));
    } }));
  return out;
}
/* 一般人會想要的座位：中後排、置中、相連；人數超過一區才跨走道 */
function best(h, taken, n) {
  let top = null;
  h.line.forEach((row, i) => { if (i) for (let k = 0; k + n <= row.length; k++) {
    const run = row.slice(k, k + n), split = run[0].b !== run[n - 1].b;
    if (run.some(p => taken.has(`${i + 1}-${p.c}`))) continue;
    const score = Math.abs(i + 1 - h.count * .68) * 1.6 + Math.abs((run[0].x + run[n - 1].x) / 2 - h.mid) + (split ? 30 : 0);
    if (!top || score < top.score) top = { score, split, seats: run.map(p => [i + 1, p.c]) };
  } });
  return top;
}
/* 票價取自官網 2D 票價欄；片長 2 小時 30 分以上加 10 元，3 小時以上加 20 元 */
function prices(s) {
  const f = film(s.f), up = f.m >= 180 ? 20 : f.m >= 150 ? 10 : 0, off = s.t <= '12:00' || s.t >= '23:00';
  return [off ? ['base', '早午夜場票', '中午 12 點前或晚間 11 點後的場次', 230] : ['base', '全票', '一般成人', 260],
    !off && ['stu', '優待票', '學生、軍警，或年滿 12 歲的孩童', 240], ['mem', '會員票', '每卡每日限購 4 張', 200, 4],
    f.g !== '限制級' && ['kid', '兒童票', f.g === '保護級' ? '6 歲以上未滿 12 歲，未滿 6 歲不得觀賞' : '2 歲以上未滿 12 歲', 200], ['care', '愛心票', '65 歲以上、身心障礙人士與必要陪同者', 130]
  ].filter(Boolean).map(x => ({ k: x[0], n: x[1], d: x[2], p: x[3] + up, max: x[4] || MAX }));
}
function bill(s) {
  const P = prices(s), other = P.slice(1).reduce((a, p) => a + (s.tk[p.k] || 0), 0);
  const tk = P.map((p, i) => ({ ...p, q: i ? s.tk[p.k] || 0 : s.seats.length - other }));
  const fd = FOOD.map(x => ({ n: x[1], p: x[3], q: s.food[x[0]] || 0 }));
  return { tk, fd, sum: [...tk, ...fd].reduce((a, x) => a + x.p * x.q, 0) };
}
const seatText = s => { const by = {}; [...s.seats].sort((a, b) => a[0] - b[0] || a[1] - b[1]).forEach(([r, c]) => (by[r] ||= []).push(c)); return Object.entries(by).map(([r, c]) => `${r} 排 ${c.join('、')} 號`).join('，'); };
const stepper = (k, q, lo, hi, n) => `<div class="stp"><button type="button" data-k="${k}" data-v="-1" aria-label="減少${n}" ${q <= lo ? 'disabled' : ''}>−</button><output aria-label="${n}數量">${q}</output><button type="button" data-k="${k}" data-v="1" aria-label="增加${n}" ${q >= hi ? 'disabled' : ''}>＋</button></div>`;

function summary() {
  const f = film(S.f), B = bill(S), n = S.seats.length;
  const li = [...B.tk, ...B.fd].filter(x => x.q > 0).map(x => `<li><span>${x.n} × ${x.q}</span><span>${nt(x.p * x.q)}</span></li>`).join('');
  const lab = ['選位', n ? '選票種' : '請先選位', '加點餐飲', '產生示範票'][S.step];
  $('.sum').innerHTML = `<h3>${f.t}</h3><p class="sub mute">${day(S.d)} ${S.t}，第 ${S.h} 廳${n ? '，' + seatText(S) : ''}</p><ul>${li || '<li class="mute">還沒選座位</li>'}</ul><div class="tot"><span>合計</span><b aria-live="polite">${nt(B.sum)}</b></div><button class="btn" type="button" id="next" ${S.step === 1 && !n ? 'disabled' : ''}>${lab}</button>`;
  $('#next').onclick = () => go(S.step + 1);
  $$('.steps button').forEach((b, i) => b.disabled = S.step === 4 ? i !== 4 : i > 1 && !n || i === 4);
  store.set('book', S);
}
function go(i) { S.step = i; book(); scrollTo(0, 0); $('#book h1')?.focus({ preventScroll: true }); }

function book() {
  if (!S || !film(S.f)?.days[S.d]) { location.replace('#program'); return; }
  const f = film(S.f), h = hall(S.h), el = $('#book'); amb(f); bookTh?.stop(); bookTh = null;
  el.innerHTML = `<div class="steps scroll" role="group" aria-label="訂票步驟">${STEPS.map((s, i) => `<button type="button" ${i === S.step ? 'aria-current="step"' : ''}>${s}</button>`).join('')}</div><div id="pane"></div>${S.step < 4 ? '<aside class="sum" aria-label="訂單摘要"></aside>' : ''}`;
  $$('.steps button').forEach((b, i) => b.onclick = () => i !== S.step && go(i));
  const pane = $('#pane');
  if (S.step === 0) {
    const show = d => {
      pane.innerHTML = `<h1 tabindex="-1">換個場次</h1><div class="dates scroll" style="margin:24px 0">${dateTabs(DATES.filter(x => f.days[x[0]]), d)}</div><div class="times">${f.days[d].map(x => chip(f, d, x, d === S.d && x[0] === S.t && x[1] === S.h)).join('')}</div>`;
      $('#pane .dates').onclick = e => { const b = e.target.closest('button'); if (b) show(b.dataset.d); };
    }; show(S.d);
  }
  if (S.step === 1) seats(pane, f, h);
  if (S.step === 2) tickets(pane);
  if (S.step === 3) food(pane);
  document.body.classList.toggle('ordering', S.step < 4);
  if (S.step === 4) { done(pane, f); $$('.steps button').forEach((b, i) => b.disabled = i !== 4); store.set('book', S); } else summary();
}

function seats(pane, f, h) {
  const taken = sold(S), vib = r => h.n === 9 && (r === 6 || r === 7);
  S.seats = S.seats.filter(([r, c]) => h.line[r - 1] && seatAt(h, r, c) && !h.desk.has(`${r}-${c}`) && !taken.has(`${r}-${c}`));
  const blank = k => '<span class="sp"></span>'.repeat(k);
  const btn = (r, c) => {
    const id = `${r}-${c}`, desk = h.desk.has(id), w = desk || (!h.desk.size && r === 1 && c > h.line[0].length - 2), off = desk || taken.has(id);
    return `<button type="button" class="st${vib(r) ? ' v' : ''}${w ? ' w' : ''}" data-s="${id}" aria-label="${r} 排 ${c} 號${w ? '，輪椅席' : ''}${vib(r) ? '，震動座椅' : ''}${desk ? '，請洽櫃台' : off ? '，已售' : ''}" aria-pressed="false" ${off ? 'disabled' : ''}>${c}</button>`;
  };
  const m = h.line.map((row, i) => `<div class="sr">${h.blk.map((full, b) => { const own = row.filter(p => p.b === b), gap = full - own.length, left = b === 0 ? gap : b === h.blk.length - 1 ? 0 : gap >> 1;
    return `${b ? `<i>${i + 1}</i>` : ''}${blank(left)}${own.map(p => btn(i + 1, p.c)).join('')}${blank(gap - left)}`; }).join('')}</div>${i + 1 === h.cross ? '<div class="xa">走道</div>' : ''}`).join('');
  pane.innerHTML = `<div class="view"><div class="th"></div><p><span id="vt" aria-live="polite"></span><span class="mute">示意視角</span></p></div>
  <div class="pick"><h1 tabindex="-1" style="font-size:1.6rem;margin-right:auto">第 ${h.n} 廳，${h.total} 席</h1><span id="party"></span><button type="button" class="ghost" id="auto">幫我挑</button><button type="button" class="ghost" id="zoom" aria-pressed="false" hidden>放大座位圖</button></div><p class="msg" id="msg" role="status"></p>
  <div class="map"><div class="mapin" style="--g:${h.gap}"><div class="sl">銀幕</div>${m}</div></div>
  <div class="key"><span><i class="st"></i>可選</span><span><i class="st" style="background:var(--red)"></i>已選</span><span><i class="st" style="background:none;box-shadow:inset 0 0 0 1px #57515a"></i>已售</span>${h.n === 9 ? '<span><i class="st v"></i>震動座椅</span>' : ''}<span>♿︎ 輪椅席（${h.desk.size ? '請洽櫃台' : '位置示意'}）</span></div>${h.known ? `<p class="mute fine" style="margin-top:12px">第 1 到 ${h.known} 排依官網 App 截圖排列，座號由右往左；第 ${h.known + 1} 排以後為推估。</p>` : ''}`;
  bookTh = theater(pane.querySelector('.th'), h); bookTh.show(f);
  const look = (r, c, mine) => { const v = bookTh.seat(r, c); $('#vt').textContent = `${mine ? '' : '預覽 '}${r} 排 ${c} 號，離銀幕約 ${Math.round(v.d)} 公尺`; };
  const paint = () => { const on = new Set(S.seats.map(x => x.join('-'))); $$('#pane .map .st').forEach(b => b.setAttribute('aria-pressed', on.has(b.dataset.s))); summary(); };
  const party = () => { $('#party').innerHTML = stepper('n', S.n, 1, MAX, '人數').replace('</output>', ' 位</output>'); };
  const msg = t => $('#msg').textContent = t;
  $('#party').onclick = e => { const b = e.target.closest('button'); if (b) { S.n += +b.dataset.v; party(); store.set('book', S); } };
  $('#auto').onclick = () => { const p = best(h, taken, S.n); if (!p) return msg(`這場沒有 ${S.n} 個相連的座位，可以減少人數或自己分開選。`); S.seats = p.seats; S.tk = {}; msg(p.split ? '同一區坐不下，這幾個座位隔著走道。' : ''); paint(); look(...p.seats[(n => (n - 1) >> 1)(p.seats.length)], true); };
  $('#pane .mapin').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const [r, c] = b.dataset.s.split('-').map(Number), i = S.seats.findIndex(x => x[0] === r && x[1] === c);
    if (i >= 0) S.seats.splice(i, 1); else if (S.seats.length >= MAX) return msg(`一次最多選 ${MAX} 個座位。`); else S.seats.push([r, c]);
    S.tk = {}; if (S.seats.length > S.n) { S.n = S.seats.length; party(); } msg(''); paint(); look(r, c, i < 0);
  };
  $('#pane .mapin').onkeydown = e => {
    const go = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key], b = e.target.closest('.st'); if (!go || !b) return; e.preventDefault();
    let [r, c] = b.dataset.s.split('-').map(Number), i = r - 1, k = h.line[i].findIndex(p => p.c === c), t; const x = h.line[i][k].x;
    do { i += go[0]; const row = h.line[i]; if (!row) return; k = go[0] ? row.reduce((a, p, j) => Math.abs(p.x - x) < Math.abs(row[a].x - x) ? j : a, 0) : k + go[1]; if (!row[k]) return; t = $(`#pane [data-s="${i + 1}-${row[k].c}"]`); } while (t.disabled);
    t.focus();
  };
  party(); paint();
  const s0 = S.seats[0] || best(h, taken, 1)?.seats[0] || [2, h.line[1][0].c]; look(...s0, !!S.seats.length);
  /* 座位圖預設縮放到看得見整個廳；縮太小時（手機看大廳）提供放大，放大後左右滑動 */
  const mp = $('#pane .map'), inner = $('#pane .mapin'), zoom = $('#zoom'), cols = h.blk.reduce((a, b) => a + b, 0), aisles = h.blk.length - 1; let big = false;
  const size = () => {
    const w = mp.clientWidth; if (!w) return; const full = Math.min(innerWidth < 601 ? 32 : 34, (w - (cols + aisles - 1) * 3 - 2) / (cols + aisles * h.gap));
    zoom.hidden = full >= 26; const on = big && !zoom.hidden; inner.style.setProperty('--s', (on ? 34 : Math.floor(full * 10) / 10) + 'px'); inner.classList.toggle('tiny', !on && full < 26);
    zoom.textContent = on ? '看整個廳' : '放大座位圖'; zoom.setAttribute('aria-pressed', on);
    const at = $('#pane .st[aria-pressed=true]'); mp.scrollLeft = at && on ? at.offsetLeft - mp.offsetLeft - w / 2 + 17 : (mp.scrollWidth - w) / 2;
  };
  zoom.onclick = () => { big = !big; size(); }; size(); mapSize?.disconnect(); mapSize = new ResizeObserver(size); mapSize.observe(mp);
}

function tickets(pane) {
  const draw = foc => {
    const B = bill(S), left = B.tk[0].q;
    pane.innerHTML = `<h1 tabindex="-1">${S.seats.length} 個座位，票種怎麼分？</h1><p class="mute" style="margin:10px 0 18px">優惠票入場時需出示證件。其餘座位自動算${B.tk[0].n}。</p>` + B.tk.map((t, i) => `<div class="ln"><div><h3>${t.n}</h3><p class="mute">${t.d}</p></div><em>${nt(t.p)}</em>${i ? stepper(t.k, t.q, 0, Math.min(t.max, t.q + left), t.n) : `<div class="stp"><output class="auto">${t.q} 張</output></div>`}</div>`).join('');
    if (foc) (pane.querySelector(foc + ':not(:disabled)') || pane.querySelector(foc.split('[data-v')[0] + ':not(:disabled)'))?.focus();
  };
  pane.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; S.tk[b.dataset.k] = (S.tk[b.dataset.k] || 0) + +b.dataset.v; draw(`[data-k=${b.dataset.k}][data-v="${b.dataset.v}"]`); summary(); };
  draw();
}
function food(pane) {
  const draw = foc => {
    pane.innerHTML = `<h1 tabindex="-1">要帶點什麼進場？</h1><p class="mute" style="margin:10px 0 18px">可以略過。價格取自官網價目表，<a href="#food">看完整菜單</a>。</p>` + FOOD.map(x => `<div class="ln"><div><h3>${x[1]}</h3><p class="mute">${x[2]}</p></div><em>${nt(x[3])}</em>${stepper(x[0], S.food[x[0]] || 0, 0, 9, x[1])}</div>`).join('');
    if (foc) (pane.querySelector(foc + ':not(:disabled)') || pane.querySelector(foc.split('[data-v')[0] + ':not(:disabled)'))?.focus();
  };
  pane.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; S.food[b.dataset.k] = (S.food[b.dataset.k] || 0) + +b.dataset.v; draw(`[data-k=${b.dataset.k}][data-v="${b.dataset.v}"]`); summary(); };
  draw();
}
function done(pane, f) {
  const B = bill(S), [hh, mm] = S.t.split(':').map(Number), end = hh * 60 + mm + f.m, p2 = n => String(n).padStart(2, '0');
  let x = 3; const bars = Array.from({ length: 46 }, (_, i) => { x = (x * 37 + S.t.charCodeAt(i % 5) + i) % 97; return `<i style="flex:${1 + x % 4};${i % 2 ? 'opacity:0' : ''}"></i>`; }).join('');
  pane.style.gridColumn = '1/-1';
  pane.innerHTML = `<h1 tabindex="-1" style="margin-bottom:24px">燈暗之前見</h1><article class="tk"><img class="im" src="${pic(f)}" alt="" style="object-position:${f.pos || '50% 25%'}">
  <div class="a"><h2>${f.t}</h2><dl>${[['日期', day(S.d)], ['開演', S.t], ['影廳', `第 ${S.h} 廳`]].map(a => `<div><dt>${a[0]}</dt><dd>${a[1]}</dd></div>`).join('')}</dl><dl style="grid-template-columns:1fr"><div><dt>座位</dt><dd>${seatText(S)}</dd></div></dl></div>
  <div class="b"><p>${[...B.tk, ...B.fd].filter(t => t.q > 0).map(t => `${t.n} × ${t.q}`).join('<br>')}<br>合計 ${nt(B.sum)}</p><p>散場約 ${p2(Math.floor(end / 60) % 24)}:${p2(end % 60)}</p><div><div class="bar" aria-hidden="true">${bars}</div><b>示範票，無法入場</b></div></div></article>
  <p class="mute" style="margin-bottom:20px">沒有產生任何真實訂單，也沒有扣款。</p><div class="two"><button type="button" class="btn" id="again">再走一次</button><a class="ghost" href="https://www.u-movie.com.tw/cinema/">到官網訂票</a></div>`;
  $('#again').onclick = () => { S = null; store.set('book', null); location.hash = 'program'; };
}

/* ---------- 路由 ---------- */
const ALIAS = { partners: 'contact', food: 'price' };
function route(first) {
  const k = location.hash.slice(1), f = k.startsWith('film-') && film(k.slice(5)), pg = ALIAS[k] || k, v = f ? 'film' : k === 'book' ? 'book' : k === 'films' || PAGES[pg] ? 'page' : 'home';
  ['home', 'film', 'book', 'page'].forEach(x => $('#' + x).hidden = x !== v); sheet(false);
  $$('header nav a').forEach(a => { const h = a.hash.slice(1), on = h === pg || h === PAGES[pg]?.up || (h === 'member' && pg === 'points'); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  if (v !== 'book') { bookTh?.stop(); bookTh = null; document.body.classList.remove('ordering'); }
  if (v === 'film') { filmPage(f, date); scrollTo(0, 0); }
  if (v === 'book') { book(); scrollTo(0, 0); }
  if (v === 'page') {
    if (k === 'films') { amb({ amb: '#3f7fd0' }); filmsPage(); } else { amb(PAGES[pg]); $('#page').innerHTML = pageHTML(pg); }
    const at = pg !== k && $('#page #' + k), cur = $('#page .tabs [aria-current]'); if (cur) cur.parentNode.scrollLeft = cur.offsetLeft - 60; at ? at.scrollIntoView() : scrollTo(0, 0);
  }
  if (v === 'home') { amb(heroFilm); const t = k && k !== 'home' && $('#home #' + CSS.escape(k)); t ? t.scrollIntoView() : scrollTo(0, 0); }
  if (first !== true && v !== 'home') $(`#${v} h1`)?.focus({ preventScroll: true });
}
/* 票價頁：依片長切換加價 */
$('#page').addEventListener('click', e => { const b = e.target.closest('#len button'); if (!b) return; $$('#len button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#prows').innerHTML = ticketRows(+b.dataset.up); });
/* 手機選單 */
function sheet(on) { $('#sheet').hidden = !on; $('#menu').setAttribute('aria-expanded', on); }
$('#menu').onclick = () => sheet($('#sheet').hidden);
document.addEventListener('click', e => { if (!e.target.closest('#sheet,#menu') || e.target.closest('#sheet a')) sheet(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheet').hidden) { sheet(false); $('#menu').focus(); } });
addEventListener('hashchange', route);
if (S === undefined) S = null;
route(true);

/* 字級 */
const SZ = ['標準', '大', '特大']; let fz = 0; try { fz = +localStorage.getItem('fz') || 0; } catch {}
const size = () => { document.documentElement.dataset.f = fz; $$('.fontv').forEach(x => x.textContent = SZ[fz]); $$('.font').forEach(x => x.setAttribute('aria-label', '文字大小：' + SZ[fz] + '，點一下切換')); };
$$('.font').forEach(x => x.onclick = () => { fz = (fz + 1) % 3; try { localStorage.setItem('fz', fz); } catch {} size(); }); size();

/* 入場：燈暗、銀幕亮起，每次造訪一次 */
if (!calm && !store.get('seen') && !location.hash) {
  store.set('seen', 1); const i = $('#intro'), end = () => { i.hidden = true; document.body.classList.remove('opening'); };
  stage?.intro(.9);
  i.hidden = false; document.body.classList.add('opening'); const t = setTimeout(end, 2400);
  const skip = () => { clearTimeout(t); stage?.skip(); end(); }; i.querySelector('button').onclick = skip; addEventListener('keydown', skip, { once: true }); addEventListener('wheel', skip, { once: true, passive: true });
}
}
