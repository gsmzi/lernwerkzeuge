# Palastnetzwerk · Internetsimulator

Digitale Fortsetzung des Rollenspiels „Netzwerk“ (Schlossnetzwerk): gleiche fünf Bereiche, gleiche Rollen, gleiche Verbindungen zwischen den Meistern. Alle Geräte der Klasse verbinden sich mit einem kleinen Server auf dem Lehrerrechner.

> **Hinweis:** Anders als die übrigen Tools in dieser Sammlung braucht der Simulator einen kleinen Node.js-Server auf dem Lehrerrechner. Er läuft deshalb nicht über GitHub Pages. Diesen Ordner herunterladen und wie unten beschrieben mit `npm start` starten.

## Zwei Phasen

| Phase | Klasse | Was passiert |
| --- | --- | --- |
| 1 · Netzwerkspiel | 6 | Das Netzwerkspiel in digital: Briefe mit Von · An · Text gehen an den eigenen Meister, Meister leiten jeden Brief von Hand an eine Person im Raum oder einen verbundenen Meister weiter. |
| 2 · Adressen | 8 | Jede Rolle hat eine Adresse `Router.Teilnehmer` (z. B. `2.74`). Die Meister sind Namensvermittler (wie DNS); die Weiterleitung übernimmt der Simulator (Routing). |

Die Teilnehmernummer wird beim Beitritt zufällig von **0 bis 100** vergeben und ist innerhalb des Raums eindeutig. Das gilt auch für die Meister: Namensvermittler haben keine feste Endnummer. Die Raumnummer vor dem Punkt bleibt erhalten. Beim Phasenwechsel bleibt die Adresse gleich; bei einem erneuten Beitritt wird sie neu ausgelost. Diese vereinfachten Modelladressen sind keine echten IP-Adressen.

Rollenkarten und Hinweise am Meistersymbol nennen die Rolle in Phase 1 „Meister“ bzw. „Meisterin“, erst in Phase 2 „Namensvermittler“ bzw. „Namensvermittlerin“. Auch der Rollenauftrag in der Lehrervorschau richtet sich nach der aktuellen Phase.

Die Schülerseite zeigt nur das Nötigste, Erklärungen kommen von der Lehrkraft vorab: oben Rolle und (in Phase 2) die eigene Adresse, darunter der eigene Auftrag und getrennt davon „Brief schreiben“ bzw. „Nachricht senden“, die wartenden Briefe, das Netz bzw. der eigene Raum und die eigenen Briefwege. Empfangene Briefe kann man in Phase 1 beantworten, ablegen oder an den Meister zurückgeben.

Der **Auftrag** steht in einem eigenen Bereich, getrennt vom Schreibformular. Alle können auch Nachrichten zu eigenen Themen senden, unabhängig vom Auftrag. In Phase 1 öffnet **Antworten** ein Antwortfeld direkt unter dem angekommenen Brief mit dem ursprünglichen Absender als Empfänger. Der Brief bleibt dabei sichtbar und wird erst abgelegt, wenn die Antwort erfolgreich an den eigenen Meister übergeben wurde. **Abbrechen** lässt den Brief im Eingang; ein Entwurf im Bereich „Brief schreiben“ bleibt erhalten.

### Aufträge

Jede Mitarbeiterin und jeder Mitarbeiter bekommt automatisch einen Auftrag mit einem Empfänger, der gerade online und erreichbar ist (Phase 1: über eine Kette von Meistern, Phase 2: beide Namensvermittler online). Bevorzugt werden Empfänger in anderen Räumen, und die Empfänger werden gleichmäßig verteilt. Damit entfällt die Rollenauswahl nach Klassengröße; nur die Meister sollten zuerst besetzt werden.

