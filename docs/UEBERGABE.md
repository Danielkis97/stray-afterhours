# Übergabe, 23. Dezember 2026, 20 Uhr

Für die nächste Claude-Sitzung. Erst das hier lesen, dann `CLAUDE.md` (Regeln), dann `docs/QUALITY_PLAN.md` (Plan).

## Ziel

Night Shift auf Steam-Niveau bringen: bestehendes Spiel Schritt für Schritt besser machen, ohne etwas Funktionierendes zu
beschädigen. Lebendige offene Welt (acht Regionen), Anime-Figuren überall, scharfe Pixel-Effekte, Tiefe im Kampf, kein Ruckeln.
Der Besitzer will, dass selbstständig und ohne Pause weitergearbeitet wird.

## Wo der Code liegt

- `claude/playtest-fixes`: letzter geprüfter Stand.
- `wip/handover-2026-12-23`: alles von heute, kompiliert, **Testlauf dazu war beim Schreiben noch nicht fertig**.
- Auf dem Rechner des Besitzers liegt derselbe Stand (oder ein neuerer) unverbucht im Projektordner. Vor dem Weiterarbeiten
  `git status` ansehen: nichts verwerfen, nichts überschreiben. **Nie zwei Sitzungen gleichzeitig im selben Ordner.**
- Privates (Test-Link, Deploy-Schritte): nur lokal in `work/PRIVAT.md`. Werkzeuge: `work/tools/` (beide nicht auf GitHub).

## Heute fertig gebaut

- Bestandsaufnahme (`docs/audit/*.md`, 55 Befunde) und Plan (`docs/QUALITY_PLAN.md`).
- Figuren: große Porträts (`gfx/walker_bust.ts`, `bust(id)`), sieben Ladenbesitzer mit eigenem Aussehen, Körpergrößen, Wind im Haar,
  Lauf ohne Rutschen.
- Sumpf: Die Stelzenhütte stand quer über dem Steg. Versetzt, dazu der Test "no house stands across a way".
- Bosse neu modelliert (Blender, Gesicht zum Spieler): Sergeant Silverback, Landlord, Scrapjaw (Taxi als Kopf), Mother Moth.

## Gerade in Arbeit

| Was | Stand | Nächster Schritt |
|---|---|---|
| Karte | Berührt man eine Region, ist sie sofort ganz aufgedeckt. Der Besitzer will: **nur das Sechseck, in dem man steht** | `gfx/worldmap.ts` (`Clouds`, `known`), alter Spielstand muss weiter laden |
| Dampf der heißen Quellen | Steigt schön auf, wandert aber manchmal schnell nach links und rechts "wie ein Karussell". Das ist falsch | Dampf in der offenen Welt suchen (`game/life.ts`, `gfx/weather.ts`): nur steigen und leicht mit dem Wind ziehen |
| Silverback | Modell fertig, etwa 75 von 156 Bildern gerendert, Effekte (`fx`) im Spielcode fertig | `sh art/figures/cpu.sh silverback --queue`, dann `py art/figures/pack_boss.py silverback`, im Kampf ansehen |
| Landlord, Scrapjaw | Modell und Effekte fertig, Bilder fehlen | genauso |
| Mother Moth | Modell fertig (zwei Posen gesehen, sehr gut) | `fx` in `boss_mothmother.ts` an die neuen Flügel anpassen (beide Seiten, Regel `reach`), rendern |
| Madame Nine, Dogcatcher | alt gezeichnet | gleiche Machart: Kopf in eigenen Achsen, zum Spieler gedreht, große Augen als Pixel |
| Fehler und Sicherheit | I1, I2, I3, I5, I6, I9 bis I14 | `main.ts`, `core/store.ts`, `core/faults.ts`, `tests/safety.spec.ts`, `tests/input.spec.ts` prüfen |
| Stadt einer Nacht | R1 bis R4, R7 bis R11, R13 | `gfx/citydress.ts`, `gfx/cityart.ts`, `render.ts`, Bilder je Viertel ansehen |
| Menüs als Orte | I3, I4, I7, I8, I13 | `ui/*.ts`, `ui/stations.css`, Porträts über `bust(id)` |
| Ruckler | R5, R6 | `gfx/warm.ts` |

## Danach, in dieser Reihenfolge

1. Coolere, passendere **Namen für die Figuren** (Bewohner in `data/folk.ts`, Ladenbesitzer, Kämpfer). Kennungen (`id`) nicht ändern, sonst gehen Spielstände kaputt. Wunsch vom 23.12.
2. Runde 2 des Plans: Gegner holen aus, wenn sie zuschlagen (W1), Laufen ohne Rutschen (W3), Ultimate bis zur Landung (W4), Tode nach Art (W6), Kampfgefühl (G3, G13).
3. Runde 3: Regelnummer (G12), dann bessere Ausrüstung bleibt (G2), Element-Reaktionen (G4), verlorene Tasche (G5), spätes Spiel (G10).
4. Runde 4: Tierseite im Pass (W5), Titel über Hinweisen (W7), freie Wände (W8), Karte sofort (W9), lebendige Ladenbesitzer (W11).
5. Kleinigkeiten: Hexenhütte neu rendern, abgeschnittene Pflanzen, hohe Ohren und Hörner oben am Porträt.

## Bosse in Blender, die Lehren

- Alle Posen kommen aus dem Spiel (`art/figures/poses.cjs` schreibt `poses.json`). Ein Modul je Boss mit `build(pose)` und `norm()`.
- Vorbild: `landlord.py`, `scrapjaw.py`. Kopf vergrößert (`fig.grown`), 60 bis 66 Grad zum Betrachter, Augen als Pixelstempel (`fig.mark`), am Ende `fig.tidy()`.
- `fig.GRIME` niedrig (.15 bis .2), sonst fleckiges Fell. Knie nach außen. In `pack.py` `sharp=.3`, `colors=56`.
- Gleiche Posen werden einmal gerendert (Links). Einzelbild: `sh art/figures/cpu.sh landlord:0idle0`.

## Entscheidungen des Besitzers

- Der private Test bleibt nur unter dem geheimen Link mit Passwort und soll aktuell gehalten werden (Freigabe vom 23.12.). Nichts auf der normalen Seite verlinkt darauf.
- Grafikkarte höchstens 80 %. Keine Higgsfield-Bilder mehr (Guthaben).
- Bosse dürfen neu gezeichnet werden, auch Silverback.

## Noch offen beim Besitzer

1. Dürfen Hintergrund-Maler auf der geheimen Seite laufen? Das ändert eine Sicherheitseinstellung (CSP) und braucht ein klares Ja.
2. Soll der neue Stand auch auf `main`? Besucher des Repos sehen dort noch einen sehr alten Stand.
3. Hosting für echte Mitspieler in der Stadt.
