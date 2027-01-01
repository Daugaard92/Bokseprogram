/* ===== Bibliotek og generator. Indholdet kommer fra Mathias' egne bokse-noter. ===== */
const mulberry = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const shuffle = (r, arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sample = (r, arr, n) => shuffle(r, arr).slice(0, n);
const sampleOrdered = (r, arr, n) => { const idx = shuffle(r, arr.map((_, i) => i)).slice(0, n).sort((a, b) => a - b); return idx.map(i => arr[i]); };
const choice = (r, arr) => arr[Math.floor(r() * arr.length)];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const seg = (l, s, k = 'w', d = '') => ({ l, s, k, d });
const nm = (it) => Array.isArray(it) ? it[0] : it;
const A = 'Første makker', B = 'Anden makker';

function ivSegs(items, work, rest, rounds = 1) {
  const out = [];
  for (let r = 0; r < rounds; r++) items.forEach((it, i) => {
    out.push(seg(nm(it), work, 'w', rounds > 1 ? `Runde ${r + 1} af ${rounds}` : ''));
    const last = r === rounds - 1 && i === items.length - 1;
    if (rest > 0 && !last) out.push(seg('Pause', rest, 'r'));
  });
  return out;
}
const tim = (w, r, rounds) => `${w} sek. aktiv` + (r ? ` / ${r} sek. pause` : ', ingen pause') + (rounds > 1 ? ` · ${rounds} runder` : '');

const LIB = [];
const add = (m) => { LIB.push(m); };

/* Intervalblok: en liste af øvelser på tid. */
function IV(o) {
  add({ ...o, rand: !!o.pool, def: o.pre ? null : { kind: 'iv', work: o.work, rest: o.rest, rounds: o.rounds || 1, all: o.items || o.pool, pick: o.pool ? Math.min(o.pick || (o.fit ? o.fit[2] : o.pool.length), o.pool.length) : 0 }, make(r, fit) {
    let items = o.items, rounds = o.rounds || 1;
    if (o.pool) {
      let n = o.pick || o.pool.length;
      if (o.fit) { const per = (o.work + o.rest) * rounds / 60; n = clamp(Math.floor((fit || o.fit[2] * per) / per), o.fit[0], o.fit[1]); }
      items = o.ordered ? sampleOrdered(r, o.pool, n) : sample(r, o.pool, n);
    }
    if (o.fitRounds && fit) { const one = items.length * (o.work + o.rest) / 60; rounds = clamp(Math.floor((fit + 0.6) / one), o.fitRounds[0], o.fitRounds[1]); }
    const pre = (o.pre || []).map(p => seg(p[0], p[1], 'w'));
    return { setup: o.setup || '', timing: o.timing || tim(o.work, o.rest, rounds),
      view: { t: 'list', items: [...(o.pre || []).map(p => `${p[0]} (${p[1]} sek.)`), ...items] },
      segs: [...pre, ...ivSegs(items, o.work, o.rest, rounds)] };
  } });
}

/* Tabel med slag + øvelse, hvor makkerne bytter roller. */
function PAIR(o) {
  add({ ...o, rand: !!(o.variants && o.variants.length > 1), def: { kind: 'pair', secs: o.secs, swap: !!o.swap, head: o.head }, make(r) {
    const rows = o.variants ? choice(r, o.variants) : o.rows;
    const [sa, sb] = o.secs; const segs = [];
    (o.swap ? [A, B] : ['']).forEach((p, pi) => {
      if (pi > 0) segs.push(seg('Byt roller', o.swapSec || 15, 's'));
      rows.forEach(row => { segs.push(seg(sb ? row[0] : `${row[0]}, så ${row[1].toLowerCase()}`, sa, 'w', p)); if (sb) segs.push(seg(row[1], sb, 'w', p)); });
    });
    return { setup: o.setup, timing: o.timing, view: { t: 'table', head: o.head, rows }, segs };
  } });
}

/* ---------------------------------------------------------------- OPVARMNING */
const KALD = ['Høje knæ', 'Hælspark', 'Sidelæns løb', 'Baglæns løb', 'Jog + 2 lette skyggeboks-slag', 'Hurtige små skridt', 'Spidsløb (høje tåspidser, hurtige fødder)', 'Hælspark med armkryds foran brystet', 'Sidelæns crossover-shuffle (skift retning)', 'Baglæns jog + armcirkler', 'Jog + 3 skyggeboks-uppercuts', 'Karioka (krydsben sidelæns)', 'Stop og rør gulvet, eksplosivt op i skyggeboks', 'Sidelæns shuffle (skift retning)', 'Hurtige små trippeskridt, frys i squat', 'Boksefødder: små hop på forfødderne med garden oppe', 'Høje knæ, "slag!", 4 hurtige jabs, videre', 'Sidelæns shuffle, "ned!", rør gulvet, videre', 'Jog + duk under "rebet"', 'Jog + skulderfinter (lille dyk til venstre/højre)', 'Jog med skulderrul frem/tilbage', 'Høje knæ, fang knæet med modsat hånd', 'Hælspark med hænderne oppe i gard', 'Sidelæns shuffle i lav gard', 'Slalom med skarpe retningsskift', 'Jog, "stop!", 5 hurtige jabs, videre', 'Høje knæ med armtræk ned', 'Hælspark + skulderrul', 'Stop og squat', 'Spring ud til siderne, skift mellem små og store spring'];
add({ id: 'w01', cat: 'warm', wt: 'open', name: 'Løb i sal med kald', grp: 'Alle', rand: true, make(r) {
  const items = ['Almindelig jog', ...sample(r, KALD, 8), 'Roligt jog'];
  return { setup: 'Alle løber rundt i salen. Du kalder skift hvert 30. sekund. Råb næste øvelse, mens de stadig kører den forrige.', timing: '10 kald · 30 sek. hver', view: { t: 'list', items }, segs: items.map(x => seg(x, 30, 'w')) };
} });

const AKT = [
  ['Squat + reach op over hovedet', 'Sumo squat + reach ned mellem ben, op i overhead reach', 'Cossack squat (skiftevis side, hælen i gulvet)', 'Deep squat hold + pulser op/ned'],
  ['Planke shoulder taps', 'Inchworm + 1 shoulder tap pr. side', 'Planke walkout + 1 armbøjning', 'Walkout, 1 armbøjning, 2 shoulder taps, walk tilbage', 'Armbøjning + reach frem'],
  ['4 høje knæ + 2 spraldemand', '3 spraldemænd + 3 lige skyggeslag', 'Seal jacks (armene klapper foran brystet)', '4 spraldemænd + 2 tuck jumps'],
  ['Reverse lunges skiftevis', 'Curtsy lunge + reach over modsat skulder', 'Reverse lunge + twist mod forreste knæ', 'Lateral lunge (skiftevis, hoften tilbage)', 'Reverse lunge + knæløft (eksplosivt op)'],
  ['Bjørnen (bear crawl på stedet, knæ 2-3 cm over gulv)', 'Krabbegang på stedet (numsen over gulvet)', 'Sidelæns bjørnegang (knæ 2-3 cm over gulv)', 'Bjørnegang frem/tilbage'],
  ['Skaters side til side', 'Lateral bound + kort hold på ét ben', 'Skater-hop + jab ved hver landing', 'Skaters med touch i gulvet'],
  ['Mountain climbers i roligt tempo', 'Slow spiderman climbers (knæ til albue)', 'Plank jacks', 'Slow mountain climbers (knæ til modsat albue)', 'Half burpees'],
  ['Hollow hold (ben let løftet)', 'Dead bug (modsat arm/ben strækkes ud)', 'Dead bug med 2 sek. hold i stræk', 'Hollow hold + små slag i luften'],
];
add({ id: 'w02', cat: 'warm', wt: 'akt', name: 'Aktiveringsblok', grp: 'Alle', rand: true, make(r, fit) {
  const items = AKT.map(slot => choice(r, slot)); const rounds = fit && fit < 7 ? 1 : 2;
  return { setup: 'Stående på stedet. Kør listen igennem uden pause.', timing: tim(30, 0, rounds), view: { t: 'list', items }, segs: ivSegs(items, 30, 0, rounds) };
} });

IV({ id: 'w03', cat: 'warm', wt: 'extra', name: 'Hurtige fødder', grp: 'Alle', work: 20, rest: 10, rounds: 3, fitRounds: [2, 3], setup: 'Kort og eksplosivt. 10 sekunder til at skifte øvelse.', items: ['Hurtige fødder på stedet', 'Squat + lille hop', 'Høje knæ sprint', 'Planke + knæ ind under kroppen', 'Spraldemand'] });

const SJIP_SLOTS = {
  s1: ['30 sek. squats + 30 sek. squat med dips', '30 sek. squats + 30 sek. squat med pulse', '30 sek. squat pulses + 30 sek. squat til calf raise', '30 sek. squats + 30 sek. hop-hop-squat'],
  s3: ['30 sek. armstrækninger på tæer + 30 sek. på knæ', '30 sek. diamond pushups (smal) + 30 sek. wide pushups', '30 sek. 3 hurtige/3 langsomme armbøjninger + 30 sek. håndstand', '30 sek. armstrækninger med armløft + 30 sek. på knæ'],
  s5: ['30 sek. planke med stræk af skiftevis arm + 30 sek. planke', '30 sek. planke, rør skiftevis skuldre + 30 sek. planke', '30 sek. bear crawl hold (knæ 2-3 cm over gulv) + 30 sek. dead bug', '30 sek. bear crawl hold + 30 sek. spiderman hold'],
  s7: ['30 sek. lunges/reverse venstre + 30 sek. højre', '30 sek. frem og tilbage i lavt lunge, først det ene ben, så det andet', '30 sek. curtsy lunges venstre + 30 sek. højre'],
  s9: ['30 sek. vinkelstillinger + 30 sek. mavebøjninger', '30 sek. vinkelstillinger + 30 sek. ben over gulvet', '30 sek. hollow rocks + 30 sek. sit-ups med reach mod loftet'],
  s11: ['Walking burpee', 'Frogger burpees (hop frem, hop tilbage, ingen armbøjning)', 'Lunge back and forth', '30 sek. planke walk-out + 30 sek. burpee'],
  s13: ['Glute bridges (lig på ryggen, løft hofterne)', 'Hip thrusts med 1 sek. hold i toppen', '30 sek. rygbøjninger + 30 sek. løft knæ', '30 sek. planke + 30 sek. planke side til side'],
  s15: ['30 sek. russian twists + 30 sek. mavebøjninger', '30 sek. russian twists + 30 sek. hollow hold', '30 sek. toe touches + 30 sek. bicycle crunches'],
  s17: ['30 sek. mountain climbers + 30 sek. sakse med ben på ryggen', '30 sek. cross-body mountain climbers + 30 sek. flutter kicks'],
};
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const mmss = (s) => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
/* Tid som "5 min. 30 sek." (Mathias' ønske, 29. november 2026): hele minutter og sekunder, "45 sek." under et minut, "5 min." uden sekunder. */
const tid = (s) => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60), r = s % 60; return m ? (r ? `${m} min. ${r} sek.` : `${m} min.`) : `${r} sek.`; };
const mins = (s) => { const m = s / 60; return m >= 10 || Math.abs(m - Math.round(m)) < 0.13 ? String(Math.round(m)) : (Math.round(m * 2) / 2).toString().replace('.', ','); };
/* Sammensatte rækker i tidsplanerne ("30 sek. X + 30 sek. Y") deles i to rækker med én øvelse hver, så hver øvelse kan skiftes og vises. Et enkelt navn betyder bare et renere navn. */
const TT_SPLIT = {
  '30 sek. squats + 30 sek. squat med dips': ['Squats', 'Squat med dips'], '30 sek. squats + 30 sek. squat med pulse': ['Squats', 'Squat pulse'], '30 sek. squat pulses + 30 sek. squat til calf raise': ['Squat pulse', 'Squat til tåhævning'], '30 sek. squats + 30 sek. hop-hop-squat': ['Squats', 'Hop-hop-squat'],
  '30 sek. armstrækninger på tæer + 30 sek. på knæ': ['Armbøjninger', 'Armbøjninger på knæ'], '30 sek. diamond pushups (smal) + 30 sek. wide pushups': ['Diamant-armbøjninger', 'Brede armbøjninger'], '30 sek. 3 hurtige/3 langsomme armbøjninger + 30 sek. håndstand': ['3 hurtige og 3 langsomme armbøjninger', 'Håndstand mod væg'], '30 sek. armstrækninger med armløft + 30 sek. på knæ': ['Armbøjning med armløft', 'Armbøjninger på knæ'],
  '30 sek. planke med stræk af skiftevis arm + 30 sek. planke': ['Planke med armstræk', 'Planke'], '30 sek. planke, rør skiftevis skuldre + 30 sek. planke': ['Planke med skuldertryk', 'Planke'], '30 sek. bear crawl hold (knæ 2-3 cm over gulv) + 30 sek. dead bug': ['Bjørnehold', 'Dead bug'], '30 sek. bear crawl hold + 30 sek. spiderman hold': ['Bjørnehold', 'Spiderman-planke'],
  '30 sek. lunges/reverse venstre + 30 sek. højre': ['Udfald frem og tilbage, venstre ben', 'Udfald frem og tilbage, højre ben'], '30 sek. frem og tilbage i lavt lunge, først det ene ben, så det andet': ['Lavt udfald frem og tilbage, venstre ben', 'Lavt udfald frem og tilbage, højre ben'], '30 sek. curtsy lunges venstre + 30 sek. højre': ['Curtsy lunge, venstre ben', 'Curtsy lunge, højre ben'],
  '30 sek. vinkelstillinger + 30 sek. mavebøjninger': ['V-hold', 'Mavebøjninger'], '30 sek. vinkelstillinger + 30 sek. ben over gulvet': ['V-hold', 'Hollow hold'], '30 sek. hollow rocks + 30 sek. sit-ups med reach mod loftet': ['Hollow rocks', 'Sit-up med ræk mod loftet'],
  'Frogger burpees (hop frem, hop tilbage, ingen armbøjning)': ['Frogger burpee'], 'Lunge back and forth': ['Udfald frem og tilbage'], '30 sek. planke walk-out + 30 sek. burpee': ['Planke walk-out', 'Burpees'],
  'Glute bridges (lig på ryggen, løft hofterne)': ['Glute bridge'], 'Hip thrusts med 1 sek. hold i toppen': ['Hip thrust med hold i toppen'], '30 sek. rygbøjninger + 30 sek. løft knæ': ['Rygbøjninger', 'Knæløft'], '30 sek. planke + 30 sek. planke side til side': ['Planke', 'Planke med hoften side til side'],
  '30 sek. russian twists + 30 sek. mavebøjninger': ['Russian twists', 'Mavebøjninger'], '30 sek. russian twists + 30 sek. hollow hold': ['Russian twists', 'Hollow hold'], '30 sek. toe touches + 30 sek. bicycle crunches': ['Toe touches', 'Bicycle crunches'],
  '30 sek. mountain climbers + 30 sek. sakse med ben på ryggen': ['Mountain climbers', 'Sakse på ryggen'], '30 sek. cross-body mountain climbers + 30 sek. flutter kicks': ['Cross-body mountain climbers', 'Flutter kicks'],
  'Sjip: 30 sek. hurtigt tempo + 30 sek. almindeligt': ['Sjip i hurtigt tempo', 'Sjip i almindeligt tempo'], 'Sjip: 30 sek. hurtigt + 30 sek. almindeligt': ['Sjip i hurtigt tempo', 'Sjip i almindeligt tempo'], 'Sjip: 30 sek. dobbeltsjip + 30 sek. almindeligt': ['Dobbeltsjip', 'Sjip i almindeligt tempo'], 'Sjip: 30 sek. spark dig selv bagi + 30 sek. almindeligt': ['Sjip med hælspark', 'Sjip i almindeligt tempo'], 'Sjip: 30 sek. heels-to-glutes + 30 sek. almindeligt': ['Sjip med hælspark', 'Sjip i almindeligt tempo'],
  'Sjip: 10 sek. hurtigt / 10 sek. langsomt': ['Sjip: 10 sek. hurtigt, 10 sek. langsomt'], 'Sjip: 15 sek. hurtigt / 15 sek. roligt (×2)': ['Sjip: 15 sek. hurtigt, 15 sek. roligt'], 'Sjip 4 på venstre / 4 på højre': ['Sjip, 4 hop på hvert ben'], 'Dobbeltsjip hvert 6. hop': ['Dobbeltsjip på hver 6. sjip'],
  '30 sek. goblet squats + 30 sek. goblet squat med calf raise': ['Goblet squat', 'Goblet squat til tåhævning'], '30 sek. overhead press + 30 sek. bent over rows': ['Skulderpres med håndvægte', 'Foroverbøjet roning'], '30 sek. renegade rows + 30 sek. weighted dead bug': ['Renegade rows', 'Dead bug med vægt'], '30 sek. curtsy lunge + curl venstre, 30 sek. højre': ['Curtsy lunge med curl, venstre ben', 'Curtsy lunge med curl, højre ben'], '30 sek. weighted hollow hold + 30 sek. sit-up med pres mod loftet': ['Hollow hold med vægt', 'Sit-up med pres mod loftet'], '30 sek. russian twists med vægt + 30 sek. weighted bicycle': ['Russian twists med vægt', 'Bicycle crunches med vægt'], '30 sek. woodchopper venstre + 30 sek. højre': ['Woodchopper, venstre', 'Woodchopper, højre'], 'Thrusters (goblet squat, så pres op)': ['Thrusters'], 'Weighted hip thrusts med 1 sek. hold i toppen': ['Hip thrust med vægt'],
};
/* Tidsplan-visning direkte af segmenterne (klokkeslæt, navn, type), så hver øvelse kan skiftes i blokken. Bruges af rutiner med "A / B"-trin. */
function ttOf(segs) { let t = 0; return { t: 'tt', rows: segs.map(s => { const r = [`${clock(t)} – ${clock(t + s.s)}`, s.l, s.k]; t += s.s; return r; }) }; }
function timetable(rows) { rows = rows.flatMap(([l, s, k]) => { const sp = TT_SPLIT[l]; return !sp ? [[l, s, k]] : sp.length === 1 ? [[sp[0], s, k]] : [[sp[0], s / 2, k], [sp[1], s - s / 2, k]]; });
  let t = 0; const view = [], segs = []; rows.forEach(([l, s, k]) => { view.push([`${clock(t)} – ${clock(t + s)}`, l]); segs.push(seg(l, s, 'w', k || '')); t += s; }); return { view: { t: 'tt', rows: view }, segs }; }
add({ id: 'w04', cat: 'warm', wt: 'sjip', needs: ['rope'], name: 'Sjippeprogram', grp: 'Alle', rand: true, make(r) {
  const c = (k) => choice(r, SJIP_SLOTS[k]);
  const tt = timetable([
    ['Sjip i almindeligt tempo', 60, 'Sjip'], [c('s1'), 60, 'Gulv'], [choice(r, ['Sjip med høje knæløft', 'Sjip med sprede og samle']), 60, 'Sjip'], [c('s3'), 60, 'Gulv'],
    ['Sjip: 30 sek. hurtigt tempo + 30 sek. almindeligt', 60, 'Sjip'], [c('s5'), 60, 'Gulv'], ['Sjip: 30 sek. dobbeltsjip + 30 sek. almindeligt', 60, 'Sjip'], [c('s7'), 60, 'Gulv'],
    ['Sjip 4 på venstre / 4 på højre', 60, 'Sjip'], [c('s9'), 60, 'Gulv'], [choice(r, ['Sjip i almindeligt tempo', 'Sjip: 10 sek. hurtigt / 10 sek. langsomt', 'Sjip ski']), 90, 'Sjip'], [c('s11'), 60, 'Gulv'],
    ['Sjip: 30 sek. spark dig selv bagi + 30 sek. almindeligt', 60, 'Sjip'], [c('s13'), 60, 'Gulv'], ['Sjip: 15 sek. hurtigt / 15 sek. roligt (×2)', 60, 'Sjip'], [c('s15'), 60, 'Gulv'],
    ['Sjip i roligt tempo', 60, 'Sjip'], [c('s17'), 60, 'Gulv'], [choice(r, ['Dobbeltsjip på hver 6. sjip', 'Dobbeltsjip på hver 3. sjip eller konstant']), 60, 'Sjip'],
  ]);
  return { setup: 'Sjipning veksler med øvelser på gulvet. Sjippedelen er den samme hver gang, gulvøvelserne skifter.', timing: '19:30 min. uden pause', ...tt };
} });

