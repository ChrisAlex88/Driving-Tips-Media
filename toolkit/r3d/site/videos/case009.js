// ROAD COURT Case 009: mini roundabout. Gary (from the south arm, -z) goes first; Ryan (from Gary's right, the -x arm)
// is turning right, doesn't slow, and cuts straight over the central white circle. Rule 185 vs Rule 188.
// World: +z = Gary's direction of travel. Gary's right = -x. Circulation keeps the centre on the driver's right.
import { THREE, V, lerp, seg, smooth, mat, box, Car, HERO, Person, addFace, hoodie, makeSeated,
  cam, lights, setMood, scene, glasses, tree, lamp, house, kerb, canvasTex } from '../engine.js';

const HW = 3.5, RC = 1.2, LANE = 1.75;
// ---- Ryan's actual route: straight in along z=-1.75 heading +x, then a quadratic cut over the centre into the +z arm
function bez(a, b, c, t) { const u = 1 - t; return V(u * u * a.x + 2 * u * t * b.x + t * t * c.x, 0, u * u * a.z + 2 * u * t * b.z + t * t * c.z); }
const RA = V(-6, 0, -LANE), RB = V(0.7, 0, -1.3), RCc = V(LANE, 0, 5.2);
const R_PATH = [V(-90, 0, -LANE)]; for (let i = 0; i <= 40; i++) R_PATH.push(bez(RA, RB, RCc, i / 40)); R_PATH.push(V(LANE, 0, 60));
// Ryan's correct route: round the circle (centre on his right)
const R_OK = new THREE.CatmullRomCurve3([V(-90, 0, -LANE), V(-8, 0, -LANE), V(-2.0, 0, -2.6), V(1.2, 0, -2.6), V(2.7, 0, -0.6), V(2.6, 0, 1.6), V(LANE, 0, 5.5), V(LANE, 0, 60)], false, 'centripetal').getSpacedPoints(400);
const cumul = P => { const c = [0]; for (let i = 1; i < P.length; i++) c.push(c[i - 1] + P[i].distanceTo(P[i - 1])); return c; };
const RC_L = cumul(R_PATH), ROK_L = cumul(R_OK);
function along(P, C, s) { s = Math.max(0, Math.min(C[C.length - 1], s)); let i = 1; while (i < C.length - 1 && C[i] < s) i++;
  const u = (s - C[i - 1]) / Math.max(1e-6, C[i] - C[i - 1]); const p = P[i - 1].clone().lerp(P[i], u); const d = P[i].clone().sub(P[i - 1]).normalize(); return { p, h: Math.atan2(d.x, d.z), d }; }
// stop point: Ryan's nose 1 m short of Gary's right-hand side (Gary at x ~2.3 => right side ~1.4)
let RSTOP = 0; for (let s = 60; s < RC_L[RC_L.length - 1]; s += 0.02) { const a = along(R_PATH, RC_L, s); if (a.p.x + 2.25 * a.d.x >= 0.4) { RSTOP = s; break; } }
const RNOSE = (() => { const a = along(R_PATH, RC_L, RSTOP); return a.p.clone().add(a.d.clone().multiplyScalar(2.25)); })();
const GZSTOP = RNOSE.z; // Gary stops with Ryan's nose level with his doors
const gX = z => LANE + 0.6 * (smooth(seg(z, -6, -2.2)) - smooth(seg(z, 2.2, 6)));

