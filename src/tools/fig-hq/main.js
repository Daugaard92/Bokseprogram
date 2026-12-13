import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const V = (o) => new THREE.Vector3(o.x, o.y, o.z);

const W = innerWidth, H = innerHeight;
THREE.ColorManagement.legacyMode = false;
const renderer = new THREE.WebGLRenderer({ antialias: true, canvas: document.getElementById('c') });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(W, H, false);
renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 50);
cam.position.set(-2.6, 1.15, 2.2);
const ctl = new OrbitControls(cam, renderer.domElement); ctl.target.set(0, 0.28, -0.1); ctl.enableDamping = true; ctl.minDistance = 1.5; ctl.maxDistance = 6; ctl.maxPolarAngle = 1.52; ctl.update();

scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x0d0d0d, 0.5));
const key = new THREE.DirectionalLight(0xffffff, 2.3); key.position.set(-1.6, 3.2, 2.2); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.5, far: 8 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
scene.add(key);
const rim = new THREE.DirectionalLight(0x37e6ff, 1.0); rim.position.set(2.0, 2.6, -2.5); scene.add(rim);
const rim2 = new THREE.DirectionalLight(0xc8ff00, 0.7); rim2.position.set(-2.5, 2.2, -2.0); scene.add(rim2);

/* gulv og træningsmåtte */
const floor = new THREE.Mesh(new THREE.CircleGeometry(4, 64), new THREE.MeshStandardMaterial({ color: 0x060607, roughness: 1 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const matShape = new THREE.Shape(); { const w = 0.62, l = 2.0, r = 0.05; matShape.moveTo(-w / 2 + r, -l / 2); matShape.lineTo(w / 2 - r, -l / 2); matShape.quadraticCurveTo(w / 2, -l / 2, w / 2, -l / 2 + r); matShape.lineTo(w / 2, l / 2 - r); matShape.quadraticCurveTo(w / 2, l / 2, w / 2 - r, l / 2); matShape.lineTo(-w / 2 + r, l / 2); matShape.quadraticCurveTo(-w / 2, l / 2, -w / 2, l / 2 - r); matShape.lineTo(-w / 2, -l / 2 + r); matShape.quadraticCurveTo(-w / 2, -l / 2, -w / 2 + r, -l / 2); }
const mat = new THREE.Mesh(new THREE.ExtrudeGeometry(matShape, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.003, bevelSegments: 2 }), new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.9 }));
mat.rotation.x = -Math.PI / 2; mat.position.set(0, 0, -0.36); mat.receiveShadow = true; scene.add(mat);
const MAT_H = 0.01;

/* baggrund: mørk med en svag grøn og cyan glød */
{ const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512; const g = cv.getContext('2d');
  g.fillStyle = '#0d0d0d'; g.fillRect(0, 0, 512, 512);
  let r = g.createRadialGradient(170, 300, 10, 170, 300, 330); r.addColorStop(0, 'rgba(200,255,0,.10)'); r.addColorStop(1, 'rgba(200,255,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 512, 512);
  r = g.createRadialGradient(380, 180, 10, 380, 180, 300); r.addColorStop(0, 'rgba(55,230,255,.10)'); r.addColorStop(1, 'rgba(55,230,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; scene.background = t; }
scene.fog = new THREE.Fog(0x0d0d0d, 4, 9);

const LOOKS = {
  bp: { surf: { color: 0x2a2d33, roughness: 0.42, metalness: 0.15 }, joint: { color: 0xc8ff00, roughness: 0.35, metalness: 0.0, emissive: 0x2a3500 } },
  hvid: { surf: { color: 0xe9e6e1, roughness: 0.55, metalness: 0.0 }, joint: { color: 0x3a3d44, roughness: 0.5, metalness: 0.1 } },
};

const bin = atob(window.XBOT_B64), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
const gltf = await new Promise((ok, bad) => new GLTFLoader().parse(buf.buffer, '', ok, bad));
const man = gltf.scene; scene.add(man);
const meshes = []; man.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; meshes.push(o); } });
const surf = meshes.find(m => /Surface/.test(m.name)), joints = meshes.find(m => /Joints/.test(m.name));
function look(k) { const L = LOOKS[k]; surf.material = new THREE.MeshStandardMaterial(L.surf); joints.material = new THREE.MeshStandardMaterial(L.joint); document.querySelectorAll('[data-look]').forEach(b => b.classList.toggle('on', b.dataset.look === k)); }
look('bp');
document.querySelectorAll('[data-look]').forEach(b => b.onclick = () => look(b.dataset.look));

