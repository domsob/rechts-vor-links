// ---------------------------------------------------------------- Autos
// Profile: [Position 0=vorn..1=hinten, Höhe]. belt = Unterkante Fenster / Motorhaube, roof = Dachlinie
const CAR_TYPES = {
  mini: { name: 'Knirps', info: 'Klein, wendig und sparsam', L: 3.5, W: 1.72, clr: .24, R: .34, wf: .2, wr: .8, belt: [[0, .72], [.06, .82], [.26, .94], [.6, .97], [.95, .95], [1, .82]], roof: [[.2, .9], [.42, 1.5], [.55, 1.56], [.86, 1.5], [.985, .92]], ws: [.22, .42], rs: [.87, .98], pil: [[.6, .635]], sideG: [.32, .9], vmax: 155, acc: 4.6, use: 4.6, tum: .16 },
  kombi: { name: 'Kombi', info: 'Bequem mit viel Platz', L: 4.5, W: 1.84, clr: .23, R: .35, wf: .19, wr: .79, belt: [[0, .68], [.05, .78], [.28, .94], [.6, .97], [.95, .97], [1, .85]], roof: [[.24, .9], [.41, 1.42], [.52, 1.49], [.9, 1.42], [.985, .95]], ws: [.26, .41], rs: [.91, .98], pil: [[.555, .585], [.76, .785]], sideG: [.33, .93], vmax: 185, acc: 5, use: 6, tum: .17 },
  sport: { name: 'Flitzer', info: 'Flach und schnell. Braucht mehr Benzin', L: 4.25, W: 1.9, clr: .17, R: .36, wf: .19, wr: .8, belt: [[0, .5], [.05, .6], [.3, .8], [.6, .86], [.85, .9], [.96, .88], [1, .74]], roof: [[.29, .76], [.48, 1.16], [.57, 1.2], [.7, 1.13], [.92, .87]], ws: [.31, .48], rs: [.7, .91], pil: [[.66, .7]], sideG: [.4, .84], vmax: 200, acc: 7.2, use: 9, tum: .24 },
  suv: { name: 'Kraxler', info: 'Groß und hoch. Man sieht weit', L: 4.5, W: 1.96, clr: .36, R: .42, wf: .19, wr: .8, belt: [[0, .86], [.04, 1], [.27, 1.12], [.6, 1.14], [.96, 1.13], [1, .98]], roof: [[.24, 1.08], [.38, 1.7], [.47, 1.78], [.9, 1.74], [.985, 1.12]], ws: [.26, .38], rs: [.91, .98], pil: [[.55, .585], [.77, .8]], sideG: [.32, .92], vmax: 175, acc: 4.8, use: 8.4, tum: .14 },
  bulli: { name: 'Bulli', info: 'Der gemütliche Bus für alle', L: 4.4, W: 1.86, clr: .27, R: .36, wf: .17, wr: .78, belt: [[0, .92], [.03, 1.04], [.1, 1.12], [.5, 1.13], [.97, 1.13], [1, 1]], roof: [[.03, 1], [.17, 1.84], [.26, 1.96], [.9, 1.95], [.99, 1.08]], ws: [.05, .165], rs: [.92, .985], pil: [[.31, .34], [.53, .555], [.74, .765]], sideG: [.1, .93], vmax: 150, acc: 3.9, use: 7.6, tum: .1 },
};
function curve(pts, u) { // monotone kubische Interpolation
  if (u <= pts[0][0]) return pts[0][1]; const n = pts.length; if (u >= pts[n - 1][0]) return pts[n - 1][1]; let i = 0; while (pts[i + 1][0] < u) i++;
  const sl = k => (pts[k + 1][1] - pts[k][1]) / (pts[k + 1][0] - pts[k][0]); const tan = k => { if (k <= 0) return sl(0); if (k >= n - 1) return sl(n - 2); const a = sl(k - 1), b = sl(k); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const h = pts[i + 1][0] - pts[i][0], t = (u - pts[i][0]) / h, m0 = tan(i) * h, m1 = tan(i + 1) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * pts[i + 1][1] + (t3 - t2) * m1;
}
const UVH = 6.4; // Abwicklung der Karosserie in Metern: Mitte = Dachmitte, außen = Seiten
const carGeoCache = {};
function carGeo(type) {
  if (carGeoCache[type]) return carGeoCache[type];
  const T = CAR_TYPES[type], { L, W, R } = T, ra = R * 1.2, pos = [], uv = [], paint = [], glass = [], uf = T.wf * L, ur = T.wr * L;
  const hwAt = u => { const q = Math.abs(2 * u / L - 1); let h = W / 2 * (1 - .13 * Math.pow(q, 5)); for (const w of [uf, ur]) h += .035 * Math.exp(-Math.pow((u - w) / .42, 2)); return h; };
  const topAt = u => curve(T.belt, u / L);
  const er = .22, ins = u => { const e = Math.min(u, L - u); return e >= er ? 0 : er - Math.sqrt(Math.max(0, er * er - (er - e) * (er - e))); };
  const st = new Set(); for (let i = 0; i <= 44; i++) st.add(i / 44 * L); for (const e of [0, .01, .03, .06, .1, .15, .22]) { st.add(e); st.add(L - e); }
  for (const w of [uf, ur]) { for (let k = 0; k <= 14; k++) st.add(w + ra * Math.cos(k / 14 * Math.PI)); st.add(w - ra - .004); st.add(w + ra + .004); }
  const US = [...st].sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > .0015);
  const push = (x, y, z, a) => { pos.push(x, y, z); uv.push((z + L / 2) / 5.2, .5 + a / UVH); return pos.length / 3 - 1; };
  const NS = 7, NA = 5, NT = 5, half = NS + NA + NT; // Seite, Rundung, oben
  const rings = US.map(u => {
    const i = ins(u), hw = hwAt(u) - i, yt = topAt(u) - i * .8, z = u - L / 2; let yb = T.clr + i * .7;
    for (const w of [uf, ur]) { const d = Math.abs(u - w); if (d <= ra) yb = Math.max(yb, R + Math.sqrt(ra * ra - d * d)); }
    const rs = .13, ring = [], H = []; yb = Math.min(yb, yt - rs - .03);
    for (let k = 0; k <= NS; k++) { const t = k / NS, y = lerp(yb, yt - rs, t), g = clamp((y - T.clr) / (yt - T.clr), 0, 1); H.push([hw - .05 * Math.pow(1 - g, 2) - .035 * g * g, y, 1 + 2.2 - y]); }
    const hx = H[NS][0]; for (let k = 1; k <= NA; k++) { const a = k / NA * Math.PI / 2; const aS = 1 + 2.2 - (yt - rs), t = k / NA; H.push([hx - rs + rs * Math.cos(a), yt - rs + rs * Math.sin(a), lerp(aS, hx - rs, t)]); }
    const tx = hx - rs; for (let k = 1; k <= NT; k++) { const x = tx * (1 - k / NT); H.push([x, yt + .035 * (1 - (x / tx) ** 2), x]); }
    for (let k = 0; k <= half; k++) ring.push(push(-H[k][0], H[k][1], z, -H[k][2])); for (let k = half - 1; k >= 0; k--) ring.push(push(H[k][0], H[k][1], z, H[k][2])); return ring;
  });
  const N = rings[0].length; for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < N - 1; k++) { const a = rings[i][k], b = rings[i + 1][k], c = rings[i + 1][k + 1], d = rings[i][k + 1]; paint.push(a, b, d, b, c, d); }
  for (const [ri, fl] of [[rings[0], 1], [rings[rings.length - 1], 0]]) { const h2 = (N - 1) / 2; for (let k = 0; k < h2; k++) { const a = ri[k], b = ri[k + 1], c = ri[N - 2 - k], d = ri[N - 1 - k]; if (b === c) { fl ? paint.push(a, b, d) : paint.push(a, d, b); } else fl ? paint.push(a, b, d, b, c, d) : paint.push(a, d, b, b, d, c); } }
  // Fahrgastzelle
  const c0 = T.roof[0][0] * L, c1 = T.roof[T.roof.length - 1][0] * L, cs = new Set(); for (let i = 0; i <= 34; i++) cs.add(lerp(c0, c1, i / 34)); const edgesU = [...T.ws, ...T.rs, ...T.pil.flat(), ...T.sideG]; edgesU.forEach(e => cs.add(e * L));
  const CU = [...cs].sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > .004), CS = 6, CA = 5, CT = 6, ch = CS + CA + CT;
  const cr = CU.map(u => {
    const yb = topAt(u) - .06, yr = Math.max(yb + .015, curve(T.roof, u / L)), z = u - L / 2, hwb = hwAt(u) - .085, h = yr - yb, hwt = hwb - T.tum * h / .6, rr2 = Math.min(.14, h * .45), H = [];
    for (let k = 0; k <= CS; k++) { const t = k === 0 ? 0 : k === 1 ? .14 : lerp(.14, 1, (k - 1) / (CS - 1)), y = lerp(yb, yr - rr2, t); H.push([lerp(hwb, hwt, (y - yb) / h) + .02 * Math.sin(t * Math.PI), y, 3.2 - y]); }
    const hx = H[CS][0]; for (let k = 1; k <= CA; k++) { const a = k / CA * Math.PI / 2; H.push([hx - rr2 + rr2 * Math.cos(a), yr - rr2 + rr2 * Math.sin(a), lerp(3.2 - (yr - rr2), hx - rr2, k / CA)]); }
    const tx = hx - rr2; for (let k = 1; k <= CT; k++) { const x = tx * (1 - k / CT); H.push([x, yr + .04 * (1 - (x / tx) ** 2) * smooth(h / .5), x]); }
    const ring = []; for (let k = 0; k <= ch; k++) ring.push(push(-H[k][0], H[k][1], z, -H[k][2])); for (let k = ch - 1; k >= 0; k--) ring.push(push(H[k][0], H[k][1], z, H[k][2])); return ring;
  });
  const inR = (u, a) => u > a[0] * L && u < a[1] * L; const CN = cr[0].length;
  for (let i = 0; i < cr.length - 1; i++) { const u = (CU[i] + CU[i + 1]) / 2; for (let k = 0; k < CN - 1; k++) { const kk = k < ch ? k : CN - 2 - k; let isG = false; if (kk >= CS + 2) isG = inR(u, T.ws) || inR(u, T.rs); else if (kk >= 1 && kk < CS) isG = inR(u, T.sideG) && !T.pil.some(p => inR(u, p)); const a = cr[i][k], b = cr[i + 1][k], c = cr[i + 1][k + 1], d = cr[i][k + 1]; (isG ? glass : paint).push(a, b, d, b, c, d); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex([...paint, ...glass]); g.addGroup(0, paint.length, 0); g.addGroup(paint.length, glass.length, 1); g.computeVertexNormals();
  return carGeoCache[type] = { geo: g, T, hwAt, topAt, uf, ur, roofAt: u => curve(T.roof, u / L) };
}
// Lack mit Fugen, Türgriffen und Muster
const PATTERNS = { none: 'Ohne', stripes: 'Streifen', flames: 'Flammen', dots: 'Punkte', bolt: 'Blitz', stars: 'Sterne', hearts: 'Herzen', rainbow: 'Regenbogen', checker: 'Karo' };
function paintTex(type, base, pat, col2, special) {
  const T = CAR_TYPES[type], cv = document.createElement('canvas'), PW = 1024, PH = 1280; cv.width = PW; cv.height = PH; const c = cv.getContext('2d'), sx = PW / 5.2, sy = PH / UVH; c.fillStyle = base; c.fillRect(0, 0, PW, PH);
  // side(fn): zeichnet auf beide Seiten, x = Meter ab Front, y = Höhe in Metern
  const side = fn => { for (const s of [-1, 1]) { c.save(); c.translate(0, PH / 2); c.scale(sx, sy * s * -1); /* v wächst nach oben */ c.translate(0, 3.2); c.scale(1, -1); c.beginPath(); c.rect(0, .1, 5.2, 2.1); c.clip(); fn(s); c.restore(); } };
  const top = fn => { c.save(); c.translate(0, PH / 2); c.scale(sx, sy); c.beginPath(); c.rect(0, -1, 5.2, 2); c.clip(); fn(); c.restore(); };
  const L = T.L; c.fillStyle = col2; const heart = (x, y, r) => { c.beginPath(); c.moveTo(x, y - r); c.bezierCurveTo(x - r * 1.9, y + r * .3, x - r * .9, y + r * 1.4, x, y + r * .5); c.bezierCurveTo(x + r * .9, y + r * 1.4, x + r * 1.9, y + r * .3, x, y - r); c.fill(); }; const star = (x, y, r) => { c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + Math.PI / 2, q = k % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); };
  const by = T.belt[2][1];
  if (pat === 'stripes') { top(() => { c.fillRect(0, -.42, 5.2, .3); c.fillRect(0, .12, 5.2, .3); }); side(() => c.fillRect(0, .33, 5.2, .1)); }
  if (pat === 'dots') { const R = rng(3); top(() => { for (let x = .2; x < L; x += .5) for (let k = -1; k <= 1; k++) { c.beginPath(); c.arc(x + (k & 1) * .25, k * .5, .13, 0, 7); c.fill(); } }); side(() => { for (let x = .1; x < L; x += .44) for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(x + (k % 2) * .22, .35 + k * .3, .1, 0, 7); c.fill(); } }); }
  if (pat === 'hearts') { top(() => { for (let x = .35; x < L; x += .75) for (const k of [-.45, .45]) heart(x + (k > 0 ? .37 : 0), k, .15); }); side(() => { for (let x = .3; x < L; x += .6) heart(x, .66 + ((x / .6 | 0) % 2) * .14, .13); }); }
  if (pat === 'stars') { top(() => { for (let x = .35; x < L; x += .7) for (const k of [-.5, .45]) star(x + (k > 0 ? .35 : 0), k, .2); }); side(() => { for (let x = .3; x < L; x += .55) star(x, .62 + ((x / .55 | 0) % 2) * .16, .16); }); }
  if (pat === 'bolt') { side(() => { c.beginPath(); [[.1, .62], [1.7, .8], [1.62, .66], [3, .84], [2.9, .68], [L, .8], [2.7, .52], [2.8, .64], [1.4, .48], [1.5, .6]].forEach(p => c.lineTo(...p)); c.closePath(); c.fill(); }); top(() => { c.beginPath(); [[.1, 0], [.8, .32], [.7, .1], [1.5, .1], [.8, -.3], [.9, -.06]].forEach(p => c.lineTo(...p)); c.closePath(); c.fill(); }); }
  if (pat === 'rainbow') { ['#e8344a', '#ff8a1f', '#ffd21f', '#3fb950', '#2f8fe0', '#8a4fd0'].forEach((q, i) => { c.fillStyle = q; side(() => c.fillRect(0, .88 - i * .085, 5.2, .087)); top(() => c.fillRect(0, -.36 + i * .12, 5.2, .122)); }); }
  if (pat === 'checker') { side(() => { for (let k = 0; k < 40; k++) for (let j = 0; j < 2; j++) if ((k + j) % 2) c.fillRect(k * .13, .56 + j * .13, .13, .13); }); top(() => { for (let k = 0; k < 40; k++) for (let j = 0; j < 4; j++) if ((k + j) % 2) c.fillRect(k * .15, -.3 + j * .15, .15, .15); }); }
  if (pat === 'flames') { const fl = (w, h, y0, dir) => { c.beginPath(); c.moveTo(0, y0); const n = 4; for (let k = 0; k < n; k++) { const a = y0 + dir * h * k / n, b = y0 + dir * h * (k + 1) / n, l = w * (1 - Math.abs(k - 1.2) * .18); c.quadraticCurveTo(l * .7, a, l, (a + b) / 2 + dir * .05); c.quadraticCurveTo(l * .55, b, l * .32, b); } c.lineTo(0, y0 + dir * h); c.closePath(); c.fill(); }; side(() => { c.fillStyle = col2; fl(2.4, .75, .28, 1); c.fillStyle = '#ffd21f'; fl(1.55, .55, .38, 1); }); top(() => { c.fillStyle = col2; fl(1.5, 1.7, -.85, 1); c.fillStyle = '#ffd21f'; fl(.95, 1.3, -.65, 1); }); }
  if (special === 'police') { c.fillStyle = '#1558b0'; side(() => { c.fillRect(0, .4, 5.2, .42); }); c.fillStyle = '#e6ef3a'; side(() => c.fillRect(0, .34, 5.2, .07)); side(s => { c.save(); c.translate(2.35, .61); c.scale(s > 0 ? -1 : 1, -1); c.font = 'bold .3px Arial'; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.scale(.01, .01); c.font = 'bold 32px Arial'; c.fillText('POLIZEI', 0, 0); c.restore(); }); c.fillStyle = '#1558b0'; top(() => c.fillRect(0, -1, 1.1, 2)); }
  if (special === 'taxi') { c.fillStyle = '#222'; side(() => { for (let k = 0; k < 40; k++) for (let j = 0; j < 2; j++) if ((k + j) % 2) c.fillRect(k * .13, .56 + j * .13, .13, .13); }); }
  // Fugen
  side(() => { c.strokeStyle = 'rgba(0,0,0,.42)'; c.lineWidth = .014; const p = T.pil, a = T.sideG[0] * L + .02, m = (p[0][0] + p[0][1]) / 2 * L, e = Math.min(T.wr * L - T.R * 1.2 - .04, (p[1] ? p[1][0] : .72) * L); const y0 = T.clr + .13; c.beginPath(); c.moveTo(a, by + .3); c.lineTo(a, y0 + .1); c.quadraticCurveTo(a, y0, a + .1, y0); c.lineTo(m, y0); c.lineTo(m, by + .3); if (p.length > 1) { c.moveTo(m, y0); c.lineTo(e - .15, y0); c.quadraticCurveTo(e, y0 + .1, e + .02, by + .3); } c.stroke(); c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(m - .27, by - .2, .2, .035); if (p.length > 1) c.fillRect(e - .2, by - .2, .2, .035); });
  if (type !== 'bulli') top(() => { c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = .014; const h = T.ws[0] * L - .08; c.beginPath(); c.moveTo(.16, -.7); c.lineTo(h, -.76); c.lineTo(h, .76); c.lineTo(.16, .7); c.closePath(); c.stroke(); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const COLORS = ['#e23b3b', '#ff7a1a', '#ffc21a', '#7cc242', '#1f9d62', '#23b5b0', '#2f8fe8', '#2747b8', '#7d4bd0', '#f06fae', '#ffffff', '#aab4bd', '#2a2e36', '#8a5a3c'];
const RIMS = { funf: 'Fünfstern', viel: 'Speichen', teller: 'Teller', blume: 'Blume', turbine: 'Turbine', stahl: 'Klassik' };
const TYRES = { spar: 'Sparreifen', normal: 'Normal', breit: 'Breit' };
const ROOFS = { none: 'Leer', koffer: 'Koffer', surf: 'Surfbrett', taxi: 'Taxischild', ente: 'Badeente', dino: 'Dino', box: 'Dachbox', propeller: 'Propeller' };
const FACES = { normal: 'Normal', rund: 'Rund', kuller: 'Kulleraugen', frech: 'Frech' };
const SPOILER = { none: 'Ohne', klein: 'Klein', gross: 'Groß' };
const HORNS = { normal: 'Hupe', tuut: 'Dampfer', quack: 'Ente', melodie: 'Melodie' };
const FINISH = { glanz: 'Glanz', metallic: 'Metallic', matt: 'Matt' };
const GLOWS = { none: 'Aus', '#20c8ff': 'Blau', '#ff3fb4': 'Pink', '#4dff6a': 'Grün', '#ffb020': 'Gold' };
const DEFAULT_CFG = { type: 'mini', color: '#e23b3b', color2: '#ffffff', pattern: 'none', finish: 'glanz', rim: 'funf', rimColor: '#dfe5ea', tyre: 'normal', roof: 'none', face: 'normal', spoiler: 'none', glow: 'none', horn: 'normal', plate: 'MZ-VS 27' };
function fuelFactor(c) { return ({ spar: .9, normal: 1, breit: 1.13 }[c.tyre]) * ({ none: 1, taxi: 1.03, propeller: 1.03, ente: 1.08, dino: 1.08, box: 1.1, koffer: 1.16, surf: 1.1 }[c.roof]) * ({ none: 1, klein: 1.02, gross: 1.08 }[c.spoiler]); }
function carUse(c) { return CAR_TYPES[c.type].use * fuelFactor(c); }

const wheelCache = {};
function wheelGeo(R, rim, rc, tyre) {
  const key = [R, rim, rc, tyre].join(); if (wheelCache[key]) return wheelCache[key]; const w = { spar: .17, normal: .22, breit: .3 }[tyre], g = new GB(), rr2 = R * .7;
  const pr = [[rr2, -w / 2], [R * .93, -w / 2], [R * .985, -w / 2 + .03], [R, -w / 4], [R, w / 4], [R * .985, w / 2 - .03], [R * .93, w / 2], [rr2, w / 2], [rr2 - .02, w / 2 - .03]].map(p => new THREE.Vector2(...p)); const lg = new THREE.LatheGeometry(pr, 28); g.add(lg, '#24272c', 0, 0, 0, 1, 1, 1, 0, 0, Math.PI / 2);
  g.add(G.cyl, '#3a3f46', 0, 0, 0, rr2, w * .5, rr2, 0, 0, Math.PI / 2); const ring = new THREE.TorusGeometry(rr2 - .012, .022, 8, 28); for (const s of [-1, 1]) g.add(ring, rc, s * (w / 2 - .01), 0, 0, 1, 1, 1, 0, Math.PI / 2, 0);
  for (const s of [-1, 1]) { const x = s * (w / 2 - .035); const spoke = (n, wd, len, tw = 0, th = .05) => { for (let k = 0; k < n; k++) { const a = k / n * 6.2832; const q = new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), a), sg = G.box.clone().scale(th, len, wd).translate(0, len / 2, 0).rotateX(tw * s).applyQuaternion(q); g.add(sg, rc, x, 0, 0); } };
    if (rim === 'funf') spoke(5, R * .24, rr2 * .97); if (rim === 'viel') spoke(12, R * .07, rr2 * .97); if (rim === 'turbine') spoke(9, R * .13, rr2 * .97, .5);
    if (rim === 'teller') { g.add(G.cyl, rc, x, 0, 0, rr2 * .92, .05, rr2 * .92, 0, 0, Math.PI / 2); for (let k = 0; k < 8; k++) { const a = k * .7854; g.add(G.cyl6, '#3a3f46', x + s * .022, Math.cos(a) * rr2 * .62, Math.sin(a) * rr2 * .62, .035, .02, .035, 0, 0, Math.PI / 2); } }
    if (rim === 'stahl') { g.add(G.sph, rc, x - s * .02, 0, 0, .075, rr2 * .8, rr2 * .8); g.add(G.cyl, '#5a626b', x - s * .015, 0, 0, rr2 * .95, .04, rr2 * .95, 0, 0, Math.PI / 2); }
    if (rim === 'blume') for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832; g.add(G.sph, rc, x, Math.cos(a) * rr2 * .52, Math.sin(a) * rr2 * .52, .035, rr2 * .36, rr2 * .36); }
    g.add(G.sph, rim === 'blume' ? '#ffd21f' : rc, x + s * .012, 0, 0, .04, R * .17, R * .17); }
  return wheelCache[key] = g.geo();
}
const carMats = {};
function initCarMats() { carMats.glass = new THREE.MeshPhysicalMaterial({ color: 0x2b3f52, roughness: .06, metalness: .2, clearcoat: 1, envMapIntensity: 1.4 }); carMats.trim = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .15 }); carMats.wheel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .35 }); }
function plateTex(s) { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 56; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 56); c.fillStyle = '#1b4fae'; c.fillRect(0, 0, 26, 56); txt(c, 'D', 13, 42, 18, '#fff'); let z = 42; c.font = `bold ${z}px Arial`; while (c.measureText(s).width > 208) c.font = `bold ${--z}px Arial`; txt(c, s, 141, 30, z, '#111'); c.strokeStyle = '#111'; c.lineWidth = 4; c.strokeRect(2, 2, 252, 52); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
const sharedPaint = {};
function buildCar(cfg, opt = {}) { // opt.ai: sparsamere Variante für den Verkehr
  const { geo, T, hwAt, topAt, uf, ur, roofAt } = carGeo(cfg.type), L = T.L, W = T.W, g = new THREE.Group(), g0 = new GB(), lt = { head: new GB(), brake: new GB(), bl: new GB(), br: new GB() };
  const pat = cfg.pattern && cfg.pattern !== 'none', sp = opt.special; let map, color = cfg.color; if (!pat && !sp) map = sharedPaint[cfg.type] || (sharedPaint[cfg.type] = paintTex(cfg.type, '#ffffff', 'none', '#fff')); else { map = paintTex(cfg.type, cfg.color, cfg.pattern, cfg.color2, sp); color = '#ffffff'; }
  const fin = cfg.finish || 'glanz', pm = opt.ai ? new THREE.MeshStandardMaterial({ map, color, roughness: .32, metalness: .1 }) : new THREE.MeshPhysicalMaterial({ map, color, roughness: fin === 'matt' ? .75 : fin === 'metallic' ? .34 : .28, metalness: fin === 'metallic' ? .55 : .02, clearcoat: fin === 'matt' ? 0 : 1, clearcoatRoughness: .05 }); pm.side = THREE.DoubleSide;
  const body = new THREE.Group(); g.add(body); const bm = new THREE.Mesh(geo, [pm, carMats.glass]); bm.castShadow = true; bm.receiveShadow = !opt.ai; body.add(bm);
  // Unterboden, Radkästen
  g0.box('#23272c', 0, T.clr + .02, 0, W * .74, Math.min(.5, topAt(.2) - T.clr - .16), L * .88); g0.box('#1b1e22', 0, T.clr + .03, 0, W * .93, .05, L * .5); g0.box('#4a525a', .28, T.clr - .03, L * .08, .12, .09, L * .7); g0.add(G.cyl, '#7a848d', .28, T.clr + .03, L * .32, .13, .5, .13, Math.PI / 2);
  g0.add(G.cyl, '#9aa3ab', .42, T.clr + .06, L / 2 + .01, .045, .12, .045, Math.PI / 2); for (const w of [uf, ur]) g0.add(G.cyl6, '#5a626b', 0, T.R, w - L / 2, .05, W * .8, .05, 0, 0, Math.PI / 2);
  // Front und Heck
  const fz = -L / 2, bz = L / 2, fy = topAt(.05), fh = fy - T.clr, face = cfg.face || 'normal', hx = W * .335, hy = T.clr + fh * (cfg.type === 'bulli' ? .55 : .66);
  g0.add(rbox(W * .84, .17, .16, .07), '#2c3036', 0, T.clr + .13, fz + .06); g0.add(rbox(W * .84, .17, .16, .07), '#2c3036', 0, T.clr + .15, bz - .06);
  g0.add(rbox(W * .4, fh * .24, .1, .05), '#1c2025', 0, T.clr + fh * .5, fz + .02); for (let k = 0; k < 3; k++) g0.box('#aab4bd', 0, T.clr + fh * (.42 + k * .075), fz - .025, W * .34, .014, .03);
  const eye = (r) => { for (const s of [-1, 1]) { g0.add(G.sph, '#d9dee3', s * hx, hy, fz + .06, r * 1.15, r * 1.15, .1); lt.head.add(G.sph, '#fff', s * hx, hy, fz + .03, r, r, .1); } };
  if (face === 'normal') for (const s of [-1, 1]) { g0.add(rbox(W * .2, .2, .14, .07), '#30353b', s * hx, hy, fz + .07); lt.head.add(rbox(W * .17, .15, .14, .06), '#fff', s * hx, hy, fz + .045); }
  else if (face === 'rund') eye(.135); else { const r = face === 'kuller' ? .19 : .16; eye(r); for (const s of [-1, 1]) { g0.add(G.sph, '#15181c', s * (hx - .035), hy + .01, fz - .055, r * .5, r * .55, .03); g0.add(G.sph, '#fff', s * (hx - .035) + .035, hy + .06, fz - .08, r * .16, r * .16, .02); if (face === 'kuller') for (let k = -1; k <= 1; k++) g0.add(G.box, '#15181c', s * hx + k * .1, hy + r * 1.12, fz + .02, .022, .11, .03, 0, 0, -k * .4); else g0.add(G.box, '#15181c', s * (hx - .02), hy + r * .85, fz - .03, r * 2.3, .055, .08, 0, 0, s * .42); } }
  const ty = T.clr + (topAt(L - .05) - T.clr) * .7; for (const s of [-1, 1]) { lt.brake.add(rbox(W * .15, .18, .1, .05), '#fff', s * W * .345, ty, bz - .03); const B = s < 0 ? lt.bl : lt.br; B.add(rbox(W * .15, .09, .1, .04), '#fff', s * W * .345, ty - .15, bz - .035); B.add(rbox(.13, .09, .1, .04), '#fff', s * W * .43, T.clr + fh * .4, fz + .09); }
  // Spiegel
  { const u = (T.ws[1] * .62 + T.ws[0] * .38) * L, y = topAt(u) + .1; for (const s of [-1, 1]) { g0.add(rbox(.2, .16, .12, .05), cfg.color, s * (hwAt(u) + .05), y, u - L / 2); g0.box('#2c3036', s * (hwAt(u) - .06), y - .09, u - L / 2, .22, .06, .08); g0.add(G.box, '#9fc3d6', s * (hwAt(u) + .05), y, u - L / 2 + .062, .15, .11, .01); const B = s < 0 ? lt.bl : lt.br; B.add(G.box, '#fff', s * (hwAt(u) + .14), y - .03, u - L / 2 - .02, .03, .04, .1); } }
  // Spoiler
  if (cfg.spoiler && cfg.spoiler !== 'none') { const big = cfg.spoiler === 'gross', y = Math.max(topAt(L * .95), cfg.type === 'sport' ? 0 : roofAt(L * .9)), z = cfg.type === 'sport' ? L * .44 : L * .43, h = big ? .3 : .1; g0.add(rbox(W * (big ? .92 : .8), .05, big ? .36 : .26, .024), cfg.color2, 0, y + h, z, 1, 1, 1, .12); for (const s of [-1, 1]) { g0.box('#2c3036', s * W * .28, y - .08, z, .05, h + .08, .16); if (big) g0.box(cfg.color2, s * W * .46, y + h - .09, z, .04, .2, .38); } }
  // Dach
  const ru = (T.roof[2][0] + T.roof[3][0]) / 2, ry = roofAt(ru * L) + .05, rz = ru * L - L / 2, anim = []; const rail = () => { for (const k of [-.45, .45]) { g0.box('#3a3f46', 0, ry + .02, rz + k, W * .68, .05, .07); } };
  if (cfg.roof === 'koffer') { rail(); g0.add(rbox(.95, .3, .62, .06), '#b5733c', -.12, ry + .23, rz - .3); g0.add(rbox(.8, .26, .55, .06), '#3f8fa8', .05, ry + .21, rz + .36); g0.add(rbox(.6, .24, .45, .06), '#e0b040', -.05, ry + .5, rz - .25); for (const k of [-.3, .1]) g0.box('#5a3a20', -.12 + k, ry + .07, rz - .3, .06, .33, .64); }
  if (cfg.roof === 'surf') { rail(); g0.add(G.sph, '#ffd23f', 0, ry + .12, rz, .3, .05, 1.35); g0.add(G.sph, '#ff6f91', 0, ry + .13, rz, .09, .05, 1.3); g0.add(G.cone, '#26b5b0', 0, ry + .27, rz + 1.02, .02, .26, .14); }
  if (cfg.roof === 'box') { rail(); g0.add(rbox(.8, .34, 1.7, .14), '#2f343b', 0, ry + .24, rz); }
  if (cfg.roof === 'taxi' || sp === 'taxi') { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 48; const c = cv.getContext('2d'); c.fillStyle = '#ffd21f'; c.fillRect(0, 0, 128, 48); txt(c, 'TAXI', 64, 26, 38, '#111'); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.BoxGeometry(.62, .24, .16), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .5 })); m.position.set(0, ry + .13, rz - .1); body.add(m); }
  if (cfg.roof === 'ente') { g0.add(G.sph, '#ffd21f', 0, ry + .27, rz + .1, .42, .3, .52); g0.add(G.sph, '#ffd21f', 0, ry + .68, rz - .2, .27, .27, .27); g0.add(G.sph, '#ff8a1f', 0, ry + .64, rz - .48, .14, .06, .15); for (const s of [-1, 1]) { g0.add(G.sph, '#222', s * .15, ry + .76, rz - .4, .04, .05, .04); g0.add(G.sph, '#f5bd12', s * .38, ry + .3, rz + .15, .08, .17, .3); } g0.add(G.cone, '#ffd21f', 0, ry + .42, rz + .6, .17, .35, .1, .8); }
  if (cfg.roof === 'dino') { const q = '#5fbf4a'; g0.add(G.sph, q, 0, ry + .3, rz + .15, .3, .32, .48); g0.add(G.sph, q, 0, ry + .72, rz - .2, .24, .24, .34); g0.add(G.sph, q, 0, ry + .5, rz - .06, .17, .3, .2); g0.add(G.cone, q, 0, ry + .28, rz + .82, .18, .75, .18, 1.35); for (let k = 0; k < 5; k++) g0.add(G.cone, '#ff8a3c', 0, ry + .97 - k * .11 - (k > 1 ? .08 : 0), rz - .2 + k * .2, .05, .18, .1); for (const s of [-1, 1]) { g0.add(G.sph, '#fff', s * .15, ry + .84, rz - .34, .07, .08, .07); g0.add(G.sph, '#111', s * .17, ry + .84, rz - .4, .035, .045, .03); g0.add(G.sph, q, s * .22, ry + .08, rz + .1, .11, .13, .16); } }
  if (cfg.roof === 'propeller') { g0.add(G.cyl6, '#8a949d', 0, ry + .16, rz, .03, .36, .03); const p = new GB(); p.add(rbox(1.1, .03, .13, .014), '#e8455a', .0, 0, 0); p.add(rbox(1.1, .03, .13, .014), '#ffd21f', 0, 0, 0, 1, 1, 1, 0, Math.PI / 2); p.add(G.sph, '#2f8fe8', 0, .03, 0, .08, .07, .08); const m = p.mesh(carMats.trim); m.position.set(0, ry + .36, rz); body.add(m); anim.push((dt, v) => m.rotation.y += dt * (1.5 + v * 1.6)); }
  let blue = null; if (sp === 'police') { g0.add(rbox(1.05, .06, .24, .03), '#e8ecef', 0, ry + .04, rz); const b = new GB(); for (const s of [-1, 1]) b.add(rbox(.4, .13, .22, .05), '#fff', s * .32, ry + .13, rz); blue = new THREE.MeshStandardMaterial({ color: 0x1c5cff, emissive: 0x1c5cff, emissiveIntensity: .4, roughness: .2 }); body.add(b.mesh(blue, false, false)); }
  body.add(g0.mesh(carMats.trim, true, false));
  const LM = { head: new THREE.MeshStandardMaterial({ color: 0xf4f8ff, emissive: 0xfff2cc, emissiveIntensity: .25, roughness: .1 }), brake: new THREE.MeshStandardMaterial({ color: 0xb01218, emissive: 0xff1a1a, emissiveIntensity: .12, roughness: .2 }), bl: new THREE.MeshStandardMaterial({ color: 0xe08a1a, emissive: 0xff8c00, emissiveIntensity: 0, roughness: .25 }) }; LM.br = LM.bl.clone();
  for (const k in lt) body.add(lt[k].mesh(LM[k], false, false));
  { const m = new THREE.MeshStandardMaterial({ map: opt.ai ? (carMats.aiPlate = carMats.aiPlate || plateTex('MZ-KI 42')) : plateTex(cfg.plate || ' '), roughness: .5 }), pg = new THREE.PlaneGeometry(.52, .115); const a = new THREE.Mesh(pg, m); a.position.set(0, T.clr + .14, fz - .028); a.rotation.y = Math.PI; const b = new THREE.Mesh(pg, m); b.position.set(0, cfg.type === 'sport' ? T.clr + .36 : ty - .06, bz + .004); body.add(a, b); g0.box('#222', 0, 0, 0, 0, 0, 0); }
  let glow = null; if (cfg.glow && cfg.glow !== 'none') { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const c = cv.getContext('2d'); c.filter = 'blur(9px)'; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(16, 18, 32, 92, 12); c.fill(); glow = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, L * 1.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), color: cfg.glow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .85, polygonOffset: true, polygonOffsetFactor: -4 })); glow.position.y = .045; g.add(glow); }
  // Räder
  const wheels = []; const tw = { spar: .17, normal: .22, breit: .3 }[cfg.tyre || 'normal']; if (!opt.noWheels) for (const [s, u] of [[-1, uf], [1, uf], [-1, ur], [1, ur]]) { const st = new THREE.Group(), m = new THREE.Mesh(wheelGeo(T.R, cfg.rim || 'stahl', cfg.rimColor || '#dfe5ea', cfg.tyre || 'normal'), carMats.wheel); m.castShadow = true; st.add(m); st.position.set(s * (W / 2 - tw / 2 + .015), T.R, u - L / 2); g.add(st); wheels.push({ st, m, front: u === uf }); }
  const car = { group: g, body, T, wheels, LM, glow, blue, anim, wb: ur - uf, wheelLocal: [uf, ur].flatMap(u => [-1, 1].map(s => [s * (W / 2 - tw / 2 + .015), T.R, u - L / 2])) };
  car.setLights = (on, brake, bl, br) => { LM.head.emissiveIntensity = on ? 2.4 : .25; LM.brake.emissiveIntensity = brake ? 2.6 : on ? .8 : .12; LM.bl.emissiveIntensity = bl ? 2.8 : 0; LM.br.emissiveIntensity = br ? 2.8 : 0; };
  car.dispose = () => { g.traverse(o => { if (o.isMesh) { for (const m of [].concat(o.material)) if (m !== carMats.glass && m !== carMats.trim && m !== carMats.wheel) { if (m.map && !Object.values(sharedPaint).includes(m.map)) m.map.dispose(); m.dispose(); } } }); g.removeFromParent(); };
  return car;
}

