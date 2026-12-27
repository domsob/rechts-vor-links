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
class GB {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.base = null; }
  add(geo, col, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, o = {}) {
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));
    if (this.base) _m.premultiply(this.base);
    _n3.getNormalMatrix(_m);
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, I = geo.index;
    const cnt = I ? I.count : P.count; _c.set(col); const { r, g, b } = _c;
    const sh = o.shade; // unten etwas dunkler, wirkt wie weicher Schatten
    for (let k = 0; k < cnt; k++) {
      const i = I ? I.getX(k) : k;
      _v.fromBufferAttribute(P, i); const ly = _v.y; _v.applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, i).applyMatrix3(_n3).normalize(); this.n.push(_v.x, _v.y, _v.z);
      const f = sh ? lerp(sh, 1, clamp(ly + .5, 0, 1)) : 1; this.c.push(r * f, g * f, b * f);
      if (o.uv) { const w = o.uv; this.u.push(lerp(w[0], w[2], U.getX(i)), lerp(w[1], w[3], U.getY(i))); } else this.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
    }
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
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    return g;
  }
  mesh(mat, cast = true, recv = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
}

// ---------------------------------------------------------------- Straßennetz
const HALF = 4.2, LANE = 2.1, SW = 4.6, RAD = 5, J = HALF + RAD;
const SL_LIGHT = 14, SL_STD = 10.6;
const DX = [0, 1, 0, -1], DZ = [-1, 0, 1, 0]; // Richtung 0=Nord 1=Ost 2=Süd 3=West
const X = [-285, -190, -95, 0, 92, 188, 285], Z = [-228, -146, -64, 20, 112, 202];
const NX = X.length, NZ = Z.length, RIV0 = 52, RIV1 = 80;
const mainCol = new Set([0, 3, 6]), mainRow = new Set([0, 2, 5]);
const removed = new Set(['v1,3', 'v2,3', 'v4,3', 'v5,0', 'h1,1', 'v2,4']);
const lightOverride = new Set(['3,3', '5,2', '1,2', '3,4']);
const stopNodes = new Set(['4,2', '0,3', '2,0', '6,1', '5,5']);
// Einbahnstraßen: Kante -> erlaubte Richtung
const oneWay = { 'v1,1': 0, 'v4,1': 2, 'h3,1': 3, 'h4,3': 1, 'h1,3': 3, 'v4,4': 0 };
const zebraEdges = { 'h0,2': .5, 'h3,2': .36, 'v3,2': .42, 'v0,1': .5, 'h5,3': .5, 'h3,4': .55, 'h1,0': .62, 'v5,1': .5, 'h4,5': .4, 'v6,2': .5 };

