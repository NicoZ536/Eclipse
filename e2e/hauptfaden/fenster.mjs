/** Eine frische Seite im Telefonformat, in WebKit oder Chromium: `go`, `run` (Code mit `args`), `end` */
import { chromium } from '../browser.mjs'; import { webkit } from '../webkit.mjs';
let chrome = null;
export async function openPage(core) {
  if (core !== 'chromium') return webkit({ port: 4480 + Math.floor(Math.random() * 480), width: 852, height: 393 });
  chrome ??= await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await chrome.newContext({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.setDefaultTimeout(120000);
  return { go: (u) => p.goto(u), run: (code, ...a) => p.evaluate(([code, a]) => new Function('args', `return (async (...args) => { ${code} })(...args)`)(a), [code, a]), end: () => c.close() };
}
