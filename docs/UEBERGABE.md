# Übergabe, 30. Dezember 2026

Für die nächste Claude-Sitzung. Erst das hier lesen, dann `CLAUDE.md` (Regeln), dann `docs/QUALITY_PLAN.md` (Plan).

## Ziel

**Thirteen Tolls** (früher Night Shift) auf Steam-Niveau bringen, ohne etwas Funktionierendes zu beschädigen. Der Besitzer will,
dass selbstständig und ohne Pause weitergearbeitet wird und dass er oft Bilder sieht.

## Wo der Code liegt

- `claude/playtest-fixes`: letzter geprüfter und veröffentlichter Stand.
  Seit dem 30.12. sind das Regeln 6 (kein Ring bei Bossen der Kanalisation, niedrige Sachen werden übersprungen). Als Nächstes kommt das neue Licht (`wip/licht`).
- Auf dem Rechner des Besitzers kann ein neuerer Stand liegen (`wip/...`). Vor dem Weiterarbeiten `git status` ansehen:
  nichts verwerfen, nichts überschreiben. **Nie zwei Sitzungen gleichzeitig im selben Ordner.**
- Privates (Test-Link, Deploy-Schritte): nur lokal in `work/PRIVAT.md`. Werkzeuge: `work/tools/` (beide nicht auf GitHub).

## Die Werkstatt neben dem Projektordner (seit dem 26.12.)

Mehrere Arbeiten laufen gleichzeitig, jede in ihrem eigenen Git-Arbeitsordner unter `H:/tt-agents/` (`node_modules` ist dort nur ein Verweis: nie löschen).

- `vier` (Zweig `wip/vier`): hier kommt alles zusammen, was als Nächstes veröffentlicht wird. `pruef`: eingefrorene Kopie davon, nur für die Tests.
- `lk.sh <befehl>`: **eine Tür für alle Browser**. Nur wer durch ist, darf einen öffnen; `lkf.sh` stellt sich vorne an. So bleibt der Rechner frei.
- `SRC=vier bash snap.sh` friert `vier` in `pruef` ein, `serve.sh` liefert es aus, `lane.sh 1 <tests>` spielt eine Testdatei nach der anderen, Ergebnisse in `pruef/q/sum.log`.
- Ein roter Test heißt erst einmal: das Bild ansehen, das er abgelegt hat. Auf einem vollen Rechner braucht das Neuladen der Stadt länger als fünf Sekunden.

## Fertig

- **Name und Geschichte** (`docs/LORE.md`, `data/lore.ts`): Stadt **Lowbell**, Spieler sind **Wakers**, Bosse **Tollkeepers**, linkes Tor
  **The Depths**, rechtes Tor **The Tower**. Kein Wallet-Knopf. Kennungen in Spielständen sind unverändert.
- **The Tower** (`game/tower.ts`, `towergames.ts`, `clockwork.ts`, `winder.ts`): dreizehn Sekunden je Schlag, frühere Ichs spielen mit,
  sieben Uhrwerk-Gegner, Räume mit Waage, Flamme und Wächterauge, Perpetua im zwölften Stock, ein Geheimnis ("The Minute That Is Missing").
- **The Depths** (`game/finds.ts`, `nooks.ts`, `world/nooks.ts`): Kammern mit Nebenräumen, Funde, die man trägt, ein Gerät auf einer Taste, Plan der Kammern.
- **Die Glocke verbindet die Welten** (`game/belltown.ts`, `data/bell.ts`, `data/works.ts`, `ui/bell.ts`): jeder Tollkeeper gibt einen von dreizehn Schlägen
  zurück, jeder Schlag öffnet etwas in einer anderen Welt. Andenken zum Mitnehmen, Werke in Ausrüstung, Tollwork-Stücke, aufgezogene Nächte.
- **Quests** (`data/quests.ts`, `game/quests.ts`, `ui/journal.ts`): neun Geschichten mit Wahl und sichtbaren Folgen, dreizehn kleine Aufträge,
  acht Arten kurzer Aufträge oben in der Stadt (`data/missions.ts`), Tagebuch auf Taste J.
