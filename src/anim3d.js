/* ===== Den nye figur: 3D-skelet set skråt forfra =====
   En øvelse beskrives som en række stillinger i rummet (meter): hvor fødder og hænder er, hvor hoften er, og hvordan kroppen vender.
   Knæ og albuer regnes ud (to-leds IK), så fødder og hænder står præcis, hvor de skal, og benene kan krydse.
   Beskrivelserne ligger i ANIM3D (anim3d-data.js). Vejledning: src/tools/ANIM3D.md.

   Akser: x til siden (plus = figurens venstre side set forfra ... dvs. mod højre på skærmen), y op, z mod beskueren. Gulvet er y = 0.
   Stilling (alle felter valgfri, grader):
     base  navn på en grundstilling (BASE nedenfor), som felterne lægges oven på
     p     [x, y, z] hoften (bækkenets midte). Stående er y ≈ 0.86
     yaw   hoftens drejning om lodret (0 = vender mod beskueren, 90 = vender mod højre på skærmen... set fra kameraet "f")
     tyaw  overkroppens ekstra drejning i forhold til hoften
     lean  foroverbøjning (90 = vandret med hovedet frem, -90 = liggende på ryggen med hovedet bagud)
     sway  hældning til siden (plus = mod figurens højre)
     head  nik (plus = hagen mod brystet)
     fr fl [x, y, z] højre/venstre fod (ankel). y = 0 på gulvet
     hr hl [x, y, z] højre/venstre hånd. hR hL: det samme, men i forhold til hoften (følger med, når hoften flytter sig)
     fyr fyl  fodens drejning (tæernes retning) i forhold til hoften
     rope  sjippetovets vinkel (grader, 0 = under fødderne, 180 = over hovedet)
     k     "fwd" | "out" | "in": knæenes bøjeretning (standard fwd = fremad i kroppens retning)
   Spec: { cam, s: [[stilling, sek.], ...], lift, p (rekvisit), scene, partner, c } */
