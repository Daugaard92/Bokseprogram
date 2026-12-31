
/* ===== Animationer: streg-figurer, der viser bevægelsen i en øvelse =====
   En animation bygges af byggeklodser (MOVES). Hver klods er én gentagelse af en bevægelse, set fra siden (figuren vender mod højre)
   eller forfra. En øvelse beskrives som en række klodser med antal, tempo og side, fx "3 langsomme hop til siden og 4 hurtige":
     { s: [['hopside', 3, 'slow'], ['hopside', 4, 'fast']], c: '3 langsomme hop til siden, 4 hurtige' }
   Beskrivelserne for de enkelte øvelser ligger i ANIMDATA (anim-data.js). Mangler en øvelse, findes en klods ud fra ord i navnet.

   En stilling er vinkler i grader:
   t        overkroppen fra lodret op; fra siden er plus lænet frem, forfra er plus lænet mod højre
   aNu aNf  nær arm: overarm og underarm fra lodret ned, plus er fremad (forfra: udad). aF… er den fjerne arm
   lNt lNs  nær ben: lår og skinneben fra lodret ned, plus er fremad (forfra: udad). lF… er det fjerne ben
   air      løft over gulvet i px, dx forskydning i px (forfra: plus er mod højre).
   Figuren sættes ned, så det laveste punkt rører gulvet, og klodsens anker (fødder, hænder eller hofte) står stille. */
const AN_L = { torso: 46, head: 9, neck: 4, ua: 24, fa: 22, th: 30, sh: 30, foot: 8 };
const P0 = { t: 0, aNu: 6, aNf: 6, aFu: -6, aFf: -6, lNt: 0, lNs: 0, lFt: 0, lFs: 0, air: 0, dx: 0, nk: 0 };
const pose = (o) => ({ ...P0, ...o });
const arms = (u, f) => ({ aNu: u, aNf: f, aFu: u, aFf: f }), legs = (t, s) => ({ lNt: t, lNs: s, lFt: t, lFs: s });
/* faste stillinger fra siden */
const ARMF = arms(90, 90);
const SQ = { t: 40, ...ARMF, ...legs(80, -24) }, HSQ = { t: 22, ...arms(60, 80), ...legs(48, -18) };
const GUARD = { t: 6, aNu: 12, aNf: 168, aFu: 22, aFf: 160, lNt: -14, lNs: -14, lFt: 14, lFs: 6 };
/* planke og armbøjning: vinklerne er regnet, så hænder (eller albuer) og tæer står på gulvet samtidig */
const PLK = { t: 68.5, ...arms(0, 0), ...legs(-68.5, -68.5) }, PLKL = { t: 81, ...arms(0, 90), ...legs(-81, -81) }, PDN = { t: 78, ...arms(-70, 10), ...legs(-78, -78) };
const LIE = { t: -90, ...arms(-95, -95), ...legs(90, 90) }, BENT = { t: -90, ...arms(-95, -95), ...legs(135, 45) };
const SEAT = { t: -12, ...arms(40, 60), ...legs(90, 90) }, SEATB = { t: -30, ...arms(60, 90), ...legs(125, 40) };
const QUAD = { t: 88, ...arms(0, 0), ...legs(0, -90) }, PRONE = { t: 90, ...arms(170, 170), ...legs(-90, -90) };
const CRAB = { t: -70, ...arms(-30, -10), ...legs(110, 0) };
/* faste stillinger forfra (nær = højre side af figuren på skærmen) */
const FS = { ...arms(8, 8), ...legs(3, 3) }, FG = { ...arms(18, 195), ...legs(12, 10) }, FWIDE = { ...arms(8, 8), ...legs(18, 18) };
/* Klodserne. f() giver én gentagelse som [stilling, sek.]; første stilling er udgangsstillingen.
   v: 's' fra siden eller 'f' forfra, a: anker ('feet', 'hands', 'hip', 'mid', 'none'), uni: bevægelsen har en side og skifter side hver gang. */