- **Angeln am Strand** (`game/fishing.ts`, `data/fish.ts`): Hafen "Rope's End", fünf Stellen, Fische nach dem Takt eines Glockenseils, eigenes Fischbuch.
- **Offene Welt**: Sitzen, Baden und Klettern mit eigenen Bewegungen, Kamera ohne Sprünge, Tierseite im Pass, freie Wände, Karte sofort offen.
- **Kampfbild**: Gegner holen aus und schlagen sichtbar, vier Arten zu fallen, Figuren bremsen mit Gewicht, Treffer klingen nach Element.
- **Licht und Wucht** (`gfx/flare.ts`, `gfx/pixline.ts`, `gfx/fxbook.ts`): Blitze wie durch eine Linse, beim Ausweichen zerfällt die Figur in Pixel, Hotshot
  lässt ein Foto zurück, Druckwellen schwellen an und brechen auseinander. Regel: keine Zackensterne, keine glatten Linien der Zeichenfläche (`c.stroke()`),
  kein Weiß, das die Figur verdeckt. Linien und Ringe kommen aus `pixline.ts`.
- **Großer Auftritt** (`gfx/cutin.ts`): Ultimates, Evolutionen und erwachte Rivalen laufen auf einem gemalten Band ein, das Gesicht groß darin.
- **Die zwölf Kämpfer** (`gfx/fig_<name>.ts`, je eine Datei): seit dem 25.12. hat jeder eine eigene Gestalt, Haltung, Größe, ein eigenes Gesicht und
  einen eigenen Gang (Wunsch des Besitzers: "viel zu ähnlich, der Kopf verwischt"). Regel: als schwarzer Umriss erkennbar, der Kopf aus drei bis fünf
  großen Flächen, kein Augenpaar doppelt. Waffe und Angriff stehen weiter in `hero_<name>.ts`, gemeinsame Bewegungen in `hero.ts`, eigene in `motion`.
- **Karten** (`gfx/carditem.ts`): auf jeder Karte steht seit dem 25.12. genau **eine** Sache groß in der Mitte (Wunsch des Besitzers: "nicht Charakter plus Item").
  Der alte Umriss wird abgeschält, das Bild feiner vergrößert, mit Lichtkante, Strahlen in der Farbe des Elements und einem Lichtstreifen (`.ec-gloss`).
- **Schlussseite** (`endFigure` in `main.ts`): wer draußen war, steht neben den Zahlen im Bild. Geschafft: jubelt im Morgenrot. Erwischt: fällt und liegt
  im Regen. Aufgegeben: steht nass da. Ganze Pixel, so groß wie der Platz neben der Spalte; im schmalen Fenster keine Figur.
- **Titelbild und die Seite vor einer Nacht** (`ui/title.ts`, `ui/prepart.ts`): gemalte Orte im selben Pixelraster wie die Figur. Kacheln der Stadtleiste: `ui/hubart.ts`.
- **Gesichter**: Spielfigur und alle elf Bosse. Regel: wenige Töne, keine einzelnen Punkte, Augen als Pixelstempel, Nase und Mund klein.
- **Trophäen des Hafens**: sieben Stück in der Gruppe "Rope's End" (`data/achievements.ts`), dazu das sechzehnte Brett "One That Got Away" (zehn Arten im Fischbuch).
- **Handy**: alle Seiten der Stadt passen hochkant und quer bis 720 x 320 (`setScale` in `ui/stage.ts`, Klasse `low`). Der Test "on a phone every service..." in `tests/town.spec.ts` prüft es; `SHOTS=<ordner>` legt Bilder ab.
- **Menüseiten** seit dem 25.12.: Trophäenwand mit 117 eigenen Bildern (`ui/trophyart.ts`), Einstellungen in Gruppen mit einer kleinen Bühne, die jede
  Einstellung sofort zeigt (`ui/setstage.ts`), Kodex mit großer Karte (`wireCodex` in `main.ts`), Wochenaufgabe mit Wochentagen und Wahl der Figur, Pause mit
  der eigenen Figur, Skizzen der neun Leute im leeren Tagebuch. Was neu dazukommt, soll so aussehen: gemalte Bilder, keine nackten Formulare.
