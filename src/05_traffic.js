// ---------------------------------------------------------------- Verkehr
const Traffic = { cars: [], T: 0 };
const kmh = v => v * 3.6, ms = k => k / 3.6;
const AI_COLORS = ['#e8e4da', '#5a83a8', '#c94f4f', '#e0b34c', '#5f9e7a', '#7d8790', '#b3c7d6', '#d98a5b', '#8c6fae', '#3d4a5a'];
function buildTraffic(scene, n) {
  const R = rng(31), ty = ['mini', 'kombi', 'mini', 'suv', 'bulli', 'kombi', 'sport']; const byR = {};
  for (let i = 0; i < n; i++) {
    const type = i === 0 ? 'kombi' : i === 1 ? 'kombi' : ty[Math.floor(R() * ty.length)], sp = i === 0 ? 'police' : i === 1 ? 'taxi' : null;
    const car = buildCar({ ...DEFAULT_CFG, type, color: i === 0 ? '#f2f5f7' : i === 1 ? '#f5ecc8' : AI_COLORS[i % AI_COLORS.length], rimColor: '#c5ccd2' }, { ai: true, special: sp, noWheels: true }); scene.add(car.group);
    const k = car.T.R; (byR[k] = byR[k] || []).push(i);
    Traffic.cars.push({ i, car, type, L: car.T.L, x: 0, z: 0, h: 0, v: 0, roll: 0, temper: .86 + R() * .16, wait: 0, blinkT: 0 });
  }
  Traffic.wheels = Object.entries(byR).map(([r, ids]) => { const im = new THREE.InstancedMesh(wheelGeo(+r, 'stahl', '#cdd4da', 'normal'), carMats.wheel, ids.length * 4); im.frustumCulled = false; im.castShadow = false; scene.add(im); return { im, ids }; });
  for (const c of Traffic.cars) respawn(c, null);
}
function setLane(c, d, s) { c.d = d; c.s = s; c.conn = null; c.tail = null; c.commit = false; c.stopped = false; c.wait = 0; c.next = d.next[Math.floor(Math.random() * d.next.length)]; }
function respawn(c, avoid) {
  const ok = dedges.filter(d => d.ok && d.laneLen > 14);
  for (let k = 0; k < 200; k++) {
    const d = ok[Math.floor(Math.random() * ok.length)], s = 4 + Math.random() * (d.laneLen - 10), p = lanePos(d, s);
    if (avoid && Math.hypot(p.x - avoid.x, p.z - avoid.z) < (k < 120 ? 90 : 45)) continue;
    if (Traffic.cars.some(o => o !== c && o.d && Math.hypot(o.x - p.x, o.z - p.z) < 14)) continue;
    setLane(c, d, s); c.v = ms(d.limit) * .5; c.x = p.x; c.z = p.z; c.h = p.h; return;
  }
}
// Position auf dem Weg des Autos, a Meter voraus
const _po = {};
function pathAhead(c, a, out) {
  if (!c.conn) { const s = c.s + a; if (s <= c.d.laneLen) return lanePos(c.d, s, out); const r = s - c.d.laneLen; if (r <= c.next.len) return connPos(c.next, r, out); return lanePos(c.next.out, r - c.next.len, out); }
  const r = c.cs + a; if (r <= c.conn.len) return connPos(c.conn, r, out); return lanePos(c.conn.out, r - c.conn.len, out);
}
function polyDist(conn, x, z, from = 0) { let m = 1e9; conn.pts.forEach((p, i) => { if (conn.cl[i] >= from) m = Math.min(m, Math.hypot(p[0] - x, p[1] - z)); }); return m; }
// Darf Fahrzeug me jetzt in die Kreuzung einfahren? Gibt '' oder den Grund fürs Warten zurück
function denyReason(me, conn, dist) {
  const d = me.d, n = d.b, ctrl = d.endCtrl;
  if (ctrl === 'light') { const s = lightState(n, d.h, Traffic.T); if (s === 'g') me.yKey = null; else if (s !== 'y') return 'light'; else { if (me.yKey !== d.id) { me.yKey = d.id; me.yGo = dist < me.v * me.v / 9; } if (!me.yGo) return 'light'; } } // bei Gelb einmal entscheiden
  if (ctrl === 'stop' && !me.stopped) return 'stop';
  if (ctrl === 'free') return '';
  for (const o of Traffic.cars) { if (o === me) continue; if (!o.conn && o.d === conn.out && o.s < 9 && o.v < 2.5) return 'full'; }
  for (const o of Traffic.cars) {
    if (o === me) continue; const oc = o.conn && o.conn.node === n ? o.conn : o.commit && o.d.b === n ? o.next : o.tail && o.tail.node === n ? o.tail : null;
    if (oc) { if (conn.conf.has(oc.id)) return 'busy'; continue; }
    if (o.conn || o.d.b !== n || o.d === d) continue; const oc2 = o.next; if (!conn.conf.has(oc2.id) || !hasPrio(oc2, conn)) continue;
    const od = o.d.laneLen - o.s; if (ctrl === 'light' && lightState(n, o.d.h, Traffic.T) !== 'g') continue;
    if (od / Math.max(o.v, 3.5) < 4 && od < 50 && !(o.v < .4 && me.wait > 3 + me.i % 5)) return 'prio';
  }
  const p = Player.agent; if (p && p !== me && Player.active) {
    if (p.inJ && p.inJ.node === n) { const cs = estConns(p.inJ.d); if ((p.v > 1.2 && cs.some(k => conn.conf.has(k.id))) || polyDist(conn, p.x, p.z) < 2.5) return 'player'; }
    else if (p.d && p.d.b === n && p.d !== d) { const od = p.d.laneLen - p.s; const cs = estConns(p.d).filter(k => conn.conf.has(k.id) && hasPrio(k, conn)); if (cs.length && od < 34 && !(ctrl === 'light' && lightState(n, p.d.h, Traffic.T) !== 'g')) { if (p.v > 1 ? od / Math.max(p.v, 3.5) < 4 : od < 7 && me.wait < 3.5) return 'player0'; } }
  }
  return '';
}
function estConns(d) { const b = Player.blink; const want = b === 'r' ? 1 : b === 'l' ? 3 : 0; const e = d.next.filter(c => c.mov === want); return e.length ? e : d.next; }
function zebraStop(d, s, v) { // Abstand bis zur Haltelinie, wenn dort jemand quert
  const e = d.edge; if (e.zAt == null) return null; const zs = (d === e.fw ? e.zAt : e.len - e.zAt) - J - 2.6 - 2.5; const gap = zs - s; if (gap < -1.2) return null;
  for (const p of Peds.list) if (p.e === e && (p.st === 'cross' || p.st === 'wait')) { if (p.st === 'wait' && gap < v * v / 12 - .3) continue; return gap; } return null;
}
function updateTraffic(dt) {
  Traffic.T += dt; const P = Player.agent;
  for (const c of Traffic.cars) {
    let lim = ms(c.d.limit) * c.temper; const gaps = []; c.hindP = false; let why = '';
    if (!c.conn) {
      const stopS = c.d.laneLen - c.L / 2 - .3, dist = stopS - c.s; const turn = c.next.mov === 0 ? 99 : c.next.mov === 1 ? 5 : 6;
      const free = c.d.endCtrl === 'free'; const dEnd = c.d.laneLen - c.s; lim = Math.min(lim, Math.sqrt(turn * turn + 2 * 2.6 * Math.max(0, dEnd)));
      if (!free && !c.commit) {
        if (c.d.endCtrl === 'yield' || c.d.endCtrl === 'rvl') lim = Math.min(lim, Math.sqrt(4.5 * 4.5 + 2 * 2.6 * Math.max(0, dist)));
        if (dist < c.v * c.v / 5 + 5) { why = denyReason(c, c.next, dist); if (why) { gaps.push(dist); if (why === 'player' || why === 'player0') c.hindP = why === 'player' && c.v > .6; } if (dist < 1.2 && c.v < .35) { c.stopped = true; c.wait += dt; } if (!why && dist < .15) c.commit = true; }
      }
      const z = zebraStop(c.d, c.s, c.v); if (z != null) gaps.push(z);
    } else { lim = Math.min(lim, c.conn.mov === 0 ? 99 : c.conn.mov === 1 ? 5 : 6); const z = zebraStop(c.conn.out, c.cs - c.conn.len, c.v); if (z != null && z < 14) gaps.push(z); }
    // Freie Bahn voraus prüfen
    const look = c.v * c.v / 6 + 9, ph = c.h; let blocked = null;
    for (let a = c.L / 2 + .8; a < look && !blocked; a += 1.5) {
      const q = pathAhead(c, a, _po);
      if (Player.active) for (const k of [-1, 0, 1]) { const px = P.x - Math.sin(P.h) * k * 1.3, pz = P.z - Math.cos(P.h) * k * 1.3; if ((px - q.x) ** 2 + (pz - q.z) ** 2 < 3.2) { blocked = 'p'; gaps.push(a - c.L / 2 - 1.9); if (c.v > .6) c.hindP = true; break; } }
      if (blocked) break;
      for (const o of Traffic.cars) { if (o === c) continue; const dx = o.x - q.x, dz = o.z - q.z; if (dx * dx + dz * dz > 14) continue; if (Math.cos(o.h - ph) < .15) continue; const bx = o.x + Math.sin(o.h) * o.L * .32 - q.x, bz = o.z + Math.cos(o.h) * o.L * .32 - q.z; if (bx * bx + bz * bz < 2.4 || dx * dx + dz * dz < 2.4) { blocked = 'c'; gaps.push(a - c.L / 2 - 1.9); break; } }
      if (blocked) break;
      for (const p of Peds.list) if (p.st === 'cross' && (p.x - q.x) ** 2 + (p.z - q.z) ** 2 < 2.6) { blocked = 'f'; gaps.push(a - c.L / 2 - 1.8); break; }
    }
    let vt = lim; for (const g of gaps) vt = Math.min(vt, g <= .1 ? 0 : Math.sqrt(2 * 3.2 * g));
    const oldV = c.v; if (vt > c.v) c.v = Math.min(vt, c.v + 2.6 * dt); else c.v = Math.max(vt, c.v - (blocked === 'p' ? 11 : 7.5) * dt); c.brk = c.v < oldV - .5 * dt || c.v < .3;
    if (blocked === 'p' && c.v < .5) { c.honk = (c.honk || 0) + dt; if (c.honk > 7) { c.honk = 0; Snd.honkAI(c); } } else if (blocked !== 'p') c.honk = 0;
    const ds = c.v * dt; c.roll -= ds;
    if (!c.conn) { c.s += ds; if (c.tail && c.s > c.L / 2 + 1.5) c.tail = null; if (c.s >= c.d.laneLen) { c.conn = c.next; c.cs = c.s - c.d.laneLen; c.commit = false; } }
    else { c.cs += ds; if (c.cs >= c.conn.len) { const o = c.conn, r = c.cs - o.len; setLane(c, o.out, r); c.tail = o; } }
    const q = c.conn ? connPos(c.conn, c.cs, _po) : lanePos(c.d, c.s, _po); c.x = q.x; c.z = q.z; c.h += angDiff(q.h, c.h) * Math.min(1, dt * 12);
    // Feststecker unauffällig woanders neu einsetzen
    if (c.v < .15 && why !== 'light') { c.stuck = (c.stuck || 0) + dt; if (c.stuck > 22 && (!Player.active || Math.hypot(c.x - P.x, c.z - P.z) > 45)) { c.stuck = 0; respawn(c, P); } } else c.stuck = 0; c.why = why;
    const near = Math.hypot(c.x - P.x, c.z - P.z) < 170; c.car.group.visible = near || !Player.active; c.car.group.position.set(c.x, 0, c.z); c.car.group.rotation.y = c.h; const nx = c.conn || c.next, bl = c.conn || c.d.laneLen - c.s < 32 ? nx.mov : 0, on = Traffic.T * 1.4 % 1 < .5; c.car.setLights(World.t.night > .3, c.brk, bl === 3 && on, bl === 1 && on); if (c.car.blue) c.car.blue.emissiveIntensity = .4;
  }
  for (const { im, ids } of Traffic.wheels) { ids.forEach((id, j) => { const c = Traffic.cars[id]; const r = c.roll / c.car.T.R; c.car.wheelLocal.forEach((w, k) => { _pm.compose(_p.set(...w), _pq.setFromEuler(_e.set(r, k < 2 ? clamp((c.conn && c.conn.mov === 3 ? .4 : c.conn && c.conn.mov === 1 ? -.45 : 0), -.5, .5) : 0, 0)), _s.set(1, 1, 1)).premultiply(c.car.group.visible ? c.car.group.matrixWorld : _root.makeScale(0, 0, 0)); im.setMatrixAt(j * 4 + k, _pm); }); }); im.instanceMatrix.needsUpdate = true; }
}
function zebraSafe(e, ped) { // Kann jeder heranfahrende Wagen noch halten?
  const chk = (d, s, v, L) => { const zs = (d === e.fw ? e.zAt : e.len - e.zAt) - J - 2.6 - L / 2, gap = zs - s; if (gap < -9) return true; if (gap < 0) return v < .3 && gap < -5; return v < .4 || gap > v * v / 7 + 1.5; };
  for (const c of Traffic.cars) if (!c.conn && c.d.edge === e && !chk(c.d, c.s, c.v, c.L)) return false;
  const p = Player.agent; if (Player.active && p.edge === e && p.hd && !chk(p.hd, p.along - J, p.v, 4.2)) return false; return true;
}

