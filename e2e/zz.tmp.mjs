import { chromium } from '@playwright/test';
const [, , out, w, h, ...urls] = process.argv; const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } }); p.on('pageerror', (e) => console.log('ERR', e.message));
for (const [i, u] of urls.entries()) { await p.goto(u); await p.waitForTimeout(u.startsWith('file') ? 300 : 5000); await p.screenshot({ path: urls.length > 1 ? out.replace('.png', `-${i}.png`) : out, fullPage: u.startsWith('file') }); } await b.close();
