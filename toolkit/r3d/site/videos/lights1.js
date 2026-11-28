// Show Me Tell Me — Part 3: 'tell me' questions 8–14. Test-centre car park, Gary's car parked in a bay facing +z at the origin.
import { THREE, V, lerp, seg, easeOut, smooth, mat, box, sbox, sph, cyl, Car, HERO, Person, addFace, hoodie, makeSeated,
  cam, toScreen, lights, setMood, scene, glasses, tree, lamp, house, canvasTex, glowMat, indicators, paint } from '../engine.js';

const clamp01 = k => Math.min(1, Math.max(0, k));
function dyn(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, g: c.getContext('2d'), t, key: '' }; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const Y = V(0, 1, 0);
function setSeg(m, a, b, r) { const d = b.clone().sub(a); const len = d.length(); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Y, d.normalize()); m.scale.set(r, len, r); }


function lampC(g, col) { g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round'; }
function wavyH(g, x0, x1, y, a) { g.beginPath(); for (let x = x0; x <= x1; x += 2) { const yy = y + Math.sin((x - x0) / 14) * a; x === x0 ? g.moveTo(x, yy) : g.lineTo(x, yy); } g.stroke(); }
const ICONS = [
  (g, c) => { lampC(g, c); g.beginPath(); g.moveTo(205, 120); g.lineTo(225, 140); g.lineTo(290, 140); g.lineTo(318, 102); g.lineTo(290, 112); g.lineTo(272, 100); g.lineTo(232, 100); g.lineTo(222, 112); g.closePath(); g.stroke();
    g.beginPath(); g.moveTo(248, 100); g.lineTo(248, 90); g.moveTo(236, 88); g.lineTo(262, 88); g.stroke(); g.beginPath(); g.arc(322, 128, 6, 0, 7); g.fill(); },          // oil can
  (g, c) => { lampC(g, c); g.strokeRect(212, 88, 92, 60); g.fillRect(224, 78, 16, 10); g.fillRect(276, 78, 16, 10);
    g.beginPath(); g.moveTo(224, 112); g.lineTo(244, 112); g.moveTo(268, 112); g.lineTo(288, 112); g.moveTo(278, 102); g.lineTo(278, 122); g.stroke(); },                    // battery
  (g, c) => { lampC(g, c); g.beginPath(); g.arc(256, 115, 34, 0, 7); g.stroke(); g.beginPath(); g.arc(256, 115, 48, Math.PI * 0.72, Math.PI * 1.28); g.stroke(); g.beginPath(); g.arc(256, 115, 48, -Math.PI * 0.28, Math.PI * 0.28); g.stroke();
    g.fillRect(252, 96, 8, 24); g.beginPath(); g.arc(256, 132, 5, 0, 7); g.fill(); },                                                                                               // brake ( ! )
  (g, c) => { lampC(g, c); g.beginPath(); g.moveTo(256, 72); g.lineTo(256, 124); g.stroke(); g.beginPath(); g.arc(256, 130, 10, 0, 7); g.fill();
    for (const y of [82, 96, 110]) { g.beginPath(); g.moveTo(256, y); g.lineTo(272, y); g.stroke(); } g.lineWidth = 6; wavyH(g, 214, 298, 150, 4); wavyH(g, 214, 298, 164, 4); },   // coolant temp
  (g, c) => { lampC(g, c); g.beginPath(); g.moveTo(214, 98); g.lineTo(226, 98); g.lineTo(226, 88); g.lineTo(262, 88); g.lineTo(262, 96); g.lineTo(286, 96); g.lineTo(298, 108); g.lineTo(306, 108); g.lineTo(306, 96); g.lineTo(314, 96); g.lineTo(314, 140);
    g.lineTo(306, 140); g.lineTo(306, 128); g.lineTo(296, 128); g.lineTo(280, 146); g.lineTo(234, 146); g.lineTo(226, 136); g.lineTo(214, 136); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(232, 82); g.lineTo(256, 82); g.stroke(); },      // engine
  (g, c) => { lampC(g, c); g.beginPath(); g.moveTo(214, 86); g.quadraticCurveTo(206, 120, 222, 148); g.lineTo(290, 148); g.quadraticCurveTo(306, 120, 298, 86); g.stroke();
    for (let x = 226; x <= 286; x += 15) { g.beginPath(); g.moveTo(x, 148); g.lineTo(x, 158); g.stroke(); } g.fillRect(252, 98, 8, 26); g.beginPath(); g.arc(256, 136, 5, 0, 7); g.fill(); },   // tyre pressure
];
const ICOL = ['#ff3030', '#ff3030', '#ff3030', '#ff3030', '#ffb020', '#ffb020'];
function drawCluster(D, S) {
  const key = [S.icon ?? -1, S.on ? 1 : 0].join(); if (D.key === key) return; D.key = key; const g = D.g, w = D.c.width, h = D.c.height;
  g.fillStyle = '#07080a'; g.fillRect(0, 0, w, h);
  for (const [cx, lab] of [[90, 'MPH'], [422, 'RPM']]) {
    g.strokeStyle = '#3c4450'; g.lineWidth = 6; g.beginPath(); g.arc(cx, 112, 72, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
    const a = Math.PI * 0.75 + (lab === 'RPM' ? 0.12 : 0) * Math.PI * 1.5; g.strokeStyle = '#ff5a2a'; g.lineWidth = 6; g.beginPath(); g.moveTo(cx, 112); g.lineTo(cx + Math.cos(a) * 60, 112 + Math.sin(a) * 60); g.stroke();
    g.fillStyle = '#d8dee8'; g.font = '700 20px "Inter Display",sans-serif'; g.textAlign = 'center'; g.fillText(lab, cx, 166); }
  g.fillStyle = '#11141a'; rr(g, 180, 44, 152, 140, 12); g.fill();
  if (S.icon >= 0) ICONS[S.icon](g, S.on ? ICOL[S.icon] : '#1e2329');
  D.t.needsUpdate = true;
}
function markTex(fluid, label) { return canvasTex(256, 320, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#222'; g.fillStyle = '#222'; g.lineWidth = 8;
  g.font = '900 40px "Inter Display",sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.beginPath(); g.moveTo(20, 90); g.lineTo(110, 90); g.stroke(); g.fillText('MAX', 124, 90);
  g.beginPath(); g.moveTo(20, 210); g.lineTo(110, 210); g.stroke(); g.fillText('MIN', 124, 210);
  if (label) { g.font = '900 30px "Inter Display",sans-serif'; g.fillText(label, 20, 290); } }); }
function stickTex() { return canvasTex(64, 512, (g, w, h) => { g.fillStyle = '#c9ccd1'; g.fillRect(0, 0, w, h); g.fillStyle = '#8a6a1e'; g.fillRect(0, 330, w, h - 330); // oil film from tip up to between marks
  g.fillStyle = '#1b1b1b'; g.fillRect(0, 260, w, 10); g.fillRect(0, 430, w, 10); g.fillStyle = '#5a5e64'; for (let y = 270; y < 430; y += 14) g.fillRect(8, y, w - 16, 3); }); }

const VIDEO = {
  episode: 'WARNING LIGHTS · PART 1', wordCaps: true,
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

    // a tall glass shop-front under the sign, for the brake-light reflection
    box(3.0, 2.8, 0.06, new THREE.MeshStandardMaterial({ color: '#2a3a4c', roughness: 0.05, metalness: 0.7 }), V(0, 1.45, -4.47), null, { cast: false });
    const gary = new Car(HERO, { interior: true });
    const drv = addFace(hoodie(makeSeated(gary, new Person({ shirt: '#d62828', pants: '#2c3550', hair: '#3a2a1e', skin: '#c98d5e' }), -0.4, 0.1)));
    drv.shL.rotation.set(-1.05, 0, 0); drv.shR.rotation.set(-1.05, 0, 0);
    const exm = glasses(addFace(makeSeated(gary, new Person({ shirt: '#2d3e5c', pants: '#4a4f57', hair: '#9b9b98', skin: '#e9b98c' }), 0.4, 0.06), { brow: '#77736d' }), '#1b1b1f');
    exm.shL.rotation.set(-0.85, 0, -0.12); exm.shR.rotation.set(-0.85, 0, 0.12);
    const clip = box(0.25, 0.014, 0.32, mat('#7a5a3a', { r: .7 }), V(0.4, 0.89, 0.12), gary.g); clip.rotation.x = -0.45;
    box(0.21, 0.004, 0.25, mat('#f4f4f0'), V(0, 0.01, 0.01), clip);
    const walker = addFace(hoodie(new Person({ shirt: '#d62828', pants: '#2c3550', hair: '#3a2a1e', skin: '#c98d5e' })));
    const exmW = glasses(addFace(new Person({ shirt: '#2d3e5c', pants: '#4a4f57', hair: '#9b9b98', skin: '#e9b98c' }), { brow: '#77736d' }), '#1b1b1f');
    const C = {};
    gary.wheelG.position.y = 0.93;
    C.cl = dyn(512, 230); const clm = new THREE.MeshStandardMaterial({ map: C.cl.t, emissiveMap: C.cl.t, emissive: 0xffffff, emissiveIntensity: 0.85, roughness: .4 });
    const cl = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.135), clm); cl.position.set(-0.4, 1.01, 0.3345); cl.rotation.y = Math.PI; gary.g.add(cl);
    // brake-light reflections in the glass (mirror images of the tail lights)
    C.refl = [-0.62, 0.62].map(x => { const s = new THREE.Sprite(glowMat()); s.material = s.material.clone(); s.material.color = new THREE.Color('#ff2a2a'); s.scale.set(0.7, 0.45, 1); s.position.set(x, 0.78, -4.42); scene.add(s); return s; });
    C.tailGlow = [-0.62, 0.62].map(x => { const s = new THREE.Sprite(glowMat()); s.material = s.material.clone(); s.material.color = new THREE.Color('#ff2a2a'); s.scale.set(0.6, 0.4, 1); s.position.set(x, 0.78, -2.25); gary.g.add(s); return s; });
    C.fogGlow = (() => { const s = new THREE.Sprite(glowMat()); s.material = s.material.clone(); s.material.color = new THREE.Color('#ff1a1a'); s.scale.set(1.3, 0.8, 1); s.position.set(-0.45, 0.48, -2.26); gary.g.add(s); return s; })();
    C.fogLamp = box(0.22, 0.06, 0.03, new THREE.MeshStandardMaterial({ color: '#5a0c0c', emissive: '#ff1a1a', emissiveIntensity: 0 }), V(-0.45, 0.48, -2.22), gary.g);
    C.glow = [-0.58, 0.58].map(x => { const s = new THREE.Sprite(glowMat()); s.scale.set(0.9, 0.6, 1); s.position.set(x, 0.78, 2.26); gary.g.add(s); return s; });
    C.beam = [-0.58, 0.58].map(x => { const s = new THREE.Sprite(glowMat()); s.scale.set(2.6, 1.4, 1); s.position.set(x, 0.8, 2.4); gary.g.add(s); return s; });
    // bonnet (hinged at the windscreen) + engine bay on top of the front body
    C.bon = new THREE.Group(); C.bon.position.set(0, 0.965, 0.74); gary.g.add(C.bon);
    sbox(1.78, 0.04, 1.5, 0.02, paint(HERO), V(0, 0.0, 0.75), C.bon); sbox(1.7, 0.02, 1.42, 0.01, mat('#2b2e33', { r: .8 }), V(0, -0.025, 0.75), C.bon);
    C.prop = cyl(0.008, 0.008, 0.62, mat('#c7cbd2', { m: .7, r: .3 }), V(0, 0, 0), gary.g, { seg: 6 });
    C.bay = new THREE.Group(); gary.g.add(C.bay);
    const bayM = mat('#1c1e22', { r: .85 }), eng = mat('#5d636b', { m: .5, r: .45 }), blk = mat('#2a2d32', { r: .6 });
    box(1.66, 0.02, 1.38, bayM, V(0, 0.965, 1.45), C.bay);
    sbox(0.7, 0.16, 0.5, 0.04, eng, V(-0.05, 1.04, 1.4), C.bay); sbox(0.55, 0.06, 0.4, 0.03, blk, V(-0.05, 1.13, 1.4), C.bay);
    for (let i = 0; i < 4; i++) cyl(0.025, 0.025, 0.05, mat('#a12b2b', { r: .5 }), V(-0.26 + i * 0.14, 1.18, 1.4), C.bay, { seg: 10 });
    sbox(0.24, 0.17, 0.18, 0.02, blk, V(0.58, 1.05, 1.85), C.bay); box(0.04, 0.03, 0.04, mat('#c22'), V(0.52, 1.15, 1.8), C.bay); box(0.04, 0.03, 0.04, mat('#222'), V(0.64, 1.15, 1.8), C.bay);
    sbox(0.3, 0.07, 0.36, 0.03, blk, V(-0.55, 1.0, 1.95), C.bay);
    // oil: yellow dipstick handle + tube; filler cap
    C.dip = new THREE.Group(); C.dip.position.set(0.24, 1.05, 1.62); C.bay.add(C.dip);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.009, 8, 20), mat('#f2c200', { r: .4 })); ring.position.y = 0.05; C.dip.add(ring);
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.5, 0.004), new THREE.MeshStandardMaterial({ map: stickTex(), roughness: .4, metalness: .4 })); st.position.y = -0.23; C.dip.add(st);
    cyl(0.012, 0.012, 0.08, blk, V(0.24, 1.03, 1.62), C.bay, { seg: 8 });
    cyl(0.035, 0.035, 0.03, mat('#f2c200', { r: .5 }), V(-0.15, 1.2, 1.55), C.bay, { seg: 16 });
    // coolant header tank (translucent) with pink coolant
    const tank = (p, w, hgt, d, fluidCol, capCol, label) => { const g = new THREE.Group(); g.position.copy(p); C.bay.add(g);
      const shell = sbox(w, hgt, d, 0.02, new THREE.MeshStandardMaterial({ color: '#f1efe8', roughness: .3, transparent: true, opacity: 0.45, depthWrite: false }), V(0, hgt / 2, 0), g); shell.renderOrder = 3;
      const fl = box(w * 0.9, 1, d * 0.9, new THREE.MeshStandardMaterial({ color: fluidCol, roughness: .3, emissive: fluidCol, emissiveIntensity: .25 }), V(0, 0, 0), g); fl.geometry.translate(0, 0.5, 0);
      cyl(0.04, 0.04, 0.035, mat(capCol, { r: .5 }), V(0, hgt + 0.015, 0), g, { seg: 16 });
      const mk = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.85, hgt * 0.95), new THREE.MeshBasicMaterial({ map: markTex(fluidCol, label), transparent: true, depthWrite: false })); mk.position.set(0, hgt / 2, d / 2 + 0.004); mk.renderOrder = 4; g.add(mk);
      return { g, fl, hgt }; };
    C.cool = tank(V(-0.55, 0.975, 0.95 + 0.25), 0.2, 0.17, 0.12, '#ff5fa2', '#1d4f9c', 'COOLANT');
    C.brk = tank(V(-0.55, 0.975, 0.92), 0.13, 0.13, 0.09, '#d9b44a', '#f2c200', 'BRAKE');
    C.cool.g.position.set(0.5, 0.975, 1.2); C.brk.g.position.set(-0.55, 0.975, 0.98);
    // a rag for wiping the dipstick
    C.rag = sbox(0.12, 0.02, 0.1, 0.01, mat('#3b6cc4', { r: 1 }), V(0, 0, 0), gary.g);
    return { gary, drv, exm, walker, exmW, C };
  },
  frame(ctx) {
    const { O } = ctx; const g = O.gary; const C = O.C;
    g.place(0, 0, 0, 0); g.g.rotation.x = 0; g.g.visible = true; g.brake(false); g.lightsOn(false); g.tail.emissiveIntensity = 0.25;
    setMood('day', V(0, 0, 2)); scene.fog.near = 60; scene.fog.far = 260;
    g.glass.opacity = 0.3; if (g.cabin) g.cabin.intensity = 0; g.wheelG.rotation.z = 0;
    O.drv.g.visible = true; O.drv.headG.visible = true; O.drv.expr('neutral'); O.drv.headG.rotation.set(0, 0, 0); O.exm.g.visible = true; O.exm.expr('neutral'); O.exm.headG.rotation.set(0, 0, 0);
    O.walker.g.visible = false; O.exmW.g.visible = false;
    C.refl.forEach(s => s.visible = false); C.tailGlow.forEach(s => s.visible = false); C.fogGlow.visible = false; C.fogLamp.material.emissiveIntensity = 0;
    C.glow.forEach(s => s.visible = false); C.beam.forEach(s => s.visible = false);
    setBonnet(O, 0); C.rag.visible = false; C.dip.position.y = 1.05; C.dip.rotation.set(0, 0, 0);
    C.cool.fl.scale.y = C.cool.hgt * 0.62; C.brk.fl.scale.y = C.brk.hgt * 0.6;
    g.wheels.forEach(h => { if (h.parent.position.z > 0) h.parent.rotation.y = 0; });
    drawCluster(C.cl, {});
  },
  segs: [],
};
export default VIDEO;