const M = (v, a, f, o = {}) => ({ v, a, f, ...o });
const MOVES = {
  /* ---- ben ---- */
  stand: M('s', 'feet', () => [[{}, .6]], { n: 'Stå' }),
  squat: M('s', 'feet', () => [[{}, .55], [SQ, .55]], { n: 'Squat' }),
  squathold: M('s', 'feet', () => [[SQ, .9], [{ ...SQ, t: 38 }, .9]], { n: 'Squat-hold', hold: 1 }),
  halfsquat: M('s', 'feet', () => [[{}, .45], [HSQ, .45]], { n: 'Halv squat' }),
  squatpulse: M('s', 'feet', () => [[SQ, .25], [{ ...SQ, t: 34, ...legs(70, -22) }, .25]], { n: 'Squat-puls' }),
  sumosquat: M('f', 'feet', () => [[{ ...FWIDE, ...arms(10, 170) }, .55], [{ ...arms(10, 170), ...legs(60, -10) }, .55]], { n: 'Sumo squat' }),
  jumpsquat: M('s', 'feet', () => [[SQ, .4], [{ ...arms(170, 170), air: 26 }, .32], [{ t: 10, ...legs(20, -10) }, .22]], { n: 'Squathop' }),
  tuckjump: M('s', 'feet', () => [[HSQ, .35], [{ t: 10, ...arms(60, 120), ...legs(95, -40), air: 34 }, .3], [{ t: 8, ...legs(15, -8) }, .22]], { n: 'Tuck jump' }),
  popsquat: M('f', 'feet', () => [[{ ...FS }, .2], [{ ...FS, air: 12 }, .18], [{ ...arms(20, 150), ...legs(45, -25) }, .3], [{ ...FS, air: 12 }, .18]], { n: 'Pop squat' }),
  calfraise: M('s', 'feet', () => [[{}, .5], [{ lNs: -12, lFs: -12, air: 6 }, .5]], { n: 'Tåhævning' }),
  wallsit: M('s', 'feet', () => [[{ t: 0, ...arms(80, 80), ...legs(88, 0) }, 1], [{ t: 0, ...arms(78, 78), ...legs(86, 0) }, 1]], { n: 'Vægsquat', wall: 1, hold: 1 }),
  lunge: M('s', 'mid', () => [[{}, .45], [{ t: 2, lFt: 84, lFs: 2, lNt: -22, lNs: -88 }, .6]], { n: 'Udfald', uni: 1 }),
  backlunge: M('s', 'mid', () => [[{}, .45], [{ t: 4, lFt: 80, lFs: 4, lNt: -30, lNs: -92, dx: -10 }, .6]], { n: 'Bagudfald', uni: 1 }),
  jumplunge: M('s', 'mid', () => [[{ t: 2, lFt: 84, lFs: 2, lNt: -22, lNs: -88 }, .35], [{ ...arms(60, 90), air: 24, ...legs(20, -10) }, .25], [{ t: 2, lNt: 84, lNs: 2, lFt: -22, lFs: -88 }, .35], [{ ...arms(60, 90), air: 24, ...legs(20, -10) }, .25]], { n: 'Springudfald' }),
  sidelunge: M('f', 'none', () => [[FS, .45], [{ t: 18, ...arms(25, 150), lNt: 60, lNs: -20, lFt: 30, lFs: 30, dx: 14 }, .6]], { n: 'Sideudfald', uni: 1 }),
  curtsy: M('f', 'none', () => [[FS, .45], [{ ...arms(20, 150), lNt: 35, lNs: -30, lFt: -25, lFs: 10 }, .6]], { n: 'Curtsy lunge', uni: 1 }),
  stepup: M('s', 'none', () => [[{ lFt: 70, lFs: 0 }, .4], [{ lFt: 5, lFs: 0, lNt: 50, lNs: -40, air: 34 }, .5]], { n: 'Step-up', stool: 1, uni: 1 }),
  pistol: M('s', 'feet', () => [[{ lFt: 80, lFs: 80, ...ARMF }, .5], [{ t: 45, ...ARMF, lNt: 85, lNs: -30, lFt: 88, lFs: 88 }, .8]], { n: 'Etbens squat', uni: 1 }),
  deadlift1: M('s', 'feet', () => [[{}, .5], [{ t: 82, ...arms(0, 0), lNt: 8, lNs: -6, lFt: -82, lFs: -82 }, .7]], { n: 'Etbens dødløft', uni: 1 }),
  glutekick: M('s', 'hands', () => [[QUAD, .45], [{ ...QUAD, lNt: -95, lNs: -95 }, .45]], { n: 'Bagspark på alle fire', uni: 1 }),
  /* ---- løb, hop og fodarbejde ---- */
  highknee: M('s', 'mid', () => [[{ lNt: 88, lNs: 0, aNu: -40, aNf: 40, aFu: 40, aFf: 120, air: 4 }, .22], [{ lFt: 88, lFs: 0, aFu: -40, aFf: 40, aNu: 40, aNf: 120, air: 4 }, .22]], { n: 'Høje knæ' }),
  kneeup: M('s', 'mid', () => [[{}, .35], [{ lNt: 90, lNs: 0, aNu: -30, aNf: 50, aFu: 40, aFf: 110 }, .45]], { n: 'Knæløft', uni: 1 }),
  buttkick: M('s', 'mid', () => [[{ lNt: -8, lNs: -150, aNu: 30, aNf: 120, aFu: -30, aFf: 40, air: 3 }, .22], [{ lFt: -8, lFs: -150, aFu: 30, aFf: 120, aNu: -30, aNf: 40, air: 3 }, .22]], { n: 'Hælspark' }),
  run: M('s', 'mid', () => [[{ t: 10, lNt: 45, lNs: -10, lFt: -30, lFs: -90, aNu: -40, aNf: 40, aFu: 45, aFf: 120, air: 5 }, .26], [{ t: 10, lFt: 45, lFs: -10, lNt: -30, lNs: -90, aFu: -40, aFf: 40, aNu: 45, aNf: 120, air: 5 }, .26]], { n: 'Løb' }),
  sprint: M('s', 'mid', () => [[{ t: 22, lNt: 70, lNs: -10, lFt: -40, lFs: -110, aNu: -60, aNf: 30, aFu: 70, aFf: 140, air: 7 }, .17], [{ t: 22, lFt: 70, lFs: -10, lNt: -40, lNs: -110, aFu: -60, aFf: 30, aNu: 70, aNf: 140, air: 7 }, .17]], { n: 'Spurt' }),
  jogback: M('s', 'mid', () => [[{ t: -4, lNt: -30, lNs: -40, lFt: 15, lFs: 0, ...arms(20, 150), air: 3 }, .3], [{ t: -4, lFt: -30, lFs: -40, lNt: 15, lNs: 0, ...arms(20, 150), air: 3 }, .3]], { n: 'Baglæns løb' }),
  quickfeet: M('f', 'none', () => [[{ ...FG, ...legs(20, -10), lNt: 26, air: 3 }, .12], [{ ...FG, ...legs(20, -10), lFt: 26, air: 3 }, .12]], { n: 'Hurtige fødder' }),
  shuffle: M('f', 'none', () => [[{ ...FG, ...legs(18, 6), dx: -10 }, .2], [{ ...FG, ...legs(6, 6), air: 5, dx: 4 }, .2], [{ ...FG, ...legs(18, 6), dx: 14 }, .2]], { n: 'Sidelæns skridt', uni: 1 }),
  hopside: M('f', 'none', () => [[{ ...FS, ...legs(4, -10), dx: -28 }, .22], [{ ...arms(30, 60), ...legs(6, -4), air: 20, dx: 0 }, .22], [{ ...FS, ...legs(4, -10), dx: 28 }, .22]], { n: 'Hop til siden', uni: 1 }),
  hopfb: M('s', 'none', () => [[{ ...legs(10, -10), dx: -14 }, .22], [{ ...arms(30, 60), air: 16 }, .2], [{ ...legs(10, -10), dx: 14 }, .22]], { n: 'Hop frem og tilbage', uni: 1 }),
  hop: M('f', 'none', () => [[{ ...FS, ...legs(4, -12) }, .22], [{ ...FS, air: 16 }, .22]], { n: 'Hop' }),
  hop1: M('s', 'none', () => [[{ lFt: -10, lFs: -100, ...arms(20, 100) }, .22], [{ lFt: -10, lFs: -100, ...arms(20, 100), air: 14 }, .22]], { n: 'Etbens hop', uni: 1 }),
  broadjump: M('s', 'none', () => [[{ ...SQ, ...arms(-50, -40), dx: -30 }, .4], [{ t: 30, ...arms(150, 150), ...legs(40, -40), air: 26, dx: 0 }, .35], [{ ...HSQ, dx: 30 }, .35]], { n: 'Længdespring' }),
  frog: M('s', 'none', () => [[{ ...SQ, t: 55, ...arms(10, 10), dx: -24 }, .4], [{ t: 20, ...arms(150, 150), ...legs(30, -30), air: 22 }, .3], [{ ...SQ, t: 55, ...arms(10, 10), dx: 24 }, .4]], { n: 'Frøhop' }),
  skater: M('f', 'none', () => [[{ t: -8, ...arms(40, 40), aFu: 60, aFf: 80, lNt: 8, lNs: 0, lFt: 40, lFs: 70, dx: -24 }, .4], [{ air: 16, ...arms(20, 30), ...legs(8, 0), dx: 0 }, .22], [{ t: 8, aFu: 40, aFf: 40, aNu: 60, aNf: 80, lFt: 8, lFs: 0, lNt: 40, lNs: 70, dx: 24 }, .4], [{ air: 16, ...arms(20, 30), ...legs(8, 0), dx: 0 }, .22]], { n: 'Skaters' }),
  jack: M('f', 'none', () => [[{ ...FS }, .28], [{ ...arms(165, 170), ...legs(24, 24), air: 8 }, .28]], { n: 'Spræld' }),
  halfjack: M('f', 'none', () => [[{ ...FS }, .28], [{ ...arms(85, 85), ...legs(24, 24), air: 6 }, .28]], { n: 'Halv spræld' }),
  seal: M('f', 'none', () => [[{ ...arms(90, 90), ...legs(3, 3) }, .28], [{ ...arms(80, 80), ...legs(24, 24), air: 8 }, .28]], { n: 'Spræld med klap' }),
  crossjack: M('f', 'none', () => [[{ ...arms(90, 90), ...legs(22, 22), air: 4 }, .28], [{ ...arms(110, 180), lNt: -10, lNs: -10, lFt: 14, lFs: 14, air: 6 }, .28]], { n: 'Krydsspræld' }),
  ski: M('f', 'none', () => [[{ t: -6, ...arms(40, 60), ...legs(30, -30), dx: -24 }, .3], [{ air: 10, ...arms(30, 60), ...legs(25, -25) }, .2], [{ t: 6, ...arms(40, 60), ...legs(30, -30), dx: 24 }, .3]], { n: 'Ski-hop', uni: 1 }),
  burpee: M('s', 'feet', () => [[{}, .3], [{ t: 70, ...arms(0, 0), ...legs(95, -30) }, .3], [PLK, .4], [{ t: 70, ...arms(0, 0), ...legs(95, -30) }, .3], [{ ...arms(170, 170), air: 22 }, .35]], { n: 'Burpee' }),
  halfburpee: M('s', 'hands', () => [[{ t: 70, ...arms(0, 0), ...legs(95, -30) }, .35], [PLK, .4]], { n: 'Halv burpee' }),
  sprawl: M('s', 'feet', () => [[GUARD, .3], [{ t: 70, ...arms(0, 0), ...legs(95, -30) }, .25], [{ ...PLK, t: 72, ...legs(-72, -72) }, .35], [{ t: 70, ...arms(0, 0), ...legs(95, -30) }, .25]], { n: 'Sprawl' }),
  bodybuilder: M('s', 'feet', () => [[{}, .3], [{ t: 70, ...arms(0, 0), ...legs(95, -30) }, .3], [PLK, .3], [PDN, .35], [PLK, .3], [{ ...PLK, lNt: -50, lNs: -60, lFt: -78, lFs: -70 }, .25], [PLK, .25], [{ t: 70, ...arms(0, 0), ...legs(95, -30) }, .3]], { n: '8-tals bodybuilder' }),
  /* ---- planke og armbøjninger ---- */
  pushup: M('s', 'feet', () => [[PLK, .55], [PDN, .55]], { n: 'Armbøjning' }),
  kneepush: M('s', 'hip', () => [[{ t: 60, ...arms(0, 0), ...legs(-30, -100) }, .5], [{ t: 80, ...arms(-60, 10), ...legs(-10, -100) }, .5]], { n: 'Armbøjning på knæ' }),
  pikepush: M('s', 'feet', () => [[{ t: 135, ...arms(-30, -30), ...legs(-35, -35) }, .55], [{ t: 150, ...arms(-60, 0), ...legs(-35, -35) }, .55]], { n: 'Pike push-up' }),
  divebomb: M('s', 'feet', () => [[{ t: 135, ...arms(-30, -30), ...legs(-35, -35) }, .45], [PDN, .45], [{ t: 50, ...arms(0, 0), ...legs(-80, -80) }, .45]], { n: 'Dive bomber' }),
  plank: M('s', 'feet', () => [[PLKL, 1.2], [{ ...PLKL, t: 76 }, 1.2]], { n: 'Planke', hold: 1 }),
  highplank: M('s', 'feet', () => [[PLK, 1.2], [{ ...PLK, t: 63 }, 1.2]], { n: 'Planke på strakte arme', hold: 1 }),
  shouldertap: M('s', 'feet', () => [[PLK, .35], [{ ...PLK, aNu: 100, aNf: 210 }, .35], [PLK, .35], [{ ...PLK, aFu: 100, aFf: 210 }, .35]], { n: 'Shoulder taps' }),
  plankjack: M('s', 'feet', () => [[PLK, .3], [{ ...PLK, air: 4, lNt: -60, lNs: -60, lFt: -70, lFs: -70 }, .3]], { n: 'Plank jacks' }),
  walkout: M('s', 'feet', () => [[{}, .4], [{ t: 110, ...arms(-20, -20), ...legs(0, 0) }, .45], [{ t: 80, ...arms(-5, -5), ...legs(-40, -40) }, .4], [PLK, .5], [{ t: 80, ...arms(-5, -5), ...legs(-40, -40) }, .4], [{ t: 110, ...arms(-20, -20), ...legs(0, 0) }, .45]], { n: 'Walk-out' }),
  sideplank: M('f', 'none', () => [[{ t: 59.5, aNu: 0, aNf: 0, aFu: -165, aFf: -170, lNt: -59.5, lNs: -59.5, lFt: 61.5, lFs: 61.5 }, 1.2], [{ t: 58.5, aNu: 0, aNf: 0, aFu: -160, aFf: -168, lNt: -58.5, lNs: -58.5, lFt: 60.5, lFs: 60.5 }, 1.2]], { n: 'Sideplanke', hold: 1 }),
  sideplankdip: M('f', 'none', () => [[{ t: 59.5, aNu: 0, aNf: 0, aFu: -165, aFf: -170, lNt: -59.5, lNs: -59.5, lFt: 61.5, lFs: 61.5 }, .5], [{ t: 82, aNu: -12, aNf: -12, aFu: -165, aFf: -170, lNt: -82, lNs: -82, lFt: 84, lFs: 84 }, .5]], { n: 'Hofteløft i sideplanke' }),
  bear: M('s', 'hands', () => [[{ t: 82, ...arms(0, 0), lNt: 10, lNs: -80, lFt: 30, lFs: -70 }, .35], [{ t: 82, aNu: 10, aNf: 10, aFu: -10, aFf: -10, lNt: 30, lNs: -70, lFt: 10, lFs: -80 }, .35]], { n: 'Bjørnegang' }),
  bearhold: M('s', 'hands', () => [[{ t: 82, ...arms(0, 0), ...legs(20, -75) }, 1.2], [{ t: 81, ...arms(0, 0), ...legs(20, -74) }, 1.2]], { n: 'Bjørne-hold', hold: 1 }),
  climber: M('s', 'hands', () => [[{ ...PLK, lNt: 40, lNs: -70 }, .22], [{ ...PLK, lFt: 40, lFs: -70 }, .22]], { n: 'Mountain climber' }),
  kneetuck: M('s', 'hands', () => [[PLK, .4], [{ ...PLK, t: 70, ...legs(40, -70) }, .4]], { n: 'Knæ til bryst i planke' }),
  crabwalk: M('s', 'hip', () => [[{ ...CRAB, lNt: 120 }, .3], [{ ...CRAB, lFt: 120 }, .3]], { n: 'Krabbegang' }),
  crabkick: M('s', 'hip', () => [[CRAB, .3], [{ ...CRAB, lNt: 160, lNs: 160 }, .3], [CRAB, .3], [{ ...CRAB, lFt: 160, lFs: 160 }, .3]], { n: 'Krabbespark' }),
  dips: M('s', 'hands', () => [[{ t: 0, ...arms(-10, -10), ...legs(90, 0) }, .5], [{ t: 0, ...arms(-70, 0), ...legs(90, 0) }, .5]], { n: 'Dips', stool: 'back' }),
  /* ---- mave og ryg ---- */
  situp: M('s', 'hip', () => [[{ ...BENT, ...arms(-92, -92) }, .55], [{ ...BENT, t: 12, ...arms(110, 110) }, .55]], { n: 'Sit-up' }),
  crunch: M('s', 'hip', () => [[{ ...BENT, ...arms(-60, 160) }, .5], [{ ...BENT, t: -55, ...arms(-20, 180) }, .5]], { n: 'Crunch' }),
  revcrunch: M('s', 'hip', () => [[{ ...LIE, ...legs(135, 70) }, .5], [{ ...LIE, t: -80, ...legs(175, 120) }, .5]], { n: 'Omvendt crunch' }),
  legraise: M('s', 'hip', () => [[{ ...LIE, ...legs(95, 95) }, .7], [{ ...LIE, ...legs(178, 178) }, .7]], { n: 'Benløft' }),
  flutter: M('s', 'hip', () => [[{ ...LIE, t: -82, lNt: 105, lNs: 105, lFt: 118, lFs: 118 }, .2], [{ ...LIE, t: -82, lNt: 118, lNs: 118, lFt: 105, lFs: 105 }, .2]], { n: 'Flutter kicks' }),
  bicycle: M('s', 'hip', () => [[{ t: -70, ...arms(-150, 160), lNt: 150, lNs: 60, lFt: 100, lFs: 100 }, .3], [{ t: -70, ...arms(-150, 160), lFt: 150, lFs: 60, lNt: 100, lNs: 100 }, .3]], { n: 'Cykel' }),
  vup: M('s', 'hip', () => [[{ ...LIE, ...arms(-150, -150) }, .5], [{ t: -38, ...arms(120, 120), ...legs(140, 140) }, .5]], { n: 'V-up' }),
  vhold: M('s', 'hip', () => [[{ t: -40, ...arms(90, 90), ...legs(135, 135) }, 1.2], [{ t: -42, ...arms(90, 90), ...legs(133, 133) }, 1.2]], { n: 'V-hold', hold: 1 }),
  tuckup: M('s', 'hip', () => [[{ t: -55, ...arms(-60, -60), ...legs(100, 100) }, .45], [{ t: -30, ...arms(-50, -50), ...legs(160, 30) }, .45]], { n: 'In-and-out' }),
  hollow: M('s', 'hip', () => [[{ t: -72, ...arms(-135, -135), ...legs(105, 105) }, 1.2], [{ t: -70, ...arms(-133, -133), ...legs(107, 107) }, 1.2]], { n: 'Hollow hold', hold: 1 }),
  hollowrock: M('s', 'none', () => [[{ t: -65, ...arms(-135, -135), ...legs(112, 112) }, .4], [{ t: -80, ...arms(-135, -135), ...legs(100, 100) }, .4]], { n: 'Hollow rock' }),
  deadbug: M('s', 'hip', () => [[{ t: -90, ...arms(180, 180), ...legs(180, 90) }, .4], [{ t: -90, aNu: -120, aNf: -120, aFu: 180, aFf: 180, lNt: 180, lNs: 90, lFt: 100, lFs: 100 }, .5]], { n: 'Dead bug', uni: 1 }),
  heeltap: M('s', 'hip', () => [[{ t: -65, ...arms(-10, -10), ...legs(135, 45) }, .3], [{ t: -62, ...arms(10, 10), ...legs(135, 45) }, .3]], { n: 'Heel taps' }),
  toetouch: M('s', 'hip', () => [[{ t: -90, ...arms(-170, -170), ...legs(178, 178) }, .45], [{ t: -45, ...arms(140, 140), ...legs(178, 178) }, .45]], { n: 'Toe touch' }),
  twist: M('s', 'hip', () => [[{ ...SEATB, ...arms(30, 90) }, .35], [{ ...SEATB, ...arms(110, 110) }, .35]], { n: 'Russian twist' }),
  bridge: M('s', 'feet', () => [[{ ...BENT }, .6], [{ t: -122, ...arms(-150, -150), ...legs(95, 10) }, .6]], { n: 'Hofteløft' }),
  bridge1: M('s', 'feet', () => [[{ ...BENT }, .6], [{ t: -122, ...arms(-150, -150), lFt: 95, lFs: 10, lNt: 160, lNs: 160 }, .6]], { n: 'Etbens hofteløft', uni: 1 }),
  superman: M('s', 'hip', () => [[{ ...PRONE }, .6], [{ t: 78, ...arms(160, 160), ...legs(-100, -100) }, .6]], { n: 'Superman' }),
  revplank: M('s', 'hands', () => [[{ t: -72, ...arms(-25, -25), ...legs(72, 72) }, 1.2], [{ t: -74, ...arms(-25, -25), ...legs(74, 74) }, 1.2]], { n: 'Omvendt planke', hold: 1 }),
  revplankleg: M('s', 'hands', () => [[{ t: -72, ...arms(-25, -25), ...legs(72, 72) }, .45], [{ t: -72, ...arms(-25, -25), lNt: 120, lNs: 120, lFt: 72, lFs: 72 }, .45]], { n: 'Omvendt planke med benløft', uni: 1 }),
  tablebridge: M('s', 'hands', () => [[{ ...CRAB, t: -60, ...legs(110, 10) }, .55], [{ t: -95, ...arms(-25, -25), ...legs(95, 0) }, .55]], { n: 'Omvendt bordstilling' }),
  pullover: M('s', 'hip', () => [[{ ...BENT, ...arms(-100, -100) }, .6], [{ ...BENT, ...arms(178, 178) }, .6]], { n: 'Pullover', prop: 'db1' }),
  candle: M('s', 'none', () => [[{ t: -145, ...arms(-40, -40), ...legs(178, 178) }, 1.2], [{ t: -142, ...arms(-40, -40), ...legs(176, 176) }, 1.2]], { n: 'Skulderstand', hold: 1 }),
  scappush: M('s', 'feet', () => [[PLK, .4], [{ ...PLK, t: 66 }, .4]], { n: 'Skulderblads-armbøjning' }),
  catcow: M('s', 'hands', () => [[QUAD, .7], [{ ...QUAD, t: 82 }, .7]], { n: 'Kat og ko' }),
  /* ---- boksning ---- */
  guard: M('s', 'mid', () => [[GUARD, .5], [{ ...GUARD, t: 8, air: 3 }, .3]], { n: 'Bokseposition' }),
  jab: M('s', 'mid', () => [[GUARD, .28], [{ ...GUARD, aFu: 90, aFf: 90 }, .16]], { n: 'Jab' }),
  cross: M('s', 'mid', () => [[GUARD, .28], [{ ...GUARD, t: 16, aNu: 90, aNf: 90, lNs: -30 }, .18]], { n: 'Cross' }),
  hook: M('s', 'mid', () => [[GUARD, .3], [{ ...GUARD, t: 14, aFu: 80, aFf: 130 }, .2]], { n: 'Hook (forreste hånd)' }),
  rhook: M('s', 'mid', () => [[GUARD, .3], [{ ...GUARD, t: 18, aNu: 80, aNf: 130, lNs: -30 }, .2]], { n: 'Hook (bagerste hånd)' }),
  upper: M('s', 'mid', () => [[{ ...GUARD, lNt: 20, lNs: -30, lFt: 40, lFs: -20, aNu: 25, aNf: 120 }, .3], [{ ...GUARD, t: 4, aNu: 60, aNf: 170 }, .2]], { n: 'Uppercut (bagerste hånd)' }),
  lupper: M('s', 'mid', () => [[{ ...GUARD, lNt: 20, lNs: -30, lFt: 40, lFs: -20, aFu: 25, aFf: 120 }, .3], [{ ...GUARD, t: 4, aFu: 60, aFf: 170 }, .2]], { n: 'Uppercut (forreste hånd)' }),
  body: M('s', 'mid', () => [[GUARD, .3], [{ ...GUARD, t: 30, lNt: 30, lNs: -40, lFt: 50, lFs: -25, aNu: 70, aNf: 70 }, .25]], { n: 'Kropsslag' }),
  duck: M('s', 'mid', () => [[GUARD, .35], [{ ...GUARD, t: 28, lNt: 40, lNs: -40, lFt: 60, lFs: -25 }, .35]], { n: 'Duk' }),
  slip: M('f', 'none', () => [[FG, .3], [{ ...FG, t: 18, dx: 6, ...legs(16, 4) }, .3]], { n: 'Slip', uni: 1 }),
  roll: M('f', 'none', () => [[FG, .25], [{ ...FG, t: 20, dx: 8, ...legs(40, -30) }, .25], [{ ...FG, t: 0, ...legs(55, -40) }, .25], [{ ...FG, t: -20, dx: -8, ...legs(40, -30) }, .25]], { n: 'Rul under' }),
  punchfast: M('s', 'mid', () => [[{ ...GUARD, aFu: 90, aFf: 90 }, .1], [{ ...GUARD, aNu: 90, aNf: 90, t: 12 }, .1]], { n: 'Hurtige lige slag' }),
  punchup: M('s', 'mid', () => [[GUARD, .14], [{ ...GUARD, aFu: 160, aFf: 165 }, .12], [GUARD, .14], [{ ...GUARD, aNu: 160, aNf: 165 }, .12]], { n: 'Slag mod loftet' }),
  shadow: M('s', 'mid', () => [[GUARD, .3], [{ ...GUARD, aFu: 90, aFf: 90, dx: 6 }, .16], [GUARD, .2], [{ ...GUARD, t: 16, aNu: 90, aNf: 90 }, .18], [GUARD, .2], [{ ...GUARD, t: 14, aFu: 80, aFf: 130 }, .2], [{ ...GUARD, t: 28, lNt: 40, lNs: -40, lFt: 60, lFs: -25, dx: -6 }, .3]], { n: 'Skyggeboks' }),
  kick: M('s', 'mid', () => [[GUARD, .35], [{ ...GUARD, t: -15, lFt: 100, lFs: 95 }, .3]], { n: 'Frontspark' }),
  knee: M('s', 'mid', () => [[GUARD, .3], [{ ...GUARD, t: -12, lNt: 110, lNs: -10, aNu: 60, aNf: 80, aFu: 60, aFf: 80 }, .3]], { n: 'Knæstød' }),
  elbow: M('s', 'mid', () => [[GUARD, .3], [{ ...GUARD, t: 18, aNu: 92, aNf: -115, lNs: -30 }, .22]], { n: 'Albuestød' }),
  sidekick: M('f', 'none', () => [[FG, .35], [{ ...FG, t: -35, lNt: 95, lNs: 95, lFt: 8, lFs: 8 }, .35]], { n: 'Sidespark', uni: 1 }),
  /* ---- vægte, bold og stang ---- */
  curl: M('s', 'feet', () => [[{ ...arms(0, 0) }, .55], [{ ...arms(4, 160) }, .55]], { n: 'Curl', prop: 'db' }),
  press: M('s', 'feet', () => [[{ ...arms(25, 172) }, .55], [{ ...arms(176, 178) }, .55]], { n: 'Skulderpres', prop: 'db' }),
  pushpress: M('s', 'feet', () => [[{ ...arms(25, 172) }, .35], [{ ...arms(25, 172), ...legs(30, -20), t: 6 }, .25], [{ ...arms(176, 178) }, .45]], { n: 'Push press', prop: 'db' }),
  thruster: M('s', 'feet', () => [[{ ...SQ, ...arms(25, 172) }, .5], [{ ...arms(176, 178) }, .5]], { n: 'Squat og pres', prop: 'db' }),
  frontraise: M('s', 'feet', () => [[{ ...arms(4, 4) }, .55], [{ ...arms(92, 92) }, .55]], { n: 'Fronthæv', prop: 'db' }),
  lateral: M('f', 'feet', () => [[{ ...arms(8, 8) }, .55], [{ ...arms(88, 92) }, .55]], { n: 'Sidehæv', prop: 'db' }),
  upright: M('f', 'feet', () => [[{ ...arms(5, -5) }, .5], [{ ...arms(80, -80) }, .5]], { n: 'Upright row', prop: 'db' }),
  row: M('s', 'feet', () => [[{ t: 68, ...arms(0, 0), ...legs(25, -10) }, .5], [{ t: 68, ...arms(-60, 30), ...legs(25, -10) }, .5]], { n: 'Roning', prop: 'db' }),
  row1: M('s', 'feet', () => [[{ t: 75, ...arms(0, 0), lNt: -10, lNs: -10, lFt: 40, lFs: 0 }, .5], [{ t: 75, aNu: -60, aNf: 30, aFu: 0, aFf: 0, lNt: -10, lNs: -10, lFt: 40, lFs: 0 }, .5]], { n: 'Etarms roning', prop: 'db', uni: 1 }),
  renegade: M('s', 'feet', () => [[PLK, .45], [{ ...PLK, aNu: -60, aNf: 30 }, .4], [PLK, .45], [{ ...PLK, aFu: -60, aFf: 30 }, .4]], { n: 'Renegade row', prop: 'db' }),
  deadlift: M('s', 'feet', () => [[{ ...arms(0, 0) }, .6], [{ t: 78, ...arms(0, 0), ...legs(22, -12) }, .6]], { n: 'Dødløft', prop: 'db' }),
  goodmorning: M('s', 'feet', () => [[{ ...arms(-120, 150) }, .6], [{ t: 80, ...arms(-60, 160), ...legs(10, -5) }, .6]], { n: 'Good morning' }),
  swing: M('s', 'feet', () => [[{ t: 60, ...arms(-30, -30), ...legs(35, -15) }, .4], [{ ...arms(90, 90) }, .4]], { n: 'Sving', prop: 'db1' }),
  kickback: M('s', 'feet', () => [[{ t: 60, ...arms(-70, 20), ...legs(25, -10) }, .45], [{ t: 60, ...arms(-70, -80), ...legs(25, -10) }, .45]], { n: 'Triceps kickback', prop: 'db' }),
  ohext: M('s', 'feet', () => [[{ ...arms(170, 20) }, .5], [{ ...arms(170, 175) }, .5]], { n: 'Triceps over hovedet', prop: 'db1' }),
  halo: M('f', 'feet', () => [[{ ...arms(150, 220) }, .35], [{ ...arms(160, 180), t: 4 }, .35], [{ ...arms(200, 140) }, .35], [{ ...arms(160, 180), t: -4 }, .35]], { n: 'Halo', prop: 'db1' }),
  woodchop: M('f', 'feet', () => [[{ t: 10, ...legs(30, -15), aNu: 30, aNf: 30, aFu: -30, aFf: -30 }, .45], [{ t: -6, aNu: 150, aNf: 150, aFu: 200, aFf: 200 }, .45]], { n: 'Woodchop', prop: 'db1' }),
  farmer: M('s', 'mid', () => [[{ ...arms(0, 0), lNt: 25, lNs: 0, lFt: -15, lFs: -20 }, .35], [{ ...arms(0, 0), lFt: 25, lFs: 0, lNt: -15, lNs: -20 }, .35]], { n: 'Gang med vægte', prop: 'db' }),
  ohhold: M('s', 'feet', () => [[{ ...arms(176, 178) }, 1], [{ ...arms(174, 176) }, 1]], { n: 'Hold over hovedet', prop: 'db', hold: 1 }),
  benchpress: M('s', 'hip', () => [[{ ...BENT, ...arms(-160, 100) }, .5], [{ ...BENT, ...arms(178, 178) }, .5]], { n: 'Brystpres liggende', prop: 'db' }),
  flyes: M('f', 'feet', () => [[{ ...arms(90, 90) }, .55], [{ ...arms(20, 160) }, .55]], { n: 'Flyes', prop: 'db' }),
  slam: M('s', 'feet', () => [[{ ...arms(175, 175) }, .4], [{ t: 50, ...arms(40, 40), ...legs(40, -20) }, .3]], { n: 'Boldslam', prop: 'ball' }),
  chestpass: M('s', 'mid', () => [[{ ...arms(20, 160), lNt: -10, lNs: -10, lFt: 15, lFs: 5 }, .4], [{ ...arms(90, 90), t: 10, lNt: -10, lNs: -10, lFt: 15, lFs: 5 }, .3]], { n: 'Brystkast', prop: 'ball' }),
  ohthrow: M('s', 'mid', () => [[{ ...arms(170, 200), t: -15, lNt: -10, lNs: -10, lFt: 15, lFs: 5 }, .45], [{ ...arms(120, 120), t: 15, lNt: -10, lNs: -10, lFt: 15, lFs: 5 }, .3]], { n: 'Kast over hovedet', prop: 'ball' }),
  /* ---- sjip ---- */
  rope: M('s', 'mid', () => [[{ ...arms(20, 60), air: 7 }, .22], [{ ...arms(20, 80), ...legs(6, -6) }, .22]], { n: 'Sjip', prop: 'rope' }),
  ropefast: M('s', 'mid', () => [[{ ...arms(20, 60), air: 9 }, .13], [{ ...arms(20, 80), ...legs(6, -6) }, .13]], { n: 'Hurtig sjip', prop: 'rope' }),
  ropeknee: M('s', 'mid', () => [[{ ...arms(20, 60), lNt: 85, lNs: 0, air: 5 }, .22], [{ ...arms(20, 60), lFt: 85, lFs: 0, air: 5 }, .22]], { n: 'Sjip med høje knæ', prop: 'rope' }),
  ropedouble: M('s', 'mid', () => [[{ ...arms(20, 60), air: 20, ...legs(25, -20) }, .3], [{ ...arms(20, 80), ...legs(6, -6) }, .2]], { n: 'Dobbeltsjip', prop: 'rope' }),
  /* ---- udstræk og mobilitet ---- */
  hamstring: M('s', 'hip', () => [[{ ...SEAT, t: 20, ...arms(100, 100) }, 1.2], [{ ...SEAT, t: 50, ...arms(90, 90) }, 1.2]], { n: 'Baglårsstræk', hold: 1 }),
  quadstretch: M('s', 'feet', () => [[{ lFt: -10, lFs: -165, aFu: -30, aFf: -20 }, 1.2], [{ lFt: -12, lFs: -165, aFu: -32, aFf: -20 }, 1.2]], { n: 'Lårstræk', hold: 1, uni: 1 }),
  child: M('s', 'none', () => [[{ t: 105, ...arms(95, 92), ...legs(55, -90) }, 1.2], [{ t: 108, ...arms(96, 93), ...legs(55, -90) }, 1.2]], { n: 'Barnets stilling', hold: 1 }),
  cobra: M('s', 'hip', () => [[{ t: 90, ...arms(-20, 30), ...legs(-90, -90) }, .8], [{ t: 50, ...arms(0, 0), ...legs(-90, -90) }, 1]], { n: 'Kobra', hold: 1 }),
  hipflexor: M('s', 'none', () => [[{ t: 0, lFt: 80, lFs: 0, lNt: -40, lNs: -95 }, 1.2], [{ t: -5, lFt: 85, lFs: 5, lNt: -45, lNs: -95 }, 1.2]], { n: 'Hoftebøjerstræk', hold: 1, uni: 1 }),
  sidebend: M('f', 'feet', () => [[{ ...FWIDE }, .5], [{ ...FWIDE, t: -20, aNu: 175, aNf: 200, aFu: 8, aFf: 8 }, .8]], { n: 'Sidebøjning', uni: 1 }),
  armcircle: M('f', 'feet', () => [[{ ...arms(80, 80) }, .2], [{ ...arms(100, 100) }, .2], [{ ...arms(90, 90) }, .2]], { n: 'Armcirkler' }),
  armswing: M('f', 'feet', () => [[{ ...arms(90, 90) }, .35], [{ ...arms(-20, -20) }, .35]], { n: 'Armsving' }),
  shoulderstretch: M('f', 'feet', () => [[{ aNu: -80, aNf: -80, aFu: 8, aFf: 8 }, 1.2], [{ aNu: -84, aNf: -84, aFu: -20, aFf: 160 }, 1.2]], { n: 'Skulderstræk', hold: 1, uni: 1 }),
  hipcircle: M('f', 'feet', () => [[{ ...FWIDE, t: 6, dx: 5, ...arms(30, 120) }, .4], [{ ...FWIDE, t: -6, dx: -5, ...arms(30, 120) }, .4]], { n: 'Hoftecirkler' }),
  butterfly: M('f', 'hip', () => [[{ ...arms(20, 20), ...legs(100, 210) }, .5], [{ ...arms(20, 20), ...legs(110, 215) }, .5]], { n: 'Sommerfuglestræk', hold: 1 }),
};
/* Ord i navnet, der peger på en klods, når en øvelse ikke har sin egen beskrivelse. Første match vinder. */
const ANIM_KW = [
  ['burpee', /burpee|squat thrust/i], ['bodybuilder', /bodybuilder/i], ['climber', /mountain|climber/i], ['kneetuck', /knee tuck/i], ['bear', /bjørn|bear/i],
  ['divebomb', /dive bomb/i], ['pikepush', /pike/i], ['pushup', /armbøjning|armstrækning|push-?up|shove/i], ['shouldertap', /shoulder ?tap/i], ['plankjack', /plank ?jack/i],
  ['walkout', /walk-?out|inchworm/i], ['sideplank', /sideplanke|side plank/i], ['plank', /planke|plank/i], ['highplank', /håndstand/i],
  ['seal', /seal/i], ['jack', /jack|spraldemand|spræld/i], ['skater', /skater/i], ['ropedouble', /dobbeltsjip|double under/i], ['rope', /sjip|rope/i],
  ['situp', /sit-?up|situp|mavebøjning|rygbøjning/i], ['bicycle', /cykel|bicycle/i], ['heeltap', /heel ?tap|hæl-?tap/i], ['toetouch', /toe touch|rør tæer/i], ['crunch', /crunch|knæ til albue/i],
  ['vhold', /v-?hold|vinkelstilling|l-hold|l-sit/i], ['vup', /v-?up|jack ?knife/i], ['tuckup', /in-?outs?\b|in og outs?|in-og-ud|ind\/ud/i], ['flutter', /flutter|sakse|scissor/i],
  ['legraise', /benløft|leg raise|ben op|ben mod loftet|ben i vejret|10 cm over/i], ['hollowrock', /hollow rock/i], ['hollow', /hollow/i], ['deadbug', /dead ?bug/i],
  ['twist', /twist|russian/i], ['bridge', /\bbro\b|bridge|hofteløft|hip ?lift|glute/i], ['superman', /superman|rygløft/i], ['crabkick', /crab kick|krabbespark/i], ['crabwalk', /krabbe|crab/i], ['dips', /\bdips/i],
  ['upper', /uppercut/i], ['hook', /hook/i], ['duck', /\bduk/i], ['roll', /rul under/i], ['slip', /\bslip/i], ['punchup', /mod loftet|op mod/i], ['punchfast', /hurtige lige|hurtigst/i], ['body', /kropsslag|mod kroppen/i],
  ['shadow', /skyggeboks|shadow/i], ['cross', /cross/i], ['jab', /jab|lige slag|1-2|slag|punch/i],
  ['tuckjump', /tuck jump/i], ['frog', /frø|frog/i], ['broadjump', /længdespring|broad jump/i], ['jumplunge', /springudfald|jump lunge|iron mike/i], ['popsquat', /pop squat/i],
  ['jumpsquat', /squathop|jump ?squat|squat ?jump|squat og hop|hop fra/i], ['ski', /\bski/i], ['hopside', /side til side|hop til siden|sidehop/i], ['hopfb', /frem og tilbage/i], ['hop1', /etbens hop|ét ben/i], ['hop', /hop|spring/i],
  ['wallsit', /vægsquat|syrestol|wall ?sit/i], ['sidelunge', /sideudfald|side lunge|lateral lunge|side squat/i], ['curtsy', /curtsy/i], ['backlunge', /bagudfald|back lunge|reverse lunge/i], ['lunge', /udfald|lunge/i],
  ['pistol', /pistol|etbens squat/i], ['stepup', /step-?up|op på skammel/i], ['calfraise', /tåhæv|calf/i], ['deadlift1', /etbens dødløft/i], ['deadlift', /dødløft|deadlift/i], ['goodmorning', /good morning/i],
  ['swing', /sving|swing/i], ['renegade', /renegade/i], ['row1', /etarms roning|one-arm row/i], ['row', /roning|\brow/i], ['kickback', /kick-?back/i], ['ohext', /triceps over|overhead ext/i],
  ['halo', /halo/i], ['woodchop', /woodchop/i], ['farmer', /farmer|gang med/i], ['curl', /curl/i], ['thruster', /thruster|squat og pres|squat \+ pres/i], ['pushpress', /push press/i],
  ['slam', /slam/i], ['chestpass', /brystkast|chest pass|kast/i], ['frontraise', /front ?raise|fronthæv|op foran|ud foran/i], ['lateral', /lateral|sidehæv|op fra siden/i], ['upright', /upright/i],
  ['flyes', /\bfly/i], ['benchpress', /brystpres|bench/i], ['press', /pres|press|overhead|lige op|over hovedet/i],
  ['sumosquat', /sumo/i], ['squathold', /squat-?hold|squat hold/i], ['squat', /squat|knæbøj/i],
  ['highknee', /høje knæ|high knee/i], ['kneeup', /knæløft|knee/i], ['buttkick', /hælspark|butt ?kick/i], ['jogback', /baglæns/i], ['shuffle', /shuffle|sidelæns|karioka/i], ['quickfeet', /hurtige fødder|hurtige skridt/i],
  ['sprint', /sprint|spurt|suicide/i], ['run', /løb|jog|slalom/i],
  ['hamstring', /baglår|hamstring/i], ['quadstretch', /lårstræk|quad stretch/i], ['child', /barnets/i], ['cobra', /kobra|cobra/i], ['hipflexor', /hoftebøjer/i], ['sidebend', /sidebøj/i],
  ['armcircle', /armcirk|arm circle/i], ['armswing', /armsving/i], ['shoulderstretch', /skulderstræk/i], ['hipcircle', /hoftecirk/i], ['butterfly', /sommerfugl/i], ['catcow', /kat og ko|cat.?cow/i], ['knee', /knæstød|knee strike/i], ['elbow', /albuestød|albue-?slag|elbow strike/i], ['sidekick', /sidespark|side kick/i], ['kick', /spark|kick/i],
];
const TEMPO = { slow: 1.7, n: 1, fast: .55 };
/* Spejl en stilling til den anden side. Fra siden byttes nær og fjern; forfra byttes de også, og læn og forskydning vendes. */
function anMirror(p, on, v) {
  if (!on) return p; const q = { ...p };
  [['aNu', 'aFu'], ['aNf', 'aFf'], ['lNt', 'lFt'], ['lNs', 'lFs']].forEach(([a, b]) => { q[a] = p[b]; q[b] = p[a]; });
  if (v !== 's') { q.t = -p.t; q.dx = -p.dx; } return q;
}
function anPts(p, front) {
  const r = Math.PI / 180, L = AN_L, S = Math.sin, C = Math.cos, at = (o, a, l) => ({ x: o.x + l * S(a * r), y: o.y + l * C(a * r) });
  const H = { x: 0, y: 0 }, tor = p.t, sh = { x: L.torso * S(tor * r), y: -L.torso * C(tor * r) };
  const hd = tor + (p.nk || 0), head = { x: sh.x + (L.neck + L.head) * S(hd * r), y: sh.y - (L.neck + L.head) * C(hd * r) };
  const sw = front ? 9 : 0, hw = front ? 6 : 0, sg = front ? -1 : 1;
  const arm = (u, f, side) => { const s0 = { x: sh.x + side * sw * C(tor * r), y: sh.y + side * sw * S(tor * r) }, k = front && side < 0 ? -1 : 1, e = at(s0, k * u, L.ua); return [s0, e, at(e, k * f, L.fa)]; };
  const leg = (t, s, side) => { const h0 = { x: side * hw, y: 0 }, k = front && side < 0 ? -1 : 1, kn = at(h0, k * t, L.th), an = at(kn, k * s, L.sh), ft = front ? { x: an.x + side * 5, y: an.y } : { x: an.x + L.foot * C(s * r), y: an.y - L.foot * S(s * r) }; return [h0, kn, an, ft]; };
  return { H, sh, head, aN: arm(p.aNu, p.aNf, 1), aF: arm(p.aFu, p.aFf, sg), lN: leg(p.lNt, p.lNs, 1), lF: leg(p.lFt, p.lFs, sg) };
}
/* Byg en animation ud fra en beskrivelse. Hvert punkt i s er enten en klods [navn, antal, tempo, side]
   eller en egen stilling [{vinkler}, sek., {a: anker, v: 's' | 'f', g: handsker}] til øvelser, ingen klods kan vise præcist.
   scene: ting i rummet i figurens koordinater (ankeret er x = 0, gulvet y = 0): {t: 'stool', x, w, h}, {t: 'wall', x}, {t: 'ball', x, r}, {t: 'cone', x}.
   partner: en makker, der står over for figuren: {x: afstand, s: [...], p: rekvisit}. */