const LMH = [
  ['Spraldemand langsom', 'Spraldemand hurtig', 'Spraldemand airborne'], ['Planke walkout', 'Armbøjninger', 'Half burpee'], ['Squat', 'Hop-hop-squat', 'Jump squats'],
  ['Langsomme mountain climbers', 'Mountain climbers', 'Håndstand sprede/samle'], ['Ben 20 cm over gulv', 'Sakse', 'Vinkelstillinger'], ['Squats', '1-2-3-squat', 'Jump squats'],
  ['Håndstand', 'Planke', 'Lav håndstand'], ['Hop på 1 ben', 'Hop og slå hælene sammen', 'Jump knee tucks'], ['Sid med strakte ben ude', 'Kør ben ind og ud', 'Kør ben op og ned'],
  ['Hop side til side, kontrolleret', 'Side til side, hurtigere', 'Side til side, så hurtigt som muligt'], ['Lige slag med fødderne fladt i gulvet', 'Spurt kontrolleret', 'Max spurt'],
  ['Spraldemand', 'Høje knæ', 'Hop og hæle mod hinanden'], ['Planke walkout', 'Armbøjninger', 'V-push ups'], ['Spark dig selv bagi', 'Høje knæ', 'Hurtige spraldemænd'],
  ['Spraldemand', '2 skridt frem, 2 tilbage', 'Knæ til albue'], ['Håndstand', 'Armbøjninger', 'Dive bombers'], ['Mavebøjninger', 'Vinkelstillinger', 'Knæ til modsatte albue'],
  ['Lav håndstand', 'Hurtige lige slag', 'Tricep dips'], ['In-outs', 'Hold i 45 grader', 'Sakse ben'], ['Lunges', 'Power lunges', 'Run-stance jump switch'], ['Planke', 'Lavt squat', 'Chair pose'],
];
add({ id: 'w05', cat: 'warm', wt: 'lmh', name: 'Langsom, middel, hurtig', grp: 'Alle', rand: true, make(r, fit) {
  const n = clamp(Math.floor((fit || 7)) - 1, 4, 8); const rows = [['Lunte', 'Spurt', 'Max spurt'], ...sample(r, LMH, n)];
  const segs = []; rows.forEach(row => row.forEach((x, i) => segs.push(seg(x, 20, 'w', ['Langsom', 'Middel', 'Hurtig'][i]))));
  return { setup: 'Hver række køres i tre gear: 20 sek. langsomt, 20 sek. middel og 20 sek. hurtigt. Start let og slut hårdt.', timing: '20 sek. i hvert gear', view: { t: 'table', head: ['Langsom', 'Middel', 'Hurtig'], rows }, segs };
} });

IV({ id: 'w06', cat: 'warm', wt: 'kon', name: '30 sek. konstant øvelse', grp: 'Alle', work: 30, rest: 0, fit: [10, 20, 16], ordered: true, setup: '30 sek. på hver øvelse, direkte videre til den næste, til listen er færdig.', pool: ['Planke walkout', 'Armbøjning på 1 ben, skiftevis', '6 høje knæ og squat', 'Lunges', 'Atomic situps', 'Vinkelstillinger', 'Hæl-taps', '3 langsomme hop side til side og 4 hurtige', 'Omvendt planke, løft skiftevis det ene og det andet ben', 'Planke', 'Sidelæns lunge', 'Ræk ud foran og lunge ned (skater frem)', 'Bjørnen', 'Langsom mountain climber', 'Hop-hop-squat', 'Spring frem og tilbage', 'Kør D med benene', 'Håndstand sprede og samle', 'Hollow hold', 'Squats', 'Burpee'] });

IV({ id: 'w07', cat: 'warm', wt: 'sted', name: 'Øvelser 40/15', grp: 'Alle', work: 40, rest: 15, fit: [6, 10, 8], ordered: true, pre: [['Planke walk-out + armbøjning', 45]], setup: 'Kom alle øvelserne igennem. 15 sek. pause imellem.', pool: ['Hop-hop + squat', 'Spring frem og gå tilbage', '8 høje knæ og 4 spraldemænd', 'Armbøjninger', 'Reverse lunge + squat', 'Heel claps', 'Plank reach', 'Skaters', 'Pop-lunges', 'Spurt langsom-middel-hurtig'] });

add({ id: 'w08', cat: 'warm', wt: 'amrap', name: 'AMRAP-opvarmning', grp: 'Alle', make() {
  return { setup: 'Så mange runder som muligt på 2½ minut. 30 sek. pause mellem de to AMRAPs.', timing: '2 × 150 sek.',
    view: { t: 'groups', groups: [{ h: 'AMRAP 1', items: ['8 squat pulse', '8 diamant-armbøjninger', '8 ben i vejret og ned i stræk'] }, { h: 'AMRAP 2', items: ['8 reverse lunge med hænder på hovedet', '8 crab kick (krabbestilling, spark skiftevis hurtigt)', '8 plank jacks (håndstand jacks)'] }] },
    segs: [seg('AMRAP 1: 8 squat pulse, 8 diamant-armbøjninger, 8 ben i vejret', 150), seg('Pause', 30, 'r'), seg('AMRAP 2: 8 reverse lunge, 8 crab kick, 8 plank jacks', 150)] };
} });

const HL = ['Spraldemand', 'Squat-hold og jump squats', 'Ben 10 cm over gulvet og strakte ben op/ned', 'Spurt', 'Lunges og power lunges', 'Cykel', 'Run-stance jump switch', 'Mavebøjninger og V-hold', 'Planke og plankewalk', 'Lige slag og spurt', 'Squat-dips og jump squats', 'Jab-cross-duk'];
add({ id: 'w09', cat: 'warm', wt: 'sted', name: 'Hurtig 15 / langsom 15', grp: 'Alle', rand: true, make(r, fit) {
  const n = clamp(Math.floor((fit || 8.5) * 60 / 64), 5, 10); const items = sample(r, HL, n); const segs = [];
  items.forEach((x, i) => { for (let k = 0; k < 2; k++) { segs.push(seg(x, 15, 'w', 'Hurtig')); segs.push(seg(x, 15, 'w', 'Langsom')); } if (i < n - 1) segs.push(seg('Skift øvelse', 4, 's')); });
  return { setup: 'Øvelser på stedet: 15 sek. hurtigt og 15 sek. langsomt, to gange pr. øvelse. 4 sekunder til skift.', timing: '15 hurtig / 15 langsom × 2', view: { t: 'list', items }, segs };
} });

add({ id: 'w10', cat: 'warm', wt: 'sted', name: 'Nedtrapning 40-30-20-10', grp: 'Alle', make() {
  const items = ['Ski-ski-squat', 'Høje knæ', 'Burpee', 'Spraldemand']; const segs = [];
  [40, 30, 20, 10].forEach(t => items.forEach(x => segs.push(seg(x, t, 'w', `${t} sek.`))));
  return { setup: 'Kør alle fire øvelser i 40 sek., så 30, 20 og til sidst 10 sek.', timing: '40, 30, 20, 10 sek.', view: { t: 'list', items }, segs };
} });

add({ id: 'w11', cat: 'warm', wt: 'extra', name: 'Halvdelen i midten', grp: 'To hold', make() {
  const rows = [['Squats', 'Squat pulse / jump squats'], ['Håndstand', 'Armbøjninger'], ['Mavebøjninger', 'Vinkelstillinger']]; const segs = [];
  rows.forEach(row => { segs.push(seg(`Hold 1: ${row[0]}, så ${row[1]}`, 60, 'w', 'Hold 2 løber: 20 sek. lunte / 20 sek. spurt')); segs.push(seg(`Hold 2: ${row[0]}, så ${row[1]}`, 60, 'w', 'Hold 1 løber: 20 sek. lunte / 20 sek. spurt')); });
  return { setup: 'Del holdet i to (fx sort tøj og andet tøj). Den ene halvdel løber rundt, 20 sek. lunte og 20 sek. spurt. Den anden halvdel laver øvelser i midten, fra let til svær. Holdene skifter hvert minut.', timing: '6 × 1 min.', view: { t: 'table', head: ['Let', 'Svær'], rows }, segs };
} });

add({ id: 'w12', cat: 'warm', wt: 'extra', name: 'Øvelse og løb 2 & 2', grp: '2 & 2', rand: true, make(r) {
  const items = choice(r, [['Squats', 'Armbøjninger', 'Ben 10 cm over gulvet'], ['Squats', 'Vinkelstillinger', 'Lav håndstand'], ['Planke', 'Lav håndstand', 'Ben 10 cm over gulv']]);
  return { setup: 'Én laver øvelsen, mens makkeren løber 2 gange rundt i salen. Så skifter de.', timing: '3 min. i alt', view: { t: 'list', items }, segs: items.map(x => seg(x, 60, 'w', 'Skift, når løberen er tilbage')) };
} });

add({ id: 'w13', cat: 'warm', wt: 'extra', name: 'Squat-rækken', grp: 'Alle', make() {
  const items = ['Squats på række', 'Håndstand på række', 'Ben over gulv på række'];
  return { setup: 'Alle op på én lang række og kører øvelsen. Bagerste mand løber frem foran rækken, når han har lavet et squat. 3 sek. efter løber den næste.', timing: '3 × 1 min.', view: { t: 'list', items }, segs: items.map(x => seg(x, 60)) };
} });

IV({ id: 'w14', cat: 'warm', wt: 'extra', name: '10/5 eksplosiv', grp: 'Alle', work: 10, rest: 5, rounds: 2, setup: 'Kort og eksplosiv. God til at samle holdet.', items: ['Jump squats', 'Mummy kicks', 'Burpee', 'Heel taps', 'Mountain climbers', 'Håndstand sprede/samle'] });
IV({ id: 'w15', cat: 'warm', wt: 'sted', name: 'Opvarmning på stedet', grp: 'Alle', work: 30, rest: 0, rounds: 2, fitRounds: [1, 3], setup: '30 sek. på hver øvelse, ingen pause.', items: ['Jog på stedet', 'Spraldemand', '1-arms burpee', 'Høje knæ', 'Hælspark', 'Mummy kicks'] });

/* ---------------------------------------------------------------- PLETHANDSKER */
add({ id: 'p00', cat: 'plet', role: 'open', needs: ['plet'], name: 'Fri plet 2 & 2', grp: '2 & 2', make(r, fit) {
  const n = fit && fit < 8.5 ? 1 : 2; const segs = [];
  [A, B].forEach((p, pi) => { if (pi) segs.push(seg('Byt handsker', 30, 's')); for (let i = 0; i < n; i++) { if (i) segs.push(seg('Pause', 15, 'r')); segs.push(seg('Fri pletrunde', 120, 'w', p)); } });
  return { setup: 'Plethandsker og sandsækhandsker 2 & 2. Fri pletrunde, makkeren styrer slagene.', timing: `${n} × 2 min. til hver`, view: { t: 'none' }, segs };
} });

