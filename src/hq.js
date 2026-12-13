/* ===== Figur i høj kvalitet (prøve): rigget 3D-model (Mixamos X Bot, hentet af Mathias) styret af vores led =====
   Vises i dialogen #hq fra Bibliotek → Øvelser ("Ny 3D-figur"). Zoom og rotation med OrbitControls.
   three.js r149 hentes som ES-moduler fra jsDelivr (importmap i head.css.html) første gang, dialogen åbnes.
   Øvelserne i HQEX er lavet i hånden efter beskrivelsen, i modellens egne mål (meter), se src/tools/fig-hq/README.md. */
const HQ_GRIP = [1.0, 0.03, 1.1, 1.2, 0.9, 0.5]; /* håndtagets plads (andel af knoen, ud af håndfladen) og fingrenes bøjning pr. led og tommelfingeren */
const HQ = (() => {
  let T = null, R = null, busy = null, cur = null, B = null, t0 = 0, tAcc = 0, speed = 1, raf = 0;
  const st = {};
  const MAT_H = 0.01, WR = 0.035;

  /* ---------- øvelser ---------- */
  /* Alle mål i meter i modellens rum; figuren vender mod +z, x+ er modellens venstre side (vores "r"). */
  function exercises(D) {
    const S0 = D.hipY / 0.86, k = 1 / S0, dist2 = D.thigh;
    const v = (a) => a && a.map(x => x * k);
    const K = (o) => { const r = { ...o }; for (const f of ['p', 'fr', 'fl', 'hr', 'hl', 'kr', 'kl', 'er', 'el']) if (o[f]) r[f] = v(o[f]); else delete r[f]; return r; };
    const LEGH = D.leg + D.hipToLegY, SPAN = LEGH + D.hipToArmY, BK = -D.hipToArmZ;
    /* lige krop fra ankel til skulder: vinkel th over vandret; ANK = anklens højde på tæerne */
    const plankAt = (ys, ANK) => { const shY = (th) => ANK + Math.sin(th) * SPAN + Math.cos(th) * BK; let lo = 0, hi = 1.3; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; (shY(m) < ys ? lo = m : hi = m); } return lo; };
    const ext = (th) => Math.cos(th) * SPAN - Math.sin(th) * BK;
    const body = (th, ankZ, ANK) => ({ p: [0, ANK + Math.sin(th) * LEGH, ankZ + Math.cos(th) * LEGH], lean: 90 - th * 180 / Math.PI });
    const reach = (hx) => WR + Math.sqrt((D.arm * 0.985) ** 2 - (hx - D.armX) ** 2);
    const camSide = { p: [-2.7, 1.1, 1.9], t: [0, 0.3, -0.55] };
    const tuck = [0.35, 0.25, -1]; /* albuerne ind langs kroppen, bagud mod fødderne */

    /* Armbøjninger: hænderne under skuldrene, albuerne ind til kroppen, kroppen lige; 1,1 sek. ned, 0,75 sek. op */
    const ANK = 0.15, HX = 0.19, FX = 0.085;
    const thTop = plankAt(reach(HX), ANK), ankZ = -ext(thTop);
    const pk = (th, head, hx = HX) => K({ ...body(th, ankZ, ANK), head, fr: [FX, ANK, ankZ], fl: [-FX, ANK, ankZ], hr: [hx, 0, 0], hl: [-hx, 0, 0] });
    const PTOP = pk(thTop, 6), PBOT = pk(plankAt(0.31, ANK), -2);

    /* Planke på underarmene: albuerne under skuldrene, underarmene fladt frem, kroppen lige, rolig vejrtrækning */
    const UA = D.upper, FA = D.fore;
    const thP = plankAt(0.055 + UA, ANK), ankP = -ext(thP) - 0.0;
    const shZ = ankP + ext(thP); /* skulderens z */
    const pl = (dy) => { const b = body(thP, ankP, ANK); b.p[1] += dy; return K({ ...b, head: 4, fr: [FX, ANK, ankP], fl: [-FX, ANK, ankP], hr: [0.11, 0, shZ + FA * 0.97], hl: [-0.11, 0, shZ + FA * 0.97] }); };

    /* Squats: fødder i skulderbredde, dybt med hælene i gulvet, knæene ikke forbi tæerne, armene frem som balance */
    const SX = 0.16, SA = D.ankY;
    const sq = (hip, lean, head, hy, hz) => K({ p: hip, lean, head, fr: [SX, SA, 0], fl: [-SX, SA, 0], hr: [0.17, hy, hz], hl: [-0.17, hy, hz] });
    const STOP = sq([0, D.hipY, -0.01], 2, 0, 1.36, 0.42), SBOT = sq([0, 0.56, -0.30], 38, -28, 0.98, 0.50), SMID = sq([0, 0.82, -0.16], 20, -14, 1.2, 0.47);

    /* Mountain climbers: høj planke, knæene skiftevis op mod brystet i højt tempo, hofterne lave */
    const hipJ = PTOP.p.map(x => x * S0); /* hoftens placering i høj planke */
    const inF = (x) => [x, 0.15, hipJ[2] + 0.10], outF = (x) => [x, ANK, ankZ];
    /* knæene får deres egen bane (kr/kl): frem mod brystet, aldrig ned i gulvet */
    const hz = hipJ[2], hy = hipJ[1] - D.hipToLegY;
    const mc = (r, l, dy, kr, kl) => { const b = body(thTop, ankZ, ANK); const p = [0, hipJ[1] + dy, hz + 0.02];
      const shY = b.p[1] + Math.sin(thTop) * D.hipToArmY, shZ0 = b.p[2] + Math.cos(thTop) * D.hipToArmY; /* skulderen bliver, hvor den er */
      const lean = 90 - Math.atan2(shY - p[1], shZ0 - p[2]) * 180 / Math.PI;
      return K({ p, lean, head: 8, fr: r, fl: l, hr: [HX, 0, 0], hl: [-HX, 0, 0], kr, kl }); };
    const UP_SW = 0.15, TH = D.upper > 0 ? dist2 : 0; /* hoften løftes kort i skiftet, så knæet kan passere under kroppen */
    const kAng = (x, a, up) => [x, hy + up - TH * Math.cos(a), hz + TH * Math.sin(a)];
    const kIn = (x) => [x, hy - 0.08, hz + 0.43], kOut = (x) => [x, hy * 0.55, (hz + ankZ) / 2];
    const MA = mc(inF(FX), outF(-FX), 0, kIn(FX), kOut(-FX)), MB = mc(outF(FX), inF(-FX), 0, kOut(FX), kIn(-FX)),
      zAt = (f) => inF(0)[2] + (ankZ - inF(0)[2]) * f,
      M1 = mc([FX, 0.22, zAt(0.75)], [-FX, 0.24, zAt(0.3)], UP_SW, kAng(FX, -0.55, UP_SW), kAng(-FX, 0.55, UP_SW)), M2 = mc([FX, 0.24, zAt(0.3)], [-FX, 0.22, zAt(0.75)], UP_SW, kAng(FX, 0.55, UP_SW), kAng(-FX, -0.55, UP_SW));

    /* Burpees: stå, hænderne i gulvet, hop tilbage i planke, armbøjning, hop frem, spring op med armene over hovedet */
    const FZ = -0.42, BX = 0.15;
    const stand = K({ p: [0, D.hipY, FZ], lean: 0, head: 0, fr: [BX, SA, FZ], fl: [-BX, SA, FZ], hr: [0.24, 0.86, FZ + 0.02], hl: [-0.24, 0.86, FZ + 0.02] });
    const crouch = K({ p: [0, 0.45, FZ - 0.04], lean: 82, head: -20, fr: [BX, SA, FZ], fl: [-BX, SA, FZ], hr: [HX, 0, 0], hl: [-HX, 0, 0] });
    const az = FZ + (ankZ - FZ) * 0.72, pt = PTOP.p.map(x => x * S0), apz = (FZ - 0.06 + pt[2]) / 2, apy = (0.47 + pt[1]) / 2 + 0.14, shT = [pt[1] + Math.sin(thTop) * D.hipToArmY, pt[2] + Math.cos(thTop) * D.hipToArmY], /* hoften løftes i hoppet, skulderen bliver over hænderne */
      air1 = K({ p: [0, apy, apz], lean: 90 - Math.atan2(shT[0] - apy, shT[1] - apz) * 180 / Math.PI, head: -5, fr: [FX + 0.03, 0.3, az], fl: [-FX - 0.03, 0.3, az], hr: [HX, 0, 0], hl: [-HX, 0, 0], kr: [FX + 0.03, 0.22, pt[2] + 0.05], kl: [-FX - 0.03, 0.22, pt[2] + 0.05] }); /* benene skydes bagud i luften, næsten strakte */
    const jump = K({ p: [0, D.hipY + 0.17, FZ + 0.02], lean: -2, head: 0, fr: [BX, SA + 0.19, FZ], fl: [-BX, SA + 0.19, FZ], hr: [0.2, 2.16, FZ + 0.06], hl: [-0.2, 2.16, FZ + 0.06] });
    const land = K({ p: [0, D.hipY - 0.12, FZ - 0.05], lean: 12, head: -6, fr: [BX, SA, FZ], fl: [-BX, SA, FZ], hr: [0.24, 1.0, FZ + 0.25], hl: [-0.24, 1.0, FZ + 0.25] });

    /* ===== Stående øvelser (13. dec., portion 1) ===== */
    const STD = (o) => K({ p: [0, 1.035, 0], lean: 0, head: 0, fr: [0.11, SA, 0], fl: [-0.11, SA, 0], hr: [0.21, 0.89, 0.02], hl: [-0.21, 0.89, 0.02], ...o });
    const back = [0.2, -0.25, -1];
    const camF = { p: [-1.6, 1.3, 3.4], t: [0, 0.95, 0] }, cam34 = { p: [-2.6, 1.3, 2.5], t: [0, 0.9, 0.1] };
    /* Sprællemænd: fødderne ud og armene over hovedet, samlet igen */
    const J0 = STD({}), J1 = STD({ p: [0, 1.12, 0], fr: [0.2, 0.2, 0], fl: [-0.2, 0.2, 0], hr: [0.55, 1.45, 0.02], hl: [-0.55, 1.45, 0.02] }), J2 = STD({ p: [0, 1.0, 0], fr: [0.33, SA, 0], fl: [-0.33, SA, 0], hr: [0.14, 2.0, 0.03], hl: [-0.14, 2.0, 0.03] });
    /* Løb på stedet: s = 1 højre knæ op. Armene modsat benene. */
    const run = (s, o) => { const up = [0.11 * s, o.ay, o.az], st = [-0.11 * s, SA, 0], ku = [0.11 * s, o.ky, o.kz], ks = [-0.11 * s, 0.55, 0.06];
      const fw = [-0.2 * s, o.hf[0], o.hf[1]], bk = [0.2 * s, o.hb[0], o.hb[1]];
      return K({ p: [0, o.py, 0], lean: o.lean || 0, head: 0, fr: s > 0 ? up : st, fl: s > 0 ? st : up, kr: s > 0 ? ku : ks, kl: s > 0 ? ks : ku, hr: s > 0 ? bk : fw, hl: s > 0 ? fw : bk }); };
    const HKo = { py: 1.03, ay: 0.53, az: 0.40, ky: 0.95, kz: 0.46, hf: [1.22, 0.32], hb: [0.98, -0.2] };
    const SPo = { py: 1.0, lean: 10, ay: 0.44, az: 0.30, ky: 0.86, kz: 0.42, hf: [1.32, 0.40], hb: [0.95, -0.28] };
    const JGo = { py: 1.02, lean: 4, ay: 0.30, az: -0.20, ky: 0.60, kz: 0.16, hf: [1.08, 0.24], hb: [0.96, -0.1] };
    const MAo = { py: 1.035, ay: 0.53, az: 0.40, ky: 0.95, kz: 0.46, hf: [1.12, 0.22], hb: [0.94, -0.08] };
    const MST = STD({ kr: [0.11, 0.55, 0.06], kl: [-0.11, 0.55, 0.06] });
    /* Squathop */
    const SH0 = STD({ hr: [0.19, 0.95, 0.1], hl: [-0.19, 0.95, 0.1] }), SH1 = K({ p: [0, 0.60, -0.25], lean: 35, head: -25, fr: [0.15, SA, 0], fl: [-0.15, SA, 0], hr: [0.25, 0.66, -0.22], hl: [-0.25, 0.66, -0.22] }),
      SH2 = K({ p: [0, 1.25, 0], lean: -2, head: 0, fr: [0.15, 0.32, 0.02], fl: [-0.15, 0.32, 0.02], hr: [0.2, 2.05, 0.05], hl: [-0.2, 2.05, 0.05] }), SH3 = K({ p: [0, 0.82, -0.14], lean: 20, head: -10, fr: [0.15, SA, 0], fl: [-0.15, SA, 0], hr: [0.22, 1.1, 0.35], hl: [-0.22, 1.1, 0.35] });
    /* Tuck jump */
    const TJ0 = K({ p: [0, 0.80, -0.15], lean: 24, head: -12, fr: [0.14, SA, 0], fl: [-0.14, SA, 0], hr: [0.25, 0.78, -0.12], hl: [-0.25, 0.78, -0.12], kr: [0.14, 0.52, 0.25], kl: [-0.14, 0.52, 0.25] }),
      TJ1 = K({ p: [0, 1.2, 0], lean: 2, head: 0, fr: [0.13, 0.26, 0.02], fl: [-0.13, 0.26, 0.02], hr: [0.25, 1.75, 0.2], hl: [-0.25, 1.75, 0.2], kr: [0.13, 0.75, 0.08], kl: [-0.13, 0.75, 0.08] }),
      TJ2 = K({ p: [0, 1.34, 0], lean: 14, head: 6, fr: [0.13, 0.90, 0.10], fl: [-0.13, 0.90, 0.10], hr: [0.2, 1.24, 0.44], hl: [-0.2, 1.24, 0.44], kr: [0.13, 1.24, 0.38], kl: [-0.13, 1.24, 0.38] });
    /* Udfald frem: skridt frem, bageste knæ mod gulvet, op og tilbage */
    const LS = STD({ kr: [0.11, 0.55, 0.06], kl: [-0.11, 0.55, 0.06] });
    const lun = (s) => { const f = [0.12 * s, SA, 0.95], b = [-0.12 * s, 0.14, 0], kf = [0.12 * s, 0.55, 0.93], kb = [-0.12 * s, 0.11, 0.30];
      return K({ p: [0, 0.60, 0.50], lean: 3, head: 0, fr: s > 0 ? f : b, fl: s > 0 ? b : f, kr: s > 0 ? kf : kb, kl: s > 0 ? kb : kf, hr: [0.21, 0.50, 0.52], hl: [-0.21, 0.50, 0.52] }); };
    /* Springudfald: udfald på stedet, spring og skift ben i luften */
    const sl = (s) => { const f = [0.12 * s, SA, 0.46], b = [-0.12 * s, 0.14, -0.48], kf = [0.12 * s, 0.55, 0.48], kb = [-0.12 * s, 0.11, -0.12];
      return K({ p: [0, 0.60, 0.02], lean: 4, head: 0, fr: s > 0 ? f : b, fl: s > 0 ? b : f, kr: s > 0 ? kf : kb, kl: s > 0 ? kb : kf, hr: s > 0 ? [0.22, 0.85, -0.18] : [0.2, 1.12, 0.32], hl: s > 0 ? [-0.2, 1.12, 0.32] : [-0.22, 0.85, -0.18] }); };
    const sla = (s) => K({ p: [0, 1.06, 0.02], lean: 2, head: 0, fr: [0.12, 0.34, 0.12 * s], fl: [-0.12, 0.34, -0.12 * s], kr: [0.12, 0.62, 0.3], kl: [-0.12, 0.62, 0.3], hr: [0.24, 1.25, 0.12], hl: [-0.24, 1.25, 0.12] });
    /* Sidesquat: fødderne bredt, sæt dig over det ene ben, det andet strakt */
    const ssq = (s) => K({ p: [0.30 * s, 0.58, -0.18], lean: 30, head: -20, fr: [0.42, SA, 0], fl: [-0.42, SA, 0], hr: [0.30 * s + 0.07, 1.0, 0.27], hl: [0.30 * s - 0.07, 1.0, 0.27] }), SSM = K({ p: [0, 0.95, -0.04], lean: 6, head: 0, fr: [0.42, SA, 0], fl: [-0.42, SA, 0], hr: [0.07, 1.22, 0.25], hl: [-0.07, 1.22, 0.25] });
    /* Sideudfald: skridt ud til siden, sænk hoften over det ben, tilbage */
    const sud = (s) => { const out = [0.80 * s, SA, 0.02], st = [-0.11 * s, SA, 0]; return K({ p: [0.48 * s, 0.62, -0.15], lean: 28, head: -18, fr: s > 0 ? out : st, fl: s > 0 ? st : out, hr: [0.48 * s + 0.07, 1.0, 0.22], hl: [0.48 * s - 0.07, 1.0, 0.22] }); },
      SUM = STD({ hr: [0.07, 1.2, 0.25], hl: [-0.07, 1.2, 0.25] });
    /* Halv og fuld squat */
    const HB = sq([0, 0.74, -0.20], 28, -18, 1.15, 0.47), FB = sq([0, 0.47, -0.22], 40, -30, 0.92, 0.48);
    /* Skaters: hop fra side til side, land på ét ben, det andet krydser bagom */
    const sk = (s) => { const st = [0.48 * s, SA, 0], cr = [0.25 * s, 0.22, -0.38];
      return K({ p: [0.42 * s, 0.80, -0.08], lean: 32, head: -15, fr: s > 0 ? st : cr, fl: s > 0 ? cr : st, hr: s > 0 ? [0.66, 1.02, -0.25] : [-0.12, 0.95, 0.38], hl: s > 0 ? [0.12, 0.95, 0.38] : [-0.66, 1.02, -0.25] }); },
      SKA = K({ p: [0, 1.02, -0.02], lean: 10, head: -5, fr: [0.13, 0.25, 0], fl: [-0.13, 0.25, 0], hr: [0.3, 1.1, 0.1], hl: [-0.3, 1.1, 0.1] });
    /* Boksning: garden (venstre fod og hånd forrest), slag mod en forestillet modstander foran (+z) */
    const ge = { er: [0.21, 1.12, 0.08], el: [-0.13, 1.14, 0.2] };
    const G = (o) => ({ base: 'guard', ...K({ ...ge, ...o }) });
    const GD = G({}), JAB = G({ hl: [-0.06, 1.42, 0.98], tyaw: -15, el: [-0.2, 1.36, 0.5] }), CRS = G({ hr: [0.0, 1.42, 0.98], tyaw: 40, er: [0.15, 1.36, 0.5], p: [0, 1.0, 0.04] });
    const LHK = G({ hl: [-0.02, 1.43, 0.40], tyaw: 38, el: [-0.45, 1.40, 0.30] }), RHK = G({ hr: [0.04, 1.43, 0.26], tyaw: -28, er: [0.45, 1.40, 0.12] });
    const UPd = G({ p: [0, 0.94, 0], hl: [-0.08, 1.22, 0.30], tyaw: -12, el: [-0.12, 1.0, 0.25] }), LUP = G({ p: [0, 1.0, 0], hl: [-0.02, 1.62, 0.44], tyaw: 10, el: [-0.1, 1.28, 0.4] }),
      UPr = G({ p: [0, 0.94, 0], hr: [0.06, 1.2, 0.22], tyaw: 20, er: [0.16, 0.98, 0.15] }), RUP = G({ p: [0, 1.0, 0.03], hr: [0.03, 1.62, 0.44], tyaw: 34, er: [0.12, 1.28, 0.4] });
    const DG = (o) => G({ p: [0, 0.78, -0.05], lean: 20, hr: [0.17, 1.30, 0.22], hl: [-0.10, 1.35, 0.36], er: [0.21, 1.02, 0.14], el: [-0.13, 1.04, 0.26], ...o });
    const DGD = DG({}), DJ = DG({ hl: [-0.05, 1.06, 0.98], tyaw: -15, el: [-0.2, 1.05, 0.5] }), DC = DG({ hr: [0.02, 1.06, 0.98], tyaw: 40, er: [0.15, 1.05, 0.5] });
    const camBox = { p: [3.0, 1.45, 2.3], t: [0, 1.0, 0.25] };

    /* ===== Gulvøvelser (13. dec., portion 2) ===== */
    const PY = 0.12, RD = Math.PI / 180;
    /* punkt på kroppen: d langs ryggen fra hoften, f ud af brystet, x til siden; L = lean i grader (-90 = på ryggen, 90 = på maven) */
    const on = (hip, L, d, f, x = 0) => [hip[0] + x, hip[1] + d * Math.cos(L * RD) - f * Math.sin(L * RD), hip[2] + d * Math.sin(L * RD) + f * Math.cos(L * RD)];
    /* strakt ben fra hoftleddet (på ryggen/siddende), a = vinkel over gulvet i grader */
    const leg = (sd, hip, a, ext = 0.87) => [0.1 * sd, hip[1] + ext * Math.sin(a * RD), hip[2] + 0.07 + ext * Math.cos(a * RD)];
    const H0 = [0, PY, 0], flH = [[0.24, 0, -0.08], [-0.24, 0, -0.08]];
    const LY = (o) => K({ p: H0, lean: -87, head: 0, hr: flH[0], hl: flH[1], ...o });
    const LEGS = (a, b = a, hip = H0) => ({ fr: leg(1, hip, a), fl: leg(-1, hip, b) });
    const BENT = { fr: [0.13, SA, 0.42], fl: [-0.13, SA, 0.42] };
    const camLie = { p: [-2.6, 1.15, 1.7], t: [0, 0.3, 0.05] }, up = [0, 1, 0.3];
    const temple = (L, hip = H0) => ({ hr: on(hip, L, 0.60, 0.07, 0.12), hl: on(hip, L, 0.60, 0.07, -0.12) }), behind = (L, hip = H0) => ({ hr: on(hip, L, 0.64, -0.03, 0.12), hl: on(hip, L, 0.64, -0.03, -0.12) });
    /* Mavebøjninger */
    const CR0 = LY({ ...BENT, ...temple(-86) }), CR1 = LY({ lean: -52, head: 14, ...BENT, ...temple(-52) });
    /* Hofteløft: skuldrene bliver i gulvet, hoften op til en lige linje */
    const solveL = (hip, y) => { let lo = -180, hi = -60; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; (on(hip, m, 0.398, -0.071)[1] > y ? hi = m : lo = m); } return lo; };
    const shY0 = on(H0, -87, 0.398, -0.071)[1], BH = [0, 0.38, 0.07];
    const BR0 = LY({ ...BENT }), BR1 = LY({ p: BH, lean: solveL(BH, shY0), head: 10, ...BENT, hr: [0.24, 0, -0.14], hl: [-0.24, 0, -0.14] });
    /* Benløft, sakse, ben over gulvet */
    const BL0 = LY({ ...LEGS(1) }), BL1 = LY({ ...LEGS(86) });
    const SA1 = LY({ lean: -84, head: 8, ...LEGS(10, 22), hr: [0.15, 0, 0.02], hl: [-0.15, 0, 0.02] }), SA2 = LY({ lean: -84, head: 8, ...LEGS(22, 10), hr: [0.15, 0, 0.02], hl: [-0.15, 0, 0.02] });
    const B10 = LY({ lean: -85, head: 6, ...LEGS(5) }), B10b = LY({ p: [0, PY + 0.004, 0], lean: -85, head: 6, ...LEGS(5) });
    /* Cykelcrunch: albue mod modsat knæ, det andet ben strakt */
    const bike = (sd) => { const kin = [0.1 * sd, 0.40, 0.26], kk = [0.1 * sd, 0.50, -0.04], st = leg(-sd, H0, 12);
      return LY({ lean: -55, head: 12, tyaw: 32 * sd, ...behind(-55), fr: sd > 0 ? kin : st, fl: sd > 0 ? st : kin, kr: sd > 0 ? kk : undefined, kl: sd > 0 ? undefined : kk }); };
    /* Russian twists: siddende, lænet tilbage, fødderne løftet, drej fra side til side */
    /* Russian twists: hænderne samlet og ført ned ved siden af hoften; skulderen følger med (tyaw) */
    const RT = (ang) => { const sd = Math.sign(ang), w = Math.abs(ang) / 42;
      return LY({ lean: -42, head: -5, tyaw: ang, fr: [0.11, 0.26, 0.47], fl: [-0.11, 0.26, 0.47], hr: [0.30 * sd * w + 0.035, 0.24, 0.10], hl: [0.30 * sd * w - 0.035, 0.24, 0.10], er: [0.30 * sd + 0.12, 0.42, -0.12], el: [0.30 * sd - 0.12, 0.42, -0.12] }); };
    /* V-hold og V-ups */
    const VH = LY({ lean: -44, head: -8, ...LEGS(48), hr: [0.17, 0.66, 0.24], hl: [-0.17, 0.66, 0.24] }), VH2 = LY({ p: [0, PY + 0.004, 0], lean: -44, head: -8, ...LEGS(48), hr: [0.17, 0.665, 0.24], hl: [-0.17, 0.665, 0.24] });
    const VU0 = LY({ ...LEGS(1), hr: [0.14, 0.05, -0.98], hl: [-0.14, 0.05, -0.98] }), VU1 = LY({ lean: -40, head: -10, ...LEGS(52), hr: [0.1, 0.82, 0.30], hl: [-0.1, 0.82, 0.30] });
    /* Hollow hold og hollow rocks */
    const HH = LY({ lean: -78, head: 12, ...LEGS(14), hr: [0.12, 0.34, -0.92], hl: [-0.12, 0.34, -0.92] }), HH2 = LY({ p: [0, PY + 0.004, 0], lean: -78, head: 12, ...LEGS(14), hr: [0.12, 0.345, -0.92], hl: [-0.12, 0.345, -0.92] });
    const HR1 = LY({ lean: -70, head: 14, ...LEGS(7), hr: [0.12, 0.42, -0.86], hl: [-0.12, 0.42, -0.86] }), HR2 = LY({ lean: -86, head: 8, ...LEGS(26), hr: [0.12, 0.16, -0.95], hl: [-0.12, 0.16, -0.95] });
    /* Dead bug: armene mod loftet, knæene 90/90; modsat arm og ben strækkes ud */
    const KN = (sd) => [0.1 * sd, 0.57, 0.08], AN = (sd) => [0.1 * sd, 0.57, 0.50], HUP = (sd) => [0.15 * sd, 0.66, -0.38];
    const DB0 = LY({ fr: AN(1), fl: AN(-1), kr: KN(1), kl: KN(-1), hr: HUP(1), hl: HUP(-1) });
    const DBR = LY({ fr: AN(1), fl: leg(-1, H0, 5), kr: KN(1), kl: [-0.1, 0.3, 0.5], hr: [0.15, 0.10, -0.96], hl: HUP(-1) }), DBL = LY({ fr: leg(1, H0, 5), fl: AN(-1), kr: [0.1, 0.3, 0.5], kl: KN(-1), hr: HUP(1), hl: [-0.15, 0.10, -0.96] });
    /* Hæl-taps: skuldrene løftet, hånden strækkes skiftevis mod hælen */
    const HT = (sd) => LY({ lean: -70, head: 14, sway: 12 * sd, fr: [0.16, SA, 0.40], fl: [-0.16, SA, 0.40], hr: sd > 0 ? [0.36, 0.06, 0.26] : [0.28, 0.10, 0.06], hl: sd > 0 ? [-0.28, 0.10, 0.06] : [-0.36, 0.06, 0.26] });
    /* Omvendt crunch */
    const OC0 = LY({ fr: [0.1, 0.28, 0.52], fl: [-0.1, 0.28, 0.52], kr: [0.1, 0.50, 0.26], kl: [-0.1, 0.50, 0.26] }), OC1 = LY({ p: [0, 0.19, -0.03], lean: -104, head: 8, fr: [0.1, 0.70, 0.18], fl: [-0.1, 0.70, 0.18], kr: [0.1, 0.60, -0.12], kl: [-0.1, 0.60, -0.12], hr: [0.24, 0, -0.14], hl: [-0.24, 0, -0.14] });
    /* Toe touch */
    const TT0 = LY({ ...LEGS(86), hr: [0.12, 0.62, -0.32], hl: [-0.12, 0.62, -0.32] }), TT1 = LY({ lean: -48, head: 14, ...LEGS(86), hr: [0.08, 0.93, 0.10], hl: [-0.08, 0.93, 0.10] });
    /* Liggende knæløft */
    const LK0 = LY({ fr: [0.11, 0.17, 0.56], fl: [-0.11, 0.17, 0.56], kr: [0.11, 0.36, 0.32], kl: [-0.11, 0.36, 0.32] }), LK1 = LY({ fr: AN(1), fl: AN(-1), kr: KN(1), kl: KN(-1) });
    /* Vinduesviskere: benene samlet til siden og op og over */
    const VW = (deg) => { const a = deg * RD, c = [0.86 * Math.sin(a), PY + 0.86 * Math.cos(a), 0.10], o = [0.06 * Math.cos(a), -0.06 * Math.sin(a), 0];
      return LY({ head: 4, fr: [c[0] + o[0], c[1] + o[1], c[2]], fl: [c[0] - o[0], c[1] - o[1], c[2]], hr: [0.68, 0, -0.38], hl: [-0.68, 0, -0.38] }); };
    /* Supermans: på maven, armene frem; arme og ben løftes og holdes */
    const PH = [0, 0.11, 0], pleg = (sd, y) => [0.1 * sd, y, -0.93];
    const SM0 = K({ p: PH, lean: 89, head: 0, fr: pleg(1, 0.09), fl: pleg(-1, 0.09), hr: [0.2, 0.04, 0.98], hl: [-0.2, 0.04, 0.98] }), SM1 = K({ p: PH, lean: 76, head: -12, fr: pleg(1, 0.26), fl: pleg(-1, 0.26), hr: [0.2, 0.34, 0.90], hl: [-0.2, 0.34, 0.90] });
    /* In-outs: siddende på halen, hænderne bag sig, benene strækkes ud og trækkes ind */
    const IO = (o) => K({ p: H0, lean: -58, head: -8, hr: [0.2, 0, -0.55], hl: [-0.2, 0, -0.55], ...o });
    const IO0 = IO({ fr: leg(1, H0, 16), fl: leg(-1, H0, 16) }), IO1 = IO({ lean: -48, fr: [0.1, 0.30, 0.36], fl: [-0.1, 0.30, 0.36], kr: [0.1, 0.56, 0.14], kl: [-0.1, 0.56, 0.14] });
    /* Planke-varianter på strakte arme */
    const NX = 0.09, thN = plankAt(reach(NX), ANK), ankN = -ext(thN);
    const pkN = (th, head) => K({ ...body(th, ankN, ANK), head, fr: [FX, ANK, ankN], fl: [-FX, ANK, ankN], hr: [NX, 0, 0], hl: [-NX, 0, 0] });
    const NTOP = pkN(thN, 6), NBOT = pkN(plankAt(0.33, ANK), -2);
    const WX = 0.17, shYp = reach(HX) - 0.03, tap = (sd) => K({ ...body(thTop, ankZ, ANK), head: 6, sway: 4 * sd, fr: [WX, ANK, ankZ], fl: [-WX, ANK, ankZ], hr: sd > 0 ? [-0.12, shYp, 0.02] : [HX, 0, 0], hl: sd > 0 ? [-HX, 0, 0] : [0.12, shYp, 0.02] });
    const TAPB = K({ ...body(thTop, ankZ, ANK), head: 6, fr: [WX, ANK, ankZ], fl: [-WX, ANK, ankZ], hr: [HX, 0, 0], hl: [-HX, 0, 0] });
    const PJ = (x, dy) => { const b = body(thTop, ankZ, ANK); b.p[1] += dy; return K({ ...b, head: 6, fr: [x, ANK + dy * 1.6, ankZ + 0.02], fl: [-x, ANK + dy * 1.6, ankZ + 0.02], hr: [HX, 0, 0], hl: [-HX, 0, 0] }); };

    /* ===== Håndvægte (13. dec., portion 3) ===== */
    const camDb = { p: [-2.3, 1.35, 3.0], t: [0, 1.0, 0] };
    const tuckE = (y = 1.16) => ({ er: [0.20, y, -0.07], el: [-0.20, y, -0.07] });
    /* Bicepscurl og hammercurl: albuerne ind til siden, underarmen op mod skulderen */
    const CU0 = STD({ hr: [0.20, 0.90, 0.06], hl: [-0.20, 0.90, 0.06], ...tuckE() }), CU1 = STD({ hr: [0.19, 1.37, 0.14], hl: [-0.19, 1.37, 0.14], ...tuckE() });
    /* Skulderpres: fra skuldrene til strakte arme */
    const SP0 = STD({ hr: [0.26, 1.50, 0.02], hl: [-0.26, 1.50, 0.02], er: [0.42, 1.24, -0.04], el: [-0.42, 1.24, -0.04] }), SP1 = STD({ hr: [0.17, 1.97, -0.03], hl: [-0.17, 1.97, -0.03], er: [0.32, 1.72, -0.04], el: [-0.32, 1.72, -0.04] });
    /* Sideløft: let bøjede arme ud til skulderhøjde */
    const LR0 = STD({ hr: [0.19, 0.90, 0.07], hl: [-0.19, 0.90, 0.07] }), LR1 = STD({ hr: [0.68, 1.38, 0.04], hl: [-0.68, 1.38, 0.04], er: [0.42, 1.40, -0.16], el: [-0.42, 1.40, -0.16] }); /* albuen let bagud, så håndfladen vender nedad */
    /* Thrusters: vægtene ved skuldrene, squat, rejs dig og pres op i én bevægelse */
    const shH = (x) => [x, 1.50, 0.06];
    const TH0 = STD({ hr: shH(0.25), hl: shH(-0.25), er: [0.30, 1.24, 0.10], el: [-0.30, 1.24, 0.10], fr: [0.16, SA, 0], fl: [-0.16, SA, 0] });
    const TH1 = K({ p: [0, 0.58, -0.28], lean: 30, head: -12, fr: [0.16, SA, 0], fl: [-0.16, SA, 0], hr: [0.25, 1.06, 0.12], hl: [-0.25, 1.06, 0.12], er: [0.30, 0.86, 0.20], el: [-0.30, 0.86, 0.20] });
    const TH2 = STD({ fr: [0.16, SA, 0], fl: [-0.16, SA, 0], hr: [0.17, 1.97, -0.03], hl: [-0.17, 1.97, -0.03], er: [0.32, 1.72, -0.04], el: [-0.32, 1.72, -0.04] });
    /* Foroverbøjet roning: lige ryg, armene hænger, vægtene trækkes op mod hoften */
    const RW = (up) => K({ p: [0, 0.92, -0.14], lean: 52, head: -14, fr: [0.14, SA, 0.02], fl: [-0.14, SA, 0.02], hr: up ? [0.20, 0.97, -0.02] : [0.18, 0.69, 0.15], hl: up ? [-0.20, 0.97, -0.02] : [-0.18, 0.69, 0.15], er: up ? [0.23, 1.20, -0.18] : undefined, el: up ? [-0.23, 1.20, -0.18] : undefined });
    /* Dødløft (rumænsk): numsen bagud, vægtene ned langs benene til midt på skinnebenet */
    const DL0 = STD({ fr: [0.13, SA, 0], fl: [-0.13, SA, 0], hr: [0.17, 0.86, 0.06], hl: [-0.17, 0.86, 0.06] }), DL1 = K({ p: [0, 0.88, -0.32], lean: 70, head: -20, fr: [0.13, SA, 0], fl: [-0.13, SA, 0], hr: [0.17, 0.53, 0.06], hl: [-0.17, 0.53, 0.06] });
    /* Udfald med håndvægte: som udfald frem, armene hænger langs siden */
    const lunD = (s) => { const f = [0.12 * s, SA, 0.95], b = [-0.12 * s, 0.14, 0], kf = [0.12 * s, 0.55, 0.93], kb = [-0.12 * s, 0.11, 0.30];
      return K({ p: [0, 0.60, 0.50], lean: 3, head: 0, fr: s > 0 ? f : b, fl: s > 0 ? b : f, kr: s > 0 ? kf : kb, kl: s > 0 ? kb : kf, hr: [0.22, 0.46, 0.46], hl: [-0.22, 0.46, 0.46] }); };
    const LSD = STD({ hr: [0.21, 0.88, 0.03], hl: [-0.21, 0.88, 0.03], kr: [0.11, 0.55, 0.06], kl: [-0.11, 0.55, 0.06] });
    /* Gulvpres: på ryggen med bøjede knæ, overarmene ned til gulvet og op igen */
    const GP1 = LY({ ...BENT, hr: [0.17, 0.62, -0.40], hl: [-0.17, 0.62, -0.40] }), GP0 = LY({ ...BENT, hr: [0.26, 0.30, -0.33], hl: [-0.26, 0.30, -0.33], er: [0.40, 0.04, -0.30], el: [-0.40, 0.04, -0.30] });
    /* Etarms sving: vægten mellem benene, hoften strækkes, armen svinger op til skulderhøjde */
    const SW0 = K({ p: [0, 0.80, -0.24], lean: 48, head: -15, fr: [0.24, SA, 0], fl: [-0.24, SA, 0], hr: [0.02, 0.48, -0.10], hl: [-0.24, 0.84, 0.02] }),
      SW1 = STD({ fr: [0.24, SA, 0], fl: [-0.24, SA, 0], p: [0, 1.02, 0], hr: [0.08, 1.40, 0.48], hl: [-0.24, 0.92, 0.04] }),
      SWm = K({ p: [0, 0.90, -0.12], lean: 20, head: -5, fr: [0.24, SA, 0], fl: [-0.24, SA, 0], hr: [0.05, 0.80, 0.30], hl: [-0.24, 0.88, 0.03] });

    /* ===== Kropsvægt (13. dec., portion 3) ===== */
    /* lean, så skulderen kommer i højden y (søgning mellem lo og hi, skulderhøjden falder med lean i det interval) */
    const leanTo = (hip, y, lo, hi) => { for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; (on(hip, m, 0.398, -0.071)[1] > y ? lo = m : hi = m); } return lo; };
    const shOf = (hip, L) => on(hip, L, 0.398, -0.071), hjOf = (hip, L) => on(hip, L, -0.0675, 0);
    const legTo = (hj, y, ext = 0.90) => hj[2] - Math.sqrt(Math.max(0, ext * ext - (hj[1] - y) ** 2));
    /* Sideplanke: på højre underarm, albuen under skulderen, kroppen lige; den frie hånd på hoften */
    const SPL = (dy) => K({ p: [0, 0.367 + dy, 0], sway: 76.8, head: 0, fr: [-0.91, 0.06, 0.02], fl: [-0.95, 0.235, 0.02], hr: [0.43, 0, 0.27], er: [0.44, 0.03, 0.0], hl: [-0.02, 0.56, 0.10], el: [0.10, 0.80, -0.12] });
    /* Superman-hold */
    const SMH = K({ p: PH, lean: 77, head: -10, fr: pleg(1, 0.24), fl: pleg(-1, 0.24), hr: [0.2, 0.31, 0.91], hl: [-0.2, 0.31, 0.91] });
    /* Barnets stilling: sid på hælene, brystet ned på lårene, armene strakt frem, panden mod gulvet */
    const CP = (dy) => K({ p: [0, 0.19 + dy, -0.02], lean: 100 - dy * 60, head: 8, fr: [0.10, 0.07, -0.16], fl: [-0.10, 0.07, -0.16], kr: [0.12, 0.06, 0.32], kl: [-0.12, 0.06, 0.32], hr: [0.20, 0, 0.92], hl: [-0.20, 0, 0.92] });
    /* Pike-armbøjning (militærpres med kropsvægt): hoften højt, hovedet ned mellem hænderne */
    const PKp = [0, 0.80, -0.42], PKL = leanTo(PKp, 0.54, 95, 180), PKs = shOf(PKp, PKL), PKh = hjOf(PKp, PKL), PKa = legTo(PKh, 0.12, 0.92), PKhz = PKs[2] + 0.06;
    const PK0 = K({ p: PKp, lean: PKL, head: 20, fr: [0.1, 0.12, PKa], fl: [-0.1, 0.12, PKa], hr: [0.22, 0, PKhz], hl: [-0.22, 0, PKhz] });
    const PKp1 = [0, 0.64, -0.33], PKL1 = leanTo(PKp1, 0.29, 95, 180);
    const PK1 = K({ p: PKp1, lean: PKL1, head: 25, fr: [0.1, 0.12, PKa], fl: [-0.1, 0.12, PKa], hr: [0.22, 0, PKhz], hl: [-0.22, 0, PKhz], er: [0.40, 0.30, PKhz - 0.10], el: [-0.40, 0.30, PKhz - 0.10] });
    /* Eksplosive armbøjninger: ned, pres op så hænderne slipper, land blødt */
    const thAir = plankAt(reach(HX) + 0.12, ANK), hzA = ankZ + ext(thAir) - ext(thTop);
    const PAIR = K({ ...body(thAir, ankZ, ANK), head: 8, fr: [FX, ANK, ankZ], fl: [-FX, ANK, ankZ], hr: [HX, 0.12, hzA], hl: [-HX, 0.12, hzA] });
    const PLAND = pk(plankAt(reach(HX) - 0.08, ANK), 2);
    /* Armcirkler: armene ud til siden i skulderhøjde, små cirkler */
    const AC = (a) => { const c = Math.cos(a * RD) * 0.09, d = Math.sin(a * RD) * 0.09; return STD({ hr: [0.70, 1.40 + d, 0.0 + c], hl: [-0.70, 1.40 + d, 0.0 + c] }); }; /* albuen bagud (armPole), håndfladen nedad */
    /* Sidehop: samlede fødder, fra side til side, blød landing på forfoden */
    const SHL = (x) => K({ p: [x, 0.96, -0.04], lean: 8, head: -3, fr: [x + 0.08, SA, 0], fl: [x - 0.08, SA, 0], hr: [x + 0.22, 1.08, 0.22], hl: [x - 0.22, 1.08, 0.22] });
    const SHA = K({ p: [0, 1.12, -0.02], lean: 4, head: 0, fr: [0.08, 0.26, 0.02], fl: [-0.08, 0.26, 0.02], kr: [0.08, 0.64, 0.25], kl: [-0.08, 0.64, 0.25], hr: [0.22, 1.12, 0.22], hl: [-0.22, 1.12, 0.22] });
    /* Bjørnegang: hænder og fødder i gulvet, hoften højt, knæene let bøjede; modsat hånd og fod flyttes samtidig */
    const BGp = [0, 0.58, -0.28], BGL = leanTo(BGp, 0.53, 40, 150), BGs = shOf(BGp, BGL);
    const BG = (sd, ph) => { const st = 0.12, hz = (q) => BGs[2] + 0.04 + q, fz = (q) => -0.58 + q, lift = ph === 1 ? 0.07 : 0;
      const a = ph === 0 ? st * sd : ph === 2 ? -st * sd : 0; /* a > 0: højre hånd og venstre fod foran */
      return K({ p: [0, BGp[1] + (ph === 1 ? 0.015 : 0), BGp[2] + (ph === 1 ? 0.03 : 0)], lean: BGL, head: 18, hr: [0.18, ph === 1 && sd > 0 ? lift : 0, hz(a)], hl: [-0.18, ph === 1 && sd < 0 ? lift : 0, hz(-a)],
        fr: [0.14, 0.09 + (ph === 1 && sd < 0 ? lift : 0), fz(-a)], fl: [-0.14, 0.09 + (ph === 1 && sd > 0 ? lift : 0), fz(a)], kr: [0.15, 0.30, fz(-a) + 0.36], kl: [-0.15, 0.30, fz(a) + 0.36] }); };
    /* Butterfly sit-ups: fodsålerne samlet, knæene ud; rul op og ræk mod fødderne */
    const BF = { fr: [0.05, 0.07, 0.50], fl: [-0.05, 0.07, 0.50], kr: [0.42, 0.16, 0.30], kl: [-0.42, 0.16, 0.30] };
    const BF0 = LY({ ...BF, hr: [0.18, 0.03, -0.98], hl: [-0.18, 0.03, -0.98] }), BF1 = LY({ ...BF, lean: -22, head: -12, hr: [0.10, 0.18, 0.50], hl: [-0.10, 0.18, 0.50] });
    /* Benkredse: strakte ben samlet over gulvet, fødderne tegner en cirkel */
    const LC = (a) => { const c = leg(0, H0, 32), x = 0.22 * Math.cos(a * RD), y = 0.16 * Math.sin(a * RD); return LY({ lean: -86, head: 6, fr: [x + 0.06, c[1] + y, c[2]], fl: [x - 0.06, c[1] + y, c[2]], hr: [0.24, 0, 0.0], hl: [-0.24, 0, 0.0] }); };
    /* Mavebøjninger med ben i 90 grader: lårene lodrette, anklerne krydset */
    const L90 = { fr: [0.03, 0.60, 0.50], fl: [-0.03, 0.63, 0.48], kr: [0.1, 0.60, 0.07], kl: [-0.1, 0.60, 0.07] };
    const C90a = LY({ ...L90, ...behind(-86) }), C90b = LY({ lean: -55, head: 14, ...L90, ...behind(-55) });
    /* Liggende bøjet benløft: fast knævinkel, fra lige over gulvet til fødderne over hoften */
    const BB0 = LY({ fr: [0.1, 0.10, 0.88], fl: [-0.1, 0.10, 0.88], kr: [0.1, 0.30, 0.50], kl: [-0.1, 0.30, 0.50] }), BB1 = LY({ fr: [0.1, 0.92, 0.10], fl: [-0.1, 0.92, 0.10], kr: [0.1, 0.56, -0.08], kl: [-0.1, 0.56, -0.08] });
    /* Heels to heaven: benene lodret, hoften løftes, så hælene skubbes mod loftet */
    const HH0 = LY({ ...LEGS(88), hr: [0.22, 0, 0.05], hl: [-0.22, 0, 0.05] }), HHp = [0, 0.24, -0.06], HH1 = LY({ p: HHp, lean: -104, fr: [0.1, 1.10, -0.02], fl: [-0.1, 1.10, -0.02], hr: [0.22, 0, 0.05], hl: [-0.22, 0, 0.05] });
    /* Frøløft: bøjede ben op, pres strakt op, sænk strakt, bøj nederst */
    const FRa = LY({ fr: [0.1, 0.12, 0.72], fl: [-0.1, 0.12, 0.72], kr: [0.1, 0.42, 0.40], kl: [-0.1, 0.42, 0.40] }), FRb = LY({ fr: AN(1), fl: AN(-1), kr: KN(1), kl: KN(-1) }), FRc = LY({ ...LEGS(86) }), FRd = LY({ ...LEGS(7) });
    /* Dyb squat-hvil: flade fødder, albuerne mod knæene indefra, hænderne samlet */
    const DS = (dy) => K({ p: [0, 0.31 + dy, -0.16], lean: 30, head: -8, fr: [0.21, SA, 0.02], fl: [-0.21, SA, 0.02], kr: [0.27, 0.50, 0.30], kl: [-0.27, 0.50, 0.30], hr: [0.03, 0.68, 0.27], hl: [-0.03, 0.68, 0.27], er: [0.19, 0.50, 0.28], el: [-0.19, 0.50, 0.28] });
    /* Pistol: stå på venstre ben, højre strakt frem; helt ned med flad fod og op */
    const PS0 = K({ p: [-0.04, 1.03, 0], lean: 0, head: 0, fr: [0.11, 0.30, 0.38], fl: [-0.11, SA, 0], hr: [0.2, 1.10, 0.45], hl: [-0.2, 1.10, 0.45] });
    const PS1 = K({ p: [-0.06, 0.42, -0.26], lean: 40, head: -14, fr: [0.11, 0.40, 0.76], fl: [-0.11, SA, 0], kl: [-0.12, 0.52, 0.30], hr: [0.2, 0.95, 0.62], hl: [-0.2, 0.95, 0.62] });
    /* L-hold: hænderne i gulvet ved hoften, kroppen presset op, strakte ben vandret frem */
    const LH = (dy) => K({ p: [0, 0.21 + dy, 0], lean: 4, head: -6, fr: [0.08, 0.24 + dy, 0.93], fl: [-0.08, 0.24 + dy, 0.93], hr: [0.22, 0, 0.02], hl: [-0.22, 0, 0.02] });

    /* ===== Sæk, skammel og mere (13. dec., portion 4) ===== */
    /* flyt en hel stilling (efter K) frem/til siden */
    const mv = (q, dx, dz, dy = 0) => { const r = { ...q }; for (const f of ['p', 'fr', 'fl', 'hr', 'hl', 'kr', 'kl', 'er', 'el']) if (q[f]) r[f] = [q[f][0] + dx * k, q[f][1] + dy * k, q[f][2] + dz * k]; return r; };
    /* Spurt på sæk: tæt på sækken, korte lige slag skiftevis i højt tempo */
    const SPJ = G({ hl: [-0.05, 1.40, 0.70], tyaw: -8, el: [-0.18, 1.30, 0.40] }), SPC = G({ hr: [0.0, 1.40, 0.70], tyaw: 22, er: [0.17, 1.30, 0.38] });
    /* Kombinationer på sæk: jab-cross, skridt ind, hook-uppercut, ud igen */
    const IN = 0.24;
    /* Skyggeboksning: let fjedrende i garden, slag i luften og små skridt */
    const bob = (q, dy) => mv(q, 0, 0, dy);
    /* Step-up på skammel: højre fod op, ret dig ud på toppen, ned med venstre først; skift ben */
    const STH = 0.40, STZ = 0.46, stTop = STH + SA;
    const SU0 = STD({ hr: [0.2, 0.9, 0.05], hl: [-0.2, 0.9, 0.05] });
    const SU1 = (sd) => { const up = [0.11 * sd, stTop, STZ - 0.02], dn = [-0.11 * sd, SA, -0.02], ku = [0.11 * sd, 0.88, STZ + 0.02];
      return K({ p: [0, 1.0, 0.10], lean: 10, head: -4, fr: sd > 0 ? up : dn, fl: sd > 0 ? dn : up, kr: sd > 0 ? ku : undefined, kl: sd > 0 ? undefined : ku, hr: [0.2, 0.9, sd > 0 ? -0.05 : 0.2], hl: [-0.2, 0.9, sd > 0 ? 0.2 : -0.05] }); };
    const SU2 = K({ p: [0, 1.035 + STH, STZ - 0.04], lean: 0, head: 0, fr: [0.11, stTop, STZ - 0.02], fl: [-0.11, stTop, STZ - 0.06], hr: [0.2, 0.9 + STH, STZ], hl: [-0.2, 0.9 + STH, STZ] });
    /* Dips på skammel: hænderne på kanten bag dig, knæene bøjede, numsen ned og op */
    const DPZ = -0.32, DPe = DPZ + 0.175 - 0.03, DPh = STH + 0.02;
    const DP = (dn) => K({ p: [0, dn ? 0.36 : 0.56, DPe + 0.17], lean: dn ? 8 : 3, head: 0, fr: [0.13, SA, 0.62], fl: [-0.13, SA, 0.62], kr: [0.13, 0.52, 0.58], kl: [-0.13, 0.52, 0.58],
      hr: [0.19, DPh, DPe], hl: [-0.19, DPh, DPe], er: dn ? [0.17, 0.62, DPe - 0.26] : [0.19, 0.70, DPe - 0.10], el: dn ? [-0.17, 0.62, DPe - 0.26] : [-0.19, 0.70, DPe - 0.10] });
    /* Goblet squat: håndvægten lodret ind til brystet, albuerne ned mellem knæene */
    const gob = (p, L, hd) => { const c = on(p, L, 0.26, 0.20); return K({ p, lean: L, head: hd, fr: [0.18, SA, 0], fl: [-0.18, SA, 0], hr: [0.055, c[1], c[2]], hl: [-0.055, c[1], c[2]], er: [0.14, c[1] - 0.22, c[2] - 0.02], el: [-0.14, c[1] - 0.22, c[2] - 0.02] }); };
    const GB0 = gob([0, D.hipY, -0.01], 3, 0), GB1 = gob([0, 0.52, -0.26], 30, -18);
    /* Planke-roning: høj planke på håndvægtene, bred fodstilling; ro skiftevis én op til ribbenene */
    const RRy = 0.10, RRX = 0.19, RRF = 0.20, thR = plankAt(reach(RRX) + RRy, ANK), ankR = -ext(thR);
    const RR = (sd) => { const b = body(thR, ankR, ANK), hand = (x) => [x, RRy, 0], up = (x) => [x, 0.42, -0.16], ue = (x) => [x * 1.15, 0.66, -0.30];
      return K({ ...b, head: 6, sway: -3 * sd, fr: [RRF, ANK, ankR], fl: [-RRF, ANK, ankR], hr: sd > 0 ? up(RRX) : hand(RRX), hl: sd < 0 ? up(-RRX) : hand(-RRX), er: sd > 0 ? ue(RRX) : undefined, el: sd < 0 ? ue(-RRX) : undefined }); };
    const RR0 = K({ ...body(thR, ankR, ANK), head: 6, fr: [RRF, ANK, ankR], fl: [-RRF, ANK, ankR], hr: [RRX, RRy, 0], hl: [-RRX, RRy, 0] });

    return {
      'lige slag på sæk': { s: [[GD, 0.12], [JAB, 0.14], [GD, 0.28], [CRS, 0.16], [GD, 0.3]], cam: camBox, gloves: true, flat: true, scene: [{ t: 'bag', z: 0.84 }] },
      'hooks på sæk': { s: [[GD, 0.14], [LHK, 0.16], [GD, 0.3], [RHK, 0.18], [GD, 0.3]], cam: camBox, gloves: true, flat: true, scene: [{ t: 'bag', z: 0.63 }] },
      'spurt på sæk': { s: [[SPJ, 0.11], [SPC, 0.11]], cam: camBox, gloves: true, flat: true, scene: [{ t: 'bag', z: 0.86 }] },
      'kombinationer på sæk': { s: [[GD, 0.25], [JAB, 0.14], [GD, 0.14], [CRS, 0.16], [mv(GD, 0, IN), 0.3], [mv(LHK, 0, IN), 0.16], [mv(GD, 0, IN), 0.14], [mv(RUP, 0, IN), 0.18], [mv(GD, 0, IN), 0.3]], cam: { p: [3.0, 1.45, 2.6], t: [0, 1.0, 0.45] }, gloves: true, flat: true, scene: [{ t: 'bag', z: 0.86 }] },
      'skyggeboksning': { s: [[GD, 0.2], [bob(GD, -0.03), 0.2], [JAB, 0.13], [GD, 0.13], [CRS, 0.15], [bob(GD, -0.03), 0.25], [mv(GD, 0.12, 0.08), 0.2], [mv(LHK, 0.12, 0.08), 0.15], [mv(GD, 0.12, 0.08), 0.15], [mv(RUP, 0.12, 0.08), 0.17], [mv(GD, 0.06, 0.04), 0.3], [bob(GD, -0.03), 0.2]], cam: camBox, gloves: true, flat: true },
      'step-up på skammel': { s: [[SU0, 0.35], [SU1(1), 0.45], [SU2, 0.55], [SU1(1), 0.45], [SU0, 0.5], [SU1(-1), 0.45], [SU2, 0.55], [SU1(-1), 0.45], [SU0, 0.15]], cam: { p: [-3.2, 1.6, 2.4], t: [0, 0.95, 0.2] }, flat: true, armPole: back, legPole: [0.2, 0, 1], scene: [{ t: 'stool', z: STZ, h: STH, w: 0.5, d: 0.4 }], mat: 99 },
      'dips på skammel': { s: [[DP(0), 0.5], [DP(1), 0.9], [DP(1), 0.2], [DP(0), 0.6]], fing: 1, cam: { p: [-2.6, 1.2, 1.9], t: [0, 0.55, 0.0] }, flat: true, handOn: STH, legPole: [0, 0, 1], scene: [{ t: 'stool', z: DPZ, h: STH }], mat: 99 },
      'goblet squat': { s: [[GB0, 0.4], [GB0, 0.6], [GB1, 0.9], [GB1, 0.3], [GB0, 0.8]], cam: { p: [-2.4, 1.35, 3.1], t: [0, 0.85, 0] }, legPole: [0.3, 0, 1], flat: true, db: 'r', goblet: true },
      'planke-roning (renegade row)': { s: [[RR0, 0.4], [RR(1), 0.35], [RR(1), 0.25], [RR0, 0.45], [RR(-1), 0.35], [RR(-1), 0.25]], cam: { p: [-2.3, 1.3, 2.2], t: [0, 0.3, -0.5] }, db: 'b', armPole: tuck },
      'sideplanke': { s: [[SPL(0), 1.3], [SPL(0.008), 1.3]], cam: { p: [1.0, 1.5, 2.8], t: [-0.2, 0.3, 0] }, mat: 0, matX: -0.2, matRot: true },
      'superman-hold': { s: [[SMH, 1.4], [K({ ...SMH, p: [PH[0], PH[1] + 0.004, PH[2]] }), 1.4]].map(([q, d]) => [q, d]), cam: { p: [-3.3, 1.5, 1.3], t: [0, 0.2, 0.15] }, mat: 0.0 },
      'barnets stilling': { s: [[CP(0), 1.6], [CP(0.012), 1.6]], cam: { p: [-2.4, 1.2, 1.6], t: [0, 0.2, 0.3] }, legPole: [0, 0, 1], mat: 0.2 },
      'militærpres med kropsvægt (pike push-up)': { s: [[PK0, 0.35], [PK0, 0.7], [PK1, 0.15], [PK1, 0.7]], cam: { p: [-2.7, 1.3, 1.6], t: [0, 0.45, -0.3] }, armPole: [0.6, 0, -1], legPole: [0, 0, 1], mat: -0.3 },
      'eksplosive armbøjninger': { s: [[PTOP, 0.3], [PBOT, 0.55], [PBOT, 0.08], [PAIR, 0.18], [PLAND, 0.2], [PTOP, 0.2]], cam: camSide, armPole: tuck },
      'armcirkler': { s: [[AC(0), 0.12], [AC(90), 0.12], [AC(180), 0.12], [AC(270), 0.12]], cam: camF, flat: true, armPole: [0, 0.2, -1] },
      'sidehop': { s: [[SHL(-0.22), 0.14], [SHA, 0.16], [SHL(0.22), 0.14], [SHA, 0.16]], fist: 0.85, cam: camF, flat: true, armPole: back },
      'bjørnegang': { s: [[BG(1, 0), 0.25], [BG(-1, 1), 0.2], [BG(-1, 0), 0.25], [BG(1, 1), 0.2]].map(([q, d], i) => [i % 2 ? q : (i === 0 ? BG(1, 2) : BG(-1, 2)), d]), cam: { p: [-2.8, 1.4, 1.9], t: [0, 0.4, -0.2] }, armPole: [0.3, 0, -1], legPole: [0, 0, 1], mat: -0.2 },
      'butterfly sit-ups': { s: [[BF0, 0.7], [BF1, 0.4], [BF1, 0.8]], cam: camLie, armPole: [0.3, -1, 0], mat: 0, flat: true },
      'benkredse liggende': { s: [[LC(0), 0.3], [LC(90), 0.3], [LC(180), 0.3], [LC(270), 0.3]], cam: { p: [-1.4, 1.6, 2.6], t: [0, 0.3, 0.1] }, mat: 0.1 },
      'mavebøjninger med ben i 90 grader': { s: [[C90a, 0.6], [C90b, 0.25], [C90b, 0.6]], cam: camLie, legPole: up, armPole: [1, 0.2, 0], mat: 0.05 },
      'liggende bøjet benløft': { s: [[BB0, 0.8], [BB1, 0.35], [BB1, 1.2]], cam: camLie, legPole: up, mat: 0.15 },
      'hoftepres med ben lodret (heels to heaven)': { s: [[HH0, 0.6], [HH1, 0.3], [HH1, 0.9]], cam: camLie, mat: 0.05 },
      'frøløft liggende': { s: [[FRa, 0.6], [FRb, 0.5], [FRc, 0.4], [FRc, 1.6], [FRd, 0.4]], cam: camLie, legPole: up, mat: 0.15 },
      'dyb squat-hvil': { s: [[DS(0), 1.6], [DS(0.012), 1.6]], cam: { p: [-1.8, 1.3, 3.0], t: [0, 0.6, 0] }, flat: true },
      'etbens squat (pistol)': { s: [[PS0, 0.4], [PS1, 1.0], [PS1, 0.5], [PS0, 0.9]], cam: { p: [-3.0, 1.3, 2.4], t: [0, 0.8, 0.2] }, legPole: [0.2, 0, 1], flat: true, armPole: back },
      'l-hold': { s: [[LH(0), 1.2], [LH(0.008), 1.2]], cam: { p: [-2.7, 1.1, 1.9], t: [0, 0.35, 0.3] }, armPole: [0, 0, -1], mat: 0.2 },
      'bicepscurl med håndvægte': { s: [[CU0, 0.5], [CU1, 0.25], [CU1, 0.9], [CU0, 0.25]], cam: camDb, db: 'b', flat: true, twist: 90 },
      'hammercurl': { s: [[CU0, 0.5], [CU1, 0.25], [CU1, 0.9], [CU0, 0.25]], cam: camDb, db: 'b', flat: true },
      'skulderpres med håndvægte': { s: [[SP0, 0.5], [SP1, 0.3], [SP1, 1.0], [SP0, 0.3]], cam: camDb, db: 'b', flat: true },
      'sideløft med håndvægte': { s: [[LR0, 0.6], [LR1, 0.3], [LR1, 1.2], [LR0, 0.3]], cam: camDb, db: 'b', flat: true, armPole: [0, 0.3, -1] },
      'thrusters': { s: [[TH0, 0.4], [TH1, 0.3], [TH1, 0.6], [TH2, 0.5]], cam: { p: [-2.6, 1.35, 3.2], t: [0, 1.0, -0.1] }, db: 'b', flat: true, legPole: [0.25, 0, 1] },
      'foroverbøjet roning med håndvægte': { s: [[RW(0), 0.7], [RW(1), 0.3], [RW(1), 0.9], [RW(0), 0.3]], cam: { p: [-2.8, 1.25, 1.6], t: [0, 0.8, 0] }, db: 'b', flat: true, legPole: [0.2, 0, 1], armPole: [0.2, 0, -1] },
      'dødløft med håndvægte': { s: [[DL0, 0.5], [DL1, 0.4], [DL1, 1.1], [DL0, 0.4]], cam: { p: [-3.3, 1.35, 2.1], t: [0, 0.9, 0] }, db: 'b', flat: true, legPole: [0.2, 0, 1], armPole: back },
      'udfald med håndvægte': { s: [[LSD, 0.45], [lunD(1), 0.25], [lunD(1), 0.55], [LSD, 0.45], [lunD(-1), 0.25], [lunD(-1), 0.55]], cam: { p: [-3.2, 1.3, 2.2], t: [0, 0.75, 0.4] }, db: 'b', flat: true, armPole: back },
      'gulvpres med håndvægte': { s: [[GP1, 0.7], [GP0, 0.3], [GP0, 0.9], [GP1, 0.3]], cam: camLie, db: 'b', legPole: up, mat: 0.05, flat: true },
      'etarms sving med håndvægt': { s: [[SW0, 0.25], [SWm, 0.25], [SW1, 0.45], [SWm, 0.25]], cam: { p: [-2.9, 1.3, 2.0], t: [0, 0.9, 0.1] }, db: 'r', flat: true, legPole: [0.3, 0, 1], armPole: back },
      'mavebøjninger': { s: [[CR0, 0.7], [CR1, 0.3], [CR1, 0.7]], cam: camLie, legPole: up, armPole: [1, 0.1, 0], mat: 0.05, flat: true },
      'hofteløft (glute bridge)': { s: [[BR0, 0.7], [BR1, 0.5], [BR1, 0.7]], cam: camLie, legPole: up, mat: 0.05, flat: true },
      'benløft': { s: [[BL0, 0.9], [BL1, 0.3], [BL1, 1.3]], cam: camLie, mat: 0.15 },
      'sakse': { s: [[SA1, 0.22], [SA2, 0.22]], cam: camLie, mat: 0.15 },
      'ben 10 cm over gulvet': { s: [[B10, 1.2], [B10b, 1.2]], cam: camLie, mat: 0.15 },
      'cykelcrunch (bicycles)': { s: [[bike(1), 0.45], [bike(-1), 0.45]], cam: camLie, legPole: up, armPole: [1, 0.2, 0], mat: 0.1 },
      'russian twists': { s: [[RT(42), 0.5], [RT(42), 0.15], [RT(-42), 0.5], [RT(-42), 0.15]], fist: 0.7, cam: { p: [0.5, 2.1, 2.6], t: [0, 0.3, 0.1] }, legPole: up, armPole: [0.3, -1, 0], mat: 0.1 },
      'v-hold': { s: [[VH, 1.1], [VH2, 1.1]], cam: camLie, armPole: [0.3, -1, 0], mat: 0.1 },
      'v-ups': { s: [[VU0, 0.5], [VU1, 0.15], [VU1, 0.6]], cam: camLie, armPole: [0.3, -1, 0], mat: 0.05 },
      'hollow hold': { s: [[HH, 1.2], [HH2, 1.2]], cam: camLie, mat: 0.05 },
      'hollow rocks': { s: [[HR1, 0.4], [HR2, 0.4]], cam: camLie, mat: 0.05 },
      'dead bug': { s: [[DB0, 0.55], [DBR, 0.3], [DBR, 0.55], [DB0, 0.55], [DBL, 0.3], [DBL, 0.55]], cam: camLie, legPole: up, mat: 0.05 },
      'hæl-taps': { s: [[HT(1), 0.45], [HT(-1), 0.45]], cam: { p: [-1.4, 1.6, 2.4], t: [0, 0.25, 0] }, legPole: up, mat: 0.05, flat: true },
      'omvendt crunch': { s: [[OC0, 0.6], [OC1, 0.2], [OC1, 0.8]], cam: camLie, legPole: up, mat: 0.05 },
      'toe touch': { s: [[TT0, 0.6], [TT1, 0.2], [TT1, 0.6]], cam: camLie, armPole: [0.3, -1, 0], mat: 0.05 },
      'liggende knæløft': { s: [[LK0, 0.8], [LK1, 0.4], [LK1, 1.1]], cam: camLie, legPole: up, mat: 0.1 },
      'vinduesviskere': { s: [[VW(0), 0.7], [VW(58), 0.3], [VW(58), 0.7], [VW(0), 0.7], [VW(-58), 0.3], [VW(-58), 0.7]], cam: { p: [-0.6, 2.4, 2.6], t: [0, 0.3, -0.1] }, mat: 0.05 },
      'supermans': { s: [[SM0, 0.6], [SM1, 1.2], [SM1, 0.6]], cam: { p: [-3.3, 1.5, 1.3], t: [0, 0.2, 0.15] }, mat: 0.0 },
      'in-outs (siddende knæ-tuck)': { s: [[IO0, 0.5], [IO1, 0.5]], fing: 1, cam: camLie, legPole: up, armPole: [0, 0, -1], mat: 0.15 },
      'smal armbøjning': { s: [[NTOP, 0.35], [NTOP, 1.1], [NBOT, 0.12], [NBOT, 0.75]], cam: camSide, armPole: [0.12, 0.25, -1] },
      'planke med skulderklap': { s: [[TAPB, 0.2], [tap(1), 0.3], [TAPB, 0.25], [tap(-1), 0.3]], cam: { p: [-2.2, 1.3, 2.3], t: [0, 0.3, -0.5] }, armPole: tuck },
      'plank jacks': { s: [[PJ(FX, 0), 0.14], [PJ(0.2, 0.05), 0.14], [PJ(0.33, 0), 0.14], [PJ(0.2, 0.05), 0.14]], cam: { p: [-2.2, 1.3, 2.3], t: [0, 0.3, -0.5] }, armPole: tuck },
      'halv burpee': { s: [[stand, 0.3], [crouch, 0.25], [crouch, 0.15], [air1, 0.15], [PTOP, 0.2], [PTOP, 0.3], [air1, 0.15], [crouch, 0.3]], cam: { p: [-4.4, 1.7, 3.4], t: [0, 1.0, -0.6] }, armPole: tuck, legPole: [0, -0.3, 1], flat: true },
      'spraldemænd': { s: [[J0, 0.12], [J1, 0.14], [J2, 0.16], [J1, 0.14]], cam: camF, flat: true, armPole: back },
      'høje knæ': { s: [[run(1, HKo), 0.17], [run(-1, HKo), 0.17]], fist: 0.85, cam: cam34, armPole: back },
      'spurt på stedet': { s: [[run(1, SPo), 0.12], [run(-1, SPo), 0.12]], fist: 0.85, cam: cam34, armPole: back },
      'jog': { s: [[run(1, JGo), 0.24], [run(-1, JGo), 0.24]], fist: 0.85, cam: cam34, armPole: back },
      'stående knæløft (march)': { s: [[run(1, MAo), 0.5], [MST, 0.35], [run(-1, MAo), 0.5], [MST, 0.35]], fist: 0.85, cam: cam34, flat: true, armPole: back },
      'squathop': { s: [[SH0, 0.4], [SH1, 0.1], [SH1, 0.22], [SH2, 0.25], [SH3, 0.3]], fist: 0.85, cam: { p: [-2.8, 1.4, 3.0], t: [0, 0.95, -0.1] }, legPole: [0.25, 0, 1], flat: true, armPole: back },
      'tuck jump': { s: [[TJ0, 0.28], [TJ1, 0.12], [TJ2, 0.18], [TJ1, 0.16], [TJ0, 0.2]], fist: 0.85, cam: { p: [-2.8, 1.4, 3.0], t: [0, 0.95, -0.1] }, flat: true, armPole: back },
      'udfald frem (lunges)': { s: [[LS, 0.45], [lun(1), 0.25], [lun(1), 0.55], [LS, 0.45], [lun(-1), 0.25], [lun(-1), 0.55]], cam: { p: [-3.2, 1.3, 2.2], t: [0, 0.75, 0.4] }, flat: true, armPole: back },
      'springudfald': { s: [[sl(1), 0.2], [sla(1), 0.22], [sl(-1), 0.2], [sla(-1), 0.22]], fist: 0.85, cam: { p: [-3.0, 1.3, 2.0], t: [0, 0.8, 0] }, flat: true, armPole: back },
      'sidesquat': { s: [[SSM, 0.5], [ssq(1), 0.45], [ssq(1), 0.5], [SSM, 0.5], [ssq(-1), 0.45], [ssq(-1), 0.5]], cam: camF, legPole: [0.3, 0, 1], flat: true, armPole: back },
      'sideudfald': { s: [[SUM, 0.45], [sud(1), 0.35], [sud(1), 0.5], [SUM, 0.45], [sud(-1), 0.35], [sud(-1), 0.5]], cam: camF, legPole: [0.3, 0, 1], flat: true, armPole: back },
      'halv squat': { s: [[STOP, 0.4], [STOP, 0.6], [HB, 0.2], [HB, 0.7]], cam: { p: [-2.7, 1.3, 3.2], t: [0, 0.85, -0.1] }, legPole: [0.25, 0, 1], flat: true, armPole: back },
      'fuld squat': { s: [[STOP, 0.4], [STOP, 0.8], [FB, 0.5], [FB, 1.0]], cam: { p: [-2.7, 1.3, 3.2], t: [0, 0.8, -0.1] }, legPole: [0.25, 0, 1], flat: true, armPole: back },
      'skaters': { s: [[sk(1), 0.3], [SKA, 0.18], [sk(-1), 0.3], [SKA, 0.18]], fist: 0.85, cam: camF, armPole: back },
      'lige slag': { s: [[GD, 0.12], [JAB, 0.14], [GD, 0.28], [CRS, 0.16], [GD, 0.3]], cam: camBox, gloves: true, flat: true },
      'hooks': { s: [[GD, 0.14], [LHK, 0.16], [GD, 0.3], [RHK, 0.18], [GD, 0.3]], cam: camBox, gloves: true, flat: true },
      'uppercuts': { s: [[GD, 0.12], [UPd, 0.12], [LUP, 0.16], [GD, 0.3], [UPr, 0.12], [RUP, 0.18], [GD, 0.3]], cam: camBox, gloves: true, flat: true },
      'dybe slag': { s: [[DGD, 0.12], [DJ, 0.14], [DGD, 0.28], [DC, 0.16], [DGD, 0.3]], cam: camBox, gloves: true, flat: true },
      'armbøjninger': { s: [[PTOP, 0.35], [PTOP, 1.1], [PBOT, 0.12], [PBOT, 0.75]], cam: camSide, armPole: tuck },
      'planke': { s: [[pl(0), 1.6], [pl(0.006), 1.6]], cam: { p: [-2.5, 0.9, 1.7], t: [0, 0.25, -0.5] }, armPole: [0, -1, 0] },
      'squats': { s: [[STOP, 0.4], [STOP, 0.6], [SMID, 0.6], [SBOT, 0.2], [SBOT, 0.9]], cam: { p: [-2.7, 1.3, 3.2], t: [0, 0.85, -0.1] }, legPole: [0.25, 0, 1], flat: true },
      'mountain climbers': { s: [[MA, 0.12], [M1, 0.09], [MB, 0.12], [M2, 0.09]], cam: camSide, legPole: [0, 0.25, 1], armPole: tuck },
      'burpees': { s: [[stand, 0.3], [crouch, 0.25], [crouch, 0.15], [air1, 0.15], [PTOP, 0.2], [PTOP, 0.45], [PBOT, 0.1], [PBOT, 0.35], [PTOP, 0.15], [air1, 0.15], [crouch, 0.3], [jump, 0.3], [land, 0.3]], cam: { p: [-4.4, 1.7, 3.4], t: [0, 1.0, -0.6] }, armPole: tuck, legPole: [0, -0.3, 1], flat: true },
    };
  }
  const NAMES = ['lige slag på sæk', 'hooks på sæk', 'spurt på sæk', 'kombinationer på sæk', 'skyggeboksning', 'step-up på skammel', 'dips på skammel', 'goblet squat', 'planke-roning (renegade row)', 'sideplanke', 'superman-hold', 'barnets stilling', 'militærpres med kropsvægt (pike push-up)', 'eksplosive armbøjninger', 'armcirkler', 'sidehop', 'bjørnegang', 'butterfly sit-ups', 'benkredse liggende', 'mavebøjninger med ben i 90 grader', 'liggende bøjet benløft', 'hoftepres med ben lodret (heels to heaven)', 'frøløft liggende', 'dyb squat-hvil', 'etbens squat (pistol)', 'l-hold', 'bicepscurl med håndvægte', 'hammercurl', 'skulderpres med håndvægte', 'sideløft med håndvægte', 'thrusters', 'foroverbøjet roning med håndvægte', 'dødløft med håndvægte', 'udfald med håndvægte', 'gulvpres med håndvægte', 'etarms sving med håndvægt', 'mavebøjninger', 'hofteløft (glute bridge)', 'benløft', 'sakse', 'ben 10 cm over gulvet', 'cykelcrunch (bicycles)', 'russian twists', 'v-hold', 'v-ups', 'hollow hold', 'hollow rocks', 'dead bug', 'hæl-taps', 'omvendt crunch', 'toe touch', 'liggende knæløft', 'vinduesviskere', 'supermans', 'in-outs (siddende knæ-tuck)', 'smal armbøjning', 'planke med skulderklap', 'plank jacks', 'halv burpee', 'armbøjninger', 'squats', 'planke', 'mountain climbers', 'burpees', 'spraldemænd', 'høje knæ', 'spurt på stedet', 'jog', 'stående knæløft (march)', 'squathop', 'tuck jump', 'udfald frem (lunges)', 'springudfald', 'sidesquat', 'sideudfald', 'halv squat', 'fuld squat', 'skaters', 'lige slag', 'hooks', 'uppercuts', 'dybe slag'];

  /* ---------- three.js og modellen ---------- */
  async function load() {
    if (R) return R; if (busy) return busy;
    busy = (async () => {
      const THREE = await import('three'); T = THREE;
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');
      THREE.ColorManagement.legacyMode = false;
      const cv = document.getElementById('hq-cv');
      const renderer = new THREE.WebGLRenderer({ antialias: true, canvas: cv });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
      const ctl = new OrbitControls(cam, cv); ctl.enableDamping = true; ctl.minDistance = 1.2; ctl.maxDistance = 7; ctl.maxPolarAngle = 1.52;
      scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x0d0d0d, 0.5));
      const key = new THREE.DirectionalLight(0xffffff, 2.3); key.position.set(-1.6, 3.2, 2.2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
      Object.assign(key.shadow.camera, { left: -1.8, right: 1.8, top: 1.8, bottom: -1.8, near: 0.5, far: 9 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; scene.add(key); scene.add(key.target);
      const rim = new THREE.DirectionalLight(0x37e6ff, 1.0); rim.position.set(2.0, 2.6, -2.5); scene.add(rim);
      const rim2 = new THREE.DirectionalLight(0xc8ff00, 0.7); rim2.position.set(-2.5, 2.2, -2.0); scene.add(rim2);
      const floor = new THREE.Mesh(new THREE.CircleGeometry(5, 64), new THREE.MeshStandardMaterial({ color: 0x060607, roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
      const sh = new THREE.Shape(), w = 0.62, l = 2.0, r = 0.05; sh.moveTo(-w / 2 + r, -l / 2); sh.lineTo(w / 2 - r, -l / 2); sh.quadraticCurveTo(w / 2, -l / 2, w / 2, -l / 2 + r); sh.lineTo(w / 2, l / 2 - r); sh.quadraticCurveTo(w / 2, l / 2, w / 2 - r, l / 2); sh.lineTo(-w / 2 + r, l / 2); sh.quadraticCurveTo(-w / 2, l / 2, -w / 2, l / 2 - r); sh.lineTo(-w / 2, -l / 2 + r); sh.quadraticCurveTo(-w / 2, -l / 2, -w / 2 + r, -l / 2);
      const mat = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.003, bevelSegments: 2 }), new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.9 }));
      mat.rotation.x = -Math.PI / 2; mat.position.z = -0.45; mat.receiveShadow = true; scene.add(mat);
      { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#0d0d0d'; g.fillRect(0, 0, 512, 512);
        let q = g.createRadialGradient(170, 300, 10, 170, 300, 330); q.addColorStop(0, 'rgba(200,255,0,.10)'); q.addColorStop(1, 'rgba(200,255,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 512, 512);
        q = g.createRadialGradient(380, 180, 10, 380, 180, 300); q.addColorStop(0, 'rgba(55,230,255,.10)'); q.addColorStop(1, 'rgba(55,230,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 512, 512);
        const tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding; scene.background = tx; }
      scene.fog = new THREE.Fog(0x0d0d0d, 5, 10);
      const bin = atob(XBOT_B64), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      const gltf = await new Promise((ok, bad) => new GLTFLoader().parse(buf.buffer, '', ok, bad));
      const man = gltf.scene; scene.add(man);
      man.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
        o.material = /Joints/.test(o.name) ? new THREE.MeshStandardMaterial({ color: 0xc8ff00, roughness: 0.35, emissive: 0x2a3500 }) : new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.42, metalness: 0.15 }); } });
      const Bn = {}; man.traverse(o => { if (o.isBone) Bn[o.name.replace(/^mixamorig:?/, '')] = o; });
      man.updateMatrixWorld(true);
      const bindPos = {}, bindQ = {}, bindL = {}; for (const n in Bn) { bindPos[n] = Bn[n].getWorldPosition(new THREE.Vector3()); bindQ[n] = Bn[n].getWorldQuaternion(new THREE.Quaternion()); bindL[n] = Bn[n].quaternion.clone(); }
      const dist = (a, b) => bindPos[a].distanceTo(bindPos[b]);
      const D = { thigh: dist('LeftUpLeg', 'LeftLeg'), hipY: bindPos.Hips.y, leg: dist('LeftUpLeg', 'LeftLeg') + dist('LeftLeg', 'LeftFoot'), upper: dist('LeftArm', 'LeftForeArm'), fore: dist('LeftForeArm', 'LeftHand'), arm: dist('LeftArm', 'LeftForeArm') + dist('LeftForeArm', 'LeftHand'),
        ball: dist('LeftFoot', 'LeftToeBase'), hipToArmY: bindPos.LeftArm.y - bindPos.Hips.y, hipToArmZ: bindPos.LeftArm.z - bindPos.Hips.z, hipToLegY: bindPos.Hips.y - bindPos.LeftUpLeg.y, armX: bindPos.LeftArm.x, ankY: bindPos.LeftFoot.y };
      /* boksehandsker til slag-øvelserne: røde, på håndknoglen */
      const gloves = []; for (const S of ['Left', 'Right']) { const h = Bn[S + 'Hand'], c = Bn[S + 'HandMiddle1'], ws = h.getWorldScale(new THREE.Vector3()).x;
        const g = new THREE.Mesh(new THREE.SphereGeometry(0.068, 24, 16), new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.38, metalness: 0.05 })); g.scale.set(1 / ws, 0.82 / ws, 1.2 / ws);
        g.position.copy(c.position).multiplyScalar(0.75); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), c.position.clone().normalize()); g.castShadow = true; g.visible = false; h.add(g); gloves.push(g); }
      /* håndvægte: håndtaget ligger på tværs i den lukkede hånd (i T-stillingen vender håndfladen ned og håndtaget langs z); vises med db: 'r' | 'l' | 'b' */
      const dbs = {}, fist = {}; for (const S of ['Left', 'Right']) { const h = Bn[S + 'Hand'], ws = h.getWorldScale(new THREE.Vector3()).x, qi = bindQ[S + 'Hand'].clone().invert();
        const palm = new THREE.Vector3(0, -1, 0).applyQuaternion(qi), ax = new THREE.Vector3(0, 0, 1).applyQuaternion(qi);
        const grp = new THREE.Group(), iron = new THREE.MeshStandardMaterial({ color: 0x24262b, roughness: 0.35, metalness: 0.7 }), chrome = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.25, metalness: 0.9 });
        grp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.13, 16), chrome));
        for (const y of [-0.085, 0.085]) { const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 6), iron); pl.position.y = y; grp.add(pl); }
        grp.traverse(o => { if (o.isMesh) o.castShadow = true; }); grp.scale.setScalar(1 / ws);
        grp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ax);
        grp.position.copy(Bn[S + 'HandMiddle1'].position).multiplyScalar(HQ_GRIP[0]).add(palm.multiplyScalar(HQ_GRIP[1] / ws));
        grp.visible = false; h.add(grp); dbs[S] = grp; grp.userData.home = [grp.position.clone(), grp.quaternion.clone()];
        /* lukket hånd: fingrene bøjes om håndtaget */
        const sg = S === 'Left' ? 1 : -1; fist[S] = [];
        for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) for (let k = 1; k <= 3; k++) { const n = S + 'Hand' + f + k, b = Bn[n]; if (!b) continue;
          const a = new THREE.Vector3(0, 0, 1).applyQuaternion(bindQ[n].clone().invert()); fist[S].push([b, bindL[n].clone().multiply(new THREE.Quaternion().setFromAxisAngle(a, -sg * HQ_GRIP[2 + Math.min(k, 3) - 1]))]); }
        for (let k = 1; k <= 3; k++) { const n = S + 'HandThumb' + k, b = Bn[n]; if (!b) continue; const a = new THREE.Vector3(1, 0, 0).applyQuaternion(bindQ[n].clone().invert()); fist[S].push([b, bindL[n].clone().multiply(new THREE.Quaternion().setFromAxisAngle(a, sg * HQ_GRIP[5]))]); } }
      /* ting i rummet pr. øvelse (sp.scene): skammel { t: 'stool', x, z, w, h, d } og sandsæk { t: 'bag', x, z } */
      const props = new THREE.Group(); scene.add(props);
      R = { props, gloves, dbs, fist, THREE, renderer, scene, cam, ctl, mat, key, man, Bn, bindPos, bindQ, bindL, D, EX: exercises(D) };
      return R;
    })();
    return busy;
  }

  /* ---------- overførsel af vores led til modellens knogler ---------- */
  function poseAt(t) {
    const THREE = T, { Bn, bindPos, bindQ, bindL, D } = R, V = (o) => new THREE.Vector3(o.x, o.y, o.z), UP = (y) => new THREE.Vector3(0, y, 0);
    const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
    const frameQ = (d, s) => { const x = d.clone().normalize(), y = s.clone().sub(x.clone().multiplyScalar(s.dot(x))).normalize(), z = new THREE.Vector3().crossVectors(x, y); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
    const aimQ = (d0, s0, d1, s1) => frameQ(d1, s1).multiply(frameQ(d0, s0).invert());
    const setWorld = (n, q) => { const b = Bn[n], pq = b.parent.getWorldQuaternion(new THREE.Quaternion()); b.quaternion.copy(pq.invert().multiply(q)); b.updateMatrixWorld(true); };
    const aim = (n, child, d1, s1, s0) => setWorld(n, aimQ(bindPos[child].clone().sub(bindPos[n]), s0, d1, s1).multiply(bindQ[n].clone()));
    const wp = (n) => Bn[n].getWorldPosition(new THREE.Vector3());
    const bendOut = (a, m, e, fb) => { const l = e.clone().sub(a).normalize(), am = m.clone().sub(a), o = am.sub(l.multiplyScalar(am.dot(l))); return o.length() > 0.015 ? o.normalize() : fb.clone().normalize(); };
    const twoBone = (up, mid, end, target, pole) => { const a = wp(up), l1 = a.distanceTo(wp(mid)), l2 = wp(mid).distanceTo(wp(end)); let d = target.clone().sub(a); const Dd = Math.min(Math.max(d.length(), Math.abs(l1 - l2) + 1e-3), l1 + l2 - 1e-4); d.normalize();
      const ca = (l1 * l1 + Dd * Dd - l2 * l2) / (2 * l1 * Dd), sa = Math.sqrt(Math.max(0, 1 - ca * ca)), p = pole.clone().sub(d.clone().multiplyScalar(pole.dot(d))).normalize();
      return { mid: a.clone().add(d.clone().multiplyScalar(ca * l1)).add(p.multiplyScalar(sa * l1)), end: a.clone().add(d.multiplyScalar(Dd)) }; };
    const liftHips = (dy) => { const w = wp('Hips'); w.y += dy; Bn.Hips.position.copy(Bn.Hips.parent.worldToLocal(w)); Bn.Hips.updateMatrixWorld(true); };

    const P0 = AN3.at(B.seq, t, B.lift), J0 = AN3.solve(P0, null, t, []), J = {}, sc = R.D.hipY / 0.86;
    /* hænder og fødder tages fra stillingen selv: den gamle figur har længere overkrop og klipper dem, før de når modellens mål */
    const RAW = { handR: P0.hr, handL: P0.hl, ankR: P0.fr, ankL: P0.fl };
    for (const k in J0) { const v = RAW[k] || J0[k]; if (v && typeof v.x === 'number') J[k] = ['fwd', 'up', 'hfwd', 'right'].includes(k) ? V(v) : V(v).multiplyScalar(sc); }
    Bn.Hips.position.copy(Bn.Hips.parent.worldToLocal(J.pelvis.clone().add(UP(MAT_H)))); Bn.Hips.updateMatrixWorld(true);
    const spineD = J.neck.clone().sub(J.pelvis), Rh = aimQ(Y, X, spineD, J.hipR.clone().sub(J.hipL)), Rs = aimQ(Y, X, spineD, J.shR.clone().sub(J.shL));
    setWorld('Hips', Rh.clone().multiply(bindQ.Hips.clone()));
    [['Spine', 0.33], ['Spine1', 0.66], ['Spine2', 1]].forEach(([n, f]) => setWorld(n, Rh.clone().slerp(Rs, f).multiply(bindQ[n].clone())));
    const nk = J.head.clone().sub(J.neck); aim('Neck', 'Head', nk, J.hfwd, Z); aim('Head', 'HeadTop_End', nk, J.hfwd, Z);
    for (const S of ['Left', 'Right']) {
      const s = S === 'Left' ? 'R' : 'L', sg = S === 'Left' ? 1 : -1;
      /* arm */
      const sh = wp(S + 'Arm'), hs = (B.handOn || 0), onF = J['hand' + s].y < hs + 0.06; /* hånden står på gulvet eller en flade (handOn = fladens højde) */
      let hand = J['hand' + s].clone().add(UP(MAT_H + (onF ? WR : 0)));
      if (onF) { const Rr = D.arm * 0.99, dy = sh.y - hand.y, hv = new THREE.Vector3(hand.x - sh.x, 0, hand.z - sh.z), hl = hv.length(), mx = Math.sqrt(Math.max(0, Rr * Rr - dy * dy)); if (hl > mx) { hand.x = sh.x + hv.x * mx / hl; hand.z = sh.z + hv.z * mx / hl; } }
      let ap = B.armPole ? new THREE.Vector3(B.armPole[0] * sg, B.armPole[1], B.armPole[2]) : null;
      const ap0 = ap || bendOut(J['sh' + s], J['elb' + s], J['hand' + s], J.fwd.clone().negate()).multiplyScalar(0.3);
      const et = kneeAt(t, s, 'e'); if (et) { const w = kneeAt.w; ap = et.sub(sh.clone().add(hand).multiplyScalar(0.5)); if (w < 1) ap = ap.normalize().multiplyScalar(w).add(ap0.clone().normalize().multiplyScalar(1 - w)); }
      const out = ap || ap0;
      const ik = twoBone(S + 'Arm', S + 'ForeArm', S + 'Hand', hand, out), out2 = bendOut(sh, ik.mid, ik.end, out);
      aim(S + 'Arm', S + 'ForeArm', ik.mid.clone().sub(sh), out2.clone().negate(), Z);
      aim(S + 'ForeArm', S + 'Hand', ik.end.clone().sub(ik.mid), out2.clone().negate(), Z);
      if (onF) { /* fingrene fortsætter underarmen (armene langs siden, underarm i gulvet); står underarmen lodret, peger de frem mod hovedet */
        const hd = J.neck.clone().sub(J.pelvis).setY(0); if (hd.length() < 0.1) hd.copy(J.fwd).setY(0); hd.normalize().applyAxisAngle(Y, 0.18 * sg);
        const fa = ik.end.clone().sub(ik.mid).normalize(), fh = fa.clone().setY(0), w = Math.min(1, Math.max(0, (fh.length() - 0.3) / 0.35));
        if (B.fing) hd.copy(J.ankR).add(J.ankL).multiplyScalar(0.5).sub(J.pelvis).setY(0).normalize(); /* hænderne bag kroppen: fingrene frem mod fødderne */
        else if (w > 0) hd.multiplyScalar(1 - w).add(fh.normalize().multiplyScalar(w)).normalize();
        aim(S + 'Hand', S + 'HandMiddle1', hd, UP(-1), UP(-1)); }
      else aim(S + 'Hand', S + 'HandMiddle1', ik.end.clone().sub(ik.mid), out2.clone().negate(), Z);
      if (!onF && B.twist) { const fa = ik.end.clone().sub(ik.mid).normalize(); setWorld(S + 'Hand', new THREE.Quaternion().setFromAxisAngle(fa, B.twist * sg * Math.PI / 180).multiply(Bn[S + 'Hand'].getWorldQuaternion(new THREE.Quaternion()))); }
      /* ben */
      const hip = wp(S + 'UpLeg'), ank = J['ank' + s].clone().add(UP(MAT_H));
      let lp = B.legPole ? new THREE.Vector3(B.legPole[0] * sg, B.legPole[1], B.legPole[2]) : null;
      const lp0 = lp || bendOut(J['hip' + s], J['knee' + s], J['ank' + s], J.fwd);
      const kt = kneeAt(t, s); if (kt) { const w = kneeAt.w, mid = hip.clone().add(ank).multiplyScalar(0.5); lp = kt.sub(mid); if (w < 1) lp = lp.normalize().multiplyScalar(w).add(lp0.clone().normalize().multiplyScalar(1 - w)); }
      const kn = lp || lp0;
      const lk = twoBone(S + 'UpLeg', S + 'Leg', S + 'Foot', ank, kn), kn2 = bendOut(hip, lk.mid, lk.end, kn);
      aim(S + 'UpLeg', S + 'Leg', lk.mid.clone().sub(hip), kn2, Z); aim(S + 'Leg', S + 'Foot', lk.end.clone().sub(lk.mid), kn2, Z);
      /* fod: flad på gulvet (squat, stående) eller vinkelret på skinnebenet og vippet, til tåen rører måtten */
      const shin = lk.end.clone().sub(lk.mid).normalize(), toeH = J['toe' + s].clone().sub(J['ank' + s]).setY(0);
      if (B.flat && lk.end.y < D.ankY + MAT_H + 0.03 && shin.y < -0.5) {
        const b0 = bindPos[S + 'ToeBase'].clone().sub(bindPos[S + 'Foot']), ang = Math.atan2(toeH.x, toeH.z); aim(S + 'Foot', S + 'ToeBase', b0.applyAxisAngle(Y, ang), Y, Y);
        Bn[S + 'ToeBase'].quaternion.copy(bindL[S + 'ToeBase']); Bn[S + 'ToeBase'].updateMatrixWorld(true);
      } else {
        /* foden peger samme vej som knæskallen (vinkelret på skinnebenet) og er let strakt i luften; kun hvis tåen ellers går i gulvet, vippes den op */
        let perp = kn2.clone().sub(shin.clone().multiplyScalar(kn2.dot(shin))); if (perp.length() < 0.2) perp = toeH.clone().sub(shin.clone().multiplyScalar(toeH.dot(shin))); perp.normalize();
        const rd = shin.y < 0 ? shin.clone().negate() : shin; let fd = perp.clone().multiplyScalar(Math.cos(0.3)).add(shin.clone().multiplyScalar(Math.sin(0.3))).normalize();
        if (lk.end.y + fd.y * D.ball < MAT_H + 0.03) { fd = perp.clone();
          for (let i = 0; i < 40 && lk.end.y + fd.y * D.ball < MAT_H + 0.03; i++) fd = perp.clone().multiplyScalar(Math.cos(i * 0.04)).add(rd.clone().multiplyScalar(Math.sin(i * 0.04))).normalize(); }
        aim(S + 'Foot', S + 'ToeBase', fd, lk.mid.clone().sub(lk.end), Y);
        const ball = wp(S + 'ToeBase');
        if (ball.y < MAT_H + 0.05 && fd.y < -0.5) { const td = J.neck.clone().sub(J.pelvis).setY(0); if (td.length() < 0.1) td.copy(fd).setY(0); td.normalize(); td.y = -Math.max(0, ball.y - MAT_H - 0.012) / 0.06; aim(S + 'ToeBase', S + 'Toe_End', td, Y, Y); }
        else { Bn[S + 'ToeBase'].quaternion.copy(bindL[S + 'ToeBase']); Bn[S + 'ToeBase'].updateMatrixWorld(true); }
      }
    }
    if (B.goblet) { const g = R.dbs.Left, h = Bn.LeftHand, m = wp('LeftHandMiddle1').add(wp('RightHandMiddle1')).multiplyScalar(0.5); m.y -= 0.075;
      g.position.copy(h.worldToLocal(m)); g.quaternion.copy(h.getWorldQuaternion(new THREE.Quaternion()).invert()); }
    let lowY = 1e9; for (const n of ['LeftToe_End', 'RightToe_End', 'LeftHandMiddle1', 'RightHandMiddle1', 'Head']) lowY = Math.min(lowY, wp(n).y);
    if (lowY < MAT_H + 0.005) liftHips(MAT_H + 0.005 - lowY);
  }

  /* knæets mål mellem nøglestillingerne (samme blødning som AN3) */
  function kneeAt(t, s, pre = 'k') { const seq = B.raw, kk = pre + s.toLowerCase(); if (!seq || !seq.some(x => x[0][kk])) return null; const tot = seq.reduce((a, x) => a + x[1], 0); t = ((t % tot) + tot) % tot;
    for (let i = 0; i < seq.length; i++) { const d = seq[i][1]; if (t < d) { let a = seq[i][0][kk], b = seq[(i + 1) % seq.length][0][kk]; if (!a && !b) return null; const u = t / d, e = u * u * (3 - 2 * u), f = R.D.hipY / 0.86;
      kneeAt.w = a && b ? 1 : a ? 1 - e : e; a = a || b; b = b || a; /* mangler målet i den ene stilling, glider vi over i standardretningen */
      return new T.Vector3(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e).multiplyScalar(f).add(new T.Vector3(0, MAT_H, 0)); } t -= d; } return null; }

  function buildProps(list) {
    const THREE = T, g = R.props; while (g.children.length) g.remove(g.children[0]);
    const M = (c, r = 0.6, m = 0.1) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
    for (const o of list) {
      if (o.t === 'stool') { const W = o.w || 0.45, H = o.h || 0.4, D = o.d || 0.35;
        const top = new THREE.Mesh(new THREE.BoxGeometry(W, 0.04, D), M(0x3a3f47, 0.5)); top.position.set(o.x || 0, H - 0.02 + MAT_H, o.z || 0); g.add(top);
        const body = new THREE.Mesh(new THREE.BoxGeometry(W - 0.03, H - 0.04, D - 0.03), M(0x1c1f24, 0.7)); body.position.set(o.x || 0, (H - 0.04) / 2 + MAT_H, o.z || 0); g.add(body);
        const edge = new THREE.Mesh(new THREE.BoxGeometry(W + 0.002, 0.012, D + 0.002), M(0xc8ff00, 0.4)); edge.position.set(o.x || 0, H - 0.045 + MAT_H, o.z || 0); g.add(edge); }
      if (o.t === 'bag') { const x = o.x || 0, z = o.z || 0, y0 = 0.55, y1 = 1.55, r = 0.18;
        const bag = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.97, y1 - y0, 32), M(0x1d2026, 0.55)); bag.position.set(x, (y0 + y1) / 2, z); g.add(bag);
        for (const y of [y0 + 0.12, y1 - 0.12]) { const band = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.004, r + 0.004, 0.05, 32), M(0x37e6ff, 0.4)); band.position.set(x, y, z); g.add(band); }
        const cap = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(0x1d2026, 0.55)); cap.position.set(x, y1, z); g.add(cap);
        const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.7, 8), M(0x9aa0a8, 0.3, 0.9)); ch.position.set(x, y1 + r + 0.3, z); g.add(ch); }
    }
    g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  }

  /* ---------- dialogen ---------- */
  function size() { const cv = document.getElementById('hq-cv'), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; R.renderer.setSize(w, h, false); R.cam.aspect = w / h; R.cam.updateProjectionMatrix(); }
  function frame() { raf = requestAnimationFrame(frame); if (!B) return; const now = performance.now(); tAcc += Math.min(0.1, (now - t0) / 1000) * speed; t0 = now; const t = HQ.paused != null ? HQ.paused : tAcc; poseAt(t); R.ctl.update(); R.renderer.render(R.scene, R.cam); }
  function show(name) {
    cur = name; const sp = R.EX[name]; B = AN3.build({ s: sp.s }); Object.assign(B, { armPole: sp.armPole, legPole: sp.legPole, flat: sp.flat, raw: sp.s, twist: sp.twist || 0, goblet: sp.goblet, handOn: sp.handOn || 0, fing: sp.fing }); R.gloves.forEach(g => { g.visible = !!sp.gloves; }); R.dbs.Left.visible = /[rb]/.test(sp.db || ''); R.dbs.Right.visible = /[lb]/.test(sp.db || ''); for (const S of ['Left', 'Right']) { const on = R.dbs[S].visible || !!sp.gloves ? 1 : (sp.fist || 0); for (const [b, q] of R.fist[S]) b.quaternion.copy(R.bindL[b.name.replace(/^mixamorig:?/, '')]).slerp(q, on); } /* fist: løst knyttede hænder (0–1), fx i løb */ R.mat.position.z = sp.mat != null ? sp.mat : -0.45; R.mat.position.x = sp.matX || 0; buildProps(sp.scene || []); for (const g of Object.values(R.dbs)) { g.position.copy(g.userData.home[0]); g.quaternion.copy(g.userData.home[1]); } R.mat.rotation.z = sp.matRot ? Math.PI / 2 : 0; for (const k in st) delete st[k]; t0 = performance.now(); tAcc = 0;
    const f = Math.max(1, 1.15 / (R.cam.aspect || 1)); /* smal skærm: kameraet længere væk, så hele figuren er med */
    R.cam.position.set(...sp.cam.p.map((x, i) => sp.cam.t[i] + (x - sp.cam.t[i]) * f)); R.ctl.target.set(...sp.cam.t); R.ctl.update();
    const e = (typeof OEV === 'function' ? OEV() : []).find(x => x.n.toLowerCase() === name);
    document.getElementById('hq-h').textContent = e ? e.n : name; document.getElementById('hq-d').textContent = e ? e.desc : '';
  }
  async function open(name) {
    const dlg = document.getElementById('hq'); if (!dlg.open) dlg.showModal();
    document.getElementById('hq-load').hidden = false;
    try { await load(); } catch (e) { document.getElementById('hq-load').textContent = 'Figuren kunne ikke hentes. Den kræver net første gang.'; return; }
    document.getElementById('hq-load').hidden = true;
    size(); show(name || cur || NAMES[0]); cancelAnimationFrame(raf); t0 = performance.now(); frame();
  }
  function close() { cancelAnimationFrame(raf); raf = 0; }
  function setSpeed(x) { speed = x; const o = document.getElementById('hq-spv'); if (o) o.textContent = Math.round(x * 100) + ' %'; }
  return { open, close, show, setSpeed, NAMES, get R() { return R; }, paused: null, report: () => { const o = {}; for (const n of ['LeftHand', 'RightHand', 'LeftToe_End', 'RightToe_End', 'LeftFoot', 'RightFoot', 'LeftLeg', 'RightLeg', 'Head', 'Hips']) o[n] = +R.Bn[n].getWorldPosition(new T.Vector3()).y.toFixed(3); return o; } };
})();
