/**
 * Hauptmenü und seine Unterseiten gegen den ECHTEN Spielserver: jeder Zustand in allen iPhone-Größen, mit Messung und Prüfung des Verhaltens
 * (Drehen, Tastatur, Fokusrahmen, Doppeltipp). Endet mit Fehler, sobald etwas auffällt; am Ende steht, wo.
 *
 * Vorher bauen: `npx vite build && npx vite build --config vite.server.config.ts` und einmal dist-e2e (e2e/spielserver.mjs, buildAll). Genommen wird der Bau im laufenden Ordner.
 *   node src/ui/dev/menu.mjs <zielordner|-> [auswahl] [größen]
 * zielordner  für die Bilder; `-` misst nur
 * auswahl     alle · menue (menu/states.mjs) · seiten (menu/pages.mjs) · Namen mit Komma, `*` am Ende erlaubt (raum*,konto0)
 * größen      alle oder 852x331,390x844
 * Umgebung    TEIL=2/4 nimmt jedes vierte ab dem zweiten (mehrere Rechner oder kurze Läufe) · WORLD=1 zeichnet die 3D-Szene mit (langsam) · BASE=/Eclipse/
 *
 * Gemessen wird (menu/audit.mjs): Überstand über den sicheren Bereich, Überlappung, verdeckte und angeschnittene Zeilen, Umbruch in Knöpfen, Schrift unter 12 px,
 * Tippflächen unter 44 px, Felder unter 16 px, ungleiche Ränder, Zeichen außer Flucht, Fokusrahmen nach Berührung, rollende Seite; an den Bildpunkten der
 * Aufnahme (borders): Flächen, die vor dem Bildrand enden, und ein Seitengrund, der nicht zum unteren Rand passt.
 * `vh` gilt wie in Safari: Es rechnet mit der Höhe OHNE Adressleiste, auch wenn sie sichtbar ist.
 */
import { chromium } from '../../../e2e/browser.mjs';
import { mkdirSync } from 'node:fs';
import { game } from '../../../e2e/spielserver.mjs';
import { audit, borders } from './menu/audit.mjs';
import { STATES } from './menu/states.mjs';
import { PAGES } from './menu/pages.mjs';

