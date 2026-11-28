# Methoden-Trainer (Übergabeparameter und Rückgabewerte)

Interaktive Veranschaulichung und Übung zu eigenen Methoden in Processing/Java für IMP, Klasse 9 (Unterrichtseinheit *I02_alg – Algorithmen*). Ziel ist, dass die Lernenden nachvollziehen, was bei einem Methodenaufruf genau passiert.

## Die Idee (ohne Code)

Der Einstieg zeigt in animierten Bildergeschichten, was ein Methodenaufruf bedeutet: `setup()` ist eine Person mit beschrifteten Kästen (Variablen), eine Methode ist eine Maschine mit Einwürfen (Übergabeparameter) und einer Klappe (Rückgabewert). Werte wandern als Kopie-Zettel in die Einwürfe und als Ergebnis-Zettel zurück. Erst am Ende jeder Geschichte steht „So sieht das im Code aus“.

Geschichten: Auftrag mit Rückgabe, die Reihenfolge zählt, nur eine Kopie wird geändert (und ein Rückgabewert geht verloren), void als Maschine ohne Klappe, Anzeigen (`println`) ist nicht zurückgeben.

## Ablauf ansehen (Visualisierung)

Ein eingebauter Interpreter führt kleine Programme Schritt für Schritt aus (vor und zurück, Pfeiltasten, Abspielen). Für jede laufende Methode erscheint ein eigener **Kasten** mit ihren Variablen:

- Beim Aufruf werden zuerst die Werte in der Klammer bestimmt und dann als **Kopie** der Reihe nach in die Übergabeparameter gelegt.
- Der Aufrufer wartet (gestrichelt) an der Aufrufstelle.
- `return` beendet die Methode sofort, ihr Kasten wird gelöscht, und der **Rückgabewert ersetzt den Aufruf** in der wartenden Zeile (grün eingesetzt).
- Wird ein Rückgabewert nicht verwendet, weist das Tool darauf hin, dass er verloren geht.

Beispiele zu typischen Fehlvorstellungen: Werte werden kopiert, die Reihenfolge zählt (nicht die Namen), Parameter ändern ändert nicht das Original, Rückgabewert verwenden, `println` ist keine Rückgabe, `return` beendet die Methode, Methoden rufen Methoden auf, `zeichneQuadrat`/`farbwechsel` aus dem Unterricht (mit Zeichenfenster). Eigener Code kann ebenfalls Schritt für Schritt angesehen werden.

## Übungen (je Stufe leicht / mittel / schwer, zufällig erzeugt)

1. **Aufruf verfolgen**: Für einen markierten Aufruf die Werte der Übergabeparameter, den Rückgabewert und die Variablen in `setup()` danach eintragen. Fallen: vertauschte Variablennamen, veränderte Parameter, verlorene Rückgabewerte, Aufrufe in Aufrufen.
2. **Aufrufe prüfen**: Aufrufe einordnen (korrekt, Anzahl falsch, Typ falsch, Rückgabe passt nicht, Rückgabewert geht verloren).
3. **Methodenkopf ergänzen**: Rückgabetyp und Übergabeparameter zu gegebenem Rumpf und Aufrufen ergänzen. Geprüft wird durch Ausführen, gleichwertige Lösungen gelten.
4. **Methode schreiben**: Methode mit Rückgabewert programmieren, wird mit zufälligen Testwerten geprüft. Der eigene Code lässt sich im Ablauf ansehen.

## Hinweise

- Eigenständige Datei [index.html](index.html) ohne Abhängigkeiten, läuft offline per Doppelklick und über GitHub Pages.
- Nach einer falschen Antwort ist „Prüfen“ 10 Sekunden gesperrt. Rückmeldungen nennen nur den ersten falschen Bereich bzw. die Anzahl richtiger Zeilen. Die Ablaufansicht einer Aufgabe ist erst nach dem Lösen verfügbar.
- Unterstützt wird die im Unterricht verwendete Teilmenge: `int`, `boolean`, `void`, `if`/`else`, `while`, `for`, `return`, `println` sowie `size`, `fill`, `rect`, `ellipse`, `line` u. Ä.
- Inhaltlich angelehnt an die Unterrichtseinheit *I02_alg – Algorithmen* der ZPG IMP Baden-Württemberg (T. Schaller, M. Eisenmann, CC BY-NC-SA 3.0 DE). Diese Übungsseite steht unter derselben Lizenz.
