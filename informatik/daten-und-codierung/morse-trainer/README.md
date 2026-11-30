# Morse-Trainer

Übungen zum Lesen des Morse-Baums: Im Baum geht es bei jedem Punkt in die eine und bei jedem Strich in die andere Richtung, bis man beim Buchstaben ankommt.

**Stufe:** Kl. 6 (IuM), Thema Daten und Codierung

## Übungen

| Reiter | Was man tut | Leicht | Mittel | Schwer |
|---|---|---|---|---|
| Codieren | Buchstaben oder Wort vorgegeben, Code per Klick auf Punkt/Strich eingeben | Einzelne Buchstaben der oberen drei Ebenen, der eingegebene Weg leuchtet im Baum mit | Alle Buchstaben und kurze Wörter | Wörter mit 5–7 Buchstaben |
| Decodieren | Code vorgegeben, Buchstabe/Wort/Nachricht eintippen oder im Baum anklicken | Einzelne Buchstaben, obere Ebenen | Alle Buchstaben und kurze Wörter | Lange Wörter und Nachrichten (Wörter durch / getrennt) |
| Hören & Sehen | Signal als Ton und Lichtblitz abspielen, auf einem Notizzettel mitschreiben, Lösung eingeben | Langsam, einzelne Buchstaben (Notizen leuchten im Baum mit) | Mittleres Tempo, Buchstaben und Wörter mit 3 Buchstaben | Schneller, Wörter mit 4–6 Buchstaben |
| Baum ergänzen | Buchstaben mit ihrem Code in die Lücken des Baums setzen | 4 Lücken, obere Ebenen | 8 Lücken | 14 Lücken |
| Knobeln | Vier Aufgabenarten zum Weiterdenken, siehe unten | | | |

### Knobeln (Differenzierung für Schnelle)

Im Reiter „Knobeln“ gibt es vier Aufgabenarten, jeweils in drei Stufen:

- **Ohne Pausen:** Eine Zeichenfolge kam ohne Pausen an. Gesucht sind mehrere verschiedene Lesarten (z. B. `·−−·` = P, AN, WE, ETTE …). Auf „schwer“ dürfen die Lesarten höchstens 3 Buchstaben haben. Erkenntnis: Ohne Pausen ist Morsecode mehrdeutig.
- **Sendezeit:** Zeiteinheiten berechnen (Punkt 1, Strich 3, Pause im Buchstaben 1, zwischen Buchstaben 3, zwischen Wörtern 7), von einzelnen Buchstaben bis zu kurzen Nachrichten. Beispiel: SOS = 27.
- **Baumgröße:** Plätze pro Ebene und im ganzen Baum, Mindestzahl der Ebenen für eine bestimmte Zeichenzahl; auf „schwer“ für einen Geheimcode mit drei Zeichen (Zweier- und Dreierpotenzen).
- **Fehler finden:** In einem gemorsten Wort wurde genau ein Zeichen falsch übertragen; das gemeinte Wort ist gesucht. Das verfälschte Wort ist so gewählt, dass es erkennbar kein echtes Wort ist. Ein anderes echtes Wort, das durch einen einzigen Fehler entstanden sein kann, gilt ebenfalls als richtig.


Mit „Baum verdecken (aus dem Kopf)“ lassen sich Codieren, Decodieren und Hören & Sehen ohne Baum üben.

## Hinweise

- Auf breiten Bildschirmen steht der Baum neben der Aufgabe und liegt quer (Start links, Punkt nach oben, Strich nach unten), auf schmalen Bildschirmen unter der Aufgabe. Die Texte im Tool nennen jeweils die passende Richtung.
- Ä, Ö, Ü und CH stehen im Baum, kommen in den Aufgaben aber nicht vor. Ziffern und Satzzeichen (fünf und mehr Zeichen) fehlen.
- Nach einer falschen Antwort ist „Prüfen“ 10 Sekunden gesperrt. Die Rückmeldung nennt nur die erste falsche Stelle und wohin der eingegebene Code im Baum führt.
- Für die Trefferquote zählt pro Aufgabe der erste Prüfversuch; sie wird nur im Browser gespeichert.
- Tastatur: `.` Punkt, `-` Strich, Leertaste nächster Buchstabe, Rücktaste löschen, Enter prüfen.

**Einsatz:** [index.html](index.html) im Browser öffnen, keine Installation nötig.