const PO_SETUP = 'Plethandske og sandsækhandske 2 & 2. Slageren slår de viste slag i 15 sek. I de næste 15 sek. laver slageren squats, mens plethandsken laver øvelsen i højre kolonne. Byt roller, når tabellen er kørt igennem.';
PAIR({ id: 'p01', cat: 'plet', needs: ['plet'], fam: 'tabel', name: 'Slag og øvelse', grp: '2 & 2', head: ['Slag', 'Øvelse'], secs: [15, 15], swap: true, setup: PO_SETUP, timing: '15 sek. slag / 15 sek. øvelse', variants: [
  [['Lige slag', 'Squats'], ['Hooks', 'Jump squats'], ['Lige slag', 'Halv burpee'], ['Hooks', 'Armbøjninger'], ['Lige slag', 'Pop lunge'], ['Hooks', 'Chair pose'], ['Lige slag', 'Squat hold'], ['Hooks', 'Chair pose']],
  [['Lige slag', 'Squats'], ['Hooks', 'Jump squats'], ['Uppercuts', 'Spraldemand'], ['Spurt', 'Armbøjninger'], ['Lige slag', 'Planke'], ['Hooks', 'Froggy'], ['Uppercuts', 'Squat hold'], ['Spurt', 'Chair pose']],
  [['Lige slag, hurtige og hårde', 'Jump squats'], ['Høje slag med høje knæ', 'Squat puls'], ['Lige slag, hurtige og hårde', 'Squat og rør modsat side'], ['Høje slag med høje knæ', 'Cykle'], ['Lige slag, hurtige og hårde', 'Armbøjninger'], ['Høje slag med høje knæ', 'Håndstand 10 cm over gulv'], ['Lige slag, hurtige og hårde', 'Cykle'], ['Høje slag med høje knæ', 'Chair pose']],
  [['Lige slag', 'Squats'], ['Hooks', 'Jump squats'], ['Uppercuts', 'Halv burpee'], ['Jab-cross-hook-hook-uppercut-uppercut', 'Armbøjninger'], ['Lige slag', 'Pop lunge'], ['Hooks', 'Chair pose'], ['Uppercuts', 'Squat hold'], ['Jab-cross-hook-hook-uppercut-uppercut', 'Chair pose']],
  [['Lige slag', 'Squats'], ['Hooks', 'Jump squats'], ['Jab-jab-cross', 'Spraldemand'], ['Jab-cross-uppercut', 'Lige slag, tap skulder'], ['Lige slag', 'Planke'], ['Lige slag', 'Ind og ud']],
] });
PAIR({ id: 'p02', cat: 'plet', needs: ['plet'], fam: 'tabel', name: 'Slag og øvelse 20-20', grp: '2 & 2', head: ['20 sek. slag', '20 sek. øvelse'], secs: [20, 20], swap: true, setup: 'Slageren slår i 20 sek. Derefter laver begge øvelsen i 20 sek. Byt roller efter seks runder.', timing: '20 sek. slag / 20 sek. øvelse', variants: [
  [['Lige slag', 'Jump squats'], ['Hooks', 'Høje knæ'], ['Uppercuts', 'Lunges'], ['Hurtige slag', 'Planke'], ['Hårde 1-2 slag', 'Spraldemand'], ['Spurt mod loftet', 'Armbøjninger']],
  [['Lige slag', 'Jump squats'], ['Hooks', 'Vinkelstillinger'], ['Uppercuts', 'Power lunges'], ['Hurtige slag', 'Planke'], ['Hårde 1-2 slag', 'Spraldemand'], ['Spurt mod loftet', 'Armbøjninger']],
] });
add({ id: 'p03', cat: 'plet', needs: ['plet'], name: 'Rundt i cirklen', grp: 'Alle', make() {
  const segs = []; ['Første halvdel slår', 'Anden halvdel slår'].forEach((h, hi) => { if (hi) segs.push(seg('Byt handsker', 30, 's')); for (let i = 1; i <= 9; i++) segs.push(seg(['Lige slag', 'Hooks', 'Uppercuts'][(i - 1) % 3] + ', rotér ved bip', 20, 'w', h)); });
  return { setup: 'Alle i en cirkel. Plethandskerne står inderst, sandsækhandskerne yderst. Slå 20 sek. ved hver person og rotér. Skift mellem lige slag, hooks og uppercuts.', timing: '20 sek. ved hver plet', view: { t: 'none' }, segs };
} });
add({ id: 'p04', cat: 'plet', needs: ['plet'], fam: 'lob3', name: 'Slag og løbetur', grp: '3 & 3', make() {
  return { setup: '3 & 3. Én løber 2 gange rundt i salen og laver én burpee inden skift. Én slår lige slag (skift slag undervejs), og én holder plet. Rotér, når løberen er tilbage.', timing: '3 × 1½ min.', view: { t: 'none' }, segs: [1, 2, 3].map(i => seg('Slag, plet og løb', 90, 'w', `Rotation ${i} af 3`)) };
} });
add({ id: 'p05', cat: 'plet', needs: ['plet'], name: 'Slag, rotér, rotér, rotér', grp: '2 & 2', make() {
  return { setup: 'Plethandsken tager imod 10 slag. Så vender sandsækhandsken sig om og løber 3 skridt, vender, 3 skridt, vender og 3 skridt igen. Imens har plethandsken flyttet sig, og man slår 10 slag igen over for hinanden. Bliv ved, til tiden er gået.', timing: '2 min. til hver', view: { t: 'none' }, segs: [seg('10 slag, rotér ×3', 120, 'w', A), seg('Byt roller', 15, 's'), seg('10 slag, rotér ×3', 120, 'w', B)] };
} });
add({ id: 'p06', cat: 'plet', needs: ['plet'], name: 'Slå mod skyen', grp: '2 & 2', make() {
  const segs = []; for (let i = 0; i < 4; i++) { if (i) segs.push(seg('Byt', 10, 's')); segs.push(seg('10 brede slag op mod loftet, så 10 smalle', 45, 'w', i % 2 ? B : A)); }
  return { setup: 'Sandsækhandsken sætter sig mellem benene på plethandsken og slår først 10 brede slag op mod loftet, derefter 10 smalle, og bliver ved, til de 45 sek. er gået. Så bytter man.', timing: '45 sek. × 2 til hver', view: { t: 'none' }, segs };
} });
add({ id: 'p07', cat: 'plet', needs: ['plet'], fam: 'pyr', name: 'Slag, slag, slag', grp: '2 & 2', make() {
  const segs = []; [A, B].forEach((p, pi) => { [30, 20, 10].forEach(t => { ['Lige slag', 'Hooks', 'Uppercuts'].forEach(x => segs.push(seg(x, t, 'w', p))); segs.push(seg(t === 10 && pi === 0 ? 'Byt roller' : 'Pause', 10, t === 10 && pi === 0 ? 's' : 'r')); }); }); segs.pop();
  return { setup: 'Konstante slag lige efter hinanden: lige slag, hooks og uppercuts i 30 sek. hver, 10 sek. pause, så 20 sek. hver, pause, og til sidst 10 sek. hver.', timing: '30-30-30 / 20-20-20 / 10-10-10', view: { t: 'list', items: ['Lige slag', 'Hooks', 'Uppercuts'] }, segs };
} });
add({ id: 'p08', cat: 'plet', needs: ['plet'], name: 'Række og løb', grp: 'Alle', make() {
  return { setup: 'Lav én stor række med plethandsker. Sandsækhandskerne slår 6 slag ved en plet og skifter så position. Når der ikke er en ledig plethandske, løber man én tur rundt i salen.', timing: '3 min. til hver halvdel', view: { t: 'none' }, segs: [seg('6 slag, skift position', 180, 'w', 'Første halvdel slår'), seg('Byt handsker', 30, 's'), seg('6 slag, skift position', 180, 'w', 'Anden halvdel slår')] };
} });
add({ id: 'p09', cat: 'plet', needs: ['plet'], fam: 'tempo', name: 'Hurtige og langsomme slag', grp: '2 & 2', make(r, fit) {
  const rounds = fit && fit >= 9 ? 2 : 1; const segs = [];
  for (let k = 0; k < rounds; k++) ['Lige slag', 'Hooks', 'Uppercuts'].forEach(x => [A, B].forEach(p => { segs.push(seg(x + ', langsomme', 15, 'w', p)); segs.push(seg(x + ', hurtige', 15, 'w', p)); }));
  for (let k = 0; k < rounds; k++) [A, B].forEach(p => { segs.push(seg('Spurt med benene løftet', 15, 'w', p)); segs.push(seg('Spurt med fødderne i gulvet (hurtigste lige slag)', 15, 'w', p)); });
  return { setup: 'Makkerne kører skiftevis. 15 sek. langsomme slag og 15 sek. hurtige i hver slagtype. Slut med spurt.', timing: '15 sek. langsom / 15 sek. hurtig', view: { t: 'list', items: ['Lige slag', 'Hooks', 'Uppercuts', 'Spurt: 15 sek. med benene løftet, 15 sek. med fødderne i gulvet'] }, segs };
} });
PAIR({ id: 'p10', cat: 'plet', needs: ['plet'], fam: 'lob2', name: 'Slag og løb 2 & 2', grp: '2 & 2', head: ['10 slag', 'Plethandsken laver'], secs: [30, 0], swap: true, setup: 'Sandsækhandsken slår 10 hårde slag, spurter til den modsatte ende af salen og tilbage, og slår igen. Plethandsken laver øvelsen, mens makkeren er væk. Kør alle fire par igennem, og byt så roller.', timing: '30 sek. pr. par · 2 min. til hver', rows: [['Hårde lige slag', 'Squat hold'], ['Hooks', 'Armbøjninger'], ['Uppercuts', 'Vinkelstillinger'], ['Spurt på plet', 'Jump squats']] });
PAIR({ id: 'p11', cat: 'plet', needs: ['plet'], name: '1-2 + øvelse (hvert minut)', grp: '2 & 2', head: ['Slag', 'Resten af minuttet'], secs: [60, 0], swap: true, setup: '4 minutter til hver. Hvert minut starter med slagene. Når de er slået, laver man øvelsen resten af minuttet.', timing: '4 × 1 min. til hver', rows: [['30 hårde 1-2 slag', 'Squat hold'], ['15 hooks med hver arm', 'Omvendt planke'], ['45 hurtige uppercuts', 'Høje knæ'], ['45 hårde lige slag (slaghånd)', 'Bear crawl frem/tilbage']] });
add({ id: 'p12', cat: 'plet', needs: ['plet'], fam: 'pyr', name: 'Slag-pyramide op og ned', grp: '2 & 2', make() {
  const one = (p) => [[30, 'Lige slag'], [30, 'Jump squats'], [20, 'Hooks'], [20, 'Armbøjninger'], [10, 'Uppercuts'], [10, 'Spurt mod loftet'], [10, 'Uppercuts'], [10, 'Spurt mod loftet'], [20, 'Hooks'], [20, 'Armbøjninger'], [30, 'Lige slag'], [30, 'Jump squats']].map(([t, x]) => seg(x, t, 'w', p));
  return { setup: 'Slag og øvelse skiftevis, ned ad pyramiden og op igen: 30, 20, 10, 10, 20, 30 sek. 30 sek. pause, og så bytter makkerne.', timing: '4 min. til hver', view: { t: 'table', head: ['Slag', 'Øvelse'], rows: [['30 sek. lige slag', '30 sek. jump squats'], ['20 sek. hooks', '20 sek. armbøjninger'], ['10 sek. uppercuts', '10 sek. spurt mod loftet']] }, segs: [...one(A), seg('Pause og byt roller', 30, 'r'), ...one(B)] };
} });
add({ id: 'p13', cat: 'plet', needs: ['plet', 'ball'], fam: 'lob2', name: 'Plet med medicinbold', grp: '2 & 2', make() {
  return { setup: 'Plethandskerne står langs siden med sandsækhandskerne over for. Medicinbolden ligger lidt bag sandsækhandsken. 10 lige slag, løb hen og tag bolden, stræk den over hovedet, læg den igen, og start forfra.', timing: '2 min. 15 sek. til hver', view: { t: 'none' }, segs: [seg('10 lige slag, hent bolden og stræk den over hovedet', 135, 'w', A), seg('Byt roller', 20, 's'), seg('10 lige slag, hent bolden og stræk den over hovedet', 135, 'w', B)] };
} });
add({ id: 'p14', cat: 'plet', needs: ['plet'], fam: 'rundt', name: 'Kæmpe cirkel i salen', grp: 'Alle', make() {
  return { setup: 'Plethandskerne står i siderne. Sandsækhandskerne løber rundt i salen og slår 4 lige slag, hooks eller uppercuts ved hver plet. Er der ingen ledig plet, løber man videre. I den ene ende spurter man ind mod midten og ud igen.', timing: '4 min. til hver halvdel', view: { t: 'none' }, segs: [seg('4 slag ved hver plet, spurt mod midten', 240, 'w', 'Første halvdel slår'), seg('Byt handsker', 30, 's'), seg('4 slag ved hver plet, spurt mod midten', 240, 'w', 'Anden halvdel slår')] };
} });
add({ id: 'p15', cat: 'plet', needs: ['plet', 'cone'], fam: 'rundt', name: 'Plet og zig-zag', grp: 'Alle', make() {
  const segs = [seg('4 hooks / 4 lige slag og zig-zag', 180, 'w', 'Første halvdel slår'), seg('Byt handsker', 30, 's'), seg('4 hooks / 4 lige slag og zig-zag', 180, 'w', 'Anden halvdel slår')];
  return { setup: 'Sæt plethandsker i 75 % af salen og lav en zig-zag-bane med kegler i resten. 4 hooks ved den ene sektion og 4 lige slag ved den anden. Løb zig-zag imellem.', timing: '3 min. til hver halvdel', view: ttOf(segs), segs };
} });
PAIR({ id: 'p16', cat: 'plet', needs: ['plet'], fam: 'statisk', name: 'Max power + statisk', grp: '2 & 2', head: ['30 sek. slag', '30 sek. statisk'], secs: [30, 30], swap: true, setup: 'Slag for fuld power i 30 sek., derefter holder begge den statiske øvelse i 30 sek. Byt roller efter fire par.', timing: '30 sek. slag / 30 sek. statisk', variants: [
  [['Lige slag', 'Planke'], ['Hurtige hooks', 'Syrestol'], ['Hurtige uppercuts', 'Ben 10 cm over gulv'], ['Lige slag', 'Omvendt planke']],
  [['Hårde 1-2 slag', 'Planke'], ['Hurtige hooks', 'Syrestol (wall squat)'], ['Hurtige uppercuts', 'Ben 10 cm over gulv'], ['Fri leg, fuld power', 'Omvendt planke']],
  [['Lige slag', 'Dyb håndstand'], ['Hooks', 'Ben 10 cm over gulv'], ['Uppercuts', 'Planke'], ['1-2-hook-hook-uppercut-uppercut', 'Lavtsiddende squat']],
  [['Hurtige 1-2', 'Syrestol (wall squat)'], ['Hårde hooks', 'Planke'], ['Uppercuts', 'Ben 10 cm over gulv'], ['Fri leg, fuld power', 'Omvendt planke']],
] });
add({ id: 'p17', cat: 'plet', needs: ['plet'], fam: 'rundt', name: 'Ladder-slag i fire hjørner', grp: 'Alle', make() {
  const items = ['Hjørne 1: 4 lige slag', 'Hjørne 2: 4 hooks', 'Hjørne 3: 4 uppercuts', 'Hjørne 4: 1-2-hook-uppercut'];
  return { setup: 'Plethandsker i de fire hjørner. Slå ved hjørnet og løb til det næste. Er ingen plethandske fri, spurter man en ekstra runde.', timing: '4 min. til hver halvdel', view: { t: 'list', items }, segs: [seg('Hjørne til hjørne', 240, 'w', 'Første halvdel slår'), seg('Byt handsker', 30, 's'), seg('Hjørne til hjørne', 240, 'w', 'Anden halvdel slår')] };
} });
add({ id: 'p18', cat: 'plet', needs: ['plet'], name: 'Kombo-stige 1 til 5', grp: '2 & 2', make() {
  const items = ['1', '1-2', '1-2-3', '1-2-3-4', '1-2-3-4-5']; const one = (p) => items.map(x => seg('Kombo ' + x, 30, 'w', p));
  return { setup: 'Op ad stigen. Stor cirkel, hvor hver sandsækhandske står over for en plet. Du kalder slagene (jab, cross, hook, uppercut), og der roteres, når alarmen lyder.', timing: '2½ min. til hver', view: { t: 'list', items }, segs: [...one(A), seg('Byt roller', 15, 's'), ...one(B)] };
} });
add({ id: 'p19', cat: 'plet', needs: ['plet'], name: 'Lige, 45 og 90', grp: '2 & 2', make() {
  const one = (p) => [0, 1].flatMap(() => ['Lige slag', 'Slag i 45 grader', 'Slag lodret op (90 grader)'].map(x => seg(x, 15, 'w', p)));
  return { setup: 'Plethandsken flytter vinklen: først lige frem, så 45 grader og til sidst lodret. 15 sek. i hver position, to gange.', timing: '2 × 15 sek. i hver vinkel', view: { t: 'none' }, segs: [...one(A), seg('Byt roller', 15, 's'), ...one(B)] };
} });
add({ id: 'p20', cat: 'plet', needs: ['plet'], name: 'Countdown-slag', grp: '2 & 2', make() {
  const segs = []; for (let i = 0; i < 4; i++) { if (i) segs.push(seg('Byt roller', 15, 's')); segs.push(seg('40 lige, 30 hooks, 20 uppercuts, 10 hårde 1-2', 70, 'w', i % 2 ? B : A)); }
  return { setup: 'Nedtælling uden pause: 40 lige slag, 30 hooks, 20 uppercuts og 10 hårde 1-2. Plethandsken flytter sig lidt mellem hver blok. Den, der ikke slår, holder lavt squat med plethandskerne fremme.', timing: '2 runder til hver', view: { t: 'list', items: ['40 lige slag', '30 hooks', '20 uppercuts', '10 hårde 1-2'] }, segs };
} });
add({ id: 'p21', cat: 'plet', needs: ['plet'], name: 'Klokken rundt', grp: '2 & 2', make() {
  const segs = []; for (let i = 0; i < 4; i++) { if (i) segs.push(seg('Byt roller', 10, 's')); segs.push(seg('4 lige, 4 hooks, 4 uppercuts, 4 hårde 1-2', 60, 'w', i % 2 ? B : A)); }
  return { setup: 'Plethandsken står i midten og drejer som en urviser. Slageren laver 4 lige slag, plethandsken drejer 90 grader, slageren shuffler sidelæns med rundt og laver 4 hooks, så 4 uppercuts og 4 hårde 1-2. En fuld omgang er én runde.', timing: '1 min. × 2 til hver', view: { t: 'none' }, segs };
} });
add({ id: 'p22', cat: 'plet', needs: ['plet'], name: 'Slag og straf', grp: '2 & 2', make() {
  const items = ['10 lige slag, så 5 jump squats', '10 hooks, så 5 mountain climbers pr. ben', '10 uppercuts, så 2 burpees'];
  return { setup: 'Sekvensen gentages i 2 minutter. Så bytter man.', timing: '2 min. til hver', view: { t: 'list', items }, segs: [seg('10 slag, så øvelsen. Gentag sekvensen', 120, 'w', A), seg('Byt roller', 15, 's'), seg('10 slag, så øvelsen. Gentag sekvensen', 120, 'w', B)] };
} });
add({ id: 'p23', cat: 'plet', needs: ['plet'], fam: 'lob2', name: 'Powerslag og løb', grp: '2 & 2', make() {
  const items = ['10 hårde 1-2 slag, løb 1 runde', '20 hooks, løb 1 runde', '20 uppercuts, løb 1 runde'];
  return { setup: 'Slageren slår og løber så en runde i salen. Plethandsken holder hele tiden og laver spraldemænd, mens slageren løber. Gentag, til tiden er gået, og byt roller.', timing: '3 min. til hver', view: { t: 'list', items }, segs: [seg('Slag, løb en runde, slag igen', 180, 'w', A), seg('Byt roller', 20, 's'), seg('Slag, løb en runde, slag igen', 180, 'w', B)] };
} });
add({ id: 'p24', cat: 'plet', needs: ['plet'], fam: 'pyr', name: 'Trappe med slag på tid', grp: '2 & 2', make() {
  const one = (p) => { const s = []; for (let t = 15; t >= 5; t -= 2) { s.push(seg('Slag', t, 'w', p)); s.push(seg('Armbøjninger', t, 'w', p)); } return s; };
  return { setup: 'Trappen går nedad: 15 sek. slag og 15 sek. armbøjninger, så 13, 11, 9, 7 og 5 sek. Byt roller, når trappen er kørt.', timing: '15 sek. ned til 5 sek.', view: { t: 'none' }, segs: [...one(A), seg('Byt roller', 15, 's'), ...one(B)] };
} });
add({ id: 'p25', cat: 'plet', needs: ['plet'], fam: 'lob2', name: '2-4-6-8 slag med løb', grp: '2 & 2', make() {
  const one = (p) => [2, 4, 6, 8].map(n => seg(`${n} slag, løb over og tilbage`, 30, 'w', p));
  return { setup: 'Først 2 slag i 30 sek., så kalder du 4 slag, derefter 6 og til sidst 8. Mellem hver slagserie løber man over til den modsatte side og tilbage.', timing: '4 × 30 sek. til hver', view: { t: 'none' }, segs: [...one(A), seg('Byt roller', 15, 's'), ...one(B)] };
} });
add({ id: 'p26', cat: 'plet', needs: ['plet'], fam: 'lob3', name: 'Slag, plet og øvelse i modsatte ende', grp: '3 & 3', rand: true, make(r) {
  const ex = choice(r, ['1 burpee, 2 jump squats og 2 power lunges', '3 half-burpees', '3 jump squats', '6 meet the queen, 6 lunges og 12 spraldemænd', '1 baglæns burpee', '5 vinkelstillinger i første tur, 5 squats i næste']);
  return { setup: `3 & 3. Én slår konstant lige slag, én tager imod med plethandsker, og én løber til den modsatte ende og laver: ${ex}. Løberen bestemmer, hvornår der roteres.`, timing: '3 × 1 min. 15 sek.', view: { t: 'none' }, segs: [1, 2, 3].map(i => seg('Slag, plet og løb', 75, 'w', `Rotation ${i} af 3`)) };
} });
add({ id: 'p27', cat: 'plet', needs: ['plet'], name: 'To sandsækhandsker, én plet', grp: '3 & 3', make() {
  const segs = []; [1, 2, 3].forEach(i => { if (i > 1) segs.push(seg('Rotér plethandsken', 15, 's')); segs.push(seg('Lige slag / Spraldemand', 105, 'w', `Rotation ${i} af 3, skift hvert 5. sek.`)); });
  return { setup: 'To personer med sandsækhandsker står i hver sin side med plethandsken i midten. Plethandsken står ved den ene, som slår lige slag, mens den anden laver spraldemænd. Du råber "skift" hvert 5.-6. sekund, og plethandsken løber over til den anden.', timing: '3 × 1 min. 45 sek.', view: ttOf(segs), segs };
} });
add({ id: 'p28', cat: 'plet', needs: ['plet', 'cone'], fam: 'rundt', name: 'Slag og slalom', grp: 'Alle', rand: true, make(r) {
  const items = sample(r, ['Slalom ned gennem keglebanen og rør keglerne, forskellige slag ved plet', 'Froggy ned til den anden ende, spurt med flade fødder i gulvet ved plet', 'Militær-crawl ned, forskellige slag ved plet'], 2); const segs = [];
  items.forEach((x, i) => [A, B].forEach((p, pi) => { if (i || pi) segs.push(seg('Skift', 15, 's')); segs.push(seg(x, 90, 'w', p)); }));
  return { setup: 'To rækker med plethandsker og sandsækhandsker i hver sin ende af salen, med kegler lagt ud i slalom imellem. Du siger til, når der skiftes ned i rækken.', timing: '1½ min. til hver', view: { t: 'list', items }, segs };
} });
add({ id: 'p29', cat: 'plet', needs: ['plet'], fam: 'tempo', name: 'Fri leg, hårde og hurtige', grp: '2 & 2', make() {
  const one = (p) => [0, 1].flatMap(() => [seg('Fri leg', 30, 'w', p), seg('Hårde lige slag', 15, 'w', p), seg('Hurtige slag', 15, 'w', p)]);
  return { setup: '30 sek. fri leg, 15 sek. hårde lige slag og 15 sek. hurtige slag. To gange, så bytter man.', timing: '30 + 15 + 15 sek. × 2', view: { t: 'none' }, segs: [...one(A), seg('Byt roller', 15, 's'), ...one(B)] };
} });

