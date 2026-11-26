// Show Me Tell Me — Part 2: 'tell me' questions 1–7. Test-centre car park, Gary's car parked in a bay facing +z at the origin.
import { THREE, V, lerp, seg, easeOut, smooth, mat, box, sbox, sph, cyl, Car, HERO, Person, addFace, hoodie, makeSeated,
  cam, toScreen, lights, setMood, scene, glasses, tree, lamp, house, canvasTex, glowMat, indicators } from '../engine.js';

const clamp01 = k => Math.min(1, Math.max(0, k));
function dyn(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, g: c.getContext('2d'), t, key: '' }; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const Y = V(0, 1, 0);
function setSeg(m, a, b, r) { const d = b.clone().sub(a); const len = d.length(); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Y, d.normalize()); m.scale.set(r, len, r); }

function drawCluster(D, S) {
  const key = [S.abs ? 1 : 0, S.ind ? 1 : 0].join(); if (D.key === key) return; D.key = key; const g = D.g, w = D.c.width, h = D.c.height;
  g.fillStyle = '#07080a'; g.fillRect(0, 0, w, h);
  for (const [cx, val, max, lab] of [[110, 0, 140, 'MPH'], [402, 0.8, 7, 'RPM']]) {
    g.strokeStyle = '#3c4450'; g.lineWidth = 6; g.beginPath(); g.arc(cx, 112, 86, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
    g.strokeStyle = '#d8dee8'; g.lineWidth = 3; for (let i = 0; i <= 7; i++) { const a = Math.PI * 0.75 + i / 7 * Math.PI * 1.5; g.beginPath(); g.moveTo(cx + Math.cos(a) * 72, 112 + Math.sin(a) * 72); g.lineTo(cx + Math.cos(a) * 84, 112 + Math.sin(a) * 84); g.stroke(); }
    const a = Math.PI * 0.75 + val / max * Math.PI * 1.5; g.strokeStyle = '#ff5a2a'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx, 112); g.lineTo(cx + Math.cos(a) * 74, 112 + Math.sin(a) * 74); g.stroke();
    g.fillStyle = '#d8dee8'; g.font = '700 22px "Inter Display",sans-serif'; g.textAlign = 'center'; g.fillText(lab, cx, 172); }
  g.fillStyle = '#11141a'; rr(g, 204, 40, 104, 150, 10); g.fill();
  // ABS warning lamp: (ABS) in a circle
  const col = S.abs ? '#ffb020' : '#1e2329'; g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 6;
  g.beginPath(); g.arc(256, 128, 34, 0, 7); g.stroke();
  g.beginPath(); g.arc(256, 128, 46, Math.PI * 0.72, Math.PI * 1.28); g.stroke(); g.beginPath(); g.arc(256, 128, 46, -Math.PI * 0.28, Math.PI * 0.28); g.stroke();
  g.font = '900 24px "Inter Display",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ABS', 256, 129);
  D.t.needsUpdate = true;
}
function bookTex() { return canvasTex(512, 340, (g, w, h) => { g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9d3c4'; g.fillRect(w / 2 - 3, 0, 6, h);
  g.fillStyle = '#1d2a3a'; g.font = '900 30px "Inter Display",sans-serif'; g.textAlign = 'center'; g.fillText('TYRE', w * 0.25, 52); g.fillText('PRESSURES', w * 0.25, 86);
  g.strokeStyle = '#1d2a3a'; g.lineWidth = 4; rr(g, 40, 120, 176, 90, 14); g.stroke(); g.beginPath(); g.moveTo(40, 165); g.lineTo(216, 165); g.stroke();
  g.font = '800 24px "Inter Display",sans-serif'; g.fillText('FRONT', w * 0.25, 152); g.fillText('REAR', w * 0.25, 197);
  g.fillStyle = '#8a96a6'; for (let i = 0; i < 6; i++) g.fillRect(48, 236 + i * 16, 160, 6);
  g.fillStyle = '#1d2a3a'; // car outline seen from above with tyres
  rr(g, 330, 40, 110, 230, 40); g.stroke(); g.fillRect(316, 80, 16, 44); g.fillRect(438, 80, 16, 44); g.fillRect(316, 190, 16, 44); g.fillRect(438, 190, 16, 44);
  g.fillStyle = '#8a96a6'; for (let i = 0; i < 3; i++) g.fillRect(300, 290 + i * 14, 180, 6); }); }