const VIDEO = {
  episode: 'ROAD COURT · CASE 009', wordCaps: true,
  build() {
    lights('day');
    box(500, 0.02, 500, mat('#7fa36a', { r: 1 }), V(0, -0.6, 0), null, { cast: false });
    const tar = mat('#3f434a', { r: .9 });
    box(200, 0.16, HW * 2, tar, V(0, -0.07, 0), null, { cast: false }); box(HW * 2, 0.16, 200, tar, V(0, -0.07, 0), null, { cast: false });
    const white = new THREE.MeshStandardMaterial({ color: '#f0f0ea', roughness: .6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    // central circle (slightly domed)
    const dome = new THREE.Mesh(new THREE.SphereGeometry(RC, 32, 12, 0, Math.PI * 2, 0, 0.55), white); dome.scale.y = 0.12 / (RC * (1 - Math.cos(0.55))); dome.position.y = -RC * Math.cos(0.55) * dome.scale.y + 0.01; dome.receiveShadow = true; scene.add(dome);
    // give-way dashes (left half of each arm) + centre dashes
    const dash = (x, z, w, d) => box(w, 0.02, d, white, V(x, 0.015, z), null, { cast: false });
    for (let i = 0; i < 5; i++) { const o = 0.35 + i * 0.65;
      dash(o, -4.8, 0.4, 0.2); dash(-4.8, -o, 0.2, 0.4); dash(-o, 4.8, 0.4, 0.2); dash(4.8, o, 0.2, 0.4); }
    for (let s = 8; s < 100; s += 6) { dash(0, s, 0.12, 3); dash(0, -s, 0.12, 3); dash(s, 0, 3, 0.12); dash(-s, 0, 3, 0.12); }
    // kerbs + pavements
    for (const sg of [-1, 1]) { kerb(-100, sg * HW, -HW, sg * HW); kerb(HW, sg * HW, 100, sg * HW); kerb(sg * HW, -100, sg * HW, -HW); kerb(sg * HW, HW, sg * HW, 100); }
    const pave = mat('#b9b6ae', { r: .9 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { box(96.5, 0.14, 2.2, pave, V(sx * 51.75, 0.07, sz * (HW + 1.1)), null, { cast: false }); box(2.2, 0.14, 96.5, pave, V(sx * (HW + 1.1), 0.07, sz * 51.75), null, { cast: false }); }
    // houses along all four arms
    const COLS = ['#e2c9a6', '#d8b48f', '#efe3cf', '#c99b7a', '#e6d6bd', '#b9876a'];
    let n = 0; for (let d = 14; d < 95; d += 10) { for (const sg of [-1, 1]) {
      house(d * sg, 13, Math.PI, { w: 8, d: 6, h: 5.4, col: COLS[n % 6], roof: ['#a65a46', '#6d5a50'][n % 2], chimney: n % 2 === 0 }); n++;
      house(d * sg, -13, 0, { w: 8, d: 6, h: 5.4, col: COLS[n % 6], roof: ['#6d5a50', '#a65a46'][n % 2] }); n++;
      house(13, d * sg, -Math.PI / 2, { w: 8, d: 6, h: 5.4, col: COLS[n % 6], roof: ['#a65a46', '#6d5a50'][n % 2], chimney: n % 3 === 0 }); n++;
      house(-13, d * sg, Math.PI / 2, { w: 8, d: 6, h: 5.4, col: COLS[n % 6], roof: ['#6d5a50', '#a65a46'][n % 2] }); n++; } }
    for (const [x, z] of [[9, 9], [-9, 9], [9, -9], [-9, -9], [24, 8], [-26, -8], [8, -27], [-8, 31]]) tree(x, z, 0.9);
    // mini-roundabout signs on the approaches (blue disc, three white arrows)
    const sgn = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#1e5bb8'; g.beginPath(); g.arc(128, 128, 116, 0, 7); g.fill();
      g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 18; for (let i = 0; i < 3; i++) { const a0 = i * 2.094 - 1.4; g.beginPath(); g.arc(128, 128, 62, a0, a0 + 1.35); g.stroke();
        const ax = 128 + 62 * Math.cos(a0 + 1.5), az = 128 + 62 * Math.sin(a0 + 1.5), t = a0 + 1.5 + Math.PI / 2; g.beginPath(); g.moveTo(ax + 22 * Math.cos(t), az + 22 * Math.sin(t)); g.lineTo(ax + 20 * Math.cos(t - 2.3), az + 20 * Math.sin(t - 2.3)); g.lineTo(ax + 20 * Math.cos(t + 2.3), az + 20 * Math.sin(t + 2.3)); g.fill(); } });
    const smat = new THREE.MeshStandardMaterial({ map: sgn, roughness: .5, transparent: true });
    const post = (x, z, ry) => { box(0.08, 2.2, 0.08, mat('#6b6f75'), V(x, 1.1, z)); const p = new THREE.Mesh(new THREE.CircleGeometry(0.38, 32), smat); p.position.set(x, 2.2, z); p.rotation.y = ry; scene.add(p);
      const bk = new THREE.Mesh(new THREE.CircleGeometry(0.38, 32), mat('#8a8e94')); bk.position.set(x, 2.2, z); bk.rotation.y = ry + Math.PI; scene.add(bk); };
    post(4.5, -16, Math.PI); post(-16, -4.5, -Math.PI / 2); post(-4.5, 16, 0); post(16, 4.5, Math.PI / 2);
    for (const [x, z, r] of [[4.6, -30, -Math.PI / 2], [-30, -4.6, 0], [-4.6, 34, Math.PI / 2], [34, 4.6, Math.PI]]) lamp(x, z, r);
    // route ribbons for the explanation
    const ribbon = (P, col, w = 0.35) => { const pos = [], idx = []; P.forEach((p, i) => { const q = P[Math.min(P.length - 1, i + 1)], r0 = P[Math.max(0, i - 1)]; const d = q.clone().sub(r0).normalize(); const nx = d.z * w / 2, nz = -d.x * w / 2;
        pos.push(p.x + nx, 0.05, p.z + nz, p.x - nx, 0.05, p.z - nz); if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i); });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })); scene.add(m); return m; };
    const badR = ribbon(R_PATH.filter(p => p.x > -14 && p.z < 12), '#ff3b3b'), okR = ribbon(R_OK.filter(p => p.x > -14 && p.z < 12), '#3cf07a');
    // cars
    const gary = new Car(HERO, { interior: true, lplate: false });
    const gS = addFace(hoodie(makeSeated(gary, new Person({ shirt: '#d62828', pants: '#2c3550', hair: '#3a2a1e', skin: '#c98d5e' }), -0.4, 0.1)));
    gS.shL.rotation.set(-1.05, 0, 0); gS.shR.rotation.set(-1.05, 0, 0);
    const ryan = new Car('#a51c30', { interior: true, plate: 'RY4N 09' });
    const rP = addFace(makeSeated(ryan, new Person({ shirt: '#e0e0e0', pants: '#2c3550', hair: '#1f1a16', skin: '#e9b98c' }), -0.4, 0.1), { brow: '#1f1a16' });
    rP.shL.rotation.set(-1.05, 0, 0); rP.shR.rotation.set(-1.05, 0, 0);
    return { gary, gS, ryan, rP, badR, okR };
  },
  frame(ctx) { const O = ctx.O; setMood('day', V(0, 0, 0)); scene.fog.near = 120; scene.fog.far = 420;
    O.gary.g.visible = true; O.ryan.g.visible = true; O.gary.brake(false); O.ryan.brake(false); O.gary.glass.opacity = 0.3; O.ryan.glass.opacity = 0.3;
    O.gS.expr('neutral'); O.rP.expr('neutral'); O.gS.headG.rotation.set(0, 0, 0); O.rP.headG.rotation.set(0, 0, 0); O.badR.visible = false; O.okR.visible = false; },
  segs: [],
};
export default VIDEO;

