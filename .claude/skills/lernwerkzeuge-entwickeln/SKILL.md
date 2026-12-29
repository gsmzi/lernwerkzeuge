---
name: lernwerkzeuge-entwickeln
description: Allgemeine Prinzipien für interaktive Lerntools, mit denen Schülerinnen und Schüler selbstständig üben (Trainer, Quiz, Simulationen, Visualisierungen im Browser), unabhängig von Fach und Projekt. Immer nutzen, wenn ein solches Tool neu gebaut, geändert, erweitert oder getestet wird, auch bei kleinen Wünschen zu Layout, Rückmeldung, Aufgabengenerator, Prüfen-Button, Stufen oder Schreibweisen, und auch wenn das Wort „Tool“ nicht fällt (z. B. „beim Pixel-Trainer sollte …“, „im Flipflop fehlt …“). Nicht für Arbeitsblätter oder Klausuren, dafür gibt es unterrichtsmaterial-zimmer und klausurerstellung.
---

# Lernwerkzeuge entwickeln

Die Tools werden von Schülerinnen und Schülern selbstständig genutzt, meist zur Vorbereitung auf eine Klassenarbeit oder Prüfung auf Papier. Ein Tool ist dann gut, wenn man nur durch Nachdenken ans Ziel kommt. Alle Regeln unten folgen daraus.

Die Regeln stammen aus Rückmeldungen von M. Zimmer und von Lernenden. Sie gelten für jedes Fach und jedes Projekt. Konventionen eines Projekts (Ablage, Katalog, Git) stehen in dessen `AGENTS.md` oder README; Regeln, die nur für ein Tool gelten, in einer `AGENTS.md` im Ordner des Tools. Vor der Arbeit beide nachsehen.

Bestehende Tools erfüllen nicht alle Regeln. Bei einer Änderung das Gewünschte umsetzen und auf andere Tools mit demselben Problem hinweisen, sie aber nicht ungefragt mitändern.

## Lösungen dürfen nicht erratbar sein

Vor dem Fertigstellen fragen: Wie käme jemand ohne Nachdenken zur Lösung? Typische Schlupflöcher:

- **Durchklicken:** Nach einer falschen Antwort ist „Prüfen“ 10 Sekunden gesperrt, mit Countdown auf dem Button. Muster siehe unten.
- **Rückmeldung verrät die Lösung:** Wenn jede falsche Zelle rot wird, reicht es, überall 1 einzutragen und die roten Zellen umzudrehen. Daher so grob wie möglich zurückmelden, z. B. nur die erste falsche Spalte nennen. Die Rückmeldung soll trotzdem helfen und sagen, wo man weiterdenken muss.
- **Unvollständige Eingaben:** Sie werden weder gewertet noch gefärbt und lösen keine Sperre aus. Es kommt nur ein Hinweis wie „Es sind noch 15 Zellen leer.“ Färbung vor dieser Prüfung ist ein Leck, weil es ohne Sperre Teilergebnisse verrät.
- **Hilfen im Aufgabenmodus:** Animationen oder Anzeigen, die das Ergebnis zeigen, sind dort klar gesperrt. Gesperrtes nennt den Grund oder die Restzeit, sonst wirkt es wie ein Fehler.
- **Selbst bestimmen statt ablesen:** Was geübt werden soll, wird abgefragt und nicht vorgegeben, auch nicht in der Rückmeldung zum vorigen Schritt. Auf Stufe schwer darf mehr selbst bestimmt werden als auf leicht.
- **Aufbau der Aufgabe verrät die Lösung:** Schon die Auswahl der Felder darf nichts zeigen, z. B. welche Atome sich ändern. Auf Stufe schwer kommen deshalb Ablenker dazu.
- **Auswahlmöglichkeiten:** Keine doppelten Optionen (auch keine, die nur gleich aussehen), und die Reihenfolge verrät nichts. Auch die Länge verrät nichts: Die richtige Antwort wird leicht die längste, weil sie genau formuliert ist. Falsche Antworten deshalb ähnlich lang und genau schreiben und im Massentest zählen, wie oft die richtige die längste ist (bei vier Optionen etwa ein Viertel).

Punkte zählen nur beim ersten Versuch.

## Sperre von „Prüfen“

Die Sperre gehört an die Stelle, an der eine falsche Antwort gewertet wird, und gilt für alle Aufgabentypen.

```js
const LOCK_SECONDS = 10;
let lockTimer = null;
function unlockCheck() { clearInterval(lockTimer); const b = $('#check'); b.disabled = false; b.textContent = 'Prüfen'; }
function lockCheck() {
  unlockCheck();
  const b = $('#check'); let left = LOCK_SECONDS;
  const show = () => { b.textContent = `Prüfen (${left} s)`; };
  b.disabled = true; show();
  lockTimer = setInterval(() => { if (--left > 0) show(); else unlockCheck(); }, 1000);
}
```

Dazu `if (!ok) lockCheck();` beim Werten, `unlockCheck();` beim Erzeugen einer neuen Aufgabe (dann hätte das Warten keinen Zweck) und `button:disabled{opacity:.55;cursor:not-allowed}` im CSS. Tipp und Eingaben bleiben während der Sperre bedienbar.

## Bedienung

