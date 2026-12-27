# Rechts vor Links

3D-Verkehrsspiel für den Browser (Three.js). `index.html` doppelklicken und losspielen, ohne Internet und ohne Installation.

Erst das Auto auf der Hebebühne umbauen, dann zu einem zufälligen Ziel fahren: durch die Stadt, über Landstraßen und über die Autobahn. Wer eine Verkehrsregel missachtet, bekommt Besuch von der Polizei und eine Zeitstrafe. Vor der Fahrt wählbar: Schwierigkeit, Tageszeit und Strecke.

![Werkstatt: ein blaues Auto mit Kulleraugen auf der Hebebühne](bilder/werkstatt.jpg)

![Auf der Straße: Die Schranke ist zu und eine S-Bahn fährt vorbei](bilder/bahnuebergang.jpg)

Am Fluss liegt eine Bahnstrecke. Wer auf die andere Seite will, muss über einen Bahnübergang. Ist die Schranke zu, kommt eine S-Bahn oder ein langer Güterzug.

## Steuerung

| | Tastatur | Controller |
|---|---|---|
| Gas, Bremse | W, S oder Pfeile | RT, LT |
| Lenken | A, D oder Pfeile | linker Stick oder Steuerkreuz |
| Blinker | Q, E | LB, RB |
| Handbremse | Leertaste | A |
| Hupe, Kamera | H, C | X, Y |
| Umsehen | Maus ziehen | rechter Stick |
| Zurück auf die Straße | R | Zurück |
| Pause | Esc | Start |

In den Menüs wählt man mit Stick oder Steuerkreuz, A bestätigt, B geht zurück. In der Werkstatt bewegen RT und LT die Hebebühne, LB und RB wechseln die Seite, Y würfelt ein Auto.

**Steam Controller:** Der Browser erkennt ihn meist nur über Steam. In Steam unter „Spiele“ die Datei `Start mit Steam.bat` als Steam-fremdes Spiel hinzufügen, als Controller-Layout „Gamepad“ wählen und das Spiel von dort starten.

## Aufbau

- `src/` Quelltext, `vendor/` Three.js 0.170 (MIT), `python build.py` baut daraus `index.html`
- `src/01_core.js` Straßennetz (Stadt, Land, Autobahn, Auffahrten), Höhen, Ziele, Navigation
- `src/02_signs.js` Verkehrsschilder und Wegweiser
- `src/03_world.js` Stadt, `03b_land.js` Hügel, Felder, Landstraßen, Autobahn, Dorf
- `src/04_cars.js` Autos, Lkw, Traktoren, Radfahrer, Fußgänger
- `src/05_traffic.js` Verkehr, Fahrphysik, Regeln (`RULES`: Texte und Strafsekunden)
- `src/05b_rail.js` Bahnstrecke, Züge und Bahnübergänge
- `src/07_garage.js` Werkstatt, `08_police.js` Polizei-Szene, `08b_pad.js` Controller, `09_game.js` Ablauf und Anzeigen

## Testen

`tools/autopilot.js` in der Browserkonsole laden (Spiel vorher starten):

- `bg([['stadt', 5, 'pro'], ['land', 5, 'pro'], ['bahn', 5, 'easy']])` fährt im Hintergrund, Ergebnis in `__out`. `bad` muss leer sein
- `regeln()` löst die Regeln für Autobahn, Land und Spielstraße einzeln aus
- `rowdy(4, 'pro')` missachtet Regeln und muss erwischt werden
- `uebergang()` prüft die Regeln am Bahnübergang, `zugtest(200)` ob Autos vor einen Zug geraten
- `jam(60)` sucht Staus

`tools/netzcheck.html` prüft das Straßennetz.