function treadTex() { return canvasTex(256, 1024, (g, w, h) => { g.fillStyle = '#3a3a3d'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#0a0a0b'; for (const x of [52, 104, 152, 204]) g.fillRect(x - 7, 0, 14, h);
  g.strokeStyle = '#0a0a0b'; g.lineWidth = 5; for (let y = 0; y < h; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(45, y + 10); g.moveTo(59, y + 6); g.lineTo(97, y + 16); g.moveTo(111, y); g.lineTo(145, y + 10); g.moveTo(159, y + 6); g.lineTo(197, y + 16); g.moveTo(211, y); g.lineTo(256, y + 10); g.stroke(); } }); }
function gaugeTex(v) { return canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#f2f2ee'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 8; g.stroke();
  g.lineWidth = 4; for (let i = 0; i <= 10; i++) { const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5; g.beginPath(); g.moveTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); g.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108); g.stroke(); }
  g.fillStyle = '#222'; g.font = '900 34px "Inter Display",sans-serif'; g.textAlign = 'center'; g.fillText('PSI', 128, 196); }); }

const VIDEO = {
  episode: 'SHOW ME TELL ME · PART 2', wordCaps: true,
  build() {
    lights('day');
    box(400, 0.02, 400, mat('#7fa36a', { r: 1 }), V(0, -0.6, 0), null, { cast: false });
    const tar = mat('#4a4e55', { r: .92 }), white = new THREE.MeshStandardMaterial({ color: '#ecece6', roughness: .6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    box(60, 0.16, 46, tar, V(0, -0.07, 4), null, { cast: false });
    // bays: row facing +z (cars nose out) behind z = -2.6 .. 2.6, bay lines every 2.8 m
    for (let i = -5; i <= 5; i++) box(0.1, 0.02, 5.0, white, V(i * 2.8 + 1.4, 0.015, 0.2), null, { cast: false });
    box(31, 0.02, 0.1, white, V(0, 0.015, -2.3), null, { cast: false });
    for (let i = -5; i <= 5; i++) box(0.1, 0.02, 5.0, white, V(i * 2.8 + 1.4, 0.015, 16.0), null, { cast: false });
    // test centre building behind the bays
    const wall = mat('#e7e2d8', { r: .9 }), win = mat('#2c3a4a', { r: .15, m: .3 });
    box(26, 4.2, 9, wall, V(0, 2.1, -9));
    box(27, 0.4, 10, mat('#5b5f66', { r: .8 }), V(0, 4.4, -9));
    for (let i = -4; i <= 4; i++) box(1.8, 1.3, 0.1, win, V(i * 2.8, 2.4, -4.47), null, { cast: false });
    box(1.6, 2.3, 0.12, mat('#2f5d46', { r: .5 }), V(9.8, 1.15, -4.46));
    const sign = canvasTex(1024, 160, (g, w, h) => { g.fillStyle = '#1f3e6e'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '900 96px "Inter Display",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DRIVING TEST CENTRE', w / 2, h / 2 + 4); });
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.25), new THREE.MeshStandardMaterial({ map: sign, roughness: .5 })); sm.position.set(0, 3.55, -4.43); scene.add(sm);
    // fence, trees, lamps, houses around
    for (let x = -30; x <= 30; x += 2.5) box(0.08, 1.4, 0.08, mat('#3d4d3a'), V(x, 0.7, 27));
    box(60, 0.06, 0.04, mat('#3d4d3a'), V(0, 1.3, 27));
    for (let i = 0; i < 9; i++) { tree(-28 + i * 7, 30 + (i % 2) * 3, 1.1); tree(-31, -14 + i * 5, 1.0); tree(31, -14 + i * 5, 1.0); }
    for (const x of [-12, 12]) lamp(x, 8, x < 0 ? Math.PI / 2 : -Math.PI / 2);
    for (let i = 0; i < 6; i++) house(-25 + i * 10, 40, Math.PI, { w: 8, d: 6, h: 5.4, col: ['#e2c9a6', '#d8b48f', '#efe3cf', '#c99b7a', '#e6d6bd', '#b9876a'][i], roof: ['#a65a46', '#6d5a50'][i % 2], chimney: i % 2 === 0 });
    // other cars in the bays
    const CARC = ['#9aa3ad', '#eceff1', '#30343a', '#a51c30', '#6b7b52', '#2f5d8a'];
    [-4, -2, -1, 2, 3, 5].forEach((b, i) => { const c = new Car(CARC[i], { plate: 'TC' + (60 + i) + ' CAR' }); c.place(b * 2.8, 0, 0, 0); });
    [-3, 0, 4].forEach((b, i) => { const c = new Car(CARC[(i + 3) % 6], { plate: 'TC' + (70 + i) + ' CAR' }); c.place(b * 2.8, 16, Math.PI, 0); });

    // Gary + examiner
    const gary = new Car(HERO, { interior: true });
    const drv = addFace(hoodie(makeSeated(gary, new Person({ shirt: '#d62828', pants: '#2c3550', hair: '#3a2a1e', skin: '#c98d5e' }), -0.4, 0.1)));
    drv.shL.rotation.set(-1.05, 0, 0); drv.shR.rotation.set(-1.05, 0, 0);
    const exm = glasses(addFace(makeSeated(gary, new Person({ shirt: '#2d3e5c', pants: '#4a4f57', hair: '#9b9b98', skin: '#e9b98c' }), 0.4, 0.06), { brow: '#77736d' }), '#1b1b1f');
    exm.shL.rotation.set(-0.85, 0, -0.12); exm.shR.rotation.set(-0.85, 0, 0.12);
    const clip = box(0.25, 0.014, 0.32, mat('#7a5a3a', { r: .7 }), V(0.4, 0.89, 0.12), gary.g); clip.rotation.x = -0.45;
    box(0.21, 0.004, 0.25, mat('#f4f4f0'), V(0, 0.01, 0.01), clip);
    // Gary standing (for walking round the car)
    const walker = addFace(hoodie(new Person({ shirt: '#d62828', pants: '#2c3550', hair: '#3a2a1e', skin: '#c98d5e' })));
    const C = {};
    // cluster behind a lowered wheel (same layout as Part 1)
    gary.wheelG.position.y = 0.93;
    C.cl = dyn(512, 230); const clm = new THREE.MeshStandardMaterial({ map: C.cl.t, emissiveMap: C.cl.t, emissive: 0xffffff, emissiveIntensity: 0.85, roughness: .4 });
    const cl = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.135), clm); cl.position.set(-0.4, 1.01, 0.3345); cl.rotation.y = Math.PI; gary.g.add(cl);
    // owner's manual in Gary's hands
    C.book = new THREE.Group(); gary.g.add(C.book); C.book.position.set(-0.4, 0.97, 0.16); C.book.rotation.x = -0.95;
    box(0.31, 0.012, 0.21, mat('#1d2a3a', { r: .6 }), V(0, -0.008, 0), C.book);
    const bp = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.2), new THREE.MeshStandardMaterial({ map: bookTex(), roughness: .8 })); bp.rotation.x = -Math.PI / 2; bp.rotation.z = Math.PI; bp.position.y = 0.001; C.book.add(bp);
    // head restraint we can move (hide the stock one on the driver's side)
    gary.g.children.forEach(c => { if (Math.abs(c.position.x + 0.4) < 0.01 && Math.abs(c.position.y - 1.38) < 0.01 && Math.abs(c.position.z + 0.66) < 0.01) c.visible = false; });
    const seatM = mat('#3a3e46', { r: .9 });
    C.hr = sbox(0.28, 0.16, 0.1, 0.04, seatM, V(-0.4, 1.33, -0.42), gary.g);
    const pg = new THREE.CylinderGeometry(1, 1, 1, 8), pm = mat('#9aa1ab', { m: .6, r: .35 }); C.posts = [new THREE.Mesh(pg, pm), new THREE.Mesh(pg, pm)]; C.posts.forEach(p => gary.g.add(p));
    C.eye = box(0.012, 0.01, 0.62, new THREE.MeshBasicMaterial({ color: '#3cf07a', toneMapped: false }), V(-0.4, 1.355, -0.25), gary.g, { cast: false });
    // front-left wheel: tread overlay, highlight band, gauge, valve cap
    const wFL = gary.wheels.find(h => h.parent.position.x > 0 && h.parent.position.z > 0).parent; C.wFL = wFL;
    C.tread = new THREE.Group(); wFL.add(C.tread);
    const tt = treadTex(); tt.wrapT = THREE.RepeatWrapping; tt.repeat.set(1, 1);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.347, 0.347, 0.19, 64, 1, true), new THREE.MeshStandardMaterial({ map: tt, roughness: .95 })); tr.rotation.z = Math.PI / 2; C.tread.add(tr);
    C.band = new THREE.Mesh(new THREE.CylinderGeometry(0.352, 0.352, 0.142, 64, 1, true), new THREE.MeshBasicMaterial({ color: '#3cf07a', transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); C.band.rotation.z = Math.PI / 2; C.tread.add(C.band);
    C.depth = new THREE.Group(); wFL.add(C.depth); C.depth.position.set(0.0, 0.25, 0.25);
    cyl(0.006, 0.006, 0.12, mat('#c7cbd2', { m: .8, r: .3 }), V(0, 0.06, 0), C.depth, { seg: 8 }); sbox(0.04, 0.12, 0.03, 0.01, mat('#e8b400', { r: .5 }), V(0, 0.16, 0), C.depth);
    C.depth.rotation.x = Math.PI / 4;
    C.gauge = new THREE.Group(); wFL.add(C.gauge); C.gauge.position.set(0.15, 0.16, 0);
    cyl(0.014, 0.014, 0.12, mat('#c7cbd2', { m: .8, r: .3 }), V(0.06, 0, 0), C.gauge, { rot: [0, 0, Math.PI / 2], seg: 10 });
    cyl(0.05, 0.05, 0.03, mat('#2a2d32', { r: .5 }), V(0.13, 0, 0), C.gauge, { rot: [0, 0, Math.PI / 2], seg: 24 });
    const gd = new THREE.Mesh(new THREE.CircleGeometry(0.045, 32), new THREE.MeshStandardMaterial({ map: gaugeTex(), roughness: .5 })); gd.position.set(0.146, 0, 0); gd.rotation.y = Math.PI / 2; C.gauge.add(gd);
    C.needle = box(0.004, 0.034, 0.004, mat('#d01818'), V(0.149, 0, 0), C.gauge); C.needle.geometry.translate(0, 0.017, 0);
    C.cap = cyl(0.009, 0.009, 0.02, mat('#16181b', { r: .5 }), V(0.15, 0.16, 0), wFL, { rot: [0, 0, Math.PI / 2], seg: 10 });
    C.fill = new THREE.PointLight('#ffffff', 0, 6, 1.5); C.fill.position.set(2.2, 1.2, 2.8); gary.g.add(C.fill);
    // indicators (left side) and glows
    C.indL = indicators(gary, 1); C.indR = indicators(gary, -1);
    C.glow = [-0.58, 0.58].map(x => { const s = new THREE.Sprite(glowMat()); s.scale.set(0.9, 0.6, 1); s.position.set(x, 0.78, 2.26); gary.g.add(s); return s; });
    return { gary, drv, exm, walker, C };
  },
  frame(ctx) {
    const { O } = ctx; const g = O.gary;
    g.place(0, 0, 0, 0); g.g.rotation.x = 0; g.g.visible = true; g.brake(false); g.lightsOn(false); g.tail.emissiveIntensity = 0.25;
    setMood('day', V(0, 0, 2)); scene.fog.near = 60; scene.fog.far = 260;
    g.glass.opacity = 0.3; if (g.cabin) g.cabin.intensity = 0;
    O.drv.g.visible = true; O.drv.headG.visible = true; O.C.fill.intensity = 0; O.drv.expr('neutral'); O.drv.headG.rotation.set(0, 0, 0); O.exm.g.visible = true; O.exm.expr('neutral'); O.exm.headG.rotation.set(0, 0, 0);
    O.walker.g.visible = false; const C = O.C;
    C.book.visible = false; C.band.visible = false; C.depth.visible = false; C.gauge.visible = false; C.cap.visible = true; C.eye.visible = false; C.tread.rotation.x = 0;
    C.wFL.rotation.y = 0; C.glow.forEach(s => s.visible = false); C.indL(ctx.t, false); C.indR(ctx.t, false);
    setHR(O, 1.33, -0.42); drawCluster(C.cl, { abs: false });
  },
  segs: [],
};
export default VIDEO;

