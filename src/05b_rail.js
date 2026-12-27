// ---------------------------------------------------------------- Eisenbahn am Fluss mit Bahnübergängen
const Rail = { cross: [], train: null, idle: 0, aim: 0, last: 'gueter', sets: {} };
const TRAIN = { sbahn: { v: 20 }, gueter: { v: 15 } }, RAIL_WARN = 14; // so viele Sekunden vor dem Zug geht die Anlage an
for (const e of edges) if (e.rail) { const p = pose(e.fw, e.rail.at, 0); Rail.cross.push(e.rail.cr = { e, x: p.x, y: p.y, st: 'open', t: 0, arm: 0 }); }
// Haltelinie vor den Gleisen, gemessen ab Anfang der Straße
const railLine = d => (d.fwd ? d.edge.rail.at : d.len - d.edge.rail.at) - RAIL.half;
// Abstand bis zur Haltelinie, wenn dieses Fahrzeug davor warten muss. Sonst null
function railStop(d, s, v, L, me) {
  const cr = d.edge.rail.cr, ls = railLine(d) - d.sJ, gap = ls - L / 2 - .3 - s; if (gap < -1.2) return null;
  if (cr.st === 'r' || (cr.st === 'y' && gap > v * v / 9)) return gap;
  const far = ls + 2 * RAIL.half, room = far + L + 1.4; // hinter den Gleisen muss Platz sein
  for (const o of Traffic.cars) if (o !== me && !o.conn && o.d === d && o.v < 2.5 && o.s > s && o.s - o.L / 2 < room) return gap;
  const p = Player.agent; if (Player.active && p !== me && p.hd === d && p.v < 2.5 && p.along - d.sJ > s && p.along - d.sJ - 2.1 < room) return gap;
  // Zu lang für den Platz bis zur Ampel: erst losfahren, wenn sie beim Ankommen grün ist, dann aber auch durchfahren
  if (d.endCtrl === 'light' && d.laneLen - far < L + .5) { if (gap > 6) me.railGo = null; if (me.railGo !== d && lightState(d.b, d.he, Traffic.T + 3) === 'g' && lightState(d.b, d.he, Traffic.T + 6.5) === 'g') me.railGo = d; if (me.railGo !== d) return gap; }
  return null;
}
// ---- Gleise, Oberleitung, Tunnel, Schranken
const onRail = (x, z, m = 4.2) => Math.abs(z - RAIL.z) < m && x > RAIL.x0 - 20 && x < RAIL.x1 + 20;
function buildRail({ W, M, chunk, sgn, mrect }) {
  const Z0 = RAIL.z, near = (x, m) => Rail.cross.some(c => Math.abs(c.x - x) < m);
  for (let x = RAIL.x0; x < RAIL.x1; x += 4) {
    const C = chunk(x + 2, Z0).s, y = railY(x + 2), land = !inCity(x + 2, Z0), over = near(x + 2, HALF + 2);
    if (!over) { C.box('#a39a8c', x + 2, y - .14 - (land ? 1.7 : .3), Z0, 4.02, land ? 1.7 : .3, 3.3); if (land) for (const s of [-1, 1]) C.add(G.box, '#93b565', x + 2, y - .95, Z0 + s * 2.1, 4.02, .3, 2.2, s * .75); }
    if (!over) for (let k = 0; k < 5; k++) C.box('#7a5b45', x + .4 + k * .8, y - .16, Z0, .26, .1, 2.5);
  }
  for (let x = RAIL.x0; x < RAIL.x1; x += 8) { const w = Math.min(8, RAIL.x1 - x), C = chunk(x + 4, Z0).s; if (!near(x + 4, 10)) for (const s of [-1, 1]) C.box('#8f979f', x + w / 2, railY(x + 4) - .08, Z0 + s * .75, w + .02, .12, .09); C.box('#4a5560', x + w / 2, railY(x + 4) + 5.35, Z0, w + .02, .04, .04); C.box('#4a5560', x + w / 2, railY(x + 4) + 6.1, Z0, w + .02, .05, .05); }
  for (let x = RAIL.x0 + 14; x < RAIL.x1 - 8; x += 32) { let q = x; if (near(q, 11)) q += 12; const C = chunk(q, Z0).s, y = railY(q); C.box('#77828c', q, y - .8, Z0 - 2.5, .24, 7.6, .24); C.box('#77828c', q, y + 6.1, Z0 - 1.2, .1, .1, 2.8); C.add(G.box, '#77828c', q, y + 5.7, Z0 - 1.5, .07, .07, 2.1, -.4); C.box('#8a5a3a', q, y + 5.9, Z0 - 2.1, .16, .3, .16); }
  // Tunnel
  for (const [x, s] of [[RAIL.x0, 1], [RAIL.x1, -1]]) { const C = chunk(x, Z0).s, y = railY(x); C.add(G.sph, '#7fc05c', x - s * 9, y - 1.5, Z0, 9.5, 9.5, 13); for (const k of [-1, 1]) { C.box('#cbbda3', x, y - 1.5, Z0 + k * 3.1, 3, 8.6, 1.5); C.add(G.box, '#b9ab94', x + s * 2.2, y + 1, Z0 + k * 5.6, .8, 5, 4.4, 0, s * k * .25); } C.box('#cbbda3', x, y + 6.3, Z0, 3, 1.5, 7.7); C.box('#a89a84', x + s * .1, y + 7.6, Z0, 3.4, .4, 8.3); C.box('#15181c', x - s * .3, y - 1, Z0, .2, 7.6, 5); colliders.push({ x0: x - 9, x1: x + 9, z0: Z0 - 4.5, z1: Z0 + 4.5 }); }
  // Übergänge
  const lampO = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  for (const cr of Rail.cross) {
    const e = cr.e, C = chunk(cr.x, Z0).s, y = cr.y; C.box('#5a616b', cr.x, y - .1, Z0, HALF * 2, .13, 3.1); for (const s of [-1, 1]) { C.box('#c3cad0', cr.x, y - .1, Z0 + s * .75, 10.4 * 2, .142, .1); C.box('#33383f', cr.x, y - .1, Z0 + s * .63, HALF * 2, .137, .1); }
    for (const s of [-1, 1]) for (const k of [-1, 1]) C.box('#a39a8c', cr.x + k * (HALF + 1.2), y - .3, Z0, 2.4, .32 + (inCity(cr.x, Z0) ? .12 : 0), 3.3);
    const yel = new GB(), red = new GB(); cr.arms = []; const ends = [];
    for (const d of [e.fw, e.bw]) {
      const t = railLine(d); mrect(d, t - .1, t + .35, .15, HALF - .15); const p = pose(d, t + 1.1, HALF + 1, {}), h = p.h; const S = chunk(p.x, p.z).s, by = y + (inCity(p.x, p.z) ? .12 : -.1); for (const g of [S, yel, red]) g.setBase(p.x, by, p.z, h);
      S.box('#59646e', 0, 0, 0, .55, 1.05, .5); S.box('#e23b3b', 0, .8, 0, .57, .14, .52); S.add(G.cyl6, '#c5ccd2', .55, 1.7, 0, .06, 3.4, .06); S.add(rbox(.62, 1.15, .16, .08), '#20262e', .55, 2.05, .1); yel.add(G.sph, '#fff', .55, 2.32, .2, .19, .19, .05); red.add(G.sph, '#fff', .55, 1.8, .2, .19, .19, .05); for (const g of [S, yel, red]) g.setBase();
      const q = pose(d, t + 1.1, HALF + 1.55, {}); ends.push([q, by]); ctxSign(q.x, by, q.z, h);
      const a = new GB(); for (let k = 0; k < 8; k++) a.box(k % 2 ? '#ffffff' : '#e0202c', -.35 - k * .6, -.07, 0, .6, .15, .07); a.box('#59646e', .45, -.16, 0, .7, .34, .2); const arm = new THREE.Group(), m = a.mesh(M.solid, true, false); arm.add(m); arm.position.set(p.x, by + 1.02, p.z); arm.rotation.order = 'YXZ'; arm.rotation.y = h; W.add(arm); cr.arms.push(arm);
      const land = d.kind === 'land'; if (land) { for (const [r, k] of [[240, 'rbake3'], [160, 'rbake2'], [80, 'rbake1']]) if (t - r > d.sJ + 6) sgn(d, t - r, HALF + 1.1, k); if (t - 100 > d.sJ + 6) sgn(d, t - 100, HALF + 1.1, 'railwarn'); } else if (t - 34 > d.sJ) sgn(d, t - 34, HALF + .7, 'railwarn');
    }
    cr.yel = yel.mesh(lampO('#3a2c0c'), false, false); cr.red = red.mesh(lampO('#3a1210'), false, false); W.add(cr.yel, cr.red);
  }
  function ctxSign(x, y, z, h) { const C = chunk(x, z); C.t.setBase(x, y + 3.15, z, h); C.t.add(G.plane, '#fff', 0, 0, .08, 1.5, 1.5, 1, 0, 0, 0, { uv: atlasUV.andreas }); C.t.setBase(); C.b.setBase(x, y + 3.15, z, h); C.b.add(G.plane, '#8b949b', 0, 0, .06, 1.5, 1.5, 1, 0, Math.PI, 0, { uv: atlasUV.andreas }); C.b.setBase(); C.s.add(G.cyl6, '#9aa3ab', x, y + 1.7, z, .05, 3.4, .05); }
  buildTrains(W);
}
// ---- Züge: gebaut entlang x, vorn ist +x. Alles hinter den Tunnelwänden wird abgeschnitten
function buildTrains(W) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .05, clippingPlanes: [new THREE.Plane(V3(1, 0, 0), -RAIL.x0), new THREE.Plane(V3(-1, 0, 0), RAIL.x1)], clipShadows: true });
  const lamp = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, clippingPlanes: mat.clippingPlanes }), R = rng(12);
  const bogie = (b, x) => { b.box('#33383f', x, .3, 0, 2.7, .45, 1.9); for (const k of [-.85, .85]) for (const s of [-1, 1]) { b.add(G.cyl, '#4a5058', x + k, .45, s * .78, .45, .12, .45, Math.PI / 2); b.add(G.cyl, '#aab2b9', x + k, .45, s * .85, .16, .06, .16, Math.PI / 2); } };
  const eyes = (b, x, y, r, w) => { for (const s of [-1, 1]) { b.add(G.sph, '#ffffff', x, y, s * w, .12, r, r); b.add(G.sph, '#15181c', x + .1, y - .02, s * (w - .05), .05, r * .55, r * .6); b.add(G.sph, '#ffffff', x + .14, y + r * .22, s * (w - .05) + .08, .03, r * .18, r * .18); } };
  const smile = (b, x, y) => { for (let k = -3; k <= 3; k++) b.add(G.box, '#15181c', x, y + k * k * .022, k * .15, .06, .08, .17, k * -.18); };
  const set = (kind, cars) => { const L = [], g = new THREE.Group(); let o = 0; for (const [len, f] of cars) { const b = new GB(), l = new GB(); f(b, l, len); const m = b.mesh(mat, true, true); if (!l.empty) m.add(l.mesh(lamp, false, false)); g.add(m); L.push({ m, off: o + len / 2 }); o += len + .7; } g.visible = false; W.add(g); Rail.sets[kind] = { g, L, len: o - .7 }; };
  // S-Bahn
  const sb = pos => (b, l, L) => {
    const h = L / 2, red = '#d8232a'; b.add(rbox(L - (pos ? 1.2 : 0), 2.9, 2.9, .28), red, pos * -.6, 2.35, 0); b.box('#eef1f3', pos * -.6, 1.05, 0, L - 1.5, .28, 2.94); b.box('#cfd6dc', pos * -.6, 3.72, 0, L - 2.4, .16, 2.3); b.box('#33383f', 0, .55, 0, L - 7, .5, 2.4);
    for (const s of [-1, 1]) { b.box('#23323e', pos * -.6, 2.2, s * 1.43, L - 2.6, 1, .07); for (let k = 0; k < 3; k++) { const x = -h + 3 + k * (L - 6) / 2; b.box('#eef1f3', x, .95, s * 1.44, 1.5, 2.5, .08); b.box('#23323e', x, 2.05, s * 1.47, 1.15, 1.05, .07); b.box('#d8232a', x, 1, s * 1.47, .05, 2.4, .08); } for (let k = 0; k < 9; k++) l.box(k % 4 ? '#ffe9b0' : '#cfe8f4', -h + 1.9 + k * (L - 3.8) / 8, 2.4, s * 1.465, .7, .6, .02); }
    if (pos) { const x = pos * (h - .9), P = pos > 0 ? 0 : Math.PI, q = new GB(); q.add(rbox(2, 2.5, 2.8, .55), red, 0, 2.1, 0); q.add(rbox(.5, 1.05, 2.3, .2), '#1c2a35', .82, 2.72, 0); q.box('#eef1f3', .72, .92, 0, .6, .3, 2.5); q.box('#33383f', .75, .5, 0, .5, .35, 2.2); eyes(q, 1.06, 2.75, .34, .5); smile(q, 1.04, 1.62); q.box('#fff', .3, 3.42, 0, .9, .34, 1.5); b.setBase(x, 0, 0, P); const T = q.geo(); b.addRaw(T); b.setBase(); for (const s of [-1, 1]) l.add(G.sph, pos > 0 ? '#fff7d8' : '#ff2a1f', pos * (h + .1), 1.35, s * 1, .07, .15, .2); }
    if (!pos) { b.box('#59646e', 0, 3.85, 0, 1.6, .15, 1.4); b.add(G.box, '#59646e', .4, 4.45, 0, 1.6, .07, .1, 0, 0, .75); b.add(G.box, '#59646e', .4, 5, 0, 1.5, .07, .1, 0, 0, -.65); b.box('#33383f', .1, 5.25, 0, .3, .07, 1.7); }
    for (const x of [-h + 3, h - 3]) bogie(b, x); };
  set('sbahn', [[17, sb(1)], [16, sb(0)], [16, sb(0)], [17, sb(-1)]]);
  // Güterzug
  const loco = (b, l, L) => { const c = '#2f6fb0'; b.box('#33383f', 0, .75, 0, L - .4, .35, 2.7); b.add(rbox(L - 1, 2.5, 2.85, .4), c, 0, 2.3, 0); b.box('#ffcf3f', 0, 1.7, 0, L - 1.6, .4, 2.9); for (const k of [-1, 1]) { b.add(rbox(.4, .95, 2.2, .15), '#1c2a35', k * (L / 2 - .55), 2.85, 0); b.box('#e23b3b', k * (L / 2 - .35), .6, 0, .5, .5, 2.5); for (const s of [-1, 1]) b.add(G.cyl, '#33383f', k * (L / 2 - .02), .98, s * .85, .24, .4, .24, 0, 0, Math.PI / 2); b.box('#59646e', k * 4, 3.55, 0, 1.6, .12, 1.4); } eyes(b, L / 2 - .33, 2.92, .4, .55); smile(b, L / 2 - .44, 2); for (const s of [-1, 1]) { for (let k = 0; k < 6; k++) b.box('#244f80', -3.8 + k * 1.5, 2.3, s * 1.43, 1.1, .8, .06); b.box('#1c2a35', L / 2 - 2, 2.35, s * 1.43, .9, .8, .07); l.add(G.sph, '#fff7d8', L / 2 - .4, 1.55, s * .95, .08, .19, .19); } b.add(G.box, '#59646e', -3.6, 4.2, 0, 1.6, .07, .1, 0, 0, .75); b.add(G.box, '#59646e', -3.6, 4.85, 0, 1.5, .07, .1, 0, 0, -.65); b.box('#33383f', -3.9, 5.25, 0, .3, .07, 1.7); for (const x of [-4.4, 4.4]) bogie(b, x); };
  const deck = (b, L) => { b.box('#4a4f57', 0, .8, 0, L, .28, 2.6); b.box('#33383f', 0, .55, 0, L - 5, .3, .8); for (const x of [-L / 2 + 2.1, L / 2 - 2.1]) bogie(b, x); };
  const cont = (...cs) => (b, l, L) => { deck(b, L); const w = L / cs.length; cs.forEach((c, i) => { const x = -L / 2 + (i + .5) * w; b.box(c, x, 1.1, 0, w - .25, 2.6, 2.5); for (const s of [-1, 1]) for (let k = 0; k * .55 < w - .9; k++) b.box(c, x - w / 2 + .5 + k * .55, 1.25, s * 1.26, .22, 2.3, .07); b.box('#ffffff', x, 2.4, 1.31, w * .34, .55, .03); b.box('#ffffff', x, 2.4, -1.31, w * .34, .55, .03); }); };
  const tank = c => (b, l, L) => { deck(b, L); b.add(G.cyl, c, 0, 2.35, 0, 1.25, L - 2.2, 1.25, 0, 0, Math.PI / 2); for (const k of [-1, 1]) { b.add(G.sph, c, k * (L / 2 - 1.1), 2.35, 0, .5, 1.25, 1.25); b.box('#4a4f57', k * (L / 2 - 2.3), 1.05, 0, .4, .7, 2.2); } b.add(G.cyl, '#e23b3b', 0, 2.35, 0, 1.27, .5, 1.27, 0, 0, Math.PI / 2); b.add(G.cyl, '#8f979f', 0, 3.65, 0, .4, .3, .4); };
  const open = (c, fill) => (b, l, L) => { deck(b, L); b.box(c, 0, 1.08, 0, L - .5, 1.5, 2.7); for (const s of [-1, 1]) for (let k = 0; k < 7; k++) b.box('#33383f', -L / 2 + 1 + k * (L - 2) / 6, 1.08, s * 1.37, .14, 1.5, .06); for (let k = 0; k < 9; k++) b.add(G.ico, fill, -L / 2 + 1.3 + k * (L - 2.6) / 8, 2.5, (R() - .5) * .5, 1, .5 + R() * .3, 1.15); };
  const logs = (b, l, L) => { deck(b, L); for (const [y, n] of [[1.45, 4], [2, 3], [2.55, 2]]) for (let k = 0; k < n; k++) { const z = (k - (n - 1) / 2) * .62; b.add(G.cyl, '#8a5f3f', 0, y, z, .3, L - 1.4, .3, 0, 0, Math.PI / 2); for (const s of [-1, 1]) b.add(G.cyl, '#e6c08a', s * (L / 2 - .69), y, z, .25, .04, .25, 0, 0, Math.PI / 2); } for (const x of [-4, 0, 4]) for (const s of [-1, 1]) b.box('#59646e', x, 1, s * 1.28, .14, 1.9, .1); };
  const autos = (b, l, L) => { deck(b, L); b.box('#7d8790', 0, 2.65, 0, L - .4, .12, 2.5); for (const x of [-L / 2 + .4, 0, L / 2 - .4]) for (const s of [-1, 1]) b.box('#7d8790', x, 1, s * 1.2, .14, 1.7, .1); const cs = ['#e8455a', '#ffc21a', '#4caf50', '#3f8fe0', '#f06fa8', '#26b5b0']; for (let k = 0; k < 6; k++) { const x = -4 + k % 3 * 4, y = k < 3 ? 1.1 : 2.78; b.add(rbox(3.3, .6, 1.6, .2), cs[k], x, y + .5, 0); b.add(rbox(1.7, .5, 1.4, .18), '#23323e', x - .2, y + .95, 0); b.add(rbox(1.4, .16, 1.3, .07), cs[k], x - .2, y + 1.18, 0); for (const u of [-1, 1]) for (const s of [-1, 1]) b.add(G.cyl, '#22262b', x + u, y + .26, s * .74, .27, .16, .27, Math.PI / 2); } };
  const giraffe = (b, l, L) => { deck(b, L); const g = '#f5b942', br = '#9a5b22'; b.box('#a8703e', 0, 1.08, 0, L - .5, .9, 2.6); for (const s of [-1, 1]) for (let k = 0; k < 8; k++) b.box('#ffd23f', -L / 2 + .9 + k * (L - 1.8) / 7, 1.08, s * 1.32, .5, .92, .05); for (const [x, h] of [[2.6, 2], [-2.4, 1.5]]) { b.add(G.sph, g, x - .9, 2.4, 0, 1.4, .8, .75); b.add(G.cyl6, g, x + .3, 2.9 + h / 2, 0, .26, h + 1, .26, 0, 0, -.2); b.add(G.sph, g, x + .75, 3.35 + h, 0, .55, .33, .32); for (const s of [-1, 1]) { b.add(G.cyl6, br, x + .45, 3.75 + h, s * .13, .045, .4, .045); b.add(G.sph, '#15181c', x + .9, 3.45 + h, s * .28, .07, .08, .05); for (let k = 0; k < 4; k++) b.add(G.sph, br, x - 1.8 + k * .5, 2.5 + (k % 2) * .25, s * .68, .19, .17, .1); } for (let k = 0; k < 4; k++) b.add(G.sph, br, x + .1 + k * .12, 2.9 + k * .45, 0, .2, .14, .3); } };
  const last = f => (b, l, L) => { f(b, l, L); for (const s of [-1, 1]) l.add(G.sph, '#ff2a1f', -L / 2 - .02, 1, s * 1.05, .06, .15, .15); };
  set('gueter', [[14, loco], [13, cont('#e8871e', '#3f8fe0')], [12, tank('#e8ecef')], [13, logs], [13, autos], [12, open('#8a4a3a', '#2c2f34')], [13, cont('#4caf50')], [12, giraffe], [12, tank('#ffd23f')], [13, cont('#e8455a', '#26b5b0')], [12, open('#4a7a9a', '#d9b36a')], [13, autos], [13, logs], [13, last(cont('#a05fd0', '#ffc21a'))]]);
}
GB.prototype.addRaw = function (g) { const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, U = g.attributes.uv, B = this.base || new THREE.Matrix4(); _n3.getNormalMatrix(B); for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i).applyMatrix4(B); this.p.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(N, i).applyMatrix3(_n3).normalize(); this.n.push(_v.x, _v.y, _v.z); this.c.push(C.getX(i), C.getY(i), C.getZ(i)); this.u.push(U.getX(i), U.getY(i)); } return this; };
// ---- Fahrplan
const RAIL_PRE = 215; // so weit im Tunnel fährt der Zug los, damit auch der erste Übergang rechtzeitig schließt
Object.assign(Rail, {
  start(kind, dir, x) { this.train = { kind, dir, v: TRAIN[kind].v, x: x ?? (dir > 0 ? RAIL.x0 - RAIL_PRE : RAIL.x1 + RAIL_PRE), len: this.sets[kind].len, horn: null }; this.last = kind; this.idle = 0; },
  other() { return this.last === 'sbahn' ? 'gueter' : 'sbahn'; },
  eta() { // nächster Übergang auf der Route des Spielers und ungefähre Fahrzeit dorthin
    const r = Game.route, A = Player.agent; if (!Player.active || !r) return null; let t = 0; for (let i = 0; i < Math.min(r.length, 12); i++) { const d = r[i], v = d.kind === 'city' ? 8.5 : 17, from = i ? 0 : A.hd === d ? A.along : d.len; if (d.edge.rail) { const l = railLine(d); if (from < l && !(i === r.length - 1 && Game.target.at < l)) return { cr: d.edge.rail.cr, t: t + (l - from) / v }; } t += Math.max(0, d.len - from) / v + (i ? 2 : 0); } return null;
  },
  begin() { // neue Fahrt: Zug so losschicken, dass man ihm wahrscheinlich begegnet
    if (this.train) this.sets[this.train.kind].g.visible = false; this.train = null; this.idle = 12; this.aim = 0; for (const c of this.cross) { c.st = 'open'; c.t = 0; c.arm = 0; } const n = this.eta(); if (n && n.t < 45 && Math.random() < .75) { const k = this.other(), dir = Math.random() < .5 ? 1 : -1, x = n.cr.x - dir * TRAIN[k].v * (n.t + 6); this.start(k, dir, dir > 0 ? Math.max(x, RAIL.x0 - RAIL_PRE) : Math.min(x, RAIL.x1 + RAIL_PRE)); this.aim = 90; } this.draw();
  },
  update(dt) {
    this.aim = Math.max(0, this.aim - dt); const T = this.train, A = Player.agent;
    if (!T) { this.idle += dt; if (this.idle > 10 && this.aim <= 0) { const n = this.eta(); if (n && n.t > 8) for (const dir of [1, -1]) for (const k of [this.other(), this.last]) { const a = Math.abs(n.cr.x - (dir > 0 ? RAIL.x0 - RAIL_PRE : RAIL.x1 + RAIL_PRE)) / TRAIN[k].v; if (!this.train && n.t > a - 9 && n.t < a - 3) { this.aim = 90; if (Math.random() < .75) this.start(k, dir); } } } if (!this.train && this.idle > 25) this.start(this.other(), Math.random() < .5 ? 1 : -1); }
    else {
      let lim = TRAIN[T.kind].v; for (const c of this.cross) { const q = (c.x - T.x) * T.dir; if (q > 0 && q < 150 && this.busy(c)) lim = Math.min(lim, Math.sqrt(3.2 * Math.max(0, q - 7))); }
      T.v = lim > T.v ? Math.min(lim, T.v + .9 * dt) : Math.max(lim, T.v - 4 * dt); T.x += T.v * T.dir * dt; const tail = T.x - T.dir * T.len; if ((T.dir > 0 && tail > RAIL.x1 + 4) || (T.dir < 0 && tail < RAIL.x0 - 4)) { this.sets[T.kind].g.visible = false; this.train = null; this.idle = 0; }
    }
    const Q = this.train; for (const c of this.cross) { const q = Q ? (c.x - Q.x) * Q.dir : 1e9, on = Q && q < TRAIN[Q.kind].v * RAIL_WARN && q > -Q.len - 6; c.q = q; if (on) { if (c.st === 'open') { c.st = 'y'; c.t = 0; } c.t += dt; if (c.st === 'y' && c.t > 3) c.st = 'r'; } else if (c.st !== 'open' && c.arm < .08) c.st = 'open'; c.arm = clamp(c.arm + (on && c.t > 4.5 ? dt / 4 : !on ? -dt / 3 : 0), 0, 1); }
    this.draw();
  },
  busy(c) { const A = Player.agent; if (Player.active && Math.abs(A.x - c.x) < HALF + 2 && Math.abs(A.z - RAIL.z) < 3.8) return true; return Traffic.cars.some(o => o.d && o.d.edge === c.e && !o.conn && Math.abs(o.z - RAIL.z) < o.L / 2 + 1.7); },
  draw() {
    const T = this.train; if (T) { const S = this.sets[T.kind]; S.g.visible = true; for (const { m, off } of S.L) { const x = T.x - T.dir * off; m.visible = x > RAIL.x0 - 12 && x < RAIL.x1 + 12; m.position.set(x, railY(x), RAIL.z); m.rotation.y = T.dir > 0 ? 0 : Math.PI; } }
    for (const c of this.cross) { if (!c.arms) continue; const k = smooth(c.arm); for (const a of c.arms) a.rotation.z = -1.42 * (1 - k); if (c.shown !== c.st) { c.shown = c.st; c.yel.material.color.set(c.st === 'y' ? '#ffb400' : '#3a2c0c'); c.red.material.color.set(c.st === 'r' ? '#ff2a1f' : '#3a1210'); } }
  },
  sound(on) { // Glocke und Rollgeräusch
    if (!Snd.ctx || !Snd.train) return; const A = Player.agent, T = this.train, t = Snd.ctx.currentTime; let v = 0; if (on && T) { const a = Math.min(T.x, T.x - T.dir * T.len), b = Math.max(T.x, T.x - T.dir * T.len), d = Math.hypot(A.x - clamp(A.x, a, b), A.z - RAIL.z); v = .5 * Math.max(0, 1 - d / 130) ** 2 * (T.v / 20) * (.75 + .25 * Math.sin(t * T.v * .9)); const c = this.cross.find(c => c.q > 0 && c.q < T.v * 3 && Math.hypot(A.x - c.x, A.z - RAIL.z) < 140); if (c && T.horn !== c) { T.horn = c; Snd.tone(T.kind === 'sbahn' ? 370 : 233, 0, .8, .1, 'sawtooth'); Snd.tone(T.kind === 'sbahn' ? 466 : 277, 0, .8, .1, 'sawtooth'); } }
    Snd.train.g.gain.setTargetAtTime(v, t, .08); if (on) { const c = this.cross.find(c => c.st !== 'open' && c.arm < .999 && c.q > 0 && Math.hypot(A.x - c.x, A.z - RAIL.z) < 70); if (c && t > (this.bell || 0)) { this.bell = t + .5; Snd.tone(1175, 0, .22, .07, 'triangle'); } }
  },
});