- **Glocke** (`gfx/bellart.ts`): gegossene Krone, Klöppel aus Eisen. Sie schwingt nur seitlich, sonst verschwinden Zeilen der Zahlen.
- **Regeln der Nacht** haben eine Nummer (`RULES` in `game/run.ts`, `STAGE_RULES` für Tiefe und Turm). Eine Nacht wird nach der Nummer nachgespielt,
  mit der sie begann. Passt sie gar nicht mehr, wird die Tasche ausgezahlt (`payBag` in `main.ts`).

- **Späte Nacht** seit dem 26.12. (`game/late.ts`, Freigabe des Besitzers): ab Welle 20 hat jeder Tollkeeper einen neuen Trick und einen letzten Stand;
  im zweiten Durchgang leiht er sich dazu einen Trick von einem anderen. Jede Stufe der Hitze (1,5 / 2 / 3) hat eine eigene Regel, die die ganze Nacht
  und in allen drei Welten gilt (`HEAT_RULES` in `game/run.ts`, `run.hot(stufe)`). Vor Welle 20 ist bei normaler Hitze nichts anders. Regelnummer 2. Regelnummer 3: in der Tiefe fällt niemand in den letzten Schacht, bevor die Seite "The bottom." gefragt hat.
- **Man kann gewinnen** (`ui/dawn.ts`): fällt der Landlord zum ersten Mal, geht über der Stadt die Sonne auf, mit Abspann und Wahl: heim als Sieger oder wach
  bleiben. In der Tiefe wartet unter dem elften Keeper (Kammer 55) der Grund mit derselben Wahl. Im Protokoll ist das Ereignis 16.
- **Die Geschichte in sechs Kapiteln** (`data/tale.ts`, `game/taletown.ts`, `gfx/taleart.ts`): wer Schläge in die Glocke gehängt hat, dem erzählt jemand in Lowbell das
  nächste Kapitel. Danach steht am Glockenturm etwas Neues, die Leute reden anders, und die Glockenseite zeigt die letzten Worte des Keepers. Erste Seite im Tagebuch.
- **Acht besondere Nächte und "Tonight"** (`data/oddnights.ts`, `game/law.ts`, `ui/orders.ts`, `game/oddtown.ts`): jede hat eine Hausregel und ein Ziel; wer es einmal
  schafft, dessen Schild leuchtet für immer an der Tafel auf dem Platz. "Tonight" nimmt jeden Tag eine der acht Regeln, für alle gleich. Im Protokoll ist die Regel
  das Ereignis 27 auf Tick 0. Eine neue Regel: Eintrag in `LAWS`, Haken in `Law`, Schild in `gfx/oddart.ts`; die Reihenfolge von `LAW_IDS` nie ändern (Bits).
- **Kanten und Linien** seit dem 26.12. (Wunsch des Besitzers: "wir sind nicht polished", verglichen mit neun erfolgreichen Roguelikes). Regeln für jedes neue Bild:
  eine Figur hat **eine** geschlossene dunkle Kante, keine zweite helle; keine Punktmuster in Effekten, sondern harte Stufen; ein Pixelraster für alles (kein Zeichen doppelt
  so groß); sich überdeckende Warnflächen teilen sich **eine** Kante (`gfx/warnings.ts`); gegnerische Schüsse haben eine rote Kante und liegen über dem Licht (`threat` in
  `game/render.ts`); Licht wird mit "screen" gelegt, nie mit "lighter", damit nichts zu Weiß zusammenläuft; der Boden bleibt eine Stufe ruhiger als alles, was sich bewegt
  (`calm()` in `gfx/gpu.ts`, `quiet`: 1 in der Nacht, 0,6 in der Stadt). Linien und Ringe nur aus `gfx/pixline.ts`. Formen, die gleich bleiben, einmal malen und aufheben.