function setHR(O, y, z) { const C = O.C; C.hr.position.set(-0.4, y, z); [-0.08, 0.08].forEach((dx, i) => setSeg(C.posts[i], V(-0.4 + dx, y - 0.07, z - 0.01), V(-0.4 + dx, 1.3, -0.62), 0.007)); }
// Gary walking along a loop round the car (car at origin, 1.25 m clear of the body)
const LOOP = [V(-1.35, 0, 0.3), V(-1.35, 0, 3.0), V(1.35, 0, 3.0), V(1.35, 0, -3.0), V(-1.35, 0, -3.0), V(-1.35, 0, 0.3)];
function walkAt(O, d) { const P = LOOP; let k = 0; while (k < P.length - 2 && d > P[k].distanceTo(P[k + 1])) { d -= P[k].distanceTo(P[k + 1]); k++; }
  const a = P[k], b = P[k + 1], L = a.distanceTo(b), u = Math.min(1, d / L); const p = a.clone().lerp(b, u); const h = Math.atan2(b.x - a.x, b.z - a.z);
  O.walker.g.visible = true; O.walker.at(p.x, p.z, h).walk(d * 4.2 + k * 3); O.drv.g.visible = false;
  O.walker.headG.rotation.y = (k === 1 || k === 3) ? 0.7 : 0.4; return p; }
