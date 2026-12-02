// Tests for the DOM-free engine that lives inside index.html:
// parser, time zones, analysis, filters and the demo-data generator.
//
//   node tests/engine.test.js        (Node 18+, no dependencies)
//
// The test pulls the <script> out of ../index.html and runs it in a bare `vm`
// context (no document, no window), so it tests exactly what ships.
// All data below is invented. Never put a real Takeout file in this repo.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const m = html.match(/<script>\n([\s\S]*)<\/script>/);
assert(m, 'could not find the <script> block in index.html');

const code = m[1] + `
;globalThis.__api = { takeoutParserFactory, computeLocal, buildMask, aggregate, defaultFilters, buildIndex,
  makeDemoJson, buildTimeline, yearChampions, discoveries, rewatched, adStats, channelDetail, pickDefaultYear,
  topForPart, topForHour, civilFromDays, daysFromCivil };`;
const ctx = vm.createContext({ console, setTimeout, URL: {}, Blob: function () { }, Worker: undefined });
vm.runInContext(code, ctx, { filename: 'index.html<script>' });
const A = ctx.__api;

const noop = () => { };
let pass = 0;
const ok = (cond, msg) => { assert(cond, msg); pass++; };
const t0 = () => process.hrtime.bigint();
const ms = (a) => Number(process.hrtime.bigint() - a) / 1e6;
const P = () => A.takeoutParserFactory();