- **Auftrag erledigt:** Schülerinnen und Schüler markieren ihren Auftrag selbst als erledigt. Danach steht dort: „Du darfst jetzt eigene beliebige Nachrichten schreiben oder dir einen neuen Auftrag erzeugen lassen.“ Es folgt kein automatischer neuer Auftrag, auch nicht bei Änderungen im Netzwerk. Der Knopf **Neuen Auftrag erzeugen** holt auf Wunsch den nächsten Auftrag. Das ist frühestens 60 s nach der letzten Vergabe möglich (Countdown); **Auftrag erledigt** ist jederzeit nutzbar. Die Sperre prüft der Server; Neuladen hilft nicht.
- **Abwechslung und passende Rollen:** Themen wiederholen sich für eine Person erst, wenn alle für die aktuell erreichbaren Empfänger möglichen Themen aufgebraucht sind. Ein anderer Empfänger macht aus demselben Thema keinen neuen Auftrag. Zuckerschrift wird bei der Tortenverzierung angefragt, das Mischen von Teig bei Teigmischer oder Teigkneter.
- **Aufträge neu verteilen (Lehrkraft):** Sobald alle angemeldet sind, einmal drücken. Dann ist jede Person etwa gleich oft Empfänger.
- Fällt bei einem offenen Auftrag ein Empfänger oder ein Meister weg, bekommen die Betroffenen automatisch einen neuen Auftrag. Erledigte Aufträge bleiben erledigt.
- **Rahmengeschichte:** Heute Abend feiert der König Geburtstag. Die Aufträge drehen sich um kleine Pannen, verrückte Wünsche und Entscheidungen bei der Vorbereitung. Ein kurzer Satz pro Nachricht genügt; Antworten zur Festgeschichte dürfen erfunden werden. Dieser Hinweis steht in beiden Phasen direkt auf der Schülerseite. Adressen werden weiterhin korrekt bei den Namensvermittlern erfragt.
- **Kurzer Austausch:** Je drei der acht Aufträge pro Bereich bitten ausdrücklich darum, die Antwort abzuwarten und darauf kurz zu reagieren, etwa mit einer Entscheidung, einem Dank oder einem Ersatzwunsch. Auch dabei genügt pro Nachricht ein Satz.
- **Goldener Löffel:** In jedem Bereich gibt es einen Auftrag zum verschwundenen goldenen Löffel des Königs. Am Ende kann die Klasse die erfundenen Fundmeldungen und Gerüchte sammeln; es gibt keine vorgegebene Krimi-Lösung.

### Steuerung

- **Rollenansicht für die Besprechung (beide Phasen):** In der localhost-Lehreransicht oben die gewünschte angemeldete Rolle auswählen und **Ansicht zeigen** drücken. Derselbe Knopf steht auch bei jeder Person unter „Teilnehmende“. Die Großansicht zeigt die Bereiche der Schülerseite mit Auftrag, Briefen und Briefwegen bzw. Nachrichten und der passenden Netzansicht – auch für Meisterrollen. Oben lässt sich direkt zu einer anderen Rolle wechseln; **Zur Lehreransicht** oder **Esc** schließt die Ansicht. Die Anzeige aktualisiert sich live und ist nur zum Ansehen: Es werden keine Briefe gesendet, abgelegt oder weitergeleitet. Ungesendete Entwürfe und persönliche Lesemarkierungen bleiben auf dem Schülergerät und werden nicht übertragen. Für die Besprechung die Schülergeräte angemeldet lassen. Mit **Pause** vor dem Öffnen lässt sich das Senden und Weiterleiten für die gemeinsame Auswertung anhalten.
- Die Lehrkraft schaltet die Phase für alle Geräte gleichzeitig um. Rollen bleiben erhalten.
- **Rolle freigeben:** In der Lehreransicht unter `http://localhost` steht bei jeder Person in „Teilnehmende“ ein Knopf **Rolle freigeben**. Damit lässt sich auch eine nach einem Verbindungsabbruch festhängende Anmeldung beenden, ohne die ganze Runde zurückzusetzen. Die Rolle ist sofort wieder frei. Auf dem Schülergerät **Rollenliste öffnen** bzw. **Liste aktualisieren** drücken und die Rolle erneut wählen. Beim erneuten Beitritt wird eine neue Adresse ausgelost; bisherige Briefe werden nicht auf die neue Anmeldung übertragen.
- **Pause / Fortsetzen:** In der Pause sind Senden und Weiterleiten auf dem Server gesperrt, Lesen bleibt möglich. Mit „Fortsetzen“ wird die Simulation wieder freigegeben. Ob gesprochen werden darf, regelt die Lehrkraft mündlich.
- Die aufklappbare **Unterrichtshilfe** zeigt einen Gesprächsimpuls und fehlende Meister bzw. unbesetzte Auftragsziele.
- `npm test` prüft den Auftragsgenerator mit vielen tausend Vergaben, passende Empfängerrollen, Themenabwechslung, Erledigen und erneutes Anfordern sowie beide Phasen, Weiterleiten, Antworten, Ablegen, adressierte Zustellung, die Pause und das Freigeben und erneute Belegen von Rollen (Node.js 22 oder neuer).