function anBuild(spec) {
  const out = []; let view = spec.v || null; const props = new Set(spec.p ? (Array.isArray(spec.p) ? spec.p : [spec.p]) : []); let stool = false, wall = false;
  (spec.s || []).forEach((it) => {
    if (it && typeof it[0] === 'object') { const [o, d = .5, op = {}] = it, v = op.v || view || 's'; view = view || v; out.push({ p: pose(o), d: Math.max(.05, +d || .5), a: op.a || 'feet', v, g: !!op.g }); return; }
    const [key, reps = 1, tempo = 'n', side = ''] = it || []; const mv = MOVES[key]; if (!mv) return; view = view || mv.v; if (mv.prop && !spec.p) props.add(mv.prop); if (mv.stool) stool = mv.stool; if (mv.wall) wall = true;
    const n = Math.max(1, Math.min(12, +reps || 1)), sc = TEMPO[tempo] || 1;
    for (let i = 0; i < (mv.hold ? 1 : n); i++) {
      const L = side === 'L' || (side !== 'R' && mv.uni && i % 2 === 1);
      mv.f().forEach(([o, d]) => out.push({ p: anMirror(pose(o), L, mv.v), d: d * sc * (mv.hold ? Math.min(2, Math.max(1, n / 3)) : 1), a: mv.a, v: mv.v, g: GLOVE.has(key) }));
    }
  });
  if (!out.length) return null;
  const v = view || 's', B = { k: out, v, props: [...props], stool, wall, scene: spec.scene || [], tot: out.reduce((a, k) => a + k.d, 0) };
  if (spec.scene && spec.scene.length) B.stool = false; /* en scene med skammel erstatter klodsernes egen skammel */
  /* ankeret regnes for hver stilling, så det, der skal stå stille (fødder, hænder, hofte), gør det, også mellem klodserne */
  out.forEach(k => { const q = anTop(anPts(k.p, k.v !== 's'), k.v), an = k.a; k.ax = an === 'hands' ? (q.aN[2].x + q.aF[2].x) / 2 : an === 'feet' ? (k.v === 'f' ? 0 : q.lN[2].x) : an === 'ffoot' ? q.lF[2].x : an === 'nhand' ? q.aN[2].x : an === 'mid' ? (q.lN[2].x + q.lF[2].x) / 2 : 0; });
  if (spec.partner && spec.partner.s) { const P = anBuild({ s: spec.partner.s, p: spec.partner.p, v: spec.partner.v }); if (P) { P.x = +spec.partner.x || 70; P.flip = spec.partner.face !== 'same'; B.partner = P; } }
  return B;
}
/* Ovenfra ('o'): figuren regnes som forfra og drejes, så den ligger på ryggen med hovedet til venstre. Bruges til øvelser på gulvet,
   hvor arme eller ben bevæger sig ud til siderne (fx vinduesviskere, spred og saml benene). 'op' er det samme liggende på maven (uden øjne). */
