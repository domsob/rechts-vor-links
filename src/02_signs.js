// ---------------------------------------------------------------- Verkehrsschilder (gezeichnet, auch für die Polizei-Szene)
const signDraw = {
  yield(c) { tri(c, true, '#fff', '#c81420'); },
  stop(c) { c.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; c.lineTo(128 + Math.cos(a) * 124, 128 + Math.sin(a) * 124); } c.closePath(); c.fillStyle = '#fff'; c.fill();
    c.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; c.lineTo(128 + Math.cos(a) * 114, 128 + Math.sin(a) * 114); } c.closePath(); c.fillStyle = '#c81420'; c.fill(); txt(c, 'STOP', 128, 132, 78, '#fff'); },
  main(c) { dia(c, 122, '#fff'); dia(c, 116, '#222'); dia(c, 113, '#fff'); dia(c, 82, '#f7b500'); },
  rvl(c) { tri(c, false, '#fff', '#c81420'); c.strokeStyle = '#111'; c.lineWidth = 17; c.beginPath(); c.moveTo(99, 122); c.lineTo(157, 190); c.moveTo(157, 122); c.lineTo(99, 190); c.stroke(); },
  noentry(c) { circ(c, 122, '#fff'); circ(c, 116, '#c81420'); c.fillStyle = '#fff'; c.fillRect(44, 108, 168, 40); },
  v50(c) { circ(c, 122, '#c81420'); circ(c, 92, '#fff'); txt(c, '50', 128, 134, 112, '#111'); },
  v30(c) { circ(c, 122, '#c81420'); circ(c, 92, '#fff'); txt(c, '30', 128, 134, 112, '#111'); },
  zone30(c) { rr(c, 26, 4, 204, 248, 14, '#fff', '#222'); c.save(); c.translate(128, 104); c.scale(.72, .72); c.translate(-128, -128); signDraw.v30(c); c.restore(); txt(c, 'ZONE', 128, 220, 54, '#111'); },
  zebra(c) { rr(c, 6, 6, 244, 244, 16, '#0a56a8', '#fff'); tri(c, false, '#fff', null, .82, 6); ped(c, 128, 142, 1, '#111'); c.fillStyle = '#111'; for (let i = 0; i < 5; i++) c.fillRect(70 + i * 25, 190, 14, 12); },
  oneway(c) { c.save(); c.translate(0, 64); rr(c, 4, 4, 248, 120, 10, '#0a56a8', '#fff'); arrow(c, 128, 64, 226, 84, '#fff'); txt(c, 'Einbahnstraße', 118, 66, 23, '#0a56a8'); c.restore(); },
  park(c) { rr(c, 6, 6, 244, 244, 18, '#0a56a8', '#fff'); txt(c, 'P', 128, 138, 210, '#fff'); },
  light(c) { rr(c, 74, 4, 108, 248, 26, '#20262e', '#fff'); [['#ff3b30', 48], ['#4a3b10', 128], ['#103a1c', 208]].forEach(([f, y]) => { c.fillStyle = f; c.beginPath(); c.arc(128, y, 33, 0, 7); c.fill(); }); },
  keepright(c) { circ(c, 122, '#fff'); circ(c, 115, '#0a56a8'); c.save(); c.translate(128, 128); c.rotate(Math.PI / 4); c.translate(-128, -128); arrow(c, 128, 128, 170, 84, '#fff'); c.restore(); },
  walk(c) { circ(c, 122, '#fff'); circ(c, 115, '#0a56a8'); ped(c, 128, 126, 1.7, '#fff'); },
  blink(c) { rr(c, 6, 6, 244, 244, 40, '#20262e', '#fff'); arrow(c, 66, 128, 90, 110, '#3fdc5a', true); arrow(c, 190, 128, 90, 110, '#3fdc5a'); },
  crash(c) { tri(c, false, '#fff', '#c81420'); txt(c, '!', 128, 162, 130, '#111'); },
};
// Tempolimits
for (const k of ['7', '60', '70', '80', '100', '120']) signDraw['v' + k] = c => { circ(c, 122, '#c81420'); circ(c, 92, '#fff'); txt(c, k, 128, 134, k.length > 2 ? 86 : 112, '#111'); };
const warn = (c, f) => { tri(c, false, '#fff', '#c81420'); c.save(); c.translate(128, 158); c.fillStyle = c.strokeStyle = '#111'; c.lineCap = c.lineJoin = 'round'; f(c); c.restore(); };
const path = (c, P, w) => { c.lineWidth = w; c.beginPath(); P.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke(); };
const miniCar = (c, x, y, s, f) => { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = f; c.beginPath(); c.roundRect(-26, -8, 52, 24, 6); c.fill(); c.beginPath(); c.moveTo(-20, -8); c.lineTo(-13, -26); c.lineTo(13, -26); c.lineTo(20, -8); c.closePath(); c.fill(); c.fillRect(-22, 14, 10, 10); c.fillRect(12, 14, 10, 10); c.fillStyle = '#fff'; c.fillRect(-11, -21, 22, 10); c.restore(); };
const house2 = (c, x, y, s, f) => { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = f; c.beginPath(); c.moveTo(-34, 0); c.lineTo(0, -32); c.lineTo(34, 0); c.lineTo(26, 0); c.lineTo(26, 34); c.lineTo(-26, 34); c.lineTo(-26, 0); c.closePath(); c.fill(); c.restore(); };
const bikeIcon = (c, x, y, s, f) => { c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = f; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 6; for (const k of [-34, 34]) { c.beginPath(); c.arc(k, 14, 21, 0, 7); c.stroke(); } path(c, [[-34, 14], [-14, -18], [20, -18], [2, 14], [-34, 14]], 6); path(c, [[2, 14], [-18, -28]], 6); path(c, [[-28, -29], [-9, -29]], 7); path(c, [[34, 14], [16, -32], [32, -34]], 6); c.restore(); };
const cross = (c, x0, y0, x1, y1, f = '#c81420') => { c.save(); c.strokeStyle = f; c.lineWidth = 15; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.restore(); };
const ringArrows = (c, f, R = 62) => { c.save(); c.translate(128, 128); c.strokeStyle = c.fillStyle = f; c.lineWidth = 21; for (let k = 0; k < 3; k++) { c.save(); c.rotate(-k * Math.PI * 2 / 3); c.beginPath(); c.arc(0, 0, R, .1, 1.62, false); c.stroke(); c.translate(R, 3); c.beginPath(); c.moveTo(-27, 2); c.lineTo(27, 2); c.lineTo(0, -36); c.closePath(); c.fill(); c.restore(); } c.restore(); };
Object.assign(signDraw, {
  curveL(c) { warn(c, c => { path(c, [[20, 44], [20, 12], [-12, -20], [-14, -30]], 15); c.beginPath(); c.moveTo(-40, -22); c.lineTo(10, -34); c.lineTo(-20, -64); c.closePath(); c.fill(); }); },
  curveR(c) { warn(c, c => { c.scale(-1, 1); path(c, [[20, 44], [20, 12], [-12, -20], [-14, -30]], 15); c.beginPath(); c.moveTo(-40, -22); c.lineTo(10, -34); c.lineTo(-20, -64); c.closePath(); c.fill(); }); },
  bends(c) { warn(c, c => { path(c, [[14, 46], [14, 26], [-16, 6], [-16, -12], [6, -30]], 14); c.beginPath(); c.moveTo(-10, -44); c.lineTo(24, -50); c.lineTo(16, -16); c.closePath(); c.fill(); }); },
  steep(c) { warn(c, c => { c.beginPath(); c.moveTo(-58, -4); c.lineTo(62, 44); c.lineTo(-58, 44); c.closePath(); c.fill(); txt(c, '9%', 14, -12, 44, '#111'); }); },
  deer(c) { warn(c, c => { c.beginPath(); c.moveTo(-44, 4); c.quadraticCurveTo(-10, -14, 18, -16); c.lineTo(30, -40); c.lineTo(50, -34); c.lineTo(36, -24); c.lineTo(28, 6); c.quadraticCurveTo(0, 18, -36, 16); c.closePath(); c.fill(); path(c, [[-38, 12], [-54, 40]], 7); path(c, [[-30, 12], [-34, 44]], 7); path(c, [[20, 4], [42, 26]], 7); path(c, [[16, 6], [22, 40]], 7); path(c, [[34, -40], [22, -66]], 5); path(c, [[38, -40], [44, -66]], 5); path(c, [[28, -54], [14, -58]], 4); }); },
  cows(c) { warn(c, c => { c.beginPath(); c.roundRect(-44, -18, 74, 36, 10); c.fill(); c.beginPath(); c.moveTo(24, -16); c.lineTo(40, -32); c.lineTo(60, -14); c.lineTo(44, 0); c.lineTo(26, 6); c.fill(); for (const x of [-38, -26, 12, 24]) path(c, [[x, 14], [x, 44]], 8); path(c, [[-44, -12], [-54, 16]], 4); path(c, [[38, -30], [34, -42]], 5); path(c, [[46, -30], [52, -42]], 5); }); },
  kids(c) { warn(c, c => { ped(c, 24, 2, .95, '#111'); ped(c, -24, 14, .72, '#111'); }); },
  bikes(c) { warn(c, c => bikeIcon(c, 0, 10, .95, '#111')); },
  merge(c) { warn(c, c => { path(c, [[-14, 46], [-14, -40]], 15); path(c, [[30, 42], [-8, 4]], 10); c.beginPath(); c.moveTo(-36, -30); c.lineTo(8, -30); c.lineTo(-14, -62); c.closePath(); c.fill(); }); },
  roundwarn(c) { warn(c, c => { c.translate(-128 * .62, -128 * .62 + 4); c.scale(.62, .62); ringArrows(c, '#111'); }); },
  noover(c) { circ(c, 122, '#c81420'); circ(c, 98, '#fff'); miniCar(c, 88, 128, 1.15, '#c81420'); miniCar(c, 168, 128, 1.15, '#111'); },
  nooverend(c) { circ(c, 122, '#777'); circ(c, 116, '#fff'); miniCar(c, 88, 128, 1.15, '#aaa'); miniCar(c, 168, 128, 1.15, '#aaa'); c.save(); c.beginPath(); c.arc(128, 128, 114, 0, 7); c.clip(); c.strokeStyle = '#222'; c.lineWidth = 6; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(20 + k * 13, 220 + k * 8); c.lineTo(222 + k * 13, 20 + k * 8); c.stroke(); } c.restore(); },
  endall(c) { circ(c, 122, '#777'); circ(c, 116, '#fff'); c.save(); c.beginPath(); c.arc(128, 128, 114, 0, 7); c.clip(); c.strokeStyle = '#222'; c.lineWidth = 7; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(20 + k * 15, 220 + k * 8); c.lineTo(222 + k * 15, 20 + k * 8); c.stroke(); } c.restore(); },
  zone30end(c) { signDraw.zone30(c); c.save(); c.globalAlpha = .62; c.fillStyle = '#fff'; c.fillRect(38, 16, 180, 224); c.restore(); cross(c, 50, 230, 206, 26, '#333'); },
  round(c) { circ(c, 122, '#fff'); circ(c, 115, '#0a56a8'); ringArrows(c, '#fff'); },
  play(c) { rr(c, 4, 34, 248, 188, 14, '#0a56a8', '#fff'); house2(c, 206, 104, .95, '#fff'); ped(c, 58, 116, 1.15, '#fff'); ped(c, 104, 146, .75, '#fff'); c.fillStyle = '#fff'; c.beginPath(); c.arc(134, 178, 9, 0, 7); c.fill(); miniCar(c, 186, 176, .95, '#fff'); },
  playend(c) { signDraw.play(c); cross(c, 24, 208, 232, 48); },
  bikepath(c) { circ(c, 122, '#fff'); circ(c, 115, '#0a56a8'); bikeIcon(c, 128, 128, 1.35, '#fff'); },
  bikegap(c) { rr(c, 6, 6, 244, 244, 18, '#fff', '#111'); miniCar(c, 74, 126, 1.35, '#111'); bikeIcon(c, 196, 122, .62, '#c81420'); path((c.strokeStyle = '#111', c), [[112, 190], [172, 190]], 7); txt(c, '1,5 m', 142, 218, 32, '#111'); },
  autobahn(c) { rr(c, 6, 6, 244, 244, 18, '#0a56a8', '#fff'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(88, 224); c.lineTo(112, 36); c.lineTo(122, 36); c.lineTo(122, 224); c.fill(); c.beginPath(); c.moveTo(168, 224); c.lineTo(144, 36); c.lineTo(134, 36); c.lineTo(134, 224); c.fill(); c.fillRect(52, 84, 152, 20); c.fillRect(62, 84, 11, 44); c.fillRect(183, 84, 11, 44); },
  autobahnend(c) { signDraw.autobahn(c); cross(c, 34, 222, 222, 34); },
  bake3(c) { bake(c, 3); }, bake2(c) { bake(c, 2); }, bake1(c) { bake(c, 1); },
  chevR(c) { rr(c, 4, 4, 248, 248, 8, '#fff'); c.fillStyle = '#c81420'; c.beginPath(); c.moveTo(56, 16); c.lineTo(122, 16); c.lineTo(212, 128); c.lineTo(122, 240); c.lineTo(56, 240); c.lineTo(146, 128); c.closePath(); c.fill(); },
  chevL(c) { c.save(); c.translate(256, 0); c.scale(-1, 1); signDraw.chevR(c); c.restore(); },
  ghost(c) { rr(c, 4, 4, 248, 248, 14, '#ffd400', '#111'); c.save(); c.translate(128, 100); c.scale(.72, .72); c.translate(-128, -128); signDraw.noentry(c); c.restore(); txt(c, 'FALSCH', 128, 218, 52, '#111'); },
  andreas(c) { for (const s of [-1, 1]) { c.save(); c.translate(128, 128); c.rotate(s * .62); c.fillStyle = '#555'; c.fillRect(-28, -127, 56, 254); c.fillStyle = '#c81420'; c.fillRect(-25, -124, 50, 248); c.fillStyle = '#fff'; c.fillRect(-25, -78, 50, 156); c.restore(); } c.save(); c.translate(128, 128); c.rotate(.62); c.fillStyle = '#fff'; c.fillRect(-25, -78, 50, 156); c.restore(); },
  railwarn(c) { warn(c, c => { c.beginPath(); c.roundRect(-34, -44, 68, 74, 14); c.fill(); path(c, [[-26, 36], [-38, 48]], 7); path(c, [[26, 36], [38, 48]], 7); path(c, [[-34, 44], [34, 44]], 5); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-24, -34, 48, 28, 6); c.fill(); for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 19, 14, 7, 0, 7); c.fill(); } }); },
  rbake3(c) { bake(c, 3, '#c81420'); }, rbake2(c) { bake(c, 2, '#c81420'); }, rbake1(c) { bake(c, 1, '#c81420'); },
  keepgap(c) { rr(c, 6, 6, 244, 244, 18, '#0a56a8', '#fff'); miniCar(c, 128, 64, 1.1, '#fff'); miniCar(c, 128, 196, 1.1, '#fff'); path((c.strokeStyle = '#ffd400', c), [[128, 98], [128, 152]], 9); path(c, [[112, 98], [144, 98]], 9); path(c, [[112, 152], [144, 152]], 9); },
});
function bake(c, n, red) { rr(c, 72, 4, 112, 248, 6, red ? '#fff' : '#0a56a8', red ? null : '#fff'); c.save(); c.beginPath(); c.rect(80, 12, 96, 232); c.clip(); c.strokeStyle = red || '#fff'; c.lineWidth = 20; for (let k = 0; k < n; k++) { const y = 128 + (k - (n - 1) / 2) * 62; c.beginPath(); c.moveTo(70, y + 30); c.lineTo(186, y - 30); c.stroke(); } c.restore(); }
// Breite Tafeln (512 x 256): Ortsschilder, Wegweiser, Autobahntafeln
const F2 = 'Arial, sans-serif', fit = (c, s, x, y, z, w, f) => { c.font = `bold ${z}px ${F2}`; while (c.measureText(s).width > w) c.font = `bold ${--z}px ${F2}`; txt(c, s, x, y, z, f); };
const panels = {};
const mkOrt = k => { panels['ort_' + k] = c => { rr(c, 4, 4, 504, 248, 14, '#ffcc00', '#111'); fit(c, Ort[k], 256, 108, 74, 450, '#111'); const K = Ort.kreis, i = K.length > 26 ? K.lastIndexOf(' ') : -1; if (i < 0) fit(c, K, 256, 192, 36, 440, '#111'); else { fit(c, K.slice(0, i), 256, 176, 34, 440, '#111'); fit(c, K.slice(i + 1), 256, 214, 34, 440, '#111'); } }; panels['ortx_' + k] = c => { rr(c, 4, 4, 504, 248, 14, '#ffcc00', '#111'); fit(c, Ort[k], 256, 132, 74, 450, '#111'); cross(c, 34, 226, 478, 30); }; };
mkOrt('stadt'); mkOrt('dorf'); // Namen kommen aus Ort (02a_orte.js)
const pfeil = (c, dir, f) => { // 0 geradeaus, 1 rechts, 3 links
  c.fillStyle = f; c.save(); c.translate(dir === 1 ? 452 : 60, 128); c.rotate(dir === 0 ? -Math.PI / 2 : dir === 1 ? 0 : Math.PI); c.beginPath(); c.moveTo(-34, -11); c.lineTo(4, -11); c.lineTo(4, -32); c.lineTo(38, 0); c.lineTo(4, 32); c.lineTo(4, 11); c.lineTo(-34, 11); c.closePath(); c.fill(); c.restore(); };