function setBonnet(O, k) { const C = O.C; C.bon.rotation.x = -1.15 * k; C.bay.visible = k > 0.02; C.prop.visible = k > 0.9;
  if (C.prop.visible) setSeg(C.prop, V(0.75, 0.97, 1.9), V(0.75, 0.965 + Math.sin(1.15) * 1.3, 0.74 + Math.cos(1.15) * 1.3), 0.008); }
const W = (O, x, y, z) => O.gary.world(x, y, z);
const SHOT = {
  wide: (O, ts) => cam(V(9 - ts * 0.4, 4.2 - ts * 0.1, 14 - ts * 0.3), V(0, 0.8, 0), 40),
  twoShot: (O) => { O.gary.glass.opacity = 0.12; cam(W(O, 0, 1.38, 2.35), W(O, 0, 1.24, -0.3), 40); },
  examiner: (O) => { O.gary.glass.opacity = 0.12; cam(W(O, 0.05, 1.3, 2.5), W(O, 0.38, 1.3, -0.15), 30); },
  gary: (O) => { O.gary.glass.opacity = 0.12; cam(W(O, -0.3, 1.5, 2.7), W(O, -0.4, 1.25, -0.1), 32); },
  glass: (O) => cam(V(2.6, 1.5, 3.2), V(0, 0.9, -3.4), 40),
  rear34: (O) => cam(V(-2.9, 1.7, -4.2), V(0, 0.8, -1.4), 52),
  rearLow: (O) => cam(V(-1.5, 1.0, -4.25), V(0, 0.72, -2.0), 58),
  wheelPass: (O) => { O.exm.g.visible = false; O.gary.cabin.intensity = 1.8; cam(W(O, 0.32, 1.3, -0.22), W(O, -0.4, 0.95, 0.3), 34); },
  top: (O) => cam(W(O, 1.6, 6.5, 4.2), W(O, 0, 0, 1.0), 40),
  cluster: (O) => { O.drv.g.visible = false; O.gary.cabin.intensity = 2.2; cam(W(O, -0.4, 1.2, -0.15), W(O, -0.4, 1.01, 0.334), 30); },
  frontLow: (O) => cam(W(O, 1.2, 0.75, 6.4), W(O, 0, 0.75, 0), 36),
  frontWide: (O) => cam(V(1.5, 1.4, 14), V(0, 0.9, 0), 40),
  bonnet: (O) => cam(W(O, 1.3, 2.0, 4.1), W(O, 0, 0.95, 1.35), 40),
  bay: (O, p, f = 30) => cam(W(O, p.x + 0.35, p.y + 0.55, p.z + 0.85), W(O, p.x, p.y, p.z), f),
};
// Gary + examiner standing at the open bonnet
function standing(O) { O.drv.g.visible = false; O.exm.g.visible = false; O.walker.g.visible = true; O.walker.at(-0.35, 3.05, Math.PI).walk(0); O.walker.headG.rotation.x = 0.45;
  O.exmW.g.visible = true; O.exmW.at(1.45, 2.9, -2.3).walk(0); O.exmW.headG.rotation.x = 0.25; setBonnet(O, 1); }

