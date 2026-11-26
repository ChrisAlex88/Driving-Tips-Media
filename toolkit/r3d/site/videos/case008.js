// Road Court — Case 008: the slip road (grey area). Gary in lane 1 at 70 can't move over (van in lane 2);
// Tasha on the slip road expects him to, runs out of lane, brakes hard and squeezes in behind him; Steve behind brakes.
// Motorway heading north (-z, heading PI). Lanes: L1 -3.5, L2 0, L3 3.5; hard shoulder / slip lane -6.9.
import { THREE, V, lerp, seg, easeOut, smooth, mat, box, sbox, sph, Car, HERO, Person, addFace, hoodie, makeSeated,
  cam, toScreen, lights, setMood, scene, crashBarrier, mulberry, countryside, treeBelt, Lorry, Van, indicators } from '../engine.js';

const HN = Math.PI, L1 = -3.5, L2 = 0, L3 = 3.5, XS = -6.9, VG = 31;
const clamp01 = k => Math.min(1, Math.max(0, k));
const pw = (pts, t) => { if (t <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i]; return lerp(va, vb, smooth((t - a) / (b - a))); } return pts[pts.length - 1][1]; };
// story time tau (s): Gary at z = -VG * tau
const gz = tau => -VG * tau;
const ZA = -605, ZB = -872, ZC = -935, ZN = ZA + 170, SL = 23 / 400;          // slip lane joins at ZA, ends at ZB, taper to ZC; nose starts at ZN
const xs = z => z > ZA ? XS - (z - ZA) * SL : XS;                             // slip road centre line
const TB = 24.5, TM0 = 26.0, TM1 = 27.2;                                     // Tasha brakes; merge window
const relT = tau => pw([[0, -45], [10, -20], [16, -4], [19.5, -0.6], [TB, 0], [TM0, 9], [27.4, 11.5], [999, 11.5]], tau);   // + = behind Gary
const xT = tau => { const z = gz(tau) + relT(tau); return tau < TM0 ? xs(z) : lerp(XS, L1, smooth(seg(tau, TM0, TM1))); };
const relV = tau => pw([[0, 42], [17, 3.2], [999, 3.2]], tau);            // van in lane 2 settles alongside Gary
const relS = tau => pw([[0, 24], [26.5, 24], [28.4, 33], [999, 33]], tau); // Steve behind Gary in lane 1