const bone = (n) => { let f = null; man.traverse(o => { if (o.isBone && o.name === 'mixamorig' + n) f = o; }); return f; };
const NAMES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'HeadTop_End', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'LeftHandMiddle1', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'RightHandMiddle1',
  'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'LeftToe_End', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase', 'RightToe_End'];
const Bn = {}; NAMES.forEach(n => Bn[n] = bone(n));
man.updateMatrixWorld(true);
/* hvilestilling: hvert leds placering og retning i rummet */
const bindPos = {}, bindQ = {}, BIND_LOCAL = {}; NAMES.forEach(n => { bindPos[n] = Bn[n].getWorldPosition(new THREE.Vector3()); bindQ[n] = Bn[n].getWorldQuaternion(new THREE.Quaternion()); BIND_LOCAL[n] = Bn[n].quaternion.clone(); });
const dist = (a, b) => bindPos[a].distanceTo(bindPos[b]);
window.DIMS = { hipY: bindPos.Hips.y, leg: dist('LeftUpLeg', 'LeftLeg') + dist('LeftLeg', 'LeftFoot'), arm: dist('LeftArm', 'LeftForeArm') + dist('LeftForeArm', 'LeftHand'), foot: dist('LeftFoot', 'LeftToe_End'), hipToArmY: bindPos.LeftArm.y - bindPos.Hips.y, hipToArmZ: bindPos.LeftArm.z - bindPos.Hips.z, hipToLegY: bindPos.Hips.y - bindPos.LeftUpLeg.y, armX: bindPos.LeftArm.x, legX: bindPos.LeftUpLeg.x, ankY: bindPos.LeftFoot.y, head: dist('Neck','HeadTop_End'), ball: dist('LeftFoot','LeftToeBase') };
const hipH = bindPos.Hips.y;
const D = window.DIMS, WR = 0.035;
/* modellens mål i forhold til vores skelet: højden (hoved-top) bestemmer skalaen */
const SC = (bindPos.HeadTop_End.y) / 1.64, ARMR = D.arm / (0.57 * SC), LEGR = (D.leg + D.hipToLegY) / (0.87 * SC);
/* øvelser: ANIM3D + armbøjningen fra prøven */
const PU = (() => { const ANK = 0.15, HX = 0.25, FX = 0.085, SPAN = D.leg + D.hipToLegY + D.hipToArmY, BK = -D.hipToArmZ, S0 = hipH / 0.86;
  const shY = (th) => ANK + Math.sin(th) * SPAN + Math.cos(th) * BK, ext = (th) => Math.cos(th) * SPAN - Math.sin(th) * BK;
  const solveTh = (y) => { let lo = 0, hi = 1.2; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; (shY(m) < y ? lo = m : hi = m); } return lo; };
  const thTop = solveTh(WR + Math.sqrt((D.arm * 0.985) ** 2 - (HX - D.armX) ** 2)), ankZ = -ext(thTop);
  const kp = (th, head) => { const hz = ankZ + Math.cos(th) * (D.leg + D.hipToLegY), hy = ANK + Math.sin(th) * (D.leg + D.hipToLegY), k = 1 / S0;
    return { p: [0, hy * k, hz * k], lean: 90 - th * 180 / Math.PI, head, fr: [FX * k, ANK * k, ankZ * k], fl: [-FX * k, ANK * k, ankZ * k], hr: [HX * k, 0, 0], hl: [-HX * k, 0, 0] }; };
  const TOP = kp(thTop, 6), BOT = kp(solveTh(0.30), -4); return { cam: 's', raw: true, S0, s: [[TOP, 0.35], [TOP, 1.1], [BOT, 0.12], [BOT, 0.75]], c: 'Armbøjning (håndlavet prøve)' }; })();
let B = null, CUR = null;
function show(name) { CUR = name; const sp = name === '★ armbøjning (prøve)' ? PU : ANIM3D[name]; B = AN3.build(sp); B.raw = !!sp.raw; B.S0 = sp.S0; for (const k in st) delete st[k]; t0 = performance.now();
  document.getElementById('cap').textContent = sp.c || ''; document.getElementById('h').textContent = name.replace(/^★ /, '').replace(/^./, c => c.toUpperCase()); }
window.SHOW = show; window.TOT = () => B.tot; 

