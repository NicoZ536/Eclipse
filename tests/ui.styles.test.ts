import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Alle Stylesheets landen in einer Seite. Vergeben zwei Pakete denselben Klassennamen ohne eigenen Rahmen davor, verstellt das eine
 * unbemerkt die Ansichten des anderen (so sind schon zwei Fehler entstanden). Neue Klassen tragen deshalb das Kürzel ihres Pakets
 * oder stehen hinter einem Rahmen wie `.building …`.
 */
/** Paket je Datei; eine unbekannte Datei zählt als eigenes. */ const OWNER: Record<string, string> = { 'base.css': 'Grundlage', /* Fokus für Finger, gilt über allen Paketen */ 'shell.css': 'Grundlage', 'buildings.css': 'Gebäude', 'chapters.css': 'Kapitel', 'hud.css': 'Anzeige', 'map.css': 'Anzeige', 'touch.css': 'Eingabe', 'panels.css': 'Held', 'bag.css': 'Held', 'hero.css': 'Held', 'settings.css': 'Einstellungen', 'screens.css': 'Bildschirme', 'lobby.css': 'Bildschirme', 'talk.css': 'Bildschirme', 'update.css': 'Bildschirme', 'title.css': 'Bildschirme' };
/** Gewollte Anpassungen gemeinsamer Bausteine aus base.css: Klasse → Dateien, die sie zusätzlich fassen dürfen */
const ALLOWED: Record<string, string[]> = { 'item-head': ['panels.css'], tip: ['panels.css'], segmented: ['settings.css'], slider: ['settings.css'], toast: ['hud.css'], toasts: ['hud.css'] };
/** Zustände der Wurzel (Gerät, Lage, Schalter) grenzen nichts ein: `.phone .x` gilt überall. */
const ROOT = /^(?:#ui)?(?:\.(?:phone|port|land|touch|mouse|gamepad|contrast|reduced|mirrored|busy|in-game)|:not\(\.[\w-]+\))*[\s>]+/;
const BARE = /^\.([\w-]+)(?:::?[\w-]+(?:\([^)]*\))?|\[[^\]]*\])*$/;

/** Trennt eine Selektorliste an den Kommas außerhalb von Klammern. */
function splitList(text: string): string[] { const out = ['']; let depth = 0; for (const c of text) { if (c === '(' || c === '[') depth++; else if (c === ')' || c === ']') depth--; if (c === ',' && !depth) out.push(''); else out[out.length - 1] += c; } return out.map((s) => s.trim()).filter(Boolean); }
/** Klassen, die eine Datei ohne eingrenzenden Rahmen gestaltet, samt ihren Regeln (wortgleiche Doppelungen verstellen nichts) */
function bareClasses(css: string): Map<string, string> {
  const out = new Map<string, string>(), plain = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\("[^"]*"\)/g, 'url()');
  for (const m of plain.matchAll(/([^{};]+)\{(?=([^{}]*))/g)) { const sel = m[1]!.trim(); if (sel.startsWith('@')) continue; for (const s of splitList(sel)) { const hit = BARE.exec(s.replace(ROOT, '')); if (hit) out.set(hit[1]!, `${out.get(hit[1]!) ?? ''}${s}{${m[2]!.trim()}}`); } } return out;
}
function sheets(dir: string): string[] { return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? sheets(join(dir, e.name)) : e.name.endsWith('.css') ? [join(dir, e.name)] : [])); }

describe('Stylesheets', () => {
  const files = sheets('src/ui').map((path) => ({ name: basename(path), css: readFileSync(path, 'utf8') }));
  it('hängt kein :has() an die Wurzel: Jede kleine Änderung ließe den Browser den Stil der ganzen Anzeige neu rechnen', () => {
    // Fünf solche Regeln kosteten im Kampf je Bild den Stil von 550 statt 26 Elementen. Die Ebene darunter trägt die Bedingung ebenso: `.layer-modal:has(.gift)~.layer-toast …`
    const bad = files.flatMap((f) => splitList(f.css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{[^{}]*\}/g, ',')).filter((s) => /(?:^|[\s>+~])(?:#ui|html|body|:root)(?:[.:[][^\s>+~]*)?:has\(/.test(s) || /^:has\(/.test(s)).map((s) => `${f.name}: ${s}`)); expect(bad).toEqual([]);
  });
  it('gezeichnete Maustasten bleiben klein, obwohl Symbole der Anzeige ihren Platz füllen', () => {
    // `.hud svg` (100 %) schlägt eine einfache Klasse: Der Hinweis zum Blocken zeigte dadurch eine Maus von 300 × 386 Punkten
    const css = files.find((f) => f.name === 'hud.css')!.css; expect(css).toMatch(/\.hud svg\{[^}]*width:100%/); expect(css).toMatch(/\.hud \.mouse-key\{[^}]*height:1\.35em;width:auto/);
  });
  it('erkennt, was ungeschützt ist', () => {
    expect([...bareClasses('.a{x:1}.b .c,.phone .d:hover{y:2}@media(min-width:1px){.e::before{z:3}}.f.g{q:1}#ui.phone.land .h[hidden]{w:1}:where(.hv) .i{v:1}').keys()].sort()).toEqual(['a', 'd', 'e', 'h']);
  });
  it('gibt den Teilen, die sich im Kampf in jedem Bild ändern, kein Pseudoelement', () => {
    // base.css nimmt sie von `*::before` und `*::after` aus: WebKit rechnete sonst je Zahl, Tafel und Balken zwei Stile mehr. Käme eins hinzu, fehlte ihm `box-sizing`.
    expect(files.find((f) => f.name === 'base.css')!.css).toContain(':not(:where(.dmg,.plate,i.fill,i.trail,i.over))::before');
    const bad = files.flatMap((f) => splitList(f.css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{[^{}]*\}/g, ',')).filter((s) => /(?:\.(?:dmg|plate)|\bi\.(?:fill|trail|over))(?:[.:][\w-]+(?:\([^)]*\))?)*::(?:before|after)/.test(s) && !s.includes(':not(:where(')).map((s) => `${f.name}: ${s}`)); expect(bad).toEqual([]);
  });
  it('vergibt keinen Klassennamen in zwei Paketen', () => {
    const seen = new Map<string, { name: string; rules: string }[]>(); for (const f of files) for (const [c, rules] of bareClasses(f.css)) seen.set(c, [...(seen.get(c) ?? []), { name: f.name, rules }]);
    const clash = [...seen].filter(([c, list]) => { const rest = list.filter((x) => !ALLOWED[c]?.includes(x.name)); return new Set(rest.map((x) => OWNER[x.name] ?? x.name)).size > 1 && new Set(rest.map((x) => x.rules)).size > 1; }).map(([c, list]) => `.${c}: ${list.map((x) => x.name).join(', ')}`);
    expect(clash).toEqual([]);
  });
  it('führt keine überholten Ausnahmen', () => { for (const [c, names] of Object.entries(ALLOWED)) for (const n of names) expect(bareClasses(files.find((f) => f.name === n)!.css).has(c), `.${c} in ${n}`).toBe(true); });
});