const VIDEO = {
  episode: 'CASE 008', wordCaps: true,
  build() {
    lights('day');
    const Z0 = 360, Z1 = -1900, L = Z0 - Z1, ZC0 = (Z0 + Z1) / 2;
    countryside({ cx: 0, cz: -700, grass: '#7fa36a', clearX: 95, clearZ: 1200 });
    box(520, 0.02, L + 400, mat('#7fa36a', { r: 1 }), V(0, -0.16, ZC0), null, { cast: false });
    const asph = mat('#45494f', { r: .92 }), white = new THREE.MeshStandardMaterial({ color: '#ecece6', roughness: .6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const A = (x0, x1, z0, z1) => box(x1 - x0, 0.16, z0 - z1, asph, V((x0 + x1) / 2, -0.07, (z0 + z1) / 2), null, { cast: false });
    const Wl = (x, z0, z1, w = 0.15) => box(w, 0.02, z0 - z1, white, V(x, 0.015, (z0 + z1) / 2), null, { cast: false });
    // main carriageway (lanes 1-3) + far carriageway
    A(-5.6, 6.9, Z0, Z1); box(11.0, 0.16, L, asph, V(13.25, -0.07, ZC0), null, { cast: false });
    box(1.1, 0.17, L, mat('#7c9f69', { r: 1 }), V(7.45, -0.065, ZC0), null, { cast: false });
    // hard shoulder before the junction and after the taper
    A(-8.85, -5.25, Z0, ZN); A(-8.85, -5.25, ZC - 0.01, Z1);
    // merge lane alongside lane 1, and its taper
    A(-8.85, -5.25, ZA, ZB);
    { const sh = new THREE.Shape(); sh.moveTo(-8.85, 0); sh.lineTo(-5.25, 0); sh.lineTo(-5.25, ZB - ZC); sh.closePath();
      const tg = new THREE.ShapeGeometry(sh); const tm = new THREE.Mesh(tg, asph); tm.rotation.x = Math.PI / 2; tm.position.set(0, 0.009, ZB); scene.add(tm); }
    // slip road: short straight pieces following xs(z)
    for (let z = ZA; z < ZA + 420; z += 6) { const zc = z + 3, p = box(3.7, 0.16, 6.3, asph, V(xs(zc), -0.07, zc), null, { cast: false }); p.rotation.y = Math.atan(SL);
      const le = box(0.15, 0.02, 6.1, white, V(xs(zc) - 1.7, 0.015, zc), null, { cast: false }); le.rotation.y = Math.atan(SL);
      if (zc < ZN) { const re = box(0.15, 0.02, 6.1, white, V(xs(zc) + 1.7, 0.015, zc), null, { cast: false }); re.rotation.y = Math.atan(SL); } }
    // hatched nose between slip road and lane 1 (ZA..ZN)
    for (let z = ZA + 6; z < ZN; z += 5) { const x0 = xs(z) + 1.75, x1 = -5.3; const w = x1 - x0; if (w < 0.4) continue; const s = box(w * 1.41, 0.02, 0.32, white, V((x0 + x1) / 2, 0.016, z - w / 2), null, { cast: false }); s.rotation.y = -Math.PI / 4; s.scale.x = 1; }
    // lines: lane-1 edge solid, broken (wide) along the merge lane, solid after; hard shoulder outer edge; taper diagonal
    Wl(-5.25, Z0, ZA, 0.2); Wl(-5.25, ZC, Z1, 0.2); Wl(-8.55, Z0, ZN); Wl(-8.55, ZB, Z1 < ZC ? ZC : Z1); Wl(-8.55, ZA, ZB); Wl(-8.55, ZC, Z1);
    { const n = Math.floor((ZA - ZB) / 9); for (let i = 0; i < n; i++) Wl(-5.25, ZA - i * 9, ZA - i * 9 - 6, 0.3); }
    { const d = box(0.15, 0.02, Math.hypot(3.3, ZB - ZC), white, V(-6.9, 0.015, (ZB + ZC) / 2), null, { cast: false }); d.rotation.y = -Math.atan(3.3 / (ZB - ZC)); }
    for (const x of [5.25, 8.1, 18.6]) Wl(x, Z0, Z1);
    const n = Math.floor(L / 12), geo = new THREE.BoxGeometry(0.15, 0.02, 3), m4 = new THREE.Matrix4();
    for (const x of [-1.75, 1.75, 11.5, 15.0]) { const im = new THREE.InstancedMesh(geo, white, n); for (let i = 0; i < n; i++) { m4.makeTranslation(x, 0.015, Z1 + i * 12 + 1.5); im.setMatrixAt(i, m4); } scene.add(im); }
    crashBarrier(6.6, Z1, Z0);
    treeBelt([-40, -85], Z0, Z1, 800, 34); treeBelt([24, 80], Z0, Z1, 800, 39);
    { const bg = new THREE.IcosahedronGeometry(1, 1), nb = Math.floor(L / 2.6), im = new THREE.InstancedMesh(bg, mat('#5a8a48', { flat: true, r: 1 }), nb * 2); const R = mulberry(3); const q = new THREE.Quaternion(), s = V(1, 1, 1), p = V(0, 0, 0); let c = 0;
      for (let i = 0; i < nb; i++) { const z = Z1 + i * 2.6; const xl = (z > ZA - 5 && z < ZA + 430) ? xs(z) - 4.2 : (z <= ZA - 5 && z > ZC - 20 ? -12.5 : -12.5);
        for (const x of [xl, 21.5]) { const k = 1.0 + R() * 0.6; p.set(x + R() * 0.6, 0.5 * k, z); s.set(k * 1.1, k * 0.8, k * 1.1); m4.compose(p, q, s); im.setMatrixAt(c++, m4); } } im.count = c; scene.add(im); }

    // vehicles
    const gary = new Car(HERO, { interior: true, lplate: false });
    const drv = addFace(hoodie(makeSeated(gary, new Person({ shirt: '#d62828', pants: '#2c3550', hair: '#3a2a1e', skin: '#c98d5e' }), -0.4, 0.1)));
    drv.shL.rotation.set(-1.05, 0, 0); drv.shR.rotation.set(-1.05, 0, 0);
    const tasha = new Car('#e76f51', { interior: true, plate: 'TS19 LAT' });
    const tp = addFace(makeSeated(tasha, new Person({ shirt: '#c9184a', pants: '#2c3550', hair: '#2b1d14', skin: '#d9a066' }), -0.4, 0.1), { lips: '#b5485a' });
    tp.shL.rotation.set(-1.05, 0, 0); tp.shR.rotation.set(-1.05, 0, 0);
    const hm = mat('#2b1d14', { r: .8 }); const lh = sph(0.15, hm, V(0, 0.03, -0.1), tp.headG, { seg: 18, seg2: 12 }); lh.scale.set(1.12, 1.55, 0.7);
    const tInd = indicators(tasha, -1);
    const van = new Van('#f1f2f3', { plate: 'WV21 VAN' });
    const steve = new Car('#b5b8bd', { plate: 'ST70 EVE' });
    const lorry = new Lorry('#1f4e8c', '#eef0f2', { stripe: '#f2a900', plate: 'HG19 LRY' });
    const l2 = ['#2b2d42', '#3a7d44', '#8d99ae', '#e9ecef'].map((c, i) => new Car(c, { plate: 'MW' + (60 + i) + ' TWO' }));
    const l3 = ['#30343a', '#9aa3ad', '#7a1f2b', '#2f5d8a', '#c9a227'].map((c, i) => new Car(c, { plate: 'MW' + (70 + i) + ' THR' }));
    const opp = ['#e9ecef', '#264653', '#b5b8bd', '#d62828'].map((c, i) => new Car(c, { plate: 'OP' + (10 + i) + ' CAR' }));
    return { gary, drv, tasha, tp, tInd, van, steve, lorry, l2, l3, opp };
  },
  frame(ctx) { ctx.O.tau = 0; },
  segs: [],
};
export default VIDEO;

// ------------------------------------------------------------ state at story time tau
function place(O, tau, t, o = {}) {
  const zg = gz(tau);
  O.gary.place(L1, zg, HN, VG * tau); O.gary.brake(false); O.gary.glass.opacity = 0.3; O.gary.cabin.intensity = 0;
  O.drv.expr('neutral'); O.drv.headG.rotation.set(0, 0, 0); O.drv.headG.visible = true;
  // Tasha
  const zt = zg + relT(tau), x = xT(tau), x2 = xT(tau + 0.08), z2 = gz(tau + 0.08) + relT(tau + 0.08);
  O.tasha.place(x, zt, Math.PI - Math.atan2(x2 - x, zt - z2), VG * tau + relT(tau)); O.tasha.g.visible = zt < ZA + 415;
  O.tasha.brake(tau > TB && tau < TM0 + 0.3); O.tInd(t, tau > 12.5 && tau < TM1); O.tasha.glass.opacity = 0.3; O.tasha.cabin.intensity = 0;
  O.tp.expr(tau > TB - 0.5 ? 'annoyed' : 'neutral'); O.tp.headG.rotation.set(0, 0, 0);
  // others
  O.van.set(L2, zg + relV(tau), HN); O.van.brake(false);
  O.steve.place(L1, zg + relS(tau), HN, VG * tau + relS(tau)); O.steve.brake(tau > 26.4 && tau < 28.6);
  O.lorry.set(L1, zg - 26, HN);
  [-16, -9.5, 12, 19].forEach((r, i) => O.l2[i].place(L2, zg + r - (r < 0 ? 0 : 0), HN, VG * tau));
  O.l3.forEach((c, i) => { const r = ((i * 47 + tau * 5) % 260) - 130; c.place(L3, zg + r, HN, VG * tau * 1.15); });
  O.opp.forEach((c, i) => { const z = zg - 450 + ((t * 62 + i * 223) % 900); c.place([9.75, 13.25, 16.75, 9.75][i], z, 0, t * 31); });
  setMood('day', V(L1, 0, zg)); scene.fog.color.set(0xd3e2ec); scene.fog.near = 130; scene.fog.far = 1300;
  return zg;
}
const GW = (O, x, y, z) => O.gary.world(x, y, z);
const TW = (O, x, y, z) => O.tasha.world(x, y, z);
const SHOT = {
  aerial: (O, ts, k = 1) => { const g = O.gary; cam(V(g.x + 16, 20 + ts * 0.3 * k, g.z + 34 - ts * 0.6), V(g.x - 4, 0, g.z - 24), 40); },
  high: (O) => { const g = O.gary; cam(V(g.x - 8, 13, g.z + 17), V(g.x + 1.5, 0, g.z - 5), 42); },
  chase: (O, ts) => cam(GW(O, 1.2, 2.2, -10 - ts * 0.1), GW(O, -1.2, 1.0, 6), 40),
  side: (O) => cam(GW(O, -1.9, 1.3, 7), GW(O, 2.2, 0.8, -1), 42),              // ahead of Gary, right side, looking back at both
  gFace: (O) => { O.gary.glass.opacity = 0.12; cam(GW(O, -0.3, 1.5, 2.7), GW(O, -0.4, 1.25, -0.1), 32); },
  tFace: (O) => { O.tasha.glass.opacity = 0.12; cam(TW(O, -0.3, 1.5, 2.7), TW(O, -0.4, 1.25, -0.1), 32); },
  gRight: (O) => { O.drv.headG.visible = false; O.gary.glass.opacity = 0.08; O.gary.cabin.intensity = 1; cam(GW(O, -0.36, 1.36, -0.12), GW(O, -3.6, 1.1, -1.2), 52); },
  tView: (O) => { O.tasha.glass.opacity = 0.1; cam(TW(O, 0.25, 1.45, -1.4), TW(O, -2.8, 0.9, 5), 50); },  // over Tasha's shoulder toward Gary
};
function ring(ctx, p, from, to = 99, col = '#ff4a4a') { if (ctx.ts < from || ctx.ts > to) return; const s = toScreen(p); if (s.z > 1) return; const k = easeOut(seg(ctx.ts, from, from + 0.3));
  ctx.html(`<div style="position:absolute;left:${s.x}px;top:${s.y}px;width:260px;height:190px;margin:-95px 0 0 -130px;border:8px solid ${col};border-radius:50%;transform:scale(${1.5 - 0.5 * k}) rotate(-12deg);opacity:${k}"></div>`); }

const SEGS = []; const S_ = f => SEGS.push(f);
// 0 hook: side-by-side at the end of the slip lane
S_((ctx, O) => { const { ts, t } = ctx; const tau = 21 + ts * 0.55; place(O, tau, t); const te = ctx.word('everyone') - 0.3;
  if (ts < ctx.word('so') - 0.2) SHOT.high(O); else SHOT.side(O);
  ctx.tag("HE WON'T MOVE OVER", ctx.word('gary') - 0.1, ctx.word('she') - 0.1, { col: 'yellow' }); ctx.tag("SHE WON'T GIVE WAY", ctx.word('she') - 0.1, ctx.word('so') - 0.2, { col: 'yellow' });
  ctx.tag("WHO'S WRONG?", ctx.word('so') - 0.2, 99, { col: 'red' }); ctx.label('GARY', GW(O, 0, 2.2, 0), 0.3, 99, { bg: '#1f6bff' }); ctx.label('TASHA', TW(O, 0, 2.2, 0), 1.6, 99, { bg: '#e76f51' }); });
// 1 case eight: Gary in lane 1 at 70, lane 2 busy
S_((ctx, O) => { const { ts, t } = ctx; const tau = 4 + ts; place(O, tau, t); const tg = ctx.word("gary's") - 0.2, tb = ctx.word('busy') - 0.4;
  if (ts < tg) SHOT.aerial(O, ts); else if (ts < tb) SHOT.chase(O, ts); else SHOT.high(O);
  ctx.tag('CASE 008', 0.1, ctx.word('slip') - 0.2, { col: 'yellow', y: 470 }); ctx.tag('THE SLIP ROAD', ctx.word('slip') - 0.2, tg, { col: 'yellow' });
  ctx.tag('LANE 1 · 70 MPH', tg + 0.2, tb, { col: 'green' }); ctx.tag('LANE 2 BUSY', tb, 99, { col: 'yellow' }); ctx.label('GARY', GW(O, 0, 2.2, 0), tg + 0.1, 99, { bg: '#1f6bff' }); });
// 2 Tasha on the slip road, indicating right
S_((ctx, O) => { const { ts, t } = ctx; const tau = 11 + ts; place(O, tau, t); const tr = ctx.word('right') - 0.5, tm = ctx.word('expects') - 0.3;
  if (ts < tr) cam(TW(O, -2.6, 1.5, 6.5), TW(O, 0.6, 0.9, -1), 38); else if (ts < tm) SHOT.tFace(O); else SHOT.high(O);
  ctx.label('TASHA', TW(O, 0, 2.2, 0), 0.6, tr, { bg: '#e76f51' }); ctx.tag('LATE FOR WORK', ctx.word('late') - 0.2, ctx.word('foot') - 0.1, { col: 'yellow' });
  ctx.tag('FOOT DOWN', ctx.word('foot') - 0.1, tr, { col: 'yellow' }); ctx.tag('INDICATING RIGHT', tr, tm, { col: 'yellow' }); ctx.tag('EXPECTS GARY TO MOVE', tm, 99, { col: 'red' }); });
// 3 Gary checks his mirror: van alongside; can't move over; holds speed
S_((ctx, O) => { const { ts, t } = ctx; const tau = 18 + ts * 0.95; place(O, tau, t); const tmr = ctx.word('mirror') - 0.5, tv = ctx.word('van') - 0.6, tc = ctx.word("can't") - 0.3, tsp = ctx.word('speed') - 0.9;
  O.drv.headG.rotation.y = -0.6 * smooth(seg(ts, tmr, tmr + 0.35)) * (1 - smooth(seg(ts, tc + 0.3, tc + 0.7)));
  if (ts < tv) SHOT.gFace(O); else if (ts < tsp) { cam(GW(O, -1.75, 5.0, 10.5), GW(O, -1.75, 0.6, -3.0), 48); ring(ctx, O.van.g.position.clone().add(V(0, 1.4, 0)), tv + 0.3, tsp, '#ff4a4a'); } else SHOT.high(O);
  ctx.tag('MIRROR CHECK', tmr, tv, { col: 'green' }); ctx.tag('VAN IN LANE 2', tv + 0.2, tc, { col: 'red' }); ctx.tag("CAN'T MOVE OVER", tc, tsp, { col: 'red' }); ctx.tag('HOLDS HIS SPEED', tsp, 99, { col: 'yellow' }); });
// 4 lane runs out; Tasha brakes and squeezes in behind; Steve brakes hard; horns
S_((ctx, O) => { const { ts, t } = ctx; const ts0 = ctx.word('slams') - 0.2; const tau = TB + (ts - ts0); place(O, tau, t); const to = ctx.word('out') - 0.4, tsq = ctx.word('squeezes') - 0.3, tdb = ctx.word('behind') - 0.5, th = ctx.word('horns') - 0.3;
  if (ts < ts0) SHOT.side(O); else if (ts < tsq) SHOT.tFace(O); else if (ts < ctx.word('driver') - 0.2) { const g = O.gary; cam(V(g.x - 6, 11.5, g.z - 11), V(g.x + 0.5, 0, g.z + 5), 46); } else cam(GW(O, 2.8, 5.0, -46), GW(O, -0.3, 0.8, -13), 38);
  if (ts < ts0) O.tp.expr('shock');
  ctx.tag('LANE RUNNING OUT', to, ts0, { col: 'red' }); ctx.tag('SLAMS ON THE BRAKES', ts0, tsq, { col: 'red' }); ctx.tag('SQUEEZES IN BEHIND', tsq, ctx.word('driver') - 0.1, { col: 'yellow' });
  ctx.tag('DRIVER BEHIND BRAKES HARD', ctx.word('driver') - 0.1, th, { col: 'red' }); ctx.tag('HORNS!', th, 99, { col: 'red' }); });
// 5 Tasha fuming
S_((ctx, O) => { const { ts, t } = ctx; const tau = 31 + ts; place(O, tau, t); SHOT.tFace(O); O.tp.expr(ts > ctx.word('saw') - 0.3 ? 'shock' : 'annoyed');
  ctx.tag('FUMING', ctx.word('fuming') - 0.3, ctx.word('saw') - 0.4, { col: 'red' }); ctx.tag('"HE SAW ME!"', ctx.word('saw') - 0.4, ctx.word('should') - 0.1, { col: 'yellow' }); ctx.tag('"HE SHOULD HAVE MOVED OVER!"', ctx.word('should') - 0.1, 99, { col: 'yellow' }); });
// 6 Gary's side
S_((ctx, O) => { const { ts, t } = ctx; const tau = 35 + ts; place(O, tau, t); SHOT.gFace(O); O.drv.expr('annoyed');
  ctx.tag('"LANE 2 WAS FULL"', ctx.word('lane') - 0.2, ctx.word("you're") - 0.2, { col: 'yellow' }); ctx.tag('"YOU\'RE THE ONE JOINING"', ctx.word("you're") - 0.2, 99, { col: 'yellow' }); });
// 7 Rule 259: on the joiner
S_((ctx, O) => { const { ts, t } = ctx; const tau = 15 + ts * 0.9; place(O, tau, t); SHOT.aerial(O, ts, 0.5);
  ctx.tag('RULE 259', ctx.word('nine') - 0.4, 99, { col: 'yellow', y: 470 }); ctx.tag('JOINERS: GIVE PRIORITY', ctx.word('priority') - 0.6, ctx.word('gap') - 0.4, { col: 'green' });
  ctx.tag('FIND A SAFE GAP', ctx.word('gap') - 0.4, ctx.word('speed') - 0.3, { col: 'green' }); ctx.tag('MATCH YOUR SPEED', ctx.word('speed') - 0.3, ctx.word('tasha') - 0.3, { col: 'green' });
  ctx.tag("THAT'S ON TASHA", ctx.word('tasha') - 0.3, 99, { col: 'red' }); ring(ctx, TW(O, 0, 0.8, 0), ctx.word('tasha') - 0.2, 99); });
// 8 but: change lanes if safe; Gary couldn't; braking hard at 70 = crash risk behind
S_((ctx, O) => { const { ts, t } = ctx; const tc = ctx.word("couldn't") - 0.4, tb = ctx.word('braking') - 0.3; let tau;
  if (ts < tc) { tau = 20 + ts * 0.6; place(O, tau, t); SHOT.high(O); } else if (ts < tb) { tau = 21 + (ts - tc) * 0.5; place(O, tau, t); SHOT.high(O); ring(ctx, O.van.g.position.clone().add(V(0, 1.4, 0)), tc + 0.1, tb); }
  else { tau = 26.2 + (ts - tb) * 0.55; place(O, tau, t); cam(GW(O, 3.0, 4.0, -54), GW(O, -0.3, 0.8, -18), 38); }
  ctx.tag('ADVICE: CHANGE LANES IF SAFE', ctx.word('official') - 0.2, tc, { col: 'yellow' }); ctx.tag("GARY COULDN'T", tc, tb, { col: 'red' });
  ctx.tag('BRAKE HARD AT 70?', tb, ctx.word('crash') - 0.4, { col: 'yellow' }); ctx.tag('CRASH RISK BEHIND YOU', ctx.word('crash') - 0.4, 99, { col: 'red' }); });
// 9 could Gary have eased off? Road Court can't decide; you're the jury
S_((ctx, O) => { const { ts, t } = ctx; const tau = 21.5 + ts * 0.5; place(O, tau, t); const tr = ctx.word('road') - 0.2, ty = ctx.word("you're") - 0.2;
  if (ts < tr) SHOT.side(O); else cam(V(O.gary.x + 30 - ts, 45 + ts * 2, O.gary.z + 40), V(O.gary.x - 4, 0, O.gary.z - 10), 40);
  ctx.tag('COULD GARY HAVE EASED OFF?', ctx.word('eased') - 0.6, tr, { col: 'yellow' }); ctx.tag("ROAD COURT CAN'T DECIDE", tr, ty, { col: 'red' }); ctx.tag("YOU'RE THE JURY", ty, 99, { col: 'green' }); });
// 10 G or T
S_((ctx, O) => { const { ts, t } = ctx; const tau = 21 + ts * 0.5; place(O, tau, t); SHOT.high(O);
  ctx.label('G', GW(O, 0, 2.2, 0), 0.2, 99, { bg: '#1f6bff' }); ctx.label('T', TW(O, 0, 2.2, 0), 0.5, 99, { bg: '#e76f51' });
  ctx.tag('GARY OR TASHA?', 0.1, ctx.word('comment') - 0.1, { col: 'yellow' }); ctx.tag('COMMENT G OR T 👇', ctx.word('comment') - 0.1, 99, { col: 'green' }); ctx.tag('FOLLOW FOR CASE 009', ctx.word('follow') - 0.1, 99, { col: 'yellow', y: 1420 }); });

VIDEO.segs = SEGS.map(f => ({ update(ctx) { f(ctx, ctx.O); } }));