/* ---------------------------------------------------------------- STYRKE OG PULS */
add({ id: 'm01', cat: 'mid', sub: 'dumb', needs: ['dumb'], name: 'Håndvægte ×3: arme, ben, mave', grp: 'Alle', make() {
  const sets = [['Lige slag med vægt', 'Lige slag uden vægt', '4 armbøjninger'], ['Squat med vægt', 'Squat uden vægt', '6 spraldemænd'], ['Russian twists med vægt', 'Russian twists uden vægt', '4 vinkelstillinger']]; const segs = [];
  for (let k = 1; k <= 3; k++) sets.forEach(s => { segs.push(seg(s[0], 20, 'w', `Runde ${k} af 3`)); segs.push(seg(s[1], 20, 'w', `Runde ${k} af 3`)); segs.push(seg(s[2], 15, 'w', `Runde ${k} af 3`)); });
  return { setup: '20 sek. med vægt, 20 sek. uden vægt og så en kort øvelse. Kør arme, ben og mave igennem tre gange.', timing: '20 sek. med / 20 sek. uden · 3 runder', view: { t: 'table', head: ['Arme', 'Ben', 'Mave'], rows: [0, 1, 2].map(i => sets.map(s => s[i])) }, segs };
} });
const ARMS = ['Skulderpres', 'Tricep kick-backs', 'Op fra siden (lateral raise)', '90-graders rotation', 'Håndstand og læg vægten i lommen', 'Tricep overhead', 'Hurtige curls', 'Vægten lige op i midten og ned', 'Shoulder back-fly', '90-graders rotation med step til højre/venstre', 'Bryst-svøm på gulvet (ud i strakt arm, ud til siderne og ind)', 'Halos', 'Cross body curls', 'Arme strakt op foran ansigtet og ned igen'];
add({ id: 'm02', cat: 'mid', sub: 'dumb', needs: ['dumb'], fam: 'arme', name: 'Håndvægte: arme og skuldre ×3', grp: 'Alle', rand: true, make(r, fit) {
  const base = ['Skulderpres', 'Tricep kick-backs', 'Op fra siden (lateral raise)', '90-graders rotation', 'Håndstand og læg vægten i lommen'];
  const items = r() < 0.45 ? base : sample(r, ARMS, 5); const [w, p] = fit && fit < 12.5 ? [30, 15] : [45, 10]; const segs = [];
  items.forEach((x, i) => { for (let k = 1; k <= 3; k++) { segs.push(seg(x, w, 'w', `Sæt ${k} af 3`)); if (!(i === items.length - 1 && k === 3)) segs.push(seg('Pause', p, 'r')); } });
  return { setup: 'Hver øvelse køres tre gange i træk, før I går videre til den næste.', timing: `${w} sek. aktiv / ${p} sek. pause · ×3 pr. øvelse`, view: { t: 'list', items }, segs };
} });
add({ id: 'm03', cat: 'mid', sub: 'dumb', needs: ['dumb'], name: 'Håndvægts-intervaller 3 & 3', grp: '3 & 3', rand: true, make(r) {
  const v = sample(r, [['2 gange rundt i salen', 'Lige slag med vægte', 'Squats med vægt'], ['2 gange rundt i salen', 'Lige slag med vægte', 'Lunges med vægt'], ['Lunges til den modsatte ende og tilbage', 'Håndstand og træk vægten op med modsat arm', 'Squats med vægt']], 2);
  return { setup: '3 & 3. Én person ad gangen løber, mens de to andre arbejder med vægtene. Når løberen kommer tilbage, roterer alle én plads.', timing: '2 × 2 min.', view: { t: 'table', head: ['Løberen', 'Makker 1', 'Makker 2'], rows: v }, segs: [seg(`${v[0][1]} + ${v[0][2]}`, 120, 'w', 'Løber: ' + v[0][0]), seg('Pause', 20, 'r'), seg(`${v[1][1]} + ${v[1][2]}`, 120, 'w', 'Løber: ' + v[1][0])] };
} });
IV({ id: 'm04', cat: 'mid', sub: 'dumb', needs: ['dumb'], fam: 'fin', name: 'Håndvægt-finisher 4 min.', grp: 'Alle', work: 20, rest: 10, pick: 8, ordered: true, setup: 'Otte runder. Brutal, men sikker.', pool: ['Hårde 1-2 slag med vægte', 'Air punches (hurtigst muligt)', 'Goblet squats (én vægt lodret ved brystet)', 'Pop squats (saml på midten og spred)', 'Russian twist med vægt', 'Sit-ups med overhead press', 'Overhead hold med vægt (arme og ben strakte)', 'Woodchopper (skift side halvvejs)', 'Sprint på stedet'] });
add({ id: 'm05', cat: 'mid', sub: 'dumb', needs: ['dumb'], name: 'Benprogram med vægt', grp: 'Alle', rand: true, make(r) {
  const rows = choice(r, [[['Squats', 'Alm. armbøjninger'], ['Lunges', 'Langsomme armbøjninger'], ['Ben op langs væggen (syrestol)', 'Dips']], [['Squats', 'Alm. armbøjninger'], ['Lunges', 'Skiftevis arm i håndstand'], ['Ben op langs væggen (syrestol)', 'Omvendt planke']]]); const segs = [];
  rows.forEach(row => { for (let k = 1; k <= 3; k++) { segs.push(seg(row[0] + ' med vægt', 20, 'w', `Sæt ${k} af 3`)); segs.push(seg(row[0] + ' uden vægt', 20, 'w', `Sæt ${k} af 3`)); segs.push(seg(row[1], 20, 'w', `Sæt ${k} af 3`)); } });
  return { setup: '20 sek. med vægt, 20 sek. uden vægt og 20 sek. overkrop. Hver række køres tre gange.', timing: '20 + 20 + 20 sek. · ×3', view: { t: 'table', head: ['Ben (med og uden vægt)', 'Overkrop'], rows }, segs };
} });
const DB = {
  boks: ['Lige slag med vægte (hurtige 1-2 i bokseposition)', 'Skiftevis single-arm boksepres (bokseposition, én vægt ad gangen)', 'Lige slag med vægte, hårde 1-2'],
  ben: ['Goblet squat, eksplosivt op', 'Reverse lunges med vægt (skiftevis)', 'Sumo deadlift, så high pull', 'Lunge + bicep curl', 'Single-leg deadlift (skift ben halvvejs)', 'Reverse lunge + twist med vægten over forreste ben', 'Reverse lunge + hammer curl', 'Suitcase lunges baglæns (vægt i én hånd, skift halvvejs)', 'Thrusters (squat, så pres vægtene over hovedet)', 'Squat, curl, pres i én glidende bevægelse'],
  over: ['Overhead press', 'Bent over rows', 'Push press (dyk i knæene, eksplosivt pres op)', 'Renegade rows (i planke, skiftevis træk)', 'Skiftevis front raise / lateral raise', 'Pullover (rygliggende, én vægt fra brystet bag hovedet og tilbage)', 'Alternating snatch-træk (vægt fra gulv til over hovedet, skift arm)', 'Halo (cirkl vægten rundt om hovedet, skift retning halvvejs)'],
  core: ['Russian twist med vægt', 'Woodchopper (diagonalt fra hofte til over skulder)', 'Mavebøjning og pres over hovedet', 'Weighted sit-up, pres mod loftet'],
  puls: ['Hollow hold (ingen vægt)', 'Flutter kicks (ingen vægt, maks tempo)', 'Skater-hop (ingen vægt, maks tempo)', 'Sprint på stedet (ingen vægt)'],
};
add({ id: 'm06', cat: 'mid', sub: 'dumb', needs: ['dumb'], fam: 'cirkel', name: 'Håndvægte: syv øvelser', grp: 'Alle', rand: true, make(r, fit) {
  const b = sample(r, DB.ben, 2), o = sample(r, DB.over, 2); const items = [choice(r, DB.boks), b[0], o[0], o[1], b[1], choice(r, DB.core), choice(r, DB.puls)];
  const rounds = fit && fit < 12 ? 1 : 2;
  return { setup: 'Kør listen igennem fra toppen. Sidste øvelse er uden vægt og i maks tempo.', timing: tim(40, 15, rounds), view: { t: 'list', items }, segs: ivSegs(items, 40, 15, rounds) };
} });
IV({ id: 'm07', cat: 'mid', sub: 'dumb', needs: ['dumb'], fam: 'cirkel', name: 'Håndvægte 50/10', grp: 'Alle', work: 50, rest: 10, fit: [9, 15, 15], ordered: true, setup: 'Én lang liste, 50 sek. på hver og 10 sek. til skift.', pool: ['Squats', 'Overhead press', 'Kombi (squat + pres)', 'Vinkelstillinger', 'RDL / suitcase deadlift', 'Bent over row', 'Cykel', 'Lunges / curtsy (det ene ben)', 'Lunges / curtsy (det andet ben)', 'Bicep curls', 'Atomic situp', 'Sumo squat', 'Front raise', 'Butterfly situp', 'Jump squat'] });
IV({ id: 'm08', cat: 'mid', sub: 'dumb', needs: ['dumb'], fam: 'cirkel', name: 'Håndvægte 30/10 ×2', grp: 'Alle', work: 30, rest: 10, rounds: 2, fit: [6, 12, 8], ordered: true, setup: 'Hele listen køres to gange.', pool: ['Armbøjninger', 'Goblet squats (hold vægten ved brystet)', 'Russian twists', 'Curl i strakt arm', 'Sumo squat', 'Ben 10 cm over gulv med vægt på benene', 'Spred/saml arme', 'Lunge, hold positionen', 'Vinkelstilling med vægt', 'Lige slag med vægte', 'Sumo walk', 'Løft ben op/ned med vægten liggende på dem', 'Vægt op til skulder'] });
IV({ id: 'm09', cat: 'mid', sub: 'dumb', needs: ['dumb'], name: 'Håndvægte: ben', grp: 'Alle', work: 45, rest: 15, rounds: 2, setup: 'Fokus på lår, balder og puls.', items: [['Goblet squat', 'vægten tæt på brystet, dybt ned og eksplosivt op'], ['Reverse lunges', 'skiftevis ben tilbage, vægtene ned langs siden'], ['Sumo squat + lateral raise', 'bred squat, løft vægtene til siderne, når du står op'], ['Suitcase deadlift'], ['Squat pulse + overhead press', 'lav squat, 3-5 pulser i bunden, pres vægtene over hovedet']].map(x => x[1] ? `${x[0]}: ${x[1]}` : x[0]) });
IV({ id: 'm10', cat: 'mid', sub: 'dumb', needs: ['dumb'], fam: 'arme', name: 'Håndvægte: arme og skulder 30/15', grp: 'Alle', work: 30, rest: 15, setup: '5 minutters aktiv tid i alt.', items: ['Squat + skulderpres', 'Tricep kick-backs', 'Halvt squat + skulderpres med 1 vægt (venstre)', 'Halvt squat + skulderpres med 1 vægt (højre)', 'Cross body curls', 'Skulderpres i lunge, modsat arm af forreste ben (venstre)', 'Skulderpres i lunge, modsat arm af forreste ben (højre)', 'Halos', '90-graders rotation med step til højre/venstre', 'Arme strakt op foran ansigtet og ned igen'] });
add({ id: 'm11', cat: 'mid', sub: 'sjv', needs: ['rope', 'dumb'], name: 'Sjip + håndvægte', grp: 'Alle', make() {
  const tt = timetable([['Sjip i almindeligt tempo', 60, 'Sjip'], ['30 sek. goblet squats + 30 sek. goblet squat med calf raise', 60, 'Vægt'], ['Sjip med høje knæløft', 60, 'Sjip'], ['30 sek. overhead press + 30 sek. bent over rows', 60, 'Vægt'], ['Sjip: 30 sek. hurtigt + 30 sek. almindeligt', 60, 'Sjip'], ['30 sek. renegade rows + 30 sek. weighted dead bug', 60, 'Vægt'], ['Sjip: 30 sek. dobbeltsjip + 30 sek. almindeligt', 60, 'Sjip'], ['30 sek. curtsy lunge + curl venstre, 30 sek. højre', 60, 'Vægt'], ['Sjip 4 på venstre / 4 på højre', 60, 'Sjip'], ['30 sek. weighted hollow hold + 30 sek. sit-up med pres mod loftet', 60, 'Vægt'], ['Sjip i almindeligt tempo', 90, 'Sjip'], ['Thrusters (goblet squat, så pres op)', 60, 'Vægt'], ['Sjip: 30 sek. heels-to-glutes + 30 sek. almindeligt', 60, 'Sjip'], ['Weighted hip thrusts med 1 sek. hold i toppen', 60, 'Vægt'], ['Sjip: 15 sek. hurtigt / 15 sek. roligt (×2)', 60, 'Sjip'], ['30 sek. russian twists med vægt + 30 sek. weighted bicycle', 60, 'Vægt'], ['Sjip i roligt tempo', 60, 'Sjip'], ['30 sek. woodchopper venstre + 30 sek. højre', 60, 'Vægt'], ['Dobbeltsjip hvert 6. hop', 60, 'Sjip']]);
  return { setup: 'Sjipning veksler med håndvægtsøvelser, minut for minut.', timing: '19:30 min. uden pause', ...tt };
} });
IV({ id: 'm12', cat: 'mid', sub: 'bar', needs: ['bar'], name: 'Power bar bokse-styrke', grp: 'Alle', work: 45, rest: 15, rounds: 3, fitRounds: [1, 3], setup: 'Kør alle øvelser og gentag. Første øvelse er med håndvægte, hvis I har dem, ellers skyggeboks.', items: ['Lige slag: hurtige 1-2 i bokseposition', 'Power bar squats: bar på skuldrene, dybt ned og eksplosivt op', 'Pres: bar fra skuldrene op over hovedet', 'Russian twists: sid let tilbagelænet og drej fra side til side', 'Bent over rows: let foroverbøjet, træk baren ind mod maven', 'Lunges med bar: bar på skuldrene, skiftevis fremad', 'Hollow hold: ingen vægt'] });
IV({ id: 'm13', cat: 'mid', sub: 'bar', needs: ['bar'], name: 'Power bar og løb 2 & 2', grp: '2 & 2', work: 60, rest: 0, setup: '2 & 2 om en stang (eller en kettlebell, hvis der ikke er stænger nok). Den ene makker løber rundt i salen uden stang, den anden laver øvelser i midten. Skift for hver 2. runde rundt i salen. Øvelsen skiftes hvert minut, mens folk er i gang.', items: ['Squats med stangen over hovedet', 'Skub stangen op mod loftet', 'Skub stangen ud foran dig', 'Mavebøjninger med stang', 'Løft ben og stang over hovedet'] });
IV({ id: 'm14', cat: 'mid', sub: 'bar', needs: ['bar'], name: 'Power bar 30/10', grp: 'Alle', work: 30, rest: 10, setup: 'I pauserne ligger man på ryggen med arme og ben løftet over gulvet.', items: ['In-og-ud med benskift', 'Op og ned over hovedet, så mange og så hurtigt som muligt', 'Squats', 'Lunges', 'Mavebøjning', 'In-og-ud i strakte arme, så mange og så hurtigt som muligt', 'Stangen på gulvet: hop over fra side til side med samlede ben', 'Hop over stangen og lav en burpee'] });
add({ id: 'm15', cat: 'mid', sub: 'ball', needs: ['ball'], name: 'Medicinbold og løb 2 & 2', grp: '2 & 2', rand: true, make(r) {
  const items = sampleOrdered(r, ['Squat og pres bolden over hovedet', 'Sid ned og skub benene frem/tilbage over bolden', 'Armbøjning med skiftevis højre/venstre hånd på bolden', 'Lig fladt på ryggen med bolden løftet over hovedet', 'Hold lavt lunge med bolden i armene', 'Samlede ben rundt om bolden'], 3);
  return { setup: '2 & 2 om én medicinbold. Den ene er inde i midten med bolden, mens makkeren løber to gange rundt i salen. Så skifter de.', timing: '3 × 1½ min.', view: { t: 'list', items }, segs: items.map(x => seg(x, 90, 'w', 'Skift, når løberen er tilbage')) };
} });
add({ id: 'm16', cat: 'mid', sub: 'ball', needs: ['ball'], name: 'Medicinbold: kast med straf', grp: '2 & 2', make() {
  const rows = [['Squat og kast bolden', '3 burpees'], ['Mavebøjning og kast bolden', '10 armbøjninger'], ['Armbøjning og rul bolden', '10 dip-squats (op og ned i lav squat)']]; const segs = [];
  rows.forEach(row => { for (let k = 1; k <= 2; k++) { segs.push(seg(row[0], 45, 'w', `Runde ${k} af 2`)); segs.push(seg('Straf: ' + row[1], 15, 'r', 'Til den, der har bolden')); } });
  return { setup: '2 & 2. Den, der har bolden, når de 45 sek. er gået, laver straffen. Hver øvelse køres to gange.', timing: '45 sek. × 2 pr. øvelse', view: { t: 'table', head: ['Øvelse', 'Straf til den med bolden'], rows }, segs };
} });
add({ id: 'm17', cat: 'mid', sub: 'legs', name: 'Ben og cardio 20/7', grp: 'Alle', rand: true, make(r) {
  const sets = [[choice(r, ['Jump squats', 'Spring-spring-jump squat']), 'Run-stance squats', 'Spraldemand', choice(r, ['Spraldemand i håndstand', 'Dip-lunges'])], [choice(r, ['Suicides', 'Suicide drills']), 'Run-stance jump switch', 'Spurt', choice(r, ['Lunges', 'Spring-spring-lunge'])], [choice(r, ['Pop-lunges', 'Rocking lunge', 'Jump knee tucks']), 'In/outs', 'Frø frem og tilbage', 'Twist combo']]; const segs = [];
  sets.forEach((s, si) => { for (let k = 1; k <= 2; k++) s.forEach(x => { segs.push(seg(x, 20, 'w', `Sæt ${si + 1}, omgang ${k} af 2`)); segs.push(seg('Skift', 7, 's')); }); }); segs.pop();
  return { setup: 'Tre sæt med fire øvelser. Hvert sæt køres igennem to gange, før I går videre.', timing: '20 sek. aktiv / 7 sek. skift · 2× pr. sæt', view: { t: 'groups', groups: sets.map((s, i) => ({ h: `Sæt ${i + 1}`, items: s })) }, segs };
} });
IV({ id: 'm18', cat: 'mid', sub: 'legs', fam: 'ovl', name: 'Øvelser 30/10', grp: 'Alle', work: 30, rest: 10, fit: [8, 13, 13], ordered: true, setup: 'Kør listen igennem.', pool: ['Jump squats', 'Spark ud til modsatte hånd', 'Football sprint (foroverbøjet og spurt)', 'Spring/squat og rør modsatte fod (kryds ben)', 'Spurt', 'Hooks og spring 4×4', 'Spraldemands-squats', '3-2-1 armbøjninger (forskellige niveauer)', 'In-outs', 'Power knees: knæ mod hjørne (stående)', 'Ski-spring', 'Stå på ski', 'Spraldemand i håndstand'] });
add({ id: 'm19', cat: 'mid', sub: 'legs', fam: 'tabata', name: 'Cardio-tabata', grp: 'Alle', rand: true, make(r, fit) {
  const items = ['Spraldemand', 'Mountain climbers', choice(r, ['Power lunges', 'Ind/ud']), '180-graders spring (hop og kig bagud, hop og kig frem)', 'Hurtige skridt på stedet, rør den side jeg kalder', 'Lige slag på stedet', choice(r, ['Hurtige fødder og burpee, når jeg kalder', 'Side til side og rør jorden']), 'Half-burpee (ned i håndstand, op og hop)'];
  const rounds = fit && fit < 7.5 ? 1 : 2;
  return { setup: 'Tabata: 8 øvelser à 20 sek. med 10 sek. pause.', timing: tim(20, 10, rounds), view: { t: 'list', items }, segs: ivSegs(items, 20, 10, rounds) };
} });
IV({ id: 'm20', cat: 'mid', sub: 'legs', fam: 'ovl', name: 'Øvelser 12/10 ×2', grp: 'Alle', work: 12, rest: 10, rounds: 1, setup: 'Korte, hårde intervaller. Hver øvelse køres to gange i træk.', timing: '12 sek. aktiv / 10 sek. pause · 2× pr. øvelse', items: ['Suicides', 'Jump squats', 'Armbøjninger', 'Tricep dips', 'Skiftevis knæ mod albue (stående, hurtige skift)', 'Spred/saml ben og rør modsat ben', 'Run-stance squats, hurtige', 'In og outs', 'Side til side-froggy', 'Vinkelstillinger og 10 cm over gulv'].flatMap(x => [x, x]) });
IV({ id: 'm21', cat: 'mid', sub: 'legs', fam: 'ovl', name: 'Cardio-program 30/10', grp: 'Alle', work: 30, rest: 10, fit: [8, 12, 12], ordered: true, setup: 'Kør listen igennem.', pool: ['Suicides', 'Knæ til albue', 'Spurt til forskellige sider', 'Power jacks', 'Sprint + lunges', 'Hooks + 4 spring', '8 mountain climbers, 4 armbøjninger', 'Frø', 'Stående mountain climbers', 'Skiløber', 'Burpee', 'Spraldemandsarmbøjninger'] });
IV({ id: 'm22', cat: 'mid', sub: 'legs', name: 'Bentræning 20/5', grp: 'Alle', work: 20, rest: 5, rounds: 2, fitRounds: [1, 2], setup: 'Hurtige skift. Benene skal brænde.', items: ['Pop squats', 'Run-stance squat switch', 'Lunges (kun det ene ben)', 'Lunges (det andet ben)', 'Hurtigt i cirkel', 'Jump squats', 'Run-stance switch', 'Lunge-rolls', '2 frem og 2 tilbage', 'Knee tucks', 'Sumo walk', 'Power lunges', 'Twist combo'] });
add({ id: 'm23', cat: 'mid', sub: 'legs', name: 'Makkerøvelser 2 & 2', grp: '2 & 2', make() {
  const rows = [['Ind og pres makkeren på skulderen', 30, 2], ['Markér makkeren på skulderen', 30, 2], ['Maveøvelse: skiftevis ben til siderne, liggende over for hinanden', 45, 4], ['Rygbøjninger, mens makkeren holder benene', 30, 4], ['Armbøjninger, mens makkeren holder benene', 30, 4], ['Den ene ligger i planke, den anden hopper over benene og laver burpee', 30, 2]]; const segs = [];
  rows.forEach(([x, t, n]) => { for (let i = 0; i < n; i++) segs.push(seg(x, t, 'w', n === 4 ? (i % 2 ? B : A) + `, ${Math.floor(i / 2) + 1} af 2` : `${i + 1} af ${n}`)); });
  return { setup: 'Uden udstyr, to og to.', timing: '30-45 sek. pr. tur', view: { t: 'list', items: rows.map(x => `${x[0]} (${x[2] === 4 ? '2 × ' + x[1] + ' sek. til hver' : x[2] + ' × ' + x[1] + ' sek.'})`) }, segs };
} });
add({ id: 'm24', cat: 'mid', sub: 'legs', name: 'On the minute ×3', grp: 'Alle', make() {
  const rows = [['12 burpees', 'Planke'], ['12 pop lunges', 'Ben 10 cm over gulv'], ['12 squat jumps', 'Butterfly situps']]; const segs = [];
  for (let k = 1; k <= 3; k++) rows.forEach(row => segs.push(seg(`${row[0]}, så ${row[1].toLowerCase()}`, 60, 'w', `Runde ${k} af 3`)));
  return { setup: 'Hvert minut: lav gentagelserne, og hold den statiske øvelse resten af minuttet. Ingen pauser.', timing: '9 × 1 min.', view: { t: 'table', head: ['På minuttet', 'Resten af minuttet'], rows }, segs };
} });
IV({ id: 'm25', cat: 'mid', sub: 'legs', fam: 'ovl', name: '30 sek. konstant cardio', grp: 'Alle', work: 30, rest: 0, fit: [10, 13, 13], ordered: true, setup: 'Ingen pause imellem.', pool: ['Suicides', 'Power squats', 'Stående mountain climbers', 'Ski-spring', 'Skiløber', 'Sprint på stedet, rør den side jeg kalder', 'Basketball-kast', '4 mountain climbers, 2 armbøjninger', 'In-out', 'Jabs', 'Jumping jacks', 'Uppercuts', 'Lige slag'] });
add({ id: 'm26', cat: 'mid', sub: 'legs', name: 'Armprogram ×3', grp: 'Alle', make() {
  const segs = []; for (let k = 1; k <= 3; k++) { segs.push(seg('Brede armbøjninger', 15, 'w', `Sæt ${k} af 3`)); segs.push(seg('Håndstand', 15, 'w', `Sæt ${k} af 3`)); segs.push(seg('Pause', 20, 'r')); segs.push(seg('Omvendt planke med benskift', 30, 'w', `Sæt ${k} af 3`)); }
  return { setup: 'Tre sæt uden udstyr.', timing: '15 + 15 sek. / 20 sek. pause · 3 sæt', view: { t: 'list', items: ['Brede armbøjninger i 15 sek., så håndstand i 15 sek.', '20 sek. pause', 'Omvendt planke med benskift'] }, segs };
} });
add({ id: 'm27', cat: 'mid', sub: 'legs', name: 'AMRAP 4 min.', grp: 'Alle', make() {
  const items = ['Armbøjninger', 'Mountain climbers', 'Froggers', 'Squat jump heel tap', 'Burpee'];
  return { setup: 'Kør først hver øvelse i 20 sek. Derefter AMRAP i 4 min.: 2 af hver øvelse plus 4 lateral shuffle og 4 butterfly sit-ups.', timing: '5 × 20 sek. + 4 min. AMRAP', view: { t: 'list', items }, segs: [...items.map(x => seg(x, 20)), seg('Pause', 20, 'r'), seg('AMRAP: 2 af hver + 4 lateral shuffle + 4 butterfly sit-ups', 240)] };
} });
add({ id: 'm28', cat: 'mid', sub: 'slide', needs: ['slide'], name: 'Slider-blok', grp: 'Alle', make(r, fit) {
  const rs = [[['Kør arme ud og ind'], ['Knee tucks', 'fra planke glider fødderne ind til brystet og ud igen. Hold hoften lav'], ['Glidende reverse lunge', 'bageste fod glider bagud og trækkes hjem uden at sætte af. Skift ben efter 20 sek.'], ['Håndstand, arm frem', 'skub én arm langt frem, hold 1 sek., træk hjem. Hoften må ikke rulle'], ['Hamstring curl', 'rygliggende med hælene på sliderne, løft hoften og glid hælene ud og ind']],
    [['Single-arm slide-out', 'armbøjning, hvor kun én arm glider frem. Skift hver gentagelse, evt. fra knæ'], ['Cross-body tucks', 'knæene glider skråt ind mod modsat albue, skiftevis'], ['Glidende lateral lunge', 'én fod glider ud til siden, hoften tilbage. Skift ben efter 20 sek.'], ['Lat pull-in', 'knælende, armene glider ud til et T og trækkes ind mod ribbenene'], ['Body saw', 'underarmene i gulvet, fødderne på sliderne, sav frem og tilbage i planke']],
    [['Slider fly-armbøjning', 'begge arme glider ud til siden og trækkes ind. Fra knæ, hvis brystet brænder ud'], ['Pike', 'fødderne glider ind, røven lodret op, strakte ben'], ['Curtsy-slide', 'foden glider skråt bagud bag standbenet. Skift ben efter 20 sek.'], ['Superman-slide', 'knælende, begge arme glider ud over hovedet og hjem. Kun så langt du kan trække tilbage'], ['Slider-burpee', 'fødderne glider ud og ind i stedet for hop. Rejs dig helt op til sidst']]];
  const n = fit && fit < 9 ? 1 : fit && fit < 14 ? 2 : 3; const use = rs.slice(0, n); const segs = [];
  use.forEach((rd, ri) => rd.forEach((x, i) => { segs.push(seg(x[0], 40, 'w', `Runde ${ri + 1} af ${n}`)); if (!(ri === n - 1 && i === 4)) segs.push(seg('Pause', 20, 'r')); }));
  return { setup: 'Runder à fem øvelser på slidere. Ingen ekstra pause mellem runderne.', timing: `40 sek. aktiv / 20 sek. pause · ${n} runder`, view: { t: 'groups', groups: use.map((rd, i) => ({ h: `Runde ${i + 1}`, items: rd.map(x => x[1] ? `${x[0]}: ${x[1]}` : x[0]) })) }, segs };
} });
add({ id: 'm29', cat: 'mid', sub: 'mix', needs: ['dumb', 'bag', 'bar'], name: 'Cirkeltræning, 4 stationer', grp: 'Stationer', make() {
  const g = [['Arme/vægte: bicep curls', 'Sandsæk: 10 lige slag uden handsker og 1 burpee', 'Mave/power bar: stræk armene ud foran og stræk benene', 'Ben: lateral leap-frog squat'], ['Arme/vægte: 2 curls og skift arm, modsat arm strakt', 'Sandsæk: 10 lige slag uden handsker og 1 run-stance jump squat', 'Mave/power bar: lig fladt med arme og ben strakt, løft stangen over hovedet', 'Ben: spring frem og spring tilbage']]; const segs = [];
  g.forEach((st, gi) => st.forEach((x, i) => { segs.push(seg('Station ' + (i + 1), 45, 'w', `Omgang ${gi + 1} af 2`)); if (!(gi === 1 && i === 3)) segs.push(seg(i === 3 ? 'Pause, nye øvelser' : 'Rotér', i === 3 ? 30 : 15, 'r')); }));
  return { setup: 'Fire stationer. 45 sek. aktiv og 15 sek. til at rotere. Anden omgang har nye øvelser på hver station.', timing: '45 sek. aktiv / 15 sek. pause', view: { t: 'groups', groups: g.map((st, i) => ({ h: `Omgang ${i + 1}`, items: st })) }, segs };
} });
/* Cirkeltræning i grupper á fire: fire stationer med tre øvelser hver. Alle grupper arbejder samtidig, hver på sin station,
   tager øvelse 1, 2 og 3 og roterer så. Til udstyr, der kun findes i fire eksemplarer (kettlebells, TRX). */
