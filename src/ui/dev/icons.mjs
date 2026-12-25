/**
 * Zeichnet Favicon, App-Symbole und das Zeichen des Ladebilds neu: schwarze Sonne mit goldenem Strahlenkranz.
 * node src/ui/dev/icons.mjs – schreibt public/** und das SVG in index.html.
 */
import { chromium } from '../../../e2e/browser.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
const ROOT = new URL('../../../', import.meta.url).pathname, VOID = '#0b0a10', NIGHT = '#1d1928', GOLD = '#ffd58a', LINE = '#d9b36a';
/** fester Pseudozufall, damit jede Fassung gleich aussieht */
const rnd = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, f = (v) => +v.toFixed(1);
const ray = (a, r0, r1, w) => { const c = Math.cos(a), s = Math.sin(a), n = w / 2; return `M${f(c * r0 - s * n)} ${f(s * r0 + c * n)}L${f(c * r1)} ${f(s * r1)}L${f(c * r0 + s * n)} ${f(s * r0 - c * n)}Z`; };
/** Scheibe r = 100; n Strahlen der Breite w, die längsten um `long` länger */
const sun = (n, w, long, limb = 12) => {
  let d = ''; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, stream = Math.abs(Math.cos(a - 0.42)) ** 4; d += ray(a, 118, 134 + rnd(i) * 26 + stream * long * (0.6 + rnd(i + 9) * 0.4) + (i % 2 ? 0 : 16), w); }
  return `<path fill="${GOLD}" d="${d}"/><circle r="100" fill="${VOID}" stroke="${GOLD}" stroke-width="${limb}"/>`;
};
const hatch = () => { let d = ''; for (let y = -78; y < 90; y += 14) { const x = Math.sqrt(90 * 90 - y * y); d += `M${f(-x)} ${y}Q${f(-x / 2)} ${y + 9} ${f(-x * (0.05 + rnd(y + 200) * 0.45))} ${y + 9}`; } return `<path d="${d}" fill="none" stroke="${LINE}" stroke-opacity=".45" stroke-width="2.4"/>`; };
const bead = `<path fill="${GOLD}" d="M0-52C4-9 9-4 52 0 9 4 4 9 0 52-4 9-9 4-52 0-9-4-4-9 0-52Z" transform="translate(71 -71) rotate(12)"/><circle cx="71" cy="-71" r="9" fill="#fff0cf"/>`;
const emblem = (scale, framed) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-256 -256 512 512"><path fill="${NIGHT}" d="M-256-256H256V256H-256Z"/>${framed ? `<path d="M-238-238H238V238H-238Z" fill="none" stroke="${LINE}" stroke-width="5"/><path d="M-226-226H226V226H-226Z" fill="none" stroke="#8a7044" stroke-width="2.5"/>` : ''}<g transform="scale(${scale})">${sun(64, 6, 40)}${hatch()}${bead}</g></svg>`;
const full = emblem(1.12, true), mask = emblem(0.98, false), apple = emblem(1.3, false);
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-160 -160 320 320"><circle r="160" fill="${NIGHT}"/><g transform="scale(.98)">${sun(24, 14, 10, 18)}</g></svg>`;
writeFileSync(`${ROOT}public/favicon.svg`, favicon + '\n'); writeFileSync(`${ROOT}public/icons/emblem.svg`, full + '\n');
const html = readFileSync(`${ROOT}index.html`, 'utf8'), boot = `<svg viewBox="-250 -190 500 380" aria-hidden="true">${sun(72, 4.4, 62, 9)}${hatch()}${bead}</svg>`;
writeFileSync(`${ROOT}index.html`, html.replace(/(<div id="boot"[^>]*>)<svg[\s\S]*?<\/svg>/, (_, open) => open + boot));
const browser = await chromium.launch(), page = await browser.newPage();
for (const [name, svg, size] of [['icon-192', full, 192], ['icon-512', full, 512], ['maskable-192', mask, 192], ['maskable-512', mask, 512], ['apple-touch-180', apple, 180]]) {
  await page.setViewportSize({ width: size, height: size }); await page.setContent(`<body style="margin:0;background:${NIGHT}">${svg.replace('<svg ', `<svg width="${size}" height="${size}" style="display:block" `)}`);
  await page.screenshot({ path: `${ROOT}public/icons/${name}.png` });
}
await browser.close();
