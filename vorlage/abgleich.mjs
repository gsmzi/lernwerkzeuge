#!/usr/bin/env node
// Überträgt die Farben und Schriften aus vorlage/basis.css in alle angebundenen Tools.
//
//   node vorlage/abgleich.mjs            Tools aktualisieren
//   node vorlage/abgleich.mjs --pruefen  nur prüfen, ob alle Tools aktuell sind (Exit-Code 1, wenn nicht)
//
// Angebunden ist ein Tool, wenn sein <style> diesen Block enthält:
//   /* basis: fach=chemie dunkel=ja */
//   /* basis: ende */
// fach=…   optional, wählt die .fach-…-Regeln aus basis.css
// dunkel=… ja: Dunkelmodus nach Systemeinstellung bzw. data-theme="dark"; nein: nur hell
// Alles dazwischen schreibt das Skript neu. Jedes Tool bleibt eine eigenständige Datei.

import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HIER = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HIER, '..');
const VORLAGE = join(HIER, 'basis.css');
const NUR_PRUEFEN = process.argv.includes('--pruefen');
const HINWEIS = 'aus vorlage/basis.css – nicht hier ändern, sondern dort und dann: node vorlage/abgleich.mjs';
const BLOCK = /^([ \t]*)\/\* basis:(?! ende)([^|*]*)(?:\|[^*]*)?\*\/[\s\S]*?\/\* basis: ende \*\//gm;

function teileDeklarationen(cssBlock) {
  const out = [];
  let cur = '', quote = '', paren = 0;
  for (let i = 0; i < cssBlock.length; i++) {
    const ch = cssBlock[i];
    if (quote) {
      if (ch === quote && cssBlock[i - 1] !== '\\') quote = '';
      cur += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
    } else if (ch === '(') {
      paren++;
      cur += ch;
    } else if (ch === ')' && paren > 0) {
      paren--;
      cur += ch;
    } else if (ch === ';' && paren === 0) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) out.push(cur);
  return out;
}

// ---- Vorlage lesen ----
function leseVorlage() {
  const css = readFileSync(VORLAGE, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const teile = {};                       // { '': {hell, dunkel}, chemie: {hell, dunkel}, … }
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m, m2;
  while ((m = re.exec(css))) {
    const sel = m[1].trim();
    let fach, art;
    if (sel === ':root') [fach, art] = ['', 'hell'];
    else if (sel === '.dunkel') [fach, art] = ['', 'dunkel'];
    else if ((m2 = /^\.fach-([a-z0-9-]+)(\.dunkel)?$/.exec(sel))) [fach, art] = [m2[1], m2[2] ? 'dunkel' : 'hell'];
    else throw new Error(`basis.css: unbekannter Selektor „${sel}“ (erlaubt: :root, .dunkel, .fach-name, .fach-name.dunkel)`);
    const ziel = ((teile[fach] ??= { hell: new Map(), dunkel: new Map() })[art]);
    for (const d of teileDeklarationen(m[2])) {
      const i = d.indexOf(':');
      if (i < 0) { if (d.trim()) throw new Error(`basis.css: Zeile „${d.trim()}“ ist keine Angabe der Form --name: wert`); continue; }
      const name = d.slice(0, i).trim(), wert = d.slice(i + 1).trim().replace(/\s+/g, ' ');
      if (!/^--[a-z0-9-]+$/.test(name)) throw new Error(`basis.css: „${name}“ ist keine CSS-Variable (muss mit -- beginnen)`);
      ziel.set(name, wert);
    }
  }
  if (!teile['']) throw new Error('basis.css: Regel :root fehlt');
  return teile;
}

const decl = map => [...map].map(([k, v]) => `${k}:${v}`).join(';');

function erzeugeBlock(teile, optionen, einzug, nl) {
  const { fach = '', dunkel = 'nein' } = optionen;
  if (fach && !teile[fach]) throw new Error(`Fach „${fach}“ gibt es in basis.css nicht (.fach-${fach} anlegen)`);
  const hell = new Map([...teile[''].hell, ...(fach ? teile[fach].hell : [])]);
  const zeilen = [`/* basis:${fach ? ` fach=${fach}` : ''} dunkel=${dunkel} | ${HINWEIS} */`, `:root{${decl(hell)}}`];
  if (dunkel === 'ja') {
    const dk = new Map([...teile[''].dunkel, ...(fach ? teile[fach].dunkel : [])]);
    zeilen.push(`@media (prefers-color-scheme:dark){:root:where(:not([data-theme="light"])){${decl(dk)}}}`,
                `:root:where([data-theme="dark"]){${decl(dk)}}`);
  }
  zeilen.push('/* basis: ende */');
  return zeilen.map(z => einzug + z).join(nl);
}

function leseOptionen(text) {
  const o = {};
  for (const t of text.trim().split(/\s+/).filter(Boolean)) {
    const [k, v] = t.split('=');
    if (!['fach', 'dunkel'].includes(k) || v === undefined) throw new Error(`unbekannte Angabe „${t}“ im basis-Block`);
    if (k === 'dunkel' && !['ja', 'nein'].includes(v)) throw new Error('dunkel= muss ja oder nein sein');
    o[k] = v;
  }
  return o;
}

// ---- HTML-Dateien finden ----
function htmlDateien(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || ['node_modules', 'docs', 'vorlage'].includes(e.name)) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) htmlDateien(p, out);
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