function CIRK4(id, name, needs, stations, extra) {
  add({ id, cat: 'mid', sub: 'mix', needs, name, grp: 'Stationer', make() {
    const segs = [];
    for (let r = 0; r < 4; r++) { for (let j = 0; j < 3; j++) { segs.push(seg(`Runde ${r + 1}: øvelse ${j + 1}`, 50, 'w', `Hver gruppe tager øvelse ${j + 1} på sin station`)); if (j < 2) segs.push(seg('Skift øvelse', 10, 's')); } if (r < 3) segs.push(seg('Rotér til næste station', 30, 'r')); }
    return { setup: `Del holdet i grupper á fire, én gruppe pr. station. Hver station har tre øvelser à 50 sek.; derefter roterer alle grupper én station videre, til alle har været rundt. ${extra} Er I flere end 16, så lav to af gulvstationerne.`,
      timing: '50 sek. pr. øvelse · 3 øvelser · 4 stationer', view: { t: 'groups', groups: stations.map(([h, items], i) => ({ h: `Station ${i + 1}: ${h}`, items })) }, segs };
  } });
}
CIRK4('m236', 'Kettlebell-cirkel, grupper á 4', ['kb'], [['Kettlebells', ['Kettlebell-sving', 'Goblet squat med kettlebell', 'Etarms kettlebell-roning']], ['Gulv', ['Burpees', 'Mountain climbers', 'Spraldemænd']], ['Skyggeboks', ['Skyggeboksning', 'Hooks', 'Uppercuts']], ['Mave', ['Planke', 'Russian twists', 'Sakse']]], 'Fire kettlebells er nok: én til hver i gruppen ved kettlebell-stationen.');
CIRK4('m237', 'Kettlebells og sandsæk, grupper á 4', ['kb', 'bag'], [['Kettlebells', ['Kettlebell clean og pres', 'Kettlebell-dødløft', 'Kettlebell-halo']], ['Sandsæk', ['Lige slag på sæk', 'Hooks på sæk', 'Spurt på sæk']], ['Gulv', ['Armbøjninger', 'Squathop', 'Udfald frem (lunges)']], ['Mave', ['Mavebøjninger', 'Hollow hold', 'Russian twist med kettlebell']]], 'Ved sækken deler to og to én sæk. Russian twist på mavestationen kan laves uden kettlebell, hvis de er i brug.');
CIRK4('m238', 'TRX og kettlebells, grupper á 4', ['kb', 'trx'], [['TRX', ['TRX-roning', 'TRX-brystpres', 'TRX-squat']], ['Kettlebells', ['Kettlebell-sving', 'Kettlebell-thruster', 'Bagudfald med kettlebell']], ['Gulv', ['Burpees', 'Mountain climbers', 'Squathop']], ['Mave', ['Planke', 'Hollow hold', 'Russian twists']]], 'Fire TRX og fire kettlebells: én til hver i gruppen på de to stationer.');
IV({ id: 'm30', cat: 'mid', sub: 'legs', fam: 'fin', name: 'Dødens 3 minutter', grp: 'Alle', work: 15, rest: 5, setup: 'Finisher. 5 sek. til skift, ingen rigtig pause.', items: ['Air punches, max tempo', 'Jump squats', 'Hurtige lige slag (med vægte, hvis I har dem)', 'Pop squats', 'Sprint på stedet', 'Burpee', 'Mountain climbers, max tempo', 'Hollow rocks', 'Spraldemand airborne'] });

/* ---------------------------------------------------------------- SANDSÆK */
add({ id: 'b01', cat: 'bag', needs: ['bag'], fam: 'tre', name: 'Slag, øvelse og hold sæk', grp: '3 & 3', rand: true, make(r) {
  const rows = choice(r, [[['Spurt', 'Vinkelstillinger', 'Hold sæk'], ['Lige slag', 'Planke', 'Hold sæk'], ['Hooks', 'Ben 10 cm over gulv', 'Hold sæk']], [['Spurt', 'Vinkelstillinger', 'Ben 10 cm over gulv'], ['Lige slag', 'Planke', 'Hold sæk'], ['Hooks', 'Ben 10 cm over gulv', 'Bear pose']]]); const segs = [];
  rows.forEach(row => [1, 2, 3].forEach(i => segs.push(seg(row.join(' / '), 30, 'w', `Rotation ${i} af 3`))));
  return { setup: '3 & 3 om en sandsæk, alle med sandsækhandsker. Hver person har én af de tre opgaver i rækken. Rotér ved bip, så alle når alle tre opgaver.', timing: '30 sek. pr. rotation', view: { t: 'table', head: ['På sækken', 'Øvelse', 'Tredje mand'], rows }, segs };
} });
add({ id: 'b02', cat: 'bag', needs: ['bag', 'stool'], fam: 'skammel', name: 'Skammel og sandsæk', grp: '2 & 2', make(r, fit) {
  let rows = [['Dips på skammel', 'Spurt på sandsæk'], ['Lunges med foden på skamlen', 'Hooks på sandsæk'], ['Hop over skamlen frem og tilbage', 'Lige slag'], ['Samlede ben skiftevis over skamlen fra side til side', 'Tæv sandsækken'], ['Armbøjninger med fødderne oppe på skamlen', 'Spurt på sandsæk']];
  if (fit && fit < 10) rows = rows.slice(0, fit < 8 ? 3 : 4); const segs = [];
  rows.forEach(row => { for (let i = 0; i < 4; i++) segs.push(seg(`${row[0]} / ${row[1]}`, 30, 'w', 'Byt ved bip')); });
  return { setup: '2 & 2. Den ene er på skamlen, den anden på sandsækken. 2 × 30 sek. til hver på begge opgaver.', timing: '2 × 30 sek. til hver', view: { t: 'table', head: ['På skamlen', 'På sækken'], rows }, segs };
} });
add({ id: 'b03', cat: 'bag', needs: ['bag'], fam: 'pyrb', name: 'Hold sækken væk', grp: '2 & 2', make() {
  const segs = []; [10, 20, 30, 20, 10].forEach(t => [A, B].forEach(p => segs.push(seg('Konstante slag, hold sækken væk', t, 'w', p))));
  return { setup: 'Tæv sandsækken, så den ryger væk, og hold den væk med konstante slag. Først 10 sek., så 20, 30, 20 og til sidst 10 sek. Kør skiftevis.', timing: '10-20-30-20-10 sek. skiftevis', view: { t: 'none' }, segs };
} });
add({ id: 'b04', cat: 'bag', needs: ['bag'], fam: 'ovslag', name: 'Øvelse og slag 1:15', grp: '2 & 2', rand: true, make(r) {
  if (r() < 0.5) { const items = ['10 pop squats (spredte og samlede ben), så lige slag', '10 vinkelstillinger, så hooks', '10 vinkelstillinger, så spurt'];
    return { setup: 'Lav øvelsen og gå direkte til slagene på sækken. Kør skiftevis 2 & 2 i 1 min. 15 sek. pr. række.', timing: '3 × 1 min. 15 sek.', view: { t: 'list', items }, segs: items.map(x => seg(x, 75, 'w', 'Skiftevis 2 & 2')) }; }
  const rows = [['Pop squats', 'Lige slag'], ['Vinkelstillinger', 'Hooks'], ['Vinkelstillinger', 'Spurt mod loftet']]; const segs = [];
  for (let k = 1; k <= 3; k++) rows.forEach(row => { segs.push(seg(row[0], 15, 'w', `Runde ${k} af 3`)); segs.push(seg(row[1], 15, 'w', `Runde ${k} af 3`)); });
  return { setup: '15 sek. øvelse og 15 sek. slag. Hele rotationen tager 1½ min. og gentages tre gange.', timing: '15 sek. øvelse / 15 sek. slag · 3 runder', view: { t: 'table', head: ['15 sek. øvelse', '15 sek. slag'], rows }, segs };
} });
add({ id: 'b05', cat: 'bag', needs: ['bag'], fam: 'tabata', name: 'Tabata: træneren kalder', grp: 'Alle', rand: true, make(r) {
  const items = [...shuffle(r, ['Lige slag', 'Hooks', 'Uppercuts', 'Dybe slag', 'Spurt på sæk', 'Hårde 1-2']), 'Hurtigst mulige lige slag', 'Eksplodér! Fuld power'];
  return { setup: 'Alle på sandsæk samtidig. Du råber slagtypen for hvert interval. Spurt i pauserne, hvis holdet kan klare det.', timing: '8 × 20 sek. / 10 sek. pause', view: { t: 'list', items }, segs: ivSegs(items, 20, 10) };
} });
add({ id: 'b06', cat: 'bag', role: 'close', needs: ['bag'], name: 'Sidste op på række: smadr sækken', grp: '3 & 3', make() {
  return { setup: '3 & 3 på række foran hver sandsæk. Fuld tæv i 10 sek., og så er det næste mand.', timing: '10 sek. fuld power · 3 min.', view: { t: 'none' }, segs: Array.from({ length: 18 }, (_, i) => seg('Fuld power! Skift ved bip', 10, 'w', `Tur ${i + 1} af 18`)) };
} });
add({ id: 'b07', cat: 'bag', needs: ['bag'], name: 'Spurt og øvelse, hurtige skift', grp: '2 & 2', make() {
  const segs = [seg('Spurt på sæk / Squats', 75, 'w', 'Skift, når jeg kalder'), seg('Pause', 15, 'r'), seg('Spurt på sæk / Squat dips', 75, 'w', 'Skift, når jeg kalder')];
  return { setup: '2 & 2. Den ene spurter på sækken, den anden laver øvelsen. Du kalder hurtige skift.', timing: '2 × 1 min. 15 sek.', view: ttOf(segs), segs };
} });
add({ id: 'b08', cat: 'bag', needs: ['bag'], fam: 'titi', name: 'Slag og pause 10/10', grp: '2 & 2', rand: true, make(r) {
  const types = r() < 0.5 ? ['Lige slag', 'Hooks'] : ['Lige slag', 'Hooks', 'Lynhurtige slag']; const segs = [];
  types.forEach(x => { for (let i = 0; i < 8; i++) segs.push(seg(x + ', max power', 10, 'w', i % 2 ? B : A)); });
  return { setup: '2 & 2 om en sandsæk. 10 sek. slag og 10 sek. pause, mens makkeren slår. 4 gange til hver i hver slagtype.', timing: '10 sek. slag / 10 sek. pause · 4× til hver', view: { t: 'list', items: types }, segs };
} });
add({ id: 'b09', cat: 'bag', needs: ['bag'], fam: 'hooks', name: 'Hooks: én holder, én slår', grp: '2 & 2', make() {
  return { setup: 'Den ene holder sækken, den anden slår hårde hooks i 15 sek. Skift, når jeg kalder.', timing: '15 sek. × 4 til hver', view: { t: 'none' }, segs: Array.from({ length: 8 }, (_, i) => seg('Hårde hooks', 15, 'w', i % 2 ? B : A)) };
} });
add({ id: 'b10', cat: 'bag', needs: ['bag'], fam: 'tre', name: '1 slår, 1 pause, 1 øvelse', grp: '3 & 3', make() {
  const items = ['Russian twists', 'Sid ned og ind/ud med benene', 'Klap hænderne mellem benene, mens du sidder ned']; const segs = [];
  items.forEach(x => [1, 2, 3].forEach(i => segs.push(seg('10 lige slag, 10 hooks, 10 sek. spurt / ' + x, 30, 'w', `Rotation ${i} af 3`))));
  return { setup: '3 & 3. Én slår 10-10-10 (lige slag, hooks og spurt), én holder pause, og én laver øvelsen. Rotér ved bip.', timing: '30 sek. pr. rotation', view: ttOf(segs), segs };
} });
add({ id: 'b11', cat: 'bag', needs: ['bag'], fam: 'tempo', name: 'Temposkift 15/15', grp: '2 & 2', make() {
  const rows = [['Skyggeboks og højt tempo', 'Ben 10 cm over gulv, skiftevis op/ned'], ['Skyggeboks og hooks', 'Squats og hurtige squats'], ['Skyggeboks og spurt', 'Planke og plankewalk']]; const segs = [];
  rows.forEach(row => [A, B].forEach(p => { for (let i = 0; i < 4; i++) segs.push(seg(`${row[0]} / ${row[1]}`, 15, 'w', p + (i % 2 ? ', gear 2' : ', gear 1'))); }));
  return { setup: 'Én på sandsækken og én på øvelsen. Skift gear hvert 15. sek. Byt plads efter 1 minut.', timing: '15/15 sek. · 1 min. til hver', view: { t: 'table', head: ['På sækken', 'Makkeren'], rows }, segs };
} });
add({ id: 'b12', cat: 'bag', needs: ['bag'], fam: 'spurt', name: 'Kort og lang', grp: '2 & 2', make() {
  return { setup: 'Konstant rolig spurt på sækken, og fuld fart, når jeg siger "op". Du råber skiftet hvert 5.-10. sek. Makkeren ligger med benene 10 cm over gulvet og skifter mellem sakse og stille ben.', timing: '1 min. × 2 til hver', view: { t: 'none' }, segs: [0, 1, 2, 3].map(i => seg('Op/ned-spurt på sæk', 60, 'w', i % 2 ? B : A)) };
} });
add({ id: 'b13', cat: 'bag', needs: ['bag'], name: 'On the minute på sæk', grp: '2 & 2', make() {
  const segs = []; [A, B, A, B].forEach(p => ['Dybe slag', 'Hooks', 'Lige slag'].forEach(x => segs.push(seg(x + ', så mange som muligt', 20, 'w', p))));
  return { setup: 'Dybe slag i 20 sek., hooks i 20 sek. og lige slag i 20 sek. Så mange slag som muligt. Makkeren holder sækken.', timing: '20-20-20 sek. · 2× til hver', view: { t: 'none' }, segs };
} });
add({ id: 'b14', cat: 'bag', needs: ['bag'], fam: 'stig', name: 'Stigningsslag', grp: '2 & 2', rand: true, make(r) {
  const v = Math.floor(r() * 3); const segs = [];
  if (v === 0) { const mk = choice(r, ['planke', 'chair pose', 'en øvelse (spraldemand, jump tucks eller armbøjninger)']);
    for (let k = 1; k <= 2; k++) ['Stigningsslag (lige slag)', 'Stigningsspurt', 'Stigningshooks'].forEach(x => [A, B].forEach(p => ['langsom', 'middel', 'hurtig'].forEach(g => segs.push(seg(`${x}: ${g}`, 10, 'w', p)))));
    return { setup: `2 & 2. 10 sek. langsomt, 10 sek. middel og 10 sek. hurtigt, skiftevis 30 sek. til hver. Fødderne fladt i gulvet. Makkeren holder ${mk} imens.`, timing: '10-10-10 sek. · 2 runder', view: { t: 'list', items: ['Stigningsslag (lige slag)', 'Stigningsspurt', 'Stigningshooks'] }, segs }; }
  if (v === 1) { [A, B].forEach((p, pi) => { if (pi) segs.push(seg('Byt roller', 10, 's')); [30, 20, 10].forEach(t => ['langsom', 'middel', 'hurtig'].forEach(g => segs.push(seg(`Lige slag: ${g}`, t, 'w', p)))); });
    return { setup: 'Nedadgående stige. Makkeren skifter mellem ben 10 cm over gulv og lavt squat-hold. Byt, når stigen er kørt.', timing: '30-30-30 / 20-20-20 / 10-10-10', view: { t: 'list', items: ['30 langsom / 30 middel / 30 hurtig', '20 langsom / 20 middel / 20 hurtig', '10 langsom / 10 middel / 10 hurtig'] }, segs }; }
  const rows = [['Lige slag', 'Squat hold'], ['Hooks', 'Planke'], ['Dybe slag', 'Ben 10 cm over gulv']];
  for (let k = 1; k <= 2; k++) [A, B].forEach(p => rows.forEach(row => ['langsom', 'middel', 'hurtig'].forEach(g => segs.push(seg(`${row[0]}: ${g}`, 10, 'w', `${p} slår, makker: ${row[1].toLowerCase()}`)))));
  return { setup: '10 langsomme, 10 middel og 10 hurtige sekunder i hver slagtype. Makkeren skifter øvelse ved hvert slagskift. Byt, når alle stigninger er kørt.', timing: '10-10-10 sek. · 2 runder til hver', view: { t: 'table', head: ['Slag', 'Makkeren'], rows }, segs };
} });
add({ id: 'b15', cat: 'bag', needs: ['bag', 'ball'], name: 'Sandsæk med medicinbold', grp: '2 & 2', rand: true, make(r, fit) {
  const all = [['Squats med bold', 'Lige slag'], ['Mavebøjninger med bold', 'Hooks'], ['Lunges med bold', 'Dybe slag'], ['Skiftevis ben over medicinbolden', 'Skyggeboks'], ['Skub bolden ud og ind foran ansigtet i strakt arm', 'Hårde 1-2 slag'], ['Fødderne skiftevis op på bolden og ned igen', 'Frit slag på sandsæk'], ['Squat med bold og løft over hovedet', 'Hooks'], ['Stræk bolden over hovedet og tag den ind og ud', '4-slags kombi']];
  const n = clamp(Math.floor((fit || 5.4) * 60 / 80), 3, 6); const rows = sampleOrdered(r, all, n); const segs = [];
  rows.forEach((row, i) => [A, B].forEach((p, pi) => { segs.push(seg(`${row[1]} / ${row[0]}`, 30, 'w', p + ' på sækken')); if (!(i === n - 1 && pi)) segs.push(seg('Byt', 10, 'r')); }));
  return { setup: '2 & 2. Den ene arbejder med medicinbolden, den anden med handsker på sækken. Byt i pausen.', timing: '30 sek. aktiv / 10 sek. pause', view: { t: 'table', head: ['Med bolden', 'På sækken'], rows }, segs };
} });
add({ id: 'b16', cat: 'bag', needs: ['bag'], fam: 'spurt', name: 'Hurtige slag, hurtige skift', grp: '2 & 2', make() {
  return { setup: '2 & 2 om en sandsæk. Spurt på sækken med hurtige skift, som jeg kalder.', timing: '10 sek. ad gangen · 2 min.', view: { t: 'none' }, segs: Array.from({ length: 12 }, (_, i) => seg('Spurt! Skift ved bip', 10, 'w', i % 2 ? B : A)) };
} });
add({ id: 'b17', cat: 'bag', needs: ['bag', 'stool'], fam: 'skammel', name: 'Skammel + sandsæk, seks runder', grp: '2 & 2', make(r, fit) {
  const rows = [['Dips på skammel', 'Hurtige lige slag på sæk'], ['Step-over på skammel (hurtigt frem/tilbage)', 'Hooks på sandsæk'], ['Løft samlede ben side til side over skamlen', 'Uppercuts på sæk'], ['Små hop op/over skamlen', 'Hårde 1-2 på sæk'], ['Armbøjninger med skammel', 'Hurtigst mulige lige slag'], ['Burpee og hop over skamlen', 'Tunge hooks']];
  const rounds = fit && fit < 10.5 ? 1 : 2; const segs = [];
  for (let k = 1; k <= rounds; k++) rows.forEach(row => [A, B].forEach(p => segs.push(seg(`${row[0]} / ${row[1]}`, 30, 'w', `${p} på skamlen` + (rounds > 1 ? `, runde ${k} af ${rounds}` : '')))));
  return { setup: 'Person A på skamlen, person B på sækken. Alle stationer varer 30 sek., og I bytter efter hver.', timing: `30 sek., byt · ${rounds} ${rounds > 1 ? 'runder' : 'runde'}`, view: { t: 'table', head: ['Person A (skammel)', 'Person B (sæk)'], rows }, segs };
} });
add({ id: 'b19', cat: 'bag', needs: ['bag'], fam: 'pyrb', name: 'Pyramide: slag og øvelse', grp: '2 & 2', rand: true, make(r) {
  const [sl, ov] = choice(r, [[['Lige slag', 'Hooks', 'Dybe slag'], ['Planke', 'Hollow hold', 'Dyb håndstand']], [['Uppercuts', 'Dybe kropsslag', 'Hooks'], ['Sideplanke', 'Boat hold', 'Bear hold']]]); const segs = [];
  [A, B].forEach((p, pi) => { if (pi) segs.push(seg('Byt roller', 10, 's')); [10, 20, 30, 30, 20, 10].forEach((t, i) => { if (i) segs.push(seg('Skift', 5, 's')); segs.push(seg(`${sl[i % 3]} / ${ov[i % 3]}`, t, 'w', p + ' på sækken')); }); });
  return { setup: '2 & 2. Én slår konstante slag, én laver øvelsen. Pyramide i tid med 5 sek. skift imellem.', timing: '10-20-30-30-20-10 sek.', view: { t: 'table', head: ['På sækken', 'Makkeren'], rows: sl.map((x, i) => [x, ov[i]]) }, segs };
} });
add({ id: 'b20', cat: 'bag', needs: ['bag'], fam: 'stig', name: 'Langsom, middel, hurtig på sæk', grp: '2 & 2', make() {
  const items = ['Jab (venstre)', 'Jab (højre)', 'Lige slag (1-2)', 'Hooks', 'Uppercuts', 'Konstante lige slag']; const segs = [];
  items.forEach(x => [A, B].forEach(p => ['langsom', 'middel', 'hurtig'].forEach(g => segs.push(seg(`${x}: ${g}`, 10, 'w', p)))));
  return { setup: 'Én holder sækken, én slår. 10 sek. langsomt, 10 sek. middel og 10 sek. hurtigt, og så bytter man.', timing: '10-10-10 sek. til hver', view: { t: 'list', items }, segs };
} });
add({ id: 'b21', cat: 'bag', needs: ['bag'], fam: 'statisk', name: 'Slag + statisk 30 sek.', grp: '2 & 2', make() {
  const rows = [['Lige slag', 'Wall sit'], ['Hooks', 'Vinkelstillinger'], ['Lige slag og hooks', 'Side squats'], ['Dybe slag og hooks', 'Ben 10 cm over gulv']]; const segs = [];
  rows.forEach(row => [A, B].forEach(p => segs.push(seg(`${row[0]} / ${row[1]}`, 30, 'w', p + ' på sækken'))));
  return { setup: '2 & 2. Én slår på sækken, én holder øvelsen. Byt hvert 30. sek.', timing: '30 sek. til hver', view: { t: 'table', head: ['På sækken', 'Makkeren'], rows }, segs };
} });
add({ id: 'b22', cat: 'bag', needs: ['bag'], fam: 'spurt', name: 'Én ligger, én spurter', grp: '2 & 2', make() {
  const segs = Array.from({ length: 12 }, (_, i) => seg('Spurt på sæk / Ben 10 cm over gulv', 10, 'w', i % 2 ? B : A));
  return { setup: 'Den ene ligger nede på gulvet med benene 10 cm over gulvet, den anden spurter på sækken. Hurtige skift, når jeg kalder.', timing: '10 sek. ad gangen · 2 min.', view: ttOf(segs), segs };
} });
add({ id: 'b23', cat: 'bag', needs: ['bag'], name: 'Faint ×2', grp: '2 & 2', make() {
  return { setup: 'Sæt Linkin Parks "Faint" på to gange. Skift mellem langsom spurt i versene og fuld power i omkvædet. Makkeren skifter mellem planke og sakse ben. Byt mellem de to afspilninger.', timing: '2 × sangen', view: { t: 'none' }, segs: [seg('Spurt i versene, fuld power i omkvædet', 162, 'w', A + ' på sækken'), seg('Byt, og start sangen igen', 20, 's'), seg('Spurt i versene, fuld power i omkvædet', 162, 'w', B + ' på sækken')] };
} });
add({ id: 'b24', cat: 'bag', needs: ['bag'], fam: 'tre', name: 'Stafet-sæk', grp: '3 & 3', make() {
  return { setup: '3 sammen om én sandsæk. Person 1 giver fuld tæv på sækken, person 2 holder sækken, og person 3 løber 1 runde i salen og laver 5 jump squats i hjørnet længst væk. Når løberen er tilbage, roterer alle én plads. Anden omgang: kun hooks på sækken og 5 half burpees i hjørnet.', timing: '4 min. / 1 min. pause / 4 min.', view: { t: 'none' }, segs: [seg('Fuld tæv, hold sæk, løb + 5 jump squats', 240), seg('Pause', 60, 'r'), seg('Kun hooks, hold sæk, løb + 5 half burpees', 240)] };
} });
add({ id: 'b25', cat: 'bag', needs: ['bag'], fam: 'tre', name: 'Én slår, to laver gruppeøvelse', grp: '3 & 3', rand: true, make(r) {
  const items = choice(r, [['Ned på ryggen og benene ud til siderne', 'Rygbøjninger', 'Håndstand over for hinanden'], ['Lunges', 'Dips', 'Mavebøjninger']]); const segs = [];
  items.forEach(x => { for (let i = 1; i <= 3; i++) segs.push(seg('Slag på sæk / ' + x, 20, 'w', `Rotation ${i} af 3`)); }); const s2 = segs.map(s => ({ ...s }));
  return { setup: '3 & 3. Én slår på sækken, og de to andre laver øvelsen sammen. 20 sek. og rotér. Hele listen køres to gange.', timing: '20 sek. aktiv × 2', view: ttOf([...segs, ...s2]), segs: [...segs, ...s2] };
} });
add({ id: 'b26', cat: 'bag', needs: ['bag'], name: 'Én smadrer, én laver øvelse', grp: '2 & 2', make() {
  const items = ['Vinkelstillinger', 'Spraldemand', 'Armbøjninger']; const segs = [];
  for (let k = 1; k <= 2; k++) items.forEach(x => [A, B].forEach(p => segs.push(seg('Smadr sækken / ' + x, 20, 'w', p + ' på sækken'))));
  return { setup: '2 & 2. Én smadrer sandsækken i 20 sek., mens makkeren laver øvelsen. Byt ved bip.', timing: '20 sek. · 2 runder', view: ttOf(segs), segs };
} });
add({ id: 'b29', cat: 'bag', needs: ['bag'], name: '1 minut konstant, 1 minut pause', grp: '2 & 2', make() {
  const segs = []; [A, B, A, B].forEach(p => ['Lige slag', 'Hooks', 'Dybe slag', 'Lige slag'].forEach(x => segs.push(seg(x, 15, 'w', p))));
  return { setup: 'Konstante slag i 1 minut: lige slag, hooks, dybe slag og lige slag i 15 sek. hver. Makkeren holder pause imens.', timing: '15-15-15-15 sek. · 2× til hver', view: { t: 'none' }, segs };
} });
add({ id: 'b30', cat: 'bag', needs: ['bag'], fam: 'ovslag', name: '10× øvelsen jeg kalder', grp: '2 & 2', make() {
  const items = ['Squats', 'Vinkelstillinger', 'Rygbøjninger', 'Høje knæ'], segs = items.map(x => seg('Konstante slag / ' + x, 60, 'w', '10 gentagelser, så byt'));
  return { setup: '2 & 2. Den ene slår konstant på sækken. Makkeren laver 10 af den øvelse, jeg kalder, og så bytter de.', timing: '4 × 1 min.', view: ttOf(segs), segs };
} });
add({ id: 'b31', cat: 'bag', needs: ['bag'], fam: 'ovslag', name: 'Slag og øvelse på sæk 25/5', grp: '2 & 2', make() {
  const rows = [['Lige slag', 'Squats'], ['Hooks', 'Jump squats'], ['Lige slag', 'Halv burpee'], ['Hooks', 'Armbøjninger']]; const segs = [];
  rows.forEach((row, i) => [A, B].forEach((p, pi) => { segs.push(seg(`${row[0]} / ${row[1]}`, 25, 'w', p + ' på sækken')); if (!(i === 3 && pi)) segs.push(seg('Skift', 5, 's')); }));
  return { setup: '2 & 2. Én slår, én laver øvelsen. 25 sek. aktiv og 5 sek. til at bytte.', timing: '25 sek. aktiv / 5 sek. skift', view: { t: 'table', head: ['På sækken', 'Makkeren'], rows }, segs };
} });
add({ id: 'b32', cat: 'bag', needs: ['bag'], name: 'Skyggeboks, flade fødder og spurt', grp: '2 & 2', make() {
  const segs = [seg('10 armbøjninger + 10 squats / Skyggeboksning', 90, 'w', 'Byt efter hver omgang')];
  for (let i = 0; i < 6; i++) segs.push(seg('Konstante lige slag med flade fødder', 20, 'w', i % 2 ? B : A));
  segs.push(seg('Spurt, men slå kun hvert 10. sek.', 120, 'w', 'Begge'));
  return { setup: 'Tre korte dele på sækken, 2 & 2.', timing: '1½ min. + 3 × 20 sek. til hver + 2 min.', view: ttOf(segs), segs };
} });