const loopLen = i => { let s = 0; for (let k = 0; k < i; k++) s += LOOP[k].distanceTo(LOOP[k + 1]); return s; };

const W = (O, x, y, z) => O.gary.world(x, y, z);
const SHOT = {
  wide: (O, ts) => cam(V(9 - ts * 0.4, 4.2 - ts * 0.1, 14 - ts * 0.3), V(0, 0.8, 0), 40),
  twoShot: (O) => { O.gary.glass.opacity = 0.12; cam(W(O, 0, 1.38, 2.35), W(O, 0, 1.24, -0.3), 40); },
  examiner: (O) => { O.gary.glass.opacity = 0.12; cam(W(O, 0.05, 1.3, 2.5), W(O, 0.38, 1.3, -0.15), 30); },
  gary: (O) => { O.gary.glass.opacity = 0.12; cam(W(O, -0.3, 1.5, 2.7), W(O, -0.4, 1.25, -0.1), 32); },
  sideTrack: (O) => cam(W(O, 4.2, 1.1, 0.6), W(O, 0, 0.7, 0.4), 36),
  frontLow: (O) => cam(W(O, 1.2, 0.75, 6.4), W(O, 0, 0.75, 0), 36),
  book: (O) => { O.exm.g.visible = false; O.gary.cabin.intensity = 2.0; O.drv.headG.visible = false; cam(W(O, -0.18, 1.42, -0.22), W(O, -0.4, 0.97, 0.16), 36); },
  tyre: (O) => { O.C.fill.intensity = 6; cam(W(O, 2.5, 0.75, 2.5), W(O, 0.95, 0.42, 1.36), 30); },
  tread: (O) => { O.C.fill.intensity = 6; cam(W(O, 1.9, 0.6, 2.9), W(O, 0.92, 0.36, 1.5), 28); },
  profile: (O) => { O.exm.g.visible = false; O.gary.cabin.intensity = 1.6; cam(W(O, 0.45, 1.38, 0.3), W(O, -0.42, 1.3, -0.38), 48); },
  cluster: (O) => { O.drv.g.visible = false; O.gary.cabin.intensity = 2.2; cam(W(O, -0.4, 1.2, -0.15), W(O, -0.4, 1.01, 0.334), 30); },
  front34: (O) => cam(V(2.6, 1.6, 8.6), V(-0.3, 0.8, 1.2), 44),
  rear34: (O) => cam(V(-2.6, 1.7, -8.4), V(0.2, 0.8, -1.0), 44),
};

