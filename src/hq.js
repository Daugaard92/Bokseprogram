/* ===== Figur i høj kvalitet (prøve): rigget 3D-model (Mixamos X Bot, hentet af Mathias) styret af vores led =====
   Vises i dialogen #hq fra Bibliotek → Øvelser ("Ny 3D-figur"). Zoom og rotation med OrbitControls.
   three.js r149 hentes som ES-moduler fra jsDelivr (importmap i head.css.html) første gang, dialogen åbnes.
   Øvelserne i HQEX er lavet i hånden efter beskrivelsen, i modellens egne mål (meter), se src/tools/fig-hq/README.md. */
const HQ_FIST = [1.35, 1.65, 1.0], HQ_THUMB = [[0.1, 0.39, -0.2], [0.03, 0.37, 0.22], [-0.04, 1.13, 0.48]]; /* knyttet hånd uden noget i: fingrenes bøjning pr. led og tommelfingerens drej [x, y, z] ind over fingrene */
const HQ_GRIP = [1.0, 0.03, 1.1, 1.2, 0.9, 0.5]; /* håndtagets plads (andel af knoen, ud af håndfladen) og fingrenes bøjning pr. led og tommelfingeren */
const HQ = (() => {
  let T = null, R = null, R0 = null, busy = null, cur = null, B = null, t0 = 0, tAcc = 0, speed = 1, raf = 0;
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
    const STOP = sq([0, D.hipY, -0.01], 2, 0, 1.38, 0.56), SBOT = sq([0, 0.56, -0.30], 38, -28, 0.98, 0.50), SMID = sq([0, 0.82, -0.16], 20, -14, 1.2, 0.47);

    /* Mountain climbers: høj planke, knæene skiftevis op mod brystet i højt tempo, hofterne lave */
    const hipJ = PTOP.p.map(x => x * S0); /* hoftens placering i høj planke */
    const inF = (x) => [x, 0.15, hipJ[2] + 0.10], outF = (x) => [x, ANK, ankZ];
    /* knæene får deres egen bane (kr/kl): frem mod brystet, aldrig ned i gulvet */
    const hz = hipJ[2], hy = hipJ[1] - D.hipToLegY;
    const mc = (r, l, dy, kr, kl) => { const b = body(thTop, ankZ, ANK); const p = [0, hipJ[1] + dy, hz - 0.01];
      const shY = b.p[1] + Math.sin(thTop) * D.hipToArmY, shZ0 = b.p[2] + Math.cos(thTop) * D.hipToArmY; /* skulderen bliver, hvor den er */
      const lean = 90 - Math.atan2(shY - p[1], shZ0 - p[2]) * 180 / Math.PI;
      return K({ p, lean, head: 8, fr: r, fl: l, hr: [HX, 0, 0], hl: [-HX, 0, 0], kr, kl }); };
    const UP_SW = 0.125, TH = D.upper > 0 ? dist2 : 0; /* hoften løftes kort i skiftet, så knæet kan passere under kroppen */
    const kAng = (x, a, up) => [x, hy + up - TH * Math.cos(a), hz + TH * Math.sin(a)];
    const UPB = 0.085, kIn = (x) => [x, hy - 0.08 + UPB, hz + 0.43], kOut = (x) => [x, hy * 0.55, (hz + ankZ) / 2];
    const MA = mc(inF(FX), outF(-FX), UPB, kIn(FX), kOut(-FX)), MB = mc(outF(FX), inF(-FX), UPB, kOut(FX), kIn(-FX)),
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
    const J0 = STD({}), J1 = STD({ p: [0, 1.12, 0], fr: [0.2, 0.2, 0], fl: [-0.2, 0.2, 0], hr: [0.85, 1.55, 0.02], hl: [-0.85, 1.55, 0.02] }), J2 = STD({ p: [0, 1.0, 0], fr: [0.33, SA, 0], fl: [-0.33, SA, 0], hr: [0.16, 2.15, 0.03], hl: [-0.16, 2.15, 0.03] });
    /* Løb på stedet: s = 1 højre knæ op. Armene modsat benene. */
    const run = (s, o) => { const up = [0.11 * s, o.ay, o.az], st = [-0.11 * s, SA + (o.fl ? 0 : 0.035), 0], ku = [0.11 * s, o.ky, o.kz], ks = [-0.11 * s, 0.55, 0.06];
      const fw = [-0.2 * s, o.hf[0], o.hf[1]], bk = [0.2 * s, o.hb[0], o.hb[1]];
      return K({ p: [0, o.py + (o.fl ? 0 : 0.02), 0], lean: o.lean || 0, head: 0, fr: s > 0 ? up : st, fl: s > 0 ? st : up, kr: s > 0 ? ku : ks, kl: s > 0 ? ks : ku, hr: s > 0 ? bk : fw, hl: s > 0 ? fw : bk }); };
    const HKo = { py: 1.03, ay: 0.53, az: 0.40, ky: 0.95, kz: 0.46, hf: [1.22, 0.32], hb: [0.98, -0.2] };
    const SPo = { py: 1.0, lean: 10, ay: 0.44, az: 0.30, ky: 0.86, kz: 0.42, hf: [1.32, 0.40], hb: [0.95, -0.28] };
    const JGo = { py: 1.02, lean: 4, ay: 0.30, az: -0.20, ky: 0.60, kz: 0.16, hf: [1.08, 0.24], hb: [0.96, -0.1] };
    const MAo = { fl: 1, py: 1.035, ay: 0.53, az: 0.40, ky: 0.95, kz: 0.46, hf: [1.12, 0.22], hb: [0.94, -0.08] };
    const MST = STD({ kr: [0.11, 0.55, 0.06], kl: [-0.11, 0.55, 0.06] });
    /* Squathop */
    const SH0 = STD({ hr: [0.22, 0.90, 0.05], hl: [-0.22, 0.90, 0.05] }), SH1 = K({ p: [0, 0.60, -0.25], lean: 35, head: -25, fr: [0.15, SA, 0], fl: [-0.15, SA, 0], hr: [0.28, 0.52, -0.32], hl: [-0.28, 0.52, -0.32] }),
      SH2 = K({ p: [0, 1.25, 0], lean: -2, head: 0, fr: [0.15, 0.32, 0.02], fl: [-0.15, 0.32, 0.02], hr: [0.2, 2.32, 0.08], hl: [-0.2, 2.32, 0.08] }), SH3 = K({ p: [0, 0.82, -0.14], lean: 20, head: -10, fr: [0.15, SA, 0], fl: [-0.15, SA, 0], hr: [0.22, 1.1, 0.35], hl: [-0.22, 1.1, 0.35] });
    /* Tuck jump */
    const TJ0 = K({ p: [0, 0.80, -0.15], lean: 24, head: -12, fr: [0.14, SA, 0], fl: [-0.14, SA, 0], hr: [0.27, 0.70, -0.22], hl: [-0.27, 0.70, -0.22], kr: [0.14, 0.52, 0.25], kl: [-0.14, 0.52, 0.25] }),
      TJ1 = K({ p: [0, 1.2, 0], lean: 2, head: 0, fr: [0.13, 0.26, 0.02], fl: [-0.13, 0.26, 0.02], hr: [0.23, 1.92, 0.38], hl: [-0.23, 1.92, 0.38], kr: [0.13, 0.75, 0.08], kl: [-0.13, 0.75, 0.08] }),
      TJ2 = K({ p: [0, 1.34, 0], lean: 14, head: 6, fr: [0.13, 0.90, 0.10], fl: [-0.13, 0.90, 0.10], hr: [0.2, 1.24, 0.44], hl: [-0.2, 1.24, 0.44], kr: [0.13, 1.24, 0.38], kl: [-0.13, 1.24, 0.38] });
    /* Udfald frem: skridt frem, bageste knæ mod gulvet, op og tilbage */
    const LS = STD({ kr: [0.11, 0.55, 0.06], kl: [-0.11, 0.55, 0.06] });
    const lun = (s) => { const f = [0.12 * s, SA, 0.95], b = [-0.12 * s, 0.14, 0], kf = [0.12 * s, 0.55, 0.93], kb = [-0.12 * s, 0.11, 0.30];
      return K({ p: [0, 0.60, 0.50], lean: 3, head: 0, fr: s > 0 ? f : b, fl: s > 0 ? b : f, kr: s > 0 ? kf : kb, kl: s > 0 ? kb : kf, hr: [0.21, 0.50, 0.52], hl: [-0.21, 0.50, 0.52] }); };
    /* Springudfald: udfald på stedet, spring og skift ben i luften */
    const sl = (s) => { const f = [0.12 * s, SA, 0.46], b = [-0.12 * s, 0.14, -0.48], kf = [0.12 * s, 0.55, 0.48], kb = [-0.12 * s, 0.11, -0.12];
      return K({ p: [0, 0.60, 0.02], lean: 4, head: 0, fr: s > 0 ? f : b, fl: s > 0 ? b : f, kr: s > 0 ? kf : kb, kl: s > 0 ? kb : kf, hr: s > 0 ? [0.24, 0.72, -0.20] : [0.17, 0.92, 0.30], hl: s > 0 ? [-0.17, 0.92, 0.30] : [-0.24, 0.72, -0.20] }); };
    const sla = (s) => K({ p: [0, 1.06, 0.02], lean: 2, head: 0, fr: [0.12, 0.34, 0.12 * s], fl: [-0.12, 0.34, -0.12 * s], kr: [0.12, 0.62, 0.3], kl: [-0.12, 0.62, 0.3], hr: [0.25, 1.17, 0.20], hl: [-0.25, 1.17, 0.20] });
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
    /* ===== Boksning (14. dec., lavet om): almindelig garde, venstre fod og venstre hånd forrest. "r"-nøglerne er figurens VENSTRE side (x+), "l" den højre; modstanderen står foran (+z).
       Ekstra felter pr. stilling: pr/pl håndfladens retning (hånden og halvdelen af underarmen drejes), cr/cl skulderen [løft, frem] i grader,
       fdr/fdl fodens retning i grader (0 = frem, minus = mod højre), og med pivot: true på øvelsen løftes hælen, når anklen løftes (fodballen bliver i gulvet). */
    const bxY = 0.97, bxZ = -0.02;
    const bxG = { p: [0, bxY, bxZ], yaw: -38, tyaw: 0, lean: 7, head: 10, fr: [0.13, SA, 0.2], fl: [-0.15, SA, -0.2], fdr: -12, fdl: -45,
      hr: [0.10, 1.50, 0.34], er: [0.19, 1.22, 0.16], hl: [-0.10, 1.49, 0.11], el: [-0.17, 1.17, -0.01], pr: [-1, 0, 0.3], pl: [1, 0, 0.2], cr: [4, 8], cl: [4, 8] };
    /* en stilling ud fra garden; hænder og albuer, der ikke er givet, følger hoften (hagen) op og ned og frem */
    const bxP = (o) => { const q = { ...bxG, ...o }, d = o.p ? [o.p[0] * 0.5, o.p[1] - bxY, o.p[2] - bxZ] : [0, 0, 0], sh = (a) => [a[0] + d[0], a[1] + d[1], a[2] + d[2]];
      for (const f of ['hr', 'hl', 'er', 'el']) if (!o[f]) q[f] = sh(bxG[f]);
      /* knæet peger samme vej som foden: målet ligger ud for midten mellem hofte og ankel i fodens retning */
      const yw = q.yaw * Math.PI / 180, py = q.p[1];
      for (const [kk, ff, fd, sx] of [['kr', 'fr', 'fdr', 1], ['kl', 'fl', 'fdl', -1]]) if (!o[kk]) { const hx = q.p[0] + sx * 0.09 * Math.cos(yw), hz = q.p[2] - sx * 0.09 * Math.sin(yw), f = q[ff], a = q[fd] * Math.PI / 180;
        q[kk] = [(hx + f[0]) / 2 + 0.12 * Math.sin(a), (py - 0.07 + f[1]) / 2, (hz + f[2]) / 2 + 0.12 * Math.cos(a)]; }
      return { base: 'guard', ...K(q) }; };
    const GD = bxP({}), GDb = bxP({ p: [0, bxY - 0.025, bxZ] }); /* garden og en lille fjedring i knæene */
    /* hænderne tilbage i garden ved hagen, mens den anden slår (kroppen er drejet) */
    const LGc = { hr: [0.11, 1.51, 0.22], er: [0.21, 1.23, 0.07] }, RGc = { hl: [-0.10, 1.50, 0.10], el: [-0.17, 1.18, -0.02] };
    /* bagerste fod drejer på fodballen: hælen op og ud, knæet ind (cross, bagerste hook og uppercut) */
    const RPV = { fl: [-0.218, SA + 0.04, -0.185], fdl: -8 }, LPV = { fr: [0.188, SA + 0.02, 0.25], fdr: -55 }; /* anklen flyttes, så fodballen bliver, hvor den stod */
    /* Jab (venstre lige): hånden lige ud fra hagen og samme vej tilbage, knytnæven drejes, så håndfladen vender ned; venstre skulder op mod hagen; højre handske bliver ved kinden */
    const bxLJ = (z = 0.8, y = 1.47, o = {}) => bxP({ p: [0.02, 0.96, 0.03], sway: -2, yaw: -46, tyaw: -8, lean: 9, head: 12, hr: [0.06, y, z], er: [0.09, y - 0.07, z - 0.3], pr: [0, -1, 0], cr: [16, 16], ...RGc, ...o });
    /* Cross (højre lige): hofte og skulder drejer frem, bagerste fod drejer på fodballen, vægten over på forreste ben; venstre handske tilbage ved kinden */
    const bxRC = (z = 0.8, y = 1.47, o = {}) => bxP({ p: [0.06, 0.95, 0.07], sway: 4, yaw: 0, tyaw: 18, lean: 10, head: 12, ...RPV, hl: [0.0, y, z], el: [-0.03, y - 0.07, z - 0.3], pl: [0, -1, 0], cl: [14, 20], ...LGc, ...o });
    /* Venstre hook: forreste fod drejer på fodballen (hælen ud), hofte og skulder drejer, albuen løftes til skulderhøjde, underarmen vandret, ca. 90° i albuen, håndfladen nedad */
    const bxLH = (z = 0.52, y = 1.47, x = 0.03, o = {}) => bxP({ p: [-0.02, 0.98, 0.0], yaw: -58, tyaw: -16, lean: 6, head: 12, ...LPV, hr: [x, y, z], er: [x + 0.26, y - 0.02, z - 0.14], pr: [0, -1, 0], cr: [10, 12], ...RGc, ...o });
    /* Højre hook: bagerste fod drejer, hoften drejer mod venstre, højre albue op i skulderhøjde */
    const bxRH = (z = 0.52, y = 1.47, x = -0.03, o = {}) => bxP({ p: [0.05, 0.95, 0.05], sway: 3, yaw: 14, tyaw: 24, lean: 7, head: 12, ...RPV, hl: [x, y, z], el: [x - 0.26, y - 0.02, z - 0.14], pl: [0, -1, 0], cl: [10, 12], ...LGc, ...o });
    /* Uppercuts: dyk lidt ned over samme side, håndfladen vendes op mod en selv, og slaget løftes med benene og hoften lodret op under hagen */
    const LUd = bxP({ p: [0.06, 0.92, 0.02], yaw: -44, tyaw: -8, lean: 13, head: 14, hr: [0.16, 1.2, 0.27], er: [0.22, 1.0, 0.12], pr: [-0.4, 0.6, -0.6] });
    const bxLU = (z = 0.42, y = 1.46, o = {}) => bxP({ p: [0.01, 0.99, 0.02], yaw: -62, tyaw: -10, lean: 5, head: 10, ...LPV, fdr: -40, hr: [0.04, y, z], er: [0.09, y - 0.32, z - 0.08], pr: [0, 0, -1], cr: [8, 10], ...RGc, ...o });
    const RUd = bxP({ p: [-0.04, 0.92, -0.02], yaw: -30, tyaw: 6, lean: 12, head: 14, hl: [-0.11, 1.2, 0.19], el: [-0.18, 0.99, 0.03], pl: [0.4, 0.6, -0.6] });
    const bxRU = (z = 0.48, y = 1.46, o = {}) => bxP({ p: [0.05, 0.99, 0.05], yaw: 0, tyaw: 20, lean: 6, head: 10, ...RPV, hl: [-0.03, y, z], el: [-0.06, y - 0.32, z - 0.08], pl: [0, 0, -1], cl: [8, 10], ...LGc, ...o });
    /* Dybe slag = leverslag: sænk tyngdepunktet lidt ned over venstre ben, og sving et kort venstre hook ind under modstanderens højre ribben; albuen tæt ind, højre handske ved hagen */
    const LVd = bxP({ p: [0.07, 0.89, 0.03], yaw: -40, tyaw: -4, lean: 15, head: 14, hr: [0.19, 1.22, 0.24], er: [0.25, 1.02, 0.08], pr: [-0.6, 0.6, -0.3] });
    const LVh = bxP({ p: [0.05, 0.89, 0.02], yaw: -58, tyaw: -18, lean: 14, head: 14, ...LPV, hr: [0.07, 1.12, 0.5], er: [0.29, 1.07, 0.29], pr: [0, 0.7, -0.7] });
    /* undvig (slip) til højre: hovedet ud til siden for et slag, knæene bøjes */
    const SLR = bxP({ p: [-0.05, 0.94, 0.0], sway: -9, lean: 10, head: 12, yaw: -40 });
    /* hookens bue: albuen løftes, og knytnæven går først lidt ud og frem, så ind på tværs (lineært, så bevægelsen ikke går i stå midtvejs) */
    const hkMid = (o) => ({ ...o, e: 'lin' });
    const LHm = (z = 0.52, y = 1.47) => hkMid(bxLH(z - 0.06, y, 0.2, { yaw: -48, tyaw: -10, er: [0.33, y - 0.02, z - 0.2] })), RHm = (z = 0.52, y = 1.47) => hkMid(bxRH(z - 0.06, y, -0.2, { yaw: -2, tyaw: 14, el: [-0.33, y - 0.02, z - 0.2] }));
    /* slip til venstre, og U-bevægelsen i rul under (dybest på midten) */
    const SLL = bxP({ p: [0.08, 0.94, 0.02], sway: 9, lean: 10, head: 12, yaw: -28 }), RUa = bxP({ p: [-0.03, 0.78, 0], sway: -5, lean: 22, head: 26, yaw: -36, hr: [-0.17, 1.20, 0.44], er: [0.05, 0.95, 0.27], hl: [-0.26, 1.21, 0.30], el: [-0.32, 0.94, 0] }), RUb = bxP({ p: [0.05, 0.78, 0.01], sway: 5, lean: 22, head: 26, yaw: -30, hr: [-0.03, 1.20, 0.44], er: [0.19, 0.95, 0.27], hl: [-0.12, 1.21, 0.30], el: [-0.18, 0.94, 0] });
    /* bagslag: forreste hånd fra hagen i en kort vandret bue ud til siden, så knoernes bagside rammer */
    const BGm = bxP({ p: [0.01, 0.96, 0], yaw: -42, hr: [0.12, 1.47, 0.44], er: [0.3, 1.36, 0.3], pr: [-0.9, 0, -0.4], ...RGc }), BGS = bxP({ p: [0.02, 0.96, 0.02], yaw: -34, hr: [0.4, 1.47, 0.58], er: [0.42, 1.3, 0.3], pr: [-0.8, 0, -0.6], cr: [10, 10], ...RGc });
    /* dybe hooks: ned i knæene med ret ryg, hooket vandret i hoftehøjde (sækkens nederste del) */
    const DD = { p: [0.02, 0.76, -0.02], lean: 14, head: 14 }, DL = { hr: [0.12, 1.29, 0.2], er: [0.21, 1.02, 0.07] }, DR = { hl: [-0.09, 1.29, 0.09], el: [-0.17, 0.98, -0.02] }, DHd = bxP({ ...DD }), DLh = bxLH(0.5, 1.02, 0.03, { ...DD, ...DR, p: [-0.01, 0.77, 0] }), DLm = hkMid(bxLH(0.44, 1.04, 0.2, { ...DD, ...DR, yaw: -48, tyaw: -10 })), DRh = bxRH(0.5, 1.02, -0.03, { ...DD, ...DL, p: [0.05, 0.75, 0.03], sway: 2 }), DRm = hkMid(bxRH(0.44, 1.04, -0.2, { ...DD, ...DL, p: [0.04, 0.75, 0.01], sway: 2, yaw: -2, tyaw: 14 }));
    const JAB = bxLJ(), CRS = bxRC(), LHK = bxLH(), RHK = bxRH(), LUP = bxLU(), RUP = bxRU(), LHM = LHm(), RHM = RHm();
    /* lige slag med håndvægte: garden lavere og længere fremme (hænderne foran hagen), så vægtene ikke rammer ansigtet */
    const DGL = { hr: [0.12, 1.36, 0.42], er: [0.22, 1.12, 0.20] }, DGR = { hl: [-0.08, 1.34, 0.34], el: [-0.19, 1.09, 0.12] };
    const DGD = bxP({ ...DGL, ...DGR }), DJAB = bxLJ(0.8, 1.42, DGR), DCRS = bxRC(0.8, 1.42, DGL);
    const camBox = { p: [3.0, 1.45, 2.3], t: [0, 1.0, 0.25] };

    /* ===== Gulvøvelser (13. dec., portion 2) ===== */
    const PY = 0.12, RD = Math.PI / 180;
    /* punkt på kroppen: d langs ryggen fra hoften, f ud af brystet, x til siden; L = lean i grader (-90 = på ryggen, 90 = på maven) */
    const on = (hip, L, d, f, x = 0) => [hip[0] + x, hip[1] + d * Math.cos(L * RD) - f * Math.sin(L * RD), hip[2] + d * Math.sin(L * RD) + f * Math.cos(L * RD)];
    /* strakt ben fra hoftleddet (på ryggen/siddende), a = vinkel over gulvet i grader */
    const leg = (sd, hip, a, ext = 0.95) => /* ext lidt længere end benet: målet ligger uden for rækkevidde, så benet altid er helt strakt */ [0.1 * sd, hip[1] + ext * Math.sin(a * RD), hip[2] + 0.07 + ext * Math.cos(a * RD)];
    /* hænderne bag hovedet: fingerspidserne mødes bag baghovedet, håndfladerne ind mod hovedet og albuerne ud til siden (mavebøjninger, butterfly sit-ups) */
    const palmF = (L, sd, m = 0) => { const a = L * Math.PI / 180; return [-m * sd, -Math.sin(a), Math.cos(a)]; };
    const HBH = (L, hip) => { const h = hip || [0, 0.12, 0], on2 = (d, f, x) => [h[0] + x, h[1] + d * Math.cos(L * Math.PI / 180) - f * Math.sin(L * Math.PI / 180), h[2] + d * Math.sin(L * Math.PI / 180) + f * Math.cos(L * Math.PI / 180)];
      return { hr: on2(0.66, -0.06, 0.07), hl: on2(0.66, -0.06, -0.07), er: on2(0.52, 0.0, 0.34), el: on2(0.52, 0.0, -0.34), pr: palmF(L, 1, 0.45), pl: palmF(L, -1, 0.45) }; };
    const H0 = [0, PY, 0], flH = [[0.27, 0, 0.12], [-0.27, 0, 0.12]];
    const LY = (o) => K({ p: H0, lean: -87, head: 0, hr: flH[0], hl: flH[1], ...o });
    const LEGS = (a, b = a, hip = H0) => ({ fr: leg(1, hip, a), fl: leg(-1, hip, b) });
    const BENT = { fr: [0.13, SA, 0.42], fl: [-0.13, SA, 0.42] };
    const camLie = { p: [-2.6, 1.15, 1.7], t: [0, 0.3, 0.05] }, up = [0, 1, 0.3];
    const temple = (L, hip = H0) => ({ hr: on(hip, L, 0.60, 0.07, 0.12), hl: on(hip, L, 0.60, 0.07, -0.12) }), behind = (L, hip = H0) => ({ hr: on(hip, L, 0.64, -0.03, 0.12), hl: on(hip, L, 0.64, -0.03, -0.12) });
    /* Mavebøjninger */
    const CR0 = LY({ ...BENT, ...HBH(-86) }), CR1 = LY({ lean: -52, head: 14, ...BENT, ...HBH(-52) }); /* hænderne bag hovedet, albuerne ude, så de ikke dækker ansigtet */
    /* Hofteløft: skuldrene bliver i gulvet, hoften op til en lige linje */
    const solveL = (hip, y) => { let lo = -180, hi = -60; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; (on(hip, m, 0.398, -0.071)[1] > y ? hi = m : lo = m); } return lo; };
    const shY0 = on(H0, -87, 0.398, -0.071)[1], BH = [0, 0.3, -0.03];
    const BR0 = LY({ ...BENT }), BR1 = LY({ p: BH, lean: solveL(BH, shY0), head: 48 /* hovedet bliver liggende på måtten med baghovedet i underlaget, hagen lidt mod brystet (målt: hovedet holdes over gulvet) */, ...BENT, hr: [0.27, 0, 0.12], hl: [-0.27, 0, 0.12] });
    /* Benløft, sakse, ben over gulvet */
    const BL0 = LY({ ...LEGS(1) }), BL1 = LY({ ...LEGS(86) });
    /* bue af stillinger (fx strakte ben op og ned): vinklen glider blødt fra a0 til a1, og stillingerne interpoleres lineært imellem, så målet bliver på buen og benet strakt */
    const arcK = (mk, a0, a1, dur, n = 6) => [...Array(n)].map((_, i) => { const u = i / n, e = u * u * (3 - 2 * u); return [{ ...mk(a0 + (a1 - a0) * e), e: 'lin' }, dur / n]; });
    const SA1 = LY({ lean: -84, head: 8, ...LEGS(10, 22), hr: [0.15, 0, 0.02], hl: [-0.15, 0, 0.02] }), SA2 = LY({ lean: -84, head: 8, ...LEGS(22, 10), hr: [0.15, 0, 0.02], hl: [-0.15, 0, 0.02] });
    const B10 = LY({ lean: -85, head: 6, ...LEGS(5) }), B10b = LY({ p: [0, PY + 0.004, 0], lean: -85, head: 6, ...LEGS(5) });
    /* Cykelcrunch: albue mod modsat knæ, det andet ben strakt */
    const bike = (sd) => { const kin = [0.1 * sd, 0.40, 0.26], kk = [0.1 * sd, 0.50, -0.04], st = leg(-sd, H0, 12);
      /* hænderne bag hovedet følger med, når overkroppen drejer: samme mål som HBH, drejet om rygsøjlen */
      const w = 32 * sd * Math.PI / 180, dr = (d, f, x) => on(H0, -55, d, f * Math.cos(w) - x * Math.sin(w), x * Math.cos(w) + f * Math.sin(w));
      const h = { hr: dr(0.66, -0.06, 0.07), hl: dr(0.66, -0.06, -0.07), er: dr(0.52, 0, 0.34), el: dr(0.52, 0, -0.34), pr: palmF(-55, 1, 0.45), pl: palmF(-55, -1, 0.45) };
      return LY({ lean: -55, head: 12, tyaw: 32 * sd, ...h, fr: sd > 0 ? kin : st, fl: sd > 0 ? st : kin, kr: sd > 0 ? kk : undefined, kl: sd > 0 ? undefined : kk }); };
    /* Russian twists: siddende, lænet tilbage, fødderne løftet, drej fra side til side */
    /* Russian twists: hænderne samlet og ført ned ved siden af hoften; skulderen følger med (tyaw) */
    const RT = (ang) => { const sd = Math.sign(ang), w = Math.abs(ang) / 42;
      return LY({ lean: -42, head: -5, tyaw: ang, fr: [0.11, 0.26, 0.47], fl: [-0.11, 0.26, 0.47], hr: [0.30 * sd * w + 0.035, 0.24, 0.10], hl: [0.30 * sd * w - 0.035, 0.24, 0.10], er: [0.30 * sd + 0.12, 0.42, -0.12], el: [0.30 * sd - 0.12, 0.42, -0.12] }); };
    /* V-hold og V-ups */
    const VH = LY({ lean: -44, head: -8, ...LEGS(48), hr: [0.17, 0.66, 0.24], hl: [-0.17, 0.66, 0.24] }), VH2 = LY({ p: [0, PY + 0.004, 0], lean: -44, head: -8, ...LEGS(48), hr: [0.17, 0.665, 0.24], hl: [-0.17, 0.665, 0.24] });
    const VU0 = LY({ ...LEGS(1), hr: [0.14, 0.05, -0.98], hl: [-0.14, 0.05, -0.98] }), VU1 = LY({ lean: -40, head: -10, ...LEGS(52), hr: [0.1, 0.82, 0.30], hl: [-0.1, 0.82, 0.30] });
    /* Hollow hold og hollow rocks */
    const HH = LY({ lean: -78, head: 12, ...LEGS(14), hr: [0.12, 0.34, -0.92], hl: [-0.12, 0.34, -0.92], pr: [-1, 0, 0], pl: [1, 0, 0] }), HH2 = LY({ p: [0, PY + 0.004, 0], lean: -78, head: 12, ...LEGS(14), hr: [0.12, 0.345, -0.92], hl: [-0.12, 0.345, -0.92], pr: [-1, 0, 0], pl: [1, 0, 0] });
    const HR1 = LY({ lean: -70, head: 14, ...LEGS(7), hr: [0.12, 0.42, -0.86], hl: [-0.12, 0.42, -0.86], er: [0.24, 0.42, -0.6], el: [-0.24, 0.42, -0.6], pr: [-1, 0, 0], pl: [1, 0, 0] }), HR2 = LY({ lean: -86, head: 8, ...LEGS(26), hr: [0.12, 0.16, -0.95], hl: [-0.12, 0.16, -0.95], er: [0.24, 0.2, -0.7], el: [-0.24, 0.2, -0.7], pr: [-1, 0, 0], pl: [1, 0, 0] });
    /* Dead bug: armene mod loftet, knæene 90/90; modsat arm og ben strækkes ud */
    const KN = (sd) => [0.1 * sd, 0.57, 0.08], AN = (sd) => [0.1 * sd, 0.57, 0.50], HUP = (sd) => [0.15 * sd, 0.66, -0.38];
    const DB0 = LY({ fr: AN(1), fl: AN(-1), kr: KN(1), kl: KN(-1), hr: HUP(1), hl: HUP(-1) });
    const DBR = LY({ fr: AN(1), fl: leg(-1, H0, 5), kr: KN(1), kl: [-0.1, 0.3, 0.5], hr: [0.15, 0.10, -0.96], hl: HUP(-1) }), DBL = LY({ fr: leg(1, H0, 5), fl: AN(-1), kr: [0.1, 0.3, 0.5], kl: KN(-1), hr: HUP(1), hl: [-0.15, 0.10, -0.96] });
    /* Hæl-taps: skuldrene løftet, hånden strækkes skiftevis mod hælen */
    const HT = (sd) => LY({ lean: -70, head: 14, sway: 12 * sd, fr: [0.16, SA, 0.40], fl: [-0.16, SA, 0.40], hr: sd > 0 ? [0.36, 0.06, 0.26] : [0.28, 0.10, 0.06], hl: sd > 0 ? [-0.28, 0.10, 0.06] : [-0.36, 0.06, 0.26] });
    /* Omvendt crunch */
    const OC0 = LY({ fr: [0.1, 0.28, 0.52], fl: [-0.1, 0.28, 0.52], kr: [0.1, 0.50, 0.26], kl: [-0.1, 0.50, 0.26] }), OC1 = LY({ p: [0, 0.19, -0.03], lean: -98, head: 16, fr: [0.1, 0.70, 0.18], fl: [-0.1, 0.70, 0.18], kr: [0.1, 0.60, -0.12], kl: [-0.1, 0.60, -0.12], hr: [0.24, 0, -0.14], hl: [-0.24, 0, -0.14] });
    /* Toe touch */
    const TT0 = LY({ ...LEGS(86), hr: [0.12, 0.62, -0.32], hl: [-0.12, 0.62, -0.32] }), TT1 = LY({ lean: -48, head: 14, ...LEGS(86), hr: [0.08, 0.93, 0.10], hl: [-0.08, 0.93, 0.10] });
    /* Liggende knæløft */
    const LK0 = LY({ fr: [0.11, 0.17, 0.56], fl: [-0.11, 0.17, 0.56], kr: [0.11, 0.36, 0.32], kl: [-0.11, 0.36, 0.32] }), LK1 = LY({ fr: AN(1), fl: AN(-1), kr: KN(1), kl: KN(-1) });
    /* Vinduesviskere: benene samlet til siden og op og over */
    const VW = (deg) => { const a = deg * RD, sn = Math.sin(a), cs = Math.cos(a), w = Math.abs(sn), L = 1.0, up = 0.05 * w; /* hvert ben ud fra sin egen hofte, strakt og parallelt; ude til siden ligger det øverste ben en anelse nærmere hovedet, så lårene ikke går ind i hinanden */
      const f = (sd) => [0.098 * sd * (1 - 0.35 * (1 - w)) + L * sn, 0.11 + L * cs, 0.10 + up * sd * Math.sign(deg || 1)];
      return LY({ head: 4, fr: f(1), fl: f(-1), hr: [0.68, 0, -0.38], hl: [-0.68, 0, -0.38] }); };
    /* Supermans: på maven, armene frem; arme og ben løftes og holdes */
    const PH = [0, 0.11, 0], pleg = (sd, y) => [0.1 * sd, y * 1.12, -1.06], /* længere ud end benet når, så knæet altid er helt strakt */
      parm = (sd, L, up, x = 0.02) => { const s = on(PH, L, 0.398, -0.071); return [sd * (0.17 + x), s[1] + 0.7 * Math.sin(up * RD), s[2] + 0.7 * Math.cos(up * RD)]; }; /* strakt arm frem fra skulderen, løftet up grader */
    const SM0 = K({ p: PH, lean: 89, head: 0, fr: pleg(1, 0.09), fl: pleg(-1, 0.09), hr: parm(1, 89, -3), hl: parm(-1, 89, -3) }), SM1 = K({ p: PH, lean: 76, head: -12, fr: pleg(1, 0.26), fl: pleg(-1, 0.26), hr: parm(1, 76, 12), hl: parm(-1, 76, 12) });
    /* In-outs: siddende på halen, hænderne bag sig, benene strækkes ud og trækkes ind */
    const IO = (o) => K({ p: H0, lean: -58, head: -8, hr: [0.2, 0, -0.55], hl: [-0.2, 0, -0.55], ...o });
    const IO0 = IO({ fr: leg(1, H0, 16), fl: leg(-1, H0, 16) }), IO1 = IO({ lean: -48, fr: [0.1, 0.30, 0.36], fl: [-0.1, 0.30, 0.36], kr: [0.1, 0.56, 0.14], kl: [-0.1, 0.56, 0.14] });
    /* Planke-varianter på strakte arme */
    const NX = 0.09, thN = plankAt(reach(NX), ANK), ankN = -ext(thN);
    const pkN = (th, head) => K({ ...body(th, ankN, ANK), head, fr: [FX, ANK, ankN], fl: [-FX, ANK, ankN], hr: [NX, 0, 0], hl: [-NX, 0, 0] });
    const NTOP = pkN(thN, 6), NBOT = pkN(plankAt(0.33, ANK), -2);
    const WX = 0.17, shYp = reach(HX) - 0.03, tap = (sd) => K({ ...body(thTop, ankZ, ANK), head: 6, sway: 4 * sd, fr: [WX, ANK, ankZ], fl: [-WX, ANK, ankZ], hr: sd > 0 ? [-0.056, shYp - 0.09, 0.115] : [HX, 0, 0], hl: sd > 0 ? [-HX, 0, 0] : [0.056, shYp - 0.09, 0.115], ...(sd > 0 ? { er: [0.2, shYp - 0.2, 0.15] } : { el: [-0.2, shYp - 0.2, 0.15] }), pr: [0, 0.5, -1], pl: [0, 0.5, -1] }); /* håndfladen mod den modsatte skulder, albuen hænger under kroppen */
    const TAPB = K({ ...body(thTop, ankZ, ANK), head: 6, fr: [WX, ANK, ankZ], fl: [-WX, ANK, ankZ], hr: [HX, 0, 0], hl: [-HX, 0, 0] });
    const PJ = (x, dy) => { const b = body(thTop, ankZ, ANK); b.p[1] += dy * 0.25 - 0.02; /* hoften lidt lavere og fjedrer kun lidt, så armene aldrig er for korte, og hænderne bliver i gulvet */ return K({ ...b, head: 6, fr: [x, ANK + dy * 1.6, ankZ + 0.02], fl: [-x, ANK + dy * 1.6, ankZ + 0.02], hr: [HX, 0, 0], hl: [-HX, 0, 0] }); };

    /* ===== Håndvægte (13. dec., portion 3) ===== */
    const camDb = { p: [-2.3, 1.35, 3.0], t: [0, 1.0, 0] };
    const tuckE = (y = 1.16) => ({ er: [0.20, y, -0.07], el: [-0.20, y, -0.07] });
    /* Bicepscurl og hammercurl: albuerne ind til siden, underarmen op mod skulderen */
    const CU0 = STD({ hr: [0.20, 0.90, 0.06], hl: [-0.20, 0.90, 0.06], ...tuckE() }), CU1 = STD({ hr: [0.19, 1.37, 0.14], hl: [-0.19, 1.37, 0.14], ...tuckE() });
    /* Skulderpres: fra skuldrene til strakte arme */
    const SP0 = STD({ hr: [0.30, 1.48, 0.04], hl: [-0.30, 1.48, 0.04], er: [0.42, 1.24, -0.04], el: [-0.42, 1.24, -0.04] }), SP1 = STD({ hr: [0.21, 2.2, 0.0], hl: [-0.21, 2.2, 0.0], er: [0.32, 1.72, -0.04], el: [-0.32, 1.72, -0.04] });
    /* Sideløft: let bøjede arme ud til skulderhøjde */
    /* Thrusters: vægtene ved skuldrene, squat, rejs dig og pres op i én bevægelse */
    const shH = (x) => [x * 1.12, 1.47, 0.08];
    const TH0 = STD({ hr: shH(0.25), hl: shH(-0.25), er: [0.30, 1.24, 0.10], el: [-0.30, 1.24, 0.10], fr: [0.16, SA, 0], fl: [-0.16, SA, 0] });
    const TH1 = K({ p: [0, 0.58, -0.28], lean: 30, head: -12, fr: [0.16, SA, 0], fl: [-0.16, SA, 0], hr: [0.28, 1.0, 0.07], hl: [-0.28, 1.0, 0.07], er: [0.31, 0.80, 0.14], el: [-0.31, 0.80, 0.14] });
    const TH2 = STD({ fr: [0.16, SA, 0], fl: [-0.16, SA, 0], hr: [0.21, 2.2, 0.0], hl: [-0.21, 2.2, 0.0], er: [0.32, 1.72, -0.04], el: [-0.32, 1.72, -0.04] });
    /* Foroverbøjet roning: lige ryg, armene hænger, vægtene trækkes op mod hoften */
    const RW = (up) => K({ p: [0, 0.92, -0.14], lean: 52, head: -14, fr: [0.14, SA, 0.02], fl: [-0.14, SA, 0.02], hr: up ? [0.20, 0.97, -0.02] : [0.18, 0.69, 0.15], hl: up ? [-0.20, 0.97, -0.02] : [-0.18, 0.69, 0.15], er: up ? [0.23, 1.20, -0.18] : undefined, el: up ? [-0.23, 1.20, -0.18] : undefined });
    /* Dødløft (rumænsk): numsen bagud, vægtene ned langs benene til midt på skinnebenet */
    const DL0 = STD({ fr: [0.13, SA, 0], fl: [-0.13, SA, 0], hr: [0.25, 0.80, 0.04], hl: [-0.25, 0.80, 0.04] }), DL1 = K({ p: [0, 0.60, -0.32], lean: 72, head: -26, fr: [0.13, SA, 0], fl: [-0.13, SA, 0], hr: [0.27, 0.19, 0.03], hl: [-0.27, 0.19, 0.03], kr: [0.17, 0.52, 0.18], kl: [-0.17, 0.52, 0.18] });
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
    const SPL = (dy) => K({ p: [0, 0.4 + dy, 0], sway: 69, head: 0, fr: [-0.91, 0.06, 0.02], fl: [-0.95, 0.235, 0.02], hr: [0.43, 0, 0.27], er: [0.44, 0.03, 0.0], hl: [-0.02, 0.56, 0.10], el: [0.10, 0.80, -0.12] });
    /* Superman-hold */
    const SMH = K({ p: PH, lean: 77, head: -10, fr: pleg(1, 0.24), fl: pleg(-1, 0.24), hr: parm(1, 77, 10), hl: parm(-1, 77, 10) });
    /* Barnets stilling: sid på hælene, brystet ned på lårene, armene strakt frem, panden mod gulvet */
    const CP = (dy) => K({ p: [0, 0.19 + dy, -0.02], lean: 100 - dy * 60, head: 8, fr: [0.10, 0.07, -0.16], fl: [-0.10, 0.07, -0.16], kr: [0.12, 0.06, 0.32], kl: [-0.12, 0.06, 0.32], hr: [0.20, 0, 0.92], hl: [-0.20, 0, 0.92] });
    /* Pike-armbøjning (militærpres med kropsvægt): hoften højt, hovedet ned mellem hænderne */
    /* omvendt V: skulderen S [y, z] og fødderne givet, hoften findes, så benene er strakte (ext = hofte til ankel) */
    const vee = (S, fz, ext = 0.9, lo = 92, hi = 179) => { let best = null, b = 9; for (let L = lo; L < hi; L += 0.5) { const o = on([0, 0, 0], L, 0.398, -0.071), q = [0, S[0] - o[1], S[1] - o[2]], j = hjOf(q, L), e = Math.abs(Math.hypot(j[1] - 0.12, j[2] - fz) - ext); if (e < b) { b = e; best = { p: q, lean: L }; } } return best; };
    const PKH = { hr: [0.22, 0, 0.06], hl: [-0.22, 0, 0.06], fr: [0.1, 0.12, -0.92], fl: [-0.1, 0.12, -0.92] };
    const PK0 = K({ ...vee([0.545, -0.17], -0.92), head: 14, ...PKH }), PK1 = K({ ...vee([0.36, -0.03], -0.92), head: 34, ...PKH });
    /* Eksplosive armbøjninger: ned, pres op så hænderne slipper, land blødt */
    const thAir = plankAt(reach(HX) + 0.12, ANK), hzA = ankZ + ext(thAir) - ext(thTop);
    const PAIRb = body(thAir, ankZ, ANK), PAIRs = shOf(PAIRb.p, PAIRb.lean); /* i luften: hænderne slipper gulvet lige under skuldrene med næsten strakte arme, klar til landing */
    const PAIR = K({ ...PAIRb, head: 8, fr: [FX, ANK, ankZ], fl: [-FX, ANK, ankZ], hr: [HX, Math.max(0.06, PAIRs[1] - 0.53), PAIRs[2] + 0.03], hl: [-HX, Math.max(0.06, PAIRs[1] - 0.53), PAIRs[2] + 0.03] });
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
    /* kravl fremad på stedet: det diagonale par i luften (A = højre hånd + venstre fod, B = venstre hånd + højre fod) flyttes frem, mens parret i gulvet glider bagud under kroppen */
    const BGW = (pa, pb, la, lb) => { const st = 0.12, hz = (q) => BGs[2] + 0.04 + q * st, fz = (q) => -0.58 + q * st, up = (l) => l ? 0.07 : 0;
      return K({ p: [0, BGp[1] + (la || lb ? 0.015 : 0), BGp[2]], lean: BGL, head: 18, hr: [0.18, up(la), hz(pa)], hl: [-0.18, up(lb), hz(pb)], fr: [0.14, 0.09 + up(lb), fz(pb)], fl: [-0.14, 0.09 + up(la), fz(pa)], kr: [0.15, 0.30, fz(pb) + 0.36], kl: [-0.15, 0.30, fz(pa) + 0.36] }); };
    /* Butterfly sit-ups: fodsålerne samlet, knæene ud; rul op og ræk mod fødderne */
    const BF = { fr: [0.05, 0.07, 0.50], fl: [-0.05, 0.07, 0.50], kr: [0.42, 0.16, 0.30], kl: [-0.42, 0.16, 0.30] };
    /* Butterfly sit-ups: hænderne samlet bag hovedet hele vejen op, og først i toppen rækker de frem og rører tæerne */
    /* fingerspidserne mødes bag hovedet, håndfladerne ind mod baghovedet og albuerne ud til siden */
    const BFpal = (L, sd) => { const a = L * RD; return [-0.45 * sd, -Math.sin(a), Math.cos(a)]; };
    const BFu = (L, hd) => LY({ ...BF, lean: L, head: hd, hr: on(H0, L, 0.66, -0.06, 0.07), hl: on(H0, L, 0.66, -0.06, -0.07), er: on(H0, L, 0.52, 0.0, 0.34), el: on(H0, L, 0.52, 0.0, -0.34), pr: BFpal(L, 1), pl: BFpal(L, -1) });
    /* i toppen slippes hovedet: armene føres frem over knæene (ikke ned gennem brystet), og hænderne rører tæerne */
    const BFr = LY({ ...BF, lean: -4, head: 10, hr: on(H0, -4, 0.42, 0.40, 0.11), hl: on(H0, -4, 0.42, 0.40, -0.11), pr: [-0.3, -1, 0], pl: [0.3, -1, 0] });
    const BF0 = BFu(-87, 0), BFm = BFu(-52, 14), BFh = BFu(-18, 12), BF1 = LY({ ...BF, lean: 8, head: 16, hr: [0.07, 0.11, 0.47], hl: [-0.07, 0.11, 0.47], pr: [-0.3, -1, 0], pl: [0.3, -1, 0] });
    /* Benkredse: strakte ben samlet over gulvet, fødderne tegner en cirkel */
    /* benkredse: samlede, strakte ben; fødderne tegner en cirkel (kegle om benenes midterretning, 32° over gulvet), så benlængden er den samme hele vejen rundt */
    const LC = (a) => { const e = 32 * RD, r = 15 * RD, c = [0, Math.sin(e), Math.cos(e)], w = [0, Math.cos(e), -Math.sin(e)], ca = Math.cos(a * RD), sa = Math.sin(a * RD);
      const d = [Math.sin(r) * ca, Math.cos(r) * c[1] + Math.sin(r) * sa * w[1], Math.cos(r) * c[2] + Math.sin(r) * sa * w[2]], f = (x) => [x + 0.95 * d[0], H0[1] + 0.95 * d[1], H0[2] + 0.07 + 0.95 * d[2]];
      return LY({ lean: -86, head: 6, e: 'lin', fr: f(0.06), fl: f(-0.06), hr: [0.24, 0, 0.0], hl: [-0.24, 0, 0.0] }); }; /* e: 'lin' = jævn fart hele vejen rundt */
    const LCS = [...Array(12)].map((_, i) => [LC(i * 30), 0.15]); /* samme vej rundt hele tiden (sidste stilling går videre til den første) */
    /* Mavebøjninger med ben i 90 grader: lårene lodrette, anklerne krydset */
    const L90 = { fr: [-0.06, 0.57, 0.50], fl: [0.06, 0.66, 0.50], kr: [0.1, 0.60, 0.07], kl: [-0.1, 0.60, 0.07] };
    const C90a = LY({ ...L90, ...behind(-86) }), C90b = LY({ lean: -55, head: 14, ...L90, ...behind(-55) });
    /* Liggende bøjet benløft: fast knævinkel, fra lige over gulvet til fødderne over hoften */
    const BB0 = LY({ fr: [0.1, 0.10, 0.88], fl: [-0.1, 0.10, 0.88], kr: [0.1, 0.30, 0.50], kl: [-0.1, 0.30, 0.50] }), BB1 = LY({ fr: [0.1, 0.92, 0.10], fl: [-0.1, 0.92, 0.10], kr: [0.1, 0.56, -0.08], kl: [-0.1, 0.56, -0.08] });
    /* Heels to heaven: benene lodret, hoften løftes, så hælene skubbes mod loftet */
    const HH0 = LY({ ...LEGS(88), hr: [0.22, 0, 0.05], hl: [-0.22, 0, 0.05] }), HHp = [0, 0.24, -0.06], HH1 = LY({ p: HHp, lean: -104, head: 26, ...LEGS(88, 88, HHp), hr: [0.22, 0, 0.05], hl: [-0.22, 0, 0.05] });
    /* Frøløft: bøjede ben op, pres strakt op, sænk strakt, bøj nederst */
    /* Frøløft: knæene bøjes ind lavt over gulvet, trækkes op over hoften, fødderne presses lodret op til strakte ben, og de strakte ben sænkes langsomt */
    const FRk = (y, z, ky, kz) => LY({ fr: [0.12, y, z], fl: [-0.12, y, z], kr: [0.16, ky, kz], kl: [-0.16, ky, kz] });
    /* frøstilling: hælene samlet, knæene ud til siderne (knæmålet er i forhold til midten mellem hofte og ankel) */
    const FRf = (y, z, kx, ky) => LY({ fr: [0.05, y, z], fl: [-0.05, y, z], kr: [kx, ky, 0], kl: [-kx, ky, 0] });
    const FRa = FRf(0.16, 0.58, 0.30, 0.22), FRb = FRf(0.44, 0.16, 0.32, 0.08), FRc = LY({ ...LEGS(86) }), FRd = LY({ ...LEGS(7) });
    /* Dyb squat-hvil: flade fødder, albuerne mod knæene indefra, hænderne samlet */
    const DS = (dy) => K({ p: [0, 0.31 + dy, -0.16], lean: 30, head: -8, fr: [0.21, SA, 0.02], fl: [-0.21, SA, 0.02], kr: [0.27, 0.50, 0.30], kl: [-0.27, 0.50, 0.30], hr: [0.10, 0.66, 0.31], hl: [-0.10, 0.66, 0.31], er: [0.19, 0.50, 0.28], el: [-0.19, 0.50, 0.28] });
    /* Pistol: stå på venstre ben, højre strakt frem; helt ned med flad fod og op */
    const PS0 = K({ p: [-0.04, 1.03, 0], lean: 0, head: 0, fr: [0.11, 0.30, 0.38], kr: [0.11, 0.62, 0.30], fl: [-0.11, SA, 0], hr: [0.2, 1.10, 0.45], hl: [-0.2, 1.10, 0.45] });
    const PS1 = K({ p: [-0.06, 0.42, -0.26], lean: 40, head: -14, fr: [0.11, 0.40, 0.76], kr: [0.11, 0.62, 0.40], fl: [-0.11, SA, 0], kl: [-0.12, 0.52, 0.30], hr: [0.2, 0.95, 0.62], hl: [-0.2, 0.95, 0.62] });
    /* L-hold: hænderne i gulvet ved hoften, kroppen presset op, strakte ben vandret frem */
    const LH = (dy) => K({ p: [0, 0.21 + dy, 0], lean: 4, head: -6, fr: [0.08, 0.24 + dy, 0.93], fl: [-0.08, 0.24 + dy, 0.93], hr: [0.22, 0, 0.02], hl: [-0.22, 0, 0.02] });

    /* ===== Sæk, skammel og mere (13. dec., portion 4) ===== */
    /* flyt en hel stilling (efter K) frem/til siden */
    const mv = (q, dx, dz, dy = 0) => { const r = { ...q }; for (const f of ['p', 'fr', 'fl', 'hr', 'hl', 'kr', 'kl', 'er', 'el']) if (q[f]) r[f] = [q[f][0] + dx * k, q[f][1] + dy * k, q[f][2] + dz * k]; return r; };
    /* Spurt på sæk: tæt på sækken, korte lige slag skiftevis i højt tempo */
    const SPJ = bxLJ(0.62, 1.36, { p: [0.03, 0.96, 0.04], cr: [12, 10] }), SPC = bxRC(0.62, 1.36, { p: [0.05, 0.96, 0.06], yaw: -10, tyaw: 12 }); /* korte slag tæt på */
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
    const DP = (dn) => K({ p: [0, dn ? 0.36 : 0.588, DPe + 0.17], lean: dn ? 8 : 3, head: 0, fr: [0.13, SA, 0.62], fl: [-0.13, SA, 0.62], kr: [0.13, 0.52, 0.58], kl: [-0.13, 0.52, 0.58],
      hr: [0.19, DPh, DPe], hl: [-0.19, DPh, DPe], er: dn ? [0.17, 0.62, DPe - 0.26] : [0.19, 0.70, DPe - 0.10], el: dn ? [-0.17, 0.62, DPe - 0.26] : [-0.19, 0.70, DPe - 0.10] });
    /* Goblet squat: håndvægten lodret ind til brystet, albuerne ned mellem knæene */
    const gob = (p, L, hd) => { const c = on(p, L, 0.26, 0.20); return K({ p, lean: L, head: hd, fr: [0.18, SA, 0], fl: [-0.18, SA, 0], hr: [0.055, c[1], c[2]], hl: [-0.055, c[1], c[2]], er: [0.14, c[1] - 0.22, c[2] - 0.02], el: [-0.14, c[1] - 0.22, c[2] - 0.02] }); };
    const GB0 = gob([0, D.hipY, -0.01], 3, 0), GB1 = gob([0, 0.52, -0.26], 30, -18);
    /* Planke-roning: høj planke på håndvægtene, bred fodstilling; ro skiftevis én op til ribbenene */
    const RRy = 0.15, RRX = 0.19, RRF = 0.20, thR = plankAt(reach(RRX) + RRy, ANK), ankR = -ext(thR);
    const RR = (sd) => { const b = body(thR, ankR, ANK), hand = (x) => [x, RRy, 0], up = (x) => [x, 0.42, -0.16], ue = (x) => [x * 1.15, 0.66, -0.30];
      return K({ ...b, head: 6, sway: -3 * sd, fr: [RRF, ANK, ankR], fl: [-RRF, ANK, ankR], hr: sd > 0 ? up(RRX) : hand(RRX), hl: sd < 0 ? up(-RRX) : hand(-RRX), er: sd > 0 ? ue(RRX) : undefined, el: sd < 0 ? ue(-RRX) : undefined }); };
    const RR0 = K({ ...body(thR, ankR, ANK), head: 6, fr: [RRF, ANK, ankR], fl: [-RRF, ANK, ankR], hr: [RRX, RRy, 0], hl: [-RRX, RRy, 0] });

    /* ===== Portion 5 (13. dec., nat): flere kropsvægt-, håndvægt- og slagøvelser ===== */
    /* blanding af to færdige stillinger (efter K), f = 0..1 */
    const mix = (a, b, f) => { const r = { ...a }; for (const key of Object.keys(b)) { const x = a[key], y = b[key]; if (Array.isArray(x) && Array.isArray(y)) r[key] = x.map((u, i) => u + (y[i] - u) * f); else if (typeof x === 'number' && typeof y === 'number') r[key] = x + (y - x) * f; } return r; };
    /* Bagudfald: skridt bagud, bageste knæ mod gulvet, forreste fod bliver stående */
    const bud = (s) => mv(lun(-s), 0, -0.95);
    /* Superman-træk: på maven med brystet løftet; albuerne trækkes ned mod ribbenene og strækkes ud */
    const STR = (pull) => K({ p: PH, lean: 78, head: -10, fr: pleg(1, 0.10), fl: pleg(-1, 0.10), hr: pull ? [0.27, 0.27, 0.42] : parm(1, 78, 6), hl: pull ? [-0.27, 0.27, 0.42] : parm(-1, 78, 6), er: pull ? [0.38, 0.20, 0.18] : undefined, el: pull ? [-0.38, 0.20, 0.18] : undefined });
    /* Armbøjnings-hold halvvejs nede */
    const PHALF = pk(plankAt((reach(HX) + 0.31) / 2, ANK), 2), PHALF2 = mv(PHALF, 0, 0, -0.004);
    /* Armbøjninger på knæ: lige linje fra knæ til skulder, underbenene i gulvet */
    const SHIN = D.leg - D.thigh;
    const kneePush = (ys, head) => { let kz = -0.9, L = 60, p = [0, 0.4, -0.4];
      for (let it = 0; it < 30; it++) { const S = [0, ys, 0.0], Kp = [0, 0.06, kz], dl = Math.hypot(S[1] - Kp[1], S[2] - Kp[2]), u = [0, (S[1] - Kp[1]) / dl, (S[2] - Kp[2]) / dl];
        L = 90 - Math.atan2(u[1], u[2]) * 180 / Math.PI; const hj = [0, Kp[1] + u[1] * D.thigh, Kp[2] + u[2] * D.thigh], off = on([0, 0, 0], L, -0.0675, 0); p = [0, hj[1] - off[1], hj[2] - off[2]];
        const sh = shOf(p, L); kz += (0.0 - sh[2]) * 0.8; }
      const az = kz - Math.sqrt(Math.max(0, SHIN * SHIN - 0.0)); 
      return K({ p, lean: L, head, fr: [0.1, 0.06, az], fl: [-0.1, 0.06, az], kr: [0.1, 0.05, kz], kl: [-0.1, 0.05, kz], hr: [HX, 0, 0], hl: [-HX, 0, 0] }); };
    const KPO = 0.115; /* skulderen i modellen ligger ca. 11 cm over kneePush-målet: målet sænkes, så hænderne bliver i gulvet med strakte arme */
    const KPT = kneePush(reach(HX) - KPO, 6), KPB = kneePush(0.31 - KPO + 0.02, -2);
    /* Brede og diamant-armbøjninger */
    const pushAt = (hx, ys) => { const thT = plankAt(reach(hx), ANK), az = -ext(thT); return K({ ...body(plankAt(ys == null ? reach(hx) : ys, ANK), az, ANK), head: ys == null ? 6 : -2, fr: [FX, ANK, az], fl: [-FX, ANK, az], hr: [hx, 0, 0], hl: [-hx, 0, 0] }); };
    const WT = pushAt(0.36), WB = pushAt(0.36, 0.33), DT = pushAt(0.05), DB2 = pushAt(0.05, 0.34);
    /* Squat-hold og squat med håndvægte */
    const SQH = sq([0, 0.62, -0.27], 34, -20, 1.02, 0.50), SQH2 = mv(SQH, 0, 0, -0.004);
    const sqd = (hip, L, hd) => { const s0 = shOf(hip, L); return K({ p: hip, lean: L, head: hd, fr: [SX, SA, 0], fl: [-SX, SA, 0], hr: [0.21, s0[1] - 0.56, s0[2] + 0.04], hl: [-0.21, s0[1] - 0.56, s0[2] + 0.04] }); };
    const SD0 = sqd([0, D.hipY, -0.01], 2, 0), SD1 = sqd([0, 0.58, -0.28], 36, -22);
    /* Frontløft: strakte arme frem til ansigtshøjde */
    const FLA = (a) => { const r = a * RD, y = 1.448 - 0.64 * Math.cos(r), z = -0.07 + 0.64 * Math.sin(r); return STD({ hr: [0.17, y, z], hl: [-0.17, y, z] }); }, FL0 = FLA(8), FL1 = FLA(98);
    /* Hård cross: mere drej i hofte og skulder */
    const CRS2 = bxRC(0.82, 1.47, { p: [0.08, 0.95, 0.09], yaw: 6, tyaw: 24, lean: 12, cl: [16, 24] }); /* lavere og mere drej */
    /* Løb på stedet, hurtige fødder og hælspark */
    const HFo = { py: 1.0, lean: 6, ay: 0.22, az: 0.03, ky: 0.62, kz: 0.13, hf: [1.38, 0.40], hb: [1.36, 0.38] };
    const LPo = { py: 1.02, lean: 3, ay: 0.42, az: 0.05, ky: 0.80, kz: 0.30, hf: [1.15, 0.28], hb: [0.95, -0.15] };
    const HSo = { py: 1.02, lean: 4, ay: 0.80, az: -0.24, ky: 0.56, kz: 0.04, hf: [1.10, 0.25], hb: [0.95, -0.12] };
    /* Stjernehop: dyb squat med hænderne mod gulvet, eksplodér op i en stjerne, land blødt */
    const SJ0 = K({ p: [0, 0.52, -0.26], lean: 42, head: -22, fr: [0.15, SA, 0], fl: [-0.15, SA, 0], hr: [0.17, 0.30, 0.22], hl: [-0.17, 0.30, 0.22] }),
      SJ1 = K({ p: [0, 1.22, 0], lean: 0, head: 0, fr: [0.42, 0.34, 0.02], fl: [-0.42, 0.34, 0.02], hr: [0.78, 1.86, 0.02], hl: [-0.78, 1.86, 0.02] }),
      SJ2 = K({ p: [0, 0.84, -0.13], lean: 18, head: -8, fr: [0.15, SA, 0], fl: [-0.15, SA, 0], hr: [0.30, 1.0, 0.25], hl: [-0.30, 1.0, 0.25] });
    /* Planke med knæ til albue og spiderman-planke */
    const M0 = mc(outF(FX), outF(-FX), 0, kOut(FX), kOut(-FX));
    const SPD = (sd) => { const fo = [0.42 * sd, 0.22, hz + 0.30], ko = [0.40 * sd, 0.30, hz + 0.60]; return mc(sd > 0 ? fo : outF(FX), sd > 0 ? outF(-FX) : fo, 0.02, sd > 0 ? ko : kOut(FX), sd > 0 ? kOut(-FX) : ko); };
    /* Planke walkout: fold forover med hænderne i gulvet, gå ud i planke og tilbage */
    const WOs = STD({ fr: [0.1, SA, 0], fl: [-0.1, SA, 0] }), WOp = [0, 0.84, -0.12], WOL = leanTo(WOp, 0.50, 90, 175), WOsh = shOf(WOp, WOL);
    const WOF = K({ p: WOp, lean: WOL, head: 25, fr: [0.1, SA, 0], fl: [-0.1, SA, 0], hr: [0.17, 0, WOsh[2] + 0.06], hl: [-0.17, 0, WOsh[2] + 0.06], kr: [0.1, 0.50, 0.08], kl: [-0.1, 0.50, 0.08] });
    const WOP = mv(pk(thTop, 6), 0, -ankZ); /* planke med fødderne, hvor de stod */
    const WOw = (f, sd) => { const q = mix(WOF, WOP, f), d = 0.10 * k; q.hr = [...q.hr]; q.hl = [...q.hl]; q.hr[2] += sd * d; q.hl[2] -= sd * d; delete q.kr; delete q.kl; return q; };
    /* Skulderblads-armbøjning: strakte arme, brystet synker mellem skulderbladene og skubbes op igen */
    const SCU = pk(thTop, 6), SCD = pk(plankAt(reach(HX) - 0.04, ANK), 4);
    /* Pop squats, halv squathop, sumo squat og smal squat */
    const POP0 = STD({ fr: [0.08, SA, 0], fl: [-0.08, SA, 0], hr: [0.12, 1.25, 0.28], hl: [-0.12, 1.25, 0.28] }),
      POPa = K({ p: [0, 1.12, -0.02], lean: 4, head: 0, fr: [0.21, 0.27, 0.02], fl: [-0.21, 0.27, 0.02], hr: [0.12, 1.30, 0.30], hl: [-0.12, 1.30, 0.30] }),
      POP1 = K({ p: [0, 0.62, -0.18], lean: 28, head: -14, fr: [0.36, SA, 0], fl: [-0.36, SA, 0], hr: [0.10, 0.98, 0.34], hl: [-0.10, 0.98, 0.34] });
    const HSa = K({ p: [0, 0.78, -0.14], lean: 24, head: -12, fr: [0.15, SA, 0], fl: [-0.15, SA, 0], hr: [0.14, 1.16, 0.26], hl: [-0.14, 1.16, 0.26] }),
      HSt = K({ p: [0, 1.02, -0.02], lean: 4, head: -2, fr: [0.15, SA, 0], fl: [-0.15, SA, 0], hr: [0.14, 1.26, 0.24], hl: [-0.14, 1.26, 0.24] }),
      HSf = K({ p: [0, 1.15, 0], lean: 0, head: 0, fr: [0.15, SA + 0.12, 0.01], fl: [-0.15, SA + 0.12, 0.01], hr: [0.14, 1.36, 0.22], hl: [-0.14, 1.36, 0.22] }),
      HS0 = K({ p: [0, 0.62, -0.24], lean: 32, head: -20, fr: [0.15, SA, 0], fl: [-0.15, SA, 0], hr: [0.14, 1.12, 0.24], hl: [-0.14, 1.12, 0.24] }),
      HS1 = K({ p: [0, 1.25, 0], lean: -2, head: 0, fr: [0.15, 0.32, 0.02], fl: [-0.15, 0.32, 0.02], hr: [0.14, 1.52, 0.18], hl: [-0.14, 1.52, 0.18] }),
      HS2 = K({ p: [0, 0.82, -0.14], lean: 20, head: -10, fr: [0.15, SA, 0], fl: [-0.15, SA, 0], hr: [0.14, 1.22, 0.24], hl: [-0.14, 1.22, 0.24] });
    const SUS0 = STD({ fr: [0.34, SA, 0.03], fl: [-0.34, SA, 0.03], hr: [0.15, 0.86, 0.12], hl: [-0.15, 0.86, 0.12] }),
      SUS1 = K({ p: [0, 0.63, -0.08], lean: 12, head: -4, fr: [0.34, SA, 0.03], fl: [-0.34, SA, 0.03], hr: [0.14, 1.20, 0.46], hl: [-0.14, 1.20, 0.46] });
    const SMS0 = STD({ fr: [0.06, SA, 0], fl: [-0.06, SA, 0], hr: [0.17, 1.38, 0.52], hl: [-0.17, 1.38, 0.52] }),
      SMS1 = K({ p: [0, 0.44, -0.16], lean: 34, head: -20, fr: [0.06, SA, 0], fl: [-0.06, SA, 0], hr: [0.17, 0.98, 0.58], hl: [-0.17, 0.98, 0.58] });
    /* Tåhævning */
    const TH_0 = STD({ fr: [0.12, SA, 0], fl: [-0.12, SA, 0] }), TH_1 = STD({ p: [0, 1.035 + 0.05, 0], fr: [0.12, SA + 0.05, 0.0], fl: [-0.12, SA + 0.05, 0.0] });
    /* Good mornings: hænderne bag hovedet, bøj kun i hoften med næsten strakte ben */
    const gm = (p, L, hd) => K({ p, lean: L, head: hd, fr: [0.12, SA, 0], fl: [-0.12, SA, 0], hr: on(p, L, 0.63, -0.07, 0.10), hl: on(p, L, 0.63, -0.07, -0.10), er: on(p, L, 0.56, 0.02, 0.36), el: on(p, L, 0.56, 0.02, -0.36) });
    const GM0 = gm([0, 1.035, 0], 0, 0), GM1 = gm([0, 0.95, -0.17], 72, -6);
    /* Rygbøjninger: på maven, hænderne ved tindingerne, brystet løftes */
    const rb = (L, hd) => K({ p: PH, lean: L, head: hd, fr: pleg(1, 0.09), fl: pleg(-1, 0.09), hr: on(PH, L, 0.60, 0.07, 0.12), hl: on(PH, L, 0.60, 0.07, -0.12), er: on(PH, L, 0.50, 0.02, 0.40), el: on(PH, L, 0.50, 0.02, -0.40) });
    const RB0 = rb(88, 2), RB1 = rb(70, -10);
    /* T-løft på maven: armene ud som et T, tommelfingrene op; løft og klem skulderbladene */
    const tl = (y, L) => { const s0 = shOf(PH, L); return K({ p: PH, lean: L, head: -4, fr: pleg(1, 0.09), fl: pleg(-1, 0.09), hr: [0.9, y, s0[2] + 0.02], hl: [-0.9, y, s0[2] + 0.02], pr: [0, 0, 1], pl: [0, 0, 1] }); };
    const TL0 = tl(0.075, 88), TL1 = tl(0.24, 84);
    /* Swimmers: modsat arm og ben løftes og holdes */
    const sws = (sd) => K({ p: PH, lean: 86, head: -6, fr: pleg(1, sd > 0 ? 0.30 : 0.09), fl: pleg(-1, sd < 0 ? 0.30 : 0.09), hr: parm(1, 86, sd < 0 ? 20 : -4), hl: parm(-1, 86, sd > 0 ? 20 : -4) });
    const SWm0 = K({ p: PH, lean: 88, head: -2, fr: pleg(1, 0.09), fl: pleg(-1, 0.09), hr: [0.2, 0.05, 0.97], hl: [-0.2, 0.05, 0.97] });
    /* Foroverbøjet: bagudhæv og triceps kickback */
    /* sideløft og bagudhæv: hånden føres i en cirkelbue om skulderen, så armen holder samme lille bøjning hele vejen (den gik før lige op og bøjede albuen undervejs) */
    const sideArm = (y, z, R, a) => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), H = (x) => [x * (0.23 + R * s), y - R * c, z + 0.05 * (1 - s)], E = (x) => [x * (0.23 + R / 2 * s), y - R / 2 * c, z - 0.12]; return { hr: H(1), hl: H(-1), er: E(1), el: E(-1) }; };
    const LRa = (a) => STD(sideArm(1.45, -0.02, 0.555, a));
    const BOp = [0, 0.92, -0.14], BOL = 55, BOs = shOf(BOp, BOL);
    const BO = (a) => K({ p: BOp, lean: BOL, head: -14, fr: [0.14, SA, 0.02], fl: [-0.14, SA, 0.02], ...sideArm(BOs[1], BOs[2], 0.56, a) });
    const KBp = [0, 0.90, -0.12], KBL = 50, kbE = (x) => on(KBp, KBL, 0.12, 0.05, x);
    const KB = (ext) => K({ p: KBp, lean: KBL, head: -14, fr: [0.14, SA, 0.04], fl: [-0.14, SA, 0.04], er: kbE(0.20), el: kbE(-0.20),
      hr: ext ? on(KBp, KBL, -0.26, 0.02, 0.19) : [0.19, kbE(0)[1] - 0.26, kbE(0)[2] + 0.06], hl: ext ? on(KBp, KBL, -0.26, 0.02, -0.19) : [-0.19, kbE(0)[1] - 0.26, kbE(0)[2] + 0.06] });
    /* Push press: dyk kort i knæene og pres op */
    const PP1 = STD({ p: [0, 0.95, -0.03], lean: 3, hr: shH(0.25).map((x, i) => i === 1 ? x - 0.085 : x), hl: shH(-0.25).map((x, i) => i === 1 ? x - 0.085 : x), er: [0.30, 1.155, 0.10], el: [-0.30, 1.155, 0.10], fr: [0.16, SA, 0], fl: [-0.16, SA, 0], kr: [0.16, 0.55, 0.14], kl: [-0.16, 0.55, 0.14] });
    /* Russian twists med håndvægt: samme drej, vægten mellem hænderne */
    /* Woodchopper: vægten diagonalt fra hoften op over modsatte skulder */
    const WCo = (sd, up) => { const c = up ? [-0.42 * sd, 1.84, 0.22] : [0.36 * sd, 0.66, 0.26];
      return K({ p: up ? [0, 1.02, 0] : [0.05 * sd, 0.80, -0.14], lean: up ? -2 : 24, head: up ? 4 : -12, tyaw: up ? -38 * sd : 42 * sd, fr: [0.24, SA, 0], fl: [-0.24, SA, 0], hr: [c[0] + 0.05, c[1], c[2]], hl: [c[0] - 0.05, c[1], c[2]], cr: up ? (sd > 0 ? [20, 26] : [26, 8]) : [0, 0], cl: up ? (sd > 0 ? [26, 8] : [20, 26]) : [0, 0], pr: [-1, 0, 0], pl: [1, 0, 0] }); };
    /* Halo: vægten i en cirkel rundt om hovedet */
    const HA = (a) => { const r = a * RD, c = [0.23 * Math.sin(r), 1.66 - 0.25 * (1 - Math.cos(r)) / 2, 0.25 * Math.cos(r) - 0.09 * (1 - Math.cos(r)) / 2 - 0.02]; /* foran i pandehøjde, bagved lavere, bag nakken */ const t = [Math.cos(r) * 0.05, 0, -Math.sin(r) * 0.05];
      /* albuerne holdes uden for hovedet hele vejen rundt: foran peger de ned og ud, ved siden går den ene arm hen foran panden, bagved peger albuerne frem og op ved siden af hovedet */
      const CL = (sd) => [14 + 14 * (1 - Math.cos(r)) / 2, 6 + 26 * Math.max(0, -sd * Math.sin(r))]; /* skulderbladet følger med: løftes, når armen er oppe, og frem, når den går på tværs */
      const E = (sd) => [sd * (0.21 + 0.12 * (1 - Math.cos(r)) / 2) + 0.15 * Math.sin(r), 1.42 + 0.32 * (1 - Math.cos(r)) / 2, 0.14 + 0.08 * Math.cos(r) + 0.18 * Math.max(0, -sd * Math.sin(r))];
      return STD({ head: 18 * (1 - Math.cos(r)) / 2 /* hovedet bøjes let, når vægten er bag nakken */, hr: [c[0] + t[0], c[1], c[2] + t[2]], hl: [c[0] - t[0], c[1], c[2] - t[2]], er: E(1), el: E(-1), cr: CL(1), cl: CL(-1), pr: [-t[0], 0, -t[2]], pl: t }); };
    /* Etbens dødløft: stå på venstre ben, vægten i højre hånd, vip frem med det frie ben strakt bagud */
    const ED0 = STD({ fr: [0.10, SA, 0], fl: [-0.10, SA, 0], hr: [0.21, 0.86, 0.04] }), EDp = [-0.03, 0.94, -0.12], EDL = 78, EDs = shOf(EDp, EDL);
    const ED1 = K({ p: EDp, lean: EDL, head: -10, fl: [-0.10, SA, 0], fr: on(EDp, EDL, -0.97, 0, 0.11), hr: [0.18, EDs[1] - 0.56, EDs[2] + 0.04], hl: [-0.18, EDs[1] - 0.56, EDs[2] + 0.04] });
    /* Mavebøjning med pres over hovedet */
    /* vægtene ligger vandret ved skuldrene med håndfladerne frem (væk fra ansigtet) og presses lige op over skuldrene; albuerne ude til siden */
    const mp = (L, up) => LY({ lean: L, head: L > -60 ? 10 : 0, ...BENT, hr: up ? on(H0, L, 0.96, 0.04, 0.17) : on(H0, L, 0.42, 0.10, 0.22), hl: up ? on(H0, L, 0.96, 0.04, -0.17) : on(H0, L, 0.42, 0.10, -0.22),
      er: up ? on(H0, L, 0.68, -0.02, 0.30) : on(H0, L, 0.26, -0.04, 0.32), el: up ? on(H0, L, 0.68, -0.02, -0.30) : on(H0, L, 0.26, -0.04, -0.32), pr: palmF(L, 1), pl: palmF(L, -1) });
    const MP0 = mp(-86, 0), MP1 = mp(-18, 0), MP2 = mp(-18, 1);
    /* Isometrisk curl-hold */
    const IC = (dy) => STD({ p: [0, 1.035 + dy, 0], hr: [0.20, 1.13 + dy, 0.31], hl: [-0.20, 1.13 + dy, 0.31], ...tuckE(1.13 + dy) });
    /* Udfald med bicepscurl */
    const lunC = (s) => { const q = lunD(s), p0 = [0, 0.60, 0.50], s0 = shOf(p0, 3); return { ...q, ...K({ hr: [0.19, s0[1] - 0.10, s0[2] + 0.13], hl: [-0.19, s0[1] - 0.10, s0[2] + 0.13], er: [0.21, s0[1] - 0.30, s0[2] - 0.05], el: [-0.21, s0[1] - 0.30, s0[2] - 0.05] }) }; };
    const lunDE = (s) => ({ ...lunD(s), ...K({ hr: [0.31, 0.45, 0.50], hl: [-0.31, 0.45, 0.50], er: [0.27, 0.73, 0.40], el: [-0.27, 0.73, 0.40] }) });
    const lunCm = (s) => ({ ...lunD(s), ...K({ hr: [0.33, 0.76, 0.76], hl: [-0.33, 0.76, 0.76], er: [0.25, 0.75, 0.42], el: [-0.25, 0.75, 0.42] }) }); /* halvvejs i curlen: vægten går uden om låret */
    /* Squathop med håndvægte: vægtene hænger ved siden */
    const SDH0 = sqd([0, D.hipY, -0.01], 2, 0), SDH1 = sqd([0, 0.64, -0.24], 32, -18), SDH2 = (() => { const q = sqd([0, 1.24, 0.0], 0, 0); q.fr = v([0.16, 0.34, 0.02]); q.fl = v([-0.16, 0.34, 0.02]); return q; })(), SDH3 = sqd([0, 0.84, -0.14], 18, -8);
    /* Vægsquat: ryggen mod væggen, lårene vandrette, armene krydset over brystet */
    const WSp = [0, 0.555, -0.10], WSs = shOf(WSp, 0);
    const WS = (dy) => K({ p: [0, WSp[1] + dy, WSp[2]], lean: 0, head: 0, fr: [0.13, SA, 0.43], fl: [-0.13, SA, 0.43], kr: [0.14, 0.53, 0.42], kl: [-0.14, 0.53, 0.42],
      hr: [-0.13, WSs[1] - 0.07 + dy, WSs[2] + 0.13], hl: [0.13, WSs[1] - 0.11 + dy, WSs[2] + 0.15], er: [0.20, WSs[1] - 0.26 + dy, WSs[2] + 0.24], el: [-0.20, WSs[1] - 0.24 + dy, WSs[2] + 0.26] });

    /* ===== Sjip (13. dec., nat): tovet i hænderne, albuerne inde, små hop på forfødderne ===== */
    const RH = { hr: [0.30, 0.96, 0.12], hl: [-0.30, 0.96, 0.12], er: [0.21, 1.13, -0.04], el: [-0.21, 1.13, -0.04], pr: [-0.35, 0.35, 0.85], pl: [0.35, 0.35, 0.85] }; /* hænderne ud til siden i hoftehøjde; håndfladen let frem og op, så håndtaget peger skråt ud til siden med tovet ud af toppen */
    const RX = { hr: [-0.12, 0.98, 0.30], hl: [0.12, 0.98, 0.30], er: [0.20, 1.10, 0.10], el: [-0.20, 1.10, 0.10], pr: [-0.2, 0.45, 0.85], pl: [0.2, 0.45, 0.85] }; /* krydsede arme */
    const SJ = (up, o = {}) => K({ p: [0, (up ? 1.095 : 1.035) + (o.dy || 0), -0.01], lean: 3, head: 0, fr: [(o.fx || 0.08), SA + 0.03 + (up ? 0.06 + (o.dy || 0) : 0), 0], fl: [-(o.fx || 0.08), SA + 0.03 + (up ? 0.06 + (o.dy || 0) : 0), 0], ...(o.arms || RH) });
    const SJl = SJ(0), SJa = SJ(1), SJl2 = SJ(0, { dy: 0.015 }), SJa2 = SJ(1, { dy: -0.025 }), SJw = SJ(0, { fx: 0.21 }), SJaw = SJ(1, { fx: 0.15 });
    const SJlx = SJ(0, { arms: RX }), SJax = SJ(1, { arms: RX });
    const DJl = SJ(0, { dy: -0.03 }), DJa = SJ(1, { dy: 0.10 });
    /* løb gennem tovet: høje knæ og hælspark med hænderne ved tovet */
    const rr = (q) => ({ ...q, ...K(RH) });
    /* på ét ben: højre fod løftet bagud */
    const OB = (up) => K({ p: [-0.03, up ? 1.095 : 1.035, -0.01], lean: 3, head: 0, fl: [-0.08, SA + 0.03 + (up ? 0.06 : 0), 0], fr: [0.10, 0.40 + (up ? 0.06 : 0), -0.20], kr: [0.10, 0.58, 0.12], ...RH });
    /* boksersjip: vægten skifter fra fod til fod, den anden fod let over gulvet */
    const BXs = (sd, up) => K({ p: [0.025 * sd, up ? 1.08 : 1.035, -0.01], lean: 3, head: 0, fr: sd > 0 ? [0.08, SA + 0.03 + (up ? 0.05 : 0), 0] : [0.09, SA + 0.09, -0.06], fl: sd < 0 ? [-0.08, SA + 0.03 + (up ? 0.05 : 0), 0] : [-0.09, SA + 0.09, -0.06], ...RH });
    /* ski: fødderne samlet, landing lidt til venstre og højre */
    const SKI = (x, up) => mv(SJ(up), x, 0);

    /* ===== Portion 7 (14. dec.): power bar, medicinbold og flere kropsvægtøvelser ===== */
    const camBar = { p: [-2.4, 1.35, 3.0], t: [0, 1.0, 0] };
    /* Bøjet roning med power bar: hofteknæk med lige ryg, stangen fra knæhøjde op mod navlen, albuerne bagud */
    const BRW = (up) => K({ p: [0, 0.92, -0.14], lean: 50, head: -14, fr: [0.14, SA, 0.02], fl: [-0.14, SA, 0.02], hr: up ? [0.25, 0.96, 0.02] : [0.25, 0.68, 0.17], hl: up ? [-0.25, 0.96, 0.02] : [-0.25, 0.68, 0.17], er: up ? [0.30, 1.18, -0.16] : undefined, el: up ? [-0.30, 1.18, -0.16] : undefined });
    /* Skulderpres med power bar: fra brystet til strakte arme over hovedet */
    const BP0 = STD({ hr: [0.26, 1.45, 0.14], hl: [-0.26, 1.45, 0.14], er: [0.31, 1.20, 0.06], el: [-0.31, 1.20, 0.06] }), BP1 = STD({ hr: [0.25, 2.2, 0.0], hl: [-0.25, 2.2, 0.0], er: [0.32, 1.72, -0.02], el: [-0.32, 1.72, -0.02] });
    /* Curl med power bar: underhåndsgreb, albuerne ind til siden */
    const BC0 = STD({ hr: [0.22, 0.89, 0.10], hl: [-0.22, 0.89, 0.10], ...tuckE() }), BC1 = STD({ hr: [0.22, 1.36, 0.17], hl: [-0.22, 1.36, 0.17], ...tuckE() });
    /* Pres frem med power bar: stangen fra brystet skubbes lige frem */
    const PF0 = STD({ hr: [0.25, 1.36, 0.16], hl: [-0.25, 1.36, 0.16], er: [0.36, 1.18, 0.0], el: [-0.36, 1.18, 0.0] }), PF1 = STD({ hr: [0.24, 1.38, 0.62], hl: [-0.24, 1.38, 0.62] });
    /* Thruster med medicinbold: bolden ved brystet, dyb squat, pres op over hovedet på vej op */
    const BXH = 0.135;
    const MT0 = STD({ fr: [0.16, SA, 0], fl: [-0.16, SA, 0], hr: [BXH, 1.33, 0.26], hl: [-BXH, 1.33, 0.26], er: [0.24, 1.10, 0.12], el: [-0.24, 1.10, 0.12] });
    const MT1 = K({ p: [0, 0.56, -0.28], lean: 32, head: -12, fr: [0.16, SA, 0], fl: [-0.16, SA, 0], hr: [BXH, 0.90, 0.34], hl: [-BXH, 0.90, 0.34], er: [0.26, 0.70, 0.22], el: [-0.26, 0.70, 0.22] });
    const MT2 = STD({ fr: [0.16, SA, 0], fl: [-0.16, SA, 0], hr: [BXH, 2.02, 0.04], hl: [-BXH, 2.02, 0.04] });
    /* Medicinbold-slam: op på tæerne med bolden over hovedet, kast den ned foran fødderne med hele kroppen */
    const MS0 = STD({ p: [0, 1.06, 0], fr: [0.17, SA + 0.03, 0], fl: [-0.17, SA + 0.03, 0], hr: [BXH, 2.04, -0.04], hl: [-BXH, 2.04, -0.04] });
    const MSb = STD({ p: [0, 1.07, 0.01], lean: -4, fr: [0.17, SA + 0.03, 0], fl: [-0.17, SA + 0.03, 0], hr: [BXH, 2.02, -0.12], hl: [-BXH, 2.02, -0.12] }); /* strækker sig op og lidt bagud før kastet */
    const MSr = K({ p: [0, 0.92, -0.08], lean: 24, head: -14, fr: [0.17, SA, 0], fl: [-0.17, SA, 0], hr: [BXH, 0.95, 0.42], hl: [-BXH, 0.95, 0.42] }); /* armene slår ned, bolden slippes ved hoftehøjde */
    const MS1 = K({ p: [0, 0.80, -0.16], lean: 40, head: -18, fr: [0.17, SA, 0], fl: [-0.17, SA, 0], hr: [0.2, 0.62, 0.36], hl: [-0.2, 0.62, 0.36] }); /* armene følger med ned, blikket på bolden */
    const MSq = K({ p: [0, 0.42, -0.30], lean: 55, head: -10, fr: [0.18, SA, 0], fl: [-0.18, SA, 0], hr: [BXH, 0.16, 0.30], hl: [-BXH, 0.16, 0.30], kr: [0.4, 0.5, 0.7], kl: [-0.4, 0.5, 0.7] }); /* dyb squat med lige ryg: grib bolden mellem fødderne */
    const MSc = STD({ fr: [0.17, SA, 0], fl: [-0.17, SA, 0], hr: [BXH, 1.30, 0.26], hl: [-BXH, 1.30, 0.26], er: [0.24, 1.08, 0.12], el: [-0.24, 1.08, 0.12] }); /* op at stå med bolden ved brystet */
    /* Hop-hop-squat: to små hop på stedet, så en squat */
    const HHa = K({ p: [0, 1.11, 0], lean: 2, head: 0, fr: [0.13, SA + 0.08, 0.01], fl: [-0.13, SA + 0.08, 0.01], hr: [0.24, 1.0, 0.18], hl: [-0.24, 1.0, 0.18] }),
      HHl = K({ p: [0, 0.98, -0.04], lean: 6, head: 0, fr: [0.13, SA, 0], fl: [-0.13, SA, 0], hr: [0.24, 1.0, 0.18], hl: [-0.24, 1.0, 0.18] });
    const HHs = sq([0, 0.52, -0.27], 36, -20, 0.98, 0.50);
    /* Armbøjninger på ét ben: det ene ben løftet strakt bagud */
    const p1b = (th, head, sd) => { const q = pk(th, head); const lift = v([sd * FX, ANK + 0.24, ankZ - 0.04]); return sd > 0 ? { ...q, fr: lift } : { ...q, fl: lift }; };
    /* V-crunch med hænderne i gulvet: siddende, hænderne bag sig; ben og overkrop løftes til et V */
    const VC0 = IO({ lean: -66, fr: leg(1, H0, 6), fl: leg(-1, H0, 6), hr: [0.2, 0, -0.40], hl: [-0.2, 0, -0.40] }), VC1 = IO({ lean: -42, head: -6, fr: leg(1, H0, 46), fl: leg(-1, H0, 46), hr: [0.2, 0, -0.30], hl: [-0.2, 0, -0.30] });
    /* Klap under benene: overkroppen og ét ben løftes ad gangen (saks), og hænderne klapper under det løftede ben */
    const KU0 = LY({ ...LEGS(4), hr: [0.24, 0, -0.06], hl: [-0.24, 0, -0.06] }), KUa = (sd, leg, cx, cy, cz, ex, w = 0.04) => { const m = (v) => [v[0] * sd, v[1], v[2]], A = (r, l) => sd > 0 ? { hr: m(r), hl: m(l) } : { hr: m(l), hl: m(r) }, E = (r, l) => sd > 0 ? { er: m(r), el: m(l) } : { er: m(l), el: m(r) };
      return LY({ lean: -8, head: -4, ...(sd > 0 ? LEGS(leg, 14) : LEGS(14, leg)), ...A([cx + w, cy, cz], [cx - w, cy, cz]), ...E([0.40, 0.30, 0.0], [-ex, 0.30, 0.0]) }); },
      /* ét ben løftes ad gangen (saks), og armene går uden om det løftede ben: den ene arm udenom, den anden mellem benene over det lave ben */
      KUmr = KUa(1, 56, 0, 0.36, 0.30, 0.25, 0.26), KU1 = KUa(1, 70, 0.09, 0.24, 0.32, 0.30), KUml = KUa(-1, 56, 0, 0.36, 0.30, 0.25, 0.26), KU2 = KUa(-1, 70, 0.09, 0.24, 0.32, 0.30); /* hænderne klapper foran og under det løftede ben */
    /* Hoftebøjerstræk i knæstående udfald: venstre knæ i gulvet, højre fod frem; hoften skubbes frem */
    const HFK = (f) => { const kz = -0.22, pz = 0.02 + 0.12 * f, py = 0.06 + 0.0675 + Math.sqrt(0.50 ** 2 - (pz - kz) ** 2);
      return K({ p: [0, py, pz], lean: -4 - 4 * f, head: 0, fr: [0.13, SA, 0.58], kr: [0.13, 0.50, 0.62 + 0.04 * f], fl: [-0.12, 0.07, -0.64], kl: [-0.12, 0.06, kz], hr: [0.12, 0.60, 0.62 + 0.04 * f], hl: [-0.02, 0.62, 0.60 + 0.04 * f] }); };
    /* Dips på skammel med strakte ben: hælene i gulvet langt fremme */
    const DPS = (dn) => K({ p: [0, dn ? 0.32 : 0.55, DPe + 0.16], lean: 12, head: 0, fr: [0.12, SA + 0.02, 0.80], fl: [-0.12, SA + 0.02, 0.80],
      hr: [0.19, DPh, DPe], hl: [-0.19, DPh, DPe], er: dn ? [0.17, 0.56, DPe - 0.26] : [0.19, 0.66, DPe - 0.10], el: dn ? [-0.17, 0.56, DPe - 0.26] : [-0.19, 0.66, DPe - 0.10] });
    /* Dive bomber: omvendt V, brystet i en bue tæt over gulvet frem mellem hænderne og op i en svaj, samme vej tilbage */
    /* dive bomber: V med strakte arme og ben, skuldrene ned mellem hænderne, brystet frem tæt over gulvet, op i svaj med strakte arme */
    const DVH = { hr: [0.22, 0, 0.06], hl: [-0.22, 0, 0.06], fr: [0.14, 0.12, -1.1], fl: [-0.14, 0.12, -1.1] };
    const DVa = K({ ...vee([0.55, -0.16], -1.1), head: 16, ...DVH }), DVb = K({ ...vee([0.31, -0.06], -1.1), head: -22, ...DVH });
    const DVc = K({ ...vee([0.25, 0.12], -1.1), head: -30, ...DVH }), DVd = K({ ...vee([0.585, 0.02], -1.1, 0.9, 5, 70), head: -14, ...DVH });
    /* Planke med arm-reach: høj planke, bred fodstilling; én arm rækkes strakt frem */
    const reachA = (sd) => { const b = body(thTop, ankZ, ANK), out = [0.13 * sd, shYp + 0.05, 0.58]; return K({ ...b, head: 6, sway: 3 * sd, fr: [WX, ANK, ankZ], fl: [-WX, ANK, ankZ], hr: sd > 0 ? out : [HX, 0, 0], hl: sd > 0 ? [-HX, 0, 0] : out }); };
    /* Sideplanke med hofteløft: hoften sænkes mod gulvet og løftes, til kroppen er lige; skulderen bliver over albuen */
    const SPx = (hy) => { const s = Math.acos((0.345 - hy) / 0.452) * 180 / Math.PI - 28.3, hx = 0.452 - 0.398 * Math.sin(s * RD) - 0.214 * Math.cos(s * RD); /* den nederste skulder bliver i samme punkt, så albuen står i gulvet hele tiden */
      return K({ p: [hx, hy, 0], sway: s, head: 0, fr: [-0.91, 0.06, 0.02], fl: [-0.95, 0.235, 0.02], hr: [0.43, 0, 0.27], er: [0.44, 0.03, 0.0], hl: [hx - 0.02, hy + 0.19, 0.10], el: [hx + 0.10, hy + 0.43, -0.12] }); };
    /* Knæ til brystet liggende: kram knæene ind, vug blidt */
    const KTB = (d) => LY({ lean: -87 + d, head: 4 + d * 0.5, fr: [0.10, 0.44 + d * 0.004, 0.16], fl: [-0.10, 0.44 + d * 0.004, 0.16], kr: [0.12, 0.42, -0.10], kl: [-0.12, 0.42, -0.10], hr: [0.15, 0.40, 0.06], hl: [-0.15, 0.40, 0.06], er: [0.30, 0.22, -0.02], el: [-0.30, 0.22, -0.02] });
    /* Hoftecirkler stående: hænderne på hofterne, bækkenet tegner en cirkel */
    const HC = (a) => { const x = 0.07 * Math.cos(a * RD), z = 0.07 * Math.sin(a * RD); return STD({ p: [x, 1.03, z], lean: -z * 60, sway: -x * 60, fr: [0.16, SA, 0], fl: [-0.16, SA, 0], hr: [x + 0.19, 1.04, z + 0.02], hl: [x - 0.19, 1.04, z + 0.02], er: [x + 0.40, 1.08, z - 0.04], el: [x - 0.40, 1.08, z - 0.04] }); };
    /* Y-T-W på maven: armene løftes i Y, T og W med tommelfingrene op */
    const yt = (hr, hl, er, el, pr) => K({ pr, pl: pr && [-pr[0], pr[1], pr[2]], p: PH, lean: 86, head: -6, fr: pleg(1, 0.09), fl: pleg(-1, 0.09), hr, hl, er, el });
    const PY1 = [-0.8, 0, 0.6], YD = yt([0.55, 0.05, 0.97], [-0.55, 0.05, 0.97], null, null, PY1), YU = yt([0.55, 0.33, 0.95], [-0.55, 0.33, 0.95], null, null, PY1); /* skulderen ligger ved z 0,40 */
    const TD = yt([0.85, 0.05, 0.40], [-0.85, 0.05, 0.40], null, null, [0, 0, 1]), TU = yt([0.85, 0.32, 0.38], [-0.85, 0.32, 0.38], null, null, [0, 0, 1]);
    const WD = yt([0.40, 0.05, 0.52], [-0.40, 0.05, 0.52], [0.38, 0.05, 0.24], [-0.38, 0.05, 0.24]), WU = yt([0.40, 0.19, 0.50], [-0.40, 0.19, 0.50], [0.37, 0.17, 0.23], [-0.37, 0.17, 0.23]);
    /* Gyngestol i planke: kroppen skubbes frem over hænderne med tæerne og glider tilbage */
    const GY = (f) => { const q = mv(TAPB, 0, 0.17 * f); return { ...q, hr: TAPB.hr, hl: TAPB.hl, head: 6 }; };
    /* Bulgarsk split squat: bageste fods vrist på skamlen, sænk dig på forreste ben */
    const BUZ = -0.66, BUH = 0.40;
    const BS = (dn) => K({ p: [0, dn ? 0.58 : 0.93, dn ? -0.10 : -0.06], lean: dn ? 14 : 6, head: 0, fr: [0.12, SA, 0.26], kr: dn ? [0.12, 0.52, 0.42] : [0.12, 0.55, 0.30], fl: [-0.12, BUH + 0.07, BUZ + 0.14], kl: dn ? [-0.12, 0.14, -0.26] : [-0.12, 0.46, -0.30], hr: [0.19, dn ? 0.62 : 0.97, 0.06], hl: [-0.19, dn ? 0.62 : 0.97, 0.06] });
    /* Toyotas: dyb squat med håndfladerne i gulvet, spring højt med armene over hovedet */
    const TY0 = K({ p: [0, 0.48, -0.28], lean: 44, head: -22, fr: [0.17, SA, 0], fl: [-0.17, SA, 0], hr: [0.15, 0, 0.30], hl: [-0.15, 0, 0.30] });
    const TY1 = K({ p: [0, 1.28, 0], lean: -2, head: 0, fr: [0.15, 0.34, 0.02], fl: [-0.15, 0.34, 0.02], hr: [0.2, 2.36, 0.08], hl: [-0.2, 2.36, 0.08] });
    /* Vægglid: hoved, ryg og bagdel mod væggen; armene i high five glider op og ned */
    const WSZ = -0.17;
    const WSL = (f) => { const ey = 1.24 + 0.46 * f, ex = 0.40 - 0.06 * f, hy = ey + 0.27 - 0.03 * f, hx = ex + 0.02 - 0.17 * f; return K({ p: [0, 1.035, -0.02], lean: -2, head: -2, fr: [0.12, SA, 0.10], fl: [-0.12, SA, 0.10], hr: [hx, hy, WSZ + 0.05], hl: [-hx, hy, WSZ + 0.05], er: [ex, ey, WSZ + 0.05], el: [-ex, ey, WSZ + 0.05] }); };
    /* Farmer's walk: tunge håndvægte langs siden, korte skridt med rank ryg (vist på stedet) */
    const FW = (s) => { const up = [0.11 * s, SA + 0.10, 0.10], st = [-0.11 * s, SA, -0.02], ku = [0.11 * s, 0.56, 0.16]; return K({ p: [0, 1.02, 0], lean: 0, head: 0, fr: s > 0 ? up : st, fl: s > 0 ? st : up, kr: s > 0 ? ku : undefined, kl: s > 0 ? undefined : ku, hr: [0.24, 0.81, 0.0], hl: [-0.24, 0.81, 0.0] }); };
    /* Mavevip: hurtige små mavebøjninger, skuldrene løftes kun lidt */
    const MV0 = LY({ lean: -78, head: 10, ...BENT, ...HBH(-78) }), MV1 = LY({ lean: -66, head: 13, ...BENT, ...HBH(-66) }); /* hænderne bag hovedet, albuerne ude */

    /* sæk-udgaver og skridt: sækkens afstand passer til, hvor langt handsken når (sættes efter målinger med pv.js) */
    const camBx = { p: [-2.6, 1.45, 1.9], t: [0, 1.05, 0.4] }, camHk = { p: [-0.9, 1.5, 3.0], t: [0, 1.1, 0.3] }, camBag = { p: [-2.6, 1.5, 2.1], t: [0, 1.05, 0.45] }, camUp = { p: [2.4, 1.45, 1.9], t: [0, 1.1, 0.3] };
    const BOX = { cam: camBx, gloves: true, flat: true, pivot: true }, BOXH = { ...BOX, cam: camHk }, BOXB = { ...BOX, cam: camBag }, BZ = 1.03, BZH = 0.76, BZS = 0.91;
    const JABb = bxLJ(0.78, 1.38), CRSb = bxRC(0.78, 1.38), LHKb = bxLH(0.5, 1.38), RHKb = bxRH(0.5, 1.38), LHMb = LHm(0.5, 1.38), RHMb = RHm(0.5, 1.38);
    const STPi = bxP({ p: [0.03, 0.97, bxZ + IN * 0.6], fr: [0.13, SA, 0.2 + IN] }), GDi = mv(GD, 0, IN), LHKi = mv(bxLH(0.5, 1.38), 0, IN), LHMi = mv(LHm(0.5, 1.38), 0, IN), RUdi = mv(RUd, 0, IN), RUPi = mv(bxRU(0.56, 1.36), 0, IN);
    const STPo = bxP({ p: [0, bxY, bxZ + IN * 0.4], fr: [0.13, SA, 0.2 + IN * 0.4], fl: [-0.15, SA, -0.2 + IN * 0.1] });
    const STPs = mv(GD, -0.06, 0.08), STPs2 = bxP({ p: [-0.03, bxY, bxZ + 0.04], fr: [0.13, SA, 0.2], fl: [-0.21, SA, -0.12] });
    return {
      'lige slag på sæk': { s: [[GD, 0.16], [GDb, 0.16], [GD, 0.11], [JABb, 0.04], [JABb, 0.15], [GD, 0.16], [GDb, 0.16], [GD, 0.12], [CRSb, 0.05], [CRSb, 0.2]], ...BOXB, scene: [{ t: 'bag', z: BZ }] },
      'hooks på sæk': { s: [[GD, 0.16], [GDb, 0.16], [GD, 0.08], [LHMb, 0.07], [LHKb, 0.05], [LHKb, 0.17], [GD, 0.16], [GDb, 0.16], [GD, 0.08], [RHMb, 0.08], [RHKb, 0.05], [RHKb, 0.19]], ...BOXB, scene: [{ t: 'bag', z: BZH }] },
      'spurt på sæk': { s: [[SPJ, 0.04], [SPJ, 0.08], [SPC, 0.04], [SPC, 0.08]], ...BOXB, scene: [{ t: 'bag', z: BZS }] },
      'kombinationer på sæk': { s: [[GD, 0.18], [GDb, 0.18], [GD, 0.11], [JABb, 0.03], [JABb, 0.13], [CRSb, 0.04], [CRSb, 0.18], [GD, 0.16], [STPi, 0.14], [GDi, 0.08], [LHMi, 0.06], [LHKi, 0.04], [LHKi, 0.13], [RUdi, 0.07], [RUPi, 0.04], [RUPi, 0.18], [GDi, 0.16], [STPo, 0.16]], ...BOXB, cam: { p: [-2.8, 1.5, 2.3], t: [0, 1.05, 0.55] }, scene: [{ t: 'bag', z: BZ }] },
      'skyggeboksning': { s: [[GD, 0.18], [GDb, 0.18], [GD, 0.11], [JAB, 0.03], [JAB, 0.13], [CRS, 0.04], [CRS, 0.16], [GD, 0.12], [SLR, 0.16], [SLR, 0.12], [GD, 0.08], [LHM, 0.06], [LHK, 0.04], [LHK, 0.15], [GD, 0.1], [RUd, 0.08], [RUP, 0.04], [RUP, 0.18], [GD, 0.18], [GDb, 0.18], [GD, 0.16], [STPs, 0.16], [STPs2, 0.16]], ...BOX },
      'step-up på skammel': { s: [[SU0, 0.35], [SU1(1), 0.45], [SU2, 0.55], [SU1(1), 0.45], [SU0, 0.5], [SU1(-1), 0.45], [SU2, 0.55], [SU1(-1), 0.45], [SU0, 0.15]], cam: { p: [-3.2, 1.6, 2.4], t: [0, 0.95, 0.2] }, flat: true, armPole: back, legPole: [0.2, 0, 1], scene: [{ t: 'stool', z: STZ, h: STH, w: 0.5, d: 0.4 }], mat: 99 },
      'dips på skammel': { s: [[DP(0), 0.5], [DP(1), 0.9], [DP(1), 0.2], [DP(0), 0.6]], fing: 1, cam: { p: [-3.0, 1.25, -0.9], t: [0, 0.55, 0.0] }, flat: true, handOn: STH, legPole: [0, 0, 1], scene: [{ t: 'stool', z: DPZ + 0.05, h: STH }], mat: 99 },
      'goblet squat': { s: [[GB0, 0.4], [GB0, 0.6], [GB1, 0.9], [GB1, 0.3], [GB0, 0.8]], cam: { p: [-2.4, 1.35, 3.1], t: [0, 0.85, 0] }, legPole: [0.3, 0, 1], flat: true, db: 'r', goblet: 'cup' },
      'planke-roning (renegade row)': { s: [[RR0, 0.4], [RR(1), 0.35], [RR(1), 0.25], [RR0, 0.45], [RR(-1), 0.35], [RR(-1), 0.25]], cam: { p: [-2.3, 1.3, 2.2], t: [0, 0.3, -0.5] }, db: 'b', armPole: tuck },
      'bagudfald': { s: [[LS, 0.45], [bud(1), 0.3], [bud(1), 0.55], [LS, 0.45], [bud(-1), 0.3], [bud(-1), 0.55]], cam: { p: [-3.2, 1.3, 1.9], t: [0, 0.75, -0.3] }, flat: true, armPole: back },
      'superman-træk på gulvet': { point: true, s: [[STR(0), 0.55], [STR(1), 0.35], [STR(1), 0.55], [STR(0), 0.35]], cam: { p: [-2.6, 1.4, 2.0], t: [0, 0.2, 0.3] }, mat: 0.0, armPole: [1, -0.3, -0.2] },
      'hofteløft-hold': { s: [[BR1, 1.5], [mv(BR1, 0, 0, 0.006), 1.5]], cam: camLie, legPole: up, mat: 0.05, flat: true },
      'armbøjnings-hold halvvejs nede': { s: [[PHALF, 1.5], [PHALF2, 1.5]], cam: camSide, armPole: tuck },
      'armbøjninger på knæ': { s: [[KPT, 0.35], [KPT, 1.0], [KPB, 0.12], [KPB, 0.7]], cam: camSide, armPole: tuck, kneel: true },
      'brede armbøjninger': { s: [[WT, 0.35], [WT, 1.1], [WB, 0.12], [WB, 0.75]], cam: { p: [-2.4, 1.4, 2.4], t: [0, 0.3, -0.5] }, armPole: [1, 0.3, -0.5], handYaw: 25 },
      'diamant-armbøjninger': { s: [[DT, 0.35], [DT, 1.1], [DB2, 0.12], [DB2, 0.75]], cam: { p: [-2.4, 1.4, 2.4], t: [0, 0.3, -0.5] }, armPole: [0.15, 0.25, -1], handYaw: -45 },
      'squat-hold': { s: [[SQH, 1.5], [SQH2, 1.5]], cam: { p: [-2.7, 1.3, 3.2], t: [0, 0.8, -0.1] }, legPole: [0.25, 0, 1], flat: true },
      'squat med pause i bund': { s: [[STOP, 0.5], [STOP, 0.6], [SMID, 0.6], [SBOT, 1.8], [SBOT, 1.0]], cam: { p: [-2.7, 1.3, 3.2], t: [0, 0.85, -0.1] }, legPole: [0.25, 0, 1], flat: true },
      'squat med håndvægte': { s: [[SD0, 0.4], [SD0, 0.9], [SD1, 0.2], [SD1, 0.9]], cam: { p: [-2.7, 1.3, 3.2], t: [0, 0.85, -0.1] }, legPole: [0.25, 0, 1], flat: true, db: 'b', twist: 90, armPole: back },
      'frontløft': { s: [[FL0, 0.4], ...arcK(FLA, 8, 98, 0.9), [FL1, 0.4], ...arcK(FLA, 98, 8, 1.3)], cam: { p: [-2.9, 1.4, 2.3], t: [0, 1.1, 0.2] }, db: 'b', flat: true, armPole: [1, -0.2, -0.3] },
      'lige slag med vægte': { s: [[DGD, 0.2], [DGD, 0.14], [DJAB, 0.05], [DJAB, 0.2], [DGD, 0.2], [DGD, 0.15], [DCRS, 0.05], [DCRS, 0.22]], cam: camBx, db: 'b', flat: true, pivot: true },
      'jab-cross': { s: [[GD, 0.18], [GDb, 0.18], [GD, 0.11], [JAB, 0.03], [JAB, 0.13], [CRS, 0.05], [CRS, 0.2]], ...BOX, scene: [{ t: 'bag', z: 'auto' }] },
      'hårde 1-2 slag': { s: [[GD, 0.2], [GDb, 0.2], [GD, 0.12], [JAB, 0.04], [JAB, 0.15], [CRS2, 0.07], [CRS2, 0.28], [GD, 0.3]], ...BOX, scene: [{ t: 'bag', z: 'auto' }] },
      'uppercuts på sæk': { s: [[GD, 0.2], [GD, 0.14], [LUd, 0.06], [LUd, 0.12], [LUP, 0.04], [LUP, 0.18], [GD, 0.2], [GD, 0.14], [RUd, 0.06], [RUd, 0.12], [RUP, 0.04], [RUP, 0.2]], ...BOX, cam: camUp, scene: [{ t: 'bag', z: 'auto' }] },
      'dybe slag på sæk': { s: [[GD, 0.25], [GD, 0.18], [LVd, 0.08], [LVd, 0.13], [LVh, 0.05], [LVh, 0.16], [LVd, 0.2]], ...BOXH, cam: camBag, scene: [{ t: 'bag', z: 'auto' }] },
      'dybe hooks på sæk': { s: [[GD, 0.22], [DHd, 0.14], [DHd, 0.08], [DLm, 0.06], [DLh, 0.05], [DLh, 0.17], [DHd, 0.14], [DRm, 0.07], [DRh, 0.05], [DRh, 0.18], [DHd, 0.12], [GD, 0.2]], ...BOXB, scene: [{ t: 'bag', z: 'auto' }] },
      'hooks og uppercuts skiftevis på sæk': { s: [[GD, 0.14], [LHM, 0.07], [LHK, 0.05], [LHK, 0.15], [LUd, 0.12], [LUd, 0.06], [LUP, 0.04], [LUP, 0.16], [GD, 0.16], [GDb, 0.12], [RHM, 0.08], [RHK, 0.05], [RHK, 0.15], [RUd, 0.12], [RUd, 0.06], [RUP, 0.04], [RUP, 0.16]], ...BOXB, scene: [{ t: 'bag', z: 'auto' }] },
      'slip til siden': { s: [[GD, 0.2], [GDb, 0.16], [GD, 0.1], [SLR, 0.2], [SLR, 0.14], [GD, 0.2], [GDb, 0.16], [GD, 0.1], [SLL, 0.2], [SLL, 0.14]], ...BOXH, heltMed: true },
      'rul under': { s: [[SLR, 0.22], [RUa, 0.18], [RUb, 0.18], [SLL, 0.24], [SLL, 0.1], [RUb, 0.18], [RUa, 0.18], [SLR, 0.1]], ...BOXH, heltMed: true },
      'bagslag (backfist)': { s: [[GD, 0.25], [GDb, 0.2], [GD, 0.12], [BGm, 0.08], [BGS, 0.05], [BGS, 0.12], [GD, 0.25]], ...BOXH, cam: camBx, heltMed: true },
      'hurtige slag på sæk': { s: [[JABb, 0.03], [JABb, 0.08], [CRSb, 0.03], [CRSb, 0.08], [JABb, 0.03], [JABb, 0.08], [CRSb, 0.03], [CRSb, 0.08], [GD, 0.25], [GDb, 0.2]], ...BOXB, scene: [{ t: 'bag', z: BZ }] },
      'hårde 1-2 på sæk': { s: [[GD, 0.2], [GDb, 0.2], [GD, 0.12], [JAB, 0.04], [JAB, 0.15], [CRS2, 0.07], [CRS2, 0.28], [GD, 0.3]], ...BOXB, scene: [{ t: 'bag', z: 'auto' }] },
      'jab-cross-hook på sæk': { s: [[GD, 0.18], [GDb, 0.18], [GD, 0.11], [JABb, 0.03], [JABb, 0.13], [CRSb, 0.04], [CRSb, 0.16], [STPi, 0.12], [LHMi, 0.06], [LHKi, 0.04], [LHKi, 0.18], [GDi, 0.18], [STPo, 0.18]], ...BOXB, scene: [{ t: 'bag', z: BZ }] },
      'hook-cross på sæk': { s: [[STPo, 0.18], [GDi, 0.16], [LHMi, 0.06], [LHKi, 0.04], [LHKi, 0.16], [STPo, 0.12], [CRSb, 0.05], [CRSb, 0.2], [GD, 0.2], [GDb, 0.2]], ...BOXB, scene: [{ t: 'bag', z: BZ }] },
      'smadr sækken': { s: [[GD, 0.12], [JABb, 0.03], [JABb, 0.09], [CRSb, 0.04], [CRSb, 0.11], [STPi, 0.1], [LHMi, 0.05], [LHKi, 0.04], [LHKi, 0.1], [RUdi, 0.06], [RUPi, 0.04], [RUPi, 0.12], [LHMi, 0.05], [LHKi, 0.04], [LHKi, 0.12], [STPo, 0.12], [CRSb, 0.04], [CRSb, 0.14]], ...BOXB, scene: [{ t: 'bag', z: BZ }] },
      'konstante slag på sæk': { s: [[JABb, 0.03], [JABb, 0.13], [CRSb, 0.03], [CRSb, 0.13]], ...BOXB, scene: [{ t: 'bag', z: BZ }] },
      'hurtige fødder på stedet': { tip: true, s: [[run(1, HFo), 0.09], [run(-1, HFo), 0.09]], cam: cam34, armPole: [0.4, -1, -0.2], fist: 1 },
      'løb på stedet': { tip: true, s: [[run(1, LPo), 0.2], [run(-1, LPo), 0.2]], cam: cam34, armPole: back, fist: 0.85 },
      'hælspark': { tip: true, s: [[run(1, HSo), 0.2], [run(-1, HSo), 0.2]], cam: { p: [-3.2, 1.3, 1.2], t: [0, 0.9, 0] }, armPole: back, fist: 0.85, legPole: [0, -0.3, 1] },
      'stjernehop (star jump)': { arc: true, s: [[SJ0, 0.3], [SJ0, 0.22], [SJ1, 0.3], [SJ2, 0.4]], cam: camF, flat: true, legPole: [0.3, 0, 1], armPole: back },
      'planke med knæ til albue': { s: [[M0, 0.45], [MA, 0.3], [MA, 0.45], [M0, 0.45], [MB, 0.3], [MB, 0.45]], cam: camSide, legPole: [0, 0.25, 1], armPole: tuck },
      'spiderman-planke': { s: [[M0, 0.45], [SPD(1), 0.3], [SPD(1), 0.45], [M0, 0.45], [SPD(-1), 0.3], [SPD(-1), 0.45]], cam: { p: [-1.6, 1.8, 2.4], t: [0, 0.3, -0.5] }, legPole: [0, 0.25, 1], armPole: tuck },
      'planke walkout': { s: [[WOs, 0.4], [WOs, 0.7], [WOF, 0.3], [WOw(0.35, 1), 0.3], [WOw(0.7, -1), 0.35], [WOP, 0.5], [WOP, 0.35], [WOw(0.7, 1), 0.3], [WOw(0.35, -1), 0.35], [WOF, 0.3], [WOF, 0.7]], cam: { p: [-3.4, 1.6, 2.2], t: [0, 0.6, 0.4] }, armPole: tuck, legPole: [0, 0, 1], flat: true },
      'skulderblads-armbøjning (scapula push-up)': { s: [[SCU, 0.35], [SCU, 0.6], [SCD, 0.2], [SCD, 0.6]], cam: { p: [-2.0, 1.2, 1.4], t: [0, 0.4, -0.2] }, armPole: tuck },
      'pop squats': { s: [[POP0, 0.18], [POPa, 0.16], [POP1, 0.3], [POP1, 0.14], [POPa, 0.16]], cam: camF, flat: true, legPole: [0.6, 0, 1], armPole: [0.3, -0.5, -1] },
      'halv squathop': { s: [[HSa, 0.45], [HSa, 0.2], [HSt, 0.14], [{ ...HSf, e: 'lin' }, 0.16], [HSt, 0.32]], cam: { p: [-2.8, 1.4, 3.0], t: [0, 0.95, -0.1] }, legPole: [0.25, 0, 1], flat: true, armPole: [0.3, -0.5, -1] },
      'sumo squat': { s: [[SUS0, 0.4], [SUS0, 0.7], [SUS1, 0.4], [SUS1, 0.9]], cam: camF, legPole: [0.7, 0, 1], flat: true },
      'smal squat': { s: [[SMS0, 0.4], [SMS0, 0.8], [SMS1, 0.3], [SMS1, 0.9]], cam: { p: [-2.7, 1.3, 3.2], t: [0, 0.8, -0.1] }, legPole: [0.3, 0, 1], flat: true },
      'tåhævning': { s: [[TH_0, 0.5], [TH_1, 0.5], [TH_1, 0.6]], cam: { p: [-2.6, 1.0, 2.2], t: [0, 0.55, 0] }, flat: true, tip: true, armPole: back },
      'good mornings': { s: [[GM0, 0.4], [GM0, 0.9], [GM1, 0.3], [GM1, 0.9]], cam: { p: [-3.2, 1.3, 1.4], t: [0, 0.95, 0] }, flat: true, legPole: [0, 0, 1] },
      'rygbøjninger': { point: true, s: [[RB0, 0.8], [RB1, 0.5], [RB1, 0.8]], cam: { p: [-2.6, 1.4, 2.0], t: [0, 0.2, 0.3] }, mat: 0.0 },
      't-løft på maven': { point: true, s: [[TL0, 0.6], [TL1, 0.6], [TL1, 0.6]], cam: { p: [-1.8, 2.0, 2.2], t: [0, 0.2, 0.2] }, mat: 0.0, armPole: [0, -1, 0] },
      'swimmers (svømmer på maven)': { point: true, s: [[SWm0, 0.5], [sws(1), 0.6], [sws(1), 2.4], [SWm0, 0.5], [sws(-1), 0.6], [sws(-1), 2.4]].map(([q, d], i) => [q, [0.5, 2.4, 0.6, 0.5, 2.4, 0.6][i]]), cam: { p: [-2.6, 1.5, 2.0], t: [0, 0.2, 0.2] }, mat: 0.0 },
      'bagudhæv foroverbøjet med håndvægte': { s: [...arcK(BO, 0, 80, 0.8), [BO(80), 0.3], ...arcK(BO, 80, 0, 1.2), [BO(0), 0.25]], cam: { p: [-1.6, 1.6, 2.8], t: [0, 0.85, 0.1] }, db: 'b', flat: true, legPole: [0.2, 0, 1] },
      'triceps kickback med håndvægte': { s: [[KB(0), 0.7], [KB(1), 0.3], [KB(1), 0.9], [KB(0), 0.3]], cam: { p: [-2.9, 1.2, 1.0], t: [0, 0.85, 0] }, db: 'b', flat: true, legPole: [0.2, 0, 1] },
      'push press med håndvægte': { s: [[TH0, 0.5], [PP1, 0.25], [TH2, 0.6], [TH2, 0.7]], cam: { p: [-2.6, 1.35, 3.2], t: [0, 1.0, -0.1] }, db: 'b', flat: true, legPole: [0.25, 0, 1] },
      'russian twists med håndvægt': { s: [[RT(42), 0.55], [RT(42), 0.15], [RT(-42), 0.55], [RT(-42), 0.15]], cam: { p: [0.5, 2.1, 2.6], t: [0, 0.3, 0.1] }, legPole: up, armPole: [0.3, -1, 0], mat: 0.1, db: 'r', goblet: true },
      'woodchopper med håndvægt': { s: [[WCo(1, 0), 0.6], [WCo(1, 1), 0.3], [WCo(1, 1), 0.8], [WCo(1, 0), 0.3]], cam: camF, flat: true, db: 'r', goblet: true, legPole: [0.3, 0, 1] },
      'halo med håndvægt': { s: [...[0, 45, 90, 135, 180, 225, 270, 315].map(a => [{ ...HA(a), e: 'lin' }, 0.22]), [HA(0), 0.4], ...[-45, -90, -135, -180, -225, -270, -315].map(a => [{ ...HA(a), e: 'lin' }, 0.22]), [{ ...HA(0), e: 'lin' }, 0.4]], cam: { p: [-1.9, 1.7, 2.6], t: [0, 1.4, 0] }, flat: true, db: 'r', goblet: true },
      'etbens dødløft med håndvægt': { s: [[ED0, 0.4], [ED0, 0.9], [ED1, 0.4], [ED1, 0.9]], cam: { p: [-3.3, 1.35, 1.8], t: [0, 0.8, -0.2] }, db: 'r', flat: true, legPole: [0.2, 0, 1], armPole: back },
      'mavebøjning med pres over hovedet': { s: [[MP0, 0.7], [MP1, 0.35], [MP2, 0.5], [MP1, 0.7]], cam: camLie, db: 'b', legPole: up, mat: 0.05, flat: true },
      'isometrisk curl-hold i 90 grader': { s: [[IC(0), 1.5], [IC(-0.004), 1.5]], cam: camDb, db: 'b', flat: true, twist: -90 },
      'udfald med bicepscurl': { s: [[LSD, 0.45], [lunDE(1), 0.25], [lunCm(1), 0.22], [lunC(1), 0.22], [lunC(1), 0.25], [lunCm(1), 0.24], [lunDE(1), 0.24], [LSD, 0.45], [lunDE(-1), 0.25], [lunCm(-1), 0.22], [lunC(-1), 0.22], [lunC(-1), 0.25], [lunCm(-1), 0.24], [lunDE(-1), 0.24]], cam: { p: [-3.2, 1.3, 2.2], t: [0, 0.75, 0.4] }, db: 'b', dbSide: true, flat: true, twist: -90, armPole: back },
      'squathop med håndvægte': { s: [[SDH0, 0.4], [SDH1, 0.1], [SDH1, 0.22], [SDH2, 0.25], [SDH3, 0.3]], cam: { p: [-2.8, 1.4, 3.0], t: [0, 0.95, -0.1] }, legPole: [0.25, 0, 1], flat: true, db: 'b', twist: 90, armPole: back },
      'vægsquat': { s: [[WS(0), 1.6], [WS(-0.005), 1.6]], cam: { p: [-2.8, 1.2, 1.6], t: [0, 0.7, 0.1] }, legPole: [0, 0, 1], flat: true, scene: [{ t: 'wall', z: -0.255 }], mat: 99 },
      'sjip i almindeligt tempo': { s: [[SJl, 0.2], [SJa, 0.25]], rope: { per: 0.45, t0: 0.2 }, cam: { p: [-2.4, 1.4, 3.2], t: [0, 0.95, 0] }, tip: true, fist: 1, legPole: [0.2, 0, 1] },
      'sjip i hurtigt tempo': { s: [[SJl2, 0.14], [SJa2, 0.18]], rope: { per: 0.32, t0: 0.14 }, cam: { p: [-2.4, 1.4, 3.2], t: [0, 0.95, 0] }, tip: true, fist: 1, legPole: [0.2, 0, 1] },
      'sjip i roligt tempo': { s: [[SJl, 0.28], [SJa2, 0.32]], rope: { per: 0.6, t0: 0.28 }, cam: { p: [-2.4, 1.4, 3.2], t: [0, 0.95, 0] }, tip: true, fist: 1, legPole: [0.2, 0, 1] },
      'sjip baglæns': { s: [[SJl, 0.2], [SJa, 0.25]], rope: { per: 0.45, t0: 0.2, dir: -1 }, cam: { p: [-2.4, 1.4, 3.2], t: [0, 0.95, 0] }, tip: true, fist: 1, legPole: [0.2, 0, 1] },
      'dobbeltsjip': { s: [[DJl, 0.25], [DJa, 0.3]], rope: { per: 0.275, t0: 0.1125 }, cam: { p: [-2.4, 1.4, 3.2], t: [0, 0.95, 0] }, tip: true, fist: 1, legPole: [0.2, 0, 1] },
      'sjip med høje knæløft': { tip: true, s: [[rr(run(1, HKo)), 0.22], [rr(run(-1, HKo)), 0.22]], rope: { per: 0.22, t0: 0 }, cam: { p: [-2.6, 1.4, 3.0], t: [0, 0.95, 0] }, fist: 1 },
      'sjip med hælspark': { tip: true, s: [[rr(run(1, HSo)), 0.22], [rr(run(-1, HSo)), 0.22]], rope: { per: 0.22, t0: 0 }, cam: { p: [-3.0, 1.4, 2.0], t: [0, 0.95, 0] }, fist: 1, legPole: [0, -0.3, 1] },
      'sjip på ét ben': { s: [[OB(0), 0.2], [OB(1), 0.25]], rope: { per: 0.45, t0: 0.2 }, cam: { p: [-2.8, 1.4, 2.6], t: [0, 0.95, 0] }, tip: true, fist: 1, legPole: [0.2, 0, 1] },
      'boksersjip': { s: [[BXs(1, 0), 0.12], [BXs(1, 1), 0.06], [BXs(-1, 0), 0.12], [BXs(-1, 1), 0.06]], rope: { per: 0.18, t0: 0.15 }, cam: { p: [-2.4, 1.4, 3.2], t: [0, 0.95, 0] }, tip: true, fist: 1, legPole: [0.2, 0, 1] },
      'sjip med sprede og samle': { s: [[SJl, 0.2], [SJaw, 0.25], [SJw, 0.2], [SJaw, 0.25]], rope: { per: 0.45, t0: 0.2 }, cam: { p: [-1.6, 1.4, 3.4], t: [0, 0.95, 0] }, tip: true, fist: 1, legPole: [0.3, 0, 1] },
      'sjip ski': { s: [[SKI(0.1, 0), 0.2], [SKI(0, 1), 0.25], [SKI(-0.1, 0), 0.2], [SKI(0, 1), 0.25]], rope: { per: 0.45, t0: 0.2 }, cam: { p: [-1.6, 1.4, 3.4], t: [0, 0.95, 0] }, tip: true, fist: 1, legPole: [0.2, 0, 1] },
      'sjip med krydsede arme': { s: [[SJl, 0.2], [SJa, 0.25], [SJlx, 0.2], [SJax, 0.25]], rope: { per: 0.45, t0: 0.2 }, cam: { p: [-1.8, 1.5, 3.4], t: [0, 0.95, 0] }, tip: true, fist: 1, legPole: [0.2, 0, 1] },
      'sjip i firkant': { s: [[mv(SJl, 0, 0.12), 0.2], [mv(SJa, 0.06, 0.06), 0.25], [mv(SJl, 0.12, 0), 0.2], [mv(SJa, 0.06, -0.06), 0.25], [mv(SJl, 0, -0.12), 0.2], [mv(SJa, -0.06, -0.06), 0.25], [mv(SJl, -0.12, 0), 0.2], [mv(SJa, -0.06, 0.06), 0.25]], rope: { per: 0.45, t0: 0.2 }, cam: { p: [-2.0, 2.0, 3.2], t: [0, 0.8, 0] }, tip: true, fist: 1, legPole: [0.2, 0, 1] },
      'bøjet roning med power bar': { s: [[BRW(0), 0.7], [BRW(1), 0.3], [BRW(1), 0.9], [BRW(0), 0.3]], cam: { p: [-2.8, 1.25, 1.8], t: [0, 0.8, 0] }, bar: true, flat: true, legPole: [0.2, 0, 1], armPole: [0.3, 0, -1] },
      'skulderpres med power bar': { s: [[BP0, 0.5], [BP1, 0.3], [BP1, 0.9], [BP0, 0.3]], cam: { p: [-2.8, 1.5, 3.4], t: [0, 1.15, 0] }, bar: true, flat: true },
      'curl med power bar': { s: [[BC0, 0.5], [BC1, 0.25], [BC1, 0.9], [BC0, 0.25]], cam: camBar, bar: 'u', flat: true },
      'pres frem med power bar': { s: [[PF0, 0.5], [PF1, 0.35], [PF1, 0.8], [PF0, 0.35]], cam: { p: [-2.9, 1.4, 1.9], t: [0, 1.1, 0.2] }, bar: true, flat: true },
      'thruster med medicinbold': { arc: true, swing: true, s: [[MT0, 0.4], [MT1, 0.8], [MT1, 0.15], [MT2, 0.6], [MT2, 0.25], [MT0, 0.5]], cam: { p: [-2.8, 1.5, 3.4], t: [0, 1.1, 0] }, ball: true, flat: true, legPole: [0.3, 0, 1] },
      'medicinbold-slam': { arc: true, swing: true, s: [[MS0, 0.3], [MSb, 0.12], [MSr, 0.12], [MS1, 0.25], [MSq, 0.2], [MSq, 0.15], [MSc, 0.45]], cam: { p: [-3.6, 1.7, 3.0], t: [0, 1.0, 0.15] }, ball: true,
        ballFly: { a: 0.48, b: 1.02, k: [[0.48, 0, 0.92, 0.42], [0.58, 0, 0.125, 0.48, 'i'], [0.68, 0, 0.27, 0.38, 'o'], [0.78, 0, 0.125, 0.30, 'i'], [1.02, 0, 0.125, 0.30]] }, /* bolden slippes, rammer gulvet, hopper én gang og ligger stille, til den samles op */ flat: true, legPole: [0.3, 0, 1] },
      'hop-hop-squat': { arc: true, s: [[HHl, 0.14], [HHa, 0.14], [HHl, 0.14], [HHa, 0.14], [HHl, 0.25], [HHs, 0.45], [HHs, 0.15], [HHl, 0.4]], cam: camF, flat: true, legPole: [0.3, 0, 1], fist: 0.85 },
      'armbøjninger på ét ben': { s: [[p1b(thTop, 6, 1), 0.4], [p1b(plankAt(0.31, ANK), -2, 1), 1.0], [p1b(thTop, 6, 1), 0.75], [p1b(thTop, 6, -1), 0.4], [p1b(plankAt(0.31, ANK), -2, -1), 1.0], [p1b(thTop, 6, -1), 0.75]], cam: camSide, armPole: tuck },
      'v-crunch med hænderne i gulvet': { s: [[VC0, 0.6], [VC1, 0.5], [VC1, 0.4]], fing: 1, cam: camLie, legPole: up, armPole: [0, 0, -1], mat: 0.15 },
      'klap under benene': { s: [[KU0, 0.5], [KUmr, 0.3], [KU1, 0.25], [KU1, 0.2], [KUmr, 0.25], [KU0, 0.5], [KUml, 0.3], [KU2, 0.25], [KU2, 0.2], [KUml, 0.25]], cam: camLie, legPole: up, mat: 0.1 },
      'hoftebøjerstræk i knæstående udfald': { s: [[HFK(0), 1.2], [HFK(1), 1.5], [HFK(1), 0.6]], kneel: true, cam: { p: [-3.0, 1.2, 1.4], t: [0, 0.5, 0.1] }, flat: true, legPole: [0, 0, 1] },
      'dips på skammel med strakte ben': { s: [[DPS(0), 0.6], [DPS(1), 0.9], [DPS(0), 0.6]], scene: [{ t: 'stool', x: 0, z: DPZ + 0.05, w: 0.5, h: STH }], handOn: STH, fing: 1, cam: { p: [-3.3, 1.35, -0.8], t: [0, 0.5, 0.1] }, armPole: [0, 0, -1], mat: 0.5 },
      'dive bomber': { s: [[DVa, 0.6], [DVb, 0.45], [DVc, 0.35], [DVd, 0.7], [DVc, 0.35], [DVb, 0.45]], cam: { p: [-3.0, 1.2, 0.8], t: [0, 0.4, -0.4] }, armPole: [0.6, 0, -1], legPole: [0, -1, 0] /* knæskallen mod gulvet, så fodballen står på måtten */ },
      'planke med arm-reach': { s: [[TAPB, 0.4], [reachA(1), 0.4], [reachA(1), 0.6], [TAPB, 0.4], [reachA(-1), 0.4], [reachA(-1), 0.6]], cam: { p: [-2.2, 1.3, 2.3], t: [0, 0.3, -0.5] }, armPole: tuck },
      'sideplanke med hofteløft': { s: [[SPx(0.4), 0.5], [SPx(0.20), 0.8], [SPx(0.20), 0.2], [SPx(0.4), 0.8]], cam: { p: [1.0, 1.5, 2.8], t: [-0.2, 0.3, 0] }, mat: 0, matX: -0.2, matRot: true },
      'knæ til brystet liggende': { s: [[KTB(0), 0.9], [KTB(10), 0.9]], cam: camLie, mat: 0.05, armPole: [1, 0, 0] },
      'hoftecirkler stående': { s: [[HC(0), 0.4], [HC(60), 0.4], [HC(120), 0.4], [HC(180), 0.4], [HC(240), 0.4], [HC(300), 0.4]], cam: camF, flat: true, armPole: [1, 0, -0.3] },
      'y-t-w-løft på maven': { point: true, s: [[YD, 0.4], [YU, 0.5], [YU, 0.3], [YD, 0.4], [TD, 0.4], [TU, 0.5], [TU, 0.3], [TD, 0.4], [WD, 0.4], [WU, 0.5], [WU, 0.3], [WD, 0.4]], cam: { p: [-2.4, 2.0, 2.4], t: [0, 0.2, 0.2] }, mat: 0.0 },
      'gyngestol i planke': { s: [[GY(0), 0.6], [GY(1), 1.0], [GY(1), 0.3], [GY(0), 1.0]], cam: { p: [-2.6, 1.2, 1.6], t: [0, 0.35, -0.5] }, armPole: tuck },
      'bulgarsk split squat': { s: [[BS(0), 0.5], [BS(1), 1.0], [BS(1), 0.2], [BS(0), 0.8]], scene: [{ t: 'stool', x: -0.12, z: BUZ, w: 0.45, h: BUH, d: 0.35 }], kneel: true, kneelH: BUH, cam: { p: [-2.9, 1.3, 1.8], t: [0, 0.7, -0.15] }, flat: true, legPole: [0, 0, 1], armPole: back },
      'toyotas (squat-strækhop)': { arc: true, swing: true, s: [[TY0, 0.3], [TY0, 0.28], [TY1, 0.32], [SJ2, 0.4]], cam: camF, flat: true, legPole: [0.3, 0, 1] },
      'vægglid (wall slide)': { s: [[WSL(0), 1.0], [WSL(1), 0.3], [WSL(1), 1.0], [WSL(0), 0.3]], scene: [{ t: 'wall', z: WSZ }], mat: 99, cam: { p: [-2.0, 1.6, 3.2], t: [0, 1.2, 0] }, flat: true, armPole: [1, 0, -1] },
      "farmer's walk med håndvægte": { s: [[FW(1), 0.38], [FW(-1), 0.38]], db: 'b', cam: cam34, armPole: back, flat: true },
      'mavevip': { s: [[MV0, 0.22], [MV1, 0.22]], cam: camLie, legPole: up, armPole: [1, 0.1, 0], mat: 0.05, flat: true },
      'sideplanke': { s: [[SPL(0), 1.3], [SPL(0.008), 1.3]], cam: { p: [1.0, 1.5, 2.8], t: [-0.2, 0.3, 0] }, mat: 0, matX: -0.2, matRot: true },
      'superman-hold': { point: true, s: [[SMH, 1.4], [{ ...SMH, p: [SMH.p[0], SMH.p[1] + 0.006, SMH.p[2]] }, 1.4]].map(([q, d]) => [q, d]), cam: { p: [-3.3, 1.5, 1.3], t: [0, 0.2, 0.15] }, mat: 0.0 },
      'barnets stilling': { s: [[CP(0), 1.6], [CP(0.012), 1.6]], cam: { p: [-2.4, 1.2, 1.6], t: [0, 0.2, 0.3] }, legPole: [0, 0, 1], mat: 0.2, kneel: true },
      'militærpres med kropsvægt (pike push-up)': { s: [[PK0, 0.35], [PK0, 0.7], [PK1, 0.15], [PK1, 0.7]], cam: { p: [-2.7, 1.3, 1.6], t: [0, 0.45, -0.3] }, armPole: [0.6, 0, -1], legPole: [0, 0, 1], mat: -0.3, toes: true },
      'eksplosive armbøjninger': { s: [[PTOP, 0.3], [PTOP, 0.75], [PBOT, 0.12], [PBOT, 0.26], [PTOP, 0.14], [PAIR, 0.2], [PLAND, 0.22], [mix(PTOP, PBOT, 0.45), 0.42]] /* sænk roligt, pres eksplosivt op, slip, land blødt */, cam: camSide, armPole: tuck },
      'armcirkler': { s: [[AC(0), 0.12], [AC(90), 0.12], [AC(180), 0.12], [AC(270), 0.12]], cam: camF, flat: true, armPole: [0, 0.2, -1] },
      'sidehop': { s: [[SHL(-0.22), 0.14], [SHA, 0.16], [SHL(0.22), 0.14], [SHA, 0.16]], fist: 0.85, cam: camF, flat: true, armPole: back },
      'bjørnegang': { s: [[BGW(1, -1), 0.3], [BGW(0, 0, false, true), 0.3], [BGW(-1, 1), 0.3], [BGW(0, 0, true, false), 0.3]], cam: { p: [-2.8, 1.4, 1.9], t: [0, 0.4, -0.2] }, armPole: [0.3, 0, -1], legPole: [0, 0, 1], mat: -0.2 },
      'butterfly sit-ups': { arc: true, s: [[BF0, 0.4], [BFm, 0.35], [BFh, 0.3], [BFr, 0.25], [BF1, 0.45], [BFr, 0.25], [BFh, 0.3], [BFm, 0.4]], cam: camLie, mat: 0, flat: true },
      'benkredse liggende': { s: LCS, legPole: [0, 1, 0], cam: { p: [-1.4, 1.6, 2.6], t: [0, 0.3, 0.1] }, mat: 0.1 },
      'mavebøjninger med ben i 90 grader': { s: [[C90a, 0.6], [C90b, 0.25], [C90b, 0.6]], cam: camLie, legPole: up, armPole: [1, 0.2, 0], mat: 0.05 },
      'liggende bøjet benløft': { s: [[BB0, 0.8], [BB1, 0.35], [BB1, 1.2]], cam: camLie, legPole: up, mat: 0.15 },
      'hoftepres med ben lodret (heels to heaven)': { s: [[HH0, 0.6], [HH1, 0.3], [HH1, 0.9]], cam: camLie, mat: 0.05 },
      'frøløft liggende': { s: [[FRd, 0.4], [FRa, 0.55], [FRb, 0.6], [FRc, 0.5], ...arcK(a => LY({ ...LEGS(a) }), 86, 7, 1.8)] /* bøj ud i frøstilling, træk knæene op, pres hælene mod loftet, sænk de strakte ben langsomt */, cam: camLie, legPole: [0, 1, -0.3], mat: 0.15 },
      'dyb squat-hvil': { s: [[DS(0), 1.6], [DS(0.012), 1.6]], cam: { p: [-1.8, 1.3, 3.0], t: [0, 0.6, 0] }, flat: true },
      'etbens squat (pistol)': { s: [[PS0, 0.4], [PS1, 1.0], [PS1, 0.5], [PS0, 0.9]], cam: { p: [-3.0, 1.3, 2.4], t: [0, 0.8, 0.2] }, legPole: [0.2, 0, 1], flat: true, armPole: back },
      'l-hold': { s: [[LH(0), 1.2], [LH(0.008), 1.2]], cam: { p: [-2.7, 1.1, 1.9], t: [0, 0.35, 0.3] }, armPole: [0, 0, -1], mat: 0.2 },
      'bicepscurl med håndvægte': { s: [[CU0, 0.5], [CU1, 0.25], [CU1, 0.9], [CU0, 0.25]], cam: camDb, db: 'b', flat: true, twist: -90 },
      'hammercurl': { s: [[CU0, 0.5], [CU1, 0.25], [CU1, 0.9], [CU0, 0.25]], cam: camDb, db: 'b', flat: true },
      'skulderpres med håndvægte': { s: [[SP0, 0.5], [SP1, 0.3], [SP1, 1.0], [SP0, 0.3]], cam: camDb, db: 'b', flat: true },
      'sideløft med håndvægte': { s: [...arcK(LRa, 6, 88, 0.8), [LRa(88), 0.35], ...arcK(LRa, 88, 6, 1.3), [LRa(6), 0.25]], cam: camDb, db: 'b', flat: true, armPole: [0, 0.3, -1] },
      'thrusters': { s: [[TH0, 0.4], [TH1, 0.3], [TH1, 0.6], [TH2, 0.5]], cam: { p: [-2.6, 1.35, 3.2], t: [0, 1.0, -0.1] }, db: 'b', flat: true, legPole: [0.25, 0, 1] },
      'foroverbøjet roning med håndvægte': { s: [[RW(0), 0.7], [RW(1), 0.3], [RW(1), 0.9], [RW(0), 0.3]], cam: { p: [-2.8, 1.25, 1.6], t: [0, 0.8, 0] }, db: 'b', flat: true, legPole: [0.2, 0, 1], armPole: [0.2, 0, -1] },
      'dødløft med håndvægte': { s: [[DL0, 0.5], [DL1, 0.4], [DL1, 1.1], [DL0, 0.4]], cam: { p: [-3.3, 1.35, 2.1], t: [0, 0.9, 0] }, db: 'b', flat: true,  twist: 90, legPole: [0.2, 0, 1], armPole: back },
      'udfald med håndvægte': { s: [[LSD, 0.45], [lunD(1), 0.25], [lunD(1), 0.55], [LSD, 0.45], [lunD(-1), 0.25], [lunD(-1), 0.55]], cam: { p: [-3.2, 1.3, 2.2], t: [0, 0.75, 0.4] }, db: 'b', dbSide: true, twist: 90, flat: true, armPole: back },
      'gulvpres med håndvægte': { s: [[GP1, 0.7], [GP0, 0.3], [GP0, 0.9], [GP1, 0.3]], cam: camLie, db: 'b', legPole: up, mat: 0.05, flat: true },
      'etarms sving med håndvægt': { s: [[SW0, 0.25], [SWm, 0.25], [SW1, 0.45], [SWm, 0.25]], cam: { p: [-2.9, 1.3, 2.0], t: [0, 0.9, 0.1] }, db: 'r', flat: true, legPole: [0.3, 0, 1], armPole: back },
      'mavebøjninger': { s: [[CR0, 0.7], [CR1, 0.3], [CR1, 0.7]], cam: camLie, legPole: up, armPole: [1, 0.1, 0], mat: 0.05, flat: true },
      'hofteløft (glute bridge)': { s: [[BR0, 0.7], [BR1, 0.5], [BR1, 0.7]], cam: camLie, legPole: up, mat: 0.05, flat: true },
      'benløft': { s: [...arcK(a => LY({ ...LEGS(a) }), 1, 86, 0.9), [BL1, 0.3], ...arcK(a => LY({ ...LEGS(a) }), 86, 1, 1.3)], cam: camLie, mat: 0.15 },
      'sakse': { s: [[SA1, 0.22], [SA2, 0.22]], cam: camLie, mat: 0.15 },
      'ben 10 cm over gulvet': { s: [[B10, 1.2], [B10b, 1.2]], cam: camLie, mat: 0.15 },
      'cykelcrunch (bicycles)': { s: [[bike(1), 0.45], [bike(-1), 0.45]], cam: camLie, legPole: up, armPole: [1, 0.2, 0], mat: 0.1 },
      'russian twists': { s: [[RT(42), 0.5], [RT(42), 0.15], [RT(-42), 0.5], [RT(-42), 0.15]], fist: 0.7, cam: { p: [0.5, 2.1, 2.6], t: [0, 0.3, 0.1] }, legPole: up, armPole: [0.3, -1, 0], mat: 0.1 },
      'v-hold': { s: [[VH, 1.1], [VH2, 1.1]], cam: camLie, armPole: [0.3, -1, 0], mat: 0.1 },
      'v-ups': { swing: 0.55, s: [[VU0, 0.5], [VU1, 0.15], [VU1, 0.6]], cam: camLie, armPole: [0.3, -1, 0], mat: 0.05 },
      'hollow hold': { s: [[HH, 1.2], [HH2, 1.2]], cam: camLie, mat: 0.05 },
      'hollow rocks': { s: [[HR1, 0.4], [HR2, 0.4]], cam: camLie, mat: 0.05 },
      'dead bug': { s: [[DB0, 0.55], [DBR, 0.3], [DBR, 0.55], [DB0, 0.55], [DBL, 0.3], [DBL, 0.55]], cam: camLie, legPole: up, mat: 0.05 },
      'hæl-taps': { s: [[HT(1), 0.45], [HT(-1), 0.45]], cam: { p: [-1.4, 1.6, 2.4], t: [0, 0.25, 0] }, legPole: up, mat: 0.05, flat: true },
      'omvendt crunch': { s: [[OC0, 0.6], [OC1, 0.2], [OC1, 0.8]], cam: camLie, legPole: up, mat: 0.05 },
      'toe touch': { s: [[TT0, 0.6], [TT1, 0.2], [TT1, 0.6]], cam: camLie, legPole: [0, 0.3, -1], armPole: [0.3, -1, 0], mat: 0.05 },
      'liggende knæløft': { s: [[LK0, 0.8], [LK1, 0.4], [LK1, 1.1]], cam: camLie, legPole: up, mat: 0.1 },
      'vinduesviskere': { s: [[VW(0), 0.7], [VW(50), 0.3], [VW(50), 0.7], [VW(0), 0.7], [VW(-50), 0.3], [VW(-50), 0.7]], cam: { p: [-0.6, 2.4, 2.6], t: [0, 0.3, -0.1] }, mat: 0.05 },
      'supermans': { point: true, s: [[SM0, 0.6], [SM1, 1.2], [SM1, 0.6]], cam: { p: [-3.3, 1.5, 1.3], t: [0, 0.2, 0.15] }, mat: 0.0 },
      'in-outs (siddende knæ-tuck)': { s: [[IO0, 0.5], [IO1, 0.5]], fing: 1, cam: camLie, legPole: up, armPole: [0, 0, -1], mat: 0.15 },
      'smal armbøjning': { s: [[NTOP, 0.35], [NTOP, 1.1], [NBOT, 0.12], [NBOT, 0.75]], cam: camSide, armPole: [0.12, 0.25, -1] },
      'planke med skulderklap': { s: [[TAPB, 0.2], [tap(1), 0.3], [TAPB, 0.25], [tap(-1), 0.3]], cam: { p: [-2.2, 1.3, 2.3], t: [0, 0.3, -0.5] }, free: false, armPole: tuck },
      'plank jacks': { s: [[PJ(FX, 0), 0.14], [PJ(0.2, 0.05), 0.14], [PJ(0.33, 0), 0.14], [PJ(0.2, 0.05), 0.14]], cam: { p: [-2.2, 1.3, 2.3], t: [0, 0.3, -0.5] }, armPole: tuck },
      'halv burpee': { arc: true, s: [[stand, 0.3], [crouch, 0.25], [crouch, 0.15], [air1, 0.15], [PTOP, 0.2], [PTOP, 0.3], [air1, 0.15], [crouch, 0.3]], cam: { p: [-4.4, 1.7, 3.4], t: [0, 1.0, -0.6] }, armPole: tuck, legPole: [0, -0.3, 1], flat: true },
      'spraldemænd': { s: [[J0, 0.12], [J1, 0.14], [J2, 0.16], [J1, 0.14]], cam: camF, flat: true, armPole: back },
      'høje knæ': { tip: true, s: [[run(1, HKo), 0.17], [run(-1, HKo), 0.17]], fist: 0.85, cam: cam34, armPole: back },
      'spurt på stedet': { arc: true, tip: true, s: [[run(1, SPo), 0.12], [run(-1, SPo), 0.12]], fist: 0.85, cam: cam34, armPole: back },
      'jog': { tip: true, s: [[run(1, JGo), 0.24], [run(-1, JGo), 0.24]], fist: 0.85, cam: cam34, armPole: back },
      'stående knæløft (march)': { s: [[run(1, MAo), 0.5], [MST, 0.35], [run(-1, MAo), 0.5], [MST, 0.35]], fist: 0.85, cam: cam34, flat: true, armPole: back },
      'squathop': { arc: true, swing: true, s: [[SH0, 0.4], [SH1, 0.1], [SH1, 0.22], [SH2, 0.25], [SH3, 0.3]], fist: 0.85, cam: { p: [-2.8, 1.4, 3.0], t: [0, 0.95, -0.1] }, legPole: [0.25, 0, 1], flat: true, armPole: back },
      'tuck jump': { arc: true, swing: true, s: [[TJ0, 0.28], [TJ1, 0.12], [TJ2, 0.18], [TJ1, 0.16], [TJ0, 0.2]], fist: 0.85, cam: { p: [-2.8, 1.4, 3.0], t: [0, 0.95, -0.1] }, flat: true, armPole: back },
      'udfald frem (lunges)': { s: [[LS, 0.45], [lun(1), 0.25], [lun(1), 0.55], [LS, 0.45], [lun(-1), 0.25], [lun(-1), 0.55]], cam: { p: [-3.2, 1.3, 2.2], t: [0, 0.75, 0.4] }, flat: true, armPole: back },
      'springudfald': { s: [[sl(1), 0.2], [sla(1), 0.22], [sl(-1), 0.2], [sla(-1), 0.22]], fist: 0.85, cam: { p: [-3.0, 1.3, 2.0], t: [0, 0.8, 0] }, flat: true, armPole: back },
      'sidesquat': { s: [[SSM, 0.5], [ssq(1), 0.45], [ssq(1), 0.5], [SSM, 0.5], [ssq(-1), 0.45], [ssq(-1), 0.5]], cam: camF, legPole: [0.3, 0, 1], flat: true, armPole: back },
      'sideudfald': { s: [[SUM, 0.45], [sud(1), 0.35], [sud(1), 0.5], [SUM, 0.45], [sud(-1), 0.35], [sud(-1), 0.5]], cam: camF, legPole: [0.3, 0, 1], flat: true, armPole: back },
      'halv squat': { s: [[STOP, 0.4], [STOP, 0.6], [HB, 0.2], [HB, 0.7]], cam: { p: [-2.7, 1.3, 3.2], t: [0, 0.85, -0.1] }, legPole: [0.25, 0, 1], flat: true, armPole: back },
      'fuld squat': { s: [[STOP, 0.4], [STOP, 0.8], [FB, 0.5], [FB, 1.0]], cam: { p: [-2.7, 1.3, 3.2], t: [0, 0.8, -0.1] }, legPole: [0.25, 0, 1], flat: true, armPole: back },
      'skaters': { s: [[sk(1), 0.3], [SKA, 0.18], [sk(-1), 0.3], [SKA, 0.18]], fist: 0.85, cam: camF, armPole: back },
      'lige slag': { s: [[GD, 0.16], [GDb, 0.16], [GD, 0.11], [JAB, 0.04], [JAB, 0.15], [GD, 0.16], [GDb, 0.16], [GD, 0.12], [CRS, 0.05], [CRS, 0.2]], ...BOX, scene: [{ t: 'bag', z: 'auto' }] },
      'hooks': { s: [[GD, 0.16], [GDb, 0.16], [GD, 0.08], [LHM, 0.07], [LHK, 0.05], [LHK, 0.17], [GD, 0.16], [GDb, 0.16], [GD, 0.08], [RHM, 0.08], [RHK, 0.05], [RHK, 0.19]], ...BOXH, cam: camBag, scene: [{ t: 'bag', z: 'auto' }] },
      'uppercuts': { s: [[GD, 0.2], [GD, 0.14], [LUd, 0.06], [LUd, 0.12], [LUP, 0.04], [LUP, 0.18], [GD, 0.2], [GD, 0.14], [RUd, 0.06], [RUd, 0.12], [RUP, 0.04], [RUP, 0.2]], ...BOX, cam: camUp, scene: [{ t: 'bag', z: 'auto' }] },
      'dybe slag': { s: [[GD, 0.25], [GD, 0.18], [LVd, 0.08], [LVd, 0.13], [LVh, 0.05], [LVh, 0.16], [LVd, 0.2]], ...BOXH, cam: camBag, scene: [{ t: 'bag', z: 'auto' }] },
      'armbøjninger': { s: [[PTOP, 0.35], [PTOP, 1.1], [PBOT, 0.12], [PBOT, 0.75]], cam: camSide, armPole: tuck },
      'planke': { s: [[pl(0), 1.6], [pl(0.006), 1.6]], cam: { p: [-2.5, 0.9, 1.7], t: [0, 0.25, -0.5] }, armPole: [0, -1, 0] },
      'squats': { s: [[STOP, 0.4], [STOP, 0.6], [SMID, 0.6], [SBOT, 0.2], [SBOT, 0.9]], cam: { p: [-2.7, 1.3, 3.2], t: [0, 0.85, -0.1] }, legPole: [0.25, 0, 1], flat: true },
      'mountain climbers': { s: [[MA, 0.16], [M1, 0.12], [MB, 0.16], [M2, 0.12]], cam: camSide, legPole: [0, 0.25, 1], armPole: tuck },
      'burpees': { arc: true, swing: true, s: [[stand, 0.3], [crouch, 0.25], [crouch, 0.15], [air1, 0.15], [PTOP, 0.2], [PTOP, 0.45], [PBOT, 0.1], [PBOT, 0.35], [PTOP, 0.15], [air1, 0.15], [crouch, 0.3], [jump, 0.3], [land, 0.3]], cam: { p: [-4.4, 1.7, 3.4], t: [0, 1.0, -0.6] }, armPole: tuck, legPole: [0, -0.3, 1], flat: true },
    };
  }
  const NAMES = ['lige slag på sæk', 'hooks på sæk', 'spurt på sæk', 'kombinationer på sæk', 'skyggeboksning', 'step-up på skammel', 'dips på skammel', 'goblet squat', 'planke-roning (renegade row)', 'sideplanke', 'superman-hold', 'barnets stilling', 'militærpres med kropsvægt (pike push-up)', 'eksplosive armbøjninger', 'armcirkler', 'sidehop', 'bjørnegang', 'butterfly sit-ups', 'benkredse liggende', 'mavebøjninger med ben i 90 grader', 'liggende bøjet benløft', 'hoftepres med ben lodret (heels to heaven)', 'frøløft liggende', 'dyb squat-hvil', 'etbens squat (pistol)', 'l-hold', 'bicepscurl med håndvægte', 'hammercurl', 'skulderpres med håndvægte', 'sideløft med håndvægte', 'thrusters', 'foroverbøjet roning med håndvægte', 'dødløft med håndvægte', 'udfald med håndvægte', 'gulvpres med håndvægte', 'etarms sving med håndvægt', 'mavebøjninger', 'hofteløft (glute bridge)', 'benløft', 'sakse', 'ben 10 cm over gulvet', 'cykelcrunch (bicycles)', 'russian twists', 'v-hold', 'v-ups', 'hollow hold', 'hollow rocks', 'dead bug', 'hæl-taps', 'omvendt crunch', 'toe touch', 'liggende knæløft', 'vinduesviskere', 'supermans', 'in-outs (siddende knæ-tuck)', 'smal armbøjning', 'planke med skulderklap', 'plank jacks', 'halv burpee', 'armbøjninger', 'squats', 'planke', 'mountain climbers', 'burpees', 'spraldemænd', 'høje knæ', 'spurt på stedet', 'jog', 'stående knæløft (march)', 'squathop', 'tuck jump', 'udfald frem (lunges)', 'springudfald', 'sidesquat', 'sideudfald', 'halv squat', 'fuld squat', 'skaters', 'lige slag', 'hooks', 'uppercuts', 'dybe slag', 'bagudfald', 'superman-træk på gulvet', 'hofteløft-hold', 'armbøjnings-hold halvvejs nede', 'armbøjninger på knæ', 'brede armbøjninger', 'diamant-armbøjninger', 'squat-hold', 'squat med pause i bund', 'squat med håndvægte', 'frontløft', 'lige slag med vægte', 'jab-cross', 'hårde 1-2 slag', 'konstante slag på sæk', 'hurtige fødder på stedet', 'løb på stedet', 'hælspark', 'stjernehop (star jump)', 'planke med knæ til albue', 'spiderman-planke', 'planke walkout', 'skulderblads-armbøjning (scapula push-up)', 'pop squats', 'halv squathop', 'sumo squat', 'smal squat', 'tåhævning', 'good mornings', 'rygbøjninger', 't-løft på maven', 'swimmers (svømmer på maven)', 'bagudhæv foroverbøjet med håndvægte', 'triceps kickback med håndvægte', 'push press med håndvægte', 'russian twists med håndvægt', 'woodchopper med håndvægt', 'halo med håndvægt', 'etbens dødløft med håndvægt', 'mavebøjning med pres over hovedet', 'isometrisk curl-hold i 90 grader', 'udfald med bicepscurl', 'squathop med håndvægte', 'vægsquat', 'sjip i almindeligt tempo', 'sjip i hurtigt tempo', 'sjip i roligt tempo', 'sjip baglæns', 'dobbeltsjip', 'sjip med høje knæløft', 'sjip med hælspark', 'sjip på ét ben', 'boksersjip', 'sjip med sprede og samle', 'sjip ski', 'sjip med krydsede arme', 'sjip i firkant', 'bøjet roning med power bar', 'skulderpres med power bar', 'curl med power bar', 'pres frem med power bar', 'thruster med medicinbold', 'medicinbold-slam', 'hop-hop-squat', 'armbøjninger på ét ben', 'v-crunch med hænderne i gulvet', 'klap under benene', 'hoftebøjerstræk i knæstående udfald', 'dips på skammel med strakte ben', 'dive bomber', 'planke med arm-reach', 'sideplanke med hofteløft', 'knæ til brystet liggende', 'hoftecirkler stående', 'y-t-w-løft på maven', 'gyngestol i planke', 'bulgarsk split squat', 'toyotas (squat-strækhop)', 'vægglid (wall slide)', 'mavevip', "farmer's walk med håndvægte", 'hurtige slag på sæk', 'hårde 1-2 på sæk', 'jab-cross-hook på sæk', 'hook-cross på sæk', 'smadr sækken', 'uppercuts på sæk', 'dybe slag på sæk', 'dybe hooks på sæk', 'hooks og uppercuts skiftevis på sæk', 'slip til siden', 'rul under', 'bagslag (backfist)'].concat(typeof HQNYE === 'undefined' ? [] : Object.keys(HQNYE));

  /* ---------- three.js og modellen ---------- */
  /* Tungt arbejde deles i små bidder, så siden ikke går i stå, mens figuren gøres klar: en generator køres højst ca. 8 ms ad gangen */
  const pust = () => document.hidden ? null : new Promise(r => setTimeout(r));
  async function bidder(gen) { let t = performance.now(); for (;;) { const r = gen.next(); if (r.done) return r.value; if (performance.now() - t > 8) { await pust(); t = performance.now(); } } }
  let fejl = false;
  async function load() {
    if (R) return R; if (busy) return busy;
    busy = (async () => {
      const THREE = await import('three'); T = THREE;
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');
      THREE.ColorManagement.legacyMode = false; await pust();
      const cv = document.getElementById('hq-cv');
      const renderer = new THREE.WebGLRenderer({ antialias: true, canvas: cv });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
      await pust();
      const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
      const ctl = new OrbitControls(cam, cv); ctl.enableDamping = true; ctl.minDistance = 1.2; ctl.maxDistance = 7; ctl.maxPolarAngle = 1.52;
      const hemi = new THREE.HemisphereLight(0xdfe8ff, 0x0d0d0d, 0.5); scene.add(hemi);
      const key = new THREE.DirectionalLight(0xffffff, 2.3); key.position.set(-1.6, 3.2, 2.2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
      Object.assign(key.shadow.camera, { left: -1.8, right: 1.8, top: 1.8, bottom: -1.8, near: 0.5, far: 9 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 5; /* blød skyggekant */ scene.add(key); scene.add(key.target);
      const rim = new THREE.DirectionalLight(0x37e6ff, 1.0); rim.position.set(2.0, 2.6, -2.5); scene.add(rim);
      const rim2 = new THREE.DirectionalLight(0xc8ff00, 0.7); rim2.position.set(-2.5, 2.2, -2.0); scene.add(rim2);
      const floor = new THREE.Mesh(new THREE.CircleGeometry(5, 64), new THREE.MeshStandardMaterial({ color: 0x060607, roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
      const sh = new THREE.Shape(), w = 0.62, l = 2.0, r = 0.05; sh.moveTo(-w / 2 + r, -l / 2); sh.lineTo(w / 2 - r, -l / 2); sh.quadraticCurveTo(w / 2, -l / 2, w / 2, -l / 2 + r); sh.lineTo(w / 2, l / 2 - r); sh.quadraticCurveTo(w / 2, l / 2, w / 2 - r, l / 2); sh.lineTo(-w / 2 + r, l / 2); sh.quadraticCurveTo(-w / 2, l / 2, -w / 2, l / 2 - r); sh.lineTo(-w / 2, -l / 2 + r); sh.quadraticCurveTo(-w / 2, -l / 2, -w / 2 + r, -l / 2);
      const mat = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.003, bevelSegments: 2 }), new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.9 }));
      mat.rotation.x = -Math.PI / 2; mat.position.z = -0.45; mat.receiveShadow = true; scene.add(mat);
      { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#0d0d0d'; g.fillRect(0, 0, 512, 512);
        let q = g.createRadialGradient(170, 300, 10, 170, 300, 330); q.addColorStop(0, 'rgba(200,255,0,.10)'); q.addColorStop(1, 'rgba(200,255,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 512, 512);
        q = g.createRadialGradient(380, 180, 10, 380, 180, 300); q.addColorStop(0, 'rgba(55,230,255,.10)'); q.addColorStop(1, 'rgba(55,230,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 512, 512);
        const tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding; scene.background = tx; scene.userData.bg0 = tx; }
      scene.fog = new THREE.Fog(0x0d0d0d, 5, 10);
      const bin = atob(XBOT_B64), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      await pust(); await bidder(UDSTYR.handskeTrin()); await pust(); /* handskernes form regnes ud på forhånd */
      const gltf = await new Promise((ok, bad) => new GLTFLoader().parse(buf.buffer, '', ok, bad));
      const man = gltf.scene; scene.add(man);
      man.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
        o.material = /Joints/.test(o.name) ? new THREE.MeshStandardMaterial({ color: 0xc8ff00, roughness: 0.35, emissive: 0x2a3500 }) : new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.42, metalness: 0.15 }); } });
      for (const ts of [1, -1]) { UDSTYR.handske(THREE, ts); await pust(); }
      const P1 = lavPerson(man, scene), { Bn, bindPos, bindQ, bindL, fig, gloves, dbs, fist, palm } = P1;
      /* ting i rummet pr. øvelse (sp.scene): skammel { t: 'stool', x, z, w, h, d } og sandsæk { t: 'bag', x, z } */
      const props = new THREE.Group(); scene.add(props);
      await pust(); const EX = alleEx(P1.D); await pust();
      R0 = { fig, palm, props, gloves, dbs, fist, THREE, renderer, scene, cam, ctl, mat, key, man, Bn, bindPos, bindQ, bindL, D: P1.D, EX, lights: { hemi, key, rim, rim2, floor } };
      await bidder(mqSetup(R0)); await pust(); R = R0; setLook();
      new GLTFLoader().parse(buf.buffer.slice(0), '', g => { R.makkerGlb = g.scene; }, () => { });
      return R;
    })();
    busy.catch(() => { fejl = true; });
    return busy;
  }

  /* én person: skelet, krop, handsker, håndvægte og lukkede hænder. Bruges til figuren og til makkeren */
  function lavPerson(man, scene) { const THREE = T;
      const Bn = {}; man.traverse(o => { if (/^mixamorig/.test(o.name)) Bn[o.name.replace(/^mixamorig:?/, '')] = o; });
      man.updateMatrixWorld(true);
      /* figuren: skulptur med eget skelet-mål. X Bots knogler bruges stadig (alle øvelser er skrevet til dem), men X Bots krop vises ikke.
         Figuren er bundet i sin egen hvilestilling (armene ned langs siden), så skulderen er pænest der, hvor den bruges mest. */
      const fig = buildFig(THREE, Bn, man); scene.add(fig.mesh);
      const bindPos = {}, bindQ = {}, bindL = {}; for (const n in Bn) { bindPos[n] = Bn[n].getWorldPosition(new THREE.Vector3()); bindQ[n] = Bn[n].getWorldQuaternion(new THREE.Quaternion()); bindL[n] = Bn[n].quaternion.clone(); }
      const dist = (a, b) => bindPos[a].distanceTo(bindPos[b]);
      const D = { thigh: dist('LeftUpLeg', 'LeftLeg'), hipY: bindPos.Hips.y, leg: dist('LeftUpLeg', 'LeftLeg') + dist('LeftLeg', 'LeftFoot'), upper: dist('LeftArm', 'LeftForeArm'), fore: dist('LeftForeArm', 'LeftHand'), arm: dist('LeftArm', 'LeftForeArm') + dist('LeftForeArm', 'LeftHand'),
        ball: dist('LeftFoot', 'LeftToeBase'), hipToArmY: bindPos.LeftArm.y - bindPos.Hips.y, hipToArmZ: bindPos.LeftArm.z - bindPos.Hips.z, hipToLegY: bindPos.Hips.y - bindPos.LeftUpLeg.y, armX: bindPos.LeftArm.x, ankY: bindPos.LeftFoot.y };
      /* boksehandsker til slag-øvelserne (UDSTYR.handske) i en ramme ved håndleddet: Z langs fingrene, Y op ad håndryggen, X på tværs, tommelfingeren ud til sin side */
      const gloves = []; for (const S of ['Left', 'Right']) { const h = Bn[S + 'Hand'], ws = h.getWorldScale(new THREE.Vector3()).x, qi = bindQ[S + 'Hand'].clone().invert();
        const fz = Bn[S + 'HandMiddle1'].position.clone().normalize(), up = new THREE.Vector3(0, 1, 0).applyQuaternion(qi), th = new THREE.Vector3(0, 0, 1).applyQuaternion(qi);
        up.sub(fz.clone().multiplyScalar(up.dot(fz))).normalize(); const xa = new THREE.Vector3().crossVectors(up, fz), ts = th.dot(xa) > 0 ? 1 : -1;
        const g = UDSTYR.handske(THREE, ts);
        g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xa, up, fz)); g.scale.setScalar(1 / ws);
        g.visible = false; g.userData.S = S; h.add(g); gloves.push(g); }
      /* håndvægte: håndtaget ligger på tværs i den lukkede hånd (i T-stillingen vender håndfladen ned og håndtaget langs z); vises med db: 'r' | 'l' | 'b' */
      const dbs = {}, fist = {}; for (const S of ['Left', 'Right']) { const h = Bn[S + 'Hand'], ws = h.getWorldScale(new THREE.Vector3()).x, qi = bindQ[S + 'Hand'].clone().invert();
        const palm = new THREE.Vector3(0, -1, 0).applyQuaternion(qi), ax = new THREE.Vector3(0, 0, 1).applyQuaternion(qi);
        const grp = UDSTYR.haandvaegt(THREE);
        grp.scale.setScalar(1 / ws);
        grp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ax);
        grp.position.copy(Bn[S + 'HandMiddle1'].position).multiplyScalar(HQ_GRIP[0]).add(palm.multiplyScalar(HQ_GRIP[1] / ws));
        grp.visible = false; h.add(grp); dbs[S] = grp; grp.userData.home = [grp.position.clone(), grp.quaternion.clone()];
        /* lukket hånd: fingrene bøjes om håndtaget */
        const sg = S === 'Left' ? 1 : -1; fist[S] = [];
        for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) for (let k = 1; k <= 3; k++) { const n = S + 'Hand' + f + k, b = Bn[n]; if (!b) continue;
          const a = new THREE.Vector3(0, 0, 1).applyQuaternion(bindQ[n].clone().invert()); const qf = (g) => bindL[n].clone().multiply(new THREE.Quaternion().setFromAxisAngle(a, -sg * g)); fist[S].push([b, qf(HQ_GRIP[2 + Math.min(k, 3) - 1]), qf(HQ_FIST[k - 1])]); }
        for (let k = 1; k <= 3; k++) { const n = S + 'HandThumb' + k, b = Bn[n]; if (!b) continue; const iq = bindQ[n].clone().invert(), a = new THREE.Vector3(1, 0, 0).applyQuaternion(iq), q2 = bindL[n].clone(); HQ_THUMB[k - 1].forEach((r, i) => { if (r) q2.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(+(i === 0), +(i === 1), +(i === 2)).applyQuaternion(iq), i === 0 ? r : r * sg)); });
          fist[S].push([b, bindL[n].clone().multiply(new THREE.Quaternion().setFromAxisAngle(a, sg * HQ_GRIP[5])), q2]); } }
      const palm = {}; for (const S of ['Left', 'Right']) palm[S] = new THREE.Vector3(0, -1, 0).applyQuaternion(bindQ[S + 'Hand'].clone().invert()); /* håndfladen i håndens eget rum (i T-stillingen vender den ned) */
      return { man, Bn, bindPos, bindQ, bindL, D, fig, gloves, dbs, fist, palm }; }
  /* de håndlavede øvelser plus dem, der regnes om fra ANIM3D (HQNYE i hq-data.js); de sidste laves først, når de vises */
  function alleEx(D) { const E = exercises(D); for (const n in HQNYE) { let m = null; Object.defineProperty(E, n, { enumerable: true, configurable: true, get: () => { if (!m) { const h = HQNYE[n] || {}; m = h.som ? { ...E[h.som], ...(h.felt || {}) } : hqOverfoer(h.an3 || ANIM3D[n], D, h); } return m; } }); } return E; }
  /* makkeren: en person mere med egne knogler. Laves første gang, en øvelse med makker vises */
  let R2 = null, B2 = null; const alene = { o: null };
  function lavMakker() { if (R2 || !R.makkerGlb) return R2; R.scene.add(R.makkerGlb); /* så handsker og udstyr i makkerens hænder også tegnes */ const P2 = lavPerson(R.makkerGlb, R.scene), g = P2.fig.mesh.geometry, g1 = R.fig.mesh.geometry;
    g.setAttribute('aShort', g1.attributes.aShort); g.setAttribute('aGlow', new T.BufferAttribute(new Float32Array(g1.attributes.aGlow.array.length), 2)); P2.fig.mesh.material = hudMat({ uGlow: { value: new T.Color(0) }, uTime: { value: 0 } }, 0x5e6f86);
    R2 = { ...R, ...P2, mq: null, gear: null, rope: null, eks: null, thumb: null, erMakker: true }; return R2; }
  function somMakker(f) { const r = R, b = B; R = R2; B = B2; try { f(); } finally { R = r; B = b; } }
  /* Lettere net til de små visninger: punkter i samme lille terning (16 mm på kroppen, 7 mm på hænder og fødder, 4 mm på hovedet) lægges sammen til ét af dem.
     Kun listen over trekanter er ny; punkter, vægte og farver er de samme. I et hover-vindue er det ca. to skærmprikker. */
  let letIx = null; function letNet(THREE, pos, F, SI, names) { if (letIx) return letIx;
    const fin = names.map(n => /Head/.test(n) ? 230 : /Hand|Foot|Toe|Neck/.test(n) ? 140 : 0), n = pos.length / 3, til = new Uint16Array(n), M = new Map();
    for (let i = 0; i < n; i++) { const f = fin[SI[i * 4]], s = f || 62, k = ((Math.floor(pos[i * 3] * s) + 512) * 1024 + Math.floor(pos[i * 3 + 1] * s) + 512) * 1024 + Math.floor(pos[i * 3 + 2] * s) + 512, q = (f ? -1 : 1) * k - (f ? 1 : 0); if (!M.has(q)) M.set(q, i); til[i] = M.get(q); }
    const ud = []; for (let i = 0; i < F.length; i += 3) { const a = til[F[i]], b = til[F[i + 1]], c = til[F[i + 2]]; if (a !== b && b !== c && a !== c) ud.push(a, b, c); }
    return (letIx = new THREE.BufferAttribute(new Uint16Array(ud), 1)); }
  /* små visninger bruger det lette net og et mindre skyggekort; dialogen bruger det fulde */
  let lille = null; function visning(x) { for (const r of [R, R2]) if (r) { const g = r.fig.mesh.geometry; if (g.index !== (x ? g.userData.let_ : g.userData.fuld)) g.setIndex(x ? g.userData.let_ : g.userData.fuld); }
    if (lille === x) return; lille = x; const s = R.key.shadow; s.mapSize.setScalar(x ? 1024 : 2048); s.radius = x ? 2.5 : 5; if (s.map) { s.map.dispose(); s.map = null; } }
  /* ---------- figuren: pakket krop (FIG_B64, se src/figur-data.js) på X Bots knogler ---------- */
  function buildFig(THREE, Bn, man) {
    const raw = atob(FIG_B64), u8 = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) u8[i] = raw.charCodeAt(i);
    const [nV, nF, nN, nJ] = new Uint32Array(u8.buffer, 0, 4), txt = (o, n) => new TextDecoder().decode(u8.subarray(o, o + n)).trim(); let o = 16;
    const names = txt(o, nN).split('\n'); o += nN; const off = JSON.parse(txt(o, nJ)); o += nJ;
    const Q = new Float32Array(u8.buffer, o, names.length * 4); o += names.length * 16; const P = new Int16Array(u8.buffer, o, nV * 3); o += nV * 6; const O = new Int16Array(u8.buffer, o, nV * 2); o += nV * 4;
    const SI = u8.slice(o, o + nV * 4); o += nV * 4; const SW = u8.slice(o, o + nV * 4); o += nV * 4; o += (4 - o % 4) % 4; const F = new Uint16Array(u8.buffer, o, nF * 3);
    const pos = new Float32Array(nV * 3), nor = new Float32Array(nV * 3);
    for (let i = 0; i < nV; i++) { for (let k = 0; k < 3; k++) pos[i * 3 + k] = P[i * 3 + k] / 30000 + (k === 1 ? 0.9 : 0);
      let x = O[i * 2] / 32767, y = O[i * 2 + 1] / 32767; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = x; x = (1 - Math.abs(y)) * (a >= 0 ? 1 : -1); y = (1 - Math.abs(a)) * (y >= 0 ? 1 : -1); }
      const l = Math.hypot(x, y, z); nor[i * 3] = x / l; nor[i * 3 + 1] = y / l; nor[i * 3 + 2] = z / l; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(new THREE.BufferAttribute(F, 1));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4, true));
    g.userData.fuld = g.index; g.userData.let_ = letNet(THREE, pos, F, SI, names);
    const mesh = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial({ color: new THREE.Color(0.33, 0.345, 0.365), roughness: 0.62, metalness: 0 })); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    /* ledafstande: skuldre, hofter og hænder får figurens mål */
    const wq = (b) => b.getWorldQuaternion(new THREE.Quaternion()), wpos = (b) => b.getWorldPosition(new THREE.Vector3());
    for (const n in Bn) { if (!off[n] || !Bn[n].parent) continue; const b = Bn[n], p = wpos(b.parent).add(new THREE.Vector3(...off[n])); b.position.copy(b.parent.worldToLocal(p)); b.updateMatrixWorld(true); }
    man.traverse(m => { if (m.isMesh) m.visible = false; });
    /* bind i figurens egen stilling, og stil så knoglerne tilbage i T-stillingen */
    const T0 = {}, L0 = {}; for (const n in Bn) { T0[n] = wq(Bn[n]); L0[n] = Bn[n].quaternion.clone(); }
    const R0 = {}; names.forEach((n, i) => { R0[n] = new THREE.Quaternion(Q[i * 4], Q[i * 4 + 1], Q[i * 4 + 2], Q[i * 4 + 3]); });
    const order = Object.keys(Bn).sort((a, b) => { const d = (x) => { let k = 0; while (x) { k++; x = x.parent; } return k; }; return d(Bn[a]) - d(Bn[b]); });
    const setW = (b, q) => { b.quaternion.copy(wq(b.parent).invert().multiply(q)); b.updateMatrixWorld(true); };
    for (const n of order) if (R0[n]) setW(Bn[n], R0[n].clone().multiply(T0[n]));
    /* drejeknogler (egne knogler uden for skelettet, matricen regnes i twistFig): overarmens øverste del følger ikke armens rul, og underarmen drejer jævnt ud mod hånden */
    const extra = {}; const bones = names.map(n => { if (Bn[n]) return Bn[n]; const b = new THREE.Bone(); b.matrixAutoUpdate = false; extra[n] = b; return b; });
    const F0 = { T0, extra, mesh }; twistFig(THREE, Bn, F0); const inv = bones.map(b => b.matrixWorld.clone().invert());
    for (const n of order) { Bn[n].quaternion.copy(L0[n]); Bn[n].updateMatrixWorld(true); } twistFig(THREE, Bn, F0);
    mesh.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4()); return F0;
  }
  /* drejeknoglernes stilling: T0 = knoglernes retning i T-stillingen (målestok for "intet drej") */
  const ALBUE_MIN = 0.15; /* meter fra skulder til håndled, når armen er helt bøjet */
  const ARMHULE = 0.085; /* meter ved helt løftet arm */
  function twistFig(THREE, Bn, F) { const Qn = () => new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
    const rel = (n) => Bn[n].getWorldQuaternion(Qn()).multiply(F.T0[n].clone().invert()); /* drejning fra T-stillingen, i rummet */
    for (const S of ['Left', 'Right']) { const ax = new THREE.Vector3(S === 'Left' ? 1 : -1, 0, 0);
      const put = (n, at, q) => { F.extra[n].matrixWorld.compose(at, q, one); };
      const qS = rel(S + 'Shoulder'), qA = qS.clone().invert().multiply(rel(S + 'Arm')), d = ax.clone().applyQuaternion(qA), sw = Qn().setFromUnitVectors(ax, d), pa = Bn[S + 'Arm'].getWorldPosition(new THREE.Vector3());
      /* mellemleddet trækkes ind mod kroppen, når armen løftes fra hvilestillingen, så armhulen bliver dyb i stedet for at bule ud */
      const h0 = new THREE.Vector3(ax.x * 0.298, -0.949, -0.108), v0 = h0.angleTo(d), ind = h0.add(d).addScaledVector(ax, 0.15).normalize().multiplyScalar(-ARMHULE * Math.max(0, v0 - 0.3) / Math.PI).applyQuaternion(qS);
      put(S + 'ArmH', pa.clone().add(ind), qS.clone().multiply(Qn().slerp(sw, 0.5))); put(S + 'ArmT0', pa, qS.clone().multiply(sw)); put(S + 'ArmT1', pa, qS.clone().multiply(sw.clone().slerp(qA, 0.5)));
      put(S + 'UpLegH', Bn[S + 'UpLeg'].getWorldPosition(new THREE.Vector3()), rel('Hips').slerp(rel(S + 'UpLeg'), 0.5)); /* hoften: halvt bøjet mellemled */
      /* hånden set fra underarmen: kun drejet om underarmens akse */
      const qF = rel(S + 'ForeArm'), qH = qF.clone().invert().multiply(rel(S + 'Hand')); let tw = Qn().set(qH.x, 0, 0, qH.w); if (tw.lengthSq() < 1e-6) tw.identity(); else tw.normalize(); if (tw.w < 0) tw.set(-tw.x, 0, 0, -tw.w);
      const pf = Bn[S + 'ForeArm'].getWorldPosition(new THREE.Vector3()); put(S + 'ForeT1', pf, qF.clone().multiply(Qn().slerp(tw, 0.5))); put(S + 'ForeT2', pf, qF.clone().multiply(tw)); } }

  /* ---------- overførsel af vores led til modellens knogler ---------- */
  let swRec = false, swOut = null, polRec = null;
  /* glat: albuernes og knæenes bøjeretning regnes igennem én gang for hele øvelsen og drejer højst 20 grader pr. 1/24 sek., så et led aldrig vipper om på et øjeblik */
  /* albueVej: for hvert øjeblik kan albuen ligge et sted på en cirkel om linjen fra skulder til hånd. Her findes den vej hele øvelsen igennem, som ligger tættest på den ønskede retning uden ryk og uden at gå gennem kroppen (dynamisk programmering, 24 pladser pr. cirkel) */
  /* overarmens drejning om sig selv i grader, målt fra armen hængende med underarmen fremad. u og f: overarm og underarm i kroppens retninger [ud, op, frem] */
  function skulderRul(u, f) { const V3 = T.Vector3, a = new V3(...u).normalize(), q = new T.Quaternion().setFromUnitVectors(new V3(0, -1, 0), a), n = new V3(0, 0, 1).applyQuaternion(q), b = new V3(...f); b.addScaledVector(a, -b.dot(a)); return b.length() < 0.02 ? 0 : n.angleTo(b) * 180 / Math.PI; }
  function albueVej(A, X, dt) { const n = A.length, M = 24, L1 = R.D.upper, L2 = R.D.fore, V3 = T.Vector3, C = X.map((x, i) => { const d = x.hand.clone().sub(x.sh), l = Math.min(L1 + L2 - 1e-3, Math.max(0.03, d.length())); d.normalize(); const a = (L1 * L1 + l * l - L2 * L2) / (2 * l), rr = Math.sqrt(Math.max(0, L1 * L1 - a * a)), e1 = A[i].clone().addScaledVector(d, -A[i].dot(d)).normalize(), e2 = new V3().crossVectors(d, e1), c = d.clone().multiplyScalar(a), ud = [];
      for (let j = 0; j < M; j++) { const w = 2 * Math.PI * j / M, u = e1.clone().multiplyScalar(Math.cos(w)).addScaledVector(e2, Math.sin(w)), e = c.clone().addScaledVector(u, rr), ox = e.dot(x.rt), fz = e.dot(x.fw), oy = e.dot(x.up); let k = 1.2 * (1 - Math.cos(w)) * Math.min(1, rr / 0.12); if (ox < 0.02 && oy < 0.05) k += Math.min(1, (0.02 - ox) / 0.12) * (fz < 0.14 ? 6 : 1.2); { /* skulderen kan ikke dreje mere end ca. 95 grader hver vej, og albuen kan ikke gå langt ind over brystet eller om bag ryggen */
          const uc = [ox / L1, oy / L1, fz / L1], h = x.hand.clone().sub(x.sh).sub(e), fc = [h.dot(x.rt), h.dot(x.up), h.dot(x.fw)], g = skulderRul(uc, fc); if (rr > 0.06 && g > 95) k += 3 * Math.min(1, ((g - 95) / 50) ** 2); if (uc[0] < -0.75) k += 8 * (-0.75 - uc[0]); if (uc[2] < -0.85) k += 6 * (-0.85 - uc[2]); }
        if (e.y + x.sh.y < 0.04) k += 4 * Math.min(1, (0.04 - e.y - x.sh.y) / 0.08); ud.push({ u, e: e.clone().add(x.sh), k }); } return ud; });
    const g = (a, b) => { const v = a.e.distanceTo(b.e) / dt; return 0.02 * v * v + 0.15 * (1 - a.u.dot(b.u)) + (v > 3.5 ? (v - 3.5) * 1.5 : 0); }; let s = C.map(() => null), D0 = C[0].map(q => q.k), bag = [];
    /* to omgange, så enden passer med begyndelsen */ for (let i = 1; i < 2 * n; i++) { const P = C[(i - 1) % n], N = C[i % n], nd = [], bk = []; for (let j = 0; j < M; j++) { let m = 1e9, mi = 0; for (let h = 0; h < M; h++) { const v = D0[h] + g(P[h], N[j]); if (v < m) { m = v; mi = h; } } nd.push(m + N[j].k); bk.push(mi); } D0 = nd; bag[i] = bk; }
    let j = D0.indexOf(Math.min(...D0)); for (let i = 2 * n - 1; i > 0; i--) { if (i >= n / 2 && i < n * 1.5) s[i % n] = C[i % n][j].u; j = bag[i][j]; } return s.map((u, i) => u || A[i]); }
  function polLav() { const b = B, tot = b.tot, n = Math.max(8, Math.round(tot * 24)), rk = []; b.pol = null; for (let i = 0; i < n; i++) { polRec = {}; try { poseAt(tot * i / n + 1e-5); } finally { rk.push(polRec); polRec = null; } }
    const ud = {}; for (const k in rk[0]) { if (k[0] === '_') continue; let A = rk.map(q => q[k].clone()); if (rk[0]['_' + k] && !b.kaedeArm) A = albueVej(A, rk.map(q => q['_' + k]), tot / n); const max = 20 * Math.PI / 180;
      const pas = (L) => { for (let g = 0; g < 2; g++) for (let i = 0; i < n; i++) { const a = L[(i + n - 1) % n], c = L[i], w = a.angleTo(c); if (w > max) { let ax = new T.Vector3().crossVectors(a, c); if (ax.length() < 1e-3) ax.set(a.y, -a.x, 0.1); c.copy(a).applyAxisAngle(ax.normalize(), max); } } return L; };
      const f = pas(A.map(q => q.clone())), g = pas(A.map(q => q.clone()).reverse()).reverse(); ud[k] = f.map((q, i) => { const m = q.clone().add(g[i]); return m.length() > 0.3 ? m.normalize() : q; }); }
    b.pol = ud; }
  const polV = (k, u, d, t, ex) => { const d1 = d.clone().normalize(), p = u.clone().addScaledVector(d1, -u.dot(d1)); if (polRec) { if (ex) polRec['_' + k] = ex; polRec[k] = p.length() > 1e-4 ? p.normalize() : new T.Vector3(0, 0, 1); return u; } if (!B.pol) return u;
    const A = B.pol[k], n = A.length, x = (((t % B.tot) + B.tot) % B.tot) / B.tot * n, i = Math.floor(x) % n; return A[i].clone().lerp(A[(i + 1) % n], x - Math.floor(x)); };
  /* 0-1: hvor meget bolden er sluppet, så hænderne er frie (kun de omregnede øvelser) */
  const flyver = (t) => { const f = B.glat && B.ballFly; if (!f) return 0; const x = ((t % B.tot) + B.tot) % B.tot; if (f.har) return Math.min(1, Math.max(0, Math.max(f.har[0] - x, x - f.har[1]) / 0.2)); /* har: makkeren har bolden i hænderne mellem de to tider */ return Math.min(1, Math.max(0, Math.min(x - f.a, f.b - x) / 0.2)); };
  /* rolig: hænder, fødder og armenes drejning gennemregnes én gang for hele øvelsen (30 pr. sek.), så intet led går ud over, hvad et menneske kan,
     og intet vender rundt på et øjeblik. Hver knogles drejning måles ud over den bevægelse, lemmet selv laver, og holdes under et antal grader pr. sekund.
     En hånd, der står på gulvet, ligger fast; det er vejen derhen, der rettes. */
  const ROLIG = [['Arm', 700], ['ForeArm', 800], ['Hand', 900], ['Foot', 700]]; let roRec = null;
  function roLav() { const b = B, tot = b.tot, n = Math.max(12, Math.round(tot * 30)), rk = []; b.ro = null; for (let i = 0; i < n; i++) { roRec = {}; try { poseAt(tot * i / n + 1e-5); } finally { rk.push(roRec); roRec = null; } }
    const ud = {}, Qn = () => new T.Quaternion(), I = Qn();
    for (const S of ['Left', 'Right']) for (const [k, v] of ROLIG) { const id = S + k, d = rk.map(r => r[id].d), q0 = rk.map(r => r[id].q), fast = rk.map(r => r[id].fast), max = v * Math.PI / 180 * tot / n;
      const med = (p, a, c) => Qn().setFromUnitVectors(d[a], d[c]).multiply(p); /* knoglen ført med lemmet fra øjeblik a til c */
      let urolig = false; for (let i = 0; i < n && !urolig; i++) urolig = med(q0[(i + n - 1) % n], (i + n - 1) % n, i).angleTo(q0[i]) > max;
      if (!urolig) { ud[id] = q0; continue; }
      const gang = (frem) => { const P = q0.map(q => q.clone()); for (let g = 0; g < 6; g++) { const op = (g % 2 === 0) === frem; for (let j = 0; j < 2 * n; j++) { const i = op ? j % n : (2 * n - 1 - j) % n, e = (op ? i + n - 1 : i + 1) % n; if (fast[i]) continue; const m = med(P[e], e, i), w = m.angleTo(P[i]); if (w > max) P[i].copy(m.slerp(P[i], max / w)); } } return P; };
      const A = gang(true), C = gang(false); ud[id] = A.map((q, i) => fast[i] ? q0[i] : q.slerp(C[i], 0.5)); }
    b.ro = ud; }
  function poseAt(t) {
    if (B.glat && !B.pol && !swRec && !polRec) polLav();
    if (!B.ro && !swRec && !polRec && !roRec) roLav();
    if (R.mq) for (const q of R.mq.meshes) q.U.uTime.value = t;
    const THREE = T, { Bn, bindPos, bindQ, bindL, D } = R, V = (o) => new THREE.Vector3(o.x, o.y, o.z), UP = (y) => new THREE.Vector3(0, y, 0);
    const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
    const frameQ = (d, s) => { const x = d.clone().normalize(), y = s.clone().sub(x.clone().multiplyScalar(s.dot(x))).normalize(), z = new THREE.Vector3().crossVectors(x, y); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
    const aimQ = (d0, s0, d1, s1) => frameQ(d1, s1).multiply(frameQ(d0, s0).invert());
    const setWorld = (n, q) => { const b = Bn[n], pq = b.parent.getWorldQuaternion(new THREE.Quaternion()); b.quaternion.copy(pq.invert().multiply(q)); b.updateMatrixWorld(true); };
    const aim = (n, child, d1, s1, s0) => setWorld(n, aimQ(bindPos[child].clone().sub(bindPos[n]), s0, d1, s1).multiply(bindQ[n].clone()));
    const wp = (n) => Bn[n].getWorldPosition(new THREE.Vector3()), c0 = (a, b) => a.clone().add(b).multiplyScalar(0.5);
    /* Hænder og underarme holdes uden på hoved og bryst, og albuen holdes over gulvet. Hoved og bryst er ellipsoider målt på figuren;
       punkter på underarm og hånd, der ligger inde i dem, skubbes ud til overfladen. Ændrer hand og out (albuens retning). */
    const floorHand = (S, onF, hs) => { const V3 = THREE.Vector3, tb = Bn[S + 'HandThumb1'], th = R.thumb && R.thumb[S]; if (th) { tb.quaternion.copy(th); tb.updateMatrixWorld(true); }
      if (B.db || B.bar || B.rope || B.gloves || (B.ball && !flyver(t)) || B.kb || B.plet || (B.ekstra || []).includes('trx')) return;
      const tip = (n) => { const a = wp(S + 'Hand' + n + '3'); return a.add(a.clone().sub(wp(S + 'Hand' + n + '2')).multiplyScalar(0.9)); };
      const turn = (bone, ax, ang) => { const n = bone.replace(/^mixamorig:?/, ''); setWorld(n, new THREE.Quaternion().setFromAxisAngle(ax, ang).multiply(Bn[n].getWorldQuaternion(new THREE.Quaternion()))); };
      const lift = (n, from, lim) => { const o = wp(from), d = tip(n).sub(o), H = Math.hypot(d.x, d.z), y1 = lim - o.y; if (d.y >= y1 || H < 0.01) return; const a = Math.asin(Math.max(-1, Math.min(1, y1 / d.length()))) - Math.atan2(d.y, H); turn(from, new V3(-d.z, 0, d.x).normalize(), a); };
      const fl = hs + MAT_H; if (!onF) for (const n of ['Middle', 'Ring', 'Index', 'Pinky']) lift(n, S + 'Hand', fl + 0.014); /* fingrene ned i gulvet på vej ned eller op: hånden vippes */
      lift('Thumb', S + 'HandThumb1', fl + 0.013); }; /* tommelfingeren ligger fladt på gulvet ved siden af hånden */
    const freeArm = (S, sg, sh, hand, out, onF) => {
      const V3 = THREE.Vector3, L1 = sh.distanceTo(wp(S + 'ForeArm')), L2 = wp(S + 'ForeArm').distanceTo(wp(S + 'Hand')), ax = (n, v) => v.applyQuaternion(Bn[n].getWorldQuaternion(new THREE.Quaternion()).multiply(bindQ[n].clone().invert()));
      const el = (n, off, half) => { const X1 = ax(n, new V3(1, 0, 0)), Y1 = ax(n, new V3(0, 1, 0)), Z1 = ax(n, new V3(0, 0, 1)); return { c: wp(n).addScaledVector(Y1, off[1]).addScaledVector(Z1, off[2]), a: [X1, Y1, Z1], half }; };
      const E = [el('Head', [0, 0.092, 0.02], [0.09, 0.14, 0.12]), el('Spine1', [0, 0.05, 0], [0.15, 0.22, 0.145])];
      const TH = B.ball || B.bar || B.dbSide ? [] : ['Left', 'Right'].map(q => [wp(q + 'UpLeg'), wp(q + 'Leg'), q === 'Left' ? 1 : -1]); /* lårene: kapsler fra hofte til knæ */
      const pts = B.gloves ? [[0.6, 0, 0.035], [1, 0, 0.052], [1, 0.08, 0.104]] : [[0.5, 0, 0.035], [0.75, 0, 0.03], [1, 0, 0.022], [1, 0.08, 0.014], [1, B.fist || B.db ? 0.1 : 0.16, 0.008]];
      const elbow = () => { const d = hand.clone().sub(sh), q = Math.min(Math.max(d.length(), Math.abs(L1 - L2) + 1e-3), L1 + L2 - 1e-4); d.normalize(); const a = (L1 * L1 - L2 * L2 + q * q) / (2 * q), rr = Math.sqrt(Math.max(0, L1 * L1 - a * a)), u = out.clone().addScaledVector(d, -out.dot(d)); if (u.length() < 1e-4) u.set(sg, 0, 0).addScaledVector(d, -sg * d.x); u.normalize(); return { d, rr, u, c: sh.clone().addScaledVector(d, a), h: sh.clone().addScaledVector(d, q) }; };
      if (!onF && B.free !== false) for (let it = 0; it < 8; it++) { const e = elbow(), eb = e.c.clone().addScaledVector(e.u, e.rr), fd = e.h.clone().sub(eb), fl = fd.length(); fd.normalize(); const pu = new V3(), po = new V3();
        for (const k of E) for (const [u, x, rad] of pts) { const q = eb.clone().addScaledVector(fd, fl * u + x).sub(k.c), w = k.a.map((a, i) => q.dot(a) / (k.half[i] + rad)), len = Math.hypot(...w); if (len < 1) { q.multiplyScalar(1 / Math.max(len, 0.25) - 1); if (q.length() * u > pu.length()) pu.copy(q).multiplyScalar(u); if (q.length() * (1 - u) > po.length()) po.copy(q).multiplyScalar(1 - u); } }
        for (const [a0, a1, sd] of TH) for (const [u, x, rad] of pts) { const P = eb.clone().addScaledVector(fd, fl * u + x), ab = a1.clone().sub(a0), k = Math.min(1, Math.max(0, P.clone().sub(a0).dot(ab) / ab.lengthSq())), c = a0.clone().addScaledVector(ab, k), Rr = 0.082 - 0.024 * k + rad + (B.db && u === 1 ? (B.twist === 90 ? 0.015 : 0.05) : 0), q = P.sub(c), l = q.length();
          if (l < Rr) { q.addScaledVector(J.hipR.clone().sub(J.hipL).normalize(), sd * sg > 0 ? sg * 0.03 : 0); q.normalize().multiplyScalar(Rr - l); if (q.length() * u > pu.length()) pu.copy(q).multiplyScalar(u); if (q.length() * (1 - u) > po.length()) po.copy(q).multiplyScalar(1 - u); } }
        if (pu.length() + po.length() < 1e-4) break; hand.copy(e.h).add(pu); out.copy(e.u).multiplyScalar(Math.max(e.rr, 0.05)).addScaledVector(po, 1.6).normalize(); }
      const e = elbow(), lim = 0.052, up1 = new V3(0, 1, 0).addScaledVector(e.d, -e.d.y), ul = up1.length();
      if (e.rr > 1e-3 && ul > 0.05 && e.c.y + e.u.y * e.rr < lim) { up1.normalize(); const s = Math.min(1, (lim - e.c.y) / (e.rr * ul)), sd = e.u.clone().addScaledVector(up1, -e.u.dot(up1)); if (sd.length() < 0.05) sd.addScaledVector(new V3().crossVectors(e.d, up1), sg * (new V3().crossVectors(e.d, up1).x >= 0 ? 1 : -1) * 0.2); sd.normalize(); out.copy(up1).multiplyScalar(s).addScaledVector(sd, Math.sqrt(Math.max(0, 1 - s * s))); }
    };
    const bendOut = (a, m, e, fb) => { const l = e.clone().sub(a).normalize(), am = m.clone().sub(a), o = am.sub(l.multiplyScalar(am.dot(l))); return o.length() > 0.015 ? o.normalize() : fb.clone().normalize(); };
    const twoBone = (up, mid, end, target, pole) => { const a = wp(up), l1 = a.distanceTo(wp(mid)), l2 = wp(mid).distanceTo(wp(end)); let d = target.clone().sub(a); const Dd = Math.min(Math.max(d.length(), Math.abs(l1 - l2) + 1e-3), l1 + l2 - 1e-4); d.normalize();
      const ca = (l1 * l1 + Dd * Dd - l2 * l2) / (2 * l1 * Dd), sa = Math.sqrt(Math.max(0, 1 - ca * ca)), p = pole.clone().sub(d.clone().multiplyScalar(pole.dot(d))).normalize();
      return { mid: a.clone().add(d.clone().multiplyScalar(ca * l1)).add(p.multiplyScalar(sa * l1)), end: a.clone().add(d.multiplyScalar(Dd)) }; };
    const liftHips = (dy) => { const w = wp('Hips'); w.y += dy; Bn.Hips.position.copy(Bn.Hips.parent.worldToLocal(w)); Bn.Hips.updateMatrixWorld(true); };

    /* leddenes grænser (ved gennemregningen) og den rolige drejning (bagefter) */
    const menneskeligt = () => { const Q = THREE.Quaternion, V3 = THREE.Vector3, rel = (n) => Bn[n].getWorldQuaternion(new Q()).multiply(bindQ[n].clone().invert()), gr = Math.PI / 180, fri = !(B.db || B.bar || B.ball || B.rope || B.kb || B.plet || B.goblet || (B.ekstra || []).includes('trx'));
      for (const S of ['Left', 'Right']) { const sg = S === 'Left' ? 1 : -1, a = wp(S + 'Arm'), e = wp(S + 'ForeArm'), h = wp(S + 'Hand'), kn = wp(S + 'Leg'), an = wp(S + 'Foot'), D1 = { Arm: e.clone().sub(a).normalize(), ForeArm: h.clone().sub(e).normalize(), Foot: an.clone().sub(kn).normalize() }; D1.Hand = D1.ForeArm;
        if (roRec) { /* håndled: højst 80 grader op eller ned og 30 til siden; underarm: håndfladen kan drejes fra lidt ud over opad til lidt ud over nedad */
          let qh = Bn[S + 'Hand'].getWorldQuaternion(new Q()); const f = D1.ForeArm;
          if (!gulvH[S]) { const rh = qh.clone().multiply(bindQ[S + 'Hand'].clone().invert()), X1 = new V3(sg, 0, 0).applyQuaternion(rh), Y1 = new V3(0, 1, 0).applyQuaternion(rh), Z1 = new V3(0, 0, 1).applyQuaternion(rh), si = Math.asin(Math.max(-1, Math.min(1, f.dot(Z1)))), op = Math.atan2(f.dot(Y1), f.dot(X1)), s2 = Math.max(-30 * gr, Math.min(30 * gr, si)), o2 = Math.max(-80 * gr, Math.min(80 * gr, op));
            if (Math.abs(s2 - si) + Math.abs(o2 - op) > 0.01) { const m = X1.clone().multiplyScalar(Math.cos(s2) * Math.cos(o2)).addScaledVector(Y1, Math.cos(s2) * Math.sin(o2)).addScaledVector(Z1, Math.sin(s2)).normalize(); qh = new Q().setFromUnitVectors(m, f).multiply(qh); }
            const u = D1.Arm, boj = u.angleTo(f) / gr; if (fri && !B.gloves && boj > 30) { const pal = R.palm[S].clone().applyQuaternion(qh); pal.addScaledVector(f, -pal.dot(f)); if (pal.length() > 0.35) { pal.normalize(); const ind = u.clone().negate().addScaledVector(f, u.dot(f)).normalize(); let v = Math.atan2(new V3().crossVectors(ind, pal).dot(f), ind.dot(pal)) / gr * sg; if (v < -90) v += 360; const v2 = Math.max(-10, Math.min(190, v)); if (v2 !== v) qh = new Q().setFromAxisAngle(f, (v2 - v) * sg * gr * Math.min(1, (boj - 30) / 30)).multiply(qh); } } }
          const qa = Bn[S + 'Foot'].getWorldQuaternion(new Q()); let qf = qa.clone(); { /* ankel: tæerne højst ca. 32 grader op mod skinnebenet; foden peger samme vej som knæet (højst 35 grader ud eller ind) */
            const sk = D1.Foot, fo = wp(S + 'ToeBase').sub(an).normalize(), th = kn.clone().sub(wp(S + 'UpLeg')).normalize(), b2 = th.angleTo(sk) / gr;
            if (b2 > 25 && th.y < 0.98) { const kf = th.clone().addScaledVector(sk, -th.dot(sk)).normalize(), ff = fo.clone().addScaledVector(sk, -fo.dot(sk)); if (ff.length() > 0.3) { ff.normalize(); const v = Math.atan2(new V3().crossVectors(kf, ff).dot(sk), kf.dot(ff)) / gr, v2 = Math.max(-35, Math.min(35, v)); if (v !== v2) { const d = new Q().setFromAxisAngle(sk, (v2 - v) * gr * Math.min(1, (b2 - 25) / 30)); qf = d.clone().multiply(qf); fo.applyQuaternion(d); } } }
            const w = Math.acos(Math.max(-1, Math.min(1, -fo.dot(sk)))) / gr, lav = an.y < 0.2 && sk.y < -0.3; if (w < 58 && kn.y < MAT_H + 0.085 && an.y < 0.15 && Math.abs(sk.y) < 0.35 && !B.toes) { /* på maven eller knæene: vristen ligger ned i stedet for, at tæerne presses op */ const m = sk.clone(); m.y = Math.min(m.y, -0.05); qf = new Q().setFromUnitVectors(fo, m.normalize()).multiply(qf); }
              else if (w < 58 && !lav) { const ax = new V3().crossVectors(sk.clone().negate(), fo).normalize(); qf = new Q().setFromAxisAngle(ax, (58 - w) * gr).multiply(qf); } }
          for (const k of ['Arm', 'ForeArm', 'Hand', 'Foot']) roRec[S + k] = { d: D1[k], q: k === 'Hand' ? qh : k === 'Foot' ? qf : Bn[S + k].getWorldQuaternion(new Q()), fast: k === 'Hand' && gulvH[S] };
          continue; }
        if (!B.ro) continue; const n = B.ro[S + 'Hand'].length, x = (((t % B.tot) + B.tot) % B.tot) / B.tot * n, i = Math.floor(x) % n, j = (i + 1) % n, w = x - Math.floor(x);
        for (const k of ['Arm', 'ForeArm', 'Hand', 'Foot']) { const d = D1[k], L = B.ro[S + k]; if (k === 'Hand' && gulvH[S]) { continue; }
          /* mellem to regnede øjeblikke: drejningen blandes, og knoglen føres ind på lemmets egen retning */
          const q = L[i].clone().slerp(L[j], w), id = S + k; if (k === 'Arm' || k === 'ForeArm') { const c = bindPos[S + (k === 'Arm' ? 'ForeArm' : 'Hand')].clone().sub(bindPos[id]).normalize().applyQuaternion(q.clone().multiply(bindQ[id].clone().invert())); q.premultiply(new Q().setFromUnitVectors(c, d)); }
          const hq = k === 'ForeArm' ? Bn[S + 'Hand'].getWorldQuaternion(new Q()) : null; setWorld(id, q); if (hq) setWorld(S + 'Hand', hq); }
        { const ta = wp(S + 'Foot'), tb = wp(S + 'ToeBase'), lim = MAT_H + 0.018; if (tb.y < lim && ta.y > lim) { const d = tb.clone().sub(ta), l = d.length(), H = Math.hypot(d.x, d.z); if (H > 0.01) { const v = Math.asin(Math.max(-1, Math.min(1, (lim - ta.y) / l))) - Math.atan2(d.y, H); setWorld(S + 'Foot', new Q().setFromAxisAngle(new V3(-d.z, 0, d.x).normalize(), v).multiply(Bn[S + 'Foot'].getWorldQuaternion(new Q()))); } } }
        if (!gulvH[S]) floorHand(S, false, B.handOn || 0); } };

    const P0 = AN3.at(B.seq, t, B.lift), J0 = AN3.solve(P0, null, t, []), J = {}, sc = R.D.hipY / 0.86;
    /* hænder og fødder tages fra stillingen selv: den gamle figur har længere overkrop og klipper dem, før de når modellens mål */
    const RAW = { handR: P0.hr, handL: P0.hl, ankR: P0.fr, ankL: P0.fl };
    for (const k in J0) { const v = RAW[k] || J0[k]; if (v && typeof v.x === 'number') J[k] = ['fwd', 'up', 'hfwd', 'right'].includes(k) ? V(v) : V(v).multiplyScalar(sc); }
    Bn.Hips.position.copy(Bn.Hips.parent.worldToLocal(J.pelvis.clone().add(UP(MAT_H)))); Bn.Hips.updateMatrixWorld(true);
    const spineD = J.neck.clone().sub(J.pelvis), Rh = aimQ(Y, X, spineD, J.hipR.clone().sub(J.hipL)), Rs = aimQ(Y, X, spineD, J.shR.clone().sub(J.shL));
    setWorld('Hips', Rh.clone().multiply(bindQ.Hips.clone()));
    [['Spine', 0.33], ['Spine1', 0.66], ['Spine2', 1]].forEach(([n, f]) => setWorld(n, Rh.clone().slerp(Rs, f).multiply(bindQ[n].clone())));
    const nk = J.head.clone().sub(J.neck); aim('Neck', 'Head', nk, J.hfwd, Z); aim('Head', 'HeadTop_End', nk, J.hfwd, Z);
    const nr = parAt(t, 'nr'); if (nr) { /* nr: hovedet [mod venstre skulder, hagen ind] i grader. Hagen ind: halsen rejses, og hovedet holdes lige, så det trækkes vandret tilbage */
      const f = J.fwd.clone().normalize(), rt = new THREE.Vector3().crossVectors(UP(1), f).normalize(), q = (a, d) => new THREE.Quaternion().setFromAxisAngle(a, d * nr.w * Math.PI / 180), wq = (n) => Bn[n].getWorldQuaternion(new THREE.Quaternion()), h = wq('Head');
      setWorld('Neck', q(f, -nr.v[0] * 0.5).multiply(q(rt, -nr.v[1])).multiply(wq('Neck'))); setWorld('Head', q(f, -nr.v[0]).multiply(h)); }
    /* benene først, så hænderne kan holdes fri af lårene */
    for (const S of ['Left', 'Right']) {
      const s = S === 'Left' ? 'R' : 'L', sg = S === 'Left' ? 1 : -1;
      /* ben */
      const hip = wp(S + 'UpLeg'), ank = J['ank' + s].clone().add(UP(MAT_H));
      let lp = B.legPole ? new THREE.Vector3(B.legPole[0] * sg, B.legPole[1], B.legPole[2]) : null;
      const lp0 = lp || bendOut(J['hip' + s], J['knee' + s], J['ank' + s], J.fwd);
      const kt = kneeAt(t, s); if (kt) { const w = kneeAt.w, mid = hip.clone().add(ank).multiplyScalar(0.5); lp = kt.sub(mid); if (w < 1) lp = lp.normalize().multiplyScalar(w).add(lp0.clone().normalize().multiplyScalar(1 - w)); }
      const kn = B.glat ? polV('k' + s, (lp || lp0).clone().normalize(), ank.clone().sub(hip), t) : lp || lp0;
      if (B.glat) { const x = parAt(t, 'x' + s.toLowerCase()), w = x ? x.v ** 3 : 0, d = ank.clone().sub(hip), l = d.length(); if (w > 0.01 && l > 0.2 && (hip.y < 0.6 || ank.y > 0.16)) { ank.copy(hip).addScaledVector(d, (l + (Math.max(l, D.leg * 1.01) - l) * w) / l); if (ank.y < 0.06) ank.y = 0.06; } } /* strakt ben i begge stillinger: strakt hele vejen */
      if (B.glat) { /* knæet holdes over gulvet: bøjeretningen drejes op om benets akse */ const d = ank.clone().sub(hip), l1 = hip.distanceTo(wp(S + 'Leg')), l2 = wp(S + 'Leg').distanceTo(wp(S + 'Foot')), q = Math.min(Math.max(d.length(), 0.05), l1 + l2 - 1e-4); d.normalize(); const aa = (l1 * l1 - l2 * l2 + q * q) / (2 * q), rr = Math.sqrt(Math.max(0, l1 * l1 - aa * aa)), u = kn.clone().addScaledVector(d, -kn.dot(d)).normalize(), cy = hip.y + d.y * aa, lim = 0.058, u1 = new THREE.Vector3(0, 1, 0).addScaledVector(d, -d.y), ul = u1.length();
        if (rr > 0.01 && ul > 0.05 && cy + u.y * rr < lim) { u1.normalize(); const sn = Math.min(1, (lim - cy) / (rr * ul)), sd = u.clone().addScaledVector(u1, -u.dot(u1)); if (sd.length() < 0.05) sd.crossVectors(d, u1); sd.normalize(); kn.copy(u1).multiplyScalar(sn).addScaledVector(sd, Math.sqrt(Math.max(0, 1 - sn * sn))); } }
      const lk = twoBone(S + 'UpLeg', S + 'Leg', S + 'Foot', ank, kn), kn2 = bendOut(hip, lk.mid, lk.end, kn);
      aim(S + 'UpLeg', S + 'Leg', lk.mid.clone().sub(hip), kn2, Z); aim(S + 'Leg', S + 'Foot', lk.end.clone().sub(lk.mid), kn2, Z);
      /* fod: flad på gulvet (squat, stående) eller vinkelret på skinnebenet og vippet, til tåen rører måtten */
      const shin = lk.end.clone().sub(lk.mid).normalize(), toeH = J['toe' + s].clone().sub(J['ank' + s]).setY(0); const fh = B.taaH != null ? B.taaH : fladeH(lk.end), ey = lk.end.y - fh; /* ey: anklens højde over den skammel, foden står på (ellers over gulvet) */
      const fdk = parAt(t, 'fd' + s.toLowerCase()); /* fodens retning i grader (0 = frem mod +z, plus mod +x), fx bagerste fod, der drejer i et cross */
      if (B.pivot && lk.end.y < D.ankY + MAT_H + 0.1 && shin.y < -0.5) { /* pivot: fodballen bliver i gulvet; løftes anklen, løftes hælen (cross, hook, uppercut) */
        let h = toeH.clone().setY(0); if (h.length() < 0.01) h.copy(J.fwd).setY(0); h.normalize();
        if (fdk) { const a = fdk.v * Math.PI / 180; h.multiplyScalar(1 - fdk.w).add(new THREE.Vector3(Math.sin(a), 0, Math.cos(a)).multiplyScalar(fdk.w)).normalize(); }
        const b0 = bindPos[S + 'ToeBase'].clone().sub(bindPos[S + 'Foot']), v0 = -b0.y / b0.length(), vv = Math.min(0.96, Math.max(v0, (lk.end.y - MAT_H) / b0.length()));
        aim(S + 'Foot', S + 'ToeBase', h.clone().multiplyScalar(Math.sqrt(1 - vv * vv)).add(UP(-vv)), Y, Y);
        if (vv > v0 + 0.01) aim(S + 'ToeBase', S + 'Toe_End', h.clone().add(UP(-0.04)), Y, Y); else { Bn[S + 'ToeBase'].quaternion.copy(bindL[S + 'ToeBase']); Bn[S + 'ToeBase'].updateMatrixWorld(true); }
      } else if (B.flat && lk.end.y < D.ankY + MAT_H + 0.03 && shin.y < -0.5) {
        const b0 = bindPos[S + 'ToeBase'].clone().sub(bindPos[S + 'Foot']), ang = Math.atan2(toeH.x, toeH.z); aim(S + 'Foot', S + 'ToeBase', b0.applyAxisAngle(Y, ang), Y, Y);
        Bn[S + 'ToeBase'].quaternion.copy(bindL[S + 'ToeBase']); Bn[S + 'ToeBase'].updateMatrixWorld(true);
      } else {
        /* foden peger samme vej som knæskallen (vinkelret på skinnebenet) og er let strakt i luften; kun hvis tåen ellers går i gulvet, vippes den op */
        let perp = kn2.clone().sub(shin.clone().multiplyScalar(kn2.dot(shin))); if (perp.length() < 0.2) perp = toeH.clone().sub(shin.clone().multiplyScalar(toeH.dot(shin))); perp.normalize();
        const rd = shin.y < 0 ? shin.clone().negate() : shin; let fd = perp.clone().multiplyScalar(Math.cos(0.3)).add(shin.clone().multiplyScalar(Math.sin(0.3))).normalize();
        if (B.kneel && (!B.glat || B.kneelH || shin.dot(lk.mid.clone().sub(hip).normalize()) < 0.72) && lk.end.y < (B.kneelH || 0) + 0.16 && Math.abs(shin.y) < (B.kneelH ? 0.97 : 0.5)) { /* knælende med vristen i gulvet: foden fortsætter skinnebenet, tæerne bagud */
          fd = shin.clone(); fd.y = Math.min(0, ((B.kneelH || 0) + MAT_H + 0.035 - lk.end.y) / D.ball); fd.normalize(); } /* kneelH: vristen på en flade (skammel) */
        else if (B.point && Math.abs(shin.y) < 0.6) { /* på maven: strakt vrist, tæerne bagud, men aldrig ned i gulvet */
          fd = shin.clone().add(perp.clone().multiplyScalar(0.28)).normalize(); fd.y = Math.max(fd.y, (MAT_H + 0.022 - lk.end.y) / D.ball); fd.normalize(); }
        else if (B.glat && !B.kneel && !B.point && J.fwd.y > -0.65 && spineD.y > 0.1 && shin.y < 0.2 && shin.y > -0.75 && shin.dot(J.fwd) < -0.25 && ey < 0.24) { /* bageste fod i et udfald: på fodballen med hælen løftet */
          const v = Math.min(0.97, Math.max(0.3, (ey - MAT_H - 0.022) / D.ball)), h = J.fwd.clone().setY(0).normalize(); fd = h.multiplyScalar(Math.sqrt(1 - v * v)).add(UP(-v)).normalize(); }
        else if ((!B.kneel || B.glat) && (B.toes || kn2.y < -0.3 || (B.glat && shin.dot(J.fwd) < 0 && J.fwd.y < -0.6)) && ey < 0.3 && shin.y > -0.9) { /* toes: true på øvelsen = altid på fodballen (strakte ben, hvor knæets retning er ubestemt: pike) */ /* på maven på tæerne (planke, armbøjning): fodballen står fast i gulvet, lige under anklen, uanset hvordan kroppen bevæger sig */
          const h = shin.clone().setY(0), hfb = J.fwd.clone().setY(0).negate(); if (hfb.length() > 0.01) h.add(hfb.normalize().multiplyScalar(Math.max(0, 0.15 - h.length()))); if (h.length() < 0.01) h.set(0, 0, -1); h.normalize(); /* glidende over i reserven, når skinnebenet står næsten lodret (ellers springer foden) */ const v = Math.min(1, Math.max(0.55, (ey - MAT_H - 0.022) / D.ball));
          fd = h.multiplyScalar(-Math.sqrt(1 - v * v)).add(UP(-v)).normalize(); }
        else if (B.tip && B.glat && (fh < 0.25 ? ey : lk.end.y) < 0.3 && shin.y < -0.6) { /* omregnede øvelser: flad fod, der vippes lige nok til, at fodballen bliver i gulvet, når hælen løftes */
          fd = perp.clone(); const y1 = MAT_H + 0.022 + (fh < 0.25 ? fh : 0); if (lk.end.y + fd.y * D.ball > y1) for (let i = 0; i < 26 && lk.end.y + fd.y * D.ball > y1; i++) fd = perp.clone().multiplyScalar(Math.cos(i * 0.04)).add(shin.clone().multiplyScalar(Math.sin(i * 0.04))).normalize(); else for (let i = 0; i < 40 && lk.end.y + fd.y * D.ball < y1; i++) fd = perp.clone().multiplyScalar(Math.cos(i * 0.04)).add(rd.clone().multiplyScalar(Math.sin(i * 0.04))).normalize(); }
        else if (B.tip && lk.end.y < 0.35 && shin.y < -0.7) { /* på tæerne: foden vippes ned, til fodballen står i gulvet, dog højst ca. 60° (i luften peger den strakt nedad, aldrig bagud) */
          for (let i = 0; i < 18 && lk.end.y + fd.y * D.ball > MAT_H + 0.025; i++) fd = perp.clone().multiplyScalar(Math.cos(0.3 + i * 0.04)).add(shin.clone().multiplyScalar(Math.sin(0.3 + i * 0.04))).normalize(); }
        else if (lk.end.y + fd.y * D.ball < MAT_H + 0.03) { fd = perp.clone();
          for (let i = 0; i < 40 && lk.end.y + fd.y * D.ball < MAT_H + 0.03; i++) fd = perp.clone().multiplyScalar(Math.cos(i * 0.04)).add(rd.clone().multiplyScalar(Math.sin(i * 0.04))).normalize(); }
        const av = B.glat ? P0['a' + s.toLowerCase()] || 0 : 0; if (Math.abs(av) > 0.01) { const op = shin.clone(); if (op.y > 0 || lk.end.y > MAT_H + 0.2) op.negate(); else op.copy(UP(1)); op.addScaledVector(fd, -op.dot(fd)).normalize(); fd = fd.multiplyScalar(Math.cos(av)).addScaledVector(op, Math.sin(av)).normalize(); } /* ankelvinkel: plus = tæerne op */
        aim(S + 'Foot', S + 'ToeBase', fd, lk.mid.clone().sub(lk.end), Y);
        const ball = wp(S + 'ToeBase');
        if (ball.y - fh < MAT_H + 0.09 && fd.y < -0.5) { const td = J.neck.clone().sub(J.pelvis).setY(0); if (td.length() < 0.1) td.copy(fd).setY(0); td.normalize(); td.y = -Math.max(0, ball.y - fh - MAT_H - 0.012) / 0.06; aim(S + 'ToeBase', S + 'Toe_End', td, Y, Y); }
        else { Bn[S + 'ToeBase'].quaternion.copy(bindL[S + 'ToeBase']); Bn[S + 'ToeBase'].updateMatrixWorld(true); }
        const tk = parAt(t, 'tk'); if (tk) setWorld(S + 'ToeBase', new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3().crossVectors(fd, UP(1)).normalize(), tk.v * tk.w * Math.PI / 180).multiply(Bn[S + 'ToeBase'].getWorldQuaternion(new THREE.Quaternion()))); /* tk: tæerne op (plus) eller krøllet ned (minus), grader */
      }
    }
    const BEN = B.db ? ['Left', 'Right'].flatMap(q => [[wp(q + 'UpLeg'), wp(q + 'Leg'), 0.13, 0.08], [wp(q + 'Leg'), wp(q + 'Foot'), 0.072, 0.05]]) : []; /* lår og skinneben som kapsler */
    const gulvH = {};
    for (const S of ['Left', 'Right']) {
      const s = S === 'Left' ? 'R' : 'L', sg = S === 'Left' ? 1 : -1, dbO = new THREE.Vector3(); /* dbO: hånden rykkes, så håndvægtens skiver går fri af benene */
      for (let pas = 0; pas < 6; pas++) {
      /* arm */
      const cp = parAt(t, 'c' + s.toLowerCase()); /* skulderen: [løft, frem] i grader (kravebenet), fx skulderen op mod hagen i jab og cross */
      Bn[S + 'Shoulder'].quaternion.copy(bindL[S + 'Shoulder']); Bn[S + 'Shoulder'].updateMatrixWorld(true); /* nulstil hvert billede, så drejet ikke hober sig op */
      if (cp) { const c = wp(S + 'Arm').sub(wp(S + 'Shoulder')).normalize(), up = spineD.clone().normalize(), fw = J.fwd.clone().normalize();
        const qe = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3().crossVectors(c, up).normalize(), cp.v[0] * cp.w * Math.PI / 180), qp = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3().crossVectors(c, fw).normalize(), cp.v[1] * cp.w * Math.PI / 180);
        setWorld(S + 'Shoulder', qe.multiply(qp).multiply(Bn[S + 'Shoulder'].getWorldQuaternion(new THREE.Quaternion()))); }
      let sh = wp(S + 'Arm'); const hs = (B.handOn || 0), onF = J['hand' + s].y < hs + 0.06; /* hånden står på gulvet eller en flade (handOn = fladens højde) */
      const wr = onF ? WR : WR * Math.max(0, 1 - (J['hand' + s].y - hs - 0.06) / 0.12); /* håndleddets højde over fladen glider ind, når hånden nærmer sig gulvet (ellers stikker fingrene ned, og hele kroppen hopper et billede) */
      let hand = J['hand' + s].clone().add(UP(MAT_H + wr)).add(dbO);
      if (onF) { const Rr = D.arm * 0.99, dy = sh.y - hand.y, hv = new THREE.Vector3(hand.x - sh.x, 0, hand.z - sh.z), hl = hv.length(), mx = Math.sqrt(Math.max(0, Rr * Rr - dy * dy)); if (hl > mx) { hand.x = sh.x + hv.x * mx / hl; hand.z = sh.z + hv.z * mx / hl; } }
      if (B.glat && !onF) { const x = parAt(t, 'y' + s.toLowerCase()), w = x ? x.v ** 3 : 0, d = hand.clone().sub(sh), l = d.length(); if (w > 0.01 && l > 0.12) hand.copy(sh).addScaledVector(d, (l + (Math.max(l, D.arm) - l) * w) / l); }
      if ((B.swing === true || B.glat) && !B.swK && !swRec && !polRec) { swRec = true; const K0 = []; let q = 0; for (const [, d] of B.raw) { const o = {}; swOut = o; poseAt(q + 1e-4); K0.push(o); q += d; } swRec = false; swOut = null; B.swK = K0; return poseAt(t); }
      if (swOut) swOut[s] = [hand.clone().sub(sh), onF];
      if (B.swing === true && B.swK && !swRec) { /* armsving: hånden føres i en bue foran skulderen fra stilling til stilling (vinkel og afstand for sig) i stedet for lige gennem skulderen */
        const n = B.raw.length, tot = loopLen(); let q = ((t % tot) + tot) % tot, i = 0; while (i < n - 1 && q >= B.raw[i][1]) q -= B.raw[i++][1];
        const [a, fa] = B.swK[i][s], [b, fb] = B.swK[(i + 1) % n][s], u = Math.min(1, q / B.raw[i][1]), sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, e = B.raw[i][0].e === 'lin' ? u : sm(u);
        if (!(fa && fb)) { const pa = Math.atan2(a.y, a.z), pb = Math.atan2(b.y, b.z), ra = Math.hypot(a.y, a.z), rb = Math.hypot(b.y, b.z), ph = pa + (pb - pa) * e, rr = ra + (rb - ra) * e, w = (fa ? sm(u / 0.4) : 1) * (fb ? sm((1 - u) / 0.4) : 1);
          hand.lerp(new THREE.Vector3(a.x + (b.x - a.x) * e, rr * Math.sin(ph), rr * Math.cos(ph)).add(sh), w); } }
      if (B.glat && B.swing !== true && B.swK && !swRec) { /* en strakt eller halvstrakt arm, der flyttes langt, føres i en bue foran kroppen i stedet for tværs gennem skulder og hoved */
        const n = B.raw.length, tot = loopLen(); let q = ((t % tot) + tot) % tot, i = 0; while (i < n - 1 && q >= B.raw[i][1]) q -= B.raw[i++][1]; const [a, fa] = B.swK[i][s], [b, fb] = B.swK[(i + 1) % n][s], la = a.length(), lb = b.length(), w0 = Math.max(0, a.angleTo(b) - 0.9) / 2.2;
        if (!fa && !fb && w0 > 0 && Math.min(la, lb) > 0.24) { const u = Math.min(1, q / B.raw[i][1]), e = B.raw[i][0].e === 'lin' ? u : u * u * (3 - 2 * u), fw = J.fwd.clone().normalize(), rt = new THREE.Vector3().crossVectors(spineD, fw).normalize(), c = fw.addScaledVector(rt, sg * 0.35), da = a.clone().divideScalar(la), db = b.clone().divideScalar(lb);
          hand.copy(da.multiplyScalar(1 - e).addScaledVector(db, e).addScaledVector(c, 4 * e * (1 - e) * Math.min(1, w0 * 1.3))).normalize().multiplyScalar(la + (lb - la) * e).add(sh); } }
      if (B.glat && B.swK && !swRec && !onF && !B.partner) { const n = B.raw.length, tot = loopLen(); let q = ((t % tot) + tot) % tot, i = 0; while (i < n - 1 && q >= B.raw[i][1]) q -= B.raw[i++][1]; const m = Math.min(0.26, B.swK[i][s][0].length(), B.swK[(i + 1) % n][s][0].length()), rl = hand.clone().sub(sh), fw = J.fwd.clone().normalize(), al = rl.dot(fw), pp = rl.lengthSq() - al * al; if (rl.lengthSq() < m * m) hand.add(fw.multiplyScalar(Math.sqrt(Math.max(0, m * m - pp)) - al)); } /* hånden går ikke tættere på skulderen undervejs end i stillingerne selv */
      if (typeof B.swing === 'number' && !onF) { const rl = hand.clone().sub(sh), fw = J.fwd.clone().normalize(), al = rl.dot(fw), pp = rl.lengthSq() - al * al, m2 = B.swing * B.swing; if (rl.lengthSq() < m2) hand.add(fw.multiplyScalar(Math.sqrt(Math.max(0, m2 - pp)) - al)); } /* swing: hånden holdes mindst så langt fra skulderen, så armen svinger strakt frem og op i stedet for at folde sig sammen på vejen */
      let ap = B.armPole ? new THREE.Vector3(B.armPole[0] * sg, B.armPole[1], B.armPole[2]) : null;
      if (B.arc) { /* arc: albuens retning følger armens (ned: albuen bagud, frem: nedad, op: fremad), så den aldrig vender om på vejen op eller ned */
        const fw = J.fwd.clone().normalize(), rt = new THREE.Vector3().crossVectors(spineD, fw).normalize().multiplyScalar(sg), dn = spineD.clone().normalize().negate();
        ap = dn.addScaledVector(rt, 0.35).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(fw, hand.clone().sub(sh).normalize())); }
      const ap0 = ap || bendOut(J['sh' + s], J['elb' + s], J['hand' + s], J.fwd.clone().negate()).multiplyScalar(0.3);
      const et = kneeAt(t, s, 'e'); if (et) { const w = kneeAt.w; ap = et.sub(sh.clone().add(hand).multiplyScalar(0.5)); if (w < 1) ap = ap.normalize().multiplyScalar(w).add(ap0.clone().normalize().multiplyScalar(1 - w)); }
      const out = (ap || ap0).clone().normalize(); if (B.glat) out.copy(polV('a' + s, out, hand.clone().sub(sh), t, polRec && !onF ? { sh: sh.clone(), hand: hand.clone(), up: spineD.clone().normalize(), fw: J.fwd.clone().normalize(), rt: J.shR.clone().sub(J.shL).normalize().multiplyScalar(sg) } : polRec ? { sh: sh.clone(), hand: hand.clone(), up: UP(0), fw: UP(0), rt: UP(0) } : null)).normalize();
      { /* skulderen følger armen: kravebenet løftes, når armen kommer op over 45 grader, og føres frem eller tilbage med den. Uden det ligner en løftet arm en vinge.
           Er armen næsten strakt, flytter hånden med, så den bliver strakt; står hånden på gulvet, bliver skulderen, hvor den er, når armen er strakt */
        const m0 = twoBone(S + 'Arm', S + 'ForeArm', S + 'Hand', hand, out).mid.sub(sh).normalize(), up = spineD.clone().normalize(), fw = J.fwd.clone().normalize(), ud = new THREE.Vector3().crossVectors(up, fw).normalize().multiplyScalar(sg), blid = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
        const gr = 180 / Math.PI * Math.acos(Math.min(1, Math.max(-1, -m0.dot(up)))), straekt = blid((hand.distanceTo(sh) / D.arm - 0.82) / 0.16), gulv = onF ? 1 : Math.min(1, Math.max(0, 1 - (J['hand' + s].y - hs - 0.06) / 0.12)), k = (1 - gulv * straekt) * (1 - (cp ? cp.w : 0));
        const loeft = 34 * ((1 - gulv) * blid((gr - 45) / 115) + gulv * blid((gr - 90) / 80)) * k, fd = m0.dot(fw), frem = (fd > 0 ? 14 * fd : 12 * fd) * k + 10 * Math.max(0, -m0.dot(ud)) * k;
        if (Math.abs(loeft) + Math.abs(frem) > 0.05) { const c = sh.clone().sub(wp(S + 'Shoulder')).normalize(), rad = Math.PI / 180, q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3().crossVectors(c, up).normalize(), loeft * rad).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3().crossVectors(c, fw).normalize(), frem * rad));
          setWorld(S + 'Shoulder', q.multiply(Bn[S + 'Shoulder'].getWorldQuaternion(new THREE.Quaternion()))); const ny = wp(S + 'Arm'); if (gulv < 1) hand.addScaledVector(ny.clone().sub(sh), straekt * (1 - gulv)); sh = ny; } }
      { const d = hand.clone().sub(sh), l = d.length(); if (l < ALBUE_MIN) hand.copy(sh).add(l > 0.01 ? d.multiplyScalar(ALBUE_MIN / l) : J.fwd.clone().normalize().multiplyScalar(ALBUE_MIN)); } /* albuen bøjer højst ca. 148 grader */
      freeArm(S, sg, sh, hand, out, onF);
      { const d = hand.clone().sub(sh), l = d.length(); if (!onF && l < ALBUE_MIN && l > 0.01) hand.copy(sh).add(d.multiplyScalar(ALBUE_MIN / l)); }
      const ik = twoBone(S + 'Arm', S + 'ForeArm', S + 'Hand', hand, out), out2 = bendOut(sh, ik.mid, ik.end, out);
      aim(S + 'Arm', S + 'ForeArm', ik.mid.clone().sub(sh), out2.clone().negate(), Z);
      aim(S + 'ForeArm', S + 'Hand', ik.end.clone().sub(ik.mid), out2.clone().negate(), Z);
      if (onF) { /* fingrene fortsætter underarmen (armene langs siden, underarm i gulvet); står underarmen lodret, peger de frem mod hovedet */
        const hd = J.neck.clone().sub(J.pelvis).setY(0); if (hd.length() < 0.1) hd.copy(J.fwd).setY(0); hd.normalize().applyAxisAngle(Y, (B.handYaw != null ? B.handYaw * Math.PI / 180 : 0.18) * sg); /* handYaw: fingrene drejet ud (+) eller ind (−) */
        const fa = ik.end.clone().sub(ik.mid).normalize(), fh = fa.clone().setY(0), w = Math.min(1, Math.max(0, (fh.length() - 0.3) / 0.35));
        if (B.fing) hd.copy(J.ankR).add(J.ankL).multiplyScalar(0.5).sub(J.pelvis).setY(0).normalize(); /* hænderne bag kroppen: fingrene frem mod fødderne */
        else if (w > 0) hd.multiplyScalar(1 - w).add(fh.normalize().multiplyScalar(w)).normalize();
        aim(S + 'Hand', S + 'HandMiddle1', hd, UP(-1), UP(-1)); }
      else aim(S + 'Hand', S + 'HandMiddle1', ik.end.clone().sub(ik.mid), out2.clone().negate(), Z);
      const pp = onF ? null : parAt(t, 'p' + s.toLowerCase()); /* håndfladens retning pr. stilling (pr/pl): hånden drejes om underarmen, halvdelen af drejet tages i underarmen */
      if (pp) { const fa = ik.end.clone().sub(ik.mid).normalize(), want = new THREE.Vector3(...pp.v); want.sub(fa.clone().multiplyScalar(want.dot(fa)));
        if (want.length() > 0.1) { want.normalize(); const hq = Bn[S + 'Hand'].getWorldQuaternion(new THREE.Quaternion()), cur = R.palm[S].clone().applyQuaternion(hq); cur.sub(fa.clone().multiplyScalar(cur.dot(fa))).normalize();
          const ang = Math.atan2(new THREE.Vector3().crossVectors(cur, want).dot(fa), cur.dot(want)) * pp.w;
          setWorld(S + 'ForeArm', new THREE.Quaternion().setFromAxisAngle(fa, ang * 0.5).multiply(Bn[S + 'ForeArm'].getWorldQuaternion(new THREE.Quaternion())));
          setWorld(S + 'Hand', new THREE.Quaternion().setFromAxisAngle(fa, ang).multiply(hq)); } }
      if (!onF && B.twist) { const fa = ik.end.clone().sub(ik.mid).normalize(); setWorld(S + 'Hand', new THREE.Quaternion().setFromAxisAngle(fa, B.twist * sg * Math.PI / 180).multiply(Bn[S + 'Hand'].getWorldQuaternion(new THREE.Quaternion()))); }
      const gd = onF ? null : B.plet && !B.pletRet ? { v: [0, 1, 0], w: 1 } : parAt(t, 'g' + s.toLowerCase()); /* pletRet: pletterne følger gr/gl i stedet for at pege op */ /* gr/gl: fingrenes retning (hånd på væg, på hoften, mod en makker); pr/pl er håndfladens */
      if (gd && Math.hypot(...gd.v) > 0.1) { const q0 = Bn[S + 'Hand'].getWorldQuaternion(new THREE.Quaternion()), pf = pp ? new THREE.Vector3(...pp.v) : B.plet ? J.fwd.clone() : R.palm[S].clone().applyQuaternion(q0); aim(S + 'Hand', S + 'HandMiddle1', new THREE.Vector3(...gd.v).normalize(), pf, UP(-1)); if (gd.w < 1) { const q1 = Bn[S + 'Hand'].getWorldQuaternion(new THREE.Quaternion()); setWorld(S + 'Hand', q0.slerp(q1, gd.w)); } }
      floorHand(S, onF, hs); gulvH[S] = onF;
      if (onF || B.goblet || !R.dbs[S].visible) break;
      const dg = R.dbs[S], dc = dg.getWorldPosition(new THREE.Vector3()), da = new THREE.Vector3(0, 1, 0).transformDirection(dg.matrixWorld), stoed = new THREE.Vector3();
      for (const e of [-0.09, 0.09]) for (const [a, b, r0, r1] of BEN) { const c = dc.clone().addScaledVector(da, e), ab = b.clone().sub(a), k = Math.min(1, Math.max(0, c.clone().sub(a).dot(ab) / ab.lengthSq())), n = c.sub(a.clone().addScaledVector(ab, k)), l = n.length(); n.divideScalar(l || 1);
        const q = Math.abs(n.dot(da)), ind = r0 + (r1 - r0) * k + 0.064 * Math.sqrt(1 - q * q) + 0.025 * q - l; if (ind > stoed.length()) stoed.copy(n).multiplyScalar(ind); }
      if (stoed.length() < 0.002) break; if (B.dbSide) stoed.set(sg * stoed.length(), 0, 0); /* udfald: kun ud til siden, ellers springer hånden fra bag låret til foran */ stoed.y = 0; dbO.add(stoed); }
    }
    if (B.bar || B.ball) { /* power bar og medicinbold: hænderne drejes om underarmen, så grebet passer */
      const sh = c0(wp('LeftArm'), wp('RightArm'));
      for (const [S, O] of [['Left', 'Right'], ['Right', 'Left']]) { const h = wp(S + 'Hand'), fa = h.clone().sub(wp(S + 'ForeArm')).normalize(), ac = wp(O + 'Hand').sub(h);
        let want; if (B.bar) want = ac.sub(fa.clone().multiplyScalar(ac.dot(fa))).normalize().multiplyScalar(B.bar === 'u' ? -1 : 1); /* overhåndsgreb: pegefingeren ind mod midten; underhåndsgreb ('u'): ud */
        else { want = new THREE.Vector3().crossVectors(ac, fa).normalize(); const sA = wp(S + 'Arm'), eo = wp(S + 'ForeArm').sub(sA.clone().add(h).multiplyScalar(0.5)).negate(); eo.sub(fa.clone().multiplyScalar(eo.dot(fa)));
          const ref = eo.length() > 0.02 ? eo : sh.clone().sub(h).add(J.fwd.clone().multiplyScalar(-0.6)); if (want.dot(ref) < 0) want.negate(); } /* bolden: håndfladerne mod hinanden, tommelfingeren mod albuens inderside (neutralt greb), ved strakt arm mod skulderen */
        const cur = wp(S + 'HandIndex1').sub(wp(S + 'HandPinky1')); cur.sub(fa.clone().multiplyScalar(cur.dot(fa))).normalize();
        const ang = Math.atan2(new THREE.Vector3().crossVectors(cur, want).dot(fa), cur.dot(want)); setWorld(S + 'Hand', new THREE.Quaternion().setFromAxisAngle(fa, ang * (1 - flyver(t))).multiply(Bn[S + 'Hand'].getWorldQuaternion(new THREE.Quaternion()))); }
    }
    if (!swRec && !polRec) menneskeligt();
    if (B.rope) { /* sjippetov: håndtag i hænderne, tovet drejer rundt om aksen gennem hænderne og passerer under fødderne ved t0 */
      const THREE = T, rp = B.rope; if (!R.rope) { const M = (c, r) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.1 });
        const tube = new THREE.Mesh(new THREE.BufferGeometry(), M(0xc8ff00, 0.45)); tube.castShadow = true; const hs = [0, 1].map(() => { const g = new THREE.Group(), c = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.015, 0.15, 14), M(0x1c1f24, 0.5)), e = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.02, 14), M(0xc8ff00, 0.4)); e.position.y = -0.065; g.add(c, e); g.traverse(m => { m.castShadow = true; }); return g; });
        R.scene.add(tube, ...hs); R.rope = { tube, hs }; }
      const ends = ['Left', 'Right'].map((S, i) => { const a = wp(S + 'HandIndex1'), b = wp(S + 'HandPinky1'), ax = a.clone().sub(b).normalize(), c = R.dbs[S].getWorldPosition(new THREE.Vector3()).sub(ax.clone().multiplyScalar(0.025)); /* håndtaget sidder inde i den lukkede hånd (samme greb som håndvægten) og stikker ud under lillefingeren */
        const h = R.rope.hs[i]; h.position.copy(c); h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ax); return c.clone().add(ax.multiplyScalar(0.08)); }); /* tovet går ud af håndtagets top over tommelfingeren */
      const ph = 2 * Math.PI * (t - rp.t0) / rp.per * (rp.dir || 1), d = new THREE.Vector3(0, -Math.cos(ph), -Math.sin(ph)), mid = ends[0].clone().add(ends[1]).multiplyScalar(0.5), rad = 1.08, lift = MAT_H + 0.005 + rad - mid.y; /* stort tov: buen går fra gulvet under fødderne til over hovedet, med midten over hænderne */
      const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40, w = Math.pow(Math.sin(Math.PI * u), 0.4), us = (1 - Math.cos(Math.PI * u)) / 2; const q = ends[0].clone().lerp(ends[1], u), sx = (e) => Math.sign(e.x || 1) * Math.max(Math.abs(e.x - mid.x), 0.42) + mid.x; q.x += (sx(ends[0]) * (1 - us) + sx(ends[1]) * us - q.x) * w; q.y += lift * w; pts.push(q.add(d.clone().multiplyScalar(rad * w))); } /* tovet går hurtigt ud fra hænderne og holdes mindst 0,42 m ud til hver side (også med krydsede arme), så det går uden om kroppen */
      R.rope.tube.geometry.dispose(); R.rope.tube.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.0065, 6, false); }
    if (R.rope) { R.rope.tube.visible = !!B.rope; R.rope.hs.forEach(h => { h.visible = !!B.rope; }); }
    if (B.bar || B.ball) { /* power bar og medicinbold: hænderne drejes om underarmen, så grebet passer, og tingen lægges mellem hænderne */
      const THREE = T, V = THREE.Vector3, Q = THREE.Quaternion; if (!R.gear) { const M = (c, r, m = 0.1) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
        const bar = new THREE.Group(), tube = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.2, 18), M(0x22262c, 0.45, 0.3)); bar.add(tube);
        for (const y of [-0.6, 0.6]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.035, 18), M(0xc8ff00, 0.4)); cap.position.y = y; bar.add(cap); }
        for (const y of [-0.42, 0.42]) { const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.3, 18), M(0x30353d, 0.8)); pad.position.y = y; bar.add(pad); }
        const ball = new THREE.Group(), core = new THREE.Mesh(new THREE.SphereGeometry(0.12, 40, 28), M(0x262a31, 0.75)); ball.add(core);
        for (const r of [0, Math.PI / 2]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1205, 0.006, 8, 64), M(0xc8ff00, 0.4)); ring.rotation.y = r; ball.add(ring); }
        [bar, ball].forEach(o => o.traverse(m => { if (m.isMesh) m.castShadow = true; })); R.scene.add(bar, ball); R.gear = { bar, ball }; }
      const grip = (S) => R.dbs[S].getWorldPosition(new V()); /* samme greb som håndvægtens håndtag: inde i den lukkede hånd */
      const gL = grip('Left'), gR = grip('Right'), mid = c0(gL, gR);
      if (B.bar) { R.gear.bar.position.copy(mid); R.gear.bar.quaternion.setFromUnitVectors(new V(0, 1, 0), gR.clone().sub(gL).normalize()); }
      else { const pc = (S) => { const a = wp(S + 'HandIndex1'), b = wp(S + 'HandPinky1'); return c0(a, b).add(wp(S + 'Hand')).multiplyScalar(0.5); }; R.gear.ball.position.copy(c0(pc('Left'), pc('Right')));
        const f = B.ballFly, tt = f ? ((t % B.tot) + B.tot) % B.tot : 0; if (f && f.k && tt > f.a && tt < f.b) { /* bolden flyver frit (kast i gulvet) mellem f.a og f.b; den glider ud af og ind i hænderne */
          const k = f.k; let i = 0; while (i < k.length - 2 && tt > k[i + 1][0]) i++; const a = k[i], b = k[i + 1], u = Math.min(1, Math.max(0, (tt - a[0]) / (b[0] - a[0]))), e = b[4] === 'i' ? u * u : b[4] === 'o' ? 1 - (1 - u) * (1 - u) : u;
          const fp = new V(a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e, a[3] + (b[3] - a[3]) * e), w = Math.min(1, (tt - f.a) / 0.04, (f.b - tt) / 0.05); R.gear.ball.position.lerp(fp, w); } } }
    const kn = parAt(t, 'kn'); if (kn) for (const S of ['Left', 'Right']) for (const [b, , q2] of R.fist[S]) b.quaternion.copy(bindL[b.name.replace(/^mixamorig:?/, '')]).slerp(q2, kn.v * kn.w); /* kn: hænderne knyttes (0-1) undervejs */
    const bx = parAt(t, 'bx'), bo = bx && PC[applied] && PC[applied].userData.bold; if (bo) { bo.position.x = bx.v; bo.rotation.z = -bx.v / bo.geometry.parameters.radius; } /* bx: bolden i salen ruller til siden */
    for (const [S, kk] of [['Left', 'gbr'], ['Right', 'gbl']]) { const o = parAt(t, kk); if (o) for (const [b, q] of R.fist[S]) b.quaternion.copy(bindL[b.name.replace(/^mixamorig:?/, '')]).slerp(q, o.v * o.w); } /* gbr/gbl: grebet pr. hånd, 1 = lukket om stangen, 0 = åben hånd (slipper og griber igen) */
    if (R.gear) { R.gear.bar.visible = !!B.bar; R.gear.ball.visible = !!B.ball; if (!B.ballFly || B.ballFly.c == null) R.gear.ball.rotation.x = 0; }
    if (B.goblet) { const g = R.dbs.Left, h = Bn.LeftHand, m = wp('LeftHandMiddle1').add(wp('RightHandMiddle1')).multiplyScalar(0.5); if (B.goblet === 'cup') m.y -= 0.075; else for (const S of ['Left', 'Right']) m.addScaledVector(R.palm[S].clone().applyQuaternion(Bn[S + 'Hand'].getWorldQuaternion(new THREE.Quaternion())), HQ_GRIP[1] / 2); /* 'cup': hænderne under vægtens top; ellers griber begge hænder om håndtaget */
      g.position.copy(h.worldToLocal(m)); g.quaternion.copy(h.getWorldQuaternion(new THREE.Quaternion()).invert()); }
    let lowY = 1e9; for (const n of ['LeftToe_End', 'RightToe_End', 'LeftHandMiddle1', 'RightHandMiddle1', 'Head']) lowY = Math.min(lowY, wp(n).y);
    if (lowY < MAT_H + 0.005) liftHips(MAT_H + 0.005 - lowY);
    twistFig(T, Bn, R.fig); ekstraAt(t, J);
    if (B.partner && B2 === B.partner && !swRec && !polRec && !roRec && !R.erMakker) { const tt = t % B2.tot; somMakker(() => poseAt(tt)); if ((B.ekstra || []).includes('reb')) rebAt(); if (B.ballFly && B.ballFly.c != null && !mbRec) makkerBold(t); }
  }
  /* Kast frem og tilbage med makker: ballFly { a, c, d, b, rul } = jeg slipper, makkeren griber, makkeren slipper, jeg griber. Bolden flyver i en rigtig kasteparabel fra hænder til hænder
     (rul: den ruller tilbage hen ad gulvet). Hver figur har sin egen bold, og kun den, der har bolden, viser den. */
  let mbRec = false;
  function makkerBold(t) {
    const f = B.ballFly, tt = ((t % B.tot) + B.tot) % B.tot, mig = R.gear && R.gear.ball, ham = R2.gear && R2.gear.ball; if (!mig || !ham) return;
    if (!B.kast) { mbRec = true; const pk = (q, hvem) => { poseAt(q); return (hvem ? ham : mig).position.clone(); }; B.kast = [pk(f.a, 0), pk(f.c, 1), pk(f.d, 1), pk(f.b, 0)]; mbRec = false; return poseAt(t); }
    const [A, C, D2, E] = B.kast, har = tt >= f.c && tt <= f.d; ham.visible = har; mig.visible = !har; if (har || tt <= f.a || tt >= f.b) return;
    const ud = tt < f.c, a = ud ? A : D2, b = ud ? C : E, tid = ud ? f.c - f.a : f.b - f.d, u = (tt - (ud ? f.a : f.d)) / tid, p = mig.position.copy(a).lerp(b, u);
    if (!ud && f.rul) { const g = MAT_H + 0.12, bl = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }; p.copy(a).lerp(b, 1 - Math.pow(1 - u, 1.35)); p.y = g + (a.y - g) * (1 - bl(u / 0.12)) + (b.y - g) * bl((u - 0.9) / 0.1); mig.rotation.x = (p.z - a.z) / 0.12; }
    else { p.y += 4.905 * tid * tid * u * (1 - u); mig.rotation.x = (ud ? -1 : 1) * u * 2.5; } }
  /* udstyr, der lægges på plads efter kroppen: kettlebell, TRX, slidere, bold ved fødder eller knæ, håndvægt på skinnebenene og plethandsker */
  function ekstraAt(t, J) {
    const e = B.ekstra || [], noget = B.kb || B.plet || e.length; if (!R.eks) { if (!noget) return; R.eks = { g: new T.Group(), d: {} }; R.scene.add(R.eks.g); }
    const X = R.eks, V = T.Vector3, Bn = R.Bn, wp = (n) => Bn[n].getWorldPosition(new V()), mid = (a, b) => a.clone().add(b).multiplyScalar(0.5), M = (c, r, m = 0.1) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
    X.g.visible = !!noget; for (const k in X.d) X.d[k].visible = false; if (!noget) return;
    const ting = (k, lav) => { let o = X.d[k]; if (!o) { o = X.d[k] = lav(); o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } }); X.g.add(o); } o.visible = true; return o; };
    const stang = (k, a, b, r, c) => { const o = ting(k, () => new T.Mesh(new T.CylinderGeometry(1, 1, 1, 12), M(c, 0.55))), d = b.clone().sub(a); o.position.copy(mid(a, b)); o.scale.set(r, d.length(), r); o.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize()); return o; };
    const bold = () => { const g = new T.Group(); g.add(new T.Mesh(new T.SphereGeometry(0.12, 40, 28), M(0x262a31, 0.75))); for (const r of [0, Math.PI / 2]) { const q = new T.Mesh(new T.TorusGeometry(0.1205, 0.006, 8, 64), M(0xc8ff00, 0.4)); q.rotation.y = r; g.add(q); } return g; };
    const grip = (S) => R.dbs[S].getWorldPosition(new V()), paaTvaers = (S) => wp(S + 'HandIndex1').sub(wp(S + 'HandPinky1')).normalize(), fore = (S) => wp(S + 'Hand').sub(wp(S + 'ForeArm')).normalize();
    if (B.kb) { const S = B.kb === 'l' ? 'Right' : 'Left', to = B.kb === 'b', c = to ? mid(grip('Left'), grip('Right')) : grip(S), sd = to ? grip('Left').sub(grip('Right')) : paaTvaers(S), f = to ? fore('Left').add(fore('Right')).normalize() : fore(S);
      const w = Math.min(1, Math.max(0, (0.35 - f.y) / 0.35)), dn = new V(0, -1, 0).lerp(f, w * 0.85), ud = wp('LeftArm').sub(wp('RightArm')).normalize().multiplyScalar(S === 'Left' ? 1 : -1); if (!to && f.y > 0.35) dn.addScaledVector(ud, 0.75 * Math.min(1, (f.y - 0.35) / 0.35)); if (B.kbVend) dn.set(0, 1, 0); dn.normalize();
      const x = sd.projectOnPlane(dn).normalize(), y = dn.clone().negate(), z = new V().crossVectors(x, y), k = ting('kb', () => UDSTYR.kettlebell(T)); k.position.copy(c); k.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); }
    if (e.includes('ballfeet')) ting('bold', bold).position.copy(mid(mid(wp('LeftFoot'), wp('RightFoot')), mid(wp('LeftToeBase'), wp('RightToeBase'))));
    if (e.includes('ballknees')) ting('bold', bold).position.copy(mid(wp('LeftLeg'), wp('RightLeg')));
    if (e.includes('dbshins')) { const a = mid(wp('LeftFoot'), wp('RightFoot')), k = mid(wp('LeftLeg'), wp('RightLeg')), o = ting('dbs', () => UDSTYR.haandvaegt(T)), sk = a.clone().sub(k).normalize(), x = wp('LeftFoot').sub(wp('RightFoot')).normalize(), op = new V().crossVectors(sk, x).normalize(); if (op.dot(wp('LeftToeBase').sub(wp('LeftFoot'))) < 0) op.negate(); o.position.copy(a).addScaledVector(sk, -0.05).addScaledVector(op, 0.1); o.quaternion.setFromUnitVectors(new V(0, 1, 0), x); }
    const skive = () => new T.Mesh(new T.CylinderGeometry(0.105, 0.105, 0.012, 36), M(0xc8ff00, 0.35));
    for (const S of ['Left', 'Right']) { if (e.includes('slide')) { const o = ting('sf' + S, skive), a = wp(S + 'ToeBase'), f = wp(S + 'Foot'), q = f.y < 0.14 ? mid(a, f) : a; if (wp(S + 'Leg').y < 0.13) q.copy(wp(S + 'Leg')); o.position.set(q.x, MAT_H + 0.004, q.z); }
      if (e.includes('slidehands')) { const o = ting('sh' + S, skive), a = mid(wp(S + 'Hand'), wp(S + 'HandMiddle1')); o.position.set(a.x, MAT_H + 0.004, a.z); }
      if (B.plet) { const o = ting('pl' + S, () => UDSTYR.plet(T)), h = mid(wp(S + 'Hand'), wp(S + 'HandMiddle1')), pn = R.palm[S].clone().applyQuaternion(Bn[S + 'Hand'].getWorldQuaternion(new T.Quaternion())).normalize(), op = wp(S + 'HandMiddle1').sub(wp(S + 'Hand')).normalize(); o.position.copy(h).addScaledVector(pn, 0.028).addScaledVector(op, 0.02); o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new V().crossVectors(op, pn).normalize(), op, pn)); } }
    if (e.includes('trx') || e.includes('trxfeet') || e.includes('trxfootl')) { const A = new V(...(B.trxA || [0, 2.4, -1])), hb = e.includes('trx'), ends = hb ? [grip('Left'), grip('Right')] : (e.includes('trxfootl') ? ['Right'] : ['Left', 'Right']).map(S => mid(wp(S + 'Foot'), wp(S + 'ToeBase')).add(new V(0, -0.03, 0)));
      const m = ends.length > 1 ? mid(ends[0], ends[1]) : ends[0], Sp = A.clone().lerp(m, 0.55); stang('tr0', A, Sp, 0.013, 0x22262c); ends.forEach((q, i) => { const ax = hb ? paaTvaers(i ? 'Right' : 'Left') : wp((ends.length > 1 && !i ? 'Left' : 'Right') + 'Foot').sub(wp((ends.length > 1 && !i ? 'Left' : 'Right') + 'ToeBase')).cross(new V(0, 1, 0)).normalize(), a = q.clone().addScaledVector(ax, 0.065), b = q.clone().addScaledVector(ax, -0.065), up = Sp.clone().sub(q).normalize(), t0 = q.clone().addScaledVector(up, 0.15);
        stang('tg' + i, a, b, 0.016, 0x15171a); stang('ta' + i, a, t0, 0.006, 0xe8b400); stang('tb' + i, b, t0, 0.006, 0xe8b400); stang('ts' + i, t0, Sp, 0.009, 0xe8b400); }); }
  }
  /* reb eller håndklæde mellem figuren og makkeren */
  function rebAt() { const X = R.eks, V = T.Vector3, g = (Q, S) => Q.dbs[S].getWorldPosition(new V()), m = (Q) => g(Q, 'Left').add(g(Q, 'Right')).multiplyScalar(0.5); let o = X.d.reb; if (!o) { o = X.d.reb = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 1, 10), new T.MeshStandardMaterial({ color: 0xc8ff00, roughness: 0.6 })); o.castShadow = true; X.g.add(o); } o.visible = true;
    const a = m(R), b = m(R2), d = b.clone().sub(a), l = d.length(); d.normalize(); o.position.copy(a).add(b).multiplyScalar(0.5); o.scale.set(1, l + 0.3, 1); o.quaternion.setFromUnitVectors(new V(0, 1, 0), d); }

  /* knæets mål mellem nøglestillingerne (samme blødning som AN3) */
  function kneeAt(t, s, pre = 'k') { const seq = B.raw, kk = pre + s.toLowerCase(); if (!seq || !seq.some(x => x[0][kk])) return null; const tot = seq.reduce((a, x) => a + x[1], 0); t = ((t % tot) + tot) % tot;
    for (let i = 0; i < seq.length; i++) { const d = seq[i][1]; if (t < d) { let a = seq[i][0][kk], b = seq[(i + 1) % seq.length][0][kk]; if (!a && !b) return null; const u = t / d, e = u * u * (3 - 2 * u), f = R.D.hipY / 0.86;
      kneeAt.w = a && b ? 1 : a ? 1 - e : e; a = a || b; b = b || a; /* mangler målet i den ene stilling, glider vi over i standardretningen */
      return new T.Vector3(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e).multiplyScalar(f).add(new T.Vector3(0, MAT_H, 0)); } t -= d; } return null; }

  /* fri værdi pr. nøglestilling (tal eller vektor), blødt mellem stillingerne; w < 1, hvis den kun findes i den ene stilling */
  function parAt(t, kk) { const seq = B.raw; if (!seq || !seq.some(x => x[0][kk] != null)) return null; const tot = seq.reduce((a, x) => a + x[1], 0); t = ((t % tot) + tot) % tot;
    for (let i = 0; i < seq.length; i++) { const d = seq[i][1]; if (t < d) { let a = seq[i][0][kk], b = seq[(i + 1) % seq.length][0][kk]; if (a == null && b == null) return null; const u = t / d, e = seq[i][0].e === 'lin' ? u : u * u * (3 - 2 * u);
      const w = a != null && b != null ? 1 : a != null ? 1 - e : e; a = a ?? b; b = b ?? a; return { v: Array.isArray(a) ? a.map((x, j) => x + (b[j] - x) * e) : a + (b - a) * e, w }; } t -= d; } return null; }

  /* ---------- træf på sandsækken ----------
     Slagene regnes igennem én gang pr. øvelse: knytnævens forreste punkt (handskens forkant eller knoerne) måles mod sækken,
     og hvert træf gemmes med tid, punkt, retning og fart. Under visningen svinger sækken og viser et glimt ud fra de træf. */
  function fistFronts() { const V = T.Vector3, out = []; for (let i = 0; i < 2; i++) { const S = i ? 'Right' : 'Left', g = R.gloves.find(q => q.visible && q.userData.S === S);
      if (g) { g.updateMatrixWorld(true); out.push(new V(0, -0.02, 0.155).applyMatrix4(g.matrixWorld)); continue; }
      const h = R.Bn[S + 'Hand'].getWorldPosition(new V()), m = R.Bn[S + 'HandMiddle1'].getWorldPosition(new V()); out.push(m.clone().add(m.clone().sub(h).setLength(0.035))); }
    return out; }
  /* højden af den skammel, punktet er over (0 = gulvet), kun øvelser omregnet fra ANIM3D */
  const fladeH = (p) => { let h = 0; if (B.glat) for (const o of (R.EX[applied] && R.EX[applied].scene) || []) if (o.t === 'stool' && p.y > (o.h || 0.3) && Math.abs(p.x - (o.x || 0)) < (o.w || 0.45) / 2 + 0.03 && Math.abs(p.z - (o.z || 0)) < (o.d || 0.35) / 2 + 0.03) h = Math.max(h, o.h || 0.3); return h; };
  const loopLen = () => B.raw.reduce((a, x) => a + x[1], 0);
  function sampleFronts() { if (B.fr) return B.fr; const tot = loopLen(), dt = 1 / 120, fr = []; for (let t = 0; t < tot; t += dt) { poseAt(t); R.man.updateMatrixWorld(true); fr.push([t, fistFronts()]); } for (const k in st) delete st[k]; return (B.fr = fr); }
  function bagAuto(depth, x) { const fr = sampleFronts(), r = 0.18, pen = (z) => Math.max(...fr.map(([, f]) => Math.max(...f.map(p => p.y > 0.65 && p.y < 1.75 ? r - Math.hypot(p.x - x, p.z - z) : -9))));
    let lo = 0.2, hi = 1.6; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (pen(m) > depth) lo = m; else hi = m; } return +((lo + hi) / 2).toFixed(3); }
  function hitsOf(bg) { const fr = sampleFronts(), hits = [], tot = loopLen();
    for (let h = 0; h < 2; h++) { let on = false, best = null;
      for (let i = 0; i < fr.length; i++) { const [t, f] = fr[i], p = f[h], d = bg.r - Math.hypot(p.x - bg.x, p.z - bg.z), inY = p.y > bg.y0 && p.y < bg.y1 + 0.05;
        if (inY && d > -0.012) { const q = fr[(i - 3 + fr.length) % fr.length][1][h], v = p.clone().sub(q).multiplyScalar(40); if (!on || d > best.d) best = { t, d, p: p.clone(), v }; on = true; }
        else if (on) { hits.push(best); on = false; best = null; } }
      if (on && best) hits.push(best); }
    return hits.map(b => { const n = new T.Vector3(b.p.x - bg.x, 0, b.p.z - bg.z).normalize(), push = b.v.clone().setY(0); if (push.length() < 0.3 || push.dot(n) > 0) push.copy(n).negate(); /* skubbet: knytnævens fart vandret, ellers ind mod midten */
      return { t: b.t, p: new T.Vector3(bg.x, b.p.y, bg.z).add(n.clone().multiplyScalar(bg.r + 0.004)), n, push: push.normalize(), s: Math.min(1.4, Math.max(0.5, b.v.length() / 4)) }; }).sort((a, b) => a.t - b.t).map(x => ({ ...x, tot })); }
  function bagFx(t) { const g = PC[applied], bg = g && g.userData.bag; if (!bg) return; const hits = B.hits || [], tot = loopLen(), sw = bg.sw;
    let ax = 0, az = 0, jx = 0, jz = 0, last = null, lu = 9; t = ((t % tot) + tot) % tot;
    for (const h of hits) for (let k = 0; k < 4; k++) { const d = t - h.t + k * tot; if (d < 0) continue;
      const a = 0.075 * h.s * Math.exp(-d / 0.9) * Math.sin(2 * Math.PI * d / 1.9); ax += h.push.z * a; az += -h.push.x * a; /* langsomt pendulsving: bunden skubbes væk fra slaget */
      const j = 0.03 * h.s * Math.exp(-d / 0.08) * Math.sin(Math.min(Math.PI, d * 40)); jx += h.push.x * j; jz += h.push.z * j; /* hurtigt ryk i selve træffet */
      if (k === 0 && d < lu) { lu = d; last = h; } }
    sw.rotation.set(ax, 0, az); sw.position.set(bg.x + jx, bg.top, bg.z + jz);
    const D = 0.32; bg.fx.visible = bg.star.visible = !!last && lu < D; if (!bg.fx.visible) return; const u = lu / D;
    bg.star.position.copy(last.p).add(last.n.clone().multiplyScalar(0.03)); bg.star.scale.setScalar((0.16 + 0.22 * Math.sqrt(u)) * last.s); bg.star.material.opacity = Math.max(0, 1 - u * 1.6) ** 1.5; bg.star.material.rotation = u * 0.6;
    bg.fx.position.copy(last.p).add(last.n.clone().multiplyScalar(0.01)).add(new T.Vector3(jx, 0, jz)); bg.fx.lookAt(bg.fx.position.clone().add(last.n));
    bg.ring.scale.setScalar(0.6 + 4.5 * u * last.s); bg.ring.material.opacity = 0.95 * (1 - u) ** 1.5;
    bg.ring2.scale.setScalar(0.6 + 1.8 * u); bg.ring2.material.opacity = 0.8 * (1 - u) ** 2;
    bg.flash.scale.setScalar(0.6 + 1.2 * u); bg.flash.material.opacity = 0.9 * Math.max(0, 1 - u * 2.2) ** 2;
    for (const l of bg.lines.children) { const rr = 0.08 + 0.26 * u * last.s; l.position.set(Math.cos(l.userData.a) * rr, Math.sin(l.userData.a) * rr, 0); l.rotation.z = l.userData.a - Math.PI / 2; l.material.opacity = 0.9 * Math.max(0, 1 - u * 1.4); } }

  function buildProps(list, g) {
    const THREE = T;
    const M = (c, r = 0.6, m = 0.1) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
    for (const o of list) {
      if (o.t === 'stool') { const W = o.w || 0.45, H = o.h || 0.4, D = o.d || 0.35;
        const top = new THREE.Mesh(new THREE.BoxGeometry(W, 0.04, D), M(0x3a3f47, 0.5)); top.position.set(o.x || 0, H - 0.02 + MAT_H, o.z || 0); g.add(top);
        const body = new THREE.Mesh(new THREE.BoxGeometry(W - 0.03, H - 0.04, D - 0.03), M(0x1c1f24, 0.7)); body.position.set(o.x || 0, (H - 0.04) / 2 + MAT_H, o.z || 0); g.add(body);
        const edge = new THREE.Mesh(new THREE.BoxGeometry(W + 0.002, 0.012, D + 0.002), M(0xc8ff00, 0.4)); edge.position.set(o.x || 0, H - 0.045 + MAT_H, o.z || 0); g.add(edge); }
      if (o.t === 'bag') { const x = o.x || 0, z = o.z || 0, y0 = 0.62, y1 = 1.78, r = 0.18, top = y1 + r + 0.65;
        /* sækken hænger i en gruppe med omdrejningspunkt i loftet, så den kan svinge, når den rammes */
        const sw = new THREE.Group(); sw.position.set(x, top, z); g.add(sw); sw.add(UDSTYR.sandsaek(THREE, { y0, y1, r, top }));
        /* træfeffekt: et lysglimt og en stødring, der breder sig ud fra træfpunktet */
        const B2 = (c, op) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.068, 40), B2(0xc8ff00, 0)), ring2 = new THREE.Mesh(new THREE.RingGeometry(0.035, 0.042, 40), B2(0xffffff, 0)), flash = new THREE.Mesh(new THREE.CircleGeometry(0.09, 32), B2(0xffffff, 0));
        const lines = new THREE.Group(); for (let i = 0; i < 8; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.016, 0.09), B2(0xc8ff00, 0)); l.userData.a = i * Math.PI / 4 + 0.2; lines.add(l); }
        const fx = new THREE.Group(); fx.add(ring, ring2, flash, lines); g.add(fx); fx.visible = false;
        /* glimtet ses fra alle vinkler: en lysende stjerne, der altid vender mod kameraet */
        const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
        gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(240,255,190,0.95)'); gr.addColorStop(0.45, 'rgba(200,255,0,0.35)'); gr.addColorStop(1, 'rgba(200,255,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
        c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.3, L = i % 2 ? 40 : 60; c.lineWidth = i % 2 ? 3 : 5; c.beginPath(); c.moveTo(64 + Math.cos(a) * 12, 64 + Math.sin(a) * 12); c.lineTo(64 + Math.cos(a) * L, 64 + Math.sin(a) * L); c.stroke(); }
        const star = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })); star.visible = false; g.add(star);
        g.userData.bag = { sw, x, z, r, y0, y1, top, fx, ring, ring2, flash, lines, star }; }
      if (o.t === 'cone') { const c = UDSTYR.kegle(THREE); c.position.set(o.x || 0, MAT_H, o.z || 0); g.add(c); }
      if (o.t === 'ball') { const br = o.r || 0.12, b = new THREE.Mesh(new THREE.SphereGeometry(br, 40, 28), M(0x262a31, 0.75)); /* r: boldens radius */ b.position.set(o.x || 0, br + MAT_H, o.z || 0); g.add(b); for (const r of [0, Math.PI / 2]) { const q = new THREE.Mesh(new THREE.TorusGeometry(br + 0.0005, 0.006, 8, 64), M(0xc8ff00, 0.4)); q.rotation.y = r; b.add(q); } g.userData.bold = g.userData.bold || b; }
      if (o.t === 'barfloor') { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.2, 18), M(0x22262c, 0.45, 0.3)); b.rotation.x = o.paaX ? 0 : Math.PI / 2; b.rotation.z = o.paaX ? Math.PI / 2 : 0; b.position.set(o.x || 0, 0.018 + MAT_H, o.z || 0); g.add(b); for (const e of [-0.6, 0.6]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.035, 18), M(0xc8ff00, 0.4)); c.rotation.copy(b.rotation); c.position.copy(b.position); c.position[o.paaX ? 'x' : 'z'] += e; g.add(c); } }
      if (o.t === 'trx') { const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.06), M(0x3a3f47, 0.5)); b.position.set(o.x || 0, o.h || 2.4, o.z || 0); g.add(b); }
      if (o.t === 'wall' && o.z == null && o.x != null) { const sd = Math.sign(o.x || 1), wl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.4, o.w || 2.6), M(0x2a3038, 0.85)); wl.position.set(o.x + sd * 0.05, 1.2, o.cz || 0); g.add(wl); const ln = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.015, o.w || 2.6), M(0xc8ff00, 0.4)); ln.position.set(o.x - sd * 0.002, 0.9, o.cz || 0); g.add(ln); }
      else if (o.t === 'wall') { const z = o.z || 0, W = o.w || 2.6; /* væggen: forsiden ved z, figuren står foran (+z) */
        const wl = new THREE.Mesh(new THREE.BoxGeometry(W, 2.4, 0.1), M(0x2a3038, 0.85)); wl.position.set(o.x || 0, 1.2, z - 0.05); wl.receiveShadow = true; g.add(wl);
        const ln = new THREE.Mesh(new THREE.BoxGeometry(W, 0.015, 0.012), M(0xc8ff00, 0.4)); ln.position.set(o.x || 0, 0.9, z + 0.002); g.add(ln); }
    }
    g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  }

  /* ---------- dialogen ---------- */
  function size() { const cv = document.getElementById('hq-cv'), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; R.renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); R.renderer.setSize(w, h, false); R.cam.aspect = w / h; R.cam.updateProjectionMatrix(); }
  function frame() { raf = requestAnimationFrame(frame); if (!B) return; const now = performance.now(); tAcc += Math.min(0.1, (now - t0) / 1000) * speed; t0 = now; const t = HQ.paused != null ? HQ.paused : tAcc; poseAt(t); bagFx(t); R.ctl.update(); R.renderer.render(R.scene, R.cam); }
  /* figurens tilstand for én øvelse (rekvisitter, greb, måtte, ting i rummet); bruges af dialogen og de små visninger */
  const BC = {}, PC = {}; let applied = null;

  /* ---------- Figurens udseende: lys grå mand, sorte shorts, mørk scene med kantlys, og de muskler, øvelsen bruger, er røde ----------
     Musklerne findes ud fra figurens hvilestilling (T-stilling): hver hudprik får en vægt (0–1) for hver muskelgruppe (MUS i muskler.js) ud fra omridsene i MFORM. Ved skift af øvelse lægges vægtene sammen til to tal pr. hudprik (attributten aGlow): hovedmusklerne (x, klar rød) og hjælpemusklerne (y, dæmpet rød). */
  const MI = Object.fromEntries(MUS.map((m, i) => [m, i]));
  /* Musklernes omrids på figuren i T-stilling (meter; x = afstand fra midten, y = højde), målt på kroppen. f = forsiden, b = bagsiden. Hjørnerne rundes af. */
  const MFORM = {
    skuldre: { f: [.15,1.47,.165,1.502,.225,1.506,.3,1.487,.355,1.47,.33,1.45,.28,1.415,.215,1.402,.175,1.415], b: [.15,1.475,.17,1.505,.225,1.506,.3,1.487,.355,1.47,.3,1.455,.22,1.46] },
    bagskuldre: { b: [.128,1.45,.15,1.485,.22,1.49,.3,1.475,.35,1.462,.3,1.425,.24,1.39,.17,1.395,.14,1.42] },
    bryst: { f: [.005,1.47,.06,1.482,.125,1.475,.148,1.445,.175,1.42,.215,1.405,.25,1.38,.245,1.35,.2,1.332,.13,1.32,.07,1.322,.02,1.337,.005,1.352] },
    biceps: { f: [.29,1.41,.34,1.45,.4,1.465,.45,1.455,.455,1.43,.42,1.4,.36,1.375,.29,1.37] },
    triceps: { b: [.27,1.385,.32,1.43,.38,1.455,.44,1.45,.445,1.41,.4,1.362,.32,1.345,.265,1.345] },
    underarme: { f: [.46,1.5,.55,1.53,.66,1.525,.71,1.48,.7,1.41,.6,1.37,.5,1.37,.452,1.42], b: [.46,1.5,.55,1.53,.66,1.525,.71,1.48,.7,1.41,.6,1.37,.5,1.37,.452,1.42] },
    mave: { f: [-.03,1.31,.06,1.303,.088,1.28,.08,1.2,.083,1.12,.07,1.04,.04,.98,-.03,.955] },
    'skrå mave': { f: [.094,1.25,.15,1.262,.18,1.2,.18,1.07,.13,1.045,.092,1.07,.092,1.15], b: [.18,1.23,.18,1.065,.125,1.075,.112,1.14,.13,1.195] },
    'øvre ryg': { b: [-.03,1.58,.04,1.58,.09,1.555,.14,1.52,.165,1.5,.14,1.465,.12,1.43,.09,1.38,.05,1.31,.012,1.24,-.03,1.24], f: [.068,1.565,.12,1.54,.16,1.505,.145,1.488,.085,1.5,.065,1.52] },
    'bred rygmuskel': { b: [.03,1.24,.06,1.3,.1,1.33,.17,1.35,.25,1.355,.26,1.33,.215,1.28,.18,1.22,.16,1.175,.11,1.14,.03,1.13,.012,1.18], f: [.17,1.32,.25,1.335,.25,1.31,.2,1.24,.165,1.21] },
    'lænd': { b: [-.03,1.25,.035,1.24,.052,1.18,.062,1.1,.055,1.05,.02,1.01,-.03,1.01] },
    'hoftebøjere': { f: [.065,1.03,.11,1.065,.2,1.055,.2,.93,.135,.88,.085,.87,.06,.92] },
    baller: { b: [.004,1.03,.06,1.065,.13,1.065,.215,1.05,.24,.95,.245,.845,.16,.855,.1,.858,.03,.88,.004,.91] },
    'forlår': { f: [.12,.94,.215,.965,.215,.85,.215,.72,.185,.62,.145,.582,.11,.59,.07,.578,.05,.62,.048,.7,.055,.79,.08,.87,.1,.91] },
    'baglår': { b: [.045,.845,.1,.842,.16,.845,.225,.86,.22,.78,.195,.66,.155,.545,.122,.54,.102,.6,.08,.54,.052,.54,.045,.65,.04,.75] },
    'inderlår': { f: [-.03,.87,.045,.888,.07,.85,.052,.78,.045,.67,.02,.66,-.03,.75], b: [-.03,.85,.042,.842,.038,.74,.036,.66,-.03,.66] },
    'lægge': { b: [.03,.475,.1,.485,.155,.475,.185,.4,.165,.32,.135,.26,.115,.19,.095,.19,.075,.26,.05,.3,.02,.36], f: [.02,.46,.056,.45,.07,.38,.06,.3,.02,.3] }
  };
  function* mqSetup(R) {
    const THREE = T, s = R.bindPos.Hips.y / 1.043; /* målt på X Bots skelet (hofte 1,043 m); skaleres efter figurens hoftehøjde */
    const rund = (a) => { let p = []; for (let i = 0; i < a.length; i += 2) p.push([a[i], a[i + 1]]); for (let k = 0; k < 2; k++) p = p.flatMap((q, i) => { const r = p[(i + 1) % p.length]; return [[q[0] * .75 + r[0] * .25, q[1] * .75 + r[1] * .25], [q[0] * .25 + r[0] * .75, q[1] * .25 + r[1] * .75]]; }); return p; };
    const F = MUS.map(m => ['f', 'b'].filter(k => MFORM[m][k]).map(k => { const p = rund(MFORM[m][k]), xs = p.map(q => q[0]), ys = p.map(q => q[1]); return { d: k === 'f' ? 1 : -1, p, box: [Math.min(...xs) - .02, Math.max(...xs) + .02, Math.min(...ys) - .02, Math.max(...ys) + .02] }; }));
    /* afstand til omridset, positiv indenfor */
    const afst = (p, x, y) => { let d = 1, inde = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, ay] = p[j], [bx, by] = p[i], ex = bx - ax, ey = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey))); d = Math.min(d, Math.hypot(x - ax - ex * t, y - ay - ey * t)); if ((ay > y) !== (by > y) && x < ax + (y - ay) / ey * ex) inde = !inde; } return inde ? d : -d; };
    /* 0,5 er lige på kanten; selve kanten findes pr. pixel i shaderen, så den er skarp. nz: hvor meget huden vender frem (1) eller bagud (-1) */
    const weights = (x, y, z, nz, W, o) => { for (let m = 0; m < F.length; m++) { let w = 0; for (const f of F[m]) { if (x < f.box[0] || x > f.box[1] || y < f.box[2] || y > f.box[3] || (f.d < 0 && y > 1.5 && z > .03)) continue; /* ikke under hagen */ w = Math.max(w, Math.min(.5 + afst(f.p, x, y) / .03, .5 + (nz * f.d + .12) * 1.6)); } W[o + m] = Math.min(1, w); } };
    R.mq = { meshes: [] };
    R.man.updateMatrixWorld(true); twistFig(T, R.Bn, R.fig); /* figuren hviler med armene ned; musklerne måles med armene ud til siden (T-stilling), som skelettet står i ved indlæsning */
    { const o = R.fig.mesh; o.updateMatrixWorld(true); o.skeleton.update(); const pos = o.geometry.attributes.position, n = pos.count, W = new Float32Array(n * MUS.length), sh = new Float32Array(n), v = new THREE.Vector3(), P = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { if (i % 2000 === 1999) yield; v.fromBufferAttribute(pos, i); o.boneTransform(i, v); v.applyMatrix4(o.matrixWorld); v.toArray(P, i * 3);
        const y = v.y / s; sh[i] = Math.abs(v.x) / s < 0.24 ? Math.max(-1, Math.min(1, (y - 0.79) / 0.1, (1.078 - y) / 0.1)) : -1; } /* shorts: fra midt på låret til lige over hoften */
      const ix = o.geometry.index.array, nz = new Float32Array(n), nl = new Float32Array(n * 2); /* hudens retning i T-stillingen */
      for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], X = uy * vz - uz * vy, Y = uz * vx - ux * vz, Z = ux * vy - uy * vx; for (const k of [a / 3, b / 3, c / 3]) { nz[k] += Z; nl[k * 2] += X; nl[k * 2 + 1] += Y; } }
      for (let i = 0; i < n; i++) nz[i] /= Math.hypot(nz[i], nl[i * 2], nl[i * 2 + 1]) || 1;
      /* retningen glattes over naboerne, så musklens kant hen over siden af kroppen ikke bliver takket */
      for (let k = 0; k < 45; k++) { yield; const a = new Float32Array(n), c = new Float32Array(n); for (let i = 0; i < ix.length; i += 3) { const q = nz[ix[i]] + nz[ix[i + 1]] + nz[ix[i + 2]]; for (let j = 0; j < 3; j++) { a[ix[i + j]] += q; c[ix[i + j]] += 3; } } for (let i = 0; i < n; i++) if (c[i]) nz[i] = a[i] / c[i]; }
      for (let i = 0; i < n; i++) if (i % 1000 === 999 && (yield), true) weights(Math.abs(P[i * 3]) / s, P[i * 3 + 1] / s, P[i * 3 + 2], nz[i], W, i * MUS.length);
      o.geometry.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); o.geometry.setAttribute('aShort', new THREE.BufferAttribute(sh, 1));
      const U = { uGlow: { value: new THREE.Color(0xf50a06) }, uTime: { value: 0 } };
      const m = hudMat(U); R.mq.meshes.push({ o, W, P, s, n, m0: o.material, m1: m, U }); }
  }
  /* huden: shorts, røde muskler og kantlys */
  function hudMat(U, farve = 0x8f939a) { const THREE = T, m = new THREE.MeshStandardMaterial({ color: farve, roughness: 0.6, metalness: 0 });
      m.onBeforeCompile = (sd) => { Object.assign(sd.uniforms, U);
        sd.vertexShader = 'attribute vec2 aGlow;\nattribute float aShort;\nvarying vec2 vGlow;\nvarying float vShort;\n' + sd.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow; vShort = aShort; /* afstand til kanten; selve kanten findes pr. pixel, så den er skarp */');
        sd.fragmentShader = 'uniform vec3 uGlow;\nuniform float uTime;\nvarying vec2 vGlow;\nvarying float vShort;\n' + sd.fragmentShader.replace('void main() {', 'void main() {\nfloat sho = smoothstep(-0.03, 0.03, vShort), glo = smoothstep(0.36, 0.64, vGlow.x) * (1.0 - sho * 0.5), hlp = smoothstep(0.36, 0.64, vGlow.y) * (1.0 - glo) * (1.0 - sho * 0.45);')
          .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.012, 0.014), sho);\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.13, 0.10), hlp * 0.78);\ndiffuseColor.rgb = mix(diffuseColor.rgb, uGlow, glo * 0.94);')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat fres = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.5);\ntotalEmissiveRadiance += vec3(0.55, 0.68, 0.95) * fres * 0.14 * (1.0 - sho * 0.85) * (1.0 - 0.8 * glo);\ntotalEmissiveRadiance += uGlow * glo * (0.32 + 0.08 * sin(uTime * 3.2));'); };
    return m; }
  function mqLabel(name) { const el = document.getElementById('hq-m'); if (el) { el.innerHTML = musForklaring(name); el.hidden = !el.innerHTML; } }
  function mqApply(name) { if (!R || !R.mq) return; const M = muskler(name) || { hoved: [], hjaelp: [] }, a1 = M.hoved.map(k => MI[k]), a2 = M.hjaelp.map(k => MI[k]), N = MUS.length;
    for (const q of R.mq.meshes) { /* farverne for de seneste otte øvelser gemmes, så skift mellem figurerne i et vindue ikke regner og sender dem igen */
      q.gemt = q.gemt || new Map(); let a = q.gemt.get(name); if (a) { q.gemt.delete(name); q.gemt.set(name, a); q.o.geometry.setAttribute('aGlow', a); continue; }
      if (q.gemt.size < 8) a = new T.BufferAttribute(new Float32Array(q.n * 2), 2); else { const k = q.gemt.keys().next().value; a = q.gemt.get(k); q.gemt.delete(k); } q.gemt.set(name, a); q.o.geometry.setAttribute('aGlow', a);
      for (let i = 0; i < q.n; i++) { let x = 0, y = 0; for (const k of a1) x = Math.max(x, q.W[i * N + k]); for (const k of a2) y = Math.max(y, q.W[i * N + k]); a.array[i * 2] = x; a.array[i * 2 + 1] = y; } a.needsUpdate = true; } }
  function setLook() { const L = R.lights, THREE = T; for (const q of R.mq.meshes) q.o.material = q.m1;
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#2a2e35'); q.addColorStop(0.6, '#16181c'); q.addColorStop(1, '#0c0d10'); g.fillStyle = q; g.fillRect(0, 0, 512, 512);
    const r = g.createRadialGradient(256, 230, 20, 256, 230, 300); r.addColorStop(0, 'rgba(160,180,215,.10)'); r.addColorStop(1, 'rgba(160,180,215,0)'); g.fillStyle = r; g.fillRect(0, 0, 512, 512);
    const tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding; R.scene.background = tx;
    R.scene.fog.color.set(0x121418); L.hemi.intensity = 0.42; L.key.intensity = 0.95; L.rim.color.set(0xc6dcff); L.rim.intensity = 0.8; L.rim2.color.set(0xffffff); L.rim2.intensity = 0.4; L.floor.material.color.set(0x1c1e22); }
  function apply(name) {
    if (applied === name) return; applied = name; const sp = R.EX[name];
    if (!BC[name]) BC[name] = byg(sp);
    B = BC[name]; mqApply(name); greb(sp);
    if (sp.partner && lavMakker()) { B2 = B.partner || (B.partner = byg(sp.partner)); somMakker(() => greb(sp.partner)); } if (R2) { R2.fig.mesh.visible = !!sp.partner; if (!sp.partner) somMakker(() => greb({ skjul: true })); if (R2.gear && !(sp.partner && sp.partner.ball)) R2.gear.ball.visible = false; }
    R.mat.position.z = sp.mat != null ? sp.mat : -0.45; R.mat.position.x = sp.matX || 0; R.mat.rotation.z = sp.matRot ? Math.PI / 2 : 0;
    if (!PC[name] && sp.scene && sp.scene.length) {
      for (const o of sp.scene) if (o.t === 'bag' && o.z === 'auto') o.z = bagAuto(o.depth || 0.035, o.x || 0); /* sækken stilles, så slagene lander 3–4 cm inde i den */
      PC[name] = new T.Group(); buildProps(sp.scene, PC[name]); R.props.add(PC[name]);
      const bg = PC[name].userData.bag; if (bg) B.hits = hitsOf(bg); }
    R.props.children.forEach(c => { c.visible = c === PC[name]; });
  }
  /* øvelsens felter samlet med dens stillinger */
  function byg(sp) { const b = AN3.build({ s: sp.s }); for (const k of ['pivot', 'armPole', 'legPole', 'flat', 'goblet', 'fing', 'handYaw', 'tip', 'toes', 'ballFly', 'kneel', 'point', 'swing', 'arc', 'kneelH', 'rope', 'bar', 'ball', 'gloves', 'db', 'dbSide', 'fist', 'free', 'kb', 'plet', 'pletRet', 'ekstra', 'trxA', 'ingenLoeft', 'kbVend', 'glat', 'taaH']) b[k] = sp[k];
    b.raw = sp.s; b.twist = sp.twist || 0; b.handOn = sp.handOn || 0; if (sp.lift != null) b.lift = typeof sp.lift === 'object' ? sp.lift : { h: sp.lift, y: 0.13 }; return b; } /* lift: foden løftes i en bue, når den flytter sig hen ad gulvet (kun øvelser fra ANIM3D) */
  /* hænderne (åbne, lukkede om noget, handsker) og udstyret i dem; virker på den person, R peger på */
  function greb(sp) { R.gloves.forEach(g => { g.visible = !!sp.gloves; }); R.dbs.Left.visible = /[rb]/.test(sp.db || ''); R.dbs.Right.visible = /[lb]/.test(sp.db || ''); const ek = sp.ekstra || [];
    for (const S of ['Left', 'Right']) { const gr = R.dbs[S].visible || !!sp.gloves || !!sp.bar || !!sp.rope || (sp.kb && (sp.kb === 'b' || (S === 'Left') === (sp.kb === 'r'))) || ek.includes('trx') || ek.includes('reb') || sp.gribe === 'b' || sp.gribe === (S === 'Left' ? 'r' : 'l'), on = gr ? 1 : (sp.fist || (sp.goblet === true ? 0.9 : 0)); for (const [b, q, q2] of R.fist[S]) b.quaternion.copy(R.bindL[b.name.replace(/^mixamorig:?/, '')]).slerp(gr ? q : q2, on); } /* fist: løst knyttede hænder (0–1), fx i løb */
    for (const S of ['Left', 'Right']) for (const f of ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']) R.Bn[S + 'Hand' + f + '1'].scale.setScalar(sp.gloves ? (f === 'Thumb' ? 0.45 : 0.7) : 1); /* fingrene stikker ellers ud gennem handsken */
    R.thumb = {}; for (const S of ['Left', 'Right']) R.thumb[S] = R.Bn[S + 'HandThumb1'].quaternion.clone();
    for (const g of Object.values(R.dbs)) { g.position.copy(g.userData.home[0]); g.quaternion.copy(g.userData.home[1]); }
    if (sp.skjul) { if (R.eks) R.eks.g.visible = false; if (R.gear) R.gear.bar.visible = R.gear.ball.visible = false; if (R.rope) { R.rope.tube.visible = false; R.rope.hs.forEach(h => { h.visible = false; }); } } }

  /* kameraets afstand (gange), så hoved, hænder og fødder er i billedet i hele øvelsen; slag med handsker er med vilje tæt på */
  function camFit(sp, aspect) {
    const base = Math.max(1, 1.15 / aspect); if (sp.naer) return base; /* nærbillede: kameraet står, som det er skrevet */ if (sp.gloves && !sp.heltMed) return base; const key = aspect.toFixed(2); sp.fit = sp.fit || {}; if (sp.fit[key]) return sp.fit[key];
    if (!B.pts) { const tot = loopLen(), v = new T.Vector3(); B.pts = []; for (let i = 0; i < 16; i++) { poseAt(tot * i / 16); R.man.updateMatrixWorld(true); if (R2) R2.man.updateMatrixWorld(true); for (const n of ['HeadTop_End', 'LeftHandMiddle1', 'RightHandMiddle1', 'LeftToe_End', 'RightToe_End', 'LeftFoot', 'RightFoot', 'LeftForeArm', 'RightForeArm']) if (R.Bn[n]) { B.pts.push(R.Bn[n].getWorldPosition(v).clone()); if (B.partner && R2) B.pts.push(R2.Bn[n].getWorldPosition(v).clone()); } } for (const k in st) delete st[k]; }
    const c = R.cam.clone(), g = new T.Vector3(...sp.cam.t), d = new T.Vector3(...sp.cam.p).sub(g), q = new T.Vector3(); c.aspect = aspect; c.updateProjectionMatrix(); let f = base;
    for (let k = 0; k < 48; k++, f *= 1.03) { c.position.copy(g).addScaledVector(d, f); c.lookAt(g); c.updateMatrixWorld(true); if (B.pts.every(p => { q.copy(p).project(c); return Math.abs(q.x) < 0.9 && Math.abs(q.y) < 0.9; })) break; }
    return (sp.fit[key] = f); }
  /* tågen begynder bag figuren: når kameraet må langt væk (makker, smal skærm), flytter den med */
  function taage(sp, f) { const d = Math.hypot(...sp.cam.p.map((x, i) => x - sp.cam.t[i])) * f; R.scene.fog.near = Math.max(5, d + 1); R.scene.fog.far = R.scene.fog.near + 5; }
  function show(name) {
    cur = name; applied = null; apply(name); visning(false); const sp = R.EX[name]; for (const k in st) delete st[k]; t0 = performance.now(); tAcc = 0;
    const f = camFit(sp, R.cam.aspect || 1); /* smal skærm: kameraet længere væk, så hele figuren er med */
    R.cam.position.set(...sp.cam.p.map((x, i) => sp.cam.t[i] + (x - sp.cam.t[i]) * f)); R.ctl.target.set(...sp.cam.t); R.ctl.update(); taage(sp, f);
    const e = (typeof OEV === 'function' ? OEV() : []).find(x => x.n.toLowerCase() === name);
    document.getElementById('hq-h').textContent = e ? e.n : name; document.getElementById('hq-d').textContent = e ? e.desc : ''; mqLabel(name);
  }
  /* ---------- små visninger: hover-vinduerne og timeren ----------
     Der tegnes i dialogens tegneflade (mens dialogen er lukket) og kopieres over i en <canvas> i elementet. */
  function draw(el, name, time, w, h) {
    if (!R || !R.EX[name] || document.getElementById('hq').open) return false;
    const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(w * dpr), H = Math.round(h * dpr);
    let cv = el.firstElementChild; if (!cv || !cv.classList.contains('hq3')) { el.innerHTML = '<canvas class="fig3d hq3"></canvas>'; cv = el.firstElementChild; }
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
    apply(name); visning(true); camFit(R.EX[name], w / h); poseAt(time); bagFx(time);
    const rd = R.renderer, sz = rd.getSize(new T.Vector2()); if (rd.getPixelRatio() !== 1) rd.setPixelRatio(1); if (sz.x !== W || sz.y !== H) rd.setSize(W, H, false);
    const sp = R.EX[name], cam = R.cam; cam.aspect = w / h; cam.updateProjectionMatrix(); const f = camFit(sp, w / h);
    cam.position.set(...sp.cam.p.map((x, i) => sp.cam.t[i] + (x - sp.cam.t[i]) * f)); cam.lookAt(...sp.cam.t); taage(sp, f);
    rd.render(R.scene, cam); const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, W, H); ctx.drawImage(rd.domElement, 0, 0, W, H, 0, 0, W, H);
    return true;
  }
  /* hentes i ro og mag, kort efter siden er åbnet (se nederst i ui.js), og ét billede tegnes på forhånd, så grafikken er klar til første hover */
  let warmed = false, klar = false; const warm = () => { if (!warmed) { warmed = true; load().then(async () => { /* grafikken gøres klar i fire trin: tom scene, gulv, måtte og figur */
    const el = document.createElement('div'), ting = [R.lights.floor, R.mat, R.fig.mesh]; ting.forEach(o => { o.visible = false; });
    try { for (const o of [null, ...ting]) { if (o) o.visible = true; await pust(); if (document.getElementById('hq').open) break; draw(el, 'squats', 0, 150, 110); await pust(); } } finally { ting.forEach(o => { o.visible = true; }); klar = true; } }).catch(() => { }); } };
  /* navnet på øvelsens nye figur, også for andre skrivemåder ("Armbøjninger (3/8)" osv.) */
  const nameOf = (n) => { const k = String(n || '').trim().toLowerCase(); if (NAMES.includes(k)) return k; const c = typeof OVCANON === 'function' ? OVCANON(k) : null; return c && NAMES.includes(c) ? c : null; };
  async function open(name) {
    const dlg = document.getElementById('hq'); if (!dlg.open) dlg.showModal();
    document.getElementById('hq-load').hidden = false;
    try { await load(); } catch (e) { document.getElementById('hq-load').textContent = 'Figuren kunne ikke hentes. Den kræver net første gang.'; return; }
    document.getElementById('hq-load').hidden = true; klar = true;
    size(); show(name || cur || NAMES[0]); cancelAnimationFrame(raf); t0 = performance.now(); frame();
  }
  function close() { cancelAnimationFrame(raf); raf = 0; }
  function setSpeed(x) { speed = x; const o = document.getElementById('hq-spv'); if (o) o.textContent = Math.round(x * 100) + ' %'; }
  return { open, close, show, setSpeed, NAMES, draw, warm, nameOf, ok: () => !!R && klar, get fejl() { return fejl; }, get R() { return R; }, paused: null, report: () => { const o = {}; for (const n of ['LeftHand', 'RightHand', 'LeftToe_End', 'RightToe_End', 'LeftFoot', 'RightFoot', 'LeftLeg', 'RightLeg', 'Head', 'Hips']) o[n] = +R.Bn[n].getWorldPosition(new T.Vector3()).y.toFixed(3); return o; } };
})();