const SEGS = []; const S_ = f => SEGS.push(f);
// ---- story time k (seconds), with slow motion in seg 2
const KLINE = 4.0, KGO = 4.6, KSTOP = 7.2, KB = KSTOP - 0.9;
const gZ = k => k < KLINE ? -30 + 24.4 * (1 - (1 - k / KLINE) ** 2) : k < KGO ? -5.6 : lerp(-5.6, GZSTOP, smooth(seg(k, KGO, KSTOP)));
const rS = k => { if (k < KB) return RSTOP - 4.5 - 10 * (KB - k); const d = Math.min(k - KB, 0.9); return RSTOP - 4.5 + 10 * d - 5.555 * d * d; };
function story(O, k) {
  const z = gZ(k), z2 = gZ(k + 0.05), x = gX(z), x2 = gX(z2); const h = Math.abs(z2 - z) > 1e-4 ? Math.atan2(x2 - x, z2 - z) : 0;
  O.gary.place(x, z, h, z); O.gary.brake((k > KLINE - 1.2 && k < KGO) || k > KSTOP - 1.0);
  const a = along(R_PATH, RC_L, rS(k)); O.ryan.place(a.p.x, a.p.z, a.h, rS(k)); O.ryan.brake(k > KB);
  if (k > KSTOP - 0.8) { O.gS.expr('shock'); O.rP.expr('shock'); }
  if (k < KGO) O.gS.headG.rotation.y = 0.75 * smooth(seg(k, 2.6, 3.3)) * (1 - smooth(seg(k, 3.6, 4.2)));
}
const AER = (k = 0, yaw = 0) => { const r = 20 + 2 * k, a = -2.3 + yaw; cam(V(Math.cos(a) * r, 15 + k, Math.sin(a) * r), V(0.3, 0, 0.6), 44); };
const lab = (ctx, car, txt, bg, t0, t1, y = 2.1) => ctx.label(txt, car.g.position.clone().add(V(0, y, 0)), t0, t1, { bg });