const SEGS = []; const S_ = f => SEGS.push(f);
function question(n, topicWord, topic, preview) {
  S_((ctx, O) => { const { ts } = ctx; const tp = ctx.word(topicWord) - 0.25;
    if (ts < tp) { O.exm.headG.rotation.y = -0.42 * smooth(seg(ts, 0, 0.4)); SHOT.examiner(O); } else preview(O, ctx);
    ctx.tag('TELL ME ' + n, 0.05, 99, { col: 'yellow', y: 470 }); ctx.tag(topic, tp, 99, { col: 'green', y: 580 }); });
}
// 0 hook
S_((ctx, O) => { const { ts } = ctx; const tf = ctx.word('fourteen') - 0.3;
  if (ts < tf) SHOT.wide(O, ts); else { SHOT.twoShot(O); ctx.label('GARY', W(O, -0.4, 1.66, -0.15), tf + 0.1, 99, { bg: '#1f6bff' }); ctx.label('EXAMINER', W(O, 0.4, 1.66, -0.15), tf + 0.3, 99, { bg: '#3a3f47' }); }
  ctx.tag('BEFORE YOU DRIVE', ctx.word('before') - 0.1, ctx.word('tell') - 0.1, { col: 'yellow' }); ctx.tag('"TELL ME" QUESTION', ctx.word('tell') - 0.1, tf, { col: 'yellow' });
  ctx.tag('14 QUESTIONS', tf, ctx.word('seven') - 0.2, { col: 'yellow' }); ctx.tag('PART 2: THE FIRST 7', ctx.word('seven') - 0.2, 99, { col: 'green' }); });
