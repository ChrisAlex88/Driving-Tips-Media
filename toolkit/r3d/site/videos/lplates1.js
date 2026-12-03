// L plates myth-buster: Dad leaves the L plates on when he drives alone. Not an offence in GB (Highway Code: "should"
// remove or cover), but it misleads other drivers. Learners MUST display them.
// Residential road along x: kerbs z 28.5 / 35.5, eastbound (+x) lane centre z 30.25, westbound z 33.75.
import { THREE, V, lerp, seg, smooth, mat, box, Car, HERO, Person, addFace, hoodie, makeSeated,
  cam, lights, setMood, scene, glasses, tree, lamp, house, kerb } from '../engine.js';

const ZE = 30.25, ZW = 33.75, DRV = { x: -20, z: 23.6 };
const VIDEO = {
  episode: 'L PLATES · MYTH OR LAW?', wordCaps: true,
  build() {
    lights('day');
    box(700, 0.02, 400, mat('#7fa36a', { r: 1 }), V(0, -0.6, 30), null, { cast: false });
    const white = new THREE.MeshStandardMaterial({ color: '#ecece6', roughness: .6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    box(420, 0.16, 7, mat('#3f434a', { r: .9 }), V(20, -0.07, 32), null, { cast: false });
    for (let x = -188; x < 228; x += 6) box(3, 0.02, 0.12, white, V(x, 0.015, 32), null, { cast: false });
    kerb(-190, 28.5, 230, 28.5); kerb(-190, 35.5, 230, 35.5);
    const pave = mat('#b9b6ae', { r: .9 });
    box(420, 0.14, 2.2, pave, V(20, 0.07, 36.7), null, { cast: false }); box(420, 0.14, 2.2, pave, V(20, 0.07, 27.3), null, { cast: false });
    const COLS = ['#e2c9a6', '#d8b48f', '#efe3cf', '#c99b7a', '#e6d6bd', '#b9876a'];
    for (let i = 0; i < 38; i++) { const x = -175 + i * 10;
      house(x, 42, Math.PI, { w: 8, d: 6, h: 5.4, col: COLS[i % 6], roof: ['#a65a46', '#6d5a50'][i % 2], chimney: i % 2 === 0 });
      if (Math.abs(x + 20) > 1) house(x, 17.5, 0, { w: 8, d: 6, h: 5.4, col: COLS[(i + 3) % 6], roof: ['#6d5a50', '#a65a46'][i % 2], chimney: i % 3 === 0 });
      if (i % 3 === 1) { tree(x + 5, 39.6, 0.8); tree(x + 5, 24.2, 0.8); } }
    house(-20, 17.5, 0, { w: 8, d: 6, h: 5.4, col: '#efe3cf', roof: '#a65a46', chimney: true }); // Gary's house
    box(3.4, 0.03, 5.6, mat('#8d8a84', { r: .9 }), V(DRV.x, 0.02, 23.5), null, { cast: false }); // driveway
    for (let x = -170; x < 220; x += 30) { lamp(x, 37.9, Math.PI); lamp(x + 15, 26.1, 0); }
    // cars
    const fam = new Car(HERO, { interior: true });
    const LP = fam.g.children.filter(c => c.isMesh && c.geometry.type === 'PlaneGeometry' && [0.24, 0.34].some(w => Math.abs(c.geometry.parameters.width - w) < 1e-3));
    const gS = addFace(hoodie(makeSeated(fam, new Person({ shirt: '#d62828', pants: '#2c3550', hair: '#3a2a1e', skin: '#c98d5e' }), -0.4, 0.1)));
    gS.shL.rotation.set(-1.05, 0, 0); gS.shR.rotation.set(-1.05, 0, 0);
    const dadCol = { shirt: '#3b5b7a', pants: '#3a3f47', hair: '#8a8580', skin: '#c98d5e' };
    const dadP = glasses(addFace(makeSeated(fam, new Person(dadCol), 0.4, 0.06), { brow: '#6d6862' }), '#1b1b1f'); dadP.shL.rotation.set(-0.5, 0, -0.1); dadP.shR.rotation.set(-0.5, 0, 0.1);
    const dadD = glasses(addFace(makeSeated(fam, new Person(dadCol), -0.4, 0.1), { brow: '#6d6862' }), '#1b1b1f'); dadD.shL.rotation.set(-1.05, 0, 0); dadD.shR.rotation.set(-1.05, 0, 0);
    const dadW = glasses(addFace(new Person(dadCol), { brow: '#6d6862' }), '#1b1b1f');
    const brad = new Car('#23262b', { interior: true, plate: 'BR4D 0NE' });
    const bP = addFace(makeSeated(brad, new Person({ shirt: '#e0e0e0', pants: '#2c3550', hair: '#1f1a16', skin: '#e9b98c' }), -0.4, 0.1), { brow: '#1f1a16' });
    bP.shL.rotation.set(-1.05, 0, 0); bP.shR.rotation.set(-1.05, 0, 0);
    const onc = new Car('#eceff1', { interior: true, plate: 'ON19 CAR' });
    const oP = addFace(makeSeated(onc, new Person({ shirt: '#7a3fa0', pants: '#2c3550', hair: '#c9a46b', skin: '#e0b088' }), -0.4, 0.1), { brow: '#a08050' });
    oP.shL.rotation.set(-1.05, 0, 0); oP.shR.rotation.set(-1.05, 0, 0);
    return { fam, LP, gS, dadP, dadD, dadW, brad, bP, onc, oP };
  },
  frame(ctx) { const O = ctx.O; setMood('day', V(0, 0, 30)); scene.fog.near = 120; scene.fog.far = 500;
    [O.fam, O.brad, O.onc].forEach(c => { c.g.visible = false; c.brake(false); c.lightsOn(false); c.glass.opacity = 0.3; });
    [O.gS, O.dadP, O.dadD, O.dadW].forEach(p => { p.g.visible = false; p.expr('neutral'); p.headG.rotation.set(0, 0, 0); });
    O.bP.expr('neutral'); O.oP.expr('neutral'); O.LP.forEach(m => m.visible = true); },
  segs: [],
};
export default VIDEO;

const SEGS = []; const S_ = f => SEGS.push(f);
const E = Math.PI / 2, Wd = -Math.PI / 2;
const sat = (O, x) => { O.fam.g.visible = true; O.gS.g.visible = true; O.dadP.g.visible = true; O.fam.place(x, ZE, E, x); };
// ---- Monday timeline (tau = 0 at seg 2 start) ----
const dadX = t => -150 + 11 * t - 2.2 * smooth(seg(t, 13.6, 15.4));
const gapB = t => { if (t < 11) return 6.6 + 30 * (1 - smooth(seg(t, 0, 5.6)));
  if (t < 14.6) return lerp(6.6, -9, smooth(seg(t, 11, 14.6))); return -9 - 4 * (t - 14.6); };
const bradZ = t => ZE + 3.5 * (smooth(seg(t, 10.9, 12.1)) - smooth(seg(t, 13.5, 14.6)));
const oncX = t => { const X0 = 188.5; if (t < 12.8) return X0 - 11 * t; const d = Math.min(t - 12.8, 1.8); let x = X0 - 140.8 - (11 * d - 2.5 * d * d);
  if (t > 14.6) { const e = t - 14.6; x -= e < 1 ? 2 * e : 2 + (e < 3 ? 2 * (e - 1) + 2.25 * (e - 1) ** 2 : 13 + 11 * (e - 3)); } return x; };
function monday(O, ctx, t, { brad = true, onc = true } = {}) {
  O.fam.g.visible = true; O.dadD.g.visible = true; const xd = dadX(t); O.fam.place(xd, ZE, E, xd); O.fam.brake(t > 13.6 && t < 15.4);
  if (brad) { O.brad.g.visible = true; const xb = xd - gapB(t), zb = bradZ(t); const dz = bradZ(t + 0.1) - zb;
    O.brad.place(xb, zb, E - Math.atan2(dz, 1.4), xb); if (t > 3) O.bP.expr('annoyed'); }
  if (onc) { O.onc.g.visible = true; const xo = oncX(t); O.onc.place(xo, ZW, Wd, -xo); O.onc.brake(t > 12.6 && t < 15.6); O.onc.lightsOn(t > 12.4 && t < 15.8 && Math.floor(ctx.t * 6) % 2 === 0); if (t > 12.4) O.oP.expr('shock'); }
}
const side = (x, ahead = 2, dist = 9, up = 2.6, fov = 42) => cam(V(x + ahead, up, ZE - dist), V(x + ahead * 0.4, 0.9, ZE), fov);

// 0 hook: Dad alone, L plates on
S_((ctx, O) => { const { ts } = ctx; const x = -110 + 9 * ts; O.fam.g.visible = true; O.dadD.g.visible = true; O.fam.place(x, ZE, E, x);
  cam(V(x + 9 - ts * 0.3, 1.5, 28.9), V(x, 0.75, ZE), 40);
  ctx.label('DAD', O.fam.g.position.clone().add(V(0, 2.1, 0)), 0.4, ctx.word('on') - 0.6, { bg: '#3b5b7a' });
  ctx.tag('L PLATES ON', ctx.word('on') - 0.5, 99, { col: 'yellow', y: 470 }); ctx.tag('NO LEARNER IN THE CAR', ctx.word('on') - 0.1, 99, { col: 'yellow', y: 580 });
  ctx.tag('IS THAT ILLEGAL?', ctx.word('illegal') - 0.5, 99, { col: 'red', y: 680 }); });
// 1 Saturday practice: legal
S_((ctx, O) => { const { ts } = ctx; const x = -60 + 8 * ts; sat(O, x); O.dadP.headG.rotation.y = -0.25;
  cam(V(x + 2, 3.6, 38.6), V(x - 0.5, 0.5, ZE), 46);
  ctx.label('GARY · LEARNER', O.fam.g.position.clone().add(V(0, 1.75, 0)), 0.5, ctx.word('back') - 0.7, { bg: '#1f6bff' });
  ctx.tag('SATURDAY', 0.1, 99, { col: 'yellow', y: 470 }); ctx.tag('L PLATES FRONT + BACK', ctx.word('back') - 0.6, 99, { col: 'green', y: 580 });
  ctx.tag('SUPERVISOR 21 OR OVER', ctx.word('one') - 0.6, 99, { col: 'green', y: 680 }); ctx.tag('FULL LICENCE 3+ YEARS', ctx.word('years') - 0.8, 99, { col: 'green', y: 1420 }); });
// 2 Monday: Dad alone, plates still on
S_((ctx, O) => { const { ts } = ctx; const t = ts; monday(O, ctx, t); const x = dadX(t); cam(V(x + 0.5, 3.8, 38.6), V(x + 0.5, 0.5, ZE), 50);
  ctx.label('DAD', O.fam.g.position.clone().add(V(0, 1.75, 0)), 0.4, 2.0, { bg: '#3b5b7a' });
  ctx.tag('MONDAY', 0.1, 99, { col: 'yellow', y: 470 }); ctx.tag('DAD DRIVES ALONE', ctx.word('own') - 0.6, 99, { col: 'yellow', y: 580 }); ctx.tag('L PLATES STILL ON', ctx.word('car') - 0.6, 99, { col: 'red', y: 680 }); });
// 3 tailgater
S_((ctx, O) => { const { ts } = ctx; const t = 5.84 + ts; monday(O, ctx, t); const x = dadX(t) - 3.3; cam(V(x - 13, 8, ZE + 7), V(x + 1, 0.5, ZE), 44);
  ctx.tag('HE THINKS DAD\'S A LEARNER', ctx.word('learner') - 0.6, 99, { col: 'yellow', y: 470 }); ctx.tag('TAILGATING', ctx.word('bumper') - 0.6, 99, { col: 'red', y: 580 }); });
// 4 overtake into oncoming car
S_((ctx, O) => { const { ts } = ctx; const t = 10.46 + ts; monday(O, ctx, t); const x = dadX(t); cam(V(x - 14, 13, ZE - 13), V(x + 10, 0, 32), 46);
  ctx.tag('OVERTAKES ON A BUSY ROAD', ctx.word('overtake') - 0.4, 99, { col: 'red', y: 470 }); ctx.tag('WAY TOO CLOSE', ctx.word('close') - 0.4, 99, { col: 'red', y: 580 }); });
// 5 is Dad breaking the law?
S_((ctx, O) => { const { ts } = ctx; const t = 16.08 + ts; monday(O, ctx, t); const x = dadX(t); cam(V(x - 8, 9.5, ZE + 7), V(x + 0.8, 0.5, ZE), 46);
  ctx.tag('IS DAD BREAKING THE LAW?', 0.1, 99, { col: 'yellow', y: 470 }); ctx.tag('COMMENT YES OR NO', ctx.word('yes') - 0.4, 99, { col: 'green', y: 580 }); });
// 6 answer: no, it's advice
S_((ctx, O) => { const { ts } = ctx; O.fam.g.visible = true; O.fam.place(DRV.x, DRV.z, Math.PI, 0);
  const k = smooth(seg(ts, 0, 8)); cam(V(DRV.x + 3.2 - 1.2 * k, 1.9, 31.5 - 1.2 * k), V(DRV.x, 0.8, DRV.z + 1.2), 40);
  ctx.tag('ANSWER: NO', ctx.word('no') - 0.4, 99, { col: 'green', y: 470 }); ctx.tag('HIGHWAY CODE: "SHOULD"', ctx.word('should') - 0.4, 99, { col: 'yellow', y: 580 });
  ctx.tag('REMOVE OR COVER THEM', ctx.word('remove') - 0.2, 99, { col: 'yellow', y: 680 }); ctx.tag('ADVICE, NOT LAW', ctx.word('advice') - 0.4, 99, { col: 'green', y: 1420 }); });
// 7 but it misleads other drivers
S_((ctx, O) => { const { ts } = ctx; const t = 4.2 + ts * 0.9; monday(O, ctx, t, { onc: false }); O.bP.expr('annoyed'); const xb = dadX(t) - gapB(t);
  O.brad.glass.opacity = 0.12; cam(V(xb + 0.6, 1.55, ZE + 2.7), V(xb - 0.25, 1.25, ZE + 0.4), 32);
  ctx.tag('IT SAYS "LEARNER"', ctx.word('learner') - 0.4, 99, { col: 'yellow', y: 470 }); ctx.tag('BUT THERE ISN\'T ONE', ctx.word('not') - 0.6, 99, { col: 'yellow', y: 580 }); ctx.tag('SOME GET IMPATIENT', ctx.word('impatient') - 0.6, 99, { col: 'red', y: 680 }); });
// 8 the law: learners MUST display L plates
S_((ctx, O) => { const { ts } = ctx; const x = -30 + 8 * ts; sat(O, x); cam(V(x - 8.5, 2.2, ZE - 1.6), V(x, 0.8, ZE), 40);
  ctx.tag('THE LAW', ctx.word('law') - 0.4, 99, { col: 'yellow', y: 470 }); ctx.tag('LEARNER: L PLATES A MUST', ctx.word('must') - 0.3, 99, { col: 'green', y: 580 });
  ctx.tag('FRONT AND BACK', ctx.word('back') - 0.6, 99, { col: 'green', y: 680 }); ctx.tag('FORGET THEM: FINE + POINTS', ctx.word('points') - 1.0, 99, { col: 'red', y: 1420 }); });
// 9 magnetic plates: off after, on before
S_((ctx, O) => { const { ts } = ctx; O.fam.g.visible = true; O.fam.place(DRV.x, DRV.z, Math.PI, 0); const tOff = ctx.word('off'), tOn = ctx.word('back') + 0.2;
  O.dadW.g.visible = true; O.dadW.at(DRV.x + 1.1, DRV.z + 3.15, Math.PI).walk(0); O.dadW.headG.rotation.x = 0.35;
  const reach = smooth(seg(ts, tOff - 0.8, tOff - 0.2)) * (1 - smooth(seg(ts, tOff + 0.3, tOff + 0.8))) + smooth(seg(ts, tOn - 0.8, tOn - 0.2)) * (1 - smooth(seg(ts, tOn + 0.3, tOn + 0.8)));
  O.dadW.shR.rotation.set(-1.1 * reach, 0, 0);
  O.LP.forEach(m => m.visible = ts < tOff || ts > tOn);
  cam(V(DRV.x - 1.6, 2.1, 32.2), V(DRV.x + 1.0, 0.9, DRV.z + 2.0), 46);
  ctx.tag('MAGNETIC L PLATES', ctx.word('magnetic') - 0.3, 99, { col: 'green', y: 470 }); ctx.tag('OFF WHEN YOU\'RE DONE', tOff - 0.4, 99, { col: 'yellow', y: 580 }); ctx.tag('ON BEFORE EVERY DRIVE', tOn - 0.4, 99, { col: 'green', y: 680 }); });
// 10 outro
S_((ctx, O) => { const { ts } = ctx; const x = 10 + 8 * ts; sat(O, x); const k = smooth(seg(ts, 0, 5)); cam(V(x - 10 - 6 * k, 7.5 + 10 * k, ZE + 7 + 4 * k), V(x + 2, 0.5, 31), 44);
  ctx.tag('DID YOU THINK IT WAS ILLEGAL?', 0.1, 99, { col: 'yellow', y: 470 }); ctx.tag('COMMENT YES OR NO', ctx.word('yes') - 0.4, 99, { col: 'green', y: 580 }); ctx.tag('FOLLOW FOR MORE TIPS', ctx.word('follow') - 0.2, 99, { col: 'green', y: 1420 }); });

VIDEO.segs = SEGS.map(f => ({ update(ctx) { f(ctx, ctx.O); } }));
