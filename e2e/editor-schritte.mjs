// Bedient den Editor in einem einzigen Browser Schritt für Schritt und macht unterwegs Bilder: node e2e/editor-schritte.mjs <schritte.mjs> (Standardexport: async ({ page, e, shot, cmd }) => …)
import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url'; const { chromium } = createRequire(import.meta.url)('playwright');
export async function openEditor({ w = 1600, h = 950, url = process.env.URL ?? 'http://127.0.0.1:5173/editor.html?ruhig' } = {}) {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await b.newPage({ viewport: { width: w, height: h } }), log = [];
  page.on('console', (m) => { if (m.type() === 'error') { const t = m.text(); if (!/502|404|Bad Gateway/.test(t)) log.push(t.slice(0, 400)); } }); page.on('pageerror', (x) => log.push('SEITE ' + (x.stack ?? x.message).slice(0, 500)));
  await page.goto(url); await page.waitForFunction(() => window.__editor?.game?.kit, null, { timeout: 120_000 });
  /** Führt Code im Editor aus; `e` ist der Ctx, `k` das Kit */ const js = (fn, arg) => page.evaluate(async ([code, a]) => { const e = window.__editor; return await (0, eval)(`(${code})`)(e, e.game.kit, a); }, [String(fn), arg]), cmd = (line) => page.evaluate((l) => window.__editor.commands.line(l), line);
  return { b, page, log, js, cmd, shot: (path, clip) => page.screenshot({ path, ...(clip ? { clip } : {}) }) };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const t = await openEditor({ w: +(process.env.W ?? 1600), h: +(process.env.H ?? 950) }); try { await (await import(pathToFileURL(process.argv[2]).href)).default(t); } catch (e) { console.error('FEHLER', e.message.slice(0, 1500)); process.exitCode = 1; } console.log([...new Set(t.log)].slice(0, 12).join('\n')); await t.b.close(); }