let AN3_DBG = null;
const AN3 = (() => {
  const L = { thigh: 0.44, shin: 0.43, foot: 0.17, torso: 0.50, upper: 0.30, fore: 0.27, hipW: 0.17, shW: 0.23, headR: 0.11, neck: 0.06 };
  const RAD = Math.PI / 180;
  const v3 = (x, y, z) => ({ x, y, z }), V = (a) => Array.isArray(a) ? v3(+a[0] || 0, +a[1] || 0, +a[2] || 0) : a;
  const add = (a, b) => v3(a.x + b.x, a.y + b.y, a.z + b.z), sub = (a, b) => v3(a.x - b.x, a.y - b.y, a.z - b.z), mul = (a, k) => v3(a.x * k, a.y * k, a.z * k);
  const len = (a) => Math.hypot(a.x, a.y, a.z), norm = (a) => mul(a, 1 / (len(a) || 1)), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const cross = (a, b) => v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
  const rotY = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return v3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c); };
  const rotAxis = (p, ax, a) => { const c = Math.cos(a), s = Math.sin(a), k = norm(ax); return add(add(mul(p, c), mul(cross(k, p), s)), mul(k, dot(k, p) * (1 - c))); };
  const lerp = (a, b, t) => a + (b - a) * t, EASE = (t) => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  /* To-leds IK fra rod til mål; 'pole' er den retning, leddet bøjer ud mod. Returnerer også, hvor langt målet var uden for rækkevidde. */
  /* 'alt' er en reserve-bøjeretning, som blandes ind, når lemmet peger næsten samme vej som 'pole' (ellers ville leddet springe fra side til side).
     Et knæ eller en albue må ikke gå under gulvet: bøjeplanet drejes så lidt som muligt om lemmets akse, til leddet er over gulvet. Alt er glidende, ingen spring. */
  function ik(root, target, l1, l2, pole, alt, lim, rad) {
    const d = sub(target, root), full = len(d), dist = Math.max(0.02, Math.min(full, l1 + l2 - 0.003)), dir = norm(d);
    const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    let side = sub(pole, mul(dir, dot(pole, dir))); const sl = len(side); let pref = null;
    /* nær singulariteten lægges reserve-retningen til den (korte) naturlige retning, så vektoren aldrig vender om */
    if (alt) { const s2 = sub(alt, mul(dir, dot(alt, dir))); if (len(s2) > 1e-4) { pref = norm(s2); if (sl < 0.35) side = add(side, mul(pref, (0.35 - sl) / 0.35)); } }
    if (len(side) < 1e-4) side = pref || v3(0, 0, 1); side = norm(side); if (!pref) pref = side;
    if (h > 1e-4) { const ymin = ((rad || 0.035) + (rad === 0.035 ? 0.5 * Math.max(0, root.y - 0.12) : 0) - root.y - dir.y * a) / h; /* så meget skal side.y mindst være, for at leddet ligger på gulvet (leddets radius) og ikke i det */
      if (side.y < ymin) { const e2 = norm(cross(dir, side)), R = Math.hypot(side.y, e2.y);
        if (R > 1e-6) { const phi = Math.atan2(e2.y, side.y); let th; if (R <= ymin) th = phi; else { const dlt = Math.acos(Math.max(-1, Math.min(1, ymin / R))); const t1 = phi - dlt, t2 = phi + dlt; /* vælg den løsning, der ligger tættest på reserve-retningen (glat, i modsætning til "tættest på 0") */
            const c1 = add(mul(side, Math.cos(t1)), mul(e2, Math.sin(t1))), c2 = add(mul(side, Math.cos(t2)), mul(e2, Math.sin(t2)));
            /* vælg den gren, der ligger tættest på forrige billedes retning (glat); uden forrige billede: tættest på reserve-retningen */
            const ref = lim && lim.st && lim.st[lim.k] && lim.t > lim.st[lim.k].t && lim.t - lim.st[lim.k].t < 0.25 ? lim.st[lim.k].s : pref; th = dot(c1, ref) >= dot(c2, ref) ? t1 : t2; }
          side = add(mul(side, Math.cos(th)), mul(e2, Math.sin(th))); } } }
    /* Tidslig glathed: bøjeplanet må højst dreje 900 grader i sekundet fra billede til billede (lim = { st, t, k }). Det fjerner de sidste små spring,
       fx når en hånd passerer tæt forbi skulderen, hvor retningen ellers er ubestemt. */
    if (lim && lim.st) { const S = lim.st, prev = S[lim.k]; if (prev && lim.t > prev.t && lim.t - prev.t < 0.25) { let pp = sub(prev.s, mul(dir, dot(prev.s, dir))); if (len(pp) > 1e-4) { pp = norm(pp); const c = Math.max(-1, Math.min(1, dot(pp, side))), ang = Math.acos(c), max = 15.7 * (lim.t - prev.t); if (ang > max) { const ax = cross(pp, side); if (len(ax) > 1e-6) side = norm(rotAxis(pp, ax, max)); } } } S[lim.k] = { s: side, t: lim.t }; }
    if (AN3_DBG) AN3_DBG.push({ k: lim && lim.k, t: lim && lim.t, dist: +dist.toFixed(3), h: +h.toFixed(3), sl: +sl.toFixed(2), rootY: +root.y.toFixed(3), sideY: +side.y.toFixed(2) });
    let mid = add(root, add(mul(dir, a), mul(side, h)));
    /* Når lemmet er helt foldet (hånden tæt på skulderen), er leddets plads ubestemt. Leddet må højst flytte sig 6 m/s (et spring bliver til et hurtigt sving), og afstanden til roden holdes. */
    if (lim && lim.st) { const S = lim.st, pm = S[lim.k + 'm']; if (pm && lim.t > pm.t && lim.t - pm.t < 0.25) { const dv = sub(mid, pm.m), dl = len(dv), maxd = 6 * (lim.t - pm.t); if (dl > maxd) { mid = add(pm.m, mul(dv, maxd / dl)); mid = add(root, mul(norm(sub(mid, root)), l1)); } } S[lim.k + 'm'] = { m: mid, t: lim.t }; }
    return { mid, end: add(root, mul(dir, dist)), over: Math.max(0, full - (l1 + l2)) };
  }
  const UP = v3(0, 1, 0);

  /* Grundstillinger. Hænder og fødder i rummet; hoften i p. */
  const ST = 0.86; /* hoftehøjde stående */
  const BASE = {
    stand: { p: [0, ST, 0], fr: [0.11, 0, 0], fl: [-0.11, 0, 0], hr: [0.20, 0.80, 0.04], hl: [-0.20, 0.80, 0.04] },
    wide: { p: [0, ST, 0], fr: [0.26, 0, 0], fl: [-0.26, 0, 0], hr: [0.22, 0.80, 0.04], hl: [-0.22, 0.80, 0.04] },
    guard: { p: [0, ST - 0.03, 0], yaw: 35, fr: [0.14, 0, -0.18], fl: [-0.12, 0, 0.18], hr: [0.14, 1.22, 0.12], hl: [-0.10, 1.28, 0.26], lean: 6 },
    squat: { p: [0, 0.46, -0.16], fr: [0.18, 0, 0], fl: [-0.18, 0, 0], hr: [0.18, 0.95, 0.40], hl: [-0.18, 0.95, 0.40], lean: 22 },
    halfsquat: { p: [0, 0.66, -0.10], fr: [0.16, 0, 0], fl: [-0.16, 0, 0], hr: [0.18, 1.0, 0.38], hl: [-0.18, 1.0, 0.38], lean: 15 },
    lunge: { p: [0, 0.56, -0.05], fr: [0.10, 0, 0.42], fl: [-0.10, 0.0, -0.46], hr: [0.22, 0.52, 0.0], hl: [-0.22, 0.52, 0.0], lean: 4 },
    plank: { p: [0, 0.42, 0], lean: 82, fr: [0.08, 0.04, -0.775], fl: [-0.08, 0.04, -0.775], hr: [0.20, 0, 0.42], hl: [-0.20, 0, 0.42] },
    plankelbow: { p: [0, 0.36, 0], lean: 84, fr: [0.08, 0.04, -0.80], fl: [-0.08, 0.04, -0.80], hr: [0.14, 0, 0.62], hl: [-0.14, 0, 0.62] },
    pushdown: { p: [0, 0.22, 0], lean: 88, fr: [0.08, 0.04, -0.845], fl: [-0.08, 0.04, -0.845], hr: [0.28, 0, 0.30], hl: [-0.28, 0, 0.30] },
    quad: { p: [0, 0.48, 0], lean: 86, fr: [0.09, 0.03, -0.52], fl: [-0.09, 0.03, -0.52], hr: [0.18, 0, 0.48], hl: [-0.18, 0, 0.48] },
    lieback: { p: [0, 0.10, 0], lean: -88, fr: [0.12, 0.05, 0.86], fl: [-0.12, 0.05, 0.86], hr: [0.22, 0.04, 0.05], hl: [-0.22, 0.04, 0.05] },
    liebent: { p: [0, 0.10, 0], lean: -88, fr: [0.12, 0.05, 0.46], fl: [-0.12, 0.05, 0.46], hr: [0.22, 0.04, 0.05], hl: [-0.22, 0.04, 0.05] },
    lieprone: { p: [0, 0.10, 0], lean: 88, fr: [0.12, 0.05, -0.84], fl: [-0.12, 0.05, -0.84], hr: [0.22, 0.03, 0.40], hl: [-0.22, 0.03, 0.40] },
    sit: { p: [0, 0.10, 0], lean: -10, fr: [0.12, 0.04, 0.80], fl: [-0.12, 0.04, 0.80], hr: [0.22, 0.12, 0.12], hl: [-0.22, 0.12, 0.12] },
    sitbent: { p: [0, 0.10, 0], lean: -25, fr: [0.12, 0.04, 0.40], fl: [-0.12, 0.04, 0.40], hr: [0.18, 0.45, 0.30], hl: [-0.18, 0.45, 0.30] },
    kneel: { p: [0, 0.46, 0], fr: [0.09, 0.03, -0.43], fl: [-0.09, 0.03, -0.43], hr: [0.20, 0.42, 0.04], hl: [-0.20, 0.42, 0.04] },
    sideplank: { p: [0, 0.30, 0], sway: 78, fr: [-0.80, 0.04, 0.0], fl: [-0.80, 0.04, 0.08], hr: [0.44, 0, 0.0], hl: [0.05, 0.75, 0.0] },
    bent: { p: [0, 0.78, -0.10], lean: 65, fr: [0.14, 0, 0], fl: [-0.14, 0, 0], hr: [0.16, 0.55, 0.42], hl: [-0.16, 0.55, 0.42] },
    crab: { p: [0, 0.20, 0], lean: -48, fr: [0.12, 0, 0.42], fl: [-0.12, 0, 0.42], hr: [0.20, 0, -0.50], hl: [-0.20, 0, -0.50] },
  };


  /* Udfyld en stilling: grundstilling + felter, grader til radianer, lister til vektorer. */
  function pose(o) {
    const b = o && o.base ? BASE[o.base] || BASE.stand : BASE.stand, q = { ...b, ...o };
    /* Grundstillingens fødder og hænder følger med, når hoften flyttes eller drejes (yaw), medmindre de selv er angivet */
    if (o && (o.p || o.yaw != null)) { const bp = V(b.p), np = V(q.p), dy = ((q.yaw || 0) - (b.yaw || 0)) * RAD;
      ['fr', 'fl', 'hr', 'hl'].forEach(k => { if (o[k] == null && b[k]) { const r = rotY(sub(V(b[k]), bp), dy); q[k] = [np.x + r.x, np.y + r.y, np.z + r.z]; } }); }
    if (q.hR) q.hr = [q.p[0] + q.hR[0] * Math.cos((q.yaw || 0) * RAD) + q.hR[2] * Math.sin((q.yaw || 0) * RAD), q.p[1] + q.hR[1], q.p[2] - q.hR[0] * Math.sin((q.yaw || 0) * RAD) + q.hR[2] * Math.cos((q.yaw || 0) * RAD)];
    if (q.hL) q.hl = [q.p[0] + q.hL[0] * Math.cos((q.yaw || 0) * RAD) + q.hL[2] * Math.sin((q.yaw || 0) * RAD), q.p[1] + q.hL[1], q.p[2] - q.hL[0] * Math.sin((q.yaw || 0) * RAD) + q.hL[2] * Math.cos((q.yaw || 0) * RAD)];
    const P = { p: V(q.p), yaw: (q.yaw || 0) * RAD, tyaw: (q.tyaw || 0) * RAD, lean: (q.lean || 0) * RAD, sway: (q.sway || 0) * RAD, head: (q.head || 0) * RAD,
      fr: V(q.fr), fl: V(q.fl), hr: V(q.hr), hl: V(q.hl), fyr: (q.fyr || 0) * RAD, fyl: (q.fyl || 0) * RAD, ar: (q.ar || 0) * RAD, al: (q.al || 0) * RAD, rope: q.rope == null ? null : +q.rope, ks: ({ fwd: 0.12, out: 0.9, in: -0.7 })[q.k] ?? 0.12, e: q.e };
    return P;
  }
  /* Led ud fra en stilling. */
  /* Højden af det, en fod står på (skammel eller bold i scenen), ellers gulvet */
  function support(scene, x, z, strict) { const m = strict ? 0 : 0.06, mb = strict ? 0 : 0.08; let h = 0; (scene || []).forEach(o => { if (o.t === 'stool') { const W = o.w || 0.45, D = o.d || 0.35; if (Math.abs(x - (o.x || 0)) <= W / 2 + m && Math.abs(z - (o.z || 0)) <= D / 2 + m) h = Math.max(h, o.h || 0.3); }
    if (o.t === 'ball') { const r = o.r || 0.12; if (Math.hypot(x - (o.x || 0), z - (o.z || 0)) <= r + mb) h = Math.max(h, 2 * r); } }); return h; }
  function solve(P, st, t, scene) {
    const lim = (k) => st ? { st, t: t || 0, k } : null;
    const right0 = rotY(v3(1, 0, 0), P.yaw), fwd0 = rotY(v3(0, 0, 1), P.yaw);
    /* kroppens akser: drej om siden (lean), så om fremad (sway) */
    let up = v3(0, 1, 0), fwd = fwd0, right = right0;
    up = rotAxis(up, right0, P.lean); fwd = rotAxis(fwd, right0, P.lean);
    up = rotAxis(up, fwd, -P.sway); right = rotAxis(right, fwd, -P.sway);
    const tright = rotAxis(right, up, P.tyaw), tfwd = rotAxis(fwd, up, P.tyaw);
    const pelvis = P.p, hipR = add(pelvis, mul(right, L.hipW / 2)), hipL = add(pelvis, mul(right, -L.hipW / 2));
    const neck = add(pelvis, mul(up, L.torso)), shR = add(neck, mul(tright, L.shW / 2)), shL = add(neck, mul(tright, -L.shW / 2));
    const hup = rotAxis(up, tright, P.head), hfwd = rotAxis(tfwd, tright, P.head);
    const head = add(neck, mul(hup, L.neck + L.headR));
    /* Knæet bøjer fremad i den retning, figuren vender (fwd0), når benet står nogenlunde lodret (stående, squat, foroverbøjet i hoften).
       Ligger benet vandret (planke, liggende, siddende med fødderne på gulvet), følger knæet kroppens hældning (fwd), så knæene bøjer op, når man ligger på ryggen. Glidende efter benets hældning. */
    const vert = (hip, foot) => { const d = sub(foot, hip), l = len(d) || 1; return Math.max(0, Math.min(1, ((hip.y - foot.y) / l - 0.45) / 0.35)); };
    const kp = (s, w) => add(norm(add(mul(fwd, 1 - w), mul(fwd0, w))), mul(right, P.ks * s));
    /* reserve-retning for knæet: op langs kroppen (mod hovedet) og lidt udad; for albuen: udad og ned langs kroppen */
    /* Står en fod på en skammel/bold med benet nogenlunde vandret (planke med fødderne oppe), hviler fodballen på kanten, og anklen sidder lidt højere end fladen. */
    const onTop = (hip, f) => { const sup = support(scene, f.x, f.z); if (sup <= 0 || f.y > sup + 0.06 || f.y < sup - 0.03) return f; const d = sub(f, hip); if (Math.abs(d.y) / (len(d) || 1) > 0.3 || hip.y > sup + 0.2 || P.lean < 0.8) return f; /* kun planke-agtige stillinger (på maven, hoften nær fladen); ikke bro og hofteløft på ryggen */
      return v3(f.x, sup + 0.08, f.z); }; /* anklen lidt over fladen; afstanden til skamlen sættes i beskrivelsen, så benet er strakt */
    P = { ...P, fr: onTop(hipR, P.fr), fl: onTop(hipL, P.fl) };
    const legR = ik(hipR, P.fr, L.thigh, L.shin, kp(1, vert(hipR, P.fr)), add(up, mul(right, 0.4)), lim('legR'), 0.042), legL = ik(hipL, P.fl, L.thigh, L.shin, kp(-1, vert(hipL, P.fl)), add(up, mul(right, -0.4)), lim('legL'), 0.042);
    /* Foden sidder vinkelret på skinnebenet og peger den vej, knæet bøjer (som en rigtig fod). fy drejer foden om skinnebenet (tæer ud/ind), a(r/l) vipper anklen (plus = tæerne op).
       Ville tæerne gå under gulvet (planke på tæerne, liggende på maven), vippes foden op, til tæerne lige rører gulvet. */
    const foot = (hip, leg, pole, fy, af) => { const shin = norm(sub(leg.end, leg.mid)), line = norm(sub(leg.end, hip)), kh = sub(leg.mid, hip);
      let ant = sub(kh, mul(line, dot(kh, line))); if (len(ant) < 0.02) ant = pole; /* knæets retning ud fra hofte-ankel-linjen; er benet strakt, bruges bøjeretningen */
      let td = sub(ant, mul(shin, dot(ant, shin)));
      if (len(td) < 0.05) { td = sub(fwd0, mul(shin, dot(fwd0, shin))); if (len(td) < 0.05) td = shin.y > -0.3 ? shin : v3(0, 0.5, 0); } /* reserve: figurens retning; sidst skinnebenets retning, men aldrig ned i gulvet */
      td = norm(td); td = rotAxis(td, shin, fy);
      if (af) td = norm(add(mul(td, Math.cos(af)), mul(shin, -Math.sin(af))));
      const sup = support(scene, leg.end.x, leg.end.z), toeY = leg.end.y + td.y * L.foot; if (toeY < sup + 0.01) { const want = (sup + 0.01 - leg.end.y) / L.foot; /* drej foden om anklen den vej, der løfter tæerne, til de rører gulvet (eller skamlen/bolden, foden står på) */
        const rd = shin.y > 0 ? shin : mul(shin, -1); for (let i = 0; i < 24 && td.y < want; i++) td = norm(add(mul(td, Math.cos(0.12)), mul(rd, Math.sin(0.12)))); }
      return { toe: add(leg.end, mul(td, L.foot)), heel: add(leg.end, mul(td, -0.045)) }; };
    const fR = foot(hipR, legR, kp(1, vert(hipR, P.fr)), P.fyr, P.ar), fL = foot(hipL, legL, kp(-1, vert(hipL, P.fl)), P.fyl, P.al);
    const toeR = fR.toe, toeL = fL.toe, heelR = fR.heel, heelL = fL.heel;
    /* albuerne bøjer nedad langs kroppen og lidt bagud og udad; i planke/armbøjning peger det mod fødderne */
    const ep = (sg) => add(add(mul(up, -0.7), mul(tfwd, -1.0)), mul(tright, 0.45 * sg)); /* bagud (mod ryggen) vejer mest: i armbøjning peger albuen op og bagud, ikke ned i gulvet */
    /* albuens reserve-retning: bagud langs kroppen (mod fødderne) og lidt udad, så en albue, der ellers ville gå i gulvet, lægger sig ind langs kroppen i stedet for at stritte ud */
    const armR = ik(shR, P.hr, L.upper, L.fore, ep(1), add(mul(tright, 0.5), mul(up, -1)), lim('armR'), 0.035), armL = ik(shL, P.hl, L.upper, L.fore, ep(-1), add(mul(tright, -0.5), mul(up, -1)), lim('armL'), 0.035);
    /* Hånden: fortsætter underarmen; står hånden i gulvet, ligger den fladt med fingrene fremad i kroppens retning */
    const hand = (arm) => { const fa = norm(sub(arm.end, arm.mid)); let hd = fa; if (arm.end.y < 0.06 && Math.abs(fa.y) > 0.4) { let fl = v3(tfwd.x, 0, tfwd.z); if (len(fl) < 0.1) fl = v3(fa.x, 0, fa.z); hd = len(fl) < 0.05 ? fa : norm(fl); } return add(arm.end, mul(hd, 0.085)); };
    const fingR = hand(armR), fingL = hand(armL);
    return { pelvis, hipR, hipL, neck, shR, shL, head, kneeR: legR.mid, kneeL: legL.mid, ankR: legR.end, ankL: legL.end, toeR, toeL, heelR, heelL, elbR: armR.mid, elbL: armL.mid, handR: armR.end, handL: armL.end, fingR, fingL,
      fwd: tfwd, up: hup, hfwd, right: tright, over: { legR: legR.over, legL: legL.over, armR: armR.over, armL: armL.over }, rope: P.rope };
  }
  /* Blanding mellem to stillinger. Fødder, der flytter sig, løftes i en bue (lift). */
  function blend(a, b, t, lift) {
    const e = a.e === 'lin' ? t : EASE(t), o = {};
    ['yaw', 'tyaw', 'lean', 'sway', 'head', 'fyr', 'fyl', 'ar', 'al'].forEach(k => { o[k] = lerp(a[k], b[k], e); });
    ['p', 'fr', 'fl', 'hr', 'hl'].forEach(k => { o[k] = v3(lerp(a[k].x, b[k].x, e), lerp(a[k].y, b[k].y, e), lerp(a[k].z, b[k].z, e)); });
    const arc = Math.sin(Math.PI * t);
    if (lift && lift.skift && ['fr', 'fl'].every(k => a[k].y < lift.y && b[k].y < lift.y && Math.hypot(b[k].x - a[k].x, b[k].z - a[k].z) > 0.03)) { /* begge fødder flytter sig: et skridt ad gangen */
      ['fr', 'fl'].forEach((k, i) => { const u = Math.max(0, Math.min(1, (i ? t - 0.46 : t) / 0.54)), w = EASE(u); o[k] = v3(lerp(a[k].x, b[k].x, w), lerp(a[k].y, b[k].y, w) + lift.h * Math.sin(Math.PI * u), lerp(a[k].z, b[k].z, w)); }); }
    else ['fr', 'fl'].forEach(k => { const d = sub(b[k], a[k]); const lh = lift && lift.y ? lift.h : lift, ly = lift && lift.y ? lift.y : 0.02; if (lh && Math.hypot(d.x, d.z) > 0.03 && a[k].y < ly && b[k].y < ly) o[k].y += lh * arc; });
    o.rope = a.rope == null || b.rope == null ? null : a.rope + (((b.rope - a.rope) % 360) + 360) % 360 * t; /* tovet drejer altid fremad, også fra 360 tilbage til 0 */ o.ks = lerp(a.ks, b.ks, e); o.e = a.e;
    return o;
  }
  function at(seq, t, lift) {
    const total = seq.reduce((s, x) => s + x[1], 0) || 1; t = ((t % total) + total) % total;
    for (let i = 0; i < seq.length; i++) { const d = seq[i][1]; if (t < d) return blend(seq[i][0], seq[(i + 1) % seq.length][0], t / d, lift); t -= d; }
    return seq[0][0];
  }
  /* Kameraer: skråt forfra (f), skråt forfra fra den anden side (fr), lige forfra (ff), fra siden (s, sr), skråt ovenfra (t) */
  const CAMS = { f: [-28, 14], fr: [28, 14], ff: [0, 10], s: [-74, 12], sr: [74, 12], t: [-30, 58], tt: [0, 80] };
  const proj = (cam) => { const [yd, pd] = CAMS[cam] || CAMS.f, ya = yd * RAD, pa = pd * RAD; return (p) => { const q = rotY(p, ya); return { x: q.x, y: q.y * Math.cos(pa) - q.z * Math.sin(pa), d: q.y * Math.sin(pa) + q.z * Math.cos(pa) }; }; };

  /* Bygger en animation: udfyldte stillinger, varighed, makker, og rammen (bounding box) over hele forløbet, så figuren fylder billedet. */
  function build(spec) {
    const seq = (spec.s || []).map(([o, d]) => [pose(o), Math.max(0.05, +d || 0.5)]); if (!seq.length) return null;
    const B = { three: true, cam: spec.cam || 'f', seq, lift: spec.lift == null ? 0.08 : +spec.lift, p: spec.p || null, scene: spec.scene || [], c: spec.c || '', tot: seq.reduce((s, x) => s + x[1], 0) };
    if (spec.partner && spec.partner.s) { const ps = spec.partner.s.map(([o, d]) => [pose(o), Math.max(0.05, +d || 0.5)]); B.partner = { seq: ps, p: spec.partner.p || null, lift: spec.partner.lift == null ? 0.08 : +spec.partner.lift, tot: ps.reduce((s, x) => s + x[1], 0) }; }
    const pr = proj(B.cam); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    const take = (J) => { Object.keys(J).forEach(k => { const v = J[k]; if (v && typeof v.x === 'number' && k !== 'fwd' && k !== 'up' && k !== 'hfwd' && k !== 'right') { const q = pr(v); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); } }); };
    const n = 24; for (let j = 0; j < n; j++) { const t = B.tot * j / n; take(solve(at(B.seq, t, B.lift))); if (B.partner) take(solve(at(B.partner.seq, t, B.partner.lift))); }
    (B.scene || []).forEach(o => { const h = o.t === 'wall' ? 1.9 : o.t === 'bag' ? 1.7 : o.t === 'trx' ? (o.h || 2.2) : (o.h || 0.3); [v3(o.x || 0, 0, o.z || 0), v3(o.x || 0, h, o.z || 0)].forEach(v => { const q = pr(v); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }); });
    const fl = pr(v3(0, 0, 0)); y0 = Math.min(y0, fl.y - 0.12);
    B.box = { x0: x0 - 0.18, x1: x1 + 0.18, y0: y0 - 0.05, y1: y1 + 0.15 };
    return B;
  }

  /* Farver via CSS-variabler, så mørkt tema kan styre dem. */
  const C = { body: 'var(--an3-body,#1F2D5C)', r: 'var(--an3-r,#3B6CE8)', l: 'var(--an3-l,#7FB2FF)', far: 'var(--an3-far,#A9B8D8)', eye: 'var(--an3-eye,#FFFFFF)', shadow: 'var(--an3-shadow,rgba(20,30,60,.18))', floor: 'var(--an3-floor,#E9EDF3)', line: 'var(--an3-line,#CFD6E0)', prop: 'var(--an3-prop,#44506B)', cone: 'var(--an3-cone,#F2A93B)', ball: 'var(--an3-ball,#E8743B)', glove: 'var(--an3-glove,#E23B4E)', pad: 'var(--an3-pad,#E23B4E)', partner: 'var(--an3-partner,#9BA7C2)' , trx: 'var(--an3-trx,#E8B400)',
    /* personen: hud, T-shirt, shorts, sokker, sko og hår; højre side lidt lysere end venstre, så siderne kan skelnes */
    skin: 'var(--an3-skin,#EDBE96)', skin2: 'var(--an3-skin2,#D29E78)', shirt: 'var(--an3-shirt,#2F5BD8)', shirt2: 'var(--an3-shirt2,#2447AE)',
    shorts: 'var(--an3-shorts,#1C1D22)', shorts2: 'var(--an3-shorts2,#131418)', sock: 'var(--an3-sock,#F2F2F2)', shoe: 'var(--an3-shoe,#2B2F3A)', shoe2: 'var(--an3-shoe2,#20232C)',
    hair: 'var(--an3-hair,#4A2E1C)', face: 'var(--an3-face,#3A2418)', pshirt: 'var(--an3-pshirt,#C8413B)', pshirt2: 'var(--an3-pshirt2,#A5322D)', stripe: 'var(--an3-stripe,#F2F2F2)' };

  function figure(J, P, pr, S, parts, opts) {
    const pal = opts.partner ? { body: C.partner, r: C.partner, l: C.partner } : { body: C.body, r: C.r, l: C.l };
    /* tøj og hud pr. side (R lysere end L); makkeren får rød T-shirt */
    const T = (side) => ({ skin: side ? C.skin : C.skin2, shirt: opts.partner ? (side ? C.pshirt : C.pshirt2) : (side ? C.shirt : C.shirt2), shorts: side ? C.shorts : C.shorts2, shoe: side ? C.shoe : C.shoe2 });
    const at = (a, b, k) => add(a, mul(sub(b, a), k));
    const seg = (a, b, w, col, kind) => { const A = S(pr(a)), Bp = S(pr(b)); parts.push({ d: (pr(a).d + pr(b).d) / 2, w, col, A, B: Bp, kind, part: opts.partner }); };
    /* Fod: sål fra hæl til tå, vrist fra anklen ned mod tæerne, og fire tæer forrest. Retningerne regnes i rummet, så foden følger anklen. */
    const footShape = (ank, knee, toe, heel, col, sg) => {
      const td = norm(sub(toe, ank)), sh = norm(sub(ank, knee)); let fu = sub(mul(sh, -1), mul(td, dot(mul(sh, -1), td))); fu = len(fu) < 0.05 ? v3(0, 1, 0) : norm(fu); const fs = cross(td, fu);
      seg(heel, add(toe, mul(td, -0.02)), 0.062, col); seg(add(ank, mul(fu, 0.02)), add(toe, mul(td, -0.05)), 0.07, col);
      [-0.033, -0.011, 0.011, 0.033].forEach((k, i) => { const c = add(add(toe, mul(fs, k)), mul(td, i === 0 || i === 3 ? -0.008 : 0.004)); parts.push({ d: pr(c).d + 0.002, ball: true, A: S(pr(c)), r: i === 0 ? 0.024 : 0.019, col, part: opts.partner }); });
    };
    /* Hånd: håndflade, fire fingre og en tommel. Fingrene spredes i et plan på tværs af håndens retning. */
    const handShape = (wrist, tip, col, sg) => {
      const hd = norm(sub(tip, wrist)), ref = Math.abs(hd.y) < 0.8 ? v3(0, 1, 0) : J.fwd; let hs = cross(hd, ref); hs = len(hs) < 0.05 ? J.right : norm(hs);
      const base = add(wrist, mul(hd, 0.045)); seg(wrist, base, 0.07, col);
      [-0.027, -0.009, 0.009, 0.027].forEach(k => { const b = add(base, mul(hs, k)), e = add(add(b, mul(hd, k === -0.027 || k === 0.027 ? 0.045 : 0.055)), mul(hs, k * 0.4)); seg(b, e, 0.024, col); });
      const tb = add(wrist, mul(hd, 0.012)); seg(tb, add(add(tb, mul(hd, 0.035)), mul(hs, 0.055 * sg)), 0.026, col);
    };
    /* ben: shorts til lidt over knæet, bart skinneben, kort hvid sok og sko */
    [[J.hipR, J.kneeR, J.ankR, J.toeR, J.heelR, T(1), 1], [J.hipL, J.kneeL, J.ankL, J.toeL, J.heelL, T(0), -1]].forEach(([hip, knee, ank, toe, heel, c, sg]) => {
      const sh = at(hip, knee, 0.66); seg(at(hip, knee, 0.6), knee, 0.092, c.skin); seg(knee, at(knee, ank, 0.45), 0.088, c.skin); seg(at(knee, ank, 0.4), ank, 0.066, c.skin); seg(hip, sh, 0.128, c.shorts);
      seg(at(knee, ank, 0.86), ank, 0.072, C.sock); footShape(ank, knee, toe, heel, c.shoe, sg);
    });
    /* arme: kort ærme, bar underarm og hånd */
    [[J.shR, J.elbR, J.handR, J.fingR, T(1), 1], [J.shL, J.elbL, J.handL, J.fingL, T(0), -1]].forEach(([s0, elb, hand, fing, c, sg]) => {
      seg(at(s0, elb, 0.4), elb, 0.074, c.skin); seg(s0, at(s0, elb, 0.5), 0.1, c.shirt); seg(elb, at(elb, hand, 0.5), 0.068, c.skin); seg(at(elb, hand, 0.45), hand, 0.054, c.skin); handShape(hand, fing, c.skin, sg);
    });
    /* krop: shorts om hoften, T-shirt fra taljen til skuldrene, hals */
    const waist = at(J.pelvis, J.neck, 0.2), tsh = T(1), tsl = T(0);
    seg(J.hipL, J.hipR, 0.17, tsh.shorts); seg(J.pelvis, waist, 0.22, tsh.shorts, 'torso');
    seg(at(J.pelvis, J.neck, 0.16), at(J.pelvis, J.neck, 0.5), 0.22, tsh.shirt, 'torso'); seg(at(J.pelvis, J.neck, 0.45), at(J.pelvis, J.neck, 0.84), 0.25, tsh.shirt, 'torso'); seg(J.shL, J.shR, 0.15, tsl.shirt);
    seg(J.neck, at(J.neck, J.head, 0.55), 0.065, tsl.skin);
    const hp = pr(J.head), hairC = add(add(J.head, mul(J.hfwd, -L.headR * 0.22)), mul(J.up, L.headR * 0.2));
    parts.push({ head: true, d: hp.d, A: S(hp), H: S(pr(hairC)), hairFront: pr(hairC).d > hp.d, col: tsh.skin, part: opts.partner, eyes: [-1, 1].map(k => { const side = cross(J.up, J.hfwd); const e = pr(add(add(add(J.head, mul(J.hfwd, L.headR * 0.86)), mul(side, k * L.headR * 0.36)), mul(J.up, L.headR * 0.05))); return e.d >= hp.d - 0.02 ? S(e) : null; }) });
    /* rekvisitter i hænderne og under fødderne */
    const p = opts.p ? (Array.isArray(opts.p) ? opts.p : [opts.p]) : [];
    const dumb = (h, dir) => { const a = add(h, mul(dir, 0.09)), b = add(h, mul(dir, -0.09)); const A = S(pr(a)), Bq = S(pr(b)); parts.push({ d: pr(h).d + 0.01, prop: 'db', A, B: Bq, col: C.prop }); };
    const hdir = (hand, elb) => norm(cross(sub(hand, elb), J.up)); /* håndvægten ligger på tværs af underarmen */
    if (p.includes('db') || p.includes('dbr')) dumb(J.handR, hdir(J.handR, J.elbR)); if (p.includes('db') || p.includes('dbl')) dumb(J.handL, hdir(J.handL, J.elbL));
    if (p.includes('db1')) { const m = mul(add(J.handR, J.handL), 0.5); dumb(m, norm(sub(J.handR, J.handL))); }
    if (p.includes('kbr')) parts.push({ d: pr(J.handR).d + 0.01, ball: true, A: S(pr(add(J.handR, v3(0, -0.1, 0)))), r: 0.085, col: C.prop });
    if (p.includes('kb')) { const m = mul(add(J.handR, J.handL), 0.5); parts.push({ d: pr(m).d + 0.01, ball: true, A: S(pr(add(m, v3(0, -0.09, 0)))), r: 0.085, col: C.prop }); }
    if (p.includes('bar')) { const d = norm(sub(J.handR, J.handL)), a = add(J.handR, mul(d, 0.45)), b = add(J.handL, mul(d, -0.45)); parts.push({ d: (pr(a).d + pr(b).d) / 2 + 0.01, prop: 'bar', A: S(pr(a)), B: S(pr(b)), col: C.prop }); }
    if (p.includes('ball')) { const m = mul(add(J.handR, J.handL), 0.5); parts.push({ d: pr(m).d + 0.01, ball: true, A: S(pr(m)), r: 0.12, col: C.ball }); }
    if (p.includes('ballfeet')) { const m = mul(add(J.ankR, J.ankL), 0.5); parts.push({ d: pr(m).d + 0.01, ball: true, A: S(pr(m)), r: 0.12, col: C.ball }); }
    if (p.includes('dbshins')) { const m = mul(add(J.ankR, J.ankL), 0.5); dumb(m, norm(sub(J.ankR, J.ankL))); }
    if (p.includes('ballknees')) { const m = mul(add(J.kneeR, J.kneeL), 0.5); parts.push({ d: pr(m).d + 0.01, ball: true, A: S(pr(m)), r: 0.12, col: C.ball }); }
    if (p.includes('gloves') || p.includes('plet')) [J.handR, J.handL].forEach((h, i) => { const E = i ? J.elbL : J.elbR; const q = add(h, mul(norm(sub(h, E)), 0.04)); parts.push({ d: pr(q).d + 0.015, ball: true, A: S(pr(q)), r: p.includes('plet') ? 0.1 : 0.065, col: p.includes('plet') ? C.pad : C.glove, flat: p.includes('plet') }); });
    if (p.includes('slide')) [J.ankR, J.ankL].forEach(a => parts.push({ d: pr(a).d - 0.02, slide: true, A: S(pr(v3(a.x, 0.005, a.z))), col: C.prop }));
    if (p.includes('slidehands')) [J.handR, J.handL].forEach(a => parts.push({ d: pr(a).d - 0.02, slide: true, A: S(pr(v3(a.x, 0.005, a.z))), col: C.prop }));
    /* TRX: stroppen hænger fra ankeret (scene { t: 'trx', x, z, h }) og deler sig i to håndtag, til hænderne ('trx'), fødderne ('trxfeet') eller kun venstre fod ('trxfootl') */
    if (p.includes('trx') || p.includes('trxfeet') || p.includes('trxfootl')) {
      const an = (opts.scene || []).find(o => o.t === 'trx') || { x: 0, z: -0.9, h: 2.2 }, A = v3(an.x || 0, an.h || 2.2, an.z || 0);
      const ends = p.includes('trxfeet') ? [J.ankR, J.ankL] : p.includes('trxfootl') ? [J.ankL, add(J.ankL, v3(0.04, 0.01, 0))] : [J.handR, J.handL], M = mul(add(ends[0], ends[1]), 0.5), Sp = add(A, mul(sub(M, A), 0.62));
      parts.push({ d: (pr(A).d + pr(Sp).d) / 2 - 0.05, rope: [S(pr(A)), S(pr(Sp))], col: C.trx, trx: true });
      ends.forEach(e => { parts.push({ d: (pr(Sp).d + pr(e).d) / 2 - 0.01, rope: [S(pr(Sp)), S(pr(e))], col: C.trx, trx: true }); parts.push({ d: pr(e).d + 0.012, ball: true, A: S(pr(e)), r: 0.035, col: C.trx }); });
    }
    if (p.includes('rope') && J.rope != null) { /* tovet: en bue fra hånd til hånd, der drejer om en akse mellem hænderne */
      const m = mul(add(J.handR, J.handL), 0.5), ax = norm(sub(J.handR, J.handL)), ang = J.rope * RAD, R = Math.max(0.9, m.y + 0.1);
      let s = ''; const pts = []; for (let i = 0; i <= 16; i++) { const u = -1 + 2 * i / 16, r = R * Math.sqrt(Math.max(0, 1 - u * u)) * 0.95; const dirv = rotAxis(v3(0, -1, 0), ax, ang); const q = add(add(m, mul(ax, u * 0.38)), mul(dirv, r)); pts.push(S(pr(q))); }
      parts.push({ d: pr(add(m, mul(rotAxis(v3(0, -1, 0), ax, ang), R))).d, rope: pts, col: C.prop });
    }
  }
  /* Tegn en animation til tiden t. */
  function svg(B, time, w = 220, h = 170) {
    if (!B) return '';
    const pr = proj(B.cam), bx = B.box, pad = 6, sc = Math.min((w - 2 * pad) / Math.max(0.6, bx.x1 - bx.x0), (h - 2 * pad) / Math.max(0.6, bx.y1 - bx.y0));
    const cx = w / 2 - sc * (bx.x0 + bx.x1) / 2, cy = h / 2 + sc * (bx.y0 + bx.y1) / 2;
    const S = (q) => ({ x: cx + q.x * sc, y: cy - q.y * sc, d: q.d });
    const parts = []; let s = '';
    /* gulv: en strimmel under figuren */
    const f = (x, z) => S(pr(v3(x, 0, z))), gx0 = bx.x0 / 0.9 - 0.6, gx1 = bx.x1 / 0.9 + 0.6;
    const g1 = f(gx0, -0.7), g2 = f(gx1, -0.7), g3 = f(gx1, 0.7), g4 = f(gx0, 0.7);
    s += `<polygon points="${g1.x.toFixed(1)},${g1.y.toFixed(1)} ${g2.x.toFixed(1)},${g2.y.toFixed(1)} ${g3.x.toFixed(1)},${g3.y.toFixed(1)} ${g4.x.toFixed(1)},${g4.y.toFixed(1)}" fill="${C.floor}"/>`;
    for (let x = Math.ceil(gx0 * 2) / 2; x <= gx1; x += 0.5) { const a = f(x, -0.7), b = f(x, 0.7); s += `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="${C.line}" stroke-width="1"/>`; }
    /* ting i rummet */
    (B.scene || []).forEach(o => {
      const x = o.x || 0, z = o.z || 0;
      if (o.t === 'cone') { const b = f(x, z), t = S(pr(v3(x, 0.24, z))); parts.push({ d: pr(v3(x, 0.1, z)).d, raw: `<polygon points="${b.x - sc * 0.07},${b.y} ${b.x + sc * 0.07},${b.y} ${t.x},${t.y}" fill="${C.cone}"/>` }); }
      if (o.t === 'stool') { const W = o.w || 0.45, H = o.h || 0.3, D = o.d || 0.35; const P8 = [[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1], [-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]].map(([a, b, c]) => S(pr(v3(x + a * W / 2, b * H, z + c * D / 2))));
        const q = (i, j, k, l, col) => `<polygon points="${[i, j, k, l].map(n => `${P8[n].x.toFixed(1)},${P8[n].y.toFixed(1)}`).join(' ')}" fill="${col}"/>`;
        parts.push({ d: pr(v3(x, H / 2, z)).d, raw: q(4, 5, 6, 7, C.line) + q(3, 2, 6, 7, C.prop) + q(1, 2, 6, 5, 'var(--an3-prop2,#5E6B88)'), stool: true }); }
      if (o.t === 'wall') { const a = f(x, -0.8), b = f(x, 0.8), c = S(pr(v3(x, 1.95, 0.8))), d = S(pr(v3(x, 1.95, -0.8))); parts.push({ d: pr(v3(x, 1, 0)).d - 0.5, raw: `<polygon points="${a.x},${a.y} ${b.x},${b.y} ${c.x},${c.y} ${d.x},${d.y}" fill="${C.line}" opacity=".55"/>` }); }
      if (o.t === 'barfloor') { const a = S(pr(v3(x, 0.02, z - 0.55))), b = S(pr(v3(x, 0.02, z + 0.55))); parts.push({ d: pr(v3(x, 0.02, z)).d, raw: `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="${C.prop}" stroke-width="${(sc * 0.035).toFixed(1)}" stroke-linecap="round"/>` }); }
      if (o.t === 'trx') { const h = o.h || 2.2, a = S(pr(v3(x - 0.22, h, z))), b = S(pr(v3(x + 0.22, h, z))); parts.push({ d: pr(v3(x, h, z)).d - 0.3, raw: `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="${C.prop}" stroke-width="${(sc * 0.05).toFixed(1)}" stroke-linecap="round"/>` }); }
      if (o.t === 'ball') { parts.push({ d: pr(v3(x, 0.12, z)).d, ball: true, A: S(pr(v3(x, 0.12, z))), r: 0.12, col: C.ball }); }
      if (o.t === 'bag') { const a = S(pr(v3(x, 0.5, z))), b = S(pr(v3(x, 1.45, z))), t = S(pr(v3(x, 2.1, z))); parts.push({ d: pr(v3(x, 1, z)).d, raw: `<line x1="${b.x}" y1="${b.y}" x2="${t.x}" y2="${t.y}" stroke="${C.prop}" stroke-width="2"/><line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${C.prop}" stroke-width="${sc * 0.3}" stroke-linecap="round"/>` }); }
    });
    const tl = ((time % B.tot) + B.tot) % B.tot; B.st = B.st || {}; B.pst = B.pst || {};
    const J = solve(at(B.seq, time, B.lift), B.st, tl, B.scene); figure(J, null, pr, S, parts, { p: B.p, scene: B.scene });
    let JP = null; if (B.partner) { JP = solve(at(B.partner.seq, time, B.partner.lift), B.pst, ((time % B.partner.tot) + B.partner.tot) % B.partner.tot, B.scene); figure(JP, null, pr, S, parts, { p: B.partner.p, partner: true }); }
    /* skygger under fødder (og hænder i gulvet) */
    [J.ankR, J.ankL, J.handR, J.handL].concat(JP ? [JP.ankR, JP.ankL] : []).forEach(a => { if (a.y > 0.35) return; const g = f(a.x, a.z), k = Math.max(0, 1 - a.y * 2.5); s += `<ellipse cx="${g.x.toFixed(1)}" cy="${g.y.toFixed(1)}" rx="${(sc * 0.13 * (0.6 + 0.4 * k)).toFixed(1)}" ry="${(sc * 0.045 * (0.6 + 0.4 * k)).toFixed(1)}" fill="${C.shadow}" opacity="${(0.35 + 0.65 * k).toFixed(2)}"/>`; });
    parts.sort((a, b) => a.d - b.d);
    const ds = parts.filter(p => !p.raw).map(p => p.d), dmin = Math.min(...ds), dmax = Math.max(...ds);
    parts.forEach(g => {
      if (g.raw) { s += g.raw; return; }
      const far = dmax > dmin ? 1 - (g.d - dmin) / (dmax - dmin) : 0, op = g.part ? 0.92 : 1; /* tøjet er uigennemsigtigt; dybden ses af lys/mørk side */
      if (g.head) { /* hoved: ansigt i hudfarve med hår som en kalot bagtil og foroven; set bagfra dækker håret det meste */
        const R = sc * L.headR, face = `<circle cx="${g.A.x.toFixed(1)}" cy="${g.A.y.toFixed(1)}" r="${R.toFixed(1)}" fill="${g.col}"/>`, hair = `<circle cx="${g.H.x.toFixed(1)}" cy="${g.H.y.toFixed(1)}" r="${(R * 0.97).toFixed(1)}" fill="${C.hair}"/>`;
        s += g.hairFront ? face + hair : hair + face;
        g.eyes.forEach(e => { if (e && !g.hairFront) s += `<circle cx="${e.x.toFixed(1)}" cy="${e.y.toFixed(1)}" r="${(sc * 0.012).toFixed(1)}" fill="${C.face}"/>`; }); return; }
      if (g.ball) { s += g.flat ? `<ellipse cx="${g.A.x.toFixed(1)}" cy="${g.A.y.toFixed(1)}" rx="${(sc * g.r).toFixed(1)}" ry="${(sc * g.r * 0.55).toFixed(1)}" fill="${g.col}"/>` : `<circle cx="${g.A.x.toFixed(1)}" cy="${g.A.y.toFixed(1)}" r="${(sc * g.r).toFixed(1)}" fill="${g.col}"/>`; return; }
      if (g.slide) { s += `<ellipse cx="${g.A.x.toFixed(1)}" cy="${g.A.y.toFixed(1)}" rx="${(sc * 0.14).toFixed(1)}" ry="${(sc * 0.05).toFixed(1)}" fill="${g.col}" opacity=".85"/>`; return; }
      if (g.rope) { s += `<polyline points="${g.rope.map(q => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ')}" fill="none" stroke="${g.col}" stroke-width="${g.trx ? Math.max(2, sc * 0.022).toFixed(1) : Math.max(1.2, sc * 0.012).toFixed(1)}" stroke-linecap="round"/>`; return; }
      if (g.prop === 'db') { s += `<line x1="${g.A.x.toFixed(1)}" y1="${g.A.y.toFixed(1)}" x2="${g.B.x.toFixed(1)}" y2="${g.B.y.toFixed(1)}" stroke="${g.col}" stroke-width="${(sc * 0.03).toFixed(1)}"/>`; [g.A, g.B].forEach(q => { s += `<circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="${(sc * 0.045).toFixed(1)}" fill="${g.col}"/>`; }); return; }
      if (g.prop === 'bar') { s += `<line x1="${g.A.x.toFixed(1)}" y1="${g.A.y.toFixed(1)}" x2="${g.B.x.toFixed(1)}" y2="${g.B.y.toFixed(1)}" stroke="${g.col}" stroke-width="${(sc * 0.035).toFixed(1)}" stroke-linecap="round"/>`; return; }
      s += `<line x1="${g.A.x.toFixed(1)}" y1="${g.A.y.toFixed(1)}" x2="${g.B.x.toFixed(1)}" y2="${g.B.y.toFixed(1)}" stroke="${g.col}" stroke-width="${(sc * g.w).toFixed(1)}" stroke-linecap="round" opacity="${op}"/>`;
      if (g.kind === 'foot') s += `<circle cx="${g.B.x.toFixed(1)}" cy="${g.B.y.toFixed(1)}" r="${(sc * g.w * 0.6).toFixed(1)}" fill="${g.col}" opacity="${op}"/>`;
    });
    return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Animation">${s}</svg>`;
  }
  /* Tal til kontrol: højder på fødder og hænder, laveste led, og om et mål var uden for rækkevidde. */
  function check(spec) {
    const B = build(spec); if (!B) return null; const out = [];
    B.seq.forEach(([P], i) => { const J = solve(P, null, 0, B.scene); let low = 1e9, lowk = ''; Object.keys(J).forEach(k => { const v = J[k]; if (v && typeof v.y === 'number' && !['fwd', 'up', 'hfwd', 'right'].includes(k) && v.y < low) { low = v.y; lowk = k; } });
      out.push({ i, fr: +J.ankR.y.toFixed(2), fl: +J.ankL.y.toFixed(2), hr: +J.handR.y.toFixed(2), hl: +J.handL.y.toFixed(2), low: +low.toFixed(2), lowk, over: Object.entries(J.over).filter(([k, v]) => v > 0.02).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(' ') }); });
    return { tot: B.tot, rows: out };
  }
  return { build, svg, check, solve, pose, at, BASE, L, dbg: (a) => { AN3_DBG = a; } };
})();
if (typeof module !== 'undefined') module.exports = AN3;
