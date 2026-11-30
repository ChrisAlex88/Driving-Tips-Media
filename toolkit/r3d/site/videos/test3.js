// Driving Test Part 3: reversing manoeuvre + the result. Test-centre car park with a residential road beyond the fence.
import { THREE, V, lerp, seg, easeOut, smooth, mat, box, sbox, sph, cyl, Car, HERO, Person, addFace, hoodie, makeSeated,
  cam, toScreen, lights, setMood, scene, glasses, tree, lamp, house, canvasTex, glowMat, indicators, paint, kerb } from '../engine.js';

const clamp01 = k => Math.min(1, Math.max(0, k));
function dyn(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, g: c.getContext('2d'), t, key: '' }; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const Y = V(0, 1, 0);
function setSeg(m, a, b, r) { const d = b.clone().sub(a); const len = d.length(); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Y, d.normalize()); m.scale.set(r, len, r); }

function lampIcon(g, cx, cy, s, col, lines) { g.strokeStyle = col; g.lineWidth = s * 0.1; g.lineCap = 'round';
  g.beginPath(); g.moveTo(cx + s * 0.05, cy - s * 0.35); g.quadraticCurveTo(cx + s * 0.6, cy - s * 0.35, cx + s * 0.6, cy); g.quadraticCurveTo(cx + s * 0.6, cy + s * 0.35, cx + s * 0.05, cy + s * 0.35); g.closePath(); g.stroke();
  for (let i = 0; i < 4; i++) { const y = cy - s * 0.3 + i * s * 0.2; g.beginPath(); g.moveTo(cx - s * 0.08, y); g.lineTo(cx - s * 0.55, y + (lines === 'down' ? s * 0.16 : 0)); g.stroke(); } }