const SEGS = []; const S_ = f => SEGS.push(f);
const OPTS = [['A: LOW FUEL', 'B: OIL PRESSURE', 1], ['A: BATTERY FAULT', 'B: ELECTRIC MODE', 0], ['A: TYRE FAULT', 'B: BRAKE WARNING', 1],
  ['A: ENGINE OVERHEATING', 'B: ICY ROAD', 0], ['A: CRUISE CONTROL', 'B: ENGINE FAULT', 1], ['A: LOW TYRE PRESSURE', 'B: DOOR OPEN', 0]];
const clusterCam = (O) => { O.drv.g.visible = false; O.gary.cabin.intensity = 2.2; cam(GW(O, -0.4, 1.17, -0.12), GW(O, -0.4, 1.01, 0.334), 24); };
const GW = (O, x, y, z) => O.gary.world(x, y, z);
// question: light comes on, two options
function Q(n) { S_((ctx, O) => { const { ts } = ctx; const on = ts > 0.5 && (n !== 4 || ts < 1.2 || Math.floor(ts * 2.5) % 2 === 0 || true); drawCluster(O.C.cl, { icon: n, on: ts > 0.5 }); clusterCam(O);
  ctx.tag('LIGHT ' + (n + 1) + ' OF 6', 0.05, 99, { col: n < 4 ? 'red' : 'yellow', y: 470 });
  ctx.tag(OPTS[n][0], ctx.dur - 2.0, 99, { col: 'yellow', y: 1500 }); ctx.tag(OPTS[n][1], ctx.dur - 1.7, 99, { col: 'yellow', y: 1600 }); }); }
