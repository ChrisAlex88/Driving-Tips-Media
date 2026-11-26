// Show Me Tell Me — Part 1: the 7 'show me' questions, demonstrated by Gary on his test, examiner in the passenger seat.
// Suburban street heading north (-z, heading PI), Gary in the left lane x = -1.75. Scenery is periodic (P = 240 m) so the car can loop forever.
import { THREE, V, lerp, seg, easeOut, smooth, mat, box, sbox, sph, cyl, mesh, Car, HERO, Person, addFace, hoodie, makeSeated,
  cam, toScreen, lights, setMood, scene, glasses, house, lamp, tree, canvasTex, glowMat } from '../engine.js';

const HN = Math.PI, X1 = -1.75, P = 240, VG = 11.2;
const gz = t => -((VG * t) % P);
const clamp01 = k => Math.min(1, Math.max(0, k));
const ZMIN = -540, ZMAX = 330;

// ------------------------------------------------------------------ canvas helpers
function dyn(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, g: c.getContext('2d'), t, key: '' }; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function wavy(g, x, y0, y1, amp) { g.beginPath(); for (let y = y0; y >= y1; y -= 2) { const xx = x + Math.sin((y0 - y) / (y0 - y1) * Math.PI * 2) * amp; y === y0 ? g.moveTo(xx, y) : g.lineTo(xx, y); } g.stroke();
  g.beginPath(); g.moveTo(x - amp * 0.9, y1 + amp); g.lineTo(x, y1 - 2); g.lineTo(x + amp * 0.9, y1 + amp); g.stroke(); }
function iconRear(g, cx, cy, s, col) { g.strokeStyle = col; g.lineWidth = s * 0.09; g.lineCap = 'round'; g.lineJoin = 'round';
  rr(g, cx - s * 0.5, cy - s * 0.05, s, s * 0.42, s * 0.08); g.stroke();
  for (const dx of [-0.25, 0, 0.25]) wavy(g, cx + dx * s, cy + s * 0.25, cy - s * 0.45, s * 0.07); }
function iconFront(g, cx, cy, s, col) { g.strokeStyle = col; g.lineWidth = s * 0.09; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(cx - s * 0.55, cy + s * 0.32); g.quadraticCurveTo(cx, cy - s * 0.2, cx + s * 0.55, cy + s * 0.32); g.quadraticCurveTo(cx, cy + s * 0.12, cx - s * 0.55, cy + s * 0.32); g.stroke();
  for (const dx of [-0.22, 0, 0.22]) wavy(g, cx + dx * s, cy + s * 0.12, cy - s * 0.5, s * 0.06); }
function iconDip(g, cx, cy, s, col) { g.strokeStyle = col; g.fillStyle = col; g.lineWidth = s * 0.1; g.lineCap = 'round';
  g.beginPath(); g.moveTo(cx + s * 0.05, cy - s * 0.35); g.quadraticCurveTo(cx + s * 0.6, cy - s * 0.35, cx + s * 0.6, cy); g.quadraticCurveTo(cx + s * 0.6, cy + s * 0.35, cx + s * 0.05, cy + s * 0.35); g.closePath(); g.stroke();
  for (let i = 0; i < 4; i++) { const y = cy - s * 0.3 + i * s * 0.2; g.beginPath(); g.moveTo(cx - s * 0.08, y); g.lineTo(cx - s * 0.55, y + s * 0.16); g.stroke(); } }

