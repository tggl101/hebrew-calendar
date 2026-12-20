// Hebrew calendar engine: the fixed calendar (molad and postponement rules), festivals and fasts,
// the weekly Torah portion, and the moon's phases. Everything is computed here; nothing is fetched.
// Day numbers are "RD" (Rata Die) counts: day 1 is Monday 1 January of year 1 (proleptic Gregorian).
const HC = (() => {
const DAY = 86400000, EPOCH = -1373427; // RD of 1 Tishrei AM 1

// ---- Gregorian ----
function g2rd(y, m, d) { const t = new Date(Date.UTC(2000, m - 1, d)); t.setUTCFullYear(y); return Math.floor(t / DAY) + 719163; }
function rd2g(rd) { const t = new Date((rd - 719163) * DAY); return {y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate()}; }
const dow = rd => ((rd % 7) + 7) % 7; // 0 Sunday … 6 Saturday
const satOnOrBefore = rd => rd - ((dow(rd) + 1) % 7);

// ---- Hebrew: months are numbered from Nisan (1) as in the Torah; the year begins with Tishrei (7) ----
const leap = y => (7 * y + 1) % 19 < 7;
function elapsed(y) {
  const months = Math.floor((235 * y - 234) / 19), parts = 12084 + 13753 * months;
  const day = 29 * months + Math.floor(parts / 25920);
  return (3 * (day + 1)) % 7 < 3 ? day + 1 : day; // molad zaken and lo ADU Rosh
}
const nyCache = new Map();
function newYear(y) {
  if (nyCache.has(y)) return nyCache.get(y);
  const a = elapsed(y - 1), b = elapsed(y), c = elapsed(y + 1);
  const r = EPOCH + b + (c - b === 356 ? 2 : b - a === 382 ? 1 : 0); // GaTaRaD and BeTUTaKPaT
  nyCache.set(y, r); return r;
}
const yearLen = y => newYear(y + 1) - newYear(y);
const lastMonth = y => leap(y) ? 13 : 12;
function monthLen(y, m) {
  if ([2, 4, 6, 10, 13].includes(m) || (m === 12 && !leap(y))) return 29;
  if (m === 8) return yearLen(y) % 10 === 5 ? 30 : 29;  // Cheshvan is long in a complete year
  if (m === 9) return yearLen(y) % 10 === 3 ? 29 : 30;  // Kislev is short in a deficient year
  return 30;
}
const monthsOf = y => [7, 8, 9, 10, 11, 12, ...(leap(y) ? [13] : []), 1, 2, 3, 4, 5, 6];
function h2rd(y, m, d) {
  let rd = newYear(y) + d - 1;
  for (const mm of monthsOf(y)) { if (mm === m) return rd; rd += monthLen(y, mm); }
  throw new Error('no such month');
}
function rd2h(rd) {
  let y = Math.floor((rd - EPOCH) / (35975351 / 98496));
  while (newYear(y + 1) <= rd) y++;
  while (newYear(y) > rd) y--;
  let start = newYear(y);
  for (const m of monthsOf(y)) {
    const n = monthLen(y, m);
    if (rd < start + n) return {y, m, d: rd - start + 1};
    start += n;
  }
}

// Mean conjunction (molad) that begins a month, in Jerusalem mean time: {rd, h, min, parts}
function molad(y, m) {
  const yy = m < 7 ? y + 1 : y;
  const months = m - 7 + Math.floor((235 * yy - 234) / 19);
  // in parts (1/1080 hour) from midnight of RD 0: the molad of Tohu fell 876 parts before midnight
  // at the start of the epoch day, and each month adds 29 days 12 hours 793 parts (765433 parts)
  const p = 25920 * EPOCH - 876 + months * 765433;
  const rd = Math.floor(p / 25920), rest = p - rd * 25920;
  const h = Math.floor(rest / 1080), r = rest - h * 1080;
  return {rd, h, min: Math.floor(r / 18), parts: r % 18};
}

const MONTHS = {1: ['Nisan', 'ניסן'], 2: ['Iyar', 'אייר'], 3: ['Sivan', 'סיון'], 4: ['Tammuz', 'תמוז'], 5: ['Av', 'אב'], 6: ['Elul', 'אלול'],
  7: ['Tishrei', 'תשרי'], 8: ['Cheshvan', 'חשון'], 9: ['Kislev', 'כסלו'], 10: ['Tevet', 'טבת'], 11: ['Shevat', 'שבט'], 12: ['Adar', 'אדר'], 13: ['Adar II', 'אדר ב׳']};
const monthName = (y, m, he) => m === 12 && leap(y) ? (he ? 'אדר א׳' : 'Adar I') : MONTHS[m][he ? 1 : 0];

// Hebrew numerals: 15 and 16 are written ט״ו and ט״ז; a single letter takes a geresh, more take gershayim
function heNum(n) {
  let s = '';
  while (n >= 400) { s += 'ת'; n -= 400; }
  if (n >= 100) { s += 'קרש'[Math.floor(n / 100) - 1]; n %= 100; }
  if (n === 15) s += 'טו'; else if (n === 16) s += 'טז';
  else { if (n >= 10) { s += 'יכלמנסעפצ'[Math.floor(n / 10) - 1]; n %= 10; } if (n) s += 'אבגדהוזחט'[n - 1]; }
  return s.length === 1 ? s + '׳' : s.slice(0, -1) + '״' + s.slice(-1);
}
// The year without its thousands in the fifth millennium (5787 is תשפ״ז); in any other, the thousands come first,
// as Hebcal.com writes them, with a single geresh (6015 is ו׳ט״ו, 4500 ד׳ת״ק, 13759 יג׳תשנ״ט); 5000 itself is ה׳
const heYear = y => {
  const k = Math.floor(y / 1000), th = heNum(k).replace(/[׳״]/g, '') + '׳', rest = y % 1000 ? heNum(y % 1000) : '';
  return (k === 5 ? '' : th) + rest || th;
};

// ---- Festivals, fasts and Rosh Chodesh for one Hebrew year ----
// kind: major (festival day, work forbidden) · cm (intermediate days) · fast · minor · modern · rc (Rosh Chodesh) · erev
const evCache = new Map();
function events(y, israel) {
  const key = y + (israel ? 'i' : 'd');
  if (evCache.has(key)) return evCache.get(key);
  const map = new Map(), H = (m, d) => h2rd(y, m, d);
  const add = (rd, en, he, kind, base) => { if (!map.has(rd)) map.set(rd, []); map.get(rd).push({en, he, kind, base: base || en}); };
  // Rosh Chodesh (Tishrei has Rosh Hashanah instead)
  const order = monthsOf(y);
  for (const [i, m] of order.entries()) {
    if (m === 7) continue;
    const first = H(m, 1), prevLen = monthLen(y, order[i - 1]);
    const n = monthName(y, m), nh = monthName(y, m, true);
    if (prevLen === 30) add(first - 1, 'Rosh Chodesh ' + n, 'ראש חודש ' + nh, 'rc', 'Rosh Chodesh');
    add(first, 'Rosh Chodesh ' + n, 'ראש חודש ' + nh, 'rc', 'Rosh Chodesh');
  }
  // Tishrei
  add(H(7, 1), 'Rosh Hashanah I', 'ראש השנה א׳', 'major', 'Rosh Hashanah');
  add(H(7, 2), 'Rosh Hashanah II', 'ראש השנה ב׳', 'major', 'Rosh Hashanah');
  add(dow(H(7, 3)) === 6 ? H(7, 4) : H(7, 3), 'Fast of Gedaliah', 'צום גדליה', 'fast');
  add(H(7, 9), 'Erev Yom Kippur', 'ערב יום כיפור', 'erev');
  add(H(7, 10), 'Yom Kippur', 'יום כיפור', 'major');
  add(H(7, 14), 'Erev Sukkot', 'ערב סוכות', 'erev');
  add(H(7, 15), 'Sukkot I', 'סוכות א׳', 'major', 'Sukkot');
  if (!israel) add(H(7, 16), 'Sukkot II', 'סוכות ב׳', 'major', 'Sukkot');
  for (let d = israel ? 16 : 17; d <= 20; d++) add(H(7, d), 'Sukkot (Chol HaMoed)', 'חול המועד סוכות', 'cm', 'Sukkot');
  add(H(7, 21), 'Hoshana Rabbah', 'הושענא רבה', 'cm', 'Sukkot');
  if (israel) add(H(7, 22), 'Shemini Atzeret · Simchat Torah', 'שמיני עצרת · שמחת תורה', 'major');
  else { add(H(7, 22), 'Shemini Atzeret', 'שמיני עצרת', 'major'); add(H(7, 23), 'Simchat Torah', 'שמחת תורה', 'major'); }
  // Chanukah: eight days from 25 Kislev
  const ch = H(9, 25);
  add(ch - 1, 'Erev Chanukah', 'ערב חנוכה', 'erev');
  for (let i = 0; i < 8; i++) add(ch + i, 'Chanukah, day ' + (i + 1), 'חנוכה, יום ' + heNum(i + 1), 'minor', 'Chanukah');
  add(H(10, 10), 'Fast of the Tenth of Tevet', 'עשרה בטבת', 'fast');
  add(H(11, 15), 'Tu BiShvat', 'ט״ו בשבט', 'minor');
  const am = leap(y) ? 13 : 12;
  add(dow(H(am, 13)) === 6 ? H(am, 11) : H(am, 13), 'Fast of Esther', 'תענית אסתר', 'fast');
  add(H(am, 14), 'Purim', 'פורים', 'minor');
  add(H(am, 15), 'Shushan Purim', 'שושן פורים', 'minor');
  // Nisan
  // the Fast of the Firstborn: on the eve of Pesach, or on the Thursday before when that eve is Shabbat
  add(dow(H(1, 14)) === 6 ? H(1, 12) : H(1, 14), 'Fast of the Firstborn', 'תענית בכורות', 'fast');
  add(H(1, 14), 'Erev Pesach', 'ערב פסח', 'erev');
  add(H(1, 15), 'Pesach I', 'פסח א׳', 'major', 'Pesach');
  if (!israel) add(H(1, 16), 'Pesach II', 'פסח ב׳', 'major', 'Pesach');
  for (let d = israel ? 16 : 17; d <= 20; d++) add(H(1, d), 'Pesach (Chol HaMoed)', 'חול המועד פסח', 'cm', 'Pesach');
  add(H(1, 21), 'Pesach VII', 'שביעי של פסח', 'major', 'Pesach');
  if (!israel) add(H(1, 22), 'Pesach VIII', 'אחרון של פסח', 'major', 'Pesach');
  if (y >= 5711) { // Yom HaShoah, moved off Friday and Sunday
    const w = dow(H(1, 27));
    add(H(1, w === 5 ? 26 : w === 0 ? 28 : 27), 'Yom HaShoah', 'יום השואה', 'modern');
  }
  if (y >= 5708) { // Yom HaZikaron and Yom HaAtzmaut, kept away from Shabbat
    const w = dow(H(2, 5));
    const [z, a] = w === 5 ? [3, 4] : w === 6 ? [2, 3] : w === 1 && y >= 5764 ? [5, 6] : [4, 5];
    add(H(2, z), 'Yom HaZikaron', 'יום הזיכרון', 'modern');
    add(H(2, a), 'Yom HaAtzmaut', 'יום העצמאות', 'modern');
  }
  add(H(2, 18), 'Lag BaOmer', 'ל״ג בעומר', 'minor');
  if (y >= 5727) add(H(2, 28), 'Yom Yerushalayim', 'יום ירושלים', 'modern');
  add(H(3, 5), 'Erev Shavuot', 'ערב שבועות', 'erev');
  add(H(3, 6), israel ? 'Shavuot' : 'Shavuot I', israel ? 'שבועות' : 'שבועות א׳', 'major', 'Shavuot');
  if (!israel) add(H(3, 7), 'Shavuot II', 'שבועות ב׳', 'major', 'Shavuot');
  add(dow(H(4, 17)) === 6 ? H(4, 18) : H(4, 17), 'Fast of the Seventeenth of Tammuz', 'שבעה עשר בתמוז', 'fast');
  add(dow(H(5, 9)) === 6 ? H(5, 10) : H(5, 9), 'Tisha B’Av', 'תשעה באב', 'fast');
  add(H(5, 15), 'Tu B’Av', 'ט״ו באב', 'minor');
  add(H(6, 29), 'Erev Rosh Hashanah', 'ערב ראש השנה', 'erev');
  evCache.set(key, map);
  return map;
}
const eventsOn = (rd, israel) => events(rd2h(rd).y, israel).get(rd) || [];
const holyShabbat = (rd, israel) => eventsOn(rd, israel).some(e => e.kind === 'major' || e.kind === 'cm');

// Omer: counted from the second night of Pesach; day n falls on 15 Nisan + n (counted the evening before)
function omer(rd) { const h = rd2h(rd), n = rd - h2rd(h.y, 1, 15); return n >= 1 && n <= 49 ? n : 0; }

// ---- Weekly Torah portion ----
const PARSHIYOT = [null, ['Bereshit', 'בראשית'], ['Noach', 'נח'], ['Lech-Lecha', 'לך לך'], ['Vayera', 'וירא'], ['Chayei Sarah', 'חיי שרה'],
  ['Toldot', 'תולדות'], ['Vayetzei', 'ויצא'], ['Vayishlach', 'וישלח'], ['Vayeshev', 'וישב'], ['Miketz', 'מקץ'], ['Vayigash', 'ויגש'],
  ['Vayechi', 'ויחי'], ['Shemot', 'שמות'], ['Vaera', 'וארא'], ['Bo', 'בא'], ['Beshalach', 'בשלח'], ['Yitro', 'יתרו'], ['Mishpatim', 'משפטים'],
  ['Terumah', 'תרומה'], ['Tetzaveh', 'תצוה'], ['Ki Tisa', 'כי תשא'], ['Vayakhel', 'ויקהל'], ['Pekudei', 'פקודי'], ['Vayikra', 'ויקרא'],
  ['Tzav', 'צו'], ['Shemini', 'שמיני'], ['Tazria', 'תזריע'], ['Metzora', 'מצורע'], ['Acharei Mot', 'אחרי מות'], ['Kedoshim', 'קדושים'],
  ['Emor', 'אמור'], ['Behar', 'בהר'], ['Bechukotai', 'בחקותי'], ['Bamidbar', 'במדבר'], ['Naso', 'נשא'], ['Beha’alotcha', 'בהעלותך'],
  ['Sh’lach', 'שלח'], ['Korach', 'קרח'], ['Chukat', 'חקת'], ['Balak', 'בלק'], ['Pinchas', 'פינחס'], ['Matot', 'מטות'], ['Masei', 'מסעי'],
  ['Devarim', 'דברים'], ['Va’etchanan', 'ואתחנן'], ['Eikev', 'עקב'], ['Re’eh', 'ראה'], ['Shoftim', 'שופטים'], ['Ki Teitzei', 'כי תצא'],
  ['Ki Tavo', 'כי תבוא'], ['Nitzavim', 'נצבים'], ['Vayelech', 'וילך'], ['Ha’azinu', 'האזינו']];

// Fill Shabbatot with portions first..last. Pairs that may be read together are listed by their first portion,
// in the order in which they are read apart when there are Shabbatot to spare.
function fill(out, sats, first, last, pairs) {
  const spare = sats.length - (last - first + 1 - pairs.length);
  if (spare < 0 || spare > pairs.length) console.warn('Torah portion count out of range', first, last, sats.length);
  const apart = new Set(pairs.slice(0, spare));
  let i = 0;
  for (let p = first; p <= last && i < sats.length; i++) {
    if (pairs.includes(p) && !apart.has(p)) { out.set(sats[i], [p, p + 1]); p += 2; } else { out.set(sats[i], [p]); p++; }
  }
}
const sedCache = new Map();
function sedrot(y, israel) {
  const key = y + (israel ? 'i' : 'd');
  if (sedCache.has(key)) return sedCache.get(key);
  const out = new Map(), start = newYear(y), end = newYear(y + 1);
  const sats = isr => { const a = []; for (let s = satOnOrBefore(start + 6); s < end; s += 7) if (!holyShabbat(s, isr)) a.push(s); return a; };
  if (!israel) {
    const all = sats(false), H = (m, d) => h2rd(y, m, d);
    const st = H(7, 23), bam = satOnOrBefore(H(3, 6) - 1), dev = satOnOrBefore(H(5, 9));
    const tishrei = all.filter(s => s < st);
    tishrei.forEach((s, i) => out.set(s, [tishrei.length === 2 && i === 0 ? 52 : 53]));
    // Bamidbar is read before Shavuot, Devarim before Tisha B'Av, Nitzavim before Rosh Hashanah.
    // A leap year that begins on Thursday has one Shabbat more before Shavuot than Bereshit–Bechukotai
    // can fill even with every pair read apart: there Bamidbar comes two weeks early and Naso before Shavuot.
    const winter = all.filter(s => s > st && s < dev), n1 = Math.min(33, winter.filter(s => s < bam).length);
    fill(out, winter.slice(0, n1), 1, 33, [22, 27, 29, 32]);
    fill(out, winter.slice(n1), 34, 43, [39, 42]);
    const together = [4, 6].includes(dow(end)); // Rosh Hashanah on Thursday or Shabbat: Nitzavim–Vayelech together
    fill(out, all.filter(s => s >= dev), 44, together ? 52 : 51, together ? [51] : []);
  } else {
    // Israel reads as the Diaspora does, except after a Shabbat that is a festival only in the Diaspora
    // (the eighth day of Pesach or second day of Shavuot): Israel reads the next portion that day and
    // reads apart the next pair from Behar–Bechukotai on (or Chukat–Balak, or Matot–Masei) that the
    // Diaspora reads together, after which both read alike again
    const dia = sedrot(y, false);
    for (const [s, p] of dia) out.set(s, p);
    const extra = sats(true).find(s => !dia.has(s));
    if (extra) {
      const later = [...dia.keys()].filter(s => s > extra).sort((a, b) => a - b);
      const j = later.findIndex(s => dia.get(s).length === 2 && dia.get(s)[0] >= 32);
      const units = [...later.slice(0, j).map(s => dia.get(s)), ...dia.get(later[j]).map(p => [p])];
      [extra, ...later.slice(0, j + 1)].forEach((s, i) => out.set(s, units[i]));
    }
  }
  sedCache.set(key, out);
  return out;
}
// The portion of the Shabbat on or after rd; null when that Shabbat is a festival
function parsha(rd, israel) {
  const s = rd + ((6 - dow(rd) + 7) % 7);
  const p = sedrot(rd2h(s).y, israel).get(s);
  return {rd: s, p: p || null, en: p ? p.map(i => PARSHIYOT[i][0]).join('–') : '', he: p ? p.map(i => PARSHIYOT[i][1]).join('־') : ''};
}

// ---- The moon (Jean Meeus, Astronomical Algorithms, 2nd ed., chapters 48 and 49) ----
const rad = Math.PI / 180, sin = x => Math.sin(x * rad), cos = x => Math.cos(x * rad);
const jdFromMs = ms => ms / DAY + 2440587.5, msFromJd = jd => (jd - 2440587.5) * DAY;
function deltaT(y) { // seconds, TT − UT
  const t = y - 2000;
  if (y >= 2005 && y < 2050) return 62.92 + 0.32217 * t + 0.005589 * t * t;
  if (y >= 1986 && y < 2005) return 63.86 + 0.3345 * t - 0.060374 * t ** 2 + 0.0017275 * t ** 3 + 0.000651814 * t ** 4 + 0.00002373599 * t ** 5;
  const u = (y - 1820) / 100; return -20 + 32 * u * u;
}
// Time of a principal phase: q = 0 new, 1 first quarter, 2 full, 3 last quarter. Returns ms since 1970 (UT).
function phaseTime(n, q) {
  const k = n + q / 4, T = k / 1236.85;
  let jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T - 0.00000015 * T ** 3 + 0.00000000073 * T ** 4;
  const E = 1 - 0.002516 * T - 0.0000074 * T * T;
  const M = 2.5534 + 29.1053567 * k - 0.0000014 * T * T - 0.00000011 * T ** 3;
  const Mp = 201.5643 + 385.81693528 * k + 0.0107582 * T * T + 0.00001238 * T ** 3 - 0.000000058 * T ** 4;
  const F = 160.7108 + 390.67050284 * k - 0.0016118 * T * T - 0.00000227 * T ** 3 + 0.000000011 * T ** 4;
  const O = 124.7746 - 1.56375588 * k + 0.0020672 * T * T + 0.00000215 * T ** 3;
  let c;
  if (q === 0 || q === 2) {
    const nw = q === 0;
    c = (nw ? -0.4072 : -0.40614) * sin(Mp) + (nw ? 0.17241 : 0.17302) * E * sin(M) + (nw ? 0.01608 : 0.01614) * sin(2 * Mp)
      + (nw ? 0.01039 : 0.01043) * sin(2 * F) + (nw ? 0.00739 : 0.00734) * E * sin(Mp - M) - (nw ? 0.00514 : 0.00515) * E * sin(Mp + M)
      + (nw ? 0.00208 : 0.00209) * E * E * sin(2 * M) - 0.00111 * sin(Mp - 2 * F) - 0.00057 * sin(Mp + 2 * F) + 0.00056 * E * sin(2 * Mp + M)
      - 0.00042 * sin(3 * Mp) + 0.00042 * E * sin(M + 2 * F) + 0.00038 * E * sin(M - 2 * F) - 0.00024 * E * sin(2 * Mp - M)
      - 0.00017 * sin(O) - 0.00007 * sin(Mp + 2 * M) + 0.00004 * sin(2 * Mp - 2 * F) + 0.00004 * sin(3 * M) + 0.00003 * sin(Mp + M - 2 * F)
      + 0.00003 * sin(2 * Mp + 2 * F) - 0.00003 * sin(Mp + M + 2 * F) + 0.00003 * sin(Mp - M + 2 * F) - 0.00002 * sin(Mp - M - 2 * F)
      - 0.00002 * sin(3 * Mp + M) + 0.00002 * sin(4 * Mp);
  } else {
    c = -0.62801 * sin(Mp) + 0.17172 * E * sin(M) - 0.01183 * E * sin(Mp + M) + 0.00862 * sin(2 * Mp) + 0.00804 * sin(2 * F)
      + 0.00454 * E * sin(Mp - M) + 0.00204 * E * E * sin(2 * M) - 0.0018 * sin(Mp - 2 * F) - 0.0007 * sin(Mp + 2 * F) - 0.0004 * sin(3 * Mp)
      - 0.00034 * E * sin(2 * Mp - M) + 0.00032 * E * sin(M + 2 * F) + 0.00032 * E * sin(M - 2 * F) - 0.00028 * E * E * sin(Mp + 2 * M)
      + 0.00027 * E * sin(2 * Mp + M) - 0.00017 * sin(O) - 0.00005 * sin(Mp - M - 2 * F) + 0.00004 * sin(2 * Mp + 2 * F)
      - 0.00004 * sin(Mp + M + 2 * F) + 0.00004 * sin(Mp - 2 * M) + 0.00003 * sin(Mp + M - 2 * F) + 0.00003 * sin(3 * M)
      + 0.00002 * sin(2 * Mp - 2 * F) + 0.00002 * sin(Mp - M + 2 * F) - 0.00002 * sin(3 * Mp + M);
    const W = 0.00306 - 0.00038 * E * cos(M) + 0.00026 * cos(Mp) - 0.00002 * cos(Mp - M) + 0.00002 * cos(Mp + M) + 0.00002 * cos(2 * F);
    c += q === 1 ? W : -W;
  }
  const A = [[299.77, 0.107408, 0.000325], [251.88, 0.016321, 0.000165], [251.83, 26.651886, 0.000164], [349.42, 36.412478, 0.000126],
    [84.66, 18.206239, 0.00011], [141.74, 53.303771, 0.000062], [207.14, 2.453732, 0.00006], [154.84, 7.30686, 0.000056],
    [34.52, 27.261239, 0.000047], [207.19, 0.121824, 0.000042], [291.34, 1.844379, 0.00004], [161.72, 24.198154, 0.000037],
    [239.56, 25.513099, 0.000035], [331.55, 3.592518, 0.000023]];
  let pl = 0;
  A.forEach(([a, b, f], i) => { pl += f * sin(a + b * k - (i === 0 ? 0.009173 * T * T : 0)); });
  jde += c + pl;
  const ms = msFromJd(jde);
  return ms - deltaT(new Date(ms).getUTCFullYear()) * 1000;
}
const SYN = 29.530588861;
// Principal phases between two moments (ms), in order: [{ms, q}]
function phasesBetween(a, b) {
  const out = [], n0 = Math.floor((jdFromMs(a) - 2451550.1) / SYN) - 1, n1 = Math.ceil((jdFromMs(b) - 2451550.1) / SYN) + 1;
  for (let n = n0; n <= n1; n++) for (let q = 0; q < 4; q++) { const t = phaseTime(n, q); if (t >= a && t < b) out.push({ms: t, q}); }
  return out.sort((x, y) => x.ms - y.ms);
}
// Illuminated fraction, waxing or waning, age since new moon and the next principal phase, at a moment (ms)
function moonAt(ms) {
  const T = (jdFromMs(ms) - 2451545) / 36525;
  const D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, Mp = 134.9633964 + 477198.8675055 * T;
  const i = 180 - D - 6.289 * sin(Mp) + 2.1 * sin(M) - 1.274 * sin(2 * D - Mp) - 0.658 * sin(2 * D) - 0.214 * sin(2 * Mp) - 0.11 * sin(D);
  const around = phasesBetween(ms - 32 * DAY, ms + 32 * DAY);
  const prev = around.filter(p => p.ms <= ms), next = around.find(p => p.ms > ms);
  const lastNew = prev.filter(p => p.q === 0).pop(), last = prev.pop();
  return {frac: (1 + cos(i)) / 2, waxing: last ? last.q < 2 : true, age: lastNew ? (ms - lastNew.ms) / DAY : 0, last, next};
}
// ---- The sun: the evening moment on a civil date when the sun's centre is `depth` degrees below the
// horizon at a place (latitude north +, longitude east +). SUNSET marks sunset itself: the sun's upper edge on
// the horizon, with refraction 34′ and the sun's radius, 959.63″ at one astronomical unit and so a little larger
// when the earth is nearer the sun (16.3′ in January, 15.7′ in July). Hebcal.com's own server calculates sunset
// so: its times agree with these to the second, while the published @hebcal/noaa, with a fixed 16′, differs by up
// to 4 seconds. 8.5° is nightfall (tzeit hakochavim); 7.083° and 6.45° end fasts. Returns ms (UT), or null where
// the sun never sinks so far. The NOAA solar calculation (after Jean Meeus), step for step as Hebcal.com's
// NOAACalculator (from KosherJava) makes it: solar noon first, then the moment with the sun's declination and
// the equation of time at noon, then once more with them at that moment. Ported from @hebcal/noaa
// (https://github.com/hebcal/noaa, GNU LGPL 2.1), itself derived from the KosherJava zmanim library by
// Eliyahu Hershfeld (https://github.com/KosherJava/zmanim), with thanks.
const SUNSET = 50 / 60;
function sunAt(rd, lat, lon, depth, rising) {
  const r = Math.PI / 180, jd = rd - 719163 + 2440587.5, lw = -lon;   // Julian day at 0h UT; longitude west +
  const T = j => (j - 2451545) / 36525;
  const sun = t => {
    let L0 = 280.46646 + t * (36000.76983 + 0.0003032 * t);
    while (L0 > 360) L0 -= 360; while (L0 < 0) L0 += 360;
    const M = 357.52911 + t * (35999.05029 - 0.0001537 * t);
    const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
    const C = Math.sin(M * r) * (1.914602 - t * (0.004817 + 0.000014 * t)) + Math.sin(2 * M * r) * (0.019993 - 0.000101 * t) + Math.sin(3 * M * r) * 0.000289;
    const omega = 125.04 - 1934.136 * t, lambda = L0 + C - 0.00569 - 0.00478 * Math.sin(omega * r);
    const eps = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(omega * r);
    const y = Math.tan(eps * r / 2) ** 2;
    const eq = 4 / r * (y * Math.sin(2 * L0 * r) - 2 * e * Math.sin(M * r) + 4 * e * y * Math.sin(M * r) * Math.cos(2 * L0 * r)
      - 0.5 * y * y * Math.sin(4 * L0 * r) - 1.25 * e * e * Math.sin(2 * M * r));
    const R = 1.000001018 * (1 - e * e) / (1 + e * Math.cos((M + C) * r));  // distance from the sun, in AU
    return {eq, dec: Math.asin(Math.sin(eps * r) * Math.sin(lambda * r)), R};
  };
  const zen = (90 + (depth === SUNSET ? 34 / 60 + 959.63 / 3600 / sun(T(jd + 0.5)).R : depth)) * r;
  const noonEq1 = sun(T(jd + lw / 360)).eq, noon1 = 720 + 4 * lw - noonEq1;
  const noon = 720 + 4 * lw - sun(T(jd - 0.5 + noon1 / 1440)).eq;  // as in the original, including its half day
  let s = sun(T(jd + noon / 1440)), min = NaN;
  for (let pass = 0; pass < 2; pass++) {
    const h = Math.acos(Math.cos(zen) / (Math.cos(lat * r) * Math.cos(s.dec)) - Math.tan(lat * r) * Math.tan(s.dec)) / r;
    min = 720 + 4 * (lw + (rising ? -h : h)) - s.eq;
    if (Number.isNaN(min)) return null;
    s = sun(T(jd + min / 1440));
  }
  return (jd - 2440587.5) * 86400000 + min * 60000;
}
const sunDown = (rd, lat, lon, depth) => sunAt(rd, lat, lon, depth, false);
// the same in the morning: when the sun rises to `depth` degrees below the horizon (16.1° is dawn, alot hashachar)
const sunUp = (rd, lat, lon, depth) => sunAt(rd, lat, lon, depth, true);

const PHASES = ['New moon', 'First quarter', 'Full moon', 'Last quarter'];
const BETWEEN = ['Waxing crescent', 'Waxing gibbous', 'Waning gibbous', 'Waning crescent'];

return {g2rd, rd2g, dow, h2rd, rd2h, leap, monthLen, monthsOf, lastMonth, newYear, monthName, heNum, heYear, molad,
  events, eventsOn, omer, parsha, sedrot, PARSHIYOT, phasesBetween, moonAt, PHASES, BETWEEN, DAY, sunDown, sunUp, SUNSET};
})();
if (typeof module !== 'undefined') module.exports = HC;
