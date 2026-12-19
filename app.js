{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Shabbat'];
const WDHE = ['יום ראשון', 'יום שני', 'יום שלישי', 'יום רביעי', 'יום חמישי', 'יום שישי', 'שבת'];
const GM = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const BASEHE = {'Rosh Hashanah': 'ראש השנה', 'Sukkot': 'סוכות', 'Chanukah': 'חנוכה', 'Pesach': 'פסח', 'Shavuot': 'שבועות'};
const RANK = {major: 6, fast: 5, modern: 4, minor: 3, cm: 2, rc: 1, erev: 0, ext: -0.5}; // ext: entries of an added calendar, shown only where the day has nothing else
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
// [name, region, latitude, longitude, time zone, minutes before sunset for candle lighting];
// the coordinates are those Hebcal.com uses (GeoNames), and the minutes Hebcal.com's: 18, in Israel 20 (Jerusalem 40, Haifa 30)
const CITIES = [
  ['Jerusalem', 'Israel', 31.76904, 35.21633, 'Asia/Jerusalem', 40], ['Tel Aviv', 'Israel', 32.08088, 34.78057, 'Asia/Jerusalem', 20],
  ['Haifa', 'Israel', 32.81303, 34.99928, 'Asia/Jerusalem', 30], ['Beersheba', 'Israel', 31.25181, 34.7913, 'Asia/Jerusalem', 20],
  ['New York', 'North America', 40.71427, -74.00597, 'America/New_York', 18], ['Los Angeles', 'North America', 34.05223, -118.24368, 'America/Los_Angeles', 18],
  ['Chicago', 'North America', 41.85003, -87.65005, 'America/Chicago', 18], ['Miami', 'North America', 25.77427, -80.19366, 'America/New_York', 18],
  ['Toronto', 'North America', 43.65333, -79.38389, 'America/Toronto', 18], ['Montreal', 'North America', 45.50884, -73.58781, 'America/Toronto', 18],
  ['Mexico City', 'Latin America', 19.42847, -99.12766, 'America/Mexico_City', 18], ['Georgetown', 'Latin America', 6.80448, -58.15527, 'America/Guyana', 18],
  ['Buenos Aires', 'Latin America', -34.61315, -58.37723, 'America/Argentina/Buenos_Aires', 18], ['São Paulo', 'Latin America', -23.5475, -46.63611, 'America/Sao_Paulo', 18],
  ['London', 'Europe', 51.50853, -0.12574, 'Europe/London', 18], ['Manchester', 'Europe', 53.48095, -2.23743, 'Europe/London', 18],
  ['Paris', 'Europe', 48.85341, 2.3488, 'Europe/Paris', 18], ['Antwerp', 'Europe', 51.22047, 4.40026, 'Europe/Brussels', 18],
  ['Berlin', 'Europe', 52.52437, 13.41053, 'Europe/Berlin', 18], ['Rome', 'Europe', 41.89193, 12.51133, 'Europe/Rome', 18],
  ['Budapest', 'Europe', 47.49835, 19.04045, 'Europe/Budapest', 18], ['Moscow', 'Europe', 55.75204, 37.61781, 'Europe/Moscow', 18],
  ['Dubai', 'Asia', 25.07725, 55.30927, 'Asia/Dubai', 18], ['Mumbai', 'Asia', 19.07283, 72.88261, 'Asia/Kolkata', 18],
  ['Singapore', 'Asia', 1.28967, 103.85007, 'Asia/Singapore', 18], ['Hong Kong', 'Asia', 22.27832, 114.17469, 'Asia/Hong_Kong', 18],
  ['Tokyo', 'Asia', 35.6895, 139.69171, 'Asia/Tokyo', 18],
  ['Johannesburg', 'Africa', -26.20227, 28.04363, 'Africa/Johannesburg', 18], ['Cape Town', 'Africa', -33.92584, 18.42322, 'Africa/Johannesburg', 18],
  ['Melbourne', 'Oceania', -37.814, 144.96332, 'Australia/Melbourne', 18], ['Sydney', 'Oceania', -33.86785, 151.20732, 'Australia/Sydney', 18]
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
// As Hebcal.com computes them (rules from @hebcal/core, https://github.com/hebcal/hebcal-es6, GNU GPL 2.0 or later): candle lighting is sunset, its seconds dropped, less the city's minutes;
// every other time is rounded to the nearest minute. Havdalah and the end of a festival at nightfall (8.5°);
// a minor fast from dawn (16.1°) to 7.083°, or in Israel to 15 minutes after sunset, with no end given on a Friday
// or for the Fast of the Firstborn on the eve of Pesach;
// Tisha B'Av from sunset to 6.45°.
const near = ms => ms && Math.round(ms / MIN) * MIN;
function times(rd) {
  if (!city) return [];
  const major = r => HC.eventsOn(r, israel).some(e => e.kind === 'major');
  const w = HC.dow(rd), fri = w === 5, sat = w === 6, holy = major(rd), next = major(rd + 1);
  const at = depth => HC.sunDown(rd, city.lat, city.lon, depth);
  const set = at(HC.SUNSET), night = at(8.5);
  const early = set && Math.floor(set / MIN) * MIN - city.before * MIN, late = near(night);
  const out = [];
  if (fri || (next && !holy && !sat)) out.push({en: 'Candle lighting', short: 'Candles', ms: early});
  else if (next) out.push({en: 'Candle lighting (after nightfall)', short: 'Candles', ms: late});
  if ((sat || holy) && !next && !fri) out.push({en: holy && !sat ? 'Festival ends' : 'Shabbat ends (Havdalah)', short: 'Havdalah', ms: late});
  if (HC.eventsOn(rd + 1, israel).some(e => e.en === 'Tisha B’Av')) out.push({en: 'Fast of Tisha B’Av begins', short: 'Fast begins', ms: near(set)});
  const fast = HC.eventsOn(rd, israel).find(e => e.kind === 'fast');
  if (fast && fast.en === 'Tisha B’Av') out.push({en: 'Fast ends', short: 'Fast ends', ms: near(at(6.45))});
  else if (fast) {
    out.push({en: 'Fast begins', short: 'Fast begins', ms: near(HC.sunUp(rd, city.lat, city.lon, 16.1)), am: true});
    const h = HC.rd2h(rd), firstborn14 = h.m === 1 && h.d === 14; // the Fast of the Firstborn on the eve of Pesach runs into the festival
    if (!fri && !firstborn14) out.push({en: 'Fast ends', short: 'Fast ends', ms: israel ? set && near(set) + 15 * MIN : near(at(7.083))});
  }
  // a time the sun does not reach that day (far north in summer) is left out, as Hebcal.com leaves it out
  return out.filter(t => t.ms).sort((a, b) => a.ms - b.ms).map(t => ({...t, set, night}));
}
const tFmt = ms => ms == null ? '—' : cityFmt.format(ms);
// in the small day squares, without a.m. or p.m. for evening times; a fast that begins at dawn keeps it
const tCell = (ms, am) => ms == null ? "—" : am ? cityFmt.format(ms) : cityFmt.formatToParts(ms).filter(p => p.type !== "dayPeriod").map(p => p.value).join("").trim();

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
    const ts = times(rd), set = HC.sunDown(rd, city.lat, city.lon, HC.SUNSET), night = HC.sunDown(rd, city.lat, city.lon, 8.5);
    const rows = ts.map(t => `<li>${esc(t.en)}: <b>${esc(tFmt(t.ms))}</b></li>`);
    if (w < 5) { // Sunday to Thursday: the coming Shabbat
      const f = rd + 5 - w, cf = times(f).find(t => t.short === 'Candles'), hv = times(f + 1).find(t => t.short === 'Havdalah');
      if (cf || hv) rows.push(`<li>The coming Shabbat: ${cf ? `candle lighting on Friday at <b>${esc(tFmt(cf.ms))}</b>` : ''}${cf && hv ? '; ' : ''}${hv ? `${cf ? 'it ends' : 'ends'} on Saturday at <b>${esc(tFmt(hv.ms))}</b>` : ''}</li>`);
    }
    rows.push(`<li class="sun">Sunset: ${esc(tFmt(near(set)))} · Nightfall: ${esc(tFmt(near(night)))}</li>`);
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
    ${extOn(rd).length ? `<ul class="evs xt" aria-label="From added calendars">${extOn(rd).map(x => `<li><span><bdi>${esc(x.s)}</bdi>${x.t != null ? ` <b>${esc(minFmt(x.t))}</b>` : ''}</span><span class="xc"><bdi>${esc(x.cal)}</bdi></span></li>`).join('')}</ul>` : ''}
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
    for (const t of times(rd)) evs.push({en: `${t.short} ${tCell(t.ms, t.am)}`, kind: "tm"});
    for (const x of extOn(rd)) evs.push({en: x.t != null ? `${x.s} ${minFmt(x.t).replace(/\s?[AaPp]\.?[Mm]\.?$/, '')}` : x.s, kind: 'ext'});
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

// ---- Added calendars: .ics or .csv files the user adds (such as those of Hebcal.com), kept on this device ----
try { localStorage.removeItem('hc-export'); localStorage.removeItem('hc-hebcal'); } catch (e) {} // settings of earlier versions
let added = [];
try { added = JSON.parse(localStorage.getItem('hc-files') || '[]'); } catch (e) {}
let addedOn = new Map();
function indexAdded() {
  addedOn = new Map();
  for (const c of added) for (const [d, t, s] of c.items) {
    if (!addedOn.has(d)) addedOn.set(d, []);
    addedOn.get(d).push({s, t, cal: c.name});
  }
  for (const list of addedOn.values()) list.sort((a, b) => (a.t ?? -1) - (b.t ?? -1));
}
indexAdded();
const extOn = rd => addedOn.get(iso(rd)) || [];
const minFmt = t => timeFmt.format(new Date(2000, 0, 1, Math.floor(t / 60), t % 60));
const pad = n => String(n).padStart(2, '0');

// iCalendar: one entry per event, on the date and at the time written in the file (its own time zone);
// times in UTC are shown in this device's time zone; all-day events of several days are repeated on each;
// repeating events (RRULE) are expanded for up to ten years, without the dates in EXDATE; cancelled events are left out
const RR_YEARS = 10, RR_MAX = 3660;
const DAYS2 = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
function expandRule(rule, rd0, until0) {
  const p = Object.fromEntries(rule.split(';').map(kv => kv.split('=')).map(([k, v]) => [k.toUpperCase(), v || '']));
  const freq = p.FREQ, step = Math.max(1, +p.INTERVAL || 1), count = +p.COUNT || Infinity;
  const um = /^(\d{4})(\d{2})(\d{2})/.exec(p.UNTIL || ''), until = Math.min(until0, um ? HC.g2rd(+um[1], +um[2], +um[3]) : Infinity);
  const byday = p.BYDAY ? p.BYDAY.split(',').map(d => DAYS2.indexOf(d.slice(-2).toUpperCase())).filter(d => d >= 0) : null;
  const g0 = HC.rd2g(rd0), out = [];
  const push = rd => { if (rd >= rd0 && rd <= until && out.length < count && out.length < RR_MAX) out.push(rd); };
  if (freq === 'DAILY') for (let rd = rd0; rd <= until && out.length < Math.min(count, RR_MAX); rd += step) push(rd);
  else if (freq === 'WEEKLY') {
    const days = byday && byday.length ? byday : [HC.dow(rd0)], wk0 = rd0 - HC.dow(rd0);
    for (let wk = wk0; wk <= until && out.length < Math.min(count, RR_MAX); wk += 7 * step) for (const d of days.slice().sort()) push(wk + d);
  } else if (freq === 'MONTHLY' || freq === 'YEARLY') {
    // the same day of the month (or of the year); months without that day are passed over, as the standard requires
    for (let k = 0; out.length < Math.min(count, RR_MAX); k += step) {
      const mm = freq === 'MONTHLY' ? g0.m - 1 + k : g0.m - 1, y = g0.y + (freq === 'YEARLY' ? k : Math.floor(mm / 12)), m = mm % 12 + 1;
      const first = HC.g2rd(y, m, 1); if (first > until) break;
      const rd = first + g0.d - 1;
      if (HC.rd2g(rd).m === m) push(rd);
    }
  } else push(rd0);
  return out;
}
function parseIcs(text) {
  const lines = text.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n');
  const un = v => v.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').trim();
  const items = []; let name = '', ev = null, depth = 0;
  const ymdOf = v => /^(\d{4})(\d{2})(\d{2})/.exec(v);
  for (const raw of lines) {
    const line = raw.trim(), up = line.toUpperCase();
    if (up === 'BEGIN:VEVENT') { ev = {ex: new Set()}; depth = 0; continue; }
    if (ev && up.startsWith('BEGIN:')) { depth++; continue; } // a reminder (VALARM) inside the event: its lines are not the event's
    if (ev && depth && up.startsWith('END:')) { depth--; continue; }
    if (ev && depth) continue;
    const i = line.indexOf(':'); if (i < 0) continue;
    const params = line.slice(0, i), key = params.split(';')[0].toUpperCase(), val = line.slice(i + 1).trim();
    if (up === 'END:VEVENT') {
      const m = ev && ev.s && !ev.cancelled && ev.start && /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})\d{0,2}(Z)?)?$/.exec(ev.start);
      if (m) {
        const rd0 = HC.g2rd(+m[1], +m[2], +m[3]);
        const starts = ev.rule ? expandRule(ev.rule, rd0, rd0 + Math.round(RR_YEARS * 365.25)) : [rd0];
        for (const rd of starts) {
          if (ev.ex.has(iso(rd))) continue;
          if (m[4] == null) {
            let n = 1;
            const e = ev.end && ymdOf(ev.end);
            if (e) n = Math.min(31, Math.max(1, HC.g2rd(+e[1], +e[2], +e[3]) - rd0));
            for (let k = 0; k < n; k++) items.push([iso(rd + k), null, ev.s]);
          } else if (m[6]) {
            const g = HC.rd2g(rd), d = new Date(Date.UTC(g.y, g.m - 1, g.d, +m[4], +m[5]));
            items.push([`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, d.getHours() * 60 + d.getMinutes(), ev.s]);
          } else items.push([iso(rd), m[4] * 60 + +m[5], ev.s]);
        }
      }
      ev = null;
    } else if (ev) {
      if (key === 'SUMMARY') ev.s = un(val);
      else if (key === 'DTSTART') ev.start = val;
      else if (key === 'DTEND') ev.end = /^\d{8}$/.test(val) ? val : '';
      else if (key === 'RRULE') ev.rule = val;
      else if (key === 'EXDATE') for (const v of val.split(',')) { const x = ymdOf(v); if (x) ev.ex.add(`${x[1]}-${x[2]}-${x[3]}`); }
      else if (key === 'STATUS') ev.cancelled = val.toUpperCase() === 'CANCELLED';
    } else if (key === 'X-WR-CALNAME') name = un(val);
  }
  return {name, items};
}

// CSV with the columns Subject, Start Date and Start Time, as Hebcal.com, Google Calendar and Outlook write them;
// dates as month/day/year, or day/month/year where the file shows it (a day above 12, or 24-hour times)
function parseCsv(text) {
  const rows = []; let row = [], f = '', q = false;
  text = text.replace(/^\ufeff/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const head = (rows.shift() || []).map(h => h.trim().toLowerCase());
  const cs = head.indexOf('subject'), cd = head.indexOf('start date'), ct = head.indexOf('start time');
  if (cs < 0 || cd < 0) return {name: '', items: []};
  const data = rows.filter(r => r[cs] && r[cd]);
  // a day above 12 settles the order; failing that, 24-hour times point to day/month/year
  let dmy = null;
  for (const r of data) {
    const p = r[cd].split(/[\/.]/).map(Number);
    if (p[0] > 12) { dmy = true; break; }
    if (p[1] > 12) { dmy = false; break; }
  }
  if (dmy === null) dmy = ct >= 0 && data.some(r => /^\d{1,2}:\d{2}/.test(r[ct].trim())) && !data.some(r => /[ap]\.?m/i.test(r[ct] || ''));
  const items = [];
  for (const r of data) {
    let y, mo, d;
    const isoD = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(r[cd]);
    if (isoD) [y, mo, d] = [+isoD[1], +isoD[2], +isoD[3]];
    else { const p = r[cd].split(/[\/.]/).map(Number); if (p.length < 3) continue; [mo, d] = dmy ? [p[1], p[0]] : [p[0], p[1]]; y = p[2] < 100 ? 2000 + p[2] : p[2]; }
    if (!(mo >= 1 && mo <= 12 && d >= 1 && d <= 31 && y >= 1)) continue;
    let t = null;
    const tm = ct >= 0 && /^(\d{1,2}):(\d{2})(?::\d{2})?\s*([ap])?/i.exec(r[ct].trim());
    if (tm) { let h = +tm[1] % (tm[3] ? 12 : 24); if (tm[3] && /p/i.test(tm[3])) h += 12; t = h * 60 + +tm[2]; }
    items.push([`${y}-${pad(mo)}-${pad(d)}`, t, r[cs].trim()]);
  }
  return {name: '', items};
}

function saveAdded() {
  try { localStorage.setItem('hc-files', JSON.stringify(added)); return true; }
  catch (e) { return false; }
}
function drawAdded() {
  $('xlist').innerHTML = added.map((c, i) => `<li><span><span class="n"><bdi>${esc(c.name)}</bdi></span><span class="m">${c.items.length} ${c.items.length === 1 ? 'entry' : 'entries'}${!c.items.length ? '' : c.from === c.to ? `, ${esc(c.from)}` : `, ${esc(c.from)} to ${esc(c.to)}`}</span></span><button type="button" data-i="${i}" aria-label="Remove ${esc(c.name)}">Remove</button></li>`).join('');
  $('xlist').hidden = !added.length;
}
$('xadd').addEventListener('click', () => $('xfile').click());
$('xfile').addEventListener('change', async () => {
  const msgs = [];
  for (const file of $('xfile').files) {
    const text = await file.text(), csv = /\.csv$/i.test(file.name) || !/BEGIN:VCALENDAR/i.test(text);
    const r = csv ? parseCsv(text) : parseIcs(text);
    if (!r.items.length) { msgs.push(`${file.name} contains no entries that can be read; an iCalendar (.ics) or CSV (.csv) calendar file is required.`); continue; }
    const ds = r.items.map(it => it[0]).sort(), g = s => { const [y, m, d] = s.split('-').map(Number); return gShort(HC.g2rd(y, m, d), true); };
    // a calendar of the same name, such as a newer download of it, replaces the earlier one
    const entry = {name: r.name || file.name.replace(/\.(ics|csv)$/i, ''), items: r.items, from: g(ds[0]), to: g(ds[ds.length - 1])};
    const at = added.findIndex(c => c.name === entry.name), prev = added[at];
    if (at >= 0) added[at] = entry; else added.push(entry);
    if (!saveAdded()) { if (at >= 0) added[at] = prev; else added.pop(); msgs.push(`${file.name} is too large to be kept on this device.`); }
  }
  $('xfile').value = '';
  $('xmsg').textContent = msgs.join(' ');
  $('xmsg').hidden = !msgs.length;
  indexAdded(); draw();
});
$('xlist').addEventListener('click', e => {
  const b = e.target.closest('[data-i]'); if (!b) return;
  added.splice(+b.dataset.i, 1); saveAdded(); indexAdded();
  $('xmsg').hidden = true; draw();
  ($('xlist').querySelector('button') || $('xadd')).focus();
});

function draw() { drawBar(); drawDay(); drawMonth(); drawYear(); drawAdded(); }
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
const toTop = () => scrollTo({top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
// a day chosen in the grid: scroll so that its Hebrew date line (יום שישי, א׳ בטבת…) stands just below the top bar
$('grid').addEventListener('click', e => {
  const c = e.target.closest('[data-rd]'); if (!c) return;
  select(+c.dataset.rd, true);
  const bar = document.querySelector('.top'), cs = getComputedStyle(bar);
  const cover = cs.position === 'sticky' || cs.position === 'fixed' ? bar.offsetHeight + (parseFloat(cs.top) || 0) : 0;
  const y = document.querySelector('#day .hdate').getBoundingClientRect().top + scrollY - cover - 16;
  scrollTo({top: Math.max(0, y), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
});
$('fl').addEventListener('click', e => {
  const c = e.target.closest('[data-rd]'); if (!c) return;
  select(+c.dataset.rd); toTop();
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
