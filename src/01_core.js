import * as THREE from 'three';
// ---------------------------------------------------------------- Hilfen
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem('vs_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('vs_' + k, JSON.stringify(v)); } catch (e) { } }
};
const fmtTime = s => { s = Math.max(0, s); const m = Math.floor(s / 60), r = Math.floor(s % 60); return m + ':' + String(r).padStart(2, '0'); };

// ---------------------------------------------------------------- Geometrie-Baukasten
// Sammelt viele kleine Teile mit Vertexfarben in einer einzigen Geometrie.
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = V3(), _s = V3(), _n3 = new THREE.Matrix3(), _c = new THREE.Color(), _v = V3();
const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 14),
  cyl6: new THREE.CylinderGeometry(1, 1, 1, 7),
  cone: new THREE.ConeGeometry(1, 1, 16),
  sph: new THREE.SphereGeometry(1, 18, 12),
  ico: new THREE.IcosahedronGeometry(1, 1),
  ico2: new THREE.IcosahedronGeometry(1, 2),
  disc: new THREE.CircleGeometry(1, 28),
  plane: new THREE.PlaneGeometry(1, 1),
};
function prismGeo() { // Satteldach: Breite x=1, Tiefe z=1, Höhe 1, First entlang x
  const p = [], idx = [];
  const a = [-.5, 0, .5], b = [.5, 0, .5], c = [.5, 0, -.5], d = [-.5, 0, -.5], e = [-.5, 1, 0], f = [.5, 1, 0];
  const T = (...v) => v.forEach(q => p.push(...q));
  T(a, b, f, a, f, e, c, d, e, c, e, f, d, a, e, b, c, f);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
function hipGeo() { // Walmdach
  const p = []; const T = (...v) => v.forEach(q => p.push(...q));
  const a = [-.5, 0, .5], b = [.5, 0, .5], c = [.5, 0, -.5], d = [-.5, 0, -.5], e = [-.2, 1, 0], f = [.2, 1, 0];
  T(a, b, f, a, f, e, c, d, e, c, e, f, d, a, e, b, c, f);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
G.prism = prismGeo(); G.hip = hipGeo();
const rboxCache = {};
function rbox(w, h, d, r = .08, seg = 4) { // Quader mit runden Kanten
  const key = [w, h, d, r, seg].map(x => x.toFixed ? x.toFixed(3) : x).join();
  if (rboxCache[key]) return rboxCache[key];
  r = Math.min(r, w / 2, h / 2, d / 2);
  const g = new THREE.BoxGeometry(w, h, d, seg * 2, seg * 2, seg * 2), P = g.attributes.position, N = g.attributes.normal;
  // Stützstellen zu den Kanten hin verdichten
  const warp = (v, H) => { const t = v / H; const a = Math.abs(t); if (a < 1e-6) return 0; const k = a * seg; const inner = H - r; const o = k <= 1 ? inner * k : inner + r * ((k - 1) / (seg - 1)); return Math.sign(t) * o; };
  for (let i = 0; i < P.count; i++) {
    _v.set(warp(P.getX(i), w / 2), warp(P.getY(i), h / 2), warp(P.getZ(i), d / 2));
    const cx = clamp(_v.x, -w / 2 + r, w / 2 - r), cy = clamp(_v.y, -h / 2 + r, h / 2 - r), cz = clamp(_v.z, -d / 2 + r, d / 2 - r);
    const nx = _v.x - cx, ny = _v.y - cy, nz = _v.z - cz, l = Math.hypot(nx, ny, nz);
    if (l > 1e-6) { P.setXYZ(i, cx + nx / l * r, cy + ny / l * r, cz + nz / l * r); N.setXYZ(i, nx / l, ny / l, nz / l); }
    else P.setXYZ(i, _v.x, _v.y, _v.z);
  }
  return rboxCache[key] = g;
}
class Zahlen { // wachsende Zahlenliste, viel schneller als ein normales Array
  constructor() { this.a = new Float32Array(96); this.length = 0; }
  platz(k) { const n = this.length + k; if (n > this.a.length) { const b = new Float32Array(Math.max(n, this.a.length * 2)); b.set(this.a.subarray(0, this.length)); this.a = b; } return this.a; }
  push(...w) { const a = this.platz(w.length); for (let i = 0; i < w.length; i++) a[this.length++] = w[i]; }
  attr(k) { return new THREE.BufferAttribute(this.a.slice(0, this.length), k); }
}
class GB {
  constructor() { this.p = new Zahlen(); this.n = new Zahlen(); this.c = new Zahlen(); this.u = new Zahlen(); this.base = null; }
  add(geo, col, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, o = {}) {
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));
    if (this.base) _m.premultiply(this.base);
    _n3.getNormalMatrix(_m);
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, I = geo.index;
    const cnt = I ? I.count : P.count; _c.set(col); const { r, g, b } = _c;
    const sh = o.shade; // unten etwas dunkler, wirkt wie weicher Schatten
    const pa = P.array, na = N.array, ua = U && U.array, ia = I && I.array, m = _m.elements, q = _n3.elements, w = o.uv; let a = this.p.length, t = this.u.length; const p = this.p.platz(cnt * 3), n = this.n.platz(cnt * 3), c = this.c.platz(cnt * 3), u = this.u.platz(cnt * 2);
    for (let k = 0; k < cnt; k++, a += 3, t += 2) {
      const i = ia ? ia[k] : k, i3 = i * 3, x = pa[i3], y = pa[i3 + 1], z = pa[i3 + 2], X = na[i3], Y = na[i3 + 1], Z = na[i3 + 2];
      p[a] = m[0] * x + m[4] * y + m[8] * z + m[12]; p[a + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; p[a + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
      const nx = q[0] * X + q[3] * Y + q[6] * Z, ny = q[1] * X + q[4] * Y + q[7] * Z, nz = q[2] * X + q[5] * Y + q[8] * Z, l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); n[a] = nx * l; n[a + 1] = ny * l; n[a + 2] = nz * l;
      const f = sh ? lerp(sh, 1, clamp(y + .5, 0, 1)) : 1; c[a] = r * f; c[a + 1] = g * f; c[a + 2] = b * f;
      const uu = ua ? ua[i * 2] : 0, vv = ua ? ua[i * 2 + 1] : 0; if (w) { u[t] = lerp(w[0], w[2], uu); u[t + 1] = lerp(w[1], w[3], vv); } else { u[t] = uu; u[t + 1] = vv; }
    }
    this.p.length = this.n.length = this.c.length = a; this.u.length = t;
    return this;
  }
  box(col, x, y0, z, w, h, d, ry = 0, o) { return this.add(G.box, col, x, y0 + h / 2, z, w, h, d, 0, ry, 0, o); }
  quadXZ(col, x0, z0, x1, z1, y) { // liegende Fläche
    return this.add(G.plane, col, (x0 + x1) / 2, y, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(z1 - z0), 1, -Math.PI / 2);
  }
  setBase(x, y, z, ry) { this.base = x == null ? null : new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V3(1, 1, 1)); return this; }
  get empty() { return !this.p.length; }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', this.p.attr(3)); g.setAttribute('normal', this.n.attr(3));
    g.setAttribute('color', this.c.attr(3)); g.setAttribute('uv', this.u.attr(2));
    return g;
  }
  mesh(mat, cast = true, recv = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
}