const nodes = [], dedges = [], edges = [];
const nid = (i, j) => j * NX + i;
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) nodes.push({ id: nid(i, j), i, j, x: X[i], z: Z[j], arms: [null, null, null, null], conns: [], key: i + ',' + j });
function mkEdge(key, a, b, h, cls) {
  const len = Math.abs(a.x - b.x) + Math.abs(a.z - b.z), limit = cls === 'main' ? 50 : 30, ow = oneWay[key];
  const e = { key, a, b, h, len, cls, limit, ow, zebra: null };
  const mk = (p, q, hd) => { const d = { id: dedges.length, a: p, b: q, h: hd, len, cls, limit, edge: e, ok: ow == null || ow === hd, fx: DX[hd], fz: DZ[hd] }; d.rx = -d.fz; d.rz = d.fx; dedges.push(d); return d; };
  e.fw = mk(a, b, h); e.bw = mk(b, a, (h + 2) % 4); e.fw.rev = e.bw; e.bw.rev = e.fw;
  a.arms[h] = { h, out: e.fw, in: e.bw, edge: e }; b.arms[(h + 2) % 4] = { h: (h + 2) % 4, out: e.bw, in: e.fw, edge: e };
  if (zebraEdges[key] != null) e.zebra = zebraEdges[key];
  edges.push(e); return e;
}
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
  if (i < NX - 1 && !removed.has('h' + i + ',' + j)) mkEdge('h' + i + ',' + j, nodes[nid(i, j)], nodes[nid(i + 1, j)], 1, mainRow.has(j) ? 'main' : 'side');
  if (j < NZ - 1 && !removed.has('v' + i + ',' + j)) mkEdge('v' + i + ',' + j, nodes[nid(i, j)], nodes[nid(i, j + 1)], 2, mainCol.has(i) ? 'main' : 'side');
}
const edgeByKey = Object.fromEntries(edges.map(e => [e.key, e]));
for (const n of nodes) {
  const A = n.arms.filter(Boolean), mains = A.filter(a => a.edge.cls === 'main').length;
  n.type = A.length <= 2 ? 'free' : (mains === A.length || lightOverride.has(n.key)) ? 'light' : mains ? 'prio' : 'rvl';
  for (const a of A) {
    a.ctrl = n.type === 'free' ? 'free' : n.type === 'light' ? 'light' : n.type === 'rvl' ? 'rvl' : a.edge.cls === 'main' ? 'main' : stopNodes.has(n.key) ? 'stop' : 'yield';
    a.sl = a.ctrl === 'light' ? SL_LIGHT : a.ctrl === 'free' ? J : SL_STD;
    a.in.endCtrl = a.ctrl; a.in.endArm = a; a.in.laneLen = a.in.len - J - a.sl; a.in.sl = a.sl;
  }
  n.lightT = (n.i * 7 + n.j * 5) % 13;
}
function lanePos(d, s, out = {}) { out.x = d.a.x + d.fx * (J + s) + d.rx * LANE; out.z = d.a.z + d.fz * (J + s) + d.rz * LANE; out.h = -d.h * Math.PI / 2; return out; }
// Verbindungen über Kreuzungen
for (const n of nodes) {
  for (const ai of n.arms) if (ai && ai.in.ok) for (const ao of n.arms) if (ao && ao !== ai && ao.out.ok) {
    const din = ai.in, dout = ao.out, mov = (dout.h - din.h + 4) % 4, pts = [];
    const P = t => [n.x - din.fx * t + din.rx * LANE, n.z - din.fz * t + din.rz * LANE];
    const p0 = P(ai.sl), p1 = P(J), p2 = [n.x + dout.fx * J + dout.rx * LANE, n.z + dout.fz * J + dout.rz * LANE];
    pts.push(p0); const pc = mov === 0 ? [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2] : din.fx !== 0 ? [p2[0], p1[1]] : [p1[0], p2[1]];
    for (let k = 0; k <= 14; k++) { const t = k / 14, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; pts.push([a * p1[0] + b * pc[0] + c * p2[0], a * p1[1] + b * pc[1] + c * p2[1]]); }
    const cl = [0]; for (let k = 1; k < pts.length; k++) cl.push(cl[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    n.conns.push({ id: n.conns.length, node: n, in: din, out: dout, mov, pts, cl, len: cl[cl.length - 1], conf: new Set() });
  }
  for (const a of n.conns) for (const b of n.conns) if (a.id < b.id && a.in !== b.in) {
    let m = 1e9; for (const p of a.pts) for (const q of b.pts) m = Math.min(m, Math.hypot(p[0] - q[0], p[1] - q[1]));
    if (m < 2.6) { a.conf.add(b.id); b.conf.add(a.id); }
  }
}
for (const d of dedges) d.next = d.b.conns.filter(c => c.in === d);
function connPos(c, s, out = {}) {
  s = clamp(s, 0, c.len); let k = 1; while (k < c.cl.length - 1 && c.cl[k] < s) k++;
  const t = (s - c.cl[k - 1]) / ((c.cl[k] - c.cl[k - 1]) || 1), p = c.pts[k - 1], q = c.pts[k];
  out.x = lerp(p[0], q[0], t); out.z = lerp(p[1], q[1], t); out.h = Math.atan2(-(q[0] - p[0]), -(q[1] - p[1])); return out;
}
// Ampelphasen
const LG = 10, LY = 2.5, LR = 1.6, LRY = 1.1, LHALF = LG + LY + LR + LRY;
function lightState(n, h, T) { // h = Richtung des Arms
  const g = h % 2; let t = (T + n.lightT + (g ? LHALF : 0)) % (2 * LHALF);
  if (t < LG) return 'g'; if (t < LG + LY) return 'y'; if (t > 2 * LHALF - LRY) return 'ry'; return 'r';
}
// Wer hat Vorfahrt? true, wenn B vor A fahren darf
const rank = { main: 1, yield: 0, stop: 0, rvl: 0, light: 0, free: 1 };
function hasPrio(cB, cA) {
  const a = cA.in.endCtrl, b = cB.in.endCtrl;
  if (rank[b] !== rank[a]) return rank[b] > rank[a];
  const rel = (cB.in.h - cA.in.h + 4) % 4; // 2: Gegenverkehr, 3: kommt von rechts, 1: von links
  if (rel === 2) return cA.mov === 3 && cB.mov !== 3;
  return rel === 3 && a !== 'light';
}
// ---------------------------------------------------------------- Lage auf der Straße
function locate(x, z) { // nächste Straße, Kreuzungsbereich, Fahrbahn ja/nein
  const r = { edge: null, along: 0, lat: 0, node: null, road: false }; let best = 1e9;
  for (const n of nodes) { const dx = Math.abs(x - n.x), dz = Math.abs(z - n.z); if (dx < J && dz < J) { r.node = n; const w = 7.0; 
      if ((dx < HALF + .4 && (dz < HALF + .4 || n.arms[z < n.z ? 0 : 2])) || (dz < HALF + .4 && n.arms[x > n.x ? 1 : 3]) || (dx < w && dz < w && n.arms[z < n.z ? 0 : 2] && n.arms[x > n.x ? 1 : 3])) r.road = true; } }
  for (const e of edges) {
    const d = e.fw, ax = x - e.a.x, az = z - e.a.z, al = ax * d.fx + az * d.fz, la = ax * d.rx + az * d.rz;
    if (al < 0 || al > e.len) continue; const q = Math.abs(la);
    if (q < best) { best = q; r.edge = e; r.along = al; r.lat = la; }
  }
  if (best < HALF + .4) r.road = true;
  if (!r.road) for (const t of targets) if (Math.abs((x - t.bay.x) * t.fx + (z - t.bay.z) * t.fz) < t.bay.L / 2 + 1.5 && Math.abs((x - t.bay.x) * t.rx + (z - t.bay.z) * t.rz) < 1.9) { r.road = true; r.bay = t; }
  return r;
}
// ---------------------------------------------------------------- Ziele
const targets = [
  ['eis', 'Eisdiele', 'zur Eisdiele', 'h2,2', 2], ['pizza', 'Pizzeria', 'zur Pizzeria', 'v4,2', 2], ['schule', 'Schule', 'zur Schule', 'v2,1', 2],
  ['feuer', 'Feuerwehr', 'zur Feuerwehr', 'v3,0', 2], ['klinik', 'Krankenhaus', 'zum Krankenhaus', 'v6,0', 0], ['buch', 'Bibliothek', 'zur Bibliothek', 'h0,3', 3],
  ['kino', 'Kino', 'zum Kino', 'h4,2', 3], ['spiel', 'Spielzeugladen', 'zum Spielzeugladen', 'h0,4', 3], ['bad', 'Schwimmbad', 'zum Schwimmbad', 'v6,4', 0],
  ['bahn', 'Bahnhof', 'zum Bahnhof', 'h3,5', 3], ['zoo', 'Zoo', 'zum Zoo', 'v0,0', 2], ['sport', 'Fußballstadion', 'zum Fußballstadion', 'h1,5', 1],
  ['rathaus', 'Rathaus', 'zum Rathaus', 'h3,0', 3], ['werk', 'Werkstatt', 'zur Werkstatt', 'h2,4', 1],
].map(([id, name, zu, ek, h]) => {
  const e = edgeByKey[ek]; if (!e) throw new Error('Kante fehlt ' + ek); const d = e.fw.h === h ? e.fw : e.bw;
  if (!d.ok) throw new Error('Ziel gegen Einbahnstraße ' + id);
  const t = { id, name, zu, d, edge: e, fx: d.fx, fz: d.fz, rx: d.rx, rz: d.rz, at: d.len / 2 };
  t.bay = { L: 13, x: d.a.x + d.fx * t.at + d.rx * (HALF + 1.45), z: d.a.z + d.fz * t.at + d.rz * (HALF + 1.45) };
  d.target = t; return t;
});
const targetById = Object.fromEntries(targets.map(t => [t.id, t]));
// ---------------------------------------------------------------- Navigation
function findRoute(from, s, target) { // Folge gerichteter Kanten
  const goalS = target.at - J; if (from === target.d && s < goalS + 4) return [from];
  const dist = new Map(), prev = new Map(), open = []; 
  for (const c of from.next) { const g = c.len + (c.mov === 3 ? 12 : c.mov === 1 ? 5 : 0); if (g < (dist.get(c.out) ?? 1e9)) { dist.set(c.out, g); prev.set(c.out, null); open.push(c.out); } }
  while (open.length) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (dist.get(open[i]) < dist.get(open[bi])) bi = i;
    const d = open.splice(bi, 1)[0]; if (d === target.d) { const r = [d]; let p = prev.get(d); while (p) { r.unshift(p); p = prev.get(p); } r.unshift(from); return r; }
    for (const c of d.next) { const g = dist.get(d) + d.len + c.len + (c.mov === 3 ? 12 : c.mov === 1 ? 5 : 0); if (g < (dist.get(c.out) ?? 1e9)) { if (!dist.has(c.out)) open.push(c.out); dist.set(c.out, g); prev.set(c.out, d); } }
  }
  return null;
}
function routeLen(r, s, target) { if (r.length === 1) return Math.max(0, target.at - J - s); let L = r[0].len - J - s; for (let i = 1; i < r.length - 1; i++) L += r[i].len; return Math.max(0, L + target.at); }