- **Der Anfang** (`ui/opening.ts`, `gfx/openart.ts`, `ui/goal.ts`, `ui/firsts.ts`): Eröffnung von 39 Sekunden für ein neues Spiel (ansehen mit `?title&opening`), Hauptziel unter dem
  Stadtnamen (wartet jemand mit einem Kapitel, steht das dort), Tipps zum richtigen Zeitpunkt, Radios mit eigener Stimme und Pfeil.
- **Klang** (`core/cues.ts`, `core/body.ts`, `core/room.ts`, `core/bake.ts`): eigene Klänge für zwölf Ultimates, jeden Keeper und die großen Momente, neun Stimmfamilien für Gegner, Hall
  je Ort, leise Schritte. Der Wagen fährt vor, macht die Tür auf und fährt ab (`game/getaway.ts`); die Regeln der Nacht ändert das nicht.
- **Technik**: Bewegung zwischen zwei Schritten auf schnellen Bildschirmen, Bildgrenze, Qualität nach der Rechenzeit eines Bildes; drei Spielstände auf dem Titel (`ui/slots.ts`), eine
  Datei mit allem (Spielstand, offene Nacht, Einstellungen, Tasten); drei Arten von Controllern mit eigenen Zeichen, Tasten frei belegbar, Name mit dem Stick; die Oberfläche
  wächst mit dem Fenster (`roomUi` in `core/settings.ts`), nichts am Schreibtisch unter 12 Pixel. Größen in `vw` in einem vergrößerten Bereich immer durch `var(--ui, 1)` teilen.

## Offen, in dieser Reihenfolge

1. Alle elf Bosse kommen aus Blender. Neue Bilder: `work/tools/blender-guard.ps1 <name>` (ein Prozess auf einem Kern, solange jemand am PC sitzt, sonst drei), dann `py art/figures/pack_boss.py <name>` und im Kampf ansehen.
   Meldet der Packer "CUT OFF", ragt etwas aus dem Rahmen von 208 x 178: die Pose im Modell anpassen, nicht den Rahmen.
   Blasse Figuren überstrahlen unter den Laternen: dann einen Eintrag in `TONE` in `pack_boss.py` anlegen (wie bei Madame Nine).
   Weißer Pelz ohne Falten: `knee` in `TUNE` in `pack.py` (0,5) drückt helle Stellen weich zusammen, die Rohbilder haben genug Stufen.
2. Bilder der Stadt: alle 114 mit abgeschnittenem Rand sind neu gerendert (25.12.). Neues Haus: `ROOM` in `art/street/models.py` groß genug wählen, dann
   `work/tools/street-guard.ps1 <datei mit namen>`, `py art/street/pack.py` und in der Stadt ansehen.
3. Namen: sieben Kämpfer heißen seit dem 24.12. anders (Hotshot, Backdraft, Brother Bass, Rattlejack, Underdog, Nightshade, Bareknuckle). Bewohner und Ladenbesitzer haben schon eigene Namen.
4. Tests mit zwei Spielern brauchen beim Stadt-Server die Adresse der eigenen Kopie: `ORIGINS=http://127.0.0.1:<port>`.
5. Was für Steam noch fehlt, mit Stand: `docs/audit/steam.md`.
6. Offene Läufe in der Tiefe aus dem alten Stand lassen sich im neuen nicht fortsetzen. Vor dem Veröffentlichen den Testern sagen: laufende Tiefe erst zu Ende spielen.

## Rückmeldung nach dem ersten langen Spielen (27.12.): eingebaut

Regeln und Zahlen stehen in `docs/REGELN4.md`. Alles läuft unter **Regelnummer 4**, das vom 28.12. unter **Regelnummer 5**.