function drawCluster(D, S) {
  const key = [S.fog ? 1 : 0, S.main ? 1 : 0, S.dip ? 1 : 0].join(); if (D.key === key) return; D.key = key; const g = D.g, w = D.c.width, h = D.c.height;
  g.fillStyle = '#07080a'; g.fillRect(0, 0, w, h);
  for (const [cx, lab] of [[110, 'MPH'], [402, 'RPM']]) {
    g.strokeStyle = '#3c4450'; g.lineWidth = 6; g.beginPath(); g.arc(cx, 112, 86, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
    g.strokeStyle = '#d8dee8'; g.lineWidth = 3; for (let i = 0; i <= 7; i++) { const a = Math.PI * 0.75 + i / 7 * Math.PI * 1.5; g.beginPath(); g.moveTo(cx + Math.cos(a) * 72, 112 + Math.sin(a) * 72); g.lineTo(cx + Math.cos(a) * 84, 112 + Math.sin(a) * 84); g.stroke(); }
    const a = Math.PI * 0.75 + (lab === 'RPM' ? 0.12 : 0) * Math.PI * 1.5; g.strokeStyle = '#ff5a2a'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx, 112); g.lineTo(cx + Math.cos(a) * 74, 112 + Math.sin(a) * 74); g.stroke();
    g.fillStyle = '#d8dee8'; g.font = '700 22px "Inter Display",sans-serif'; g.textAlign = 'center'; g.fillText(lab, cx, 172); }
  g.fillStyle = '#11141a'; rr(g, 204, 40, 104, 150, 10); g.fill();
  if (S.main) lampIcon(g, 256, 115, 64, '#3a8dff', 'flat');
  else if (S.fog) { const c = '#ffb020'; g.strokeStyle = c; g.lineWidth = 6; g.lineCap = 'round'; // rear fog: lamp facing right, lines right, wavy line through
    g.beginPath(); g.moveTo(240, 92); g.quadraticCurveTo(206, 92, 206, 115); g.quadraticCurveTo(206, 138, 240, 138); g.closePath(); g.stroke();
    for (let i = 0; i < 3; i++) { const y = 100 + i * 15; g.beginPath(); g.moveTo(252, y); g.lineTo(296, y); g.stroke(); }
    g.beginPath(); for (let y = 84; y <= 148; y += 2) { const x = 270 + Math.sin((y - 84) / 64 * Math.PI * 2) * 6; y === 84 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
  else lampIcon(g, 256, 115, 64, S.dip ? '#2ee86b' : '#1e2329', 'down');
  D.t.needsUpdate = true;
}
function markTex(fluid, label) { return canvasTex(256, 320, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#222'; g.fillStyle = '#222'; g.lineWidth = 8;
  g.font = '900 40px "Inter Display",sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.beginPath(); g.moveTo(20, 90); g.lineTo(110, 90); g.stroke(); g.fillText('MAX', 124, 90);
  g.beginPath(); g.moveTo(20, 210); g.lineTo(110, 210); g.stroke(); g.fillText('MIN', 124, 210);
  if (label) { g.font = '900 30px "Inter Display",sans-serif'; g.fillText(label, 20, 290); } }); }
function stickTex() { return canvasTex(64, 512, (g, w, h) => { g.fillStyle = '#c9ccd1'; g.fillRect(0, 0, w, h); g.fillStyle = '#8a6a1e'; g.fillRect(0, 330, w, h - 330); // oil film from tip up to between marks
  g.fillStyle = '#1b1b1b'; g.fillRect(0, 260, w, 10); g.fillRect(0, 430, w, 10); g.fillStyle = '#5a5e64'; for (let y = 270; y < 430; y += 14) g.fillRect(8, y, w - 16, 3); }); }

const OX = -60; // pull-up-on-the-right happens further along the road
const VIDEO = {
  episode: 'DRIVING TEST · PART 3', wordCaps: true,
  build() {
    lights('day');
    box(500, 0.02, 400, mat('#7fa36a', { r: 1 }), V(0, -0.6, 0), null, { cast: false });
    const tar = mat('#4a4e55', { r: .92 }), white = new THREE.MeshStandardMaterial({ color: '#ecece6', roughness: .6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    box(60, 0.16, 46, tar, V(0, -0.07, 4), null, { cast: false });
    for (let i = -5; i <= 5; i++) box(0.1, 0.02, 5.0, white, V(i * 2.8 + 1.4, 0.015, 0.2), null, { cast: false });
    box(31, 0.02, 0.1, white, V(0, 0.015, -2.3), null, { cast: false });
    for (let i = -5; i <= 5; i++) box(0.1, 0.02, 5.0, white, V(i * 2.8 + 1.4, 0.015, 16.0), null, { cast: false });
    const wall = mat('#e7e2d8', { r: .9 }), win = mat('#2c3a4a', { r: .15, m: .3 });
    box(26, 4.2, 9, wall, V(0, 2.1, -9)); box(27, 0.4, 10, mat('#5b5f66', { r: .8 }), V(0, 4.4, -9));
    for (let i = -4; i <= 4; i++) box(1.8, 1.3, 0.1, win, V(i * 2.8, 2.4, -4.47), null, { cast: false });
    box(1.6, 2.3, 0.12, mat('#2f5d46', { r: .5 }), V(9.8, 1.15, -4.46));
    const sign = canvasTex(1024, 160, (g, w, h) => { g.fillStyle = '#1f3e6e'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '900 96px "Inter Display",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DRIVING TEST CENTRE', w / 2, h / 2 + 4); });
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.25), new THREE.MeshStandardMaterial({ map: sign, roughness: .5 })); sm.position.set(0, 3.55, -4.43); scene.add(sm);
    for (let x = -30; x <= 30; x += 2.5) box(0.08, 1.4, 0.08, mat('#3d4d3a'), V(x, 0.7, 27));
    box(60, 0.06, 0.04, mat('#3d4d3a'), V(0, 1.3, 27));
    for (let i = 0; i < 9; i++) { tree(-31, -14 + i * 4, 1.0); tree(31, -14 + i * 4, 1.0); }
    for (const x of [-12, 12]) lamp(x, 8, x < 0 ? Math.PI / 2 : -Math.PI / 2);
    // the road beyond the fence: runs along x, kerbs at z 28.5 / 35.5, centre line at 32
    box(260, 0.16, 7, mat('#3f434a', { r: .9 }), V(-40, -0.07, 32), null, { cast: false });
    for (let x = -168; x < 88; x += 6) box(3, 0.02, 0.12, white, V(x, 0.015, 32), null, { cast: false });
    kerb(-170, 28.5, 90, 28.5); kerb(-170, 35.5, 90, 35.5);
    box(260, 0.14, 2.2, mat('#b9b6ae', { r: .9 }), V(-40, 0.07, 36.7), null, { cast: false });
    box(260, 0.14, 1.4, mat('#b9b6ae', { r: .9 }), V(-40, 0.07, 27.8), null, { cast: false });
    for (let i = 0; i < 12; i++) house(-95 + i * 10, 41, Math.PI, { w: 8, d: 6, h: 5.4, col: ['#e2c9a6', '#d8b48f', '#efe3cf', '#c99b7a', '#e6d6bd', '#b9876a'][i % 6], roof: ['#a65a46', '#6d5a50'][i % 2], chimney: i % 2 === 0 });
    for (let i = 0; i < 6; i++) tree(-40 - i * 9, 25.5 - (i % 2), 0.9);
    for (const x of [-30, 10]) lamp(x, 37.6, Math.PI);
    // other cars in the bays (bay 0 and 1 free)
    const CARC = ['#9aa3ad', '#eceff1', '#30343a', '#a51c30', '#6b7b52', '#2f5d8a'];
    [-4, -2, -1, 2, 3, 5].forEach((b, i) => { const c = new Car(CARC[i], { plate: 'TC' + (60 + i) + ' CAR' }); c.place(b * 2.8, 0, 0, 0); });
    [-3, 0, 4].forEach((b, i) => { const c = new Car(CARC[(i + 3) % 6], { plate: 'TC' + (70 + i) + ' CAR' }); c.place(b * 2.8, 16, Math.PI, 0); });
    const parked = new Car('#a51c30', { plate: 'PK21 CAR' }); parked.place(0, 29.55, Math.PI / 2, 0);
    // bay highlight (bay 1: x 1.4..4.2, z -2.3..2.7)
    const hl = new THREE.Group(); scene.add(hl); const hm = new THREE.MeshBasicMaterial({ color: '#3cf07a', transparent: true, opacity: 0.9, depthWrite: false });
    box(2.8, 0.03, 0.16, hm, V(2.8, 0.03, -2.3), hl, { cast: false }); box(2.8, 0.03, 0.16, hm, V(2.8, 0.03, 2.7), hl, { cast: false });
    box(0.16, 0.03, 5.0, hm, V(1.4, 0.03, 0.2), hl, { cast: false }); box(0.16, 0.03, 5.0, hm, V(4.2, 0.03, 0.2), hl, { cast: false });
    const gary = new Car(HERO, { interior: true });
    const LP = gary.g.children.filter(c => c.isMesh && c.geometry.type === 'PlaneGeometry' && [0.24, 0.34].some(w => Math.abs(c.geometry.parameters.width - w) < 1e-3));
    const indL = indicators(gary, 1), indR = indicators(gary, -1);
    const rev = [-0.55, 0.55].map(x => { const s = new THREE.Sprite(glowMat()); s.material = s.material.clone(); s.material.color = new THREE.Color('#ffffff'); s.scale.set(0.55, 0.4, 1); s.position.set(x, 0.62, -2.32); gary.g.add(s); return s; });
    const drv = addFace(hoodie(makeSeated(gary, new Person({ shirt: '#d62828', pants: '#2c3550', hair: '#3a2a1e', skin: '#c98d5e' }), -0.4, 0.1)));
    drv.shL.rotation.set(-1.05, 0, 0); drv.shR.rotation.set(-1.05, 0, 0);
    const exm = glasses(addFace(makeSeated(gary, new Person({ shirt: '#2d3e5c', pants: '#4a4f57', hair: '#9b9b98', skin: '#e9b98c' }), 0.4, 0.06), { brow: '#77736d' }), '#1b1b1f');
    exm.shL.rotation.set(-0.85, 0, -0.12); exm.shR.rotation.set(-0.85, 0, 0.12);
    const clip = box(0.25, 0.014, 0.32, mat('#7a5a3a', { r: .7 }), V(0.4, 0.89, 0.12), gary.g); clip.rotation.x = -0.45;
    box(0.21, 0.004, 0.25, mat('#f4f4f0'), V(0, 0.01, 0.01), clip);
    const instrS = addFace(makeSeated(gary, new Person({ shirt: '#2f6b3a', pants: '#2c3550', hair: '#5a4632', skin: '#e0b088' }), -0.4, 0.05), { brow: '#4a3a2a' }); instrS.g.position.z -= 0.95; instrS.shL.rotation.set(-0.5, 0, 0); instrS.shR.rotation.set(-0.5, 0, 0);
    const walker = addFace(hoodie(new Person({ shirt: '#d62828', pants: '#2c3550', hair: '#3a2a1e', skin: '#c98d5e' })));
    const ped = addFace(new Person({ shirt: '#e0a020', pants: '#3a3f47', hair: '#2a2420', skin: '#8a5a3a' }), { brow: '#2a2420' });
    const C = {};
    gary.wheelG.position.y = 0.93;
    C.cl = dyn(512, 230); const clm = new THREE.MeshStandardMaterial({ map: C.cl.t, emissiveMap: C.cl.t, emissive: 0xffffff, emissiveIntensity: 0.85, roughness: .4 });
    const cl = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.135), clm); cl.position.set(-0.4, 1.01, 0.3345); cl.rotation.y = Math.PI; gary.g.add(cl);
    return { gary, drv, exm, instrS, walker, ped, LP, indL, indR, rev, hl, C };
  },
  frame(ctx) {
    const { O } = ctx; const g = O.gary;
    g.place(0, 0, 0, 0); g.g.visible = true; g.brake(false); g.lightsOn(false);
    setMood('day', V(0, 0, 10)); scene.fog.near = 80; scene.fog.far = 320;
    g.glass.opacity = 0.3; if (g.cabin) g.cabin.intensity = 0; g.wheelG.rotation.z = 0;
    O.drv.g.visible = true; O.drv.headG.rotation.set(0, 0, 0); O.drv.expr('neutral'); O.exm.g.visible = true; O.exm.headG.rotation.set(0, 0, 0); O.exm.expr('neutral');
    O.instrS.g.visible = false; O.walker.g.visible = false; O.ped.g.visible = false; O.LP.forEach(m => m.visible = true);
    O.indL(ctx.t, false); O.indR(ctx.t, false); O.rev.forEach(s => s.visible = false); O.hl.visible = false;
    g.wheels.forEach(h => { if (h.parent.position.z > 0) h.parent.rotation.y = 0; });
    drawCluster(O.C.cl, {});
  },
  segs: [],
};
export default VIDEO;

