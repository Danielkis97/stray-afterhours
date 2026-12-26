# Was für Steam noch fehlt (Prüfung vom 26. Dezember 2026, mit Stand)

Vierundzwanzig Punkte, jeder am Code nachgeprüft. "Fertig" heißt gebaut und getestet; ob etwas gut klingt, kann kein Test sagen.

| Nr. | Was fehlte | Stand | Wo |
| --- | --- | --- | --- |
| 1 | Kleine falsche Sätze in der ersten Stunde | fertig | `data/bell.ts`, `main.ts` |
| 2 | Stadt und Tiefe kann man nicht gewinnen | fertig | `ui/dawn.ts`; Namen für den Abspann offen |
| 3 | Kein Anfang, kein Hauptziel in Sicht | fertig | `ui/opening.ts`, `ui/goal.ts` |
| 4 | Große Momente ohne eigenen Klang | fertig, vom Besitzer anzuhören | `core/cues.ts` |
| 5 | Versteckte Regeln in der ersten Nacht | fertig | `ui/firsts.ts` |
| 6 | Ein Lied für alles | **Entscheidung des Besitzers** | seine Regel: nur sein Lied |
| 7 | Testschalter (alle Wakers offen, Tagesgrenze) | **Entscheidung des Besitzers** | `game/loot.ts` |
| 8 | Wem gehört, was ausgeliefert wird | Liste fertig, **Antworten des Besitzers fehlen** | `docs/RIGHTS.md` |
| 9 | Fassung zum Installieren, Steam-Anschluss | **Entscheidung des Besitzers** (Downloads, Partnerkonto) | noch nichts gebaut |
| 10 | Spielstand: Ausfuhr ohne offene Nacht, nur einer | fertig; Steam Cloud beim Besitzer | `ui/slots.ts`, `core/store.ts` |
| 11 | Text zu klein auf Deck und 4K | fertig | `core/settings.ts`, `style.css` |
| 12 | Ruckeln auf schnellen Bildschirmen, keine Bildgrenze | fertig | `tests/pace.spec.ts` |
| 13 | Controller nicht auf Steam-Höhe | fertig | `core/padkeys.ts`, `tests/pad.spec.ts` |
| 14 | Der Wagen erscheint wie ein Symbol | fertig | `game/getaway.ts` |
| 15 | Keine kurze Nacht | **Entscheidung des Besitzers** (Länge, Werte) |  |
| 16 | Schwierigkeit geht nur nach oben | **Entscheidung des Besitzers** (Werte) |  |
| 17 | Kein Fund ändert, wie man spielt | **Entscheidung des Besitzers** (Stärke, Fundchance) |  |
| 18 | Die beste Idee wird nicht erzählt | fertig | `data/tale.ts`, `game/taletown.ts` |
| 19 | Jede Nacht beginnt gleich | **Entscheidung des Besitzers** (Reihenfolge der Keeper) |  |
| 20 | Nur Englisch | **Entscheidung des Besitzers** (Sprachen, Übersetzer) |  |
| 21 | Treffer ohne Richtung, Steine heller als Gegner | Stoß in Richtung des Schlags fertig; Schüsse und Gegner heben sich ab | `game/render.ts` |
| 22 | Bilder der Verstecke passen nicht zu den Pixelfiguren | offen, hängt an der Herkunft der Bilder | `docs/RIGHTS.md` |
| 23 | Klänge ohne Körper und Raum | fertig, vom Besitzer anzuhören | `core/body.ts`, `core/room.ts` |
| 24 | Eine Aufgabe je Woche, nichts für später | fertig | `data/oddnights.ts`, `ui/orders.ts` |

## Was der Besitzer entscheidet

1. Woher das Lied und die dreizehn Bilder vom 14. November kommen und ob sie verkauft werden dürfen (8, 22).
2. Ob es mehr Musik gibt oder das Lied geschnitten werden darf (6).
3. Ob die Testschalter für die Verkaufsfassung fallen (7).
4. Ob eine Fassung zum Installieren gebaut wird: dafür müssen Pakete geladen und ein Steam-Konto eröffnet werden (9, 10).
5. Kurze Nacht, sanfte Nacht, Fundstücke mit eigener Regel, wechselnde Keeper: alles verschiebt das Gleichgewicht (15, 16, 17, 19).
6. Sprachen und wer übersetzt (20).
7. Namen für den Abspann, und ob der Code öffentlich bleibt (2, 8).
