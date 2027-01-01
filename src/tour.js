/* ===== Guiden "Sådan gør du" og velkomsten første gang =====
   Trinene peger på elementer i siden (sel). Hvert trin kan have en handling (do), der gør elementet synligt: laver et eksempelprogram,
   åbner vælgeren osv. Fremhævningen er et hul i en mørk flade (box-shadow på #tour-spot) og et kort med tekst ved siden af.
   Første gang (bx.tour mangler) vises #welcome med valget "Vis mig, hvordan man gør" eller "Jeg ved, hvordan man gør". */
const TOUR = { i: -1, made: false, on: false };
const TOUR_STEPS = [
  { sel: '#f-dur', h: 'Vælg timens længde', p: 'Start med at vælge, hvor lang timen er: 45, 60, 75 eller 90 minutter. Tidslinjen på tavlen viser, hvor meget af tiden der er fyldt ud.' },
  { sel: '[data-kat="warm"]', h: 'Tilføj kategorier', p: 'Timen bygges af kategorier: opvarmning, plethandsker, sandsæk, gulvøvelser og så videre. Tryk på et kort for at se rutinerne i kategorien.', do: () => { if (view !== 'prog') goView('prog'); } },
  { sel: '#picker', h: 'Vælgeren', p: 'Her ligger alle rutiner i kategorien. Søg, filtrér på underkategori eller makkerformat, og hold musen over en rutine for at se, hvad den går ud på, med salkort og øvelser. Tryk "Tilføj" for at lægge den i programmet.', do: () => { if (!$('picker').open) openPicker('warm'); }, pos: 'center' },
  { sel: '#pk-auto', h: 'Eller lad programmet vælge', p: 'Har du travlt, så tryk her. Programmet vælger selv rutiner, der passer til kategoriens andel af timen. Du kan altid bytte dem bagefter.', do: () => { if (!$('picker').open) openPicker('warm'); } },
  { sel: '#btn-random', h: 'Et helt program med ét tryk', p: 'Vil du have hele timen lagt på én gang, så tryk "Lav tilfældigt program". Det tager hensyn til dit udstyr og undgår rutiner fra de seneste programmer. Vi laver et nu, så du kan se, hvordan en træning ser ud.', do: () => { if ($('picker').open) $('picker').close(); } },
  { sel: '#prog .blk', h: 'Blokkene i programmet', p: 'Hver rutine er en blok med tid, øvelser og en kort opsætning. Hold musen over øvelserne for at se en animation og "Sådan gør du". Hold musen over blokkens navn for at se salkortet.', do: () => { if ($('picker').open) $('picker').close(); if (isEmpty()) { randomProgram(); TOUR.made = true; } } },
  { sel: '#prog .blk [data-act="edit"]', h: 'Ret øvelserne', p: '"Vælg øvelser" åbner en tabel, hvor du bestemmer hver øvelse efter kropsdel og type. På hver øvelse i blokken finder du også "Skift" og "Tilfældig", og "Tilfældig på alle" bytter hele blokken på én gang.' },
  { sel: '#prog .blk [data-act="time"]', h: 'Juster tiden', p: 'Tryk "Juster tid" eller på minuttallet for at ændre arbejde, pause og runder. Ændringen gælder kun i dette program.' },
  { sel: '#prog .blk [data-act="swap"], #prog .blk [data-act="mix"], #prog .blk [data-act="edit"]', h: 'Byt, bland og flyt', p: '"Tilfældig anden rutine" bytter hele blokken til en tilfældig anden rutine i samme kategori, "Bland øvelser" trækker nye øvelser, og med grebet ved klokkeslættet (eller pilene) flytter du blokken, hvorhen du vil, også ind mellem rutinerne i en anden kategori. Alt kan fortrydes med "Fortryd" i beskeden nederst.' },
  { sel: '#btn-fill', h: 'Fyld resten af timen', p: 'Mangler der tid, fordeler "Fyld resten af timen" den på de kategorier, der allerede er i programmet. "Fyld resten tilfældigt" lader det, du har valgt, stå og fylder resten med tilfældige kategorier og rutiner.', opt: true },
  { sel: '#btn-run', h: 'Start timer', p: 'I salen trykker du "Start timer". Timeren viser øvelsen med animation, tid, næste øvelse og bipper ved skift. Mellemrum starter og pauser, piletaster skifter interval. "Vent på mig" holder pause efter hver blok, til du er klar.' },
  { sel: '#btn-save', h: 'Gem, del og kopiér', p: '"Gem program" lægger timen i listen til højre, "Del" kopierer en kode, som en kollega kan åbne, og "Kopiér som tekst" giver en læsbar udgave til noter.' },
  { sel: '#saved-h', h: 'Gemte programmer og synkronisering', p: 'Dine programmer gemmes her. Logger du ind med Google, følger programmer, kladde og egne blokke med til telefonen og tilbage. Det, du er i gang med, kan altid hentes med "Fortsæt, hvor du slap".' },
  { sel: '#f-eq', h: 'Udstyr i salen', p: 'Slå det udstyr fra, du ikke har i dag. Rutiner, der kræver det, kan så ikke vælges, og forslagene tager hensyn til det.' },
  { sel: '#tab-lib', h: 'Biblioteket', p: 'Under Bibliotek finder du alle rutiner og alle øvelser, kan slå rutiner fra i forslag, kopiere og rette dem, og bygge dine egne blokke af enkelte øvelser.' },
  { sel: '#btn-howto', h: 'Det var det hele', p: 'Guiden ligger altid her under "Sådan gør du". God træning!' },
];
function tourEl(step) { for (const s of step.sel.split(',')) { const el = document.querySelector(s.trim()); if (el && el.getClientRects().length) return el; } return null; }
function tourShow(i) {
  if (i < 0) i = 0; if (i >= TOUR_STEPS.length) return tourEnd();
  const st = TOUR_STEPS[i]; if (st.do) st.do();
  let el = tourEl(st); if (!el && st.opt) return tourShow(i > TOUR.i ? i + 1 : i - 1);
  TOUR.i = i; const t = $('tour'); t.hidden = false; TOUR.on = true;
  /* En åben <dialog> ligger i browserens øverste lag, over alt andet. Guiden flyttes derfor ind i den, når den er åben, og tilbage i body, når den er lukket. */
  const host = document.querySelector('dialog[open]:not(#welcome)') || document.body; if (t.parentNode !== host) host.appendChild(t);
  $('tour-n').textContent = `Trin ${i + 1} af ${TOUR_STEPS.length}`; $('tour-h').textContent = st.h; $('tour-p').textContent = st.p; $('tour-prev').disabled = i === 0; $('tour-next').textContent = i === TOUR_STEPS.length - 1 ? 'Færdig' : 'Næste';
  if (!el) { tourPlace(null, st); return; }
  el.scrollIntoView({ block: 'center', behavior: reduceMotion() ? 'auto' : 'smooth' });
  setTimeout(() => tourPlace(el, st), 320); setTimeout(() => tourPlace(el, st), 700);
}
function tourPlace(el, st) {
  const spot = $('tour-spot'), card = $('tour-card'), m = 8, host = $('tour').parentNode;
  /* Ligger guiden inde i en dialog, er dens "skærm" dialogens boks: koordinater regnes fra dialogens kant, og kortet holdes inden for den. */
  const hr = host === document.body ? { left: 0, top: 0, width: innerWidth, height: innerHeight } : host.getBoundingClientRect();
  const vw = hr.width, vh = hr.height, ox = hr.left, oy = hr.top;
  if (!el) { spot.style.cssText = 'left:50%;top:40%;width:0;height:0'; card.style.left = Math.max(12, vw / 2 - 190) + 'px'; card.style.top = vh * .4 + 'px'; return; }
  const g = el.getBoundingClientRect(), r = { left: g.left - ox, top: g.top - oy, right: g.right - ox, bottom: g.bottom - oy, width: g.width, height: g.height }; const big = st.pos === 'center';
  spot.style.left = (r.left - m) + 'px'; spot.style.top = (r.top - m) + 'px'; spot.style.width = (r.width + 2 * m) + 'px'; spot.style.height = (r.height + 2 * m) + 'px';
  const cw = Math.min(380, vw - 24), ch = card.offsetHeight || 180; let x, y;
  if (innerWidth <= 600) { x = 12; y = vh - ch - 12; }
  else if (big) { x = Math.max(12, Math.min(vw - cw - 12, r.left + r.width / 2 - cw / 2)); y = Math.max(12, Math.min(vh - ch - 12, r.top + 60)); }
  else { y = r.bottom + 16; if (y + ch > vh - 12) y = r.top - ch - 16; if (y < 12) { y = Math.max(12, Math.min(vh - ch - 12, r.top)); x = r.right + 16 + cw <= vw - 12 ? r.right + 16 : r.left - cw - 16; } else x = Math.max(12, Math.min(vw - cw - 12, r.left)); }
  x = Math.max(12, Math.min(vw - cw - 12, x)); y = Math.max(12, Math.min(vh - ch - 12, y));
  card.style.left = x + 'px'; card.style.top = y + 'px';
}
function tourStart() { try { localStorage.setItem('bx.tour', '1'); } catch (e) { /* ok */ } if ($('welcome').open) $('welcome').close(); TOUR.made = false; tourShow(0); }
function tourEnd() {
  const t = $('tour'); t.hidden = true; TOUR.on = false; TOUR.i = -1; if ($('picker').open) $('picker').close(); if (t.parentNode !== document.body) document.body.appendChild(t);
  if (TOUR.made && !isEmpty()) { clearProgram(); toast('Eksempelprogrammet fra guiden er ryddet. Byg din egen træning, eller tryk "Lav tilfældigt program".'); TOUR.made = false; }
  $('btn-howto').focus({ preventScroll: true });
}
$('btn-howto').addEventListener('click', tourStart);
$('tour-next').addEventListener('click', () => tourShow(TOUR.i + 1));
$('tour-prev').addEventListener('click', () => tourShow(TOUR.i - 1));
$('tour-close').addEventListener('click', tourEnd);
$('tour-dim').addEventListener('click', tourEnd);
document.addEventListener('keydown', (e) => { if (!TOUR.on) return; if (e.key === 'Escape') { e.stopPropagation(); tourEnd(); } else if (e.key === 'ArrowRight') tourShow(TOUR.i + 1); else if (e.key === 'ArrowLeft') tourShow(TOUR.i - 1); }, true);
addEventListener('resize', () => { if (TOUR.on && TOUR.i >= 0) tourPlace(tourEl(TOUR_STEPS[TOUR.i]), TOUR_STEPS[TOUR.i]); });
/* Første gang */
$('welcome-go').addEventListener('click', tourStart);
$('welcome-skip').addEventListener('click', () => { try { localStorage.setItem('bx.tour', '1'); } catch (e) { /* ok */ } $('welcome').close(); });
(function firstTime() { let seen = '1'; try { seen = localStorage.getItem('bx.tour'); } catch (e) { seen = '1'; } if (!seen) setTimeout(() => { try { $('welcome').showModal(); } catch (e) { /* ok */ } }, 600); })();