const W = (O, x, y, z) => O.gary.world(x, y, z);
const SEGS = []; const S_ = f => SEGS.push(f);
function along(P, d) { let k = 0; while (k < P.length - 2 && d > P[k].distanceTo(P[k + 1])) { d -= P[k].distanceTo(P[k + 1]); k++; }
  const a = P[k], b = P[k + 1], u = d / a.distanceTo(b); return a.clone().lerp(b, k === P.length - 2 ? u : Math.min(1, u)); }
const len = P => P.slice(1).reduce((s, p, i) => s + p.distanceTo(P[i]), 0);
const curve = (f, n = 48) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
// pose along a path; rev = car moves backwards along it (nose points against the travel)
function pose(O, P, d, rev = false) {
  d = Math.max(0, Math.min(len(P), d));
  const p = along(P, d), a = along(P, d - 0.3), b = along(P, d + 0.3);
  let h = Math.atan2(b.x - a.x, b.z - a.z); if (rev) h += Math.PI;
  const a2 = along(P, d + (rev ? -1.2 : 0.4)), b2 = along(P, d + (rev ? -0.4 : 1.2));
  const h2 = Math.atan2(b2.x - a2.x, b2.z - a2.z) + (rev ? Math.PI : 0);
  let dh = h2 - h; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
  O.gary.place(p.x, p.z, h, rev ? -d : d);
  O.gary.wheels.forEach(w => { if (w.parent.position.z > 0) w.parent.rotation.y = Math.max(-0.55, Math.min(0.55, dh * 2.2)); });
  O.gary.wheelG.rotation.z = Math.max(-2.5, Math.min(2.5, -dh * 9));
}
const mv = (ts, t0, t1, D) => D * smooth(seg(ts, t0, t1));
// 1 parallel park: approach alongside the parked car, then reverse in behind it
const PP_F = curve(u => V(-26 + 26.3 * u, 0, 30.3 + 1.6 * smooth(seg(u, 0.55, 1))));
const PP_R = curve(u => V(0.3 - 7 * u, 0, 31.9 - 2.35 * smooth(seg(u, 0.2, 1))));
// 2 reverse bay park into bay 1 (x 2.8)
const BP_F = [V(-14, 0, 6.5), V(7.3, 0, 6.5)];
const BP_R = [...curve(u => V(7.3 - 4.5 * Math.sin(u * Math.PI / 2), 0, 2.0 + 4.5 * Math.cos(u * Math.PI / 2)), 24), V(2.8, 0, 0.15)];
// 3 pull up on the right, reverse ~2 car lengths, rejoin
const PR_F = curve(u => V(OX - 30 + 26 * u, 0, 30.25 + 4.35 * smooth(seg(u, 0.35, 1))));
const PR_R = [V(OX - 4, 0, 34.6), V(OX - 13, 0, 34.6)];
const PR_J = curve(u => V(OX - 13 + 34 * u, 0, 34.6 - 4.35 * smooth(seg(u, 0.12, 0.5))));
const revOn = (O, on) => { O.rev.forEach(s => s.visible = on); };