/* drejning, der fører (retning a, sekundær s) over i (retning b, sekundær t) */
function frameQ(d, s) { const x = d.clone().normalize(); const y = s.clone().sub(x.clone().multiplyScalar(s.dot(x))).normalize(); const z = new THREE.Vector3().crossVectors(x, y); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); }
function aimQ(d0, s0, d1, s1) { return frameQ(d1, s1).multiply(frameQ(d0, s0).invert()); }
const worldQ = {};
function setWorld(n, q) { worldQ[n] = q; const b = Bn[n], pq = b.parent.getWorldQuaternion(new THREE.Quaternion()); b.quaternion.copy(pq.invert().multiply(q)); b.updateMatrixWorld(true); }
function aim(n, child, d1, s1, s0) { const d0 = bindPos[child].clone().sub(bindPos[n]); setWorld(n, aimQ(d0, s0, d1, s1).multiply(bindQ[n].clone())); }
const Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);
/* knæets/albuens udadpegende side: væk fra linjen mellem start og slut */
function bendOut(a, m, e, fb) { const l = e.clone().sub(a).normalize(); const am = m.clone().sub(a); const o = am.sub(l.multiplyScalar(am.dot(l))); return o.length() > 0.015 ? o.normalize() : fb.clone(); }

/* to-leds IK på modellens egne længder, så hænder og fødder rammer præcis */
function twoBone(up, mid, end, target, pole) {
  const a = Bn[up].getWorldPosition(new THREE.Vector3()), b = Bn[mid].getWorldPosition(new THREE.Vector3()), c = Bn[end].getWorldPosition(new THREE.Vector3());
  const l1 = a.distanceTo(b), l2 = b.distanceTo(c); let d = target.clone().sub(a); const D = Math.min(Math.max(d.length(), Math.abs(l1 - l2) + 1e-3), l1 + l2 - 1e-4); d.normalize();
  const ca = (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
  const p = pole.clone().sub(d.clone().multiplyScalar(pole.dot(d))).normalize();
  return { mid: a.clone().add(d.clone().multiplyScalar(ca * l1)).add(p.multiplyScalar(sa * l1)), end: a.clone().add(d.multiplyScalar(D)) };
}

let t0 = performance.now(), paused = false, tp = 0, DROP = 0, DROP0 = 0;
const st = {};
const liftHips = (dy) => { const w = Bn.Hips.getWorldPosition(new THREE.Vector3()); w.y += dy; Bn.Hips.position.copy(Bn.Hips.parent.worldToLocal(w)); Bn.Hips.updateMatrixWorld(true); };
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerpV = (a, b, t) => a.clone().lerp(b, t);
function poseAt(t) {
  const J0 = AN3.solve(AN3.at(B.seq, t, B.lift), st, t, B.scene); const J = {}, sc = B.raw ? B.S0 : SC;
  for (const k in J0) { const v = J0[k]; if (v && typeof v.x === 'number') J[k] = ['fwd', 'up', 'hfwd', 'right'].includes(k) ? V(v) : V(v).multiplyScalar(sc); }
  const UP = (y) => new THREE.Vector3(0, y, 0);
  /* kontakt med gulvet (0..1) for hver hånd og fod: tæt på gulvet = 1 */
  const cH = (s) => B.raw ? 1 : clamp01((0.07 * sc - J['hand' + s].y) / (0.04 * sc)), cF = (s) => B.raw ? 1 : clamp01((0.07 * sc - J['ank' + s].y) / (0.04 * sc));
  /* hoften løftes med anklens højde, når man står på fødderne; ligger man ned, løftes den ikke */
  const low = B.raw ? 1 : clamp01((J.pelvis.y / sc - 0.18) / 0.25);
  const pOff = 0;
  const pel = J.pelvis.clone().add(UP(MAT_H + pOff - DROP0)); DROP = 0;
  const side = { Left: 'R', Right: 'L' };
  Bn.Hips.position.copy(Bn.Hips.parent.worldToLocal(pel.clone())); Bn.Hips.parent.updateMatrixWorld(true);
  const spineD = J.neck.clone().sub(J.pelvis), hipAcross = J.hipR.clone().sub(J.hipL), shAcross = J.shR.clone().sub(J.shL);
  const Rh = aimQ(Y, X, spineD, hipAcross), Rs = aimQ(Y, X, spineD, shAcross);
  setWorld('Hips', Rh.clone().multiply(bindQ.Hips.clone()));
  [['Spine', 0.33], ['Spine1', 0.66], ['Spine2', 1]].forEach(([n, k]) => setWorld(n, Rh.clone().slerp(Rs, k).multiply(bindQ[n].clone())));
  /* benene: samme retning og samme bøjning (afstand i forhold til benlængden) som i vores figur, efter modellens benlængde */
  const XL = D.leg, OL = 0.87 * sc, FT = {};
  const footT = (s, S) => { const hip = Bn[S + 'UpLeg'].getWorldPosition(new THREE.Vector3()), d = J['ank' + s].clone().sub(J['hip' + s]), r = Math.min(1, d.length() / OL);
    return hip.add(d.normalize().multiplyScalar(r * XL)); };
  if (!B.raw) { let sw = 0, sv = 0; for (const [S, s] of [['Left', 'R'], ['Right', 'L']]) { const c = cF(s), a = footT(s, S); FT[S] = a; const want = J['ank' + s].y + MAT_H + D.ankY; sw += c; sv += c * (want - a.y); }
    if (sw > 0.01) { const dy = sv / sw * Math.min(1, sw); liftHips(dy); } }
  const nk = J.head.clone().sub(J.neck);
  aim('Neck', 'Head', nk, J.hfwd, Z); aim('Head', 'HeadTop_End', nk, J.hfwd, Z);
  for (const S of ['Left', 'Right']) {
    const s = side[S], sg = S === 'Left' ? 1 : -1;
    /* arm: i gulvet præcis hvor vores hånd er, ellers i samme retning og afstand fra skulderen (efter modellens armlængde) */
    const sh = Bn[S + 'Arm'].getWorldPosition(new THREE.Vector3()), osh = J['sh' + s];
    const ch = cH(s), rel = sh.clone().add(J['hand' + s].clone().sub(osh).multiplyScalar(ARMR));
    /* hånden i gulvet flyttes vandret med skulderens forskel (modellens krop er kortere end vores), så armen står som i vores figur */
    const dsh = sh.clone().sub(osh); dsh.y = 0; if (B.raw) dsh.set(0, 0, 0);
    let hand = lerpV(rel, J['hand' + s].clone().add(dsh).add(UP(MAT_H + WR)), ch);
    /* kan armen ikke nå gulvet, sænkes hoften (gemmes til næste led) */
    /* kan armen ikke nå, flyttes hånden vandret ind mod skulderen, så den stadig står i gulvet */
    if (ch > 0.3) { const R = D.arm * 0.99, dy = sh.y - hand.y; const hv = new THREE.Vector3(hand.x - sh.x, 0, hand.z - sh.z), hl = hv.length(), maxH = Math.sqrt(Math.max(0, R * R - dy * dy));
      if (hl > maxH) { const k = maxH / hl; hand.x = sh.x + hv.x * k; hand.z = sh.z + hv.z * k; } }
    const out = bendOut(osh, J['elb' + s], J['hand' + s], J.fwd.clone().negate());
    const ik = twoBone(S + 'Arm', S + 'ForeArm', S + 'Hand', hand, out);
    const out2 = bendOut(sh, ik.mid, ik.end, out);
    aim(S + 'Arm', S + 'ForeArm', ik.mid.clone().sub(sh), out2.clone().negate(), Z);
    aim(S + 'ForeArm', S + 'Hand', ik.end.clone().sub(ik.mid), out2.clone().negate(), Z);
    const fa = ik.end.clone().sub(ik.mid).normalize(), hd0 = J['fing' + s].clone().sub(J['hand' + s]).normalize();
    if (ch > 0.5) { const hd = new THREE.Vector3(hd0.x, 0, hd0.z); if (hd.length() < 0.2) hd.copy(J.fwd).setY(0); hd.normalize(); hd.applyAxisAngle(Y, 0.2 * sg * Math.sign(hd.z || 1)); aim(S + 'Hand', S + 'HandMiddle1', hd, new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, -1, 0)); }
    else aim(S + 'Hand', S + 'HandMiddle1', fa.clone().lerp(hd0, 0.3), out2.clone().negate(), Z);
    /* ben */
    const hip = Bn[S + 'UpLeg'].getWorldPosition(new THREE.Vector3()), ohip = J['hip' + s];
    const cf = cF(s), oank = J['ank' + s];
    const ank = B.raw ? oank.clone().add(UP(MAT_H)) : footT(s, S);
    const kn = bendOut(ohip, J['knee' + s], oank, J.fwd);
    const lk = twoBone(S + 'UpLeg', S + 'Leg', S + 'Foot', ank, kn);
    if (S === 'Left') 
    const kn2 = bendOut(hip, lk.mid, lk.end, kn);
    aim(S + 'UpLeg', S + 'Leg', lk.mid.clone().sub(hip), kn2, Z);
    aim(S + 'Leg', S + 'Foot', lk.end.clone().sub(lk.mid), kn2, Z);
    /* foden: vores fods retning; går tåen under måtten, vippes den op */
    const shin = lk.end.clone().sub(lk.mid).normalize(); let fd = J['toe' + s].clone().sub(oank).normalize();
    fd.sub(shin.clone().multiplyScalar(fd.dot(shin) * 0.5)).normalize();
    const rd = shin.y < 0 ? shin.clone().negate() : shin;
    for (let i = 0; i < 40 && lk.end.y + fd.y * D.ball < MAT_H + 0.03; i++) fd = fd.clone().multiplyScalar(Math.cos(0.04)).add(rd.clone().multiplyScalar(Math.sin(0.04))).normalize();
    aim(S + 'Foot', S + 'ToeBase', fd, lk.mid.clone().sub(lk.end), Y);
    const ball = Bn[S + 'ToeBase'].getWorldPosition(new THREE.Vector3());
    if (ball.y < MAT_H + 0.05 && fd.y < -0.5) { const td = J.neck.clone().sub(J.pelvis); td.y = 0; if (td.length() < 0.1) td.copy(fd).setY(0); td.normalize(); td.y = -Math.max(0, ball.y - MAT_H - 0.012) / 0.06; aim(S + 'ToeBase', S + 'Toe_End', td, Y, Y); }
    else { Bn[S + 'ToeBase'].quaternion.copy(BIND_LOCAL[S + 'ToeBase']); Bn[S + 'ToeBase'].updateMatrixWorld(true); }
  }
  DROP0 = DROP0 * 0.6 + DROP * 0.4 + (DROP > DROP0 ? (DROP - DROP0) * 0.5 : 0);
  /* intet under måtten: løft hele figuren, hvis noget går igennem */
  let lowY = 1e9; for (const n of ['LeftToe_End', 'RightToe_End', 'LeftFoot', 'RightFoot', 'LeftHandMiddle1', 'RightHandMiddle1', 'Head']) lowY = Math.min(lowY, Bn[n].getWorldPosition(new THREE.Vector3()).y);
  if (lowY < MAT_H + 0.01) { liftHips(MAT_H + 0.01 - lowY); }
}

