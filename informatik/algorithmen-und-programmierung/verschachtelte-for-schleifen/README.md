# Trainer für verschachtelte for-Schleifen

Interaktive Klassenarbeitsvorbereitung für IMP, Klasse 9 (*I02_alg – Algorithmen*, bis Arbeitsblatt 7, ohne `while` und ohne eigene Methoden). Alle Aufgaben werden zufällig erzeugt und inhaltlich durch einen eingebauten Processing-/Java-Interpreter geprüft.

## Inhalte und Stufen

- **Leicht:** Rechtecke (`rect`) und Kreise (`ellipse`) in regelmäßigen Gittern (`j` außen, `i` innen, Start `0`, `<`, Schritt `1`, auch mit `seitenlaenge` und `abstand`).
- **Mittel:** Auch `<=`, Start `1`, `i = i + 2`, rückwärts (`i--`), Außen/Innen getauscht (`i` außen, `j` innen), Koordinatenschleifen (`for (int x = …)` / `for (int y = …)`) sowie variable Größe und Graustufen (`fill(...)`).
- **Knifflig · Zusatz:** Abhängige Grenzen (`i <= j`, `i < n - j`, abhängige Koordinatenschleifen), Reihenversatz und einfache `if`/`else`-Muster (Diagonale, Rahmen, Farbwechsel).

## Aufgabentypen (9 Modi)

1. **Durchläufe & Anzahl** – Äußere Durchläufe, erste/letzte Reihe bzw. Spalte und Gesamtzahl vorhersagen.
2. **Reihenfolge** – Nummer markierter Formen (`A`, `B`, `C`) bestimmen oder die ersten 4 gezeichneten Formen direkt anklicken.
3. **Spurtabelle** – Variablen- und Koordinatenwerte rund um den Wechsel der äußeren Schleife ergänzen.
4. **Bild zeichnen** – Zielbild im interaktiven Koordinatenraster setzen (Bezugspunkt je nach `rect`/`ellipse`).
5. **Was passiert, wenn …?** – Wirkung einer gezielten Codeänderung unter 4 Bildern vorhersagen.
6. **Zuordnen** – 4 ähnliche verschachtelte Schleifen 5 Bildern zuordnen (1 Bild bleibt übrig).
7. **Einzelreihen → Schleife** – Untereinander stehende einzelne `for`-Schleifen zu einer verschachtelten Schleife zusammenfassen.
8. **Code ergänzen** – Schleifenköpfe, Terme und Zeichenzeilen zum Zielbild aus Bausteinen einsetzen.
9. **Fehler finden** – Fehlerhafte Codezeile anklicken und die richtige Korrektur wählen.

## Bedienung & Einsatz

- Eigenständige Datei [index.html](index.html) ohne externe Abhängigkeiten (läuft offline per Doppelklick und über GitHub Pages).
- Nach einer falschen Antwort ist „Prüfen“ für 10 Sekunden gesperrt; unvollständige Eingaben lösen keine Sperre aus.
- Die Schritt-für-Schritt-Ablaufansicht steht erst nach dem Lösen der Aufgabe zur Verfügung.
- Mit hellem und dunklem Design (`vorlage/basis.css`) sowie zuschaltbarem Koordinatenraster und Maus-Koordinatenanzeige.
