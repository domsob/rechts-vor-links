# Rechts vor Links

3D-Verkehrsspiel für den Browser (Three.js). `index.html` doppelklicken und losspielen, ohne Internet und ohne Installation.

- `src/` Quelltext, `vendor/` Three.js 0.170 (MIT), `python build.py` baut daraus `index.html`
- `src/01_core.js` Straßennetz, Einbahnstraßen, Zebrastreifen, Ziele, Navigation
- `src/02_signs.js` Verkehrsschilder, `03_world.js` Stadt, `04_cars.js` Autos und Fußgänger
- `src/05_traffic.js` Verkehr, Fahrphysik, Regeln (`RULES`: Texte und Strafsekunden)
- `src/07_garage.js` Werkstatt, `08_police.js` Polizei-Szene, `09_game.js` Ablauf und Anzeigen
- `tools/autopilot.js` Testfahrer für die Browserkonsole: `runRides(8, 'pro')` muss ohne Verstöße ankommen, `rowdy(6, 'pro')` muss erwischt werden
