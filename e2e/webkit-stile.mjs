/**
 * Prüft jede Angabe aus allen Stilen des Spiels: Was kennt WebKit nicht, was wirft es beim Einlesen weg? Meldet mit 1, wenn eine Angabe verloren geht, für die Chromium keinen Ersatz im selben Block hat.
 *   node e2e/webkit-stile.mjs
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { webkitKern } from './webkit-seite.mjs';
const files = []; (function walk(d) { for (const e of readdirSync(d, { withFileTypes: true })) { const f = join(d, e.name); if (e.isDirectory()) { if (!/^(dev|editor)$/.test(e.name)) walk(f); } else if (/\.css$/.test(e.name)) files.push(f); } })('src');
const html = readFileSync('index.html', 'utf8'), sheets = [...files.map((f) => [f, readFileSync(f, 'utf8')]), ['index.html', [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n')]];
/** Läuft in der Seite: Angaben als „Eigenschaft: Wert“, die der Kern ablehnt, dazu abgelehnte Auswahlen und Bedingungen */
const probe = (list) => {
  const bad = [];
  for (const [file, raw] of list) {
    const css = raw.replace(/\/\*[\s\S]*?\*\//g, ''); let i = 0; const block = (head) => { let own = '', sub = ''; for (; i < css.length; i++) { const c = css[i]; if (c === '"' || c === "'") { const e = css.indexOf(c, i + 1); own += css.slice(i, e + 1); i = e; } else if (c === '(') { let d = 0, j = i; do { if (css[j] === '(') d++; else if (css[j] === ')') d--; j++; } while (d && j < css.length); own += css.slice(i, j); i = j - 1; } else if (c === '{') { i++; const cut = own.lastIndexOf(';') + 1; sub = own.slice(cut).trim(); own = own.slice(0, cut); block(sub); } else if (c === '}') break; else own += c; } if (head !== null) rule(head, own); };
    const rule = (head, body) => {
      if (head.startsWith('@')) { if (/^@supports/.test(head) || /^@(font-face|keyframes|property|layer|page)/.test(head)) return; if (/^@media/.test(head) && matchMedia(head.slice(6)).media === 'not all') bad.push([file, head, 'Bedingung']); return; } if (/^(from|to|[\d.]+%)/.test(head)) head = 'x'; else { try { document.querySelector(head.replace(/::[\w-]+(\([^)]*\))?/g, '')); if (!CSS.supports(`selector(${head.split(',')[0]})`) && !/::-(webkit|moz)/.test(head)) bad.push([file, head, 'Auswahl']); } catch { bad.push([file, head, 'Auswahl']); } }
      const parts = []; let d = 0, cur = ''; for (const c of body) { if (c === '(') d++; if (c === ')') d--; if (c === ';' && !d) { parts.push(cur); cur = ''; } else cur += c; } parts.push(cur);
      for (const p of parts) { const k = p.indexOf(':'); if (k < 1) continue; const name = p.slice(0, k).trim(), value = p.slice(k + 1).replace(/!important/, '').trim(); if (name.startsWith('--')) continue; /* `-webkit-` steht daneben; die Schriftanpassung kennt nur iOS */ if (!CSS.supports(name, value) && !(/text-size-adjust/.test(name) || parts.some((q) => q.trim().startsWith('-webkit-' + name.slice(0, name === 'hyphenate-limit-chars' ? 15 : undefined))))) bad.push([file, head.slice(0, 80), `${name}: ${value.slice(0, 120)}`, name]); }
    }; block(null);
  } return bad;
};
const page = `data:text/html,<!doctype html><title>x</title>`, b = await webkitKern.launch(), c = await chromium.launch(), out = [];
for (const k of [b, c]) { const p = await k.newPage(); await p.goto(page); if (k === b) out.push(await p.b.run(`return (${probe})(args[0])`, sheets)); else out.push(await p.evaluate(probe, sheets)); await k.close(); }
const key = (x) => x.slice(0, 3).join('|'), [w, g] = out.map((l) => new Set(l.map(key))), only = [...w].filter((x) => !g.has(x)); console.log(`${sheets.length} Dateien. Nur WebKit lehnt ab: ${only.length}`); for (const x of only) console.log('  ', x); console.log(`Nur Chromium lehnt ab: ${[...g].filter((x) => !w.has(x)).length}`); for (const x of [...g].filter((x) => !w.has(x)).slice(0, 12)) console.log('  ', x); console.log('Beide:'); for (const x of [...w].filter((x) => g.has(x)).slice(0, 20)) console.log('  ', x);
process.exit(only.length ? 1 : 0);