function drawCluster(D, S) {
  const key = [S.dip ? 1 : 0, S.rearLED ? 1 : 0].join(); if (D.key === key) return; D.key = key; const g = D.g, w = D.c.width, h = D.c.height;
  g.fillStyle = '#07080a'; g.fillRect(0, 0, w, h);
  for (const [cx, val, max, lab] of [[110, 25, 140, 'MPH'], [402, 1.9, 7, 'RPM']]) {
    g.strokeStyle = '#3c4450'; g.lineWidth = 6; g.beginPath(); g.arc(cx, 112, 86, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
    g.strokeStyle = '#d8dee8'; g.lineWidth = 3; for (let i = 0; i <= 7; i++) { const a = Math.PI * 0.75 + i / 7 * Math.PI * 1.5; g.beginPath(); g.moveTo(cx + Math.cos(a) * 72, 112 + Math.sin(a) * 72); g.lineTo(cx + Math.cos(a) * 84, 112 + Math.sin(a) * 84); g.stroke(); }
    const a = Math.PI * 0.75 + val / max * Math.PI * 1.5; g.strokeStyle = '#ff5a2a'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx, 112); g.lineTo(cx + Math.cos(a) * 74, 112 + Math.sin(a) * 74); g.stroke();
    g.fillStyle = '#d8dee8'; g.font = '700 22px "Inter Display",sans-serif'; g.textAlign = 'center'; g.fillText(lab, cx, 172);
    if (lab === 'MPH') { g.font = '800 40px "Inter Display",sans-serif'; g.fillText('25', cx, 126); } }
  g.fillStyle = '#11141a'; rr(g, 214, 14, 84, 176, 10); g.fill();
  iconDip(g, 256, 140, 56, S.dip ? '#2ee86b' : '#1e2329');
  D.t.needsUpdate = true;
}
function drawStack(D, S) {
  const key = [S.fan.toFixed(2), S.air.toFixed(2), S.ac ? 1 : 0, S.frontLED ? 1 : 0, S.rearLED ? 1 : 0, S.press.join('|')].join(); if (D.key === key) return; D.key = key;
  const g = D.g, w = D.c.width, h = D.c.height;
  g.fillStyle = '#20242a'; g.fillRect(0, 0, w, h); g.fillStyle = '#171a1f'; rr(g, 8, 8, w - 16, h - 16, 22); g.fill();
  const dial = (cx, cy, ang, draw) => { g.fillStyle = '#2c3139'; g.beginPath(); g.arc(cx, cy, 62, 0, 7); g.fill(); g.fillStyle = '#3a4049'; g.beginPath(); g.arc(cx, cy, 48, 0, 7); g.fill();
    g.strokeStyle = '#f2f4f7'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx + Math.cos(ang) * 14, cy + Math.sin(ang) * 14); g.lineTo(cx + Math.cos(ang) * 42, cy + Math.sin(ang) * 42); g.stroke(); draw && draw(cx, cy); };
  // temperature dial (blue to red)
  dial(92, 118, -Math.PI / 2 + 0.3, (cx, cy) => { g.lineWidth = 6; const gr = g.createLinearGradient(cx - 70, 0, cx + 70, 0); gr.addColorStop(0, '#3a8dff'); gr.addColorStop(1, '#ff4a3a'); g.strokeStyle = gr; g.beginPath(); g.arc(cx, cy, 72, Math.PI * 0.8, Math.PI * 2.2); g.stroke(); });
  // fan dial 0..4
  const fa = Math.PI * 0.8 + S.fan / 4 * Math.PI * 1.4;
  dial(256, 118, fa, (cx, cy) => { g.fillStyle = '#c7ccd4'; g.font = '700 20px "Inter Display",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i <= 4; i++) { const a = Math.PI * 0.8 + i / 4 * Math.PI * 1.4; g.fillText(i ? String(i) : 'O', cx + Math.cos(a) * 78, cy + Math.sin(a) * 78); } });
  // air direction: face / feet / feet+screen / windscreen
  const aa = Math.PI * 0.8 + S.air / 3 * Math.PI * 1.4;
  dial(420, 118, aa, (cx, cy) => { const a3 = Math.PI * 0.8 + Math.PI * 1.4; iconFront(g, cx + Math.cos(a3) * 82, cy + Math.sin(a3) * 82 + 4, 30, S.air > 2.6 ? '#ffb020' : '#c7ccd4');
    g.fillStyle = '#c7ccd4'; for (let i = 0; i < 3; i++) { const a = Math.PI * 0.8 + i / 3 * Math.PI * 1.4; g.beginPath(); g.arc(cx + Math.cos(a) * 80, cy + Math.sin(a) * 80, 6, 0, 7); g.fill(); } });
  // buttons
  const btn = (cx, on, pressed, draw) => { const y = 238 + (pressed ? 3 : 0); g.fillStyle = pressed ? '#2a2f36' : '#323840'; rr(g, cx - 66, y, 132, 70, 12); g.fill();
    g.fillStyle = on ? '#ffb020' : '#4a515b'; rr(g, cx - 22, y + 8, 44, 7, 3); g.fill(); draw(cx, y + 44); };
  btn(98, S.ac, S.press[0], (cx, cy) => { g.fillStyle = '#e8ebef'; g.font = '800 30px "Inter Display",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('A/C', cx, cy); });
  btn(256, S.frontLED, S.press[1], (cx, cy) => iconFront(g, cx, cy, 40, '#e8ebef'));
  btn(414, S.rearLED, S.press[2], (cx, cy) => iconRear(g, cx, cy + 2, 40, '#e8ebef'));
  D.t.needsUpdate = true;
}
// stack panel geometry: canvas 512x336 -> 0.34 x 0.223 m centred (0, SY, 0.334), facing the driver (-z)
const SW = 0.34, SH = 0.34 * 336 / 512, SY = 0.93;
const stackPt = (u, v) => V(SW / 2 - u * SW, SY + SH / 2 - v * SH, 0.31);
const BTN = { ac: stackPt(98 / 512, 275 / 336), front: stackPt(256 / 512, 275 / 336), rear: stackPt(414 / 512, 275 / 336), fan: stackPt(256 / 512, 118 / 336), air: stackPt(420 / 512, 118 / 336) };

function dropsTex() { return canvasTex(512, 220, (g, w, h) => { let s = 9; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 700; i++) { const x = 20 + R() * (w - 40), y = 14 + R() * (h - 28), r = 1 + R() * R() * 4; g.fillStyle = `rgba(225,238,255,${0.2 + R() * 0.3})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, 7); g.fill(); }
  for (let i = 0; i < 40; i++) { const x = 20 + R() * (w - 40), y = 10 + R() * (h * 0.6); g.strokeStyle = 'rgba(220,235,255,0.35)'; g.lineWidth = 2 + R() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 6, y + 20 + R() * 50); g.stroke(); } }); }
function mistTex() { return canvasTex(512, 220, (g, w, h) => { let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const gr = g.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * 0.6); gr.addColorStop(0, 'rgba(236,240,244,0.92)'); gr.addColorStop(1, 'rgba(236,240,244,0.75)'); g.fillStyle = gr; rr(g, 6, 6, w - 12, h - 12, 40); g.fill();
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(255,255,255,${R() * 0.25})`; g.fillRect(R() * w, R() * h, 3, 3); } }); }
function heatTex() { return canvasTex(512, 220, (g, w, h) => { g.strokeStyle = 'rgba(255,140,40,0.95)'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { const y = 30 + i * 20; g.beginPath(); g.moveTo(30, y); g.lineTo(w - 30, y); g.stroke(); }
  g.lineWidth = 8; g.beginPath(); g.moveTo(28, 26); g.lineTo(28, 194); g.moveTo(w - 28, 26); g.lineTo(w - 28, 194); g.stroke(); }); }
function plane(w, h, tex, p, rotY, o = {}) { const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, ...o });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); pl.position.copy(p); pl.rotation.y = rotY; pl.renderOrder = 4; return pl; }

