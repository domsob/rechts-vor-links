// ---------------------------------------------------------------- Läden: Firmenzeichen, Fassadenschrift und Schaufenster
// Alle Namen sind erfunden. Zeichen liegen im Feld -50 bis 50, f ist die Farbe, b die Farbe dahinter
const kreis = (c, x, y, r, f) => { if (f) c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const oval = (c, x, y, a, b, w = 0, f) => { if (f) c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, w, 0, 7); c.fill(); };
const kiste = (c, x, y, w, h, r = 0, f) => { if (f) c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const form = (c, d, f) => { if (f) c.fillStyle = f; c.fill(new Path2D(d)); };
const zug = (c, d, w, f) => { if (f) c.strokeStyle = f; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D(d)); };
const LOGO = {
  brot(c, f, b) { form(c, 'M-44 8C-48 -18 -22 -30 0 -30S48 -18 44 8C43 22 34 26 26 26H-26C-34 26 -43 22 -44 8z', f); for (const x of [-20, 2, 24]) zug(c, `M${x - 6} -16Q${x + 4} -6 ${x - 2} 8`, 6, b); },
  blume(c, f, b) { for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; oval(c, Math.cos(a) * 19, -10 + Math.sin(a) * 19, 15, 11, a, f); } kreis(c, 0, -10, 10, b); zug(c, 'M0 14V46', 6, f); form(c, 'M0 40Q6 20 28 20Q24 40 0 40z', f); },
  moerser(c, f, b) { zug(c, 'M8 -12L30 -42', 11, f); form(c, 'M-36 -10H36V0C36 18 22 26 14 28L20 40H-20L-14 28C-22 26 -36 18 -36 0z', f); kiste(c, -4, 0, 8, 24, 2, b); kiste(c, -12, 8, 24, 8, 2, b); },
  buch(c, f, b) { form(c, 'M-4 -22C-16 -32 -34 -32 -46 -28V28C-34 24 -16 24 -4 34zM4 -22C16 -32 34 -32 46 -28V28C34 24 16 24 4 34z', f); for (const y of [-14, -2, 10]) { zug(c, `M-36 ${y}Q-24 ${y - 2} -14 ${y + 3}`, 4, b); zug(c, `M36 ${y}Q24 ${y - 2} 14 ${y + 3}`, 4, b); } },
  tasse(c, f) { form(c, 'M-36 -8H24V8C24 26 12 34 -6 34S-36 26 -36 8z', f); zug(c, 'M24 0C44 -4 44 20 22 18', 7, f); kiste(c, -42, 38, 72, 6, 3, f); for (const x of [-20, -4, 12]) zug(c, `M${x} -18Q${x - 8} -27 ${x} -34T${x} -48`, 5, f); },
  schere(c, f) { zug(c, 'M-22 -44L14 18M22 -44L-14 18', 8, f); for (const s of [-1, 1]) { c.strokeStyle = f; c.lineWidth = 8; c.beginPath(); c.ellipse(s * 20, 30, 12, 14, s * -.5, 0, 7); c.stroke(); } },
  apfel(c, f, b) { form(c, 'M0 -18C-12 -30 -40 -24 -40 6C-40 30 -20 46 -8 44Q0 40 8 44C20 46 40 30 40 6C40 -24 12 -30 0 -18z', f); zug(c, 'M0 -18Q0 -32 8 -42', 6, f); form(c, 'M6 -30Q14 -48 34 -44Q30 -26 6 -30z', f); zug(c, 'M-27 4Q-27 -10 -16 -12', 6, b); },
  rad(c, f) { bikeIcon(c, 0, 4, .8, f); },
  schuh(c, f, b) { form(c, 'M-42 -28Q-30 -20 -14 -28Q-4 -6 20 0Q44 4 46 22H-44Q-48 -4 -42 -28z', f); kiste(c, -45, 26, 92, 8, 4, f); for (const x of [-4, 6, 16]) zug(c, `M${x} ${-12 + (x + 4) * .5}l-9 9`, 4, b); },
  brille(c, f) { c.strokeStyle = f; c.lineWidth = 8; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 24, 4, 18, 0, 7); c.stroke(); } zug(c, 'M-7 0Q0 -8 7 0M-42 0L-48 -14M42 0L48 -14', 7); },
  note(c, f) { oval(c, -22, 30, 14, 10, -.4, f); oval(c, 24, 22, 14, 10, -.4, f); form(c, 'M-15 -30L38 -42V22H31V-22L-8 -13V30H-15z', f); },
  brezel(c, f) { zug(c, 'M-12 34C10 14 34 0 32 -18C30 -36 6 -36 0 -16C-6 -36 -30 -36 -32 -18C-34 0 -10 14 12 34M-36 10C-34 34 -14 40 0 40S34 34 36 10', 11, f); zug(c, 'M-32 -18C-40 -4 -38 4 -36 12M32 -18C40 -4 38 4 36 12', 11, f); },
  pfote(c, f) { oval(c, 0, 18, 24, 20, 0, f); oval(c, -33, -4, 9, 13, -.4, f); oval(c, 33, -4, 9, 13, .4, f); oval(c, -13, -24, 10, 14, -.1, f); oval(c, 13, -24, 10, 14, .1, f); },
  brief(c, f, b) { kiste(c, -42, -28, 84, 58, 6, f); zug(c, 'M-36 -22L0 8L36 -22M-36 24L-12 2M36 24L12 2', 5, b); },
  kaese(c, f, b) { form(c, 'M-46 6L28 -30Q46 -20 46 6z', f); kiste(c, -46, 10, 92, 24, 4, f); kreis(c, 14, -8, 7, b); kreis(c, -16, 22, 6, b); kreis(c, 20, 23, 7, b); },
  garn(c, f, b) { kiste(c, -28, -42, 56, 12, 4, f); kiste(c, -28, 26, 56, 12, 4, f); kiste(c, -21, -26, 42, 48, 3, f); for (const y of [-16, -4, 8]) zug(c, `M-18 ${y + 4}L18 ${y - 4}`, 4, b); zug(c, 'M20 14Q46 10 40 40', 4, f); },
  lok(c, f, b) { kiste(c, -42, -34, 30, 48, 4, f); kiste(c, -35, -26, 16, 16, 2, b); kiste(c, -14, -10, 50, 24, 8, f); form(c, 'M12 -10L8 -34H30L26 -10z', f); for (const x of [-28, 2, 26]) { kreis(c, x, 24, 13, b); kreis(c, x, 24, 10, f); kreis(c, x, 24, 3, b); } },
  kanne(c, f, b) { oval(c, -2, 10, 32, 27, 0, f); zug(c, 'M-28 0C-52 -6 -50 24 -26 22', 7, f); form(c, 'M24 8Q34 2 36 -16L48 -12Q44 20 22 26z', f); oval(c, -2, -18, 16, 6, 0, f); kreis(c, -2, -28, 6, f); form(c, 'M-14 20Q-14 0 10 -2Q12 18 -14 20z', b); },
  eis(c, f, b) { form(c, 'M-22 2H22L0 48z', f); zug(c, 'M-12 6L4 34M12 6L-4 34', 3, b); for (const [x, y] of [[-14, -10], [14, -10], [0, -30]]) kreis(c, x, y, 16, f); },
  pizza(c, f, b) { form(c, 'M-40 -30Q0 -50 40 -30L0 46z', f); zug(c, 'M-34 -20Q0 -36 34 -20', 4, b); for (const [x, y] of [[-12, -8], [12, -4], [0, 16]]) kreis(c, x, y, 7, b); },
  stift(c, f, b) { c.save(); c.rotate(.7); kiste(c, -11, -46, 22, 12, 4, f); kiste(c, -11, -31, 22, 48, 0, f); form(c, 'M-11 20H11L0 46z', f); zug(c, 'M0 -28V14', 3, b); c.restore(); },
  flamme(c, f, b) { form(c, 'M4 -48C10 -26 36 -14 32 14C30 36 14 46 0 46S-32 36 -32 12C-32 -4 -20 -12 -18 -26Q-6 -18 -6 -8Q8 -22 4 -48z', f); form(c, 'M2 0C6 12 16 16 14 28C13 38 6 42 0 42S-14 38 -14 26C-14 14 0 14 2 0z', b); },
  herz(c, f, b) { form(c, 'M0 42C-60 2 -44 -36 -20 -36Q-6 -36 0 -22Q6 -36 20 -36C44 -36 60 2 0 42z', f); kiste(c, -5, -20, 10, 36, 2, b); kiste(c, -18, -7, 36, 10, 2, b); },
  klappe(c, f, b) { kiste(c, -40, -8, 80, 44, 5, f); c.save(); c.translate(-40, -12); c.rotate(-.22); kiste(c, 0, -16, 82, 16, 3, f); for (const x of [10, 34, 58]) form(c, `M${x} 0L${x + 10} -16H${x + 20}L${x + 10} 0z`, b); c.restore(); form(c, 'M-8 2L16 14L-8 27z', b); },
  welle(c, f) { kreis(c, 20, -22, 11, f); zug(c, 'M-38 4L-10 -20L10 2', 10, f); for (const y of [18, 34]) zug(c, `M-44 ${y}q11 -10 22 0t22 0t22 0t22 0`, 7, f); },
  bahn(c, f, b) { kiste(c, -30, -44, 60, 72, 14, f); kiste(c, -21, -32, 42, 26, 5, b); kreis(c, -16, 12, 6, b); kreis(c, 16, 12, 6, b); zug(c, 'M-18 32L-30 46M18 32L30 46M-24 40H24', 6, f); },
  elefant(c, f, b) { oval(c, 10, 2, 32, 24, 0, f); kreis(c, -22, -8, 18, f); zug(c, 'M-36 -4Q-46 14 -38 32', 9, f); for (const x of [-12, 26]) kiste(c, x, 16, 14, 28, 3, f); c.strokeStyle = b; c.lineWidth = 4; c.beginPath(); c.ellipse(-10, -8, 11, 15, 0, 0, 7); c.stroke(); kreis(c, -28, -12, 3, b); },
  ball(c, f, b) { kreis(c, 0, 0, 42, f); const P = (r, o, k) => [Math.cos(o + k * Math.PI * .4) * r, Math.sin(o + k * Math.PI * .4) * r]; c.fillStyle = b; c.beginPath(); for (let k = 0; k < 5; k++) c.lineTo(...P(15, -Math.PI / 2, k)); c.fill(); for (let k = 0; k < 5; k++) { const p = P(15, -Math.PI / 2, k), q = P(30, -Math.PI / 2, k); zug(c, `M${p}L${q}`, 4, b); kreis(c, ...P(36, -Math.PI / 2, k), 8, b); } },
  wappen(c, f, b) { form(c, 'M-34 -42H34V0C34 26 14 38 0 46C-14 38 -34 26 -34 0z', f); form(c, 'M-20 20V-14H-12V-22H-6V-14H6V-22H12V-14H20V20H6V8Q0 0 -6 8V20z', b); },
  schluessel(c, f, b) { c.save(); c.rotate(.75); kiste(c, -9, -20, 18, 56, 8, f); kreis(c, 0, -26, 20, f); kiste(c, -8, -50, 16, 26, 3, b); kreis(c, 0, 28, 4, b); c.restore(); },
  sonne(c, f, b) { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; zug(c, `M${Math.cos(a) * 34} ${Math.sin(a) * 34}L${Math.cos(a) * 44} ${Math.sin(a) * 44}`, 8, f); } kreis(c, 0, 0, 26, f); kreis(c, -9, -5, 4, b); kreis(c, 9, -5, 4, b); zug(c, 'M-11 6Q0 17 11 6', 4, b); },
  aehre(c, f) { zug(c, 'M0 46V-20', 5, f); oval(c, 0, -34, 7, 13, 0, f); for (const y of [-18, 0, 18]) for (const s of [-1, 1]) oval(c, s * 15, y, 7, 14, s * .7, f); },
  boot(c, f) { form(c, 'M-4 -46V10H-36zM4 -34L32 10H4z', f); form(c, 'M-42 16H42Q34 34 20 34H-22Q-36 34 -42 16z', f); zug(c, 'M-40 44q10 -8 20 0t20 0t20 0t20 0', 5, f); },
  burg(c, f, b) { form(c, 'M-42 40V-20H-34V-12H-28V-20H-20V-4H-14V-44H-6V-36H6V-44H14V-4H20V-20H28V-12H34V-20H42V40z', f); form(c, 'M-10 40V22Q0 10 10 22V40z', b); kiste(c, -4, -24, 8, 14, 3, b); },
  muehle(c, f, b) { form(c, 'M-13 -14H13L22 44H-22z', f); form(c, 'M-16 -14Q0 -34 16 -14z', f); kiste(c, -6, 24, 12, 20, 2, b); c.save(); c.translate(0, -16); c.rotate(.5); for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); zug(c, 'M0 0V-34', 4, f); c.strokeStyle = b; kiste(c, 2, -34, 11, 24, 1, f); } c.restore(); kreis(c, 0, -16, 5, b); },
  flieger(c, f, b) { c.save(); c.rotate(.6); form(c, 'M-7 40V-30Q0 -52 7 -30V40z', f); form(c, 'M-48 4V-10L-7 -18H7L48 -10V4H7L-7 4z', f); form(c, 'M-20 44V34L0 26L20 34V44z', f); kiste(c, -4, -30, 8, 10, 3, b); c.restore(); },
  stern(c, f, b) { form(c, 'M-38 12A38 38 0 0 1 38 12z', f); kiste(c, -40, 16, 80, 26, 2, f); form(c, 'M2 -26L12 -28L20 12H6z', b); c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 5 : 12; c.lineTo(-30 + Math.cos(a) * r, -32 + Math.sin(a) * r); } c.fillStyle = f; c.fill(); },
  riesenrad(c, f, b) { zug(c, 'M0 -8L-24 44M0 -8L24 44M-30 44H30', 6, f); c.strokeStyle = f; c.lineWidth = 5; c.beginPath(); c.arc(0, -8, 32, 0, 7); c.stroke(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; zug(c, `M0 -8L${Math.cos(a) * 32} ${-8 + Math.sin(a) * 32}`, 2.5, f); kreis(c, Math.cos(a) * 32, -8 + Math.sin(a) * 32, 7.5, f); } kreis(c, 0, -8, 6, f); },
  zelt(c, f, b) { form(c, 'M0 -36L46 38H-46z', f); form(c, 'M0 -10L18 38H-18z', b); zug(c, 'M0 -36L-7 -46M0 -36L7 -46', 5, f); },
  hufeisen(c, f, b) { zug(c, 'M-20 40C-46 4 -36 -36 0 -36S46 4 20 40', 17, f); for (const [x, y] of [[-29, 16], [-30, -8], [-16, -30], [16, -30], [30, -8], [29, 16]]) kreis(c, x, y, 3.4, b); },
  baum(c, f, b) { kiste(c, -6, 6, 12, 40, 2, f); kreis(c, 0, -20, 24, f); kreis(c, -20, -4, 17, f); kreis(c, 20, -4, 17, f); zug(c, 'M-44 26Q0 40 44 26', 4, f); zug(c, 'M-26 -6Q0 6 26 -6', 4, b); },
  hirsch(c, f) { form(c, 'M-12 0L-30 -6L-14 10Q-12 34 0 46Q12 34 14 10L30 -6L12 0z', f); for (const s of [-1, 1]) zug(c, `M${s * 7} 0Q${s * 10} -18 ${s * 30} -22Q${s * 40} -28 ${s * 38} -46M${s * 14} -17Q${s * 14} -30 ${s * 10} -42M${s * 27} -21Q${s * 27} -32 ${s * 23} -42`, 6, f); },
};
const SERIF = 'Georgia, "Times New Roman", serif', PALA = '"Palatino Linotype", Palatino, Georgia, serif', HAND = '"Segoe Script", "Brush Script MT", "Snell Roundhand", cursive', RUND = '"Century Gothic", "Trebuchet MS", Futura, sans-serif', KLAR = '"Segoe UI", "Helvetica Neue", Arial, sans-serif', FETT = '"Arial Black", Impact, sans-serif';
// name, kleine Zeile, Zeichen, Schrift, Tafel, Schriftfarbe, Zeichenfarbe, Feld hinter dem Zeichen, Art der Tafel, Markise (Farben), Ware
const SHOPS = [
  ['Bäckerei Hollmann', 'Meisterbäckerei seit 1924', 'brot', SERIF, '#5a3420', '#ffe9c4', '#5a3420', '#f3c77e', 'holz', ['#b5533c', '#fff3df'], 'brot'],
  ['Blütenwerk', 'Blumen · Sträuße · Pflanzen', 'blume', HAND, '#f4f1e6', '#2f6b57', '#ffffff', '#d9688f', 'putz', ['#2f7f6d', '#2f7f6d'], 'blume'],
  ['Linden-Apotheke', 'Arzneimittel · Beratung · Kosmetik', 'moerser', KLAR, '#ffffff', '#b3202e', '#ffffff', '#b3202e', 'leucht', null, 'flasche'],
  ['Seitenblick', 'Buchhandlung', 'buch', PALA, '#1f3b57', '#f6ecd2', '#1f3b57', '#e8c877', 'rahmen', ['#1f3b57', '#1f3b57'], 'buch'],
  ['Café Morgenrot', 'Frühstück · Kuchen · Kaffee', 'tasse', HAND, '#3a2a25', '#ffd9a0', '#3a2a25', '#f0a05a', 'holz', ['#c9603a', '#fff1dc'], 'tasse'],
  ['Salon Lockenwerk', 'Friseur für Groß und Klein', 'schere', RUND, '#26242b', '#ffffff', '#26242b', '#e7b7c8', 'leucht', null, 'flasche'],
  ['Marktfrisch', 'Obst & Gemüse aus der Region', 'apfel', KLAR, '#3f7a35', '#ffffff', '#ffffff', '#d8402f', 'holz', ['#3f7a35', '#ffffff'], 'apfel'],
  ['Zweirad Brandt', 'Fahrräder · Zubehör · Werkstatt', 'rad', FETT, '#14506e', '#ffffff', '#14506e', '#ffc83d', 'leucht', null, 'rad'],
  ['Schuhhaus Pohl', 'Gute Schuhe seit 1951', 'schuh', SERIF, '#7a2743', '#ffe8dc', '#7a2743', '#f3cdbb', 'rahmen', ['#7a2743', '#7a2743'], 'schuh'],
  ['Optik Weitblick', 'Brillen · Sehtest · Kontaktlinsen', 'brille', KLAR, '#f7f9fa', '#24455c', '#ffffff', '#24455c', 'leucht', null, 'brille'],
  ['Dur & Moll', 'Musikhaus · Noten · Instrumente', 'note', PALA, '#4b2f22', '#f4ddb0', '#4b2f22', '#e6bd6a', 'rahmen', null, 'note'],
  ['Brezelstube', 'Brezeln frisch aus dem Ofen', 'brezel', SERIF, '#f6e3bd', '#6b3a17', '#ffe2a8', '#8a4b1f', 'putz', ['#b9772b', '#fff4dd'], 'brezel'],
  ['Pfötchen', 'Alles für Hund, Katze und Hase', 'pfote', RUND, '#2c8782', '#ffffff', '#2c8782', '#ffffff', 'leucht', ['#2c8782', '#ffffff'], 'pfote'],
  ['Paket & Papier', 'Postannahme · Schreibwaren', 'brief', KLAR, '#f2c21a', '#22262b', '#f2c21a', '#22262b', 'leucht', null, 'brief'],
  ['Käsekontor', 'Käse · Wein · Feinkost', 'kaese', PALA, '#2f3a33', '#f5dc96', '#2f3a33', '#f2bf4a', 'rahmen', ['#c4681e', '#fff3da'], 'kaese'],
  ['Nadel & Faden', 'Änderungsschneiderei', 'garn', HAND, '#efe6f0', '#6d3d72', '#ffffff', '#8a5291', 'putz', ['#8a5291', '#8a5291'], 'garn'],
  ['Holzwurm', 'Spielwaren aus Holz', 'lok', FETT, '#e8a23a', '#3a2414', '#ffffff', '#c23b2c', 'holz', ['#2f6fae', '#ffffff'], 'lok'],
  ['Teehaus Jasmin', 'Über 100 Sorten Tee', 'kanne', PALA, '#e9ead6', '#3f5b2c', '#f2f0de', '#54743b', 'rahmen', ['#54743b', '#54743b'], 'kanne'],
];
const shopMark = i => SHOPS[i][9];
// Zielgebäude. Die kleine Zeile nennt immer, was es ist, damit Kinder das Ziel wiedererkennen
const ZIELE = {
  eis: ['Eiscafé Fontanella', 'Eisdiele · Eis aus eigener Herstellung', 'eis', HAND, '#fff3f7', '#c23a72', '#ffffff', '#e8679a', 'putz'], pizza: ['Da Luigi', 'Pizzeria · Pizza aus dem Holzofen', 'pizza', HAND, '#20573a', '#fff3da', '#ffe2a0', '#c0392b', 'rahmen'],
  schule: ['Grundschule am Park', 'Klassen 1 bis 4', 'stift', RUND, '#2e7d5b', '#ffffff', '#2e7d5b', '#ffd24a', 'glatt'], feuer: ['Feuerwehr', 'Wache 1 · Notruf 112', 'flamme', FETT, '#b5181f', '#ffffff', '#b5181f', '#ffffff', 'leucht'],
  klinik: ['Stadtklinikum', 'Krankenhaus · Notaufnahme', 'herz', KLAR, '#f6fafd', '#1f5f8f', '#ffffff', '#1f78b4', 'leucht'], buch: ['Stadtbibliothek', 'Lesen · Hören · Ausleihen', 'buch', PALA, '#4f3570', '#ffffff', '#4f3570', '#f2d589', 'glatt'],
  kino: ['Sternlicht', 'Kino · Heute: Das Auto, das fliegen lernte', 'klappe', FETT, '#1c1c30', '#ffd75a', '#1c1c30', '#ffd75a', 'birnen'], spiel: ['Rappelkiste', 'Spielzeugladen', 'lok', RUND, '#e8871e', '#ffffff', '#ffffff', '#2f6fae', 'leucht'],
  bad: ['Wellenbad', 'Schwimmbad · Rutsche · Sprungturm', 'welle', RUND, '#1583b3', '#ffffff', '#1583b3', '#ffffff', 'leucht'], bahn: [() => 'Bahnhof ' + Ort.stadt, 'Züge · Fahrkarten · Kiosk', 'bahn', KLAR, '#1f4e9c', '#ffffff', '#1f4e9c', '#ffffff', 'glatt'],
  zoo: [() => 'Tierpark ' + Ort.stadt, 'Zoo · täglich geöffnet', 'elefant', RUND, '#6a4524', '#ffeec2', '#ffffff', '#4d8a35', 'holz'], sport: ['Stadion am Stadtwald', 'Fußballstadion', 'ball', FETT, '#1f6b2c', '#ffffff', '#ffffff', '#16301c', 'glatt'],
  rathaus: ['Rathaus', () => 'Stadt ' + Ort.stadt, 'wappen', PALA, '#6b4526', '#ffe7b3', '#c0302b', '#ffe7b3', 'rahmen'], werk: ['Kfz Brenner', 'Werkstatt · Reifen · Inspektion', 'schluessel', FETT, '#26292e', '#ffc61a', '#26292e', '#ffc61a', 'leucht'],
  kiga: ['Sonnenkäfer', 'Städtischer Kindergarten', 'sonne', RUND, '#fff4d6', '#c93c74', '#c93c74', '#ffd24a', 'putz'], hof: ['Hof Müller', 'Bauernhof · Milch · Eier · Kartoffeln', 'aehre', SERIF, '#5d3320', '#ffe6bd', '#5d3320', '#f0c35c', 'holz'],
  see: [() => Ort.see, 'Badesee · Strandbad · Bootsverleih', 'boot', RUND, '#1a6f9c', '#ffffff', '#1a6f9c', '#ffffff', 'holz'], burg: [() => Ort.burg, 'Museum · Führungen · Falknerei', 'burg', PALA, '#4a4d55', '#f3e6c4', '#4a4d55', '#e3c67e', 'rahmen'],
  dorf: ['Zum Goldenen Hirsch', 'Dorfgasthof · Gute Küche · Zimmer', 'hirsch', SERIF, '#23452f', '#f3d17a', '#23452f', '#f3d17a', 'rahmen'],
  muehle: ['Windmühle Flinkwind', 'Mühlenmuseum · Mehl · Kuchen', 'muehle', SERIF, '#3b4a63', '#fbeecb', '#3b4a63', '#f0cd7c', 'rahmen'], kletter: ['Wipfelwerk', 'Kletterwald · Seilbahn · Baumhäuser', 'baum', RUND, '#5b3d22', '#fff0cf', '#ffffff', '#5a8f34', 'holz'],
  flug: ['Flugplatz Lerchenfeld', 'Rundflüge · Segelflug · Café', 'flieger', KLAR, '#eef4f8', '#1f4a75', '#ffffff', '#d8452f', 'leucht'], stern: ['Sternwarte Nachtblick', 'Teleskop · Planetarium', 'stern', PALA, '#1b2350', '#ffe9a8', '#1b2350', '#ffd968', 'glatt'],
  wild: ['Wildpark Eichengrund', 'Rehe · Hirsche · Wildschweine', 'hirsch', SERIF, '#4a3420', '#f7e3b4', '#ffffff', '#6d8a34', 'holz'], park: ['Wirbelland', 'Freizeitpark · Riesenrad · Achterbahn', 'riesenrad', FETT, '#c22f6d', '#fff3b8', '#c22f6d', '#ffd43f', 'birnen'],
  baeck: ['Landbäckerei Krume', () => 'Bäckerei in ' + Ort.dorf2, 'brot', SERIF, '#7a4a22', '#fff0d2', '#7a4a22', '#f5cf8a', 'holz'], camp: ['Camping Seewiese', 'Campingplatz · Zelte · Wohnwagen', 'zelt', RUND, '#2b7a63', '#ffffff', '#2b7a63', '#ffd86a', 'putz'],
  reit: ['Reiterhof Sattelfest', 'Ponys · Reitschule · Kutschfahrten', 'hufeisen', PALA, '#6b2f22', '#ffe9c9', '#6b2f22', '#efc98a', 'rahmen'],
};
const jetzt = s => typeof s === 'function' ? s() : s;
const mische = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
// Zeichnet eine Tafel W x H, der wichtige Inhalt bleibt in der Mitte (Breite platz). Liefert die Lage des runden Zeichens
function tafel(c, W, H, platz, D) {
  const [name, sub, logo, font, bg, fg, lf, lb, art] = D, R = rng(H * 7 + jetzt(name).length * 31); c.fillStyle = bg; c.fillRect(0, 0, W, H);
  if (art === 'holz') { const n = 4; for (let k = 0; k < n; k++) { c.fillStyle = mische(bg, k % 2 ? '#000000' : '#ffffff', .05); c.fillRect(0, k * H / n, W, H / n); for (let j = 0; j < 16; j++) { c.fillStyle = `rgba(0,0,0,${.03 + R() * .06})`; c.fillRect(R() * W, k * H / n + R() * H / n, 60 + R() * 260, 1.5); } c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, k * H / n - 1.5, W, 3); } }
  else if (art === 'putz') { for (let k = 0; k < 500; k++) { c.fillStyle = R() < .5 ? 'rgba(255,255,255,.13)' : 'rgba(80,60,40,.06)'; c.fillRect(R() * W, R() * H, 3 + R() * 9, 2 + R() * 4); } }
  else { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.14)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  if (art === 'birnen') for (let x = 14; x < W; x += 30) for (const y of [11, H - 11]) kreis(c, x, y, 6, '#fff0b8');
  const r = H * .385, luecke = H * .16, tb = platz - 2 * r - luecke - (art === 'rahmen' ? H * .3 : 0), S = jetzt(name), U = jetzt(sub), mass = (s, z, w, f) => { do c.font = `${w} ${z}px ${f}`; while (c.measureText(s).width > tb && --z > 12); return [z, c.measureText(s).width]; };
  const [z, nw] = mass(S, H * .5, 'bold', font), [q, uw] = mass(U, H * .185, '600', KLAR), breit = 2 * r + luecke + Math.max(nw, uw), x0 = (W - breit) / 2, cx = x0 + r, cy = H / 2, tx = x0 + 2 * r + luecke;
  if (art === 'rahmen') { c.strokeStyle = lb; c.lineWidth = 3; const m = Math.min(26, (W - breit) / 4), a = (W - platz) / 2 - m / 2; c.strokeRect(a, 9, W - 2 * a, H - 18); c.lineWidth = 1.5; c.strokeRect(a + 6, 15, W - 2 * a - 12, H - 30); }
  kreis(c, cx + 2, cy + 4, r, 'rgba(0,0,0,.28)'); kreis(c, cx, cy, r, lb); c.strokeStyle = lf; c.lineWidth = H * .02; c.beginPath(); c.arc(cx, cy, r * .9, 0, 7); c.stroke(); c.save(); c.translate(cx, cy); c.scale(r / 74, r / 74); LOGO[logo](c, lf, lb); c.restore();
  c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const ty = H * .6, d = Math.max(2, H * .022); c.font = `bold ${z}px ${font}`; c.fillStyle = new THREE.Color(bg).getHSL({}).l > .6 ? 'rgba(0,0,0,.16)' : 'rgba(0,0,0,.34)'; c.fillText(S, tx + d, ty + d); c.fillStyle = fg; c.fillText(S, tx, ty);
  c.font = `600 ${q}px ${KLAR}`; c.fillStyle = mische(fg, bg, .12); c.fillText(U, tx + 2, H * .85); return [cx, cy, r];
}
const BUNT = ['#d9483b', '#2f7fbf', '#f2b705', '#4d8a35', '#a05fd0', '#e8871e', '#2c8782'];
const WARE = { // x, y ist der Fußpunkt auf dem Brett
  brot(c, k) { c.scale(.62, .62); c.translate(0, -26); LOGO.brot(c, ['#c98742', '#a8642c', '#dba45c'][k % 3], '#f0cf97'); }, brezel(c, k) { c.scale(.6, .6); c.translate(0, -44); LOGO.brezel(c, k % 2 ? '#8a4b1f' : '#a8602a'); },
  blume(c, k) { form(c, 'M-15 -26H15L10 0H-10z', ['#c9764a', '#e9e2d2', '#5b7f8c'][k % 3]); zug(c, 'M0 -26V-44M-4 -28L-14 -46M4 -28L14 -46', 3, '#3f7a35'); for (const [x, y] of [[0, -52], [-16, -50], [16, -50], [-8, -40], [8, -41]]) kreis(c, x, y, 9, ['#e8455a', '#ffd23f', '#ff8fb0', '#ffffff', '#b06fd6'][(k * 3 + x + 20) % 5]); },
  flasche(c, k) { const f = ['#f4f7f8', '#7fc1b2', '#e7b7c8', '#5f93bd'][k % 4], h = 34 + k * 7 % 16; kiste(c, -10, -h, 20, h, 4, f); kiste(c, -5, -h - 9, 10, 10, 2, '#4a525a'); kiste(c, -8, -h * .7, 16, h * .34, 1, k % 2 ? '#b3202e' : '#24455c'); },
  buch(c, k) { for (let i = 0; i < 4; i++) { const h = 34 + (k * 5 + i * 11) % 17; kiste(c, -20 + i * 10, -h, 9, h, 1, BUNT[(k + i * 3) % 7]); kiste(c, -20 + i * 10, -h + 6, 9, 3, 0, 'rgba(255,255,255,.65)'); } },
  tasse(c, k) { if (k % 2) { kiste(c, -24, -6, 48, 5, 2, '#fff'); kiste(c, -19, -26, 38, 20, 4, k % 4 === 1 ? '#7a4327' : '#f3c7d2'); kiste(c, -19, -29, 38, 7, 3, '#fff4e2'); kreis(c, 0, -32, 5, '#d8263a'); } else { c.scale(.55, .55); c.translate(0, -44); LOGO.tasse(c, '#fffaf0'); } },
  apfel(c, k) { kiste(c, -25, -16, 50, 16, 2, '#a97440'); c.fillStyle = '#7d532b'; c.fillRect(-25, -9, 50, 2); const f = ['#d8402f', '#f08a24', '#7fb23a', '#f3cd3a', '#7b3f86'][k % 5]; for (const [x, y] of [[-17, -19], [-6, -20], [6, -20], [17, -19], [-11, -28], [0, -29], [11, -28]]) { kreis(c, x, y, 7, f); kreis(c, x - 2, y - 2, 2, 'rgba(255,255,255,.5)'); } },
  rad(c, k) { c.translate(0, -34); bikeIcon(c, 0, 0, .72, BUNT[k % 7]); }, schuh(c, k) { c.scale(.5, .5); c.translate(0, -35); if (k % 2) c.scale(-1, 1); LOGO.schuh(c, ['#7a4327', '#c23b2c', '#26323d', '#3f8fc0'][k % 4], '#f5efe2'); },
  brille(c, k) { c.scale(.5, .5); c.translate(0, -26); LOGO.brille(c, ['#26323d', '#b3202e', '#8a5a2b', '#2f7fbf'][k % 4]); },
  note(c, k) { c.rotate(.06); oval(c, 0, -14, 15, 14, 0, ['#b9692d', '#8a3a22', '#d99a4e'][k % 3]); oval(c, 0, -34, 11, 10, 0); kreis(c, 0, -22, 5, '#2b1a10'); kiste(c, -2.5, -78, 5, 48, 1, '#3a2414'); kiste(c, -5, -84, 10, 10, 2); },
  pfote(c, k) { if (k % 2) { kiste(c, -17, -40, 34, 40, 3, BUNT[k % 7]); c.save(); c.translate(0, -20); c.scale(.24, .24); LOGO.pfote(c, '#fff'); c.restore(); } else { form(c, 'M-24 -14H24L18 0H-18z', '#5f93bd'); oval(c, 0, -14, 21, 6, 0, '#a5713f'); } },
  brief(c, k) { const w = 40 - k * 5 % 14; kiste(c, -w / 2, -26, w, 26, 1, '#c99a62'); kiste(c, -4, -26, 8, 26, 0, '#e4c79a'); if (k % 2) { kiste(c, -w / 2 + 5, -44, w - 10, 18, 1, '#b98a52'); kiste(c, -3, -44, 6, 18, 0, '#e4c79a'); } },
  kaese(c, k) { if (k % 2) { oval(c, 0, -8, 24, 8, 0, '#d99b2e'); kiste(c, -24, -22, 48, 14, 0, '#e8b13c'); oval(c, 0, -22, 24, 8, 0, '#f7d572'); } else { c.scale(.5, .5); c.translate(0, -34); LOGO.kaese(c, '#f5c63f', '#d99b2e'); } },
  garn(c, k) { c.scale(.55, .55); c.translate(0, -38); LOGO.garn(c, BUNT[k % 7], '#fff'); }, lok(c, k) { if (k % 2) { for (const [x, y, i] of [[-14, -20, 0], [8, -20, 1], [-3, -41, 2]]) kiste(c, x - 1, y, 20, 20, 3, BUNT[(k + i) % 7]); } else { c.scale(.55, .55); c.translate(0, -36); LOGO.lok(c, BUNT[k % 7], '#fff3da'); } },
  kanne(c, k) { if (k % 2) { kiste(c, -14, -36, 28, 36, 3, BUNT[(k + 3) % 7]); kiste(c, -14, -28, 28, 14, 0, '#f6ecd2'); kiste(c, -12, -41, 24, 6, 2, '#c9a24a'); } else { c.scale(.6, .6); c.translate(0, -37); LOGO.kanne(c, ['#e9ead6', '#5b7f8c', '#c9764a'][k % 3], '#fff'); } },
};
function fenster(c, W, H, i) { // Blick ins Schaufenster
  const D = SHOPS[i], w = WARE[D[10]], gross = D[10] === 'rad' || D[10] === 'note'; let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#6d5a48'); g.addColorStop(.55, '#b59a78'); g.addColorStop(1, '#8a7259'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 32) { c.fillStyle = 'rgba(0,0,0,.07)'; c.fillRect(x, 0, 2, H); }
  for (const x of [96, 256, 416]) { c.fillStyle = '#2b2622'; c.fillRect(x - 1, 0, 3, 22); form(c, `M${x - 17} 34Q${x - 13} 20 ${x} 20T${x + 17} 34z`, '#2b2622'); const h = c.createRadialGradient(x, 38, 2, x, 50, 74); h.addColorStop(0, 'rgba(255,236,180,.95)'); h.addColorStop(.25, 'rgba(255,226,160,.4)'); h.addColorStop(1, 'rgba(255,226,160,0)'); c.fillStyle = h; c.fillRect(x - 80, 34, 160, 110); }
  const brett = (y, n, s, o) => { kiste(c, 0, y, W, 7, 0, '#6b4527'); kiste(c, 0, y + 7, W, 5, 0, 'rgba(0,0,0,.25)'); for (let k = 0; k < n; k++) { c.save(); c.translate((k + .5) * W / n, y); oval(c, 0, 0, 20 * s, 3, 0, 'rgba(0,0,0,.3)'); c.scale(s, s); w(c, k + o); c.restore(); } };
  if (gross) brett(222, 3, D[10] === 'rad' ? 1.75 : 1.7, i); else { brett(138, 8, 1.02, i); brett(226, 6, 1.36, i + 3); }
  kiste(c, 0, 238, W, 18, 0, mische(D[4], '#000000', .2)); // Sockel in Ladenfarbe
  c.save(); c.globalAlpha = .13; c.fillStyle = '#dff3ff'; for (const [x, b] of [[60, 70], [150, 22], [360, 54]]) { c.beginPath(); c.moveTo(x + 90, 0); c.lineTo(x + 90 + b, 0); c.lineTo(x + b - 40, H); c.lineTo(x - 40, H); c.fill(); } c.restore();
}
function tuerSchild(c, W, H) { kiste(c, 0, 0, W, H, 0, '#ffffff'); c.strokeStyle = '#2f7d4a'; c.lineWidth = 6; c.strokeRect(5, 5, W - 10, H - 10); txt(c, 'GEÖFFNET', W / 2, 32, 30, '#2f7d4a'); txt(c, 'Mo bis Fr 9–18 Uhr', W / 2, 60, 18, '#333'); txt(c, 'Sa 9–14 Uhr', W / 2, 82, 18, '#333'); }
const LOGOUV = [];
function ladenAtlas(c) { // freie Bereiche des Atlas: links unter den Schildern, links unten, rechts unten
  const yR = Math.ceil(Object.keys(panels).length / 4) * 256, yL = 2048 + Math.ceil((Object.keys(signDraw).length - 16) / 8) * 256;
  const zonen = { a: [0, 512, 2048], b: [2048, yR, ATLH], c: [0, yL, ATLH] }, lage = {};
  const feld = (key, zs, w, h, male) => { for (const z of zs) { const Z = zonen[z], n = 2048 / w | 0, L = lage[z] ||= { y: Z[1], i: 0, h: 0, n: 0 }; let { y, i } = L; if (L.h !== h || L.n !== n || i >= n) { y += i || L.i ? L.h : 0; i = 0; } if (y + h > Z[2]) continue; Object.assign(L, { y, i: i + 1, h, n }); const x = Z[0] + i * w, f = () => { c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); const r = male(c, w, h); c.restore(); return r; }; const r = f(); atlasUV[key] = [(x + 2) / ATLAS, 1 - (y + h - 2) / ATLH, (x + w - 2) / ATLAS, 1 - (y + 2) / ATLH]; return { f, r, x, y }; } throw new Error('Atlas voll: ' + key); };
  for (const t of targets) { const D = ZIELE[t.id], q = feld('t_' + t.id, 'acb', 1024, 176, (c, w, h) => tafel(c, w, h, 940, D)); if (D.some(s => typeof s === 'function')) Ort.redraw.push(q.f); }
  SHOPS.forEach((D, i) => { const q = feld('shop' + i, 'b', 1024, 128, (c, w, h) => tafel(c, w, h, 640, D)), [x, y, r] = q.r; LOGOUV[i] = [(q.x + x - r) / ATLAS, 1 - (q.y + y + r) / ATLH, (q.x + x + r) / ATLAS, 1 - (q.y + y - r) / ATLH]; });
  SHOPS.forEach((D, i) => feld('fenster' + i, 'cb', 512, 256, (c, w, h) => fenster(c, w, h, i))); feld('offen', 'ab', 256, 96, tuerSchild);
}
// Ladenfront an ein Haus setzen. Ursprung ist die Hausmitte, d die Tiefe, gh die Höhe des Erdgeschosses, dx die Lage der Tür
function ladenfront(C, i, w, d, gh, dx) {
  const s = C.s, D = SHOPS[i], bg = D[4], rahmen = mische(bg, '#1b2430', .25), hell = new THREE.Color(bg).getHSL({}).l > .6, holz = hell ? D[7] : rahmen, z = d / 2, sg = dx < 0 ? 1 : -1, sw = w - 4.3, wx = dx + sg * (sw / 2 + 1);
  s.box(mische(holz, '#ffffff', .16), 0, .3, z, w - 1, 2.55, .16); s.box(holz, 0, 0, z + .04, w - .8, .55, .2); for (const k of [-1, 1]) s.box(holz, k * (w / 2 - .5), 0, z + .07, .3, gh - 1.2, .24);
  const n = Math.max(1, Math.round(sw / 3.2)), pw = sw / n, F = atlasUV['fenster' + i]; s.box(holz, wx, .5, z + .06, sw + .24, 2.14, .14);
  for (let k = 0; k < n; k++) { const b = pw - .14, a = Math.min(1, b / 2 / 2), m = (F[0] + F[2]) / 2, h = (F[2] - F[0]) / 2 * a, uv = k % 2 ? [m + h, F[1], m - h, F[3]] : [m - h, F[1], m + h, F[3]]; C.t.add(G.plane, '#fff', wx - sw / 2 + (k + .5) * pw, 1.6, z + .14, b, 1.94, 1, 0, 0, 0, { uv }); }
  s.box(holz, dx, .05, z + .06, 1.3, 2.55, .16); C.l.box('#9fd0e6', dx, .75, z + .1, .86, 1.65, .12); C.t.add(G.plane, '#fff', dx, 1.72, z + .17, .62, .62 * 96 / 256, 1, 0, 0, 0, { uv: atlasUV.offen }); s.box('#d9b45a', dx + sg * .52, 1.05, z + .17, .06, .4, .07); s.box('#b8ab98', dx, 0, z + .4, 1.5, .1, .6);
  // Tafel über die ganze Breite, passend beschnitten statt verzerrt
  const fw = w - .8, fh = 1.42, pwT = Math.min(fw - .1, (fh - .1) * 1024 / 128), U = atlasUV['shop' + i], um = (U[0] + U[2]) / 2, uh = (U[2] - U[0]) / 2 * pwT / ((fh - .1) * 1024 / 128);
  const rest = (fw - .1 - pwT) / 2; if (rest > .01) for (const k of [-1, 1]) C.t.add(G.plane, '#fff', k * (pwT + rest) / 2, gh - .51, z + .175, rest, fh - .1, 1, 0, 0, 0, { uv: [U[0], U[1], U[0] + (U[2] - U[0]) * .04, U[3]] });
  s.box(bg, 0, gh - 1.22, z + .06, fw, fh, .2); C.t.add(G.plane, '#fff', 0, gh - .51, z + .175, pwT, fh - .1, 1, 0, 0, 0, { uv: [um - uh, U[1], um + uh, U[3]] }); s.box(holz, 0, gh + .18, z + .14, fw + .16, .1, .4); s.box(holz, 0, gh - 1.28, z + .1, fw + .06, .08, .3);
  if (D[8] === 'holz' || D[8] === 'rahmen' || D[8] === 'putz') for (const k of [-1, 0, 1]) { const x = k * fw * .32; s.add(G.box, '#2b2f36', x, gh + .42, z + .42, .05, .05, .62); s.add(G.cone, '#2b2f36', x, gh + .33, z + .74, .17, .24, .17); C.l.add(G.sph, '#ffe9b0', x, gh + .22, z + .74, .08, .07, .08); }
  // Ausleger mit rundem Zeichen, von beiden Seiten lesbar
  const ax = -sg * (w / 2 - .45), ay = gh + .95, az = z + .92; s.box('#2b2f36', ax, ay + .5, z + .7, .06, .06, 1.3); s.box('#2b2f36', ax, ay + .1, z + .06, .12, .7, .08); s.add(G.box, '#2b2f36', ax, ay + .3, z + .3, .04, .04, .62, .75); s.add(G.cyl, D[7] === '#ffffff' ? holz : mische(D[7], '#1b2430', .35), ax, ay, az, .5, .1, .5, 0, 0, Math.PI / 2);
  for (const k of [-1, 1]) C.t.add(G.disc, '#fff', ax + k * .058, ay, az, .47, .47, 1, 0, k * Math.PI / 2, 0, { uv: LOGOUV[i] });
  const M = shopMark(i); if (M) { const mw = w - 1, st = M[0] === M[1] ? 1 : Math.round(mw / .7), y = gh - 1.5; for (let k = 0; k < st; k++) { const f = M[k % 2], x = -mw / 2 + (k + .5) * mw / st; s.add(G.box, f, x, y, z + .75, mw / st, .05, 1.4, .3); s.box(M[0] === M[1] ? mische(f, '#ffffff', .12) : f, x, y - .43, z + 1.42, mw / st, .25, .04); } for (const k of [-1, 1]) s.add(G.box, '#c9ced4', k * (mw / 2 - .1), y - .22, z + .72, .05, .05, 1.35, .12); }
}
