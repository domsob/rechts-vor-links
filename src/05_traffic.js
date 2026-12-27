// ---------------------------------------------------------------- Verkehr
const Traffic = { cars: [], T: 0 };
const kmh = v => v * 3.6, ms = k => k / 3.6;
const AI_COLORS = ['#e8e4da', '#5a83a8', '#c94f4f', '#e0b34c', '#5f9e7a', '#7d8790', '#b3c7d6', '#d98a5b', '#8c6fae', '#3d4a5a'];
const KINDS = { car: { v: 60, rad: .91 }, truck: { v: 22.5, rad: 1.2 }, tractor: { v: 7.6, rad: 1 }, bike: { v: 4.7, rad: .35 } };
function buildTraffic(scene, n) {
  const R = rng(31), ty = ['mini', 'kombi', 'mini', 'suv', 'bulli', 'kombi', 'sport']; const byR = {}; const add = (kind, car, L, off = 0) => { scene.add(car.group); car.group.rotation.order = 'YXZ'; const i = Traffic.cars.length, m = Math.max(.01, L / 2 - 1), k = Math.max(1, Math.ceil(m / 1.2)), js = kind === 'bike' ? [-.5, .5] : Array.from({ length: k + 1 }, (_, q) => lerp(-m, m, q / k)); Traffic.cars.push({ i, kind, car, L, js, base: off, off, offT: off, x: 0, y: 0, z: 0, h: 0, v: 0, roll: 0, temper: kind === 'car' ? .8 + R() * .22 : .92 + R() * .12, wait: 0, blinkT: 0 }); return i; };
  for (let i = 0; i < n; i++) {
    const type = i === 0 ? 'kombi' : i === 1 ? 'kombi' : ty[Math.floor(R() * ty.length)], sp = i === 0 ? 'police' : i === 1 ? 'taxi' : null;
    const car = buildCar({ ...DEFAULT_CFG, type, color: i === 0 ? '#f2f5f7' : i === 1 ? '#f5ecc8' : AI_COLORS[i % AI_COLORS.length], rimColor: '#c5ccd2' }, { ai: true, special: sp, noWheels: true });
    const k = car.T.R; (byR[k] = byR[k] || []).push(add('car', car, car.T.L));
  }
  for (let k = 0; k < 5; k++) add('truck', buildTruck(k), 10.4); for (let k = 0; k < 3; k++) add('tractor', buildTractor(k), 4.6); for (let k = 0; k < 12; k++) add('bike', buildBike(k), 1.8, 1.3);
  Traffic.wheels = Object.entries(byR).map(([r, ids]) => { const im = new THREE.InstancedMesh(wheelGeo(+r, 'stahl', '#cdd4da', 'normal'), carMats.wheel, ids.length * 4); im.frustumCulled = false; im.castShadow = false; scene.add(im); return { im, ids }; });
  for (const c of Traffic.cars) respawn(c, null);
}
// Lkw meiden Nebenstraßen, Bahnübergänge ohne genug Platz bis zur Ampel dahinter und Straßen, die nur dorthin führen
const lkwOk = d => d.ok && d.cls !== 'play' && !(d.kind === 'city' && d.cls === 'side') && !(d.edge.rail && d.endCtrl === 'light' && d.laneLen + d.sJ - railLine(d) - 2 * RAIL.half < 11);
const lkwWeg = d => d.lkw ??= lkwOk(d) && (d.kind !== 'city' || d.next.some(n => n.mov !== 2 && lkwOk(n.out)));
const mayUse = (c, d) => d.ok && (c.kind === 'car' ? true : c.kind === 'truck' ? lkwWeg(d) : !d.edge.noBike && !(c.kind === 'tractor' && d.kind === 'city'));
function setLane(c, d, s) {
  c.d = d; c.s = s; c.conn = null; c.tail = null; c.commit = false; c.stopped = false; c.wait = 0; let w = 0; const L = d.next.map(n => { const q = n.mov === 2 ? 0 : !mayUse(c, n.out) ? (n.out.ok && !['bike', 'tractor'].includes(c.kind) ? .0001 : 0) : n.exit ? .4 : n.out.cls === 'play' ? .25 : 1; w += q; return q; });
  if (!w) { c.next = d.next.find(n => n.mov !== 2) || d.next[0]; c.lost = true; return; } let r = Math.random() * w, i = 0; while (i < L.length - 1 && (r -= L[i]) > 0) i++; while (!L[i]) i--; c.next = d.next[i]; c.lost = false;
}
const spawnEdges = {};
function respawn(c, avoid) { // neu einsetzen, mit Spieler immer in seiner weiteren Umgebung
  const E = spawnEdges[c.kind] || (spawnEdges[c.kind] = (() => { const L = dedges.filter(d => mayUse(c, d) && d.cls !== 'play' && d.laneLen > 24 && (c.kind !== 'truck' || d.kind !== 'ramp')); let t = 0; const cum = L.map(d => t += d.laneLen * (d.kind === 'bahn' ? 1.5 : 1)); return { L, cum, t }; })());
  for (let k = 0; k < 260; k++) {
    const u = Math.random() * E.t; let a = 0, b = E.L.length - 1; while (a < b) { const m = a + b >> 1; if (E.cum[m] < u) a = m + 1; else b = m; } const d = E.L[a], s = 4 + Math.random() * (d.laneLen - 12), p = lanePos(d, s, {}, c.base); if (d.edge.rail && Math.abs(p.z - RAIL.z) < c.L / 2 + 7) continue;
    if (avoid) { const dx = p.x - avoid.x, dz = p.z - avoid.z, q = Math.hypot(dx, dz), front = -dx * Math.sin(avoid.h) - dz * Math.cos(avoid.h) > 0; if (q < (k > 230 ? 60 : inCity(avoid.x, avoid.z) ? 100 : front ? 250 : 110) || q > (k < 200 ? 430 : 900)) continue; }
    if (Traffic.cars.some(o => o !== c && o.d && Math.hypot(o.x - p.x, o.z - p.z) < 9 + (o.L + c.L) / 2)) continue;
    setLane(c, d, s); c.off = c.offT = c.base; c.v = Math.min(capAt(d, d.sJ + s), KINDS[c.kind].v) * .7; c.x = p.x; c.y = p.y; c.z = p.z; c.h = p.h; return;
  }
}
// Position auf dem Weg des Autos, a Meter voraus
const _po = {};
function pathAhead(c, a, out, off = c.off) {
  if (!c.conn) { const s = c.s + a; if (s <= c.d.laneLen) return lanePos(c.d, s, out, off); const n = c.next, r = s - c.d.laneLen; if (n.link) return lanePos(n.out, r, out, off + n.dOff * Math.max(0, 1 - r / 45)); if (r <= n.len) return connPos(n, r, out, off); return r - n.len > n.out.laneLen ? null : lanePos(n.out, r - n.len, out, off); }
  const r = c.cs + a; if (r <= c.conn.len) return connPos(c.conn, r, out, off); return r - c.conn.len > c.conn.out.laneLen ? null : lanePos(c.conn.out, r - c.conn.len, out, off);
}
function polyDist(conn, x, z, from = 0) { let m = 1e9; conn.pts.forEach((p, i) => { if (conn.cl[i] >= from) m = Math.min(m, Math.hypot(p[0] - x, p[1] - z)); }); return m; }
// Darf Fahrzeug me jetzt in die Kreuzung einfahren? Gibt '' oder den Grund fürs Warten zurück
function denyReason(me, conn, dist) {
  const d = me.d, n = d.b, ctrl = d.endCtrl;
  if (ctrl === 'light') { const s = lightState(n, d.he, Traffic.T); if (s === 'g') me.yKey = null; else if (s !== 'y') return 'light'; else { if (me.yKey !== d.id) { me.yKey = d.id; me.yGo = dist < me.v * me.v / 9 || (me.kind && conn.mov === 3 && me.wait > 3); } if (!me.yGo) return 'light'; } } // bei Gelb einmal entscheiden
  if (ctrl === 'stop' && !me.stopped) return 'stop';
  if (ctrl === 'free' || ctrl === 'link') return '';
  if (ctrl === 'merge') { // Auffahrt: Lücke auf der rechten Spur suchen
    const t0 = dist / Math.max(me.v, 6), chk = (o, s, v, d2) => { if (d2 === conn.out) return s < 16 + v * .1; const od = d2.laneLen - s; return od < 14 || Math.abs(od / Math.max(v, 6) - t0) < 1.5; };
    for (const o of Traffic.cars) if (o !== me && !o.conn && o.off > -1.9 && (o.d === conn.out || (o.d.b === n && o.d.kind === 'bahn')) && chk(o, o.s, o.v, o.d)) return 'merge';
    const p = Player.agent; if (Player.active && p !== me && p.hd && p.latR > 0 && (p.hd === conn.out || (p.hd.b === n && p.hd.kind === 'bahn')) && chk(p, p.along - p.hd.sJ, p.v, p.hd)) return 'merge'; return '';
  }
  for (const o of Traffic.cars) { if (o === me) continue; if (!o.conn && o.d === conn.out && o.s < 9 && o.v < 2.5) return 'full'; }
  for (const o of Traffic.cars) {
    if (o === me) continue; const oc = o.conn && o.conn.node === n ? o.conn : o.commit && o.d.b === n ? o.next : o.tail && o.tail.node === n ? o.tail : null;
    if (oc) { if (conn.conf.has(oc.id)) { if (n.round) { const sp = conn.span[oc.id]; if (!sp || oc === o.tail) continue; const cs = o.conn ? o.cs : 0; if (cs - o.L / 2 > sp[1] + .5 || (sp[0] - cs) / Math.max(o.v, 3) > 3) continue; } return 'busy'; } continue; }
    if (o.conn || o.d.b !== n || o.d === d) continue; const oc2 = o.next; if (!conn.conf.has(oc2.id) || !hasPrio(oc2, conn)) continue;
    const od = o.d.laneLen - o.s, gn = ctrl !== 'light' || lightState(n, o.d.he, Traffic.T) === 'g'; if (!gn && lightState(n, o.d.he, Traffic.T + (KINDS[me.kind] && me.kind !== 'car' ? 4 : 1.8)) !== 'g') continue; // wer gleich grün bekommt, zählt schon mit
    if (od / Math.max(o.v, 3.5) < 4 && od < Math.max(50, o.v * 4) && !(gn && o.v < .4 && me.wait > 3 + me.i % 5)) return 'prio';
  }
  const p = Player.agent; if (p && p !== me && Player.active) {
    if (p.inJ && p.inJ.node === n) { const cs = estConns(p.inJ.d); if ((p.v > 1.2 && cs.some(k => conn.conf.has(k.id))) || polyDist(conn, p.x, p.z) < 2.5) return 'player'; }
    else if (p.d && p.d.b === n && p.d !== d) { const od = p.d.laneLen - p.s; const cs = estConns(p.d).filter(k => conn.conf.has(k.id) && hasPrio(k, conn)); if (cs.length && od < Math.max(34, p.v * 3.6) && !(ctrl === 'light' && lightState(n, p.d.he, Traffic.T) !== 'g')) { if (p.v > 1 ? od / Math.max(p.v, 3.5) < 4 : od < 7 && me.wait < 3.5) return 'player0'; } }
  }
  return '';
}
function estConns(d) { if (d.b.round) return d.next; const b = Player.blink; const want = b === 'r' ? 1 : b === 'l' ? 3 : 0; const e = d.next.filter(c => c.mov === want); return e.length ? e : d.next; }
function zebraStop(d, s, v, L = 5) { // Abstand bis zur Haltelinie, wenn dort jemand quert
  const e = d.edge; if (e.zAt == null) return null; const zs = (d === e.fw ? e.zAt : e.len - e.zAt) - d.sJ - 2.6 - L / 2; const gap = zs - s; if (gap < -1.2) return null;
  for (const p of Peds.list) if (p.e === e && (p.st === 'cross' || p.st === 'wait')) { if (p.st === 'wait' && gap < v * v / 12 - .3) continue; return gap; } return null;
}
// Spurwechsel auf der Autobahn und Überholen von Radfahrern
function steerLane(c, dt) {
  const d = c.d; c.offP = c.off;
  if (c.kind === 'bike' || c.kind === 'tractor' || c.conn) { c.offT = c.base; }
  else if (d.kind === 'bahn') {
    const E = c.d.laneLen - c.s, bAt = (o, d2, s2) => d2 === d ? s2 - c.s : c.next.out === d2 ? E + s2 : null; let f0 = 1e9, v0 = 0, r0 = true, l0 = true; const inL = c.offT < -1.8;
    const see = (off, L, v, q) => { if (q == null) return; const left = off < -1.8; if (left === inL && q > 0 && q < f0) { f0 = q; v0 = v; } if (left && q > -(18 + Math.max(0, v - c.v) * 4) && q < 22 + L) l0 = false; if (!left && q > -(c.L / 2 + L / 2 + 9) && q < 26 + c.v * 1.7 && (q < 14 || v < c.v + 1)) r0 = false; };
    for (const o of Traffic.cars) if (o !== c && !o.conn) see(o.offT, o.L, o.v, bAt(o, o.d, o.s)); const p = Player.agent; if (Player.active && p.hd) see(p.latR < 0 ? -3.6 : 0, 4.4, p.v, bAt(p, p.hd, p.along - p.hd.sJ));
    const merger = c.next.out.kind === 'bahn' && d.edge.inter && E < 190 && (Traffic.cars.some(o => o.d.b === d.b && o.d.kind === 'ramp') || (Player.active && p.hd && p.hd.b === d.b && p.hd.kind === 'ramp'));
    c.laneT = (c.laneT || 0) + dt; if (c.next.exit && E < 420) { if (inL && r0) c.offT = 0; if (E < 6 && c.off < -.8) c.next = d.next.find(n => !n.exit); }
    else if (c.kind === 'car' && !inL && l0 && c.laneT > 1.5 && ((f0 < c.v * 2.4 + 16 && v0 < c.lim * .93) || merger)) { c.offT = -3.6; c.laneT = 0; } else if (inL && r0 && !merger && c.laneT > 3) { c.offT = 0; c.laneT = 0; }
  } else if (d.kind !== 'ramp' && d.edge.ow == null) {
    const near = Traffic.cars.some(o => o.kind === 'bike' && o.d === d && !o.conn && o.s - c.s > -(c.L / 2 + 5) && o.s - c.s < (c.offT < -.5 ? 22 : c.v * 1.3 + 14));
    if (!near) c.offT = 0; else {
      const bk = Traffic.cars.reduce((m, o) => o.kind === 'bike' && o.d === d && !o.conn && o.s > c.s - 8 && o.s < m ? o.s : m, 1e9), rel = Math.max(0, bk - c.s) + c.L / 2 + 6, ac = c.kind === 'truck' ? 1.2 : 2.4, rv = Math.max(0, c.v - 4.7), tm = Math.min(9, (-rv + Math.sqrt(rv * rv + 2 * ac * rel)) / ac + .8), own = tm * 4.7 + rel, end = d.laneLen - c.s, out = c.offT < -.5;
      let ok = out || (end > own + 12 && c.s > 6); if (ok) for (const o of Traffic.cars) if (o.d === d.rev && o.kind !== 'bike' && !o.conn) { const q = (d.len - o.d.sJ - o.s) - d.sJ - c.s; if (q > -8 && q < own + 8 + Math.max(o.v, 6) * tm) { ok = false; break; } }
      const p = Player.agent, lead = s2 => s2 > c.s + 1 && s2 < bk + 7; if (ok && !out && (Traffic.cars.some(o => o !== c && o.d === d && !o.conn && o.kind !== 'bike' && lead(o.s)) || (Player.active && p.hd === d && p.along - d.sJ > c.s - 7 && p.along - d.sJ < c.s + own + 14))) ok = false;
      if (ok && Player.active) { const dx = p.x - c.x, dz = p.z - c.z, f = -dx * Math.sin(c.h) - dz * Math.cos(c.h); if (Math.abs(p.y - c.y) < 12 && f > -4 && Math.cos(p.h - c.h) < .3 && Math.hypot(dx, dz) < own + 12 + Math.max(Math.abs(p.v), 6) * tm) ok = false; }
      if (!out && ok) c.offT = -1.75; else if (out && !ok && bk - c.s > c.L / 2 + 2.5) c.offT = 0;
    }
    if (c.offT < -.5) c.offP = c.offT;
  } else c.offT = 0;
  const r = (d.kind === 'bahn' ? 1.5 : 1.3) * dt * Math.min(1, c.v / 2.5), df = clamp(c.offT - c.off, -r, r); c.off += df; c.yaw = damp(c.yaw || 0, c.v > 3 ? -Math.atan2(df / dt, c.v) : 0, 6, dt);
}
function updateTraffic(dt) {
  Traffic.T += dt; Rail.update(dt); const P = Player.agent, K = Traffic.cars, act = Player.active, town = inCity(P.x, P.z, 40), vis = town ? 210 : 480;
  for (const c of K) {
    const far = act ? Math.hypot(c.x - P.x, c.z - P.z) : 0; if (act && (far > 500 || (c.lost && far > 200))) { respawn(c, P); continue; }
    steerLane(c, dt); const link = c.next.link;
    let lim = Math.min(capAt(c.d, c.d.sJ + c.s) * (c.d.cls === 'play' ? 1 : c.temper), KINDS[c.kind].v * (c.kind === 'car' ? 1 : c.temper)); const gaps = []; c.hindP = false; let why = ''; c.lim = lim;
    if (!c.conn) {
      const stopS = c.d.laneLen - c.L / 2 - .3, dist = stopS - c.s, dEnd = c.d.laneLen - c.s, ctrl = c.d.endCtrl, free = ctrl === 'free' || ctrl === 'link';
      if (!link) { const turn = c.next.node.round ? 6.2 : c.next.mov === 0 ? 99 : c.next.mov === 1 ? 5 : 6; lim = Math.min(lim, Math.sqrt(turn * turn + 2 * 2.4 * Math.max(0, dEnd))); if (turn === 99) lim = Math.min(lim, Math.sqrt(capAt(c.next.out, c.next.out.sJ) ** 2 + 2 * 2.4 * Math.max(0, dEnd))); }
      if (!free && !c.commit) {
        if (['yield', 'rvl', 'round', 'play'].includes(ctrl)) lim = Math.min(lim, Math.sqrt(4.5 * 4.5 + 2 * 2.4 * Math.max(0, dist)));
        if (dist < c.v * c.v / 5 + 5) { why = denyReason(c, c.next, dist); if (why) { gaps.push(dist); if (why === 'player' || why === 'player0') c.hindP = why === 'player' && c.v > .6; } if (dist < 1.2 && c.v < .35) { c.stopped = true; c.wait += dt; } if (!why && dist < .15) c.commit = true; }
      }
      const z = zebraStop(c.d, c.s, c.v, Math.max(5, c.L)); if (z != null) gaps.push(z); if (c.d.edge.rail) { const g = railStop(c.d, c.s, c.v, c.L, c); if (g != null) { gaps.push(g); if (g < 3) why = why || 'light'; } }
    } else { lim = Math.min(lim, c.conn.node.round ? 6.2 : c.conn.mov === 0 ? capAt(c.conn.out, c.conn.out.sJ) : c.conn.mov === 1 ? 5 : 6); const z = zebraStop(c.conn.out, c.cs - c.conn.len, c.v, Math.max(5, c.L)); if (z != null && z < 14) gaps.push(z); if (c.conn.out.edge.rail) { const g = railStop(c.conn.out, c.cs - c.conn.len, c.v, c.L, c); if (g != null) gaps.push(g); } }
    // Freie Bahn voraus prüfen
    const look = c.v * c.v / 6 + 9; let blocked = null; const R2 = (look + 8) ** 2, near = []; for (const o of K) if (o !== c && (o.x - c.x) ** 2 + (o.z - c.z) ** 2 < R2 && Math.abs(o.y - c.y) < 3) near.push(o); const pNear = act && far < look + 6 && Math.abs(P.y - c.y) < 3, peds = c.d.edge.zAt != null || c.conn || c.next.out.edge.zAt != null, wd = c.kind === 'bike' ? 1.3 : 2.4;
    if (near.length || pNear || peds) for (let a = c.L / 2 + .8; a < look && !blocked; a += 1.5) {
      const q = pathAhead(c, a, _po, c.offP); if (!q) break; const ph = q.h;
      if (pNear) for (const k of [-1, 0, 1]) { const px = P.x - Math.sin(P.h) * k * 1.3, pz = P.z - Math.cos(P.h) * k * 1.3; if ((px - q.x) ** 2 + (pz - q.z) ** 2 < (c.kind === 'bike' ? 1.7 : c.offP < -.5 && c.d.kind !== 'bahn' ? 4.4 : 3)) { blocked = 'p'; const vv = c.d.kind === 'city' ? 0 : Math.max(0, P.v * Math.cos(P.h - ph)); gaps.push(a - c.L / 2 - 1.9 + vv * vv / 8); if (c.v > .6 && c.v > vv + .5) c.hindP = true; break; } }
      if (blocked) break;
      for (const o of near) { const dx = o.x - q.x, dz = o.z - q.z; if (dx * dx + dz * dz > (o.L * .5 + 2) ** 2) continue; const cs = Math.cos(o.h - ph); if (cs < .15) continue; const bx = o.x + Math.sin(o.h) * o.L * .32 - q.x, bz = o.z + Math.cos(o.h) * o.L * .32 - q.z; if (bx * bx + bz * bz < wd || dx * dx + dz * dz < wd) { blocked = 'c'; const vv = o.v * cs; gaps.push(a - c.L / 2 - 1.9 + (vv > 4 ? vv * vv / 8 - c.v * .35 : 0)); break; } }
      if (blocked) break;
      if (peds) for (const p of Peds.list) if (p.st === 'cross' && (p.x - q.x) ** 2 + (p.z - q.z) ** 2 < 2.6) { blocked = 'f'; gaps.push(a - c.L / 2 - 1.8); break; }
    }
    let vt = lim; for (const g of gaps) vt = Math.min(vt, g <= .1 ? 0 : Math.sqrt(2 * 3.2 * g));
    const oldV = c.v, ac = { car: 2.6, truck: 1.3, tractor: 1.2, bike: 1.1 }[c.kind]; if (vt > c.v) c.v = Math.min(vt, c.v + ac * dt); else c.v = Math.max(vt, c.v - (blocked === 'p' ? 11 : 7.5) * dt); c.brk = c.v < oldV - .5 * dt || c.v < .3;
    if (blocked === 'p' && c.v < .5 && c.kind !== 'bike') { c.honk = (c.honk || 0) + dt; if (c.honk > 7) { c.honk = 0; Snd.honkAI(c); } } else if (blocked !== 'p') c.honk = 0;
    const ds = c.v * dt; c.roll -= ds;
    if (!c.conn) { c.s += ds; if (c.tail && c.s > c.L / 2 + 1.5) c.tail = null; if (c.s >= c.d.laneLen) { if (link) { const n = c.next, r = c.s - c.d.laneLen; c.off += n.dOff; setLane(c, n.out, r); } else { c.conn = c.next; c.cs = c.s - c.d.laneLen; c.commit = false; } } }
    else { c.cs += ds; if (c.cs >= c.conn.len) { const o = c.conn, r = c.cs - o.len; setLane(c, o.out, r); c.tail = o; } }
    const q = c.conn ? connPos(c.conn, c.cs, _po, c.off) : lanePos(c.d, c.s, _po, c.off); c.x = q.x; c.z = q.z; c.y = q.y; c.h += angDiff(q.h, c.h) * Math.min(1, dt * 12); c.pit = damp(c.pit || 0, Math.atan(q.sl || 0), 6, dt);
    // Feststecker unauffällig woanders neu einsetzen, an der Ampel erst nach zwei Umläufen
    c.steht = c.v < .15 ? (c.steht || 0) + dt : c.v > 2 ? 0 : c.steht || 0; if (c.steht > 75 && (!act || far > 90)) { c.steht = 0; respawn(c, act ? P : null); }
    if (c.v < .15 && why !== 'light') { c.stuck = (c.stuck || 0) + dt; if (c.stuck > 22 && (!act || far > 45)) { c.stuck = 0; respawn(c, act ? P : null); } } else c.stuck = 0; c.why = why; c.blk = blocked;
    c.car.group.visible = far < vis || !act; c.car.group.position.set(c.x, c.y, c.z); c.car.group.rotation.set(c.pit, c.h + (c.yaw || 0), 0); const nx = c.conn || c.next, bl = c.conn ? (c.conn.node.round ? 1 : nx.mov) : link ? (nx.exit && c.d.laneLen - c.s < 130 ? 1 : c.d.kind === 'ramp' && c.d.laneLen - c.s < 80 ? 3 : 0) : c.d.laneLen - c.s < 32 && !nx.node.round ? nx.mov : 0, on = Traffic.T * 1.4 % 1 < .5, lc = c.d.kind === 'bahn' && Math.abs(c.offT - c.off) > .3 ? (c.offT < c.off ? 3 : 1) : bl; c.car.setLights(World.t.night > .3, c.brk, lc === 3 && on, lc === 1 && on); if (c.car.blue) c.car.blue.emissiveIntensity = .4; if (c.car.move) c.car.move(c.roll, c.v, c);
  }
  for (const { im, ids } of Traffic.wheels) { let j = 0; ids.forEach(id => { const c = K[id]; if (!c.car.group.visible) return; const r = c.roll / c.car.T.R; c.car.group.updateMatrixWorld(); c.car.wheelLocal.forEach((w, k) => { _pm.compose(_p.set(...w), _pq.setFromEuler(_e.set(r, k < 2 ? clamp((c.conn && !c.conn.node.round && c.conn.mov === 3 ? .4 : c.conn && c.conn.mov === 1 ? -.45 : 0), -.5, .5) : 0, 0)), _s.set(1, 1, 1)).premultiply(c.car.group.matrixWorld); im.setMatrixAt(j * 4 + k, _pm); }); j++; }); im.count = j * 4; im.instanceMatrix.needsUpdate = true; }
}
function zebraSafe(e, ped) { // Kann jeder heranfahrende Wagen noch halten?
  const chk = (d, s, v, L) => { const zs = (d === e.fw ? e.zAt : e.len - e.zAt) - d.sJ - 2.6 - L / 2, gap = zs - s; if (gap < -9) return true; if (gap < 0) return v < .3 && gap < -5; return v < .4 || gap > v * v / 7 + 1.5; };
  for (const c of Traffic.cars) if (!c.conn && c.d.edge === e && !chk(c.d, c.s, c.v, c.L)) return false;
  const p = Player.agent; if (Player.active && p.edge === e && p.hd && !chk(p.hd, p.along - p.hd.sJ, p.v, 4.2)) return false; return true;
}