// answer: reveal, then a shot that shows what to do
function A(n, word, label, shot) { S_((ctx, O) => { const { ts } = ctx; const tw = ctx.word(word) - 0.3; const flash = n === 4 && ts > ctx.word('flashing') - 0.3 && ts < ctx.word('now');
  drawCluster(O.C.cl, { icon: n, on: flash ? Math.floor(ts * 3) % 2 === 0 : true });
  if (ts < 1.6) clusterCam(O); else shot(O, ctx);
  ctx.tag('✓ ' + OPTS[n][OPTS[n][2]], 0.05, 1.6, { col: 'green', y: 1550 }); ctx.tag(label, 0.1, 99, { col: n < 4 ? 'red' : 'yellow', y: 470 }); }); }
const bay = (p, f = 32) => (O, ctx) => { standing(O); cam(GW(O, p.x + 0.4, p.y + 0.6, p.z + 0.95), GW(O, p.x, p.y, p.z), f); };
// 0 intro
S_((ctx, O) => { const { ts } = ctx; const tr = ctx.word('red') - 0.2, ta = ctx.word('amber') - 0.2;
  if (ts < tr) { cam(V(7 - ts * 0.3, 2.6, 9 - ts * 0.3), V(0, 0.9, 0), 40); } else { drawCluster(O.C.cl, { icon: ts < ta ? 0 : 4, on: true }); clusterCam(O); }
  ctx.tag('6 WARNING LIGHTS', 0.1, tr, { col: 'yellow' }); ctx.tag('RED = STOP WHEN SAFE', tr, ta, { col: 'red' }); ctx.tag('AMBER = GET IT CHECKED', ta, ctx.word('pause') - 0.1, { col: 'yellow' });
  ctx.tag('PAUSE + PLAY ALONG', ctx.word('pause') - 0.1, 99, { col: 'green' }); });