- Jede Nacht ein anderer Stadtplan (`world/plans.ts`), wechselnde Aufgaben mit Lohn bis zum Morgen, große Karte auf M, Dächer und Straßen klar getrennt.
- Keeper in gemischter Reihenfolge, jeder mit eigenem Spiel (`game/mechanics.ts`), fünf Grenzen statt immer Feuerring (`game/airs.ts`), zwei auf einmal, leere Straße im Kampf.
- Eine Fähigkeit auf E für jeden Kämpfer (`game/abilities.ts`), Level ohne Ende, kurze Kartentexte, sichtbare Veränderung mit dem Level.
- Schlussseite als Mautzettel, Edelsteine mit Ton und Funken, Rattlejack und Wyrm neu gezeichnet, Läden öffnen bei neuen Spielständen nach und nach, drei neue Gegner.
- **Regelnummer 5** (Entscheidung des Besitzers, 28.12.): späte Wellen mit weniger, aber stärkeren Gegnern (`game/crowd.ts`), Graviton ein Zehntel schwächer, dazu Fehler aus der Prüfung.
- **Regelnummer 6** (Wunsch des Besitzers, 29.12.): Die Figur springt über Autos, Bänke, Kisten und Tonnen und läuft an Laternen und Bäumen vorbei (`world/low.ts`).
  Bosse in der Tiefe haben keinen Feuerring mehr, die Halle ist die Grenze (`arena.hall`). Stadt und Turm behalten den Ring. Einzelheiten in `docs/REGELN4.md`.
- Freischalten der Kämpfer (`wip/d-wecken`): bleibt beim Testen offen, der Schalter gilt nur für die Fassung im Laden.
- Noch von niemandem mit der Hand gespielt: die Paare, die neuen Grenzen, sehr lange Nächte mit den Fähigkeiten.

## Grafik: Ausbau läuft (Ja des Besitzers am 29.12.)

Er hat beide Berichte gelesen und will jetzt den direkten Umbau: keine neuen Berichte, keine Vergleichsreihen. Reihenfolge: Licht, Figuren und Bosse, Welt und Stimmung, Tempo.
Regeln, Spielstände und Zahlen bleiben, wie sie sind; Gefahren müssen immer lesbar bleiben.

- **Licht** (`gfx/gpu.ts`, alles in Shadern): Eine Karte unter dem Bild kennt Wände, deren Höhe und die Art des Bodens. Laternen leuchten von ihrem Kopf auf ihren Fuß, Figuren und Dinge werfen ihren eigenen Umriss
  als Schatten, nasser Boden spiegelt, Nebel liegt am Boden und wird von Lampen angeleuchtet, Regen ist nur im Licht zu sehen.
- **Mond und Glocke** (`gfx/moonlight.ts`): Die Stadt ist eine Sonnenuhr. Mit jedem Schlag rücken alle Schatten eine Stunde weiter, eine warme Lichtwelle läuft durch die Straßen, Lampen verneigen sich.
  Dort steht auch, was die Nacht bei jedem Boss tut (`STAGE`), das Sterben einzelner Laternen und das Gewitter. Nur Zeichnen, die Simulation fragt hier nie.