// ---------------------------------------------------------------- Straßennetz
// Kreuzungen haben immer Arme in Himmelsrichtungen. Dazwischen dürfen Straßen Kurven und Höhen haben.
// Straßenarten (edge.kind): city, land (Landstraße), bahn (eine Fahrtrichtung der Autobahn), ramp (Auf- und Abfahrt)
const HALF = 4.2, LANE = 2.1, SW = 4.6, RAD = 5, J = HALF + RAD, JR = 19;
const RND = { mid: 9.4, in: 5.8, out: 13.2 }; // Kreisverkehr
const SL_LIGHT = 14, SL_STD = 10.6, SL_ROUND = 15.4;
const DX = [0, 1, 0, -1], DZ = [-1, 0, 1, 0]; // Richtung 0=Nord 1=Ost 2=Süd 3=West
const X = [-285, -190, -95, 0, 92, 188, 285, 380], Z = [-228, -146, -64, 20, 112, 202, 290];
const NX = X.length, NZ = Z.length, RIV0 = 52, RIV1 = 80, OUT = 62;
const mainCol = new Set([0, 3, 6]), mainRow = new Set([0, 2, 5, 6]);
const removed = new Set(['v1,3', 'v2,3', 'v4,3', 'v5,0', 'h1,1', 'v2,4', 'v1,5', 'h6,3']);
const lightOverride = new Set(['3,3', '5,2', '1,2', '3,4']);
const stopNodes = new Set(['4,2', '0,3', '2,0', '6,1', '5,5', '4,6', '7,2']);
const roundCity = new Set(['6,5']);
const playEdges = new Set(['h6,1', 'h6,4', 'v4,5']); // Spielstraßen
// Einbahnstraßen: Kante -> erlaubte Richtung
const oneWay = { 'v1,1': 0, 'v4,1': 2, 'h3,1': 3, 'h4,3': 1, 'h1,3': 3, 'v4,4': 0 };
const zebraEdges = { 'h0,2': .5, 'h3,2': .36, 'v3,2': .42, 'v0,1': .5, 'h5,3': .5, 'h3,4': .55, 'h1,0': .62, 'v5,1': .5, 'h4,5': .4, 'v6,2': .5, 'h2,6': .5, 'v7,1': .45, 'h6,1': .74, 'h6,4': .5, 'v4,5': .5 };
// Bahnstrecke am Nordufer: Lage, Tunnel, Abstand der Haltelinien zur Gleismitte
const RAIL = { z: 46, x0: -606, x1: 706, half: 4.6 };
const railY = x => { const k = x < X[0] - OUT ? (X[0] - OUT - x) / 130 : x > X[NX - 1] + OUT ? (x - X[NX - 1] - OUT) / 125 : 0; return lerp(.34, 1.34, smooth(k)); };
const inCity = (x, z, m = 0) => x > X[0] - OUT - m && x < X[NX - 1] + OUT + m && z > Z[0] - OUT - m && z < Z[NZ - 1] + OUT + m;