// two-bone arm with a mitten hand, driven by a target point (car-local)
function makeArm(parent, sleeve, skin, pole) {
  const sm = mat(sleeve, { r: .85 }), km = mat(skin, { r: .7 });
  const geo = new THREE.CylinderGeometry(1, 1, 1, 12);
  const up = new THREE.Mesh(geo, sm), fo = new THREE.Mesh(geo, sm); parent.add(up, fo);
  const j1 = sph(0.042, sm, V(0, 0, 0), parent, { seg: 12, seg2: 10 }), j2 = sph(0.037, sm, V(0, 0, 0), parent, { seg: 12, seg2: 10 });
  const hand = new THREE.Group(); parent.add(hand);
  const palm = sph(0.042, km, V(0, 0, 0), hand, { seg: 14, seg2: 10 }); palm.scale.set(0.9, 0.62, 1.25);
  const fing = sph(0.03, km, V(0, -0.004, 0.045), hand, { seg: 12, seg2: 8 }); fing.scale.set(1.15, 0.5, 1.2);
  const thumb = sph(0.016, km, V(pole.x > 0 ? -0.035 : 0.035, 0.012, 0.012), hand, { seg: 10, seg2: 8 }); thumb.scale.set(1, 1, 1.8);
  const Y = V(0, 1, 0), L = 0.27;
  const setSeg = (m, a, b, r) => { const d = b.clone().sub(a); const len = d.length(); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Y, d.normalize()); m.scale.set(r, len, r); };
  return (S0, H, stub) => {
    let S = S0.clone(); let d = H.distanceTo(S); const reach = 2 * L * 0.985;
    if (d > reach) { S.add(H.clone().sub(S).normalize().multiplyScalar(d - reach)); d = reach; }
    const dir = H.clone().sub(S).normalize(); const p = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
    const E = S.clone().add(H).multiplyScalar(0.5).add(p.multiplyScalar(Math.sqrt(Math.max(0, L * L - (d / 2) ** 2))));
    const fd = H.clone().sub(E).normalize(); up.visible = j1.visible = j2.visible = !stub;
    setSeg(up, S, E, 0.042); setSeg(fo, stub ? H.clone().sub(fd.clone().multiplyScalar(0.15)) : E, H, 0.036); j1.position.copy(S); j2.position.copy(E);
    hand.position.copy(H); hand.quaternion.setFromUnitVectors(V(0, 0, 1), fd);
  };
}

const VIDEO = {
  episode: 'SHOW ME TELL ME · PART 1', wordCaps: true,
  build() {
    lights('day');
    const L = ZMAX - ZMIN, ZC = (ZMAX + ZMIN) / 2;
    box(900, 0.02, L + 900, mat('#7fa36a', { r: 1 }), V(0, -0.6, ZC), null, { cast: false });
    box(60, 0.02, L, mat('#82a86c', { r: 1 }), V(0, -0.04, ZC), null, { cast: false });
    const asph = mat('#43474e', { r: .92 }), white = new THREE.MeshStandardMaterial({ color: '#ecece6', roughness: .6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    box(7.0, 0.16, L, asph, V(0, -0.07, ZC), null, { cast: false });
    const m4 = new THREE.Matrix4();
    { const n = Math.floor(L / 6), im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.02, 3), white, n); for (let i = 0; i < n; i++) { m4.makeTranslation(0, 0.015, ZMIN + i * 6 + 1.5); im.setMatrixAt(i, m4); } scene.add(im); }
    for (const s of [-1, 1]) { box(0.22, 0.14, L, mat('#d8d4cc', { r: .85 }), V(s * 3.61, 0.0, ZC)); box(2.0, 0.12, L, mat('#c9c4ba', { r: .9 }), V(s * 4.72, 0.0, ZC), null, { cast: false }); }
    // houses, hedges, driveways, verge trees, lamps — every pattern divides the 240 m period
    const COLS = ['#e2c9a6', '#d8b48f', '#efe3cf', '#c99b7a', '#e6d6bd', '#b9876a', '#f0e8da', '#d4bfa0'];
    const ROOFS = ['#a65a46', '#6d5a50', '#8a4a3a', '#5b5f66'], DOORS = ['#2f5d46', '#8a2b2b', '#1f3e6e', '#2b2b2b', '#6b4a2e'];
    const CARC = ['#9aa3ad', '#2f5d8a', '#eceff1', '#30343a', '#a51c30', '#6b7b52'];
    const hedge = mat('#3f7a35', { r: 1, flat: true }), drive = mat('#a9a49b', { r: .9 });
    for (let k = Math.ceil(ZMIN / 15); k * 15 <= ZMAX; k++) {
      const z = k * 15, j = ((k % 16) + 16) % 16;
      for (const s of [-1, 1]) {
        const jj = (j + (s > 0 ? 5 : 0)) % 16;
        house(s * 13.2, z, s < 0 ? Math.PI / 2 : -Math.PI / 2, { w: 9, d: 6.4, h: 5.6, col: COLS[jj % 8], roof: ROOFS[jj % 4], door: DOORS[jj % 5], chimney: jj % 3 !== 0 });
        // hedge with a driveway gap at z+4.5
        box(0.55, 0.8, 4.6, hedge, V(s * 6.2, 0.4, z - 4.9)); box(0.55, 0.8, 1.6, hedge, V(s * 6.2, 0.4, z + 2.3));
        box(3.6, 0.03, 4.2, drive, V(s * 7.95, 0.03, z + 5.3), null, { cast: false });
        box(1.2, 0.04, 4.6, drive, V(s * 5.0, 0.065, z + 5.3), null, { cast: false });
        if (jj % 4 === 1) { const c = new Car(CARC[jj % 6], { plate: 'PK' + (10 + jj) + ' DRV' }); c.place(s * 8.0, z + 5.3, s < 0 ? Math.PI / 2 : -Math.PI / 2, 0); }
        // back row roofs for depth
        box(9, 6.5, 7, mat(COLS[(jj + 3) % 8], { r: .9 }), V(s * 30, 3.25, z + 7), null, { cast: false });
      }
    }
    for (let k = Math.ceil(ZMIN / 30); k * 30 <= ZMAX; k++) for (const s of [-1, 1]) tree(s * 5.55, k * 30 + 7 + (s > 0 ? 15 : 0), 0.85);
    for (let k = Math.ceil(ZMIN / 40); k * 40 <= ZMAX; k++) for (const s of [-1, 1]) lamp(s * 4.0, k * 40 + (s > 0 ? 20 : 0), s < 0 ? Math.PI / 2 : -Math.PI / 2);

    // Gary + examiner
    const gary = new Car(HERO, { interior: true });
    const drv = addFace(hoodie(makeSeated(gary, new Person({ shirt: '#d62828', pants: '#2c3550', hair: '#3a2a1e', skin: '#c98d5e' }), -0.4, 0.1)));
    drv.shL.visible = false; drv.shR.visible = false;
    const exm = glasses(addFace(makeSeated(gary, new Person({ shirt: '#2d3e5c', pants: '#4a4f57', hair: '#9b9b98', skin: '#e9b98c' }), 0.4, 0.06), { brow: '#77736d' }), '#1b1b1f');
    exm.shL.rotation.set(-0.85, 0, -0.12); exm.shR.rotation.set(-0.85, 0, 0.12);
    const clip = box(0.25, 0.014, 0.32, mat('#7a5a3a', { r: .7 }), V(0.4, 0.89, 0.12), gary.g); clip.rotation.x = -0.45;
    box(0.21, 0.004, 0.25, mat('#f4f4f0'), V(0, 0.01, 0.01), clip);
    const ck = cockpit(gary);
    ck.armL = makeArm(gary.g, '#d62828', '#c98d5e', V(0.55, -1, -0.2).normalize());
    ck.armR = makeArm(gary.g, '#d62828', '#c98d5e', V(-0.55, -1, -0.2).normalize());
    const opp = ['#eceff1', '#30343a', '#a51c30'].map((c, i) => new Car(c, { plate: 'OP' + (60 + i) + ' CAR' }));
    return { gary, drv, exm, ck, opp };
  },
  frame(ctx) {
    const { O, t } = ctx; const g = O.gary;
    g.place(X1, gz(t), HN, VG * t); g.g.visible = true; g.brake(false);
    setMood('day', V(X1, 0, gz(t))); scene.fog.near = 60; scene.fog.far = 290;
    g.glass.opacity = 0.3; if (g.cabin) g.cabin.intensity = 0;
    O.drv.expr('neutral'); O.drv.headG.rotation.set(0, 0, 0); O.drv.headG.visible = true;
    O.exm.expr('neutral'); O.exm.headG.rotation.set(0, 0, 0);
    O.opp.forEach(c => c.g.visible = false); O.ck.winM.opacity = 0.7; O.exm.g.visible = true; O.stub = false; O.drv.g.visible = true;
  },
  segs: [],
};
export default VIDEO;

