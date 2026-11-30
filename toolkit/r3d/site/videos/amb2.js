// Ambulance Part 2: narrow country lane. Kev stops on the bend and blocks everyone; Gary keeps going to a passing place.
// Lane centreline: straight north (+z) to s=50, right-hand 90° bend (R=28, centre (-28,50)), then straight west (-x).
import { THREE, V, lerp, seg, smooth, mat, box, sph, Car, HERO, Person, addFace, hoodie, makeSeated, Ambulance,
  cam, toScreen, lights, setMood, scene, mulberry, countryside, indicators, tree } from '../engine.js';

const R = 28, SB = 50, S1 = SB + Math.PI * R / 2, HW = 2.4, LO = 1.15; // half-width, left-lane offset
const PP0 = S1 + 32, PP1 = S1 + 50, PPW = 2.8;                          // passing place on the left
function P(s) { // centreline position + direction
  if (s <= SB) return { x: 0, z: s, dx: 0, dz: 1 };
  if (s <= S1) { const th = (s - SB) / R; return { x: -R + R * Math.cos(th), z: SB + R * Math.sin(th), dx: -Math.sin(th), dz: Math.cos(th) }; }
  return { x: -R - (s - S1), z: SB + R, dx: -1, dz: 0 };
}
const ppW = s => PPW * smooth(seg(s, PP0 - 6, PP0)) * (1 - smooth(seg(s, PP1, PP1 + 6)));
function at(s, off = LO, rev = false) { const p = P(s); const lx = p.dz, lz = -p.dx; // left normal
  return { x: p.x + lx * off, z: p.z + lz * off, h: Math.atan2(p.dx, p.dz) + (rev ? Math.PI : 0) }; }
const put = (v, s, off, rev) => { const a = at(s, off, rev); if (v.place) v.place(a.x, a.z, a.h, s); else v.set(a.x, a.z, a.h); };

