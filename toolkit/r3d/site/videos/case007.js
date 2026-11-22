// Road Court — Case 007: the jam. All lanes crawling; Callum (red hatchback) swaps left to lane 1, flies past 5 vehicles,
// then cuts back into a tiny gap in front of a lorry. A marked police car in lane 3 saw it. Rule 268.
// Motorway heading north (-z, heading PI). Lanes: L1 -3.5, L2 0, L3 3.5; hard shoulder -6.9.
import { THREE, V, lerp, seg, easeOut, smooth, mat, box, sbox, Car, HERO, Person, addFace, hoodie, makeSeated,
  cam, toScreen, lights, setMood, scene, officer, crashBarrier, mulberry, countryside, policeCar, treeBelt, canvasTex, Lorry, Bus } from '../engine.js';

const HN = Math.PI, L1 = -3.5, L2 = 0, L3 = 3.5, HS = -6.9;
const clamp01 = k => Math.min(1, Math.max(0, k));
const pw = (pts, t) => { if (t <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i]; return lerp(va, vb, smooth((t - a) / (b - a))); } return pts[pts.length - 1][1]; };
// lane speeds (m/s) and integrated distance travelled
const v2 = t => 3.0, v1 = t => pw([[0, 4.5], [30.4, 4.5], [32.0, 1.6], [999, 1.6]], t);
const DT = 0.01, N = 12000, S1 = new Float32Array(N); for (let i = 1; i < N; i++) S1[i] = S1[i - 1] + v1(i * DT) * DT;
const at = (A, t) => { const f = Math.max(0, Math.min(N - 2, t / DT)), i = Math.floor(f); return lerp(A[i], A[i + 1], f - i); };
const S2 = t => 3.0 * t;
const zAbs = (rel, t) => -S2(t) + rel;                         // lane-2 frame: rel to Gary
const relL1 = (p, t) => p - (at(S1, t) - S2(t));               // lane-1 vehicle relative to Gary (p = its rel at t=0)
const p1At = (rel, tr) => rel + (at(S1, tr) - S2(tr));         // lane-1 vehicle with relative position `rel` at time tr
const TC = 33.6;                                                // Callum completes the cut-in
const brakeD = t => pw([[TC, 0], [TC + 1.4, 2.2], [999, 2.2]], t);
const calRel = t => pw([[0, 6.6], [22.9, 6.6], [32.0, -62], [TC + 0.2, -63], [999, -63]], t);
const calX = t => pw([[0, L2], [22.9, L2], [24.0, L1], [32.0, L1], [TC, L2], [999, L2]], t);
const T_STOP = 55.0;                                            // after this Callum is stopped on the hard shoulder
const ZSTOP = zAbs(-63, T_STOP);

// lane 2 (front to back): rel position of origin, kind, colour
const LANE2 = [[-100.8, 'car', '#8d99ae'], [-94.4, 'car', '#e9ecef'], [-88.0, 'car', '#3a7d44'], [-81.6, 'car', '#2b2d42'], [-75.2, 'car', '#b5b8bd'], [-68.8, 'car', '#5e548e'],
  [-51.1, 'lorry', '#c8102e', 1], [-38.45, 'car', '#d9d9d9', 1], [-32.05, 'car', '#264653', 1], [-25.65, 'car', '#a8dadc', 1], [-12.65, 'lorry', '#1f4e8c', 1],
  [13.2, 'car', '#e07a5f', 1], [19.6, 'car', '#f2cc8f', 1], [26.0, 'car', '#81b29a', 1], [38.7, 'lorry', '#2f6b4f', 1], [55.2, 'car', '#3d405b', 1], [61.6, 'car', '#9b2226', 1]];
const LANE3 = [-96, -89.6, -83.2, -76.8, -70.4, -64, -57.6, -51.2, -44.8, -38.4, -32, -25.6, -19.2, -12.8, -6.4, 0, 6.4, 12.8, /* police at 20 */ 27.2, 33.6, 40, 46.4, 52.8];
const LANE1 = [[-76, 'bus'], [-90.4, 'car'], [-96.8, 'car'], [-103.2, 'car'], [22, 'car'], [28.4, 'car'], [41.2, 'lorry'], [57.5, 'car'], [63.9, 'car']];   // rel at t = 32 for the bus group, t = 23 for the rest