// ------------------------------------------------------------------ cockpit build
function cockpit(car) {
  const g = car.g, C = {};
  const dark = mat('#15171b', { r: .5 }), trim = mat('#23262c', { r: .6 }), chrome = mat('#c7cbd2', { m: .8, r: .3 });
  // instrument cluster (self-lit) in a hood behind the wheel
  C.cl = dyn(512, 230); const clm = new THREE.MeshStandardMaterial({ map: C.cl.t, emissiveMap: C.cl.t, emissive: 0xffffff, emissiveIntensity: 0.85, roughness: .4 });
  const cl = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.135), clm); cl.position.set(-0.4, 1.01, 0.3345); cl.rotation.y = Math.PI; g.add(cl);
  car.wheelG.position.y = 0.93;
  // centre stack
  C.st = dyn(512, 336); const stm = new THREE.MeshStandardMaterial({ map: C.st.t, emissiveMap: C.st.t, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: .5 });
  const st = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), stm); st.position.set(0, SY, 0.334); st.rotation.y = Math.PI; g.add(st);
  // stalks behind the wheel: wipers on the left, lights on the right
  const stalk = (px, dirx) => { const p = new THREE.Group(); p.position.set(px, 0.89, 0.325); g.add(p);
    cyl(0.011, 0.013, 0.2, dark, V(dirx * 0.1, 0, 0), p, { rot: [0, 0, Math.PI / 2], seg: 10 });
    const end = new THREE.Group(); end.position.set(dirx * 0.2, 0, 0); p.add(end);
    cyl(0.016, 0.016, 0.05, trim, V(0, 0, 0), end, { rot: [0, 0, Math.PI / 2], seg: 14 }); box(0.012, 0.006, 0.034, mat('#f2f2f2'), V(0, 0.016, 0), end);
    return { p, end }; };
  C.wip = stalk(-0.35, 1); C.lit = stalk(-0.45, -1);
  // horn pad on the wheel hub
  C.pad = sbox(0.13, 0.1, 0.035, 0.02, mat('#1d2025', { r: .5 }), V(0, 0, -0.03), car.wheelG);
  // door armrest + window switch (driver door, local -x)
  box(0.075, 0.04, 0.34, trim, V(-0.712, 0.855, 0.02), g);
  box(0.05, 0.008, 0.1, dark, V(-0.712, 0.879, 0.1), g);
  C.sw = box(0.03, 0.012, 0.035, mat('#33373e', { r: .5 }), V(-0.712, 0.888, 0.1), g);
  // front + rear wipers
  const wiperArm = (len) => { const p = new THREE.Group(); box(len, 0.012, 0.014, dark, V(-len / 2, 0, 0.0), p); box(len * 0.92, 0.022, 0.02, mat('#0d0e10', { r: .7 }), V(-len * 0.52, 0, 0.012), p); sph(0.02, dark, V(0, 0, 0), p, { seg: 10, seg2: 8 }); return p; };
  C.wf = [V(0.55, 0.985, 0.765), V(-0.05, 0.985, 0.765)].map(p => { const a = wiperArm(0.5); a.position.copy(p); g.add(a); return a; });
  C.wr = wiperArm(0.42); C.wr.position.set(0, 1.0, -1.37); C.wr.rotation.y = Math.PI; g.add(C.wr);
  // washer jets
  const jm = new THREE.MeshBasicMaterial({ color: '#d7ecff', transparent: true, opacity: 0.85 }); const jg = new THREE.SphereGeometry(0.011, 8, 6);
  const jet = (a, c, b) => { const ps = []; for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(jg, jm); g.add(m); ps.push(m); } return { a, b, c, ps }; };
  C.jF = [jet(V(0.3, 0.975, 0.95), V(0.3, 1.42, 0.86), V(0.28, 1.3, 0.75)), jet(V(-0.3, 0.975, 0.95), V(-0.3, 1.42, 0.86), V(-0.28, 1.3, 0.75))];
  C.jR = [jet(V(0, 1.53, -1.37), V(0, 1.5, -1.5), V(0, 1.2, -1.36))];
  // screens: drops outside, mist inside, heater lines on the rear glass
  const dt = dropsTex(), mt = mistTex();
  C.dF = plane(1.28, 0.52, dt, V(0, 1.23, 0.748), 0); C.dR = plane(1.2, 0.46, dt, V(0, 1.24, -1.348), Math.PI);
  C.mF = plane(1.34, 0.52, mt, V(0, 1.23, 0.705), 0); C.mR = plane(1.26, 0.46, mt, V(0, 1.24, -1.305), Math.PI);
  C.hR = plane(1.18, 0.42, heatTex(), V(0, 1.24, -1.312), Math.PI, { blending: THREE.AdditiveBlending });
  [C.dF, C.dR, C.mF, C.mR, C.hR].forEach(p => g.add(p));
  // driver's side window pane (drops into the door)
  C.winM = new THREE.MeshStandardMaterial({ color: '#3f5f80', roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.7, depthWrite: false });
  C.win = new THREE.Group(); g.add(C.win); const wp = box(0.012, 0.4, 0.9, C.winM, V(0, 0, 0), C.win, { cast: false }); wp.renderOrder = 3; box(0.02, 0.022, 0.9, chrome, V(0, 0.2, 0), C.win);
  C.win.position.set(-0.84, 1.225, 0.19);
  // headlight glow
  C.glow = [-0.58, 0.58].map(x => { const s = new THREE.Sprite(glowMat()); s.scale.set(0.9, 0.6, 1); s.position.set(x, 0.78, 2.26); g.add(s); return s; });
  return C;
}