// 0 hook: the near miss, end state
S_((ctx, O) => { const { ts } = ctx; story(O, 20); O.gS.expr('shock'); O.rP.expr('annoyed'); AER(0, ts * 0.05);
  lab(ctx, O.gary, 'GARY', '#1f6bff', 1.0, 99); lab(ctx, O.ryan, 'RYAN', '#a51c30', 1.0, 99);
  ctx.tag('ROAD COURT · CASE 009', 0.1, 99, { col: 'yellow', y: 470 }); ctx.tag('MINI ROUNDABOUT', ctx.word('mini') - 0.2, 99, { col: 'green', y: 580 }); ctx.tag('WHOSE FAULT?', ctx.word('fault') - 0.6, 99, { col: 'red', y: 680 }); });
// 1 Gary arrives first and goes
S_((ctx, O) => { const { ts } = ctx; const k = ts; story(O, k); const gz = gZ(k);
  cam(V(5.5, 4.2, gz - 11), V(gX(gz) - 0.5, 0.6, gz + 4), 46);
  lab(ctx, O.gary, 'GARY', '#1f6bff', 0.3, 99, 1.8);
  ctx.tag('GARY: STRAIGHT ON', ctx.word('straight') - 0.3, 99, { col: 'yellow', y: 470 }); ctx.tag('FIRST TO THE LINE', ctx.word('first') - 0.3, 99, { col: 'green', y: 580 }); ctx.tag('SO HE GOES', ctx.word('goes') - 0.4, 99, { col: 'green', y: 680 }); });
// 2 Ryan from the right, not slowing (dashcam-ish from Gary, slow motion)
S_((ctx, O) => { const { ts } = ctx; const k = KGO - 0.1 + ts * 0.14; story(O, k); O.gary.glass.opacity = 0.05;
  const e = O.gary.world(-0.35, 1.32, 0.15), t = O.gary.world(-3.5, 0.9, 4.0); O.gary.g.visible = false; cam(e, V(lerp(t.x, -16, 0.53), 0.9, lerp(t.z, -1.75, 0.53)), 52);
  lab(ctx, O.ryan, 'RYAN', '#a51c30', 0.3, 99, 1.8);
  ctx.tag('FROM GARY\'S RIGHT', ctx.word('right') - 0.3, 99, { col: 'yellow', y: 470 }); ctx.tag('TURNING RIGHT', ctx.word('turning') - 0.2, 99, { col: 'yellow', y: 580 }); ctx.tag('NOT SLOWING DOWN', ctx.word('slow') - 0.3, 99, { col: 'red', y: 680 }); });
// 3 cuts over the circle
S_((ctx, O) => { const { ts } = ctx; const k = KGO + 0.6 + ts * 0.55; story(O, k); AER(-3 + ts * 0.4, 0.15);
  ctx.tag('STRAIGHT OVER THE CIRCLE', ctx.word('circle') - 0.6, 99, { col: 'red', y: 470 }); ctx.tag('ACROSS GARY\'S PATH', ctx.word('path') - 0.6, 99, { col: 'red', y: 580 }); });
// 4 the row
S_((ctx, O) => { const { ts } = ctx; story(O, 20); O.rP.expr('annoyed'); O.gS.expr(ts > ctx.word('gary') ? 'annoyed' : 'shock'); O.rP.headG.rotation.y = 0.5; O.gS.headG.rotation.y = 0.9;
  O.gary.glass.opacity = 0.08; O.ryan.glass.opacity = 0.08; const k = smooth(seg(ts, 0, 7)); cam(V(lerp(0.3, 1.0, k), 3.2, lerp(11.8, 12.6, k)), V(1.0, 1.0, 0.3), 48);
  ctx.tag('A METRE APART', ctx.word('metre') - 0.3, 99, { col: 'red', y: 470 });
  ctx.label('"I WAS ON YOUR RIGHT!"', O.ryan.world(0, 2.3, 0.6), ctx.word('right') - 1.0, ctx.word('gary') - 0.2, { bg: '#a51c30' });
  ctx.label('"I WAS HERE FIRST!"', O.gary.world(-0.2, 2.3, 0.4), ctx.word('first') - 0.8, 99, { bg: '#1f6bff' }); });
// 5 so who's to blame?
S_((ctx, O) => { const { ts } = ctx; story(O, 20); cam(V(0.5, 26 - ts, -3), V(0.4, 0, 0.6), 40);
  ctx.tag('WHO\'S TO BLAME?', 0.1, 99, { col: 'yellow', y: 470 }); ctx.tag('THE HIGHWAY CODE SAYS', ctx.word('highway') - 0.2, 99, { col: 'green', y: 580 }); });