Q(0);
A(0, 'oil', 'LOW OIL PRESSURE', (O, ctx) => { bay(V(0.24, 1.1, 1.62), 34)(O, ctx); const k = smooth(seg(ctx.ts, 2.4, 3.2)); O.C.dip.position.y = 1.05 + 0.45 * k;
  ctx.tag('STOP WHEN SAFE · ENGINE OFF', 1.6, ctx.word('oil') - 0.2, { col: 'yellow' }); ctx.tag('CHECK THE OIL', ctx.word('oil') - 0.2, ctx.word('keep') - 0.1, { col: 'green' }); ctx.tag('DRIVE ON = WRECKED ENGINE', ctx.word('keep') - 0.1, 99, { col: 'red' }); });
Q(1);
A(1, 'battery', 'BATTERY CHARGING FAULT', (O, ctx) => { bay(V(0.58, 1.08, 1.85), 34)(O, ctx); ring(ctx, O, V(0.58, 1.08, 1.85), 1.7, 99, '#ff4a4a');
  ctx.tag('COULD CUT OUT', ctx.word('cut') - 0.3, ctx.word('checked') - 0.6, { col: 'red' }); ctx.tag('GET IT CHECKED NOW', ctx.word('checked') - 0.6, 99, { col: 'yellow' }); });