/* ---------------------------------------------------------------- MAVE */
add({ id: 'a01', cat: 'abs', name: 'Kort startup + store sæt', grp: 'Alle', make() {
  const st = ['Ab crunch (ben i 90 grader, hænder på panden)', 'Hollow hold', 'Russian twists']; const big = ['Sakse med ben', 'Hollow rock', 'Strakte ben på kryds, op og rør tæer', 'Rør skiftevis venstre/højre hæl og løft ryggen lidt (let)', 'Mavebøjninger med strakte ben', 'Reverse crunch (ben over hovedet og ud i stræk)', 'Pres hænderne mod knæene i 90 grader'];
  return { setup: 'Kort startup uden pause, derefter de store sæt med 10 sek. pause imellem.', timing: '3 × 25 sek. + 7 × 35 sek. / 10 sek. pause', view: { t: 'groups', groups: [{ h: 'Startup, 25 sek. hver', items: st }, { h: 'Store sæt, 35 sek. hver', items: big }] }, segs: [...ivSegs(st, 25, 0), seg('Pause', 10, 'r'), ...ivSegs(big, 35, 10)] };
} });
IV({ id: 'a02', cat: 'abs', name: 'Mave 50/10', grp: 'Alle', work: 50, rest: 10, fit: [5, 10, 10], ordered: true, setup: 'Lange intervaller. Hold tempoet nede og spændingen oppe.', pool: ['Sakse med strakte ben', 'Fladt på ryggen: spred/saml benene og løft knæene op til brystet', 'Samlede ben op/ned (fra ligeud til op mod loftet)', 'Kryds benene langsomt i strakt position', 'Arme bag hovedet og knæ til modsatte albue', 'Butterfly med fødderne mod hinanden, knæ mod begge albuer', 'Begge ben i 90 grader, stræk skiftevis et ben ud', 'Rør siden af fødderne', 'Langsomme mountain climbers', 'Lig på ryggen og pres hænderne på lårene'] });
IV({ id: 'a03', cat: 'abs', name: 'Mave 25/17', grp: 'Alle', work: 25, rest: 17, fit: [6, 11, 11], ordered: true, setup: 'Korte intervaller med god pause. Fuld kontrol i hver gentagelse.', pool: ['V-crunch (hænderne i gulvet)', 'Ben 10 cm over gulv, hurtigt op/ned', 'Cykel LANGSOMT (ben 10 cm over gulv, arme bag hovedet, knæ mod modsatte albue)', 'Heels to the heaven', 'Russian twists', 'Mavevip', 'Alm. mavebøjninger med armene på kryds', 'Klap under benene', 'Strakte ben i cirkel den ene vej', 'Strakte ben i cirkel den modsatte vej', 'Planke'] });
add({ id: 'a04', cat: 'abs', name: 'Mave 30 + 50/15', grp: 'Alle', make() {
  const st = ['Ab crunch (ben i 90 grader i luften, op og rør benene)', 'Hollow hold (strakte ben og armene over hovedet)', 'Russian twists med rør gulv']; const big = ['Sakse ben', 'Hollow rock', 'Strakte ben og rør tæer', 'Rør siden af fødderne med bøjede knæ', 'Ab crunch: fladt på ryggen og løft brystet', 'Reverse crunch: ben op i vejret og stræk lige ud', 'Bicycle langsomt'];
  return { setup: 'Tre korte startere, derefter syv lange sæt.', timing: '3 × 30 sek. + 7 × 50 sek. / 15 sek. pause', view: { t: 'groups', groups: [{ h: 'Startup, 30 sek. hver', items: st }, { h: '50 sek. aktiv / 15 sek. pause', items: big }] }, segs: [...ivSegs(st, 30, 0), seg('Pause', 15, 'r'), ...ivSegs(big, 50, 15)] };
} });
add({ id: 'a05', cat: 'abs', name: 'Mave-tabata', grp: 'Alle', rand: true, make(r, fit) {
  const items = ['Håndstand med skuldertaps', choice(r, ['Søstjerne', 'Butterfly']), '1-bens vinkelstilling', 'Langsom cykel, ét ben ad gangen', 'Stræk benet op og rør modsatte skinneben', 'In-outs med rotation', 'Læn tilbage skiftevis', 'Hænder mod lår og pres'];
  const rounds = fit && fit >= 8 ? 2 : 1;
  return { setup: 'Tabata på måtten.', timing: tim(20, 10, rounds), view: { t: 'list', items }, segs: ivSegs(items, 20, 10, rounds) };
} });
IV({ id: 'a06', cat: 'abs', name: 'Mave 45/15', grp: 'Alle', work: 45, rest: 15, fit: [5, 13, 13], ordered: true, setup: 'Det lange maveprogram.', pool: ['Sakse ben (kryds)', 'Ben op i luften og sakse ned', 'Bøjede knæ i luften', 'V-crunch med hænderne i gulvet', 'Sakse ben', 'Fod op på knæ og modsatte albue til knæ (skift side halvvejs)', 'Op på den ene albue og rotation (skift side halvvejs)', 'Samlede strakte ben rundt i cirkel', 'Cykel med albue til knæ', 'Langsomt højt strakt knæ op', 'Bøjede knæ, op og rør tæer', 'Mavebøjninger', 'V-hold'] });
IV({ id: 'a07', cat: 'abs', name: 'Maveprogram 15', grp: 'Alle', work: 30, rest: 10, fit: [6, 15, 15], ordered: true, setup: 'Kald tiden højt de sidste 5 sek. af hver øvelse. Det holder tempoet oppe til sidst.', pool: ['Små sakse', 'Hip raise (ben lodret, løft røven)', 'Bøjede knæ, løft benene op', 'In/outs', 'Sprede/samle ben', 'Fod på knæ, albue til modsat knæ (venstre)', 'Fod på knæ, albue til modsat knæ (højre)', 'Sideplanke (venstre)', 'Sideplanke (højre)', 'Cirkler med strakte ben', 'Cykling', 'Langsomt knæ ind til brystet', 'Toe touch', 'Almindelige mavebøjninger', 'V-hold'] });
IV({ id: 'a08', cat: 'abs', name: 'Maveprogram 15 (nyt)', grp: 'Alle', work: 30, rest: 10, fit: [6, 15, 15], ordered: true, setup: 'Kald tiden højt de sidste 5 sek. af hver øvelse.', pool: ['Små sakse med ben', 'Reverse crunch med hold i toppen', 'Heel taps (rør skiftevis venstre/højre hæl)', 'In/outs med rotation', 'Dead bug langsomt', 'Sideplanke + hofteløft (venstre)', 'Sideplanke + hofteløft (højre)', 'Hollow rock', 'Cykling langsomt', 'Vinduesviskere (ben lodret, bøjede knæ, fald fra side til side)', 'Butterfly sit-ups', 'Toe touch (op og rør tæer)', 'Planke, skiftevis knæ til albue', 'Russian twists med rør gulv', 'V-hold (små slag i luften de sidste 10 sek.)'] });
IV({ id: 'a09', cat: 'abs', name: 'Mave-finisher 25/15', grp: 'Alle', work: 25, rest: 15, setup: 'Kort afslutning på måtten.', items: ['V-crunch (hænderne i gulvet)', 'Bicycle langsomt (ben 10 cm over gulv hele tiden)', 'Heels to heaven', 'Russian twists', 'Hollow rock', 'Klap under benene (strakte)', 'Planke'] });
IV({ id: 'a10', cat: 'abs', name: 'Mave: rul og V-hold', grp: 'Alle', work: 30, rest: 10, fit: [6, 11, 11], ordered: true, setup: 'Kontrollerede bevægelser. Ryggen flad i gulvet, hvor det er muligt.', pool: ['Sakse med modsatte arm mod ben', 'Flad ryg til robåd', 'Supermand/banan', 'Oblique V-ups med rul', 'Roll V-hold (rul tilbage med knæene ind til kroppen, rul op og frys i V-position)', 'Side til side med strakte ben', 'Lodret op med samlede ben, ned med spredte ben', 'Sid op med strakt ryg, kryds armene og rotér tilbage', 'Scissor + clap', 'Dead bugs', 'Cykel knæ mod albue, frys hver 3. gang'] });
IV({ id: 'a11', cat: 'abs', name: 'Mave 45/15 (kort)', grp: 'Alle', work: 45, rest: 15, fit: [5, 8, 8], ordered: true, setup: 'Otte øvelser på måtten.', pool: ['Bencirkler med armene i gulvet', 'Butterfly sit-ups', 'Ben mod loftet og ned i strakt', 'Sidelæns cykel', 'Mountain climb, dip-dip', '1-bens V-up', 'Sidelæns situp', 'Mountain climbers'] });
IV({ id: 'a12', cat: 'abs', name: 'Mave 45/15 (klassisk)', grp: 'Alle', work: 45, rest: 15, fit: [5, 10, 10], ordered: true, setup: 'Ti klassikere.', pool: ['Alm. mavebøjninger', 'Mavebøjning med løftede knæ', 'Cykle i kontrolleret tempo', 'Sakse', 'Mavevip', 'Vinkelstillinger', 'Tornado', 'Side til side med strakte ben', 'Rotér den ene vej', 'Rotér den anden vej'] });
IV({ id: 'a13', cat: 'abs', name: 'Mave 25/10', grp: 'Alle', work: 25, rest: 10, setup: 'Ni øvelser, kort pause.', items: ['Dead bug med stræk (modsat arm/ben helt ud)', 'V-ups (rør tæerne i toppen)', 'Sideplanke + hofteløft, venstre', 'Sideplanke + hofteløft, højre', 'Sakse med ben + arme bag hovedet', 'Reverse crunch med hold i toppen', 'Russian twists, langsomme og kontrollerede', 'Planke med skiftevis arm-reach', '10 cm over gulv, hold til tiden er gået'] });
IV({ id: 'a14', cat: 'abs', name: 'Mave-mix fra hele banken', grp: 'Alle', work: 30, rest: 10, fit: [5, 15, 10], setup: 'Tilfældigt udvalg fra alle dine maveøvelser. Tryk "Bland" for et nyt udvalg.', pool: ['Sakse med strakte ben', 'Spred/saml benene fladt på ryggen', 'Samlede ben op/ned', 'Kryds benene langsomt i strakt position', 'Arme bag hovedet, knæ til modsatte albue', 'Butterfly sit-ups', 'Ben i 90 grader, stræk skiftevis et ben ud', 'Hæl-taps', 'Langsomme mountain climbers', 'Pres hænderne mod lårene', 'Ab crunch (ben i 90 grader)', 'Hollow hold', 'Russian twists', 'Hollow rock', 'Strakte ben på kryds, op og rør tæer', 'Mavebøjninger med strakte ben', 'Reverse crunch', 'V-crunch (hænderne i gulvet)', 'Ben 10 cm over gulv, hurtigt op/ned', 'Cykel langsomt', 'Heels to the heaven', 'Mavevip', 'Alm. mavebøjninger med armene på kryds', 'Klap under benene', 'Strakte ben i cirkel (skift retning halvvejs)', 'Planke', 'Små sakse', 'Hip raise (ben lodret, løft røven)', 'In/outs med ben', 'Sideplanke (skift side halvvejs)', 'Toe touch', 'V-hold', 'Dead bug langsomt', 'Vinduesviskere', 'Planke, skiftevis knæ til albue', 'Flutter kicks', 'V-ups', 'Søstjerne', 'Supermand/banan', 'Scissor + clap', 'Tornado', '1-bens vinkelstilling', 'In-outs med rotation'] });

/* ---------------------------------------------------------------- ØVELSESBANKEN */
const BK = (typeof BANK !== 'undefined') ? BANK : [];
const bk = (f) => BK.filter(x => x[6] && f(x)).map(x => x[0]);
const eqi = (n) => BANK_EQ.indexOf(n), mui = (n) => BANK_MU.indexOf(n), cai = (n) => BANK_CAT.indexOf(n);
if (BK.length) {
  IV({ id: 'k01', cat: 'mid', sub: 'legs', bank: true, name: 'Øvelsesbanken: kropsvægt 30/10', grp: 'Alle', work: 30, rest: 10, fit: [6, 12, 8], setup: 'Tilfældigt udvalg af kropsvægtsøvelser fra øvelsesbanken. Tryk "Bland" for et nyt udvalg.', pool: bk(x => x[1] === eqi('Kropsvægt') && x[3] !== cai('Udstræk') && x[2] !== mui('Mave') && x[2] !== mui('Nakke') && x[4] < 2 && !/isometric|manual|wall|drill|stretch/i.test(x[0])) });
  IV({ id: 'k02', cat: 'mid', sub: 'dumb', needs: ['dumb'], bank: true, name: 'Øvelsesbanken: håndvægte 40/15', grp: 'Alle', work: 40, rest: 15, fit: [5, 10, 7], setup: 'Tilfældigt udvalg af håndvægtsøvelser fra øvelsesbanken. Tryk "Bland" for et nyt udvalg.', pool: bk(x => x[1] === eqi('Håndvægte') && x[4] < 2) });
  IV({ id: 'k03', cat: 'abs', bank: true, name: 'Øvelsesbanken: mave 30/10', grp: 'Alle', work: 30, rest: 10, fit: [5, 14, 9], setup: 'Tilfældigt udvalg af maveøvelser fra øvelsesbanken. Tryk "Bland" for et nyt udvalg.', pool: bk(x => x[2] === mui('Mave') && x[1] === eqi('Kropsvægt')) });
  IV({ id: 'k04', cat: 'mid', sub: 'ball', needs: ['ball'], bank: true, name: 'Øvelsesbanken: medicinbold 30/15', grp: 'Alle', work: 30, rest: 15, fit: [5, 10, 7], setup: 'Tilfældigt udvalg af medicinboldøvelser fra øvelsesbanken.', pool: bk(x => x[1] === eqi('Medicinbold')) });
  IV({ id: 'k05', cat: 'mid', sub: 'legs', bank: true, name: 'Øvelsesbanken: spring og eksplosivitet 20/10', grp: 'Alle', work: 20, rest: 10, rounds: 2, fit: [5, 9, 7], setup: 'Plyometriske øvelser uden udstyr fra øvelsesbanken.', pool: bk(x => x[3] === cai('Spring') && x[1] === eqi('Kropsvægt')) });
  IV({ id: 'k06', cat: 'abs', bank: true, name: 'Øvelsesbanken: udstræk 30 sek.', grp: 'Alle', work: 30, rest: 5, fit: [6, 14, 10], setup: 'Rolig afslutning. Hold hvert stræk i 30 sek. og skift side halvvejs, hvor det giver mening.', pool: bk(x => x[3] === cai('Udstræk') && x[1] === eqi('Kropsvægt') && x[4] === 0) });
}