// Hügellandschaft: 0 in der Stadt und am Fluss, sonst sanfte Wellen
function baseH(x, z) {
  const dx = Math.max(X[0] - OUT - x, x - X[NX - 1] - OUT, 0), dz = Math.max(Z[0] - OUT - z, z - Z[NZ - 1] - OUT, 0);
  const m = smooth((Math.hypot(dx, dz) - 8) / 130), r = smooth((Math.max(RIV0 - z, z - RIV1, 0) - 14) / 90);
  const n = 11 + 8 * Math.sin(x * .0112 + 1.3) * Math.cos(z * .0127 - .6) + 5 * Math.sin(x * .021 - z * .017 + 2) + 3.5 * Math.cos(z * .031 + x * .008);
  return m * r * Math.max(0, n);
}
const nodes = [], dedges = [], edges = [];
const nid = (i, j) => j * NX + i;
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const key = i + ',' + j; nodes.push({ id: nid(i, j), i, j, x: X[i], y: 0, z: Z[j], arms: [null, null, null, null], conns: [], key, J: roundCity.has(key) ? JR : J, city: true, round: roundCity.has(key) }); }
const nodeByKey = Object.fromEntries(nodes.map(n => [n.key, n]));
// Weg durch Stützpunkte mit runden Ecken, alle ~4 m ein Punkt
function roundPath(W, r = 50) {
  const P = [W[0].slice(0, 2)];
  for (let i = 1; i < W.length - 1; i++) {
    const a = W[i - 1], b = W[i], c = W[i + 1], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
    const t1 = Math.atan2(u[1], u[0]), turn = angDiff(Math.atan2(v[1], v[0]), t1); if (Math.abs(turn) < .01) continue;
    let R = b[2] || r, T = R * Math.tan(Math.abs(turn) / 2); const mx = Math.min(lu * (i === 1 ? .96 : .49), lv * (i === W.length - 2 ? .96 : .49)); if (T > mx) { T = mx; R = T / Math.tan(Math.abs(turn) / 2); }
    const sx = b[0] - u[0] / lu * T, sz = b[1] - u[1] / lu * T, sg = Math.sign(turn), cx = sx - Math.sin(t1) * R * sg, cz = sz + Math.cos(t1) * R * sg, n = Math.max(3, Math.ceil(Math.abs(turn) * R / 3));
    for (let k = 0; k <= n; k++) { const q = t1 + turn * k / n; P.push([cx + Math.sin(q) * R * sg, cz - Math.cos(q) * R * sg]); }
  }
  P.push(W[W.length - 1].slice(0, 2)); return resample(P, 4);
}
function resample(P, step) {
  const cl = [0]; for (let k = 1; k < P.length; k++) cl.push(cl[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
  const L = cl[cl.length - 1], n = Math.max(1, Math.round(L / step)), o = []; let k = 1;
  for (let i = 0; i <= n; i++) { const s = L * i / n; while (k < P.length - 1 && cl[k] < s) k++; const t = (s - cl[k - 1]) / ((cl[k] - cl[k - 1]) || 1); o.push([lerp(P[k - 1][0], P[k][0], t), lerp(P[k - 1][1], P[k][1], t)]); } return o;
}
function mkEdge(key, a, b, hs, he, cls, o = {}) { // hs: Richtung bei der Abfahrt an a, he: Richtung bei der Ankunft an b
  const pts = o.pts || [[a.x, a.z], [b.x, b.z]]; let len = 0; const cl = [0]; for (let k = 1; k < pts.length; k++) cl.push(len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  const kind = o.kind || 'city', ow = oneWay[key] ?? (o.oneWay ? hs : undefined), limit = o.limit || (cls === 'main' ? 50 : cls === 'play' ? 7 : 30);
  const e = { key, a, b, h: hs, len, cls, kind, limit, ow, pts, cl, zebra: null, name: o.name, wl: -HALF, wr: HALF, solid: [], noBike: !!o.noBike, zones: o.zones || null, ...(o.ext || {}) };
  if (kind === 'bahn') { e.wl = -4; e.wr = 6.5; } if (kind === 'ramp') { e.wl = -.3; e.wr = 4.7; }
  for (const p of pts) if (p.length < 3) p.push(0);
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } e.bb = [x0 - 16, x1 + 16, z0 - 16, z1 + 16];
  const mk = (p, q, h0, h1, fwd) => { const d = { id: dedges.length, a: p, b: q, h: h0, hs: h0, he: h1, fwd, len, cls, kind, edge: e, ok: ow == null || fwd === (ow === hs), fx: DX[h0], fz: DZ[h0], lat: kind === 'bahn' ? 1.8 : LANE }; d.rx = -d.fz; d.rz = d.fx; dedges.push(d); return d; };
  e.fw = mk(a, b, hs, he, true); e.bw = mk(b, a, (he + 2) % 4, (hs + 2) % 4, false); e.fw.rev = e.bw; e.bw.rev = e.fw;
  if (!a.link) a.arms[hs] = { h: hs, out: e.fw, in: e.bw, edge: e }; if (!b.link) b.arms[(he + 2) % 4] = { h: (he + 2) % 4, out: e.bw, in: e.fw, edge: e };
  if (zebraEdges[key] != null) e.zebra = zebraEdges[key];
  edges.push(e); return e;
}
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
  const c = (k, m) => playEdges.has(k) ? 'play' : m ? 'main' : 'side';
  if (i < NX - 1 && !removed.has('h' + i + ',' + j)) mkEdge('h' + i + ',' + j, nodes[nid(i, j)], nodes[nid(i + 1, j)], 1, 1, c('h' + i + ',' + j, mainRow.has(j)));
  if (j < NZ - 1 && !removed.has('v' + i + ',' + j)) mkEdge('v' + i + ',' + j, nodes[nid(i, j)], nodes[nid(i, j + 1)], 2, 2, c('v' + i + ',' + j, mainCol.has(i)));
}
// ---- Umland: Knoten, Landstraßen, Autobahnring
function mkNode(key, x, z, o = {}) { const n = { id: nodes.length, key, x, y: o.y ?? baseH(x, z), z, i: nodes.length, j: 3, arms: [null, null, null, null], conns: [], J: o.round ? JR : o.link ? 0 : J, ...o }; nodes.push(n); nodeByKey[key] = n; return n; }
const RING = { x0: -640, x1: 740, z0: -580, z1: 640, r: 150, off: 7.3 };
// Straße mit Stützpunkten. Vor und nach den Knoten bleibt sie 26 m gerade.
function road(key, A, hs, W, B, he, cls, o = {}) {
  const a = nodeByKey[A], b = nodeByKey[B], k = o.lead || 26; const pts = roundPath([[a.x, a.z], [a.x + DX[hs] * k, a.z + DZ[hs] * k], ...W, [b.x - DX[he] * k, b.z - DZ[he] * k], [b.x, b.z]], o.r || 52);
  return mkEdge(key, a, b, hs, he, cls, { kind: 'land', limit: 100, ...o, pts });
}
const CROSS = [ // Anschlussstellen: Seite, Ort auf dem Ring, Name
  { k: 'N', h: 0, at: 0, name: 'Nord' }, { k: 'E', h: 1, at: -228, name: 'Ost' }, { k: 'S', h: 2, at: 188, name: 'Süd' }, { k: 'W', h: 3, at: 290, name: 'West' }];
const RAMP = 190, NOFF = 62;
const ringYs = {};
{ // Autobahn: innen im Uhrzeigersinn, außen dagegen
  const mkRing = q => { const { x0, x1, z0, z1, r } = RING; return [[x0 + q, z0 + q], [x1 - q, z0 + q], [x1 - q, z1 - q], [x0 + q, z1 - q]].map(p => [...p, r - q]); };
  // Höhenverlauf nur einmal bestimmen, beide Fahrbahnen liegen gleich hoch
  const C = mkRing(0), mid = roundPath([[0, RING.z0], C[1], C[2], C[3], C[0], [0, RING.z0]], RING.r); let ys = mid.map(p => baseH(p[0], p[1]) * .55 + 1.6); const N = ys.length - 1;
  for (let it = 0; it < 4; it++) { const o = ys.slice(); for (let i = 0; i < N; i++) { let s = 0; for (let k = -12; k <= 12; k++) s += o[(i + k + N) % N]; ys[i] = s / 25; } ys[N] = ys[0]; }
  const yAt = (x, z) => { let b = 1e9, i = 0; mid.forEach((p, k) => { const q = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (q < b) { b = q; i = k; } }); return ys[i]; }; ringYs.at = yAt; ringYs.mid = mid;
  for (const c of CROSS) { const hor = c.h % 2 === 0, bx = hor ? c.at : c.h === 1 ? RING.x1 : RING.x0, bz = hor ? (c.h === 0 ? RING.z0 : RING.z1) : c.at; c.x = bx; c.z = bz; c.y = yAt(bx, bz); for (const [nm, s] of [['in', -1], ['out', 1]]) c[nm] = mkNode(c.k + nm, bx + DX[c.h] * NOFF * s, bz + DZ[c.h] * NOFF * s, { y: c.y + 3.4, inter: c }); }
  for (const inner of [true, false]) {
    const off = inner ? RING.off : -RING.off; const seq = inner ? CROSS : [CROSS[0], CROSS[3], CROSS[2], CROSS[1]];
    const L = []; for (const c of seq) { const h = inner ? (c.h + 1) % 4 : (c.h + 3) % 4, px = c.x - DX[c.h] * off, pz = c.z - DZ[c.h] * off; for (const [t, s] of [['D', -1], ['M', 1]]) { const x = px + DX[h] * RAMP * s, z = pz + DZ[h] * RAMP * s; L.push({ n: mkNode((inner ? 'i' : 'a') + t + c.k, x, z, { link: t, y: yAt(x, z), inter: c }), h, c, t }); } }
    const cor = mkRing(off); // Ecken NW NO SO SW
    L.forEach((p, i) => { const q = L[(i + 1) % L.length]; let W = [[p.n.x, p.n.z]]; if (p.t === 'M') W.push(cor[inner ? { 0: 1, 1: 2, 2: 3, 3: 0 }[p.c.h] : { 0: 0, 3: 3, 2: 2, 1: 1 }[p.c.h]]); W.push([q.n.x, q.n.z]); const pts = roundPath(W, RING.r); for (const s of pts) s.push(yAt(s[0], s[1])); mkEdge((inner ? 'BI' : 'BA') + p.t + p.c.k, p.n, q.n, p.h, q.h, 'main', { kind: 'bahn', limit: 120, oneWay: true, pts, noBike: true, ext: { ycalc: true, inter: p.t === 'D' ? p.c : null } }); });
    // Rampen: erst neben der Autobahn, dann hinauf zum Knoten
    for (const c of seq) { const h = inner ? (c.h + 1) % 4 : (c.h + 3) % 4, n = inner ? c.in : c.out, D = nodeByKey[(inner ? 'i' : 'a') + 'D' + c.k], M = nodeByKey[(inner ? 'i' : 'a') + 'M' + c.k]; const f = [DX[h], DZ[h]], r = [-f[1], f[0]], lo = 1.8 + 3.6 - LANE;
      const at = (o, t) => [o.x + f[0] * t + r[0] * lo, o.z + f[1] * t + r[1] * lo];
      const ex = roundPath([at(D, 0), at(D, 74), [n.x - f[0] * 46, n.z - f[1] * 46], [n.x, n.z]], 90), en = roundPath([[n.x, n.z], [n.x + f[0] * 40, n.z + f[1] * 40], at(M, -92), at(M, 0)], 90);
      mkEdge('RX' + (inner ? 'i' : 'a') + c.k, D, n, h, h, 'side', { kind: 'ramp', limit: 60, oneWay: true, pts: ex, noBike: true, ext: { exit: true, inter: c } }); mkEdge('RE' + (inner ? 'i' : 'a') + c.k, n, M, h, h, 'side', { kind: 'ramp', limit: 80, oneWay: true, pts: en, noBike: true, ext: { entry: true, inter: c } }); }
  }
}
mkNode('RN', 0, -430, { y: 9 }); mkNode('RE', 560, -228, { y: 7 }); mkNode('RS', 188, 470, { round: true, y: 5 }); mkNode('RW', -470, 290, { round: true, y: 6 }); mkNode('BW', -470, -64, { y: 3 }); mkNode('BE', 560, 202, { y: 4 }); mkNode('V1', -330, -430); mkNode('V2', -180, -430); nodeByKey.V2.y = nodeByKey.V1.y;
const T50 = 70; // so lang gilt am Stadtrand noch 50
road('LN', '3,0', 0, [[0, -296], [22, -350]], 'RN', 0, 'main', { r: 60, zones: [[0, 50], [T50, 70]] });
road('LE', '7,0', 1, [[470, -228]], 'RE', 1, 'main', { zones: [[0, 50], [T50, 70]] });
road('LS', '5,6', 2, [[188, 354], [168, 398]], 'RS', 2, 'main', { r: 60, zones: [[0, 50], [T50, 70]] });
road('LW', '0,6', 3, [[-400, 290]], 'RW', 3, 'main', { zones: [[0, 50], [T50, 70]] });
road('LB', '0,2', 3, [[-346, -64], [-392, -82]], 'BW', 3, 'side', { r: 60, zones: [[0, 50], [T50, 70]] });
road('LO', '7,5', 1, [[442, 202], [486, 220]], 'BE', 1, 'side', { r: 60, zones: [[0, 50], [T50, 70]] });
for (const [k, a, b, h] of [['LNi', 'RN', 'Nin', 0], ['LEi', 'RE', 'Ein', 1], ['LSi', 'RS', 'Sin', 2], ['LWi', 'RW', 'Win', 3]]) { road(k, a, h, [], b, h, 'main', { limit: 70, noBike: true, lead: 20 }); road(k + 'x', b, h, [], b[0] + 'out', h, 'main', { limit: 70, noBike: true, lead: 20, ext: { bridge: nodeByKey[b].inter } }); }
road('G1', 'RN', 1, [[110, -430], [165, -470], [335, -470], [410, -395], [500, -395], [560, -345]], 'RE', 2, 'side', { r: 60 });
road('G2', 'RE', 2, [[560, -165], [618, -105], [590, -15], [590, 130]], 'BE', 2, 'main', { r: 55 });
road('G3', 'BE', 2, [[560, 392], [490, 442], [395, 395], [300, 470]], 'RS', 3, 'main', { r: 58 });
road('G4', 'RS', 3, [[120, 470], [70, 512], [-90, 512], [-165, 432], [-300, 440], [-350, 500], [-440, 470], [-470, 400]], 'RW', 0, 'main', { r: 48 });
road('G5', 'RW', 0, [[-470, 200], [-505, 142], [-505, 20], [-482, -8]], 'BW', 0, 'main', { r: 55 });
road('G6', 'BW', 0, [[-470, -150], [-540, -215], [-430, -290], [-470, -370], [-410, -430]], 'V1', 1, 'main', { r: 50 });
road('GV', 'V1', 1, [], 'V2', 1, 'main', { limit: 50, ext: { village: true } });
road('GP', 'V1', 0, [[-330, -478, 16], [-180, -478, 16]], 'V2', 2, 'play', { limit: 7, lead: 14, ext: { village: true, zebra: .5 } });
road('G7', 'V2', 1, [[-126, -430], [-80, -408]], 'RN', 1, 'side', { r: 40 });
// Äußerer Landstraßenring jenseits der Autobahn, an jeder Anschlussstelle angebunden
for (const [k, c, x, z, o] of [['ON', 'Nout', 0, -770], ['OE', 'Eout', 930, -228], ['OS', 'Sout', 188, 830], ['OW', 'Wout', -830, 290, { round: true }]]) { const y = nodeByKey[c].y; mkNode(k, x, z, { ...o, y: clamp(baseH(x, z), y - 5, y + 5) }); }
for (const [k, a, b, h] of [['SN', 'Nout', 'ON', 0], ['SE', 'Eout', 'OE', 1], ['SS', 'Sout', 'OS', 2], ['SW', 'Wout', 'OW', 3]]) road(k, a, h, [], b, h, 'side', { limit: 70, noBike: true });
road('H1', 'ON', 1, [[110, -770], [190, -820], [440, -820], [520, -760], [690, -760], [830, -700], [870, -600], [960, -520], [900, -400], [930, -310]], 'OE', 2, 'main', { r: 60 });
road('H2', 'OE', 2, [[930, -130], [880, -30], [880, 190], [950, 270], [950, 440], [870, 540], [890, 640], [790, 760], [690, 830], [490, 830], [390, 780], [300, 830]], 'OS', 3, 'main', { r: 60 });
road('H3', 'OS', 3, [[90, 830], [-30, 780], [-230, 780], [-300, 850], [-520, 850], [-600, 770], [-740, 740], [-800, 640], [-770, 520], [-830, 420]], 'OW', 0, 'main', { r: 60, ext: { ort: 'dorf2' } });
road('H4', 'OW', 0, [[-830, 190], [-780, 120], [-780, -60], [-850, -160], [-850, -340], [-770, -430], [-810, -560], [-720, -690], [-600, -760], [-420, -760], [-330, -700], [-240, -810], [-120, -770]], 'ON', 1, 'main', { r: 60 });
// Ziele an Landstraßen: Kante, Lage, halbe Länge der ebenen Stelle
const LANDORT = { hof: ['G4', -12, 512], see: ['G3', 560, 300], burg: ['G1', 252, -470], muehle: ['G1', 456, -395], kletter: ['G6', -470, -103], flug: ['H1', 315, -820, 90], stern: ['H4', -510, -760], wild: ['H4', -850, -250], park: ['H3', -130, 780, 50], baeck: ['H3', -410, 850, 95], camp: ['H2', 950, 355], reit: ['H2', 590, 830, 40] };
const edgeByKey = Object.fromEntries(edges.map(e => [e.key, e]));
{ const z = (k, a) => edgeByKey[k].zones = a; const L = k => edgeByKey[k].len; // Tempo entlang der Straße, gemessen ab dem Anfangsknoten
  { const e = edgeByKey.H3, at = x => { let b = 0; e.pts.forEach((p, i) => { if (Math.hypot(p[0] - x, p[1] - 850) < Math.hypot(e.pts[b][0] - x, e.pts[b][1] - 850)) b = i; }); return e.cl[b]; }; z('H3', [[0, 100], [at(-318), 50], [at(-502), 100]]); }
  z('G6', [[0, 100], [L('G6') - 60, 50]]); z('G7', [[0, 50], [55, 70]]); z('G4', [[0, 100], [95, 70], [285, 100]]); }
// ---- Höhenverlauf der Landstraßen und Rampen
for (const e of edges) if (e.kind !== 'city' && !e.ycalc) {
  const P = e.pts, n = P.length - 1, st = e.len / n; let y = P.map(p => baseH(p[0], p[1])); const ya = e.a.y, yb = e.b.y;
  if (e.kind === 'ramp') { y = P.map((p, i) => { const s = i * st; const link = e.exit ? s : e.len - s, r = ringYs.at(p[0], p[1]); return lerp(r, e.exit ? yb : ya, smooth((link - 74) / (e.len - 74 - 22))); }); }
  else if (e.bridge) { const c = e.bridge; y = P.map((p, i) => { const s = Math.min(i * st, e.len - i * st); return lerp(ya, c.y + 6.9, smooth((s - 10) / 46)); }); }
  else {
    for (let it = 0; it < 3; it++) { const o = y.slice(); y = o.map((_, i) => { let s = 0, c = 0; for (let k = -7; k <= 7; k++) { const q = o[clamp(i + k, 0, n)]; s += q; c++; } return s / c; }); }
    if (e.village) y = y.map(() => ya);
    y = y.map((v, i) => { const s = i * st, w = Math.min(70, e.len * .42); v = Math.max(v, P[i][1] > RIV0 - 30 && P[i][1] < RIV1 + 30 ? 1.3 : 0); const k0 = 1 - smooth((s - 18) / w), k1 = 1 - smooth((e.len - s - 18) / w); return lerp(lerp(v, ya, k0), yb, k1); });
    if (e.a.city || e.b.city) y = y.map((v, i) => i * st < OUT + 4 ? 0 : v * smooth((i * st - OUT - 4) / 60));
    // Ebene Stelle vor Zielen an der Landstraße
    for (const [ek, x, z, w = 24] of Object.values(LANDORT)) if (e.key === ek) { const q = P.reduce((b, p, i) => Math.hypot(p[0] - x, p[1] - z) < Math.hypot(P[b][0] - x, P[b][1] - z) ? i : b, 0), yq = clamp(y[q], 2, 15); y = y.map((v, i) => lerp(yq, v, smooth((Math.abs(i - q) * st - w) / 60))); }
    // Eben über die Gleise
    { const q = P.findIndex((p, i) => i && (p[1] - RAIL.z) * (P[i - 1][1] - RAIL.z) <= 0); if (q > 0 && P[q][0] > RAIL.x0 && P[q][0] < RAIL.x1) y = y.map((v, i) => { const m = Math.max(0, Math.abs(i - q) * st - 16); return Math.min(lerp(1.3, v, smooth(m / 50)), 1.3 + m * .075); }); }
    // Steigung höchstens 9 Prozent, Anfang und Ende bleiben auf Knotenhöhe
    const G = .09 * st; for (let it = 0; it < 3; it++) { y[0] = ya; y[n] = yb; for (let i = 1; i < n; i++) { const a = Math.max(0, i * st - 13) * .09, b = Math.max(0, (n - i) * st - 13) * .09, lo = Math.max(ya - a, yb - b), hi = Math.min(ya + a, yb + b); y[i] = lo > hi ? (lo + hi) / 2 : clamp(y[i], lo, hi); } for (let i = 1; i < n; i++) y[i] = clamp(y[i], y[i - 1] - G, y[i - 1] + G); for (let i = n - 1; i > 0; i--) y[i] = clamp(y[i], y[i + 1] - G, y[i + 1] + G); }
  }
  P.forEach((p, i) => p[2] = y[i]);
}
// Lage auf einer gerichteten Straße: Strecke ab Anfangsknoten, Abstand nach rechts
function pose(d, t, lat, out = {}) {
  const e = d.edge, P = e.pts, n = P.length - 1; let f = d.fwd ? t : e.len - t; let k = clamp(Math.floor(f / e.len * n), 0, n - 1); const a = P[k], b = P[k + 1], sl = e.len / n, u = f / sl - k, sg = d.fwd ? 1 : -1;
  let fx = (b[0] - a[0]) / sl, fz = (b[1] - a[1]) / sl; const c = P[clamp(u > .5 ? k + 2 : k - 1, 0, n)]; // Richtung zwischen den Stützpunkten weich überblenden
  if (n > 1) { const w = Math.abs(u - .5) * .5 * 2; const gx = u > .5 ? c[0] - b[0] : a[0] - c[0], gz = u > .5 ? c[1] - b[1] : a[1] - c[1], gl = Math.hypot(gx, gz); if (gl > .01) { fx = lerp(fx, gx / gl, w * .5 * 1); fz = lerp(fz, gz / gl, w * .5); } const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l; }
  fx *= sg; fz *= sg; out.fx = fx; out.fz = fz; out.x = lerp(a[0], b[0], u) - fz * lat; out.z = lerp(a[1], b[1], u) + fx * lat; out.y = lerp(a[2], b[2], clamp(u, 0, 1)); out.sl = (b[2] - a[2]) / sl * sg; out.h = Math.atan2(-fx, -fz); return out;
}
function limAt(d, t) { const e = d.edge; if (!e.zones) return e.limit; const f = d.fwd ? t : e.len - t; let l = e.zones[0][1]; for (const [s, v] of e.zones) if (f >= s) l = v; return l; }
const isSolid = (e, f) => e.solid.some(([a, b]) => f > a && f < b);
// ---- Vorfahrt an den Knoten
const ctrlLand = { RN: ['main', 'stop', 'main', 'yield'], RE: ['stop', 'main', 'yield', 'main'], BW: ['main', 'yield', 'main', 'main'], BE: ['main', 'main', 'main', 'yield'], V1: ['play', 'main', 'main', 'main'], V2: ['play', 'main', 'main', 'main'], ON: [null, 'main', 'yield', 'main'], OE: ['main', null, 'main', 'yield'], OS: ['yield', 'main', null, 'main'] };
for (const n of nodes) {
  if (n.link) { n.type = 'link'; continue; }
  const A = n.arms.filter(Boolean), B = A.filter(a => a.edge.cls !== 'play'), mains = B.filter(a => a.edge.cls === 'main').length;
  n.type = n.round ? 'round' : !n.city ? 'prio' : A.length <= 2 ? 'free' : B.length <= 2 ? 'play' : (mains === B.length || lightOverride.has(n.key)) ? 'light' : mains ? 'prio' : 'rvl';
  for (const a of A) {
    const c = a.edge.cls; a.ctrl = n.round ? 'round' : n.type === 'free' ? 'free' : c === 'play' ? 'play' : !n.city ? (n.inter ? (a.edge.kind === 'ramp' ? (n.key === 'Ein' || n.key === 'Sout' ? 'stop' : 'yield') : 'main') : ctrlLand[n.key][a.h]) : n.type === 'play' ? 'main' : n.type === 'light' ? 'light' : n.type === 'rvl' ? 'rvl' : c === 'main' ? 'main' : stopNodes.has(n.key) ? 'stop' : 'yield';
    if (n.type === 'play') a.noSign = true;
    a.sl = a.ctrl === 'light' ? SL_LIGHT : a.ctrl === 'round' ? SL_ROUND : a.ctrl === 'free' ? J : SL_STD; a.in.endCtrl = a.ctrl; a.in.endArm = a; a.in.sl = a.sl;
  }
  n.lightT = (n.i * 7 + n.j * 5) % 13;
}
for (const d of dedges) { if (d.b.link) { d.endCtrl = d.kind === 'ramp' ? 'merge' : 'link'; d.sl = 0; } d.sJ = d.a.J; d.laneLen = d.len - d.sJ - d.sl; }
function lanePos(d, s, out = {}, off = 0) { return pose(d, d.sJ + s, d.lat + off, out); }
// Verbindungen über Kreuzungen
const addConn = (n, din, dout, mov, pts, o = {}) => { const cl = [0]; for (let k = 1; k < pts.length; k++) cl.push(cl[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); n.conns.push({ id: n.conns.length, node: n, in: din, out: dout, mov, pts, cl, len: cl[cl.length - 1], conf: new Set(), span: {}, ...o }); };
for (const n of nodes) {
  if (n.link) { const I = dedges.filter(d => d.ok && d.b === n), O = dedges.filter(d => d.ok && d.a === n); for (const i of I) for (const o of O) { const p = lanePos(i, i.laneLen), q = lanePos(o, 0); addConn(n, i, o, 0, [[p.x, p.z], [q.x, q.z]], { link: true, dOff: i.kind === 'ramp' ? 3.6 : o.kind === 'ramp' ? -3.6 : 0, exit: o.kind === 'ramp', merge: i.kind === 'ramp' }); } continue; }
  for (const ai of n.arms) if (ai && ai.in.ok) for (const ao of n.arms) if (ao && (ao !== ai || n.round) && ao.out.ok) {
    const din = ai.in, dout = ao.out, mov = (dout.hs - din.he + 4) % 4, pts = [], ix = DX[din.he], iz = DZ[din.he], ox = DX[dout.hs], oz = DZ[dout.hs];
    const P = t => [n.x - ix * t - iz * LANE, n.z - iz * t + ix * LANE], p0 = P(ai.sl), p2 = [n.x + ox * n.J - oz * LANE, n.z + oz * n.J + ox * LANE]; pts.push(p0);
    if (n.round) { // im Kreis gegen den Uhrzeigersinn
      const be = .66, end = { 1: Math.PI / 2, 0: Math.PI, 3: Math.PI * 1.5, 2: Math.PI * 2 }[mov] - be, C = (q, r = RND.mid) => [n.x + (-ix * Math.cos(q) - iz * Math.sin(q)) * r, n.z + (-iz * Math.cos(q) + ix * Math.sin(q)) * r], T = q => [ix * Math.sin(q) - iz * Math.cos(q), iz * Math.sin(q) + ix * Math.cos(q)];
      const bez = (a, b, c) => { for (let k = 1; k <= 6; k++) { const t = k / 6, u = 1 - t; pts.push([u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]); } };
      const c0 = C(be), t0 = T(be); bez(p0, [c0[0] - t0[0] * 3.4, c0[1] - t0[1] * 3.4], c0); const m = Math.max(2, Math.ceil((end - be) / .16)); for (let k = 1; k <= m; k++) pts.push(C(lerp(be, end, k / m))); const c1 = C(end), t1 = T(end); bez(c1, [c1[0] + t1[0] * 3.4, c1[1] + t1[1] * 3.4], p2);
    } else {
      const p1 = P(J), pc = mov === 0 ? [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2] : ix !== 0 ? [p2[0], p1[1]] : [p1[0], p2[1]];
      for (let k = 0; k <= 14; k++) { const t = k / 14, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; pts.push([a * p1[0] + b * pc[0] + c * p2[0], a * p1[1] + b * pc[1] + c * p2[1]]); }
    }
    addConn(n, din, dout, mov, pts);
  }
  for (const a of n.conns) for (const b of n.conns) if (a.id !== b.id && a.in !== b.in) {
    let s0 = 1e9, s1 = -1; b.pts.forEach((q, i) => { for (const p of a.pts) if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 2.6) { s0 = Math.min(s0, b.cl[i]); s1 = Math.max(s1, b.cl[i]); break; } });
    if (s1 >= 0) { a.conf.add(b.id); b.conf.add(a.id); a.span[b.id] = [s0, s1]; }
  }
}
for (const d of dedges) d.next = d.b.conns.filter(c => c.in === d);
function connPos(c, s, out = {}, off = 0) {
  s = clamp(s, 0, c.len); let k = 1; while (k < c.cl.length - 1 && c.cl[k] < s) k++;
  const t = (s - c.cl[k - 1]) / ((c.cl[k] - c.cl[k - 1]) || 1), p = c.pts[k - 1], q = c.pts[k]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, fx = (q[0] - p[0]) / l, fz = (q[1] - p[1]) / l;
  out.x = lerp(p[0], q[0], t) - fz * off; out.z = lerp(p[1], q[1], t) + fx * off; out.y = c.node.y; out.sl = 0; out.h = Math.atan2(-fx, -fz); return out;
}
// ---- Wie schnell kann man hier vernünftig fahren? Kurven und Schilder, mit Vorausschau beim Bremsen
for (const d of dedges) {
  const st = 5, n = Math.ceil(d.len / st) + 1, c = d.cap = new Float32Array(n), a = {}, b = {}, L = [];
  for (let i = 0; i < n; i++) { const t = Math.min(i * st, d.len); let v = limAt(d, t) / 3.6; if (d.kind !== 'city') { pose(d, clamp(t - 7, 0, d.len), 0, a); pose(d, clamp(t + 7, 0, d.len), 0, b); const k = Math.abs(angDiff(b.h, a.h)) / 14; if (k > .002) v = Math.min(v, Math.sqrt(3.1 / k)); L.push(k); } c[i] = v; }
  for (let i = n - 2; i >= 0; i--) c[i] = Math.min(c[i], Math.sqrt(c[i + 1] ** 2 + 2 * 2.1 * st)); d.curv = L;
}
const capAt = (d, t) => d.cap[clamp(Math.ceil(t / 5), 0, d.cap.length - 1)];
// Durchgezogene Linie und Überholverbot in engen Kurven
for (const e of edges) if (e.kind === 'land' && e.cls !== 'play') { const k = e.fw.curv; let a = null; for (let i = 0; i <= k.length; i++) { const on = i < k.length && k[i] > .0145; if (on && a == null) a = i * 5 - 22; if (!on && a != null) { let on2 = false; for (let j = i; j < Math.min(k.length, i + 12); j++) if (k[j] > .0145) on2 = true; if (!on2) { e.solid.push([Math.max(0, a), i * 5 + 12]); a = null; } } } if (e.bridge || e.noBike) e.solid = [[0, e.len]]; }
// Ampelphasen. Von zwei Gegenrichtungen wird die eine LV Sekunden früher grün, die andere bleibt so lange länger grün.
// So kommen Linksabbieger in jedem Umlauf einmal ohne Gegenverkehr weg
const LG = 8, LV = 5, LY = 2.5, LR = 1.6, LRY = 1.1, LHALF = LV + LG + LY + LR + LRY;
function lightState(n, h, T) { // h = Richtung, in die man fährt
  const t = (T + n.lightT + (h % 2 ? LHALF : 0) + (h > 1 ? 2 * LHALF - LV : 0)) % (2 * LHALF);
  if (t < LG) return 'g'; if (t < LG + LY) return 'y'; if (t > 2 * LHALF - LRY) return 'ry'; return 'r';
}
// Wer hat Vorfahrt? true, wenn B vor A fahren darf
const rank = { main: 1, yield: 0, stop: 0, rvl: 0, light: 0, free: 1, play: -1, round: 0, merge: 0, link: 1 };
function hasPrio(cB, cA) {
  const a = cA.in.endCtrl, b = cB.in.endCtrl; if (a === 'round') return false; // hier zählt nur, wer schon im Kreis ist
  if (rank[b] !== rank[a]) return rank[b] > rank[a];
  const rel = (cB.in.he - cA.in.he + 4) % 4; // 2: Gegenverkehr, 3: kommt von rechts, 1: von links
  if (rel === 2) return cA.mov === 3 && cB.mov !== 3;
  if (a === 'main') return rel === 3 && cA.mov === 3; // abknickende Fälle kommen nur beim Linksabbiegen vor
  return rel === 3 && a !== 'light';
}
// ---------------------------------------------------------------- Lage auf der Straße
function project(e, x, z, r = {}) { // nächster Punkt auf der Mittellinie
  const P = e.pts; let best = 1e9; for (let k = 0; k < P.length - 1; k++) { const a = P[k], b = P[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz; let t = ((x - a[0]) * dx + (z - a[1]) * dz) / L2; if (t < 0) { if (k === 0 && t < -.02) continue; t = 0; } if (t > 1) { if (k === P.length - 2 && t > 1.02) continue; t = 1; } const px = a[0] + dx * t, pz = a[1] + dz * t, q = (x - px) ** 2 + (z - pz) ** 2; if (q < best) { best = q; const l = Math.sqrt(L2), nt = ((x - a[0]) * dx + (z - a[1]) * dz) / L2; r.along = e.cl[k] + l * clamp(nt, 0, 1); r.lat = ((x - px) * -dz + (z - pz) * dx) / l; r.y = lerp(a[2], b[2], t); r.sl = (b[2] - a[2]) / l; r.fx = dx / l; r.fz = dz / l; } }
  r.d = Math.sqrt(best); return r;
}
const _pr = {};
function locate(x, z, y = null) { // nächste Straße, Kreuzungsbereich, Fahrbahn ja/nein. y trennt Brücke und Straße darunter
  const r = { edge: null, along: 0, lat: 0, node: null, road: false, y: 0, sl: 0, fx: 0, fz: 1 }; let best = 1e9; const lvl = q => y == null || Math.abs(q - y) < 3.2;
  for (const n of nodes) { if (n.link) continue; const ax = x - n.x, az = z - n.z, dx = Math.abs(ax), dz = Math.abs(az); if (dx < n.J && dz < n.J && lvl(n.y)) { r.node = n; r.y = n.y;
      if (n.round) { const q = Math.hypot(dx, dz); if (q > RND.in - .3 && q < RND.out + .5) r.road = true; else if (q >= RND.out && ((dx < HALF + 2 && n.arms[az < 0 ? 0 : 2]) || (dz < HALF + 2 && n.arms[ax > 0 ? 1 : 3]))) r.road = true; else r.isle = q <= RND.in; continue; }
      const w = 7.0; if ((dx < HALF + .4 && (dz < HALF + .4 || n.arms[az < 0 ? 0 : 2])) || (dz < HALF + .4 && n.arms[ax > 0 ? 1 : 3]) || (dx < w && dz < w && n.arms[az < 0 ? 0 : 2] && n.arms[ax > 0 ? 1 : 3])) r.road = true; } }
  for (const e of edges) {
    const b = e.bb; if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) continue; const p = project(e, x, z, _pr); if (p.d > 40 || (Math.abs(p.lat) < p.d - .5) || !lvl(p.y)) continue;
    const q = e.kind === 'bahn' ? Math.min(Math.abs(p.lat - 1.8), Math.abs(p.lat + 1.8)) : e.kind === 'ramp' ? Math.abs(p.lat - LANE) : Math.abs(p.lat);
    if (q < best) { best = q; r.edge = e; r.along = p.along; r.lat = p.lat; r.fx = p.fx; r.fz = p.fz; if (!r.node) { r.y = p.y; r.sl = p.sl; } }
    if (p.lat > e.wl - .4 && p.lat < e.wr + .4) r.road = true;
  }
  if (!r.road) for (const t of targets) if (Math.abs((x - t.bay.x) * t.fx + (z - t.bay.z) * t.fz) < t.bay.L / 2 + 1.5 && Math.abs((x - t.bay.x) * t.rx + (z - t.bay.z) * t.rz) < 1.9) { r.road = true; r.bay = t; }
  return r;
}
// Bahnübergänge
for (const e of edges) if (e.kind === 'city' || e.kind === 'land') for (let k = 1; k < e.pts.length; k++) { const a = e.pts[k - 1], b = e.pts[k]; if ((a[1] - RAIL.z) * (b[1] - RAIL.z) < 0) { const t = (RAIL.z - a[1]) / (b[1] - a[1]), x = lerp(a[0], b[0], t); if (x > RAIL.x0 && x < RAIL.x1) e.rail = { at: lerp(e.cl[k - 1], e.cl[k], t) }; } }
// ---------------------------------------------------------------- Ziele
const targets = [
  ['eis', 'Eisdiele', 'zur Eisdiele', 'h2,2', 3], ['pizza', 'Pizzeria', 'zur Pizzeria', 'v4,2', 2], ['schule', 'Schule', 'zur Schule', 'v2,1', 2],
  ['feuer', 'Feuerwehr', 'zur Feuerwehr', 'v3,0', 2], ['klinik', 'Krankenhaus', 'zum Krankenhaus', 'v6,0', 0], ['buch', 'Bibliothek', 'zur Bibliothek', 'h0,3', 3],
  ['kino', 'Kino', 'zum Kino', 'h4,2', 3], ['spiel', 'Spielzeugladen', 'zum Spielzeugladen', 'h0,4', 3], ['bad', 'Schwimmbad', 'zum Schwimmbad', 'v6,4', 0],
  ['bahn', 'Bahnhof', 'zum Bahnhof', 'h3,5', 3], ['zoo', 'Zoo', 'zum Zoo', 'v0,0', 2], ['sport', 'Fußballstadion', 'zum Fußballstadion', 'h1,5', 1],
  ['rathaus', 'Rathaus', 'zum Rathaus', 'h3,0', 3], ['werk', 'Werkstatt', 'zur Werkstatt', 'h2,4', 1], ['kiga', 'Kindergarten', 'zum Kindergarten', 'h6,1', 1],
  ['hof', 'Bauernhof', 'zum Bauernhof', 'G4', 3], ['see', 'Badesee', 'zum Badesee', 'G3', 2], ['burg', 'Burg', 'zur Burg', 'G1', 1],
  ['muehle', 'Windmühle', 'zur Windmühle', 'G1', 3], ['kletter', 'Kletterwald', 'zum Kletterwald', 'G6', 0], ['flug', 'Flugplatz', 'zum Flugplatz', 'H1', 3], ['stern', 'Sternwarte', 'zur Sternwarte', 'H4', 3], ['wild', 'Wildpark', 'zum Wildpark', 'H4', 0],
  ['park', 'Freizeitpark', 'zum Freizeitpark', 'H3', 3], ['baeck', 'Dorfbäckerei', 'zur Dorfbäckerei', 'H3', 1], ['camp', 'Campingplatz', 'zum Campingplatz', 'H2', 2], ['reit', 'Reiterhof', 'zum Reiterhof', 'H2', 1],
  ['dorf', 'Dorfgasthof', 'zum Dorfgasthof', 'GV', 1, [-255, -430]],
].map(([id, name, zu, ek, h, at]) => { if (LANDORT[id]) at = LANDORT[id].slice(1, 3);
  const e = edgeByKey[ek]; if (!e) throw new Error('Kante fehlt ' + ek); let d = e.fw.h === h ? e.fw : e.bw, t0 = d.len / 2; if (at) { const p = project(e, ...at); d = Math.round(p.fx) === DX[h] && Math.round(p.fz) === DZ[h] ? e.fw : e.bw; t0 = d.fwd ? p.along : e.len - p.along; }
  if (!at && d.h !== h) throw new Error('Ziel quer zur Straße ' + id); if (!d.ok) throw new Error('Ziel gegen Einbahnstraße ' + id); const c = pose(d, t0, 0);
  const t = { id, name, zu, d, edge: e, h, land: !!at, y: c.y, fx: DX[h], fz: DZ[h], rx: -DZ[h], rz: DX[h], at: t0 };
  t.bay = { L: 13, x: c.x + t.rx * (HALF + 1.45), z: c.z + t.rz * (HALF + 1.45) }; d.target = t; return t;
});
// Wegweiser: Kante -> Beschriftung in Richtung der Kante, gegen die Richtung
const WEG = { LN: ['bahn', 'stadt'], LE: ['bahn', 'stadt'], LS: ['bahn', 'stadt'], LW: ['bahn', 'stadt'], LB: [null, 'stadt'], LO: [null, 'stadt'], LNi: ['bahn'], LEi: ['bahn'], LSi: ['bahn'], LWi: ['bahn'], G1: ['burg', 'muehle'], G3: ['see', 'see'], G4: ['hof', 'hof'], G6: ['kletter'], G7: [null, 'dorf'],
  LNix: ['stern', 'stadt'], LEix: ['camp', 'stadt'], LSix: ['park', 'stadt'], LWix: ['wild', 'stadt'], SN: ['stern', 'stadt'], SE: ['camp', 'stadt'], SS: ['park', 'stadt'], SW: ['wild', 'stadt'], H1: ['flug', 'flug'], H2: ['camp', 'reit'], H3: ['park', 'dorf2'], H4: ['wild', 'stern'] };
const wegAn = q => { const K = []; if (q.kind === 'land' && q.cls !== 'play' && q.ok && !q.b.city && q.len > 90) for (const o of q.b.arms) if (o && o.edge !== q.edge && o.out.ok && WEG[o.edge.key]) { const g = WEG[o.edge.key][o.out.fwd ? 0 : 1], m = (o.h - q.he + 4) % 4; if (g) K.push(['weg_' + g + m, m]); } return K.sort((a, b) => a[1] - b[1]).map(k => k[0]); };
const targetById = Object.fromEntries(targets.map(t => [t.id, t]));
// ---------------------------------------------------------------- Navigation
let bahnBonus = 1; // kleiner als 1: das Navi fährt lieber über die Autobahn
const edgeCost = d => d.len / Math.max(1.6, limAt(d, d.len / 2) / 3.6 * .85) * (d.kind === 'bahn' ? bahnBonus : 1), connCost = c => c.link ? 0 : (c.len / 6 + (c.mov === 3 ? 2 : c.mov === 1 ? 1 : c.mov === 2 ? 25 : 0) + 1.5);
function findRoute(from, s, target) { // Folge gerichteter Kanten, schnellster Weg
  const goalS = target.at - from.sJ; if (from === target.d && s < goalS + 4) return [from];
  const dist = new Map(), prev = new Map(), open = [];
  for (const c of from.next) { const g = connCost(c) + edgeCost(c.out); if (g < (dist.get(c.out) ?? 1e9)) { if (!dist.has(c.out)) open.push(c.out); dist.set(c.out, g); prev.set(c.out, null); } }
  while (open.length) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (dist.get(open[i]) < dist.get(open[bi])) bi = i;
    const d = open.splice(bi, 1)[0]; if (d === target.d) { const r = [d]; let p = prev.get(d); while (p) { r.unshift(p); p = prev.get(p); } r.unshift(from); return r; }
    for (const c of d.next) { const g = dist.get(d) + edgeCost(c.out) + connCost(c); if (g < (dist.get(c.out) ?? 1e9)) { if (!dist.has(c.out)) open.push(c.out); dist.set(c.out, g); prev.set(c.out, d); } }
  }
  return null;
}
function routeLen(r, s, target) { if (r.length === 1) return Math.max(0, target.at - r[0].sJ - s); let L = r[0].len - r[0].sJ - s; for (let i = 1; i < r.length - 1; i++) L += r[i].len; return Math.max(0, L + target.at); }