- **Form** (`docs/FORM.md`, `gfx/form.ts`): Jede Figur trägt in den untersten Bits ihrer Farben, wohin sie zeigt. Das Licht liest das und nimmt den aufgemalten Schein heraus.
- **Spuren** (`gfx/scars.ts`): Risse, Ruß, Reif und Trümmer bleiben liegen, glühen und kühlen aus.
- **Nässe je Viertel** (`DAMP` in `gfx/moonlight.ts`): In Neon Row trocknet die Straße nie, im Park steht nichts. **Die fünf Stockwerke der Tiefe** haben je ein eigenes Licht (`BELOW` in `gfx/tone.ts`), eigene Nässe und eigenen Dunst (`CELLAR`, `VAPOUR` in `gfx/moonlight.ts`). **Dampf und Tritte** (`gfx/steam.ts`): Wo Gullideckel liegen und wer Ringe in Pfützen zieht; gemalt wird beides im Shader.
- **Wind** (`gfx/breeze.ts`): Bäume, Blumen und Gras weichen Wind, Läufern, Explosionen und dem Glockenschlag aus. Die offene Welt benutzt dieselbe Biegung (`leaning`).
- **Farben je Ort** (`gfx/tone.ts`): Viertel der Stadt (`CITY`), Stockwerke der Tiefe (`BELOW`), Viertel des Turms (`CLIMBS`) und die acht Landschaften samt Lowbell (`LANDS`) haben je eine eigene Farbe in Schatten und Licht, alle etwa gleich hell.
- **Lampen und Knall**: Eine große Explosion bringt die Laternen in der Nähe zum Schwanken, ihre Schatten schwingen mit (`knock` in `gfx/breeze.ts`).
- **Leuchten und Leute** (`gfx/front.ts`): Lampenglas, Pilze, Kristalle und Lichterketten werden am Ende über das Bild gelegt. Wer davor steht, verdeckt sie, sonst brennen Gesichter weiß aus.
- **Eis** ist eine eigene Bodenart (6): Es spiegelt still, ohne wandernde Striche und Wellenringe.
- **Spuren** (`gfx/prints.ts`): Wer in der offenen Welt durch Schnee, Sand oder Matsch läuft, hinterlässt Abdrücke, die der Wind wieder schließt. Auf dem Skateboard nicht.
- **Fenster** (`gfx/panes.ts`): Große Explosionen lassen beleuchtete Fenster in der Nähe flackern, einige platzen, Glas fällt auf den Gehweg, nach einer halben bis einer Minute brennt wieder Licht. Wo Fenster leuchten, meldet der Maler der Häuser (`Art.panes` in `gfx/city.ts`).
- **Nebel je Landschaft** (`BANKS` in `gfx/tone.ts`): Auf Schnee, Sand und hellem Fels liegt keiner, dort sahen die flachen Schwaden wie Pfützen aus.
- **Zeichen am Boden bleiben trocken:** `r.plain()` (game/render.ts) hält das Bild fest, bevor das Spiel etwas auf den Boden legt. Was danach heller ist (Säure, Ringe, gesperrte Räume, Fallen), gilt als Zeichen: keine Spiegelung, kein Dampf und kaum Nebel darüber. Neue Zeichen brauchen nichts zu tun, sie müssen nur nach `plain()` und vor `under()` gemalt werden. Langsame Rechner sparen sich das (dort gibt es weder Wasser noch Nebel, dafür die alten Lichtstreifen).
- **Treffer** (`gfx/hits.ts`): Der Körper leuchtet auf der Seite, von der der Schlag kam, und das Material antwortet: Funken, Spritzer, Fell, Splitter, Federn. Der ganze Getroffene geht zwei Bilder lang etwa halb so weit ins Helle wie beim alten Blitz (Kleine mehr, Bosse weniger), die Seite des Schlags weiter; gemischt wird nach dem Licht (`BF` und `J` in `gfx/gpu.ts`), denn mehr Licht ändert im vollen Licht nichts. Das Ausholen eines Bosses wird im letzten Viertel blasser. Das Licht gehört nur dem Getroffenen: er wird auf ein eigenes Blatt gelegt (`Hits.body`), und nur wo das fertige Bild noch genau diesen Punkt zeigt, wird er hell. Im einfachen Licht bleiben der helle Blitz von früher und die Stücke, nur der harte weiße Stern fehlt dort (Entscheidung 30.12.); der Ruck folgt in beiden dem Schlag.
- **Gemalte Schatten**: Vor jedem Weltbild `underMoon(...)` rufen. Wer Bilder aus `atlasFrame` oder `atlasProp` selbst aufhebt, nimmt `moonKey()` in den Namen, sonst fehlen nach dem Umschalten des Lichts die Schatten.
- **Bäume im Boden**: Was mit dem Boden zusammen gemalt wird, geht durch `asPainted` (`gfx/streetatlas.ts`): gemalter Schatten bleibt, keine Richtung in den Farben. Sonst malen Seite und Helfer im Hintergrund zwei verschiedene Bilder (`engine.spec.ts` merkt es).
- **Karten in der Tiefe** (`ui/dive.ts`): Die alten Karten gehen beim ersten Bild oder beim ersten Ereignis eines Laufs, je nachdem, was früher kommt (`begins`). Vorher konnte ein Fund ganz am Anfang verschwinden.
- **Feuerring**: Die hintere Hälfte wird vor `emissive` in `renderer.behind()` gemalt und liegt hinter jedem, dessen Füße im Ring stehen; die vordere wie immer obenauf.
- Der Testbrowser ist langsam und schaltet nach Sekunden selbst auf einfaches Licht (`easeLight`). Für Bilder vorher `pickLight("full")` rufen und `lowFx` festhalten, sonst sieht man das alte Licht und hält es für einen Fehler.
- Aufgemalte lange Schatten werden beim Laden abgeschnitten, wenn der Mond scheint (`underMoon` in `gfx/streetatlas.ts`). Unter der Erde bleiben sie.
- Wer keine Grafikkarte hat oder "einfaches Licht" wählt, sieht das alte Licht (`renderer.full` ist dann falsch). Langsame Rechner behalten Mond und Glocke, ohne Spiegel und Nebel.
- Ruhiges Licht in den Einstellungen gilt überall: kein harter Blitz, kein Flackern.