// ------------------------------------------------------------------ per-frame state -> scene
const GRIP_L = V(-0.225, 0.945, 0.272), GRIP_R = V(-0.575, 0.945, 0.272), SH_L = V(-0.2, 1.17, -0.2), SH_R = V(-0.6, 1.17, -0.2);
function fresh() { return { dip: false, rearLED: false, frontLED: false, ac: false, fan: 0.6, air: 0, press: [0, 0, 0], wf: 0, wr: 0, sW: 0, twW: 0, twL: 0, horn: 0, win: 0,
  dF: 0, dR: 0, mF: 0, mR: 0, heat: 0, sprayF: -1, sprayR: -1, hL: GRIP_L.clone(), hR: GRIP_R.clone() }; }
function apply(O, S, ctx) {
  const C = O.ck, car = O.gary;
  drawCluster(C.cl, S); drawStack(C.st, S);
  C.wip.p.rotation.y = S.sW; C.wip.end.rotation.x = S.twW; C.lit.end.rotation.x = S.twL;
  C.pad.position.z = -0.03 + S.horn * 0.012;
  C.sw.rotation.z = S.win > 0.001 && S.win < 0.999 ? 0.25 : 0;
  C.wf.forEach(a => a.rotation.z = -S.wf * 1.75); C.wr.rotation.z = -S.wr * 2.5;
  C.dF.material.opacity = S.dF; C.dR.material.opacity = S.dR; C.mF.material.opacity = S.mF; C.mR.material.opacity = S.mR; C.hR.material.opacity = S.heat;
  C.win.position.y = 1.225 - 0.41 * S.win;
  car.lightsOn(S.dip); C.glow.forEach(s => s.visible = S.dip);
  const jets = (J, ph) => J.forEach(j => j.ps.forEach((m, i) => { m.visible = ph >= 0; if (ph < 0) return; const u = ((ph * 2.6 + i / j.ps.length) % 1); const a = 1 - u;
    m.position.set(a * a * j.a.x + 2 * a * u * j.c.x + u * u * j.b.x, a * a * j.a.y + 2 * a * u * j.c.y + u * u * j.b.y, a * a * j.a.z + 2 * a * u * j.c.z + u * u * j.b.z); }));
  jets(C.jF, S.sprayF); jets(C.jR, S.sprayR);
  C.armL(SH_L, S.hL, O.stub); C.armR(SH_R, S.hR, O.stub);
}
// hand reaches a control between a and b (seconds into the segment)
function reach(ts, a, b) { return smooth(seg(ts, a, a + 0.45)) * (1 - smooth(seg(ts, b, b + 0.45))); }
const reachTo = (from, to, k) => from.clone().lerp(to, k);
// wiper sweep 0..1 over `n` cycles of `per` seconds
function sweep(ts, a, n, per) { if (ts < a || ts > a + n * per) return 0; const ph = ((ts - a) / per) % 1; return (1 - Math.cos(ph * Math.PI * 2)) / 2; }

