# Gemeinsame Vorlage für Farben und Schriften

Die Farben und Schriften der Lernwerkzeuge stehen zentral in [`basis.css`](basis.css). Ein Skript kopiert sie in jedes angebundene Tool, damit jede `index.html` eigenständig bleibt und weiter per Doppelklick läuft.

## Farben ändern

1. [`basis.css`](basis.css) bearbeiten, z. B. `--accent` für die Knopf- und Reiterfarbe.
2. Im Hauptordner des Repositorys abgleichen:

   ```powershell
   node vorlage/abgleich.mjs
   ```

3. Ein paar Tools im Browser ansehen, dann committen.

Mit `node vorlage/abgleich.mjs --pruefen` lässt sich nur prüfen, ob alle Tools auf dem Stand der Vorlage sind. Dabei wird nichts geändert.

## Aufbau von basis.css

| Regel | gilt für |
|---|---|
| `:root` | alle Tools, hell |
| `.dunkel` | alle Tools im Dunkelmodus |
| `.fach-chemie`, `.fach-aes` … | Abweichungen eines Fachs, hell |
| `.fach-chemie.dunkel` … | Abweichungen eines Fachs im Dunkelmodus |

Die Namen der Variablen sind in allen Tools gleich: `--bg`, `--panel`, `--soft`, `--code-bg`, `--ink`, `--muted`, `--line`, `--accent`, `--accent-strong`, `--accent-soft`, `--ok`/`--err`/`--warn` jeweils mit `-soft` und `-ink`, `--sans`, `--mono`. Farben, die nur ein Tool braucht (Syntaxfarben, Leitungsfarben, Diagrammfarben), stehen weiter im Tool selbst.

## Tool anbinden

Ganz oben in den `<style>`-Block des Tools zwei Zeilen setzen und das Skript laufen lassen:

```css
/* basis: fach=chemie dunkel=ja */
/* basis: ende */
```

- `fach=…` ist optional und wählt die `.fach-…`-Regeln. Ohne Angabe gelten nur die allgemeinen Werte.
- `dunkel=ja` übernimmt die Werte für den Dunkelmodus. Er richtet sich nach der Systemeinstellung, oder nach `data-theme="dark"` bzw. `"light"` am `<html>`-Element, wenn das Tool einen Umschalter hat. `dunkel=nein` für Tools, deren übrige Gestaltung keinen Dunkelmodus kennt.

Das Skript schreibt alles zwischen den beiden Zeilen neu. Dort also nichts von Hand ändern. Eigene `:root`-Regeln des Tools folgen danach.

Noch nicht angebunden sind Tools mit eigener Farbwelt: TGA-Lernlabor, Zählschleife-Übungen, Metadaten-Detektiv, Wer liest mit? und der Internet-Simulator. Das Skript listet sie bei jedem Lauf auf.