// ---------------------------------------------------------------- Lkw, Traktor, Fahrrad (nur Verkehr)
function lampSet(body, L) { const mk = (c, e, i) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: i, roughness: .3 }), M = { head: mk(0xf4f8ff, 0xfff2cc, .25), brake: mk(0xb01218, 0xff1a1a, .12), bl: mk(0xe08a1a, 0xff8c00, 0), br: mk(0xe08a1a, 0xff8c00, 0) }; for (const k in L) body.add(L[k].mesh(M[k], false, false)); return (on, brake, bl, br) => { M.head.emissiveIntensity = on ? 2.4 : .25; M.brake.emissiveIntensity = brake ? 2.6 : on ? .8 : .12; M.bl.emissiveIntensity = bl ? 2.8 : 0; M.br.emissiveIntensity = br ? 2.8 : 0; }; }
const newLamps = () => ({ head: new GB(), brake: new GB(), bl: new GB(), br: new GB() });
function bigWheels(group, list) { // [x, z, Radius, Breite, Felge]
  const W = list.map(([x, z, r, w, c]) => { const g = new GB(); g.add(G.cyl, '#24272c', 0, 0, 0, r, w, r, 0, 0, Math.PI / 2); for (const s of [-1, 1]) { g.add(G.cyl, c, s * w * .5, 0, 0, r * .56, .04, r * .56, 0, 0, Math.PI / 2); for (let k = 0; k < 5; k++) g.add(G.cyl6, '#3a3f46', s * (w * .5 + .02), Math.cos(k * 1.257) * r * .34, Math.sin(k * 1.257) * r * .34, r * .08, .03, r * .08, 0, 0, Math.PI / 2); } const m = g.mesh(carMats.wheel, true, false); m.position.set(x, r, z); group.add(m); return { m, r }; }); return roll => { for (const w of W) w.m.rotation.x = roll / w.r; }; }
