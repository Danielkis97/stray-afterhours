# Übergabe, 23. Dezember 2026, 22 Uhr

Für die nächste Claude-Sitzung. Erst das hier lesen, dann `CLAUDE.md` (Regeln), dann `docs/QUALITY_PLAN.md` (Plan).

## Ziel

**Thirteen Tolls** (früher Night Shift) auf Steam-Niveau bringen, ohne etwas Funktionierendes zu beschädigen. Der Besitzer will,
dass selbstständig und ohne Pause weitergearbeitet wird und dass er oft Bilder sieht.

## Wo der Code liegt

- `claude/playtest-fixes`: letzter geprüfter Stand.
- Auf dem Rechner des Besitzers liegt derselbe Stand (oder ein neuerer) unverbucht im Projektordner. Vor dem Weiterarbeiten
  `git status` ansehen: nichts verwerfen, nichts überschreiben. **Nie zwei Sitzungen gleichzeitig im selben Ordner.**
- Privates (Test-Link, Deploy-Schritte): nur lokal in `work/PRIVAT.md`. Werkzeuge: `work/tools/` (beide nicht auf GitHub).

## Fertig seit dem 23.12.

- Eigener Name und eigene Geschichte (`docs/LORE.md`, `data/lore.ts`, `ui/wordmark.ts`): Stadt **Lowbell**, die Spieler sind **Wakers**,
  die Bosse **Tollkeepers**, linkes Tor **The Depths**, rechtes Tor **The Tower**. Kein Wallet-Knopf. Kennungen in Spielständen sind unverändert.
- Karte in Sechsecken, nur das betretene wird frei; ruhiger Dampf über den heißen Quellen.
- **Gesichter** (wichtigster Wunsch): Spielfigur (`walker_face.ts`, `walker_head.ts`) und die zwölf Kämpfer (`anime.ts` `skull`, `face`; `HEAD` in
  `hero.ts`) haben größere Köpfe, ruhige Haut (`calm`), klare Augen, Haare als eine große Fläche (`mass`). Regel: wenige Töne, keine
  einzelnen Punkte, Augen als Pixelstempel, Nase und Mund klein.
- Saubere Linien zwischen den Teilen: `gfx/crisp.ts` (Kämpfer, Spielfigur), `art/figures/clarify.py` (Blender-Figuren).

## Gerade in Arbeit

| Was | Stand | Nächster Schritt |
|---|---|---|
| Silverback | alle 156 Bilder gerendert | `py art/figures/pack_boss.py silverback`, im Kampf ansehen, Test, sichern |
| Scrapjaw, Landlord, Mother Moth | Modell fertig, Gesichter gut | rendern mit `FIG_CPU=1 FIG_SS=6 ... --queue --fast`, einpacken, `fx` prüfen |
| Madame Nine | echter Katzenkopf modelliert (Tuch, Münzen, Stein), lebende Effekte `fx` und `finish` im Spielcode | rendern, einpacken, im Kampf ansehen |
| Dogcatcher | alt gezeichnet | gleiche Machart |
| Rechtes Tor, **The Tower** | Entwurf steht (unten) | bauen |
| Kanal, Verbindung der Welten, Quests | offen | nach dem Turm |

### The Tower, der Entwurf

Runde Uhrenräume, der Boden ist ein Zifferblatt. **Dreizehn Sekunden je Schlag, dreizehn Schläge.** Ein großer Zeiger läuft über den Boden
und ist die Uhr. Beim Glockenschlag spult der Raum zurück: dieselben Gegner, man selbst wieder am Eingang, Wunden und Beute bleiben, und das
eigene frühere Ich läuft den aufgezeichneten Weg noch einmal neben einem und setzt die eigene Fähigkeit ein. Räume: Gewichte und Platten,
Aufziehräder, ein Wächter in einem einzigen Schlag, eine Glockenstafel, ein Schwarm. Zwischen den Stockwerken Verbesserungen ("movements").
Alle vier Stockwerke ein Absatz mit Aufzug. Boss 12 ist der Uhrmacher, Boss 13 das eigene erste Ich.

## Wünsche des Besitzers, die gelten

1. **Pixel-Bild insgesamt** auf das höchste Niveau (`docs/QUALITY_PLAN.md`).
2. **Kanal (linkes Tor)**: mehr aufgebaut wie Binding of Isaac (Räume, Türen, Karte aus Kammern), aber im eigenen Stil und nichts kopiert.
3. **Rechtes Tor**: ein eigenes neues Spiel, darf komplex sein.
4. **Alle drei Welten verbinden**: Gegenstände oder Freischaltungen aus einer Welt zählen in den anderen.
5. **Offene Welt**: mehr Nebenmissionen und Quests, die Sinn ergeben.

Maßstab: Steam-würdig. Entscheidungen zur Gestaltung trifft Claude.

## Danach, in dieser Reihenfolge

1. Coolere, passendere **Namen für die Figuren** (Bewohner in `data/folk.ts`, Ladenbesitzer, Kämpfer). Kennungen (`id`) nicht ändern, sonst gehen Spielstände kaputt. Wunsch vom 23.12.
2. Runde 2 des Plans: Gegner holen aus, wenn sie zuschlagen (W1), Laufen ohne Rutschen (W3), Ultimate bis zur Landung (W4), Tode nach Art (W6), Kampfgefühl (G3, G13).
3. Runde 3: Regelnummer (G12), dann bessere Ausrüstung bleibt (G2), Element-Reaktionen (G4), verlorene Tasche (G5), spätes Spiel (G10).
4. Runde 4: Tierseite im Pass (W5), Titel über Hinweisen (W7), freie Wände (W8), Karte sofort (W9), lebendige Ladenbesitzer (W11).
5. Kleinigkeiten: Hexenhütte neu rendern, abgeschnittene Pflanzen, hohe Ohren und Hörner oben am Porträt.

## Bosse in Blender, die Lehren

- Blender liegt auf **H** (`H:\Programme\Blender 5.2\blender.exe`), alte Rohbilder in `H:\Blender-Daten`. Laufwerk C ist knapp: dort nichts Großes ablegen.
- Immer über `cpu.sh` rendern (`FIG_SS=6`). Ohne diese Angabe wird jedes Rohbild fast dreimal so groß und langsam.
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
