# Regeln 4: was neu ist, und alle neuen Zahlen

Aus der ersten langen Rückmeldung (27. Dezember 2026). Alte Zahlen sind unverändert; hier steht nur, was dazugekommen ist.
Nächte und Speicherstände von früher laufen weiter nach den Regeln, unter denen sie begonnen haben (`run.rules`).

## Jede Nacht eine andere Stadt (`world/plan.ts`, `game/deeds.ts`)
- Acht Grundrisse, gedreht, gespiegelt und aus dem Startwert der Nacht neu gefüllt. Der erste Platz ist immer frei.
- Die Arbeit der Nacht wechselt: 2-3 Verstecke, 4-5 Schreine, 1-3 Radios, 0-3 Mörser, dazu 3-4 von sechs neuen Aufgaben. Jede bringt 3000 Punkte und eine Gabe für den Rest der Nacht.
- Gaben (`BOON` in `game/deeds.ts`): jeder 13. Sieg läutet eine Glocke um einen herum (30 Schaden); der Dash schlägt auf den Boden (13);
  neben einer brennenden Laterne kommen Fähigkeiten ein Viertel schneller wieder; wer eine Sekunde stillsteht, bremst alle um sich herum (40 %);
  wer drei Sekunden durchläuft, ist 14 % schneller; ein zweiter Dash alle 13 s; zerschlagene Kisten (24) und eingesammelte Münzen (12) fliegen auf Gegner.

## Bosse (`game/keeperplan.ts`, `game/airs.ts`, `game/mechanics.ts`)
- Neun in gemischter Reihenfolge, der Landlord zuletzt. Jeder kommt auf Welle 5, 10, 15 ... oder eine Welle davor oder danach. Wie stark er ist, hängt am Platz, nicht am Gesicht.
- Fünf Grenzen: Feuer, Nebel, Stromausfall, Hochwasser, Absperrband. Während des Kampfes kommt fast niemand sonst.
- In 60 von 100 Nächten ist einer der Plätze 6 bis 8 ein Paar.
- Jeder hat ein eigenes kleines Spiel: das erste Mal nach 7 s, dann alle 17 s (in der zweiten Phase alle 14,5 s). Wer es löst, betäubt ihn zwei bis zweieinhalb Sekunden.

| Boss | Spiel | Wer es falsch macht |
|---|---|---|
| Rat King | vor ihm beim Käse sein (gibt 5 % Leben) | er heilt sich um 3 % |
| Dogcatcher | ziehen, bis die Leine reißt | 14 % Leben |
| Fatcat | den Schatten des Tresors auf ihn locken | 20 % Leben |
| Gnasher | auf dem Deckel stehen, der klappert | 18 % Leben |
| Pigeon Queen | stillstehen, solange das Auge offen ist | 12 % Leben |
| Silverback | von hinten: 135 % Schaden, von vorn nur 15 % | - |
| Madame Nine | die Karte mit dem Stern verfolgen | 14 % Leben |
| Scrapjaw | ihn vom Band in die Presse fahren lassen | 18 % Leben |
| Mothmother | die Laterne anmachen (4,5 s lang 130 % Schaden) | - |
| Landlord | den Schlüssel im gesperrten Viertel holen | 5 % Leben je Sekunde darin |

## Fähigkeiten auf E (`data/abilities.ts`)
- Ab Level 3, stärker auf 12 und 24. Pause zwischen 11 und 16 Sekunden, je Kämpfer. Keine Grenze bei Level 60 mehr; danach gibt es die Small Hours.
- Der Rivale, der einen besiegt hat, kommt höchstens zwei Nächte lang zuerst wieder.

## Neue Gegner (`game/newfoes.ts`)
- Counted Sheep ab Welle 3 (16 Leben, 6 Schaden), Runaway Cart ab Welle 8 (80 Leben, 15 Schaden, rollt mit 16 % des Lebens), Toll Collector ab Welle 10 (75 Leben, Schranke für 7 s, höchstens vier).