// ---------------------------------------------------------------- Spielerauto
const Player = { active: false, agent: { x: 0, z: 0, h: 0, v: 0, i: 99, wait: 0 }, blink: '', car: null, steer: 0, lights: false, fuel: 0, dist: 0, y: 0, pitch: 0, rollA: 0, hist: [] };
function placePlayer(d, s) {
  const A = Player.agent, p = lanePos(d, Math.max(1, s)); A.x = p.x; A.z = p.z; A.y = Player.y = p.y; A.h = p.h; A.v = d.kind === 'bahn' ? 20 : d.kind === 'ramp' ? 10 : 0; A.inJ = null; A.d = A.hd = d; A.edge = d.edge; A.along = d.sJ + Math.max(1, s); A.latR = d.lat; A.rh = p.h; A.dot = 1; A.s = s; Player.steer = 0; Player.lastD = d; Player.blink = ''; Rules.reset(); camSnap = true;
  for (const c of Traffic.cars) if (Math.hypot(c.x - A.x, c.z - A.z) < (d.kind === 'city' ? 13 : 26) && Math.abs(c.y - A.y) < 4) respawn(c, A);
}
function updatePlayer(dt, inp) {
  const A = Player.agent, T = Player.car.T, tol = Game.mode === 'easy'; let acc = 0; const vmax = ms(T.vmax);
  const grip = { spar: .93, normal: 1, breit: 1.08 }[Game.cfg.tyre];
  if (inp.gas > 0) { if (A.v < -.2) acc = 9; else acc = T.acc * inp.gas * (1 - Math.pow(clamp(A.v / vmax, 0, 1), 2)); }
  if (inp.brake > 0) { if (A.v > .25) acc = -9.5 * grip * inp.brake; else if (!inp.brakeHeld || A.v < -.1) acc = -2.6 * inp.brake; else acc = 0; }
  if (inp.hand) acc = -Math.sign(A.v) * 10 * grip; const drag = .35 + .012 * A.v * A.v * .35; const ov = A.v; A.v += acc * dt; if (!inp.gas && !(inp.brake && A.v < 0)) { const s = Math.sign(A.v); A.v -= s * drag * dt; if (Math.sign(A.v) !== s) A.v = 0; } if (inp.hand && Math.sign(A.v) !== Math.sign(ov)) A.v = 0; if (inp.brake && ov > 0 && A.v < 0) A.v = 0; A.v = clamp(A.v, -4, vmax);
  const maxS = .6 / (1 + Math.pow(Math.abs(A.v) / 10, 2) * 1.25); let tgt = inp.steer * maxS;
  if (tol && !inp.steer && A.hd && !A.inJ && A.v > 2 && A.along > A.hd.sJ && A.along < A.hd.len - A.hd.b.J) { const q = pose(A.hd, Math.min(A.hd.len, A.along + 1.5 + A.v * .28), 0, _po), e = angDiff(q.h, A.h), la = A.latR - (A.hd.kind === 'bahn' ? (A.latR > 0 ? 1.8 : -1.8) : A.latR < 1.2 && A.latR > -1 ? A.latR : LANE); if (Math.abs(e) < .4 && Math.abs(la) < 2.4) tgt = clamp(e * 1.1 + clamp(la * .1, -.12, .12), -.12, .12); }
  Player.steer = damp(Player.steer, tgt, inp.steer ? 6.5 : 9, dt); const wb = Player.car.wb; A.h += A.v / wb * Math.tan(Player.steer) * dt; const fx = -Math.sin(A.h), fz = -Math.cos(A.h); A.x += fx * A.v * dt; A.z += fz * A.v * dt; Player.dist += Math.abs(A.v) * dt;
  Player.fuel += Math.abs(A.v) * dt * carUse(Game.cfg) / 1e5 * (.5 + Math.max(0, acc / T.acc) * .95 + Math.pow(Math.max(0, kmh(A.v) - 95) / 50, 2) * .5);
  // Häuser und Geländer
  for (const b of colliders) if (b.x0 < A.x + 3 && b.x1 > A.x - 3 && b.z0 < A.z + 3 && b.z1 > A.z - 3 && (b.y0 == null || A.y > b.y0)) for (const k of [-1.15, 1.15]) { const px = A.x + fx * k, pz = A.z + fz * k, r = .92; const cx = clamp(px, b.x0, b.x1), cz = clamp(pz, b.z0, b.z1); let dx = px - cx, dz = pz - cz, q = Math.hypot(dx, dz); if (q < r) { if (q < 1e-4) { const e = [px - b.x0, b.x1 - px, pz - b.z0, b.z1 - pz], m = Math.min(...e), i = e.indexOf(m); dx = i === 0 ? -1 : i === 1 ? 1 : 0; dz = i === 2 ? -1 : i === 3 ? 1 : 0; q = -m; A.x += dx * (r - q); A.z += dz * (r - q); } else { A.x += dx / q * (r - q); A.z += dz / q * (r - q); } if (Math.abs(A.v) > 2) Snd.bump(Math.abs(A.v)); A.v *= -.15; } }
  // Andere Autos
  for (const c of Traffic.cars) { if (Math.abs(c.x - A.x) > 9 || Math.abs(c.z - A.z) > 9 || Math.abs(c.y - A.y) > 3) continue; const RR = .91 + KINDS[c.kind].rad; let hit = false; const cf = [-Math.sin(c.h), -Math.cos(c.h)]; for (const k of [-1.2, 1.2]) for (const j of c.js) { const dx = A.x + fx * k - c.x - cf[0] * j, dz = A.z + fz * k - c.z - cf[1] * j, q = Math.hypot(dx, dz) || .01; if (q < RR) { A.x += dx / q * (RR - q); A.z += dz / q * (RR - q); hit = true; } } if (hit) { const rel = Math.hypot(A.v * fx - c.v * cf[0], A.v * fz - c.v * cf[1]); if (rel > 1) Snd.bump(rel); if (Math.abs(A.v) > .8) Rules.crash(c); A.v *= -.2; c.v = 0; } }
  // Lage auf dem Netz
  const L = locate(A.x, A.z, A.y); Player.loc = L; A.edge = L.edge; let slope = 0; if (L.edge) { const e = L.edge, dot = fx * L.fx + fz * L.fz; A.dot = Math.abs(dot); const hd = dot >= 0 ? e.fw : e.bw; A.hd = hd; A.along = hd === e.fw ? L.along : e.len - L.along; A.latR = hd === e.fw ? L.lat : -L.lat; if (L.road) slope = L.sl * dot;
    if (e.kind === 'bahn' && L.lat < -4.3 && L.lat > -8) { const k = -4.3 - L.lat; A.x -= L.fz * k; A.z += L.fx * k; if (Math.abs(dot) > .3) A.h = damp(A.h, A.h + angDiff(Math.atan2(-L.fx * Math.sign(dot), -L.fz * Math.sign(dot)), A.h), 8, dt); A.v *= 1 - .5 * dt; if (!Player.rail) Snd.bump(4); Player.rail = true; } else Player.rail = false; } // Leitplanke in der Mitte
  const gy = L.road ? (L.bay ? L.bay.y : L.y) : L.isle ? L.y + .5 : L.node ? L.y + (L.node.city ? .15 : 0) : groundAt(A.x, A.z); Player.y = damp(Player.y, gy, 14, dt); if (Math.abs(Player.y - gy) > 1.5) Player.y = gy; A.y = Player.y; A.v -= slope * 2.2 * dt * (A.v > 1 ? 1 : 0); Player.slope = damp(Player.slope || 0, Math.atan(slope), 7, dt); Player.pitch = damp(Player.pitch, clamp(-acc * .006, -.05, .06), 7, dt); Player.rollA = damp(Player.rollA, clamp(A.v * A.v / wb * Math.tan(Player.steer) * .009, -.055, .055), 6, dt);
  const C = Player.car; C.group.rotation.order = 'YXZ'; C.group.position.set(A.x, Player.y, A.z); C.group.rotation.set(Player.slope, A.h, 0); C.body.rotation.x = -Player.pitch; C.body.rotation.z = -Player.rollA; Player.roll = (Player.roll || 0) - A.v * dt / T.R; for (const w of C.wheels) { w.m.rotation.x = Player.roll; if (w.front) w.st.rotation.y = Player.steer; } for (const a of C.anim) a(dt, Math.abs(A.v));
  const on = (Player.bt = (Player.bt || 0) + dt) * 1.5 % 1 < .5; if (Player.blink) { if (on !== Player.bOn) Snd.tick(on); Player.bOn = on; } else { Player.bt = 0; Player.bOn = false; } C.setLights(World.t.night > .3, inp.brake > 0 && A.v > -.1 || inp.hand, Player.blink === 'l' && on, Player.blink === 'r' && on);
}