// ---------------------------------------------------------------- Spielerauto
const Player = { active: false, agent: { x: 0, z: 0, h: 0, v: 0, i: 99, wait: 0 }, blink: '', car: null, steer: 0, lights: false, fuel: 0, dist: 0, y: 0, pitch: 0, rollA: 0, hist: [] };
function placePlayer(d, s) {
  const A = Player.agent, p = lanePos(d, Math.max(1, s)); A.x = p.x; A.z = p.z; A.h = p.h; A.v = 0; A.inJ = null; A.d = A.hd = d; A.edge = d.edge; A.along = J + Math.max(1, s); A.latR = LANE; A.dot = 1; A.s = s; Player.steer = 0; Player.lastD = d; Player.blink = ''; Rules.reset(); camSnap = true;
  for (const c of Traffic.cars) if (Math.hypot(c.x - A.x, c.z - A.z) < 13) respawn(c, A);
}
function updatePlayer(dt, inp) {
  const A = Player.agent, T = Player.car.T, tol = Game.mode === 'easy'; let acc = 0; const vmax = ms(T.vmax * 1.9 + 20);
  const grip = { spar: .93, normal: 1, breit: 1.08 }[Game.cfg.tyre];
  if (inp.gas > 0) { if (A.v < -.2) acc = 9; else acc = T.acc * inp.gas * (1 - Math.pow(clamp(A.v / vmax, 0, 1), 2)); }
  if (inp.brake > 0) { if (A.v > .25) acc = -9.5 * grip * inp.brake; else if (!inp.brakeHeld || A.v < -.1) acc = -2.6 * inp.brake; else acc = 0; }
  if (inp.hand) acc = -Math.sign(A.v) * 10 * grip; const drag = .35 + .012 * A.v * A.v * .35; const ov = A.v; A.v += acc * dt; if (!inp.gas && !(inp.brake && A.v < 0)) { const s = Math.sign(A.v); A.v -= s * drag * dt; if (Math.sign(A.v) !== s) A.v = 0; } if (inp.hand && Math.sign(A.v) !== Math.sign(ov)) A.v = 0; if (inp.brake && ov > 0 && A.v < 0) A.v = 0; A.v = clamp(A.v, -4, vmax);
  const maxS = .6 / (1 + Math.pow(Math.abs(A.v) / 10, 2) * 1.25); let tgt = inp.steer * maxS;
  if (tol && !inp.steer && A.hd && !A.inJ && A.v > 2 && A.along > J && A.along < A.hd.len - J) { const e = angDiff(-A.hd.h * Math.PI / 2, A.h), la = A.latR - LANE; if (Math.abs(e) < .4 && Math.abs(la) < 2.4) tgt = clamp(e * 1.1 + clamp(la * .1, -.12, .12), -.09, .09); }
  Player.steer = damp(Player.steer, tgt, inp.steer ? 6.5 : 9, dt); const wb = Player.car.wb; A.h += A.v / wb * Math.tan(Player.steer) * dt; const fx = -Math.sin(A.h), fz = -Math.cos(A.h); A.x += fx * A.v * dt; A.z += fz * A.v * dt; Player.dist += Math.abs(A.v) * dt;
  Player.fuel += dt * .00022 + Math.abs(A.v) * dt * carUse(Game.cfg) / 1e5 * (.5 + Math.max(0, acc / T.acc) * .95 + Math.pow(Math.max(0, kmh(A.v) - 50) / 50, 2));
  // Häuser und Geländer
  for (const b of colliders) for (const k of [-1.15, 1.15]) { const px = A.x + fx * k, pz = A.z + fz * k, r = .92; const cx = clamp(px, b.x0, b.x1), cz = clamp(pz, b.z0, b.z1); let dx = px - cx, dz = pz - cz, q = Math.hypot(dx, dz); if (q < r) { if (q < 1e-4) { const e = [px - b.x0, b.x1 - px, pz - b.z0, b.z1 - pz], m = Math.min(...e), i = e.indexOf(m); dx = i === 0 ? -1 : i === 1 ? 1 : 0; dz = i === 2 ? -1 : i === 3 ? 1 : 0; q = -m; A.x += dx * (r - q); A.z += dz * (r - q); } else { A.x += dx / q * (r - q); A.z += dz / q * (r - q); } if (Math.abs(A.v) > 2) Snd.bump(Math.abs(A.v)); A.v *= -.15; } }
  // Andere Autos
  for (const c of Traffic.cars) { if (Math.abs(c.x - A.x) > 7 || Math.abs(c.z - A.z) > 7) continue; let hit = false; const cf = [-Math.sin(c.h), -Math.cos(c.h)]; for (const k of [-1.2, 1.2]) for (const j of [-1.2, 1.2]) { const dx = A.x + fx * k - c.x - cf[0] * j, dz = A.z + fz * k - c.z - cf[1] * j, q = Math.hypot(dx, dz) || .01; if (q < 1.82) { A.x += dx / q * (1.82 - q); A.z += dz / q * (1.82 - q); hit = true; } } if (hit) { const rel = Math.abs(A.v) + c.v; if (rel > 1) Snd.bump(rel); if (Math.abs(A.v) > .8) Rules.crash(c); A.v *= -.2; c.v = 0; } }
  // Lage auf dem Netz
  const L = locate(A.x, A.z); Player.loc = L; A.edge = L.edge; if (L.edge) { const e = L.edge, dot = fx * e.fw.fx + fz * e.fw.fz; A.dot = Math.abs(dot); const hd = dot >= 0 ? e.fw : e.bw; A.hd = hd; A.along = hd === e.fw ? L.along : e.len - L.along; A.latR = hd === e.fw ? L.lat : -L.lat; }
  const curb = L.road ? 0 : .15; Player.y = damp(Player.y, curb, 14, dt); Player.pitch = damp(Player.pitch, clamp(-acc * .006, -.05, .06), 7, dt); Player.rollA = damp(Player.rollA, clamp(A.v * A.v / wb * Math.tan(Player.steer) * .009, -.055, .055), 6, dt);
  const C = Player.car; C.group.position.set(A.x, Player.y, A.z); C.group.rotation.y = A.h; C.body.rotation.x = -Player.pitch; C.body.rotation.z = -Player.rollA; Player.roll = (Player.roll || 0) - A.v * dt / T.R; for (const w of C.wheels) { w.m.rotation.x = Player.roll; if (w.front) w.st.rotation.y = Player.steer; } for (const a of C.anim) a(dt, Math.abs(A.v));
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
  crash: { sec: 20, sign: 'crash', title: 'Unfall gebaut', say: 'Das hat gerumst! Zum Glück ist niemand verletzt. Halte mehr Abstand und bremse früher.' },
};
const Rules = {
  t: {}, cool: 0,
  reset() { this.t = {}; this.pj = null; this.prevF = null; this.minV = 9; this.cool = 2; this.zPrev = null; Player.agent.inJ = null; this.overT = 0; this.wasLim = null; this.limT = 0; },
  crash(c) { if (this.cool > 0) return; const A = Player.agent; const j = A.inJ; if (j) { const me = j.d.next.find(k => k === (estConns(j.d)[0])), oc = c.conn || (c.d && c.next); if (me && oc && oc.node === j.node && oc.in !== j.d && hasPrio(oc, me)) return this.fire(this.prioKind(j.d, oc)); } this.fire('crash'); },
  prioKind(d, oc) { const rel = (oc.in.h - d.h + 4) % 4; if (rank[oc.in.endCtrl] === rank[d.endCtrl] && rel === 2) return 'left'; return d.endCtrl === 'rvl' ? 'rvl' : d.endCtrl === 'light' ? 'left' : d.endCtrl === 'main' ? 'left' : 'yield'; },
  fire(k, o = {}) { if (this.cool > 0 || !Player.active) return; this.cool = 3; const A = Player.agent; let d = null, s = 0; const j = A.inJ || this.lastJ;
    if (['red', 'stop', 'yield', 'rvl', 'left', 'blink'].includes(k) && j) { d = j.d; s = d.laneLen - 15; } else if (k === 'oneway') { d = Player.lastD; s = d.laneLen - 15; } else if (k === 'zebra') { d = A.hd; s = (d === d.edge.fw ? d.edge.zAt : d.len - d.edge.zAt) - J - 16; } else if (k === 'speed') d = null; else if (k === 'crash') { d = A.inJ ? A.inJ.d : A.hd; s = A.inJ ? d.laneLen - 15 : A.along - J - 10; } else { d = A.hd && A.hd.ok && !Player.loc.node ? A.hd : Player.lastD; s = d === A.hd ? A.along - J : d.laneLen - 13; }
    if (d && !d.ok) d = d.rev.ok ? d.rev : Player.lastD; if (d) s = clamp(s, 1, d.laneLen - 6); Game.police(k, d ? { d, s } : null, o); },
  update(dt) {
    const A = Player.agent, L = Player.loc; this.cool = Math.max(0, this.cool - dt); const easy = Game.mode === 'easy', t = this.t; if (!L) return; const inNode = L.node && L.node.type !== 'free' || L.node;
    const tick = (k, c, lim) => { t[k] = c ? (t[k] || 0) + dt : Math.max(0, (t[k] || 0) - dt * 3); return t[k] > lim; };
    // Agent für andere Autos
    const hd = A.hd, aligned = A.dot > .75; A.d = null; if (hd && aligned && hd.ok && !A.inJ && A.latR > -.6 && L.road) { A.d = hd; A.s = A.along - J; if (!L.node && A.latR > 0) Player.lastD = hd; }
    // Kreuzung
    if (!A.inJ && hd && aligned && hd.ok && Math.abs(A.latR) < HALF + .5) {
      const F = hd.len - A.along - 2.1, key = hd.id; const line = hd.sl - .35; if (this.prevKey !== key) { this.prevF = null; this.minV = 9; } if (F < hd.sl + 7 && F > hd.sl - .4) this.minV = Math.min(this.minV, Math.abs(A.v));
      if (this.prevF != null && this.prevF >= line && F < line && A.v > 0 && hd.endCtrl !== 'free') {
        const n = hd.b; A.inJ = this.lastJ = { node: n, d: hd, t: 0, cand: new Map(), hind: new Set(), bl: new Set(Player.blink ? [Player.blink] : []) }; this.scan();
        if (hd.endCtrl === 'light') { const st = lightState(n, hd.h, Traffic.T); if (st === 'r' || st === 'ry') { this.fire('red'); return; } } if (hd.endCtrl === 'stop' && this.minV > (easy ? .8 : .45)) { this.fire('stop'); return; }
      } this.prevF = F; this.prevKey = key;
    }
    if (A.inJ) { const j = A.inJ, n = j.node; j.t += dt; if (Player.blink) j.bl.add(Player.blink); if (j.wasSlow && A.v > 1.2) { this.scan(); } j.wasSlow = A.v < .8;
      for (const c of Traffic.cars) if (c.hindP && j.cand.has(c)) j.hind.add(c);
      const dx = A.x - n.x, dz = A.z - n.z, R0 = J + .6; if (Math.max(Math.abs(dx), Math.abs(dz)) > R0) { const h = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 1 : 3) : (dz > 0 ? 2 : 0), mov = (h - j.d.h + 4) % 4; if (mov === 2 && Math.max(Math.abs(dx), Math.abs(dz)) < j.d.sl + 2.5 && A.dot > .5 && A.hd === j.d) { /* steht noch vor der Kreuzung */ } else { A.inJ = null; this.prevF = null; const me = j.d.next.find(c => c.mov === mov); this.lastJ = j; if (me) { for (const c of j.hind) { const oc = j.cand.get(c); if (me.conf.has(oc.conn.id) && (hasPrio(oc.conn, me) || (oc.in && !hasPrio(me, oc.conn)))) { this.fire(this.prioKind(j.d, oc.conn)); return; } } const need = mov === 1 ? 'r' : mov === 3 ? 'l' : null; if (need && !j.bl.has(need)) { if (!easy) { this.fire('blink'); return; } else Game.toast('Denk beim Abbiegen an den Blinker', 'blink'); } if (need) Game.stats.turns++; } Player.blink = ''; } } }
    // Tempo
    if (L.edge && A.hd) { const lim = L.node ? Math.max(...L.node.arms.filter(Boolean).map(a => a.edge.limit)) : L.edge.limit; if (this.wasLim > lim) this.limT = 2.6; this.wasLim = lim; this.limT = Math.max(0, (this.limT || 0) - dt); Player.limit = lim; const over = kmh(A.v) - lim; if (over > this.overMax || !t.speed) this.overMax = over; if (tick('speed', over > (easy ? 10 : 6) && this.limT <= 0, easy ? 2 : 1.2)) { const l = lim; this.fire('speed', { sign: l === 30 ? 'v30' : 'v50', say: `Du warst mit ${Math.round(kmh(A.v))} km/h unterwegs. Hier sind höchstens ${l} erlaubt. ${l === 30 ? 'In der Zone 30 spielen oft Kinder.' : 'Je schneller du bist, desto länger ist der Bremsweg.'}` }); A.v = ms(lim); t.speed = 0; return; } }
    // Einbahnstraße, falsche Seite, Gehweg
    const onE = !L.node && L.road && hd && aligned && Math.abs(A.v) > 1; if (tick('oneway', onE && !hd.ok && A.v > 0, .7)) { this.fire('oneway'); return; }
    if (tick('side', onE && hd.ok && hd.edge.ow == null && A.latR < -.35 && A.v > 0, easy ? 2.4 : 1.4)) { this.fire('side'); return; }
    if (tick('walk', !L.road, easy ? 1.1 : .7)) { this.fire('walk'); return; }
    // Zebrastreifen
    const e = L.edge; if (e && e.zAt != null && hd && aligned && !L.node) { const zp = hd === e.fw ? e.zAt : e.len - e.zAt, F = zp - 2.2 - A.along - 2.1; for (const p of Peds.list) if (p.e === e && p.st === 'wait' && p.t < dt * 1.5) p.pOK = F > A.v * A.v / 8 + 7 || F < -5; if (this.zPrev != null && this.zE === hd && this.zPrev > 0 && F <= 0 && A.v > .5) { for (const p of Peds.list) if (p.e === e) { const lat = hd === e.fw ? p.lat : -p.lat, dir = hd === e.fw ? p.dirL : -p.dirL; const cr = p.st === 'cross' && p.seen > 1.5 && !((lat - A.latR) * dir > 2.2); if (cr || (p.st === 'wait' && p.pOK && p.t > .5)) { this.fire('zebra'); return; } } } this.zPrev = F; this.zE = hd; } else this.zPrev = null;
    for (const p of Peds.list) if (p.st === 'cross' && !p.jump) { const dx = p.x - A.x, dz = p.z - A.z, fx = -Math.sin(A.h), fz = -Math.cos(A.h), f = dx * fx + dz * fz, r = Math.abs(dx * -fz + dz * fx); if (Math.abs(f) < 2.9 && r < 1.3 && Math.abs(A.v) > 1) { p.jump = .6; if (p.seen > 1.2) { this.fire('zebra'); return; } } }
  },
  scan() { const j = Player.agent.inJ, n = j.node; for (const c of Traffic.cars) { const ic = c.conn && c.conn.node === n ? c.conn : c.commit && c.d.b === n ? c.next : null; if (ic) { if (ic.in !== j.d) j.cand.set(c, { conn: ic, in: true }); } else if (!c.conn && c.d.b === n && c.d !== j.d) { const od = c.d.laneLen - c.s; if (j.d.endCtrl === 'light' && lightState(n, c.d.h, Traffic.T) !== 'g') continue; if (c.v > 2 && od / c.v < (Game.mode === 'easy' ? 2 : 2.4)) j.cand.set(c, { conn: c.next, in: false }); else j.cand.delete(c); } } },
};