// 0 hook: Gary + examiner driving through the car park
S_((ctx, O) => { const { ts } = ctx; pose(O, BP_F, 3 + ts * 2.4); cam(V(-9 + ts * 0.5, 4.5, 15), V(O.gary.x + 1, 0.8, 6.5), 40);
  ctx.label('GARY', W(O, 0, 2.2, 0), 0.4, 99, { bg: '#1f6bff' });
  ctx.tag('YOUR DRIVING TEST · PART 3', 0.1, 99, { col: 'yellow', y: 470 }); ctx.tag('MANOEUVRE', ctx.word('reversing') - 0.2, 99, { col: 'green', y: 580 }); ctx.tag('+ THE RESULT', ctx.word('result') - 0.3, 99, { col: 'green', y: 680 }); });
// 1 one manoeuvre, examiner picks
S_((ctx, O) => { const { ts } = ctx; pose(O, BP_F, 15 + ts * 0.4); O.gary.brake(true); O.exm.headG.rotation.y = -0.4;
  const k = smooth(seg(ts, 0, 3)); cam(V(lerp(-6, 30, k), lerp(6, 55, k), lerp(16, 15.5, k)), V(lerp(2, -30, k), 0, lerp(6, 15.5, k)), lerp(46, 58, k));
  const tp = ctx.word('these') - 0.2;
  ctx.label('1', V(-3, 2.5, 30.5), tp, 99, { bg: '#f5c518' }); ctx.label('2', V(2.8, 2.5, 0.5), tp + 0.25, 99, { bg: '#f5c518' }); ctx.label('3', V(OX - 8, 2.5, 34.6), tp + 0.5, 99, { bg: '#f5c518' });
  ctx.tag('ONE MANOEUVRE', ctx.word('one') - 0.3, 99, { col: 'yellow', y: 470 }); ctx.tag('THE EXAMINER PICKS', ctx.word('examiner') - 0.2, 99, { col: 'green', y: 580 }); ctx.tag("YOU DON'T CHOOSE", ctx.word('choose') - 0.6, 99, { col: 'red', y: 680 }); });
