/**
 * `chromium` für alle Läufe außer e2e/installieren.mjs: Die Anleitung zum Einrichten als App gilt als abgewählt. Sie ginge sonst bei jedem Öffnen auf dem ruhigen Titel auf und läge über dem Menü.
 */
import { isAbsolute, relative, resolve } from 'node:path';
import { chromium as playwright } from '@playwright/test';
/** KERN=webkit: dieselben Läufe im Kern von Safari (webkit-seite.mjs). KERN=firefox: in Firefox (firefox-seite.mjs). KERN=gemischt oder gemischt-firefox: jedes zweite Gerät dort, die übrigen in Chromium; so spielen beide Kerne zusammen. */
const KERN = process.env.KERN, other = !KERN ? null : /firefox$/.test(KERN) ? (await import('./firefox-seite.mjs')).firefoxKern : (await import('./webkit-seite.mjs')).webkitKern;
/** Liegt ein Ziel außerhalb des Arbeitsbaums? Prüfbilder gehören nie hinein. */ export const draussen = (ziel) => { const r = relative(resolve(import.meta.dirname, '..'), resolve(ziel)); return r.startsWith('..') || isAbsolute(r); };
/** Gibt sich die Seite als Mac aus? Dann stehen dort dessen Zeichen auf den Tasten: `taste('Strg+S', '⌘S')` nennt die richtigen. */ export const MAC = KERN === 'webkit' && process.env.MAC !== '0', taste = (pc, mac) => (MAC ? mac : pc);
const mixed = { launch: async (o) => { const [a, b] = [await playwright.launch(o), await other.launch()]; let n = 0; return { newContext: (x) => (n++ % 2 ? b : a).newContext(x), version: () => a.version(), isConnected: () => true, on() {}, close: async () => { await a.close(); await b.close(); } }; }, executablePath: () => playwright.executablePath() };
const real = KERN === 'webkit' || KERN === 'firefox' ? other : KERN?.startsWith('gemischt') ? mixed : playwright;
const quiet = () => { try { localStorage.setItem('rd-install-hide', '1'); } catch { /* leere Seite oder gesperrt */ } };
/** Ein Editorlauf legt kein Prüfbild in den Arbeitsbaum, auch nicht aus Versehen über einen falsch verstandenen Ordnernamen. Ausgenommen sind die beiden Werkzeuge, deren Zweck ein Bild ist. */
const streng = /editor-(?!bild\.|film-bilder)[\w-]+\.mjs$/.test(process.argv[1] ?? '');
const wache = (p) => { const knips = p.screenshot.bind(p); p.screenshot = async (o = {}) => { if (o.path && !draussen(o.path)) throw new Error(`Prüfbild im Arbeitsbaum: ${o.path}`); return knips(o); }; };
async function calm(context) { if (streng) context.on?.('page', wache); await context.addInitScript(quiet); return context; }
export const chromium = {
  async launch(options) { const browser = await real.launch(options), make = browser.newContext.bind(browser); browser.newContext = async (o) => calm(await make(o)); browser.newPage = async (o) => { const c = await browser.newContext(o), p = await c.newPage(); p.once('close', () => void c.close().catch(() => {})); return p; }; return browser; },
  async launchPersistentContext(dir, options) { return calm(await real.launchPersistentContext(dir, options)); },
  executablePath: () => real.executablePath(),
};