// 1 Q1
question(1, 'brakes', 'BRAKES', O => SHOT.frontLow(O));
// 2 A1 brakes: test as you set off, stop straight
S_((ctx, O) => { const { ts } = ctx; const t0 = ctx.word('set') - 0.3, tb = ctx.word('pull') - 0.7;
  const v = ts < t0 ? 0 : ts < tb ? 2.2 * smooth(seg(ts, t0, t0 + 1.0)) : 2.2 * (1 - clamp01((ts - tb) / 1.1));
  // integrate distance analytically-ish (small steps)
  let d = 0; for (let s = t0; s < ts; s += 1 / 60) { const vv = s < tb ? 2.2 * smooth(seg(s, t0, t0 + 1.0)) : 2.2 * (1 - clamp01((s - tb) / 1.1)); d += vv / 60; }
  O.gary.place(0, d, 0, d); const braking = ts > tb && ts < tb + 1.6; O.gary.brake(braking); O.gary.g.rotation.x = braking ? 0.018 * Math.sin(Math.PI * clamp01((ts - tb) / 1.5)) : 0;
  if (ts < t0) SHOT.gary(O); else if (ts < tb) SHOT.sideTrack(O); else cam(V(0.4, 1.0, d + 7.5), V(0, 0.75, d), 34);
  ctx.tag('NOT SPONGY OR SLACK', ctx.word('spongy') - 0.2, t0, { col: 'green' }); ctx.tag('TEST AS YOU SET OFF', t0 + 0.2, tb, { col: 'green' }); ctx.tag("SHOULDN'T PULL TO ONE SIDE", tb + 0.2, 99, { col: 'green' }); });