// 2 parallel park
S_((ctx, O) => { const { ts } = ctx; O.exm.g.visible = true;
  if (ts < 2.6) { pose(O, PP_F, len(PP_F) - 14 + mv(ts, 0, 2.4, 14)); O.indL(ctx.t, ts > 1.0 && ts < 2.4); O.gary.brake(ts > 1.9); }
  else { pose(O, PP_R, mv(ts, 2.9, 5.6, len(PP_R)), true); revOn(O, true); O.gary.brake(ts < 2.9 || ts > 5.6); }
  cam(V(-3.4, 11, 15), V(-3.4, 0, 30.5), 50);
  ctx.label('PARKED CAR', V(0, 2.0, 29.55), 0.5, 99, { bg: '#3a3f47' });
  ctx.tag('1 · PARALLEL PARK', 0.1, 99, { col: 'yellow', y: 470 }); ctx.tag('AT THE SIDE OF THE ROAD', ctx.word('side') - 0.3, ctx.word('behind') - 0.2, { col: 'green', y: 580 }); ctx.tag('BEHIND A PARKED CAR', ctx.word('behind') - 0.2, 99, { col: 'green', y: 580 }); });
// 3 bay park
S_((ctx, O) => { const { ts } = ctx; O.hl.visible = ts > 0.6;
  if (ts < 2.8) { pose(O, BP_F, len(BP_F) - 11 + mv(ts, 0, 2.6, 11)); O.gary.brake(ts > 2.1); }
  else { pose(O, BP_R, mv(ts, 3.1, 6.6, len(BP_R)), true); revOn(O, true); O.gary.brake(ts < 3.1 || ts > 6.6); }
  cam(V(-3, 15, 16), V(3.6, 0, 3.2), 46);
  ctx.tag('2 · BAY PARK', 0.1, 99, { col: 'yellow', y: 470 }); ctx.tag('REVERSE IN, DRIVE OUT', ctx.word('reverse') - 0.2, 99, { col: 'green', y: 580 }); ctx.tag('OR DRIVE IN, REVERSE OUT', ctx.word('in', 2) - 0.6, 99, { col: 'green', y: 680 });
  ctx.tag('THE EXAMINER SAYS WHICH', ctx.word('examiner') - 0.2, 99, { col: 'yellow', y: 1420 }); });
