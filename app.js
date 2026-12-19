{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Shabbat'];
const WDHE = ['יום ראשון', 'יום שני', 'יום שלישי', 'יום רביעי', 'יום חמישי', 'יום שישי', 'שבת'];
const GM = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const BASEHE = {'Rosh Hashanah': 'ראש השנה', 'Sukkot': 'סוכות', 'Chanukah': 'חנוכה', 'Pesach': 'פסח', 'Shavuot': 'שבועות'};
const RANK = {major: 6, fast: 5, modern: 4, minor: 3, cm: 2, rc: 1, erev: 0};
const timeFmt = new Intl.DateTimeFormat(undefined, {hour: 'numeric', minute: '2-digit'});

const localRd = d => HC.g2rd(d.getFullYear(), d.getMonth() + 1, d.getDate());
const msOf = (rd, hour) => { const g = HC.rd2g(rd), t = new Date(2000, g.m - 1, g.d, hour); t.setFullYear(g.y); return t.getTime(); };
const gLong = rd => { const g = HC.rd2g(rd); return `${WD[HC.dow(rd)]} ${g.d} ${GM[g.m - 1]} ${g.y}`; };
const WDS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Shabbat'];
const gShort = (rd, year) => { const g = HC.rd2g(rd); return `${WDS[HC.dow(rd)]} ${g.d} ${GM[g.m - 1].slice(0, 3)}` + (year ? ' ' + g.y : ''); };
const hEn = rd => { const h = HC.rd2h(rd); return `${h.d} ${HC.monthName(h.y, h.m)} ${h.y}`; };
const hHe = rd => { const h = HC.rd2h(rd); return `${HC.heNum(h.d)} ב${HC.monthName(h.y, h.m, true)} ${HC.heYear(h.y)}`; };
const iso = rd => { const g = HC.rd2g(rd); return `${String(g.y).padStart(4, '0')}-${String(g.m).padStart(2, '0')}-${String(g.d).padStart(2, '0')}`; };

// The moon as seen from the northern hemisphere: lit on the right while waxing
function moonSvg(frac, waxing, cls, label) {
  let lit = '';
  if (frac > 0.995) lit = '<circle cx="50" cy="50" r="48" style="fill:var(--moon)"/>';
  else if (frac > 0.005) {
    const rx = (48 * Math.abs(1 - 2 * frac)).toFixed(2), ls = waxing ? 1 : 0, ts = (frac < 0.5) === waxing ? 0 : 1;
    lit = `<path d="M50 2A48 48 0 0 ${ls} 50 98A${rx} 48 0 0 ${ts} 50 2Z" style="fill:var(--moon)"/>`;
  }
  return `<svg class="${cls || ''}" viewBox="0 0 100 100" role="img" aria-label="${esc(label || '')}"><circle cx="50" cy="50" r="48" style="fill:var(--dark)"/>${lit}<circle cx="50" cy="50" r="48.5" style="fill:none;stroke:var(--line2x);stroke-width:1"/></svg>`;
}
const MINI = [[0, true], [0.5, true], [1, true], [0.5, false]];

const now = new Date(), todayRd = localRd(now);
let israel = false;
try { israel = localStorage.getItem('hc-place') === 'israel'; } catch (e) {}
let sel = todayRd, view = HC.rd2h(todayRd);

// ---- Candle lighting and nightfall ----
// [name, region, latitude, longitude, time zone, minutes before sunset for candle lighting]
const CITIES = [
  ['Jerusalem', 'Israel', 31.778, 35.235, 'Asia/Jerusalem', 40], ['Tel Aviv', 'Israel', 32.085, 34.782, 'Asia/Jerusalem', 18],
  ['Haifa', 'Israel', 32.794, 34.99, 'Asia/Jerusalem', 30], ['Beersheba', 'Israel', 31.252, 34.791, 'Asia/Jerusalem', 18],
  ['New York', 'North America', 40.713, -74.006, 'America/New_York', 18], ['Los Angeles', 'North America', 34.052, -118.244, 'America/Los_Angeles', 18],
  ['Chicago', 'North America', 41.878, -87.63, 'America/Chicago', 18], ['Miami', 'North America', 25.762, -80.192, 'America/New_York', 18],
  ['Toronto', 'North America', 43.653, -79.383, 'America/Toronto', 18], ['Montreal', 'North America', 45.502, -73.567, 'America/Toronto', 18],
  ['Mexico City', 'Latin America', 19.433, -99.133, 'America/Mexico_City', 18], ['Georgetown', 'Latin America', 6.801, -58.155, 'America/Guyana', 18],
  ['Buenos Aires', 'Latin America', -34.604, -58.382, 'America/Argentina/Buenos_Aires', 18], ['São Paulo', 'Latin America', -23.551, -46.633, 'America/Sao_Paulo', 18],
  ['London', 'Europe', 51.507, -0.128, 'Europe/London', 18], ['Manchester', 'Europe', 53.481, -2.243, 'Europe/London', 18],
  ['Paris', 'Europe', 48.857, 2.352, 'Europe/Paris', 18], ['Antwerp', 'Europe', 51.219, 4.403, 'Europe/Brussels', 18],
  ['Berlin', 'Europe', 52.52, 13.405, 'Europe/Berlin', 18], ['Rome', 'Europe', 41.903, 12.496, 'Europe/Rome', 18],
  ['Budapest', 'Europe', 47.498, 19.04, 'Europe/Budapest', 18], ['Moscow', 'Europe', 55.756, 37.617, 'Europe/Moscow', 18],
  ['Dubai', 'Asia', 25.205, 55.271, 'Asia/Dubai', 18], ['Mumbai', 'Asia', 19.076, 72.878, 'Asia/Kolkata', 18],
  ['Singapore', 'Asia', 1.352, 103.82, 'Asia/Singapore', 18], ['Hong Kong', 'Asia', 22.32, 114.169, 'Asia/Hong_Kong', 18],
  ['Tokyo', 'Asia', 35.676, 139.65, 'Asia/Tokyo', 18],
  ['Johannesburg', 'Africa', -26.204, 28.047, 'Africa/Johannesburg', 18], ['Cape Town', 'Africa', -33.925, 18.424, 'Africa/Johannesburg', 18],
  ['Melbourne', 'Oceania', -37.814, 144.963, 'Australia/Melbourne', 18], ['Sydney', 'Oceania', -33.869, 151.209, 'Australia/Sydney', 18]
].map(([name, region, lat, lon, tz, before]) => ({name, region, lat, lon, tz, before}));
let city = null;
try {
  const saved = localStorage.getItem('hc-city');
  city = saved === '' ? null : CITIES.find(c => c.name === saved)
    || CITIES.find(c => c.tz === Intl.DateTimeFormat().resolvedOptions().timeZone) || null; // first visit: this device's time zone
} catch (e) {}
let cityFmt, cityShort;
function setCity(c) {
  city = c;
  if (!c) return;
  cityFmt = new Intl.DateTimeFormat(undefined, {hour: 'numeric', minute: '2-digit', timeZone: c.tz});
  cityShort = new Intl.DateTimeFormat(undefined, {hour: 'numeric', minute: '2-digit', hour12: false, timeZone: c.tz});
}
setCity(city);
const MIN = 60000;
// Candle lighting is rounded down to the minute and the end of Shabbat, festivals and fasts up, to stay on the safe side
function times(rd) {
  if (!city) return [];
  const major = r => HC.eventsOn(r, israel).some(e => e.kind === 'major');
  const w = HC.dow(rd), fri = w === 5, sat = w === 6, holy = major(rd), next = major(rd + 1);
  const set = HC.sunDown(rd, city.lat, city.lon, 0.833), night = HC.sunDown(rd, city.lat, city.lon, 8.5);
  const early = set && Math.floor((set - city.before * MIN) / MIN) * MIN, late = night && Math.ceil(night / MIN) * MIN;
  const out = [];
  if (fri || (next && !holy && !sat)) out.push({en: 'Candle lighting', short: 'Candles', ms: early});
  else if (next) out.push({en: 'Candle lighting (after nightfall)', short: 'Candles', ms: late});
  if ((sat || holy) && !next && !fri) out.push({en: holy && !sat ? 'Festival ends' : 'Shabbat ends (Havdalah)', short: 'Havdalah', ms: late});
  if (HC.eventsOn(rd + 1, israel).some(e => e.en === 'Tisha B’Av')) out.push({en: 'Fast of Tisha B’Av begins', short: 'Fast begins', ms: set && Math.floor(set / MIN) * MIN});
  if (HC.eventsOn(rd, israel).some(e => e.kind === 'fast')) out.push({en: 'Fast ends', short: 'Fast ends', ms: late});
  return out.map(t => ({...t, set, night}));
}
const tFmt = ms => ms == null ? '—' : cityFmt.format(ms);
// in the small day squares, without a.m. or p.m.: these are always evening times
const tCell = ms => ms == null ? "—" : cityFmt.formatToParts(ms).filter(p => p.type !== "dayPeriod").map(p => p.value).join("").trim();

function fromHash() {
  const m = /^#(\d{4})-(\d{2})-(\d{2})$/.exec(location.hash);
  if (!m) return false;
  sel = HC.g2rd(+m[1], +m[2], +m[3]); view = HC.rd2h(sel); return true;
}

// principal phases of the moon, keyed by the local civil day on which they fall
function phaseDays(a, b) {
  const map = new Map();
  for (const p of HC.phasesBetween(msOf(a, 0), msOf(b + 1, 0))) map.set(localRd(new Date(p.ms)), p);
  return map;
}

function drawDay() {
  const rd = sel, h = HC.rd2h(rd), w = HC.dow(rd);
  const at = rd === todayRd ? Date.now() : msOf(rd, 12), m = HC.moonAt(at);
  const onDay = phaseDays(rd, rd).get(rd);
  const name = onDay ? HC.PHASES[onDay.q] : HC.BETWEEN[m.last ? m.last.q : 0];
  const when = onDay ? ` at ${timeFmt.format(onDay.ms)}` : '';
  const evs = HC.eventsOn(rd, israel).slice();
  const par = HC.parsha(rd, israel);
  if (w === 6 && par.p) evs.unshift({en: 'Shabbat ' + par.en, he: 'שבת ' + par.he, kind: 'par'});
  const facts = [];
  if (w !== 6) facts.push(par.p ? `<li>Weekly Torah portion: <b>${esc(par.en)}</b> <span lang="he" dir="rtl">${esc(par.he)}</span>, read on ${esc(gShort(par.rd))}</li>`
    : `<li>The coming Shabbat is a festival day, on which the festival reading replaces the weekly portion.</li>`);
  const om = HC.omer(rd), omTonight = HC.omer(rd + 1);
  if (om) facts.push(`<li>Counting of the Omer: day <b>${om}</b> (counted on the preceding evening)</li>`);
  if (omTonight) facts.push(`<li>Counting of the Omer this evening: day <b>${omTonight}</b></li>`);
  const ch = HC.eventsOn(rd + 1, israel).find(e => e.base === 'Chanukah');
  if (ch) facts.push(`<li>Chanukah lights this evening: <b>${esc(ch.en.split(' ').pop())}</b></li>`);
  let zm = '';
  if (city) {
    const ts = times(rd), set = HC.sunDown(rd, city.lat, city.lon, 0.833), night = HC.sunDown(rd, city.lat, city.lon, 8.5);
    const rows = ts.map(t => `<li>${esc(t.en)}: <b>${esc(tFmt(t.ms))}</b></li>`);
    if (w < 5) { // Sunday to Thursday: the coming Shabbat
      const f = rd + 5 - w, cf = times(f).find(t => t.short === 'Candles'), hv = times(f + 1).find(t => t.short === 'Havdalah');
      if (cf || hv) rows.push(`<li>The coming Shabbat: ${cf ? `candle lighting on Friday at <b>${esc(tFmt(cf.ms))}</b>` : ''}${cf && hv ? '; ' : ''}${hv ? `${cf ? 'it ends' : 'ends'} on Saturday at <b>${esc(tFmt(hv.ms))}</b>` : ''}</li>`);
    }
    rows.push(`<li class="sun">Sunset: ${esc(tFmt(set))} · Nightfall: ${esc(tFmt(night && Math.ceil(night / MIN) * MIN))}</li>`);
    zm = `<ul class="facts zm">${rows.join('')}</ul>`;
  }
  const opts = [...new Set(CITIES.map(c => c.region))].map(r => `<optgroup label="${esc(r)}">${CITIES.filter(c => c.region === r)
    .map(c => `<option value="${esc(c.name)}"${c === city ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</optgroup>`).join('');
  $('day').innerHTML = `<div class="moon">${moonSvg(m.frac, m.waxing, '', name)}
    <div><div class="ph">${esc(name)}${esc(when)}</div>
    <div class="pm">${Math.round(m.frac * 100)}% illuminated · age ${m.age.toFixed(1)} days<br>${esc(HC.PHASES[m.next.q])}: ${esc(gShort(localRd(new Date(m.next.ms))))}, ${esc(timeFmt.format(m.next.ms))}</div></div></div>
  <div>
    <p class="hdate" lang="he" dir="rtl">${esc(WDHE[w])}, ${esc(hHe(rd))}</p>
    <h1 class="edate">${esc(hEn(rd))}</h1>
    <p class="gdate">${esc(gLong(rd))}${rd === todayRd ? ' · today' : ''}</p>
    ${evs.length ? `<ul class="evs">${evs.map(e => `<li class="${e.kind}"><span>${esc(e.en)}</span><span lang="he" dir="rtl">${esc(e.he)}</span></li>`).join('')}</ul>` : ''}
    ${facts.length ? `<ul class="facts">${facts.join('')}</ul>` : ''}
    ${zm}
    <p class="note">The Hebrew date begins at sunset: from the evening of ${esc(gShort(rd))} it is ${esc(hEn(rd + 1))}.${city ? ` Times are given for ${esc(city.name)}, in local time; candles are lit ${city.before} minutes before sunset.` : ''}</p>
    <div class="go"><label for="gd">Civil date</label><input type="date" id="gd" value="${iso(rd)}">
    <label for="city">Candle-lighting times for</label><select id="city"><option value="">No city selected</option>${opts}</select></div>
  </div>`;
}

function drawMonth() {
  const {y, m} = view, first = HC.h2rd(y, m, 1), len = HC.monthLen(y, m), last = first + len - 1;
  const a = HC.rd2g(first), b = HC.rd2g(last);
  $('mtitle').innerHTML = `<bdi>${esc(HC.monthName(y, m))} ${y}</bdi> — <span lang="he" dir="rtl">${esc(HC.monthName(y, m, true))} ${esc(HC.heYear(y))}</span>`;
  $('mspan').textContent = (a.m === b.m ? `${GM[a.m - 1]} ${a.y}` : a.y === b.y ? `${GM[a.m - 1]} – ${GM[b.m - 1]} ${b.y}` : `${GM[a.m - 1]} ${a.y} – ${GM[b.m - 1]} ${b.y}`) + ` · ${len} days`;
  const md = HC.molad(y, m), hr = md.h % 12 || 12;
  $('molad').textContent = `Molad: ${gLong(md.rd).replace(/ \d+$/, '')}, ${hr}:${String(md.min).padStart(2, '0')} ${md.h < 12 ? 'a.m.' : 'p.m.'} and ${md.parts} ${md.parts === 1 ? 'part' : 'parts'} (Jerusalem mean time)`;
  const phases = phaseDays(first, last);
  let html = WDS.map(d => `<div class="wd" role="columnheader">${d}</div>`).join('');
  html += '<div class="blank"></div>'.repeat(HC.dow(first));
  for (let rd = first; rd <= last; rd++) {
    const h = HC.rd2h(rd), g = HC.rd2g(rd), w = HC.dow(rd);
    const evs = HC.eventsOn(rd, israel).slice();
    if (w === 6) { const p = HC.parsha(rd, israel); if (p.p) evs.push({en: p.en, kind: 'par'}); }
    for (const t of times(rd)) evs.push({en: `${t.short} ${tCell(t.ms)}`, kind: "tm"});
    const top = evs.reduce((t, e) => RANK[e.kind] > (RANK[t] ?? -1) ? e.kind : t, '');
    const ph = phases.get(rd);
    const cls = ['cell', w === 6 && 'shab', rd === todayRd && 'today', rd === sel && 'sel'].filter(Boolean).join(' ');
    const label = `${gLong(rd)}, ${hEn(rd)}${evs.length ? ': ' + evs.map(e => e.en).join(', ') : ''}${ph ? ', ' + HC.PHASES[ph.q] : ''}`;
    html += `<button type="button" class="${cls}" data-rd="${rd}" aria-label="${esc(label)}" aria-pressed="${rd === sel}">
      <span class="top2"><span class="g">${g.d === 1 || rd === first ? '<span class="gm">' + GM[g.m - 1].slice(0, 3) + ' </span>' : ''}${g.d}</span><span class="h" lang="he">${esc(HC.heNum(h.d))}</span></span>
      ${evs.map(e => `<span class="e ${e.kind}">${esc(e.en)}</span>`).join('')}
      ${top && top !== 'par' ? `<span class="dot ${top}"></span>` : ''}
      ${ph ? moonSvg(...MINI[ph.q], 'mi', HC.PHASES[ph.q]) : ''}</button>`;
  }
  $('grid').innerHTML = html;
}

// festivals and fasts of the Hebrew year, with days of one festival joined into one line
function drawYear() {
  const y = view.y, len = HC.newYear(y + 1) - HC.newYear(y);
  const kind = HC.leap(y) ? 'leap year' : 'common year';
  const sort = len % 10 === 3 ? 'deficient' : len % 10 === 5 ? 'complete' : 'regular';
  $('ytitle').innerHTML = `<bdi>Festivals and fasts of ${y}</bdi> — <span lang="he" dir="rtl">${esc(HC.heYear(y))}</span>`;
  const rows = [];
  for (const [rd, evs] of [...HC.events(y, israel).entries()].sort((p, q) => p[0] - q[0])) {
    for (const e of evs) {
      if (e.kind === 'rc' || e.kind === 'erev') continue;
      const prev = rows[rows.length - 1];
      if (prev && prev.base === e.base && prev.end === rd - 1 && BASEHE[e.base]) { prev.end = rd; if (RANK[e.kind] > RANK[prev.kind]) prev.kind = e.kind; continue; }
      if (e.kind === 'cm') continue;
      rows.push({start: rd, end: rd, base: e.base, kind: e.kind, en: BASEHE[e.base] ? e.base : e.en, he: BASEHE[e.base] || e.he});
    }
  }
  const range = r => {
    if (r.start === r.end) return gShort(r.start);
    const a = HC.rd2g(r.start), b = HC.rd2g(r.end);
    return a.m === b.m ? `${a.d}–${b.d} ${GM[b.m - 1].slice(0, 3)}` : `${a.d} ${GM[a.m - 1].slice(0, 3)} – ${b.d} ${GM[b.m - 1].slice(0, 3)}`;
  };
  $('fl').innerHTML = rows.map(r => `<li class="${r.kind}"><button type="button" data-rd="${r.start}"><span class="d">${esc(range(r))} ${HC.rd2g(r.end).y}</span><span class="n">${esc(r.en)}</span><span lang="he" dir="rtl">${esc(r.he)}</span></button></li>`).join('')
    + `<li class="yinfo" style="list-style:none;padding:6px 4px 0;color:var(--mute)">${y} is a ${kind} of ${len} days (${sort}), from <span class="nw">${esc(gShort(HC.newYear(y), true))}</span> to <span class="nw">${esc(gShort(HC.newYear(y + 1) - 1, true))}</span>.</li>`;
}

function drawBar() {
  const {y, m} = view;
  $('mon').innerHTML = HC.monthsOf(y).map(mm => `<option value="${mm}">${esc(HC.monthName(y, mm))}</option>`).join('');
  $('mon').value = m;
  if (!$('yr').options.length || +$('yr').options[0].value > y - 50 || +$('yr').options[$('yr').options.length - 1].value < y + 50) {
    const ys = []; for (let k = Math.max(3762, y - 100); k <= y + 100; k++) ys.push(`<option value="${k}">${k}</option>`);
    $('yr').innerHTML = ys.join('');
  }
  $('yr').value = y;
  $('place').value = israel ? 'i' : 'd';
}

// ---- Hebcal.com subscriptions: off unless the user adds them; nothing is fetched from Hebcal.com by this page ----
let hebcal = false;
try { hebcal = localStorage.getItem('hc-hebcal') === 'on'; } catch (e) {}
function drawHebcal() {
  $('hcbtn').textContent = hebcal ? 'Remove Hebcal.com calendars' : 'Add Hebcal.com calendars';
  $('hcbtn').setAttribute('aria-expanded', hebcal);
  $('hclist').hidden = !hebcal;
  if (!hebcal) { $('hclist').innerHTML = ''; return; }
  const feeds = [
    ['jewish-holidays-all', 'Festivals, fasts and Rosh Chodesh', 'All holidays, including minor and modern Israeli days (Diaspora festival days)'],
    ['jewish-holidays', 'Major festivals only', 'Diaspora festival days'],
    [israel ? 'torah-readings-israel' : 'torah-readings-diaspora', 'Weekly Torah portion', israel ? 'Israel readings' : 'Diaspora readings'],
    ['hdate-en', 'Hebrew date, daily', 'In English transliteration'],
    ['hdate-he', 'Hebrew date, daily, in Hebrew', 'With vowel points'],
    ['omer', 'Counting of the Omer', 'Each day of the Omer']
  ];
  const link = (href, text, label) => `<a href="${esc(href)}" target="_blank" rel="noopener" aria-label="${esc(label)}">${esc(text)}</a>`;
  $('hclist').innerHTML = `<ul class="hcf">${feeds.map(([f, n, m]) => {
    const https = `https://download.hebcal.com/ical/${f}.ics`, enc = encodeURIComponent(https);
    return `<li><span><span class="n">${esc(n)}</span><span class="m">${esc(m)}</span></span><span class="ls">`
      + link(`webcal://download.hebcal.com/ical/${f}.ics`, 'Apple', `${n}: subscribe in Apple Calendar`)
      + link(`https://calendar.google.com/calendar/render?cid=${enc}`, 'Google', `${n}: subscribe in Google Calendar`)
      + link(`https://outlook.live.com/calendar/addfromweb?url=${enc}&name=${encodeURIComponent(n + ' (Hebcal.com)')}`, 'Outlook', `${n}: subscribe in Outlook`)
      + link(https, 'Download', `${n}: download the iCalendar file`) + `</span></li>`;
  }).join('')}</ul>
  <p class="hcnote">The subscriptions are provided by <a href="https://www.hebcal.com/ical/" target="_blank" rel="noopener">Hebcal.com</a>, which offers further calendars there, and are kept up to date by it. Hebcal.com festival calendars follow the Diaspora. A subscription is removed in the calendar application in which it was added.</p>`;
}
$('hcbtn').addEventListener('click', () => {
  hebcal = !hebcal;
  try { localStorage.setItem('hc-hebcal', hebcal ? 'on' : 'off'); } catch (e) {}
  drawHebcal();
});

function draw() { drawBar(); drawDay(); drawMonth(); drawYear(); drawHebcal(); }
function select(rd, keepView) {
  sel = rd;
  if (!keepView) view = HC.rd2h(rd);
  history.replaceState(null, '', rd === todayRd ? location.pathname + location.search : '#' + iso(rd));
  draw();
}
function shiftMonth(n) {
  const order = HC.monthsOf(view.y);
  let i = order.indexOf(view.m) + n, y = view.y;
  if (i < 0) { y--; i = HC.monthsOf(y).length - 1; } else if (i >= order.length) { y++; i = 0; }
  view = {y, m: HC.monthsOf(y)[i]}; draw();
}

$('prev').addEventListener('click', () => shiftMonth(-1));
$('next').addEventListener('click', () => shiftMonth(1));
// phones: the month row moves to the bottom of the top bar, and the bar sticks with only that row showing
{
  const top = document.querySelector('.top'), row = document.querySelector('.mrow');
  const stick = () => { top.style.top = getComputedStyle(row).display === 'flex' ? -(row.offsetTop - 8) + 'px' : ''; };
  new ResizeObserver(stick).observe(top); addEventListener('resize', stick); stick();
}
$('today').addEventListener('click', () => select(todayRd));
$('home').addEventListener('click', e => { e.preventDefault(); select(todayRd); scrollTo({top: 0}); });
$('mon').addEventListener('change', () => { view = {y: view.y, m: +$('mon').value}; draw(); });
$('yr').addEventListener('change', () => {
  const y = +$('yr').value; let m = view.m;
  if (m === 13 && !HC.leap(y)) m = 12;
  view = {y, m}; draw();
});
$('place').addEventListener('change', () => {
  israel = $('place').value === 'i';
  try { localStorage.setItem('hc-place', israel ? 'israel' : 'diaspora'); } catch (e) {}
  draw();
});
$('grid').addEventListener('click', e => { const c = e.target.closest('[data-rd]'); if (c) select(+c.dataset.rd, true); });
$('fl').addEventListener('click', e => {
  const c = e.target.closest('[data-rd]'); if (!c) return;
  select(+c.dataset.rd);
  scrollTo({top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
});
$('day').addEventListener('change', e => {
  if (e.target.id === 'city') {
    const c = CITIES.find(x => x.name === e.target.value) || null;
    setCity(c);
    if (c) israel = c.region === 'Israel'; // an Israeli city keeps Israel's festival days, any other the Diaspora's
    try { localStorage.setItem('hc-city', c ? c.name : ''); localStorage.setItem('hc-place', israel ? 'israel' : 'diaspora'); } catch (err) {}
    draw(); $('city').focus(); return;
  }
  if (e.target.id !== 'gd' || !e.target.value) return;
  const [y, m, d] = e.target.value.split('-').map(Number);
  if (y >= 1) select(HC.g2rd(y, m, d));
});
addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
  // arrows and Page Up/Down move through the calendar only while a day in it has focus, so the page still scrolls
  const inGrid = !!e.target.closest?.('#grid');
  const step = inGrid && {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7}[e.key];
  if (!inGrid && /^(Page|Arrow)/.test(e.key)) return;
  if (step) { e.preventDefault(); select(+(e.target.closest('[data-rd]')?.dataset.rd ?? sel) + step); document.querySelector('.cell.sel')?.focus({preventScroll: false}); }
  else if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); shiftMonth(e.key === 'PageUp' ? -1 : 1); (document.querySelector('#grid .cell.sel') || document.querySelector('#grid .cell'))?.focus({preventScroll: true}); }
  else if (e.key === 't' || e.key === 'T') select(todayRd);
});
addEventListener('hashchange', () => { if (fromHash()) draw(); });

fromHash();
draw();
}
