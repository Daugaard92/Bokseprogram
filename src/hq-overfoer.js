/* ===== Fra ANIM3D (den lille figurs mål) til figuren i høj kvalitet =====
   hqOverfoer(spec, D, ret) laver en øvelse til HQ (samme felter som i exercises(D) i hq.js) ud fra en beskrivelse i ANIM3D-format.
   Kroppen har andre mål end den lille figur (kortere ryg, bredere skuldre, anklen 9 cm over gulvet), så hver stilling regnes om:
   fødder og hænder i gulvet bliver i gulvet, kroppen drejer om tæerne eller knæene i planke, og hænder i luften følger skulderen.
   D = figurens mål (R.D). ret = rettelser for øvelsen (HQNYE i hq-data.js), som lægges oven på.
   Resultatets stillinger er i modellens meter og deles til sidst med S0 som K() i hq.js. */
const hqOverfoer = (() => {
  const RAD = Math.PI / 180, v = (x, y, z) => ({ x, y, z }), add = (a, b, k = 1) => v(a.x + b.x * k, a.y + b.y * k, a.z + b.z * k), sub = (a, b) => add(a, b, -1), mul = (a, k) => v(a.x * k, a.y * k, a.z * k), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z, len = (a) => Math.hypot(a.x, a.y, a.z), norm = (a) => mul(a, 1 / (len(a) || 1)), hor = (a) => v(a.x, 0, a.z), arr = (a) => [a.x, a.y, a.z].map(x => +x.toFixed(4)), cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const cross = (a, b) => v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
  const CAMS = { f: [28, 14], fr: [-28, 14], ff: [0, 10], s: [74, 12], sr: [-74, 12], t: [30, 52], tt: [0, 78] };
  const TOE = 0.15, KNEE = 0.06, FLAT = 0.06;
  const top = (scene, p) => { let h = 0; for (const o of scene) { if (o.t === 'stool' && Math.abs(p.x - (o.x || 0)) <= (o.w || 0.45) / 2 + 0.06 && Math.abs(p.z - (o.z || 0)) <= (o.d || 0.35) / 2 + 0.06) h = Math.max(h, o.h || 0.3); if (o.t === 'ball' && Math.hypot(p.x - (o.x || 0), p.z - (o.z || 0)) < 0.2) h = Math.max(h, 0.24); } return h; };

  /* garden: den lille figur står som venstrehåndet, så stillinger i garde spejles (venstre fod og hånd forrest) */
  const spejl = (s) => s.map(([o, d]) => { const q = { ...AN3.pose(o) }, a = (p) => [-p.x, p.y, p.z], g = (x) => -(x || 0) / RAD; return [{ base: o.base, p: a(q.p), fr: a(q.fl), fl: a(q.fr), hr: a(q.hl), hl: a(q.hr), yaw: g(q.yaw), tyaw: g(q.tyaw), lean: q.lean / RAD, sway: g(q.sway), head: q.head / RAD, ...(o.e ? { e: o.e } : {}) }, d]; });
  const lok = (J, h) => { const r = sub(h, J.neck); return v(dot(r, J.right), dot(r, J.up), dot(r, J.fwd)); };
  let GL = null; const gardeLok = () => { if (!GL) { const [[o]] = spejl([[{ base: 'guard' }, 1]]), J = AN3.solve(AN3.pose(o), null, 0, []); GL = { r: lok(J, v(...o.hr)), l: lok(J, v(...o.hl)), up: J.up }; } return GL; };
  /* hænderne i garden ved hagen og albuerne ned langs ribbenene, i kroppens egne retninger [højre, op, frem] fra skulderlinjen (målt på bxG i hq.js) */
  const GARDE = { hr: v(0.075, 0.10, 0.30), er: v(0.19, -0.18, 0.13), hl: v(-0.09, 0.105, 0.20), el: v(-0.19, -0.19, 0.06) };

  /* én krop: seq = [[stilling, sek.], …] i ANIM3D-format → [{ stilling i meter }, sek.] */
  function krop(s, D, scene, anden, st = '') {
    const bG = /b/.test(st) ? 0.66 : 0.79, aG = /a/.test(st) ? 0.47 : 0.535; /* st: 'b' strakte ben, 'a' strakte arme (står i beskrivelsen) */
    const kL = D.leg / 0.87, kA = D.arm / 0.57, KH = D.hipToLegY, TS = D.hipToArmY, ZB = -D.hipToArmZ, SA = D.ankY, seen = { fr: [], fl: [], hr: [], hl: [] };
    /* fødder og hænder, der står samme sted i den lille figur, skal også stå helt stille her */
    const fast = (k, a, lav, tol = 0.14) => { const h = seen[k].find(q => Math.abs(q.a.x - a.x) < Math.min(0.1, tol) && Math.abs(q.a.z - a.z) < tol && Math.abs(q.a.y - a.y) < 0.03); if (h) return h.m; const m = lav(); seen[k].push({ a, m }); return m; };
    return s.map(([o, dur]) => {
      /* løftet hofte på ryggen: fødder og hænder, der ikke er nævnt, bliver på gulvet (AN3.pose flytter dem med hoften) */
      if (/^lie(back|bent)/.test(o.base) && o.p && o.p[1] > 0.15) { const b = AN3.BASE[o.base]; o = { ...o }; for (const f of ['fr', 'fl', 'hr', 'hl']) if (!o[f] && !o[f[0].toUpperCase() + f[1]] && !o[f[0] + f[1].toUpperCase()]) o[f] = b[f]; }
      const P = AN3.pose(o), J = AN3.solve(P, null, 0, scene), up = J.up, fwd = J.fwd, right = J.right, pel = J.pelvis;
      const hr = P.hr, hl = P.hl, H = { r: hr, l: hl }, F = { r: P.fr, l: P.fl };
      const onF = (p) => p.y < 0.06, hTop = { r: top(scene, hr), l: top(scene, hl) }, hOn = (k) => onF(H[k]) ? 0 : hTop[k] && Math.abs(H[k].y - hTop[k]) < 0.07 ? hTop[k] : null;
      const fTop = { r: top(scene, F.r), l: top(scene, F.l) }, fOn = (k) => F[k].y < 0.06 ? 0 : fTop[k] && Math.abs(F[k].y - fTop[k]) < 0.1 ? fTop[k] : null;
      const kneeA = { r: J.kneeR, l: J.kneeL }, kMin = Math.min(kneeA.r.y, kneeA.l.y), hipA = { r: J.hipR, l: J.hipL };
      const lean = P.lean / RAD > 180 ? P.lean / RAD - 360 : P.lean / RAD, sway = P.sway / RAD, skuld = lean < -58 && pel.y >= 0.155 && J.neck.y < 0.45 && !top(scene, J.neck) && !(J.neck.y > 0.32 && (onF(hr) || onF(hl)) && lean > -80), ligger = pel.y < 0.19 || (skuld && lean > -175 && F.r.y < 0.2 && F.l.y < 0.2 && pel.y < 0.19), forover = lean > 45, side = Math.abs(sway) > 45;
      const q = { yaw: P.yaw / RAD, tyaw: P.tyaw / RAD, lean, sway, head: P.head / RAD, ar: P.ar / RAD, al: P.al / RAD }; if (o.e) q.e = o.e;
      let p, upM = up, fwdM = fwd; const FM = {}, HM = {}, kneel = {};
      const slope = (k) => (pel.y - F[k].y) / (len(sub(F[k], hipA[k])) || 1);
      for (const k of ['r', 'l']) kneel[k] = kneeA[k].y < 0.11 && F[k].y < 0.1 && len(sub(F[k], hipA[k])) < 0.72 && !ligger && !side && o.base !== 'lunge';
      const hc = ['r', 'l'].filter(k => hOn(k) != null);
      const vaeg = scene.some(w => w.t === 'wall' && ['r', 'l'].some(k => F[k].y > 0.15 && Math.abs(F[k].x - (w.x || 0)) < 0.25)), haand = !ligger && !side && hc.length > 0 && !['r', 'l'].some(k => fOn(k) != null || kneel[k]) && (up.y < -0.3 || vaeg || (forover && hc.length === 2));
      let SP = null;
      const kaede = !haand && forover && !ligger && !side && hc.length > 0 && Math.max(slope('r'), slope('l')) < 0.93;
      const head = norm(hor(up)), h1 = (a) => dot(a, head);
      if (kaede) { /* planke, armbøjning, på alle fire: skulderhøjden følger armene, og kroppen drejer om tæerne eller knæene */
        const albue = o.base === 'plankelbow', hk = hc[0], hy = hOn(hk), shA = J.neck, aA = sub(J[hk === 'r' ? 'shR' : 'shL'], H[hk]), la = len(aA) / 0.57, lm = (la > 0.86 ? 0.992 : la) * D.arm, vand = Math.hypot(h1(aA) * kA, 0.03), ys = albue ? hy + 0.055 + D.upper : hy + (la > 0.86 ? Math.sqrt(Math.max(0.04, (lm + 0.012) ** 2 - vand * vand)) : 0.03 + (shA.y - hy) * kA);
        const fk = ['r', 'l'].filter(k => kneel[k] || fOn(k) != null).sort((a, b) => dot(F[a], head) - dot(F[b], head)); const k0 = fk[0] || 'r', kn = fk.length > 0 && fk.every(k => kneel[k]);
        if (kn) { const hipj = add(pel, v(0, 0.025, 0)); let lo = 20, hi = 150; const shy = (L) => hipj.y + (KH + TS) * Math.cos(L * RAD) + ZB * Math.sin(L * RAD); for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; (shy(m) > ys ? lo = m : hi = m); }
          q.lean = lo; upM = add(mul(head, Math.sin(lo * RAD)), v(0, Math.cos(lo * RAD), 0)); fwdM = add(mul(head, Math.cos(lo * RAD)), v(0, -Math.sin(lo * RAD), 0)); p = add(hipj, upM, KH); }
        else { const fA = F[k0], yF = (fOn(k0) || 0), aH = h1(fA), dA = Math.hypot(pel.y - fA.y, h1(pel) - aH), th0 = Math.atan2(pel.y - fA.y, h1(pel) - aH), tt = (90 - lean) * RAD; let dl = tt - th0; if (dl > -0.55) { dl += 0.7 * th0; if (Math.abs(dl) < 0.12) dl = 0; }
          const L1 = (dA > 0.72 ? 0.997 : dA / 0.85) * D.leg, yA = yF + (o.flad ? SA : TOE), shy = (th) => yA + L1 * Math.sin(th) + (KH + TS) * Math.sin(th + dl) + ZB * Math.cos(th + dl);
          let best = th0, bd = 9; for (let t = -0.5; t < 1.45; t += 0.004) { const d = Math.abs(shy(t) - ys) + Math.abs(t - th0) * 0.02; if (d < bd) { bd = d; best = t; } }
          const tT = best + dl; upM = add(mul(head, Math.cos(tT)), v(0, Math.sin(tT), 0)); fwdM = add(mul(head, Math.sin(tT)), v(0, -Math.cos(tT), 0)); q.lean = 90 - tT / RAD;
          const rel = L1 * Math.cos(best) + (KH + TS) * Math.cos(tT) - ZB * Math.sin(tT); /* skulderen foran anklen */
          const A = fast('f' + k0, fA, () => { const z = h1(H[hk]) + (h1(shA) - h1(H[hk])) * (albue ? 1 : kA) - rel, m = add(fA, head, z - aH); m.y = yA; return m; });
          p = add(add(add(hor(add(A, head, -h1(A))), head, h1(A) + L1 * Math.cos(best)), v(0, yA + L1 * Math.sin(best), 0)), upM, KH); const lat = sub(hor(pel), mul(head, h1(pel))); p.x += lat.x - (A.x - head.x * h1(A)); p.z += lat.z - (A.z - head.z * h1(A)); FM[k0] = A; const k1 = k0 === 'r' ? 'l' : 'r'; /* den anden fod lige så langt fra hænderne, når den er det i beskrivelsen */ if (fOn(k1) != null && !kneel[k1] && Math.abs(h1(F[k1]) - aH) < 0.04) FM[k1] = add(v(F[k1].x, A.y, F[k1].z), hor(sub(A, fA))); } }
      else if (haand) { /* håndstand, hovedstand og fødder på væggen: kroppen hænger på hænderne */ const hk = hc[0], hy = hOn(hk), shA = J.neck, rel = sub(shA, v(hor(H[hk]).x, hy, H[hk].z)), aA = sub(J[hk === 'r' ? 'shR' : 'shL'], H[hk]), la = /a/.test(st) && len(aA) > 0.4 ? 1 : len(aA) / 0.57, k = la > 0.86 ? D.arm * 0.985 / len(aA) : kA, sh = v(H[hk].x + rel.x * k, hy + (la > 0.86 ? Math.abs(aA.y) * k + 0.005 : rel.y * k + 0.03), H[hk].z + rel.z * k); const mx = 0.5 * (hr.x + hl.x), mz = 0.5 * (hr.z + hl.z); if (hc.length === 2) { sh.x = mx + (shA.x - mx) * k; sh.z = mz + (shA.z - mz) * k; }
        p = add(add(sh, upM, -TS), fwdM, ZB); }
      else if (side && !ligger && hc.length) { /* sideplanke: lige krop fra ankel til skulder, på strakt arm eller underarm */
        const k0 = Math.abs(J.shR.y) < Math.abs(J.shL.y) ? 'r' : 'l', aA = sub(J[k0 === 'r' ? 'shR' : 'shL'], H[k0]), albue = len(aA) < 0.47 && !/a/.test(st), hy = hOn(k0) || 0, hs = Math.sign(sway) || 1, fy = Math.max(0, fOn('r') || 0, fOn('l') || 0), kn = Math.max(F.r.y, F.l.y) > 0.3 && false;
        const bend = ['r', 'l'].every(k => len(sub(F[k], hipA[k])) < 0.6), Lg = bend ? 0.4437 : D.leg, y0 = fy + (bend ? 0.07 : 0.1), ys = hy + (albue ? 0.055 + D.upper : D.arm * 0.99); let th = 0; for (let t = 0; t < 1.2; t += 0.003) if (y0 + (Lg + KH + TS) * Math.sin(t) - D.armX * Math.cos(t) < ys) th = t;
        const dyp = pel.y - (J.neck.y + 0) * 0; let sw = 90 - th / RAD; const dir = v(head.x * Math.cos(th), Math.sin(th), head.z * Math.cos(th)); q.sway = hs * sw; q.lean = 0; upM = dir; fwdM = fwd; const S0p = v(H[k0].x, 0, H[k0].z), rel = 0; /* skulderen lodret over hånd eller albue */
        const nd = v(head.x * Math.sin(th), -Math.cos(th), head.z * Math.sin(th)), low = v(albue ? J[k0 === 'r' ? 'shR' : 'shL'].x : S0p.x, ys, albue ? pel.z : pel.z), C = add(low, nd, -D.armX); p = add(add(C, dir, -TS), v(0, 0, 0)); q.p = 0;
        SP = { k0, albue, low, dir, nd, th, Lg, bend, y0, hy }; void dyp; void kn; void rel; }
      else if (skuld) { /* bro, hofteløft og skulderstand: skuldrene bliver på gulvet */ const ys = Math.max(0.085, J.neck.y - 0.01);
        if (up.y > -0.75) { const hj0 = v(pel.x, pel.y + 0.02, pel.z), f = (L) => hj0.y + (KH + TS) * Math.cos(L * RAD) - ZB * Math.sin(L * RAD) * -1; let b = lean, bd = 9; for (let L = -165; L <= -60; L += 0.5) { const d = Math.abs(f(L) - ys); if (d < bd) { bd = d; b = L; } } const w0 = v(Math.sin(P.yaw), 0, Math.cos(P.yaw)); q.lean = b; upM = add(mul(w0, Math.sin(b * RAD)), v(0, Math.cos(b * RAD), 0)); fwdM = add(mul(w0, Math.cos(b * RAD)), v(0, -Math.sin(b * RAD), 0)); q.head = q.head + (lean - b); p = add(hj0, upM, KH); }
        else p = v(pel.x, ys - TS * up.y + 0.02, pel.z); }
      else if (ligger) p = v(pel.x, Math.max(pel.y + 0.02, side ? 0.185 : 0, /h/.test(st) ? D.arm * 0.985 - TS * up.y + ZB * fwd.y : 0), pel.z);
      else { const c = side ? 0.1 : 0.02 + (SA - 0.02) * cl((kMin - 0.1) / 0.25); p = add(v(pel.x, pel.y * (kMin > 0.2 ? kL : 1) + c, pel.z), up, KH); }
      q.p = arr(p);
      const hipM = {}, hj = add(p, upM, -KH), hr0 = norm(sub(J.hipR, J.hipL)); hipM.r = add(hj, hr0, 0.09); hipM.l = add(hj, hr0, -0.09);
      let bagN = 0; const STR = { sr: 0, sl: 0, ar: 0, al: 0 };
      /* fødder */
      for (const k of ['r', 'l']) { if (!FM[k]) { const f = F[k], on = fOn(k), d = sub(f, hipA[k]), hv = -d.y / (len(d) || 1);
          if (SP && !SP.bend) { const op = k !== SP.k0, h0 = add(add(p, SP.dir, -KH), SP.nd, op ? -0.09 : 0.09), a = add(add(h0, SP.dir, -D.leg), SP.nd, op ? 0.0 : 0); a.y = (f.y - 0.04 < 0.1 ? (op ? SP.y0 + 0.08 : SP.y0 - 0.035) : a.y); if (f.y > 0.16 || len(d) < 0.72) { const r = len(d) > 0.76 ? 0.95 / len(d) : kL; FM[k] = add(hipM[k], d, r); STR['s' + k] = len(d) > 0.76 ? 1 : 0; if (op && f.y > 0.16) FM[k].y = Math.max(FM[k].y, SP.y0 + 0.2); } else { a.z += f.z - pel.z; FM[k] = a; STR['s' + k] = 0; } }
          else if (haand) FM[k] = add(hipM[k], d, len(d) > 0.76 ? 0.95 / len(d) : kL), STR['s' + k] = len(d) > 0.76 ? 1 : 0;
          else if (kneel[k]) FM[k] = v(f.x, KNEE, f.z);
          else if (ligger && on === 0 && len(d) > 0.775) FM[k] = add(hipM[k], norm(v(d.x, (FLAT - hipM[k].y) * 1.0, Math.sqrt(Math.max(0, D.leg ** 2 - d.x * d.x)) * Math.sign(d.z || 1))), 0.95), STR['s' + k] = 1; /* strakte ben på gulvet */
          else if (on != null && (kaede || (forover && ligger))) FM[k] = kaede ? fast('f' + k, f, () => { const m = add(hipM[k], mul(d, len(d) > 0.72 ? 0.997 * D.leg / len(d) : kL)); m.y = on + TOE; return v(f.x, m.y, m.z + (Math.abs(head.x) > 0.5 ? f.z - m.z : 0)); }) : v(f.x, on + FLAT + 0.02, add(hipM[k], mul(d, kL)).z);
          else if (on != null) { const bag = f.y < 0.02 && dot(sub(f, pel), v(Math.sin(P.yaw), 0, Math.cos(P.yaw))) < -0.24 && hv > 0.3 && !ligger && !(lean < -20); FM[k] = fast('f' + k, v(f.x, f.y + (bag ? 1 : 0), f.z), () => v(f.x, on + (bag ? 0.145 : ligger && hv < 0.12 && len(d) > 0.72 ? FLAT : SA + 0), f.z), 0.05); }
          else FM[k] = add(hipM[k], mul(d, len(d) > (ligger ? bG : 0.79) ? 0.95 / len(d) : kL)), STR['s' + k] = len(d) > (ligger ? bG : 0.79) ? 1 : 0; if (on === 0 && !kaede && len(d) > 0.8) STR['s' + k] = 1; } /* strakt ben: målet lidt uden for rækkevidde, så knæet er helt strakt */
        /* knæets retning fra den lille figur */
        const l = norm(sub(J[k === 'r' ? 'ankR' : 'ankL'], hipA[k])), kd = sub(kneeA[k], hipA[k]), b = sub(kd, mul(l, dot(kd, l)));
        q['f' + k] = arr(FM[k]); const m = mul(add(hipM[k], FM[k]), 0.5); if (len(b) > 0.02) q['k' + k] = arr(kneel[k] ? v(kneeA[k].x, 0.05, kneeA[k].z) : add(m, norm(b), 0.3)); }
      const twoB = (a, e, pol, l1, l2) => { let d = sub(e, a); const dd = cl(len(d), 0.05, l1 + l2 - 1e-3); d = norm(d); const ca = (l1 * l1 + dd * dd - l2 * l2) / (2 * dd), hh = Math.sqrt(Math.max(0, l1 * l1 - ca * ca)); let u = sub(pol, a); u = norm(sub(u, mul(d, dot(u, d)))); return { mid: add(add(a, d, ca), u, hh), end: add(a, d, dd) }; };
      const LM = {}; for (const k of ['r', 'l']) LM[k] = twoB(hipM[k], FM[k], q['k' + k] ? v(...q['k' + k]) : add(hipM[k], fwd), D.thigh, D.leg - D.thigh);
      /* hænder */
      const shC = add(add(p, upM, TS), fwdM, -ZB), headA = J.head, headM = add(p, add(mul(upM, TS), mul(norm(sub(J.head, J.neck)), 0.255)));
      const tr = kaede ? norm(sub(J.shR, J.shL)) : right;
      for (const k of ['r', 'l']) { const h = H[k], on = hOn(k), sg = k === 'r' ? 1 : -1; let m; const rel = sub(h, J.neck), L = dot(rel, right), al = Math.abs(L), Lm = Math.sign(L || sg) * (al + 0.105 * cl((al - 0.1) / 0.58)) * 0.99;
        const fri = add(add(add(shC, upM, dot(rel, up) * kA), fwdM, dot(rel, fwd) * kA), tr, Lm);
        if (SP && k === SP.k0) { m = SP.albue ? add(v(SP.low.x, SP.hy, SP.low.z), fwd, D.fore * 0.98) : v(SP.low.x, SP.hy, SP.low.z); q['e' + k] = SP.albue ? arr(v(SP.low.x, SP.hy + 0.02, SP.low.z)) : undefined; if (!SP.albue) delete q['e' + k]; STR['a' + k] = 0; }
        else if (on != null) m = fast('h' + k, h, () => { /* på maven med hænderne i gulvet: armen lige så strakt som den lille figurs */ if (ligger && forover) { const s0 = add(shC, tr, sg * D.armX), aA = sub(h, J[k === 'r' ? 'shR' : 'shL']), la = Math.min(0.99, len(aA) / 0.57) * D.arm, dx = h.x - s0.x, w = Math.sqrt(Math.max(0.0004, la * la - dx * dx * 0 - s0.y * s0.y)); return add(v(s0.x, 0, s0.z), hor(head), w * (h1(aA) < -0.05 ? -1 : 1)); } const a = kaede ? add(fri, v(0, 0, 0)) : v(h.x, 0, h.z); if (o.base === 'plankelbow') { const e = add(shC, head, D.fore * 0.97); return add(v(e.x, 0, e.z), tr, sg * 0.12); } return v(a.x, 0, a.z); }), m = v(m.x, on, m.z);
        else { const naer = [[J[k === 'r' ? 'ankR' : 'ankL'], LM[k].end], [kneeA[k], LM[k].mid], [J[k === 'r' ? 'ankL' : 'ankR'], LM[k === 'r' ? 'l' : 'r'].end], [kneeA[k === 'r' ? 'l' : 'r'], LM[k === 'r' ? 'l' : 'r'].mid], [J[k === 'r' ? 'toeR' : 'toeL'], add(LM[k].end, sub(J[k === 'r' ? 'toeR' : 'toeL'], J[k === 'r' ? 'ankR' : 'ankL']), 0.8)]].map(([a, b]) => [len(sub(h, a)), a, b]).sort((a, b) => a[0] - b[0])[0];
          const mod = anden && anden.some(a => len(sub(a, h)) < 0.16);
          const lk = lok(J, h), gl = o.base === 'guard' && gardeLok(), hd = norm(sub(J.head, J.neck)), hf = J.hfwd, taet = /g/.test(st) && !o.bh && lk.y > -0.05 && len(sub(h, headA)) < 0.3, bag = o.bh ? o.bh === 'b' || o.bh === k : !taet && lk.y > -0.02 && lk.z < 0.12 && Math.abs(lk.x) < 0.24 && len(sub(h, headA)) < 0.24;
          if ((gl && len(sub(lk, gl[k])) < 0.17) || taet) { const a = GARDE['h' + k], b = GARDE['e' + k], ud = (c) => add(add(add(shC, tr, c.x), upM, c.y), fwdM, c.z); m = ud(a); q['e' + k] = arr(ud(b)); q['p' + k] = arr(add(mul(tr, -sg), fwdM, 0.2)); q.garde = 1; }
          else if (bag) { bagN++; /* hånden bag hovedet, albuen ude */ const rt = norm(cross(hd, hf)), rs = mul(rt, Math.sign(dot(rt, tr)) || 1), nk = add(p, upM, TS); m = add(add(add(nk, hd, 0.255), hf, -0.06), rs, sg * 0.07); q['e' + k] = arr(add(add(add(p, upM, 0.54), tr, sg * 0.36), fwdM, -0.01)); q['p' + k] = arr(add(hf, rs, -0.45 * sg)); }
          else if (len(sub(h, headA)) < 0.17) m = add(headM, sub(h, headA));
          else if (naer[0] < 0.13) m = add(naer[2], sub(h, naer[1]));
          else if (mod) m = v(h.x, h.y * 1.055, h.z);
          else { m = fri; const aA = sub(h, J[k === 'r' ? 'shR' : 'shL']); if (len(aA) > (aA.y > 0.4 || rel.y > 0.42 ? Math.min(aG, 0.45) : aG)) { STR['a' + k] = 1; const s0 = add(shC, tr, sg * D.armX), dd = sub(m, s0); m = add(s0, dd, D.arm / len(dd)); } } if (m.y < 0.05 && !ligger) m.y = 0.05; }
        for (const w of scene) if (w.t === 'wall' && Math.abs(h.x - (w.x || 0)) < 0.09) m = v((w.x || 0) - Math.sign(w.x || 1) * 0.03, Math.max(h.y * 1.055, 0.02), h.z);
        q['h' + k] = arr(m); const eA = J[k === 'r' ? 'elbR' : 'elbL'], sA = J[k === 'r' ? 'shR' : 'shL'], l = norm(sub(h, sA)), ed = sub(eA, sA), b = sub(ed, mul(l, dot(ed, l)));
        if (len(b) > 0.03 && !(on != null && (kaede || haand || SP)) && !q['e' + k]) q['e' + k] = arr(add(mul(add(add(shC, tr, sg * D.armX), m), 0.5), norm(b), 0.3)); }
      q.xr = STR.sr; q.xl = STR.sl; q.yr = STR.ar; q.yl = STR.al;
      return [q, dur, { bagN, sa: SP && SP.albue, prone: forover && ligger, lunge: o.base === 'lunge', garde: q.garde, ligger, kaede, side, kneel: kneel.r || kneel.l, hOn: Math.max(0, ...hc.map(k => hOn(k))), kMin, staar: !ligger && !kaede && !side }];
    });
  }
  /* rettelser pr. stilling: { 2: { hr: […] }, '*': { head: 5 } }; værdien null fjerner feltet, [dx, dy, dz, '+'] lægges til */
  const ret1 = (q, r) => { if (!r) return q; for (const k in r) { const x = r[k]; if (x === null) delete q[k]; else if (Array.isArray(x) && x[3] === '+') q[k] = (q[k] || [0, 0, 0]).map((a, i) => a + x[i]); else q[k] = x; } return q; };
  const deel = (q, S0) => { const r = { ...q }; for (const f of ['p', 'fr', 'fl', 'hr', 'hl', 'kr', 'kl', 'er', 'el']) if (r[f]) r[f] = r[f].map(x => x / S0); return r; };

  /* Fødderne bliver stående. Små forskelle mellem to stillinger rettes ud, og et udfald flyttes, så standbenets fod ikke glider */
  const trin = (s, inf, scene, bagud, makker) => {
    const n = s.length, F = ['fr', 'fl'], nede = (q) => F.every(f => q[f][1] < 0.16), dl = (a, b, f) => Math.hypot(a[f][0] - b[f][0], a[f][2] - b[f][2]), OK = (i) => inf[i].staar && nede(s[i][0]);
    const ret0 = (q) => q.xr && q.xl;
    for (let g = 0; g < 3; g++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = s[i][0], b = s[j][0]; if (i === j || !OK(i) || !OK(j)) continue; const m = Math.max(dl(a, b, 'fr'), dl(a, b, 'fl')); if (m < 0.004 || m > 0.17) continue;
      const [til, fra] = ret0(a) && !ret0(b) ? [a, b] : [b, a]; for (const f of F) { const dx = fra[f][0] - til[f][0], dz = fra[f][2] - til[f][2], k = 'k' + f[1]; til[f] = [fra[f][0], til[f][1], fra[f][2]]; if (til[k]) til[k] = [til[k][0] + dx / 2, til[k][1], til[k][2] + dz / 2]; } }
    if (scene.length || makker) return;
    const samlet = (q) => Math.abs(q.fr[2] - q.fl[2]) < 0.12 && Math.abs(q.fr[0] - q.fl[0]) < 0.45, i0 = s.findIndex(([q], i) => OK(i) && samlet(q)); if (i0 < 0) return;
    let N = null; for (let g = 0; g < n; g++) { const i = (i0 + g) % n, q = s[i][0]; if (!OK(i)) { N = null; continue; } if (samlet(q)) { N = q; continue; } if (!N) continue;
      const dz = Math.abs(q.fr[2] - q.fl[2]), af = (f) => Math.hypot(q[f][0] - q.p[0], q[f][2] - q.p[2]); const fast = dz > 0.2 ? ((q.fr[2] < q.fl[2]) !== bagud ? 'fr' : 'fl') : af('fr') > af('fl') ? 'fr' : 'fl', dx = N[fast][0] - q[fast][0], ddz = N[fast][2] - q[fast][2]; if (Math.hypot(dx, ddz) > 0.75) continue;
      for (const f of ['p', 'fr', 'fl', 'hr', 'hl', 'kr', 'kl', 'er', 'el']) if (q[f]) q[f] = [q[f][0] + dx, q[f][1], q[f][2] + ddz]; }
  };

  return function (spec, D, ret = {}) {
    /* ak: rettelser i beskrivelsen, før den regnes om ('1,3' = stilling 1 og 3, '*' = alle). bh i en stilling: 'r', 'l' eller 'b' = hånden bag hovedet */
    if (ret.an) spec = ret.an; /* an: hele beskrivelsen skrevet om */
    if (ret.ak || ret.scene) { spec = { ...spec, scene: ret.scene || spec.scene, s: spec.s.map(([o, d], i) => { o = { ...o, ...((ret.ak || {})['*'] || {}) }; for (const k in ret.ak || {}) if (k !== '*' && k.split(',').includes('' + i)) o = { ...o, ...ret.ak[k] }; for (const k in o) if (o[k] === null) delete o[k]; return [o, d]; }) }; }
    if (spec.s.some(x => x[0].base === 'guard') && !ret.ejSpejl && spec.s) { spec = { ...spec, cam: { f: 'fr', fr: 'f', s: 'sr', sr: 's' }[spec.cam || 'f'] || spec.cam, s: spejl(spec.s), scene: (spec.scene || []).map(o => ({ ...o, x: -(o.x || 0) })) }; if (spec.partner) spec.partner = { ...spec.partner, s: spejl(spec.partner.s) }; }
    if (ret.ks) { const u = {}; for (const k in ret.ks) for (const i of k.split(',')) u[i] = { ...(u[i] || {}), ...ret.ks[k] }; ret = { ...ret, ks: u }; } /* '1,3' = stilling 1 og 3 */
    const S0 = D.hipY / 0.86, scene = spec.scene || [], ps = [].concat(spec.p || []), has = (x) => ps.includes(x);
    const hands = (s) => s.flatMap(([o]) => { const P = AN3.pose(o); return [P.hr, P.hl]; });
    let s = ret.s ? ret.s.map(([q, d]) => [{ ...q }, d, {}]) : krop(spec.s, D, scene, spec.partner ? hands(spec.partner.s) : null, (ret.st || '') + (has('gloves') ? 'g' : ''));
    const inf = s.map(x => x[2]), alle = (f) => inf.every(f), nogen = (f) => inf.some(f);
    s = s.map(([q, d], i) => [ret1(ret1(q, (ret.ks || {})['*']), (ret.ks || {})[i]), (ret.dur || {})[i] || d]);
    if (ret.kun) s = s.slice(0, ret.kun); /* kun: de første n stillinger. Øvelser, der ellers gled gennem kroppen fra den ene side til den anden, viser én side (billedteksten siger skift side) */
    if (!ret.hop && !ret.s) trin(s, inf, scene, !!ret.bag, spec.partner || ret.partner);
    if (!ret.s) s = s.map(([q, d, x], i) => { /* mindste tid til næste stilling, så hofte, hoved, hænder og fødder ikke flytter sig hurtigere end et menneskes */
      if ((ret.dur || {})[i]) return [q, d, x]; const n = s[(i + 1) % s.length][0], hd = (o) => { const l = o.lean * RAD, y = o.yaw * RAD, w = (o.sway || 0) * RAD; return o.p.map((c, j) => c + 0.65 * [Math.sin(l) * Math.sin(y) + Math.sin(w) * Math.cos(y), Math.cos(l) * Math.cos(w), Math.sin(l) * Math.cos(y) - Math.sin(w) * Math.sin(y)][j]); }, df = (a, b) => Math.hypot(...a.map((c, j) => c - b[j]));
      return [q, Math.max(d, df(q.p, n.p) / 1.9, df(hd(q), hd(n)) / 2.3, ...['hr', 'hl'].map(k => (df(q[k], n[k]) - df(q.p, n.p) * 0.5) / 2.3), ...['fr', 'fl'].map(k => df(q[k], n[k]) / 3.2)), x]; });
    const ud = { s: s.map(([q, d]) => [deel(q, S0), d]), scene: scene.map(o => ({ ...o })) };
    if (spec.lift != null) ud.lift = spec.lift; else ud.lift = 0.08; if (nogen(x => x.staar)) ud.tip = true;
    if (typeof ud.lift === 'number' && ud.lift > 0) ud.lift = { h: ud.lift, y: 0.155 / S0, skift: !ret.hop };
    if (nogen(x => x.kneel)) ud.kneel = true; ud.flat = true; ud.glat = true; ud.heltMed = true; if (nogen(x => x.garde) && !has('gloves')) ud.fist = 1;
    if (alle(x => x.bagN === 2)) ud.free = false; if (nogen(x => x.prone)) ud.point = true; if (nogen(x => x.sa)) ud.sideArm = true; if (nogen(x => x.kaede)) { ud.armPole = [0.35, 0.25, -1]; if (!ud.kneel) ud.toes = false; } if (nogen(x => x.hOn > 0)) ud.handOn = Math.max(...inf.map(x => x.hOn || 0));
    /* udstyr */
    if (has('db')) ud.db = 'b'; if (has('dbr')) ud.db = 'r'; if (has('dbl')) ud.db = 'l'; if (has('db1')) { ud.db = 'r'; ud.goblet = 'cup'; } if (ud.db && !ud.goblet) ud.twist = 90;
    if (has('kb')) ud.kb = 'b'; if (has('kbr')) ud.kb = 'r'; if (has('bar')) ud.bar = true; if (has('ball')) ud.ball = true; if (has('gloves')) ud.gloves = true; if (has('plet')) ud.plet = true;
    for (const x of ['ballfeet', 'ballknees', 'dbshins', 'slide', 'slidehands', 'trx', 'trxfeet', 'trxfootl']) if (has(x)) (ud.ekstra = ud.ekstra || []).push(x);
    const an = scene.find(o => o.t === 'trx'); if (an) { an.h = Math.max(an.h || 2.4, 2.4); ud.scene = scene.map(o => ({ ...o })); ud.trxA = [an.x || 0, an.h, an.z || 0]; }
    /* makkeren */
    const M = ret.partner || spec.partner; if (M) { const k = M.meter ? M.s.map(([q, d]) => [q, d, {}]) : krop(M.s, D, scene, hands(spec.s)), pp = [].concat(M.p || []); ud.partner = { lift: M.lift == null ? 0.08 : M.lift, flat: true, glat: true, fist: M.s.some(x => x[0].base === 'guard') && !M.p ? 1 : 0, s: k.map(([q, d], i) => [deel(ret1(ret1(q, (ret.pks || {})['*']), (ret.pks || {})[i]), S0), d]) };
      if (k.some(x => x[2].kneel)) ud.partner.kneel = true; if (pp.includes('plet')) ud.partner.plet = true; if (pp.includes('gloves') || (has('gloves') && !pp.length && M.s.some(x => x[0].base === 'guard'))) ud.partner.gloves = true; if (pp.includes('bar')) ud.partner.bar = true; if (pp.includes('ball')) ud.partner.ball = true; if (pp.includes('rope')) ud.partner.ekstra = ['rope2']; Object.assign(ud.partner, ret.pfelt || {}); }
    /* kamera: samme vinkel som den lille figurs, rettet mod midten af bevægelsen; afstanden findes af camFit */
    const pts = [...s, ...(ud.partner ? ud.partner.s.map(([q]) => [Object.fromEntries(['p', 'hr', 'hl', 'fr', 'fl'].map(f => [f, q[f].map(x => x * S0)])), 0]) : [])].flatMap(([q]) => { const l = q.lean * RAD || 0, y = q.yaw * RAD || 0, t = (q.sway || 0) * RAD, u = [Math.sin(l) * Math.sin(y) + Math.sin(t) * Math.cos(y), Math.cos(l) * Math.cos(t), Math.sin(l) * Math.cos(y) - Math.sin(t) * Math.sin(y)]; return [q.p, q.hr, q.hl, q.fr, q.fl, q.p.map((x, i) => x + 0.75 * u[i])]; });
    for (const o of scene) if (o.t === 'cone' || o.t === 'stool' || o.t === 'ball') pts.push([o.x || 0, 0, o.z || 0]);
    const lo = [0, 1, 2].map(i => Math.min(...pts.map(q => q[i]))), hi = [0, 1, 2].map(i => Math.max(...pts.map(q => q[i]))), t = lo.map((x, i) => (x + hi[i]) / 2); t[1] = Math.max(0.2, t[1]);
    const [cy, cp] = Array.isArray(ret.kam) ? ret.kam : CAMS[ret.kam || spec.cam || 'f'], R0 = 2.7; const vx = scene.find(o => o.t === 'wall' && o.z == null && o.x != null), fl = vx && !ret.kam && (vx.x > 0) === (cy > 0) ? -1 : 1; ud.cam = { t: t.map(x => +x.toFixed(3)), p: [t[0] + fl * R0 * Math.sin(cy * RAD) * Math.cos(cp * RAD), Math.max(0.35, t[1] + R0 * Math.sin(cp * RAD)), t[2] + R0 * Math.cos(cy * RAD) * Math.cos(cp * RAD)] };
    /* måtten under liggende øvelser, ellers skjult */
    const lig = nogen(x => x.ligger || x.kaede || x.side || x.kneel); if (lig) { const dx = hi[0] - lo[0], dz = hi[2] - lo[2]; ud.mat = +t[2].toFixed(2); ud.matX = +t[0].toFixed(2); if (dx > dz + 0.3) ud.matRot = true; } else ud.mat = 99;
    return Object.assign(ud, ret.felt || {});
  };
})();
