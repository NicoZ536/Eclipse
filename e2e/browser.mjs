/**
 * `chromium` für alle Läufe außer e2e/installieren.mjs: Die Anleitung zum Einrichten als App gilt als abgewählt. Sie ginge sonst bei jedem Öffnen auf dem ruhigen Titel auf und läge über dem Menü.
 */
import { chromium as playwright } from '@playwright/test';
/** KERN=webkit: dieselben Läufe im Kern von Safari (webkit-seite.mjs) */ const real = process.env.KERN === 'webkit' ? (await import('./webkit-seite.mjs')).webkitKern : playwright;
const quiet = () => { try { localStorage.setItem('rd-install-hide', '1'); } catch { /* leere Seite oder gesperrt */ } };
async function calm(context) { await context.addInitScript(quiet); return context; }
export const chromium = {
  async launch(options) { const browser = await real.launch(options), make = browser.newContext.bind(browser); browser.newContext = async (o) => calm(await make(o)); browser.newPage = async (o) => { const c = await browser.newContext(o), p = await c.newPage(); p.once('close', () => void c.close().catch(() => {})); return p; }; return browser; },
  async launchPersistentContext(dir, options) { return calm(await real.launchPersistentContext(dir, options)); },
  executablePath: () => real.executablePath(),
};