// 3 Q2
question(2, 'pressures', 'TYRE PRESSURES', O => SHOT.tyre(O));
// 4 A2
S_((ctx, O) => { const { ts } = ctx; const C = O.C; const tg = ctx.word('gauge') - 0.6, tc = ctx.word('cold') - 0.4, tsp = ctx.word('spare') - 0.4, tcap = ctx.word('caps') - 0.6;
  if (ts < tg) { C.book.visible = true; SHOT.book(O); }
  else { SHOT.tyre(O); const on = ts < tsp; C.gauge.visible = on; C.cap.visible = !on || ts < tg + 0.25;
    C.gauge.position.x = 0.15 + 0.12 * (1 - smooth(seg(ts, tg, tg + 0.5))); C.needle.rotation.x = -(-2.2 + 3.2 * smooth(seg(ts, tg + 0.6, tg + 1.4)));
    if (ts > tsp) { C.cap.visible = ts > tcap; C.cap.rotation.x = ts * 9; C.cap.position.x = 0.15 + 0.04 * (1 - smooth(seg(ts, tcap, tcap + 0.6))); } }
  ctx.tag("MANUFACTURER'S GUIDE", ctx.word('guide') - 0.4, tg, { col: 'green' }); ctx.tag('RELIABLE PRESSURE GAUGE', tg + 0.2, tc, { col: 'green' });
  ctx.tag('CHECK WHEN TYRES ARE COLD', tc, tsp, { col: 'yellow' }); ctx.tag('SPARE TYRE + VALVE CAPS', tsp, 99, { col: 'green' }); });
// 5 Q3
question(3, 'restraint', 'HEAD RESTRAINT', O => SHOT.profile(O));
// 6 A3
S_((ctx, O) => { const { ts } = ctx; const C = O.C; const te = ctx.word('eyes') - 0.7, tr = ctx.word('ears') - 0.3, tc = ctx.word('close') - 0.5;
  const y = lerp(1.17, 1.33, smooth(seg(ts, te, te + 0.9))), z = lerp(-0.53, -0.42, smooth(seg(ts, tc, tc + 0.8)));
  setHR(O, y, z); C.eye.visible = ts > te - 0.1 && ts < tc + 1.2; SHOT.profile(O);
  ctx.tag('RIGID PART AT EYE LEVEL', te + 0.2, tr, { col: 'green' }); ctx.tag('OR TOP OF THE EARS', tr, tc, { col: 'green' }); ctx.tag('CLOSE TO YOUR HEAD', tc + 0.2, 99, { col: 'green' }); });
// 7 Q4
question(4, 'tyres', 'TREAD + CONDITION', O => { O.C.wFL.rotation.y = 0.45; SHOT.tread(O); });
// 8 A4
S_((ctx, O) => { const { ts } = ctx; const C = O.C; C.wFL.rotation.y = 0.45; const tm = ctx.word('millimetres') - 0.6, tq = ctx.word('quarters') - 0.9, tr = ctx.word('round') - 0.4;
  C.depth.visible = ts > tm && ts < tq; C.depth.position.y = 0.25 + 0.05 * (1 - smooth(seg(ts, tm, tm + 0.5)));
  C.band.visible = ts > tq; C.tread.rotation.x = ts > tr ? -(ts - tr) * 1.3 : 0; SHOT.tread(O);
  ctx.tag('NO CUTS OR BULGES', ctx.word('cuts') - 0.2, tm, { col: 'green' }); ctx.tag('1.6MM MINIMUM TREAD', tm + 0.2, tq, { col: 'yellow' });
  ctx.tag('CENTRAL 3/4', tq + 0.2, tr, { col: 'green' }); ctx.tag('ALL THE WAY ROUND', tr, 99, { col: 'green' }); });
// 9 Q5
question(5, 'headlights', 'HEADLIGHTS + TAIL LIGHTS', O => SHOT.front34(O));
// 10 A5
S_((ctx, O) => { const { ts } = ctx; const C = O.C; const tsw = ctx.word('switch') - 0.2, tw = ctx.word('walk') - 0.3;
  const on = ts > tsw + 0.2; O.gary.lightsOn(on); C.glow.forEach(s => s.visible = on); O.gary.tail.emissiveIntensity = on ? 1.3 : 0.25;
  if (ts < tw) { if (ts < tsw + 1.2) SHOT.frontLow(O); else SHOT.front34(O); }
  else { const d = loopLen(1) - 0.6 + (ts - tw) * 1.35; walkAt(O, d); const p = walkAt(O, d); if (ts < tw + 1.6) SHOT.front34(O); else { walkAt(O, loopLen(3) - 1.8 + (ts - tw - 1.6) * 1.35); SHOT.rear34(O); } }
  ctx.tag('LIGHTS ON', tsw, tw, { col: 'green' }); ctx.tag('IGNITION ON IF NEEDED', ctx.word('ignition') - 0.2, tw, { col: 'yellow', y: 470 }); ctx.tag('WALK ROUND + LOOK', tw, 99, { col: 'green' }); });