Q(2);
A(2, 'brake', 'BRAKE WARNING', (O, ctx) => { if (ctx.ts < ctx.word('fluid') - 0.5) { O.gary.glass.opacity = 0.12; O.drv.expr('shock'); cam(GW(O, -0.3, 1.5, 2.7), GW(O, -0.4, 1.25, -0.1), 32); } else { bay(V(-0.55, 1.04, 0.98), 34)(O, ctx); ring(ctx, O, V(-0.55, 1.04, 0.98), ctx.word('fluid') - 0.4); }
  ctx.tag('HANDBRAKE STILL ON?', ctx.word('on') - 0.6, ctx.word('fluid') - 0.5, { col: 'yellow' }); ctx.tag('LOW BRAKE FLUID?', ctx.word('fluid') - 0.5, ctx.word("don't") - 0.1, { col: 'yellow' }); ctx.tag("DON'T DRIVE UNTIL CHECKED", ctx.word("don't") - 0.1, 99, { col: 'red' }); });
Q(3);
A(3, 'overheating', 'ENGINE OVERHEATING', (O, ctx) => { bay(V(0.5, 1.06, 1.2), 36)(O, ctx); ring(ctx, O, V(0.5, 1.06, 1.2), ctx.word('never') - 0.3, 99, '#ff4a4a');
  ctx.tag('STOP + LET IT COOL', ctx.word('stop') - 0.2, ctx.word('never') - 0.3, { col: 'yellow' }); ctx.tag('NEVER OPEN THE CAP HOT', ctx.word('never') - 0.3, 99, { col: 'red' }); });