const VIDEO = {
  episode: 'CASE 007', wordCaps: true,
  build() {
    lights('day');
    const Z0 = 360, Z1 = -1400, L = Z0 - Z1, ZC = (Z0 + Z1) / 2;
    countryside({ cx: 0, cz: -500, grass: '#7fa36a', clearX: 90, clearZ: 950 });
    box(500, 0.02, L + 400, mat('#7fa36a', { r: 1 }), V(0, -0.16, ZC), null, { cast: false });
    const asph = mat('#45494f', { r: .92 }), white = new THREE.MeshStandardMaterial({ color: '#ecece6', roughness: .6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    box(17.1, 0.16, L, asph, V(-1.65, -0.07, ZC), null, { cast: false });
    box(11.0, 0.16, L, asph, V(13.25, -0.07, ZC), null, { cast: false });
    box(1.1, 0.17, L, mat('#7c9f69', { r: 1 }), V(7.45, -0.065, ZC), null, { cast: false });
    for (const x of [-8.55, -5.25, 5.25, 8.1, 18.6]) box(x === -5.25 ? 0.2 : 0.15, 0.02, L, white, V(x, 0.015, ZC), null, { cast: false });
    const n = Math.floor(L / 12), geo = new THREE.BoxGeometry(0.15, 0.02, 3), m4 = new THREE.Matrix4();
    for (const x of [-1.75, 1.75, 11.5, 15.0]) { const im = new THREE.InstancedMesh(geo, white, n); for (let i = 0; i < n; i++) { m4.makeTranslation(x, 0.015, Z1 + i * 12 + 1.5); im.setMatrixAt(i, m4); } scene.add(im); }
    crashBarrier(6.6, Z1, Z0);
    treeBelt([-16, -70], Z0, Z1, 800, 34); treeBelt([24, 80], Z0, Z1, 800, 39);
    { const bg = new THREE.IcosahedronGeometry(1, 1), nb = Math.floor(L / 2.6), im = new THREE.InstancedMesh(bg, mat('#5a8a48', { flat: true, r: 1 }), nb * 2); const R = mulberry(3); const q = new THREE.Quaternion(), s = V(1, 1, 1), p = V(0, 0, 0); let c = 0;
      for (let i = 0; i < nb; i++) for (const x of [-12.5, 21.5]) { const k = 1.0 + R() * 0.6; p.set(x + R() * 0.6, 0.5 * k, Z1 + i * 2.6); s.set(k * 1.1, k * 0.8, k * 1.1); m4.compose(p, q, s); im.setMatrixAt(c++, m4); } scene.add(im); }
    { const pg = new THREE.BoxGeometry(0.12, 1.0, 0.12), np = Math.floor(L / 50), im = new THREE.InstancedMesh(pg, mat('#f2f2f2', { r: .5 }), np); for (let i = 0; i < np; i++) { m4.makeTranslation(-9.3, 0.5, Z1 + i * 50); im.setMatrixAt(i, m4); } scene.add(im); }
    // green / red lane overlays
    const strip = (c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 90), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.28, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; m.visible = false; scene.add(m); return m; };
    // vehicles and people
    const gary = new Car(HERO, { interior: true, lplate: false });
    const drv = addFace(hoodie(makeSeated(gary, new Person({ shirt: '#d62828', pants: '#2c3550', hair: '#3a2a1e', skin: '#c98d5e' }), -0.4, 0.1)));
    drv.shL.rotation.set(-1.05, 0, 0.05); drv.shR.rotation.set(-1.05, 0, -0.05);
    const cal = new Car('#d61f2c', { interior: true, plate: 'CL21 WVE' }); cal.g.scale.set(0.97, 0.95, 0.94);
    const cd = addFace(makeSeated(cal, new Person({ shirt: '#22303f', pants: '#2b2b30', hair: '#2a1a10', skin: '#e3b48b' }), -0.4, 0.1), { brow: '#2a1a10' });
    cd.shL.rotation.set(-1.05, 0, 0.05); cd.shR.rotation.set(-1.05, 0, -0.05);
    const pol = policeCar(new Car('#f3f5f6', { plate: 'PO22 MWY' }));
    const cop = officer(); cop.g.visible = false;
    const plates = i => 'JM' + (10 + i) + ' ' + ['ABC', 'DEF', 'GHJ', 'KLM', 'NPR', 'STU', 'VWX', 'YZA'][i % 8];
    const l2 = LANE2.map(([r, k, c], i) => k === 'car' ? new Car(c, { plate: plates(i) }) : new Lorry(c, '#eef0f2', { stripe: '#c8102e', plate: 'HG' + (20 + i) + ' LRY' }));
    const l3 = LANE3.map((r, i) => new Car(['#e9ecef', '#30343a', '#9aa3ad', '#2f5d8a', '#c9a227', '#7a1f2b', '#3a7d44', '#b5b8bd'][i % 8], { plate: plates(i + 20) }));
    const l1 = LANE1.map(([r, k], i) => k === 'bus' ? new Bus('#e9ecef', '#1f4e8c', { dest: 'X42 CITY' }) : k === 'lorry' ? new Lorry('#f2a900', '#e9ecef', { stripe: '#2f6b4f' }) : new Car(['#eceff1', '#264653', '#e76f51', '#457b9d', '#8d99ae', '#d9d9d9', '#5e548e', '#2b2d42'][i % 8], { plate: plates(i + 40) }));
    const opp = ['#eceff1', '#30343a', '#a51c30', '#9aa3ad', '#2f5d8a', '#c9a227'].map((c, i) => new Car(c, { plate: 'OP' + (70 + i) + ' CAR' }));
    return { gary, drv, cal, cd, pol, cop, l1, l2, l3, opp, ok: strip(0x22c55e), bad: strip(0xef4444) };
  },
  frame(ctx) {
    const { O, t } = ctx; O.cop.g.visible = false; O.ok.visible = O.bad.visible = false;
    O.drv.expr('neutral'); O.cd.expr('annoyed'); O.drv.headG.rotation.set(0, 0, 0); O.cd.headG.rotation.set(0, 0, 0); O.cd.shR.rotation.set(-1.05, 0, -0.05);
    O.gary.glass.opacity = 0.45; O.cal.glass.opacity = 0.45; place(O, t);
  },
  segs: [
    // 0 cold open: the cut-in
    { update(ctx) { const { O, ts } = ctx; place(O, 31.0 + ts * 0.55); const c = O.cal; cam(V(c.x + 9, 13, c.z + 20), V(c.x - 1, 0, c.z - 4), 42);
        ring(ctx, c.world(0, 1.0, 0), 0.2, ''); ctx.tag('OVERTAKE ON THE LEFT?', 0.2, ctx.word('thinks') - 0.2, { col: 'yellow' }); ctx.tag('HE THINKS SO', ctx.word('thinks') - 0.2, 99, { col: 'red' }); } },
    // 1 case seven: the jam
    { update(ctx) { const { O, ts } = ctx; place(O, 10 + ts); const g = O.gary; cam(V(10, 34 + ts, g.z + 52), V(-1, 0, g.z - 30), 42); ctx.tag('THE JAM', ctx.word('jam') - 0.3, 99, { col: 'red' }); } },
    // 2 all lanes crawling; Gary behind a lorry; patient
    { update(ctx) { const { O, ts, t } = ctx; place(O, t); const g = O.gary; const tg = ctx.word("gary's") - 0.2, tp = ctx.word('patient') - 0.2;
        if (ts < tg) cam(V(9, 22, g.z + 30), V(-1, 0, g.z - 20), 42); else if (ts < tp) cam(g.world(-1.3, 2.4, -8.5), g.world(0, 1.4, 8), 44); else { g.glass.opacity = 0.15; O.drv.expr('smug'); cam(g.world(-0.3, 1.5, 2.7), g.world(-0.4, 1.25, -0.1), 32); }
        ctx.tag('ALL LANES CRAWLING', ctx.word('crawling') - 0.2, tg, { col: 'red' }); ctx.label('GARY', g.world(0, 2.2, 0), tg, tp, { bg: '#1f6bff' }); ctx.tag('BEHIND A LORRY', ctx.word('lorry') - 0.2, tp, { col: 'yellow' }); ctx.tag('PATIENT', tp, 99, { col: 'green' }); } },
    // 3 Callum, red hatchback, not having it
    { update(ctx) { const { O, ts, t } = ctx; place(O, t); const c = O.cal; const tn = ctx.word('not') - 0.3;
        if (ts < tn) cam(c.world(-1.2, 2.0, -7.5), c.world(0, 1.2, 8), 42); else { c.glass.opacity = 0.15; O.cd.expr('annoyed'); cam(c.world(-0.3, 1.5, 2.7), c.world(-0.4, 1.25, -0.1), 32); }
        ctx.label('CALLUM', c.world(0, 2.1, 0), ctx.word('callum') - 0.1, tn, { bg: '#e63946' }); ctx.tag('RED HATCHBACK', ctx.word('red') - 0.15, ctx.word('stuck') - 0.1, { col: 'red' }); ctx.tag('STUCK BEHIND THE LORRY', ctx.word('stuck') - 0.1, tn, { col: 'yellow' }); ctx.tag('NOT HAVING IT', tn, 99, { col: 'red' }); } },
    // 4 lane 1 quicker; Callum swings left
    { update(ctx) { const { O, ts, t } = ctx; place(O, t); const c = O.cal; const tsw = ctx.word('swings') - 0.3;
        if (ts < tsw) { cam(V(-14, 18, c.z + 24), V(-2, 0, c.z - 10), 42); O.ok.visible = true; O.ok.position.set(L1, 0.03, c.z - 20); } else cam(c.world(-0.8, 2.2, -8.5), c.world(0.5, 1.0, 6), 44);
        ctx.tag('LANE 1 A BIT QUICKER', ctx.word('quicker') - 0.2, tsw, { col: 'yellow' }); ctx.tag('SWINGS LEFT', tsw + 0.2, 99, { col: 'red' }); } },
    // 5 flies up the inside past five vehicles
    { update(ctx) { const { O, ts, t } = ctx; place(O, t); const c = O.cal; cam(V(-8.4, 1.6, c.z + 7), V(-2.5, 1.0, c.z - 5), 42);
        ctx.tag('UP THE INSIDE', ctx.word('inside') - 0.2, ctx.word('five') - 0.15, { col: 'red' }); ctx.tag('PAST 5 VEHICLES', ctx.word('five') - 0.15, 99, { col: 'red' }); } },
    // 6 lane 1 slows behind a bus; yanks right into a tiny gap in front of a lorry
    { update(ctx) { const { O, ts, t } = ctx; place(O, t); const c = O.cal; const ty = ctx.word('yanks') - 0.4, tt = ctx.word('tiny') - 0.3;
        if (ts < ty) cam(c.world(-0.6, 2.4, -8.5), c.world(0.3, 1.4, 10), 44); else if (ts < tt) cam(V(c.x + 9, 14, c.z + 20), V(c.x - 1, 0, c.z - 4), 42); else cam(V(c.x + 5.5, 10, c.z + 11), V(c.x, 0.5, c.z + 1.0), 40);
        ctx.tag('LANE 1 SLOWS', ctx.word('slows') - 0.15, ctx.word('bus') - 0.15, { col: 'yellow' }); ctx.tag('BEHIND A BUS', ctx.word('bus') - 0.15, ty, { col: 'yellow' }); ctx.tag('YANKS IT RIGHT', ty, tt, { col: 'red' }); ctx.tag('TINY GAP', tt, 99, { col: 'red' }); } },
    // 7 the lorry slams on: one metre (replay of the cut-in from the lorry's cab)
    { update(ctx) { const { O, ts } = ctx; const tm = 32.6 + ts * 0.65; place(O, tm); const lo = O.l2[6];
        cam(lo.world(-1.6, 4.6, 7.4), O.cal.world(0, 0.4, -0.6), 54);
        ctx.tag('SLAMS ON', ctx.word('slams') - 0.15, ctx.word('one') - 0.15, { col: 'red' }); ctx.tag('1 METRE', ctx.word('one') - 0.15, 99, { col: 'red' }); } },
    // 8 little wave, sits five cars ahead of Gary, pleased with himself
    { update(ctx) { const { O, ts, t } = ctx; place(O, t); const c = O.cal, g = O.gary; const tsit = ctx.word('sits') - 0.3;
        if (ts < tsit) { c.glass.opacity = 0.12; O.cd.expr('smug'); O.cd.shR.rotation.set(-2.5, 0, -0.3 + Math.sin(ts * 10) * 0.25); cam(c.world(-0.3, 1.5, 2.7), c.world(-0.4, 1.3, -0.1), 34); }
        else { cam(V(12, 30, g.z + 30), V(-1, 0, (g.z + c.z) / 2), 42); ctx.label('GARY', g.world(0, 2.2, 0), tsit, 99, { bg: '#1f6bff' }); ctx.label('CALLUM', c.world(0, 2.1, 0), tsit, 99, { bg: '#e63946' }); }
        ctx.tag('"SORRY!"', ctx.word('sorry') - 0.2, tsit, { col: 'yellow' }); ctx.tag('5 CARS AHEAD OF GARY', ctx.word('five') - 0.15, ctx.word('pleased') - 0.2, { col: 'yellow' }); ctx.tag('PLEASED WITH HIMSELF', ctx.word('pleased') - 0.2, 99, { col: 'red' }); } },
    // 9 the marked police car in lane 3
    { update(ctx) { const { O, ts, t } = ctx; place(O, t); const p = O.pol; const tsaw = ctx.word('saw') - 0.2;
        if (ts < tsaw) cam(p.world(-1.3, 1.2, 6.4), p.world(0, 1.1, 0), 38); else cam(V(12, 22, p.z + 12), V(-1, 0, p.z - 42), 42);
        ring(ctx, p.world(0, 1.2, 0), ctx.word('police') - 0.2, ''); ctx.tag('LANE 3', ctx.word('lane') - 0.15, ctx.word('police') - 0.15, { col: 'yellow' }); ctx.tag('POLICE', ctx.word('police') - 0.15, tsaw, { col: 'red' }); ctx.tag('SAW EVERYTHING', tsaw, 99, { col: 'red' }); } },
    // 10 blue lights; Callum on the hard shoulder
    { update(ctx) { const { O, ts, t } = ctx; const th = ctx.word('hard') - 0.3;
        if (ts < th) { place(O, Math.min(t, T_STOP - 0.2)); const p = O.pol; cam(p.world(-1.5, 1.3, 6.0), p.world(0, 1.4, 0), 38); } else { place(O, t); cam(V(HS - 11, 11, ZSTOP + 20), V(HS + 1, 0, ZSTOP + 3), 42); }
        ctx.tag('BLUE LIGHTS', 0.1, th, { col: 'red' }); ctx.tag('HARD SHOULDER', th, 99, { col: 'red' }); } },
    // 11 officer walks up; Callum: lane one was faster, mate
    { update(ctx) { const { O, ts, t } = ctx; place(O, t); const c = O.cal; const tf = ctx.word('first') - 0.3;
        const cop = O.cop; cop.g.visible = true; const k = clamp01(ts / 3.0); const cz = lerp(ZSTOP + 7.0, ZSTOP + 0.4, k), cx = lerp(HS - 1.2, HS - 1.45, k);
        if (k < 1) cop.at(cx, cz, HN).walk(ts * 6, 0.4); else cop.at(cx, cz, Math.PI / 2).stand();
        if (ts < tf) cam(V(HS - 4.0, 1.7, ZSTOP - 4.0), V(HS - 1.0, 1.3, ZSTOP + 2.5), 42); else { c.glass.opacity = 0.1; O.cd.expr(Math.floor(ts * 5) % 2 ? 'shock' : 'smug'); O.cd.headG.rotation.y = 0.5; cam(c.world(0.2, 1.5, 2.75), c.world(-0.4, 1.25, -0.1), 34); }
        ctx.label('OFFICER', cop.g.position.clone().add(V(0, 2.25, 0)), 0.2, tf, { bg: '#e63946' }); ctx.tag('"LANE ONE WAS FASTER, MATE"', ctx.word('lane') - 0.15, ctx.word("that's") - 0.1, { col: 'yellow' }); ctx.tag('"THAT\'S ALLOWED!"', ctx.word("that's") - 0.1, 99, { col: 'yellow' }); } },
    // 12 who's right?
    { update(ctx) { const { O, t } = ctx; place(O, t); stopCop(O); cam(V(HS - 13, 15, ZSTOP + 24), V(HS + 1.5, 0, ZSTOP + 1), 42); ctx.tag("WHO'S RIGHT?", 0.1, 99, { col: 'yellow' }); } },
    // 13 keeping up in your lane in a jam is fine
    { update(ctx) { const { O, ts } = ctx; place(O, 12 + ts * 0.9); const g = O.gary; O.ok.visible = true; O.ok.position.set(L1, 0.03, g.z - 10); O.cal.g.visible = true;
        cam(V(-12, 20, g.z + 26), V(-1.5, 0, g.z - 16), 42);
        ctx.tag('LANE 1 MOVING FASTER', ctx.word('faster') - 0.2, ctx.word('fine') - 0.15, { col: 'green' }); ctx.tag('THAT\'S FINE', ctx.word('fine') - 0.15, ctx.word('keep') - 0.1, { col: 'green' }); ctx.tag('KEEP GOING IN YOUR LANE', ctx.word('keep') - 0.1, 99, { col: 'green' }); } },
    // 14 rule 268: don't move left to overtake; don't weave
    { update(ctx) { const { O, ts } = ctx; const tw = ctx.word('weave') - 0.4; const tm = ts < tw ? 22.4 + ts * 0.5 : 31.2 + (ts - tw) * 0.9; place(O, tm); const c = O.cal;
        O.bad.visible = true; O.bad.position.set(ts < tw ? L1 : L2, 0.03, c.z - 14); cam(V(c.x + 10, 15, c.z + 22), V(c.x - 1, 0, c.z - 6), 42);
        ctx.tag('RULE 268', 0.1, ctx.word('left') - 0.2, { col: 'red' }); ctx.tag('NO MOVING LEFT TO OVERTAKE', ctx.word('left') - 0.2, tw, { col: 'red' }); ctx.tag("DON'T WEAVE", tw + 0.2, 99, { col: 'red' }); } },
    // 15 careless driving
    { update(ctx) { const { O, ts, t } = ctx; place(O, t); stopCop(O); const c = O.cal; c.glass.opacity = 0.1; O.cd.headG.rotation.y = 0.5; const th = ctx.word('hundred') - 0.2;
        O.cd.expr(ts > th ? 'shock' : 'neutral');
        if (ts < th) cam(V(HS - 2.9, 1.75, ZSTOP - 5.6), V(HS - 0.8, 1.35, ZSTOP + 0.2), 38); else cam(c.world(0.2, 1.5, 2.75), c.world(-0.4, 1.25, -0.1), 34);
        ctx.tag('SWAPPED LEFT, CUT BACK IN', 0.2, ctx.word('careless') - 0.15, { col: 'red' }); ctx.tag('CARELESS DRIVING', ctx.word('careless') - 0.15, th, { col: 'red' }); ctx.tag('£100 + 3 POINTS OR COURT', th, 99, { col: 'red' }); } },
    // 16 what did he save? five car lengths
    { update(ctx) { const { O } = ctx; place(O, 46); const g = O.gary, c = O.cal; cam(V(12, 32, g.z + 26), V(-1, 0, (g.z + c.z) / 2), 42);
        ctx.label('GARY', g.world(0, 2.2, 0), 0.2, 99, { bg: '#1f6bff' }); ctx.label('CALLUM', c.world(0, 2.1, 0), 0.2, 99, { bg: '#e63946' });
        ctx.tag('5 CAR LENGTHS', ctx.word('five') - 0.15, ctx.word('nowhere') - 0.3, { col: 'yellow' }); ctx.tag('GOING NOWHERE', ctx.word('nowhere') - 0.3, 99, { col: 'red' }); } },
    // 17 Gary stayed in his lane; Callum guilty
    { update(ctx) { const { O, ts, t } = ctx; const tg = ctx.word('guilty') - 0.4;
        if (ts < tg) { place(O, 50); const g = O.gary; g.glass.opacity = 0.15; O.drv.expr('smug'); cam(g.world(-0.3, 1.5, 2.7), g.world(-0.4, 1.25, -0.1), 32); }
        else { place(O, t); stopCop(O); cam(V(HS - 10 - ts * 0.4, 8 + ts * 1.4, ZSTOP + 20 + ts), V(HS + 1, 0.5, ZSTOP + 2), 40); }
        ctx.tag('GARY STAYED IN LANE', 0.2, tg, { col: 'green' }); ctx.tag('CALLUM: GUILTY', tg, ctx.word('fair') - 0.1, { col: 'red' }); ctx.tag('FAIR, OR HARSH?', ctx.word('fair') - 0.1, 99, { col: 'yellow' }); ctx.tag('FOLLOW FOR CASE 008', ctx.word('follow') - 0.1, 99, { col: 'yellow', y: 1420 }); } },
  ],
};
export default VIDEO;

// ------------------------------------------------------------ state
function place(O, t) {
  const d = brakeD(t), stopped = t >= T_STOP;
  O.l2.forEach((v, i) => { const [r, , , behind] = LANE2[i]; v.set(L2, zAbs(r + (behind ? d : 0), t), HN); v.brake(i === 6 ? (t > TC - 0.2 && t < TC + 3) : false); v.g.visible = true; });
  O.gary.set(L2, zAbs(d, t), HN); O.gary.brake(t > TC - 0.1 && t < TC + 1.6); O.gary.g.visible = true;
  O.l1.forEach((v, i) => { const [r, k] = LANE1[i]; const p = i < 4 ? p1At(r, 32) : p1At(r, 23); v.set(L1, zAbs(relL1(p, t), t), HN); v.brake(t > 30.3 && t < 32.5); v.g.visible = true; });
  O.l3.forEach((v, i) => { v.set(L3, zAbs(LANE3[i], t), HN); v.brake(false); v.g.visible = true; });
  // police in lane 3 (rel +20); lights from 54.8; then stopped on the hard shoulder behind Callum
  if (!stopped) { O.pol.set(L3, zAbs(20, t), HN); } else { O.pol.set(HS, ZSTOP + 9.5, HN); }
  O.pol.police(t, t > 54.8); O.pol.brake(stopped); O.pol.g.visible = true;
  if (!stopped) { const x = calX(t), z = zAbs(calRel(t), t); const h = Math.PI - Math.atan2(calX(t + 0.05) - calX(t - 0.05), Math.max(0.05, zAbs(calRel(t - 0.05), t - 0.05) - zAbs(calRel(t + 0.05), t + 0.05)));
    O.cal.set(x, z, h); O.cal.brake(t > 31.4 && t < 33.9); }
  else { O.cal.set(HS, ZSTOP, HN); O.cal.brake(true); }
  O.cal.g.visible = true;
  setMood('day', V(0, 0, zAbs(0, t))); scene.fog.color.set(0xd3e2ec); scene.fog.near = 120; scene.fog.far = 1300;
  O.opp.forEach((c, i) => { const z = zAbs(0, t) - 450 + ((t * 58 + i * 151) % 900); c.set([9.75, 13.25, 16.75][i % 3], z, 0); });
}
function stopCop(O) { const c = O.cop; c.g.visible = true; c.at(HS - 1.45, ZSTOP + 0.4, Math.PI / 2).stand(); }
function ring(ctx, p, from, text) {
  if (ctx.ts < from) return; const s = toScreen(p); const k = easeOut(seg(ctx.ts, from, from + 0.3));
  ctx.html(`<div style="position:absolute;left:${s.x}px;top:${s.y}px;width:260px;height:190px;margin:-95px 0 0 -130px;border:8px solid #ff4a4a;border-radius:50%;transform:scale(${1.5 - 0.5 * k}) rotate(-12deg);opacity:${k}"></div>` + (text ? `<div class="tag red" style="left:${s.x}px;top:${s.y + 150}px;opacity:${k};font-size:40px">${text}</div>` : ''));
}