// 11 Q6
question(6, 'brakes', 'ANTI-LOCK BRAKES (ABS)', O => SHOT.cluster(O));
// 12 A6
S_((ctx, O) => { const { ts } = ctx; const tw = ctx.word('warning') - 0.3; drawCluster(O.C.cl, { abs: ts > tw + 0.2 && Math.floor((ts - tw) * 2) % 4 !== 3 || ts > tw + 2.2 }); SHOT.cluster(O);
  ringAt(ctx, O, V(-0.4, 1.01, 0.334), tw + 0.2);
  ctx.tag('WARNING LIGHT', tw + 0.1, ctx.word('fault') - 0.1, { col: 'yellow' }); ctx.tag('= ABS FAULT', ctx.word('fault') - 0.1, 99, { col: 'red' }); });
// 13 Q7
question(7, 'indicators', 'INDICATORS', O => SHOT.front34(O));
// 14 A7
S_((ctx, O) => { const { ts, t } = ctx; const C = O.C; const tsw = ctx.word('switch') - 0.2, tw = ctx.word('walk') - 0.3;
  C.indL(t, ts > tsw + 0.2);
  if (ts < tw) SHOT.front34(O); else { walkAt(O, loopLen(2) + 0.4 + (ts - tw) * 1.35); SHOT.front34(O); }
  ctx.tag('SAME AS THE LIGHTS', 0.1, tsw, { col: 'yellow' }); ctx.tag('INDICATOR ON', tsw, tw, { col: 'green' }); ctx.tag('WALK ROUND + LOOK', tw, 99, { col: 'green' }); });
// 15 fault
S_((ctx, O) => { const { ts } = ctx; SHOT.twoShot(O); if (ts > ctx.word('fault') - 0.5) { O.exm.headG.rotation.x = 0.35; O.exm.expr('annoyed'); }
  ctx.tag('WRONG = 1 DRIVING FAULT', ctx.word('wrong') - 0.2, ctx.word('know') - 0.1, { col: 'red' }); ctx.tag('KNOW ALL 14', ctx.word('know') - 0.1, 99, { col: 'green' }); });
// 16 outro
S_((ctx, O) => { const { ts } = ctx; const tw = ctx.word('which') - 0.2;
  if (ts < tw) { SHOT.gary(O); O.drv.expr('smug'); } else cam(V(6 + ts * 0.2, 2.5 + ts * 0.8, 10 + ts * 0.5), V(0, 0.8, 0), 40);
  ctx.tag('PART 3: THE OTHER 7', ctx.word('three') - 0.2, ctx.word('bonnet') - 0.3, { col: 'yellow' }); ctx.tag('UNDER THE BONNET', ctx.word('bonnet') - 0.3, tw, { col: 'yellow' });
  ctx.tag('WHICH ONE WOULD CATCH YOU OUT?', tw, 99, { col: 'yellow' }); ctx.tag('FOLLOW FOR PART 3', ctx.word('follow') - 0.1, 99, { col: 'green', y: 1420 }); });

VIDEO.segs = SEGS.map(f => ({ update(ctx) { f(ctx, ctx.O); } }));

function ringAt(ctx, O, p, from, to = 99, col = '#3cf07a') { if (ctx.ts < from || ctx.ts > to) return; const s = toScreen(O.gary.world(p.x, p.y, p.z)); if (s.z > 1) return; const k = easeOut(seg(ctx.ts, from, from + 0.3));
  ctx.html(`<div style="position:absolute;left:${s.x}px;top:${s.y}px;width:220px;height:220px;margin:-110px 0 0 -110px;border:9px solid ${col};border-radius:50%;transform:scale(${1.5 - 0.5 * k});opacity:${k}"></div>`); }
