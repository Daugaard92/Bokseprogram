/* ===== 3D-figuren (prøve): en rigtig 3D-person tegnet med three.js =====
   Bruger nøjagtig samme bevægelser som AN3 (anim3d.js): AN3.at + AN3.solve giver leddenes placering i rummet,
   og hver kropsdel (lår, læg, arm, krop, hoved, sko …) er en 3D-form, der placeres mellem to led i hvert billede.
   three.js hentes fra jsDelivr første gang, det skal bruges. Kan det ikke hentes (ingen net), eller er figuren slået fra,
   tegnes den gamle SVG-figur som før. Én WebGL-tegneflade deles af alle visninger: der tegnes i den og kopieres
   over i den synlige <canvas> i hvert hover-vindue og i timeren. */
const FIG3D = (() => {
  const URL3 = 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js';
  let on = true; try { on = localStorage.getItem('bx.fig3d') !== '0'; } catch (e) { }
  const S = { state: 'idle', R: null, scene: null, cam: null, men: [], props: null, floor: null, shadow: null };
  function load() {
    if (S.state !== 'idle') return; if (typeof THREE !== 'undefined') { S.state = 'ok'; return; }
    S.state = 'loading'; const s = document.createElement('script'); s.src = URL3; s.async = true;
    s.onload = () => { S.state = typeof THREE !== 'undefined' ? 'ok' : 'fail'; }; s.onerror = () => { S.state = 'fail'; }; document.head.appendChild(s);
  }
  const ready = () => { if (!on) return false; if (S.state === 'idle') load(); return S.state === 'ok'; };
  const css = (name, def) => { try { const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return v || def; } catch (e) { return def; } };

  /* ---------- formerne ---------- */
  let T, MAT;
  /* Drejeform langs y fra 0 til 1 (strækkes til lemmets længde); radierne er i meter. */
  const lathe = (prof, seg = 14) => new T.LatheGeometry(prof.map(([y, r]) => new T.Vector2(r, y)), seg);
  function mats() {
    const m = (c, rough = 0.75) => new T.MeshStandardMaterial({ color: new T.Color(c), roughness: rough, metalness: 0 });
    MAT = { skin: m('#E8B48E', 0.62), skinD: m('#D49C76', 0.62), shirt: m('#2E57C9', 0.8), shirtP: m('#C8413B', 0.8), shorts: m('#1B1C21', 0.85), stripe: m('#E9E9E9', 0.8),
      sock: m('#F1F1F1', 0.9), shoe: m('#2A3242', 0.55), sole: m('#EDEDED', 0.6), hair: m('#4A2E1C', 0.9), eye: m('#20140E', 0.5),
      prop: m('#3B4252', 0.45), steel: m('#9AA3B2', 0.35), ball: m('#E8743B', 0.7), pad: m('#F2C94C', 0.7), trx: m('#E8B400', 0.6),
      stool: m('#2E3444', 0.7), wall: m('#8E98AC', 0.9), bag: m('#B23A3A', 0.7), cone: m('#F2A93B', 0.6), slide: m('#C9D1E0', 0.5) };
  }
  const G = {};
  function geos() {
    const x = (a, b) => lathe(a, b);
    G.thighShort = x([[-0.04, 0.0], [-0.02, 0.07], [0, 0.092], [0.15, 0.094], [0.6, 0.083], [0.63, 0.078], [0.64, 0.0]], 16);
    G.thigh = x([[0.5, 0.0], [0.52, 0.076], [0.8, 0.064], [1.0, 0.052], [1.06, 0.0]]);
    G.calf = x([[-0.06, 0.0], [0, 0.05], [0.22, 0.062], [0.55, 0.05], [0.85, 0.035], [1.0, 0.032], [1.03, 0]]);
    G.sock = x([[0.84, 0], [0.85, 0.04], [1.02, 0.038], [1.03, 0]]);
    G.upper = x([[-0.05, 0], [-0.03, 0.035], [0, 0.05], [0.3, 0.05], [0.7, 0.043], [1.0, 0.037], [1.03, 0.025], [1.05, 0]], 16);
    G.sleeve = x([[-0.06, 0], [-0.045, 0.04], [-0.015, 0.058], [0.1, 0.062], [0.35, 0.06], [0.5, 0.057], [0.52, 0.05], [0.525, 0]], 16);
    G.yoke = new T.CapsuleGeometry(0.066, 1, 6, 14).translate(0, 0.5, 0).scale(1, 0.88, 1).translate(0, 0.06, 0);
    G.fore = x([[-0.02, 0], [0, 0.038], [0.3, 0.042], [0.8, 0.03], [1.0, 0.027], [1.02, 0]]);
    /* krop: tværsnittet er en ellipse (skaleres i z), shorts forneden og T-shirt resten */
    G.trunkShort = x([[-0.06, 0], [-0.05, 0.15], [0.05, 0.168], [0.22, 0.16], [0.23, 0]], 20);
    G.trunk = x([[0.18, 0], [0.19, 0.152], [0.35, 0.145], [0.55, 0.158], [0.72, 0.172], [0.84, 0.172], [0.93, 0.15], [0.99, 0.08], [1.0, 0]], 24);
    G.neck = new T.CylinderGeometry(0.045, 0.05, 1, 10).translate(0, 0.5, 0);
    G.head = new T.SphereGeometry(0.088, 20, 16);
    G.hair = new T.SphereGeometry(0.093, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
    G.eye = new T.SphereGeometry(0.009, 8, 6); G.nose = new T.SphereGeometry(0.014, 8, 6);
    G.hand = new T.SphereGeometry(1, 12, 8).scale(0.044, 0.5, 0.024).translate(0, 0.5, 0);
    G.shoe = new T.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.62);
    G.sole = new T.CylinderGeometry(1, 1, 1, 16);
    G.joint = new T.SphereGeometry(1, 12, 8);
  }
  /* En person: en gruppe af kropsdele, som placeres hvert billede. */
  function makeMan(partner) {
    const g = new T.Group(), add = (geo, mat) => { const o = new T.Mesh(geo, mat); o.castShadow = true; g.add(o); return o; };
    const shirt = partner ? MAT.shirtP : MAT.shirt, P = {};
    ['R', 'L'].forEach(k => { const sk = k === 'R' ? MAT.skin : MAT.skinD;
      P['ts' + k] = add(G.thighShort, MAT.shorts); P['th' + k] = add(G.thigh, sk); P['ca' + k] = add(G.calf, sk); P['so' + k] = add(G.sock, MAT.sock);
      P['kn' + k] = add(G.joint, sk); P['up' + k] = add(G.upper, sk); P['sl' + k] = add(G.sleeve, shirt); P['fo' + k] = add(G.fore, sk); P['el' + k] = add(G.joint, sk);
      P['ha' + k] = add(G.hand, sk); P['sh' + k] = add(G.shoe, MAT.shoe); P['se' + k] = add(G.sole, MAT.sole); P['as' + k] = add(G.joint, sk); });
    P.yoke = add(G.yoke, shirt); P.trS = add(G.trunkShort, MAT.shorts); P.tr = add(G.trunk, shirt); P.neck = add(G.neck, MAT.skin); P.head = add(G.head, MAT.skin); P.hair = add(G.hair, MAT.hair);
    P.eyeR = add(G.eye, MAT.eye); P.eyeL = add(G.eye, MAT.eye); P.nose = add(G.nose, MAT.skinD);
    g.userData.P = P; return g;
  }
  /* ---------- placering ---------- */
  let V, Q, M4;
  const v = (p) => new T.Vector3(p.x, p.y, p.z);
  /* Læg en form langs a → b: y-aksen peger mod b og strækkes til længden; 'side' bestemmer drejningen om aksen. */
  function along(o, a, b, side, sx = 1, sz = 1) {
    const A = v(a), B = v(b), d = B.clone().sub(A), L = Math.max(0.001, d.length()), y = d.divideScalar(L);
    let x = side ? v(side).projectOnPlane(y) : new T.Vector3(1, 0, 0).projectOnPlane(y); if (x.lengthSq() < 1e-6) x = new T.Vector3(0, 0, 1).projectOnPlane(y); x.normalize();
    const z = new T.Vector3().crossVectors(x, y); M4.makeBasis(x, y, z); o.quaternion.setFromRotationMatrix(M4); o.position.copy(A); o.scale.set(sx, L, sz); o.visible = true;
  }
  const at3 = (o, p, r, sy) => { o.position.copy(v(p)); o.scale.set(r, sy || r, r); o.quaternion.identity(); o.visible = true; };
  function pose(man, J, prop) {
    const P = man.userData.P, right = v(J.shR).sub(v(J.shL)).normalize(), fw = v(J.fwd);
    const lerp = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k });
    [['R', J.hipR, J.kneeR, J.ankR, J.toeR, J.heelR, J.shR, J.elbR, J.handR, J.fingR], ['L', J.hipL, J.kneeL, J.ankL, J.toeL, J.heelL, J.shL, J.elbL, J.handL, J.fingL]].forEach(([k, hip, knee, ank, toe, heel, sh, elb, hand, fing]) => {
      along(P['ts' + k], hip, knee, J.fwd); along(P['th' + k], hip, knee, J.fwd); along(P['ca' + k], knee, ank, J.fwd); along(P['so' + k], knee, ank, J.fwd);
      at3(P['kn' + k], knee, 0.051); at3(P['as' + k], ank, 0.036);
      along(P['up' + k], sh, elb, J.fwd); along(P['sl' + k], sh, elb, J.fwd); along(P['fo' + k], elb, hand, J.fwd); at3(P['el' + k], elb, 0.04);
      /* hånd: en fladtrykt kugle fra håndled mod fingrene */
      along(P['ha' + k], lerp(hand, fing, -0.15), fing, J.right); if ([].concat(prop || []).includes('gloves')) P['ha' + k].visible = false; /* hånden er inde i handsken */
      /* sko: en halvkugle strakt fra hæl til tå med hvid sål */
      const td = v(toe).sub(v(heel)), fl = td.length(), mid = v(heel).add(td.clone().multiplyScalar(0.5));
      const up = v(knee).sub(v(ank)).projectOnPlane(td.clone().normalize()).normalize(); if (up.lengthSq() < 0.5) up.set(0, 1, 0);
      const z = td.clone().normalize(), y = up, x = new T.Vector3().crossVectors(y, z).normalize();
      M4.makeBasis(x, y, z); const q = new T.Quaternion().setFromRotationMatrix(M4);
      const sh2 = P['sh' + k]; sh2.quaternion.copy(q); sh2.position.copy(mid.clone().add(up.clone().multiplyScalar(-0.012))); sh2.scale.set(0.05, 0.075, fl * 0.62); sh2.visible = true;
      const so = P['se' + k]; so.quaternion.copy(q); so.position.copy(mid.clone().add(up.clone().multiplyScalar(-0.016))); so.scale.set(0.053, 0.016, fl * 0.63); so.visible = true;
    });
    /* krop: fra bækken til hals, bred i skuldrene, flad forfra-bagud */
    const up = v(J.neck).sub(v(J.pelvis)), L = up.length(), y = up.clone().normalize(); let x = right.clone().projectOnPlane(y).normalize(); const z = new T.Vector3().crossVectors(x, y);
    if (z.dot(fw) < 0) { x.negate(); z.negate(); }
    M4.makeBasis(x, y, z); const qt = new T.Quaternion().setFromRotationMatrix(M4);
    [P.trS, P.tr].forEach(o => { o.quaternion.copy(qt); o.position.copy(v(J.pelvis)); o.scale.set(1.05, L, 0.62); o.visible = true; });
    /* skulderlinje: en kapsel fra skulder til skulder i T-shirtens farve, så overgangen til ærmerne er blød */
    along(P.yoke, J.shL, J.shR, J.up, 1, 0.85); P.yoke.position.add(v(J.neck).sub(v(J.pelvis)).normalize().multiplyScalar(-0.03));
    /* hals og hoved */
    along(P.neck, lerp(J.pelvis, J.neck, 0.92), lerp(J.neck, J.head, 0.6), J.fwd);
    const hu = v(J.head).sub(v(J.neck)).normalize(), hf = v(J.hfwd).projectOnPlane(hu).normalize(), hx = new T.Vector3().crossVectors(hu, hf);
    M4.makeBasis(hx, hu, hf); const qh = new T.Quaternion().setFromRotationMatrix(M4), H = v(J.head);
    P.head.quaternion.copy(qh); P.head.position.copy(H); P.head.scale.set(0.98, 1.12, 1.04); P.head.visible = true;
    P.hair.quaternion.copy(qh); P.hair.position.copy(H.clone().add(hu.clone().multiplyScalar(0.012)).add(hf.clone().multiplyScalar(-0.012))); P.hair.scale.set(1, 1.08, 1.04);
    P.hair.rotateX(-0.5); P.hair.visible = true;
    const fpos = (fx, fy, fz) => H.clone().add(hx.clone().multiplyScalar(fx)).add(hu.clone().multiplyScalar(fy)).add(hf.clone().multiplyScalar(fz));
    P.eyeR.position.copy(fpos(0.03, 0.016, 0.084)); P.eyeL.position.copy(fpos(-0.03, 0.016, 0.084)); P.nose.position.copy(fpos(0, -0.01, 0.095));
    [P.eyeR, P.eyeL, P.nose].forEach(o => { o.visible = true; o.scale.set(1, 1, 1); });
  }
  /* ---------- rekvisitter og ting i rummet ---------- */
  function propsFor(B, J, list, grp) {
    const p = B.p ? (Array.isArray(B.p) ? B.p : [B.p]) : [];
    const mesh = (geo, mat, cast = true) => { const o = new T.Mesh(geo, mat); o.castShadow = cast; grp.add(o); list.push(o); return o; };
    const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 });
    const cyl = (a, b, r, mat) => { const o = mesh(new T.CylinderGeometry(r, r, 1, 10).translate(0, 0.5, 0), mat); along(o, a, b); };
    const sph = (c, r, mat) => { const o = mesh(new T.SphereGeometry(r, 16, 12), mat); o.position.copy(v(c)); };
    const ting = (o, c, q) => { o.position.copy(v(c)); o.quaternion.copy(q); grp.add(o); list.push(o); return o; }; /* delt udstyr (udstyr.js): formerne genbruges og ryddes ikke op */
    const dumb = (c, dir) => ting(UDSTYR.haandvaegt(T), c, new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v(dir).normalize()));
    const across = (hand, elb) => v(hand).sub(v(elb)).cross(new T.Vector3(0, 1, 0)).normalize();
    if (p.includes('db') || p.includes('dbr')) dumb(J.handR, across(J.handR, J.elbR)); if (p.includes('db') || p.includes('dbl')) dumb(J.handL, across(J.handL, J.elbL));
    if (p.includes('db1')) dumb(mid(J.handR, J.handL), v(J.handR).sub(v(J.handL)));
    if (p.includes('dbshins')) dumb(mid(J.ankR, J.ankL), v(J.ankR).sub(v(J.ankL)));
    /* kettlebell: håndtaget på tværs i hånden; kuglen hænger lige ned, men følger underarmene, når armene svinger ud */
    const kb = (c, side, fore, ud) => { const f = v(fore).normalize(), w = Math.min(1, Math.max(0, (0.35 - f.y) / 0.35)), dn = new T.Vector3(0, -1, 0).lerp(f, w * 0.85); if (ud && f.y > 0.35) dn.addScaledVector(ud, 0.75 * Math.min(1, (f.y - 0.35) / 0.35)); dn.normalize(); /* armen oppe: kuglen hviler på ydersiden af underarmen */
      const x = v(side).projectOnPlane(dn).normalize(), y = dn.clone().negate(), z = new T.Vector3().crossVectors(x, y);
      ting(UDSTYR.kettlebell(T), c, new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z))); };
    if (p.includes('kb')) kb(mid(J.handR, J.handL), v(J.handR).sub(v(J.handL)), v(J.handR).sub(v(J.elbR)).normalize().add(v(J.handL).sub(v(J.elbL)).normalize()));
    if (p.includes('kbr')) kb(J.handR, across(J.handR, J.elbR), v(J.handR).sub(v(J.elbR)), v(J.shR || J.shoulderR).sub(v(J.shL || J.shoulderL)).normalize());
    if (p.includes('bar')) { const d = v(J.handR).sub(v(J.handL)).normalize().multiplyScalar(0.45); cyl(v(J.handL).sub(d), v(J.handR).add(d), 0.016, MAT.steel); }
    if (p.includes('ball')) sph(mid(J.handR, J.handL), 0.12, MAT.ball); if (p.includes('ballfeet')) sph(mid(J.ankR, J.ankL), 0.12, MAT.ball); if (p.includes('ballknees')) sph(mid(J.kneeR, J.kneeL), 0.12, MAT.ball);
    /* boksehandsker: håndryggen opad, når armen er vandret, og udad, når underarmen står lodret (garden); tommelfingeren følger med indad */
    if (p.includes('gloves')) { const R = v(J.shR).sub(v(J.shL)).normalize(), op = new T.Vector3(0, 1, 0), hs = op.clone().cross(v(J.fwd)).dot(R) > 0 ? -1 : 1; /* er "r"-siden personens venstre eller højre hånd? */
      [[J.handR, J.elbR, 1], [J.handL, J.elbL, -1]].forEach(([h, e, s]) => { const z = v(h).sub(v(e)).normalize(), k = Math.min(1, Math.max(0, (Math.abs(z.y) - 0.3) / 0.5)), y = op.clone().multiplyScalar(1 - k).addScaledVector(R, s * k).projectOnPlane(z).normalize(), x = new T.Vector3().crossVectors(y, z);
        ting(UDSTYR.handske(T, s * hs), v(h).addScaledVector(z, -0.045), new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z))); }); }
    if (p.includes('plet')) [[J.handR, J.elbR], [J.handL, J.elbL]].forEach(([h, e]) => { const d = v(h).sub(v(e)).normalize(), o = mesh(new T.CylinderGeometry(0.1, 0.1, 0.05, 18), MAT.pad); o.position.copy(v(h).add(d.clone().multiplyScalar(0.05))); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d); });
    if (p.includes('slide')) [J.ankR, J.ankL].forEach(a => { const o = mesh(new T.CylinderGeometry(0.09, 0.09, 0.01, 18), MAT.slide, false); o.position.set(a.x, 0.005, a.z); });
    if (p.includes('slidehands')) [J.handR, J.handL].forEach(a => { const o = mesh(new T.CylinderGeometry(0.09, 0.09, 0.01, 18), MAT.slide, false); o.position.set(a.x, 0.005, a.z); });
    if (p.includes('rope') && J.rope != null) { const m = mid(J.handR, J.handL), ax = v(J.handR).sub(v(J.handL)).normalize(), ang = J.rope * Math.PI / 180, R = Math.max(0.9, m.y + 0.1), pts = [];
      for (let i = 0; i <= 16; i++) { const u = -1 + 2 * i / 16, r = R * Math.sqrt(Math.max(0, 1 - u * u)) * 0.95, dv = new T.Vector3(0, -1, 0).applyAxisAngle(ax, ang); pts.push(v(m).add(ax.clone().multiplyScalar(u * 0.38)).add(dv.multiplyScalar(r))); }
      mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, 0.008, 6), MAT.prop); }
    if (p.includes('trx') || p.includes('trxfeet') || p.includes('trxfootl')) { const an = (B.scene || []).find(o => o.t === 'trx') || { x: 0, z: -0.9, h: 2.2 }, A = { x: an.x || 0, y: an.h || 2.2, z: an.z || 0 };
      const ends = p.includes('trxfeet') ? [J.ankR, J.ankL] : p.includes('trxfootl') ? [J.ankL] : [J.handR, J.handL], M = ends.length > 1 ? mid(ends[0], ends[1]) : ends[0], Sp = { x: A.x + (M.x - A.x) * 0.62, y: A.y + (M.y - A.y) * 0.62, z: A.z + (M.z - A.z) * 0.62 };
      cyl(A, Sp, 0.012, MAT.trx); ends.forEach(e => { cyl(Sp, e, 0.01, MAT.trx); sph(e, 0.028, MAT.prop); }); const o = mesh(new T.BoxGeometry(0.44, 0.05, 0.05), MAT.prop); o.position.set(A.x, A.y, A.z); }
    (B.scene || []).forEach(o => { const x = o.x || 0, z = o.z || 0;
      if (o.t === 'stool') { const W = o.w || 0.45, H = o.h || 0.3, D = o.d || 0.35, b = mesh(new T.BoxGeometry(W, 0.05, D), MAT.stool); b.position.set(x, H - 0.025, z); b.receiveShadow = true; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, c]) => { const l = mesh(new T.BoxGeometry(0.03, H - 0.05, 0.03), MAT.steel); l.position.set(x + a * (W / 2 - 0.04), (H - 0.05) / 2, z + c * (D / 2 - 0.04)); }); }
      if (o.t === 'wall') { const w = mesh(new T.BoxGeometry(0.06, 1.95, 1.6), MAT.wall, false); w.position.set(x + Math.sign(x || 1) * 0.03, 0.975, 0); w.receiveShadow = true; }
      if (o.t === 'cone') { const c = mesh(new T.ConeGeometry(0.08, 0.24, 16), MAT.cone); c.position.set(x, 0.12, z); }
      if (o.t === 'ball') sph({ x, y: 0.12, z }, 0.12, MAT.ball);
      if (o.t === 'bag') ting(UDSTYR.sandsaek(T, { y0: 0.6, y1: 1.6, r: 0.17, top: 2.25 }), { x, y: 2.25, z }, new T.Quaternion());
      if (o.t === 'barfloor') cyl({ x, y: 0.02, z: z - 0.55 }, { x, y: 0.02, z: z + 0.55 }, 0.016, MAT.steel);
    });
  }
  /* ---------- scene, kamera og tegning ---------- */
  const CAMS = { f: [-28, 14], fr: [28, 14], ff: [0, 10], s: [-74, 12], sr: [74, 12], t: [-30, 58], tt: [0, 80] };
  function init() {
    T = THREE; if (T.ColorManagement) T.ColorManagement.legacyMode = false; /* hex-farverne er sRGB, så de ikke bliver udvaskede */
    V = new T.Vector3(); Q = new T.Quaternion(); M4 = new T.Matrix4(); mats(); geos();
    S.R = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); S.R.setPixelRatio(1); S.R.shadowMap.enabled = true; S.R.shadowMap.type = T.PCFSoftShadowMap;
    S.R.outputEncoding = T.sRGBEncoding;
    S.scene = new T.Scene();
    S.scene.add(new T.HemisphereLight(0xffffff, 0x404452, 0.55));
    const key = new T.DirectionalLight(0xffffff, 1.25); key.position.set(-1.6, 3.4, 2.6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -2.2, right: 2.2, top: 2.6, bottom: -1.2, near: 0.1, far: 10 }); key.shadow.radius = 4; S.scene.add(key); S.key = key;
    const fill = new T.DirectionalLight(0xbfd2ff, 0.35); fill.position.set(2.5, 1.5, -1.5); S.scene.add(fill);
    const gc = document.createElement('canvas'); gc.width = gc.height = 256; const gx = gc.getContext('2d'), gr = gx.createRadialGradient(128, 128, 20, 128, 128, 128);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#c8c8c8'); gr.addColorStop(0.85, '#303030'); gr.addColorStop(1, '#000000'); /* alphaMap læser den grønne kanal */ gx.fillStyle = gr; gx.fillRect(0, 0, 256, 256);
    const ga = new T.CanvasTexture(gc);
    S.floor = new T.Mesh(new T.CircleGeometry(1, 48), new T.MeshStandardMaterial({ color: new T.Color(css('--an3-floor', '#1E2740')), roughness: 1, alphaMap: ga, transparent: true, depthWrite: false }));
    S.floor.rotation.x = -Math.PI / 2; S.floor.receiveShadow = true; S.scene.add(S.floor);
    S.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 30);
    S.men = [makeMan(false), makeMan(true)]; S.men.forEach(m => S.scene.add(m));
    S.props = new T.Group(); S.scene.add(S.props); S.list = [];
  }
  function camDir(cam) { const [yd, pd] = CAMS[cam] || CAMS.f, ya = yd * Math.PI / 180, pa = pd * Math.PI / 180; return new T.Vector3(-Math.cos(pa) * Math.sin(ya), Math.sin(pa), Math.cos(pa) * Math.cos(ya)); }
  /* Rammen beregnes én gang pr. animation ud fra alle led gennem hele forløbet, så figuren fylder billedet uden at hoppe. */
  function frame(B) {
    if (B.f3) return B.f3;
    const dir = camDir(B.cam), c = new T.Vector3(0, 0.8, 0), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 30); cam.position.copy(c.clone().add(dir.clone().multiplyScalar(8))); cam.lookAt(c); cam.updateMatrixWorld();
    const inv = cam.matrixWorldInverse; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const take = (p) => { const q = v(p).applyMatrix4(inv); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); };
    const all = (J) => Object.keys(J).forEach(k => { const p = J[k]; if (p && typeof p.x === 'number' && !['fwd', 'up', 'hfwd', 'right'].includes(k)) take(p); });
    const st = {}, pst = {}; for (let j = 0; j < 24; j++) { const t = B.tot * j / 24; all(AN3.solve(AN3.at(B.seq, t, B.lift), st, t, B.scene)); if (B.partner) all(AN3.solve(AN3.at(B.partner.seq, t, B.partner.lift), pst, t, B.scene)); }
    (B.scene || []).forEach(o => { const h = o.t === 'wall' ? 1.9 : o.t === 'bag' ? 2.1 : o.t === 'trx' ? (o.h || 2.2) : (o.h || 0.3); take({ x: o.x || 0, y: 0, z: o.z || 0 }); take({ x: o.x || 0, y: h, z: o.z || 0 }); });
    take({ x: 0, y: 0, z: 0 });
    B.f3 = { dir, c, x0: x0 - 0.16, x1: x1 + 0.16, y0: y0 - 0.12, y1: y1 + 0.14 }; return B.f3;
  }
  function draw(el, B, time, w, h) {
    if (!S.R) init();
    let cv = el.firstChild; if (!cv || cv.tagName !== 'CANVAS') { el.innerHTML = ''; cv = document.createElement('canvas'); cv.className = 'fig3d'; el.appendChild(cv); }
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
    const sz = S.R.getSize(V); if (sz.x < W || sz.y < H) S.R.setSize(Math.max(W, sz.x), Math.max(H, sz.y), false);
    const RW = S.R.domElement.width, RH = S.R.domElement.height; S.R.setViewport(0, RH - H, W, H); S.R.setScissor(0, RH - H, W, H); S.R.setScissorTest(true);
    /* posér personerne */
    const tl = ((time % B.tot) + B.tot) % B.tot; B.st3 = B.st3 || {}; B.pst3 = B.pst3 || {};
    const J = AN3.solve(AN3.at(B.seq, time, B.lift), B.st3, tl, B.scene); pose(S.men[0], J, B.p); S.men[0].visible = true;
    if (B.partner) { const JP = AN3.solve(AN3.at(B.partner.seq, time, B.partner.lift), B.pst3, ((time % B.partner.tot) + B.partner.tot) % B.partner.tot, B.scene); pose(S.men[1], JP, B.partner.p); S.men[1].visible = true; } else S.men[1].visible = false;
    S.list.forEach(o => { S.props.remove(o); if (o.geometry) o.geometry.dispose(); }); S.list = []; propsFor(B, J, S.list, S.props);
    if (B.partner) { const JP = AN3.solve(AN3.at(B.partner.seq, time, B.partner.lift), {}, 0, B.scene); propsFor({ p: B.partner.p, scene: [] }, JP, S.list, S.props); }
    /* kamera og ramme med samme forhold som tegnefladen */
    const F = frame(B), cx = (F.x0 + F.x1) / 2, cy = (F.y0 + F.y1) / 2; let hw = (F.x1 - F.x0) / 2, hh = (F.y1 - F.y0) / 2; const asp = w / h; if (hw / hh > asp) hh = hw / asp; else hw = hh * asp;
    const cam = S.cam; cam.position.copy(F.c.clone().add(F.dir.clone().multiplyScalar(8))); cam.lookAt(F.c); cam.left = cx - hw; cam.right = cx + hw; cam.top = cy + hh; cam.bottom = cy - hh; cam.updateProjectionMatrix();
    S.floor.material.color.set(css('--an3-floor', '#1E2740')); S.floor.scale.setScalar(Math.max(0.9, hw * 0.95)); S.floor.position.set(F.c.x + (F.x0 + F.x1) / 2 * 0, 0, 0);
    S.R.setClearColor(0x000000, 0); S.R.clear(); S.R.render(S.scene, cam);
    const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, W, H); ctx.drawImage(S.R.domElement, 0, 0, W, H, 0, 0, W, H);
  }
  return {
    get on() { return on; }, set on(x) { on = !!x; try { localStorage.setItem('bx.fig3d', on ? '1' : '0'); } catch (e) { } },
    ready, draw, load, get state() { return S.state; }
  };
})();
/* Takten for figurerne i et vindue: højst 30 billeder i sekundet pr. figur og én figur ad gangen. Tager et billede lang tid at tegne
   (også på grafikkortet: så kommer næste skærmbillede for sent), ventes der tilsvarende længere, så siden altid har tid til mus og rulning. */
