/* ===== Udstyr til 3D-figurerne: håndvægt, kettlebell og sandsæk =====
   Bruges både af den nye figur (hq.js) og af den ældre 3D-figur (fig3d.js), som hver har sin egen udgave af three.js; derfor
   får hver funktion biblioteket med som T. Alt er i meter. Formerne bygges én gang pr. bibliotek og deles mellem kopierne.
   Håndvægten er bygget efter Mathias' billeder (tre gummiskiver, sort greb, orange ringe og stjernemøtrikker), og sækken efter
   hans model (hvælvede ender med syninger, fire stropper, kæder). Kettlebellen er plaggys CC0-model (udstyr-data.js). */
const UDSTYR = (() => {
  const lager = new Map(), hent = (T, navn, lav) => { let m = lager.get(T); if (!m) lager.set(T, m = {}); return m[navn] || (m[navn] = lav()); };
  const mat = (T, c, r, m = 0, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o });
  /* flere former til én: [[form, matrix], …] */
  function saml(T, dele) {
    const P = [], N = [], I = []; const v = new T.Vector3(), nm = new T.Matrix3();
    for (const [g, m] of dele) { const b = P.length / 3, p = g.attributes.position, n = g.attributes.normal; nm.getNormalMatrix(m);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); }
      if (g.index) for (let i = 0; i < g.index.count; i++) I.push(b + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(b + i); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }
  const gruppe = (T, dele) => { const g = new T.Group(); for (const [f, m] of dele) { const o = new T.Mesh(f, m); o.castShadow = true; o.receiveShadow = true; g.add(o); } return g; };
  const drej = (T, prof, seg) => new T.LatheGeometry(prof.map(([r, y]) => new T.Vector2(r, y)), seg);

  /* ---------- håndvægt: håndtaget langs y, midten i (0, 0, 0) ---------- */
  function haandvaegt(T) {
    const d = hent(T, 'dumb', () => {
      const id = new T.Matrix4(), fl = (y, op) => { const m = new T.Matrix4().makeTranslation(0, y, 0); if (op < 0) m.multiply(new T.Matrix4().makeRotationX(Math.PI)); return m; };
      /* skive: buet gummikant om en forsænket plade med riller */
      const skive = (R, h) => { const p = [[0.012, -h * 0.3], [R * 0.66, -h * 0.3], [R * 0.72, -h * 0.42]]; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + Math.PI * i / 12; p.push([R - h * 0.5 + Math.cos(a) * h * 0.5, Math.sin(a) * h * 0.5]); } p.push([R * 0.72, h * 0.42], [R * 0.66, h * 0.3], [0.012, h * 0.3]); return drej(T, p, 44); };
      const H = 0.0165, gummi = [], ribber = [], orange = [], staal = [];
      for (const s of [-1, 1]) {
        [0.064, 0.0635, 0.0615].forEach((R, i) => gummi.push([skive(R, H), fl(s * (0.0735 + i * H * 0.97), s)]));
        const y = 0.0735 + 2 * H * 0.97 + H * 0.3; /* yderste skives plade */
        for (let i = -6; i <= 6; i++) { const x = i * 0.0058, L = 2 * Math.sqrt(Math.max(0, 0.039 ** 2 - x * x)); if (L < 0.01) continue; ribber.push([new T.BoxGeometry(0.0019, 0.0016, L), new T.Matrix4().makeTranslation(x, s * y, 0)]); }
        /* stjernemøtrikken: en krave med otte tapper */
        orange.push([new T.CylinderGeometry(0.0105, 0.0125, 0.012, 24), fl(s * (y + 0.008), s)]);
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; orange.push([new T.CylinderGeometry(0.0043, 0.0043, 0.0065, 10), new T.Matrix4().makeTranslation(Math.cos(a) * 0.0135, s * (y + 0.0045), Math.sin(a) * 0.0135)]); }
        orange.push([new T.CylinderGeometry(0.0135, 0.0135, 0.0065, 24), fl(s * (y + 0.0045), s)]);
        const g = [[0, 0]]; for (let i = 0; i < 7; i++) g.push([0.0082, i * 0.0024], [0.0072, i * 0.0024 + 0.0012]); g.push([0.0078, 0.018], [0.006, 0.0198], [0, 0.0198]); staal.push([drej(T, g, 20), fl(s * (y + 0.006), s)]); /* gevindet */
        orange.push([new T.CylinderGeometry(0.0163, 0.0163, 0.0022, 28), fl(s * 0.053, 1)]); /* ringene på grebet */
      }
      return [[saml(T, gummi), mat(T, 0x1b1c1f, 0.42)], [saml(T, ribber), mat(T, 0x55585e, 0.45, 0.4)], [saml(T, orange), mat(T, 0xff8a14, 0.35, 0.15, { emissive: 0x3a1a00 })], [saml(T, staal), mat(T, 0x9aa0a8, 0.3, 0.75)],
        [drej(T, [[0, -0.067], [0.0158, -0.067], [0.0158, 0.067], [0, 0.067]], 28), mat(T, 0x26272b, 0.8)]]; });
    return gruppe(T, d);
  }

  /* ---------- kettlebell: midten af håndtaget i (0, 0, 0), håndtaget langs x, kuglen nedad ---------- */
  function kettlebell(T) {
    const d = hent(T, 'kb', () => {
      const s = atob(KB_B64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
      const [nv, ni] = new Uint32Array(u.buffer, 0, 2), V = new Int16Array(u.buffer, 8, nv * 8), P = [], N = [], U = [];
      for (let i = 0; i < nv; i++) { const a = V.subarray(i * 8, i * 8 + 8); P.push(a[0] / 1e4, a[1] / 1e4 - 0.1, a[2] / 1e4 - 0.005); N.push(a[3] / 120, a[4] / 120, a[5] / 120); U.push(a[6] / 4095, a[7] / 4095); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(Array.from(new Uint16Array(u.buffer, 8 + nv * 16, ni)));
      const m = mat(T, 0x2a2e2f, 0.5, 0.35); new T.TextureLoader().load(KB_NRM, t => { m.normalMap = t; m.normalScale.set(1.4, 1.4); m.needsUpdate = true; });
      return [[g, m]]; });
    return gruppe(T, d);
  }

  /* ---------- sandsæk: y0–y1 er den lige del, r radius, top er loftet; gruppens nulpunkt er i loftet, så sækken kan svinge ---------- */
  function sandsaek(T, { y0, y1, r, top }) {
    const d = hent(T, ['bag', y0, y1, r, top].join(), () => {
      const cap = r * 0.42, prof = [], n = 14; /* hvælvede ender, en syning om hver kant og let buet krop */
      for (let i = 0; i <= n; i++) { const a = Math.PI / 2 * i / n; prof.push([Math.sin(a) * r * 0.985, y0 - cap * Math.cos(a)]); }
      const soem = (y) => [[r * 0.985, y], [r + 0.0045, y + 0.004], [r + 0.0045, y + 0.012], [r * 0.99, y + 0.016]];
      prof.push(...soem(y0 + 0.002)); for (let i = 1; i < 14; i++) { const u = i / 14; prof.push([r * (0.99 + 0.012 * Math.sin(Math.PI * u) + 0.0018 * Math.sin(u * 40)), y0 + 0.018 + (y1 - y0 - 0.038) * u]); } prof.push(...soem(y1 - 0.018));
      for (let i = n; i >= 0; i--) { const a = Math.PI / 2 * i / n; prof.push([Math.sin(a) * r * 0.985, y1 + cap * Math.cos(a)]); }
      /* læderets korn: et lille støjbillede som relief */
      let bump = null; try { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 128, 128); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 900; i++) { const px = rnd() * 128, py = rnd() * 128, q = 1.5 + rnd() * 3.5; x.strokeStyle = rnd() < 0.5 ? 'rgba(40,40,40,.35)' : 'rgba(210,210,210,.3)'; x.beginPath(); x.ellipse(px, py, q, q * 0.7, rnd() * 3, 0, 5); x.stroke(); }
        bump = new T.CanvasTexture(c); bump.wrapS = bump.wrapT = T.RepeatWrapping; bump.repeat.set(9, 14); } catch (e) { bump = null; }
      const krop = drej(T, prof, 64), strop = [], sting = [], kaede = [], ring = y1 + cap + r * 1.25, V = (a, q, y) => new T.Vector3(Math.cos(a) * q, y, Math.sin(a) * q);
      /* fire stropper: syet på siden, op over kanten og ind til hver sin ring */
      const baand = (pts, a, w, th) => { const P = [], I = [], sd = new T.Vector3(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(w / 2);
        pts.forEach((p, i) => { const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize(), nn = new T.Vector3().crossVectors(t, sd).normalize().multiplyScalar(-th / 2); if (nn.dot(V(a, 1, 0)) < 0) nn.negate();
          for (const [s1, s2] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const q = p.clone().addScaledVector(sd, s1).addScaledVector(nn, s2); P.push(q.x, q.y, q.z); } });
        for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 4; k++) { const A = i * 4 + k, B = i * 4 + (k + 1) % 4; I.push(A, A + 4, B, B, A + 4, B + 4); }
        const e = (pts.length - 1) * 4; I.push(0, 1, 2, 0, 2, 3, e, e + 2, e + 1, e, e + 3, e + 2);
        let vol = 0; const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), O = pts[0]; for (let i = 0; i < I.length; i += 3) { A.fromArray(P, I[i] * 3).sub(O); B.fromArray(P, I[i + 1] * 3).sub(O); C.fromArray(P, I[i + 2] * 3).sub(O); vol += A.dot(B.cross(C)); }
        if (vol < 0) I.reverse(); /* fladerne skal vende udad */
        let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals(); return g; };
      const id = new T.Matrix4(), led = new T.TorusGeometry(0.0105, 0.0028, 7, 16), lang = new T.Matrix4().makeScale(0.8, 1.35, 1);
      const kaedeLed = (a, b) => { const L = a.distanceTo(b), k = Math.max(1, Math.round(L / 0.0215)), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize());
        for (let i = 0; i < k; i++) { const m = new T.Matrix4().compose(a.clone().lerp(b, (i + 0.5) / k), q.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), i % 2 ? Math.PI / 2 : 0)), new T.Vector3(1, 1, 1)); kaede.push([led, m.multiply(lang)]); } };
      const samling = new T.Vector3(0, Math.min(ring + 0.2, top - 0.08), 0);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, R = r + 0.0065, e = V(a, r * 0.42, ring);
        strop.push([baand([V(a, R, y1 - 0.14), V(a, R, y1 - 0.02), V(a, R - 0.002, y1 + 0.008), V(a, R - 0.012, y1 + 0.03), e], a, 0.05, 0.006), id]);
        strop.push([baand([V(a, R + 0.004, y1 - 0.14), V(a, R + 0.004, y1 - 0.075)], a, 0.056, 0.006), id]); /* forstærkningen forneden */
        for (const y of [y1 - 0.135, y1 - 0.08]) sting.push([baand([V(a, R + 0.0078, y - 0.001), V(a, R + 0.0078, y + 0.001)], a, 0.046, 0.001), id]);
        const rg = new T.TorusGeometry(0.02, 0.0036, 8, 24); kaede.push([rg, new T.Matrix4().makeTranslation(e.x, e.y + 0.012, e.z).multiply(new T.Matrix4().makeRotationY(-a + Math.PI / 2))]);
        kaedeLed(e.clone().setY(e.y + 0.028), samling); }
      kaede.push([new T.TorusGeometry(0.018, 0.0042, 8, 24), new T.Matrix4().makeTranslation(0, samling.y + 0.01, 0)]); kaedeLed(samling.clone().setY(samling.y + 0.026), new T.Vector3(0, top, 0));
      return [[krop, mat(T, 0x2d3036, 0.5, 0, bump ? { bumpMap: bump, bumpScale: 0.0012 } : {})], [saml(T, strop), mat(T, 0x5f656f, 0.8)], [saml(T, sting), mat(T, 0x37e6ff, 0.6)], [saml(T, kaede), mat(T, 0xaab0b8, 0.32, 0.6)]]; });
    const g = gruppe(T, d); g.children.forEach(o => { o.position.y = -top; }); return g;
  }
  return { haandvaegt, kettlebell, sandsaek };
})();
