// Show Me Tell Me — Part 1: the 7 'show me' questions, demonstrated by Gary on his test, examiner in the passenger seat.
// Suburban street heading north (-z, heading PI), Gary in the left lane x = -1.75. Scenery is periodic (P = 240 m) so the car can loop forever.
import { THREE, V, lerp, seg, easeOut, smooth, mat, box, sbox, sph, cyl, mesh, Car, HERO, Person, addFace, hoodie, makeSeated,
  cam, toScreen, lights, setMood, scene, glasses, house, lamp, tree, canvasTex, glowMat, indicators } from '../engine.js';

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
  episode: 'DRIVING TEST · PART 2', wordCaps: true,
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
    const parked = new Car('#30343a', { plate: 'PK64 CAR' });
    return { gary, drv, exm, ck, opp, parked };
  },
  frame(ctx) {
    const { O, t } = ctx; const g = O.gary;
    g.place(X1, gz(t), HN, VG * t); g.g.visible = true; g.brake(false);
    setMood('day', V(X1, 0, gz(t))); scene.fog.near = 60; scene.fog.far = 290;
    g.glass.opacity = 0.3; if (g.cabin) g.cabin.intensity = 0;
    O.drv.expr('neutral'); O.drv.headG.rotation.set(0, 0, 0); O.drv.headG.visible = true;
    O.exm.expr('neutral'); O.exm.headG.rotation.set(0, 0, 0);
    O.opp.forEach(c => c.g.visible = false); O.ck.winM.opacity = 0.7; O.parked.g.visible = false; O.gary.g.rotation.x = 0; O.exm.shL.rotation.set(-0.85, 0, -0.12); O.ck.indL(ctx.t, false); O.ck.indR(ctx.t, false); O.exm.g.visible = true; O.stub = false; O.drv.g.visible = true;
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
  C.nav = new THREE.Group(); C.nav.position.set(0.02, 1.15, 0.5); C.nav.rotation.x = 0.35; g.add(C.nav);
  sbox(0.17, 0.11, 0.025, 0.01, mat('#15171b', { r: .4 }), V(0, 0, 0), C.nav);
  const navT = canvasTex(320, 200, (q, w, h) => { q.fillStyle = '#e9efe6'; q.fillRect(0, 0, w, h); q.fillStyle = '#ffffff'; q.fillRect(150, 0, 34, h); q.fillRect(0, 70, 160, 30); q.fillRect(184, 130, w, 26);
    q.strokeStyle = '#2f7cf6'; q.lineWidth = 14; q.lineCap = 'round'; q.lineJoin = 'round'; q.beginPath(); q.moveTo(167, h); q.lineTo(167, 85); q.lineTo(40, 85); q.stroke();
    q.fillStyle = '#2f7cf6'; q.beginPath(); q.moveTo(22, 85); q.lineTo(50, 65); q.lineTo(50, 105); q.closePath(); q.fill();
    q.fillStyle = '#1b2a3a'; q.fillRect(0, 0, w, 44); q.fillStyle = '#fff'; q.font = '800 28px "Inter Display",sans-serif'; q.fillText('↰ 200 m', 14, 32); q.font = '600 20px "Inter Display",sans-serif'; q.fillText('ETA 10:42', 200, 30); });
  const nv = new THREE.Mesh(new THREE.PlaneGeometry(0.155, 0.097), new THREE.MeshStandardMaterial({ map: navT, emissiveMap: navT, emissive: 0xffffff, emissiveIntensity: 0.7 })); nv.position.z = -0.0135; nv.rotation.y = Math.PI; C.nav.add(nv);
  C.indL = indicators(car, 1); C.indR = indicators(car, -1);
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
const SEGS = []; const S_ = f => SEGS.push(f);
// custom motion inside a segment: integrate a speed profile from the segment start
function run(ctx, O, vfn, xfn, hOff = 0) { const t0 = ctx.t - ctx.ts; let d = 0; for (let s = 0; s < ctx.ts; s += 1 / 60) d += vfn(s) / 60;
  const z = gz(t0) - d, x = xfn(ctx.ts); const x2 = xfn(ctx.ts + 0.1), v = Math.max(0.5, vfn(ctx.ts)); O.gary.place(x, z, HN - Math.atan2(x2 - x, v * 0.1) * 1 + hOff, VG * t0 + d); return { z, x, v }; }
const tagsY = { y: 470 };
// 0 hook
S_((ctx, S, O) => { const { ts } = ctx; oncoming(O, ctx.t); SHOT.chase(O, ts);
  ctx.tag('DRIVING TEST · PART 2', 0.1, ctx.word('out') - 0.2, { col: 'yellow' }); ctx.tag('OUT ON THE ROAD', ctx.word('out') - 0.2, 99, { col: 'green' }); });
// 1 directions
S_((ctx, S, O) => { const { ts } = ctx; O.exm.headG.rotation.y = -0.42 * smooth(seg(ts, 0.8, 1.2)); SHOT.twoShot(O);
  ctx.tag('NORMAL DRIVING', 0.1, ctx.word('directions') - 0.4, { col: 'yellow' }); ctx.tag('EXAMINER GIVES DIRECTIONS', ctx.word('directions') - 0.4, ctx.word('take') - 0.1, { col: 'green' });
  ctx.tag('"TAKE THE NEXT ROAD ON THE LEFT"', ctx.word('take') - 0.1, 99, { col: 'yellow' }); });
// 2 pull over + move off
S_((ctx, S, O) => { const { ts, t } = ctx; const tp = ctx.word('pull') - 0.3, tm = ctx.word('move') - 0.3, tmi = ctx.word('mirrors') - 0.3, tg = ctx.word('then', 1) - 0.1;
  const vf = s => s < tp ? VG : s < tp + 3.6 ? VG * (1 - smooth((s - tp) / 3.6)) : s < tg ? 0 : VG * 0.8 * smooth(seg(s, tg, tg + 3));
  const xf = s => lerp(X1, -2.55, smooth(seg(s, tp + 0.3, tp + 3.4))) + (s > tg ? lerp(0, X1 + 2.55, smooth(seg(s, tg + 0.4, tg + 2.6))) : 0);
  run(ctx, O, vf, xf); O.gary.brake(ts > tp + 1 && ts < tg); O.ck.indL(t, ts > tp - 0.8 && ts < tp + 3.6); O.ck.indR(t, ts > tm && ts < tg + 2.4);
  O.drv.headG.rotation.y = -1.1 * smooth(seg(ts, tmi + 0.6, tmi + 1.0)) * (1 - smooth(seg(ts, tg - 0.3, tg + 0.1)));
  if (ts < tmi) cam(W(O, -2.7, 3.4, 9.5), W(O, 0.3, 0.6, -2), 42); else if (ts < tg) SHOT.gary(O); else cam(W(O, -2.7, 3.4, 9.5), W(O, 0.3, 0.6, -2), 42);
  ctx.tag('PULL OVER', tp, tm, { col: 'green' }); ctx.tag('MOVE OFF SAFELY', tm, tmi, { col: 'green' }); ctx.tag('MIRRORS', tmi, tmi + 0.7, { col: 'yellow' });
  ctx.tag('BLIND SPOT', tmi + 0.7, tg, { col: 'yellow' }); ctx.tag('THEN GO', tg, 99, { col: 'green' }); });
// 3 hill start / pull out from behind a parked car
S_((ctx, S, O) => { const { ts, t } = ctx; const tpk = ctx.word('parked') - 0.6; const t0 = ctx.t - ctx.ts;
  O.parked.place(-2.55, gz(t0) - 6.8, HN, 0); O.parked.g.visible = true;
  const tg = 1.2; const vf = s => s < tg ? 0 : 6 * smooth(seg(s, tg, tg + 2));
  const xf = s => { const d0 = Math.max(0, s - tg); return lerp(-2.55, X1 + 0.1, smooth(seg(s, tg + 0.3, tg + 2.2))); };
  run(ctx, O, vf, xf); O.ck.indR(t, ts < tg + 1.6); O.drv.headG.rotation.y = ts < tg ? -1.0 : 0;
  cam(W(O, -2.9, 3.6, -8), W(O, 0.4, 0.6, 4.5), 42);
  ctx.tag('HILL START', ctx.word('hill') - 0.2, tpk, { col: 'yellow' }); ctx.tag('OR BEHIND A PARKED CAR', tpk, 99, { col: 'green' }); });
// 4 show me question
S_((ctx, S, O) => { const { ts } = ctx; const tw = ctx.word('windscreen') - 0.4; S.sprayF = ts > tw && ts < tw + 1 ? ts : -1; S.wf = sweep(ts, tw + 0.45, 3, 1.1); S.dF = ts < tw ? 0 : lerp(1, 0, seg(ts, tw + 0.6, tw + 3.7));
  if (ts < tw - 0.2) SHOT.twoShot(O); else SHOT.front(O);
  ctx.tag('"SHOW ME" QUESTION', ctx.word('show') - 0.2, tw, { col: 'yellow' }); ctx.tag('E.G. WASH THE WINDSCREEN', tw, ctx.word('safe') - 0.6, { col: 'green' }); ctx.tag('ONLY WHEN SAFE', ctx.word('safe') - 0.6, 99, { col: 'red' }); });
// 5 independent driving: sat nav / signs / both
S_((ctx, S, O) => { const { ts } = ctx; const tn = ctx.word('sat') - 0.3, tsg = ctx.word('signs') - 0.4, tb = ctx.word('both') - 0.3, tx = ctx.word('examiner') - 0.3, to = ctx.word('own') - 0.6;
  if (ts < tsg || ts > tx) { O.ck.navOn = true; O.drv.g.visible = ts < tx ? true : true; cam(W(O, -0.28, 1.32, -0.18), W(O, 0.02, 1.13, 0.5), 30); } else cam(W(O, 2.6, 2.2, 9), W(O, 0, 1.5, -4), 40);
  ctx.tag('INDEPENDENT DRIVING', 0.1, tn, { col: 'yellow' }); ctx.tag('FOLLOW A SAT NAV', tn, tsg, { col: 'green' }); ctx.tag('OR ROAD SIGNS', tsg, tb, { col: 'green' }); ctx.tag('OR BOTH', tb, tx, { col: 'green' });
  ctx.tag('EXAMINER SETS IT UP', tx, to, { col: 'yellow' }); ctx.tag("YOU CAN'T USE YOUR OWN", to, 99, { col: 'red' }); });
// 6 wrong way? doesn't matter
S_((ctx, S, O) => { const { ts } = ctx; oncoming(O, ctx.t); const tw = ctx.word('matter') - 0.6, ta = ctx.word('not') - 0.2;
  if (ts < tw) { O.drv.expr('shock'); SHOT.gary(O); } else cam(W(O, -5.5, 10 + ts * 0.3, -15 - ts * 0.4), W(O, 0, 0, 10), 40);
  ctx.tag('WRONG WAY?', ctx.word('wrong') - 0.3, tw, { col: 'yellow' }); ctx.tag("FINE, IF YOU DRIVE SAFELY", tw, ta, { col: 'green', y: 580 }); ctx.tag('NOT SURE? ASK', ta, 99, { col: 'green' }); });
// 7 emergency stop
S_((ctx, S, O) => { const { ts } = ctx; const tr = ctx.word('raises') - 0.3, tsx = ctx.word('stop', 1) - 0.25;
  const vf = s => s < tsx + 0.35 ? VG : VG * Math.max(0, 1 - (s - tsx - 0.35) / 1.9);
  const r = run(ctx, O, vf, () => X1); const braking = ts > tsx + 0.35 && ts < tsx + 3.2; O.gary.brake(braking);
  O.gary.g.rotation.x = braking ? 0.028 * Math.sin(Math.PI * clamp01((ts - tsx - 0.35) / 2.4)) : 0;
  O.exm.shL.rotation.set(-2.5 * smooth(seg(ts, tr, tr + 0.4)), 0, -0.2);
  if (ts < tsx) SHOT.twoShot(O); else cam(W(O, 4.2, 1.2, 1.5), W(O, 0, 0.8, 0.5), 38);
  ctx.tag('EMERGENCY STOP', ctx.word('emergency') - 0.4, tr, { col: 'red' }); ctx.tag('HAND UP + "STOP!"', tr, tsx + 1.2, { col: 'yellow' }); ctx.tag('QUICK, BUT UNDER CONTROL', tsx + 1.2, 99, { col: 'green' }); });
// 8 examiner checks behind first
S_((ctx, S, O) => { const { ts } = ctx; O.exm.headG.rotation.y = 1.1; cam(W(O, 0.6, 2.0, -6.5), W(O, 0, 0.9, -30), 42);
  ctx.tag('ROAD BEHIND? CLEAR', 0.2, ctx.word('examiner') - 0.2, { col: 'green' }); ctx.tag('EXAMINER CHECKS FIRST', ctx.word('examiner') - 0.2, 99, { col: 'yellow' }); });
// 9 outro
S_((ctx, S, O) => { const { ts } = ctx; oncoming(O, ctx.t); cam(W(O, 1.0, 2.0 + ts * 0.9, -8 - ts * 0.6), W(O, 0, 1.0, 3), 40);
  ctx.tag('PART 3: REVERSING + YOUR RESULT', ctx.word('three') - 0.3, ctx.word('follow') - 0.1, { col: 'yellow' }); ctx.tag('FOLLOW FOR PART 3', ctx.word('follow') - 0.1, 99, { col: 'green', y: 1420 }); });

VIDEO.segs = SEGS.map(f => ({ update(ctx) { const S = fresh(); f(ctx, S, ctx.O); apply(ctx.O, S, ctx); } }));

// oncoming traffic in the far lane, wrapped in a 520 m window around Gary (ends in thick fog)
function oncoming(O, t) { const g = gz(t); O.opp.forEach((c, i) => { const rel = ((t * 24.5 + i * 173) % 520) - 260; c.place(1.75, g + rel, 0, t * 13.3); c.g.visible = true; }); }

// highlight ring around a control (car-local point)
function ringAt(ctx, O, p, from, to = 99, col = '#3cf07a') { if (ctx.ts < from || ctx.ts > to) return; const s = toScreen(O.gary.world(p.x, p.y, p.z)); if (s.z > 1) return; const k = easeOut(seg(ctx.ts, from, from + 0.3));
  ctx.html(`<div style="position:absolute;left:${s.x}px;top:${s.y}px;width:220px;height:220px;margin:-110px 0 0 -110px;border:9px solid ${col};border-radius:50%;transform:scale(${1.5 - 0.5 * k});opacity:${k}"></div>`); }
