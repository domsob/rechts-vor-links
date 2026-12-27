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
const ATLAS = 2048, atlasUV = {};
const shopNames = ['Bäckerei Krümel', 'Blumen Lotte', 'Apotheke', 'Buchladen', 'Café Sonne', 'Friseur Schnipp', 'Obst & Gemüse', 'Fahrrad Flitz', 'Schuhe Marie', 'Optik Klar', 'Musikhaus', 'Brezel Max', 'Tierladen', 'Post', 'Käse Karl', 'Nähstube', 'Spielwiese', 'Teestube'];
const shopCols = ['#b5533c', '#2f7f6d', '#c22f3d', '#355c8c', '#d28a1e', '#7b4a8f', '#4d8a35', '#23759c', '#a63d67', '#3b4a5a', '#6a4a35', '#b9772b', '#3d8f8a', '#e0b000', '#c4681e', '#94558c', '#3f7fbf', '#5d7a3a'];
function buildAtlas() {
  const cv = document.createElement('canvas'); cv.width = cv.height = ATLAS; const c = cv.getContext('2d');
  Object.keys(signDraw).forEach((k, i) => { const x = i % 8 * 256, y = Math.floor(i / 8) * 256; c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, 256, 256); c.clip(); signDraw[k](c); c.restore(); atlasUV[k] = [(x + 1) / ATLAS, 1 - (y + 255) / ATLAS, (x + 255) / ATLAS, 1 - (y + 1) / ATLAS]; });
  const F = '"Trebuchet MS", Verdana, sans-serif';
  const cell = (key, idx, bg, fg, s) => { const x = idx % 4 * 512, y = 512 + Math.floor(idx / 4) * 128; c.fillStyle = bg; c.fillRect(x, y, 512, 128); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 5; c.strokeRect(x + 9, y + 9, 494, 110); let z = 66; c.font = `bold ${z}px ${F}`; while (c.measureText(s).width > 460) { z -= 2; c.font = `bold ${z}px ${F}`; } txt(c, s, x + 256, y + 68, z, fg, F); atlasUV[key] = [(x + 2) / ATLAS, 1 - (y + 126) / ATLAS, (x + 510) / ATLAS, 1 - (y + 2) / ATLAS]; };
  let k = 0; shopNames.forEach((s, i) => cell('shop' + i, k++, shopCols[i], '#fff', s));
  const tc = { eis: '#e8679a', pizza: '#c0392b', schule: '#2e7d5b', feuer: '#c81e1e', klinik: '#2b7fb8', buch: '#6d4c8f', kino: '#23233a', spiel: '#e8871e', bad: '#1c94c4', bahn: '#1f4e9c', zoo: '#4d8a35', sport: '#2f7d32', rathaus: '#8a5a32', werk: '#e0a100' };
  targets.forEach(t => cell('t_' + t.id, k++, tc[t.id], '#fff', t.name));
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx;
}