// ------------------------------------------------------------------ camera presets (car-local)
const W = (O, x, y, z) => O.gary.world(x, y, z);
const SHOT = {
  chase: (O, ts) => cam(W(O, 1.5, 1.25, 7.2 - ts * 0.15), W(O, 0, 0.9, 0), 38),
  twoShot: (O) => { O.gary.glass.opacity = 0.12; cam(W(O, 0, 1.38, 2.35), W(O, 0, 1.24, -0.3), 40); },
  examiner: (O) => { O.gary.glass.opacity = 0.12; cam(W(O, 0.05, 1.3, 2.5), W(O, 0.38, 1.3, -0.15), 30); },
  gary: (O) => { O.gary.glass.opacity = 0.12; cam(W(O, -0.3, 1.5, 2.7), W(O, -0.4, 1.25, -0.1), 32); },
  rear: (O) => { O.gary.glass.opacity = 0.55; cam(W(O, 0.5, 1.5, -6.5), W(O, 0, 1.2, -1.3), 24); },
  front: (O) => { O.gary.glass.opacity = 0.55; cam(W(O, 0.5, 2.15, 4.3), W(O, 0, 1.15, 0.7), 36); },
  lamps: (O) => cam(W(O, 1.9, 0.85, 6.6), W(O, 0, 0.8, 1.2), 34),
  stalkW: (O) => { O.drv.g.visible = false; O.gary.cabin.intensity = 2.2; cam(W(O, -0.4, 1.38, -0.32), W(O, -0.24, 0.92, 0.33), 40); },
  stalkL: (O) => { O.drv.g.visible = false; O.gary.cabin.intensity = 2.2; cam(W(O, -0.4, 1.38, -0.32), W(O, -0.56, 0.92, 0.33), 40); },
  cluster: (O) => { O.drv.g.visible = false; O.gary.cabin.intensity = 2.2; cam(W(O, -0.4, 1.2, -0.15), W(O, -0.4, 1.01, 0.334), 30); },
  stack: (O) => { O.stub = true; O.gary.cabin.intensity = 1.8; cam(W(O, -0.2, 1.22, -0.15), W(O, 0, 0.93, 0.334), 36); },
  horn: (O) => { O.drv.g.visible = false; O.gary.cabin.intensity = 2.2; cam(W(O, -0.4, 1.38, -0.32), W(O, -0.4, 0.95, 0.3), 44); },
  rearIn: (O) => { O.gary.cabin.intensity = 1.4; cam(W(O, 0.05, 1.4, -0.55), W(O, 0, 1.22, -1.33), 40); },
  pov: (O) => { O.drv.g.visible = false; O.gary.cabin.intensity = 2.2; cam(W(O, -0.4, 1.38, -0.32), W(O, -0.38, 1.12, 3), 58); },
  door: (O) => { O.drv.g.visible = false; O.gary.cabin.intensity = 2.2; cam(W(O, -0.4, 1.38, -0.32), W(O, -0.7, 0.87, 0.08), 44); },
  side: (O) => { O.gary.glass.opacity = 0.1; cam(W(O, -3.0, 1.38, 1.4), W(O, -0.8, 1.22, 0.0), 32); },
};

// ------------------------------------------------------------------ segments
const SEGS = [];
const S_ = f => SEGS.push(f);
// question segment: examiner asks (head turns to Gary), then a preview shot of what's being asked
function question(n, topicWord, topic, preview, setup) {
  S_((ctx, S, O) => { const { ts } = ctx; const tp = ctx.word(topicWord) - 0.25;
    if (ts < tp) { O.exm.headG.rotation.y = -0.42 * smooth(seg(ts, 0, 0.4)); SHOT.examiner(O); } else { setup && setup(ctx, S, O); preview(O, ctx, S); }
    ctx.tag('SHOW ME ' + n, 0.05, 99, { col: 'yellow', y: 470 }); ctx.tag(topic, tp, 99, { col: 'green', y: 580 }); });
}
// 0 hook
S_((ctx, S, O) => { const { ts } = ctx; const td = ctx.word('driving', 1) - 0.3;
  if (ts < td) { SHOT.chase(O, ts); oncoming(O, ctx.t); } else { SHOT.twoShot(O); ctx.label('GARY', W(O, -0.4, 1.66, -0.15), td + 0.1, 99, { bg: '#1f6bff' }); ctx.label('EXAMINER', W(O, 0.4, 1.66, -0.15), td + 0.3, 99, { bg: '#3a3f47' }); }
  ctx.tag('7 QUESTIONS', ctx.word('seven') - 0.1, td, { col: 'yellow' }); ctx.tag('WHILE DRIVING', td, 99, { col: 'red' }); });
// 1 get it wrong = fault, every answer
S_((ctx, S, O) => { const { ts } = ctx; const ta = ctx.word('every') - 0.2;
  if (ts < ta) SHOT.examiner(O); else SHOT.chase(O, ts);
  ctx.tag('WRONG = 1 DRIVING FAULT', ctx.word('wrong') - 0.1, ta, { col: 'red' }); ctx.tag('EVERY ANSWER', ta, ctx.word('show') - 0.1, { col: 'green' }); ctx.tag('PART 1: SHOW ME', ctx.word('show') - 0.1, 99, { col: 'yellow' }); });
// 2 Q1 rear windscreen
question(1, 'rear', 'REAR WINDSCREEN', O => SHOT.rear(O), (ctx, S) => { S.dR = 0.35; });
// 3 A1
S_((ctx, S, O) => { const { ts } = ctx; const tw = ctx.word('wiper') - 0.35, tf = ctx.word('forward') - 0.1, ttw = ctx.word('twist') - 0.05, tsp = ctx.word('sprays') - 0.45;
  const k = reach(ts, tw, tsp + 0.3); S.hL = reachTo(GRIP_L, V(-0.16, 0.895, 0.315), k);
  S.sW = -0.28 * smooth(seg(ts, tf, tf + 0.3)) * (1 - smooth(seg(ts, ttw - 0.1, ttw + 0.1))); S.twW = 0.9 * smooth(seg(ts, ttw, ttw + 0.35)) * (1 - smooth(seg(ts, tsp + 1.5, tsp + 1.9)));
  S.sprayR = ts > tsp && ts < tsp + 1.1 ? ts : -1; const w0 = tsp + 0.55; S.wr = sweep(ts, w0, 3, 1.25);
  S.dR = ts < tsp ? 0.35 : ts < tsp + 0.8 ? lerp(0.35, 1, seg(ts, tsp, tsp + 0.8)) : lerp(1, 0, seg(ts, tsp + 0.8, w0 + 3 * 1.25));
  if (ts < tsp) SHOT.stalkW(O); else SHOT.rear(O);
  ringAt(ctx, O, V(-0.17, 0.89, 0.325), tw + 0.1, tsp); ctx.tag('WIPER STALK', tw + 0.2, tf, { col: 'green' }); ctx.tag('PUSH OR TWIST', tf, tsp, { col: 'green' }); ctx.tag('REAR WASH + WIPE', tsp + 0.2, 99, { col: 'green' }); });
