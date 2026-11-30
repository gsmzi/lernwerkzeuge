# Projekt-Regeln für KI-Assistenten

## 1. Allgemeine Prinzipien
Für alle Tools gelten die allgemeinen Prinzipien für Lerntools in [`.claude/skills/lernwerkzeuge-entwickeln/SKILL.md`](.claude/skills/lernwerkzeuge-entwickeln/SKILL.md) (u. a. Lösungen nicht erratbar, 10-s-Prüfsperre, Handy ohne waagerechtes Scrollen, Testen im Browser).

**Lies diese Datei vollständig, bevor du ein Tool baust, änderst oder testest.** Sie gilt auch, wenn du nicht Claude bist; der Ordner `.claude/` ist nur der Ablageort. Diese Datei hier ergänzt sie um die Konventionen dieses Repositorys.

## 2. Ablage und Veröffentlichung
- Ordner `<fach>/<thema>/<tool-name>/`: klein, ohne Umlaute, mit Bindestrichen. Das Tool liegt dort als `index.html`.
- Veröffentlicht wird über GitHub Pages unter https://gsmzi.github.io/lernwerkzeuge/. Jedes Tool muss dort und per Doppelklick laufen; Ausnahmen (z. B. Internet-Simulator mit Node-Server) stehen im README des Tools.
- Neues Tool: Schritte unter „Neues Tool hinzufügen“ in der [README.md](README.md) (README im Ordner, Zeile im Katalog, Karte in der Start-`index.html`).
- Farben und Schriften kommen aus [`vorlage/basis.css`](vorlage/basis.css). In den Tools steht der Block zwischen `/* basis: … */` und `/* basis: ende */`; ihn nie von Hand ändern, sondern `basis.css` bearbeiten und `node vorlage/abgleich.mjs` ausführen. Nur gemeinsame Variablennamen verwenden (`--panel`, `--err` usw., siehe [vorlage/README.md](vorlage/README.md)); Farben, die nur ein Tool braucht, stehen in einer eigenen `:root`-Regel nach dem Block. Schrift auf vollen Farbflächen ist `var(--on-accent)`, nie fest `#fff`, sonst ist der Dunkelmodus unlesbar. Neue Tools werden gleich angebunden.
- Die Trainer sind kompakt geschrieben (meist mit einer Hilfsfunktion `el(…)` zum Erzeugen von Elementen); beim Ändern den Stil der jeweiligen Datei übernehmen.

## 3. Muster im Repository
- Prüfsperre: Aussagenlogik- und Pixel-Trainer, in `count(ok)`, das bei jeder gewerteten Antwort läuft; `unlockCheck()` am Anfang von `newTask()`.
- Auswahlliste neben der Aufgabe: `.work.two` und `.lawpick` im Aussagenlogik-Trainer.
- Auffällige Stufenwahl mit Karten: for-Schleifen-Puzzle.

## 4. Regeln für einzelne Tools
Was nur für ein Tool gilt, steht in einer `AGENTS.md` im Ordner dieses Tools, z. B. die Prüfungsschwerpunkte 2027 in [`aes/pruefungsvorbereitung/aes-pruefungstrainer/AGENTS.md`](aes/pruefungsvorbereitung/aes-pruefungstrainer/AGENTS.md). Lies sie, bevor du an dem Tool arbeitest.

## 5. Testen
Im Browser über die `file://`-Adresse der `index.html` prüfen. Was die Tests umfassen, steht in SKILL.md.

## 6. Git & Urheberrecht
- Direkt auf `main` committen und pushen (siehe Abschnitt 7); von dort geht es über GitHub Pages online. Commit-Nachrichten auf Deutsch im Stil `Tool-Name: was sich geändert hat`.
- Ordner `docs/` (z. B. im AES-Prüfungstrainer) enthalten urheberrechtlich geschützte Unterlagen und sind in `.gitignore` hinterlegt. Sie dürfen unter keinen Umständen committet oder hochgeladen werden.

## 7. Synchronisation zwischen Rechnern (Git)

An diesem Repository wird auf mehreren Rechnern gearbeitet. Damit die Stände nicht auseinanderlaufen, gilt für jeden KI-Agenten, egal von welchem Hersteller oder Modell:

- **Vor Arbeitsbeginn** den aktuellen Stand holen: `git pull --ff-only`. Liegen lokale, uncommittete Änderungen vor, die nicht von dir stammen, nichts überschreiben, sondern den Nutzer fragen.
- **Nach jeder abgeschlossenen Änderung** committen und pushen (`git add -A`, `git commit`, `git push`), direkt auf dem aktuellen Branch. Commit-Nachrichten auf Deutsch und aussagekräftig.
- Lehnt GitHub den Push ab, weil dort ein neuerer Stand liegt: `git pull --rebase`, danach erneut pushen. Bei Konflikten nichts erzwingen (kein `--force`, kein `reset --hard`), sondern den Nutzer informieren.
- Vor jedem Commit prüfen, dass keine echten Personendaten, Schlüssel, Tokens oder Passwörter und nichts aus per `.gitignore` ausgeschlossenen Ordnern enthalten ist.
- Ist `github.com` nicht erreichbar (z. B. im Schulnetz), den Proxy aus den Windows-Interneteinstellungen als `HTTPS_PROXY` setzen.
- In Claude Code erledigt das ein Hook (`~/.claude/hooks/git-sync.ps1`) automatisch; für alle anderen Werkzeuge gilt diese Regel trotzdem.
