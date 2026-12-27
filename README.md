# Rechts vor Links

3D-Verkehrsspiel für Kinder, direkt im Browser.

**[▶ Jetzt online spielen](https://domsob.github.io/rechts-vor-links/)**

Ohne Internet geht es auch: Repo herunterladen und `index.html` doppelklicken.

Erst das Auto auf der Hebebühne umbauen, dann zu einem zufälligen Ziel fahren: durch die Stadt, über Landstraßen und über die Autobahn. Draußen liegen zum Beispiel Burg, Flugplatz, Freizeitpark, Sternwarte und Reiterhof. Es gibt drei Sterne: angekommen, ohne Verstoß und sparsam gefahren. Für den dritten zählt nur die Fahrweise, das Blatt neben der Uhr zeigt den Stand. Wer eine Verkehrsregel missachtet, bekommt Besuch von der Polizei und eine Zeitstrafe. Vor der Fahrt wählbar: Schwierigkeit, Tageszeit und Strecke.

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

## Hinweise

**Controller:** Controller, die Windows als Xbox-Controller erkennt, funktionieren direkt, auch online. Den Steam Controller erkennt der Browser meist nur über Steam. Dafür das Repo herunterladen, in Steam die Datei `Start mit Steam.bat` als Steam-fremdes Spiel hinzufügen, als Controller-Layout „Gamepad“ wählen und das Spiel von dort starten.

**Speicherung:** Sterne, Bestzeiten, Einstellungen und das eigene Auto speichert nur der Browser auf dem eigenen Gerät. Es gibt kein Konto, und das Spiel überträgt keine Spielstände. Online-Version, heruntergeladene Version und der Start über Steam haben deshalb getrennte Spielstände. Wer die Browserdaten löscht, fängt neu an.

## Lizenz

[MIT](LICENSE). Das Spiel enthält [Three.js](https://threejs.org), ebenfalls MIT ([Lizenztext](vendor/THREE_LICENSE.txt)).