function buildTruck(i) {
  const g = new THREE.Group(), b = new GB(), l = newLamps(), c = ['#d9483b', '#2f6fb0', '#e0a100', '#3f8a5a', '#7a4f9a'][i % 5], box = ['#f4f1e8', '#cfe3ee', '#fff3d0', '#e6f2e2', '#f0e4f4'][i % 5];
  b.box('#2c3036', 0, .62, .4, 1.1, .3, 9.2); b.add(rbox(2.35, 2.3, 2.1, .22), c, 0, 1.95, -4.05); b.add(rbox(2.38, .5, .3, .1), '#2c3036', 0, .82, -5.02); b.box('#24384a', 0, 2.05, -5.12, 2, .85, .1); for (const s of [-1, 1]) { b.box('#24384a', s * 1.17, 2.05, -4.25, .06, .75, 1); b.add(rbox(.16, .5, .26, .05), '#2c3036', s * 1.38, 2.35, -4.9); l.head.add(rbox(.42, .22, .1, .04), '#fff', s * .82, 1.12, -5.12); l.brake.add(rbox(.36, .2, .1, .04), '#fff', s * .85, .95, 5.12); const B = s < 0 ? l.bl : l.br; B.add(rbox(.2, .2, .1, .04), '#fff', s * 1.08, 1.12, -5.1); B.add(rbox(.2, .2, .1, .04), '#fff', s * 1.1, .95, 5.14); }
  b.add(rbox(2.45, 2.75, 7.6, .08), box, 0, 2.35, 1.3); for (const s of [-1, 1]) { b.box(c, s * 1.235, 1.5, 1.3, .02, .5, 7.5); for (let k = 0; k < 3; k++) b.add(G.sph, ['#e8455a', '#ffd23f', '#4caf50'][k], s * 1.22, 2.9, -.6 + k * 1.9, .03, .55, .55); b.box('#3a3f46', s * 1.15, .55, .6, .06, .5, 3.4); } b.box('#c9ced2', 0, 1, 5.11, .04, 2.6, .03);
  g.add(b.mesh(carMats.trim, true, false)); const roll = bigWheels(g, [-1, 1].flatMap(s => [[s * 1.05, -3.9, .5, .32, '#cfd6dc'], [s * 1.05, 2.7, .5, .32, '#cfd6dc'], [s * 1.05, 3.85, .5, .32, '#cfd6dc']])); return { group: g, T: { R: .5, L: 10.4 }, wheelLocal: [], setLights: lampSet(g, l), move: roll };
}
function buildTractor(i) {
  const g = new THREE.Group(), b = new GB(), l = newLamps(), c = ['#3f9a3f', '#d9483b', '#2f6fb0'][i % 3]; b.add(rbox(.95, .75, 1.9, .16), c, 0, 1.25, -1.05); b.box('#2c3036', 0, .75, -.4, .7, .4, 3); b.box('#22262b', 0, 1, -2.02, .7, .5, .06); b.add(rbox(1.5, .2, 1.5, .08), c, 0, 2.72, .75); for (const x of [-.65, .65]) for (const z of [.12, 1.35]) b.box('#2c3036', x, 1.2, z, .08, 1.5, .08); b.box('#5a7f96', 0, 1.7, 1.38, 1.2, .9, .04); b.box('#2c3036', 0, 1.1, .85, .55, .14, .5); b.box('#2c3036', 0, 1.2, 1.12, .55, .6, .12); b.add(G.cyl6, '#3a3f46', .33, 2, -1.3, .06, 1, .06);
  b.add(G.sph, '#3f6fa8', 0, 1.6, .88, .26, .36, .2); b.add(G.sph, '#f0c19a', 0, 2.1, .84, .17, .19, .17); b.add(G.cyl, '#e6c66a', 0, 2.24, .84, .32, .04, .32); b.add(G.cyl, '#e6c66a', 0, 2.31, .84, .17, .14, .17); for (const s of [-1, 1]) { b.add(rbox(.42, .12, 1.3, .05), c, s * .86, 1.68, .95); l.head.add(G.sph, '#fff', s * .3, 1.45, -2, .12, .12, .05); l.brake.add(rbox(.2, .12, .06, .02), '#fff', s * .86, 1.55, 1.62); (s < 0 ? l.bl : l.br).add(rbox(.12, .12, .08, .02), '#fff', s * 1, 1.72, .3); }
  g.add(b.mesh(carMats.trim, true, false)); const roll = bigWheels(g, [-1, 1].flatMap(s => [[s * .62, -1.45, .46, .26, '#ffd23f'], [s * .88, .95, .82, .42, '#ffd23f']])); return { group: g, T: { R: .8, L: 4.6 }, wheelLocal: [], setLights: lampSet(g, l), move: roll };
}
function buildBike(i) {
  const g = new THREE.Group(), b = new GB(), l = newLamps(), c = ['#e8455a', '#3f8fe0', '#ffb400', '#4caf50', '#a05fd0', '#26b5b0'][i % 6], shirt = ['#ffd23f', '#ff8a3c', '#3f8fe0', '#f06fa8', '#4caf50', '#e8455a'][(i * 5 + 2) % 6], skin = ['#f6cfae', '#c68a5e', '#8d5a3a', '#e8b48e'][i % 4], tor = new THREE.TorusGeometry(.32, .028, 8, 22).rotateY(Math.PI / 2);
  for (const z of [-.52, .52]) { b.add(tor, '#24272c', 0, .34, z); for (let k = 0; k < 4; k++) b.add(G.cyl6, '#c5ccd2', 0, .34, z, .008, .62, .008, k * .785); } const bar = (y0, z0, y1, z1, r = .025, col = c, x = 0) => b.add(G.cyl6, col, x, (y0 + y1) / 2, (z0 + z1) / 2, r, Math.hypot(y1 - y0, z1 - z0), r, Math.atan2(z1 - z0, y1 - y0));
  bar(.34, .52, .42, .08); bar(.42, .08, .82, .22); bar(.82, .22, .34, .52); bar(.42, .08, .82, -.3); bar(.8, .2, .84, -.3); bar(.34, -.52, .98, -.32); b.box('#2c3036', 0, .86, .24, .16, .06, .26); b.box('#2c3036', 0, .98, -.32, .5, .04, .05); b.box('#8a5a3a', 0, .6, .56, .3, .22, .3);
  b.add(G.sph, shirt, 0, 1.24, .1, .19, .33, .16, -.35); b.add(G.sph, skin, 0, 1.68, -.08, .13, .15, .14); b.add(G.sph, c, 0, 1.74, -.06, .155, .12, .19); for (const s of [-1, 1]) { b.add(G.cyl6, shirt, s * .2, 1.22, -.13, .045, .52, .045, .95, 0, 0); b.add(G.sph, skin, s * .21, 1.02, -.32, .05, .05, .05); } l.head.add(G.sph, '#fff', 0, .88, -.46, .05, .05, .04); l.brake.add(G.sph, '#fff', 0, .72, .72, .04, .04, .03);
  g.add(b.mesh(carMats.trim, true, false)); const lg = [-1, 1].map(s => { const q = new GB(); q.add(G.cyl6, '#3a4a6a', 0, -.18, -.12, .065, .44, .065, .6); q.add(G.cyl6, '#3a4a6a', 0, -.46, -.18, .05, .36, .05, -.35); q.add(rbox(.09, .07, .22, .03), '#f4f6f8', 0, -.63, -.16); const m = q.mesh(carMats.trim, false, false); m.position.set(s * .1, .95, .2); g.add(m); return m; });
  return { group: g, T: { R: .33, L: 1.8 }, wheelLocal: [], setLights: lampSet(g, l), move: (roll, v) => { const a = roll * 1.4; lg[0].rotation.x = Math.sin(a) * .34 + .1; lg[1].rotation.x = -Math.sin(a) * .34 + .1; lg[0].position.y = .95 + Math.cos(a) * .05; lg[1].position.y = .95 - Math.cos(a) * .05; g.rotation.z = Math.sin(a) * .025; } };
}
// ---------------------------------------------------------------- Fußgänger
const Peds = { list: [], n: 0 };
function buildPeds(scene) {
  const R = rng(77), pick = a => a[Math.floor(R() * a.length)]; const zebras = edges.filter(e => e.zebra != null);
  for (const e of zebras) for (let k = 0; k < 2; k++) Peds.list.push({ kind: 'zebra', e, side: k ? 1 : -1, st: 'idle', t: 2 + R() * 12, off: (k ? .7 : -.7), sp: 1.35 + R() * .3 });
  // Spaziergänger laufen um die Blöcke
  for (let k = 0; k < 54; k++) { const i = Math.floor(R() * (NX - 1)), j = pick([0, 1, 2, 4, 5]); const m = HALF + 2.6 + R() * 1.1; if (j === 0 && (i === 4 || i === 5)) { Peds.list.push(loopPed([[X[4] + m, Z[0] + m], [X[6] - m, Z[0] + m], [X[6] - m, Z[1] - m], [X[4] + m, Z[1] - m]], R)); continue; } Peds.list.push(loopPed([[X[i] + m, Z[j] + m], [X[i + 1] - m, Z[j] + m], [X[i + 1] - m, Z[j + 1] - m], [X[i] + m, Z[j + 1] - m]], R)); }
  const N = Peds.n = Peds.list.length; Peds.list.forEach(p => { p.h = .78 + R() * .34; p.ph = R() * 6; p.x = p.x || 0; p.z = p.z || 0; p.a = 0; p.jump = 0; });
  const mk = (geo, cols) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: .85 }), N); m.castShadow = true; m.frustumCulled = false; for (let i = 0; i < N; i++) m.setColorAt(i, _c.set(pick(cols))); scene.add(m); return m; };
  const shirts = ['#e8455a', '#3f8fe0', '#ffc23f', '#4caf50', '#a05fd0', '#ff8a3c', '#26b5b0', '#f06fa8', '#ffffff'], pants = ['#3a4a6a', '#5a4a3a', '#44505a', '#7a5a8a', '#2f6f6a'], skin = ['#f6cfae', '#e8b48e', '#c68a5e', '#8d5a3a', '#5f3b26'], hair = ['#3a2a1e', '#6a4424', '#d9b25a', '#1c1c20', '#a84a2a', '#cfcfd4'];
  const bodyG = new THREE.CapsuleGeometry(.2, .36, 6, 12).scale(1, 1, .82), headG = new THREE.SphereGeometry(.2, 16, 12), hairG = new THREE.SphereGeometry(.215, 14, 9, 0, 6.3, 0, 1.75).rotateX(.35), legG = new THREE.CapsuleGeometry(.085, .5, 4, 8).translate(0, -.3, 0), armG = new THREE.CapsuleGeometry(.062, .38, 4, 8).translate(0, -.22, 0);
  Peds.m = { body: mk(bodyG, shirts), head: mk(headG, skin), hair: mk(hairG, hair), l0: mk(legG, pants), l1: null, a0: mk(armG, shirts), a1: null }; Peds.m.l1 = mk(legG, pants); Peds.m.a1 = mk(armG, shirts); for (let i = 0; i < N; i++) { Peds.m.l0.getColorAt(i, _c); Peds.m.l1.setColorAt(i, _c); Peds.m.body.getColorAt(i, _c); Peds.m.a0.setColorAt(i, _c); Peds.m.a1.setColorAt(i, _c); }
}
function loopPed(P, R) { const L = [0]; for (let k = 0; k < 4; k++) { const a = P[k], b = P[(k + 1) % 4]; L.push(L[k] + Math.hypot(b[0] - a[0], b[1] - a[1])); } return { kind: 'walk', P, L, s: R() * L[4], dir: R() < .5 ? 1 : -1, sp: 1 + R() * .5 }; }
const _pp = {}, _pm = new THREE.Matrix4(), _pq = new THREE.Quaternion(), _root = new THREE.Matrix4();
function updatePeds(dt, T, danger) { // danger(e, seit): Sekunden bis ein Auto am Zebrastreifen ist
  Peds.list.forEach((p, i) => {
    let mv = 0; p.seen = (p.seen || 0) + dt; p.jump = Math.max(0, p.jump - dt);
    if (p.kind === 'walk') { p.s = (p.s + p.dir * p.sp * dt + p.L[4]) % p.L[4]; let k = 0; while (p.L[k + 1] < p.s) k++; const a = p.P[k], b = p.P[(k + 1) % 4], t = (p.s - p.L[k]) / (p.L[k + 1] - p.L[k]); p.x = lerp(a[0], b[0], t); p.z = lerp(a[1], b[1], t); const h = Math.atan2(-(b[0] - a[0]) * p.dir, -(b[1] - a[1]) * p.dir); p.a += angDiff(h, p.a) * Math.min(1, dt * 6); mv = p.sp; }
    else { const e = p.e, d = e.fw; // Position quer zur Straße: lat von -8 bis 8
      if (p.lat == null) { p.lat = p.side * 7.6; p.dirL = -p.side; } const edge = HALF + .75; p.vis = p.vis || 0;
      if (p.st === 'idle') { p.t -= dt; if (p.t <= 0) p.st = 'go'; }
      else if (p.st === 'go') { p.lat += p.dirL * p.sp * dt; mv = p.sp; if (Math.abs(p.lat) <= edge) { p.lat = -p.dirL * edge; p.st = 'wait'; p.t = 0; p.seen = 0; } }
      else if (p.st === 'wait') { p.t += dt; if (p.t > .7 && danger(e, p) > 0) { p.st = 'cross'; p.t = 0; } }
      else if (p.st === 'cross') { p.lat += p.dirL * p.sp * 1.12 * dt; mv = p.sp; if (p.lat * p.dirL > edge) p.st = 'leave'; }
      else if (p.st === 'leave') { p.lat += p.dirL * p.sp * dt; mv = p.sp; if (p.lat * p.dirL > 7.6) { p.st = 'idle'; p.t = 5 + Math.random() * 13; p.dirL *= -1; } }
      const wob = (p.st === 'idle') ? 1.2 : 0; const t = e.zAt + p.off; const q = pose(d, t, p.lat, _pp); p.x = q.x; p.z = q.z; p.y = q.y; const h = Math.atan2(q.fz * p.dirL, -q.fx * p.dirL); p.a += angDiff(h, p.a) * Math.min(1, dt * 7); }
    p.ph += dt * mv * 5.2; const sw = mv > 0 ? Math.sin(p.ph) * .62 : 0, up = p.st === 'wait' ? 2.7 : 0, y = (p.y || 0) + (Math.abs(p.lat ?? 9) < HALF || p.y ? 0 : .15) + Math.sin(Math.min(1, p.jump * 1.6) * Math.PI) * .9 + Math.abs(Math.sin(p.ph)) * .03 * (mv > 0);
    _root.compose(_p.set(p.x, y, p.z), _pq.setFromEuler(_e.set(0, p.a, 0)), _s.setScalar(p.h)); const put = (m, x, yy, z, rx, rz = 0) => { _pm.compose(_p.set(x, yy, z), _pq.setFromEuler(_e.set(rx, 0, rz)), _s.set(1, 1, 1)).premultiply(_root); m.setMatrixAt(i, _pm); };
    put(Peds.m.body, 0, 1.02, 0, 0); put(Peds.m.head, 0, 1.6, 0, 0); put(Peds.m.hair, 0, 1.63, .02, 0); put(Peds.m.l0, -.1, .7, 0, sw); put(Peds.m.l1, .1, .7, 0, -sw); put(Peds.m.a0, -.25, 1.28, 0, -sw * .8, -.12); put(Peds.m.a1, .25, 1.28, 0, up || sw * .8, .12);
  });
  for (const k in Peds.m) Peds.m[k].instanceMatrix.needsUpdate = true;
}
