# Trainer Folgen und Wachstum

Interaktive Übungsseite zu Folgen und Wachstumsvorgängen. Alle Aufgaben werden zufällig erzeugt, die Schülerinnen und Schüler können also beliebig viele Aufgaben bearbeiten.

Passend zur Einheit *Folgen und Wachstum* in IMP, Klasse 10 (ZPG-Blätter M04_fis 02–04d ohne `*`-Aufgaben: Folgen, arithmetische und geometrische Folgen, lineares, exponentielles, beschränktes und logistisches Wachstum), und zur Vorbereitung auf die Klassenarbeit. Dort wird auf Papier mit dem Taschenrechner gerechnet, ohne Tabellenkalkulation.

**Aufgabentypen**

1. Folge fortsetzen – Art bestimmen (arithmetisch, geometrisch, weder noch), d bzw. q angeben, ein späteres Glied wie a₁₂ berechnen; inkl. Quadrat-, Dreiecks-, alternierender Quadratzahlen und Folgen mit wachsenden Abständen; a_k exakt oder auf zwei Nachkommastellen gerundet; Rückmeldung zum Fehler „n statt n − 1 Schritte“ und zu vertauschtem Quotienten
2. Explizit oder rekursiv? – Vorschrift einordnen und die nächsten vier Glieder berechnen (Startwert(e) werden wie auf Blatt 02 bei *allen* Aufgaben angezeigt, auch bei expliziten; inkl. `a_n = c − 1/n`, `a_{n+1} = −a_n`, `a_n = a_{n−1} + d`, `a_n = c · q^n` und zwei Vorgängern)
3. Folgenvorschrift aufstellen – zu Folgengliedern oder Sachtexten (inkl. geometrischer Folgen mit wechselndem Vorzeichen, Taschengeld in Cent/Euro, Quadrat-, Dreiecks-, alternierenden Quadratzahlen, wachsenden Abständen und Fibonacci-artigen Folgen) die explizite und/oder rekursive Vorschrift selbst eingeben; bei Rekursion kann zwischen `a_{n+1} = …` und `a_n = …` umgeschaltet werden. Ob die Folge arithmetisch, geometrisch oder keins von beiden ist, steht nicht dabei. Geprüft wird inhaltlich über Testwerte, gleichwertige Terme gelten beide
4. Aus zwei Gliedern – a₁, d bzw. q und ein weiteres Glied einer arithmetischen bzw. geometrischen Folge bestimmen (inkl. Dezimalfaktoren wie 1,1, 0,8, 2,5 mit Rundungshinweis); bei geradem Abstand wird auch −q als gleichwertige Lösung akzeptiert
5. Wachstumsart erkennen – aus Sachtext (inkl. Zinsen vs. Zinseszins, Würfelspiel, Achilles & Schildkröte, Teich/Stausee, Abi-Scherz-Termin), Wertetabelle oder Schaubild; logistisches Wachstum kommt auf allen Stufen vor; logistische Tabellen reichen bis hinter den Wendepunkt, damit die Zuwächse erkennbar wieder kleiner werden; exponentielle Abnahme gilt auch als beschränktes Wachstum mit S = 0
6. Schaubild zuordnen – zur Vorschrift aus vier Schaubildern das passende wählen (Ersatz für „Skizziere den Verlauf“) oder umgekehrt zum Schaubild die Vorschrift; dazu angeben, wie sich die Änderung von Schritt zu Schritt entwickelt. Leicht: vier Wachstumsarten; mittel: falscher Startwert, falsche Schranke, Zu- und Abnahme; schwer: beschränktes Wachstum als `a · B(t) + b`. Nach dem Lösen erscheint das Schaubild mit eingezeichneter Schranke zum Vergleich mit der eigenen Skizze
7. Vorschrift aufstellen – aus einem Sachtext B(0), die Änderungsrate r(t) (Form wählen, Zahlen eintragen) und einen späteren Wert berechnen; inkl. Würfelspiel (k = 1/6), Halbwertszeit mit mehrtägigem Zeitschritt, Teich/Stausee, Verhulst-Modell und logistischem k aus B(1) (z. B. Hopfenpflanze mit cm/m-Umrechnung, Hitzefrei-Gerücht)
8. S und k bestimmen – aus S, B(0) und B(1) (beschränkt und logistisch), S aus k und zwei Werten, Würfelspiel, Spezialfall S = 0 (Achilles), Zufluss/Abfluss (Stausee/Teich), Vorschrift B(t + 1) = a · B(t) + b oder drei aufeinanderfolgenden Werten
9. Wann erstmals? – schrittweise rechnen, wann ein Wert erstmals über- oder unterschritten wird (inkl. logistisches Wachstum, relativer Schwellen wie „75 % der Schranke S“, Zeitschritte von 5 oder 10 Minuten und Vergleich zweier Folgen wie beim Taschengeld)
10. Beurteilen und begründen – Aussagen über ein Modell beurteilen, eine Wachstumsart begründen, S, k und Terme im Sachzusammenhang deuten, den größten Zuwachs beim logistischen Wachstum bestimmen, Änderungen am Modell beschreiben (z. B. Thermoskanne statt Tasse). Jede Stufe hat eigene Situationen mit zufälligen Zahlen; sie wiederholen sich erst, wenn alle dran waren