const VIDEO = {
  episode: 'AMBULANCE · PART 2', wordCaps: true,
  build() {
    lights('day');
    countryside({ cx: -80, cz: 40, grass: '#7fa36a', clearX: 170, clearZ: 120 });
    box(600, 0.02, 600, mat('#7fa36a', { r: 1 }), V(-80, -0.16, 40), null, { cast: false });
    // road ribbon
    const pos = [], idx = []; let n = 0;
    for (let s = -80; s <= 320; s += 0.5) { const p = P(s), lx = p.dz, lz = -p.dx, wl = HW + ppW(s);
      pos.push(p.x + lx * wl, 0.012, p.z + lz * wl, p.x - lx * HW, 0.012, p.z - lz * HW);
      if (n) idx.push(2 * n - 2, 2 * n - 1, 2 * n, 2 * n - 1, 2 * n + 1, 2 * n); n++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const road = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#4a4e54', roughness: .93, side: THREE.DoubleSide })); road.receiveShadow = true; scene.add(road);
    // muddy verge strip
    // hedges both sides (tall: you can't see round the bend)
    const hg = new THREE.IcosahedronGeometry(1, 1), cnt = 2000, im = new THREE.InstancedMesh(hg, mat('#4f7f3e', { flat: true, r: 1 }), cnt); const Rn = mulberry(5);
    const q = new THREE.Quaternion(), sc = V(1, 1, 1), pp = V(0, 0, 0), m4 = new THREE.Matrix4(); let c = 0;
    for (let s = -80; s <= 320 && c < cnt - 2; s += 1.3) { const p = P(s), lx = p.dz, lz = -p.dx;
      for (const side of [1, -1]) { const d = side > 0 ? HW + ppW(s) + 1.3 : HW + 1.3; const k = 1.05 + Rn() * 0.4;
        pp.set(p.x + lx * d * side + (Rn() - .5) * .3, 1.1 * k, p.z + lz * d * side + (Rn() - .5) * .3); sc.set(1.2 * k, 1.5 * k, 1.2 * k); m4.compose(pp, q, sc); im.setMatrixAt(c++, m4); } }
    im.count = c; im.castShadow = true; scene.add(im);
    // a few trees behind the hedges
    for (let s = -60; s <= 300; s += 17) { const p = P(s), lx = p.dz, lz = -p.dx; const side = (Math.floor(s / 17) % 2) ? 1 : -1; tree(p.x + lx * 7.5 * side, p.z + lz * 7.5 * side, 1.1); }
    // vehicles
    const gary = new Car(HERO, { interior: true });
    const drv = addFace(hoodie(makeSeated(gary, new Person({ shirt: '#d62828', pants: '#2c3550', hair: '#3a2a1e', skin: '#c98d5e' }), -0.4, 0.1)));
    drv.shL.rotation.set(-1.05, 0, 0); drv.shR.rotation.set(-1.05, 0, 0);
    const gInd = indicators(gary, 1);
    const kev = new Car('#8d99ae', { interior: true, plate: 'KV66 PNC' });
    const kp = addFace(makeSeated(kev, new Person({ shirt: '#3a7d44', pants: '#2c3550', hair: '#c9a46b', skin: '#e9b98c' }), -0.4, 0.1));
    kp.shL.rotation.set(-1.05, 0, 0); kp.shR.rotation.set(-1.05, 0, 0);
    const onc = new Car('#eceff1', { plate: 'ON19 CAR' });
    const amb = new Ambulance();
    return { gary, drv, gInd, kev, kp, onc, amb };
  },
  frame(ctx) { const O = ctx.O; setMood('day', V(-20, 0, 60)); scene.fog.near = 120; scene.fog.far = 600;
    [O.gary, O.kev, O.onc].forEach(v => { v.g.visible = false; v.brake(false); }); O.amb.g.visible = false; O.gInd(ctx.t, false); O.kp.expr('neutral'); O.drv.expr('neutral'); },
  segs: [],
};
export default VIDEO;

const SEGS = []; const S_ = f => SEGS.push(f);
// ---- Kev's run, k = seconds since seg 1 start (can be negative for the hook / later re-use)
const KS0 = 47, KV = 9, KTB = 1.7, KA = 7;
const kevS = k => { if (k < KTB) return KS0 + KV * k; const d = Math.min(k - KTB, KV / KA); return KS0 + KV * KTB + KV * d - 0.5 * KA * d * d; };
const KSTOP = KS0 + KV * KTB + KV * KV / (2 * KA);
const kevMoving = k => k < KTB + KV / KA;
const ambGapK = k => 9.5 + 18 * (1 - smooth(seg(k, -0.5, 5.0)));
const ONC_ON = 7.0; // oncoming car starts (k)
const oncS = k => { const d = Math.max(0, k - ONC_ON), stop = KSTOP + 7.5, D = 118 - 9 * d - stop; return D > 6 ? stop + D : stop + 6 * Math.max(0, (D + 6) / 12) ** 2; };
function kevScene(O, ctx, k) {
  O.kev.g.visible = true; O.amb.g.visible = true; put(O.kev, kevS(k), LO); O.kev.brake(k > KTB - 0.05);
  put(O.amb, kevS(k) - ambGapK(k), LO); O.amb.flash(ctx.t, true);
  if (k > ONC_ON) { O.onc.g.visible = true; put(O.onc, oncS(k), -LO, true); O.onc.brake(oncS(k) < KSTOP + 13.4); }
  if (k > KTB - 0.2) O.kp.expr('shock');
}
// ---- Gary's run, gq = seconds since seg 5 start
const GV = 10, GT1 = 10.6, GS1 = 8 + GV * GT1, GA = GV * GV / (2 * (PP0 + 9 - GS1));
const gS = q => { if (q < GT1) return 8 + GV * q; const d = Math.min(q - GT1, GV / GA); return GS1 + GV * d - 0.5 * GA * d * d; };
const gOff = q => LO + (PPW + 0.05) * smooth(seg(gS(q), PP0 - 10, PP0 + 6));
const AW = GT1 + 3.0; const aS = q => { if (q < AW) return gS(q) - 13 - 18 * (1 - smooth(seg(q, -6, 2.5))) - 4 * smooth(seg(q, GT1, AW)); const d = q - AW; return gS(AW) - 17 + (d < 2 ? 2.25 * d * d : 9 + 9 * (d - 2)); };
const aOff = q => lerp(LO, 0.0, smooth(seg(q, AW - 0.4, AW + 1.6)));
function garyScene(O, ctx, q) { O.gary.g.visible = true; O.amb.g.visible = true; const st = q > GT1 + GV / GA - 0.05;
  put(O.gary, gS(q), gOff(q)); O.gary.brake(q > GT1 + 0.2 && !st ? true : st); O.gInd(ctx.t, q > GT1 - 0.6 && q < GT1 + GV / GA + 1.5);
  put(O.amb, aS(q), aOff(q)); O.amb.flash(ctx.t, true); }
const behind = (s, off, back, up, ahead, fov = 44) => { const a = at(s - back, off), b = at(s + ahead, off); cam(V(a.x, up, a.z), V(b.x, 0.8, b.z), fov); };
const BEND = (zoom = 0) => cam(V(-4.5, 34 + zoom, 52 - zoom * 0.3), V(-5.5, 0, 66.5), 44);

// 0 hook: Gary on the lane, ambulance closing behind
S_((ctx, O) => { const { ts } = ctx; const q = ts - 7.5; garyScene(O, ctx, q); O.gInd(ctx.t, false);
  behind(aS(q), LO, 15, 8, 22, 46);
  ctx.tag('AMBULANCE BEHIND YOU', 0.1, 99, { col: 'yellow', y: 470 }); ctx.tag('NARROW COUNTRY LANE', ctx.word('lane') - 0.4, 99, { col: 'green', y: 580 });
  ctx.tag('WHERE DO YOU STOP?', ctx.word('stop') - 0.4, 99, { col: 'red', y: 680 }); ctx.tag('PART 2', ctx.word('two') - 0.3, 99, { col: 'yellow', y: 1420 }); });
// 1 Kev panics and stops on the bend
S_((ctx, O) => { const { ts } = ctx; kevScene(O, ctx, ts);
  if (ts < 2.4) cam(V(6, 19, 30), V(-3, 0, 57), 44); else BEND();
  ctx.label('KEV', O.kev.g.position.clone().add(V(0, 2.3, 0)), 0.3, 99, { bg: '#5b6472' });
  ctx.tag('KEV PANICS', ctx.word('panics') - 0.3, 99, { col: 'yellow', y: 470 }); ctx.tag('BRAKES HARD', ctx.word('hard') - 0.4, 99, { col: 'red', y: 580 }); ctx.tag('STOPS ON THE BEND', ctx.word('bend') - 0.5, 99, { col: 'red', y: 680 }); });
// 2 the ambulance is stuck
S_((ctx, O) => { const { ts } = ctx; const k = 5.24 + ts; kevScene(O, ctx, k);
  cam(V(1.5, 21, 49), V(-4.5, 0, 63.5), 44);
  ctx.tag('AMBULANCE STUCK', ctx.word('stuck') - 0.4, 99, { col: 'red', y: 470 }); ctx.tag("CAN'T SEE ROUND THE BEND", ctx.word('see') - 0.3, 99, { col: 'yellow', y: 580 }); ctx.tag("CAN'T PASS", ctx.word('pass') - 0.4, 99, { col: 'red', y: 680 }); });
// 3 oncoming car: gridlock
S_((ctx, O) => { const { ts } = ctx; const k = 10.07 + ts; kevScene(O, ctx, k); BEND();
  ctx.tag('CAR COMING THE OTHER WAY', ctx.word('other') - 0.6, 99, { col: 'yellow', y: 470 }); ctx.tag('NOBODY CAN MOVE', ctx.word('nobody') - 0.2, 99, { col: 'red', y: 580 }); });
// 4 Rule 219
S_((ctx, O) => { const { ts } = ctx; kevScene(O, ctx, 30); BEND(14 * smooth(seg(ts, 0, 4)));
  ctx.tag('RULE 219', 0.1, 99, { col: 'yellow', y: 470 }); ctx.tag('LET IT PASS, BUT DON\'T STOP', ctx.word('pass') - 0.3, 99, { col: 'green', y: 580 });
  ctx.tag('ON A BEND', ctx.word('bend') - 0.3, 99, { col: 'red', y: 1420 }); ctx.tag('BROW OF A HILL', ctx.word('hill') - 0.3, 99, { col: 'red', y: 1520 }); ctx.tag('NARROW SECTION', ctx.word('road') - 0.5, 99, { col: 'red', y: 1620 }); });
// 5 Gary keeps going
S_((ctx, O) => { const { ts } = ctx; garyScene(O, ctx, ts); behind(aS(ts), LO, 15, 8, 22, 46);
  ctx.label('GARY', O.gary.g.position.clone().add(V(0, 2.3, 0)), 0.3, 99, { bg: '#1f6bff' });
  ctx.tag('GARY KEEPS GOING', ctx.word('keeps') - 0.3, 99, { col: 'green', y: 470 }); ctx.tag('NO HARSH BRAKING', ctx.word('harsh') - 0.5, 99, { col: 'green', y: 580 }); ctx.tag('NO PANIC', ctx.word('panic') - 0.4, 99, { col: 'green', y: 680 }); });
// 6 through the bend to the passing place
S_((ctx, O) => { const { ts } = ctx; const q = 5.83 + ts; garyScene(O, ctx, q);
  if (ts < 1.3) BEND(); else behind(gS(q) - 6, 0, 16, 13, 8, 48);
  if (ts > 0) ctx.label('PASSING PLACE', V(at(PP0 + 9, LO + PPW).x, 1.2, at(PP0 + 9, LO + PPW).z), ctx.word('passing') - 0.4, 99, { bg: '#2f6b3a' });
  ctx.tag('THROUGH THE BEND', 0.2, 99, { col: 'yellow', y: 470 }); ctx.tag('TO A PASSING PLACE', ctx.word('passing') - 0.4, 99, { col: 'green', y: 580 }); ctx.tag('IT CAN SEE AHEAD', ctx.word('see') - 0.4, 99, { col: 'green', y: 680 }); });
// 7 signal, pull in, stop; ambulance passes
S_((ctx, O) => { const { ts } = ctx; const q = 11.41 + ts; garyScene(O, ctx, q);
  cam(V(-22, 24, 66), V(-60, 0, 79.5), 46);
  ctx.tag('SIGNAL LEFT', 0.1, 99, { col: 'yellow', y: 470 }); ctx.tag('PULL IN AND STOP', ctx.word('stop') - 0.6, 99, { col: 'green', y: 580 }); ctx.tag('IT GETS PAST SAFELY', ctx.word('past') - 0.4, 99, { col: 'green', y: 680 }); });
// 8 don't mount the kerb / brake harshly
S_((ctx, O) => { const { ts } = ctx; const q = 17.24 + ts; garyScene(O, ctx, q); O.gInd(ctx.t, false);
  const g = at(gS(q), gOff(q)); cam(V(g.x + 9, 6.5, g.z - 5), V(g.x - 2, 0.9, g.z + 0.5), 40);
  ctx.tag("DON'T MOUNT THE KERB", ctx.word('kerb') - 0.4, 99, { col: 'red', y: 470 }); ctx.tag("DON'T BRAKE HARSHLY", ctx.word('harshly') - 0.5, 99, { col: 'red', y: 580 }); ctx.tag('FIRST SAFE PLACE', ctx.word('safe') - 0.4, 99, { col: 'green', y: 680 }); });
// 9 don't speed up
S_((ctx, O) => { const { ts } = ctx; O.amb.g.visible = true; O.gary.g.visible = true; put(O.gary, 60 + 9 * ts, LO); const sa = 60 - 16 + 9.6 * ts; put(O.amb, sa, LO); O.amb.flash(ctx.t, true);
  behind(52 + 9.3 * ts, 0, 24, 15, 2, 48);
  ctx.tag("DON'T SPEED UP", ctx.word('speed') - 0.3, 99, { col: 'red', y: 470 }); ctx.tag('STAY WITHIN THE LIMIT', ctx.word('limit') - 0.5, 99, { col: 'green', y: 580 }); ctx.tag('LET IT PASS', ctx.word('pass') - 0.4, 99, { col: 'green', y: 680 }); });
// 10 outro: back to Kev's jam
S_((ctx, O) => { const { ts } = ctx; kevScene(O, ctx, 30); BEND(14 - 14 * smooth(seg(ts, 0, 4)));
  ctx.tag('STOPPED ON THE BEND?', 0.1, 99, { col: 'yellow', y: 470 }); ctx.tag('BE HONEST', ctx.word('honest') - 0.4, 99, { col: 'green', y: 580 }); ctx.tag('FOLLOW FOR MORE TIPS', ctx.word('follow') - 0.2, 99, { col: 'green', y: 1420 }); });

VIDEO.segs = SEGS.map(f => ({ update(ctx) { f(ctx, ctx.O); } }));