// 4 pull up on the right
S_((ctx, O) => { const { ts } = ctx; let lab = false;
  if (ts < 2.4) { pose(O, PR_F, len(PR_F) - 16 + mv(ts, 0, 2.2, 16)); O.indR(ctx.t, ts < 2.0); O.gary.brake(ts > 1.7); }
  else if (ts < 4.9) { pose(O, PR_R, mv(ts, 2.6, 4.7, 9), true); revOn(O, true); O.gary.brake(ts < 2.6 || ts > 4.7); lab = true; }
  else { pose(O, PR_J, Math.pow(seg(ts, 5.0, 7.0), 1.7) * 12); }
  cam(V(OX - 8, 22, 21), V(OX - 8, 0, 33.5), 44);
  ctx.tag('3 · PULL UP ON THE RIGHT', 0.1, 99, { col: 'yellow', y: 470 }); ctx.tag('REVERSE ≈ 2 CAR LENGTHS', ctx.word('reverse') - 0.2, 99, { col: 'green', y: 580 }); ctx.tag('REJOIN SAFELY', ctx.word('rejoin') - 0.2, 99, { col: 'green', y: 680 }); });
// 5 bay faults
S_((ctx, O) => { const { ts } = ctx; O.hl.visible = true; const tO = ctx.word('outside') - 0.4;
  if (ts < tO) O.gary.place(2.12, -0.35, 0.03, 0); else O.gary.place(1.45, -0.1, 0.14, 0);
  cam(V(1.2, 3.2, 9.5), V(2.4, 0.2, 0.6), 38);
  if (ts < tO) { ctx.tag('WHEELS ON THE LINE?', ctx.word('line') - 0.6, 99, { col: 'yellow', y: 470 }); ctx.tag('= DRIVING FAULT', ctx.word('driving') - 0.3, 99, { col: 'yellow', y: 580 }); }
  else { ctx.tag('FINISH OUTSIDE THE BAY?', tO, 99, { col: 'red', y: 470 }); ctx.tag('= SERIOUS FAULT · FAIL', ctx.word('serious') - 0.3, 99, { col: 'red', y: 580 }); } });
// 6 observation: someone walks behind, Gary stops
S_((ctx, O) => { const { ts } = ctx; const L = len(BP_R); const d = ts < 1.2 ? mv(ts, 0, 1.2, 0.3 * L) : ts < 4.3 ? 0.3 * L : 0.3 * L + mv(ts, 4.3, 5.3, 0.7 * L);
  pose(O, BP_R, d, true); revOn(O, true); O.gary.brake(ts > 1.1 && ts < 4.3); O.hl.visible = true;
  O.ped.g.visible = true; const px = lerp(13.5, -0.5, seg(ts, 0, 5.3)); O.ped.at(px, 3.4, -Math.PI / 2).walk(ts * 5.5);
  O.drv.headG.rotation.y = 0.9 * smooth(seg(ts, 0.2, 0.7));
  cam(V(10.5, 3.4, 13), V(4.5, 0.8, 3.5), 44);
  ctx.tag('LOOK ALL ROUND', ctx.word('round') - 0.4, 99, { col: 'yellow', y: 470 }); ctx.tag('SOMEONE COMING? STOP', ctx.word('stop') - 0.6, 99, { col: 'red', y: 580 }); ctx.tag('LET THEM GO', ctx.word('let') - 0.2, 99, { col: 'green', y: 680 }); });