/* tjek: hænder og tæer i forhold til måtten */
window.REPORT = () => { const r = {}; for (const n of ['LeftHand', 'RightHand', 'LeftToe_End', 'RightToe_End', 'LeftHandMiddle1', 'Head']) r[n] = +Bn[n].getWorldPosition(new THREE.Vector3()).y.toFixed(3); return r; };

window.SET_T = (t) => { paused = true; tp = t; };
function loop() { requestAnimationFrame(loop); if (!B) return; const t = paused ? tp : (performance.now() - t0) / 1000 * (window.SPEED || 1); poseAt(t); ctl.update(); renderer.render(scene, cam); }
loop();
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });
document.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { window.SPEED = +b.dataset.sp; document.querySelectorAll('[data-sp]').forEach(x => x.classList.toggle('on', x === b)); });
const names = ['★ armbøjning (prøve)', ...Object.keys(ANIM3D).sort((a, b) => a.localeCompare(b, 'da'))];
const sel = document.getElementById('ex'); sel.innerHTML = names.map(n => `<option>${n.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</option>`).join('');
sel.onchange = () => show(sel.value); show(names[0]);
window.READY = true;
window.CAM = (c) => { cam.position.set(...c.p); ctl.target.set(...(c.t || [0, 0.28, -0.1])); ctl.update(); };
/* kamera efter øvelsens vinkel, rettet mod hoften */
window.AUTOCAM = () => { const c = { f: -28, fr: 28, ff: 0, s: -80, sr: 80, t: -30, tt: 0 }[B.cam] ?? -28; const a = c * Math.PI / 180, h = Bn.Hips.getWorldPosition(new THREE.Vector3());
  ctl.target.set(h.x, Math.max(0.35, h.y * 0.8), h.z); cam.position.set(h.x + Math.sin(a) * 3.6, 1.2, h.z + Math.cos(a) * 3.6); ctl.update(); };