(async () => {
  // ---------------------------------------------------------------
  // 1. A tiny invented Hungarian-style export (11 videos + 1 ad).
  //    With fewer than 12 videos the parser falls back to its list of
  //    known "Watched ..." phrases, so this covers that path too.
  // ---------------------------------------------------------------
  {
    const T0 = Date.UTC(2026, 10, 14, 8, 0, 0);          // 2026-11-14 08:00 UTC
    const HU = 'Megtekintette a következőt: ';
    const chan = (name) => ({ name, url: 'https://www.youtube.com/channel/UC' + Buffer.from(name).toString('hex').slice(0, 22).padEnd(22, '0') });
    let n = 0;
    const video = (off, title, channel) => ({
      header: 'YouTube', title: HU + title, titleUrl: 'https://www.youtube.com/watch?v=v' + String(++n).padStart(10, '0'),
      subtitles: [chan(channel)], time: new Date(T0 + off * 1000).toISOString(),
      products: ['YouTube'], activityControls: ['YouTube-os megtekintési előzmények']
    });
    const entries = [
      video(0,    'Retro mosógép felújítás, 1. rész',      'Kamu Műhely'),      // next open 8 min later  -> long
      video(480,  'Éjszakai beszélgetés a csillagokról',  'Hosszú Műsor'),     // 8 min                  -> long
      video(960,  'Gyors tipp: kávé 20 másodpercben',     'Gyors Pillanatok'), // next open 33 s later   -> short
      video(993,  'Egy perc nyugalom',                    'Lassú Csatorna'),   // next open 62 s later   -> short
      video(1055, 'Macska vs. porszívó #shorts',          'Cica TV'),          // hashtag                -> short
      { header: 'YouTube', title: HU + 'Vedd meg most a csodaporszívót!', titleUrl: 'https://www.youtube.com/watch?v=adAdAdAdAd1',
        description: 'Megtekintette a következőt: hirdetés', details: [{ name: 'A Google Hirdetésekből' }],
        time: new Date(T0 + 1100 * 1000).toISOString(), products: ['YouTube'], activityControls: ['YouTube-os megtekintési előzmények'] },
      video(1655, 'Retro mosógép felújítás, 2. rész',     'Kamu Műhely'),
      video(3155, 'Mi lett a postással?',                 'Hosszú Műsor'),
      video(4055, 'Retro mosógép felújítás, 3. rész',     'Kamu Műhely'),
      video(5255, 'A macska új kedvence',                 'Cica TV'),
      video(5955, 'Pénteki vita',                         'Hosszú Műsor'),
      video(9955, 'Retro mosógép felújítás, 4. rész',     'Kamu Műhely')       // last open: no "next" -> long
    ];
    entries.reverse();                                     // Takeout is newest-first
    const ds = await P().run({ text: JSON.stringify(entries) }, noop);

    ok(ds.n === 12, 'sample n=' + ds.n);
    ok(ds.meta.pre === HU, 'known-prefix fallback: ' + JSON.stringify(ds.meta.pre));
    ok(ds.meta.counts.ad === 1 && ds.meta.counts.video === 11, 'sample counts ' + JSON.stringify(ds.meta.counts));
    ok(ds.T[0] <= ds.T[ds.n - 1], 'sorted ascending');
    ok(ds.vTitle.includes('Retro mosógép felújítás, 1. rész'), 'title cleaned of the wrapper text');
    ok(ds.chName.includes('Kamu Műhely') && ds.chName.includes('Cica TV'), 'channels found');
    ok(ds.chName.length === 5, 'five channels, got ' + ds.chName.length);

    const isShort = (title) => { for (let i = 0; i < ds.n; i++) if (ds.vTitle[ds.V[i]] === title) return (ds.F[i] & 4) !== 0; throw new Error('no such title ' + title); };
    ok(isShort('Macska vs. porszívó #shorts') === true, '#shorts hashtag -> short');
    ok(isShort('Gyors tipp: kávé 20 másodpercben') === true, '33 s to the next open -> short');
    ok(isShort('Egy perc nyugalom') === true, '62 s to the next open -> short');
    ok(isShort('Retro mosógép felújítás, 1. rész') === false, '8 min to the next open -> long');
    ok(isShort('Retro mosógép felújítás, 4. rész') === false, 'last open has no next -> long');
    ok(isShort('Pénteki vita') === false, 'long gap -> long');

    let adIdx = -1; for (let i = 0; i < ds.n; i++) if (ds.F[i] & 1) adIdx = i;
    ok(adIdx >= 0 && ds.CH[adIdx] === -1 && ds.V[adIdx] >= 0, 'ad is flagged and has no channel');
    console.log('  invented sample OK (prefix fallback, ad, Shorts guess)');
  }

  // ---------------------------------------------------------------
  // 1b. Shorts guess: scroll sessions, channel classification, hand overrides
  // ---------------------------------------------------------------
  {
    const DAY = 86400000, base = Date.UTC(2026, 5, 1, 10, 0, 0);
    let id = 0;
    const mk = (t, channel, title) => ({
      header: 'YouTube', title: 'Watched ' + (title || 'clip ' + id), titleUrl: 'https://www.youtube.com/watch?v=s' + String(++id).padStart(10, '0'),
      subtitles: [{ name: channel, url: 'https://www.youtube.com/channel/UC' + channel.replace(/\W/g, '').padEnd(22, '0') }],
      time: new Date(t).toISOString(), products: ['YouTube']
    });
    const E = [];
    // "Shorts Central": 5 scroll sessions x 4 opens, 45 s apart; 3 of 4 look like Shorts -> 75% -> a Shorts channel
    for (let s = 0; s < 5; s++) for (let k = 0; k < 4; k++) E.push(mk(base + s * 3600000 + k * 45000, 'Shorts Central'));
    // "Slow Talks": 16 lone opens a day apart-ish, one quick pair, one #shorts title -> a long-form channel
    for (let k = 0; k < 16; k++) E.push(mk(base + 2 * DAY + k * 1500000, 'Slow Talks'));
    E.push(mk(base + 2 * DAY + 16 * 1500000 + 30000, 'Slow Talks'));            // the pair partner (gap 30 s before it)
    E.push(mk(base + 3 * DAY, 'Slow Talks', 'Quick tip #shorts'));
    // "Half n Half": 20 opens, a 5-open scroll session (4 flagged) and 15 lone opens -> a mix
    for (let k = 0; k < 5; k++) E.push(mk(base + 4 * DAY + k * 50000, 'Half n Half'));
    for (let k = 0; k < 15; k++) E.push(mk(base + 5 * DAY + k * 1500000, 'Half n Half'));
    // "Tiny": too few opens to classify; one 30 s pair
    E.push(mk(base + 6 * DAY, 'Tiny')); E.push(mk(base + 6 * DAY + 30000, 'Tiny')); E.push(mk(base + 6 * DAY + 3600000, 'Tiny'));
    E.sort((a, b) => (a.time < b.time ? 1 : -1));
    const ds = await P().run({ text: JSON.stringify(E) }, noop);
    const ci = (name) => ds.chName.indexOf(name);
    const kind = (name) => ds.chKind[ci(name)];
    const shortOf = (name) => { let n = 0, s = 0; for (let i = 0; i < ds.n; i++) if (ds.CH[i] === ci(name)) { n++; if (ds.F[i] & 4) s++; } return [s, n]; };
    ok(kind('Shorts Central') === 3, 'Shorts Central is a Shorts channel: ' + kind('Shorts Central'));
    ok(shortOf('Shorts Central')[0] === 20, 'every open of a Shorts channel counts, even the last of each session: ' + shortOf('Shorts Central'));
    ok(kind('Slow Talks') === 1, 'Slow Talks is long-form: ' + kind('Slow Talks') + ' frac ' + ds.chFrac[ci('Slow Talks')]);
    ok(shortOf('Slow Talks')[0] === 1, 'only the hard #shorts clue survives on a long-form channel: ' + shortOf('Slow Talks'));
    ok(kind('Half n Half') === 2, 'Half n Half is a mix: ' + kind('Half n Half') + ' frac ' + ds.chFrac[ci('Half n Half')]);
    ok(shortOf('Half n Half')[0] === 4, 'a mix keeps its per-video guess (the scroll session minus its last open): ' + shortOf('Half n Half'));
    ok(kind('Tiny') === 0, 'too few opens -> unclassified');
    ok(shortOf('Tiny')[0] === 1, 'unclassified channels keep the per-video guess');

    // hand overrides win over the guess, in the length filter only
    const loc = A.computeLocal(ds, 'UTC'); A.buildIndex(ds);
    const count = (len) => { const mk2 = A.buildMask(ds, loc, Object.assign(A.defaultFilters(), { len })); let n = 0; for (let i = 0; i < ds.n; i++) n += mk2[i]; return n; };
    const s0 = count('short'), l0 = count('long');
    ok(s0 + l0 === ds.n, 'short + long = all before overrides');
    ds.ovr = new Uint8Array(ds.chName.length);
    ds.ovr[ci('Slow Talks')] = 1;                       // force Shorts (18 opens)
    ok(count('short') === s0 - 1 + 18, 'forcing a channel to Shorts: ' + count('short'));
    ds.ovr[ci('Slow Talks')] = 2; ds.ovr[ci('Shorts Central')] = 2;   // force long
    ok(count('short') === s0 - 1 - 20, 'forcing channels to long: ' + count('short'));
    ok(count('short') + count('long') === ds.n, 'short + long = all after overrides');
    console.log('  Shorts guess OK (scroll sessions, channel kinds, overrides)');
  }

  // ---------------------------------------------------------------
  // 2. Demo data, both languages, through the real parser
  // ---------------------------------------------------------------
  for (const lang of ['hu', 'en']) {
    let a = t0();
    const json = A.makeDemoJson(lang, new Date('2026-12-02T14:00:00Z'));
    const tGen = ms(a);
    a = t0();
    const ds = await P().run({ text: json }, noop);
    const tParse = ms(a);
    const exp = lang === 'hu' ? 'Megtekintette a következőt: ' : 'Watched ';
    ok(ds.meta.pre === exp, lang + ' prefix detected: ' + JSON.stringify(ds.meta.pre));
    ok(ds.meta.suf === '', lang + ' suffix empty: ' + JSON.stringify(ds.meta.suf));
    ok(ds.vTitle.every((t) => !t.startsWith('Watched ') && !t.startsWith('Megtekintette')), 'titles clean');
    const c = ds.meta.counts;
    ok(c.video > 5000 && c.ad > 100 && c.music > 100 && c.removed > 5 && c.post > 3, lang + ' counts ' + JSON.stringify(c));
    console.log(`  [${lang}] gen ${tGen.toFixed(0)}ms (${(json.length / 1e6).toFixed(1)} MB), parse ${tParse.toFixed(0)}ms, n=${ds.n}`, JSON.stringify(c), 'channels', ds.chName.length, 'videos', ds.vId.length);
    ok(ds.T.every((t, i) => i === 0 || t >= ds.T[i - 1]), 'chronological');

    // time zones: hour / day / month / year / weekday agree with Intl
    // (DST, half-hour and 45-minute offsets, southern hemisphere)
    for (const tz of ['UTC', 'Europe/Budapest', 'America/New_York', 'Australia/Lord_Howe', 'Asia/Kolkata', 'Pacific/Auckland', 'America/Sao_Paulo', 'Asia/Kathmandu']) {
      a = t0();
      const loc = A.computeLocal(ds, tz);
      const tl = ms(a);
      const f = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', weekday: 'short' });
      let bad = 0;
      for (let k = 0; k < 4000; k++) {
        const i = Math.floor((k * 2654435761) % ds.n);
        const parts = Object.fromEntries(f.formatToParts(new Date(ds.T[i])).map((p) => [p.type, p.value]));
        const wd = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(parts.weekday);
        if (+parts.hour % 24 !== loc.HOUR[i] || +parts.year !== loc.YEAR[i] || +parts.month - 1 !== loc.MON[i] || wd !== loc.DOW[i]) bad++;
        const civ = A.civilFromDays(loc.DAY[i]);
        if (civ[0] !== +parts.year || civ[1] !== +parts.month || civ[2] !== +parts.day) bad++;
      }
      ok(bad === 0, `${tz}: ${bad} mismatches vs Intl`);
      if (lang === 'hu') console.log(`  tz ${tz.padEnd(20)} ok (${tl.toFixed(0)}ms)`);
    }

    // masks + aggregate
    const loc = A.computeLocal(ds, 'Europe/Budapest');
    A.buildIndex(ds);
    const f = A.defaultFilters();
    let mask = A.buildMask(ds, loc, f);
    let n1 = 0; for (let i = 0; i < ds.n; i++) n1 += mask[i];
    ok(n1 === c.video + c.removed, `default mask = video+removed (${n1} vs ${c.video + c.removed})`);
    const yr = A.pickDefaultYear(ds, loc);
    ok(yr === 2026, 'default year ' + yr);
    a = t0();
    const agg = A.aggregate(ds, loc, mask, yr);
    console.log(`  aggregate ${ms(a).toFixed(0)}ms total=${agg.total} activeDays=${agg.activeDays} uniqueCh=${agg.uniqueChannels} streak=${agg.streak.len} record=${agg.record.n}`);
    const sum = (arr) => Array.from(arr).reduce((x, y) => x + y, 0);
    ok(sum(agg.hours) === agg.total && sum(agg.dow) === agg.total && sum(agg.months) === agg.total && sum(agg.seasons) === agg.total && sum(agg.parts) === agg.total, 'marginals sum to total');
    ok(sum(agg.dayArr) === agg.total, 'dayArr sums');
    ok(sum(agg.hd) === agg.total, 'heat map sums');
    ok(sum(agg.chCount) + agg.noChannel === agg.total, `chCount ${sum(agg.chCount)} + noChannel ${agg.noChannel} = ${agg.total}`);
    const nCh = ds.chName.length; let badc = 0;
    for (let ch = 0; ch < nCh; ch++) { let s = 0; for (let h = 0; h < 24; h++) s += agg.chHour[h * nCh + ch]; if (s !== agg.chCount[ch]) badc++; }
    ok(badc === 0, 'per-channel hour table is consistent');
    ok(agg.perYear.reduce((x, y) => x + y, 0) === n1, 'perYear covers everything');
    console.log('  top5:', agg.chOrder.slice(0, 5).map((ch) => ds.chName[ch] + ':' + agg.chCount[ch]).join(' | '));
    console.log('  parts (night, morning, afternoon, evening):', Array.from(agg.parts).join(','));

    let manual = 0; for (let i = 0; i < ds.n; i++) if (mask[i] && loc.YEAR[i] === yr) manual++;
    ok(manual === agg.total, 'year total matches a manual count');

    // all years, champions, discoveries
    const aggAll = A.aggregate(ds, loc, mask, 'all');
    ok(aggAll.total === n1, 'all-years total');
    const champs = A.yearChampions(aggAll, nCh, loc);
    ok(champs.length === 6, 'six champion years: ' + champs.length);
    console.log('  champions:', champs.map((x) => x.year + ' ' + ds.chName[x.ch] + ' ' + x.n + '/' + x.total).join(' · '));
    const disc = A.discoveries(agg, ds, loc, 2026);
    ok(disc && !disc.firstYear, 'discoveries computed');
    console.log('  new loves 2026:', disc.news.slice(0, 3).map(([ch, n]) => ds.chName[ch] + ':' + n).join(', '), '| gone:', disc.gone.slice(0, 3).map(([ch, n]) => ds.chName[ch] + ':' + n).join(', '));
    ok(A.discoveries(agg, ds, loc, 2021).firstYear === true, 'first year is flagged');

    // timeline
    const tlY = A.buildTimeline(agg, loc, 2026);
    ok(tlY.pts.length === 53 && tlY.chap.length === 12, 'single year: 53 weeks, 12 month chapters');
    ok(Math.abs(tlY.chap.reduce((x, c2) => x + c2.frac, 0) - 1) < 1e-9, 'chapters cover 100%');
    ok(tlY.pts.reduce((x, p) => x + p.v, 0) === agg.total, 'timeline sums to total');
    const tlA = A.buildTimeline(aggAll, loc, 'all');
    ok(tlA.chap.length === 6 && Math.abs(tlA.chap.reduce((x, c2) => x + c2.frac, 0) - 1) < 1e-9, 'all years: one chapter per year');
    ok(tlA.pts.reduce((x, p) => x + p.v, 0) === aggAll.total, 'monthly timeline sums');

    // rewatched / ads
    ok(A.rewatched(agg, ds, 5).length > 0, 'rewatched videos exist');
    const ads = A.adStats(ds, loc, f, 2026);
    ok(ads.total > 20 && ads.list.length > 3, 'ads found ' + ads.total);
    console.log('  ads 2026:', ads.total, 'share', (ads.share * 100).toFixed(1) + '%', 'top:', ds.vTitle[ads.list[0][0]], ads.list[0][1]);

    // channel detail
    const c0 = agg.chOrder[0];
    const det = A.channelDetail(ds, loc, mask, c0, 2026);
    ok(det.range === agg.chCount[c0], 'channel detail (range) == chCount');
    ok(det.all >= det.range, 'channel detail (all) >= range');
    ok(det.parts.reduce((x, y) => x + y, 0) === det.range, 'channel detail day parts');
    ok(A.topForPart(agg, nCh, 0, 3).length && A.topForHour(agg, nCh, 23), 'top channel per part / hour');

    // filters
    const fShort = A.buildMask(ds, loc, Object.assign(A.defaultFilters(), { len: 'short' }));
    const fLong = A.buildMask(ds, loc, Object.assign(A.defaultFilters(), { len: 'long' }));
    let ns = 0, nl = 0; for (let i = 0; i < ds.n; i++) { ns += fShort[i]; nl += fLong[i]; }
    ok(ns + nl === n1, 'short + long = all');
    ok(ns > 0.2 * n1 && ns < 0.8 * n1, 'Shorts share is plausible ' + (ns / n1).toFixed(2));
    const fMusic = A.buildMask(ds, loc, Object.assign(A.defaultFilters(), { music: 'only', ads: 'exclude' }));
    let nm = 0; for (let i = 0; i < ds.n; i++) nm += fMusic[i];
    ok(nm === c.music, 'music only ' + nm + ' vs ' + c.music);
    const fAds = A.buildMask(ds, loc, Object.assign(A.defaultFilters(), { ads: 'only' }));
    let na = 0; for (let i = 0; i < ds.n; i++) na += fAds[i];
    ok(na === c.ad, 'ads only');
    const fNight = A.buildMask(ds, loc, Object.assign(A.defaultFilters(), { parts: new Set([0]) }));
    for (let i = 0, k = 0; i < ds.n && k < 50; i++) if (fNight[i]) { k++; ok(loc.HOUR[i] < 6, 'night hours'); }
    const fWinter = A.buildMask(ds, loc, Object.assign(A.defaultFilters(), { seasons: new Set([0]) }));
    for (let i = 0, k = 0; i < ds.n && k < 200; i++) if (fWinter[i]) { k++; ok([11, 0, 1].includes(loc.MON[i]), 'winter months'); }
    const fWe = A.buildMask(ds, loc, Object.assign(A.defaultFilters(), { week: 'weekend' }));
    for (let i = 0, k = 0; i < ds.n && k < 200; i++) if (fWe[i]) { k++; ok(loc.DOW[i] >= 5, 'weekend'); }
  }

  // ---------------------------------------------------------------
  // 3. Error handling: every failure has a code the UI can explain
  // ---------------------------------------------------------------
  {
    const expectFail = async (input, code) => {
      try { await P().run(input, noop); } catch (e) { ok(e.code === code, `expected ${code}, got ${e.code}`); return; }
      throw new Error('no failure for ' + code);
    };
    await expectFail({ text: '<html><body>nope</body></html>' }, 'html');
    await expectFail({ text: '{"a":1}' }, 'format');
    await expectFail({ text: 'not json at all' }, 'json');
    await expectFail({ text: '[]' }, 'empty');
    await expectFail({ text: JSON.stringify([{ header: 'YouTube', title: 'Searched for cats', titleUrl: 'https://www.youtube.com/results?search_query=cats', time: '2026-01-01T00:00:00Z' }]) }, 'empty');
    await expectFail({ file: { slice: () => ({ arrayBuffer: async () => new Uint8Array([0x50, 0x4b, 3, 4]).buffer }) } }, 'zip');
    console.log('  error codes OK');
  }

  // ---------------------------------------------------------------
  // 4. Language independence: BOM + a Japanese-style suffix wrapper
  // ---------------------------------------------------------------
  {
    const entries = [];
    for (let i = 0; i < 60; i++) entries.push({
      header: 'YouTube',
      title: ['Alpha', 'Bravo', 'Cobra', 'Delta', 'Echo', 'Fox', 'Golf'][i % 7] + ' video ' + i * 7 + ' ' + 'xyz'.repeat(i % 3) + ' を視聴しました',
      titleUrl: 'https://www.youtube.com/watch?v=' + String(i).padStart(11, 'a'),
      subtitles: [{ name: 'Ch' + (i % 5), url: 'https://www.youtube.com/channel/UC' + (i % 5) }],
      time: new Date(Date.UTC(2025, 0, 1, i)).toISOString()
    });
    const ds = await P().run({ text: '﻿' + JSON.stringify(entries) }, noop);
    ok(ds.meta.suf.endsWith('を視聴しました'), 'suffix wrapper detected: ' + JSON.stringify(ds.meta.suf));
    ok(/^[A-Z][a-z]+ video/.test(ds.vTitle[0]), 'prefix not eaten: ' + ds.vTitle[0]);
    ok(!ds.vTitle[0].includes('視聴'), 'suffix stripped: ' + ds.vTitle[0]);
    console.log('  suffix-style language + BOM OK ->', JSON.stringify(ds.vTitle[0]));
  }

  // ---------------------------------------------------------------
  // 5. Scale: the demo data repeated until it is a few hundred thousand entries
  // ---------------------------------------------------------------
  {
    const base = JSON.parse(A.makeDemoJson('en', new Date('2026-12-02T14:00:00Z')));
    const big = [];
    for (let k = 0; k < 14; k++) for (const e of base) {
      const c = Object.assign({}, e);
      c.time = new Date(Date.parse(e.time) - k * 86400000 * (k % 3)).toISOString();
      big.push(c);
    }
    big.sort((a, b) => (a.time < b.time ? 1 : -1));
    const text = JSON.stringify(big);
    let a = t0();
    const ds = await P().run({ text }, noop);
    const tp = ms(a);
    a = t0(); const loc = A.computeLocal(ds, 'Europe/Budapest'); const tl = ms(a);
    A.buildIndex(ds);
    a = t0(); const mask = A.buildMask(ds, loc, A.defaultFilters()); const tm = ms(a);
    a = t0(); const agg = A.aggregate(ds, loc, mask, 'all'); const ta = ms(a);
    ok(ds.n === big.length, 'every entry survived: ' + ds.n + ' of ' + big.length);
    ok(agg.total > 0 && agg.total <= ds.n, 'aggregate over the big set');
    console.log(`  scale n=${ds.n} (${(text.length / 1e6).toFixed(0)} MB): parse ${tp.toFixed(0)}ms, local ${tl.toFixed(0)}ms, mask ${tm.toFixed(0)}ms, aggregate ${ta.toFixed(0)}ms, channels ${ds.chName.length}`);
  }

  console.log(`\nALL ${pass} ASSERTIONS PASSED`);
})().catch((e) => { console.error('FAIL:', e); process.exit(1); });