// 7 the pass mark
S_((ctx, O) => { const { ts } = ctx; O.gary.place(2.8, 0.15, 0, 0); O.exm.headG.rotation.x = 0.35; O.gary.glass.opacity = 0.12;
  cam(V(7.4 - ts * 0.35, 2.6 - ts * 0.08, 9.35 - ts * 0.3), V(2.8, 1.0, -0.85), 40);
  ctx.tag('BACK AT THE TEST CENTRE', 0.1, ctx.word('pass') - 0.2, { col: 'yellow', y: 470 }); ctx.tag('TO PASS', ctx.word('pass') - 0.2, 99, { col: 'yellow', y: 470 });
  ctx.tag('15 DRIVING FAULTS OR FEWER', ctx.word('fifteen') - 0.3, 99, { col: 'green', y: 580 }); ctx.tag('0 SERIOUS · 0 DANGEROUS', ctx.word('no') - 0.2, 99, { col: 'green', y: 680 }); });
// 8 result + feedback, instructor can listen
S_((ctx, O) => { const { ts } = ctx; O.gary.place(2.8, 0.15, 0, 0); O.instrS.g.visible = true; O.gary.glass.opacity = 0.12; O.exm.headG.rotation.y = -0.45; O.drv.headG.rotation.y = 0.35;
  O.gary.glass.opacity = 0.05; cam(W(O, -4.6, 1.6, -0.75), W(O, 0, 1.12, -0.55), 42);
  ctx.label('INSTRUCTOR', W(O, -0.4, 1.2, -1.0), ctx.word('instructor') - 0.3, 99, { bg: '#2f6b3a' });
  ctx.tag('RESULT + FEEDBACK', ctx.word('result') - 0.3, 99, { col: 'yellow', y: 470 }); ctx.tag('YOUR INSTRUCTOR CAN LISTEN', ctx.word('instructor') - 0.3, 99, { col: 'green', y: 580 }); });
// 9 passed: L plates off, drive straight away
S_((ctx, O) => { const { ts } = ctx; const tOff = ctx.word('own') - 0.2; O.gary.place(2.8, 0.15, 0, 0); O.drv.g.visible = false; O.exm.g.visible = false;
  O.walker.g.visible = true; O.walker.at(3.15, 3.1, Math.PI).walk(0); O.walker.headG.rotation.x = 0.3;
  O.walker.shR.rotation.set(-1.0 * smooth(seg(ts, 0.3, 0.9)) * (ts < tOff + 0.4 ? 1 : 0), 0, 0);
  O.LP.forEach(m => m.visible = ts < tOff);
  cam(V(0.2, 2.3, 9.65), V(2.9, 0.8, 1.65), 40);
  ctx.tag('PASSED?', 0.1, 99, { col: 'green', y: 470 }); ctx.tag('DRIVE ALONE STRAIGHT AWAY', ctx.word('own') - 0.3, 99, { col: 'green', y: 580 }); ctx.tag("NO NEED TO WAIT FOR LICENCE", ctx.word('wait') - 0.3, 99, { col: 'yellow', y: 680 }); });
// 10 outro
S_((ctx, O) => { const { ts } = ctx; O.gary.place(2.8, 0.15, 0, 0); O.LP.forEach(m => m.visible = false); O.drv.g.visible = true; O.exm.g.visible = false;
  const k = smooth(seg(ts, 0, 2.5)); cam(V(lerp(-8, 30, k), lerp(10, 55, k), lerp(18, 15.5, k)), V(lerp(0, -30, k), 0, lerp(8, 15.5, k)), lerp(46, 58, k));
  ctx.label('1', V(-3, 2.5, 30.5), 0.4, 99, { bg: '#f5c518' }); ctx.label('2', V(2.8, 2.5, 0.5), 0.6, 99, { bg: '#f5c518' }); ctx.label('3', V(OX - 8, 2.5, 34.6), 0.8, 99, { bg: '#f5c518' });
  ctx.tag('WHICH ONE DO YOU DREAD?', 0.1, 99, { col: 'yellow', y: 470 }); ctx.tag('COMMENT 1, 2 OR 3', ctx.word('comment') - 0.2, 99, { col: 'green', y: 580 }); ctx.tag('FOLLOW FOR MORE TIPS', ctx.word('follow') - 0.2, 99, { col: 'green', y: 1420 }); });

VIDEO.segs = SEGS.map(f => ({ update(ctx) { f(ctx, ctx.O); } }));
