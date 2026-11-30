// Stopping distances (Highway Code typical figures): Gary's car stops from each speed; yellow = thinking, red = braking.
// Straight country road heading north (-z). The "danger" line is at z = 0; Gary's lane x = -1.75.
import { THREE, V, lerp, seg, easeOut, smooth, mat, box, Car, HERO, Person, addFace, hoodie, makeSeated, cam, toScreen, lights, setMood, scene, countryside, treeBelt, mulberry } from '../engine.js';

const X1 = -1.75, HN = Math.PI, MPH = 0.44704;
// Highway Code: thinking, braking (m), car lengths
const D = { 20: [6, 6, 3], 30: [9, 14, 6], 40: [12, 24, 9], 50: [15, 38, 13], 60: [18, 55, 18], 70: [21, 75, 24] };
const clamp01 = k => Math.min(1, Math.max(0, k));
// distance travelled past the danger line after time u (s) from the line, at speed mph
function travel(mph, u) { const v = mph * MPH, [T, B] = D[mph]; const tt = T / v; if (u <= tt) return u * v; const a = v * v / (2 * B), ub = u - tt; const tb = v / a; const w = Math.min(ub, tb); return T + v * w - 0.5 * a * w * w; }
function speedAt(mph, u) { const v = mph * MPH, [T, B] = D[mph]; const tt = T / v; if (u <= tt) return v; const a = v * v / (2 * B); return Math.max(0, v - a * (u - tt)); }

