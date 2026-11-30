# Methoden-Trainer (Übergabeparameter und Rückgabewerte)

Interaktive Veranschaulichung und Übung zu eigenen Methoden in Processing/Java für IMP, Klasse 9 (Unterrichtseinheit *I02_alg – Algorithmen*). Ziel ist, dass die Lernenden nachvollziehen, was bei einem Methodenaufruf genau passiert.

## Der Lernweg beim ersten Besuch

1. **Am Bild verstehen.** Die Bildergeschichte zu `verdopple` startet mit einem Beobachtungsauftrag. „Weitere Beispiele“ öffnet die freiwilligen Vertiefungen.
2. **Im Code verfolgen.** „Im Programm verfolgen“ öffnet denselben Aufruf im Interpreter. Am Ende führt „Jetzt selbst einen Aufruf verfolgen“ zur ersten leichten Aufgabe.
3. **Selbst ausprobieren.** Nach jeder richtigen Lösung führt eine Schaltfläche zum nächsten Aufgabentyp: Aufruf verfolgen → Aufrufe prüfen → Methodenkopf ergänzen → Methode schreiben. Jeder Typ lässt sich auch wiederholen.

Die Bereichswahl zeigt den aktuellen Schritt von sechs an. Über „Bereich wechseln“ sind alle sechs Bereiche jederzeit direkt erreichbar. Im freien Üben lässt sich die Schwierigkeit wie gewohnt wählen.

## Die Idee: vom Bild zum Code

Auf breiten Bildschirmen stehen Erklärung, Vorhersage und Navigation rechts neben dem Bild. Auf schmalen Bildschirmen folgen sie unter dem Bild. Die Bildhöhe bleibt beim Weiterblättern innerhalb einer Geschichte gleich.

Die Maschine `verdopple` bekommt eine Kopie des Preises. Vor der Rückgabe tragen die Lernenden ihre Vorhersage für die Kästen `preis` und `ergebnis` ein. Jede vollständige Vermutung führt weiter. Beim Ablegen der Antwort können sie ihre Vorhersage mit den Kästen vergleichen.

Drei Bilder verbinden den Auftrag mit der Codezeile `int ergebnis = verdopple(preis);`. Die Markierung zeigt, wo der Wert gelesen wird, wie der Rückgabewert den Aufruf ersetzt und wo er gespeichert wird. Anschließend lässt sich dasselbe Programm im Interpreter verfolgen.

Vier frei wählbare Vertiefungen haben eigene Vorhersagen zur Reihenfolge der Übergabeparameter, zum Ändern einer Kopie, zur Rückgabe bei `void` und zum Unterschied zwischen Konsolenausgabe und Rückgabe. Beim Vergleich erklärt der Trainer für jedes abweichende Feld kurz, wie der tatsächliche Wert zustande kommt. Die Vorhersagen sind unbewertet.

Auf breiten Bildschirmen stehen Programm oder Auftrag neben der Eingabe. Beim Einordnen der Aufrufe ist jeweils eine Zeile mit ihren Antwortmöglichkeiten sichtbar. Vor dem Prüfen lassen sich alle Einordnungen nochmals durchgehen. Aus dem Ablauf einer Übung führt „Zurück zu meiner Aufgabe“ zur gleichen Aufgabe mit den bisherigen Eingaben.

## Ablauf ansehen (Visualisierung)

Ein eingebauter Interpreter führt kleine Programme Schritt für Schritt aus (vor und zurück, Pfeiltasten, Abspielen). Für jede laufende Methode erscheint ein eigener **Kasten** mit ihren Variablen:

- Beim Aufruf werden zuerst die Werte in der Klammer bestimmt und dann als **Kopie** der Reihe nach in die Übergabeparameter gelegt.
- Der Aufrufer wartet (gestrichelt) an der Aufrufstelle.
- `return` beendet die Methode sofort, ihr Kasten wird gelöscht, und der **Rückgabewert ersetzt den Aufruf** in der wartenden Zeile (grün eingesetzt).
- Wird ein Rückgabewert nicht verwendet, weist das Tool darauf hin, dass er verloren geht.

Beispiele zu typischen Fehlvorstellungen: Werte werden kopiert, die Reihenfolge zählt (nicht die Namen), Parameter ändern ändert nicht das Original, Rückgabewert verwenden, `println` ist keine Rückgabe, `return` beendet die Methode, Methoden rufen Methoden auf, `zeichneQuadrat`/`farbwechsel` aus dem Unterricht (mit Zeichenfenster). Eigener Code kann ebenfalls Schritt für Schritt angesehen werden.

## Übungen (je Stufe leicht / mittel / schwer, zufällig erzeugt)

1. **Aufruf verfolgen**: Drei nummerierte Fragen im Aufrufkasten führen durch die Übergabe, die Rückgabe und die Werte in `setup()` nach der markierten Zeile. Sie nennen die Parameter, die Methode und die Variablen aus der jeweiligen Aufgabe. Bei einer vollständigen falschen Antwort erscheint ein Denkhinweis direkt am ersten Abschnitt mit einem Fehler. Fallen: vertauschte Variablennamen, veränderte Parameter, verlorene Rückgabewerte, Aufrufe in Aufrufen.
2. **Aufrufe prüfen**: Aufrufe einordnen (korrekt, Anzahl falsch, Typ falsch, Rückgabe passt nicht, Rückgabewert geht verloren).
3. **Methodenkopf ergänzen**: Rückgabetyp und Übergabeparameter zu gegebenem Rumpf und Aufrufen ergänzen. Geprüft wird durch Ausführen, gleichwertige Lösungen gelten.
4. **Methode schreiben**: Methode mit Rückgabewert programmieren, wird mit zufälligen Testwerten geprüft. Der eigene Code lässt sich im Ablauf ansehen.

## Hinweise

- Eigenständige Datei [index.html](index.html) ohne Abhängigkeiten, läuft offline per Doppelklick und über GitHub Pages.
- Nach einer falschen Antwort ist „Prüfen“ 10 Sekunden gesperrt. Rückmeldungen nennen nur den ersten falschen Bereich bzw. die Anzahl richtiger Zeilen. Die Ablaufansicht einer Aufgabe ist erst nach dem Lösen verfügbar.
- Unterstützt wird die im Unterricht verwendete Teilmenge: `int`, `boolean`, `void`, `if`/`else`, `while`, `for`, `return`, `println` sowie `size`, `fill`, `rect`, `ellipse`, `line` u. Ä.
- Inhaltlich angelehnt an die Unterrichtseinheit *I02_alg – Algorithmen* der ZPG IMP Baden-Württemberg (T. Schaller, M. Eisenmann, CC BY-NC-SA 3.0 DE). Diese Übungsseite steht unter derselben Lizenz.

Bei `summeBis` werden auch negative Eingaben geprüft. Bei `summeBis` und `potenz` muss eine Schleife zum Einsatz kommen.
