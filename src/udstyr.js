/* ===== Udstyr til 3D-figurerne: håndvægt, kettlebell, sandsæk og boksehandsker =====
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
  /* ---------- boksehandske ----------
     Bygget efter formen på Mathias' handsker: håndryggen er lang og jævn, hovedpartiet krummer ind over fingrene og ender foran håndfladen,
     tommelfingeren ligger langs siden, og manchetten er smal ved håndleddet med en bred rem om.
     Ramme: håndleddet i (0, 0, 0), z langs fingrene, y op ad håndryggen, x mod tommelfingeren. Formen er et afstandsfelt (hf), som laves om til flader
     én gang (hfNet) og spejles til den anden hånd. Spidsen når z = 0,156 (hq.js måler træf i 0,155). */
  const HRYG = [[-0.03, -0.006, 0.036, 0.047], [0.02, -0.004, 0.04, 0.058], [0.065, -0.004, 0.041, 0.064], [0.1, -0.017, 0.041, 0.065], [0.116, -0.044, 0.04, 0.064], [0.104, -0.07, 0.036, 0.06], [0.078, -0.081, 0.03, 0.054]]; /* z, y, tykkelse, halv bredde */
  const HTOM = [[0.036, -0.02, -0.004, 0.026], [0.064, -0.027, 0.026, 0.0255], [0.079, -0.036, 0.058, 0.0225], [0.074, -0.046, 0.088, 0.019]]; /* x, y, z, tykkelse */
  const blid = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
  const kurve = (K, n) => { const ud = []; for (let i = 0; i < K.length - 1; i++) for (let j = 0; j < n; j++) { const t = j / n, a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)];
      ud.push(b.map((_, m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t))); } ud.push(K[K.length - 1]); return ud; };
  const HR = kurve(HRYG, 7), HT = kurve(HTOM, 5), HP = 2.7; /* HP: hvor firkantet tværsnittet er (2 = ellipse) */
  function hf(x, y, z) {
    let bc = 1e9, br = 1, bw = 1; for (let i = 0; i < HR.length - 1; i++) { const a = HR[i], b = HR[i + 1], dz = b[0] - a[0], dy = b[1] - a[1], t = Math.min(1, Math.max(0, ((z - a[0]) * dz + (y - a[1]) * dy) / (dz * dz + dy * dy)));
      const ez = z - a[0] - dz * t, ey = y - a[1] - dy * t, r = a[2] + (b[2] - a[2]) * t, w = a[3] + (b[3] - a[3]) * t, c = (ez * ez + ey * ey) / (r * r); if (c < bc) { bc = c; br = r; bw = w; } }
    let krop = (Math.pow(Math.pow(bc, HP / 2) + Math.pow(Math.abs(x) / bw, HP), 1 / HP) - 1) * br;
    const px = x / 0.05, py = (y + 0.034) / 0.034, pz = (z - 0.045) / 0.06, pl = Math.sqrt(px * px + py * py + pz * pz); krop = blid(krop, (pl - 1) * 0.034, 0.012); /* polstringen i håndfladen */
    let tom = 9; for (let i = 0; i < HT.length - 1; i++) { const a = HT[i], b = HT[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)));
      tom = Math.min(tom, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - a[3] - (b[3] - a[3]) * t); }
    const kg = Math.min(1, Math.max(0, (0.05 - z) / 0.05)), hand = blid(krop, tom, 0.011 + 0.024 * kg); /* tommelfingeren er syet fast ved roden og fri foran */
    const u = Math.min(1, Math.max(0, (-0.022 - z) / 0.07)), rm = 0.0445 + 0.0145 * u, man = -blid(rm - Math.hypot(x, (y + 0.007) / 0.9), 0.0395 - Math.abs(z + 0.0545), 0.01);
    return blid(hand, man, 0.014); }
  /* regnes i trin (yield), så siden ikke går i stå imens; hfNet() tager alle trin på én gang */
  let hnet = null; function hfNet() { const g = handskeTrin(); let r; do r = g.next(); while (!r.done); return r.value; }
  function* handskeTrin() { if (hnet) return hnet;
    const h = 0.0045, o = [-0.078, -0.13, -0.12], n = [42, 41, 64], F = new Float32Array(n[0] * n[1] * n[2]), ix = (i, j, k) => i + n[0] * (j + n[1] * k), nr = new Int32Array(F.length).fill(-1), P = [], N = [], I = [];
    /* i klodser på 5 × 5 × 5: ligger hele klodsen langt fra overfladen, bruges midtens værdi */
    for (let k = 0; k < n[2]; k += 5) for (let j = 0; j < n[1]; j += 5) for (let i = 0; i < n[0]; i += 5) { if (!i) yield; const m = hf(o[0] + (i + 2) * h, o[1] + (j + 2) * h, o[2] + (k + 2) * h), fjern = Math.abs(m) > 0.024;
      for (let c = k; c < Math.min(n[2], k + 5); c++) for (let b = j; b < Math.min(n[1], j + 5); b++) for (let a = i; a < Math.min(n[0], i + 5); a++) F[ix(a, b, c)] = fjern ? m : hf(o[0] + a * h, o[1] + b * h, o[2] + c * h); }
    const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], grad = (x, y, z, e) => { const g = [hf(x + e, y, z) - hf(x - e, y, z), hf(x, y + e, z) - hf(x, y - e, z), hf(x, y, z + e) - hf(x, y, z - e)], l = Math.hypot(...g) || 1; return g.map(q => q / l); };
    for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) { if (!i) yield; const f = [], q = [0, 0, 0]; let m = 0; for (let c = 0; c < 8; c++) f.push(F[ix(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]);
      for (const [a, b] of E) if (f[a] < 0 !== f[b] < 0) { const t = f[a] / (f[a] - f[b]); m++; q[0] += (a & 1) + ((b & 1) - (a & 1)) * t; q[1] += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; q[2] += (a >> 2) + ((b >> 2) - (a >> 2)) * t; }
      if (!m) continue; let p = [o[0] + (i + q[0] / m) * h, o[1] + (j + q[1] / m) * h, o[2] + (k + q[2] / m) * h]; for (let r = 0; r < 2; r++) { const g = grad(...p, 0.0008), d = Math.max(-0.002, Math.min(0.002, hf(...p))); p = p.map((v, a) => v - g[a] * d); }
      nr[ix(i, j, k)] = P.length / 3; P.push(...p); N.push(...grad(...p, 0.004)); }
    const D = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) for (let a = 0; a < 3; a++) { const A = F[ix(i, j, k)] < 0, B = F[ix(i + D[a][0], j + D[a][1], k + D[a][2])] < 0; if (A === B) continue;
      const u = D[(a + 1) % 3], v = D[(a + 2) % 3], c = (s, t) => nr[ix(i - s * u[0] - t * v[0], j - s * u[1] - t * v[1], k - s * u[2] - t * v[2])], q = [c(0, 0), c(1, 0), c(1, 1), c(0, 1)]; if (B) q.reverse(); I.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
    return (hnet = { P, N, I }); }
  /* side: 1 = tommelfingeren mod +x, -1 = mod -x */
  function handske(T, side) {
    const M = hent(T, 'handskeM', () => { const Ph = T.MeshPhysicalMaterial || T.MeshStandardMaterial, l = (c, r, o) => new Ph({ color: c, roughness: r, metalness: 0, ...o });
      return { laeder: l(0xc4121b, 0.42, { clearcoat: 0.6, clearcoatRoughness: 0.32 }), rem: l(0xa80d16, 0.55, { clearcoat: 0.3, clearcoatRoughness: 0.45, side: T.DoubleSide }), sting: mat(T, 0xf0dcd4, 0.8), for_: mat(T, 0x1b1113, 0.95), kant: l(0x8f0a12, 0.6, {}) }; });
    const d = hent(T, 'handske' + side, () => { const id = new T.Matrix4(), q = hfNet(), krop = new T.BufferGeometry(), sp = (a) => a.map((v, i) => i % 3 ? v : v * side);
      krop.setAttribute('position', new T.Float32BufferAttribute(sp(q.P), 3)); krop.setAttribute('normal', new T.Float32BufferAttribute(sp(q.N), 3)); krop.setIndex(side > 0 ? q.I : q.I.map((v, i) => q.I[i % 3 ? i + (i % 3 === 1 ? 1 : -1) : i]));
      /* punkt på overfladen: gå fra midten af manchetten ud i retningen (cos a, sin a), til feltet er 0 */
      const ud = (a, z, y0, ekstra) => { const cx = Math.cos(a), sy = Math.sin(a); let r = 0.01, r1 = 0.075; for (let i = 0; i < 18; i++) { const m = (r + r1) / 2; if (hf(cx * m, y0 + sy * m, z) < 0) r = m; else r1 = m; } return new T.Vector3(side * cx * (r + ekstra), y0 + sy * (r + ekstra), z); };
      /* bånd om manchetten fra vinkel a0 til a1, z0..z1, løftet fra læderet */
      const om = (a0, a1, z0, z1, l0, l1, n) => { const P = [], I = [], tv = [[z0, 0], [z0 + 0.0015, 1], [(z0 + z1) / 2, 1.25], [z1 - 0.0015, 1], [z1, 0]], m = tv.length; for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + (a1 - a0) * t, e = l0 + (l1 - l0) * t; for (const [z, k] of tv) { const p = ud(a, z, -0.007, k ? e * k : -0.001); P.push(p.x, p.y, p.z); } }
        for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + 1, c = a + m, e = c + 1; side > 0 ? I.push(a, c, b, b, c, e) : I.push(a, b, c, b, e, c); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
      const roer = (pk, r, luk) => new T.TubeGeometry(new T.CatmullRomCurve3(pk, luk), pk.length * 2, r, 6, luk), ring = (z, e, r) => { const pk = []; for (let i = 0; i < 40; i++) pk.push(ud(i * Math.PI / 20, z, -0.007, e)); return roer(pk, r, true); };
      const rem = saml(T, [[om(-2.5, 3.9, -0.078, -0.036, 0.002, 0.0045, 72), id]]);
      const sting = []; for (const z of [-0.0745, -0.0395]) for (let i = 0; i < 46; i++) { const a = -2.3 + i * 0.132, p = ud(a, z, -0.007, 0.0046), p2 = ud(a + 0.075, z, -0.007, 0.0046); sting.push([roer([p, p.clone().lerp(p2, 0.5).multiplyScalar(1), p2], 0.0006, false), id]); }
      /* syningen, hvor håndryggens stykke møder siden: følger ryggen fra håndleddet og ned foran */
      const soem = []; for (const s of [1, -1]) { const pk = []; for (let i = 6; i < HR.length - 5; i += 2) { const [z, y, r, w] = HR[i], a = HR[i - 1], b = HR[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nz = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, k = 0.62; let p = [s * w * Math.pow(1 - Math.pow(k, HP), 1 / HP), y + ny * r * k, z + nz * r * k]; pk.push(new T.Vector3(side * p[0], p[1], p[2])); } soem.push([roer(pk, 0.0011, false), id]); }
      return [[krop, M.laeder], [rem, M.rem], [saml(T, sting), M.sting], [saml(T, [...soem, [ring(-0.0915, 0.0005, 0.0038), id]]), M.kant], [new T.CircleGeometry(0.0535, 32).applyMatrix4(new T.Matrix4().makeTranslation(0, -0.007, -0.0936).multiply(new T.Matrix4().makeScale(1, 0.9, 1)).multiply(new T.Matrix4().makeRotationY(Math.PI))), M.for_]]; });
    return gruppe(T, d);
  }
  /* ---------- plethandske: pladen i planet xy med forsiden mod +z, midten i (0, 0, 0) ---------- */
  function plet(T) {
    const d = hent(T, 'plet', () => { const pr = [[0, 0.036], [0.05, 0.035], [0.085, 0.03], [0.103, 0.018], [0.107, 0], [0.1, -0.014], [0, -0.016]].reverse(), rx = new T.Matrix4().makeRotationX(Math.PI / 2), sk = new T.Matrix4().makeScale(0.94, 1.16, 1);
      const ring = (r, z, t) => [new T.TorusGeometry(r, t, 8, 48), sk.clone().multiply(new T.Matrix4().makeTranslation(0, 0, z))];
      return [[saml(T, [[drej(T, pr, 44), sk.clone().multiply(rx)]]), mat(T, 0x1c1e22, 0.5)], [saml(T, [ring(0.05, 0.034, 0.003), ring(0.106, 0.002, 0.004)]), mat(T, 0xc8ff00, 0.45)], [saml(T, [[new T.SphereGeometry(0.02, 20, 14), new T.Matrix4().makeTranslation(0, 0, 0.022)]]), mat(T, 0xc4121b, 0.5)]]; });
    return gruppe(T, d);
  }
  /* ---------- kegle: foden på gulvet ---------- */
  function kegle(T) {
    const d = hent(T, 'kegle', () => { const kr = (y) => 0.082 - 0.066 * (y - 0.014) / 0.226, bånd = (a, b) => [[kr(a) + 0.0012, a], [kr(b) + 0.0012, b]];
      return [[saml(T, [[drej(T, [[0, 0], [0.115, 0], [0.118, 0.006], [0.112, 0.014], [0.082, 0.014], [0.016, 0.24], [0.01, 0.246], [0, 0.246]], 40), new T.Matrix4()]]), mat(T, 0xff7a14, 0.55)], [drej(T, bånd(0.09, 0.14), 40), mat(T, 0xf2f2f2, 0.5)]]; });
    return gruppe(T, d);
  }
  return { haandvaegt, kettlebell, sandsaek, handske, handskeTrin, plet, kegle };
})();
