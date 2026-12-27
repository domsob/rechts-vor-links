// ---------------------------------------------------------------- Umland: Hügel, Felder, Landstraßen, Autobahn
GB.prototype.quad = function (a, b, c, d, col, n) { // vier Ecken gegen den Uhrzeigersinn, von oben gesehen
  _c.set(col); const T = [a, b, c, a, c, d]; let nx = 0, ny = 1, nz = 0; if (n) [nx, ny, nz] = n; else { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; nx = u[1] * v[2] - u[2] * v[1]; ny = u[2] * v[0] - u[0] * v[2]; nz = u[0] * v[1] - u[1] * v[0]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; }
  for (const p of T) { this.p.push(p[0], p[1], p[2]); this.n.push(nx, ny, nz); this.c.push(_c.r, _c.g, _c.b); this.u.push(p[0], -p[2]); } return this;
};
const Ground = { lx: [], lz: [], h: null };
// Höhe des Geländes neben der Straße
function groundAt(x, z) {
  if (inCity(x, z)) return .15; const { lx, lz, h } = Ground, f = (L, v) => { let a = 0, b = L.length - 2; while (a < b) { const m = a + b + 1 >> 1; if (L[m] <= v) a = m; else b = m - 1; } return a; };
  const i = f(lx, x), j = f(lz, z), n = lx.length, u = clamp((x - lx[i]) / (lx[i + 1] - lx[i]), 0, 1), v = clamp((z - lz[j]) / (lz[j + 1] - lz[j]), 0, 1); return lerp(lerp(h[j * n + i], h[j * n + i + 1], u), lerp(h[j * n + n + i], h[j * n + n + i + 1], u), v);
}
function buildLand(ctx) {
  const { W, M, pick, chunk, trees, flat, house, special, signAt, sgn, along, mrect, playStreet, collide } = ctx, R = rng(1234), land = edges.filter(e => e.kind !== 'city'), P = {}, seen = [{ x: 470, z: 300, a: 40, b: 30, y: targetById.see.y - .7 }, { x: 874, z: 362, a: 33, b: 29, y: targetById.camp.y - .7 }], amSee = (x, z, m) => seen.some(q => Math.hypot((x - q.x) / (q.a + m), (z - q.z) / (q.b + m)) < 1);
  // ---- Stützpunkte: alles, was das Gelände formt
  const bins = new Map(), bk = (x, z) => Math.floor(x / 40) * 1000 + Math.floor(z / 40), put = s => { const k = bk(s.x, s.z); (bins.get(k) || bins.set(k, []).get(k)).push(s); };
  const isBr = (e, s) => { if (e.bridge) return s > 38 && s < e.len - 38; pose(e.fw, s, 0, P); return P.z > RIV0 - 3 && P.z < RIV1 + 3 && !inCity(P.x, P.z); };
  for (const e of land) for (let s = 0; s <= e.len; s += 3) { if (isBr(e, s) && e.bridge) continue; const c = (e.wl + e.wr) / 2; pose(e.fw, s, c, P); put({ x: P.x, z: P.z, y: P.y, w: (e.wr - e.wl) / 2, e }); }
  for (const n of nodes) if (!n.city && !n.link) put({ x: n.x, z: n.z, y: n.y, w: n.round ? 15 : 9 });
  for (const t of targets) if (t.land) for (const [u, v] of [[-14, 14], [0, 14], [14, 14], [-14, 24], [0, 24], [14, 24]]) put({ x: t.bay.x + t.fx * u + t.rx * (v - 6), z: t.bay.z + t.fz * u + t.rz * (v - 6), y: t.y, w: 9 });
  for (let x = RAIL.x0 - 8; x <= RAIL.x1 + 8; x += 8) if (!inCity(x, RAIL.z)) put({ x, z: RAIL.z, y: railY(x) - .2, w: 3 });
  const vy = nodeByKey.V1.y; for (let x = -350; x <= -160; x += 14) for (let z = -505; z <= -402; z += 14) put({ x, z, y: vy, w: 7 });
  { const y = targetById.baeck.y; for (let x = -500; x <= -322; x += 14) for (const z of [822, 836, 864, 878]) put({ x, z, y, w: 8 }); } // zweites Dorf
  { const y = targetById.flug.y; for (let x = 195; x <= 440; x += 14) for (const z of [-888, -876, -862]) put({ x, z, y, w: 9 }); } // Landebahn
  const nearRoad = (x, z, rad = 70) => { let d = 1e9; const bx = Math.floor(x / 40), bz = Math.floor(z / 40), r = Math.ceil(rad / 40); for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { const L = bins.get((bx + i) * 1000 + bz + j); if (L) for (const s of L) d = Math.min(d, Math.hypot(s.x - x, s.z - z) - s.w); } return d; };
  function shape(x, z) {
    const h0 = baseH(x, z); let lo = 1e9, sw = 0, sy = 0, best = 0; const bx = Math.floor(x / 40), bz = Math.floor(z / 40);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const L = bins.get((bx + i) * 1000 + bz + j); if (L) for (const s of L) { const d = Math.hypot(s.x - x, s.z - z) - s.w; if (d < 13) lo = Math.min(lo, s.y - .35); if (d < 62) { const w = 1 - smooth((d - 13) / 49), k = w * w / (1 + Math.max(0, d)); sw += k; sy += k * s.y; best = Math.max(best, w); } } }
    let h = sw ? lerp(h0, sy / sw - .35, best) : h0; h = Math.min(h, lo); for (const lake of seen) { const q = Math.hypot((x - lake.x) / lake.a, (z - lake.z) / lake.b); if (q < 1.5) h = lerp(lake.y - 2.2, h, smooth((q - .8) / .6)); } return h;
  }
  // ---- Gelände
  const lines = (a0, a1, i0, i1, forced) => { const L = []; for (let v = a0; v <= a1;) { L.push(v); v += v < i0 - 1 || v >= i1 ? 40 : 10; } for (const f of forced) { let b = 0; L.forEach((v, i) => { if (Math.abs(v - f) < Math.abs(L[b] - f)) b = i; }); L[b] = f; } return L.sort((a, b) => a - b); };
  const cx0 = X[0] - OUT, cx1 = X[NX - 1] + OUT, cz0 = Z[0] - OUT, cz1 = Z[NZ - 1] + OUT;
  const lx = Ground.lx = lines(-1420, 1500, -990, 1090, [cx0, cx1]), lz = Ground.lz = lines(-1360, 1380, -950, 950, [cz0, cz1, RIV0, RIV1]), nx = lx.length, nz = lz.length, H = Ground.h = new Float32Array(nx * nz), far = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = lx[i], z = lz[j]; H[j * nx + i] = Math.abs(z - RIV0) < .1 || Math.abs(z - RIV1) < .1 ? Math.min(.12, shape(x, z)) : shape(x, z); }
  const nrm = (i, j) => { const a = H[j * nx + Math.max(0, i - 1)], b = H[j * nx + Math.min(nx - 1, i + 1)], c = H[Math.max(0, j - 1) * nx + i], d = H[Math.min(nz - 1, j + 1) * nx + i], ux = lx[Math.min(nx - 1, i + 1)] - lx[Math.max(0, i - 1)], uz = lz[Math.min(nz - 1, j + 1)] - lz[Math.max(0, j - 1)]; const n = [-(b - a) / ux, 1, -(d - c) / uz], l = Math.hypot(...n); return n.map(v => v / l); };
  // Felder: jedes Feld hat eine Sorte
  const KIND = [['wiese', '#86c95a'], ['wiese', '#93d066'], ['wald', '#6fae4c'], ['raps', '#f4d62e'], ['weizen', '#e6c66a'], ['acker', '#a9805a'], ['mais', '#5f9e3c'], ['wiese', '#7fc254'], ['weizen', '#dcb95c'], ['wald', '#69a848'], ['raps', '#f0cf28'], ['klee', '#74bb5a']];
  const hash = (a, b) => { let h = Math.imul(a + 91, 374761393) ^ Math.imul(b + 57, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const MOHN = ['mohn', '#e0573f'], PHAC = ['phacelia', '#a58be0'], WALD = ['wald', '#6fae4c'];
  const parcel = (x, z) => { const b = Math.floor((z + 2000) / 60), a = Math.floor((x + 2000 + (b % 3) * 30) / 90), q = hash(a + 7, b + 3); // jede Himmelsrichtung sieht anders aus
    if (x < -690 && z < -90 && q < .72) return WALD; if (x > 780 && q < .34) return q < .17 ? MOHN : PHAC; if (z > 720 && q < .3) return ['raps', '#f7c51e']; return KIND[Math.floor(hash(a, b) * KIND.length)]; };
  const kindAt = (x, z) => { if (inCity(x, z, 26) || Math.abs(z - 66) < 34 || amSee(x, z, 24)) return KIND[0]; const d = nearRoad(x, z, 40); return d < 17 ? KIND[0] : parcel(x, z); };
  const TB = 6, mats = { g: M.grass2 = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, map: M.grass.map }), f: M.crop = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, map: (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 128); const q = rng(3); for (let k = 0; k < 8; k++) { c.fillStyle = 'rgba(70,60,20,.28)'; c.fillRect(0, k * 16, 128, 5); } for (let k = 0; k < 500; k++) { c.fillStyle = q() < .5 ? 'rgba(255,255,230,.35)' : 'rgba(60,60,20,.18)'; c.fillRect(q() * 128, q() * 128, 4, 2); } const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.12, .12); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })() }) };
  const geoB = new Map(); const bufOf = (i, j, k) => { const q = Math.floor(i / 32) + ',' + Math.floor(j / 32) + k; let b = geoB.get(q); if (!b) geoB.set(q, b = { p: [], n: [], c: [], u: [], k }); return b; };
  const cellK = []; for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const x = (lx[i] + lx[i + 1]) / 2, z = (lz[j] + lz[j + 1]) / 2; cellK.push(inCity(x, z) || (z > RIV0 && z < RIV1) ? null : kindAt(x, z)); }
  const CH = { mohn: .5, phacelia: .7, raps: .85, weizen: .75, mais: 1.5 };
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const K = cellK[j * (nx - 1) + i]; if (!K) continue; const up = CH[K[0]] || 0, crop = up || K[0] === 'acker', B = bufOf(i, j, crop ? 'f' : 'g'); _c.set(K[1]); const vr = .95 + hash(i, j) * .07;
    const V = (a, b, o = 0) => [lx[i + a], H[(j + b) * nx + i + a] + o, lz[j + b]]; const add = (B, a, b, o) => { B.p.push(...V(a, b, o)); B.n.push(...nrm(i + a, j + b)); B.c.push(_c.r * vr, _c.g * vr, _c.b * vr); B.u.push(lx[i + a], -lz[j + b]); };
    for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) add(B, a, b, up);
    if (up) for (const [di, dj, a, b, n] of [[0, 1, [0, 1], [1, 1], [0, 0, 1]], [0, -1, [1, 0], [0, 0], [0, 0, -1]], [1, 0, [1, 1], [1, 0], [1, 0, 0]], [-1, 0, [0, 0], [0, 1], [-1, 0, 0]]]) { const N = cellK[(j + dj) * (nx - 1) + i + di]; if (N && N[0] === K[0]) continue; for (const q of [[...a, 0], [...b, 0], [...b, up], [...a, 0], [...b, up], [...a, up]]) { B.p.push(...V(q[0], q[1], q[2])); B.n.push(...n); const s = q[2] ? .92 : .6; B.c.push(_c.r * s, _c.g * s, _c.b * s); B.u.push(lx[i + q[0]] + lz[j + q[1]], q[2] * 3); } }
  }
  for (const b of geoB.values()) { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', b.p, 3], ['normal', b.n, 3], ['color', b.c, 3], ['uv', b.u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); const m = new THREE.Mesh(g, mats[b.k]); m.receiveShadow = true; W.add(m); }
  // ---- Bäume, Hecken, Heuballen
  const clear = (x, z, r) => !inCity(x, z, 6) && Math.abs(z - 66) > 20 && nearRoad(x, z, 40) > r && !amSee(x, z, 9) && !(x > 185 && x < 455 && z < -850 && z > -905);
  for (let k = 0; k < 8200; k++) { const x = -1000 + R() * 2090, z = -950 + R() * 1900; if (inCity(x, z, 8)) continue; const K = parcel(x, z)[0], forest = K === 'wald'; if (!forest && !(K === 'wiese' && R() < .05)) continue; if (!clear(x, z, 9)) continue; trees.push([x, z, .85 + R() * .65, R() < .5 ? 1 : 0, groundAt(x, z) - .15]); }
  for (let k = 0; k < 4200; k++) { const x = -1000 + R() * 310, z = -900 + R() * 810; if (parcel(x, z)[0] === 'wald' && clear(x, z, 5.5)) trees.push([x, z, .9 + R() * .7, R() < .62 ? 1 : 0, groundAt(x, z) - .15]); } // dichter Wald im Westen
  for (const [key, a, b] of [['H1', 590, 860], ['H3', 985, 1300], ['H2', 1000, 1330]]) for (let s = a; s < b; s += 13) for (const sd of [-1, 1]) { const [x, z] = along(edgeByKey[key].fw, s, sd * (HALF + 3.6)); trees.push([x, z, 1.05, 2, groundAt(x, z) - .1]); } // Alleen
  for (const e of land) if (e.kind === 'land' && !e.village && !e.bridge) for (let s = 90; s < e.len - 40; s += 17) for (const sd of [-1, 1]) if (R() < .34) { const [x, z] = along(e.fw, s, sd * (HALF + 5.5 + R() * 3)); if (clear(x, z, 3.6)) trees.push([x, z, .7 + R() * .3, R() < .8 ? 2 : 0, groundAt(x, z) - .1]); }
  { const L = []; for (let k = 0; k < 4200 && L.length < 200; k++) { const x = -990 + R() * 2070, z = -940 + R() * 1880; if (parcel(x, z)[0] === 'acker' && clear(x, z, 19)) L.push([x, z]); } const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(.8, .8, 1.3, 16).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe3c05a, roughness: 1 }), L.length); L.forEach(([x, z], i) => { _m.compose(V3(x, groundAt(x, z) + .75, z), _q.setFromEuler(_e.set(0, R() * 6, 0)), V3(1, 1, 1)); im.setMatrixAt(i, _m); }); im.castShadow = true; im.frustumCulled = false; W.add(im); }
  // ---- Fahrbahnen, Böschungen, Brücken
  const asph = new Map(), aOf = (x, z) => { const k = Math.floor(x / 260) + ',' + Math.floor(z / 260); return asph.get(k) || asph.set(k, new GB()).get(k); };
  const strip = (g, d, s0, s1, l0, l1, col, y = 0, st = 4) => { const n = Math.max(1, Math.ceil((s1 - s0) / st)); let a, b; for (let k = 0; k <= n; k++) { const s = lerp(s0, s1, k / n), f = v => typeof v === 'function' ? v(s) : v; pose(d, s, f(l0), P); const p = [P.x, P.y + y, P.z]; pose(d, s, f(l1), P); const q = [P.x, P.y + y, P.z]; if (k) (typeof g === 'function' ? g(p[0], p[2]) : g).quad(a, b, q, p, col, [0, 1, 0]); a = p; b = q; } };
  const mk = (x, z) => chunk(x, z).mk;
  for (const e of land) {
    const d = e.fw, a0 = e.a.city ? HALF - .3 : e.a.J, b0 = e.len - (e.b.city ? HALF : e.b.J), oy = e.kind === 'ramp' ? .02 : 0;
    if (e.cls === 'play') { strip(aOf, d, a0, b0, -HALF, HALF, '#d6a48c', 0); for (let s = a0, k = 0; s < b0; s += 2, k++) for (let q = 0; q < 4; q++) strip(mk, d, s, Math.min(b0, s + 2), -HALF + q * 2.1, -HALF + (q + 1) * 2.1, (q + k) % 2 ? '#c98f78' : '#d6a48c', .01); }
    else strip(aOf, d, a0, b0, e.wl, e.wr, '#ffffff', oy);
    if (e.a.city) strip(aOf, d, HALF - .3, J, -J, J, '#ffffff', 0);
    // Beschleunigungs- und Verzögerungsstreifen laufen spitz aus
    if (e.kind === 'ramp') { const q = e.exit ? e.a : e.b, B = dedges.find(b => b.ok && b.kind === 'bahn' && (e.exit ? b.b === q : b.a === q)); if (e.exit) strip(aOf, B, B.len - 34, B.len, 3.4, s => lerp(3.4, 8, (s - B.len + 34) / 34), '#ffffff', .02); else strip(aOf, B, 0, 34, 3.4, s => lerp(8, 3.4, s / 34), '#ffffff', .02); }
    const par = e.kind !== 'ramp' ? null : e.exit ? [0, 84] : [e.len - 100, e.len]; if (par) strip(aOf, d, par[0], par[1], s => e.wl - (e.exit ? clamp((84 - s) / 20, 0, 1) : clamp((s - e.len + 100) / 20, 0, 1)) * 2.2, e.wl + .1, '#ffffff', .012);
    // Böschung
    const V = [[], []]; const n = Math.ceil((b0 - a0) / 4);
    for (let k = 0; k <= n; k++) { const s = lerp(a0, b0, k / n), skip = inCity(pose(d, s, 0, P).x, P.z) || isBr(e, s); [[e.wl, -1], [e.wr, 1]].forEach(([w, sg], q) => { if (skip) { V[q].push(null); return; } pose(d, s, w, P); const y = P.y + oy, A = [P.x, y - .01, P.z]; pose(d, s, w + sg * 1.2, P); const B = [P.x, y - .07, P.z]; let g = groundAt(P.x, P.z), o = 1.2 + clamp((y - g) * 1.5, .5, 11); pose(d, s, w + sg * o, P); g = groundAt(P.x, P.z); const C = [P.x, Math.min(y - .1, g - .12), P.z]; V[q].push([A, B, C]); }); }
    V.forEach((L, q) => { for (let k = 1; k < L.length; k++) { const a = L[k - 1], b = L[k]; if (!a || !b) continue; const g = chunk(b[0][0], b[0][2]).s; for (let m = 0; m < 2; m++) { const c = m ? '#82c257' : e.kind === 'city' ? '#cbbd9a' : '#a9bf77'; if (!q && par) { const s = lerp(a0, b0, k / n); if (s > par[0] - 1 && s < par[1] + 1) continue; } q ? g.quad(a[m], a[m + 1], b[m + 1], b[m], c, [0, 1, 0]) : g.quad(a[m + 1], a[m], b[m], b[m + 1], c, [0, 1, 0]); } } });
    // Brücken
    for (let s = 2; s < e.len; s += 4) if (isBr(e, s)) { pose(d, s, (e.wl + e.wr) / 2, P); const { x, y, z, h, sl } = P, C = chunk(x, z).s, w = e.wr - e.wl, rx = Math.atan(sl); C.add(G.box, '#b9b2a4', x, y - .55, z, w + 1.4, 1, 4.1, rx, h); for (const sd of [-1, 1]) { const X_ = x + Math.cos(h) * sd * (w / 2 + .5), Z_ = z - Math.sin(h) * sd * (w / 2 + .5); C.add(G.box, '#d9d2c4', X_, y + .1, Z_, .4, .35, 4.1, rx, h); C.add(G.box, '#5b7f9a', X_, y + 1.05, Z_, .12, .12, 4.1, rx, h); C.add(G.box, '#5b7f9a', X_, y + .62, Z_, .07, .07, 4.1, rx, h); C.add(G.box, '#5b7f9a', X_, y + .55, Z_, .1, 1, .1); } if (Math.floor(s / 4) % 3 === 0 && !e.bridge) C.box('#a89a84', x, -4, z, w * .7, y + 3, 1.2, h); }
    if (e.bridge) for (const s of [e.len / 2 - 17, e.len / 2, e.len / 2 + 17]) for (const l of [-2.6, 2.6]) { pose(d, s, l, P); chunk(P.x, P.z).s.add(G.cyl, '#b9b2a4', P.x, P.y / 2 + e.bridge.y / 2 - .7, P.z, .55, P.y - e.bridge.y + .4, .55); }
    if (e.kind === 'land' && e.pts.some(p => p[1] > RIV0 && p[1] < RIV1) || e.bridge) for (let s = 0; s < e.len; s += 3) if (isBr(e, s)) for (const l of [-HALF - .55, HALF + .55]) { pose(d, s, l, P); if (!e.bridge) colliders.push({ x0: P.x - .3, x1: P.x + .3, z0: P.z - 1.6, z1: P.z + 1.6 }); }
  }
  // Knoten auf dem Land
  for (const n of nodes) if (!n.link && (!n.city || n.round)) {
    const g = aOf(n.x, n.z), y = n.y + (n.city ? .004 : 0), A = n.arms.map(a => !!a), q = (x0, z0, x1, z1) => g.quad([n.x + x0, y, n.z + z1], [n.x + x1, y, n.z + z1], [n.x + x1, y, n.z + z0], [n.x + x0, y, n.z + z0], '#ffffff', [0, 1, 0]);
    const C = chunk(n.x, n.z), arc = (r0, r1, a0, a1, col, yy, G_ = C.mk) => { const m = Math.max(1, Math.ceil((a1 - a0) / .12)); for (let k = 0; k < m; k++) { const u = lerp(a0, a1, k / m), v = lerp(a0, a1, (k + 1) / m), p = (r, t) => [n.x + Math.cos(t) * r, yy, n.z + Math.sin(t) * r]; G_.quad(p(r0, u), p(r0, v), p(r1, v), p(r1, u), col, [0, 1, 0]); } };
    if (n.round) {
      if (!n.city) { arc(RND.in - .5, RND.out, 0, 6.2832, '#ffffff', y, g); if (A[0]) q(-HALF, -JR, HALF, -RND.out + 1.2); if (A[2]) q(-HALF, RND.out - 1.2, HALF, JR); if (A[1]) q(RND.out - 1.2, -HALF, JR, HALF); if (A[3]) q(-JR, -HALF, -RND.out + 1.2, HALF); arc(RND.out, RND.out + 1.4, 0, 6.2832, '#a9bf77', y - .03, C.s); }
      arc(RND.in + .1, RND.in + .32, 0, 6.2832, '#fff', y + .02); for (let k = 0; k < 26; k++) { const t = k / 26 * 6.2832; const near = [0, 1.5708, 3.1416, 4.7124].some((c, i) => A[[1, 2, 3, 0][i]] && Math.abs(angDiff(t, c)) < .38); arc(RND.out - .35, RND.out - .15, t, t + .2, '#fff', y + .02); }
      C.s.add(G.cyl, '#d9d2c4', n.x, y + .1, n.z, RND.in, .24, RND.in); C.s.add(G.sph, '#7cc251', n.x, y + .1, n.z, RND.in - .4, 1.5, RND.in - .4); collide(n.x, n.z, 7.4, 7.4, 0);
      if (n.city) { C.s.add(G.cyl, '#cfc4b0', n.x, y + 1.7, n.z, 2, .7, 2); C.s.add(G.cyl, '#6cc6ea', n.x, y + 2.07, n.z, 1.7, .06, 1.7); C.s.add(G.cyl, '#cfc4b0', n.x, y + 2.8, n.z, .3, 2, .3); C.s.add(G.sph, '#6cc6ea', n.x, y + 3.9, n.z, .6, .5, .6); } else trees.push([n.x, n.z, 1, 0, y + 1.1]);
      for (let k = 0; k < 16; k++) { const t = k / 16 * 6.283; C.s.add(G.ico, ['#e8455a', '#ffd23f', '#f06fa8', '#ffffff'][k % 4], n.x + Math.cos(t) * 4.2, y + 1, n.z + Math.sin(t) * 4.2, .34, .3, .34); }
      for (let h = 0; h < 4; h++) if (A[h]) { const o = (h + 2) % 4; for (const l of [-1.2, .2, 1.6]) signAt(n.x + DX[h] * (RND.in - .5) - DZ[h] * l * 0 + (DX[h] ? 0 : l), y, n.z + DZ[h] * (RND.in - .5) + (DX[h] ? l : 0), -o * Math.PI / 2, ['chevR'], { size: .9, top: 1.2, fest: 1 }); }
      continue;
    }
    q(-HALF, -HALF, HALF, HALF); if (A[0]) q(-HALF, -J, HALF, -HALF); if (A[2]) q(-HALF, HALF, HALF, J); if (A[1]) q(HALF, -HALF, J, HALF); if (A[3]) q(-J, -HALF, -HALF, HALF);
    for (const [a, b, sx, sz] of [[0, 1, 1, -1], [1, 2, 1, 1], [2, 3, -1, 1], [3, 0, -1, -1]]) if (A[a] && A[b]) { const p = t => [n.x + sx * (J - RAD * Math.sin(t)), y, n.z + sz * (J - RAD * Math.cos(t))]; const c = [n.x + sx * HALF, y, n.z + sz * HALF]; for (let k = 0; k < 6; k++) { const u = p(k / 6 * 1.5708), v = p((k + 1) / 6 * 1.5708); g.quad(c, u, v, v, '#ffffff', [0, 1, 0]); g.quad(c, v, u, u, '#ffffff', [0, 1, 0]); } }
    // Grünstreifen, wo kein Arm ist
    for (let h = 0; h < 4; h++) if (!A[h]) C.s.box('#a9bf77', n.x + DX[h] * (HALF + 1), y - .92, n.z + DZ[h] * (HALF + 1), DX[h] ? 2 : J * 2, 1.4, DX[h] ? J * 2 : 2);
  }
  M.asph2 = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x6b7280, roughness: .95, map: M.asphalt.map, side: THREE.DoubleSide }); for (const g of asph.values()) W.add(g.mesh(M.asph2, false, true));
  // ---- Markierungen und Schilder
  const Rr = HALF + 1.1, posts = [];
  for (const e of land) {
    const d = e.fw, bw = e.bw; e.zAt = e.zebra != null ? e.len * e.zebra : null;
    if (e.kind === 'bahn') {
      strip(mk, d, 0, e.len, -3.78, -3.58, '#fff', .02); const s1 = e.inter ? 74 : 36, s2 = e.inter ? e.len - 92 : e.len - 36; strip(mk, d, s1, s2, 3.58, 3.78, '#fff', .02); for (let s = 0; s < e.len; s += 14) strip(mk, d, s, Math.min(e.len, s + 6), -.08, .08, '#fff', .022, 6);
      if (d.a.key[0] === 'i') for (let s = 2; s < e.len; s += 4) { pose(d, s, -RING.off, P); const C = chunk(P.x, P.z).s; C.add(G.box, '#c4ccd2', P.x, P.y + .62, P.z, .1, .3, 4.1, Math.atan(P.sl), P.h); C.add(G.box, '#9aa3ab', P.x, P.y + .2, P.z, .12, .9, .12); }
      for (let s = 20; s < e.len; s += 50) for (const l of [e.wr + .8]) if (!isBr(e, s)) { pose(d, s, l, P); posts.push([P.x, P.y, P.z, P.h]); }
      if (!e.inter) { sgn(d, 60, e.wr + 1.6, 'v120'); const c = d.b.inter; for (const [t, k] of [[300, 'bake3'], [200, 'bake2'], [100, 'bake1']]) if (e.len > t + 90) sgn(d, e.len - t, e.wr + 1.2, k); const t = Math.min(e.len - 80, 330); pose(d, e.len - t, e.wr + 3.4, P); signAt(P.x, P.y, P.z, P.h, ['ank_' + c.k], { pw: 5.2 }); }
      else { pose(d, 6, e.wr + 6.8, P); signAt(P.x, P.y, P.z, P.h, ['ausf_' + e.inter.k], { pw: 5.2 }); sgn(d, e.len - 130, e.wr + 1.6, 'merge'); }
      continue;
    }
    if (e.kind === 'ramp') {
      const p0 = e.exit ? 74 : 12, p1 = e.exit ? e.len - 16 : e.len - 92; strip(mk, d, p0, p1, 0, .16, '#fff', .04); strip(mk, d, e.exit ? 0 : 12, e.exit ? e.len - 16 : e.len, e.wr - .5, e.wr - .34, '#fff', .04); for (let s = e.exit ? 2 : p1 + 2; s < (e.exit ? p0 : e.len); s += 6) strip(mk, d, s, s + 3, .02, .32, '#fff', .04, 3);
      if (e.exit) { pose(d, 92, -1.6, P); signAt(P.x, P.y, P.z, P.h, ['ausfahrt'], { pw: 3 }); sgn(d, 84, e.wr + 1.2, 'v60'); sgn(d, e.len - 52, e.wr + 1.2, 'autobahnend'); for (const l of [e.wl - 2.4, e.wr + 2.4]) sgn(e.bw, 8.8, -l, 'noentry', 'ghost'); } else { sgn(d, 16, e.wr + 1.2, 'autobahn'); sgn(d, 60, e.wr + 1.2, 'v80'); }
      for (let s = 30; s < e.len - 20; s += 25) { pose(d, s, e.wr + .9, P); posts.push([P.x, P.y, P.z, P.h]); }
    } else if (e.cls !== 'play') {
      const s0 = bw.endArm.sl, s1 = e.len - d.endArm.sl; for (let s = s0; s < s1; s += isSolid(e, s) ? 4 : 9) { const near = s < s0 + 18 || s > s1 - 22 || isSolid(e, s); strip(mk, d, s, Math.min(s1, s + (near ? (isSolid(e, s) ? 4 : 6) : 4)), -.08, .08, '#fff', .02); }
      for (const l of [-1, 1]) strip(mk, d, Math.max(e.a.J, e.a.city ? OUT : 0) + 1, e.len - e.b.J - 1, l * (HALF - .3), l * (HALF - .15), '#fff', .02);
      for (let s = 74; s < e.len - 24; s += 25) for (const l of [-1, 1]) if (!isBr(e, s) && !e.village) { pose(d, s, l * (HALF + .75), P); posts.push([P.x, P.y, P.z, P.h]); }
    }
    for (const q of [d, bw]) {
      if (!q.ok || !q.endArm) continue; const L = q.len, a = q.endArm; const at = s => q.fwd ? s : L - s;
      // Knoten am Ende
      if (a.ctrl === 'stop' || a.ctrl === 'light') mrect(q, L - a.sl, L - a.sl + .45, .15, HALF - .15); if (a.ctrl === 'yield' || a.ctrl === 'round') for (let k = 0; k < 5; k++) mrect(q, L - a.sl, L - a.sl + .4, .2 + k * .82, .7 + k * .82);
      if (a.ctrl === 'light') { for (const t of [L - J - 3.4, L - J - .5]) for (let k = 0; k < 9; k++) mrect(q, t, t + .14, -HALF + .2 + k * .95, -HALF + .75 + k * .95); World.lights.push({ n: q.b, h: q.he, d: q }); }
      const lr = e.kind === 'ramp' ? e.wr + 1 : HALF + (e.a.city && q === bw ? .7 : 1.1);
      if (a.ctrl === 'yield' || a.ctrl === 'stop') sgn(q, L - a.sl + .6, lr, a.ctrl); if (a.ctrl === 'round') { sgn(q, L - a.sl + .6, lr, 'yield', 'round'); if (L > 160) sgn(q, L - 105, Rr, 'roundwarn'); }
      if (a.ctrl === 'main' && !a.noSign) sgn(q, L - a.sl - 6, lr, 'main'); if (e.cls === 'play') { sgn(q, q.a.J + 4, HALF + .8, 'play'); sgn(q, L - a.sl - 1, HALF + .8, 'playend'); continue; }
      if (e.kind === 'ramp') continue;
      // Tempo
      const Z0 = e.zones || [[0, e.limit]]; const start = limAt(q, q.a.J + 2); const inTown = (e.a.city && q === d) || start === 50; if (!inTown && start !== 100 && !e.bridge) sgn(q, q.a.J + 12, Rr, 'v' + start);
      for (let i = 1; i < Z0.length; i++) { const s = at(Z0[i][0]), lim = q.fwd ? Z0[i][1] : Z0[i - 1][1], old = q.fwd ? Z0[i - 1][1] : Z0[i][1]; const ort = e.ort || (e.a.city ? 'stadt' : e.key === 'G6' || e.key === 'G7' ? 'dorf' : null); if (ort && (lim === 50 || old === 50)) { pose(q, s, HALF + 2.2, P); signAt(P.x, P.y, P.z, P.h, [(lim === 50 ? 'ort_' : 'ortx_') + ort], { pw: 2.7 }); if (lim !== 50 && lim !== 100) sgn(q, s + 14, Rr, 'v' + lim); } else sgn(q, s, Rr, lim === 100 ? 'endall' : 'v' + lim); }
      // Kurven und Überholverbot
      if (!e.noBike) e.solid.forEach(([u, v]) => { const [p, r] = q.fwd ? [u, v] : [L - v, L - u]; if (r - p < 30) return; let turn = 0, m = 0, sw = 0, last = 0; for (let s = p; s < r; s += 5) { pose(q, s, 0, P); const h0 = P.h; pose(q, s + 5, 0, P); const k = angDiff(P.h, h0); if (Math.abs(k) > .05) { if (last && Math.sign(k) !== last) sw++; last = Math.sign(k); if (!turn) turn = Math.sign(k); } m = Math.max(m, Math.abs(k) / 5); }
        const S = Math.max(q.a.J + 24, p - 12); if (S < L - 60) { sgn(q, S, Rr, 'noover'); if (m > .012) sgn(q, S + 14, Rr, sw ? 'bends' : turn > 0 ? 'curveL' : 'curveR'); } if (r < L - 70) sgn(q, r + 4, Rr, 'nooverend');
        for (let s = p; s < r; s += 9) { pose(q, s - 4, 0, P); const h0 = P.h; pose(q, s + 4, 0, P); const k = angDiff(P.h, h0) / 8; if (Math.abs(k) < .0165) continue; const o = -Math.sign(k) * 0 + (k > 0 ? 1 : -1); pose(q, s, o * (HALF + 2.3), P); signAt(P.x, P.y, P.z, P.h + (k > 0 ? .5 : -.5), [k > 0 ? 'chevL' : 'chevR'], { size: 1, top: 1.25 }); } });
      // Wegweiser vor der Kreuzung
      { const K = wegAn(q); if (K.length) { pose(q, L - (e.bridge ? 27 : 52), HALF + 2.6, P); signAt(P.x, P.y, P.z, P.h, K, { pw: 3, top: 2.4 + K.length * .5 }); } }
    }
    const W1 = { H1: [['deer', 620, 1], ['bikes', 120, 1], ['deer', 1000, 0]], H2: [['cows', 180, 1], ['bikes', 700, 1], ['deer', 900, 0]], H3: [['kids', 330, 1], ['deer', 760, 1], ['kids', 620, 0]], H4: [['deer', 420, 1], ['steep', 900, 1], ['deer', 760, 0]], G1: [['deer', 270, 1]], G2: [['steep', 200, 1], ['bikes', 300, 1]], G3: [['bikes', 60, 1], ['deer', 420, 0]], G4: [['cows', 120, 1], ['cows', 330, 0]], G5: [['deer', 60, 1], ['steep', 330, 0]], G6: [['kids', 470, 1], ['deer', 130, 1]], G7: [['steep', 60, 1]], LE: [['bikes', 100, 1]], LW: [['bikes', 100, 1]] }[e.key]; if (W1) for (const [k, s, f] of W1) f ? sgn(d, s, Rr, k) : sgn(bw, e.len - s, Rr, k);
  }
  { const g = new GB(); g.box('#ffffff', 0, 0, 0, .14, .95, .1); g.box('#22262b', 0, .68, 0, .15, .2, .11); g.box('#fff6d8', 0, .72, .055, .06, .12, .02); const im = new THREE.InstancedMesh(g.geo(), M.solid, posts.length); posts.forEach(([x, y, z, h], i) => { _m.compose(V3(x, y - .06, z), _q.setFromEuler(_e.set(0, h, 0)), V3(1, 1, 1)); im.setMatrixAt(i, _m); }); im.frustumCulled = false; W.add(im); }
  // ---- Ziele, Dorf
  for (const t of targets) if (t.land) { const off = HALF + 2.9 + 3 + 7.4, x = t.bay.x + t.rx * (off - HALF - 1.45), z = t.bay.z + t.rz * (off - HALF - 1.45), g = aOf(x, z); const al = t.h % 2 === 1; const bx = (l0, l1, w, y, col, G_) => { const cx = t.bay.x + t.rx * ((l0 + l1) / 2 - 1.45), cz = t.bay.z + t.rz * ((l0 + l1) / 2 - 1.45), a = al ? w : l1 - l0, b = al ? l1 - l0 : w; chunk(cx, cz).s.box(col, cx, y, cz, a, .5, b); }; g.quadXZ('#ffffff', t.bay.x - (al ? 9 : 1.6), t.bay.z - (al ? 1.6 : 9), t.bay.x + (al ? 9 : 1.6), t.bay.z + (al ? 1.6 : 9), t.y + .015); bx(2.9, 22, 34, t.y - .36, '#d9d2c4'); special(t, x, z, Math.atan2(-t.rx, -t.rz)); }
  { // Dorf
    const vx = nodeByKey.V1.x, wx = nodeByKey.V2.x, z = nodeByKey.V1.z, o = f => ({ y: vy, ...f }); for (const x of [vx + 23, wx - 23, vx + 49, wx - 49, vx + 75]) house(x, z - 13.5, 0, 11 + R() * 2, 9.5, 1, o({})); for (const x of [vx - 2, vx + 22, wx - 22, wx + 2]) house(x, z + 13.5, Math.PI, 11, 9.5, 1, o({ shop: x === vx + 22 ? 0 : null }));
    for (const x of [vx + 28, vx + 56, vx + 94, vx + 122]) house(x, z - 61.5, 0, 11, 9.5, 1, o({})); house(vx - 13, z - 28, Math.PI / 2, 10, 9, 1, o({})); house(wx + 13, z - 28, -Math.PI / 2, 10, 9, 1, o({}));
    chunk(vx + 75, z - 30).s.box('#8fce66', vx + 75, vy - .3, z - 30, 120, .4, 22); for (let k = 0; k < 9; k++) trees.push([vx + 18 + k * 14, z - 32 + (k % 3) * 4, .6, k % 4 ? 0 : 2, vy]); }
  { // zweites Dorf, eine Häuserzeile links und rechts der Landstraße
    const y = targetById.baeck.y; for (const x of [-336, -360, -384, -408, -432, -456, -481]) house(x, 850 - 13.5, 0, 11 + R() * 2, 9.5, 1, { y }); for (const x of [-337, -362, -449, -474]) house(x, 850 + 13.5, Math.PI, 11 + R() * 2, 9.5, 1, { y });
    const C = chunk(-384, 818).s; C.box('#f3ead6', -384, y, 818, 6, 11, 6); C.add(G.hip, '#8a4a3a', -384, y + 11, 818, 7, 8, 7); C.box('#f3ead6', -395, y, 818, 17, 7, 9); C.add(G.prism, '#8a4a3a', -395, y + 7, 818, 18, 4.5, 10); C.add(G.cyl, '#fff', -384, y + 9, 821.05, 1.3, .1, 1.3, Math.PI / 2); C.box('#222', -384, y + 9, 821.15, .12, .9, .06); collide(-390, 818, 28, 10, 0); }
  // ---- Badesee, Kühe, Windräder, Ballons
  for (const lake of seen) { const w = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), M.water); w.scale.set(lake.a * 1.12, 1, lake.b * 1.12); w.position.set(lake.x, lake.y, lake.z); W.add(w); const C = chunk(lake.x, lake.z).s; for (let k = 0; k < 7; k++) C.box('#a87a4e', lake.x + lake.a - 14 + k * 2.4, lake.y + .35, lake.z + 6, 2.2, .14, 2); for (const [x, z, c] of [[-12, -8, '#e8455a'], [4, 11, '#ffd23f'], [-22, 6, '#3f8fe0']]) { C.add(G.sph, c, lake.x + x, lake.y + .15, lake.z + z, 1.7, .5, .8); C.add(G.cyl6, '#fff', lake.x + x, lake.y + 1.8, lake.z + z, .05, 3.2, .05); C.add(G.cone, '#fff', lake.x + x + .5, lake.y + 1.9, lake.z + z, .7, 2.4, .05); } }
  { const cow = (x, z, a, b) => { const C = chunk(x, z).s; C.setBase(x, groundAt(x, z), z, a); const c = b ? '#f6f2ea' : '#9a5f38'; C.add(rbox(.85, .85, 1.8, .25), c, 0, 1.15, 0); C.add(rbox(.5, .5, .65, .15), c, 0, 1.55, -1.15); C.add(rbox(.36, .26, .2, .08), '#f0c0b0', 0, 1.42, -1.5); for (const s of [-1, 1]) { C.add(G.sph, '#222', s * .2, 1.68, -1.42, .05, .06, .04); C.add(G.cone, '#efe6d0', s * .2, 1.88, -1.1, .06, .22, .06); for (const q of [-.62, .62]) C.box(c, s * .27, 0, q, .2, .85, .2); if (b) C.add(G.sph, '#2a2a2e', s * .4, 1.25, s * .35, .12, .28, .4); } C.setBase(); };
    for (let k = 0; k < 16; k++) { const x = -75 + R() * 66, z = 535 + R() * 34; cow(x, z, R() * 6.3, k % 3); } for (let k = 0; k < 8; k++) { const x = 560 + 26 + R() * 30, z = 330 + R() * 30; if (nearRoad(x, z) > 5) cow(x, z, R() * 6.3, k % 2); }
    const F = chunk(-40, 527).s; for (let k = 0; k < 24; k++) { const x = -86 + k * 4, y = groundAt(x, 527); F.box('#9a7448', x, y - .2, 527, .16, 1.3, .16); if (k < 23) for (const h of [.45, .85]) F.box('#b08856', x + 2, y + h, 527, 4, .1, .07); } }
  { const g = new GB(); for (let k = 0; k < 3; k++) { const a = k * 2.0944; g.add(G.sph, '#ffffff', Math.cos(a) * 9, Math.sin(a) * 9, 0, 9.5, .62, .2, 0, 0, a); } g.add(G.sph, '#e8ecef', 0, 0, .2, 1, 1, 1.2); const geo = g.geo(); for (const [x, z] of [[-560, -470], [-600, -380], [655, 430], [640, 520], [420, -545], [-400, 560], [300, 555]]) { if (nearRoad(x, z) < 6) continue; const y = groundAt(x, z), S = chunk(x, z).s; S.add(new THREE.CylinderGeometry(.6, 1.3, 36, 12), '#f4f6f8', x, y + 18, z); S.box('#e8ecef', x, y + 35.4, z, 1.8, 1.8, 4); collide(x, z, 3, 3, 0); const m = new THREE.Mesh(geo, M.solid); m.castShadow = true; m.position.set(x, y + 36.4, z + 2.6); W.add(m); const f = .5 + R() * .3, p = R() * 6; World.anim.push(t => { m.rotation.z = p + t * f; }); } }
  { const cols = [['#e8455a', '#ffd23f'], ['#3f8fe0', '#ffffff'], ['#a05fd0', '#ffb400']]; cols.forEach(([a, b], i) => { const g = new GB(); for (let k = 0; k < 12; k++) { const s = new THREE.SphereGeometry(1, 3, 14, k / 12 * 6.2832, 6.2832 / 12); g.add(s, k % 2 ? a : b, 0, 0, 0, 7, 8, 7); } g.add(G.cyl, '#9a6a3a', 0, -11, 0, 1.1, 1.6, 1.1); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.add(G.cyl6, '#7a5a3a', x * .9, -8.6, z * .9, .05, 4, .05); const m = g.mesh(M.solid, false, false), c = [[-420, -260], [520, 480], [250, -520]][i]; W.add(m); World.anim.push(t => { m.position.set(c[0] + Math.sin(t * .02 + i) * 70, 62 + i * 9 + Math.sin(t * .15 + i) * 4, c[1] + Math.cos(t * .017 + i) * 60); }); }); }
}
