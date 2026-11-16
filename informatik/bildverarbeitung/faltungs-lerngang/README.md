# Lerngang Faltung

Interaktiver Lerngang zur Faltung (Mehrpixeloperationen) in der digitalen Bildbearbeitung, IMP Klasse 10. Er ersetzt Blatt 03 „Faltung“ aus I01_alg und schließt das Thema ohne Programmierteil ab. Geplant sind etwa 90 Minuten, auch über zwei Stunden verteilt.

**Stationen**

1. Das Problem – verrauschtes Foto, Pixeloperationen helfen nicht
2. Nachbarn – Störpixel durch den Mittelwert ersetzen, Weichzeichnen am Foto
3. Die Filtermatrix – Schritt-für-Schritt-Animation, Rand, warum ein neues Bild (Fehler zum Ausprobieren), Lage der Matrix
4. Selbst rechnen – Beispiel von Blatt 03: (1|1) als Muster, (2|2) und die Zeile y = 3 selbst, Rückmeldung zu typischen Fehlern
5. Filter untersuchen – erst vorhersagen, dann prüfen (Blatt 03, Aufgaben 4–5): Kantenfilter, verdoppelt, Weichzeichnen, Kanten in allen Richtungen, Schärfen, Relief; Zahlenbeispiele wie in `03_Faltung.ods` und Bilder; Zusatz: eigene Matrix
6. Summe der Einträge (Blatt 03, Aufgabe 6)
7. Rand und große Filter – Randbreite, Mittelwertfilter bis 21×21, vier Randvarianten, Gaußfilter (ohne Formel)
8. Selbsttest – sechs Aufgaben, gewertet wird der erste Versuch
9. Ausblick (Handykamera, Scanner, Faltungsnetze) und druckbares Merkblatt mit Merksätzen, Filterübersicht und eigenen Ergebnissen
10. Filter-Labor – frei mit eigenen 3×3-Filtermatrizen (inkl. Brüchen), Vorlagen, Randvarianten und farbigen oder Graustufen-Bildern experimentieren

Der Lerngang ist für selbstständiges Arbeiten angelegt; Besprechungen plant die Lehrkraft individuell. Nach Station 4 (etwa 50 Minuten) ist eine sinnvolle Pause zwischen zwei Stunden.

**Fortschritt sichern:** Der Fortschritt wird im Browser gespeichert. Für Schulrechner ohne festes Profil erzeugt „Stunde beenden · Code“ einen 12-stelligen Code (z. B. `ANAP-ANDA-CNJN`), den die Schülerinnen und Schüler ins Heft schreiben und in der nächsten Stunde auf der Startseite eingeben. Der Code speichert für jede der 27 Aufgaben, ob sie erledigt und ob sie beim ersten Versuch richtig war; eine Prüfsumme erkennt Tippfehler. Die Zeichen I, L, O und U kommen nicht vor; beim Eingeben werden sie automatisch korrigiert, Bindestriche und Kleinschreibung sind egal.

**Nicht erratbar:** Nach einer falschen Antwort ist „Prüfen“ 10 Sekunden gesperrt, bei Auswahlaufgaben die übrigen Antworten. Rückmeldungen nennen nur das erste falsche Feld, Lösungen erscheinen erst nach richtiger Eingabe. Unvollständige Eingaben werden nicht gewertet.

**Lehrkraft-Modus:** Knopf unten auf der Seite oder Adresse mit `?lehrkraft`. Größere Schrift für den Beamer, alle Merkkästen sichtbar, nichts wird gespeichert.

Konventionen wie auf Blatt 03 und im [Faltungs-Trainer](../faltungs-trainer/): Die obere Zeile der Matrix gehört zu den Pixeln darüber, Randpixel bleiben unverändert (außer bei den Randvarianten in Station 7 und 10). Die Beispielbilder werden im Browser gezeichnet bzw. sind als eingebettete Fotos (`schmetterling.jpg`, `see.jpg`, Eigenes Werk Eisenmann aus `I01_alg`) direkt enthalten, es gibt keine externen Dateien.

Dunkelmodus folgt der Systemeinstellung.

**Einsatz:** [index.html](index.html) im Browser öffnen, keine Installation nötig. Eine Kopie liegt im Material unter `I01_alg/2_kopiervorlagen/03_alg_faltung_lerngang.html`; bei Änderungen beide Fassungen identisch halten.