## Der Stadt-Server (`server/undercity.mjs`)

- Er überlebt kaputte Nachrichten (falscher Name, zu großes Paket, Müll). Test ohne Browser: `tests/undercity.spec.ts`.
- Jeder Spieler hat ein Budget von 40 Nachrichten je Sekunde. Wer weiter springt, als man laufen kann, wird zurückgestellt; Türen von
  Geschichten schicken deshalb `j: 1` mit (`jump()` in `net/presence.ts`), höchstens alle 2,5 Sekunden.
- Beim nächsten Veröffentlichen des Servers mitnehmen: diese Regeln und die vier neuen Bretter.

## Was teuer ist beim Zeichnen (gemessen am 25.12.)

- Verbrennende und schmelzende Gegner kosten je 0,09 und 0,07 ms, einfaches Umfallen fast nichts. Deshalb das Budget `FALLS` in `game/render.ts`.
- Große Bilder werden vorher in Häppchen gemalt: Bosse (`bossSlices`), der nächste Raum im Turm samt Zahnrädern (`roomAhead` in `gfx/towerart.ts`).
- Alles, was einmal gemalt und behalten wird, kommt aus `surface()` und `pen()` (`gfx/surface.ts`), sonst ist es nach einem Absturz der Grafik leer.

- Das große Gesicht im Band (Ultimate, Aufstieg, Rivale) wird vorher in kleinen Schritten gemalt (`faceAhead` in `main.ts`, `cutAhead` in `gfx/cutin.ts`).
  Ein neues Band mit einer anderen Farbe dort eintragen, sonst stockt das Bild bis zu einer Zehntelsekunde.

## Fallen, in die wir schon getappt sind

- **Größe der Oberfläche** (Einstellungen, 90 bis 130 %): `zoom: var(--ui)` vergrößert alles in `#overlay` und `#lobby`. Bilder, die das Fenster füllen
  und mit `innerWidth` oder `getBoundingClientRect` gemessen werden, brauchen `zoom: calc(1 / var(--ui))`, Höhen mit `100vh` brauchen `/ var(--ui)`.
- **Eingefrorene Testkopie**: ein Vite-Server mit `watch: null` liefert nach einem Wechsel des Standes den alten Code weiter. Nach jedem Einfrieren neu
  starten und vergleichen, was er wirklich ausliefert. Sonst prüfen die Tests den falschen Stand und sind trotzdem grün.
- **Passwortseite der Website** (`tools/protect.mjs`): ihre eigenen Farben und Schriftgrößen blieben nach dem Öffnen liegen und färbten Texte und Knöpfe des
  Spiels um (blassrosa Schrift). Sie nimmt sie jetzt mit. Wer dort etwas ändert, spielt die gepackte Seite einmal durch, nicht nur das Spiel im Entwicklermodus.
