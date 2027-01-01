
/* ===== Brugerflade ===== */
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = {
  get(k, d) { try { const v = localStorage.getItem('bx.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('bx.' + k, JSON.stringify(v)); } catch (e) { /* uden lager virker siden stadig */ } },
};
const DURS = [45, 60, 75, 90];
const DEF = { D: 90, eq: Object.fromEntries(EQUIP.map(e => [e[0], true])), warm: 'auto', mid: 'auto', grp: 'mix', avoid: true };
const st = Object.assign({}, DEF, LS.get('st', {})); st.eq = Object.assign({}, DEF.eq, st.eq || {});
st.warm = 'auto'; st.mid = 'auto'; /* opvarmning og kategorier vælges nu direkte i programmet */
if (!DURS.includes(st.D)) st.D = 90;
/* På telefonen er det kun overskrifterne, der vises fra start, så kategorierne er tæt på. */
const ui = Object.assign({ compact: window.innerWidth < 700 }, LS.get('ui', {}));
let saved = LS.get('saved', []), deleted = LS.get('deleted', []), hist = LS.get('hist', []), histT = LS.get('histT', 0), draftT = LS.get('draftT', 0), draftFrom = '';
let custom = LS.get('custom', []), pref = LS.get('pref', {}), customT = LS.get('customT', 0), ovx = LS.get('ovx', {});
let libView = 'rut', OVF = { q: '', del: '', typ: '', eq: 'x', fmt: '', kat: '', src: '', hq: '' }, ovSel = new Set(), ovEdit = null;
let prog = null, prevIds = new Set(), titleEdited = false, undoState = null, draft = null, view = 'prog', libQ = '', warmOpen = false;
const ctx = () => ({ avoid: st.avoid, prev: prevIds, hist: new Set(hist.flat()) });
const idsOf = (p) => p ? p.sections.flatMap(s => s.blocks.map(b => b.mid)) : [];
const rnd = () => Math.floor(Math.random() * 46000) + 1;
const rng = () => mulberry(Math.floor(Math.random() * 1e9));
const EQN = Object.fromEntries(EQUIP);
const inKat = (k) => LIB.filter(m => katOf(m) === k && !m.temp);
/* Et eksempel på hver rutine, så vælgeren kan vise beskrivelse og varighed. Regnes igen, når biblioteket ændres. */
const KICO = { warm: 'warm', plet: 'plet', bag: 'bag', gulv: 'gulv', dumb: 'dumb', bar: 'bar', ball: 'ball', slide: 'slide', trx: 'trx', kb: 'kb', mix: 'mix', abs: 'abs', str: 'str', stool: 'stool', rope: 'rope', cone: 'cone' };
function ico(k) { return KICO[k] ? `<svg class="ico" aria-hidden="true"><use href="#i-${KICO[k]}"/></svg>` : ''; }
let BASE = {};
const calcBase = () => { BASE = Object.fromEntries(LIB.map(m => { const b = build({ mid: m.id, seed: 5, fit: 0 }); return [m.id, { setup: b.inst.setup || '', min: b.secs / 60, inst: b.inst }]; })); };

/* ---------- programmet som det står lige nu ---------- */
const emptyProg = () => layout({ D: st.D, info: {}, sections: [], title: '' });
const isEmpty = () => !prog.sections.length;
/* En kategori kan stå flere steder i programmet. Nye rutiner lægges i den sidste del, opvarmning i den første. */
const secsOf = (k) => prog.sections.filter(s => s.k === k);
const secOf = (k) => { const l = secsOf(k); return k === 'warm' ? l[0] : l[l.length - 1]; };
const blocksOf = (k) => secsOf(k).flatMap(s => s.blocks);
const workOf = (k) => secsOf(k).reduce((a, s) => a + s.work, 0);
const secAt = (el) => prog.sections[+el.closest('.sec').dataset.si];
const flat = () => prog.sections.flatMap(s => s.blocks);
const leftMin = () => st.D - prog.total / 60;
const cloneProg = (p) => ({ ...p, sections: p.sections.map(s => ({ ...s, blocks: s.blocks.map(b => ({ ...b })) })) });
/* Find eller opret sektionen for en kategori. Ny opvarmning lægges først (den kan flyttes bagefter); nye kategorier sættes ind efter den faste rækkefølge i KATS. */
function ensureSec(k) {
  let s = secOf(k); if (s) return s;
  s = { k, cat: KBY[k].cat, blocks: [] };
  if (k === 'warm') prog.sections.unshift(s);
  else { const i = prog.sections.findIndex(x => x.k !== 'warm' && KRANK[x.k] > KRANK[k]); if (i < 0) prog.sections.push(s); else prog.sections.splice(i, 0, s); }
  return s;
}
function remember() { undoState = { p: cloneProg(prog), te: titleEdited }; }
function undo() { if (!undoState) return; prog = undoState.p; titleEdited = undoState.te; undoState = null; drawProg(); toast('Fortrudt.'); }

/* ---------- indstillinger ---------- */
function drawSettings() {
  $('f-dur').innerHTML = DURS.map(d => `<label for="d${d}"><input type="radio" name="dur" id="d${d}" value="${d}" ${st.D === d ? 'checked' : ''}><span>${d}</span></label>`).join('');
  $('f-eq').innerHTML = EQUIP.map(([k, n]) => `<label for="e-${k}"><input type="checkbox" id="e-${k}" data-eq="${k}" ${st.eq[k] ? 'checked' : ''}><span>${ico(k)}${n}</span></label>`).join('');
  $('f-grp').innerHTML = [['mix', 'Blandet'], ['2', 'Kun 2 & 2'], ['3', 'Flest 3 & 3']].map(([k, n]) => `<label for="g${k}"><input type="radio" name="grp" id="g${k}" value="${k}" ${st.grp === k ? 'checked' : ''}><span>${n}</span></label>`).join('');
  $('f-avoid').checked = !!st.avoid;
}
$('f-dur').addEventListener('change', (e) => { st.D = +e.target.value; LS.set('st', st); WS.cache = null; drawProg(); });
$('f-eq').addEventListener('change', (e) => { const k = e.target.dataset.eq; if (!k) return; st.eq[k] = e.target.checked; LS.set('st', st); WS.cache = null; drawSections(); });
$('rand').addEventListener('change', (e) => {
  const t = e.target;
  if (t.name === 'grp') st.grp = t.value; else if (t.id === 'f-avoid') st.avoid = t.checked; else return;
  LS.set('st', st); WS.cache = null; drawSections();
});
$('rand').addEventListener('submit', (e) => { e.preventDefault(); randomProgram(); });
$('btn-random').addEventListener('click', randomProgram);
$('btn-fill').addEventListener('click', fillRest);
$('fig3d').checked = FIG3D.on; $('fig3d').addEventListener('change', (e) => { FIG3D.on = e.target.checked; toast(FIG3D.on ? '3D-figuren er slået til. Hold musen over en øvelse for at se den.' : 'Den tegnede figur bruges igen.'); });
$('btn-fillrand').addEventListener('click', fillRandom);
$('btn-clear').addEventListener('click', clearProgram);
$('btn-run').addEventListener('click', () => openTimer(null));
$('btn-copy').addEventListener('click', copyText);
$('btn-save').addEventListener('click', saveProg);
$('btn-compact').addEventListener('click', () => { ui.compact = !ui.compact; LS.set('ui', ui); prog.sections.forEach(s => s.blocks.forEach(b => { delete b.open; })); drawProg(); });
$('hero').addEventListener('click', (e) => { if (e.target.id === 'btn-draft' && draft) openCode(draft.code, draft.title); });

const toTop = () => { const el = $('hero'); if (el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
const secEl = (s) => { const i = prog.sections.indexOf(typeof s === 'string' ? secOf(s) : s); return i < 0 ? null : document.querySelector(`#prog .sec[data-si="${i}"]`); };
const toSec = (s) => { const el = secEl(s); if (el) { const r = el.getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight - 120) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } };
function randomProgram() {
  const had = !isEmpty(), keep = prog.sections.some(s => s.blocks.some(b => b.lock)) ? prog : null;
  if (had) remember();
  prevIds = new Set(idsOf(prog)); prog = generate(st, ctx(), keep); titleEdited = false; warmOpen = false; drawProg(); toTop();
  if (had) toast(keep ? 'Nyt tilfældigt program. Låste blokke er beholdt.' : 'Programmet er erstattet af et tilfældigt.', 'Fortryd', undo);
}
function clearProgram() {
  if (isEmpty()) return;
  remember(); prog = emptyProg(); titleEdited = false; draft = null; warmOpen = false; LS.set('draft', null); draftT = Date.now(); LS.set('draftT', draftT); clearTimeout(draftPushT); draftPushT = setTimeout(cloudPush, 1500); drawProg(); toTop();
  toast('Programmet er ryddet.', 'Fortryd', undo);
}

/* ---------- byg hurtigt: opvarmning, kategorier og "fyld resten" ---------- */
const WARMS = [['akt', 'Løb og aktivering'], ['lmh', 'Langsom, middel, hurtig'], ['kon', 'Konstant øvelse 30 sek.'], ['sted', 'Øvelser på stedet'], ['amrap', 'AMRAP'], ['sjip', 'Sjippeprogram']];
/* Hvert kort har sit eget seed, så det, der står på kortet, er præcis det, der lægges ind. */
const WS = { seed: {}, cache: null };
function warmCards() {
  if (!WS.cache) { WS.cache = {}; WARMS.forEach(([wt]) => { if (!WS.seed[wt]) WS.seed[wt] = Math.floor(Math.random() * 1e9); const ok = wt !== 'sjip' || st.eq.rope; WS.cache[wt] = ok ? warmPlan(wt, st, ctx(), mulberry(WS.seed[wt])) : null; }); }
  return WS.cache;
}
function pickWarm(wt) {
  const blocks = warmCards()[wt]; if (!blocks || !blocks.length) return;
  const had = secOf('warm'); remember();
  const s = ensureSec('warm'); const andre = new Set(prog.sections.filter(x => x !== s).flatMap(x => x.blocks.map(b => b.mid))), nye = blocks.filter(b => !andre.has(b.mid)); /* en del af opvarmningen kan være flyttet et andet sted hen */
  s.blocks = (nye.length ? nye : blocks).map(b => ({ ...b })); warmOpen = false;
  WS.seed[wt] = 0; WS.cache = null; drawProg(); focusSec('warm');
  if (!had) { const a = document.querySelector('.addk'); if (a && a.getBoundingClientRect().top > innerHeight - 160) a.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  if (had) toast('Opvarmningen er skiftet.', 'Fortryd', undo);
}
/* Hvor meget et forslag i en kategori skal fylde: kategoriens andel af timen, men ikke mere end der er tilbage. */
function targetFor(k, extraBreak) {
  const share = st.D * KBY[k].share, left = leftMin() - extraBreak / 60;
  return left >= 4 ? Math.min(share, left) : Math.min(share, 6);
}
function addKat(k, one, sec) {
  const K = KBY[k], had = !!secOf(k); remember();
  if (k === 'warm' && !had) { const r = rng(), blocks = warmPlan(warmType(r, st), st, ctx(), r); if (!blocks.length) { undoState = null; return toast('Der er ingen ledige opvarmningsrutiner med det valgte udstyr.'); } ensureSec('warm').blocks = blocks; warmOpen = false; drawProg(); toSec('warm'); focusSec('warm'); return toast(`Opvarmning: ${blocks.map(b => BYID[b.mid].name).join(', ')}. Tryk "Skift opvarmning" for en anden type.`, 'Fortryd', undo); }
  const s = sec || ensureSec(k), target = one ? Math.max(3, Math.min(targetFor(k, BLK_BREAK), st.D * K.share * 0.6)) : targetFor(k, had ? BLK_BREAK : SEC_BREAK);
  const add = suggest(k, blocksOf(k), idsOf(prog), target, rng(), st, ctx(), one || had ? 1 : 9);
  if (!add.length) { undoState = null; layout(prog); drawSections(); return toast(`Der er ingen flere ledige rutiner i ${K.n.toLowerCase()} med det valgte udstyr. Prøv "Vælg selv".`); }
  placeBlocks(s, add); drawProg(); toSec(s); focusSec(s);
  toast(add.length === 1 ? `${BYID[add[0].mid].name} er lagt ind.` : `${K.n}: ${add.length} rutiner er lagt ind.`, 'Fortryd', undo);
}
function fillRest() {
  const secs = prog.sections.filter(s => s.k !== 'warm');
  if (!secs.length) return toast('Tilføj først en eller flere kategorier. Så fylder jeg resten af tiden ud med dem.');
  remember(); const added = fillSecs(secs, rng());
  if (!added) { undoState = null; layout(prog); return toast(leftMin() < 2.5 ? 'Timen er allerede fyldt.' : 'Ingen ledige rutiner passer ind i den tid, der er tilbage. Prøv at tilføje en kategori mere.'); }
  drawProg(); toast(`${added} ${added === 1 ? 'rutine er' : 'rutiner er'} lagt ind. Programmet er nu på ${tid(prog.total)}`, 'Fortryd', undo);
}
/* Fordel den resterende tid på sektionerne secs efter deres andel. Giver antal rutiner, der blev lagt ind. */
function fillSecs(secs, r) {
  let added = 0; secs = secs.filter(s => secOf(s.k) === s); /* står en kategori flere steder, tæller den én gang */
  for (let it = 0; it < 3; it++) {
    layout(prog); const left = leftMin(); if (left < 2.5) break;
    const tot = secs.reduce((a, s) => a + KBY[s.k].share, 0); let any = false;
    secs.forEach(s => {
      layout(prog); const l2 = leftMin() - BLK_BREAK / 60; if (l2 < 2.5) return;
      const want = Math.min(l2, Math.max(3, left * KBY[s.k].share / tot)); const add = suggest(s.k, blocksOf(s.k), idsOf(prog), want, r, st, ctx(), 9, false);
      if (!add.length) return; placeBlocks(s, add); layout(prog);
      while (leftMin() < -1 && add.length) { const b = add.pop(); s.blocks = s.blocks.filter(x => x !== b); layout(prog); }
      added += add.length; if (add.length) any = true;
    });
    if (!any) break;
  }
  return added;
}
/* "Fyld resten tilfældigt": det, der allerede er i programmet, bliver stående. Mangler opvarmningen, lægges en ind, derefter
   trækkes tilfældige kategorier, som ikke er der i forvejen (ca. én pr. 12 min., der mangler), hver med sin del af tiden,
   og til sidst fyldes det sidste op på alle sektioner som "Fyld resten af timen". Er programmet tomt, er det et helt tilfældigt program. */
function fillRandom() {
  if (isEmpty()) return randomProgram();
  layout(prog); if (leftMin() < 3) return toast('Timen er allerede fyldt.');
  remember(); const r = rng(); const nye = [];
  if (!secOf('warm')) { const blocks = warmPlan(warmType(r, st), st, ctx(), r); if (blocks.length) { ensureSec('warm').blocks = blocks; warmOpen = false; nye.push('warm'); } }
  const cand = KATS.map(K => K.k).filter(k => k !== 'warm' && !secOf(k) && katPool(k, st).length);
  for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
  layout(prog); let n = Math.max(1, Math.min(cand.length, 4, Math.round(leftMin() / 12)));
  for (const k of cand) {
    layout(prog); const left = leftMin() - BLK_BREAK / 60; if (n <= 0 || left < 5) break;
    const want = Math.min(left, Math.max(5, left / n)); const add = suggest(k, [], idsOf(prog), want, r, st, ctx(), 9, true);
    if (!add.length) continue;
    const s = ensureSec(k); placeBlocks(s, add); layout(prog);
    while (leftMin() < -1 && add.length) { const b = add.pop(); s.blocks = s.blocks.filter(x => x !== b); layout(prog); }
    if (!s.blocks.length) prog.sections = prog.sections.filter(x => x !== s); else { nye.push(k); n--; }
  }
  fillSecs(prog.sections.filter(s => s.k !== 'warm'), r); layout(prog);
  if (!nye.length && leftMin() >= 3) { undoState = null; return toast('Der er ingen ledige kategorier eller rutiner, der passer i den tid, der er tilbage.'); }
  drawProg();
  toast(nye.length ? `Resten er fyldt med ${nye.map(k => KBY[k].n.toLowerCase()).join(', ')}. Programmet er nu på ${tid(prog.total)}` : `Resten er fyldt op. Programmet er nu på ${tid(prog.total)}`, 'Fortryd', undo);
}

/* ---------- tavlen ---------- */
function grow(el) { if (!el) return; el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; }
function drawHero() {
  const empty = isEmpty(), tot = prog.total, goal = st.D * 60, diff = Math.round((goal - tot) / 60);
  const t = $('title'); if (document.activeElement !== t) { t.value = empty && !titleEdited ? '' : prog.title; grow(t); }
  const totEl = $('tot'), totTxt = mins(tot); if (totEl.textContent !== totTxt) { totEl.textContent = totTxt; totEl.classList.remove('bump'); void totEl.offsetWidth; totEl.classList.add('bump'); } $('tot-of').textContent = `af ${st.D} min.`;
  const sEl = $('status');
  sEl.textContent = empty ? 'Ingen rutiner endnu' : diff > 3 ? `${diff} min. tilbage at fylde` : diff < -1 ? `${-diff} min. over tiden` : 'Passer til timen';
  sEl.dataset.state = empty ? 'empty' : diff < -1 ? 'over' : diff > 3 ? 'under' : 'ok';
  const scale = Math.max(goal, tot), pct = (x) => (100 * x / scale).toFixed(3);
  let bar = ''; prog.sections.forEach(s => s.blocks.forEach(b => { bar += `<i class="c-${s.cat}" style="left:${pct(b.start)}%;width:${pct(b.secs)}%" title="${esc(BYID[b.mid].name)}, ${tid(b.secs)}"></i>`; }));
  const over = tot > goal + 30; if (over) bar += `<b style="left:${pct(goal)}%"></b>`;
  let ticks = ''; const last = Math.floor(scale / 900) * 15;
  for (let m = 0; m <= last; m += 15) ticks += `<span class="${m === last && m * 60 > scale * 0.97 ? 'end' : ''}${over && m === st.D ? ' mark' : ''}" style="left:${pct(m * 60)}%">${m}</span>`;
  $('track').innerHTML = `<div class="track-bar${empty ? ' none' : ''}">${bar}</div><div class="ticks">${ticks}</div>`;
  $('track').setAttribute('aria-label', empty ? `Tom tidslinje fra 0 til ${st.D} minutter` : `Tidslinje: ${prog.sections.map(s => `${sectionName(s)} ${tid(s.work)}`).join(', ')}. I alt ${mins(tot)} af ${st.D} minutter.`);
  const nb = prog.sections.reduce((a, s) => a + s.blocks.length, 0);
  $('legend').hidden = empty;
  $('legend').innerHTML = `<div>${prog.sections.filter((s, i) => prog.sections.findIndex(x => x.k === s.k) === i).map(s => `<span class="k c-${s.cat}">${esc(sectionName(s))} ${tid(workOf(s.k))}</span>`).join('')}</div><div><span>${tid(prog.work)} arbejde</span><span>${tid(tot - prog.work)} skift og vand</span><span>${nb} ${nb === 1 ? 'blok' : 'blokke'}</span></div>`;
  const he = $('hero-empty'); he.hidden = !empty;
  if (empty) he.innerHTML = 'Start med "Tilføj kategorier" herunder: tryk på Opvarmning og derefter de kategorier, du vil træne, og vælg rutinerne. "Fyld resten af timen" klarer resten. Du kan også lade programmet trække en tilfældig træning.' + (draft ? `<button type="button" id="btn-draft">Fortsæt, hvor du slap${draftFrom ? ' (fra ' + draftFrom + ')' : ''}: ${esc(draft.name)} (${tid(draft.total)})</button>` : '');
  ['btn-run', 'btn-copy', 'btn-save', 'btn-share', 'btn-clear'].forEach(id => { $(id).disabled = empty; });
  $('btn-fill').hidden = !prog.sections.some(s => s.k !== 'warm') || leftMin() < 3;
  $('btn-fillrand').hidden = isEmpty() || leftMin() < 3;
  const cb = $('btn-compact'); cb.setAttribute('aria-pressed', ui.compact ? 'true' : 'false'); cb.hidden = empty;
}
$('title').addEventListener('input', (e) => grow(e.target));
$('title').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
$('title').addEventListener('change', (e) => { const v = e.target.value.replace(/\s+/g, ' ').trim(); titleEdited = !!v; prog.title = v || (isEmpty() ? '' : autoTitle(prog)); e.target.value = prog.title; grow(e.target); saveDraft(); });
window.addEventListener('resize', () => grow($('title')));

/* ---------- sektioner og blokke ---------- */
function viewHtml(v, cx) {
  if (v.t === 'list') return listWithTags(v.items, true, cx);
  if (v.t === 'table') return `<div class="tw"><table><thead><tr>${v.head.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${v.rows.map(r => `<tr>${r.map(c => `<td>${animKey(c) ? `<span data-ex="${esc(c)}">${esc(c)}</span> ${playBtn(c)}` : esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  if (v.t === 'groups') return v.groups.map(g => `<p class="grp-h">${esc(g.h)}</p>${listWithTags(g.items, true)}`).join('');
  /* tidsplan: pauser og skift (r[2]) er bare tekst, øvelser får animation, mærke og knapper */
  const exCell = (n, i, p) => `${animKey(n) ? `<span data-ex="${esc(n)}">${esc(n)}</span> ${playBtn(n)}` : esc(n)}<span class="et">${esc(exTag(n))}</span>${cx ? exBtns(n, i, p) : ''}`;
  if (v.t === 'tt') return `<div class="tw"><table><tbody>${v.rows.map((r, i) => { const m = (r[2] || 'w') === 'w' && duo(r[1]); return `<tr><td class="tt">${esc(r[0])}</td><td>${(r[2] || 'w') !== 'w' ? esc(r[1]) : m ? `<div class="duo"><div>${exCell(m[0], i, 0)}</div><span class="duo-sep">og samtidig, skift når der kaldes</span><div>${exCell(m[1], i, 1)}</div></div>` : exCell(r[1], i)}</td></tr>`; }).join('')}</tbody></table></div>`;
  return '';
}
const isOpen = (b) => b.open !== undefined ? b.open : !ui.compact;
const katOk = (k) => inKat(k).some(m => avail(m, st));
/* Udstyr, som alle rutiner i kategorien kræver. Bruges til at forklare, hvorfor en kategori er slået fra. */
const katNeeds = (k) => { const l = inKat(k); return l.length ? EQUIP.map(e => e[0]).filter(n => l.every(m => (m.needs || []).includes(n))) : []; };
/* Enkelte øvelser i en blok kan skiftes, når blokken er en liste af øvelser på tid. Ændringen gemmes som en t…-rutine, der kun gælder i programmet. */
/* Duo-trin: et trin, hvis navn er "A / B", er to øvelser i samme tid (to makkere, eller skift når træneren kalder). Hver del kan skiftes for sig.
   En plads i editoren og i blokken har en nøgle: tallet i for et almindeligt trin, "ipP" (fx "3p1") for del P af duo-trin i. */
const duo = (l) => { if (typeof l !== 'string' || !l.includes(' / ')) return null; const i = l.indexOf(' / '); if (l.lastIndexOf('(', i) > l.lastIndexOf(')', i)) return null; if (typeof oevKnown === 'function' && oevKnown(l)) return null; const m = l.split(' / ').map(x => x.trim()); return m.length === 2 && m[0] && m[1] ? m : null; };
const keyOf = (i, p) => p == null ? i : `${i}p${p}`;
const parseKey = (k) => { const m = String(k).match(/^(\d+)p(\d)$/); return m ? { i: +m[1], p: +m[2] } : { i: +k, p: null }; };
const stepPart = (d, i, p) => { const l = d.kind === 'seq' ? (d.steps[i] || {}).l || '' : d.items[i] || ''; if (p == null) return l; const m = duo(l); return m ? m[p] : (p ? '' : l); };
const setStepPart = (d, i, p, v) => { if (p == null) { if (d.kind === 'seq') d.steps[i].l = v; else d.items[i] = v; return; } const l = stepPart(d, i, null), m = duo(l) || [l, '']; m[p] = v; const nl = m.filter(Boolean).length === 2 ? m.join(' / ') : (m[0] || m[1]); if (d.kind === 'seq') d.steps[i].l = nl; else d.items[i] = nl; };
function exDef(b) { try { const d = toDef(BYID[b.mid], b.inst, true), v = b.inst.view; return (d.kind === 'iv' && v.t === 'list' && (d.items || []).length === v.items.length) || (d.kind === 'seq' && v.t === 'tt' && (d.steps || []).length === v.rows.length) ? d : null; } catch (e) { return null; } }
const exShown = (b, i, p) => { const l = b.inst.view.t === 'tt' ? b.inst.view.rows[i][1] : nm(b.inst.view.items[i]); if (p == null) return l; const m = duo(l); return m ? m[p] : l; };
const exNames = (b) => (b.inst.view.t === 'tt' ? b.inst.view.rows.map(r => r[1]) : b.inst.view.items.map(nm)).flatMap(l => duo(l) || [l]);
const exEditable = (b) => !!exDef(b);
function saveTempDef(s, bi, d) {
  const b = s.blocks[bi], m = BYID[b.mid]; d.id = m.temp ? m.id : newId('t'); d.temp = true; d.cat = KBY[d.kat] ? KBY[d.kat].cat : d.cat;
  custom = custom.filter(c => c.id !== d.id); custom.push(d); s.blocks[bi] = { mid: d.id, seed: b.seed, fit: 0, lock: b.lock, open: b.open }; saveLib();
}
/* Finder en tilfældig øvelse af samme slags som plads i (samme kropsdel og type, udstyr som blokken; en sjip-række får en anden sjip-variant). have = navne, der allerede er i blokken. */
function exPick(b, d, i, have, p) {
  const cur = stepPart(d, i, p), shown = exShown(b, i, p);
  const want = isSlot(cur) ? slotOf(cur) : oevInfo(shown), kq = { dumb: 'dumb', ball: 'ball', bar: 'bar', slide: 'slide', trx: 'trx', bag: 'bag', plet: 'plet' }[d.kat], eqs = new Set(['', ...(d.needs || []), ...(kq ? [kq] : [])]), sjip = /sjip/i.test(shown);
  /* Slag holder sig til samme udstyr: slag på sæk byttes kun med andre slag på sæk, pletslag med pletslag */
  const ce = want.typ === 'slag' ? (oevInfo(shown).eq || '') : null;
  /* Makkerformat følger med: en øvelse alene byttes med en alene, 2 & 2 med 2 & 2, 3 & 3 med 3 & 3 */
  const fmt = isSlot(cur) ? want.fmt : fmtOf(want), fok = (e) => !fmt || fmtOf(e) === fmt;
  let pool = sjip ? OEV().filter(e => /sjip/i.test(e.n) && !have.has(e.n.toLowerCase())) : OEV().filter(e => e.del === want.del && e.typ === want.typ && fok(e) && eqs.has(e.eq || '') && (ce == null || (e.eq || '') === ce) && !have.has(e.n.toLowerCase()));
  if (!pool.length) pool = OEV().filter(e => e.del === want.del && fok(e) && eqs.has(e.eq || '') && !have.has(e.n.toLowerCase()));
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
}
function exRandom(s, bi, i, p) {
  const b = s.blocks[bi], d = exDef(b); if (!d) return; const shown = exShown(b, i, p), pick = exPick(b, d, i, new Set(exNames(b).map(x => x.toLowerCase())), p);
  if (!pick) return toast('Der er ingen anden øvelse af samme slags at skifte til.');
  remember(); setStepPart(d, i, p, pick.n); saveTempDef(s, bi, d);
  toast(`${shown} er skiftet til ${pick.n}.`, 'Fortryd', undo);
}
/* "Tilfældig på alle": hver øvelse i blokken byttes til en tilfældig af samme slags (pauser og skift rører vi ikke) */
function exRandomAll(s, bi) {
  const b = s.blocks[bi], d = exDef(b); if (!d) return; const seq = d.kind === 'seq', n = seq ? d.steps.length : d.items.length, have = new Set(exNames(b).map(x => x.toLowerCase())); let k = 0;
  const picks = []; for (let i = 0; i < n; i++) { if (seq && d.steps[i].k !== 'w') continue; const parts = duo(stepPart(d, i, null)) ? [0, 1] : [null]; for (const pp of parts) { const p = exPick(b, d, i, have, pp); if (p) { picks.push([i, pp, p.n]); have.add(p.n.toLowerCase()); k++; } } }
  if (!k) return toast('Der er ingen andre øvelser af samme slags at skifte til.');
  remember(); picks.forEach(([i, pp, nm]) => setStepPart(d, i, pp, nm)); saveTempDef(s, bi, d);
  toast(`${k} ${k === 1 ? 'øvelse er' : 'øvelser er'} skiftet til tilfældige af samme slags.`, 'Fortryd', undo);
}
/* "+ Tilføj øvelse" direkte i blokken: en ny plads af samme slags som den sidste øvelse (kropsdel, type og udstyr), som kan skiftes bagefter.
   Lister får ét element mere; tidsplaner får et trin mere med samme sekunder som det sidste arbejdstrin. */
function exAdd(s, bi) {
  const b = s.blocks[bi], d = exDef(b); if (!d) return; const seq = d.kind === 'seq';
  const idx = seq ? d.steps.map((x, i) => x.k === 'w' ? i : -1).filter(i => i >= 0) : d.items.map((_, i) => i); if (!idx.length) return;
  const last = idx[idx.length - 1], have = new Set(exNames(b).map(x => x.toLowerCase()));
  const dm = duo(stepPart(d, last, null));
  let pick = exPick(b, d, last, have, dm ? 1 : null);
  if (!pick) pick = OEV().find(e => !have.has(e.n.toLowerCase()));
  if (!pick) return toast('Der er ingen flere øvelser at lægge i.');
  const navn = dm ? `${dm[0]} / ${pick.n}` : pick.n; // duo: første del (fx spurten) beholdes, anden del er ny
  remember();
  if (seq) {
    const ref = d.steps[last], pause = d.steps[last - 1] && d.steps[last - 1].k === 'r' ? d.steps[last - 1] : null;
    if (pause && d.steps[d.steps.length - 1].k === 'w') d.steps.push({ ...pause }); // samme pause som før de andre trin
    d.steps.push({ l: navn, s: ref.s, k: 'w' });
  } else d.items.push(navn);
  saveTempDef(s, bi, d); drawProg();
  toast(`${pick.n} er lagt i blokken. Tryk Skift eller Tilfældig på den, hvis du vil have en anden.`, 'Fortryd', undo);
}
/* Tid på en blok: arbejde/pause/runder for lister, sekunder for makkerøvelser, samlet tid for tidsplaner og andre forløb. Gemmes som en t…-rutine. */
let TOPEN = null;
function timeDef(b) { try { return toDef(BYID[b.mid], b.inst, true); } catch (e) { return null; } }
const tSecs = (d, seed) => { try { return compile({ ...d, id: 'preview' }).make(mulberry(seed || 7)).segs.reduce((a, x) => a + x.s, 0); } catch (e) { return 0; } };
const tNum = (lbl, f, v, min, max, step, unit) => `<label class="tf"><span>${lbl}</span><span class="tf-in"><input class="field sm" type="number" inputmode="decimal" data-tf="${f}" value="${v}" min="${min}" max="${max}" step="${step}">${unit ? `<span class="u">${unit}</span>` : ''}</span></label>`;
function timeFields(d) {
  if (d.kind === 'iv') return tNum('Arbejde', 'work', d.work, 1, 3600, 5, 'sek.') + tNum('Pause', 'rest', d.rest, 0, 3600, 5, 'sek.') + tNum('Runder', 'rounds', d.rounds || 1, 1, 20, 1, '');
  if (d.kind === 'pair') return tNum(esc(d.head[0]), 's0', d.secs[0], 1, 3600, 5, 'sek.') + tNum(esc(d.head[1]), 's1', d.secs[1], 0, 3600, 5, 'sek.') + `<label class="tf"><span>Byt roller</span><span class="tf-in"><input type="checkbox" data-tf="swap" ${d.swap ? 'checked' : ''}></span></label>`;
  const one = d.steps.reduce((a, x) => a + x.s, 0) / 60;
  return tNum('Én gang igennem', 'tot', Math.round(one * 2) / 2, 0.5, 120, 0.5, 'min.') + tNum('Gentag', 'rounds', d.rounds || 1, 1, 20, 1, 'gange');
}
/* Læs felterne og lav en ny definition. Tidsplaner skaleres, så hvert trin beholder sin andel af tiden (rundet til 5 sek.). */
function timeRead(art, d) {
  const g = (f) => { const el = art.querySelector(`[data-tf="${f}"]`); return el ? (el.type === 'checkbox' ? el.checked : parseFloat(String(el.value).replace(',', '.'))) : NaN; }, ok = (v, a, lo, hi) => isFinite(v) ? Math.min(hi, Math.max(lo, v)) : a;
  const n = JSON.parse(JSON.stringify(d));
  if (n.kind === 'iv') { n.work = Math.round(ok(g('work'), n.work, 1, 3600)); n.rest = Math.round(ok(g('rest'), n.rest, 0, 3600)); n.rounds = Math.round(ok(g('rounds'), n.rounds || 1, 1, 20)); }
  else if (n.kind === 'pair') { n.secs = [Math.round(ok(g('s0'), n.secs[0], 1, 3600)), Math.round(ok(g('s1'), n.secs[1], 0, 3600))]; n.swap = !!g('swap'); }
  else { const cur = n.steps.reduce((a, x) => a + (x.k === 's' ? 0 : x.s), 0), fix = n.steps.reduce((a, x) => a + (x.k === 's' ? x.s : 0), 0), want = ok(g('tot'), 0, 0.5, 120) * 60 - fix;
    if (cur > 0 && want > 0) { const f = want / cur, sc = n.steps.filter(x => x.k !== 's'); sc.forEach(x => { x.s = Math.max(5, Math.round(x.s * f / 5) * 5); });
      /* afrundingen må ikke flytte den samlede tid: ret de længste trin med 5 sek. ad gangen */
      let diff = Math.round(want / 5) * 5 - sc.reduce((a, x) => a + x.s, 0); const by = sc.slice().sort((a, b) => b.s - a.s);
      for (let i = 0; diff !== 0 && i < 400; i++) { const x = by[i % by.length]; if (diff > 0) { x.s += 5; diff -= 5; } else if (x.s > 5) { x.s -= 5; diff += 5; } else if (by.every(y => y.s <= 5)) break; } }
    n.rounds = Math.round(ok(g('rounds'), n.rounds || 1, 1, 20)); }
  return n;
}
function timePanel(b) {
  const d = timeDef(b); if (!d) return '';
  return `<div class="tpanel" role="group" aria-label="Juster tiden for ${esc(BYID[b.mid].name)}"><div class="tp-f">${timeFields(d)}</div>
    <p class="tp-sum" data-tprev aria-live="polite">Varighed: ${mmss(tSecs(d, b.seed))} min.</p>${d.kind === 'seq' ? '<p class="hint">Alle trin bliver kortere eller længere i samme forhold. Det enkelte trins tid ændres under "Vælg øvelser".</p>' : ''}
    <div class="tp-a"><button class="btn sm" type="button" data-act="timeok">Brug tiden</button><button class="quiet" type="button" data-act="timeno">Annullér</button></div></div>`;
}
function blockHtml(s, b, bi) {
  const m = BYID[b.mid], open = isOpen(b), body = (b.inst.setup ? `<p class="setup">${esc(b.inst.setup)}</p>` : '') + viewHtml(b.inst.view, exEditable(b) ? { bi } : null), n = esc(m.name), u = subName(s.k, subOf(m));
  return `<article class="blk" data-b="${bi}"><div class="blk-when" data-drag="blk" title="Træk rutinen hen, hvor du vil, også ind mellem en anden kategori"><span class="grip" aria-hidden="true">⋮⋮</span>${mmss(b.start)}</div><div class="blk-main">
    <div class="blk-top"><h4 data-rut="${esc(b.mid)}">${n}</h4><button class="blk-min" type="button" data-act="time" title="Juster tiden" aria-expanded="${TOPEN === b}">${tid(b.secs)}</button></div>
    <div class="tags"><span class="tag grp">${esc(m.grp)}</span><span class="tag">${esc(b.inst.timing)}</span>${u && katOf(m) === s.k ? `<span class="tag">${esc(u)}</span>` : ''}${(m.needs || []).filter(k => k !== s.cat && k !== s.k).map(k => `<span class="tag">${esc(EQN[k])}</span>`).join('')}${m.temp ? '<span class="tag">Tilpasset her</span>' : ''}${b.lock ? '<span class="tag lockt">Låst</span>' : ''}</div>
    ${TOPEN === b ? timePanel(b) : ''}${open && body ? `<div class="blk-body">${body}</div>` : ''}
    <div class="blk-acts"><button class="quiet" type="button" data-act="timer">Timer</button><button class="quiet" type="button" data-act="time" aria-expanded="${TOPEN === b}">Juster tid</button><button class="quiet" type="button" data-act="swap" title="Byt hele blokken til en tilfældig anden rutine i samme kategori, cirka lige så lang">Tilfældig anden rutine</button>${m.rand ? '<button class="quiet" type="button" data-act="mix">Bland øvelser</button>' : ''}<button class="quiet" type="button" data-act="edit">Vælg øvelser</button>${exEditable(b) ? '<button class="quiet" type="button" data-act="exrandall" title="Byt alle øvelser i blokken til tilfældige af samme slags">Tilfældig på alle</button><button class="quiet" type="button" data-act="exadd" title="Læg en øvelse mere i blokken; den kan skiftes bagefter">+ Tilføj øvelse</button>' : ''}<button class="quiet" type="button" data-act="lock" aria-pressed="${b.lock ? 'true' : 'false'}" title="Låste blokke bliver stående, når du laver et tilfældigt program">Lås</button>${body ? `<button class="quiet" type="button" data-act="fold" aria-expanded="${open ? 'true' : 'false'}">${open ? 'Skjul indhold' : 'Vis indhold'}</button>` : ''}<span class="spacer"></span><button class="ic" type="button" data-act="up" aria-label="Flyt ${n} op" ${b === flat()[0] ? 'disabled' : ''}>↑</button><button class="ic" type="button" data-act="down" aria-label="Flyt ${n} ned" ${b === flat().pop() ? 'disabled' : ''}>↓</button><button class="ic" type="button" data-act="del" aria-label="Fjern ${n}">×</button></div>
  </div></article>`;
}
function warmChooser(has) {
  const cards = warmCards();
  return `<p class="sec-note">${has ? 'Vælg en anden type. Den nuværende opvarmning bliver erstattet.' : 'Vælg en type. Ét tryk lægger en hel opvarmning ind, der passer til timens længde.'}</p><div class="wcards">${WARMS.map(([wt, n]) => {
    const bl = cards[wt]; if (!bl) return `<button class="wcard" type="button" disabled><b>${esc(n)}</b><span class="min">Kræver sjippetov</span></button>`;
    const sec = bl.reduce((a, b) => a + b.secs, 0) + Math.max(0, bl.length - 1) * BLK_BREAK;
    return `<button class="wcard" type="button" data-warm="${wt}"><b>${esc(n)}</b><span class="min">ca. ${tid(sec)}</span><ul>${bl.map(b => `<li data-rut="${esc(b.mid)}">${esc(BYID[b.mid].name)}</li>`).join('')}</ul></button>`;
  }).join('')}</div><div class="wlinks"><button class="quiet" type="button" data-act="add">Vælg selv rutiner</button>${has ? '<button class="quiet" type="button" data-act="keepwarm">Behold den nuværende</button>' : ''}</div>`;
}
function drawSections() {
  let h = '';
  /* 1. kategorierne i den rækkefølge, de står. Opvarmningen er en kategori som de andre; "Skift opvarmning" står på den første del */
  const w = secOf('warm'), last = prog.sections.length - 1;
  prog.sections.forEach((s, si) => {
    const n = esc(KBY[s.k].n), vaelg = s === w && warmOpen;
    h += `<section class="sec c-${s.cat}" data-k="${s.k}" data-si="${si}" aria-labelledby="sec-${si}"><header class="sec-h"><span class="grip sec-grip" data-drag="sec" title="Træk for at flytte kategorien op eller ned" aria-hidden="true">⋮⋮</span>${ico(s.k)}<h3 id="sec-${si}">${esc(sectionName(s))}</h3><span class="sec-meta"><b>${tid(s.work)}</b> fra ${mmss(s.start)} til ${mmss(s.end)}</span>${vaelg ? '' : `<span class="sec-acts">${s === w ? '<button class="btn sm" type="button" data-act="warmopen">Skift opvarmning</button>' : ''}<button class="btn sm" type="button" data-act="one" aria-label="Foreslå én rutine mere til ${n}">Forslag</button><button class="btn sm" type="button" data-act="add" aria-label="Vælg selv rutiner til ${n}">Vælg selv</button><button class="ic" type="button" data-act="sup" aria-label="Flyt ${n} op" ${si === 0 ? 'disabled' : ''}>↑</button><button class="ic" type="button" data-act="sdown" aria-label="Flyt ${n} ned" ${si === last ? 'disabled' : ''}>↓</button><button class="ic" type="button" data-act="sdel" aria-label="Fjern ${n} fra programmet">×</button></span>`}</header>`;
    if (vaelg) h += warmChooser(true);
    s.blocks.forEach((b, bi) => { h += blockHtml(s, b, bi); });
    h += '</section>';
  });
  /* 2. tilføj kategori */
  h += `<section class="addk" aria-labelledby="addk-h"><h3 id="addk-h">${isEmpty() ? 'Tilføj kategorier' : 'Tilføj mere'}</h3><p class="hint">Tryk på en kategori for at se rutinerne og vælge. Vil det gå stærkt, så tryk "Lad programmet vælge" i listen.</p><div class="kats">${KATS.map(K => {
    const ok = katOk(K.k), s = secOf(K.k), n = inKat(K.k).length, need = katNeeds(K.k).map(x => EQN[x].toLowerCase());
    const sub = !ok ? (need.length ? `Kræver ${need.join(' og ')}` : 'Intet passer til udstyret') : s ? `I programmet · tilføj flere` : `${n} ${n === 1 ? 'rutine' : 'rutiner'} at vælge imellem`;
    return `<button class="kat c-${K.cat}${s ? ' in' : ''}" type="button" data-kat="${K.k}" ${ok ? '' : 'disabled'}><span class="kat-i">${ico(K.k)}</span><span class="kat-t"><b>${esc(K.n)}</b><span>${esc(sub)}</span></span></button>`;
  }).join('')}</div></section>`;
  $('prog').innerHTML = h;
}
let draftPushT = 0;
function saveDraft() {
  if (isEmpty()) return;
  const d = { code: encode(prog), title: titleEdited ? prog.title : '' }, old = LS.get('draft', null);
  if (old && old.code === d.code && old.title === d.title) return;
  LS.set('draft', d); draftT = Date.now(); LS.set('draftT', draftT); draftFrom = '';
  clearTimeout(draftPushT); draftPushT = setTimeout(cloudPush, 1500);
}
function drawProg() {
  $('toast').hidden = true; /* en gammel Fortryd-knap må ikke overleve en ny ændring */
  layout(prog); prog.D = st.D;
  if (!titleEdited) prog.title = isEmpty() ? '' : autoTitle(prog);
  drawHero(); drawSections(); saveDraft();
}
function swapBlock(s, bi) {
  const b = s.blocks[bi], m = BYID[b.mid], used = new Set(idsOf(prog)), cur = b.secs / 60, r = rng(), u = subOf(m);
  /* Rollen følger med: en åbner i opvarmningen byttes med en anden åbner, en ekstra med en ekstra, en afslutter med en afslutter */
  const cls = (x) => s.k === 'warm' ? (x.wt === 'open' ? 'open' : x.wt === 'extra' ? 'extra' : 'main') : (x.role || 'k');
  const all = LIB.filter(x => katOf(x) === s.k && !x.temp && !isOff(x) && x.id !== 'w04' && x.id !== 'm11' && avail(x, st) && !used.has(x.id) && !(st.grp === '2' && x.grp === '3 & 3'));
  let pool = all.filter(x => cls(x) === cls(m));
  if (!pool.length) pool = all.filter(x => x.role !== 'close'); /* findes der ingen anden med samme rolle (fx den eneste åbner), tages hele kategorien */
  if (!pool.length) return toast('Der er ingen anden rutine at bytte til med det valgte udstyr.');
  const cands = orderPool(r, pool, ctx(), st, s.cat).map(x => mk(x, r, cur)).map(nb => ({ nb, d: Math.abs(nb.secs / 60 - cur), same: subOf(BYID[nb.mid]) === u ? 0 : 1 }));
  const close = cands.filter(c => c.d <= Math.max(1.5, cur * 0.3)).sort((a, c) => a.same - c.same);
  remember();
  const nb = (close[0] || cands.sort((a, c) => a.d - c.d)[0]).nb; nb.lock = b.lock; s.blocks[bi] = nb; drawProg();
  toast(`${m.name} er byttet til ${BYID[nb.mid].name} (${tid(nb.secs)}).`, 'Fortryd', undo);
}
/* s er en sektion eller en kategori. Er sektionen gået sammen med naboen, bruges kategorien ikke: så kald focusBlk i stedet. */
function focusSec(s, sel) {
  const root = secEl(s); if (!root) return;
  const el = (sel && root.querySelector(sel)) || root.querySelector('[data-act="one"]') || root.querySelector('[data-warm]') || root.querySelector('[data-act="add"]');
  if (el && !el.disabled) el.focus({ preventScroll: true });
}
const blkEl = (b) => { const i = flat().indexOf(b); return i < 0 ? null : document.querySelectorAll('#prog .blk')[i]; };
function focusBlk(b, sel) { const root = blkEl(b), el = root && (root.querySelector(sel + ':not(:disabled)') || root.querySelector('[data-act="up"]:not(:disabled),[data-act="down"]:not(:disabled)')); if (el) el.focus({ preventScroll: true }); }
const nearer = (el) => { if (!el) return; const r = el.getBoundingClientRect(); if (r.top < 8 || r.top > innerHeight - 120) scrollBy({ top: r.top - Math.min(140, innerHeight * .2), behavior: 'smooth' }); };
function moveSec(s, dir) {
  const i = prog.sections.indexOf(s), j = i + dir; if (j < 0 || j >= prog.sections.length) return;
  [prog.sections[i], prog.sections[j]] = [prog.sections[j], prog.sections[i]]; drawProg();
}
/* Træk og slip: en rutine kan trækkes i grebet ved klokkeslættet til en hvilken som helst plads i programmet, også ind mellem
   rutinerne i en anden kategori, og en kategori kan trækkes i grebet i overskriften. Mens man trækker, vises kun navnene (.drag-on),
   så hele programmet er til at overskue, og siden ruller selv ved kanterne. Pointer-events, så det virker med mus og finger;
   op/ned-knapperne gør det samme fra tastaturet. */
const DRAG = { on: false };
const dragEls = () => [...document.querySelectorAll(DRAG.kind === 'blk' ? '#prog .blk' : '#prog .sec')];
/* Fold sammen eller ud, og rul, så det, man holder i, bliver under fingeren (også når man tog fat langt nede i en lang rutine) */
function dragFold(on) {
  const y = DRAG.el.getBoundingClientRect().top; $('prog').classList.toggle('drag-on', on); if (!on && DRAG.to !== null) return;
  const r = DRAG.el.getBoundingClientRect(), ny = on ? Math.max(y, DRAG.y0 - r.height + 12) : y; scrollBy({ top: r.top - ny, behavior: 'instant' });
}
$('prog').addEventListener('pointerdown', (e) => {
  const h = e.target.closest('[data-drag]'); if (!h || e.button || DRAG.on) return;
  const kind = h.dataset.drag, el = h.closest(kind === 'blk' ? '.blk' : '.sec'); if (!el) return;
  Object.assign(DRAG, { on: true, kind, el, to: null, moved: false, id: e.pointerId, x: e.clientX, y: e.clientY, y0: e.clientY, raf: 0 });
  DRAG.from = dragEls().indexOf(el); h.setPointerCapture(e.pointerId); e.preventDefault();
});
function dragClear() { document.querySelectorAll('.drop-before,.drop-after').forEach(x => x.classList.remove('drop-before', 'drop-after')); }
function dragOver() {
  /* den nærmeste rutine (eller kategori) i højden; over midten = før, under midten = efter */
  const els = dragEls(), y = DRAG.y; let best = -1, bd = 160;
  els.forEach((x, i) => { const r = x.getBoundingClientRect(), d = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0; if (d < bd) { bd = d; best = i; } });
  dragClear(); DRAG.to = null; if (best < 0) return;
  const r = els[best].getBoundingClientRect(), after = y > r.top + r.height / 2, to = best + (after ? 1 : 0); if (to === DRAG.from || to === DRAG.from + 1) return;
  DRAG.to = to; els[best].classList.add(after ? 'drop-after' : 'drop-before');
}
function dragRul() {
  if (!DRAG.on) return; const kant = 90, o = DRAG.y < kant ? DRAG.y - kant : DRAG.y > innerHeight - kant ? DRAG.y - innerHeight + kant : 0;
  if (o) { scrollBy({ top: Math.max(-16, Math.min(16, o / 5)), behavior: 'instant' }); dragOver(); }
  DRAG.raf = requestAnimationFrame(dragRul);
}
$('prog').addEventListener('pointermove', (e) => {
  if (!DRAG.on || e.pointerId !== DRAG.id) return; DRAG.y = e.clientY;
  if (!DRAG.moved) { if (Math.abs(e.clientY - DRAG.y0) < 6) return; DRAG.moved = true; DRAG.el.classList.add('dragging'); dragFold(true); dragRul(); }
  dragOver();
});
function dragEnd(e) {
  if (!DRAG.on || (e && e.pointerId !== DRAG.id)) return; const { kind, from, to, moved } = DRAG; DRAG.on = false; cancelAnimationFrame(DRAG.raf); dragClear(); if (!moved) return;
  dragFold(false); DRAG.el.classList.remove('dragging'); if (to === null || (e && e.type === 'pointercancel')) return;
  remember();
  if (kind === 'blk') {
    const b = flat()[from]; moveBlocks(prog, from, to); drawProg(); nearer(blkEl(b)); focusBlk(b, '[data-act="up"]'); toast(`${BYID[b.mid].name} er flyttet.`, 'Fortryd', undo);
  } else {
    const [s] = prog.sections.splice(from, 1), b = s.blocks[0]; prog.sections.splice(to > from ? to - 1 : to, 0, s); drawProg();
    const el = blkEl(b); nearer(el && el.closest('.sec')); focusSec(prog.sections.find(x => x.blocks.includes(b)), '[data-act="sup"]'); toast(`${KBY[s.k].n} er flyttet.`, 'Fortryd', undo);
  }
}
$('prog').addEventListener('pointerup', dragEnd); $('prog').addEventListener('pointercancel', dragEnd);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && DRAG.on) { DRAG.to = null; dragEnd(); } });
$('prog').addEventListener('input', (e) => {
  const t = e.target; if (!t.dataset || t.dataset.tf === undefined) return; const art = t.closest('.blk'), s = secAt(t), b = s && s.blocks[+art.dataset.b], d = b && timeDef(b); if (!d) return;
  const pv = art.querySelector('[data-tprev]'); if (pv) pv.textContent = `Varighed: ${mmss(tSecs(timeRead(art, d), b.seed))} min.`;
});
$('prog').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.tf !== undefined) { e.preventDefault(); const ok = e.target.closest('.blk').querySelector('[data-act="timeok"]'); if (ok) ok.click(); } });
$('prog').addEventListener('click', (e) => {
  const kb = e.target.closest('[data-kat]'); if (kb) return openPicker(kb.dataset.kat);
  const wb = e.target.closest('[data-warm]'); if (wb) return pickWarm(wb.dataset.warm);
  const btn = e.target.closest('[data-act]'); if (!btn) return;
  const act = btn.dataset.act, k = btn.closest('.sec').dataset.k, s = secAt(btn);
  if (act === 'add') return openPicker(k, s);
  if (act === 'one') return addKat(k, true, s);
  if (act === 'warmopen') { warmOpen = true; WS.cache = null; drawSections(); return focusSec('warm', '[data-warm]'); }
  if (act === 'keepwarm') { warmOpen = false; drawSections(); return focusSec('warm', '[data-act="warmopen"]'); }
  if (act === 'sup' || act === 'sdown') { moveSec(s, act === 'sup' ? -1 : 1); return focusSec(prog.sections.find(x => x.blocks.includes(s.blocks[0])), `[data-act="${act}"]`); }
  if (act === 'sdel') { remember(); prog.sections = prog.sections.filter(x => x !== s); drawProg(); const nxt = document.querySelector('.kats [data-kat]'); if (nxt) nxt.focus({ preventScroll: true }); return toast(`${KBY[k].n} er fjernet fra programmet.`, 'Fortryd', undo); }
  const bi = +btn.closest('.blk').dataset.b; const b = s.blocks[bi];
  if (act === 'timer') return openTimer(b);
  if (act === 'time') { TOPEN = TOPEN === b ? null : b; drawProg(); return focusSec(s, TOPEN ? `.blk[data-b="${bi}"] [data-tf]` : `.blk[data-b="${bi}"] .blk-min`); }
  if (act === 'timeno') { TOPEN = null; drawProg(); return focusSec(s, `.blk[data-b="${bi}"] .blk-min`); }
  if (act === 'timeok') { const d = timeDef(b); if (!d) return; const n = timeRead(btn.closest('.blk'), d), was = b.secs; remember(); saveTempDef(s, bi, n); TOPEN = null; drawProg();
    focusSec(s, `.blk[data-b="${bi}"] .blk-min`); return toast(`${BYID[b.mid].name}: ${tid(was)} er ændret til ${tid(s.blocks[bi].secs)}`, 'Fortryd', undo); }
  if (act === 'exrand') { exRandom(s, bi, +btn.dataset.i, btn.dataset.p != null ? +btn.dataset.p : null); return focusSec(s, `.blk[data-b="${bi}"] [data-act="exrand"][data-i="${btn.dataset.i}"]${btn.dataset.p != null ? `[data-p="${btn.dataset.p}"]` : ''}`); }
  if (act === 'exrandall') { exRandomAll(s, bi); return focusSec(s, `.blk[data-b="${bi}"] [data-act="exrandall"]`); }
  if (act === 'exadd') { exAdd(s, bi); return focusSec(s, `.blk[data-b="${bi}"] [data-act="exadd"]`); }
  if (act === 'exswap') return openEditor({ mode: 'prog', s: prog.sections.indexOf(s), bi, slim: true, row: keyOf(+btn.dataset.i, btn.dataset.p != null ? +btn.dataset.p : null) });
  if (act === 'edit') return openEditor({ mode: 'prog', s: prog.sections.indexOf(s), bi, slim: true });
  if (act === 'swap') { swapBlock(s, bi); return focusSec(s, `.blk[data-b="${bi}"] [data-act="swap"]`); }
  if (act === 'del') { remember(); const i = flat().indexOf(b); s.blocks.splice(bi, 1); drawProg(); const fl = flat(); if (fl.length) focusBlk(fl[Math.min(i, fl.length - 1)], '[data-act="del"]'); return toast(`${BYID[b.mid].name} er fjernet.`, 'Fortryd', undo); }
  if (act === 'lock') b.lock = !b.lock;
  if (act === 'fold') b.open = !isOpen(b);
  if (act === 'mix') { const nb = build({ mid: b.mid, seed: rnd(), fit: b.fit }); nb.lock = b.lock; nb.open = b.open; s.blocks[bi] = nb; }
  if (act === 'up' || act === 'down') { const i = flat().indexOf(b); moveBlocks(prog, i, act === 'up' ? i - 1 : i + 2); drawProg(); nearer(blkEl(b)); return focusBlk(b, `[data-act="${act}"]`); } /* også forbi en anden kategori */
  drawProg(); focusSec(s, `.blk[data-b="${bi}"] [data-act="${act}"]`);
});

/* ---------- vælgeren: vælg rutiner i en kategori, med detaljer ved hover ---------- */
const PKR = { k: null, sec: null, q: '', f: 'any', u: 'all', open: null, cur: null };
const grpKey = (m) => m.grp === '2 & 2' ? '2' : m.grp === '3 & 3' ? '3' : 'hold';
const exTag = (n) => { const c = oevInfo(n); return `${DELN[c.del]} · ${TYPN[c.typ]}`; };
/* Øvelser med kropsdel og type, når blokken er en liste. Bruges i detaljerne og i blokkene. */
const exBtns = (n, i, p) => `<span class="exb"><button class="exbtn" type="button" data-act="exswap" data-i="${i}"${p != null ? ` data-p="${p}"` : ''} title="Vælg en anden øvelse" aria-label="Vælg en anden øvelse i stedet for ${esc(n)}">Skift</button><button class="exbtn" type="button" data-act="exrand" data-i="${i}"${p != null ? ` data-p="${p}"` : ''} title="Byt til en tilfældig øvelse af samme slags" aria-label="Byt ${esc(n)} til en tilfældig øvelse af samme slags">Tilfældig</button></span>`;
function listWithTags(items, two, cx) { return `<ol class="tagl${two && items.length > 5 ? ' two' : ''}">${items.map((x, i) => { const n = nm(x); return `<li><span data-ex="${esc(n)}">${esc(n)}</span> ${playBtn(n)}<span class="et">${esc(exTag(n))}</span>${cx ? exBtns(n, i) : ''}</li>`; }).join('')}</ol>`; }
function detailHtml(id) {
  const m = BYID[id], base = BASE[id], v = base.inst.view, k = katOf(m), u = subName(k, subOf(m)), needs = (m.needs || []).filter(x => x !== m.cat).map(x => EQN[x]);
  const facts = [['Underkategori', u], ['Makkerformat', m.grp], ['Varighed', `ca. ${tid(base.min * 60)}`], ['Tid', base.inst.timing], ['Udstyr', needs.length ? needs.join(', ') : 'Intet ud over ' + (m.cat === 'plet' ? 'plethandsker' : m.cat === 'bag' ? 'sandsæk' : 'kropsvægt')]].filter(x => x[1]);
  let body = v.t === 'list' ? listWithTags(v.items, false) : v.t === 'groups' ? v.groups.map(g => `<p class="grp-h">${esc(g.h)}</p>${listWithTags(g.items, false)}`).join('') : viewHtml(v);
  const typs = {}; (v.t === 'list' ? v.items : v.t === 'groups' ? v.groups.flatMap(g => g.items) : []).forEach(x => { const t = classify(nm(x), '').typ; typs[t] = (typs[t] || 0) + 1; });
  const mix = Object.entries(typs).sort((a, b) => b[1] - a[1]).map(([t, c]) => `${c} ${TYPN[t].toLowerCase()}`).join(', ');
  return `<h3>${esc(m.name)}</h3><dl>${facts.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}${mix ? `<dt>Øvelsestyper</dt><dd>${esc(mix)}</dd>` : ''}</dl>${base.setup ? `<p>${esc(base.setup)}</p>` : ''}${pkMapHtml(m, base.inst)}<p class="lab">${m.rand ? 'Eksempel. Øvelserne trækkes på ny hver gang' : 'Indhold'}</p>${body}<p class="hint">Når rutinen er lagt ind, kan du trykke "Vælg øvelser" og selv bestemme øvelserne eller lade programmet trække dem efter kropsdel og type.</p>`;
}
/* Salkort i vælgerens detaljefelt: plantegningen tegnes med SK og holdes i bevægelse, så længe feltet viser den samme rutine. */
let PKMAP = { scene: null, raf: 0, t0: 0 };
function pkMapHtml(m, inst) { let scene = null; try { scene = SK.scene(m, inst); } catch (e) { scene = null; } PKMAP.scene = scene; if (!scene) return ''; return `<div class="pk-map">${SK.svg(scene, 0, 420)}<p class="pk-mapc">${esc(scene.note)}</p></div>`; }
function pkMapRun() {
  if (PKMAP.raf) cancelAnimationFrame(PKMAP.raf); PKMAP.raf = 0; PKMAP.t0 = performance.now();
  const box = $('pk-detail'), sc = PKMAP.scene; if (!sc || !sc.paths.length || reduceMotion()) return;
  let sidst = 0; const loop = (now) => { const holder = box.querySelector('.pk-map'); if (!holder || !$('picker').open || PKMAP.scene !== sc) { PKMAP.raf = 0; return; } if (now - sidst > 31) { sidst = now; holder.firstChild.outerHTML = SK.svg(sc, (now - PKMAP.t0) / 1000, 420); } PKMAP.raf = requestAnimationFrame(loop); };
  PKMAP.raf = requestAnimationFrame(loop);
}
function showDetail(id) { if (!id || PKR.cur === id || !BYID[id]) return; PKR.cur = id; $('pk-detail').innerHTML = detailHtml(id); $('pk-detail').scrollTop = 0; pkMapRun(); }
function openPicker(k, sec) {
  PKR.k = k; PKR.sec = sec || null; PKR.q = ''; PKR.f = 'any'; PKR.u = 'all'; PKR.open = null; PKR.cur = null; $('pk-q').value = '';
  $('pk-h').innerHTML = ico(k) + esc(KBY[k].n);
  const list = inKat(k), kinds = new Set(list.map(grpKey));
  const opts = [['any', 'Alle formater'], ['2', '2 & 2'], ['3', '3 & 3'], ['hold', 'Hele holdet']].filter(o => o[0] === 'any' || kinds.has(o[0]));
  $('pk-f').hidden = kinds.size < 2;
  $('pk-f').innerHTML = opts.map(([v, n]) => `<label for="pkf-${v}"><input type="radio" name="pkf" id="pkf-${v}" value="${v}" ${v === 'any' ? 'checked' : ''}><span>${n}</span></label>`).join('');
  const us = [...KBY[k].u.map(x => x[0]), 'egen'].filter(u => list.some(m => subOf(m) === u));
  $('pk-u').hidden = us.length < 2;
  $('pk-u').innerHTML = [['all', 'Alle'], ...us.map(u => [u, subName(k, u)])].map(([v, n]) => `<label for="pku-${v}"><input type="radio" name="pku" id="pku-${v}" value="${v}" ${v === 'all' ? 'checked' : ''}><span>${esc(n)}</span></label>`).join('');
  $('pk-auto').textContent = k === 'warm' && !secOf('warm') ? 'Lad programmet vælge en hel opvarmning' : 'Lad programmet vælge';
  $('pk-detail').innerHTML = '<p class="hint">Hold musen over en rutine, eller gå til den med tastaturet, for at se, hvad den indeholder.</p>';
  drawPickerList(); $('picker').showModal(); $('pk-scroll').scrollTop = 0;
  const first = $('pk-list').querySelector('[data-pk]'); if (first) showDetail(first.dataset.pk);
}
function drawPickerList() {
  const k = PKR.k, used = new Set(idsOf(prog)), s = secOf(k), q = PKR.q.trim().toLowerCase(), us = [...KBY[k].u.map(x => x[0]), 'egen'];
  $('pk-sum').textContent = `${s ? tid(workOf(k)) : "0 min."} i kategorien. Hele programmet er på ${mins(prog.total)} af ${st.D} min.`;
  const hit = inKat(k).filter(m => (PKR.f === 'any' || grpKey(m) === PKR.f) && (PKR.u === 'all' || subOf(m) === PKR.u) && (!q || (m.name + ' ' + BASE[m.id].setup + ' ' + m.grp).toLowerCase().includes(q)))
    .sort((a, b) => (avail(b, st) - avail(a, st)) || a.name.localeCompare(b.name, 'da'));
  const row = (m) => {
    const ok = avail(m, st), inP = used.has(m.id), base = BASE[m.id], miss = (m.needs || []).filter(x => !st.eq[x]).map(x => EQN[x].toLowerCase()), open = PKR.open === m.id;
    const tags = [m.grp, `ca. ${tid(base.min * 60)}`, ...(m.needs || []).filter(x => x !== KBY[k].cat && x !== k).map(x => EQN[x]), ...(m.custom ? ['Egen blok'] : m.over ? ['Tilpasset'] : [])];
    const btns = inP ? `<button class="btn sm" type="button" data-pk-ex="${m.id}">Vælg øvelser</button><button class="btn sm" type="button" data-pk-rm="${m.id}" aria-label="Fjern ${esc(m.name)} fra programmet">Fjern</button>` : `<button class="btn sm solid" type="button" data-pk-add="${m.id}" aria-label="Tilføj ${esc(m.name)}" ${ok ? '' : 'disabled'}>Tilføj</button>`;
    return `<li class="pk-row${inP ? ' in' : ''}${ok ? '' : ' na'}" data-pk="${m.id}" tabindex="-1"><div><p class="pk-name">${esc(m.name)}</p><p class="pk-meta">${tags.map(x => `<span class="tag">${esc(x)}</span>`).join('')}</p>${base.setup ? `<p class="pk-desc">${esc(base.setup)}</p>` : ''}${ok ? '' : `<p class="pk-miss">Kræver ${esc(miss.join(' og '))}, som er slået fra under Udstyr i salen.</p>`}<button class="quiet pk-more-btn" type="button" data-pk-more="${m.id}" aria-expanded="${open}">${open ? 'Skjul detaljer' : 'Vis detaljer'}</button>${open ? `<div class="pk-more">${detailHtml(m.id)}</div>` : ''}</div><div class="pk-btns">${btns}</div></li>`;
  };
  let h = '';
  if (!hit.length) h = '<li class="pk-none">Ingen rutiner passer til søgningen. Du kan bygge din egen blok herunder.</li>';
  else if (PKR.u === 'all' && us.filter(u => hit.some(m => subOf(m) === u)).length > 1) us.forEach(u => { const g = hit.filter(m => subOf(m) === u); if (g.length) h += `<li class="pk-sub">${esc(subName(k, u))}</li>` + g.map(row).join(''); });
  else h = hit.map(row).join('');
  const sc = $('pk-scroll'), y = sc.scrollTop; $('pk-list').innerHTML = h; sc.scrollTop = y;
}
$('pk-q').addEventListener('input', (e) => { PKR.q = e.target.value; drawPickerList(); });
$('pk-f').addEventListener('change', (e) => { PKR.f = e.target.value; drawPickerList(); });
$('pk-u').addEventListener('change', (e) => { PKR.u = e.target.value; $('pk-scroll').scrollTop = 0; drawPickerList(); });
$('pk-list').addEventListener('mouseover', (e) => { const r = e.target.closest('[data-pk]'); if (r) showDetail(r.dataset.pk); });
$('pk-list').addEventListener('focusin', (e) => { const r = e.target.closest('[data-pk]'); if (r) showDetail(r.dataset.pk); });
/* Den del af kategorien, vælgeren blev åbnet fra, hvis den stadig findes */
const pkSec = () => prog.sections.includes(PKR.sec) ? PKR.sec : null;
const blockOf = (id) => { for (let si = 0; si < prog.sections.length; si++) { const bi = prog.sections[si].blocks.findIndex(b => b.mid === id); if (bi >= 0) return { s: si, bi }; } return null; };
function chooseExercises(id) { const at = blockOf(id); if (!at) return; if ($('picker').open) $('picker').close(); openEditor({ mode: 'prog', ...at, slim: true }); }
$('pk-list').addEventListener('click', (e) => {
  const mo = e.target.closest('[data-pk-more]'); if (mo) { PKR.open = PKR.open === mo.dataset.pkMore ? null : mo.dataset.pkMore; drawPickerList(); const again = document.querySelector(`[data-pk-more="${mo.dataset.pkMore}"]`); if (again) again.focus({ preventScroll: true }); return; }
  const ex = e.target.closest('[data-pk-ex]'); if (ex) return chooseExercises(ex.dataset.pkEx);
  const a = e.target.closest('[data-pk-add]'), r = e.target.closest('[data-pk-rm]'); if (!a && !r) return;
  const id = a ? a.dataset.pkAdd : r.dataset.pkRm;
  if (a) { const s = pkSec() || ensureSec(PKR.k), nb = build({ mid: id, seed: rnd(), fit: 0 }); placeBlocks(s, [nb]); if (PKR.k === 'warm') warmOpen = false; TOPEN = nb; /* tiden kan justeres med det samme */ }
  else prog.sections.forEach(s => { s.blocks = s.blocks.filter(x => x.mid !== id); });
  drawProg(); drawPickerList();
  const again = document.querySelector(`[data-pk="${id}"] .pk-btns button`); if (again) again.focus({ preventScroll: true });
});
$('pk-auto').addEventListener('click', () => { const k = PKR.k, s = pkSec(); $('picker').close(); addKat(k, !!secOf(k), s); });
$('pk-new').addEventListener('click', () => { const k = PKR.k; $('picker').close(); openEditor({ mode: 'new', kat: k, addTo: true }); });
$('pk-close').addEventListener('click', () => $('picker').close());
$('picker').addEventListener('click', (e) => { if (e.target === $('picker')) $('picker').close(); });
$('picker').addEventListener('close', () => { if (!$('ed').hidden) return; const root = secEl(pkSec() || PKR.k), el = (root && root.querySelector('[data-act="add"]')) || document.querySelector(`[data-kat="${PKR.k}"]`); if (el) el.focus({ preventScroll: true }); });

/* ---------- kopiér, gem, åbn ---------- */
let toastT = 0;
function toast(msg, label, fn) {
  const t = $('toast'); t.textContent = msg; t.hidden = false;
  if (label) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.addEventListener('click', () => { t.hidden = true; fn(); }); t.appendChild(b); }
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, label ? 9000 : 3200);
}
function markUsed() { const ids = idsOf(prog), key = ids.join(','); if (hist.some(h => h.join(',') === key)) return; hist = [ids, ...hist].slice(0, 4); histT = Date.now(); LS.set('hist', hist); LS.set('histT', histT); cloudPush(); }
async function copyText() {
  if (isEmpty()) return;
  const txt = toText(prog); markUsed();
  try { await navigator.clipboard.writeText(txt); toast('Kopieret. Sæt det ind i OneNote.'); }
  catch (e) { $('modal-text').value = txt; $('modal').showModal(); $('modal-text').focus(); $('modal-text').select(); }
}
$('modal-close').addEventListener('click', () => $('modal').close());
function saveProg() {
  if (isEmpty()) return;
  const code = encode(prog), ex = saved.find(x => x.code === code);
  if (ex) { ex.title = prog.title; ex.ts = Date.now(); } else saved.unshift({ id: Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), title: prog.title, D: prog.D, total: prog.total, code, ts: Date.now() });
  saved = saved.slice(0, 60); persist(); markUsed(); drawSaved(); toast(ex ? 'Programmet er opdateret.' : 'Programmet er gemt.');
}
function persist() { LS.set('saved', saved); LS.set('deleted', deleted); cloudPush(); }
const dateFmt = (ts) => { try { return new Date(ts).toLocaleDateString('da-DK', { day: 'numeric', month: 'short' }); } catch (e) { return ''; } };
function drawSaved() {
  $('saved-list').innerHTML = saved.length ? saved.map(x => `<li><button class="link" type="button" data-open="${esc(x.id)}">${esc(x.title)}</button><span class="meta">${x.D} min., gemt ${dateFmt(x.ts)}</span><button class="btn sm rm" type="button" data-rm="${esc(x.id)}" aria-label="Slet ${esc(x.title)}">Slet</button></li>`).join('') : '<li><span class="meta">Ingen gemte programmer endnu. Tryk "Gem program" på en træning, du vil køre igen.</span></li>';
}
function openCode(code, title) {
  const sp = splitCode(code); code = sp.code;
  if (sp.defs.length) { /* blokke fra en delingskode lægges i egne blokke (samme id erstattes), før koden læses */ sp.defs.forEach(d => { custom = custom.filter(c => c.id !== d.id); custom.push(d); }); saveLib(); }
  const p = decode(code); if (!p || !p.sections.length) return toast('Koden kunne ikke læses. Tjek, at hele koden er kommet med.');
  const had = !isEmpty(); if (had) remember();
  prevIds = new Set(idsOf(prog)); prog = p; warmOpen = false;
  if (DURS.includes(p.D) && p.D !== st.D) { st.D = p.D; LS.set('st', st); WS.cache = null; drawSettings(); }
  if (title) { prog.title = title; titleEdited = true; } else titleEdited = false;
  if (view !== 'prog') goView('prog');
  drawProg(); toTop();
  if (had) toast('Programmet er åbnet i stedet for det, du havde.', 'Fortryd', undo);
}
$('saved-list').addEventListener('click', (e) => {
  const o = e.target.closest('[data-open]'), r = e.target.closest('[data-rm]');
  if (o) { const x = saved.find(y => y.id === o.dataset.open); if (x) openCode(x.code, x.title); }
  if (r) { saved = saved.filter(y => y.id !== r.dataset.rm); deleted = [r.dataset.rm, ...deleted].slice(0, 100); persist(); drawSaved(); }
});
/* Gem til fil og hent fra fil: gemte programmer, egne blokke og egne øvelser som én JSON-fil, så de kan flyttes mellem enheder
   uden Google-konto eller gemmes som sikkerhedskopi. Download er ikke tilladt inde i artifacten, så der skjules knapperne. */
const antal = (n, en, fl) => `${n} ${n === 1 ? en : fl}`;
function fileExport() {
  const data = { app: 'bokseprogram', v: 1, ts: Date.now(), saved, custom, pref, ovx };
  const name = `bokseprogram-${new Date().toISOString().slice(0, 10)}.json`;
  try {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast(`${antal(saved.length, 'program', 'programmer')}, ${antal(custom.length, 'blok', 'blokke')} og ${antal(Object.keys(ovx).length, 'øvelse', 'øvelser')} er gemt i filen ${name}.`);
  } catch (e) { toast('Filen kunne ikke gemmes i denne browser.'); }
}
function fileImport(text) {
  let d; try { d = JSON.parse(text); } catch (e) { d = null; }
  if (!d || d.app !== 'bokseprogram' || !Array.isArray(d.saved)) return toast('Filen kunne ikke læses. Vælg en fil, der er gemt med "Gem til fil".');
  const before = { saved: saved.slice(), deleted: deleted.slice(), custom: custom.slice(), pref: { ...pref }, ovx: { ...ovx } };
  const codes = new Set(saved.map(x => x.code)), ids = new Set(saved.map(x => x.id)); let np = 0, nb = 0, no = 0;
  d.saved.forEach(x => { if (!x || !x.code || codes.has(x.code)) return; const id = x.id && !ids.has(x.id) ? x.id : Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
    saved.push({ id, title: x.title || 'Program', D: x.D || 60, total: x.total || 0, code: x.code, ts: x.ts || Date.now() }); codes.add(x.code); ids.add(id); np++; });
  saved.sort((a, b) => (b.ts || 0) - (a.ts || 0)); deleted = deleted.filter(id => !ids.has(id));
  (Array.isArray(d.custom) ? d.custom : []).forEach(c => { if (!c || !c.id) return; custom = custom.filter(x => x.id !== c.id); custom.push(c); nb++; });
  if (d.pref && typeof d.pref === 'object') pref = { ...pref, ...d.pref };
  if (d.ovx && typeof d.ovx === 'object') Object.entries(d.ovx).forEach(([k, o]) => { if (o && typeof o === 'object') { ovx[k] = o; no++; } });
  persist(); LS.set('ovx', ovx); setOvx(ovx); IDX = null; saveLib(); drawSaved();
  const undoFile = () => { saved = before.saved; deleted = before.deleted; custom = before.custom; pref = before.pref; ovx = before.ovx; persist(); LS.set('ovx', ovx); setOvx(ovx); IDX = null; saveLib(); drawSaved(); toast('Det hentede er fjernet igen.'); };
  toast(np || nb || no ? `Hentet fra filen: ${antal(np, 'nyt program', 'nye programmer')}, ${antal(nb, 'blok', 'blokke')} og ${antal(no, 'øvelse', 'øvelser')}.` : 'Alt i filen var der allerede.', np || nb || no ? 'Fortryd' : null, np || nb || no ? undoFile : null);
}
$('filebar').hidden = !!window.claude;
$('btn-export').addEventListener('click', fileExport);
$('btn-import').addEventListener('click', () => { $('file-in').value = ''; $('file-in').click(); });
$('file-in').addEventListener('change', () => { const f = $('file-in').files[0]; if (!f) return; const r = new FileReader(); r.onload = () => fileImport(String(r.result || '')); r.onerror = () => toast('Filen kunne ikke læses.'); r.readAsText(f); });
$('codeform').addEventListener('submit', (e) => { e.preventDefault(); const v = $('code').value.replace(/^.*?(BX1-)/s, '$1').trim(); if (v) openCode(v); });
/* Delingskode: programkoden plus de egne og ændrede blokke, programmet bruger, så en kollega kan åbne det komplet.
   Format: BX1-… |D.<base64url af JSON-liste med blokdefinitioner>. Åbn programkode forstår begge dele. */
const b64u = { enc: (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), dec: (s) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)))) };
function shareCode() {
  const ids = [...new Set(prog.sections.flatMap(s => s.blocks.map(b => b.mid)))], defs = custom.filter(c => ids.includes(c.id));
  return encode(prog) + (defs.length ? '|D.' + b64u.enc(JSON.stringify(defs)) : '');
}
function splitCode(code) {
  const i = code.indexOf('|D.'); if (i < 0) return { code, defs: [] };
  let defs = []; try { defs = JSON.parse(b64u.dec(code.slice(i + 3).trim())); } catch (e) { defs = []; }
  return { code: code.slice(0, i).trim(), defs: Array.isArray(defs) ? defs.filter(d => d && d.id && !BUILTIN_IDS.has(d.id)) : [] };
}
async function copyShare() {
  if (isEmpty()) return; const txt = shareCode();
  try { await navigator.clipboard.writeText(txt); toast('Delingskode kopieret. Send den til en kollega, som sætter den ind under "Åbn programkode".'); }
  catch (e) { $('modal-text').value = txt; $('modal').showModal(); $('modal-text').focus(); $('modal-text').select(); }
}
$('btn-share').addEventListener('click', copyShare);

/* ---------- gemte programmer og egne blokke på tværs af enheder (hvis siden har fået lov) ---------- */
let cloudRef = null, writing = false, dirty = false;
/* Lageret på nettet. To kilder med samme lille grænseflade (get() → { exists, data() }, set(obj)):
   1) Claude-kontoen inde i artifacten (window.claude). 2) Google Drive (programmets egen app-mappe), når siden ligger på en webadresse. */
async function claudeRef() {
  try {
    if (!window.claude || !window.claude.use) return null;
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return null;
    const uid = await user.id(); if (!uid) return null;
    return db.doc('data/users/' + uid + '/bokseprogram');
  } catch (e) { return null; }
}
async function cloudInit() {
  const ref = await claudeRef();
  if (ref) { await cloudMerge(ref, 'Gemte programmer, egne blokke og den træning, du er i gang med, følger din Claude-konto, så de også ligger på telefonen.'); return; }
  gdInit();
}
async function cloudMerge(ref, note) {
  try {
    const snap = await ref.get(); const d = snap.exists ? (snap.data() || {}) : {};
    const del = [...new Set([...(deleted || []), ...(d.deleted || [])])].slice(0, 100); const map = new Map();
    [...(d.saved || []), ...saved].forEach(x => { const o = map.get(x.id); if (!o || (x.ts || 0) > (o.ts || 0)) map.set(x.id, { ...x }); });
    const merged = [...map.values()].filter(x => !del.includes(x.id)).sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 60);
    const changed = JSON.stringify(merged) !== JSON.stringify(d.saved || []) || del.length !== (d.deleted || []).length;
    if ((d.histT || 0) > histT && Array.isArray(d.hist)) { hist = d.hist.map(h => typeof h === 'string' ? h.split(',') : h); histT = d.histT; LS.set('hist', hist); LS.set('histT', histT); }
    saved = merged; deleted = del; LS.set('saved', saved); LS.set('deleted', deleted); cloudRef = ref; drawSaved();
    if ((d.customT || 0) > customT && typeof d.customJson === 'string') { try { custom = JSON.parse(d.customJson) || []; pref = d.pref || {}; customT = d.customT; LS.set('custom', custom); LS.set('pref', pref); LS.set('customT', customT); if (typeof d.ovxJson === 'string') { ovx = JSON.parse(d.ovxJson) || {}; LS.set('ovx', ovx); setOvx(ovx); IDX = null; } applyLib(); } catch (e) { /* behold lokale blokke */ } }
    if ((d.draftT || 0) > draftT) {
      /* Nyere kladde fra en anden enhed: tag den. Er der et program i gang her, så spørg med en besked i stedet for at erstatte. */
      draftT = d.draftT; LS.set('draftT', draftT); LS.set('draft', d.draft || null); draft = null;
      if (d.draft && d.draft.code) { const p = decode(d.draft.code); if (p && p.sections.length) { draft = { code: d.draft.code, title: d.draft.title || '', name: d.draft.title || p.title, total: p.total }; draftFrom = 'din anden enhed'; } }
      if (isEmpty()) drawProg(); else if (draft && draft.code !== encode(prog)) toast(`Nyere kladde fra din anden enhed: ${draft.name}`, 'Åbn', () => openCode(draft.code, draft.title));
    }
    $('sync-note').textContent = note;
    if (changed || histT > (d.histT || 0) || customT > (d.customT || 0) || draftT > (d.draftT || 0)) cloudPush();
  } catch (e) { cloudRef = null; if (gd.on) gdFail(e); }
}
async function cloudPush() {
  if (!cloudRef) return; if (writing) { dirty = true; return; } writing = true;
  try { await cloudRef.set({ v: 3, saved, deleted, hist: hist.map(h => h.join(',')), histT, customJson: JSON.stringify(custom), pref, customT, ovxJson: JSON.stringify(ovx), draft: LS.get('draft', null), draftT }); }
  catch (e) { cloudRef = null; if (gd.on) gdFail(e); else $('sync-note').textContent = 'Gemmes i denne browser.'; }
  writing = false; if (dirty) { dirty = false; cloudPush(); }
}

/* ---------- Google Drive ---------- */
/* Login med Google (Google Identity Services, token-model) og én fil, bokseprogram.json, i programmets skjulte app-mappe på brugerens Drive.
   Virker kun, når siden ligger på http(s) (fx GitHub Pages) og ikke inde i artifacten. Fra en fil på disken skjules knappen.
   Tilladelsen drive.appdata giver kun adgang til programmets egen mappe, ikke til resten af brugerens Drive. */
const GCLIENT = '198846036015-s61kaap9keeua6u51nt1c11h4g0vc4m3.apps.googleusercontent.com';
const gd = { on: false, tok: null, exp: 0, fileId: LS.get('gfile', ''), client: null, loading: null };
const gdPossible = () => /^https?:$/.test(location.protocol) && !(window.claude && window.claude.use) && !!GCLIENT;
function gdNote(t) { $('gsign-note').textContent = t || ''; }
function gdButton() { const b = $('btn-gsign'); $('gsign').hidden = !gdPossible(); b.textContent = gd.on ? 'Log ud af Google' : 'Log ind med Google'; }
function gdInit() {
  if (!gdPossible()) return; gdButton();
  const t = LS.get('gtok', null);
  if (t && t.tok && t.exp > Date.now() + 60000) { gd.tok = t.tok; gd.exp = t.exp; gdConnect(); }
  else if (LS.get('gauth', 0)) { gdNote('Log ind igen for at hente og gemme på Google Drive.'); $('sync-note').textContent = 'Gemmes i denne browser, til du er logget ind på Google.'; }
}
function gdScript() {
  if (window.google && window.google.accounts) return Promise.resolve();
  if (gd.loading) return gd.loading;
  gd.loading = new Promise((ok, fail) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = ok; s.onerror = () => fail(new Error('Google-script')); document.head.appendChild(s); });
  return gd.loading;
}
async function gdLogin() {
  try { await gdScript(); } catch (e) { gdNote('Kunne ikke hente Googles login. Tjek netforbindelsen.'); return; }
  if (!gd.client) gd.client = google.accounts.oauth2.initTokenClient({ client_id: GCLIENT, scope: 'https://www.googleapis.com/auth/drive.appdata',
    callback: (r) => { if (!r || !r.access_token) { gdNote('Login blev afbrudt.'); return; } gd.tok = r.access_token; gd.exp = Date.now() + ((+r.expires_in || 3600) - 60) * 1000; LS.set('gtok', { tok: gd.tok, exp: gd.exp }); LS.set('gauth', 1); gdNote(''); gdConnect(); },
    error_callback: (e) => { gdNote(e && e.type === 'popup_closed' ? 'Login blev lukket.' : 'Login mislykkedes. Prøv igen.'); } });
  gd.client.requestAccessToken({ prompt: LS.get('gauth', 0) ? '' : 'consent' });
}
function gdLogout() {
  try { if (gd.tok && window.google) google.accounts.oauth2.revoke(gd.tok, () => {}); } catch (e) { /* ligegyldigt */ }
  gd.on = false; gd.tok = null; gd.exp = 0; cloudRef = null; LS.set('gtok', null); LS.set('gauth', 0); LS.set('gfile', ''); gd.fileId = '';
  $('sync-note').textContent = 'Gemmes i denne browser.'; gdNote(''); gdButton();
}
async function gdFetch(url, opt) {
  if (!gd.tok || gd.exp < Date.now()) throw new Error('auth');
  const r = await fetch(url, { ...opt, headers: { ...(opt && opt.headers || {}), Authorization: 'Bearer ' + gd.tok } });
  if (r.status === 401 || r.status === 403) throw new Error('auth');
  if (!r.ok) throw new Error('drive ' + r.status);
  return r;
}
const GAPI = 'https://www.googleapis.com/drive/v3/files', GUP = 'https://www.googleapis.com/upload/drive/v3/files';
async function gdFind() {
  if (gd.fileId) return gd.fileId;
  const r = await gdFetch(GAPI + "?spaces=appDataFolder&fields=files(id,name)&q=" + encodeURIComponent("name='bokseprogram.json'")); const j = await r.json();
  gd.fileId = j.files && j.files[0] ? j.files[0].id : ''; if (gd.fileId) LS.set('gfile', gd.fileId); return gd.fileId;
}
function gdRef() {
  return {
    get: async () => { const id = await gdFind(); if (!id) return { exists: false, data: () => ({}) }; const r = await gdFetch(GAPI + '/' + id + '?alt=media'); let d = {}; try { d = await r.json(); } catch (e) { d = {}; } return { exists: true, data: () => d }; },
    set: async (d) => { const body = JSON.stringify(d), id = await gdFind();
      if (id) { try { await gdFetch(GUP + '/' + id + '?uploadType=media', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body }); return; } catch (e) { if (String(e.message).includes('404')) { gd.fileId = ''; LS.set('gfile', ''); } else throw e; } }
      const bound = 'bx' + Date.now().toString(36), meta = JSON.stringify({ name: 'bokseprogram.json', parents: ['appDataFolder'] });
      const mp = `--${bound}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${bound}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${bound}--`;
      const r = await gdFetch(GUP + '?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + bound }, body: mp }); const j = await r.json(); gd.fileId = j.id || ''; if (gd.fileId) LS.set('gfile', gd.fileId); }
  };
}
async function gdConnect() { gd.on = true; gdButton(); await cloudMerge(gdRef(), 'Gemte programmer, egne blokke og den træning, du er i gang med, ligger på din Google Drive, så de også er på telefonen.'); if (cloudRef) gdNote(''); }
function gdFail(e) {
  cloudRef = null;
  if (String(e && e.message) === 'auth') { gd.tok = null; gd.exp = 0; LS.set('gtok', null); gdNote('Log ind igen for at hente og gemme på Google Drive.'); $('sync-note').textContent = 'Gemmes i denne browser, til du er logget ind på Google.'; toast('Google Drive: log ind igen for at gemme.', 'Log ind', gdLogin); }
  else { gdNote('Google Drive svarede ikke. Prøv igen om lidt.'); $('sync-note').textContent = 'Gemmes i denne browser.'; }
}
$('btn-gsign').addEventListener('click', () => { if (gd.on || (LS.get('gauth', 0) && gd.tok)) gdLogout(); else gdLogin(); });

/* ---------- slaget ved klik ---------- */
/* Knappen klemmes sammen og fjedrer tilbage (klassen hit), og fra fingeren springer gnister og en stødbølge i et lag øverst på siden. */
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest && e.target.closest('.btn, .kat, .wcard, .tab, .ic, .tbtn, .seg span, .chips span'); if (!el || el.disabled || reduceMotion()) return;
  el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 800);
  const fx = document.getElementById('fx'); if (!fx) return; const big = el.matches('.btn.primary, .tbtn.big, .kat, .wcard');
  const ring = document.createElement('i'); ring.className = 'fx-ring'; ring.style.left = e.clientX + 'px'; ring.style.top = e.clientY + 'px'; fx.appendChild(ring);
  const n = big ? 10 : 6; for (let i = 0; i < n; i++) { const sp = document.createElement('i'); sp.className = 'fx-spark'; const a = Math.round(i * 360 / n + (Math.random() - .5) * 30), d = Math.round((big ? 70 : 44) + Math.random() * 40);
    sp.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;--a:${a}deg;--d:${d}px;--fxc:${Math.random() < .25 ? '#19D3FF' : '#C8FF00'}`; fx.appendChild(sp); }
  setTimeout(() => { ring.remove(); fx.querySelectorAll('.fx-spark').forEach(x => { if (Date.now() - (+x.dataset.t || 0) > 0) x.remove(); }); }, 950);
}, { passive: true });

/* ---------- partikler bagerst ---------- */
/* To canvas: #bgglow er tre store, bløde lysskyer tegnet meget småt (1/10) og strakt op af browseren, så de næsten intet koster.
   #bgdots har tre lag: 1) lysprikker i grøn og cyan, der svæver opad og forbindes med linjer, når de er tæt på,
   2) store slørede lyskugler (bokeh), der driver langsomt skråt hen over, 3) kameraglimt som i en hal.
   Tegnes med ca. 30 billeder i sekundet. Holder pause, når fanen er skjult, eller et vindue, editoren eller timeren er åben.
   Kan maskinen ikke følge med, sættes farten ned og til sidst står baggrunden stille (level). Reduceret bevægelse: kun stille lysskyer. */
(function bgDots() {
  const c = document.getElementById('bgdots'), gc = document.getElementById('bgglow'); if (!c || !gc) return; const gx = gc.getContext('2d');
  /* lysskyerne: [x, y, vandring x, y (andele af bredde/højde), radius (af bredden), skala fra/til, sek. pr. vej, åndedræt sek., farve, styrke] */
  const SKY = [[.12, .06, 0, .16, .12, .32, 1, 1.18, 32, 9, '200,255,0', .2], [.93, .29, .16, -.14, -.16, .29, 1.1, .92, 40, 11, '25,211,255', .17], [.49, .05, 1, -.18, -.1, .23, 1, 1.25, 48, 13, '200,255,0', .12]];
  function glow(t) { const w = gc.width, h = gc.height; gx.clearRect(0, 0, w, h);
    for (const [x, yw, yh, dx, dy, r, s0, s1, dur, br, f, a] of SKY) { const k = .5 - .5 * Math.cos(t / 1000 / dur * Math.PI), al = a * (.775 - .175 * Math.cos(t / 1000 / br * Math.PI * 2)), X = (x + dx * k) * w, Y = yw * w + (yh + dy * k) * h, R = r * (s0 + (s1 - s0) * k) * w;
      const g = gx.createRadialGradient(X, Y, 0, X, Y, R); [[0, .92], [.25, .7], [.5, .38], [.75, .12], [1, 0]].forEach(([p, q]) => g.addColorStop(p, `rgba(${f},${(al * q).toFixed(4)})`)); gx.fillStyle = g; gx.fillRect(X - R, Y - R, 2 * R, 2 * R); } }
  const glowSize = () => { gc.width = Math.max(40, Math.round(innerWidth / 10)); gc.height = Math.max(40, Math.round(innerHeight / 10)); glow(performance.now()); };
  glowSize(); addEventListener('resize', glowSize, { passive: true }); if (reduceMotion()) return;
  const busy = () => document.hidden || !$('timer').hidden || !$('ed').hidden || !!document.querySelector('dialog[open]');
  const figur = () => !$('demo').hidden || !$('rdemo').hidden; /* et hover-vindue er åbent: baggrunden går på halv fart, og målingen holder pause */
  let level = 0, n = 0, tN = 0, slow = 0; /* 0 = 30 billeder/sek., 1 = 15, 2 = stille */
  const ctx = c.getContext('2d'); let W = 0, H = 0, dots = [], orbs = [], flashes = [], last = 0, nextFlash = 0;
  const N = () => Math.round(Math.min(110, Math.max(40, innerWidth * innerHeight / 16000)));
  const col = (g, a) => g ? `rgba(200,255,0,${a})` : `rgba(25,211,255,${a})`;
  function size() { W = c.width = innerWidth; H = c.height = innerHeight; while (dots.length < N()) dots.push(mk(true)); dots.length = N(); if (!orbs.length) for (let i = 0; i < 7; i++) orbs.push(mkOrb(true)); }
  function mk(any) { const g = Math.random() < .65, fast = Math.random() < .25; return { x: Math.random() * W, y: any ? Math.random() * H : H + 10, r: fast ? .8 + Math.random() : 1.2 + Math.random() * 2.4, vx: (Math.random() - .5) * (fast ? .25 : .08), vy: -(fast ? .25 + Math.random() * .35 : .05 + Math.random() * .12), a: .25 + Math.random() * .55, g, p: Math.random() * Math.PI * 2 }; }
  function mkOrb(any) { const g = Math.random() < .6, dir = Math.random() < .5 ? 1 : -1; return { x: any ? Math.random() * W : (dir > 0 ? -80 : W + 80), y: Math.random() * H, r: 40 + Math.random() * 90, vx: dir * (.08 + Math.random() * .12), vy: -(.02 + Math.random() * .05), a: .05 + Math.random() * .07, g, p: Math.random() * Math.PI * 2 }; }
  function frame(t) {
    if (level > 1) return; if (busy()) { tN = 0; setTimeout(() => requestAnimationFrame(frame), 250); return; } requestAnimationFrame(frame);
    /* måler, om maskinen følger med: tre målinger i træk à 1,5 sek. med under 24 billeder/sek. sætter baggrunden et trin ned */
    const fig = figur(); if (!tN || fig) { tN = t; n = 0; } n++; if (t - tN > 1500) { slow = n / (t - tN) * 1000 < 24 ? slow + 1 : 0; tN = t; n = 0; if (slow > 2) { slow = 0; level++; } }
    if (t - last < (level || fig ? 62 : 30)) return; const dt = Math.min(3, (t - last) / 33); last = t; glow(t); ctx.clearRect(0, 0, W, H);
    /* lyskugler */
    for (const o of orbs) { o.x += o.vx * dt; o.y += o.vy * dt + Math.sin(t / 4000 + o.p) * .15; if (o.x < -150 || o.x > W + 150 || o.y < -150) Object.assign(o, mkOrb(false));
      const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r); const pulse = .8 + .2 * Math.sin(t / 2600 + o.p); g.addColorStop(0, col(o.g, o.a * pulse)); g.addColorStop(1, col(o.g, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill(); }
    /* prikker og linjer */
    for (const d of dots) { d.x += (d.vx + Math.sin(t / 2600 + d.p) * .06) * dt; d.y += d.vy * dt; if (d.y < -10 || d.x < -10 || d.x > W + 10) Object.assign(d, mk(false)); }
    ctx.lineWidth = 1;
    for (let i = 0; i < dots.length; i++) for (let j = i + 1; j < dots.length; j++) { const a = dots[i], b = dots[j], dx = a.x - b.x, dy = a.y - b.y, q = dx * dx + dy * dy; if (q < 130 * 130) { ctx.strokeStyle = `rgba(200,255,0,${(1 - Math.sqrt(q) / 130) * .16})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); } }
    for (const d of dots) { const tw = .65 + .35 * Math.sin(t / 1600 + d.p); ctx.fillStyle = col(d.g, d.a * tw); ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill(); }
    /* kameraglimt */
    if (t > nextFlash) { nextFlash = t + 500 + Math.random() * 1600; flashes.push({ x: Math.random() * W, y: Math.random() * H * .8, t0: t, big: Math.random() < .2 }); }
    flashes = flashes.filter(f => t - f.t0 < 700);
    for (const f of flashes) { const k = (t - f.t0) / 700, a = (1 - k) * (1 - k), r = (f.big ? 26 : 12) * (1 + k * 2.2); const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r); g.addColorStop(0, `rgba(255,255,255,${.9 * a})`); g.addColorStop(.25, `rgba(200,255,0,${.5 * a})`); g.addColorStop(1, 'rgba(200,255,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(255,255,255,${.6 * a})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(f.x - r * 1.6, f.y); ctx.lineTo(f.x + r * 1.6, f.y); ctx.moveTo(f.x, f.y - r * 1.6); ctx.lineTo(f.x, f.y + r * 1.6); ctx.stroke(); }
  }
  size(); addEventListener('resize', size, { passive: true }); requestAnimationFrame(frame);
})();

/* 3D-figuren gøres klar i små bidder, når siden har været åben et øjeblik, så første hover ikke går i stå */
if (!reduceMotion()) addEventListener('load', () => setTimeout(() => { if (FIG3D.on) HQ.warm(); }, 2500));

/* ---------- timer ---------- */
const T = { segs: [], i: 0, left: 0, run: false, last: 0, shown: -1, sound: true, iv: 0, wait: '', ac: null, wl: null };
const KIND = { w: 'Arbejde', r: 'Pause', s: 'Skift' };
function beep(f, ms, when = 0) {
  if (!T.sound || !T.ac) return;
  try { const o = T.ac.createOscillator(), g = T.ac.createGain(), t0 = T.ac.currentTime + when; o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + ms / 1000); o.connect(g); g.connect(T.ac.destination); o.start(t0); o.stop(t0 + ms / 1000 + 0.02); } catch (e) { /* lyd er ikke kritisk */ }
}
const cue = (k) => { if (k === 'w') { beep(740, 140); beep(988, 260, 0.16); } else if (k === 'r') beep(440, 420); else beep(330, 300); };
function openTimer(only) {
  T.segs = timerSegs(prog, only); if (!T.segs.length) return; T.i = 0; T.left = T.segs[0].s * 1000; T.run = false; T.wait = 'Tryk Start, når holdet er klar'; T.shown = -1;
  $('timer').hidden = false; document.body.style.overflow = 'hidden'; markUsed(); drawTimer(); $('t-play').focus();
}
/* Animation i timeren for den øvelse, der arbejdes med lige nu. */
const TA = { key: null, raf: 0 };
function timerAnim(k) {
  const el = $('t-anim'); if (!el) return; if (k === TA.key) return; TA.key = k; el.hidden = !k; $('t-mus').innerHTML = k && k.hq ? musForklaring(k.hq) : ''; if (!k) { el.classList.remove('hq-on'); return; }
  if (reduceMotion()) { el.innerHTML = anSvg(k, 0, 220, 170); return; }
  if (!TA.raf) { const takt = figTakt(), t0 = performance.now(), loop = (now) => { if ($('timer').hidden || !TA.key) { TA.raf = 0; return; } takt(1, now, () => anPut(el, TA.key, (now - t0) / 1000, 220, 170)); TA.raf = requestAnimationFrame(loop); }; TA.raf = requestAnimationFrame(loop); }
}
function closeTimer() { TA.key = null; pause(); $('timer').hidden = true; document.body.style.overflow = ''; }
async function play() {
  if (!T.ac) { try { T.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { T.ac = null; } }
  try { if (T.ac && T.ac.state === 'suspended') await T.ac.resume(); } catch (e) { /* fortsæt uden lyd */ }
  try { if (navigator.wakeLock && !T.wl) T.wl = await navigator.wakeLock.request('screen'); } catch (e) { T.wl = null; }
  if (T.wait) { T.wait = ''; cue(T.segs[T.i].k); }
  T.run = true; T.last = performance.now(); clearInterval(T.iv); T.iv = setInterval(tick, 100); drawTimer();
}
function pause() { T.run = false; clearInterval(T.iv); try { if (T.wl) { T.wl.release(); T.wl = null; } } catch (e) { T.wl = null; } if (!$('timer').hidden) drawTimer(); }
function go(i, auto) {
  if (i >= T.segs.length) { T.i = T.segs.length - 1; T.left = 0; pause(); T.wait = 'Færdig. Godt arbejde!'; beep(988, 180); beep(988, 180, 0.25); beep(1319, 500, 0.5); drawTimer(); return false; }
  const prev = T.segs[T.i]; T.i = Math.max(0, i); T.left = T.segs[T.i].s * 1000; T.shown = -1;
  if (auto && prev.prep && $('t-hold').checked) { pause(); T.wait = 'Tryk Start, når holdet er klar'; beep(660, 200); drawTimer(); return false; }
  if (T.run) cue(T.segs[T.i].k); drawTimer(); return true;
}
function tick() {
  if (!T.run) return; const now = performance.now(); T.left -= now - T.last; T.last = now;
  while (T.left <= 0) { const carry = T.left; if (!go(T.i + 1, true)) return; T.left += Math.max(carry, -1500); }
  const sec = Math.ceil(T.left / 1000);
  if (sec !== T.shown) { if (sec <= 3 && sec >= 1 && T.segs[T.i].s >= 8 && T.shown !== -1) beep(587, 90); drawTimer(); }
}
function drawTimer() {
  const g = T.segs[T.i], nx = T.segs[T.i + 1], sec = Math.ceil(T.left / 1000); T.shown = sec;
  $('timer').dataset.kind = T.wait && !T.run ? 's' : g.k;
  $('t-where').textContent = `${sectionName(g.s0)}: ${BYID[g.b.mid].name}`;
  $('t-kind').textContent = T.wait && !T.run ? T.wait : KIND[g.k];
  const lab = g.prep && g.l === 'Gør klar' ? 'Gør klar: ' + BYID[g.b.mid].name : g.l; if ($('t-label').textContent !== lab) { $('t-label').textContent = lab; ['t-label', 't-sub'].forEach(id => { const el = $(id); el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); }); }
  $('t-sub').textContent = g.prep ? (g.d || BYID[g.b.mid].grp + ' · ' + g.b.inst.timing) : [g.d, g.b.inst.timing].filter(Boolean).join(' · ');
  const str = mmss(sec), ck = $('t-clock'); ck.innerHTML = [...str].map(c => c === ':' ? '<span class="col">:</span>' : `<span>${c}</span>`).join('');
  ck.classList.toggle('last', T.run && sec <= 3 && sec >= 1 && g.k === 'w'); 
  const prep = $('t-prep');
  if (g.prep) { const v = g.b.inst.view; prep.hidden = false; prep.innerHTML = `<h3>${esc(BYID[g.b.mid].name)}</h3><p>${esc(BYID[g.b.mid].grp)} · ${esc(g.b.inst.timing)}</p>${g.b.inst.setup ? `<p>${esc(g.b.inst.setup)}</p>` : ''}${v.t === 'list' ? `<ol>${v.items.slice(0, 12).map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : v.t === 'table' ? `<ol>${v.rows.map(r => `<li>${esc(r.join(' / '))}</li>`).join('')}</ol>` : ''}`; } else { prep.hidden = true; prep.innerHTML = ''; }
  timerAnim(g.k === 'w' && !g.prep ? (duo(g.l) ? (animKey(duo(g.l)[0]) || animKey(duo(g.l)[1])) : animKey(g.l)) : null);
  $('t-next').textContent = nx ? `Næste: ${nx.prep && nx.l === 'Gør klar' ? 'Gør klar til ' + BYID[nx.b.mid].name : nx.l} (${mmss(nx.s)})` : 'Sidste interval';
  let rest = T.left / 1000; for (let k = T.i + 1; k < T.segs.length; k++) rest += T.segs[k].s; const tot = T.segs.reduce((a, x) => a + x.s, 0);
  $('t-bar').style.width = (100 * (1 - rest / tot)).toFixed(2) + '%';
  const blocks = [...new Set(T.segs.map(x => x.b))]; $('t-pos').textContent = blocks.length > 1 ? `Blok ${blocks.indexOf(g.b) + 1} af ${blocks.length}` : BYID[g.b.mid].name;
  $('t-left').textContent = 'Tilbage: ' + mmss(rest);
  $('t-play').textContent = T.run ? 'Pause' : T.wait.startsWith('Færdig') ? 'Luk' : (T.left < g.s * 1000 && !T.wait ? 'Fortsæt' : 'Start');
}
$('t-play').addEventListener('click', () => { if (T.run) pause(); else if (T.wait.startsWith('Færdig')) closeTimer(); else play(); });
$('t-fwd').addEventListener('click', () => go(T.i + 1, false));
$('t-prev').addEventListener('click', () => go(T.left < T.segs[T.i].s * 1000 - 2500 ? T.i : T.i - 1, false));
$('t-blk').addEventListener('click', () => { const b = T.segs[T.i].b; let k = T.i + 1; while (k < T.segs.length && T.segs[k].b === b) k++; go(k, false); });
$('t-close').addEventListener('click', closeTimer);
$('t-sound').addEventListener('click', (e) => { T.sound = !T.sound; e.currentTarget.textContent = T.sound ? 'Lyd til' : 'Lyd fra'; e.currentTarget.setAttribute('aria-pressed', T.sound ? 'true' : 'false'); });
document.addEventListener('keydown', (e) => {
  if (!$('ed').hidden && e.key === 'Escape') return closeEditor();
  if ($('timer').hidden) return;
  if (e.key === 'Escape') closeTimer(); else if (e.key === ' ' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'INPUT') { e.preventDefault(); $('t-play').click(); } else if (e.key === 'ArrowRight') $('t-fwd').click(); else if (e.key === 'ArrowLeft') $('t-prev').click();
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && T.run) tick(); });

/* ---------- bibliotek: alle rutiner, slå til og fra, egne blokke ---------- */
const newId = (p) => p + Date.now().toString(36) + Math.floor(Math.random() * 36).toString(36);
function applyLib() {
  setCustom(custom, pref); calcBase(); WS.cache = null;
  if (prog) { prog.sections.forEach(s => { s.blocks = s.blocks.filter(b => BYID[b.mid]).map(b => { const nb = build({ mid: b.mid, seed: b.seed, fit: b.fit }); nb.lock = b.lock; nb.open = b.open; return nb; }); }); drawProg(); }
  if (view === 'lib') drawLib();
}
function saveOvx() { LS.set('ovx', ovx); setOvx(ovx); IDX = null; saveLib(); }
function saveLib() { customT = Date.now(); LS.set('custom', custom); LS.set('pref', pref); LS.set('customT', customT); applyLib(); cloudPush(); }

function setView(v) {
  view = v; $('v-prog').hidden = v !== 'prog'; $('lib').hidden = v !== 'lib';
  [['tab-prog', 'prog'], ['tab-lib', 'lib']].forEach(([id, x]) => { if (v === x) $(id).setAttribute('aria-current', 'page'); else $(id).removeAttribute('aria-current'); });
  if (v === 'lib') drawLib();
}
function route() { setView(location.hash === '#bibliotek' ? 'lib' : 'prog'); }
window.addEventListener('hashchange', route);
const goView = (v) => { setView(v); try { if (location.hash !== (v === 'lib' ? '#bibliotek' : '#program')) location.hash = v === 'lib' ? 'bibliotek' : 'program'; } catch (e) { /* visningen er allerede skiftet */ } window.scrollTo(0, 0); };
$('tab-prog').addEventListener('click', () => goView('prog'));
$('tab-lib').addEventListener('click', () => goView('lib'));

const srcLabel = (m) => m.over ? 'Tilpasset' : m.custom ? 'Egen blok' : m.bank ? 'Øvelsesbanken' : m.kilde ? 'Fra bog' : 'Fra noterne';
function drawLib() {
  const tabs = `<nav class="tabs subtabs" aria-label="Bibliotek"><button class="tab" type="button" data-libv="rut" ${libView === 'rut' ? 'aria-current="page"' : ''}>Rutiner</button><button class="tab" type="button" data-libv="ov" ${libView === 'ov' ? 'aria-current="page"' : ''}>Øvelser</button></nav>`;
  if (libView === 'ov') { if (!$('ov-list')) $('lib').innerHTML = tabs + ovShell(); return drawOvList(); }
  if (!$('lib-list')) $('lib').innerHTML = tabs + `<div class="lib-top"><div><h2 class="h2">Bibliotek</h2><p class="hint">Alle rutiner, sorteret efter kategori og underkategori. Fjern fluebenet for at holde en rutine ude af forslag og tilfældige programmer. Den kan stadig vælges i hånden. Rutinerne fra øvelsesbanken er slået fra, til du selv slår dem til.</p></div><button class="btn primary" type="button" data-lib="new">Ny blok</button></div><div class="lib-q"><label class="lab" for="lib-q">Søg i rutiner</label><input class="field" id="lib-q" type="search" autocomplete="off"></div><div class="lib" id="lib-list"></div>`;
  drawLibList();
}
function drawLibList() {
  const q = libQ.trim().toLowerCase(); let h = '';
  KATS.forEach(K => {
    const all = inKat(K.k), rows = all.filter(m => !q || (m.name + ' ' + srcLabel(m) + ' ' + m.grp + ' ' + subName(K.k, subOf(m))).toLowerCase().includes(q));
    h += `<section class="sec c-${K.cat}" data-k="${K.k}"><header class="sec-h">${ico(K.k)}<h3>${esc(K.n)}</h3><span class="count">${all.length} rutiner · ${all.filter(m => !isOff(m)).length} i forslag</span><button class="btn sm" type="button" data-lib="new" data-kat="${K.k}">Ny blok</button></header>`;
    const row = (m) => { const off = isOff(m); return `<div class="lrow${off ? ' off' : ''}" data-id="${esc(m.id)}"><input type="checkbox" data-toggle="${esc(m.id)}" id="tg-${esc(m.id)}" aria-label="${esc(m.name)} er med i forslag" ${off ? '' : 'checked'}><label class="lname" for="tg-${esc(m.id)}"><b data-rut="${esc(m.id)}">${esc(m.name)}</b><span class="meta">${esc(m.grp)} · ${tid(BASEMIN[m.id] * 60)} · ${srcLabel(m)}${(m.needs || []).filter(n => n !== m.cat && n !== K.k).map(n => ' · ' + esc(EQN[n])).join('')}</span></label><div class="lacts"><button class="btn sm" type="button" data-lib="edit">Tilpas</button><button class="btn sm" type="button" data-lib="copy">Kopiér</button>${m.over ? '<button class="btn sm" type="button" data-lib="reset">Nulstil</button>' : m.custom ? '<button class="btn sm" type="button" data-lib="del">Slet</button>' : ''}</div></div>`; };
    if (!rows.length) h += `<p class="empty">${q ? 'Ingen rutiner matcher søgningen.' : 'Ingen rutiner endnu.'}</p>`;
    else { const us = [...K.u.map(x => x[0]), 'egen', '']; us.forEach(u => { const g = rows.filter(m => subOf(m) === u); if (!g.length) return; if (u && us.filter(x => rows.some(m => subOf(m) === x)).length > 1) h += `<p class="lsub">${esc(subName(K.k, u))}</p>`; h += g.map(row).join(''); }); }
    h += '</section>';
  });
  $('lib-list').innerHTML = h;
}
$('lib').addEventListener('input', (e) => { if (e.target.id === 'lib-q') { libQ = e.target.value; drawLibList(); } });
$('lib').addEventListener('change', (e) => { const id = e.target.dataset.toggle; if (id) { pref[id] = e.target.checked; saveLib(); } });
$('lib').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-lib]'); if (!btn) return; const act = btn.dataset.lib, row = btn.closest('.lrow'), id = row && row.dataset.id;
  if (act === 'new') return openEditor({ mode: 'new', kat: btn.dataset.kat || 'gulv' });
  if (act === 'edit') return openEditor({ mode: 'lib', id });
  if (act === 'copy') { const m = BYID[id], d = toDef(m, build({ mid: id, seed: 5, fit: 0 }).inst, false); d.id = newId('c'); d.name = m.name + ' (kopi)'; custom.push(d); saveLib(); return toast('Kopien ligger i biblioteket. Tryk "Tilpas" for at ændre den.'); }
  if (act === 'reset' || act === 'del') { custom = custom.filter(c => c.id !== id); if (act === 'del') delete pref[id]; saveLib(); toast(act === 'reset' ? 'Rutinen er tilbage til originalen.' : 'Blokken er slettet.'); }
});

/* ---------- øvelsesbibliotek: alle øvelser med kropsdel, type, udstyr og kategorier ---------- */
const EQL = [['', 'Kropsvægt'], ...EQUIP];
const ovKey = (n) => n.trim().toLowerCase();
const ovSrc = (e) => e.egen ? 'Egen øvelse' : '';
function ovShell() {
  return `<div class="lib-top"><div><h2 class="h2">Øvelser</h2><p class="hint">Alle øvelser fra dine noter, bøgerne og dine egne. Ret kropsdel, type, udstyr og kategorier, så de tilfældige øvelser i blokkene rammer rigtigt. Sæt flueben ved øvelser for at bygge en blok af dem eller lægge dem i en blok i programmet.</p></div><button class="btn primary" type="button" data-ov="new">Ny øvelse</button></div>
  <div class="ov-f"><div class="wide"><label class="lab" for="ov-q">Søg</label><input class="field" id="ov-q" type="search" autocomplete="off" value="${esc(OVF.q)}"></div>
  <div><label class="lab" for="ov-del">Kropsdel</label><select id="ov-del" data-ovf="del"><option value="">Alle</option>${DELE.map(([k, n]) => `<option value="${k}" ${OVF.del === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
  <div><label class="lab" for="ov-typ">Type</label><select id="ov-typ" data-ovf="typ"><option value="">Alle</option>${TYPER.map(([k, n]) => `<option value="${k}" ${OVF.typ === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
  <div><label class="lab" for="ov-eq">Udstyr</label><select id="ov-eq" data-ovf="eq"><option value="x">Alt</option>${EQL.map(([k, n]) => `<option value="${k}" ${OVF.eq === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
  <div><label class="lab" for="ov-fmt">Format</label><select id="ov-fmt" data-ovf="fmt"><option value="">Alle</option>${FMT.map(([k, n]) => `<option value="${k}" ${OVF.fmt === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
  <div><label class="lab" for="ov-kat">Passer til</label><select id="ov-kat" data-ovf="kat"><option value="">Alle kategorier</option>${KATS.map(K => `<option value="${K.k}" ${OVF.kat === K.k ? 'selected' : ''}>${esc(K.n)}</option>`).join('')}</select></div>
  <div><label class="lab" for="ov-hq">3D-figur</label><select id="ov-hq" data-ovf="hq"><option value="">Alle øvelser</option><option value="1" ${OVF.hq ? 'selected' : ''}>Kun de nye (${HQ.NAMES.length})</option></select></div>
</div>
  <div class="ov-bar" id="ov-bar"></div><div id="ov-list"></div>`;
}
function ovHit() {
  const toks = OVF.q.toLowerCase().split(/\s+/).filter(Boolean);
  return OEV().filter(e => (!OVF.del || e.del === OVF.del) && (!OVF.typ || e.typ === OVF.typ) && (OVF.eq === 'x' || e.eq === OVF.eq) && (!OVF.fmt || fmtOf(e) === OVF.fmt) && (!OVF.kat || (e.kats || []).includes(OVF.kat)) && (!OVF.hq || HQ.NAMES.includes(e.n.toLowerCase())) && toks.every(t => (e.n + ' ' + (e.desc || '')).toLowerCase().includes(t)));
}
function drawOvBar() {
  const n = ovSel.size, iv = prog.sections.flatMap((s, si) => s.blocks.map((b, bi) => ({ s, si, bi, b })));
  $('ov-bar').innerHTML = n ? `<b>${n} ${n === 1 ? 'øvelse' : 'øvelser'} valgt</b><button class="btn sm solid" type="button" data-ov="block">Byg blok af de valgte</button>${iv.length ? `<label class="vh" for="ov-into">Læg i en blok i programmet</label><select id="ov-into"><option value="">Læg i en blok i programmet …</option>${iv.map(x => `<option value="${x.si}:${x.bi}">${esc(sectionName(x.s))}: ${esc(BYID[x.b.mid].name)}</option>`).join('')}</select>` : ''}<button class="quiet" type="button" data-ov="clear">Ryd valg</button>` : '<span class="hint">Sæt flueben ved øvelser for at bygge en blok af dem.</span>';
}
function ovForm(e) {
  const isNew = !e, d = e || { n: '', del: 'krop', typ: 'styrke', eq: '', niv: 1, desc: '', kats: [] };
  return `<div class="ov-form"><div class="ed-grid">${isNew ? `<div class="wide"><label class="lab" for="of-n">Navn</label><input class="field" id="of-n" autocomplete="off"></div>` : ''}
  <div><label class="lab" for="of-del">Kropsdel</label><select id="of-del">${DELE.map(([k, n]) => `<option value="${k}" ${d.del === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
  <div><label class="lab" for="of-typ">Type</label><select id="of-typ">${TYPER.map(([k, n]) => `<option value="${k}" ${d.typ === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
  <div><label class="lab" for="of-eq">Udstyr</label><select id="of-eq">${EQL.map(([k, n]) => `<option value="${k}" ${(d.eq || '') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
  <div><label class="lab" for="of-fmt">Format</label><select id="of-fmt">${FMT.map(([k, n]) => `<option value="${k}" ${fmtOf(d) === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
  <div><label class="lab" for="of-niv">Niveau</label><select id="of-niv">${[[1, 'Let'], [2, 'Mellem'], [3, 'Svær']].map(([k, n]) => `<option value="${k}" ${(d.niv || 1) === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
  <div><label class="lab" for="of-anim">Animation</label><select id="of-anim"><option value="">Automatisk</option>${Object.entries(MOVES).sort((a, b) => a[1].n.localeCompare(b[1].n, 'da')).map(([k, a]) => `<option value="${k}" ${d.anim === k ? 'selected' : ''}>${esc(a.n)}</option>`).join('')}<option value="none" ${d.anim === 'none' ? 'selected' : ''}>Ingen animation</option></select></div>
  <div class="wide"><label class="lab" for="of-desc">Beskrivelse</label><textarea class="field" id="of-desc" rows="2">${esc(d.desc || '')}</textarea></div>
  <fieldset class="wide"><legend class="lab">Passer til</legend><div class="chips">${KATS.map(K => `<label for="ofk-${K.k}"><input type="checkbox" id="ofk-${K.k}" data-ofk="${K.k}" ${(d.kats || []).includes(K.k) ? 'checked' : ''}><span>${esc(K.n)}</span></label>`).join('')}</div></fieldset></div>
  <div class="sec-acts"><button class="btn sm solid" type="button" data-ov="save">Gem</button>${!isNew && e.ret && !e.egen ? '<button class="btn sm" type="button" data-ov="reset">Nulstil</button>' : ''}${!isNew && e.egen ? '<button class="btn sm" type="button" data-ov="del">Slet øvelsen</button>' : ''}<button class="quiet" type="button" data-ov="cancel">Annullér</button></div></div>`;
}
function drawOvList() {
  const hit = ovHit(); drawOvBar(); let h = `<p class="hint">${hit.length} af ${OEV().length} øvelser.</p>`;
  if (ovEdit === '') h += `<section class="sec c-mid"><header class="sec-h"><h3>Ny øvelse</h3></header>${ovForm(null)}</section>`;
  /* én alfabetisk liste; kropsdelen står som mærke */
  [hit.slice().sort((a, b) => a.n.localeCompare(b.n, 'da'))].forEach((g) => { if (!g.length) return;
    h += `<section class="sec c-mid"><header class="sec-h"><h3>Alle øvelser, alfabetisk</h3><span class="count">${g.length} øvelser</span></header>`;
    h += g.map(e => { const k = ovKey(e.n), sel = ovSel.has(e.n), tags = [DELN[e.del], TYPN[e.typ], e.niv ? ['', 'Let', 'Mellem', 'Svær'][e.niv] : '', e.eq ? EQN[e.eq] : 'Kropsvægt', e.mak ? FMTN[fmtOf(e)] : ''].filter(Boolean);
      return `<div class="ovrow" data-ovk="${esc(k)}"><input type="checkbox" id="ov-${esc(k)}" data-ovsel="${esc(e.n)}" ${sel ? 'checked' : ''} aria-label="Vælg ${esc(e.n)}"><div class="lname"><label for="ov-${esc(k)}"><b data-ex="${esc(e.n)}">${esc(e.n)}</b></label><span class="ex-tags">${HQ.NAMES.includes(e.n.toLowerCase()) ? `<button class="et hqt" type="button" data-hqopen="${esc(e.n.toLowerCase())}">Ny 3D-figur ▶</button>` : ''}${tags.map(t => `<span class="et">${esc(t)}</span>`).join('')}${(e.kats || []).map(x => `<span class="et kt">${esc(KBY[x] ? KBY[x].n : x)}</span>`).join('')}</span>${e.desc ? `<span class="meta">${esc(e.desc)}</span>` : ''}<span class="meta">${esc(ovSrc(e))}${e.ret && !e.egen ? 'rettet af dig' : ''}</span>${ovEdit === k ? ovForm(e) : ''}</div><div class="lacts">${playBtn(e.n)}<button class="btn sm" type="button" data-ov="edit">Ret</button></div></div>`; }).join('');
    h += '</section>';
  });
  if (!hit.length) h += '<p class="empty">Ingen øvelser passer til søgningen.</p>';
  $('ov-list').innerHTML = h;
}
function ovRead() { const g = (id) => $(id) && $(id).value; return { anim: g('of-anim') || undefined, del: g('of-del'), typ: g('of-typ'), eq: g('of-eq'), mak: +g('of-fmt') || 0, niv: +g('of-niv') || 1, desc: (g('of-desc') || '').trim(), kats: [...$('lib').querySelectorAll('[data-ofk]:checked')].map(x => x.dataset.ofk) }; }
/* Læg de valgte øvelser i en blok i programmet. Blokken bliver en ændring, der kun gælder i dette program. */
function ovInto(si, bi) {
  const s = prog.sections[si], b = s && s.blocks[bi]; if (!b) return; const m = BYID[b.mid], d = toDef(m, b.inst, true), names = [...ovSel];
  if (d.kind === 'iv') d.items = [...(d.items || []), ...names]; else if (d.kind === 'pair') d.rows = [...(d.rows || []), ...names.map(n => ['', n])]; else d.steps = [...(d.steps || []), ...names.map(n => ({ l: n, s: 30, k: 'w' }))];
  d.id = m.temp ? m.id : newId('t'); d.temp = true; d.cat = KBY[d.kat] ? KBY[d.kat].cat : d.cat; custom = custom.filter(c => c.id !== d.id); custom.push(d);
  s.blocks[bi] = { mid: d.id, seed: b.seed, fit: 0, lock: b.lock }; ovSel.clear(); saveLib(); drawOvList(); toast(`${names.length} ${names.length === 1 ? 'øvelse er' : 'øvelser er'} lagt i ${m.name}.`);
}
$('lib').addEventListener('click', (e) => {
  const lv = e.target.closest('[data-libv]'); if (lv) { libView = lv.dataset.libv; $('lib').innerHTML = ''; drawLib(); return; }
  const b = e.target.closest('[data-ov]'); if (!b) return; const act = b.dataset.ov, row = b.closest('[data-ovk]'), k = row && row.dataset.ovk;
  if (act === 'new') { ovEdit = ''; drawOvList(); const n = $('of-n'); if (n) n.focus(); return; }
  if (act === 'edit') { ovEdit = ovEdit === k ? null : k; return drawOvList(); }
  if (act === 'cancel') { ovEdit = null; return drawOvList(); }
  if (act === 'save') {
    const o = ovRead();
    if (ovEdit === '') { const n = ($('of-n').value || '').trim(); if (!n) return toast('Giv øvelsen et navn.'); ovx[ovKey(n)] = { n, ...o }; }
    else { const ex = OEV().find(x => ovKey(x.n) === ovEdit); ovx[ovEdit] = ex && ex.egen ? { ...ovx[ovEdit], ...o } : o; }
    ovEdit = null; saveOvx(); drawOvList(); return toast('Øvelsen er gemt.');
  }
  if (act === 'reset' || act === 'del') { delete ovx[k]; ovEdit = null; saveOvx(); drawOvList(); return toast(act === 'del' ? 'Øvelsen er slettet.' : 'Øvelsen har fået sine oprindelige mærker igen.'); }
  if (act === 'clear') { ovSel.clear(); return drawOvList(); }
  if (act === 'block') { const names = [...ovSel], cnt = {}; names.forEach(n => { const x = OEV().find(y => y.n === n); (x && x.kats || []).forEach(c => { cnt[c] = (cnt[c] || 0) + 1; }); }); const kat = Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(x => x[0])[0] || 'gulv'; ovSel.clear(); return openEditor({ mode: 'new', kat, addTo: true, items: names }); }
});
$('lib').addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.ovsel !== undefined) { if (t.checked) ovSel.add(t.dataset.ovsel); else ovSel.delete(t.dataset.ovsel); return drawOvBar(); }
  if (t.dataset.ovf) { OVF[t.dataset.ovf] = t.value; return drawOvList(); }
  if (t.id === 'ov-into' && t.value) { const [si, bi] = t.value.split(':').map(Number); return ovInto(si, bi); }
});
$('lib').addEventListener('input', (e) => { if (e.target.id === 'ov-q') { OVF.q = e.target.value; drawOvList(); } });

/* ---------- øvelsessøgning: egne noter, slag og øvelsesbanken ---------- */
const SLAG = ['Jab', 'Cross', 'Lige slag (1-2)', 'Hårde 1-2 slag', 'Hurtige 1-2', 'Hooks', 'Hårde hooks', 'Hurtige hooks', 'Uppercuts', 'Hurtige uppercuts', 'Dybe slag', 'Dybe kropsslag', 'Spurt (hurtigste lige slag)', 'Spurt mod loftet', 'Fri leg', 'Skyggeboks', 'Jab-jab-cross', 'Jab-cross-hook', 'Jab-cross-hook-cross', 'Jab-cross-uppercut', 'Jab-cross-hook-uppercut', 'Jab-cross-hook-hook-uppercut-uppercut', 'Dobbelt jab, cross', 'Jab, cross mod kroppen', 'Jab mod kroppen, cross mod hovedet', 'Cross-hook-cross', 'Hook-cross-hook', 'Jab-uppercut-cross', 'Uppercut-hook-cross', 'Jab-cross, duk, cross', 'Jab-cross, duk, hook-cross', 'Jab-cross-hook, rul under, hook-cross', 'Jab, træd tilbage, jab-cross', 'Kropshook, hook mod hovedet, cross', '4 lige slag, 2 hooks, 2 uppercuts', '10 lige slag, 10 hooks, 10 uppercuts', '6 hurtige lige slag, 1 hårdt cross'];
let IDX = null;
function buildIndex() {
  IDX = []; const seen = new Set();
  const put = (n, src, meta, x) => { n = String(n).trim(); const k = src[0] + n.toLowerCase(); if (!n || n.length > 90 || seen.has(k) || seen.has('s' + n.toLowerCase())) return; seen.add(k); const c = src === 'note' ? classify(n, '') : {}; IDX.push({ n, src, meta, key: (n + ' ' + meta).toLowerCase(), del: c.del, typ: c.typ, ...(x || {}) }); };
  SLAG.forEach(n => put(n, 'slag', 'Slag og kombinationer'));
  OEV().forEach(e => { if (!seen.has('n' + e.n.toLowerCase())) { seen.add('n' + e.n.toLowerCase()); IDX.push({ n: e.n, src: 'note', meta: 'Øvelsesbiblioteket', key: (e.n + ' ' + (e.desc || '')).toLowerCase(), del: e.del, typ: e.typ, ins: e.desc }); } });
  const MU2DEL = ['ben', 'arme', 'mave', 'ryg', 'ben', 'arme', 'arme', 'ryg', 'ryg', 'ben', 'ryg', 'arme', 'ben', 'arme', 'ben', 'arme', 'ben'], CAT2TYP = ['styrke', 'stræk', 'spring', 'cardio', 'styrke', 'styrke', 'styrke'];
  BANK.forEach(x => put(x[0], 'bank', [BANK_EQ[x[1]], BANK_MU[x[2]], BANK_LV[x[4]]].filter(Boolean).join(' · '), { eq: x[1], del: MU2DEL[x[2]] || 'krop', typ: CAT2TYP[x[3]] || 'styrke', hall: x[6], ins: x[5] }));
}
const EX = { q: '', src: 'all', eq: '', del: '', typ: '', hall: true, res: [] };
function drawExShell() {
  return `<div><h3 class="h2" style="font-size:20px">Find øvelser</h3><p class="hint">Søg i dine egne noter, slag og kombinationer og øvelsesbanken (${BANK.length} øvelser på engelsk). Tryk "Tilføj" for at lægge en øvelse i blokken.</p></div>
  <div class="ex-f"><div class="wide"><label class="lab" for="ex-q">Søg</label><input class="field" id="ex-q" type="search" autocomplete="off" placeholder="fx squat, planke, hook" value="${esc(EX.q)}"></div>
  <div><label class="lab" for="ex-src">Kilde</label><select id="ex-src">${[['all', 'Alle kilder'], ['note', 'Øvelsesbiblioteket'], ['slag', 'Slag og kombinationer'], ['bank', 'Øvelsesbanken (engelsk)']].map(o => `<option value="${o[0]}" ${EX.src === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></div>
  <div><label class="lab" for="ex-del">Kropsdel</label><select id="ex-del"><option value="">Alle</option>${DELE.map(([k, n]) => `<option value="${k}" ${EX.del === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
  <div><label class="lab" for="ex-typ">Type</label><select id="ex-typ"><option value="">Alle</option>${TYPER.map(([k, n]) => `<option value="${k}" ${EX.typ === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
  <div><label class="lab" for="ex-eq">Udstyr i banken</label><select id="ex-eq"><option value="">Alt udstyr</option>${BANK_EQ.map((n, i) => `<option value="${i}" ${EX.eq === String(i) ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
  <label class="check wide" for="ex-hall"><input type="checkbox" id="ex-hall" ${EX.hall ? 'checked' : ''}><span>Vis kun øvelser fra banken, der kan laves i salen (uden maskiner, bænke og stativer)</span></label></div>
  <div id="ex-res"></div>`;
}
function drawExResults() {
  if (!IDX) buildIndex(); const toks = EX.q.toLowerCase().split(/\s+/).filter(Boolean), bankOnly = EX.eq !== '';
  const all = IDX.filter(e => (EX.src === 'all' ? true : e.src === EX.src) && (!bankOnly || e.src === 'bank') && (!EX.del || e.del === EX.del) && (!EX.typ || e.typ === EX.typ) && (e.src !== 'bank' || ((!EX.hall || e.hall) && (EX.eq === '' || e.eq === +EX.eq))) && toks.every(t => e.key.includes(t)));
  all.sort((a, b) => (a.src === 'bank') - (b.src === 'bank'));
  if (toks.length) all.sort((a, b) => (b.n.toLowerCase().startsWith(toks[0]) ? 1 : 0) - (a.n.toLowerCase().startsWith(toks[0]) ? 1 : 0));
  EX.res = all.slice(0, 40);
  $('ex-res').innerHTML = `<p class="hint">${all.length ? `Viser ${EX.res.length} af ${all.length}.${all.length > 40 ? ' Søg eller filtrér for at indsnævre.' : ''}` : 'Ingen øvelser matcher. Prøv et andet ord, eller skriv øvelsen direkte i listen.'}</p>` + EX.res.map((e, i) => `<div class="ex-row"><button class="btn sm" type="button" data-pick="${i}">Tilføj</button><div><b>${esc(e.n)}</b><span class="meta">${e.src === 'bank' ? 'Øvelsesbanken · ' : ''}${esc(e.meta)}</span>${e.del ? `<span class="ex-tags"><span class="et">${esc(DELN[e.del])}</span><span class="et">${esc(TYPN[e.typ])}</span></span>` : ''}${e.ins ? `<details><summary>Sådan gør du${e.src === 'bank' ? ' (på engelsk)' : ''}</summary><p>${esc(e.ins)}</p></details>` : ''}</div></div>`).join('');
}

/* ---------- editor: tilpas en rutine eller byg en ny af enkelte øvelser ---------- */
let ED = null;
const KINDS = [['iv', 'Øvelser på tid'], ['pair', 'Slag + øvelse'], ['seq', 'Trin for trin']];
function normDef(d) {
  d.kind = d.kind || 'iv'; d.needs = d.needs || []; d.setup = d.setup || ''; d.grp = d.grp || 'Alle'; d.w = d.w || 1;
  if (!d.kat || !KBY[d.kat]) d.kat = d.cat === 'mid' ? 'gulv' : (d.cat || 'gulv');
  if (d.work == null) d.work = 30; if (d.rest == null) d.rest = 10; if (!d.rounds) d.rounds = 1; if (d.pick == null) d.pick = 0;
  d.items = d.items && d.items.length ? d.items : ['']; d.rows = d.rows && d.rows.length ? d.rows : [['', '']]; d.secs = d.secs || [20, 20]; if (d.swap == null) d.swap = true;
  d.steps = d.steps && d.steps.length ? d.steps : [{ l: '', s: 30, k: 'w' }]; return d;
}
function openEditor(o) {
  let def, m = null;
  if (o.mode === 'new') def = { name: '', kat: o.kat || 'gulv', u: 'egen', kind: o.items ? 'iv' : o.kat === 'plet' || o.kat === 'bag' ? 'pair' : 'iv', items: o.items ? o.items.slice() : undefined };
  else if (o.mode === 'lib') { m = BYID[o.id]; def = toDef(m, build({ mid: m.id, seed: 5, fit: 0 }).inst, false); }
  else { const b = prog.sections[o.s].blocks[o.bi]; m = BYID[b.mid]; def = toDef(m, b.inst, true); }
  ED = { ...o, m, def: normDef(def), col: 1, back: document.activeElement, slim: !!o.slim, rs: [], add: { del: '', typ: '', fmt: '', eq: '', q: '', n: 24 } }; drawEditor(); $('ed').hidden = false; document.body.style.overflow = 'hidden'; const n = $('ed-name'); if (o.row != null) { const r = $('ed').querySelector(`[data-rex="${o.row}"] .combo-btn`) || $('ed').querySelector(`[data-rex="${o.row}"]`) || $('ed').querySelector(`[data-row="${o.row}"]`); if (r) { r.closest('.erow').scrollIntoView({ block: 'center' }); r.focus(); r.closest('.erow').classList.add('hl'); } } else if (n) n.focus();
}
function closeEditor() { const back = ED && ED.back; $('ed').hidden = true; $('ed').innerHTML = ''; ED = null; document.body.style.overflow = ''; if (back && document.contains(back)) back.focus({ preventScroll: true }); }
const subOpts = (d) => [...KBY[d.kat].u, ['egen', 'Egne blokke']].map(([u, n]) => `<option value="${u}" ${(d.u || 'egen') === u ? 'selected' : ''}>${esc(n)}</option>`).join('');
function drawEditor() {
  const d = ED.def, m = ED.m; let foot = '';
  if (ED.mode === 'new') foot = `<button class="btn primary" type="button" data-ed="save-lib">${ED.addTo ? 'Gem og læg i programmet' : 'Gem i biblioteket'}</button>`;
  else if (ED.mode === 'lib') foot = `<button class="btn primary" type="button" data-ed="save-lib">Gem ændringer</button><button class="btn" type="button" data-ed="save-copy">Gem som kopi</button>${m.over ? '<button class="btn" type="button" data-ed="reset">Nulstil til original</button>' : m.custom ? '<button class="btn" type="button" data-ed="del">Slet blok</button>' : ''}`;
  else foot = `<button class="btn primary" type="button" data-ed="save-here">${ED.slim ? 'Brug i programmet' : 'Brug kun i dette program'}</button><button class="btn" type="button" data-ed="save-lib">${m.custom && !m.temp ? 'Opdatér blokken i biblioteket' : 'Gem også som ny blok i biblioteket'}</button>`;
  $('ed').classList.toggle('slim', ED.slim);
  $('ed').innerHTML = `<div class="ed-box" role="dialog" aria-modal="true" aria-labelledby="ed-h"><header><h2 class="h2" id="ed-h">${ED.slim ? 'Vælg øvelser: ' + esc(d.name) : ED.mode === 'new' ? 'Byg din egen blok' : 'Tilpas blok'}</h2><span class="sec-acts">${ED.slim ? '<button class="btn sm" type="button" data-ed="full">Flere indstillinger</button>' : ''}<button class="btn sm" type="button" data-ed="close">Luk</button></span></header>
  <div class="ed-cols"><div class="ed-main">
    ${ED.slim && d.kind === 'iv' ? '<p class="hint">Hver plads har en kropsdel, en type, et format (alene, 2 & 2 eller 3 & 3) og en øvelse. Vælg kropsdel, type og format, og vælg så en øvelse, der passer. Terningerne trækker tilfældigt. Vælger du "Tilfældig", trækker programmet en, og "Bland øvelser" trækker en ny. Du kan også skrive en øvelse selv.</p>' : ''}
    <div class="ed-full"><div class="ed-grid"><div class="wide"><label class="lab" for="ed-name">Navn</label><input class="field" id="ed-name" data-k="name" value="${esc(d.name)}" autocomplete="off"></div>
      <div><label class="lab" for="ed-kat">Kategori</label><select id="ed-kat" data-k="kat">${KATS.map(K => `<option value="${K.k}" ${d.kat === K.k ? 'selected' : ''}>${esc(K.n)}</option>`).join('')}</select></div>
      <div><label class="lab" for="ed-u">Underkategori</label><select id="ed-u" data-k="u">${subOpts(d)}</select></div>
      <div><label class="lab" for="ed-grp">Makkerformat</label><select id="ed-grp" data-k="grp">${['Alle', '2 & 2', '3 & 3', 'To hold', 'Stationer'].map(g => `<option ${d.grp === g ? 'selected' : ''}>${g}</option>`).join('')}</select></div>
      <div><label class="lab" for="ed-w">Hvor tit i forslag</label><select id="ed-w" data-k="w">${[[0.4, 'Sjældent'], [1, 'Normalt'], [3, 'Ofte']].map(o => `<option value="${o[0]}" ${(+d.w <= 0.6 ? 0.4 : +d.w >= 2 ? 3 : 1) === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></div></div>
    <fieldset><legend>Kræver udstyr</legend><div class="chips">${EQUIP.map(([k, n]) => `<label for="en-${k}"><input type="checkbox" id="en-${k}" data-need="${k}" ${d.needs.includes(k) ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></fieldset>
    <div><label class="lab" for="ed-setup">Sådan køres blokken</label><textarea class="field" id="ed-setup" data-k="setup" rows="2">${esc(d.setup)}</textarea></div>
    <fieldset><legend>Opbygning</legend><div class="seg">${KINDS.map(([k, n]) => `<label for="ek-${k}"><input type="radio" name="ed-kind" id="ek-${k}" value="${k}" ${d.kind === k ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></fieldset></div>
    <div id="ed-type"></div><p class="ed-sum" id="ed-sum"></p></div>
  <aside class="ed-pick" aria-label="Find øvelser">${drawExShell()}</aside></div>
  <footer>${foot}<span class="sp"></span><button class="btn" type="button" data-ed="close">Annullér</button></footer></div>`;
  drawEdType(); drawExResults();
}
const numF = (id, lab, k, v, min, max) => `<div class="f"><label class="lab" for="${id}">${lab}</label><input class="field" type="number" id="${id}" data-n="${k}" value="${v}" min="${min}" max="${max}" inputmode="numeric"></div>`;
const rowBtns = (i) => `<button class="ic" type="button" data-ed="up" data-i="${i}" aria-label="Flyt linje ${i + 1} op">↑</button><button class="ic" type="button" data-ed="down" data-i="${i}" aria-label="Flyt linje ${i + 1} ned">↓</button><button class="ic" type="button" data-ed="rm" data-i="${i}" aria-label="Fjern linje ${i + 1}">×</button>`;
/* Hver plads i en blok har kropsdel, type og øvelse. Øvelsen vælges blandt dem, der passer til kropsdel og type,
   eller sættes til "Tilfældig", så programmet trækker en. ED.rs[i] husker valget af kropsdel og type for pladsen. */
let OEVM = null, OEVA = null;
/* Findes navnet (eller et alias) som øvelse i biblioteket? */
const oevKnown = (n) => { const a = OEV(); if (a !== OEVA) { OEVA = a; OEVM = new Map(a.map(e => [e.n.toLowerCase(), e])); } const k = String(n).trim().toLowerCase(); return OEVM.has(k) || OEVM.has(OVCANON(k)); };
const oevInfo = (n) => { const a = OEV(); if (a !== OEVA) { OEVA = a; OEVM = new Map(a.map(e => [e.n.toLowerCase(), e])); } const k = String(n).trim().toLowerCase(); return OEVM.get(k) || OEVM.get(OVCANON(k)) || classify(String(n), ''); };
const edGetL = (k) => { const { i, p } = parseKey(k); return stepPart(ED.def, i, p); };
const edSetL = (k, v) => { const { i, p } = parseKey(k); setStepPart(ED.def, i, p, v); };
function rowState(i) { const x = edGetL(i); if (!ED.rs[i]) ED.rs[i] = isSlot(x) ? { ...slotOf(x) } : x.trim() ? ((e) => ({ del: e.del, typ: e.typ, fmt: fmtOf(e) }))(oevInfo(x)) : { del: '', typ: '', fmt: '' }; return ED.rs[i]; }
const fitsRow = (n, r) => { const e = oevInfo(n); return (!r.del || e.del === r.del) && (!r.typ || e.typ === r.typ) && (!r.fmt || fmtOf(e) === r.fmt); };
function edEqs() { const d = ED.def, kq = { dumb: 'dumb', ball: 'ball', bar: 'bar', slide: 'slide', trx: 'trx', bag: 'bag', plet: 'plet' }[d.kat]; return new Set(['', ...(d.needs || []), ...(kq ? [kq] : [])]); }
/* Overskriftsrække i "Vælg øvelser" (samme gitter som rækkerne) */
const edHead = (seq) => ED.slim ? `<div class="erow ex head" aria-hidden="true"><span class="n">#</span><span>Kropsdel</span><span>Type</span><span>Format</span><span>Øvelse</span><span class="rb">${seq ? 'Sek. · arbejde/pause' : ''}</span></div>` : '';
/* Tom række nederst med "+": lægger en ny række til, hvor kropsdel, type og øvelse vælges */
const edAddRow = () => ED.slim ? `<div class="erow addrow"><button class="ic plus" type="button" data-ed="addrow" aria-label="Tilføj en række">+</button><span class="hint">Tilføj en række, og vælg kropsdel, type og øvelse</span></div>` : '';
/* Kropsdel, type og øvelse for én plads (nøgle k: tal eller "ipP"). Bruges af exRow for almindelige trin og for hver del af et duo-trin. */
function exSelects(k, x, num) {
  const r = rowState(k), sl = isSlot(x), eqs = edEqs(), d = ED.def, seq = d.kind === 'seq';
  const opts = OEV().filter(e => (!r.del || e.del === r.del) && (!r.typ || e.typ === r.typ) && (!r.fmt || fmtOf(e) === r.fmt) && eqs.has(e.eq || '')).sort((a, b) => ((b.kats || []).includes(d.kat) - (a.kats || []).includes(d.kat)) || a.n.localeCompare(b.n, 'da'));
  const cur = !sl && x.trim(), inList = cur && opts.some(e => e.n.toLowerCase() === x.trim().toLowerCase());
  const sel = (kk, v, list, lab) => `<select data-r${kk}="${k}" aria-label="${lab} for øvelse ${num}"><option value="">${kk === 'del' ? 'Alle kropsdele' : kk === 'typ' ? 'Alle typer' : 'Alle formater'}</option>${list.map(([key, n]) => `<option value="${key}" ${v === key ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  const exSel = r.txt ? `<input class="field" data-row="${k}"${seq ? ' data-f="l"' : ''} value="${esc(x)}" aria-label="Øvelse ${num}, skriv selv" autocomplete="off" placeholder="Skriv øvelsen">`
    : exCombo(k, x, num, r, opts, sl, cur, inList, seq);
  const dice = (w, lab) => `<button type="button" class="ic dice" data-dice="${w}" data-k="${k}" title="${lab}" aria-label="${lab} for øvelse ${num}">⚄</button>`;
  return { r, cur, html: `<div class="pick">${sel('del', r.del, DELE, 'Kropsdel')}${dice('del', 'Tilfældig kropsdel')}</div><div class="pick">${sel('typ', r.typ, TYPER, 'Type')}${dice('typ', 'Tilfældig type')}</div><div class="pick"><select data-rfmt="${k}" aria-label="Format for øvelse ${num}" title="Alene, 2 & 2 eller 3 & 3"><option value="">Alle formater</option>${FMT.map(([key, n]) => `<option value="${key}" ${r.fmt === key ? 'selected' : ''}>${n}</option>`).join('')}</select>${dice('fmt', 'Tilfældigt format')}</div><div class="pick exsel">${exSel}${r.txt ? '' : dice('ex', 'Tilfældig øvelse inden for kropsdel og type')}</div>` };
}
/* Terningerne i "Vælg øvelser": tilfældig kropsdel, tilfældig type eller tilfældig øvelse på én plads. Kropsdel og type vælges kun blandt dem,
   der har øvelser med blokkens udstyr (og den anden indstilling), og der trækkes straks en øvelse, der passer; "programmet vælger"-pladser beholder det. */
const slotKey = (r) => `?${r.del || ''}|${r.typ || ''}${r.fmt ? '|' + r.fmt : ''}`;
function exDice(k, what) {
  const r = rowState(k), x = edGetL(k), eqs = edEqs(), sl = isSlot(x), d = ED.def;
  const have = new Set((d.kind === 'iv' ? d.items : d.steps.map(s => s.l)).flatMap(l => { const m = duo(l); return m ? m : [l]; }).map(l => String(l).trim().toLowerCase()));
  const fits = (e, del, typ, fmt) => (!del || e.del === del) && (!typ || e.typ === typ) && (!fmt || fmtOf(e) === fmt) && eqs.has(e.eq || '');
  const pickOf = (list) => list.length ? list[Math.floor(Math.random() * list.length)] : null;
  if (what === 'del' || what === 'typ' || what === 'fmt') {
    const keys = { del: DELE, typ: TYPER, fmt: FMT }[what].map(o => o[0]).filter(key => key !== r[what] && OEV().some(e => fits(e, what === 'del' ? key : r.del, what === 'typ' ? key : r.typ, what === 'fmt' ? key : r.fmt)));
    const key = pickOf(keys); if (!key) return toast('Der er ikke andet at vælge imellem med blokkens udstyr.');
    r[what] = key;
  }
  r.need = false;
  if (sl) { edSetL(k, slotKey(r)); }
  else {
    const pool = OEV().filter(e => fits(e, r.del, r.typ, r.fmt) && !have.has(e.n.toLowerCase()) && e.n.toLowerCase() !== String(x).trim().toLowerCase());
    const e = pickOf(pool.length ? pool : OEV().filter(e => fits(e, r.del, r.typ, r.fmt)));
    if (!e) return toast('Der er ingen øvelser, der passer til det valg med blokkens udstyr.');
    edSetL(k, e.n);
  }
  drawEdType(); const el = $('ed').querySelector(`[data-dice="${what}"][data-k="${k}"]`); if (el) el.focus();
}
/* Rulleliste med øvelser som egen komponent (ikke <select>), så hver linje viser animationen ved hover og kan søges i.
   Knappen viser valget; listen åbnes under den. Valg går gennem exChoose(key, value), samme vej som før. */
function exCombo(k, x, num, r, opts, sl, cur, inList, seq) {
  const label = sl ? 'Tilfældig: programmet vælger' : cur ? x : (r.need ? 'Vælg en øvelse, der passer' : 'Vælg øvelse …');
  const li = (v, t, extra) => `<li role="option" data-v="${esc(v)}"${extra || ''} class="${(v === x && cur) || (v === '__rand' && sl) ? 'on' : ''}">${esc(t)}</li>`;
  return `<div class="combo" data-rex="${k}"><button type="button" class="combo-btn${cur || sl ? '' : ' empty'}" aria-haspopup="listbox" aria-expanded="false" aria-label="Øvelse ${num}">${esc(label)}</button><div class="combo-list" hidden><input class="combo-q" type="text" placeholder="Søg i listen …" aria-label="Søg øvelse" autocomplete="off"><ul role="listbox">${seq ? '' : li('__rand', 'Tilfældig: programmet vælger')}${cur && !inList ? li(x, x, ` data-ex="${esc(x)}"`) : ''}${opts.map(e => li(e.n, e.n, ` data-ex="${esc(e.n)}"`)).join('')}${li('__txt', 'Skriv selv …')}</ul></div></div>`;
}
function exChoose(i, value) {
  const r = rowState(i); r.need = false;
  if (value === '__rand') edSetL(i, slotKey(r)); else if (value === '__txt') { r.txt = true; if (isSlot(edGetL(i))) edSetL(i, ''); } else edSetL(i, value);
  drawEdType(); const el = r.txt ? $('ed').querySelector(`[data-row="${i}"]`) : $('ed').querySelector(`[data-rex="${i}"] .combo-btn`); if (el) el.focus();
}
function comboClose(c) { if (!c) return; c.querySelector('.combo-list').hidden = true; c.querySelector('.combo-btn').setAttribute('aria-expanded', 'false'); c.classList.remove('open'); }
function comboOpen(c) {
  $('ed').querySelectorAll('.combo.open').forEach(o => { if (o !== c) comboClose(o); });
  const L = c.querySelector('.combo-list'), q = c.querySelector('.combo-q'); L.hidden = false; c.classList.add('open'); c.querySelector('.combo-btn').setAttribute('aria-expanded', 'true');
  q.value = ''; L.querySelectorAll('li').forEach(x => { x.hidden = false; }); const on = L.querySelector('li.on'); if (on) on.scrollIntoView({ block: 'nearest' }); q.focus();
}
function comboMove(c, d) {
  const items = [...c.querySelectorAll('li')].filter(x => !x.hidden); if (!items.length) return; let i = items.findIndex(x => x.classList.contains('hl')); i = Math.max(0, Math.min(items.length - 1, i + d));
  items.forEach(x => x.classList.remove('hl')); items[i].classList.add('hl'); items[i].scrollIntoView({ block: 'nearest' }); if (items[i].dataset.ex) demoShow(items[i].dataset.ex, items[i]);
}
$('ed').addEventListener('click', (e) => {
  const btn = e.target.closest('.combo-btn'); if (btn) { const c = btn.closest('.combo'); if (c.classList.contains('open')) comboClose(c); else comboOpen(c); return; }
  const li = e.target.closest('.combo-list li'); if (li) { const c = li.closest('.combo'); comboClose(c); demoHide(); exChoose(c.dataset.rex, li.dataset.v); return; }
  if (!e.target.closest('.combo')) $('ed').querySelectorAll('.combo.open').forEach(comboClose);
});
$('ed').addEventListener('input', (e) => { const q = e.target.closest('.combo-q'); if (!q) return; const s = q.value.trim().toLowerCase(); q.closest('.combo').querySelectorAll('li').forEach(x => { x.hidden = !!s && !x.textContent.toLowerCase().includes(s) && !x.dataset.v.startsWith('__'); }); });
$('ed').addEventListener('keydown', (e) => {
  const c = e.target.closest('.combo'); if (!c) return;
  if (e.key === 'Escape') { e.stopPropagation(); comboClose(c); demoHide(); c.querySelector('.combo-btn').focus(); }
  else if (e.key === 'ArrowDown') { e.preventDefault(); if (!c.classList.contains('open')) comboOpen(c); comboMove(c, 1); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); comboMove(c, -1); }
  else if (e.key === 'Enter' && c.classList.contains('open')) { e.preventDefault(); const hl = c.querySelector('li.hl') || [...c.querySelectorAll('li')].find(x => !x.hidden); if (hl) { comboClose(c); demoHide(); exChoose(c.dataset.rex, hl.dataset.v); } }
});
function exRow(x, i) {
  const r = rowState(i), sl = isSlot(x), eqs = edEqs(), d = ED.def, seq = d.kind === 'seq', stp = seq ? d.steps[i] : null;
  const tidK = seq ? `<input class="field sm" type="number" data-row="${i}" data-f="s" value="${stp.s}" min="1" max="7200" aria-label="Sekunder for trin ${i + 1}" inputmode="numeric"><select class="sm" data-row="${i}" data-f="k" aria-label="Type for trin ${i + 1}">${[['w', 'Arbejde'], ['r', 'Pause'], ['s', 'Skift']].map(o => `<option value="${o[0]}" ${stp.k === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>` : '';
  const m = seq && stp.k === 'w' && duo(x);
  if (m) { /* duo-trin: to øvelser i samme tid, hver med egne vælgere */
    const a = exSelects(keyOf(i, 0), m[0], `${i + 1}a`), b = exSelects(keyOf(i, 1), m[1], `${i + 1}b`);
    return `<div class="erow ex duo${(a.r.need && !m[0]) || (b.r.need && !m[1]) ? ' need' : ''}"><span class="n">${i + 1}</span><div class="duo-parts"><div class="duo-part"${a.cur ? ` data-ex="${esc(m[0])}"` : ''}>${a.html}</div><div class="duo-sep">og samtidig, skift når der kaldes</div><div class="duo-part"${b.cur ? ` data-ex="${esc(m[1])}"` : ''}>${b.html}</div></div><span class="rb">${tidK}${rowBtns(i)}</span></div>`;
  }
  if (stp && stp.k !== 'w') return `<div class="erow" data-row="${i}"><input class="field" data-row="${i}" data-f="l" value="${esc(x)}" aria-label="Navn på trin ${i + 1}"><span class="rb"><input class="field sm" type="number" data-row="${i}" data-f="s" value="${stp.s}" min="1" max="7200" aria-label="Sekunder for trin ${i + 1}" inputmode="numeric"><select class="sm" data-row="${i}" data-f="k" aria-label="Type for trin ${i + 1}">${[['w', 'Arbejde'], ['r', 'Pause'], ['s', 'Skift']].map(o => `<option value="${o[0]}" ${stp.k === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>${rowBtns(i)}</span></div>`;
  const sx = exSelects(i, x, i + 1), cur = sx.cur;
  return `<div class="erow ex${r.need && !x ? ' need' : ''}"${cur ? ` data-ex="${esc(x)}"` : ''}><span class="n">${i + 1}</span>${sx.html}<span class="rb">${tidK}${rowBtns(i)}</span></div>`;
}
function drawEdType() {
  const d = ED.def; let h = '';
  if (d.kind === 'iv') h = `<div class="nums">${numF('ed-work', 'Aktiv (sek.)', 'work', d.work, 1, 3600)}${numF('ed-rest', 'Pause (sek.)', 'rest', d.rest, 0, 3600)}${numF('ed-rounds', 'Runder', 'rounds', d.rounds, 1, 20)}${numF('ed-pick', 'Træk tilfældigt', 'pick', d.pick, 0, 99)}</div><p class="hint">"Træk tilfældigt" bestemmer, hvor mange øvelser blokken trækker fra listen hver gang. 0 betyder, at hele listen bruges i rækkefølge.</p>
    <div class="erows">${edHead(false)}${d.items.map((x, i) => exRow(x, i)).join('')}${edAddRow()}</div>`;
  else if (d.kind === 'pair') h = `<div class="nums">${numF('ed-sa', 'Slag (sek.)', 'sa', d.secs[0], 1, 3600)}${numF('ed-sb', 'Øvelse (sek.)', 'sb', d.secs[1], 0, 3600)}<label class="check f long" for="ed-swap"><input type="checkbox" id="ed-swap" ${d.swap ? 'checked' : ''}><span>Makkerne bytter roller, når tabellen er kørt</span></label></div><p class="hint">Sæt øvelsens tid til 0, hvis slag og øvelse køres i samme interval.</p>
    <div class="erows">${d.rows.map((r, i) => `<div class="erow"><span class="n">${i + 1}</span><input class="field" data-row="${i}" data-col="0" value="${esc(r[0])}" placeholder="Slag" aria-label="Slag ${i + 1}" autocomplete="off"><input class="field" data-row="${i}" data-col="1" value="${esc(r[1])}" placeholder="Øvelse" aria-label="Øvelse ${i + 1}" autocomplete="off">${rowBtns(i)}</div>`).join('')}</div>`;
  else if (ED.slim) h = `<div class="nums">${numF('ed-rounds', 'Gentag listen', 'rounds', d.rounds, 1, 20)}</div><p class="hint">Hvert trin har sin egen tid. Vælg kropsdel og type, og vælg så øvelsen. Typen til højre styrer farven i timeren: arbejde er rød, pause er blå.</p>
    <div class="erows seq">${edHead(true)}${d.steps.map((x, i) => exRow(x.l, i)).join('')}${edAddRow()}</div>`;
  else h = `<div class="nums">${numF('ed-rounds', 'Gentag listen', 'rounds', d.rounds, 1, 20)}</div><p class="hint">Hvert trin har sin egen tid. Typen styrer farven i timeren: arbejde er rød, pause er blå.</p>
    <div class="erows">${d.steps.map((x, i) => `<div class="erow"><span class="n">${i + 1}</span><input class="field" data-row="${i}" data-f="l" value="${esc(x.l)}" aria-label="Trin ${i + 1}" autocomplete="off"><input class="field sm" type="number" data-row="${i}" data-f="s" value="${x.s}" min="1" max="7200" aria-label="Sekunder for trin ${i + 1}" inputmode="numeric"><select class="sm" data-row="${i}" data-f="k" aria-label="Type for trin ${i + 1}">${[['w', 'Arbejde'], ['r', 'Pause'], ['s', 'Skift']].map(o => `<option value="${o[0]}" ${x.k === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>${rowBtns(i)}</div>`).join('')}</div>`;
  const A = ED.add;
  $('ed-type').innerHTML = h + `<div class="adder"><p class="lab">Tilføj øvelse: vælg først kropsdel, type og format</p><div class="adder-f"><select data-add="del" aria-label="Kropsdel"><option value="">Alle kropsdele</option>${DELE.map(([k, n]) => `<option value="${k}" ${A.del === k ? 'selected' : ''}>${n}</option>`).join('')}</select><select data-add="typ" aria-label="Type"><option value="">Alle typer</option>${TYPER.map(([k, n]) => `<option value="${k}" ${A.typ === k ? 'selected' : ''}>${n}</option>`).join('')}</select><select data-add="eq" aria-label="Udstyr">${edEqOpts(A.eq)}</select><select data-add="fmt" aria-label="Format"><option value="">Alle formater</option>${FMT.map(([k, n]) => `<option value="${k}" ${A.fmt === k ? 'selected' : ''}>${n}</option>`).join('')}</select><input class="field" type="search" data-add="q" value="${esc(A.q)}" placeholder="Søg, fx squat" aria-label="Søg i øvelserne" autocomplete="off"></div><div id="ed-sugg"></div><div class="sec-acts">${d.kind === 'iv' ? '<button class="btn sm" type="button" data-ed="addslot">Lad programmet trække en tilfældig af denne slags</button>' : ''}<button class="quiet" type="button" data-ed="addrow">Skriv selv en øvelse</button></div></div>`; edSum(); drawSugg();
}
/* Udstyrsfilter i "Tilføj øvelse": alt, blokken tillader (standard), kun kropsvægt, eller ét bestemt udstyr. Blokkens eget udstyr står øverst. */
function edEqOpts(cur) {
  const eqs = edEqs(), own = [...eqs].filter(Boolean), rest = EQUIP.map(e => e[0]).filter(k => !eqs.has(k));
  const opt = (v, n) => `<option value="${v}" ${cur === v ? 'selected' : ''}>${esc(n)}</option>`;
  return opt('', own.length ? 'Alt udstyr i blokken' : 'Kropsvægt') + (own.length ? opt('kv', 'Kun kropsvægt') + own.map(k => opt(k, 'Kun ' + EQN[k].toLowerCase())).join('') : '') + (rest.length ? `<optgroup label="Andet udstyr">${rest.map(k => opt(k, EQN[k])).join('')}</optgroup>` : '');
}
function drawSugg() {
  const d = ED.def, A = ED.add, toks = A.q.toLowerCase().split(/\s+/).filter(Boolean), kq = { dumb: 'dumb', ball: 'ball', bar: 'bar', slide: 'slide', trx: 'trx', bag: 'bag', plet: 'plet' }[d.kat];
  const eqs = A.eq === 'kv' ? new Set(['']) : A.eq ? new Set([A.eq]) : new Set(['', ...(d.needs || []), ...(kq ? [kq] : [])]), have = new Set(edList().map(x => (typeof x === 'string' ? x : Array.isArray(x) ? x[1] : x.l || '').toLowerCase()));
  const all = OEV().filter(e => (!A.del || e.del === A.del) && (!A.typ || e.typ === A.typ) && (!A.fmt || fmtOf(e) === A.fmt) && eqs.has(e.eq || '') && !have.has(e.n.toLowerCase()) && toks.every(t => e.n.toLowerCase().includes(t)))
    .sort((a, b) => ((b.kats || []).includes(d.kat) - (a.kats || []).includes(d.kat)) || a.n.localeCompare(b.n, 'da'));
  $('ed-sugg').innerHTML = all.length ? `<p class="hint">${all.length} øvelser passer. Tryk for at lægge en i blokken.</p><ul class="sugg">${all.slice(0, A.n).map(e => `<li data-ex="${esc(e.n)}"><button type="button" class="sug" data-sug="${esc(e.n)}" aria-label="Læg ${esc(e.n)} i blokken"><span class="sug-t"><b>${esc(e.n)}</b><span class="ex-tags"><span class="et">${esc(DELN[e.del])}</span><span class="et">${esc(TYPN[e.typ])}</span>${e.eq ? `<span class="et">${esc(EQN[e.eq])}</span>` : ''}${e.niv ? `<span class="et">${['', 'Let', 'Mellem', 'Svær'][e.niv]}</span>` : ''}</span>${e.desc ? `<span class="meta">${esc(e.desc)}</span>` : ''}</span><span class="sug-add" aria-hidden="true">Tilføj</span></button></li>`).join('')}</ul>${all.length > A.n ? '<button class="quiet" type="button" data-ed="more">Vis flere</button>' : ''}` : '<p class="hint">Ingen øvelser passer. Vælg en anden kropsdel eller type, eller skriv selv en øvelse.</p>';
}
const edList = () => ED.def.kind === 'iv' ? ED.def.items : ED.def.kind === 'pair' ? ED.def.rows : ED.def.steps;
const edBlank = () => ED.def.kind === 'iv' ? '' : ED.def.kind === 'pair' ? ['', ''] : { l: '', s: 30, k: 'w' };
/* Nyt arbejdstrin i en tidsplan, der følger mønsteret: samme sekunder som det sidste arbejdstrin, og står der en pause før det, gentages pausen først. Giver trinets plads. */
function seqPush(L, l) {
  let w = -1; for (let i = L.length - 1; i >= 0; i--) if (L[i].k === 'w' && L[i].l) { w = i; break; }
  const ref = w >= 0 ? L[w] : null, pause = w > 0 && L[w - 1].k === 'r' ? L[w - 1] : null;
  if (pause && L.length && L[L.length - 1].k === 'w') L.push({ ...pause });
  L.push({ l: l || '', s: ref ? ref.s : 30, k: 'w' }); return L.length - 1;
}
function edSum() { try { const c = compile({ ...ED.def, id: 'preview' }), secs = c.make(mulberry(7)).segs.reduce((a, x) => a + x.s, 0); $('ed-sum').textContent = `Varighed: ${mmss(secs)} min.`; } catch (e) { $('ed-sum').textContent = ''; } }
function switchKind(k) {
  const d = ED.def, from = d.kind; if (k === from) return; const blank = (k === 'iv' ? d.items.every(x => !x) : k === 'pair' ? d.rows.every(r => !r[0] && !r[1]) : d.steps.every(x => !x.l));
  if (blank) {
    const names = from === 'iv' ? d.items.filter(Boolean) : from === 'pair' ? d.rows.map(r => r[1] || r[0]).filter(Boolean) : [...new Set(d.steps.filter(x => x.k === 'w' && x.l).map(x => x.l))];
    if (k === 'iv' && names.length) d.items = names;
    if (k === 'pair' && names.length) d.rows = from === 'seq' ? names.map(x => ['', x]) : d.items.filter(Boolean).map(x => ['', x]);
    if (k === 'seq') { if (from === 'iv' && names.length) d.steps = ivSegs(names, +d.work || 30, +d.rest || 0, 1).map(x => ({ l: x.l, s: x.s, k: x.k })); if (from === 'pair') d.steps = d.rows.filter(r => r[0] || r[1]).flatMap(r => [{ l: r[0] || 'Slag', s: +d.secs[0] || 20, k: 'w' }, ...(+d.secs[1] ? [{ l: r[1] || 'Øvelse', s: +d.secs[1], k: 'w' }] : [])]); if (!d.steps.length) d.steps = [{ l: '', s: 30, k: 'w' }]; }
  }
  d.kind = k; drawEdType();
}
function edClean() {
  if (ED.def.kind === 'iv' || (ED.def.kind === 'seq' && ED.slim)) { const L0 = ED.def.kind === 'iv' ? ED.def.items : ED.def.steps.map(x => x.l), i = L0.findIndex((x, k) => !x && ED.rs[k] && ED.rs[k].need); if (i >= 0) { toast(`Vælg en øvelse på plads ${i + 1}, eller fjern pladsen.`); const el = $('ed').querySelector(`[data-rex="${i}"]`); if (el) el.focus(); return null; } }
  const d = JSON.parse(JSON.stringify(ED.def)); d.name = (d.name || '').trim(); d.setup = (d.setup || '').trim(); d.w = +d.w || 1; d.cat = KBY[d.kat].cat;
  if (!d.u || d.u === 'egen') delete d.u;
  if (!d.name) { toast('Giv blokken et navn.'); const n = $('ed-name'); if (n) n.focus(); return null; }
  if (d.kind === 'iv') { d.items = d.items.map(x => x.trim()).filter(Boolean); if (!d.items.length) return toast('Tilføj mindst én øvelse.'), null; d.pick = Math.min(+d.pick || 0, d.items.length); delete d.rows; delete d.steps; delete d.secs; delete d.swap; delete d.head; }
  else if (d.kind === 'pair') { d.rows = d.rows.map(r => [r[0].trim(), r[1].trim()]).filter(r => r[0] || r[1]); if (!d.rows.length) return toast('Tilføj mindst én række med slag og øvelse.'), null; delete d.items; delete d.steps; delete d.pick; delete d.work; delete d.rest; delete d.rounds; }
  else { d.steps = d.steps.map(x => ({ l: x.l.trim(), s: +x.s || 30, k: x.k })).filter(x => x.l); if (!d.steps.length) return toast('Tilføj mindst ét trin.'), null; delete d.items; delete d.rows; delete d.secs; delete d.swap; delete d.pick; delete d.work; delete d.rest; delete d.head; }
  return d;
}
function edSave(how) {
  const d = edClean(); if (!d) return; const m = ED.m, mode = ED.mode, addTo = ED.addTo; let id;
  if (how === 'here') { id = m.temp ? m.id : newId('t'); d.temp = true; }
  else if (how === 'copy') { id = newId('c'); if (m && d.name === m.name) d.name += ' (kopi)'; }
  else id = mode === 'lib' ? m.id : mode === 'prog' && m.custom && !m.temp ? m.id : newId('c');
  d.id = id; if (how !== 'here') delete d.temp; custom = custom.filter(c => c.id !== id); custom.push(d);
  const target = mode === 'prog' ? { s: ED.s, bi: ED.bi } : null; closeEditor();
  if (target && prog.sections[target.s] && prog.sections[target.s].blocks[target.bi]) { const old = prog.sections[target.s].blocks[target.bi]; prog.sections[target.s].blocks[target.bi] = { mid: id, seed: old.seed, fit: 0, lock: old.lock }; }
  saveLib();
  if (addTo && BYID[id]) { const s = ensureSec(d.kat); placeBlocks(s, [build({ mid: id, seed: rnd(), fit: 0 })]); if (d.kat === 'warm') warmOpen = false; drawProg(); toSec(d.kat); return toast(`${d.name} er gemt i biblioteket og lagt i programmet.`); }
  toast(how === 'here' ? 'Blokken er ændret i dette program.' : 'Blokken er gemt i biblioteket.');
}
$('ed').addEventListener('input', (e) => {
  if (!ED) return; const t = e.target, d = ED.def;
  if (t.id === 'ex-q') { EX.q = t.value; return drawExResults(); }
  if (t.dataset.add) { ED.add[t.dataset.add] = t.value; ED.add.n = 24; return drawSugg(); }
  if (t.dataset.k) { d[t.dataset.k] = t.value; if (t.dataset.k === 'kat') { if (!KBY[d.kat].u.some(x => x[0] === d.u)) d.u = 'egen'; $('ed-u').innerHTML = subOpts(d); } }
  else if (t.dataset.n) { const k = t.dataset.n, v = t.value === '' ? 0 : +t.value; if (k === 'sa') d.secs[0] = v; else if (k === 'sb') d.secs[1] = v; else d[k] = v; }
  else if (t.dataset.row !== undefined) { const i = +t.dataset.row; if (d.kind === 'iv') { d.items[i] = t.value; const tg = $('ed').querySelector(`[data-tag="${i}"]`); if (tg) tg.textContent = t.value.trim() ? exTag(t.value) : ''; } else if (d.kind === 'pair') d.rows[i][+t.dataset.col] = t.value; else if (t.dataset.f === 'l') edSetL(t.dataset.row, t.value); else d.steps[i][t.dataset.f] = t.dataset.f === 's' ? (+t.value || 0) : t.value; }
  else return; edSum();
});
$('ed').addEventListener('change', (e) => {
  if (!ED) return; const t = e.target, d = ED.def;
  if (t.name === 'ed-kind') return switchKind(t.value);
  if (t.dataset.rdel !== undefined || t.dataset.rtyp !== undefined || t.dataset.rfmt !== undefined) {
    const i = t.dataset.rdel ?? t.dataset.rtyp ?? t.dataset.rfmt, r = rowState(i), x = edGetL(i); if (t.dataset.rdel !== undefined) r.del = t.value; else if (t.dataset.rtyp !== undefined) r.typ = t.value; else r.fmt = t.value;
    if (isSlot(x)) edSetL(i, slotKey(r)); else if (x.trim() && !r.txt && !fitsRow(x, r)) { edSetL(i, ''); r.need = true; }
    drawEdType(); const el = $('ed').querySelector(`[data-rex="${i}"] .combo-btn`) || $('ed').querySelector(`[data-rex="${i}"]`) || $('ed').querySelector(`[data-row="${i}"]`); if (el && edGetL(i) === '') { el.focus(); toast(`Vælg en ny øvelse på plads ${parseKey(i).i + 1}, der passer til det, du har valgt.`); } return;
  }
  if (t.dataset.rex !== undefined && t.tagName === 'SELECT') { exChoose(t.dataset.rex, t.value); return; }
  if (t.dataset.need) { d.needs = t.checked ? [...new Set([...d.needs, t.dataset.need])] : d.needs.filter(n => n !== t.dataset.need); return; }
  if (t.id === 'ed-swap') { d.swap = t.checked; return edSum(); }
  if (t.id === 'ex-src') EX.src = t.value; else if (t.id === 'ex-eq') EX.eq = t.value; else if (t.id === 'ex-del') EX.del = t.value; else if (t.id === 'ex-typ') EX.typ = t.value; else if (t.id === 'ex-hall') EX.hall = t.checked; else return;
  drawExResults();
});
$('ed').addEventListener('focusin', (e) => { if (ED && e.target.dataset.col !== undefined) ED.col = +e.target.dataset.col; });
$('ed').addEventListener('click', (e) => {
  if (!ED) return; if (e.target === $('ed')) return closeEditor(); const pk = e.target.closest('[data-pick]');
  if (pk) { const en = EX.res[+pk.dataset.pick], d = ED.def; if (!en) return;
    if (d.kind === 'iv') { const i = d.items.findIndex(x => !x); if (i >= 0) d.items[i] = en.n; else d.items.push(en.n); }
    else if (d.kind === 'pair') { const col = en.src === 'slag' ? 0 : ED.col === 0 ? 0 : 1, i = d.rows.findIndex(r => !r[col]); if (i >= 0) d.rows[i][col] = en.n; else { const r = ['', '']; r[col] = en.n; d.rows.push(r); } }
    else { const i = d.steps.findIndex(x => !x.l); if (i >= 0) d.steps[i].l = en.n; else seqPush(d.steps, en.n); }
    drawEdType(); return toast(`"${en.n}" er lagt i blokken.`); }
  const sg = e.target.closest('[data-sug]');
  if (sg) { const n = sg.dataset.sug, d = ED.def, L0 = edList(); if (d.kind === 'iv') { const i = L0.findIndex(x => !x); if (i >= 0) { L0[i] = n; ED.rs[i] = undefined; } else L0.push(n); } else if (d.kind === 'pair') { const i = L0.findIndex(r => !r[1]); if (i >= 0) L0[i][1] = n; else L0.push(['', n]); } else { const i = L0.findIndex(x => !x.l); if (i >= 0) L0[i].l = n; else seqPush(L0, n); } drawEdType(); return toast(`"${n}" er lagt i blokken.`); }
  const dc = e.target.closest('[data-dice]'); if (dc) return exDice(dc.dataset.k, dc.dataset.dice);
  const btn = e.target.closest('[data-ed]'); if (!btn) return; const act = btn.dataset.ed, i = +btn.dataset.i, L = edList();
  if (act === 'close') return closeEditor();
  if (act === 'full') { ED.slim = false; drawEditor(); return; }
  if (act === 'addrow') { const i = ED.def.kind === 'seq' ? seqPush(L) : (L.push(edBlank()), L.length - 1); let pv = null; if (ED.def.kind === 'seq') for (let j = i - 1; j >= 0; j--) if (L[j].k === 'w' && L[j].l) { pv = rowState(j); break; } ED.rs[i] = pv ? { del: pv.del, typ: pv.typ, fmt: pv.fmt } : { del: '', typ: '' }; drawEdType(); const el = document.querySelector(`[data-rdel="${i}"]`); if (el) { el.focus(); el.scrollIntoView({ block: 'nearest' }); } return; }
  if (act === 'addslot') { ED.rs[L.length] = { del: ED.add.del, typ: ED.add.typ, fmt: ED.add.fmt }; L.push(slotKey(ED.add)); drawEdType(); return toast('En tilfældig øvelse er lagt i blokken.'); }
  if (act === 'more') { ED.add.n += 24; return drawSugg(); }
  if (act === 'addrow') { L.push(edBlank()); drawEdType(); const ins = $('ed-type').querySelectorAll('.erow input.field'); const last = [...ins].filter(x => +x.dataset.row === L.length - 1)[0]; if (last) last.focus(); return; }
  const R = ED.rs; if ((ED.def.kind === 'iv' || ED.slim) && (act === 'up' || act === 'down' || act === 'rm')) { while (R.length < L.length) R.push(undefined); }
  if (act === 'up' && i > 0) { [L[i - 1], L[i]] = [L[i], L[i - 1]]; if ((ED.def.kind === 'iv' || ED.slim)) [R[i - 1], R[i]] = [R[i], R[i - 1]]; return drawEdType(); }
  if (act === 'down' && i < L.length - 1) { [L[i + 1], L[i]] = [L[i], L[i + 1]]; if ((ED.def.kind === 'iv' || ED.slim)) [R[i + 1], R[i]] = [R[i], R[i + 1]]; return drawEdType(); }
  if (act === 'rm') { L.splice(i, 1); if ((ED.def.kind === 'iv' || ED.slim)) R.splice(i, 1); if (!L.length) L.push(edBlank()); return drawEdType(); }
  if (act === 'save-lib') return edSave('lib'); if (act === 'save-copy') return edSave('copy'); if (act === 'save-here') return edSave('here');
  if (act === 'reset' || act === 'del') { const id = ED.m.id; custom = custom.filter(c => c.id !== id); if (act === 'del') delete pref[id]; closeEditor(); saveLib(); toast(act === 'reset' ? 'Rutinen er tilbage til originalen.' : 'Blokken er slettet.'); }
});

/* ---------- start: et tomt program, klar til at blive bygget ---------- */
if (hist.length && typeof hist[0] === 'string') hist = hist.map(h => h.split(','));
setOvx(ovx); setCustom(custom, pref); calcBase();
(function readDraft() { const d = LS.get('draft', null); if (!d || !d.code) return; const p = decode(d.code); if (p && p.sections.length) draft = { code: d.code, title: d.title || '', name: d.title || p.title, total: p.total }; })();
prog = emptyProg(); drawSettings(); drawSaved(); drawProg(); route(); cloudInit();
/* Når appen kommer frem igen (telefonen låses op, fanen vælges), hentes skyen igen, højst hvert halve minut, så en kladde fra pc'en dukker op uden genindlæsning. */
let cloudSeen = Date.now(); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && cloudRef && Date.now() - cloudSeen > 30000) { cloudSeen = Date.now(); cloudInit(); } });

/* Figur i høj kvalitet (prøve): åbn, skift øvelse, tempo, luk */
document.addEventListener('click', (e) => {
  const o = e.target.closest('[data-hqopen]'); if (o) { HQ.open(o.dataset.hqopen); return; }
  if (e.target.closest('#hq [data-hqclose]')) { $('hq').close(); return; }
});
$('hq').addEventListener('close', () => HQ.close());
$('hq-sp').addEventListener('input', (e) => HQ.setSpeed(+e.target.value));
addEventListener('resize', () => { if ($('hq').open && HQ.R) { const cv = $('hq-cv'); HQ.R.renderer.setSize(cv.clientWidth, cv.clientHeight, false); HQ.R.cam.aspect = cv.clientWidth / cv.clientHeight; HQ.R.cam.updateProjectionMatrix(); } });