// 4 Q2 front
question(2, 'front', 'FRONT WINDSCREEN', O => SHOT.front(O), (ctx, S) => { S.dF = 0.3; });
// 5 A2
S_((ctx, S, O) => { const { ts } = ctx; const tt = ctx.word('towards') - 0.5, tf = ctx.word('fluid') - 0.4;
  const k = reach(ts, tt - 0.3, tf + 0.6); S.hL = reachTo(GRIP_L, V(-0.16, 0.895, 0.315), k); S.sW = 0.3 * smooth(seg(ts, tt + 0.2, tt + 0.5)) * (1 - smooth(seg(ts, tf + 1.3, tf + 1.6)));
  S.sprayF = ts > tf && ts < tf + 1.0 ? ts : -1; const w0 = tf + 0.45; S.wf = sweep(ts, w0, 3, 1.1);
  S.dF = ts < tf ? 0.3 : ts < tf + 0.7 ? lerp(0.3, 1, seg(ts, tf, tf + 0.7)) : lerp(1, 0, seg(ts, tf + 0.7, w0 + 3 * 1.1));
  if (ts < tf) SHOT.stalkW(O); else SHOT.front(O);
  ringAt(ctx, O, V(-0.17, 0.89, 0.325), tt, tf); ctx.tag('PULL TOWARDS YOU', tt + 0.3, tf, { col: 'green' }); ctx.tag('WASH + WIPE', tf + 0.2, 99, { col: 'green' }); });
// 6 Q3 dipped headlights
question(3, 'dipped', 'DIPPED HEADLIGHTS', O => SHOT.lamps(O));
// 7 A3
S_((ctx, S, O) => { const { ts } = ctx; const tl = ctx.word('light') - 0.4, td = ctx.word('dipped') - 0.1, tg = ctx.word('green') - 0.45, tdb = ctx.word('dashboard') + 0.2;
  const k = reach(ts, tl, td + 0.9); S.hR = reachTo(GRIP_R, V(-0.64, 0.895, 0.315), k); S.twL = -0.9 * smooth(seg(ts, td, td + 0.35)); S.dip = ts > td + 0.3;
  if (ts < tg) SHOT.stalkL(O); else if (ts < tdb) SHOT.cluster(O); else SHOT.lamps(O);
  ringAt(ctx, O, V(-0.64, 0.89, 0.325), tl + 0.2, tg); ringAt(ctx, O, V(-0.4, 1.0, 0.334), tg + 0.1, tdb); ctx.tag('LIGHT SWITCH', tl + 0.3, td, { col: 'green' }); ctx.tag('DIPPED BEAM', td, tg, { col: 'green' }); ctx.tag('GREEN SYMBOL', tg + 0.2, 99, { col: 'green' }); });
// 8 Q4 rear demister
question(4, 'rear', 'REAR DEMISTER', O => SHOT.rearIn(O), (ctx, S) => { S.mR = 0.8; });
// 9 A4
S_((ctx, S, O) => { const { ts } = ctx; const tb = ctx.word('button') - 0.55, tr = ctx.word('rectangle') - 0.2, tl = ctx.word('light') - 0.3, tw = ctx.word('working') - 0.5;
  const k = reach(ts, tb - 0.2, tl + 0.4); S.hL = reachTo(GRIP_L, BTN.rear.clone().add(V(0, -0.01, -0.02)), k);
  const pr = ts > tb + 0.3 && ts < tb + 0.6; S.press = [0, 0, pr ? 1 : 0]; S.rearLED = ts > tb + 0.45;
  S.heat = S.rearLED ? 0.6 * smooth(seg(ts, tb + 0.5, tb + 1.5)) : 0; S.mR = lerp(0.8, 0, smooth(seg(ts, tw + 0.2, tw + 2.4)));
  if (ts < tw) { SHOT.stack(O); cam(W(O, -0.26, 1.2, -0.15), W(O, -0.07, 0.9, 0.334), 34); } else SHOT.rearIn(O);
  ringAt(ctx, O, BTN.rear.clone().setZ(0.334), tb + 0.2, tw, '#FFD400'); ctx.tag('REAR DEMIST BUTTON', tb + 0.4, tr, { col: 'green' }); ctx.tag('RECTANGLE + WAVY ARROWS', tr, tl, { col: 'green', y: 470 }); ctx.tag('LIGHT ON = WORKING', tl, 99, { col: 'green' }); });
// 10 Q5 horn
question(5, 'horn', 'THE HORN', O => SHOT.horn(O));
// 11 A5
S_((ctx, S, O) => { const { ts } = ctx; const tc = ctx.word('centre') - 0.5, tt = ctx.word('tap') - 0.15, th = ctx.word('hands') - 0.2;
  const k = reach(ts, tc, th); const push = Math.sin(Math.PI * clamp01((ts - tt) / 0.45));
  S.hL = reachTo(GRIP_L, V(-0.4, 0.905, 0.24), k).add(V(0, 0.0, 0.018 * push)); S.horn = push;
  if (ts < th + 0.5) SHOT.horn(O); else SHOT.gary(O);
  ringAt(ctx, O, V(-0.4, 0.93, 0.29), tc + 0.2, th); ctx.tag('CENTRE OF THE WHEEL', tc + 0.4, tt, { col: 'green' }); ctx.tag('QUICK TAP', tt, th, { col: 'green' }); ctx.tag('HANDS BACK ON', th, 99, { col: 'green' }); });
