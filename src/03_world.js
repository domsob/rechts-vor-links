// ---------------------------------------------------------------- Stadt
const colliders = []; // {x0,x1,z0,z1}
const World = { group: new THREE.Group(), mats: {}, anim: [] };
function noiseTex(size, base, amp, spots, rep) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const c = cv.getContext('2d'), R = rng(9); const im = c.createImageData(size, size);
  for (let i = 0; i < size * size; i++) { const v = base + (R() - .5) * amp; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } c.putImageData(im, 0, 0);
  if (spots) spots(c, R, size); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
async function buildWorld(scene) {
  const W = World.group; scene.add(W); const R = rng(4711), pick = a => a[Math.floor(R() * a.length)];
  World.signs = []; const atlas = World.atlas = buildAtlas(), M = World.mats;
  M.solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 });
  M.roof = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, side: THREE.DoubleSide });
  M.glass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: .35, envMapIntensity: 1.2 });
  M.lit = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .2, metalness: .2, emissive: 0xffc36b, emissiveIntensity: 0 });
  M.sign = new THREE.MeshStandardMaterial({ map: atlas, alphaTest: .4, roughness: .55, emissiveMap: atlas, emissive: 0xffffff, emissiveIntensity: .12 });
  M.lamp = new THREE.MeshStandardMaterial({ color: 0xfff4d8, emissive: 0xffd58a, emissiveIntensity: .1 });
  M.asphalt = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: .95, map: noiseTex(256, 235, 26, (c, r, s) => { for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '120,125,140'},.05)`; c.beginPath(); c.arc(r() * s, r() * s, 10 + r() * 30, 0, 7); c.fill(); } }, .14) });
  M.walk = new THREE.MeshStandardMaterial({ color: 0xd9d2c4, roughness: .95, map: noiseTex(128, 244, 10, (c, r, s) => { c.strokeStyle = 'rgba(120,110,95,.38)'; c.lineWidth = 2; for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) c.strokeRect(x * 64 + (y % 2) * 32, y * 32, 64, 32); c.strokeRect(-32, 32, 64, 32); c.strokeRect(-32, 96, 64, 32); }, .5) });
  M.grass = new THREE.MeshStandardMaterial({ color: 0x86c95a, roughness: 1, map: noiseTex(256, 238, 22, (c, r, s) => { for (let i = 0; i < 500; i++) { c.fillStyle = r() < .5 ? 'rgba(255,255,210,.25)' : 'rgba(60,110,40,.16)'; c.fillRect(r() * s, r() * s, 2, 5); } }, .12) });
  M.mark = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const x0c = X[0] - HALF, x1c = X[NX - 1] + HALF, z0c = Z[0] - HALF, z1c = Z[NZ - 1] + HALF;
  const flat = (mat, x0, z0, x1, z1, y) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) + (x0 + x1) / 2, p.getY(i) - (z0 + z1) / 2); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, mat); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; W.add(m); return m; };
  flat(M.asphalt, x0c, z0c, x1c, RIV0, 0); flat(M.asphalt, x0c, RIV1, x1c, z1c, 0);
  const FAR = 1100;
  // Fluss
  const wt = noiseTex(256, 236, 4, (c, r, s) => { c.lineCap = 'round'; for (let i = 0; i < 46; i++) { c.strokeStyle = `rgba(255,255,255,${.25 + r() * .6})`; c.lineWidth = 2 + r() * 2; const x = r() * s, y = r() * s, l = 10 + r() * 26; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 5, x + l, y); c.stroke(); } }, .06);
  M.water = new THREE.MeshStandardMaterial({ color: 0x4fb6e0, roughness: .16, metalness: .1, map: wt });
  flat(M.water, -FAR, RIV0 - 1, FAR, RIV1 + 1, -2.3); World.anim.push((t) => { wt.offset.x = t * .02; wt.offset.y = Math.sin(t * .3) * .02; });

  const chunks = new Map();
  const chunk = (x, z) => { const k = (inCity(x, z) ? 'c' : 'l') + Math.floor((x + 1200) / (inCity(x, z) ? 100 : 160)) + ',' + Math.floor((z + 1200) / (inCity(x, z) ? 100 : 160)); let c = chunks.get(k); if (!c) chunks.set(k, c = { s: new GB(), r: new GB(), g: new GB(), l: new GB(), t: new GB(), mk: new GB(), b: new GB() }); return c; };
  const trees = [], bushes = [];
  const collide = (x, z, w, d, ry) => { const s = Math.abs(Math.sin(ry)) > .5; const a = s ? d : w, b = s ? w : d; colliders.push({ x0: x - a / 2, x1: x + a / 2, z0: z - b / 2, z1: z + b / 2 }); };

  // ---- Kaimauern, Brücken
  const q = chunk(0, 60).s;
  const spans = [];
  for (const i of X.map((_, i) => i).filter(i => edgeByKey['v' + i + ',3'])) {
    const x = X[i], L = RIV1 - RIV0; spans.push([x - HALF - SW - .4, x + HALF + SW + .4]); flat(M.asphalt, x - HALF, RIV0, x + HALF, RIV1, 0);
    const b = chunk(x, 66).s; b.box('#a89a84', x, -1.1, 66, HALF * 2 + SW * 2, 1, L + .5);
    for (const s of [-1, 1]) {
      b.box('#d9d2c4', x + s * (HALF + SW / 2), -.05, 66, SW, .2, L + .4);
      b.box('#8d5a4a', x + s * (HALF + SW), .1, 66, .35, .35, L); b.box('#c77b5c', x + s * (HALF + SW), 1.05, 66, .28, .16, L);
      for (let k = 0; k <= 14; k++) b.box('#c77b5c', x + s * (HALF + SW), .1, RIV0 + k * 2, .14, 1, .14);
      for (const pz of [RIV0 + .3, RIV1 - .3]) { b.box('#cbbda3', x + s * (HALF + SW), 0, pz, .9, 1.7, .9); b.add(G.sph, '#e7dcc6', x + s * (HALF + SW), 1.95, pz, .42, .42, .42); }
      for (let k = 0; k < 2; k++) b.box('#a89a84', x + s * 5, -4, RIV0 + 9 + k * 10, 2.4, 3, 1.6);
      colliders.push({ x0: x + s * (HALF + SW + .2) - .3, x1: x + s * (HALF + SW + .2) + .3, z0: RIV0, z1: RIV1 });
    }
  }
  for (const [x, w] of [[RING.x0, 14.4], [RING.x1, 14.4], [590, HALF + .9], [-505, HALF + .9]]) spans.push([x - w, x + w]);
  { let p = -FAR; for (const [a, b] of spans) for (const z of [RIV0 - .4, RIV1 + .4]) q.box('#b9ab94', (a + b) / 2, -3, z, b - a, 2.96, .9); for (const [a, b] of [...spans.sort((a, b) => a[0] - b[0]), [FAR, FAR]]) { colliders.push({ x0: p, x1: a, z0: RIV0 - .8, z1: RIV1 + .8 }); for (const z of [RIV0 - .4, RIV1 + .4]) q.box('#b9ab94', (p + a) / 2, -3, z, a - p, 3.35, .9);
      const len = Math.min(a, 420) - Math.max(p, -420), c0 = Math.max(p, -420); if (len > 4) for (const z of [RIV0 - .5, RIV1 + .5]) { q.box('#3f7f8f', c0 + len / 2, 1.05, z, len, .08, .08); for (let k = 0; k <= len; k += 4) q.box('#3f7f8f', c0 + k, .3, z, .09, .8, .09); } p = b; } }

  // ---- Häuser
  const wallCols = ['#f6d9a8', '#f3b79b', '#cfe3d4', '#f7ecd4', '#e9b8b1', '#b9d6e6', '#f2cf7a', '#d9c8e6', '#f0e3c8', '#a9cdb8', '#f4c4a2'];
  const roofCols = ['#b04a35', '#9c3f33', '#c25a3c', '#7c4a3f', '#5a5f70', '#a8553d'], shutter = ['#4d8a6a', '#3f6f9a', '#a34e3e', '#7a5a3c', '#5b7f4a'];
  function windowAt(C, x, y, z, w, h, o = {}) {
    const f = o.back ? -1 : 1, s = C.s; s.add(G.box, o.frame || '#ffffff', x, y, z, w + .22, h + .22, .1);
    (R() < .5 ? C.l : C.g).add(G.box, '#6fa3bf', x, y, z + .035 * f, w, h, .1); s.add(G.box, '#fff', x, y, z + .07 * f, .07, h, .08); s.add(G.box, '#fff', x, y + h * .12, z + .07 * f, w, .06, .08);
    s.add(G.box, '#efe8da', x, y - h / 2 - .14, z + .12 * f, w + .36, .1, .34);
    if (o.shutter) for (const k of [-1, 1]) s.add(G.box, o.shutter, x + k * (w / 2 + .32), y, z + .04 * f, .46, h + .12, .09);
    if (o.flowers) { s.add(G.box, '#8a5a3a', x, y - h / 2 - .02, z + .25 * f, w, .2, .22); for (let k = 0; k < 4; k++) s.add(G.ico, pick(['#e8455a', '#ff8fb0', '#ffd23f', '#e85fb0']), x - w / 2 + (k + .5) * w / 4, y - h / 2 + .15, z + .27 * f, .15, .13, .15); }
  }
  function house(x, z, ry, w, d, fl, o = {}) {
    if (onRail(x, z, (Math.abs(Math.sin(ry)) > .5 ? w : d) / 2 + 2.6)) return;
    const C = chunk(x, z); for (const k in C) C[k].setBase(x, (o.y || 0) + .15, z, ry); collide(x, z, w, d, ry);
    const fh = 2.9, gh = 3.4, H = gh + fl * fh, wall = pick(wallCols), roof = pick(roofCols), sh = R() < .5 ? pick(shutter) : null, timber = !o.modern && R() < .24;
    const s = C.s; s.box(timber ? '#f5ead2' : wall, 0, 0, 0, w, H, d, 0, { shade: .72 }); s.box('#b8ab98', 0, 0, 0, w + .16, .55, d + .16);
    s.box('#fff6e6', 0, H - .3, 0, w + .3, .34, d + .3); s.box('#f1e6d2', 0, gh - .12, 0, w + .14, .18, d + .14);
    if (timber) { const t = '#5e3d29', zf = d / 2 + .03; for (let f = 0; f < fl; f++) { const y = gh + f * fh; s.box(t, 0, y + .02, zf, w, .22, .1); s.box(t, 0, y + fh - .35, zf, w, .2, .1); const n = Math.max(2, Math.round(w / 2.6)); for (let k = 0; k <= n; k++) s.box(t, -w / 2 + .1 + k * (w - .2) / n, y, zf, .2, fh, .1); for (const sg of [-1, 1]) s.add(G.box, t, sg * (w / 2 - .75), y + fh / 2 - .1, zf, .17, fh * .95, .09, 0, 0, sg * .42); } }
    const n = Math.max(2, Math.round(w / 2.6)), flower = R() < .4;
    for (let f = 0; f < fl; f++) for (let k = 0; k < n; k++) { const wx = -w / 2 + (k + .5) * w / n, y = gh + f * fh + 1.5; windowAt(C, wx, y, d / 2, 1.05, 1.5, { shutter: timber || w / n < 2.5 ? null : sh, flowers: flower && f === 0 }); if (!o.noBack) windowAt(C, wx, y, -d / 2, 1.05, 1.4, { back: true }); }
    for (const sd of [-1, 1]) for (let f = 0; f < fl; f++) if (R() < .75) { const y = gh + f * fh + 1.5; s.add(G.box, '#fff', sd * w / 2, y, 1.2, .1, 1.55, 1.15); (R() < .5 ? C.l : C.g).add(G.box, '#6fa3bf', sd * (w / 2 + .03), y, 1.2, .1, 1.33, .93); }
    if (o.shop != null) {
      const col = shopCols[o.shop]; s.box('#fffaf0', 0, .3, d / 2, w - 1, 2.55, .16); const dx = R() < .5 ? -w / 2 + 1.7 : w / 2 - 1.7, sg = dx < 0 ? 1 : -1, sw = w - 4.3;
      C.l.box('#9fd0e6', dx + sg * (sw / 2 + 1), .55, d / 2 + .06, sw, 2, .14); s.box(col, dx + sg * (sw / 2 + 1), .3, d / 2 + .06, sw + .2, .28, .2);
      s.box(col, dx, .05, d / 2 + .06, 1.2, 2.5, .14); C.l.box('#9fd0e6', dx, .8, d / 2 + .1, .8, 1.5, .12);
      C.t.add(G.plane, '#fff', 0, gh - .52, d / 2 + .22, Math.min(w - 1.2, 5.4), Math.min(w - 1.2, 5.4) / 4, 1, 0, 0, 0, { uv: atlasUV['shop' + o.shop] }); s.box(col, 0, gh - 1.22, d / 2 + .06, w - .8, 1.42, .2);
      const nst = Math.round((w - 1) / .7); for (let k = 0; k < nst; k++) s.add(G.box, k % 2 ? '#ffffff' : col, -(w - 1) / 2 + (k + .5) * (w - 1) / nst, gh - 1.45, d / 2 + .75, (w - 1) / nst, .07, 1.45, .32);
    } else { s.box('#efe6d4', 0, 0, d / 2 + .02, 1.7, 2.75, .16); s.box(pick(['#7a3b2e', '#2f5d50', '#355c8c', '#8a5a2b']), 0, .1, d / 2 + .08, 1.2, 2.35, .14); C.l.box('#cfe6ee', 0, 1.8, d / 2 + .13, .7, .45, .1); s.box('#c9bfae', 0, 0, d / 2 + .5, 2, .18, .9); s.add(G.box, roof, 0, 2.95, d / 2 + .55, 2.1, .12, 1.1, .2); for (const k of [-1, 1]) if (w > 7) windowAt(C, k * w * .32, 1.75, d / 2, 1.2, 1.4, {}); if (R() < .6 && !o.y) for (const k of [-1, 1]) bushes.push([x + Math.sin(ry) * (d / 2 + .7) + Math.cos(ry) * k * 2, z + Math.cos(ry) * (d / 2 + .7) - Math.sin(ry) * k * 2, .5]); }
    if (!o.modern) {
      const rh = 3 + R() * 1.6, type = R(); (C.r).add(type < .75 ? G.prism : G.hip, roof, 0, H, 0, w + .7, rh, d + 1);
      if (type < .75) { for (const k of [-1, 1]) s.add(G.prism, timber ? '#f5ead2' : wall, 0, H, 0, w + .02, rh - .25, d); }
      s.box('#a8604a', w * .28, H + rh * .45, -d * .14, .8, rh * .85, .8); s.box('#ddd', w * .28, H + rh * 1.3, -d * .14, .95, .14, .95);
      const nd = Math.floor(w / 4.2); for (let k = 0; k < nd; k++) { const dx = -w / 2 + (k + .5) * w / nd, zz = d * .27; s.box(wall, dx, H + .7, zz, 1.5, 1.5, 2.2); C.r.add(G.prism, roof, dx, H + 2.2, zz, 2.7, .8, 1.9, 0, Math.PI / 2); windowAt(C, dx, H + 1.45, zz + 1.1, .85, 1, {}); }
    } else { s.box('#c8c8c8', 0, H, 0, w + .2, .5, d + .2); C.r.box(pick(['#7aa95c', '#9a9a9a']), 0, H + .42, 0, w - .4, .12, d - .4); for (let k = 0; k < fl; k++) if (k % 2 === 0) { s.box('#fff', 0, gh + k * fh - .05, d / 2 + .6, w * .4, .16, 1.3); s.box(pick(['#f2a65a', '#6fb6c9', '#e27d7d']), 0, gh + k * fh + .1, d / 2 + 1.2, w * .4, .85, .08); } }
    for (const k in C) C[k].setBase();
  }
  // ---- Zielgebäude
  function special(t, x, z, ry) {
    const C = chunk(x, z); for (const k in C) C[k].setBase(x, t.y + .15, z, ry); const s = C.s, w = 22, d = 13; collide(x, z, w, d, ry);
    const sty = { eis: ['#ffd9e6', '#e8679a'], pizza: ['#ffe9c2', '#c0392b'], schule: ['#f7d774', '#2e7d5b'], feuer: ['#e84b3c', '#fff'], klinik: ['#f4fbff', '#2b7fb8'], buch: ['#e4d6f2', '#6d4c8f'], kino: ['#3b3b63', '#ffcf3f'], spiel: ['#ffcf6b', '#e8871e'], bad: ['#bfe9f7', '#1c94c4'], bahn: ['#d8a27a', '#1f4e9c'], zoo: ['#dfeec2', '#4d8a35'], sport: ['#eef3f0', '#2f7d32'], rathaus: ['#f3dfb8', '#8a5a32'], werk: ['#cfd8e0', '#e0a100'], kiga: ['#ffe3ef', '#d6467f'], hof: ['#c0503a', '#8a4a2a'], see: ['#e6f6fb', '#1c86b8'], burg: ['#c9c4b8', '#6b6f78'], dorf: ['#f5ead2', '#7a4b2a'] }[t.id];
    const H = ['klinik', 'rathaus', 'schule', 'bahn'].includes(t.id) ? 10 : 7; s.box(sty[0], 0, 0, 0, w, H, d, 0, { shade: .78 }); s.box(sty[1], 0, H, 0, w + .5, .6, d + .5); s.box('#fff', 0, 0, 0, w + .2, .5, d + .2);
    s.box(sty[1], 0, 3.75, d / 2 + .1, 12.4, 2.35, .3); C.t.add(G.plane, '#fff', 0, 4.95, d / 2 + .28, 9.2, 2.3, 1, 0, 0, 0, { uv: atlasUV['t_' + t.id] });
    const doorway = ['feuer', 'werk'].includes(t.id);
    if (doorway) for (let k = -1; k <= 1; k++) { s.box('#fff', k * 6.6, 0, d / 2, 5.4, 3.6, .3); s.box(t.id === 'feuer' ? '#c81e1e' : '#f2b705', k * 6.6, 0, d / 2 + .08, 4.8, 3.3, .3); for (let j = 0; j < 4; j++) s.box('#ffffff', k * 6.6, .5 + j * .75, d / 2 + .2, 4.4, .07, .12); C.l.box('#bfe4f2', k * 6.6, 2.1, d / 2 + .16, 4, .6, .2); }
    else { for (const k of [-1, 1]) for (let j = 0; j < 2; j++) windowAt(C, k * (4.6 + j * 3.7), 1.95, d / 2, 2.8, 2.3, {}); s.box('#fff', 0, 0, d / 2, 4.4, 3.4, .3); C.l.box('#a8d8ea', 0, .1, d / 2 + .1, 3.8, 3, .3); s.box('#fff', 0, .1, d / 2 + .18, .14, 3, .3); }
    if (H > 7) for (let k = 0; k < 7; k++) windowAt(C, -9 + k * 3, 8, d / 2, 1.3, 1.7, {});
    if (t.id === 'eis' || t.id === 'pizza') for (let k = 0; k < 16; k++) s.add(G.box, k % 2 ? '#fff' : sty[1], -10.3 + k * 1.37, 3.35, d / 2 + .9, 1.37, .1, 1.7, .3);
    // große, gut erkennbare Dachfigur
    const y = H + .6, S = (g, c, X_, Y_, Z_, a, b, e, rx, ryy, rz) => s.add(g, c, X_, Y_, Z_, a, b, e, rx, ryy, rz);
    if (t.id === 'eis') { S(G.cone, '#e0a45a', 0, y + 2.6, 0, 1.7, 5.4, 1.7, Math.PI); S(G.sph, '#ff9ec2', -.95, y + 5.7, 0, 1.5, 1.4, 1.5); S(G.sph, '#fff3cf', .95, y + 5.7, 0, 1.5, 1.4, 1.5); S(G.sph, '#8a5a3a', 0, y + 7.2, 0, 1.45, 1.4, 1.45); S(G.sph, '#e8263f', 0, y + 8.8, 0, .4, .4, .4); }
    if (t.id === 'pizza') { S(G.cyl, '#d99a4e', 0, y + 3, 0, 3.1, .5, 3.1, Math.PI / 2); S(G.cyl, '#f7c948', 0, y + 3, .1, 2.7, .52, 2.7, Math.PI / 2); for (let k = 0; k < 8; k++) { const a = k * 2.4, q2 = .6 + (k % 3) * .75; S(G.cyl, k % 3 ? '#c22f2a' : '#4d8a35', Math.cos(a) * q2, y + 3 + Math.sin(a) * q2, .34, .38, .1, .38, Math.PI / 2); } }
    if (t.id === 'schule') { s.box(sty[0], 0, y, 0, 4, 4, 4); C.r.add(G.hip, '#2e7d5b', 0, y + 4, 0, 5, 3, 5); S(G.cyl, '#fff', 0, y + 2.3, 2.02, 1.4, .1, 1.4, Math.PI / 2); s.box('#222', 0, y + 2.25, 2.1, .14, 1, .06); S(G.box, '#222', .35, y + 2.3, 2.1, .8, .14, .06); S(G.cyl6, '#ffb400', 7.5, y + 2, 0, .5, 4, .5); S(G.cone, '#f3d2a2', 7.5, y + 4.5, 0, .5, 1, .5); S(G.cone, '#333', 7.5, y + 4.85, 0, .16, .32, .16); S(G.cyl6, '#ff7d9c', 7.5, y + .2, 0, .52, .6, .52); }
    if (t.id === 'feuer') { s.box('#e84b3c', 8, y, -2, 4, 7, 4); s.box('#fff', 8, y + 7, -2, 4.6, .5, 4.6); for (const f of [0, 1, 2]) C.l.box('#a8d8ea', 8, y + 1 + f * 2, 0, 1.4, 1.3, .2); S(G.cyl, '#2f7fff', 8, y + 8, -2, .6, .9, .6); S(G.sph, '#2f7fff', 8, y + 8.5, -2, .6, .5, .6); S(G.sph, '#ffd21f', -4, y + 1.2, 0, 1.9, 1.1, 2.3); S(G.cyl, '#ffd21f', -4, y + .6, 0, 2.7, .15, 3); s.box('#c81e1e', -4, y + .9, 2.1, .9, 1.3, .3); }
    if (t.id === 'klinik') { S(G.sph, '#e8455a', -1.05, y + 3.5, 0, 1.5, 1.5, .8); S(G.sph, '#e8455a', 1.05, y + 3.5, 0, 1.5, 1.5, .8); S(G.cone, '#e8455a', 0, y + 1.75, 0, 2.35, 3, .75, Math.PI); s.box('#fff', 0, y + 2.4, .7, .5, 1.8, .35); s.box('#fff', 0, y + 3.05, .7, 1.8, .5, .35); s.box('#cfd8dc', 0, y, 0, 1, .8, 1); }
    if (t.id === 'buch') [['#d9483b', 0], ['#2f7fbf', .5], ['#f2b705', -.3], ['#4d8a35', .3]].forEach(([c, o], i) => { S(G.box, c, o, y + .55 + i * 1.12, 0, 5.4, 1, 3.8, 0, i * .22); S(G.box, '#fffbe8', o + .1, y + .55 + i * 1.12, 0, 5.2, .76, 3.9, 0, i * .22); });
    if (t.id === 'kino') { s.box('#e8263f', 0, y, 0, 3, 3.6, 3); for (let k = 0; k < 4; k++) s.box('#fff', -1.1 + k * .75, y, 1.4, .36, 3.6, .3); for (let k = 0; k < 26; k++) S(G.ico, k % 4 ? '#fff6d0' : '#ffdf7a', (R() - .5) * 3, y + 3.7 + R() * 1.1, (R() - .5) * 3, .55, .5, .55); for (let k = 0; k < 14; k++) S(G.sph, '#ffe27a', -5.9 + k * .91, 6.2, d / 2 + .3, .17, .17, .17); }
    if (t.id === 'spiel') { [['#e8455a', -2.2, 0], ['#3f8fe0', 0, 0], ['#4caf50', 2.2, 0], ['#ffd23f', -1.1, 2], ['#a05fd0', 1.1, 2], ['#ff8a3c', 0, 4]].forEach(([c, a, b]) => s.add(rbox(1.9, 1.9, 1.9, .2), c, a, y + .95 + b, 0)); S(G.sph, '#b9794a', 6.4, y + 1.5, 0, 1.5, 1.6, 1.3); S(G.sph, '#b9794a', 6.4, y + 3.7, 0, 1.2, 1.1, 1.1); for (const k of [-1, 1]) { S(G.sph, '#b9794a', 6.4 + k * .9, y + 4.6, 0, .45, .45, .3); S(G.sph, '#222', 6.4 + k * .4, y + 3.95, 1, .14, .16, .1); } S(G.sph, '#f0d2a8', 6.4, y + 3.45, .9, .5, .4, .4); S(G.sph, '#222', 6.4, y + 3.6, 1.28, .16, .12, .1); }
    if (t.id === 'bad') { S(G.sph, '#ffd21f', 0, y + 1.5, 0, 2.6, 1.5, 1.9); S(G.sph, '#ffd21f', 1.7, y + 3.6, 0, 1.35, 1.35, 1.35); S(G.cone, '#ff8a1f', 3.2, y + 3.4, 0, .5, 1, .3, 0, 0, -Math.PI / 2); for (const k of [-1, 1]) S(G.sph, '#222', 2.3, y + 4, k * 1.05, .2, .24, .2); S(G.cone, '#ffd21f', -2.6, y + 2.3, 0, .8, 1.6, .8, 0, 0, .9); }
    if (t.id === 'bahn') { s.box(sty[0], 0, y, 0, 5, 5, 5); C.r.add(G.hip, '#3a5a80', 0, y + 5, 0, 6, 3, 6); S(G.cyl, '#fff', 0, y + 3, 2.55, 1.7, .1, 1.7, Math.PI / 2); s.box('#111', 0, y + 2.95, 2.65, .16, 1.3, .06); S(G.box, '#111', .5, y + 3, 2.65, 1.1, .16, .06); s.box('#c33', -7.2, y, 0, 4.6, 2, 2.2); S(G.cyl, '#c33', -7.6, y + 2, 0, 1, 3, 1, 0, 0, Math.PI / 2); S(G.cyl, '#222', -8.6, y + 3.4, 0, .3, 1.2, .3); for (const k of [-1, 0, 1]) S(G.cyl, '#222', -7.2 + k * 1.4, y + .6, 1.2, .6, .25, .6, Math.PI / 2); }
    if (t.id === 'zoo') { const g = '#f5b942', b = '#9a5b22'; S(G.sph, g, -1, y + 2.4, 0, 2.1, 1.2, 1.1); for (const [a, c] of [[-2.3, .6], [-2.3, -.6], [.4, .6], [.4, -.6]]) S(G.cyl6, g, a, y + .9, c, .25, 1.9, .25); S(G.cyl6, g, 1.5, y + 4.6, 0, .45, 4.8, .45, 0, 0, -.25); S(G.sph, g, 2.6, y + 7.1, 0, 1.05, .65, .6); for (const k of [-1, 1]) { S(G.cyl6, b, 2.1, y + 7.9, k * .25, .09, .8, .09); S(G.sph, '#222', 2.9, y + 7.3, k * .5, .13, .15, .1); } for (let k = 0; k < 9; k++) S(G.sph, b, -2.3 + k * .37, y + 2.5 + Math.sin(k * 2) * .6, .95 - (k % 2) * .06, .3, .26, .2); for (let k = 0; k < 4; k++) S(G.sph, b, 1.2 + k * .26, y + 3.3 + k, .36, .22, .26, .16); }
    if (t.id === 'sport') { S(G.ico2, '#fff', 0, y + 2.8, 0, 2.7, 2.7, 2.7); const ip = G.ico.attributes.position; const seen = new Set(); const base = new THREE.IcosahedronGeometry(1, 0).attributes.position; for (let i = 0; i < base.count; i++) { _v.fromBufferAttribute(base, i); const k = _v.toArray().map(a => a.toFixed(2)).join(); if (seen.has(k)) continue; seen.add(k); S(G.sph, '#222', _v.x * 2.2, y + 2.8 + _v.y * 2.2, _v.z * 2.2, .95, .95, .95); } for (const k of [-1, 1]) { s.box('#ccc', k * 10, y, 0, .5, 7, .5); C.l.box('#fff', k * 10, y + 7, .2, 3, 1.6, .4); } }
    if (t.id === 'rathaus') { s.box(sty[0], 0, y, 0, 4.6, 8, 4.6); s.box('#fff', 0, y + 8, 0, 5.2, .5, 5.2); C.r.add(G.cone, '#3f8f7a', 0, y + 11, 0, 3, 5.5, 3); S(G.sph, '#ffd23f', 0, y + 14, 0, .4, .4, .4); S(G.cyl, '#fff', 0, y + 5.6, 2.35, 1.5, .1, 1.5, Math.PI / 2); s.box('#222', 0, y + 5.55, 2.44, .15, 1.1, .06); S(G.box, '#222', .4, y + 5.6, 2.44, .9, .15, .06); for (const k of [-1, 1]) { s.box('#eee', k * 7, y, 5, .12, 5, .12); ['#222', '#d9222a', '#ffcc1f'].forEach((c, i) => s.box(c, k * 7 + .95, y + 4.6 - i * .4, 5, 1.8, .4, .06)); } }
    if (t.id === 'werk') { S(G.cyl6, '#8a97a5', 0, y + 2.9, 0, .55, 5, .5, 0, 0, .7); for (const [a, b] of [[-1.9, 5.1], [1.9, .8]]) { S(G.cyl, '#8a97a5', a, y + b, 0, 1.35, .7, 1.35, Math.PI / 2); S(G.box, sty[0], a * 1.45, y + b + (b > 3 ? .7 : -.7), 0, 1, 1.6, .9, 0, 0, .75); } for (let k = 0; k < 4; k++) S(G.cyl, '#2b2e33', -9.6, .3 + k * .55, 7.6, .62, .5, .62); }
    if (t.id === 'kiga') { [['#e8455a', -3.2], ['#ffd23f', -1.1], ['#3f8fe0', 1], ['#4caf50', 3.1]].forEach(([c, a], i) => s.add(rbox(1.9, 1.9, 1.9, .25), c, a, y + .95 + (i % 2) * .1, 0, 1, 1, 1, 0, i * .3)); ['#e8455a', '#ff8a3c', '#ffd23f', '#4caf50', '#3f8fe0'].forEach((c, i) => s.add(new THREE.TorusGeometry(5.4 - i * .5, .26, 8, 28, Math.PI), c, 0, y + 1.9, 0)); }
    if (t.id === 'hof') { C.r.add(G.prism, '#6b3a2c', 0, H + .6, 0, w + 1.4, 5, d + 1.6); s.add(G.prism, '#c0503a', 0, H + .6, 0, w + .1, 4.6, d); s.box('#fff', 0, H + 1, d / 2 - .1, 3, .2, .4); S(G.cyl, '#b8c2ca', 13.5, 4.5, 0, 2.2, 10, 2.2); S(G.sph, '#d8dfe4', 13.5, 9.5, 0, 2.2, 1.6, 2.2); for (let k = 0; k < 5; k++) { S(G.cyl, '#e6c25a', -14 - (k % 3) * 1.9, .8 + (k > 2 ? 1.5 : 0), 3 + (k > 2 ? .9 : 0) * (k - 3), .85, 1.6, .85, Math.PI / 2); } }
    if (t.id === 'see') { S(G.cyl6, '#fff', 0, y + 2.4, 0, .12, 4.8, .12); for (let k = 0; k < 8; k++) S(G.cone, k % 2 ? '#ffffff' : '#e8455a', 0, y + 5, 0, 3.2 - k * .02, 1.5 + k * .02, 3.2 - k * .02, 0, k * .785); S(new THREE.TorusGeometry(1.5, .5, 10, 24), '#ff8a3c', 5.6, y + 2, 0); for (let k = 0; k < 4; k++) S(G.box, '#fff', 5.6 + Math.cos(k * 1.571) * 1.5, y + 2 + Math.sin(k * 1.571) * 1.5, 0, k % 2 ? 1.1 : .5, k % 2 ? .5 : 1.1, 1.06); }
    if (t.id === 'burg') { for (const k of [-1, 1]) { S(G.cyl, '#bdb7a8', k * 10, 7, 0, 3.4, 15, 3.4); for (let j = 0; j < 8; j++) S(G.box, '#a9a396', k * 10 + Math.cos(j * .785) * 3.1, 15, Math.sin(j * .785) * 3.1, 1.1, 1.4, 1.1, 0, -j * .785); C.r.add(G.cone, '#a8413a', k * 10, 18, 0, 3.1, 5, 3.1); S(G.cyl6, '#444', k * 10, 21.5, 0, .06, 3, .06); s.box(k > 0 ? '#ffd23f' : '#3f8fe0', k * 10 + .8, 22, 0, 1.6, .9, .06); } for (let k = 0; k < 9; k++) s.box('#a9a396', -7 + k * 1.75, y, d / 2 - .4, 1, 1.3, .8); }
    if (t.id === 'dorf') { C.r.add(G.prism, '#a34a38', 0, H + .6, 0, w + 1.2, 5, d + 1.4); s.add(G.prism, '#f5ead2', 0, H + .6, 0, w, 4.6, d); const B = '#b5692a'; S(new THREE.TorusGeometry(1.5, .38, 10, 24), B, -1.2, y + 7.2, 0); S(new THREE.TorusGeometry(1.5, .38, 10, 24), B, 1.2, y + 7.2, 0); S(new THREE.TorusGeometry(2.3, .42, 10, 24, Math.PI), B, 0, y + 6.9, 0, 1, 1, 1, 0, 0, Math.PI); for (let k = 0; k < 9; k++) S(G.box, '#fff', Math.cos(k * .7) * 2.2, y + 6.4 + Math.sin(k * 1.7) * 1.6, .4, .14, .14, .14); for (let k = 0; k < 7; k++) s.box('#7a4b2a', -10.5 + k * 3.5, .5, d / 2 + .05, .25, H - .6, .14); }
    for (const k in C) C[k].setBase();
    // Parkbucht: Markierung und Schild
    const b = t.bay, mk = C.mk, along = t.h % 2 === 1, by = t.y; const bx = b.x, bz = b.z, a = along ? b.L : 2.7, c2 = along ? 2.7 : b.L;
    mk.quadXZ('#4f86c6', bx - a / 2 + .2, bz - c2 / 2 + .1, bx + a / 2 - .2, bz + c2 / 2 - .1, by + .012 + (by ? .02 : 0));
    for (const k of [-1, 1]) if (along) mk.quadXZ('#fff', bx + k * (a / 2 - .2) - .08, bz - 1.3, bx + k * (a / 2 - .2) + .08, bz + 1.3, by + .045); else mk.quadXZ('#fff', bx - 1.3, bz + k * (c2 / 2 - .2) - .08, bx + 1.3, bz + k * (c2 / 2 - .2) + .08, by + .045);
    signAt(bx + t.fx * 8 + t.rx * 2.2, by, bz + t.fz * 8 + t.rz * 2.2, -t.h * Math.PI / 2, ['park']);
    if (!t.land) for (const k of [-10, 10]) trees.push([x + Math.cos(ry) * k + Math.sin(ry) * 8.2, z - Math.sin(ry) * k + Math.cos(ry) * 8.2, .62, 0]);
  }
  // Schild an Mast. a ist die Fahrtrichtung, für die es gilt. Erst sammeln, dann ordnen, dann bauen
  function signAt(x, y, z, a, keys, o = {}, road = null) { World.signs.push({ x, y, z, a, keys, o, road }); }
  const isChev = s => s.keys[0].startsWith('chev'), RANK = { deer: 2, cows: 2, kids: 2, bikes: 2, steep: 2, bends: 1, curveL: 1, curveR: 1 }, FEST = /^(yield|stop|noentry|autobahn|chev|rbake|bake|main|play)/;
  function placeSigns() {
    const ok = [], near = (s, x, z) => ok.some(q => { const dx = q.x - x, dz = q.z - z; if (Math.abs(q.y - s.y) > 3 || dx * dx + dz * dz > 81) return false; const t = dx * Math.sin(s.a) + dz * Math.cos(s.a), l = dx * Math.cos(s.a) - dz * Math.sin(s.a); return Math.cos(q.a - s.a) > .7 && Math.abs(l) < 2.2 && Math.abs(t) < 8.8; }), hang = (x, y, z) => !inCity(x, z) && y - groundAt(x, z) > 2.4;
    const prio = s => isChev(s) ? 9 : !s.road || FEST.test(s.keys[0]) ? -1 : RANK[s.keys[0]] || 0;
    for (const s of World.signs.map((s, i) => [prio(s), i, s]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(q => q[2])) {
      if (isChev(s) && !s.o.fest) { if (ok.some(q => !isChev(q) && Math.hypot(q.x - s.x, q.z - s.z) < 3.2)) continue; }
      else if (s.road && !FEST.test(s.keys[0]) && (near(s, s.x, s.z) || hang(s.x, s.y, s.z))) { // Warnungen früher, Aufhebungen später
        const { d, t, la } = s.road, dir = /end/.test(s.keys[0]) ? 1 : -1; for (const u of [1, 2, 3, 4, 5, 6, 7, 8].flatMap(k => [k * dir, -k * dir])) { const n = t + u * 5; if (n < 12 || n > d.len - 25) continue; const p = pose(d, n, la, {}); if (near(s, p.x, p.z) || hang(p.x, p.y, p.z)) continue; Object.assign(s, { x: p.x, z: p.z, y: p.y, a: pose(d, n, 0, {}).h }); break; } }
      ok.push(s); buildSign(s);
    }
    World.signs = ok;
    // Freie Sicht: keine Bäume und Laternen vor Schildern
    const vor = (s, x, z) => { const dx = x - s.x, dz = z - s.z, t = dx * Math.sin(s.a) + dz * Math.cos(s.a); return [t, dx * Math.cos(s.a) - dz * Math.sin(s.a) + 3.5 * t / 22]; };
    const frei = trees.filter(b => !ok.some(s => { if (Math.abs(b[0] - s.x) > 22 || Math.abs(b[1] - s.z) > 22) return false; const [t, l] = vor(s, b[0], b[1]); return t > -1 && t < (inCity(s.x, s.z) ? 14 : 20) && Math.abs(l) < b[2] * 2.5 + .5; })); trees.length = 0; trees.push(...frei);
    for (const p of lamps) for (const s of ok) { if (Math.abs(p[0] - s.x) > 8 || Math.abs(p[1] - s.z) > 8) continue; const [t, l] = vor(s, p[0], p[1]); if (t > -.6 && t < 7 && Math.abs(l) < 1.3) { p[0] -= Math.sin(s.a) * (t + 2.5); p[1] -= Math.cos(s.a) * (t + 2.5); break; } }
  }
  function buildSign({ x, y: y0, z, a, keys, o }) { const C = chunk(x, z), ry = a, big = o.size || 1.15, wide = k => k in panels; const hs = keys.map(k => wide(k) ? (o.pw || 2.6) / 2 : big), dy = hs.map((h, i) => h * (wide(keys[i]) && keys[i].startsWith('weg') ? .56 : keys[i] === 'oneway' ? .78 : .96)); let top = (o.top || 2.55 + dy[0] / 2 + .3 * (keys.length - 1)); const W0 = keys.some(wide);
    for (const k of W0 ? [-1, 1] : [0]) { const px = k * (o.pw || 2.6) * .32, mx = x + Math.cos(ry) * px, mz = z - Math.sin(ry) * px, gr = inCity(mx, mz) ? y0 : groundAt(mx, mz), lo = Math.min(y0 - .25, y0 - gr < 3 ? gr - .3 : y0 - 1), hi = y0 + top + .25; C.s.add(G.cyl6, '#9aa3ab', mx, (lo + hi) / 2, mz, .05, hi - lo, .05); } let y = y0 + top + dy[0] / 2 - .3;
    keys.forEach((k, i) => { const w = wide(k) ? (o.pw || 2.6) : big, h = hs[i]; const yy = y - dy[i] / 2; for (const g of [C.s, C.t, C.b]) g.setBase(x, yy, z, ry); C.t.add(G.plane, '#fff', 0, 0, .07, w, h, 1, 0, 0, 0, { uv: atlasUV[k] }); C.b.add(G.plane, '#8b949b', 0, 0, .055, w, h, 1, 0, Math.PI, 0, { uv: atlasUV[k] }); for (const g of [C.s, C.t, C.b]) g.setBase(); y -= dy[i] + .04; }); }
  const signpost = (x, z, h, ...keys) => signAt(x, 0, z, Math.atan2(-DX[h], -DZ[h]), keys);

  // ---- Blöcke
  const hasE = k => !!edgeByKey[k]; const cells = [];
  for (let j = -1; j < NZ; j++) for (let i = -1; i < NX; i++) {
    const oi = i < 0 || i === NX - 1, oj = j < 0 || j === NZ - 1;
    let x0 = i < 0 ? X[0] - OUT : X[i], x1 = i === NX - 1 ? X[i] + OUT : X[i + 1], z0 = j < 0 ? Z[0] - OUT : Z[j], z1 = j === NZ - 1 ? Z[j] + OUT : Z[j + 1];
    const r = { n: !oi && j >= 0 && hasE(`h${i},${j}`) && `h${i},${j}`, s: !oi && j < NZ - 1 && hasE(`h${i},${j + 1}`) && `h${i},${j + 1}`, w: !oj && i >= 0 && hasE(`v${i},${j}`) && `v${i},${j}`, e: !oj && i < NX - 1 && hasE(`v${i + 1},${j}`) && `v${i + 1},${j}` };
    const rad = (a, b, h) => { const q = nodes[nid(a, b)].arms[h]; return q && q.edge.kind === 'land' ? q.edge.key : false; };
    if (oj && !oi) { const jj = j < 0 ? 0 : j, h = j < 0 ? 0 : 2; r.w = rad(i, jj, h); r.e = rad(i + 1, jj, h); if (i === 0 && !r.w) x0 -= HALF; if (i === NX - 2 && !r.e) x1 += HALF; }
    if (oi && !oj) { const ii = i < 0 ? 0 : i, h = i < 0 ? 3 : 1; r.n = rad(ii, j, h); r.s = rad(ii, j + 1, h); if (j === 0 && !r.n) z0 -= HALF; if (j === NZ - 2 && !r.s) z1 += HALF; }
    if (oi && oj) { if (i < 0) x1 = x0c; else x0 = x1c; if (j < 0) z1 = z0c; else z0 = z1c; cells.push({ i, j, x0, x1, z0, z1, r: {}, corner: true, out: true }); continue; }
    const base = { i, j, x0, x1, z0, z1, r, out: oi || oj };
    if (j === 3) { cells.push({ ...base, z1: RIV0, r: { ...r, s: false }, riv: 1 }); cells.push({ ...base, z0: RIV1, r: { ...r, n: false }, riv: 2 }); } else cells.push(base);
  }
  const slabs = [];
  for (const c of cells) {
    const { r } = c, L = c.x0 + (r.w ? HALF : 0), Rr = c.x1 - (r.e ? HALF : 0), T = c.z0 + (r.n ? HALF : 0), B = c.z1 - (r.s ? HALF : 0);
    const sh = new THREE.Shape(), P = []; // im Uhrzeigersinn in Welt-xz: NW -> NO -> SO -> SW
    const cr = (x, z, a, b, r1, r2) => { if (!(r1 && r2)) { P.push([x, z]); return; } const [ax, az] = a, [bx, bz] = b; const kr = nodes.find(n => n.round && n.city && Math.abs(x - (ax + bx) * HALF - n.x) < .2 && Math.abs(z - (az + bz) * HALF - n.z) < .2); if (kr) { c.kr = true; const p0 = Math.asin(HALF / RND.out); for (let k = 0; k <= 10; k++) { const q = lerp(p0, Math.PI / 2 - p0, k / 10), A = Math.cos(q) * RND.out, B = Math.sin(q) * RND.out; P.push([kr.x + ax * A + bx * B, kr.z + az * A + bz * B]); } return; } for (let k = 0; k <= 8; k++) { const t = k / 8 * Math.PI / 2; const cx = x + (ax + bx) * RAD, cz = z + (az + bz) * RAD; P.push([cx - bx * RAD * Math.cos(t) - ax * RAD * Math.sin(t), cz - bz * RAD * Math.cos(t) - az * RAD * Math.sin(t)]); } };
    const notch = (key, side) => { const t = targets.find(t => t.edge.key === key); if (!t) return; const wantSide = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }[side]; if (t.rx !== -wantSide[0] || t.rz !== -wantSide[1]) return; c.target = t; c.tside = side; const h = t.bay.L / 2, D = 2.9, sl = 2.6; const along = (side === 'n' || side === 's'); const m = along ? t.d.a.x + t.fx * t.at : t.d.a.z + t.fz * t.at; const o = { n: [T, 1, 1], s: [B, -1, -1], e: [Rr, -1, 1], w: [L, 1, -1] }[side]; const q = [[-h - sl, 0], [-h, D], [h, D], [h + sl, 0]]; for (const [u, v] of q) { const uu = m + u * o[2], vv = o[0] + v * o[1]; P.push(along ? [uu, vv] : [vv, uu]); } };
    // Ecken: a = Richtung der einlaufenden Kante ins Innere, b = ausgehend
    cr(L, T, [0, 1], [1, 0], r.w, r.n); notch(r.n, 'n'); cr(Rr, T, [-1, 0], [0, 1], r.n, r.e); notch(r.e, 'e'); cr(Rr, B, [0, -1], [-1, 0], r.e, r.s); notch(r.s, 's'); cr(L, B, [1, 0], [0, -1], r.s, r.w); notch(r.w, 'w');
    P.forEach(([x, z], k) => k ? sh.lineTo(x, -z) : sh.moveTo(x, -z)); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: .15, bevelEnabled: false, curveSegments: 6 }); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, c.corner ? M.grass : M.walk); m.receiveShadow = true; W.add(m); slabs.push(m);
    if (c.corner) { const px = c.i < 0 ? c.x1 - SW : c.x0, pz = c.j < 0 ? c.z1 - SW : c.z0; flat(M.walk, px, pz, px + SW, pz + SW, .17); }
    else { const ins = SW + (c.kr ? 3.8 : 0), gx0 = L + (r.w ? ins : 0), gx1 = Rr - (r.e ? ins : 0), gz0 = T + (r.n ? ins : 0), gz1 = B - (r.s ? ins : 0); c.g = [gx0, gz0, gx1, gz1]; if (c.target) { const pl = 3 + 13; const a = c.tside; const e = [gx0, gz0, gx1, gz1]; if (a === 'n') e[1] += pl; if (a === 's') e[3] -= pl; if (a === 'w') e[0] += pl; if (a === 'e') e[2] -= pl; flat(M.grass, ...e, .17); } else flat(M.grass, gx0, gz0, gx1, gz1, .17); }
  }
  // ---- Bebauung
  let shopN = 0; const isPark = c => c.j === 0 && (c.i === 4 || c.i === 5), isChurch = c => c.i === 3 && c.j === 1;
  for (const c of cells) {
    if (c.corner) { for (let k = 0; k < 14; k++) trees.push([lerp(c.x0, c.x1, R()), lerp(c.z0, c.z1, R()), .8 + R() * .6, R() < .5 ? 1 : 0]); continue; }
    const [gx0, gz0, gx1, gz1] = c.g, D = 11, modern = (c.i >= 4 && c.j >= 3);
    const sides = []; const push = (sd, key, a, b, at, ry) => sides.push({ sd, key, a, b, at, ry });
    if (c.r.n) push('n', c.r.n, gx0 + (c.r.w ? 2.5 : 1), gx1 - (c.r.e ? 2.5 : 1), gz0, Math.PI); if (c.r.s) push('s', c.r.s, gx0 + (c.r.w ? 2.5 : 1), gx1 - (c.r.e ? 2.5 : 1), gz1, 0);
    const vn = c.r.n ? D + 5 : 2, vs = c.r.s ? D + 5 : 2; if (c.r.w) push('w', c.r.w, gz0 + vn, gz1 - vs, gx0, -Math.PI / 2); if (c.r.e) push('e', c.r.e, gz0 + vn, gz1 - vs, gx1, Math.PI / 2);
    for (const s of sides) {
      const hor = s.sd === 'n' || s.sd === 's', inw = s.sd === 'n' || s.sd === 'w' ? 1 : -1; const put = (u, dep) => hor ? [u, s.at + inw * dep] : [s.at + inw * dep, u];
      if (c.out && edgeByKey[s.key].kind === 'land' && (s.sd === 'n' || s.sd === 's' ? s.b - s.a : s.b - s.a) < 9) continue; const isT = c.target && c.tside === s.sd; let segs = [[s.a, s.b]];
      if (isT) { const m = hor ? c.target.d.a.x + c.target.fx * c.target.at : c.target.d.a.z + c.target.fz * c.target.at; const [x, z] = put(m, 3 + 6.5); special(c.target, x, z, s.ry); segs = [[s.a, m - 13], [m + 13, s.b]]; }
      if (isPark(c) || (isChurch(c) && (s.sd === 'w' || s.sd === 's'))) continue;
      const e = edgeByKey[s.key];
      for (const [a, b] of segs) {
        let len = b - a; if (len < 7) continue; const n = Math.max(1, Math.round(len / (c.out ? 15 : 11.5))), w0 = len / n;
        for (let k = 0; k < n; k++) { const gap = c.out ? 4 : (R() < .3 ? 2.6 : .3), w = Math.min(w0 - gap, 15); if (w < 5.5) continue; if (c.out && R() < .25) { const [x, z] = put(a + (k + .5) * w0, 6); trees.push([x, z, 1.1, 0]); continue; }
          const dep = D - R() * 1.2, [x, z] = put(a + (k + .5) * w0, dep / 2 + .3 + (e.cls === 'side' || c.out ? 1.2 : 0)); const shop = e.cls === 'main' && !c.out && R() < .62 || R() < .12; house(x, z, s.ry, w, dep, c.out ? 1 : e.cls === 'main' ? 2 + Math.floor(R() * 2) : 1 + Math.floor(R() * 2), { modern: modern && R() < .6, shop: shop ? shopN++ % shopNames.length : null }); }
      }
    }
    // Gärten
    const free = (x, z, r) => !colliders.some(b => x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r);
    const nT = Math.round((gx1 - gx0) * (gz1 - gz0) / (isPark(c) ? 170 : c.out ? 130 : 150));
    for (let k = 0; k < nT; k++) { const x = lerp(gx0 + 2, gx1 - 2, R()), z = lerp(gz0 + 2, gz1 - 2, R()); if (isPark(c) && (Math.hypot(x - 150, z + 188) < 21 || Math.hypot(x - 233, z + 188) < 22)) continue; if (isChurch(c) && x < 62) continue; if (free(x, z, 3)) trees.push([x, z, .7 + R() * .5, R() < .25 ? 1 : 0]); else if (free(x, z, 1)) bushes.push([x, z, .5 + R() * .4]); }
  }
  // Park mit Teich, Riesenrad und Spielplatz
  { const C = chunk(150, -188), s = C.s; const pond = new THREE.Mesh(new THREE.CircleGeometry(1, 40), M.water); pond.rotation.x = -Math.PI / 2; pond.scale.set(15, 10, 1); pond.position.set(150, .2, -188); W.add(pond); for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283; s.add(G.ico, pick(['#c9c2b4', '#b0a999', '#ddd6c8']), 150 + Math.cos(a) * 15.3, .3, -188 + Math.sin(a) * 10.3, 1.1, .45, .9, 0, a); }
    for (let k = 0; k < 5; k++) { const a = k * 1.3, x = 150 + Math.cos(a) * 7, z = -188 + Math.sin(a) * 5; s.add(G.sph, k ? '#fff' : '#ffd21f', x, .45, z, .55, .32, .36, 0, a); s.add(G.sph, k ? '#2f7d5b' : '#ffd21f', x + Math.cos(a) * .5, .9, z - Math.sin(a) * .5, .2, .22, .2); }
    const wx = 233, wz = -188, S2 = chunk(wx, wz).s; for (const k of [-1, 1]) for (const q2 of [-1, 1]) S2.add(G.cyl6, '#e8e8f0', wx + q2 * 4, 8.6, wz + k * 1.9, .28, 18, .28, 0, 0, q2 * .46); S2.box('#d9d2c4', wx, .15, wz, 14, .3, 8); colliders.push({ x0: wx - 7, x1: wx + 7, z0: wz - 4, z1: wz + 4 });
    const wheel = new THREE.Group(), g = new GB(); const cols = ['#e8455a', '#ffb400', '#4caf50', '#3f8fe0', '#a05fd0', '#ff8a3c', '#26b5b0', '#f06fa8']; for (const zz of [-1.2, 1.2]) for (let k = 0; k < 32; k++) { const a = k / 32 * 6.283; g.add(G.box, '#fff', Math.cos(a) * 13, Math.sin(a) * 13, zz, .3, 2.6, .3, 0, 0, a); if (k % 2 === 0) g.add(G.box, cols[k / 2 % 8], Math.cos(a) * 6.5, Math.sin(a) * 6.5, zz, .16, 13, .16, 0, 0, a - Math.PI / 2); } g.add(G.cyl, '#e8455a', 0, 0, 0, 1.1, 3.4, 1.1, Math.PI / 2); wheel.add(g.mesh(M.solid)); wheel.position.set(wx, 16.8, wz); W.add(wheel);
    const cg = new GB(); cg.add(rbox(2.2, 1.2, 1.8, .3), '#fff', 0, -1.7, 0); cg.add(G.cone, '#fff', 0, .35, 0, 1.4, .8, 1.4); for (const k of [-1, 1]) cg.add(G.cyl6, '#ddd', k * .9, -.6, 0, .05, 1.8, .05); const cgeo = cg.geo(), cab = new THREE.InstancedMesh(cgeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }), 16); cab.castShadow = true; cab.frustumCulled = false; for (let k = 0; k < 16; k++) cab.setColorAt(k, new THREE.Color(cols[k % 8])); W.add(cab); World.anim.push(t => { wheel.rotation.z = t * .09; for (let k = 0; k < 16; k++) { const a = t * .09 + k / 16 * 6.283; _m.makeTranslation(wx + Math.cos(a) * 13, 16.8 + Math.sin(a) * 13, wz); cab.setMatrixAt(k, _m); } cab.instanceMatrix.needsUpdate = true; });
    const py = -207, px = 190, P = chunk(px, py).s; P.box('#f0d79a', px, .15, py, 18, .1, 12); P.box('#e8455a', px - 4, .2, py, .2, 3, .2); P.box('#3f8fe0', px - 4, 2, py, 2.4, .2, 2.4); for (const a of [-1, 1]) for (const b of [-1, 1]) P.box('#ffb400', px - 4 + a * 1.1, .2, py + b * 1.1, .18, 4, .18); P.add(G.cone, '#e8455a', px - 4, 4.9, py, 2, 1.6, 2); P.add(G.box, '#ffd23f', px - 1.1, 1.15, py, 4, .12, 1, 0, 0, -.5); for (const k of [-1, 1]) { P.add(G.cyl6, '#4caf50', px + 5, 1.7, py + k * 2.6, .1, 3.4, .1, k * .25); } P.add(G.cyl6, '#4caf50', px + 5, 3.3, py, .1, 5.6, .1, Math.PI / 2); for (const k of [-1, 1]) { P.box('#e8455a', px + 5, 1, py + k * 1.1, .4, .1, .8); for (const q3 of [-.35, .35]) P.box('#888', px + 5, 1, py + k * 1.1 + q3, .04, 2.3, .04); } }
  // Kirche
  { const x = 38, z = -106, C = chunk(x, z), s = C.s; collide(x, z, 14, 30, 0); s.box('#efe3cb', x, .15, z, 11, 10, 22, 0, { shade: .8 }); C.r.add(G.prism, '#a34a38', x, 10.1, z, 23, 6.5, 12.4, 0, Math.PI / 2); s.add(G.prism, '#efe3cb', x, 10.1, z, 21.8, 6.2, 11, 0, Math.PI / 2); s.box('#efe3cb', x, .15, z + 14, 7, 20, 7, 0, { shade: .8 }); s.box('#fff', x, 20, z + 14, 7.6, .5, 7.6); C.r.add(new THREE.ConeGeometry(1, 1, 8), '#3f8f7a', x, 28, z + 14, 4.6, 15.5, 4.6); s.add(G.sph, '#ffd23f', x, 36, z + 14, .5, .5, .5);
    for (let k = 0; k < 4; k++) for (const q2 of [-1, 1]) { C.l.box('#7fb0e0', x + q2 * 5.5, 3, z - 7.5 + k * 4.6, .15, 4, 1.4); C.l.add(G.cyl, '#7fb0e0', x + q2 * 5.5, 7, z - 7.5 + k * 4.6, .7, .15, .7, 0, 0, Math.PI / 2); } for (const [a, b, r] of [[0, 3.52, 0], [3.52, 0, 1], [-3.52, 0, 1]]) s.add(G.cyl, '#fff', x + a, 16.5, z + 14 + b, 1.6, .1, 1.6, r ? 0 : Math.PI / 2, 0, r ? Math.PI / 2 : 0); s.box('#222', x, 16.4, z + 17.6, .15, 1.2, .08); s.box('#222', x + .4, 16.45, z + 17.6, .9, .15, .08); s.box('#7a4a2e', x, .15, z + 17.5, 2.4, 4, .2);
    // Brunnen
    const fx = 24, fz = -84; s.add(G.cyl, '#cfc4b0', fx, .55, fz, 3, .8, 3); s.add(G.cyl, '#6cc6ea', fx, .97, fz, 2.6, .06, 2.6); s.add(G.cyl, '#cfc4b0', fx, 1.6, fz, .4, 2, .4); s.add(G.cyl, '#cfc4b0', fx, 2.6, fz, 1.2, .2, 1.2); s.add(G.sph, '#6cc6ea', fx, 2.9, fz, .5, .5, .5); }

  // ---- Markierungen, Schilder, Ampeln, Laternen
  const lamps = []; World.lights = [];
  const _al = {}, along = (d, t, la) => { pose(d, t, la, _al); return [_al.x, _al.z]; }, yOn = (d, t) => pose(d, t, 0, _al).y, sgn = (d, t, la, ...k) => signAt(...(([x, z]) => [x, yOn(d, t), z])(along(d, t, la)), pose(d, t, 0, _al).h, k, {}, { d, t, la });
  function mrect(d, t0, t1, l0, l1, col = '#ffffff', y = .02) { const [ax, az] = along(d, t0, l0), [bx, bz] = along(d, t1, l1); chunk((ax + bx) / 2, (az + bz) / 2).mk.quadXZ(col, Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz), y + yOn(d, (t0 + t1) / 2)); }
  for (const e of edges.filter(e => e.kind === 'city')) {
    const d = e.fw, bw = e.bw, s1 = d.endArm.sl, s0 = bw.endArm.sl, zb = e.zebra != null ? e.len * e.zebra : null; e.zAt = zb; const play = e.cls === 'play';
    if (play) playStreet(e); else if (e.ow == null) { for (let t = s0; t < e.len - s1; t += 6) { const near = t < s0 + 10 || t > e.len - s1 - 14, a = t, b = Math.min(t + (near ? 6 : 3), e.len - s1); if (zb && b > zb - 4 && a < zb + 4) continue; mrect(d, a, b, -.07, .07); } }
    else { const od = e.fw.ok ? e.fw : e.bw; for (const f of [.3, .68]) { const t = od.len * f; mrect(od, t - 1.6, t + .8, -.12, .12); for (let k = 0; k < 6; k++) mrect(od, t + .8 + k * .25, t + 1.05 + k * .25, -.7 + k * .115, .7 - k * .115); } }
    if (zb && !play) { for (let k = 0; k < 8; k++) mrect(d, zb - 2, zb + 2, -HALF + .15 + k * 1.05, -HALF + .7 + k * 1.05); for (const q2 of [d, bw]) { const t = q2 === d ? zb : e.len - zb; signpost(...along(q2, t - 2.7, HALF + .6), q2.h, 'zebra'); mrect(q2, t - 3.4, t - 3.1, .15, HALF - .15); } }
    for (const q2 of [d, bw]) {
      const a = q2.endArm, L = q2.len, n = q2.b;
      if (q2.ok) {
        const lat0 = e.ow != null ? -HALF + .15 : .1; if (play) { sgn(q2, q2.a.J + 4, HALF + .7, 'play'); sgn(q2, L - a.sl - 1, HALF + .7, 'playend'); mrect(q2, L - a.sl, L - a.sl + .35, .15, HALF - .15, '#c9b8a8'); continue; }
        if (a.ctrl === 'light' || a.ctrl === 'stop') mrect(q2, L - a.sl, L - a.sl + .45, lat0, HALF - .15);
        if (a.ctrl === 'yield' || a.ctrl === 'round') for (let k = 0; k < 5; k++) mrect(q2, L - a.sl, L - a.sl + .4, .2 + k * .82, .7 + k * .82);
        if (a.ctrl === 'yield' || a.ctrl === 'stop') signpost(...along(q2, L - a.sl + .6, HALF + .7), q2.h, a.ctrl);
        if (a.ctrl === 'round') signpost(...along(q2, L - a.sl + .6, HALF + .7), q2.h, 'yield', 'round');
        if (a.ctrl === 'main' && !a.noSign) signpost(...along(q2, L - a.sl - 5, HALF + .7), q2.h, 'main');
        if (a.ctrl === 'rvl') signpost(...along(q2, L - a.sl - 9, HALF + .7), q2.h, 'rvl');
        if (a.ctrl === 'light') { for (const t of [L - J - 3.4, L - J - .5]) for (let k = 0; k < 9; k++) mrect(q2, t, t + .14, -HALF + .2 + k * .95, -HALF + .75 + k * .95); World.lights.push({ n, h: q2.h, d: q2 }); }
        const other = q2.a.arms.filter(o => o && o.edge !== e && o.edge.cls !== 'play'); if (q2.a.type !== 'free') { const p = along(q2, q2.a.J + 7, HALF + .7), mixed = other.some(o => o.edge.cls !== e.cls); const ks = []; if (e.ow != null) ks.push('oneway'); if (mixed) ks.push(e.cls === 'main' ? 'v50' : 'zone30'); if (ks.length) signpost(...p, q2.h, ...ks.reverse()); if (mixed && e.cls === 'side') { const [cx, cz] = along(q2, J + 13, LANE); const C = chunk(cx, cz); World.roadNum = World.roadNum || []; World.roadNum.push([cx, cz, -q2.h * Math.PI / 2]); } }
      } else { signpost(...along(q2, J + .8, HALF + .7), q2.h, 'noentry'); signpost(...along(q2, J + .8, -HALF - .7), q2.h, 'noentry'); }
    }
    // Laternen und Straßenbäume
    let k = 0; for (let t = 24; t < e.len - 20; t += 13, k++) for (const sd of [1, -1]) { const lamp = (k + (sd > 0 ? 0 : 1)) % 2 === 0; const q2 = sd > 0 ? d : bw, tt = sd > 0 ? t : e.len - t; const T = q2.target; if (T && Math.abs(tt - T.at) < 12) continue; if (zb && Math.abs((sd > 0 ? t : e.len - tt) - zb) < 6) continue; const bridge = e.key[0] === 'v' && +e.key.split(',')[1] === 3; const [px, pz] = along(q2, tt, HALF + (lamp ? .7 : 1.15)); if (lamp) lamps.push([px, pz, q2.h]); else if (!bridge && e.cls === 'main' && tt > 30 && tt < e.len - 30) trees.push([px, pz, .5, 2]); }
  }
  // Spielstraße: gepflastert, mit Blumenkübeln
  function playStreet(e) { const d = e.fw, y = .008; for (let t = d.a.J; t < e.len - d.b.J; t += 2) for (let k = 0; k < 4; k++) mrect(d, t, Math.min(t + 2, e.len - d.b.J), -HALF + k * 2.1, -HALF + (k + 1) * 2.1, (Math.round(t / 2) + k) % 2 ? '#c98f78' : '#d6a48c', y);
    for (const [f, sd] of [[.3, 1], [.62, -1]]) { const [x, z] = along(d, e.len * f, sd * (HALF - .1)), C = chunk(x, z), yy = yOn(d, e.len * f); C.s.box('#8a5a3a', x, yy, z, 1.3, .6, 1.3); for (let k = 0; k < 6; k++) C.s.add(G.ico, pick(['#e8455a', '#ffd23f', '#f06fa8', '#5da63c', '#5da63c']), x + Math.cos(k) * .4, yy + .75, z + Math.sin(k) * .4, .32, .3, .32); }
    const [bx, bz] = along(d, e.len * .45, -2.9); chunk(bx, bz).s.add(G.sph, '#e8455a', bx, yOn(d, e.len * .45) + .22, bz, .22, .22, .22); }
  await lade(.3, 'Schienen werden verlegt'); buildRail({ W, M, chunk, sgn, mrect });
  await lade(.36, 'Felder und Hügel wachsen'); buildLand({ W, M, R, pick, chunk, trees, bushes, flat, house, special, signAt, sgn, along, mrect, mrectY: yOn, playStreet, FAR, collide });
  { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const c = cv.getContext('2d'); c.scale(1, 2); c.fillStyle = '#fff'; c.lineWidth = 7; c.strokeStyle = '#fff'; c.beginPath(); c.arc(64, 64, 52, 0, 7); c.stroke(); txt(c, '30', 64, 68, 60, '#fff'); const tx = new THREE.CanvasTexture(cv); tx.anisotropy = 8; const mt = new THREE.MeshStandardMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }); const g = new THREE.PlaneGeometry(2.4, 4.4); g.rotateX(-Math.PI / 2); const im = new THREE.InstancedMesh(g, mt, World.roadNum.length); World.roadNum.forEach(([x, z, h], i) => { _m.compose(V3(x, .03, z), _q.setFromEuler(_e.set(0, h, 0)), V3(1, 1, 1)); im.setMatrixAt(i, _m); }); im.receiveShadow = true; im.frustumCulled = false; W.add(im); }
  // Ampeln
  { const n = World.lights.length, lampM = new THREE.InstancedMesh(G.sph, new THREE.MeshBasicMaterial({ toneMapped: false }), n * 6); lampM.frustumCulled = false; World.lampM = lampM;
    World.lights.forEach((L, i) => { const d = L.d, [x, z] = along(d, d.len - d.endArm.sl + 1.2, HALF + .65), ry = Math.atan2(-DX[d.he], -DZ[d.he]), C = chunk(x, z).s; C.setBase(x, .1, z, ry); C.add(G.cyl6, '#4a5560', 0, 2.9, 0, .09, 5.8, .09); C.add(G.cyl6, '#4a5560', -1.35, 5.7, 0, .07, 2.8, .07, 0, 0, Math.PI / 2);
      [[0, 2.75], [-2.6, 5.35]].forEach(([hx, hy], k) => { C.add(rbox(.5, 1.36, .3, .1), '#20262e', hx, hy, .16); for (let j = 0; j < 3; j++) { C.add(G.cyl, '#20262e', hx, hy + .42 - j * .42 + .14, .4, .19, .02, .19, .1); const p = V3(hx, hy + .42 - j * .42, .32).applyMatrix4(C.base); _m.compose(p, _q.identity(), V3(.155, .155, .155)); lampM.setMatrixAt(i * 6 + k * 3 + j, _m); lampM.setColorAt(i * 6 + k * 3 + j, _c.set('#222')); } }); C.setBase(); L.st = ''; });
    W.add(lampM); }
  World.updateLights = T => { let ch = false; World.lights.forEach((L, i) => { const s = lightState(L.n, L.h, T); if (s === L.st) return; L.st = s; ch = true; const on = [s === 'r' || s === 'ry', s === 'y' || s === 'ry', s === 'g'], C1 = ['#ff2a1f', '#ffb400', '#22e65a'], C0 = ['#3a1210', '#3a2c0c', '#0f3318']; for (let k = 0; k < 2; k++) for (let j = 0; j < 3; j++) World.lampM.setColorAt(i * 6 + k * 3 + j, _c.set(on[j] ? C1[j] : C0[j])); }); if (ch) World.lampM.instanceColor.needsUpdate = true; };
  await lade(.6, 'Schilder werden aufgestellt'); placeSigns();
  for (const L of [lamps, trees, bushes]) { const K = L.filter(t => !onRail(t[0], t[1], L === lamps ? 6 : 4.8)); L.length = 0; L.push(...K); }
  // Laternen
  { const lb = new GB(), halo = document.createElement('canvas'); halo.width = halo.height = 128; const hc = halo.getContext('2d'), gr = hc.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,214,140,.75)'); gr.addColorStop(.5, 'rgba(255,200,120,.25)'); gr.addColorStop(1, 'rgba(255,190,110,0)'); hc.fillStyle = gr; hc.fillRect(0, 0, 128, 128);
    const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(15, 15).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(halo), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }), lamps.length); pool.frustumCulled = false;
    const lampG = new THREE.SphereGeometry(1, 8, 6); lamps.forEach(([x, z, h], i) => { const C = chunk(x, z).s, ry = -h * Math.PI / 2; C.setBase(x, .1, z, ry); C.add(G.cyl6, '#3d5a57', 0, 2.5, 0, .07, 5, .07); C.add(G.cyl6, '#3d5a57', 0, .3, 0, .15, .6, .15); C.add(G.cyl6, '#3d5a57', -.5, 5, 0, .05, 1.1, .05, 0, 0, Math.PI / 2); C.add(G.cone, '#3d5a57', -1, 5.05, 0, .42, .3, .42); C.setBase(); lb.setBase(x, .1, z, ry); lb.add(lampG, '#fff', -1, 4.85, 0, .26, .2, .26); lb.setBase(); const [a, b] = [x - Math.cos(ry) * 1.6, z + Math.sin(ry) * 1.6]; _m.makeTranslation(a, .2, b); pool.setMatrixAt(i, _m); });
    W.add(lb.mesh(M.lamp, false, false)); pool.visible = false; W.add(pool); World.pool = pool; }
  // Bäume
  { const crown = [new GB(), new GB(), new GB()]; const blob = (g, a) => a.forEach(([x, y, z, r, c], i) => g.add(i ? G.ico : G.ico2, c, x, y, z, r, r * .92, r, 0, x * 3, 0));
    blob(crown[0], [[0, 4, 0, 1.9, '#5da63c'], [1.1, 3.4, .5, 1.35, '#4f9635'], [-1.1, 3.5, -.3, 1.4, '#559c38'], [.2, 3.3, -1.1, 1.3, '#4a8f33'], [-.2, 5.2, .2, 1.3, '#74bb4c'], [.3, 3.2, 1.1, 1.25, '#549b37']]);
    [[2, 1.9, 2.6, '#2f7a4a'], [1.6, 3.5, 2.4, '#378754'], [1.15, 5, 2.2, '#41945e']].forEach(([r, y, h, c]) => crown[1].add(G.cone, c, 0, y + .4, 0, r, h, r));
    blob(crown[2], [[0, 4.8, 0, 1.9, '#6bb545'], [.5, 6, .2, 1.4, '#7fc658'], [-.5, 4, -.2, 1.6, '#5da63c']]);
    const tm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: false }); const tint = [['#ffffff', '#f4ffd8', '#ffe9c0', '#ffd0dc', '#e4ffd6'], ['#ffffff', '#e6ffe8'], ['#ffffff', '#f4ffd8']];
    // Hügel am Horizont
    const hg = new GB(); for (let k = 0; k < 34; k++) { const a = k / 34 * 6.283 + R() * .1, r = 1010 + R() * 130, hx = 50 + Math.cos(a) * r, hz = 30 + Math.sin(a) * r; if (Math.abs(hz - 66) < 130) continue; const rr2 = 100 + R() * 90, hh = 26 + R() * 46; hg.add(G.sph, pick(['#8fce66', '#7fc05c', '#9ad673', '#86c566']), hx, -6, hz, rr2, hh, rr2 * .8); for (let j = 0; j < 9; j++) { const b = R() * 6.283, f = R() * .7; const tx = hx + Math.cos(b) * f * rr2, tz = hz + Math.sin(b) * f * rr2 * .8; trees.push([tx, tz, 1.6 + R(), R() < .6 ? 1 : 0, -7 + hh * Math.sqrt(1 - f * f)]); } } W.add(hg.mesh(M.solid, false, false));
    const trG = new THREE.CylinderGeometry(.18, .28, 3, 7, 1, true).translate(0, 1.5, 0), trM = new THREE.MeshStandardMaterial({ color: 0x8a5f3f, roughness: 1 });
    const spots = new Map(); for (const t of trees) { const k = t[3] + ',' + Math.floor(t[0] / 230) + ',' + Math.floor(t[1] / 230); (spots.get(k) || spots.set(k, []).get(k)).push(t); }
    for (const L of spots.values()) { const ty = L[0][3]; if (!L.length) continue; const im = new THREE.InstancedMesh(crown[ty].g || (crown[ty].g = crown[ty].geo()), tm, L.length); im.castShadow = true; im.receiveShadow = true; L.forEach((t, i) => { _m.compose(V3(t[0], (t[4] ?? .12), t[1]), _q.setFromEuler(_e.set(0, i * 2.3, 0)), V3(t[2], t[2] * (.92 + (i % 5) * .05), t[2])); im.setMatrixAt(i, _m); im.setColorAt(i, _c.set(tint[ty][Math.floor(R() * tint[ty].length)])); }); im.computeBoundingSphere(); W.add(im); const tk = new THREE.InstancedMesh(trG, trM, L.length); tk.castShadow = true; L.forEach((t, i) => { _m.compose(V3(t[0], (t[4] ?? .12), t[1]), _q.identity(), V3(t[2], t[2], t[2])); tk.setMatrixAt(i, _m); }); tk.computeBoundingSphere(); W.add(tk); }
    const bM = new THREE.MeshStandardMaterial({ roughness: 1 }), bs = new Map(); for (const b of bushes) { const k = Math.floor(b[0] / 120) + ',' + Math.floor(b[1] / 120); (bs.get(k) || bs.set(k, []).get(k)).push(b); }
    for (const L of bs.values()) { const bm = new THREE.InstancedMesh(G.ico2, bM, L.length); L.forEach((b, i) => { _m.compose(V3(b[0], (b[3] ?? .15) + b[2] * .5, b[1]), _q.identity(), V3(b[2], b[2] * .85, b[2])); bm.setMatrixAt(i, _m); bm.setColorAt(i, _c.set(pick(['#5da63c', '#4a8f33', '#7cbf4d', '#c96a8a']))); }); bm.castShadow = true; bm.computeBoundingSphere(); W.add(bm); } }
  // Boot
  { const b = new GB(); b.add(rbox(9, 1.4, 3, .5), '#e8455a', 0, .5, 0); b.add(rbox(8.4, .3, 2.7, .1), '#fff', 0, 1.3, 0); b.add(rbox(4, 1.7, 2, .2), '#fff', -.6, 2.1, 0); b.box('#6fa3bf', -.6, 2, 0, 3.4, .7, 2.1); b.add(G.cyl, '#ffb400', -1.4, 3.5, 0, .4, 1.3, .4); const m = b.mesh(M.solid); W.add(m); World.anim.push(t => { const p = (t * 5) % 900 - 450; m.position.set(p, -2.25 + Math.sin(t * 1.3) * .08, 66); m.rotation.z = Math.sin(t) * .015; }); }
  // Alles zusammenbauen
  for (const C of chunks.values()) { const put = (g, m, a, b) => { if (!g.empty) { const o = g.mesh(m, a, b); W.add(o); return o; } }; put(C.s, M.solid, true, true); put(C.r, M.roof, true, true); put(C.g, M.glass, false, true); put(C.l, M.lit, false, true); put(C.t, M.sign, false, true); put(C.mk, M.mark, false, true); if (!C.b.empty) { M.back = M.back || new THREE.MeshStandardMaterial({ map: atlas, alphaTest: .4, color: 0x888f96, onBeforeCompile(s) { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = diffuse;'); } }); put(C.b, M.back, true, false); } }
  // Weltgrenze
  const bx = RING.x0 - 115, ex = RING.x1 + 115, bz = RING.z0 - 115, ez = RING.z1 + 115; colliders.push({ x0: bx - 50, x1: bx, z0: bz - 50, z1: ez + 50 }, { x0: ex, x1: ex + 50, z0: bz - 50, z1: ez + 50 }, { x0: bx, x1: ex, z0: bz - 50, z1: bz }, { x0: bx, x1: ex, z0: ez, z1: ez + 50 });
  buildSky(scene);
}
// ---------------------------------------------------------------- Himmel und Tageszeit
const TIMES = {
  tag: { top: '#3f9be8', mid: '#a9dcf7', low: '#e9f6fb', sun: '#fff3d6', si: 3.1, dir: [.55, .85, .5], hemi: ['#cfeaff', '#b7c79a', 1.35], fog: '#cfe9f5', f: [180, 900], night: 0, cloud: '#ffffff', exp: 1 },
  abend: { top: '#5a6fc0', mid: '#f7b48a', low: '#ffe0a6', sun: '#ffb067', si: 2.7, dir: [-.8, .38, .35], hemi: ['#ffd9c8', '#9a8a80', 1.15], fog: '#f4c9a8', f: [150, 800], night: .55, cloud: '#ffd4c0', exp: 1 },
  nacht: { top: '#0d1638', mid: '#27376b', low: '#46568c', sun: '#a9bfff', si: .75, dir: [.4, .8, -.5], hemi: ['#7f95d8', '#3a4060', .95], fog: '#27345f', f: [110, 620], night: 1, cloud: '#4a5a90', exp: 1.1 },
};
function buildSky(scene) {
  const u = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: { value: V3() }, sc: { value: new THREE.Color() }, night: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(950, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 top,mid,low,sun,sc; uniform float night; float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);} void main(){ vec3 n=normalize(d); float y=n.y; vec3 c=mix(low,mid,smoothstep(-.02,.2,y)); c=mix(c,top,smoothstep(.12,.75,y)); float s=dot(n,normalize(sun)); c+=sc*(smoothstep(.9975,.9985,s)*.9+pow(max(s,0.),60.)*.25); if(night>.9&&y>.05){ vec3 g=floor(n*170.); float r=h(g); c+=vec3(step(.9965,r))*(.5+.5*h(g+1.)); } gl_FragColor=vec4(c,1.); #include <colorspace_fragment>\n }`.replace(' #include', '\n#include') }));
  dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome); World.dome = dome; World.skyU = u;
  const g = new GB(); const R = rng(5); const puff = []; for (let k = 0; k < 26; k++) { const a = R() * 6.283, r = 300 + R() * 420, y = 110 + R() * 90; for (let j = 0; j < 7; j++) puff.push([Math.cos(a) * r + (R() - .5) * 60, y + (R() - .3) * 10, Math.sin(a) * r + (R() - .5) * 40, 11 + R() * 14]); }
  World.cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, opacity: .9 }); const cm = new THREE.InstancedMesh(G.ico2, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: .45, fog: false }), puff.length); puff.forEach((p, i) => { _m.compose(V3(p[0], p[1], p[2]), _q.identity(), V3(p[3] * 1.3, p[3] * .7, p[3])); cm.setMatrixAt(i, _m); }); cm.frustumCulled = false; scene.add(cm); World.clouds = cm; World.anim.push(t => { cm.rotation.y = t * .0012; });
  World.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); World.sun = new THREE.DirectionalLight(0xffffff, 3); const s = World.sun.shadow; World.sun.castShadow = true; s.mapSize.set(2048, 2048); const c = s.camera; c.left = c.bottom = -75; c.right = c.top = 75; c.near = 10; c.far = 320; s.bias = -.0004; s.normalBias = .05; scene.add(World.hemi, World.sun, World.sun.target); scene.fog = new THREE.Fog(0xffffff, 100, 800);
}
function setTime(scene, k) {
  const t = TIMES[k], u = World.skyU; World.time = k; World.t = t; u.top.value.set(t.top); u.mid.value.set(t.mid); u.low.value.set(t.low); u.sc.value.set(t.sun); u.sun.value.set(...t.dir); u.night.value = t.night;
  World.hemi.color.set(t.hemi[0]); World.hemi.groundColor.set(t.hemi[1]); World.hemi.intensity = t.hemi[2]; World.sun.color.set(t.sun); World.sun.intensity = t.si; scene.fog.color.set(t.fog); scene.fog.near = t.f[0]; scene.fog.far = t.f[1];
  const M = World.mats; M.lit.emissiveIntensity = t.night * 1.1; M.lamp.emissiveIntensity = .15 + t.night * 2.4; M.sign.emissiveIntensity = .1 + t.night * .32; World.pool.visible = t.night > 0; World.pool.material.opacity = t.night * .75; World.clouds.material.color.set(t.cloud); World.clouds.material.emissive.set(t.cloud); World.clouds.material.emissiveIntensity = t.night > .9 ? .2 : .45;
}
function sunFollow(x, z, y = 0) { const d = World.t.dir, k = 150 / Math.hypot(...d); const sx = Math.round(x / 4) * 4, sz = Math.round(z / 4) * 4; const sy = Math.round(y); World.sun.position.set(sx + d[0] * k, sy + d[1] * k, sz + d[2] * k); World.sun.target.position.set(sx, sy, sz); World.dome.position.set(x, 0, z); }