const VIDEO = {
  episode: 'STOPPING DISTANCES', wordCaps: true,
  build() {
    lights('day');
    const Z0 = 120, Z1 = -420, L = Z0 - Z1, ZC = (Z0 + Z1) / 2;
    countryside({ cx: 0, cz: -100, grass: '#7fa36a', clearX: 170, clearZ: 700 });
    box(400, 0.02, L + 300, mat('#7fa36a', { r: 1 }), V(0, -0.16, ZC), null, { cast: false });
    const asph = mat('#45494f', { r: .92 }), white = new THREE.MeshStandardMaterial({ color: '#ecece6', roughness: .6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    box(7.4, 0.16, L, asph, V(0, -0.07, ZC), null, { cast: false });
    for (const x of [-3.55, 3.55]) box(0.12, 0.02, L, white, V(x, 0.015, ZC), null, { cast: false });
    { const n = Math.floor(L / 9), im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.02, 3), white, n), m4 = new THREE.Matrix4(); for (let i = 0; i < n; i++) { m4.makeTranslation(0, 0.015, Z1 + i * 9 + 1.5); im.setMatrixAt(i, m4); } scene.add(im); }
    // danger line + car-length ticks every 4 m on the left verge edge
    box(3.4, 0.022, 0.35, new THREE.MeshStandardMaterial({ color: '#e63946', roughness: .5, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), V(X1, 0.017, 0), null, { cast: false });
    for (let i = 1; i <= 50; i++) box(0.9, 0.022, 0.16, white, V(-4.3, 0.02, -i * 4), null, { cast: false });
    for (let i = 1; i <= 50; i++) box(0.9, 0.06, 0.16, mat('#f5c518', { r: .5 }), V(-4.3, -0.01, -i * 4), null, { cast: false });
    treeBelt([-14, -60], Z0, Z1, 380, 11); treeBelt([110, 160], Z0, Z1, 200, 17);
    // growing strips
    const sm = (c, op = 0.85) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const strip = (c, op) => { const g = new THREE.BoxGeometry(2.2, 0.01, 1); g.translate(0, 0, -0.5); const m = new THREE.Mesh(g, sm(c, op)); m.position.set(X1, 0.03, 0); m.renderOrder = 5; scene.add(m); return m; };
    const think = strip('#f5c518'), brake = strip('#e63946'), wet = strip('#3a8dff', 0.5);
    const gary = new Car(HERO, { interior: true });
    const drv = addFace(hoodie(makeSeated(gary, new Person({ shirt: '#d62828', pants: '#2c3550', hair: '#3a2a1e', skin: '#c98d5e' }), -0.4, 0.1)));
    drv.shL.rotation.set(-1.05, 0, 0); drv.shR.rotation.set(-1.05, 0, 0);
    return { gary, drv, think, brake, wet };
  },
  frame(ctx) { const O = ctx.O; setMood('day', V(X1, 0, -40)); scene.fog.color.set(0xd3e2ec); scene.fog.near = 200; scene.fog.far = 1200; O.wet.visible = false; O.think.visible = O.brake.visible = false; O.gary.brake(false); O.gary.g.rotation.x = 0; },
  segs: [],
};
export default VIDEO;

// place Gary for a run at mph, u seconds after crossing the line (negative = approaching); returns distance past the line
function run(O, mph, u, approach = true) {
  const v = mph * MPH; const [T, B] = D[mph]; const d = u < 0 ? u * v : travel(mph, u);
  // car front is ~2.2 m ahead of its centre: the front bumper meets the line at d = 0
  O.gary.place(X1, -d + 2.2, HN, d + 1000); const s = u < 0 ? v : speedAt(mph, u); const braking = d > T && s > 0.05;
  O.gary.brake(braking || (u > 0 && s <= 0.05)); O.gary.g.rotation.x = braking ? 0.02 : 0;
  O.think.visible = O.brake.visible = d > 0; O.think.scale.z = Math.max(0.01, Math.min(d, T)); O.brake.position.z = -T; O.brake.scale.z = Math.max(0.01, d - T); O.brake.visible = d > T;
  return { d, T, B, done: u > 0 && s <= 0.05 };
}
// side camera that widens to frame the whole stopping distance
function frameCam(O, L) { cam(V(X1 + 5, 6 + L * 0.32, 14 + L * 0.12), V(X1, 0, -L * 0.6), 44); }

const SEGS = []; const S_ = f => SEGS.push(f);
const K = 1.25; // demo playback speed
function demo(mph, word) { S_((ctx, O) => { const { ts } = ctx; const u = (ts - 0.2) * K - 0.25; const r = run(O, mph, u); const L = D[mph][0] + D[mph][1];
  frameCam(O, Math.max(14, L * smooth(seg(ts, 0, 1.6)) + 6));
  ctx.tag(mph + ' MPH', 0.05, 99, { col: 'yellow', y: 470 });
  ctx.tag(L + ' METRES', ctx.word('metres') - 0.6, 99, { col: 'red' }); ctx.tag('≈ ' + D[mph][2] + ' CAR LENGTHS', ctx.word('car') - 0.3, 99, { col: 'green', y: 680 }); }); }
// 0 hook: 70 mph approach
S_((ctx, O) => { const { ts } = ctx; run(O, 70, -3.2 + ts * 0.45); cam(V(O.gary.x + 9, 3.5, O.gary.z + 14), V(X1, 0.8, O.gary.z - 10), 42);
  ctx.tag('STOPPING DISTANCE AT 70?', 0.1, ctx.word('twenty') - 0.3, { col: 'yellow', y: 470 }); ctx.tag('MOST DRIVERS ARE WAY OFF', ctx.word('most') - 0.2, ctx.word('twenty') - 0.3, { col: 'red', y: 580 }); ctx.tag("LET'S BUILD UP FROM 20", ctx.word('twenty') - 0.3, 99, { col: 'green' }); });
// 1 thinking + braking (30 mph example, finished)
S_((ctx, O) => { const { ts } = ctx; run(O, 30, 9); frameCam(O, 30);
  ctx.tag('THINKING DISTANCE', ctx.word('thinking') - 0.3, 99, { col: 'yellow', y: 470 }); ctx.tag('+ BRAKING DISTANCE', ctx.word('braking') - 0.3, 99, { col: 'red', y: 580 });
  ctx.label('THINKING', V(X1 + 1.8, 0.4, -4.5), ctx.word('thinking') - 0.2, 99, { bg: '#c9a000' }); ctx.label('BRAKING', V(X1 + 1.8, 0.4, -16), ctx.word('braking') - 0.2, 99, { bg: '#c1121f' }); });
demo(20); demo(30); demo(40); demo(50); demo(60);
// 7 and seventy? approach, freeze at the line
S_((ctx, O) => { const { ts } = ctx; const u = Math.min(-0.0, -1.2 + ts * 1.1); run(O, 70, u); frameCam(O, 30);
  ctx.tag('70 MPH', 0.05, 99, { col: 'yellow', y: 470 }); ctx.tag('PAUSE + GUESS', ctx.word('pause') - 0.2, 99, { col: 'green' }); });
// 8 96 metres
S_((ctx, O) => { const { ts } = ctx; const r8 = run(O, 70, ts * 1.0); frameCam(O, Math.max(30, r8.d + 8));
  ctx.tag('70 MPH', 0.05, 99, { col: 'yellow', y: 470 }); ctx.tag('96 METRES', ctx.word('six') - 0.6, 99, { col: 'red' }); ctx.tag('≈ 24 CAR LENGTHS', ctx.word('twenty') - 0.3, 99, { col: 'green', y: 680 });
  ctx.tag('NEARLY A FOOTBALL PITCH', ctx.word('pitch') - 0.9, 99, { col: 'yellow', y: 790 }); });
// 9 thinking distance: before you touch the brake
S_((ctx, O) => { const { ts } = ctx; run(O, 70, 9); cam(V(X1 + 4.5, 8, 9), V(X1, 0, -13), 40);
  ctx.label('21 M', V(X1 + 1.6, 0.4, -10.5), 0.3, 99, { bg: '#c9a000' });
  ctx.tag('THINKING DISTANCE', ctx.word('yellow') - 0.3, ctx.word('car') - 0.2, { col: 'yellow' }); ctx.tag('BEFORE YOU EVEN BRAKE', ctx.word('car') - 0.2, 99, { col: 'red' }); });
// 10 wet: at least double
S_((ctx, O) => { const { ts } = ctx; run(O, 70, 9); const k = smooth(seg(ts, ctx.word('wet') - 0.3, ctx.word('double') - 0.2)); O.wet.visible = k > 0.01; O.wet.position.z = -96; O.wet.scale.z = Math.max(0.01, 96 * k);
  frameCam(O, 100 + 96 * k);
  ctx.tag('DRY ROAD: 96 M', ctx.word('dry') - 0.3, ctx.word('wet') - 0.3, { col: 'yellow' }); ctx.tag('WET: AT LEAST DOUBLE', ctx.word('wet') - 0.3, 99, { col: 'red' }); });
// 11 outro
S_((ctx, O) => { const { ts } = ctx; run(O, 70, 9); frameCam(O, 100 - ts * 4);
  ctx.tag('LEARN THESE FOR YOUR THEORY TEST', 0.1, ctx.word('what') - 0.2, { col: 'green' }); ctx.tag('WHAT DID YOU GUESS FOR 70? 👇', ctx.word('what') - 0.2, 99, { col: 'yellow' }); });

VIDEO.segs = SEGS.map(f => ({ update(ctx) { f(ctx, ctx.O); } }));