- **Die Aufgabe bleibt beim Antworten sichtbar.** Keine aufklappenden Menüs mit vielen Einträgen, denn sie legen sich über die Aufgabe. Längere Auswahlen stehen als feste Liste daneben: auf breiten Bildschirmen zwei Spalten, schmal untereinander mit eigenem Scrollbereich.
- **Die Zahlentastatur (`inputmode="decimal"` oder `"numeric"`) gibt es nur bei Feldern, die nie negativ sind.** Auf dem iPhone fehlen ihr Minuszeichen, `/` und `%`, bei `numeric` auch das Komma; negative Lösungen lassen sich dort nicht eintippen. Kann ein Feld in irgendeiner Aufgabe negativ sein oder einen Bruch oder Prozent verlangen, bekommt es immer `inputmode="text"`. Würde man nur bei negativen Lösungen umschalten, verriete die Tastatur das Vorzeichen.
- Desktop und Handy müssen beide funktionieren, ohne waagerechtes Scrollen der Seite. Lange Terme und Formeln dürfen in schmalen Spalten umbrechen. Grid-Spalten mit `minmax(0,1fr)` und `min-width:0` anlegen, denn `1fr` wird nicht schmaler als der Inhalt; breite Teile scrollen in ihrem eigenen Panel.
- Bewährter Aufbau eines Trainers: Reiter für Aufgabentypen, Stufen leicht / mittel / schwer, Aufgabe, Knöpfe „Prüfen“, „Tipp“, „Neue Aufgabe“, Rückmeldung, aufklappbare Begriffe. Abweichende Namen in bestehenden Tools nicht ungefragt vereinheitlichen.
- **Die Stufenwahl muss auffallen,** z. B. als eigener Block mit Karten direkt über der Aufgabe. Einen kleinen Umschalter in der Kopfzeile haben alle Lernenden einer Klasse übersehen.
- Bei festen Aufgabensätzen bekommt jede Stufe eigene Aufgaben, damit man die Stufen nacheinander lösen kann.
- Löschende Knöpfe (Leeren, Zurücksetzen) stehen weit weg von oft benutzten Knöpfen, weil sie sonst versehentlich getroffen werden.
- Fortschritt und Punkte nur im Browser (`localStorage`, Zugriffe in `try/catch`), keine Konten und keine Server.
- Dunkelmodus über CSS-Variablen.

## Fachliche Schreibweisen

Das Tool richtet sich nach dem Unterricht und der Klassenarbeit, nicht nach der üblichsten Schreibweise. Bei Abweichungen nachfragen.

- Nummerierungen, Namen und Symbole wie in den Unterlagen der Klasse.
- **Bilder aus dem Unterricht übernehmen und in Prüffragen übersetzen.** Gibt es im Unterricht ein anschauliches Modell (z. B. Methode als Maschine mit Trichtern und Klappe), führt das Tool die Fachbegriffe daran ein. Die Aufgaben fragen dann in der Sprache dieses Bildes, Schritt für Schritt („Passt die Anzahl der Werte zur Anzahl der Trichter?“), statt nur abstrakte Kategorien zur Auswahl zu stellen. Mit Kategorien allein haben Lernende geraten; erst übersetzt in die Fragen zum Bild haben sie die Aufgabe verstanden.
- Keine zwei Vorzeichen oder Negationen ohne Klammer hintereinander: `¬(¬a)` statt `¬¬a`, wie in Mathe bei zwei Minuszeichen.
- Im gezeigten Code steht `i=i+2` und `i=i-2`, nicht `i+=2` und `i-=2`; diese Kurzform ist im Unterricht nicht erwünscht. `i++` bleibt erlaubt.
- Eingaben von Lernenden dürfen großzügiger sein als die Ausgabe des Tools.
- Was nicht Inhalt der Klassenarbeit ist, wird als solches gekennzeichnet.
- Texte auf Deutsch mit echten Umlauten, die Lernenden werden geduzt, Rückmeldungen sind sachlich und ermutigend.
- Aufgaben werden nach Möglichkeit zufällig erzeugt. Antworten werden inhaltlich geprüft (alle Belegungen, Ausführen des Codes, Vergleich des Ergebnisses), nicht per Textvergleich. Gleichwertige Lösungen gelten als richtig.

## Technik

- Standard ist eine eigenständige HTML-Datei ohne Abhängigkeiten und ohne Build-Schritt. Sie läuft per Doppelklick, offline und auf einfachem Webspace. Ausnahmen begründen und im README des Tools nennen.
- Keine gemeinsamen Skripte zwischen Tools; wiederkehrende Muster werden kopiert, damit jedes Tool allein weitergegeben werden kann.
- Beim Ändern den Stil der Datei übernehmen.
- Ändert sich das Verhalten für Lernende, die README des Tools mitpflegen. Material nach fremden Vorlagen nennt Quelle und Lizenz.

## Testen

Vor dem Abschluss im Browser prüfen, nicht nur den Code lesen:

- Zufällige Aufgaben per JavaScript in Masse erzeugen (einige hundert, alle Aufgabentypen und Stufen) und auf Fehler, Überlauf und unerwünschte Ausgaben wie `null` oder `undefined` durchsuchen. Die längsten Aufgaben zeigen sich meist erst auf Stufe schwer.
- Die Wege durchspielen: leer, unvollständig, falsch, richtig, neue Aufgabe, Wechsel von Stufe und Aufgabentyp.
- Desktop-Breite und Handy-Breite ansehen, Konsole auf Fehler prüfen.
- Im Abschlussbericht sagen, was tatsächlich getestet wurde und was nicht.

## Skill pflegen

Kommt eine neue Rückmeldung mit allgemeiner Bedeutung für Lerntools, dem Nutzer vorschlagen, sie hier als kurze Regel mit Begründung aufzunehmen. Was nur für ein Projekt oder ein Tool gilt, gehört nicht hierher, sondern in dessen `AGENTS.md`.