// ---- Warnung: Werte, die im Dunkelmodus fehlen ----
function pruefeVorlage(teile) {
  for (const [fach, t] of Object.entries(teile))
    for (const k of t.hell.keys())
      if (!k.match(/^--(sans|mono)$/) && !t.dunkel.has(k))
        console.warn(`Hinweis: ${k} ist für ${fach ? `.fach-${fach}` : ':root'} hell gesetzt, aber nicht in ${fach ? `.fach-${fach}.dunkel` : '.dunkel'}.`);
}

// ---- Abgleich ----
let teile;
try { teile = leseVorlage(); } catch (e) { console.error(e.message); process.exit(2); }
pruefeVorlage(teile);

const geaendert = [], aktuell = [], ohne = [], fehler = [];
for (const datei of htmlDateien(ROOT).sort()) {
  const rel = relative(ROOT, datei).replace(/\\/g, '/');
  const alt = readFileSync(datei, 'utf8');
  const nl = alt.includes('\r\n') ? '\r\n' : '\n';
  let treffer = 0;
  try {
    const neu = alt.replace(BLOCK, (_, einzug, opt) => { treffer++; return erzeugeBlock(teile, leseOptionen(opt), einzug, nl); });
    if (!treffer) {
      if (/\/\*\s*basis:/i.test(alt)) {
        fehler.push(`${rel}: unvollständiger oder ungültiger basis-Block (Start-/Ende-Marker prüfen)`);
      } else {
        ohne.push(rel);
      }
      continue;
    }
    if (treffer > 1) {
      fehler.push(`${rel}: mehr als ein basis-Block (${treffer} gefunden)`);
      continue;
    }
    if (neu === alt) { aktuell.push(rel); continue; }
    geaendert.push(rel);
    if (!NUR_PRUEFEN) writeFileSync(datei, neu, 'utf8');
  } catch (e) { fehler.push(`${rel}: ${e.message}`); }
}

const liste = (titel, l) => l.length && console.log(`\n${titel} (${l.length}):\n` + l.map(x => '  ' + x).join('\n'));
liste(NUR_PRUEFEN ? 'Nicht aktuell' : 'Aktualisiert', geaendert);
liste('Schon aktuell', aktuell);
liste('Nicht angebunden (kein basis-Block)', ohne);
liste('Fehler', fehler);
if (fehler.length || (NUR_PRUEFEN && geaendert.length)) process.exit(1);