const mkWeg = (key, name, dir, blue) => { panels[key] = c => { rr(c, 4, 60, 504, 136, 14, blue ? '#0a56a8' : '#ffcc00', blue ? '#fff' : '#111'); fit(c, Ort[name] || name, dir === 1 ? 216 : 292, 131, 54, 350, blue ? '#fff' : '#111'); pfeil(c, dir, blue ? '#fff' : '#111'); }; return key; };
for (const c of CROSS) { panels['ausf_' + c.k] = q => { rr(q, 4, 4, 504, 248, 16, '#0a56a8', '#fff'); fit(q, Ort.stadt, 210, 88, 58, 330, '#fff'); fit(q, c.name, 210, 170, 58, 330, '#fff'); q.save(); q.translate(16, 6); q.rotate(0); pfeil(q, 1, '#fff'); q.restore(); }; panels['ank_' + c.k] = q => { rr(q, 4, 4, 504, 248, 16, '#0a56a8', '#fff'); fit(q, Ort.stadt + '-' + c.name, 256, 92, 56, 440, '#fff'); txt(q, '300 m', 256, 178, 62, '#fff'); }; }
for (const [k, n, b] of [['stadt', 'stadt'], ['bahn', 'Autobahn', 1], ['dorf', 'dorf'], ['burg', 'burg'], ['see', 'see'], ['hof', 'Bauernhof']]) for (const d of [0, 1, 3]) mkWeg('weg_' + k + d, n, d, b);
panels.ausfahrt = c => { rr(c, 4, 50, 504, 156, 16, '#0a56a8', '#fff'); txt(c, 'Ausfahrt', 210, 131, 78, '#fff'); c.save(); c.translate(452, 128); c.rotate(-Math.PI / 4); c.translate(-452, -128); pfeil(c, 1, '#fff'); c.restore(); };
function txt(c, s, x, y, size, f, font = 'Arial, sans-serif', w = 'bold') { c.fillStyle = f; c.font = `${w} ${size}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
function circ(c, r, f) { c.fillStyle = f; c.beginPath(); c.arc(128, 128, r, 0, 7); c.fill(); }
function dia(c, r, f) { c.fillStyle = f; c.beginPath(); c.moveTo(128, 128 - r); c.lineTo(128 + r, 128); c.lineTo(128, 128 + r); c.lineTo(128 - r, 128); c.closePath(); c.fill(); }
function tri(c, down, f, border, sc = 1, dy = 0) {
  const p = (k) => { const s = k * sc, y0 = down ? 24 : 232, y1 = down ? 238 : 18, cy = down ? 95 : 161; c.beginPath(); [[8, y0], [248, y0], [128, y1]].forEach(([x, y]) => c.lineTo(128 + (x - 128) * s, dy + cy + (y - cy) * s)); c.closePath(); };
  c.lineJoin = 'round'; if (border) { p(1); c.fillStyle = border; c.fill(); c.strokeStyle = border; c.lineWidth = 8; c.stroke(); p(.66); } else p(1); c.fillStyle = f; c.fill();
}
function rr(c, x, y, w, h, r, f, line) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = f; c.fill(); if (line) { c.save(); c.beginPath(); c.roundRect(x + 7, y + 7, w - 14, h - 14, r * .7); c.strokeStyle = line; c.lineWidth = 5; c.stroke(); c.restore(); } }
function arrow(c, x, y, w, h, f, left) { c.save(); c.translate(x, y); if (left) c.scale(-1, 1); c.fillStyle = f; c.beginPath(); const a = w / 2, b = h / 2, n = w * .24; [[-a, -b * .52], [a - n, -b * .52], [a - n, -b], [a, 0], [a - n, b], [a - n, b * .52], [-a, b * .52]].forEach(p => c.lineTo(...p)); c.closePath(); c.fill(); c.restore(); }
function ped(c, x, y, s, f) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = f; c.strokeStyle = f; c.lineCap = 'round'; c.beginPath(); c.arc(2, -36, 9, 0, 7); c.fill(); c.lineWidth = 14; c.beginPath(); c.moveTo(0, -18); c.lineTo(-3, 8); c.stroke(); c.lineWidth = 8; c.beginPath(); c.moveTo(-3, 8); c.lineTo(14, 38); c.moveTo(-3, 8); c.lineTo(-18, 38); c.moveTo(0, -18); c.lineTo(19, -2); c.moveTo(0, -18); c.lineTo(-18, 0); c.stroke(); c.restore(); }
function signCanvas(k) { const cv = document.createElement('canvas'); cv.width = cv.height = 256; signDraw[k](cv.getContext('2d')); return cv; }
const signURL = {}; const signImg = k => signURL[k] || (signURL[k] = signCanvas(k).toDataURL());

// Gemeinsamer Texturatlas: oben Verkehrsschilder, unten Ladenschilder
const ATLAS = 4096, ATLH = 4096, atlasUV = {};
const shopNames = ['Bäckerei Krümel', 'Blumen Lotte', 'Apotheke', 'Buchladen', 'Café Sonne', 'Friseur Schnipp', 'Obst & Gemüse', 'Fahrrad Flitz', 'Schuhe Marie', 'Optik Klar', 'Musikhaus', 'Brezel Max', 'Tierladen', 'Post', 'Käse Karl', 'Nähstube', 'Spielwiese', 'Teestube'];
const shopCols = ['#b5533c', '#2f7f6d', '#c22f3d', '#355c8c', '#d28a1e', '#7b4a8f', '#4d8a35', '#23759c', '#a63d67', '#3b4a5a', '#6a4a35', '#b9772b', '#3d8f8a', '#e0b000', '#c4681e', '#94558c', '#3f7fbf', '#5d7a3a'];
function buildAtlas() {
  const cv = document.createElement('canvas'); cv.width = ATLAS; cv.height = ATLH; const c = cv.getContext('2d');
  Object.keys(signDraw).forEach((k, i) => { const x = i % 8 * 256, y = i < 16 ? Math.floor(i / 8) * 256 : 2048 + Math.floor((i - 16) / 8) * 256; c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, 256, 256); c.clip(); signDraw[k](c); c.restore(); atlasUV[k] = [(x + 1) / ATLAS, 1 - (y + 255) / ATLH, (x + 255) / ATLAS, 1 - (y + 1) / ATLH]; });
  Object.keys(panels).forEach((k, i) => { const x = 2048 + i % 4 * 512, y = Math.floor(i / 4) * 256; if (y + 256 > ATLH) throw new Error('Atlas voll'); const f = () => { c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, 512, 256); c.clip(); c.clearRect(0, 0, 512, 256); panels[k](c); c.restore(); }; f(); if (/^(ort|weg_(stadt|dorf|burg|see)|aus|ank)/.test(k) && k !== 'ausfahrt') Ort.redraw.push(f); atlasUV[k] = [(x + 1) / ATLAS, 1 - (y + 255) / ATLH, (x + 511) / ATLAS, 1 - (y + 1) / ATLH]; });
  const F = '"Trebuchet MS", Verdana, sans-serif';
  const cell = (key, idx, bg, fg, s) => { const x = idx % 4 * 512, y = 512 + Math.floor(idx / 4) * 128; c.fillStyle = bg; c.fillRect(x, y, 512, 128); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 5; c.strokeRect(x + 9, y + 9, 494, 110); let z = 66; c.font = `bold ${z}px ${F}`; while (c.measureText(s).width > 460) { z -= 2; c.font = `bold ${z}px ${F}`; } txt(c, s, x + 256, y + 68, z, fg, F); atlasUV[key] = [(x + 2) / ATLAS, 1 - (y + 126) / ATLH, (x + 510) / ATLAS, 1 - (y + 2) / ATLH]; };
  let k = 0; shopNames.forEach((s, i) => cell('shop' + i, k++, shopCols[i], '#fff', s));
  const tc = { eis: '#e8679a', pizza: '#c0392b', schule: '#2e7d5b', feuer: '#c81e1e', klinik: '#2b7fb8', buch: '#6d4c8f', kino: '#23233a', spiel: '#e8871e', bad: '#1c94c4', bahn: '#1f4e9c', zoo: '#4d8a35', sport: '#2f7d32', rathaus: '#8a5a32', werk: '#e0a100', kiga: '#d6467f', hof: '#8a4a2a', see: '#1c86b8', burg: '#6b6f78', dorf: '#7a4b2a' };
  targets.forEach(t => { const i = k++, f = () => cell('t_' + t.id, i, tc[t.id], '#fff', t.name); f(); if (t.id === 'burg' || t.id === 'see') Ort.redraw.push(f); });
  { const R = Object.entries(atlasUV); for (let i = 0; i < R.length; i++) for (let j = 0; j < i; j++) { const a = R[i][1], b = R[j][1]; if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) throw new Error(`Schilder überlappen im Atlas: ${R[i][0]} und ${R[j][0]}`); } }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; Ort.atlas = tx; return tx;
}