/** Breite, Höhe, sicherer Bereich: links, rechts, oben, unten. Die flachen Fassungen sind Safari mit sichtbarer Adressleiste. */
export const SIZES = {
  '667x320': [667, 320], '667x375': [667, 375], '736x414': [736, 414], '844x340': [844, 340, 47, 47, 0, 21], '844x390': [844, 390, 47, 47, 0, 21],
  '852x331': [852, 331, 59, 59, 0, 21], '852x393': [852, 393, 59, 59, 0, 21], '932x430': [932, 430, 59, 59, 0, 21], '1180x820': [1180, 820, 0, 0, 0, 20], '1440x900': [1440, 900],
  '375x667': [375, 667], '390x844': [390, 844, 0, 0, 47, 34], '393x660': [393, 660, 0, 0, 59, 34], '393x742': [393, 742, 0, 0, 0, 34], '393x801': [393, 801, 0, 0, 59, 34], '393x852': [393, 852, 0, 0, 59, 34], '430x932': [430, 932, 0, 0, 59, 34],
};
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
/** Höhe desselben Geräts ohne Adressleiste: Damit rechnet Safari `vh`. */ const FULL = { '667x320': 375, '844x340': 390, '852x331': 393, '393x660': 801, '393x742': 801 };
const [dir, want = 'alle', sizes = 'alle'] = process.argv.slice(2), base = process.env.BASE ?? '/Eclipse/', shots = dir !== '-'; if (!dir) { console.error('Aufruf: node src/ui/dev/menu.mjs <zielordner|-> [auswahl] [größen]'); process.exit(2); } if (shots) mkdirSync(dir, { recursive: true });
const ALL = { ...STATES, ...PAGES }, [part, parts] = (process.env.TEIL ?? '1/1').split('/').map(Number);
const pick = (w) => (w === 'alle' ? Object.keys(ALL) : w === 'menue' ? Object.keys(STATES) : w === 'seiten' ? Object.keys(PAGES) : w.endsWith('*') ? Object.keys(ALL).filter((k) => k.startsWith(w.slice(0, -1))) : [w]);
const names = [...new Set(want.split(',').flatMap(pick))].filter((_, i) => i % parts === part - 1), list = sizes === 'alle' ? Object.keys(SIZES) : sizes.split(','), wrong = [...names.filter((k) => !ALL[k]), ...list.filter((k) => !SIZES[k])]; if (wrong.length) { console.error('Unbekannt:', wrong.join(', ')); process.exit(2); }
const g = await game(base); await g.start(); const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const lab = await (await browser.newContext()).newPage(); let n = 0; const found = new Map(), report = (name, text) => { found.set(name, (found.get(name) ?? 0) + 1); console.log(text); };
const inset = (p, size) => { const [, height, l = 0, r = 0, t = 0, b = 0] = SIZES[size]; return p.evaluate((s) => { let e = document.getElementById('dev-inset'); if (!e) { e = document.createElement('style'); e.id = 'dev-inset'; document.head.append(e); } e.textContent = `:root{--sl:${s[0]}px;--sr:${s[1]}px;--st:${s[2]}px;--sb:${s[3]}px;--dev-vh:${s[4]}px}`; }, [l, r, t, b, (FULL[size] ?? height) / 100]); };
/** Ein Gerät: eigener Speicher, eigener Anschluss (die Drosselung zählt je Anschluss). */
async function device(size, o = {}) {
  const [width, height] = SIZES[size], c = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, userAgent: UA, bypassCSP: true, serviceWorkers: 'block', extraHTTPHeaders: { 'x-forwarded-for': `10.1.0.${++n}` }, ...o }), p = await c.newPage(); p.errors = [];
  p.on('pageerror', (e) => p.errors.push(e.message)); const cdp = await c.newCDPSession(p); /** echte Finger, siehe states.mjs */ p.finger = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await p.route('**/assets/*.css', async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace(/(-?\d*\.?\d+)vh\b/g, 'calc($1*var(--dev-vh,1vh))') }); });
  p.turn = async (size) => { const [w, h] = SIZES[size]; p.size = size; await p.setViewportSize({ width: w, height: h }); await inset(p, size); };
  if (!process.env.WORLD) await p.addInitScript(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[k] = () => {}; });
  p.size = size; p.open = async (q = '') => { await p.goto(`${g.url}?debug${q}`); await p.ready(); };
  p.ready = async () => { await p.waitForFunction(() => window.__app && window.__app.screen !== 'loading', null, { timeout: 60_000, polling: 100 }); await inset(p, p.size); await p.evaluate(() => { const a = window.__app; if (a.settings.quality !== 'low') a.updateSettings((s) => { s.quality = 'low'; }); }); };
  return p;
}
try {
  for (const name of names) {
    const t0 = Date.now(), p = await device(list[0]); let twin = null;
    try {
      await ALL[name](p, { g, device: async () => (twin = await device(list[0])) });
      for (const size of list) {
        await p.turn(size); await p.waitForTimeout(380); const png = (await p.screenshot(shots ? { path: `${dir}/${name}-${size}.png` } : {})).toString('base64');
        const faults = [...await p.evaluate(audit), ...await lab.evaluate(borders, { png, dpr: 2, ground: await p.evaluate(() => getComputedStyle(document.body).backgroundColor) })]; if (faults.length) report(name, `${name} ${size}\n   ${faults.join('\n   ')}`);
      }
      if (p.errors.length) report(name, `${name} FEHLER ${p.errors.join(' | ')}`);
    } catch (e) { report(name, `${name} GESCHEITERT ${e.message.split('\n').slice(0, 3).join(' ')}`); if (shots) await p.screenshot({ path: `${dir}/${name}-fehler.png` }).catch(() => {}); }
    console.log(`${name} ${((Date.now() - t0) / 1000).toFixed(1)} s`); await twin?.context().close(); await p.context().close();
  }
} finally { await browser.close(); await g.close(); }
console.log(found.size ? `✗ ${found.size} von ${names.length} Zuständen auffällig: ${[...found].map(([k, v]) => `${k} (${v})`).join(', ')}` : `✓ ${names.length} Zustände in ${list.length} Größen ohne Befund`);
process.exit(found.size ? 1 : 0);