## Was ist npm?

`npm` steht für „Node Package Manager“. Es ist ein Kommandozeilenprogramm, das normalerweise zusammen mit **Node.js** installiert wird. In diesem Projekt wird npm nur verwendet, um den Simulationsserver mit `npm start` zu starten. Zusätzliche Pakete müssen für dieses Projekt nicht installiert werden.

### Node.js und npm unter Windows installieren

1. Die offizielle Node.js-Webseite öffnen: <https://nodejs.org/>
2. Die **LTS-Version** herunterladen und den Installationsassistenten mit den Standardeinstellungen durchführen.
3. Danach PowerShell oder die Eingabeaufforderung neu öffnen.
4. Die Installation prüfen:

```text
node --version
npm --version
```

Wenn beide Befehle eine Versionsnummer anzeigen, sind Node.js und npm einsatzbereit. Falls Windows meldet, dass `node` oder `npm` nicht gefunden wurde, muss das Terminal nach der Installation neu geöffnet werden.

Beim ersten Start kann die Windows-Firewall fragen, ob Node.js Netzwerkzugriff erhalten darf. Dieser Zugriff muss für **private Netzwerke** zugelassen werden, damit die Schülergeräte im Klassenraum den Server erreichen können. Den Zugriff für öffentliche Netzwerke sollte man nicht freigeben.

## Start im Klassenraum

Voraussetzung ist Node.js 18 oder neuer. Im Projektordner:

```text
npm start
```

Die Anwendung versucht standardmäßig, Port 80 zu verwenden. Wenn dieser Port bereits belegt ist oder nicht geöffnet werden darf, verwendet sie automatisch Port 8080. Ein anderer Port kann mit `PORT=8080 npm start` festgelegt werden.

Auf dem Lehrerrechner wird im Browser `http://localhost` geöffnet. Der Server erkennt `localhost` automatisch und zeigt die Lehreransicht. Dort stehen der Schüler-Link und ein Link zur Schüler-Anleitung inklusive erkannter LAN-IP. Wenn der Rechner mehrere Netzwerkkarten besitzt, werden alle gefundenen Adressen angezeigt und die richtige LAN-IP kann im Feld **LAN-IP oder Rechnername** eingetragen werden.

Im Live-Monitor kann die Lehrkraft die gewünschte Adresse aus einem Dropdown auswählen. Die Auswahl wird in der laufenden Runde gespeichert und anschließend auch auf der Schülerseite sowie in der Schüler-Anleitung verwendet.

Die Schülergeräte öffnen den angezeigten Schüler-Link, zum Beispiel `http://192.168.178.25`. Die Schülerseite zeigt direkt die noch freien Rollen als anklickbare Namen. Raumcodes und manuelle Namenseingaben sind nicht erforderlich. Eine Webseite kann die IP-Adresse des Servers nicht selbst zuverlässig erraten; sie kennt nur die Adresse, unter der sie geöffnet wurde. Deshalb ist die IP-Auswahl auf der Lehrerseite absichtlich editierbar.

Falls die Windows-Firewall beim ersten Start fragt, muss der Zugriff im privaten Netzwerk erlaubt werden. Port 80 ist bequem, kann aber durch IIS, Skype, andere Webserver oder Sicherheitssoftware belegt sein. Der automatische Fallback auf Port 8080 ist deshalb absichtlich eingebaut.

## Unterrichtsablauf

1. Lehrkraft: `http://localhost` öffnen und den angezeigten Schüler-Link weitergeben.
2. Schülerinnen und Schüler klicken ihre Rollenkarte an. Zuerst die fünf Meisterrollen besetzen.
3. Phase 1 (Kl. 6): Mitarbeitende schreiben Briefe an ihren Meister, Meister leiten von Hand weiter. Alle sehen das ganze Netz mit wartenden Briefen, aber nicht, welcher Weg richtig wäre.
4. Phase 2 (Kl. 8): Mitarbeitende fragen ihren Namensvermittler nach der Zieladresse und senden dann an diese Adresse. Sie sehen nur ihren eigenen Raum; Namensvermittler sehen zusätzlich die anderen Namensvermittler mit Adresse.

Der Server speichert nur die aktuelle Runde im Arbeitsspeicher; beim Neustart ist sie leer.