function anTop(q, v) {
  if (v !== 'o' && v !== 'op') return q; const m = (p) => ({ x: p.y, y: p.x });
  return { H: m(q.H), sh: m(q.sh), head: m(q.head), aN: q.aN.map(m), aF: q.aF.map(m), lN: q.lN.map(m), lF: q.lF.map(m) };
}
/* Stillingen på et tidspunkt, i koordinater hvor gulvet er y = 0. */
function anFrame(B, time) {
  let tt = ((time % B.tot) + B.tot) % B.tot, i = 0; const ks = B.k;
  while (i < ks.length - 1 && tt > ks[i].d) { tt -= ks[i].d; i++; }
  const A = ks[i], N = ks[(i + 1) % ks.length], u = A.v !== N.v ? 0 : (1 - Math.cos(Math.PI * Math.min(1, tt / A.d))) / 2, p = {};
  Object.keys(P0).forEach(k => { p[k] = A.p[k] + (N.p[k] - A.p[k]) * u; });
  const q = anTop(anPts(p, A.v !== 's'), A.v), all = [q.H, q.sh, { x: q.head.x, y: q.head.y + AN_L.head * .55 }, ...q.aN, ...q.aF, ...q.lN, ...q.lF];
  const low = Math.max(...all.map(v => v.y)) + (A.v === 'o' || A.v === 'op' ? 10 : 0), ax = A.ax + (N.ax - A.ax) * u;
  return { q, p, v: A.v, g: A.g, air: p.air, ox: -ax + p.dx, oy: -low - p.air };
}
/* Punkter på figuren i verdens-koordinater; makkeren spejles, så den vender mod figuren. */
const anWorld = (f, flip, x0) => { const m = (v) => ({ x: flip ? x0 - (v.x + f.ox) : x0 + v.x + f.ox, y: v.y + f.oy }), q = f.q; return { H: m(q.H), sh: m(q.sh), head: m(q.head), aN: q.aN.map(m), aF: q.aF.map(m), lN: q.lN.map(m), lF: q.lF.map(m) }; };
function anFit(B) {
  if (B.fit) return B.fit; let x0 = 1e9, x1 = -1e9, y0 = 1e9; const n = Math.min(240, Math.max(40, Math.round(B.tot * 25)));
  const add = (w) => { [w.H, w.sh, ...w.aN, ...w.aF, ...w.lN, ...w.lF, { x: w.head.x - AN_L.head, y: w.head.y - AN_L.head }, { x: w.head.x + AN_L.head, y: w.head.y }].forEach(v => { x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); }); };
  for (let j = 0; j < n; j++) { const t = B.tot * j / n; add(anWorld(anFrame(B, t), false, 0)); if (B.partner) add(anWorld(anFrame(B.partner, t), B.partner.flip, B.partner.x)); }
  B.scene.forEach(o => { const w = o.t === 'wall' ? 4 : (o.w || (o.r ? o.r * 2 : 40)) / 2; x0 = Math.min(x0, (o.x || 0) - w); x1 = Math.max(x1, (o.x || 0) + w); if (o.h) y0 = Math.min(y0, -o.h); });
  return (B.fit = { x0, x1, y0 });
}
/* Tegn animationen på et tidspunkt som SVG. Figuren har tykkere krop end lemmer, et øje, der viser hvilken vej den vender,
   handsker under boksning og en skygge på gulvet, der bliver mindre, når figuren er i luften. */