function figTakt() {
  let i = 0, naeste = 0, sidst = 0, tegnet = false, last = 0;
  return (n, now, put) => {
    if (tegnet) { last = last * 0.7 + Math.max(0, now - sidst - 17) * 0.3; tegnet = false; } sidst = now;
    if (!n || now < naeste) return; const t = performance.now(); put(i++ % n); const brugt = performance.now() - t;
    tegnet = true; naeste = now + Math.min(400, Math.max(32 / n, 1.5 * Math.max(brugt > 6 ? brugt : 0, last)) - 2); };
}
/* Tegn en animation ind i et element: den nye figur i høj kvalitet (HQ), hvis øvelsen er lavet i den, ellers 3D-figuren, når den er slået til og klar, ellers SVG-figuren. */
function anPut(el, B, time, w, h) {
  if (B && B.hq && FIG3D.on && typeof HQ !== 'undefined') { if (HQ.ok()) { try { if (HQ.draw(el, B.hq, time, w || 310, h || 230)) { el.classList.add('hq-on'); return; } } catch (e) { console.warn('HQ-figur', e); } } else if (!HQ.fejl) { HQ.warm(); el.classList.remove('hq-on'); el.innerHTML = anSvg(B, time, w, h); return; } } /* den nye figur, når den er hentet; indtil da den tegnede (den gamle 3D-figur bruges kun, hvis den nye ikke kan hentes) */
  el.classList.remove('hq-on'); /* forklaringen til det røde (.mus) vises kun sammen med den nye figur */
  if (B && B.three && FIG3D.ready()) { try { FIG3D.draw(el, B, time, w || 310, h || 230); return; } catch (e) { console.warn('3D-figur', e); } }
  el.innerHTML = anSvg(B, time, w, h);
}