**Für alle Aufgabentypen**

- **Stufen** leicht / mittel / schwer: Zunahme, einfache Zahlen, Grundformen · negative Werte, Abnahme, Kommazahlen, Vergleiche · weite Abstände, Zeiteinheiten, k bestimmen, knifflige Texte.
- Schreibweisen wie auf den Blättern: Folgen beginnen bei a₁, Wachstumsfolgen bei B(0), B(t + 1) = B(t) + r(t), beschränkt r(t) = k · (S − B(t)), logistisch r(t) = k · B(t) · (S − B(t)). Bei rekursiven Folgen sind `a_{n+1} = …` und `a_n = …` gleichermaßen erlaubt.
- **Prüfen** ist nach einer falschen Antwort 10 Sekunden gesperrt (Dauer: `LOCK_SECONDS`). Unvollständige oder unlesbare Eingaben werden nicht gewertet. Die Rückmeldung nennt nur das erste falsche Feld. Nach zwei Fehlversuchen erscheint „Lösung zeigen“.
- Eingaben mit Komma oder Punkt, Brüche als `1/2`, Prozent als `20 %` oder `0,2`. Bei mehrdeutigen Eingaben wie `1.250` fragt der Trainer nach (1250 oder 1,25?), ohne zu werten.
- Bei „Beurteilen und begründen“ kann der Trainer keine freien Sätze bewerten. Man schreibt die Antwort zuerst auf Papier und wählt dann Urteil und Begründung aus. Alle Teile werden nur gemeinsam gewertet, die Rückmeldung sagt nicht, welcher Teil falsch ist. Danach steht eine Musterformulierung zum Vergleichen da.
- Gerundete Werte werden mit einer kleinen Toleranz akzeptiert (bei logistischem k aus B(1) ca. 1,5 %, bei k = 1/6 ca. 0,5 % relativ). Beim Aufstellen einer Wachstumsvorschrift muss der Bestand auf zwei Nachkommastellen stimmen, sonst ginge einfacher Zins als Zinseszins durch; ist er nur zu grob gerundet, kommt ein Hinweis ohne Wertung.
- Zahlenfelder, in denen negative Werte, Brüche oder Prozent vorkommen können, öffnen auf dem Handy die normale Tastatur, weil die Zahlentastatur des iPhones kein Minuszeichen hat.
- **Begriffe und Formeln** aufklappbar, mit Gegenüberstellung von Folge und Funktion sowie Übersicht aller vier Wachstumsarten.

Der Lernfortschritt (nur im ersten Versuch gelöste Aufgaben) wird nur im Browser gespeichert.

**Einsatz:** [index.html](index.html) im Browser öffnen, keine Installation nötig.