// 12 Q6 front demist
question(6, 'front', 'DEMIST THE FRONT', O => SHOT.pov(O), (ctx, S) => { S.mF = 0.85; });
// 13 A6
S_((ctx, S, O) => { const { ts } = ctx; const tf = ctx.word('fan') - 0.4, tw = ctx.word('windscreen') - 0.6, ta = ctx.word('air', 1) - 0.4, tso = ctx.word('some') - 0.3;
  S.mF = lerp(0.85, 0, smooth(seg(ts, tso + 0.2, tso + 2.8)));
  let tgt = BTN.fan; if (ts > tw - 0.15) tgt = BTN.air; if (ts > ta - 0.15) tgt = BTN.ac;
  const k = reach(ts, tf - 0.25, tso - 0.2); S.hL = reachTo(GRIP_L, tgt.clone().add(V(0, -0.005, -0.02)), k);
  S.fan = lerp(0.6, 4, smooth(seg(ts, tf + 0.25, tf + 0.9))); S.air = lerp(0, 3, smooth(seg(ts, tw + 0.25, tw + 0.9)));
  S.ac = ts > ta + 0.35; S.press = [ts > ta + 0.2 && ts < ta + 0.5 ? 1 : 0, 0, 0]; S.frontLED = S.air > 2.6;
  if (ts < tf) SHOT.pov(O); else if (ts < tso) SHOT.stack(O); else SHOT.pov(O);
  ctx.tag('FAN UP', tf + 0.2, tw, { col: 'green' }); ctx.tag('AIR TO WINDSCREEN', tw + 0.2, ta, { col: 'green' }); ctx.tag('AIR CON ON', ta + 0.2, tso, { col: 'green' }); ctx.tag('OR ONE DEMIST BUTTON', tso, 99, { col: 'yellow' }); });
// 14 Q7 side window
question(7, 'side', 'SIDE WINDOW', O => SHOT.side(O));
// 15 A7
S_((ctx, S, O) => { const { ts } = ctx; const tsw = ctx.word('switch') - 0.5, to = ctx.word('open') - 0.2, tc = ctx.word('close') - 0.2, tr = ctx.word('road') - 0.35;
  const k = reach(ts, tsw, tc + 1.4); S.hR = reachTo(GRIP_R, V(-0.712, 0.905, 0.095), k);
  S.win = smooth(seg(ts, to, to + 1.4)) * (1 - smooth(seg(ts, tc, tc + 1.4)));
  if (ts < to) SHOT.door(O); else if (ts < tr) SHOT.side(O); else SHOT.gary(O);
  ringAt(ctx, O, V(-0.712, 0.89, 0.1), tsw + 0.2, to); ctx.tag('DOOR SWITCH', tsw + 0.3, to, { col: 'green' }); ctx.tag('OPEN', to, tc, { col: 'green' }); ctx.tag('CLOSE', tc, tr, { col: 'green' }); ctx.tag('EYES ON THE ROAD', tr, 99, { col: 'yellow' }); });
// 16 when it's safe to do so
S_((ctx, S, O) => { const { ts } = ctx; oncoming(O, ctx.t); cam(W(O, -5.5, 10 + ts * 0.3, -15 - ts * 0.4), W(O, 0, 0, 10), 40);
  ctx.tag('"WHEN IT\'S SAFE TO DO SO"', ctx.word('safe') - 0.6, ctx.word('pick') - 0.1, { col: 'yellow' }); ctx.tag('PICK YOUR MOMENT', ctx.word('pick') - 0.1, ctx.word('quiet') - 0.4, { col: 'green' }); ctx.tag('STRAIGHT, QUIET ROAD', ctx.word('quiet') - 0.4, 99, { col: 'green' }); });
// 17 faults
S_((ctx, S, O) => { const { ts, t } = ctx; const tw = ctx.word('wobble') - 0.3, tc = ctx.word('control') - 0.4;
  if (ts < tc) { const dx = 0.16 * Math.sin(Math.PI * 2 * clamp01((ts - tw) / 1.4)) * (ts > tw && ts < tw + 1.4 ? 1 : 0); O.gary.place(X1 + dx, gz(t), HN - dx * 0.25, VG * t); oncoming(O, t);
    cam(W(O, -0.6, 2.3, -8.5), W(O, 0, 0.9, 2), 38); }
  else { SHOT.twoShot(O); O.exm.headG.rotation.x = 0.35; O.exm.expr('annoyed'); }
  ctx.tag('SMALL WOBBLE = DRIVING FAULT', tw + 0.2, tc, { col: 'yellow' }); ctx.tag('SERIOUS LOSS OF CONTROL', tc, ctx.word('failed') - 0.2, { col: 'red' }); ctx.tag('TEST FAILED', ctx.word('failed') - 0.2, 99, { col: 'red' }); });
// 18 outro
S_((ctx, S, O) => { const { ts } = ctx; oncoming(O, ctx.t); const tw = ctx.word('which') - 0.2;
  if (ts < tw) { SHOT.gary(O); O.drv.expr('smug'); } else cam(W(O, 1.0, 2.0 + ts * 0.9, -8 - ts * 0.6), W(O, 0, 1.0, 3), 40);
  ctx.tag('PART 2: TELL ME', ctx.word('two') - 0.2, tw, { col: 'yellow' }); ctx.tag('WHICH ONE WOULD CATCH YOU OUT?', tw, 99, { col: 'yellow' }); ctx.tag('FOLLOW FOR PART 2', ctx.word('follow') - 0.1, 99, { col: 'green', y: 1420 }); });

VIDEO.segs = SEGS.map(f => ({ update(ctx) { const S = fresh(); f(ctx, S, ctx.O); apply(ctx.O, S, ctx); } }));

// oncoming traffic in the far lane, wrapped in a 520 m window around Gary (ends in thick fog)
function oncoming(O, t) { const g = gz(t); O.opp.forEach((c, i) => { const rel = ((t * 24.5 + i * 173) % 520) - 260; c.place(1.75, g + rel, 0, t * 13.3); c.g.visible = true; }); }

// highlight ring around a control (car-local point)
function ringAt(ctx, O, p, from, to = 99, col = '#3cf07a') { if (ctx.ts < from || ctx.ts > to) return; const s = toScreen(O.gary.world(p.x, p.y, p.z)); if (s.z > 1) return; const k = easeOut(seg(ctx.ts, from, from + 0.3));
  ctx.html(`<div style="position:absolute;left:${s.x}px;top:${s.y}px;width:220px;height:220px;margin:-110px 0 0 -110px;border:9px solid ${col};border-radius:50%;transform:scale(${1.5 - 0.5 * k});opacity:${k}"></div>`); }