// ---------------------------------------------------------------- Verkehrsregeln
const RULES = {
  red: { sec: 20, sign: 'light', title: 'Rote Ampel überfahren', say: 'Halt! Die Ampel war rot. Bei Rot musst du vor der Haltelinie anhalten. Sonst fährst du anderen direkt vors Auto.' },
  stop: { sec: 10, sign: 'stop', title: 'Nicht richtig angehalten', say: 'Am Stoppschild müssen die Räder ganz stillstehen. Halte an der Linie, schau nach links und rechts und fahr erst dann los.' },
  yield: { sec: 15, sign: 'yield', title: 'Vorfahrt genommen', say: 'Das Dreieck mit der Spitze nach unten heißt Vorfahrt gewähren. Die Autos auf der anderen Straße dürfen zuerst fahren.' },
  rvl: { sec: 15, sign: 'rvl', title: 'Rechts vor links missachtet', say: 'Hier gibt es keine Vorfahrtstraße. Also gilt rechts vor links. Wer von rechts kommt, fährt zuerst.' },
  left: { sec: 15, sign: 'crash', title: 'Gegenverkehr nicht durchgelassen', say: 'Wenn du links abbiegst, musst du den Gegenverkehr erst durchlassen. Warte, bis die Straße frei ist.' },
  speed: { sec: 10, sign: 'v50', title: 'Zu schnell gefahren', say: '' },
  oneway: { sec: 15, sign: 'noentry', title: 'Falsch in der Einbahnstraße', say: 'Rotes Schild mit weißem Balken heißt Einfahrt verboten. In diese Straße darfst du nur von der anderen Seite.' },
  side: { sec: 10, sign: 'keepright', title: 'Auf der falschen Seite', say: 'Bei uns fährt man rechts. Links kommen dir andere Autos entgegen, und das ist gefährlich.' },
  walk: { sec: 10, sign: 'walk', title: 'Über den Gehweg gefahren', say: 'Der Gehweg gehört den Fußgängern. Autos bleiben auf der Fahrbahn.' },
  zebra: { sec: 20, sign: 'zebra', title: 'Am Zebrastreifen nicht gehalten', say: 'Am Zebrastreifen haben Fußgänger Vorrang. Wenn jemand über die Straße will, hältst du an und wartest.' },
  blink: { sec: 5, sign: 'blink', title: 'Blinker vergessen', say: 'Wer abbiegt, muss blinken. Nur so wissen die anderen, wohin du willst. Links geht mit Q, rechts mit E.' },
  round: { sec: 15, sign: 'round', title: 'Vorfahrt im Kreisverkehr', say: 'Wer schon im Kreis fährt, hat Vorfahrt. Warte an der Linie auf eine Lücke. Beim Ausfahren blinkst du rechts.' },
  play: { sec: 15, sign: 'playend', title: 'Aus der Spielstraße gedrängelt', say: 'Wer aus einer Spielstraße herausfährt, muss alle anderen vorlassen. Auch die Fußgänger und Radfahrer.' },
  playped: { sec: 20, sign: 'play', title: 'In der Spielstraße nicht gewartet', say: 'In der Spielstraße dürfen Kinder überall spielen und laufen. Autos fahren Schritt und müssen warten.' },
  field: { sec: 10, sign: 'cows', title: 'Von der Straße abgekommen', say: 'Neben der Straße wachsen Getreide und Gras. Autos bleiben auf der Fahrbahn. Fahr in Kurven langsamer.' },
  bikegap: { sec: 15, sign: 'bikegap', title: 'Zu dicht am Radfahrer', say: 'Beim Überholen brauchen Radfahrer viel Platz. In der Stadt sind es mindestens 1,5 Meter, draußen sogar 2 Meter. Wenn es nicht passt, bleibst du dahinter.' },
  bikeright: { sec: 20, sign: 'bikes', title: 'Radfahrer übersehen', say: 'Beim Rechtsabbiegen hat der Radfahrer neben dir Vorrang, wenn er geradeaus fährt. Schau immer über die Schulter.' },
  noover: { sec: 15, sign: 'noover', title: 'Im Überholverbot überholt', say: 'Hier ist die Linie durchgezogen und Überholen verboten. Hinter der Kurve sieht man nicht, ob jemand entgegenkommt.' },
  ghost: { sec: 30, sign: 'ghost', title: 'Falsch auf der Autobahn', say: 'Stopp! Du bist ein Geisterfahrer. Auf der Autobahn fahren alle in dieselbe Richtung. Fahr nie an den roten Schildern vorbei.' },
  merge: { sec: 15, sign: 'merge', title: 'Beim Auffahren gedrängelt', say: 'Die Autos auf der Autobahn haben Vorfahrt. Gib auf dem Beschleunigungsstreifen Gas und such dir eine Lücke.' },
  shoulder: { sec: 15, sign: 'autobahn', title: 'Auf dem Standstreifen gefahren', say: 'Der Standstreifen ist nur für Pannen da. Dort müssen auch Krankenwagen und Feuerwehr durchkommen.' },
  halt: { sec: 20, sign: 'autobahn', title: 'Auf der Autobahn angehalten', say: 'Auf der Autobahn darf man nicht anhalten. Die anderen sind sehr schnell und können kaum noch bremsen.' },
  leftlane: { sec: 10, sign: 'autobahn', title: 'Links geblieben', say: 'Auf der Autobahn fährt man rechts. Links ist nur zum Überholen da. Danach geht es zurück nach rechts.' },
  rightover: { sec: 15, sign: 'autobahn', title: 'Rechts überholt', say: 'Auf der Autobahn überholt man nur links. Rechts rechnet niemand mit dir.' },
  gap: { sec: 10, sign: 'keepgap', title: 'Zu dicht aufgefahren', say: 'Halte Abstand! Die Regel heißt halber Tacho. Bei 100 km/h sind das 50 Meter.' },
  rail: { sec: 30, sign: 'andreas', title: 'Bei Rot über den Bahnübergang', say: 'Halt! Bei rotem Licht oder geschlossener Schranke wartest du vor dem Andreaskreuz. Ein Zug ist schwer und kann nicht schnell bremsen.' },
  railstand: { sec: 20, sign: 'railwarn', title: 'Auf den Gleisen gestanden', say: 'Auf den Gleisen darf man nie stehen bleiben. Fahr erst los, wenn auf der anderen Seite genug Platz für dein Auto ist.' },
  crash: { sec: 20, sign: 'crash', title: 'Unfall gebaut', say: 'Das hat gerumst! Zum Glück ist niemand verletzt. Halte mehr Abstand und bremse früher.' },
};
const Rules = {
  t: {}, cool: 0,
  reset() { this.t = {}; this.pj = null; this.prevF = null; this.minV = 9; this.cool = 2; this.zPrev = null; Player.agent.inJ = null; this.overT = 0; this.rPrev = null; this.wasLim = null; this.limT = 0; },
  crash(c) { if (this.cool > 0) return; const A = Player.agent; const j = A.inJ; if (j) { if (j.node.round && j.cand.has(c) && j.cand.get(c).in) return this.fire('round'); const me = j.d.next.find(k => k === (estConns(j.d)[0])), oc = c.conn || (c.d && c.next); if (me && oc && oc.node === j.node && oc.in !== j.d && hasPrio(oc, me)) return this.fire(this.prioKind(j.d, oc)); } this.fire('crash'); },
  prioKind(d, oc) { if (d.endCtrl === 'round' || d.endCtrl === 'play') return d.endCtrl; const rel = (oc.in.he - d.he + 4) % 4; if (rank[oc.in.endCtrl] === rank[d.endCtrl] && rel === 2) return 'left'; return d.endCtrl === 'rvl' ? 'rvl' : d.endCtrl === 'light' ? 'left' : d.endCtrl === 'main' ? 'left' : 'yield'; },
  fire(k, o = {}) { if (this.cool > 0 || !Player.active) return; this.cool = 3; const A = Player.agent; let d = null, s = 0; const j = A.inJ || this.lastJ;
    if (['red', 'stop', 'yield', 'rvl', 'left', 'blink', 'round', 'play', 'bikeright'].includes(k) && j) { d = j.d; s = d.laneLen - 15; } else if (k === 'oneway') { d = Player.lastD; s = d.laneLen - 15; } else if (k === 'zebra' || k === 'playped') { d = A.hd; s = (d === d.edge.fw ? d.edge.zAt : d.len - d.edge.zAt) - d.sJ - 16; } else if (k === 'rail' || k === 'railstand') { d = o.d; s = Math.max(2, railLine(d) - d.sJ - 6); } else if (['speed', 'leftlane', 'rightover', 'gap', 'merge'].includes(k)) d = null; else if (k === 'crash') { d = A.inJ ? A.inJ.d : A.hd; s = A.inJ ? d.laneLen - 15 : A.along - d.sJ - 10; } else { d = A.hd && A.hd.ok && !Player.loc.node ? A.hd : Player.lastD; s = d === A.hd ? A.along - d.sJ : d.laneLen - 13; }
    if (d && !d.ok) { d = d.rev.ok ? d.rev : Player.lastD; s = d.laneLen - Math.max(6, s); } if (d) s = clamp(s, 1, d.laneLen - 6); Game.police(k, d ? { d, s } : null, o); },
  update(dt) {
    const A = Player.agent, L = Player.loc; this.cool = Math.max(0, this.cool - dt); const easy = Game.mode === 'easy', t = this.t; if (!L) return; const inNode = L.node && L.node.type !== 'free' || L.node;
    const tick = (k, c, lim) => { t[k] = c ? (t[k] || 0) + dt : Math.max(0, (t[k] || 0) - dt * 3); return t[k] > lim; };
    // Agent für andere Autos
    const hd = A.hd, aligned = A.dot > .75; A.d = null; if (hd && aligned && hd.ok && !A.inJ && A.latR > -.6 && L.road) { A.d = hd; A.s = A.along - hd.sJ; if (!L.node && A.latR > 0) Player.lastD = hd; }
    // Kreuzung
    if (!A.inJ && hd && aligned && hd.ok && !hd.b.link && Math.abs(A.latR) < HALF + .8) {
      const F = hd.len - A.along - 2.1, key = hd.id; const line = hd.sl - .35; if (this.prevKey !== key) { this.prevF = null; this.minV = 9; } if (F < hd.sl + 7 && F > hd.sl - .4) this.minV = Math.min(this.minV, Math.abs(A.v));
      if (this.prevF != null && this.prevF >= line && F < line && A.v > 0 && hd.endCtrl !== 'free') {
        const n = hd.b; A.inJ = this.lastJ = { node: n, d: hd, t: 0, cand: new Map(), hind: new Set(), bl: new Set(Player.blink ? [Player.blink] : []) }; this.scan();
        if (hd.endCtrl === 'light') { const st = lightState(n, hd.he, Traffic.T); if (st === 'r' || st === 'ry') { this.fire('red'); return; } } if (hd.endCtrl === 'stop' && this.minV > (easy ? .8 : .45)) { this.fire('stop'); return; }
      } this.prevF = F; this.prevKey = key;
    }
    if (A.inJ) { const j = A.inJ, n = j.node; j.t += dt; if (Player.blink) j.bl.add(Player.blink); if (j.wasSlow && A.v > 1.2) { this.scan(); } j.wasSlow = A.v < .8;
      for (const c of Traffic.cars) if (c.hindP && j.cand.has(c)) j.hind.add(c);
      const dx = A.x - n.x, dz = A.z - n.z, R0 = n.J + .6; if (Math.max(Math.abs(dx), Math.abs(dz)) > R0) { const h = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 1 : 3) : (dz > 0 ? 2 : 0), mov = (h - j.d.he + 4) % 4; if (mov === 2 && Math.max(Math.abs(dx), Math.abs(dz)) < j.d.sl + 2.5 && A.dot > .5 && A.hd === j.d) { /* steht noch vor der Kreuzung */ } else { A.inJ = null; this.prevF = null; const me = j.d.next.find(c => c.mov === mov); this.lastJ = j; if (me) { for (const c of j.hind) { const oc = j.cand.get(c); if (me.conf.has(oc.conn.id) && (hasPrio(oc.conn, me) || (oc.in && !hasPrio(me, oc.conn)))) { this.fire(this.prioKind(j.d, oc.conn)); return; } } const need = n.round ? 'r' : mov === 1 ? 'r' : mov === 3 ? 'l' : null; if (need && !j.bl.has(need)) { if (!easy) { this.fire('blink'); return; } else Game.toast(n.round ? 'Blink rechts, wenn du aus dem Kreis fährst' : 'Denk beim Abbiegen an den Blinker', 'blink'); } if (need) Game.stats.turns++; } Player.blink = ''; } } }
    // Tempo
    if (L.edge && A.hd) { const lim = L.node ? Math.max(...L.node.arms.filter(Boolean).map(a => limAt(a.out, L.node.J + 1))) : limAt(A.hd, A.along); if (this.wasLim > lim) this.limT = this.wasLim - lim > 25 ? 4 : 2.6; this.wasLim = lim; this.limT = Math.max(0, (this.limT || 0) - dt); Player.limit = lim; const over = kmh(A.v) - lim; if (over > this.overMax || !t.speed) this.overMax = over; if (tick('speed', over > (lim === 7 ? (easy ? 7 : 5) : lim > 100 ? 14 : easy ? 10 : 6) && this.limT <= 0, easy ? 2 : 1.2)) { const l = lim; this.fire('speed', { sign: l === 7 ? 'play' : 'v' + l, say: `Du warst mit ${Math.round(kmh(A.v))} km/h unterwegs. ${l === 7 ? 'In der Spielstraße fährt man nur Schritt, also höchstens 7.' : `Hier sind höchstens ${l} erlaubt.`} ${l === 30 || l === 7 ? 'Hier spielen oft Kinder.' : 'Je schneller du bist, desto länger ist der Bremsweg.'}` }); A.v = ms(lim); t.speed = 0; return; } }
    // Einbahnstraße, falsche Seite, Gehweg
    const onE = !L.node && L.road && hd && aligned && Math.abs(A.v) > 1; if (tick('oneway', onE && !hd.ok && A.v > 0, hd && hd.kind !== 'city' ? 1.1 : .7)) { this.fire(hd.kind === 'city' ? 'oneway' : 'ghost'); return; }
    const over = onE && hd.ok && hd.edge.ow == null && A.latR < -.35 && A.v > 0, sf = hd ? A.along - hd.sJ : 0, slow = over && Traffic.cars.some(c => c.d === hd && !c.conn && (c.kind !== 'car' || c.v > 1.5) && c.v < Math.max(2.5, ms(Player.limit || 50) * .72) && c.s - sf > -15 && c.s - sf < 40);
    if (tick('noover', over && slow && isSolid(hd.edge, hd.fwd ? A.along : hd.len - A.along), easy ? 1.5 : .9)) { this.fire('noover'); return; }
    if (tick('side', over, slow ? 15 : easy ? 2.4 : 1.4)) { this.fire('side'); return; }
    if (tick('walk', !L.road, easy ? 1.1 : .7)) { this.fire(inCity(A.x, A.z) && !L.isle ? 'walk' : 'field'); return; }
    // Radfahrer
    const fx0 = -Math.sin(A.h), fz0 = -Math.cos(A.h); for (const c of Traffic.cars) if (c.kind === 'bike' && Math.abs(c.x - A.x) < 8 && Math.abs(c.z - A.z) < 8 && Math.abs(c.y - A.y) < 3) { const dx = c.x - A.x, dz = c.z - A.z, f = dx * fx0 + dz * fz0, q = dx * -fz0 + dz * fx0, same = Math.cos(c.h - A.h);
      if (!L.node && same > .8 && Math.abs(f) < 1.8 && A.v - c.v > 1.2 && A.v > 3.5 && Math.abs(q) - 1.25 < (easy ? .85 : 1.15)) { this.fire('bikegap'); return; }
      if (A.inJ && Player.steer < -.12 && A.v > 1 && q > 0 && q < 3 && f < 2.4 && f > -4.5 && (c.conn ? c.conn.in === A.inJ.d && c.conn.mov === 0 : c.d === A.inJ.d && c.next.mov === 0) && c.v > 1 && angDiff(A.h, -A.inJ.d.he * Math.PI / 2) < -.3) { this.fire('bikeright'); return; } }
    // Autobahn
    if (L.edge && !L.node && hd && hd.ok && aligned) { const e = L.edge, bahn = e.kind === 'bahn', pe = this.prevE; this.prevE = e;
      if (bahn && pe && pe !== e && pe.entry) { for (const c of Traffic.cars) if (!c.conn && c.off > -1.9 && c.kind !== 'bike' && Math.abs(c.y - A.y) < 3) { const dx = c.x - A.x, dz = c.z - A.z, f = dx * fx0 + dz * fz0, q = Math.abs(dx * -fz0 + dz * fx0); if (q < 4.5 && f < 2 && f > -(6 + Math.max(0, c.v - A.v) * 1.5) && c.v > A.v + 1.5) { this.fire('merge'); return; } } if (easy && kmh(A.v) < 65) Game.toast('Gib Gas, die anderen fahren viel schneller'); }
      if (bahn) { const s = A.along; let ahead = 1e9, av = 0, rf = 1e9; for (const c of Traffic.cars) if (c.d === hd) { const q = c.s - s, l = c.off < -1.8; if (l === A.latR < 0 && q > 0 && q < ahead) { ahead = q - c.L / 2 - 2; av = c.v; } if (!l && q > -12) rf = Math.min(rf, q);
          if (l && A.latR > 0) { if (q > 2) c.wasF = true; else if (q < -4 && c.wasF) { c.wasF = false; if (A.v > c.v + 4 && c.v > 5 && kmh(A.v) > 60) { this.fire('rightover'); return; } } } else c.wasF = false; }
        if (tick('shoulder', A.latR > 3.9 && !(e.inter ? 0 : A.along < 60 || e.len - A.along < 45), 1.8)) { this.fire('shoulder'); return; } if (tick('halt', Math.abs(A.v) < 1.2 && ahead > 30, 4)) { this.fire('halt'); return; }
        t.left = A.latR < 0 && rf > 110 && ahead > 40 ? (t.left || 0) + dt : 0; if (t.left > 9 && t.left - dt <= 9 && easy) Game.toast('Fahr wieder nach rechts, links ist zum Überholen'); if (t.left > (easy ? 20 : 12)) { t.left = 0; this.fire('leftlane'); return; }
        if (tick('gap', kmh(A.v) > 75 && ahead < kmh(A.v) * (easy ? .16 : .24) && av < A.v + 1, easy ? 3.5 : 2.5)) { t.gap = 0; this.fire('gap'); return; }
      } } else this.prevE = null;
    // Bahnübergang
    if (hd && hd.edge.rail && !L.node) { const cr = hd.edge.rail.cr, F = railLine(hd) - A.along - 2.1, T = Rail.train; if (this.rE === hd && this.rPrev > 0 && F <= 0 && A.v > .3 && cr.st === 'r') { this.fire('rail', { d: hd }); return; } this.rPrev = F; this.rE = hd;
      if (T && Math.abs(A.z - RAIL.z) < 3.8 && cr.q > -T.len && cr.q < T.v * 4.5 + 3) { if (cr.q < 2) this.cool = 0; this.fire(cr.q < 2 ? 'rail' : 'railstand', { d: hd }); return; } } else this.rPrev = null;
    // Zebrastreifen
    const e = L.edge; if (e && e.zAt != null && hd && aligned && !L.node) { const zp = hd === e.fw ? e.zAt : e.len - e.zAt, F = zp - 2.2 - A.along - 2.1; for (const p of Peds.list) if (p.e === e && p.st === 'wait' && p.t < dt * 1.5) p.pOK = F > A.v * A.v / 8 + 7 || F < -5; if (this.zPrev != null && this.zE === hd && this.zPrev > 0 && F <= 0 && A.v > .5) { for (const p of Peds.list) if (p.e === e) { const lat = hd === e.fw ? p.lat : -p.lat, dir = hd === e.fw ? p.dirL : -p.dirL; const cr = p.st === 'cross' && p.seen > 1.5 && !((lat - A.latR) * dir > 2.2); if (cr || (p.st === 'wait' && p.pOK && p.t > .5)) { this.fire(e.cls === 'play' ? 'playped' : 'zebra'); return; } } } this.zPrev = F; this.zE = hd; } else this.zPrev = null;
    for (const p of Peds.list) if (p.st === 'cross' && !p.jump) { const dx = p.x - A.x, dz = p.z - A.z, fx = -Math.sin(A.h), fz = -Math.cos(A.h), f = dx * fx + dz * fz, r = Math.abs(dx * -fz + dz * fx); if (Math.abs(f) < 2.9 && r < 1.3 && Math.abs(A.v) > 1) { p.jump = .6; if (p.seen > 1.2) { this.fire(p.e.cls === 'play' ? 'playped' : 'zebra'); return; } } }
  },
  scan() { const j = Player.agent.inJ, n = j.node; for (const c of Traffic.cars) { const ic = c.conn && c.conn.node === n ? c.conn : c.commit && c.d.b === n ? c.next : null; if (ic) { if (ic.in !== j.d) { if (n.round) { if (!c.conn || c.cs < 3.5) continue; /* fährt im selben Moment ein */ const sp = j.d.next.filter(q => q.mov < 2).map(q => q.span[ic.id]).filter(Boolean); if (!sp.length || (Math.min(...sp.map(q => q[0])) - (c.conn ? c.cs : c.s - c.d.laneLen)) / Math.max(c.v, 3) > (Game.mode === 'easy' ? 1.8 : 2.2)) continue; } /* im Kreis noch weit genug weg */ j.cand.set(c, { conn: ic, in: true }); } } else if (!c.conn && c.d.b === n && c.d !== j.d) { const od = c.d.laneLen - c.s; if (j.d.endCtrl === 'light' && lightState(n, c.d.he, Traffic.T) !== 'g') continue; if (c.v > 2 && od / c.v < (Game.mode === 'easy' ? 2 : 2.4)) j.cand.set(c, { conn: c.next, in: false }); else j.cand.delete(c); } } },
};