- **Bewegung zwischen zwei Schritten** (`game/between.ts`): was seine Lage selbst in `s.data`, `s.t` oder aus `run.time` ausrechnet, muss dort eingetragen werden,
  sonst ruckelt es auf Bildschirmen mit mehr als 60 Hz neben der Figur her.
- **Breite von Bildern der Stadt**: rechts ist Platz für den Schatten. Wer wissen will, wo ein Haus steht, nimmt den Umriss (`Life.covers`), nicht die Bildbreite.

## Neue Regeln in einer Nacht: so geht es

`RULES` um eins erhöhen, das neue Verhalten hinter `this.rules >= n` stellen, das alte daneben stehen lassen. Änderungen nur in der Tiefe oder im Turm:
Zusatz in `STAGE_RULES` ändern. Tests: `tests/rules.spec.ts`. Was eine Taste ablehnt, steht nicht im Protokoll und darf deshalb nichts verändern.

**Nächte ohne Browser**: `tests/bare.ts` lädt die Dateien des Spiels über vite in den Testprozess. 200 Sekunden Nacht dauern dort eine Sekunde, ein Bot spielt
sie, und das Protokoll wird nachgespielt (`tests/odd.spec.ts`). Alles, was nur Regeln prüft, gehört dorthin. Nur nichts Gemaltes: dort gibt es keine Zeichenfläche.

## Bosse in Blender, die Lehren

- Blender liegt auf **H** (`H:\Programme\Blender 5.2\blender.exe`), alte Rohbilder in `H:\Blender-Daten`. Laufwerk C ist knapp: dort nichts Großes ablegen.
- Immer über `cpu.sh` rendern (`FIG_SS=6`). Ohne diese Angabe wird jedes Rohbild fast dreimal so groß und langsam.
- Alle Posen kommen aus dem Spiel (`art/figures/poses.cjs` schreibt `poses.json`). Ein Modul je Boss mit `build(pose)` und `norm()`.
- Vorbild: `landlord.py`, `scrapjaw.py`. Kopf vergrößert (`fig.grown`), 60 bis 66 Grad zum Betrachter, Augen als Pixelstempel (`fig.mark`), am Ende `fig.tidy()`.
- `fig.GRIME` niedrig (.15 bis .2), sonst fleckiges Fell. Knie nach außen. In `pack.py` `sharp=.3`, `colors=56`.
- Gleiche Posen werden einmal gerendert (Links). Einzelbild: `sh art/figures/cpu.sh landlord:0idle0`.

## Entscheidungen des Besitzers

- Der private Test bleibt nur unter dem geheimen Link mit Passwort und soll aktuell gehalten werden (Freigabe vom 23.12.). Nichts auf der normalen Seite verlinkt darauf.
- Grafikkarte höchstens 80 %. Solange der Besitzer am PC ist (Maus oder Tastatur in den letzten fünf Minuten, `work/tools/away.ps1`): höchstens ein Test-Browser und ein Blender auf einem Kern, es darf nichts ruckeln (Beschwerde vom 25.12.). Keine Higgsfield-Bilder mehr (Guthaben).
- Bosse dürfen neu gezeichnet werden, auch Silverback.
- Bosse im zweiten Durchgang und Regeln der Hitze (G10) sind seit dem 26.12. freigegeben und gebaut: "Ab Welle 20 stärkere Bosse und eigene Hitze-Regeln, sonst nichts ändern".
- Angeln ist seit dem 24.12. gewünscht und gehört an den Strand. Die Karte darf dafür wachsen.

## Noch offen beim Besitzer

1. Dürfen Hintergrund-Maler auf der geheimen Seite laufen? Das ändert eine Sicherheitseinstellung (CSP) und braucht ein klares Ja.
2. Soll der neue Stand auch auf `main`? Besucher des Repos sehen dort noch einen sehr alten Stand.
3. Hosting für echte Mitspieler in der Stadt.
4. Zwei Regeln, die Werte verändern: Reaktionen zwischen Elementen (G4), die verlorene Tasche wartet in der nächsten Nacht (G5).