// 6 Rule 185: give priority to traffic from your right (replay done right)
S_((ctx, O) => { const { ts } = ctx; O.okR.visible = ts > 1.5; const s0 = 82; const a = along(R_OK, ROK_L, s0 + 7.5 * Math.max(0, ts - 0.4)); O.ryan.place(a.p.x, a.p.z, a.h, a.p.x);
  const go = 6.6; const z = ts < go ? -5.6 : lerp(-5.6, 30, (Math.max(0, ts - go) / 6) ** 1.6); const x = gX(z); O.gary.place(x, z, Math.atan2(gX(z + 0.1) - x, 0.1), z); O.gary.brake(ts < go);
  O.gS.headG.rotation.y = ts < go ? 0.7 : 0; cam(V(-7, 17, -15), V(0, 0, 0.5), 46);
  ctx.tag('RULE 185', ctx.word('five') - 0.4, 99, { col: 'yellow', y: 470 }); ctx.tag('PRIORITY TO THE RIGHT', ctx.word('priority') - 0.2, ctx.word('first') - 0.3, { col: 'green', y: 580 });
  ctx.tag('FIRST THERE? NOT PRIORITY', ctx.word('first') - 0.3, 99, { col: 'red', y: 580 }); ctx.tag('GARY SHOULD HAVE WAITED', ctx.word('waited') - 0.6, 99, { col: 'yellow', y: 680 }); });
// 7 Rule 188: must pass round the central markings
S_((ctx, O) => { const { ts } = ctx; O.gary.g.visible = false; O.badR.visible = ts > ctx.word('over') - 0.6; O.okR.visible = ts > ctx.word('markings') - 0.4;
  const tR = ctx.word('over') - 1.8; const s = RSTOP - 18 + 9 * Math.max(0, ts - tR); const a = along(R_PATH, RC_L, Math.min(s, RSTOP + 8)); O.ryan.place(a.p.x, a.p.z, a.h, s); O.ryan.g.visible = ts > tR - 0.5 && s < RSTOP + 8;
  cam(V(0.4, 22, -6), V(0.2, 0, 0.8), 36);
  ctx.tag('RULE 188', ctx.word('eight', 3) - 0.4, 99, { col: 'yellow', y: 470 }); ctx.tag('MUST PASS ROUND THE CIRCLE', ctx.word('must') - 0.2, 99, { col: 'green', y: 580 });
  ctx.tag('UNLESS TOO BIG TO', ctx.word('big') - 0.4, ctx.word('over') - 0.8, { col: 'green', y: 680 }); ctx.tag('RYAN DROVE OVER IT', ctx.word('over') - 0.6, 99, { col: 'red', y: 680 });
  ctx.tag('AND TOO FAST', ctx.word('fast') - 0.3, 99, { col: 'red', y: 1420 }); });
// 8 split verdict
S_((ctx, O) => { const { ts } = ctx; story(O, 20); O.gS.expr('annoyed'); O.rP.expr('annoyed'); AER(2, 0.6 + ts * 0.04);
  lab(ctx, O.gary, 'GARY', '#1f6bff', 0.2, 99); lab(ctx, O.ryan, 'RYAN', '#a51c30', 0.2, 99);
  ctx.tag('GARY: IGNORED PRIORITY', ctx.word('gary') - 0.2, 99, { col: 'yellow', y: 470 }); ctx.tag('RYAN: BROKE A MUST', ctx.word('ryan') - 0.2, 99, { col: 'red', y: 580 });
  ctx.tag('ROAD COURT CAN\'T DECIDE', ctx.word('decide') - 0.8, 99, { col: 'green', y: 680 }); });
// 9 jury
S_((ctx, O) => { const { ts } = ctx; story(O, 20); O.rP.expr('annoyed'); AER(4 - ts * 0.4, 1.0 + ts * 0.05);
  lab(ctx, O.gary, 'G', '#1f6bff', ctx.word('gary') - 0.2, 99); lab(ctx, O.ryan, 'R', '#a51c30', ctx.word('ryan') - 0.2, 99);
  ctx.tag('YOU\'RE THE JURY', 0.1, 99, { col: 'yellow', y: 470 }); ctx.tag('WHO\'S MORE TO BLAME?', ctx.word('blame') - 0.6, 99, { col: 'yellow', y: 580 }); ctx.tag('COMMENT G OR R', ctx.word('comment') - 0.2, 99, { col: 'green', y: 680 }); });

VIDEO.segs = SEGS.map(f => ({ update(ctx) { f(ctx, ctx.O); } }));