Q(4);
A(4, 'management', 'ENGINE MANAGEMENT LIGHT', (O, ctx) => { if (ctx.ts < ctx.word('flashing') - 0.3) { O.gary.glass.opacity = 0.12; cam(GW(O, -0.3, 1.5, 2.7), GW(O, -0.4, 1.25, -0.1), 32); } else clusterCam(O);
  ctx.tag('GET IT CHECKED SOON', ctx.word('checked') - 0.4, ctx.word('flashing') - 0.3, { col: 'yellow' }); ctx.tag('FLASHING = SERIOUS', ctx.word('flashing') - 0.3, 99, { col: 'red' }); });
Q(5);
A(5, 'pressure', 'TYRE PRESSURE WARNING', (O, ctx) => { cam(GW(O, 2.3, 0.75, 3.1), GW(O, 0.9, 0.38, 1.33), 32);
  ctx.tag('ONE OR MORE TYRES LOW', ctx.word('one') - 0.2, ctx.word('check') - 0.2, { col: 'yellow' }); ctx.tag('CHECK AT THE NEXT SAFE PLACE', ctx.word('check') - 0.2, 99, { col: 'green' }); });
// outro
S_((ctx, O) => { const { ts } = ctx; O.drv.expr('smug'); if (ts < ctx.word('follow') - 0.3) { O.gary.glass.opacity = 0.12; cam(GW(O, -0.3, 1.5, 2.7), GW(O, -0.4, 1.25, -0.1), 32); } else cam(V(6 + ts * 0.2, 2.5 + ts * 0.6, 10 + ts * 0.4), V(0, 0.8, 0), 40);
  ctx.tag('HOW MANY DID YOU GET?', 0.1, ctx.word('score') - 0.3, { col: 'yellow' }); ctx.tag('COMMENT YOUR SCORE /6 👇', ctx.word('score') - 0.3, 99, { col: 'green' }); ctx.tag('FOLLOW FOR PART 2', ctx.word('follow') - 0.1, 99, { col: 'yellow', y: 1420 }); });

VIDEO.segs = SEGS.map(f => ({ update(ctx) { f(ctx, ctx.O); } }));

function ringAt(ctx, O, p, from, to = 99, col = '#3cf07a') { if (ctx.ts < from || ctx.ts > to) return; const s = toScreen(O.gary.world(p.x, p.y, p.z)); if (s.z > 1) return; const k = easeOut(seg(ctx.ts, from, from + 0.3));
  ctx.html(`<div style="position:absolute;left:${s.x}px;top:${s.y}px;width:220px;height:220px;margin:-110px 0 0 -110px;border:9px solid ${col};border-radius:50%;transform:scale(${1.5 - 0.5 * k});opacity:${k}"></div>`); }

function ring(ctx, O, p, from, to = 99, col = '#3cf07a') { ringAt(ctx, O, p, from, to, col); }
