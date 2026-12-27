# Rechts vor Links

3D-Verkehrsspiel für den Browser (Three.js). `index.html` doppelklicken und losspielen, ohne Internet und ohne Installation.

Erst das Auto auf der Hebebühne umbauen, dann zu einem zufälligen Ziel fahren: durch die Stadt, über Landstraßen und über die Autobahn. Wer eine Verkehrsregel missachtet, bekommt Besuch von der Polizei und eine Zeitstrafe. Vor der Fahrt wählbar: Schwierigkeit, Tageszeit und Strecke.

## Aufbau

- `src/` Quelltext, `vendor/` Three.js 0.170 (MIT), `python build.py` baut daraus `index.html`
- `src/01_core.js` Straßennetz (Stadt, Land, Autobahn, Auffahrten), Höhen, Ziele, Navigation
- `src/02_signs.js` Verkehrsschilder und Wegweiser
- `src/03_world.js` Stadt, `03b_land.js` Hügel, Felder, Landstraßen, Autobahn, Dorf
- `src/04_cars.js` Autos, Lkw, Traktoren, Radfahrer, Fußgänger
- `src/05_traffic.js` Verkehr, Fahrphysik, Regeln (`RULES`: Texte und Strafsekunden)
- `src/07_garage.js` Werkstatt, `08_police.js` Polizei-Szene, `09_game.js` Ablauf und Anzeigen

## Testen

`tools/autopilot.js` in der Browserkonsole laden (Spiel vorher starten):

- `bg([['stadt', 5, 'pro'], ['land', 5, 'pro'], ['bahn', 5, 'easy']])` fährt im Hintergrund, Ergebnis in `__out`. `bad` muss leer sein
- `regeln()` löst die Regeln für Autobahn, Land und Spielstraße einzeln aus
- `rowdy(4, 'pro')` missachtet Regeln und muss erwischt werden
- `jam(60)` sucht Staus

`tools/netzcheck.html` prüft das Straßennetz.