## Regeln 5: vom Besitzer am 28. Dezember entschieden (`game/crowd.ts`)
- Späte Wellen, "weniger, aber stärker": bis Welle 9 bleibt alles, von Welle 10 bis 14 werden es schrittweise weniger, ab Welle 14 kommen zwei Drittel der einfachen Gegner. Jeder hält dann 1,5-mal so viel aus und lässt anderthalbmal so viel da (Erfahrung, Punkte, Chance auf Heilung und Münzen). Elite-Gegner, Bosse, Wachen und Aufgaben sind so viele und so stark wie vorher.
- Gemessen mit einem Test-Spieler, der nicht stirbt (Cat, Bunny, Bull, Frog, je zwei Nächte bis Welle 33, ab Welle 12): Schaden je Minute 11,9 statt 11,4 Leben, im Schnitt 169 statt 225 Gegner, am vollsten 291 statt 460. Mit 1,25-mal Leben wäre es leichter geworden (9,7). Acht Nächte je Fall streuen stark; es ist ein Anhalt, kein Beweis.
- Wer Siege zählt (Aufträge, Trophäen), braucht in späten Wellen bis zu einem Drittel länger.
- Graviton (der Alien) macht 10 % weniger Schaden; seine Tricks sind unverändert.
- Aus der Prüfung der zusammengefügten Version: Wer an einer Laterne oder einem Baum eine Fähigkeit benutzt, läuft um sie herum, statt festzustehen. In der Nacht "Three Lives" heilt auch der Käse nicht. Bei Hochwasser liegen Karte und Deckel immer im Trockenen, und das Auge geht nicht auf, während das Wasser steigt. Der Lieferwagen wartet, solange ein Boss den Ring hält.
- Karten, Gaben und Fähigkeiten, die Gefallene zählen (jeder 13., jeder 50., sechs für die Vampirin), zählen einen starken Gegner so viel wie die anderthalb, für die er steht. Keine Zahl fällt mehr zwischen zwei Schläge.
- Niemand zittert mehr in einer Mauerecke: Wer schräg gegen Stufen läuft, wird nie gegen seine eigene Richtung geschoben. Das Gewicht der Uhr fällt nach einem Flug dort herunter, wo man zuletzt stand, nie auf ein Dach.
- Nächte und Speicherstände von früher laufen nach ihren alten Regeln weiter.

## Regeln 6: vom Besitzer am 29. Dezember gewünscht (`world/low.ts`, `world/collision.ts`)
- Niemand bleibt mehr hängen: Über Bank, Kiste, Tonne, Mülleimer, Container-Tonne, Blumenkübel und Auto springt die Figur und kann oben stehen. An Laterne, Baum, Hydrant, Hütchen, Poller, Busch, Automat, Telefonzelle und Stand läuft sie einfach vorbei. Häuser, Wasser, große Container, Waggons und Wahrzeichen halten sie weiter auf.
- Oben ist niemand sicher: Gegner kommen nach, Schüsse gehen hin und her, und alle kommen wieder herunter. Sonst laufen die Gegner um alles herum wie vorher.
- Der Sprung ist nur ein Bild (`Hop` in `world/low.ts`, gezeichnet in `game/render.ts`): Die Nacht selbst kennt keine Höhe, die Figur wird nicht langsamer und nicht unverwundbar.
- Bosse in der Tiefe: kein Feuerring mehr. Die Tore fallen zu, die Wände der Halle sind die Grenze, niemand nimmt am Rand Schaden, der Boss kann die ganze Halle nutzen (`arena.hall` in `game/run.ts`). Stadt und Turm behalten ihren Ring.
- Die offene Welt und das Skateboard haben ihre eigene Kollision und sind unverändert.
- Test: `tests/low.spec.ts`. 16 Nächte unter den Regeln 0 bis 5 (Stadt, Tiefe, Turm) wurden mit altem und neuem Code gespielt: gleich bis auf die letzte Zahl.