/* ---------------------------------------------------------------- EGNE OG TILPASSEDE BLOKKE */
let BYID = {}, CUSTOM = [], PREF = {};
const num = (v, lo, hi, d) => { v = Math.round(+v); return isFinite(v) ? clamp(v, lo, hi) : d; };
const SUBOF = (needs) => needs.includes('dumb') ? 'dumb' : needs.includes('bar') ? 'bar' : needs.includes('ball') ? 'ball' : needs.includes('slide') ? 'slide' : needs.includes('trx') ? 'trx' : 'legs';
/* ---------------------------------------------------------------- ØVELSER: KROPSDEL OG TYPE */
/* Hver øvelse får en kropsdel og en type ud fra ord i navnet. Det er en tommelfingerregel, ikke en facitliste. */
const DELE = [['ben', 'Ben'], ['arme', 'Arme og skuldre'], ['ryg', 'Bryst og ryg'], ['mave', 'Mave'], ['krop', 'Hele kroppen']];
const TYPER = [['cardio', 'Cardio'], ['løb', 'Løb'], ['styrke', 'Styrke'], ['spring', 'Spring'], ['statisk', 'Statisk hold'], ['stræk', 'Udstræk'], ['slag', 'Slag']];
const DELN = Object.fromEntries(DELE), TYPN = Object.fromEntries(TYPER);
/* Makkerformat for en øvelse: 0 alene, 2 = 2 & 2 (én makker), 3 = 3 & 3 (to makkere, fx power bar holdt af to). Feltet mak i OVNOTER/OVELSER. */
const FMT = [['0', 'Alene'], ['2', '2 & 2'], ['3', '3 & 3']], FMTN = Object.fromEntries(FMT), fmtOf = (e) => String((e && e.mak) || 0);
const DEL_KW = [
  ['krop', /burpee|bjørn|bear|mountain|climber|walk-?out|spraldemand|jumping jack|plank jack|kombi|thruster|woodchop|frø|frog|sjip|jog|løb|spurt|sprint|høje knæ|hælspark|shuffle|hurtige fødder|slalom|suicide/i],
  ['mave', /mave|crunch|sit-?up|situp|hollow|v-up|v-hold|v-crunch|russian|twist|sakse|toe touch|dead ?bug|cykel|cykling|bicycle|10 cm over|knee tuck|knæ til albue|flutter|heel tap|in-?out|ind\/ud|in-og-ud|reverse crunch|planke|plank|butterfly|ben op|ben i vejret|ben mod loftet|ab crunch|rul|toe|heels to/i],
  ['ben', /squat|lunge|spring|hop|skater|syrestol|wall ?sit|calf|tåhæv|deadlift|hamstring|glute|baller|hofte|step|knæbøj|benprogram|bentræning/i],
  ['arme', /armbøjning|push|pres|curl|skulder|tricep|dips|rotation|lateral|raise|håndstand|overhead|arme|slag|hook|uppercut|boks|jab|cross/i],
  ['ryg', /row|ryg|superman|fly|bryst|pull|roning/i],
];
const TYP_KW = [
  /* Løb: øvelser, man laver i løb rundt i salen (kaldene i opvarmningen). Står før slag, så "Jog + 2 skyggeslag" er løb. */
  ['løb', /\bjog\b|\bløb\b(?! på stedet)|høje knæ|hælspark|shuffle|karioka|spidsløb|slalom|trippeskridt|små skridt|boksefødder|pendulløb|suicide|spurt frem|spurt til/i],
  ['slag', /\bslag\b|hooks?\b|uppercut|\bjab|\bcross\b|1-2|smadr|kombination|skyggeboks|på sæk|sækken/i],
  ['stræk', /^(ud)?stræk|stretch/i],
  ['statisk', /\bhold\b|hold i|syrestol|wall ?sit|isometr|planke(?! ?walk)|plank(?! ?jack)(?!e ?walk)|v-hold|vinkelstilling|10 cm over gulv, hold/i],
  ['spring', /jump|hop|spring|frø|frog|pop squat|tuck jump|skater|box|eksplosiv/i],
  ['cardio', /jog|løb|spurt|sprint|høje knæ|hælspark|shuffle|spraldemand|jack|mountain|climber|burpee|hurtige fødder|sjip|slalom|cardio|max tempo|suicide|lynhurtig/i],
];
const EQ_KW = [['trx', /\btrx\b/i], ['kb', /kettlebell/i], ['dumb', /håndvægt|med vægt|vægte|goblet|curl/i], ['ball', /medicinbold|bold/i], ['bar', /power bar|stang/i], ['slide', /slider/i], ['rope', /sjip/i], ['bag', /sandsæk|på sæk/i]];
function classify(n, kat) {
  const del = (DEL_KW.find(x => x[1].test(n)) || ['krop'])[0], typ = (TYP_KW.find(x => x[1].test(n)) || ['styrke'])[0];
  const none = /ingen vægt|uden vægt/i.test(n), byKat = { dumb: 'dumb', ball: 'ball', bar: 'bar', slide: 'slide', trx: 'trx' }[kat];
  const eq = none ? '' : byKat || (EQ_KW.find(x => x[1].test(n)) || [''])[0];
  return { del, typ, eq };
}
/* Øvelsesbiblioteket: én post pr. øvelse. Noternes øvelser ligger kuraterede i OVNOTER (ovelse-noter.js), bøgernes i OVELSER (nye.js).
   OVALIAS peger andre skrivemåder i rutinerne ("Russian twists (3/8)", "Crunches") på den rigtige post. Bygges første gang, der er brug for det. */
let OEV_ = null;
const OVCANON = (n) => { const k = String(n).trim().toLowerCase(), A = typeof OVALIAS !== 'undefined' ? OVALIAS : {}; if (A[k]) return A[k].toLowerCase();
  const t = k.replace(/\s*\((\d+\/\d+|\d+ × \d+ sek\.[^)]*)\)\s*$/, '').trim(); return A[t] ? A[t].toLowerCase() : t; };
function OEV() {
  if (OEV_) return OEV_; OEV_ = []; const seen = new Map();
  const put = (o) => { const k = o.n.toLowerCase(); if (seen.has(k)) Object.assign(seen.get(k), o); else { seen.set(k, o); OEV_.push(o); } };
  const row = ([n, del, typ, eq, niv, desc, kats, mak]) => put({ n, del, typ, eq: eq || '', niv: niv || 1, desc: desc || '', kats: kats ? kats.split(' ') : [], mak: mak === 3 ? 3 : mak ? 2 : 0 });
  if (typeof OVNOTER !== 'undefined') OVNOTER.forEach(row);
  if (typeof OVELSER !== 'undefined') OVELSER.forEach(row);
  /* Korte "Sådan gør du"-tekster til øvelser uden beskrivelse (ovelse-tekst.js). */
  if (typeof OVTEKST !== 'undefined') OEV_.forEach(e => { if (!e.desc) { const t = OVTEKST[e.n.toLowerCase()]; if (t) e.desc = t; } });
  /* Egne øvelser og rettelser fra Mathias vinder over alt andet. */
  Object.entries(OVX).forEach(([k, o]) => { const ex = seen.get(k); if (ex) Object.assign(ex, o, { ret: true }); else if (o.n) OEV_.push({ del: 'krop', typ: 'styrke', eq: '', kats: [], ...o, egen: true }); });
  return OEV_;
}
let OVX = {};
const setOvx = (x) => { OVX = x || {}; OEV_ = null; };
/* En tilfældig plads i en blok skrives "?kropsdel|type" i listen. Tom kropsdel eller type betyder "hvad som helst". */
const isSlot = (x) => typeof x === 'string' && x[0] === '?';
const slotOf = (x) => { const [del, typ, fmt] = x.slice(1).split('|'); return { del: del || '', typ: typ || '', fmt: fmt || '' }; };
const slotName = (x) => { const o = slotOf(x); return 'Tilfældig: ' + [o.del ? DELN[o.del] : 'hele kroppen', o.typ ? TYPN[o.typ].toLowerCase() : '', o.fmt ? FMTN[o.fmt].toLowerCase() : ''].filter(Boolean).join(', '); };
function fillSlots(items, r, eqs) {
  const used = new Set(items.filter(x => !isSlot(x)).map(x => x.toLowerCase()));
  return items.map(x => { if (!isSlot(x)) return x; const o = slotOf(x), ok = (e) => eqs.has(e.eq) && (!o.del || e.del === o.del) && (!o.fmt || fmtOf(e) === o.fmt);
    let pool = OEV().filter(e => ok(e) && (!o.typ || e.typ === o.typ) && !used.has(e.n.toLowerCase()));
    if (!pool.length) pool = OEV().filter(e => ok(e) && !used.has(e.n.toLowerCase()));
    if (!pool.length) return slotName(x);
    const e = choice(r, pool); used.add(e.n.toLowerCase()); return e.n; });
}
/* Gør en gemt blok (ren JSON) til en rutine, generatoren kan bruge. */
function compile(c, orig) {
  if (c.kat && KBY[c.kat]) c = { ...c, cat: KBY[c.kat].cat };
  const needs = [...new Set([...(c.needs || []), ...(c.cat === 'plet' ? ['plet'] : c.cat === 'bag' ? ['bag'] : [])])];
  const m = { id: c.id, cat: c.cat, name: c.name || 'Blok uden navn', grp: c.grp || 'Alle', needs, src: c, temp: !!c.temp, custom: !orig, over: !!orig };
  if (orig) { ['role', 'fam', 'wt', 'sub', 'bank'].forEach(k => { if (orig[k] !== undefined) m[k] = orig[k]; }); if (c.cat !== orig.cat) { delete m.role; delete m.wt; delete m.fam; } }
  if (m.cat === 'mid' && !(orig && orig.cat === 'mid')) m.sub = SUBOF(needs);
  if (m.cat === 'mid' && c.kat && KBY[c.kat] && KBY[c.kat].subs) m.sub = KBY[c.kat].subs[0];
  if (c.u) m.u = c.u;
  if (c.kind === 'pair') {
    const rows = (c.rows || []).filter(r => (r[0] || r[1])).map(r => [r[0] || 'Slag', r[1] || 'Øvelse']); if (!rows.length) rows.push(['Lige slag', 'Squats']);
    const sa = num(c.secs && c.secs[0], 1, 3600, 20), sb = num(c.secs && c.secs[1], 0, 3600, 20), head = c.head && c.head.length === 2 ? c.head : ['Slag', 'Øvelse'];
    m.make = () => { const segs = []; (c.swap ? [A, B] : ['']).forEach((p, pi) => { if (pi) segs.push(seg('Byt roller', 15, 's')); rows.forEach(r => { segs.push(seg(sb ? r[0] : `${r[0]}, så ${r[1].toLowerCase()}`, sa, 'w', p)); if (sb) segs.push(seg(r[1], sb, 'w', p)); }); });
      return { setup: c.setup || '', timing: sb ? `${sa} sek. slag / ${sb} sek. øvelse` : `${sa} sek. pr. række`, view: { t: 'table', head, rows }, segs }; };
  } else if (c.kind === 'seq') {
    const steps = (c.steps || []).filter(x => x.l).map(x => ({ l: x.l, s: num(x.s, 1, 7200, 30), k: 'wrs'.includes(x.k) && x.k ? x.k : 'w' })); if (!steps.length) steps.push({ l: 'Arbejde', s: 60, k: 'w' });
    const rounds = num(c.rounds, 1, 20, 1), tot = steps.reduce((a, x) => a + x.s, 0);
    m.make = () => { const segs = []; for (let k = 1; k <= rounds; k++) steps.forEach(x => segs.push(seg(x.l, x.s, x.k, rounds > 1 ? `Runde ${k} af ${rounds}` : '')));
      return { setup: c.setup || '', timing: `${steps.length} trin · ${mmss(tot)}` + (rounds > 1 ? ` · ${rounds} runder` : ''), view: { t: 'tt', rows: (() => { let t = 0; return steps.map(x => { const r = [`${clock(t)} – ${clock(t + x.s)}` + (x.k === 'r' ? ' pause' : x.k === 's' ? ' skift' : ''), x.l, x.k]; t += x.s; return r; }); })() }, segs }; };
  } else {
    const all = (c.items || []).map(x => String(x).trim()).filter(Boolean); if (!all.length) all.push('Øvelse');
    const work = num(c.work, 1, 3600, 30), rest = num(c.rest, 0, 3600, 10), rounds = num(c.rounds, 1, 20, 1), pick = num(c.pick, 0, all.length, 0);
    const pickN = pick > 0 && pick < all.length, slots = all.some(isSlot), eqs = new Set(['', ...needs]);
    m.rand = pickN || slots;
    m.make = (r) => { let items = pickN ? sampleOrdered(r, all, pick) : all; if (slots) items = fillSlots(items, r, eqs); return { setup: c.setup || '', timing: tim(work, rest, rounds), view: { t: 'list', items }, segs: ivSegs(items, work, rest, rounds) }; };
  }
  if (m.cat === 'warm' && !m.wt) m.wt = m.make(mulberry(5)).segs.reduce((a, x) => a + x.s, 0) >= 300 ? 'sted' : 'extra';
  return m;
}
/* Læs en rutine ud som redigerbar JSON. Med fromInst bruges præcis de øvelser, der står i programmet. */
function toDef(m, inst, fromInst) {
  if (m.src && (!(fromInst && m.rand) || (m.src.items || []).some(isSlot))) { const d = JSON.parse(JSON.stringify(m.src)); delete d.temp; return d; }
  const base = { name: m.name, cat: m.cat, kat: katOf(m), u: subOf(m), grp: m.grp, needs: (m.needs || []).filter(n => n !== m.cat), setup: inst.setup || '', w: WEIGHT[m.id] || 1 };
  const d = m.def || (m.src && m.src.kind !== 'pair' && m.src.kind !== 'seq' ? { kind: 'iv', work: m.src.work, rest: m.src.rest, rounds: m.src.rounds, all: m.src.items, pick: m.src.pick } : null);
  const ws = inst.segs.filter(x => x.k === 'w'), rs = inst.segs.filter(x => x.k === 'r'), it = inst.view.t === 'list' ? inst.view.items : null;
  const uniform = it && ws.length && ws.length % it.length === 0 && ws.every(x => x.s === ws[0].s) && rs.every(x => x.s === rs[0].s) && !inst.segs.some(x => x.k === 's') && it.every((x, i) => ws[i].l === nm(x));
  if (d && d.kind === 'iv' && uniform) return { ...base, kind: 'iv', work: ws[0].s, rest: rs.length ? rs[0].s : 0, rounds: ws.length / it.length, items: fromInst ? it.slice() : d.all.slice(), pick: fromInst ? 0 : (d.pick >= d.all.length ? 0 : d.pick) };
  if (d && d.kind === 'pair' && inst.view.t === 'table') return { ...base, kind: 'pair', head: d.head.slice(), rows: inst.view.rows.map(r => r.slice(0, 2)), secs: d.secs.slice(), swap: d.swap };
  if (uniform) return { ...base, kind: 'iv', work: ws[0].s, rest: rs.length ? rs[0].s : 0, rounds: ws.length / it.length, items: it.slice(), pick: 0 };
  const tt = inst.view.t === 'tt'; /* i en tidsplan står øvelsen alene i hver række; undertekster som "Sjip" og "Gulv" er kun en markering */
  return { ...base, kind: 'seq', rounds: 1, steps: inst.segs.map(x => ({ l: !tt && x.d && !/^Runde|^Sæt|^Tur|^Rotation/.test(x.d) ? `${x.l} (${x.d})` : x.l, s: x.s, k: x.k })) };
}
/* Rutiner fra bøger og andre kilder ligger som data (NYE i nye.js) og bliver til rutiner her. */
function addDef(c) { const m = compile(c); m.custom = false; m.src = null; m.def = c.kind === 'iv' ? { kind: 'iv', work: c.work, rest: c.rest, rounds: c.rounds || 1, all: c.items, pick: c.pick || 0 } : null; m.kilde = c.kilde || ''; ['wt', 'fam', 'role', 'sub'].forEach(k => { if (c[k]) m[k] = c[k]; }); LIB.push(m); }
if (typeof NYE !== 'undefined') NYE.forEach(addDef);
const BUILTIN = LIB.slice(); const BUILTIN_IDS = new Set(BUILTIN.map(m => m.id));
const isOff = (m) => m.temp || (PREF[m.id] !== undefined ? !PREF[m.id] : !!m.bank);
function setCustom(list, pref) {
  CUSTOM = list || []; PREF = pref || {}; const over = new Map(CUSTOM.map(c => [c.id, c])); LIB.length = 0;
  BUILTIN.forEach(m => LIB.push(over.has(m.id) ? compile(over.get(m.id), m) : m));
  CUSTOM.filter(c => !BUILTIN_IDS.has(c.id)).forEach(c => LIB.push(compile(c)));
  BYID = Object.fromEntries(LIB.map(m => [m.id, m])); WEIGHT = { ...WEIGHT0 };
  LIB.forEach(m => { BASEMIN[m.id] = m.make(mulberry(5 * 7919 + 13), undefined).segs.reduce((a, x) => a + x.s, 0) / 60; if (m.src && m.src.w) WEIGHT[m.id] = +m.src.w || 1; });
}

/* ---------------------------------------------------------------- GENERATOR */
const EQUIP = [['plet', 'Plethandsker'], ['bag', 'Sandsæk'], ['dumb', 'Håndvægte'], ['bar', 'Power bar'], ['stool', 'Skammel'], ['ball', 'Medicinbold'], ['rope', 'Sjippetov'], ['slide', 'Slidere'], ['trx', 'TRX'], ['kb', 'Kettlebells'], ['cone', 'Kegler']];
const CATS = { warm: 'Opvarmning', plet: 'Plethandsker', mid: 'Styrke og puls', bag: 'Sandsæk', abs: 'Mave' };
const ORDER = ['warm', 'plet', 'mid', 'bag', 'abs'];
/* Kategorier: det, man bygger træningen af. Hver kategori hører til én af de fem gamle sektioner (cat),
   og midterblokken er delt op efter udstyr. 'l' er bogstavet i programkoden. 'share' er den andel af timen,
   et forslag fylder. 'u' er underkategorierne i den rækkefølge, de vises. */
const KATS = [
  { k: 'warm', l: 'w', n: 'Opvarmning', cat: 'warm', share: .18, u: [['lob', 'Løb og aktivering'], ['sjip', 'Sjip'], ['tempo', 'Intervaller på stedet'], ['kort', 'Korte tillæg']] },
  { k: 'plet', l: 'p', n: 'Plethandsker', cat: 'plet', share: .25, u: [['fri', 'Fri plet og teknik'], ['oev', 'Slag + øvelse'], ['pyr', 'Pyramider og stiger'], ['lob', 'Slag og løb'], ['sal', 'Rundt i salen']] },
  { k: 'bag', l: 'b', n: 'Sandsæk', cat: 'bag', share: .22, u: [['oev', 'Slag + øvelse'], ['tempo', 'Tempo og spurt'], ['tre', 'Tre ved sækken'], ['tek', 'Teknik og forsvar'], ['skam', 'Med skammel']] },
  { k: 'gulv', l: 'g', n: 'Gulvøvelser', cat: 'mid', subs: ['legs'], share: .18, u: [['iv', 'Intervaller og cardio'], ['styrke', 'Styrke uden udstyr'], ['mak', 'Med makker'], ['fin', 'Finishers og AMRAP']] },
  { k: 'dumb', l: 'd', n: 'Håndvægte', cat: 'mid', subs: ['dumb'], share: .18, u: [['krop', 'Hele kroppen'], ['arme', 'Arme og skuldre'], ['ben', 'Ben'], ['kort', 'Korte intervaller']] },
  { k: 'bar', l: 'r', n: 'Power bar', cat: 'mid', subs: ['bar'], share: .16, u: [] },
  { k: 'ball', l: 'o', n: 'Medicinbold', cat: 'mid', subs: ['ball'], share: .14, u: [] },
  { k: 'slide', l: 's', n: 'Slidere', cat: 'mid', subs: ['slide'], share: .16, u: [] },
  { k: 'trx', l: 't', n: 'TRX', cat: 'mid', subs: ['trx'], share: .16, u: [['stat', 'Stationer og makker'], ['krop', 'Hele kroppen'], ['over', 'Overkrop og træk'], ['ben', 'Ben og core']] },
  { k: 'mix', l: 'x', n: 'Cirkler og stationer', cat: 'mid', subs: ['mix', 'sjv'], share: .18, u: [] },
  { k: 'abs', l: 'a', n: 'Mave', cat: 'abs', share: .10, u: [['tid', 'Mave på tid'], ['kort', 'Korte finishers']] },
  { k: 'str', l: 'u', n: 'Udstræk', cat: 'abs', share: .07, u: [['str', 'Udstræk']] },
];
const KBY = Object.fromEntries(KATS.map(K => [K.k, K])), KRANK = Object.fromEntries(KATS.map((K, i) => [K.k, i]));
const SUB2KAT = { legs: 'gulv', dumb: 'dumb', bar: 'bar', ball: 'ball', slide: 'slide', trx: 'trx', mix: 'mix', sjv: 'mix' };
/* Mave og udstræk deler cat 'abs', men er to kategorier: udstræk er rutiner med u 'str' (fra nye.js, egne blokke eller SUBK). */
const isStr = (m) => m.u === 'str' || SUBK[m.id] === 'str';
const katOf = (m) => m.cat === 'mid' ? (SUB2KAT[m.sub] || 'gulv') : m.cat === 'abs' ? (isStr(m) ? 'str' : 'abs') : m.cat;
/* Underkategori for de indbyggede rutiner. Opvarmning følger rutinens type (wt). */
const SUBK = {};
Object.entries({
  plet: { fri: 'p00 p05 p06 p09 p19 p21 p27 p29', oev: 'p01 p02 p11 p16 p22', pyr: 'p07 p12 p18 p20 p24', lob: 'p04 p10 p13 p23 p25 p26', sal: 'p03 p08 p14 p15 p17 p28' },
  bag: { oev: 'b04 b07 b15 b19 b21 b26 b30 b31', tempo: 'b05 b08 b11 b12 b13 b14 b16 b20 b22 b29', tre: 'b01 b06 b10 b24 b25', tek: 'b03 b09 b23 b32', skam: 'b02 b17' },
  gulv: { iv: 'm17 m18 m19 m20 m21 m25 k01 k05', styrke: 'm22 m24 m26', mak: 'm23', fin: 'm27 m30' },
  dumb: { krop: 'm01 m06 m07 m08 k02', arme: 'm02 m10', ben: 'm05 m09', kort: 'm03 m04' },
  abs: { kort: 'a05 a09 a13', str: 'k06' },
}).forEach(([, subs]) => Object.entries(subs).forEach(([u, ids]) => ids.split(' ').forEach(id => { SUBK[id] = u; })));
const WT2SUB = { open: 'lob', akt: 'lob', sjip: 'sjip', extra: 'kort' };
function subOf(m) {
  const K = KBY[katOf(m)], ok = (u) => u && K.u.some(x => x[0] === u);
  if (ok(m.u)) return m.u;
  if (m.custom) return 'egen';
  if (SUBK[m.id] && ok(SUBK[m.id])) return SUBK[m.id];
  if (K.k === 'warm') return WT2SUB[m.wt] || 'tempo';
  return K.u.length ? K.u[0][0] : '';
}
const subName = (k, u) => u === 'egen' ? 'Egne blokke' : ((KBY[k].u.find(x => x[0] === u) || [])[1] || '');
const WARM_TYPES = [['auto', 'Vælg for mig'], ['akt', 'Løb + aktiveringsblok'], ['sjip', 'Sjippeprogram'], ['lmh', 'Langsom, middel, hurtig'], ['kon', '30 sek. konstant øvelse'], ['sted', 'Øvelser på stedet'], ['amrap', 'AMRAP']];
const MID_TYPES = [['auto', 'Vælg for mig'], ['dumb', 'Håndvægte'], ['legs', 'Ben og cardio (uden udstyr)'], ['bar', 'Power bar'], ['ball', 'Medicinbold'], ['slide', 'Slidere'], ['trx', 'TRX'], ['sjv', 'Sjip + håndvægte'], ['none', 'Ingen midterblok']];
const MID_LABEL = { dumb: 'Håndvægte', legs: 'Ben og cardio', bar: 'Power bar', ball: 'Medicinbold', slide: 'Slidere', trx: 'TRX', sjv: 'Sjip og håndvægte', mix: 'Cirkeltræning' };
const SEC_BREAK = 120, BLK_BREAK = 45, TOL = 1.0;
/* Rutiner, der går igen i noterne, trækkes oftere. */
const WEIGHT0 = { p01: 5, p02: 2.5, p16: 3, p09: 3, p06: 2, p26: 2, p04: 2, p05: 1.5, p07: 1.5, b01: 4, b14: 4, b05: 2.5, b09: 3, b15: 2, b04: 2.5, b10: 2, b16: 2, b02: 2, b17: 1.5, b24: 0.7, m29: 0.35, m30: 0.6, m04: 1.5, m06: 3, m02: 2.5, m01: 2.5, m17: 3, m18: 2.5, m19: 2.5, m12: 3, a03: 2, a01: 2, a07: 2, a02: 1.5 };
let WEIGHT = { ...WEIGHT0 }; const BASEMIN = {};
const MAXB = { warm: 4, plet: 4, mid: 3, bag: 5, abs: 1 };