const GLOVE = new Set(['knee', 'elbow', 'sidekick', 'guard', 'jab', 'cross', 'hook', 'rhook', 'upper', 'lupper', 'body', 'duck', 'slip', 'roll', 'punchfast', 'punchup', 'shadow', 'kick']);
function anSvg(B, time, w, h) {
  if (!B) return ''; if (B.three) return AN3.svg(B, time, w || 310, h || 230); /* den nye figur får mere plads, når ingen størrelse er angivet (hover-vinduet) */
  w = w || 220; h = h || 170;
  const F = anFit(B), pad = 14;
  const sc = Math.min(1.25, (w - 2 * pad) / Math.max(70, F.x1 - F.x0), (h - 2 * pad) / Math.max(60, -F.y0)), cx = w / 2 - sc * (F.x0 + F.x1) / 2, gy = h - pad;
  const xs = (v) => cx + sc * v.x, ys = (v) => gy + sc * v.y, X = (v) => xs(v).toFixed(1), Y = (v) => ys(v).toFixed(1), P = (v) => `${X(v)},${Y(v)}`;
  const k = Math.max(.55, Math.min(1.1, sc)), W = { torso: 10 * k, up: 7.2 * k, low: 6 * k, foot: 5 * k };
  const ink = 'var(--an-ink, currentColor)', farC0 = 'var(--an-far, #8E98AB)', soft = 'var(--an-soft, rgba(120,130,150,.18))', prop = 'var(--an-prop, #2457C5)';
  const seg = (a, b, wd, c) => `<line x1="${X(a)}" y1="${Y(a)}" x2="${X(b)}" y2="${Y(b)}" stroke="${c}" stroke-width="${wd.toFixed(1)}" stroke-linecap="round"/>`;
  const limb = (pts, c, leg) => seg(pts[0], pts[1], W.up, c) + seg(pts[1], pts[2], W.low, c) + (leg && pts[3] ? seg(pts[2], pts[3], W.foot, c) : '');
  let s = `<line x1="${pad}" y1="${gy + 4}" x2="${w - pad}" y2="${gy + 4}" stroke="${soft}" stroke-width="2" stroke-linecap="round"/>`;
  /* ting i rummet */
  B.scene.forEach(o => {
    const x = cx + sc * (o.x || 0);
    if (o.t === 'stool') { const ww = (o.w || 40) * sc, hh = (o.h || 30) * sc; s += `<rect x="${(x - ww / 2).toFixed(1)}" y="${(gy + 4 - hh).toFixed(1)}" width="${ww.toFixed(1)}" height="${hh.toFixed(1)}" rx="4" fill="${soft}" stroke="${farC0}" stroke-width="1.5"/>`; }
    if (o.t === 'wall') s += `<rect x="${(x - 4).toFixed(1)}" y="${pad}" width="5" height="${(gy + 4 - pad).toFixed(1)}" rx="2" fill="${soft}" stroke="${farC0}" stroke-width="1"/>`;
    if (o.t === 'ball') { const r = (o.r || 10) * sc; s += `<circle cx="${x.toFixed(1)}" cy="${(gy + 4 - r).toFixed(1)}" r="${r.toFixed(1)}" fill="${prop}" opacity=".9"/>`; }
    if (o.t === 'cone') s += `<path d="M${(x - 8 * sc).toFixed(1)},${(gy + 4).toFixed(1)} L${x.toFixed(1)},${(gy + 4 - 20 * sc).toFixed(1)} L${(x + 8 * sc).toFixed(1)},${(gy + 4).toFixed(1)} Z" fill="var(--an-glove, #D62839)" opacity=".85"/>`;
  });
  if (B.wall && !B.scene.some(o => o.t === 'wall')) { const wx = cx + sc * (F.x0 - 5); s += `<rect x="${(wx - 4).toFixed(1)}" y="${pad}" width="4" height="${(gy + 4 - pad).toFixed(1)}" rx="2" fill="${soft}"/>`; }
  /* én figur: skygge, fjerne side, krop, nære side, hoved og rekvisitter */
  const fig = (BB, f, wq, flip, alpha) => {
    const v = f.v, near = ink, farC = v !== 's' ? near : farC0, all = [wq.H, wq.sh, ...wq.aN, ...wq.aF, ...wq.lN, ...wq.lF], minx = Math.min(...all.map(xs)), maxx = Math.max(...all.map(xs));
    let o = '';
    if (v === 'o' || v === 'op') { o += `<rect x="${(minx - 10 * k).toFixed(1)}" y="${(Math.min(...all.map(ys)) - 12 * k).toFixed(1)}" width="${(maxx - minx + 20 * k).toFixed(1)}" height="${(Math.max(...all.map(ys)) - Math.min(...all.map(ys)) + 24 * k).toFixed(1)}" rx="${(8 * k).toFixed(1)}" fill="${soft}"/>`; }
    const shw = Math.max(14, (maxx - minx) / 2 + 6) * Math.max(.45, 1 - f.air / 60);
    o += `<ellipse cx="${((minx + maxx) / 2).toFixed(1)}" cy="${(gy + 4).toFixed(1)}" rx="${shw.toFixed(1)}" ry="${(3.2 * k).toFixed(1)}" fill="${soft}"/>`;
    if (BB.stool) { const bx = BB.stool === 'back' ? xs(wq.aN[2]) - 30 * sc : xs(wq.lF[3]) - 8 * sc, top = gy + 4 - 32 * sc; o += `<rect x="${bx.toFixed(1)}" y="${top.toFixed(1)}" width="${(40 * sc).toFixed(1)}" height="${(32 * sc).toFixed(1)}" rx="4" fill="${soft}" stroke="${farC0}" stroke-width="1.5"/>`; }
    o += limb(wq.lF, farC, 1) + limb(wq.aF, farC);
    if (v !== 's') o += `<path d="M${P(wq.aF[0])} L${P(wq.aN[0])} L${P(wq.lN[0])} L${P(wq.lF[0])} Z" fill="${near}" stroke="${near}" stroke-width="${W.up.toFixed(1)}" stroke-linejoin="round"/>`;
    else o += seg(wq.H, wq.sh, W.torso, near);
    o += limb(wq.lN, near, 1);
    const hr = AN_L.head * sc, hx = xs(wq.head), hy = ys(wq.head);
    o += `<circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="${(hr + .5).toFixed(1)}" fill="${near}"/>`;
    if (v === 's') { const fx = xs(wq.head) - xs(wq.sh), fy = ys(wq.head) - ys(wq.sh), L = Math.hypot(fx, fy) || 1, d = flip ? -1 : 1, ex = hx + d * (fy / L) * -hr * .45 + (fx / L) * -hr * .15, ey = hy + d * (fx / L) * hr * .45 + (fy / L) * -hr * .15; o += `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="${(hr * .2).toFixed(1)}" fill="var(--an-eye, #fff)"/>`; }
    else if (v !== 'op') o += `<circle cx="${(hx - hr * .35).toFixed(1)}" cy="${(hy - hr * .1).toFixed(1)}" r="${(hr * .16).toFixed(1)}" fill="var(--an-eye, #fff)"/><circle cx="${(hx + hr * .35).toFixed(1)}" cy="${(hy - hr * .1).toFixed(1)}" r="${(hr * .16).toFixed(1)}" fill="var(--an-eye, #fff)"/>`;
    o += limb(wq.aN, near);
    const hand = [wq.aN[2], wq.aF[2]], hm = { x: (hand[0].x + hand[1].x) / 2, y: (hand[0].y + hand[1].y) / 2 }, pr = BB.props;
    if (pr.includes('plet')) hand.forEach((p) => { o += `<ellipse cx="${X(p)}" cy="${Y(p)}" rx="${(4 * k).toFixed(1)}" ry="${(8 * k).toFixed(1)}" fill="var(--an-glove, #D62839)" opacity=".85"/>`; });
    else hand.forEach((p, i) => { o += f.g ? `<circle cx="${X(p)}" cy="${Y(p)}" r="${(6.2 * k).toFixed(1)}" fill="${i && v === 's' ? 'var(--an-glove2, #F08A96)' : 'var(--an-glove, #D62839)'}"/>` : `<circle cx="${X(p)}" cy="${Y(p)}" r="${(3.6 * k).toFixed(1)}" fill="${i ? farC : near}"/>`; });
    if (pr.includes('db')) hand.forEach((p, i) => { o += `<rect x="${(xs(p) - 7 * k).toFixed(1)}" y="${(ys(p) - 3.2 * k).toFixed(1)}" width="${(14 * k).toFixed(1)}" height="${(6.4 * k).toFixed(1)}" rx="${(2.5 * k).toFixed(1)}" fill="${i && v === 's' ? farC0 : prop}"/>`; });
    if (pr.includes('dbn')) { const p = wq.aN[2]; o += `<rect x="${(xs(p) - 7 * k).toFixed(1)}" y="${(ys(p) - 3.2 * k).toFixed(1)}" width="${(14 * k).toFixed(1)}" height="${(6.4 * k).toFixed(1)}" rx="${(2.5 * k).toFixed(1)}" fill="${prop}"/>`; }
    if (pr.includes('ballfeet') || pr.includes('dbfeet')) { const a = wq.lN[2], b = wq.lF[2], m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; o += pr.includes('ballfeet') ? `<circle cx="${X(m)}" cy="${Y(m)}" r="${(9 * k).toFixed(1)}" fill="${prop}" opacity=".9"/>` : `<rect x="${(xs(m) - 4.5 * k).toFixed(1)}" y="${(ys(m) - 8 * k).toFixed(1)}" width="${(9 * k).toFixed(1)}" height="${(16 * k).toFixed(1)}" rx="${(2.5 * k).toFixed(1)}" fill="${prop}"/>`; }
    if (pr.includes('ballknees')) { const a = wq.lN[1], b = wq.lF[1]; o += `<circle cx="${((xs(a) + xs(b)) / 2).toFixed(1)}" cy="${((ys(a) + ys(b)) / 2).toFixed(1)}" r="${(8 * k).toFixed(1)}" fill="${prop}" opacity=".9"/>`; }
    if (pr.includes('slidehands')) hand.forEach((p, i) => { o += `<ellipse cx="${X(p)}" cy="${(ys(p) + 2 * k).toFixed(1)}" rx="${(8 * k).toFixed(1)}" ry="${(2.6 * k).toFixed(1)}" fill="${i ? farC : prop}"/>`; });
    if (pr.includes('db1')) o += `<rect x="${(xs(hm) - 4.5 * k).toFixed(1)}" y="${(ys(hm) - 8 * k).toFixed(1)}" width="${(9 * k).toFixed(1)}" height="${(16 * k).toFixed(1)}" rx="${(2.5 * k).toFixed(1)}" fill="${prop}"/>`;
    if (pr.includes('ball')) o += `<circle cx="${X(hm)}" cy="${Y(hm)}" r="${(10 * k).toFixed(1)}" fill="${prop}" opacity=".9"/>`;
    if (pr.includes('bar')) o += v === 'f' ? `<line x1="${(xs(hm) - 36 * sc).toFixed(1)}" y1="${Y(hm)}" x2="${(xs(hm) + 36 * sc).toFixed(1)}" y2="${Y(hm)}" stroke="${prop}" stroke-width="${(5 * k).toFixed(1)}" stroke-linecap="round"/>` : `<circle cx="${X(hm)}" cy="${Y(hm)}" r="${(5.5 * k).toFixed(1)}" fill="${prop}"/>`;
    if (pr.includes('rope')) { const a = wq.aN[2], b = wq.aF[2], ph = (time * 2.3) % 1, up = ph < .5, mx = (xs(a) + xs(b)) / 2 + (up ? -1 : 1) * 30 * sc * Math.sin(ph * Math.PI * 2), my = up ? ys(a) - 70 * sc * Math.sin(ph * Math.PI * 2) : gy + 5; o += `<path d="M${P(a)} Q ${mx.toFixed(1)},${my.toFixed(1)} ${P(b)}" fill="none" stroke="${prop}" stroke-width="2" stroke-linecap="round"/>`; }
    if (pr.includes('slide')) [wq.lN[3], wq.lF[3]].forEach((p, i) => { o += `<ellipse cx="${X(p)}" cy="${(gy + 3).toFixed(1)}" rx="${(8 * k).toFixed(1)}" ry="${(2.6 * k).toFixed(1)}" fill="${i ? farC : prop}"/>`; });
    return alpha < 1 ? `<g opacity="${alpha}">${o}</g>` : o;
  };
  if (B.partner) { const pf = anFrame(B.partner, time); s += fig(B.partner, pf, anWorld(pf, B.partner.flip, B.partner.x), B.partner.flip, .55); }
  const f = anFrame(B, time); s += fig(B, f, anWorld(f, false, 0), false, 1);
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Animation">${s}</svg>`;
}
/* Beskrivelse for en øvelse: Mathias' eget valg, ellers den gemte beskrivelse (ANIMDATA), ellers ord i navnet. */
const AN_CACHE = new Map();
function animSpec(n, own) {
  if (own === 'none') return null; if (own && MOVES[own]) return { s: [[own, MOVES[own].hold ? 1 : 3]] };
  const key = String(n).trim().toLowerCase(); let d = typeof ANIMDATA !== 'undefined' ? ANIMDATA[key] : undefined; if (d === undefined && typeof ANIMDATA !== 'undefined' && typeof OVCANON === 'function') d = ANIMDATA[OVCANON(key)]; /* "Russian twists (3/8)" og andre skrivemåder bruger den rigtige posts animation */
  if (d !== undefined) return d;
  const k = (ANIM_KW.find(x => x[1].test(n)) || [null])[0]; return k ? { s: [[k, MOVES[k].hold ? 1 : 3]] } : null;
}
/* Den nye figur (ANIM3D, anim3d-data.js) har forrang; øvelser uden en ny animation vises med den gamle. */
function anim3dSpec(n) { if (typeof ANIM3D === 'undefined' || typeof AN3 === 'undefined') return null; const k = String(n).trim().toLowerCase(); let d = ANIM3D[k]; if (d === undefined && typeof OVCANON === 'function') d = ANIM3D[OVCANON(k)]; return d || null; }
function animFor(n, own) { const key = n + '|' + (own || ''); if (!AN_CACHE.has(key)) { const s3 = own === 'none' ? null : anim3dSpec(n); let B = null; if (s3) { try { B = AN3.build(s3); } catch (e) { B = null; } } if (!B) { const sp = animSpec(n, own); B = sp ? anBuild(sp) : null; if (B) B.c = sp.c || ''; } if (B && !own && typeof HQ !== 'undefined') { const h = HQ.nameOf(n); if (h) B.hq = h; } /* lavet i den nye figur i høj kvalitet: den bruges i stedet for den gamle */ AN_CACHE.set(key, B); } return AN_CACHE.get(key); }
/* Animation for en øvelse i programmet. */
const animKey = (n) => { if (!n || isSlot(n)) return null; const e = typeof oevInfo === 'function' ? oevInfo(n) : {}; return animFor(String(n), e && e.anim); };
const playBtn = (n) => animKey(n) ? `<button class="play" type="button" data-play="${esc(n)}" aria-label="Vis, hvordan ${esc(n)} laves" title="Vis bevægelsen">▶</button>` : '';
/* Vinduet med animationen. Det følger musen over øvelser med data-ex, og ▶ åbner og lukker det på telefonen. */
const DEMO = { B: null, n: null, raf: 0, t0: 0, el: null, holder: null };
const reduceMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
/* stil et hover-vindue ved siden af det, musen peger på, inden for skærmen */
function tipPlace(box, anchorEl) {
  const r = anchorEl.getBoundingClientRect(), bw = box.offsetWidth, bh = box.offsetHeight, vw = innerWidth, vh = innerHeight;
  let x = r.right + 12, y; if (x + bw > vw - 8) x = r.left - bw - 12;
  if (x < 8) { x = Math.max(8, Math.min(vw - bw - 8, r.left)); y = r.bottom + 8 + bh > vh ? r.top - bh - 8 : r.bottom + 8; } else y = r.top + r.height / 2 - bh / 2;
  y = Math.max(8, Math.min(vh - bh - 8, y)); box.style.left = x + 'px'; box.style.top = y + 'px';
}
function demoShow(n, anchorEl) {
  const B = animKey(n), box = document.getElementById('demo'); if (!B || !box) return demoHide();
  const host = anchorEl.closest('dialog') || document.body; if (box.parentNode !== host) host.appendChild(box); /* et åbent dialogvindue ligger øverst, så vinduet skal ind i det */
  if (DEMO.n !== n) { DEMO.B = B; DEMO.n = n; const e = typeof oevInfo === 'function' ? oevInfo(n) : null, how = e && e.desc && e.desc !== B.c ? e.desc : '';
    box.classList.toggle('three', !!B.three); box.innerHTML = `<p class="demo-n">${esc(n)}</p><div class="demo-svg"></div>${B.hq ? `<div class="mus">${musForklaring(B.hq)}</div>` : ''}<p class="demo-c">${esc(B.c || 'Skitse af bevægelsen')}</p>${how ? `<p class="demo-how"><b>Sådan gør du:</b> ${esc(how)}</p>` : ''}`; DEMO.holder = box.querySelector('.demo-svg'); DEMO.t0 = performance.now(); }
  box.hidden = false; DEMO.el = anchorEl;
  tipPlace(box, anchorEl);
  if (reduceMotion()) { DEMO.holder.innerHTML = [0, .3, .6].map(f => anSvg(B, B.tot * f, 110, 90)).join(''); return; }
  if (!DEMO.raf) { const takt = figTakt(); let vist = null; const loop = (now) => { if (box.hidden) { DEMO.raf = 0; return; } const on = DEMO.holder.classList.contains('hq-on'); const put = () => anPut(DEMO.holder, DEMO.B, (now - DEMO.t0) / 1000); if (vist !== DEMO.holder) { vist = DEMO.holder; put(); } else takt(1, now, put); if (on !== DEMO.holder.classList.contains('hq-on') && DEMO.el) tipPlace(box, DEMO.el); /* forklaringen kom til eller forsvandt, så højden er ny */ DEMO.raf = requestAnimationFrame(loop); }; DEMO.raf = requestAnimationFrame(loop); }
}
/* Hover-vindue for en RUTINE: hvad den går ud på (opsætning, tid, øvelserne) og tre små animationer af de første øvelser. */
const RDEMO = { id: null, el: null, raf: 0, t0: 0, Bs: [], holders: [] };
function rutNames(v) { if (!v) return []; if (v.t === 'list') return v.items.map(nm); if (v.t === 'groups') return v.groups.flatMap(g => g.items.map(nm)); if (v.t === 'tt') return v.rows.filter(r => (r[2] || 'w') === 'w').map(r => r[1]); if (v.t === 'table') return v.rows.flatMap(r => r.slice(0, 2)); return []; }
function rutShow(id, anchorEl) {
  const box = document.getElementById('rdemo'), m = typeof BYID !== 'undefined' ? BYID[id] : null, base = typeof BASE !== 'undefined' ? BASE[id] : null; if (!box || !m || !base) return rutHide();
  const host = anchorEl.closest('dialog') || document.body; if (box.parentNode !== host) host.appendChild(box);
  if (RDEMO.id !== id) { RDEMO.id = id; const inst = base.inst, names = [...new Set(rutNames(inst.view))], shown = names.slice(0, 10), rest = names.length - shown.length;
    const picks = []; for (const n of names) { const B = animKey(n); if (B) picks.push([n, B]); if (picks.length === 3) break; }
    const tags = [m.grp, inst.timing, `ca. ${tid(base.min * 60)}`].filter(Boolean);
    box.innerHTML = `<p class="demo-n">${esc(m.name)}</p><p class="rdemo-tags">${tags.map(t => `<span class="et">${esc(t)}</span>`).join('')}</p>${inst.setup ? `<p class="rdemo-setup">${esc(inst.setup)}</p>` : ''}<div class="rdemo-map"></div>${picks.length ? `<div class="rdemo-anims">${picks.map(([n, B]) => `<figure><div class="rdemo-svg"></div><figcaption>${esc(n)}</figcaption>${B.hq ? `<div class="mus">${musForklaring(B.hq, true)}</div>` : ''}</figure>`).join('')}</div>${picks.some(p => p[1].hq) ? '<p class="mus-note"><i class="mus-1"></i>Rødt på figuren er de muskler, der trænes mest. <i class="mus-2"></i>Dæmpet rødt hjælper til.</p>' : ''}` : ''}${shown.length ? `<p class="rdemo-list"><b>Øvelser:</b> ${esc(shown.join(', '))}${rest > 0 ? ` og ${rest} til` : ''}</p>` : ''}`;
    RDEMO.Bs = picks.map(p => p[1]); RDEMO.holders = [...box.querySelectorAll('.rdemo-svg')]; RDEMO.t0 = performance.now();
    RDEMO.map = box.querySelector('.rdemo-map'); try { RDEMO.scene = SK.scene(m, inst); } catch (e) { RDEMO.scene = null; }
    if (RDEMO.scene) { RDEMO.map.innerHTML = SK.svg(RDEMO.scene, 0, 356) + `<p class="rdemo-mapc">${esc(RDEMO.scene.note)}</p>`; RDEMO.mapSvg = RDEMO.map.firstChild; } else RDEMO.map.remove(); }
  box.hidden = false; RDEMO.el = anchorEl;
  tipPlace(box, anchorEl);
  if (reduceMotion()) { RDEMO.holders.forEach((h, i) => { h.innerHTML = anSvg(RDEMO.Bs[i], RDEMO.Bs[i].tot * 0.3, 150, 110); }); return; }
  if (!RDEMO.raf) { const takt = figTakt(); let kort = 0; const loop = (now) => { if (box.hidden) { RDEMO.raf = 0; return; } const tt = (now - RDEMO.t0) / 1000; const on = box.querySelectorAll('.hq-on').length; const put = (i) => anPut(RDEMO.holders[i], RDEMO.Bs[i], tt, 150, 110), tom = RDEMO.holders.findIndex(h => !h.firstChild); if (tom >= 0) put(tom); else takt(RDEMO.holders.length, now, put); if (on !== box.querySelectorAll('.hq-on').length && RDEMO.el) tipPlace(box, RDEMO.el); if (RDEMO.scene && RDEMO.scene.paths.length && now - kort > 31) { kort = now; const sv = SK.svg(RDEMO.scene, tt, 356); RDEMO.mapSvg.outerHTML = sv; RDEMO.mapSvg = RDEMO.map.firstChild; } RDEMO.raf = requestAnimationFrame(loop); }; RDEMO.raf = requestAnimationFrame(loop); }
}
function rutHide() { const box = document.getElementById('rdemo'); if (box) box.hidden = true; RDEMO.el = null; RDEMO.id = null; }
/* Vinduet kommer først, når musen har hvilet et øjeblik, så det ikke åbner og lukker igen og igen, mens man ruller eller fører musen hen over siden */
const HVIL = { ex: 0, rut: 0 };
function hvil(k, t, vis) { clearTimeout(HVIL[k]); HVIL[k] = setTimeout(() => { if (t.isConnected && t.matches(':hover')) vis(); }, 110); }
document.addEventListener('mouseover', (e) => { const t = e.target.closest && e.target.closest('[data-rut]'); clearTimeout(HVIL.rut); if (t) { if (RDEMO.el !== t) hvil('rut', t, () => rutShow(t.dataset.rut, t)); } else if (RDEMO.el && !e.target.closest('#rdemo')) rutHide(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') rutHide(); });
window.addEventListener('scroll', rutHide, { passive: true });
function demoHide() { const box = document.getElementById('demo'); if (box) box.hidden = true; DEMO.el = null; DEMO.n = null; DEMO.fast = false; } /* fast: åbnet med ▶, så vinduet bliver, til man trykker et andet sted, ruller eller peger på en anden øvelse */
document.addEventListener('mouseover', (e) => { const t = e.target.closest && e.target.closest('[data-ex]'); clearTimeout(HVIL.ex); if (t) { if (DEMO.el !== t) hvil('ex', t, () => { DEMO.fast = false; demoShow(t.dataset.ex, t); }); } else if (DEMO.el && !DEMO.fast && !e.target.closest('#demo') && !e.target.closest('[data-play]')) demoHide(); });
document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-play]'); if (b) { e.preventDefault(); e.stopPropagation(); const open = !document.getElementById('demo').hidden && DEMO.el === b; clearTimeout(HVIL.ex); if (open) demoHide(); else { demoShow(b.dataset.play, b); DEMO.fast = true; } return; } if (!e.target.closest('#demo')) demoHide(); }, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') demoHide(); });
window.addEventListener('scroll', demoHide, { passive: true });
