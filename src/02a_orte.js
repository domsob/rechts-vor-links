// ---------------------------------------------------------------- Echte Regionen: Stadt, Kreis, Dörfer, Burg und Badesee liegen immer beieinander
// Region, Stadt, Kreis, Dörfer (eins wird ausgelost), Burg, See (jeweils mit "zur" oder "zum")
const REGIONEN = [
  ['Holsteinische Schweiz', 'Eutin', 'Kreis Ostholstein', 'Malente,Ahrensbök,Süsel,Bosau,Scharbeutz', 'zum Schloss Eutin', 'zum Kellersee'],
  ['Mecklenburgische Seenplatte', 'Waren', 'Landkreis Mecklenburgische Seenplatte', 'Klink,Röbel,Rechlin,Malchow,Penzlin', 'zum Schloss Klink', 'zur Müritz'],
  ['Märkische Schweiz', 'Strausberg', 'Landkreis Märkisch-Oderland', 'Buckow,Waldsieversdorf,Müncheberg,Rüdersdorf,Altlandsberg', 'zum Schloss Neuhardenberg', 'zum Straussee'],
  ['Lüneburger Heide', 'Soltau', 'Heidekreis', 'Schneverdingen,Bispingen,Munster,Wietzendorf,Walsrode', 'zum Schloss Ahlden', 'zum Flüggenhofsee'],
  ['Weserbergland', 'Hameln', 'Landkreis Hameln-Pyrmont', 'Emmerthal,Aerzen,Coppenbrügge,Salzhemmendorf,Bad Münder', 'zum Schloss Hämelschenburg', 'zum Humboldtsee'],
  ['Teutoburger Wald', 'Detmold', 'Kreis Lippe', 'Blomberg,Extertal,Barntrup,Schlangen,Augustdorf', 'zur Burg Sternberg', 'zum Schiedersee'],
  ['Oberharz', 'Goslar', 'Landkreis Goslar', 'Liebenburg,Langelsheim,Seesen,Braunlage,Bad Harzburg', 'zum Schloss Liebenburg', 'zur Okertalsperre'],
  ['Ostharz', 'Wernigerode', 'Landkreis Harz', 'Ilsenburg,Blankenburg,Thale,Osterwieck,Ballenstedt', 'zum Schloss Wernigerode', 'zum Bergsee Güntersberge'],
  ['Hochsauerland', 'Meschede', 'Hochsauerlandkreis', 'Eslohe,Bestwig,Schmallenberg,Olsberg,Medebach', 'zum Schloss Laer', 'zum Hennesee'],
  ['Südsauerland', 'Olpe', 'Kreis Olpe', 'Wenden,Drolshagen,Attendorn,Finnentrop,Kirchhundem', 'zur Burg Schnellenberg', 'zum Biggesee'],
  ['Bergisches Land', 'Gummersbach', 'Oberbergischer Kreis', 'Wiehl,Marienheide,Lindlar,Waldbröl,Engelskirchen', 'zum Schloss Homburg', 'zur Aggertalsperre'],
  ['Vulkaneifel', 'Daun', 'Landkreis Vulkaneifel', 'Gerolstein,Hillesheim,Kelberg,Gillenfeld,Jünkerath', 'zur Kasselburg', 'zum Pulvermaar'],
  ['Südeifel', 'Bitburg', 'Eifelkreis Bitburg-Prüm', 'Speicher,Kyllburg,Irrel,Neuerburg,Bollendorf', 'zur Burg Rittersdorf', 'zum Stausee Bitburg'],
  ['Hunsrück', 'Simmern', 'Rhein-Hunsrück-Kreis', 'Kirchberg,Emmelshausen,Rheinböllen,Gemünden,Sohren', 'zur Burg Kastellaun', 'zum Simmersee'],
  ['Rheinhessen', 'Alzey', 'Landkreis Alzey-Worms', 'Wörrstadt,Wöllstein,Flonheim,Westhofen,Gau-Odernheim', 'zum Schloss Alzey', 'zum Eicher See'],
  ['Westpfalz', 'Kusel', 'Landkreis Kusel', 'Altenglan,Lauterecken,Wolfstein,Glan-Münchweiler', 'zur Burg Lichtenberg', 'zum Ohmbachsee'],
  ['Saargau', 'Merzig', 'Landkreis Merzig-Wadern', 'Mettlach,Wadern,Perl,Weiskirchen,Beckingen', 'zur Burg Montclair', 'zum Stausee Losheim'],
  ['Nordsaarland', 'St. Wendel', 'Landkreis St. Wendel', 'Tholey,Oberthal,Marpingen,Namborn,Nonnweiler', 'zur Burg Nohfelden', 'zum Bostalsee'],
  ['Lahntal', 'Limburg', 'Landkreis Limburg-Weilburg', 'Hadamar,Villmar,Weilburg,Selters,Elz', 'zur Burg Runkel', 'zum Seeweiher'],
  ['Vogelsberg', 'Lauterbach', 'Vogelsbergkreis', 'Schotten,Ulrichstein,Herbstein,Schlitz,Grebenhain', 'zum Schloss Eisenbach', 'zum Niddastausee'],
  ['Odenwald', 'Erbach', 'Odenwaldkreis', 'Michelstadt,Höchst,Reichelsheim,Mossautal,Brensbach', 'zur Burg Breuberg', 'zum Marbachstausee'],
  ['Waldecker Land', 'Korbach', 'Landkreis Waldeck-Frankenberg', 'Vöhl,Willingen,Edertal,Lichtenfels,Battenberg', 'zum Schloss Waldeck', 'zum Edersee'],
  ['Thüringer Saaletal', 'Saalfeld', 'Landkreis Saalfeld-Rudolstadt', 'Bad Blankenburg,Königsee,Unterwellenborn,Leutenberg,Schwarzburg', 'zur Heidecksburg', 'zum Hohenwarte-Stausee'],
  ['Sächsische Schweiz', 'Pirna', 'Landkreis Sächsische Schweiz-Osterzgebirge', 'Bad Schandau,Stolpen,Hohnstein,Struppen,Lohmen', 'zur Festung Königstein', 'zur Talsperre Malter'],
  ['Erzgebirge', 'Annaberg-Buchholz', 'Erzgebirgskreis', 'Jöhstadt,Ehrenfriedersdorf,Thum,Crottendorf,Oberwiesenthal', 'zum Schloss Schlettau', 'zum Greifenbachstauweiher'],
  ['Vogtland', 'Plauen', 'Vogtlandkreis', 'Oelsnitz,Weischlitz,Pausa,Treuen,Elsterberg', 'zur Burg Mylau', 'zur Talsperre Pöhl'],
  ['Oberlausitz', 'Bautzen', 'Landkreis Bautzen', 'Wilthen,Neukirch,Cunewalde,Großpostwitz,Königswartha', 'zur Ortenburg', 'zur Talsperre Bautzen'],
  ['Fränkisches Seenland', 'Gunzenhausen', 'Landkreis Weißenburg-Gunzenhausen', 'Pleinfeld,Absberg,Ellingen,Treuchtlingen,Haundorf', 'zur Burg Pappenheim', 'zum Altmühlsee'],
  ['Bayerischer Wald', 'Cham', 'Landkreis Cham', 'Roding,Furth im Wald,Bad Kötzting,Waldmünchen,Rötz', 'zur Burg Falkenstein', 'zum Perlsee'],
  ['Oberpfalz', 'Schwandorf', 'Landkreis Schwandorf', 'Nabburg,Wackersdorf,Bodenwöhr,Nittenau,Schwarzenfeld', 'zur Burg Wernberg', 'zum Steinberger See'],
  ['Ostallgäu', 'Füssen', 'Landkreis Ostallgäu', 'Pfronten,Nesselwang,Halblech,Roßhaupten,Seeg', 'zum Schloss Neuschwanstein', 'zum Forggensee'],
  ['Chiemgau', 'Traunstein', 'Landkreis Traunstein', 'Siegsdorf,Grassau,Bergen,Ruhpolding,Chieming', 'zum Schloss Pertenstein', 'zum Waginger See'],
  ['Ostalb', 'Aalen', 'Ostalbkreis', 'Neresheim,Bopfingen,Westhausen,Abtsgmünd,Heubach', 'zum Schloss Kapfenburg', 'zum Bucher Stausee'],
  ['Hohenlohe', 'Künzelsau', 'Hohenlohekreis', 'Öhringen,Ingelfingen,Dörzbach,Krautheim,Mulfingen', 'zum Schloss Neuenstein', 'zum Neumühlsee'],
  ['Hochschwarzwald', 'Neustadt', 'Landkreis Breisgau-Hochschwarzwald', 'Hinterzarten,Löffingen,Lenzkirch,Kirchzarten,Schluchsee', 'zur Burg Staufen', 'zum Titisee'],
  ['Hegau', 'Singen', 'Landkreis Konstanz', 'Engen,Gottmadingen,Gaienhofen,Hilzingen,Rielasingen', 'zur Festung Hohentwiel', 'zum Steißlinger See'],
];
const Ort = { region: '', stadt: '', kreis: '', dorf: '', dorf2: '', burg: '', see: '', last: -1, atlas: null, redraw: [] };
// Vor jeder Fahrt: andere Region auslosen, Tafeln und Ziele neu beschriften
function neueRegion(i) {
  if (i == null) do i = Math.floor(Math.random() * REGIONEN.length); while (i === Ort.last); Ort.last = i;
  const [region, stadt, kreis, d, burg, see] = REGIONEN[i], D = d.split(','), kurz = s => s.replace(/^zu[rm] /, '');
  const v = Math.floor(Math.random() * D.length), w = (v + 1 + Math.floor(Math.random() * (D.length - 1))) % D.length;
  Object.assign(Ort, { region, stadt, kreis, dorf: D[v], dorf2: D[w], burg: kurz(burg), see: kurz(see) });
  Object.assign(targetById.burg, { name: Ort.burg, zu: burg }); Object.assign(targetById.see, { name: Ort.see, zu: see }); targetById.dorf.zu = `zum Gasthof in ${Ort.dorf}`; targetById.baeck.zu = `zur Bäckerei in ${Ort.dorf2}`;
  if (Ort.atlas) { Ort.redraw.forEach(f => f()); Ort.atlas.needsUpdate = true; }
}
neueRegion();