const avail = (m, st) => (m.needs || []).every(n => st.eq[n]);
function build(b) { const m = BYID[b.mid]; b.inst = m.make(mulberry(b.seed * 7919 + 13), b.fit ? b.fit / 10 : undefined); b.secs = b.inst.segs.reduce((a, s) => a + s.s, 0); return b; }
setCustom([], {});
const mk = (m, r, fit) => build({ mid: m.id, seed: Math.floor(r() * 46000) + 1, fit: fit ? Math.max(1, Math.round(fit * 10)) : 0 });
function weighted(r, pairs) { const tot = pairs.reduce((a, p) => a + p[1], 0); let x = r() * tot; for (const p of pairs) { x -= p[1]; if (x <= 0) return p[0]; } return pairs[0][0]; }
function orderPool(r, pool, ctx, st, cat) {
  const sh = pool.map(m => [m, -Math.log(1 - r() * 0.999999) / (WEIGHT[m.id] || 1)]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  const sc = (m) => (ctx.avoid ? (ctx.prev.has(m.id) ? 2 : 0) + (ctx.hist.has(m.id) ? 1 : 0) : 0) + (st.grp === '3' && (cat === 'plet' || cat === 'bag') && m.grp !== '3 & 3' ? 0.5 : 0);
  return sh.map((m, i) => [m, sc(m) * 1000 + i]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
}
function warmType(r, st) {
  if (st.warm !== 'auto') return st.warm === 'sjip' && !st.eq.rope ? 'akt' : st.warm;
  const w = [['akt', 3], ['lmh', 2], ['kon', 2], ['sted', 2], ['amrap', 1]]; if (st.eq.rope && st.D >= 75) w.push(['sjip', 2]); return weighted(r, w);
}
function midType(r, st, wt) {
  const ok = { dumb: st.eq.dumb, legs: true, bar: st.eq.bar, ball: st.eq.ball, slide: st.eq.slide, trx: st.eq.trx, sjv: st.eq.rope && st.eq.dumb, none: true };
  if (st.mid !== 'auto') return ok[st.mid] ? st.mid : 'legs';
  if (wt === 'sjip' && st.D < 75) return 'none';
  const w = [['legs', 3]]; if (ok.dumb) w.push(['dumb', 4]); if (ok.bar) w.push(['bar', 1.5]); if (ok.ball) w.push(['ball', 1.5]); if (ok.slide) w.push(['slide', 1]); if (ok.trx) w.push(['trx', 1]); if (ok.sjv && wt !== 'sjip' && st.D >= 90) w.push(['sjv', 0.8]);
  return weighted(r, w);
}

function fillSection(cat, budget, r, st, ctx, locked, info) {
  const blocks = locked.slice(); let rem = budget - locked.reduce((a, b) => a + b.secs, 0) / 60;
  const used = new Set(blocks.map(b => b.mid)); const fams = new Set(blocks.map(b => BYID[b.mid].fam).filter(Boolean));
  const grpOk = (m) => !(st.grp === '2' && m.grp === '3 & 3' && m.role !== 'close');
  const force = (m, fit, front) => { if (!m || isOff(m) || used.has(m.id) || !avail(m, st)) return null; const b = mk(m, r, fit); front ? blocks.unshift(b) : blocks.push(b); used.add(m.id); if (m.fam) fams.add(m.fam); rem -= b.secs / 60; return b; };
  const tryFill = (pool, max) => { for (const m of orderPool(r, pool, ctx, st, cat)) { if (blocks.length >= max || rem < 2) break; if (used.has(m.id) || (m.fam && fams.has(m.fam))) continue; const b = mk(m, r, rem); if (b.secs / 60 > rem + TOL) continue; blocks.push(b); used.add(m.id); if (m.fam) fams.add(m.fam); rem -= b.secs / 60; } };
  const pool = LIB.filter(m => m.cat === cat && !isOff(m) && avail(m, st) && grpOk(m));
  if (cat === 'warm') {
    if (info.wt === 'sjip') { if (!locked.length) force(BYID.w04); }
    else {
      const hasOpen = blocks.some(b => BYID[b.mid].wt === 'open'), hasMain = blocks.some(b => !['open', 'extra'].includes(BYID[b.mid].wt));
      if (!hasOpen) force(BYID.w01, 0, true);
      if (!hasMain && rem >= 4) { const mains = orderPool(r, pool.filter(m => m.wt === info.wt), ctx, st, cat); if (mains[0]) force(mains[0], Math.max(rem, 4)); }
      tryFill(pool.filter(m => m.wt === 'extra'), MAXB.warm);
    }
  } else if (cat === 'plet') {
    if (!blocks.some(b => b.mid === 'p00') && !isOff(BYID.p00) && rem >= 7) force(BYID.p00, rem * 0.55, true);
    if (rem >= 7) tryFill(pool.filter(m => !m.role && BASEMIN[m.id] >= 6), blocks.length + 1);
    tryFill(pool.filter(m => !m.role), MAXB.plet);
    if (!blocks.length && pool.length) force(orderPool(r, pool, ctx, st, cat)[0], rem);
  } else if (cat === 'bag') {
    const needClose = !blocks.some(b => b.mid === 'b06') && !isOff(BYID.b06) && avail(BYID.b06, st) && rem >= 5; if (needClose) rem -= 3;
    if (rem >= 5) tryFill(pool.filter(m => !m.role && BASEMIN[m.id] >= 4.4), blocks.length + 1);
    tryFill(pool.filter(m => !m.role), MAXB.bag - 1);
    if (needClose) { rem += 3; force(BYID.b06); }
    if (!blocks.length && pool.length) force(orderPool(r, pool, ctx, st, cat)[0], rem);
  } else if (cat === 'mid') {
    const p = pool.filter(m => info.mt === 'dumb' ? m.sub === 'dumb' : info.mt === 'legs' ? m.sub === 'legs' : m.sub === info.mt || (info.mt === 'bar' && m.sub === 'mix'));
    if (info.mt === 'sjv') { if (!locked.length) force(BYID.m11); }
    else { if (rem >= 6) tryFill(p.filter(m => m.fam !== 'fin' && BASEMIN[m.id] >= 6), blocks.length + 1); tryFill(p, MAXB.mid); if (!blocks.length && p.length) force(orderPool(r, p, ctx, st, cat)[0], Math.max(rem, 3)); if (rem >= 2.5 && blocks.length < MAXB.mid) tryFill(pool.filter(m => m.sub === 'legs'), MAXB.mid); }
  } else if (cat === 'abs') {
    if (!blocks.length && pool.length && rem >= 2.5) {
      let best = null; for (const m of orderPool(r, pool, ctx, st, cat)) { const b = mk(m, r, rem); const over = b.secs / 60 - rem; const sc = (over > 0 ? over * 3 : -over) + (ctx.avoid && ctx.prev.has(m.id) ? 1.5 : 0) + (ctx.avoid && ctx.hist.has(m.id) ? 0.7 : 0) + r() * 1.2; if (!best || sc < best.sc) best = { b, sc }; }
      blocks.push(best.b); rem -= best.b.secs / 60;
    }
  }
  return blocks;
}

/* Del sektioner op, så hver sektion er én kategori. Inde i én sektion samles blokke fra samme kategori i den rækkefølge, de står.
   Sektionernes egen rækkefølge røres ikke: samme kategori må gerne stå flere steder (plethandsker, opvarmning, plethandsker). */
function katSections(sections) {
  const out = [];
  sections.forEach(s => { const del = []; s.blocks.forEach(b => {
    const m = BYID[b.mid], k = s.fixed && s.k && !(m && KBY[s.k] && KBY[s.k].cat === 'abs') ? s.k : m ? katOf(m) : (s.k || 'gulv');   /* gamle koder: mave og udstræk lå i én sektion ('a'), så de deles efter rutinen */
    let t = del.find(x => x.k === k); if (!t) { t = { k, cat: KBY[k].cat, blocks: [] }; del.push(t); } t.blocks.push(b);
  }); out.push(...del); });
  return out;
}
/* Flyt n rutiner fra plads fra til mellemrummet til (begge talt over hele programmet). Rutinen beholder sin kategori, så lander den midt i en anden, deles den. */
function moveBlocks(p, fra, til, n = 1) {
  const fl = p.sections.flatMap(s => s.blocks.map(b => ({ k: s.k, cat: s.cat, b }))); if (til >= fra && til <= fra + n) return false;
  const tag = fl.splice(fra, n); fl.splice(til > fra ? til - n : til, 0, ...tag);
  p.sections = fl.map(x => ({ k: x.k, cat: x.cat, blocks: [x.b] })); layout(p); return true;
}
function layout(p) {
  let t = 0, work = 0; p.sections = p.sections.filter(s => s.blocks.length); p.sections.forEach(s => { if (!s.k) s.k = s.cat === 'mid' ? 'gulv' : s.cat; s.cat = KBY[s.k].cat; });
  p.sections = p.sections.reduce((out, s) => { const f = out[out.length - 1]; if (f && f.k === s.k) f.blocks.push(...s.blocks); else out.push(s); return out; }, []);   /* naboer af samme kategori er én sektion */
  p.sections.forEach((s, si) => { if (si) t += SEC_BREAK; s.start = t; s.work = 0; s.blocks.forEach((b, bi) => { if (bi) t += BLK_BREAK; b.start = t; t += b.secs; b.end = t; s.work += b.secs; }); s.end = t; work += s.work; });
  p.total = t; p.work = work; return p;
}
function plan(st, ctx, r, workMin, keep) {
  const wt = warmType(r, st), mt = midType(r, st, wt); const info = { wt, mt };
  const share = mt === 'none' ? { warm: .24, plet: .30, bag: .28, abs: .18 } : { warm: .19, plet: .25, mid: .20, bag: .22, abs: .14 };
  if (!st.eq.plet) delete share.plet; if (!st.eq.bag) delete share.bag;
  const locked = {}; ORDER.forEach(c => { locked[c] = keep ? keep.sections.flatMap(s => s.blocks).filter(b => b.lock && BYID[b.mid] && BYID[b.mid].cat === c).map(b => ({ ...b })) : []; });
  const out = {}; let left = workMin; const todo = ['warm', 'mid', 'plet', 'bag', 'abs'].filter(c => share[c]);
  todo.forEach((c, i) => { const sum = todo.slice(i).reduce((a, k) => a + share[k], 0); const budget = left * share[c] / sum; out[c] = fillSection(c, budget, r, st, ctx, locked[c], info); left -= out[c].reduce((a, b) => a + b.secs, 0) / 60; });
  ORDER.forEach(c => { if (!out[c] && locked[c].length) out[c] = locked[c]; });
  return layout({ D: st.D, info, sections: katSections(ORDER.filter(c => out[c]).map(c => ({ cat: c, blocks: out[c] }))) });
}
function generate(st, ctx, keep, seed0) {
  seed0 = seed0 || Math.floor(Math.random() * 1e9); let best = null, scale = 0.8;
  for (let it = 0; it < 7; it++) {
    const p = plan(st, ctx, mulberry(seed0), st.D * scale, keep); const err = p.total / 60 - st.D; const sc = err > 0.5 ? err * 3 : -err;
    if (!best || sc < best.sc) best = { p, sc };
    if (err <= 0.5 && err >= -2.5) break;
    scale = clamp(scale * (st.D - 1) / (p.total / 60), 0.4, 1.1);
  }
  best.p.title = autoTitle(best.p); return best.p;
}
/* ---------------------------------------------------------------- FORSLAG PR. KATEGORI */
const MAXK = { warm: 4, plet: 4, bag: 5, abs: 2 };
const katPool = (k, st) => LIB.filter(m => katOf(m) === k && !m.temp && !isOff(m) && avail(m, st) && !(st.grp === '2' && m.grp === '3 & 3' && m.role !== 'close'));
/* Find rutiner til en kategori, så de fylder cirka target minutter. have er sektionens blokke, used er alle rutine-id'er i programmet. */
function suggest(k, have, used, target, r, st, ctx, maxAdd = 9, loose = true) {
  const cat = KBY[k].cat, fams = new Set(have.map(b => BYID[b.mid].fam).filter(Boolean)), add = []; used = new Set(used); let rem = target;
  let pool = orderPool(r, katPool(k, st).filter(m => !used.has(m.id)), ctx, st, cat);
  if (k === 'warm' && have.length) pool = pool.filter(m => m.wt === 'extra');
  const take = (m, b) => { add.push(b); used.add(m.id); if (m.fam) fams.add(m.fam); rem -= b.secs / 60 + BLK_BREAK / 60; };
  const room = () => add.length < maxAdd && have.length + add.length < (MAXK[k] || 3);
  if (k === 'plet' && !have.length && rem >= 12 && maxAdd > 1 && pool.includes(BYID.p00)) take(BYID.p00, mk(BYID.p00, r, rem * 0.5));
  const close = maxAdd > 1 && !have.some(b => BYID[b.mid].role === 'close') ? pool.find(m => m.role === 'close') : null, resv = close && rem >= 8 ? BASEMIN[close.id] + 0.75 : 0;
  rem -= resv;
  for (const m of pool) { if (rem < 2 || !room()) break; if (used.has(m.id) || m.role || m.wt === 'open' || (m.fam && fams.has(m.fam))) continue; const b = mk(m, r, rem); if (b.secs / 60 <= rem + TOL) take(m, b); }
  if (!add.length && loose) { const m = pool.find(x => !x.role && x.wt !== 'open' && !used.has(x.id)); if (m) take(m, mk(m, r, Math.max(rem + resv, 3))); }
  if (resv) take(close, mk(close, r, 0));
  return add;
}
/* Læg blokke ind i en sektion: åbnere først, afslutninger sidst. */
function placeBlocks(sec, blocks) {
  blocks.forEach(b => { const m = BYID[b.mid];
    if (m.role === 'open' || m.wt === 'open') sec.blocks.unshift(b);
    else { const ci = m.role === 'close' ? -1 : sec.blocks.findIndex(x => BYID[x.mid].role === 'close'); if (ci >= 0) sec.blocks.splice(ci, 0, b); else sec.blocks.push(b); } });
}
/* En hel opvarmning af en bestemt type, som tavlen bruger til opvarmningskortene. */
const warmPlan = (wt, st, ctx, r) => fillSection('warm', st.D * KBY.warm.share, r, st, ctx, [], { wt });

function sectionName(s) { return KBY[s.k] ? KBY[s.k].n : CATS[s.cat]; }
function autoTitle(p) {
  const names = [...new Set(p.sections.map(s => s.cat === 'warm' ? (p.sections.some(x => x.cat === 'warm' && x.blocks.some(b => b.mid === 'w04')) ? 'Sjippeopvarmning' : 'Opvarmning') : sectionName(s, p)))];
  return names.length > 1 ? names.slice(0, -1).join(', ') + ' & ' + names[names.length - 1] : names[0] || 'Boksetræning';
}
/* Programkode: gør det muligt at åbne samme program på en anden enhed. */
function encode(p) { return 'BX1-' + p.D + '-' + p.sections.map(s => KBY[s.k].l + s.blocks.map(b => `${b.mid}~${b.seed.toString(36)}~${(b.fit || 0).toString(36)}`).join('.')).join('_'); }
function decode(code) {
  const m = /^BX1-(\d+)-(.+)$/.exec((code || '').trim()); if (!m) return null;
  const kats = Object.fromEntries(KATS.map(K => [K.l, K.k])); kats.m = ''; const sections = [];
  for (const part of m[2].split('_')) { const k = kats[part[0]]; if (k === undefined) return null; const blocks = [];
    for (const bs of part.slice(1).split('.')) { const [mid, sd, ft] = bs.split('~'); if (!BYID[mid]) continue; blocks.push(build({ mid, seed: parseInt(sd, 36) || 1, fit: parseInt(ft, 36) || 0 })); }
    sections.push({ k: k || undefined, fixed: !!k, blocks }); }
  const p = layout({ D: +m[1], info: {}, sections: katSections(sections) }); p.title = autoTitle(p); return p;
}
function toText(p) {
  const L = [`Boksetræning, ${p.D} min.: ${p.title}`, `Samlet: ${tid(p.work)} arbejde, ca. ${tid(p.total)} med skift og vand.`, ''];
  p.sections.forEach(s => { L.push(`${sectionName(s, p).toUpperCase()} (${tid(s.work)})`);
    s.blocks.forEach(b => { const m = BYID[b.mid], v = b.inst.view; L.push(`${mmss(b.start)} – ${mmss(b.end)} · ${m.name} · ${m.grp} · ${b.inst.timing}`); if (b.inst.setup) L.push(b.inst.setup);
      if (v.t === 'list') v.items.forEach((x, i) => L.push(`${i + 1}. ${x}`));
      if (v.t === 'table') { L.push(v.head.join(' | ')); v.rows.forEach(row => L.push(row.join(' | '))); }
      if (v.t === 'groups') v.groups.forEach(g => { L.push(g.h + ':'); g.items.forEach((x, i) => L.push(`${i + 1}. ${x}`)); });
      if (v.t === 'tt') v.rows.forEach(row => L.push(`${row[0]} · ${row[1]}`));
      L.push(''); }); });
  L.push('Programkode: ' + encode(p)); return L.join('\n');
}
function timerSegs(p, only) {
  const out = []; p.sections.forEach((s, si) => s.blocks.forEach((b, bi) => {
    if (only && b !== only) return;
    if (!only) { if (bi === 0 && si > 0) out.push({ l: 'Skift og vand', s: SEC_BREAK, k: 's', d: 'Næste: ' + sectionName(s, p), b, s0: s, prep: true }); else if (bi > 0) out.push({ l: 'Gør klar', s: BLK_BREAK, k: 's', d: '', b, s0: s, prep: true }); }
    b.inst.segs.forEach(x => out.push({ ...x, b, s0: s }));
  })); return out;
}
if (typeof module !== 'undefined') module.exports = { setOvx, BUILTIN, classify, OEV, OVCANON, fillSlots, slotName, DELE, TYPER, FMT, fmtOf, suggest, placeBlocks, warmPlan, katPool, KATS, KBY, katOf, subOf, katSections, moveBlocks, fillSection, orderPool, mk, avail, isOff, LIB, getById: () => BYID, setCustom, compile, toDef, isOff, BUILTIN, BASEMIN, generate, layout, encode, decode, toText, timerSegs, build, mulberry, EQUIP, ORDER, sectionName, mins, tid, mmss };

