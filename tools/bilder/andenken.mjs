/**
 * Bild fürs Holzschild neben den Katern: sechs Abzüge und die gemalte Schrift, dahinter durchsichtig (das Holz ist echtes Modell).
 * Aufruf: node tools/bilder/andenken.mjs <ordner mit a.png … f.png> <schrift.woff2 (Caveat Brush, OFL)>
 * Ergebnis: public/andenken/schild.webp und je Abzug bild_a.webp … bild_f.webp für die Nahansicht (Ränder ausgefranst, ohne Schatten und Drehung). Maße und Lage stehen in src/data/keepsake.ts und gelten auch fürs Modell.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { FACE, LINES, MIDDLE, NAMES, PRINTS, RIM } from '../../src/data/keepsake.ts';

const [dir, font] = process.argv.slice(2), root = fileURLToPath(new URL('../..', import.meta.url)), SIZE = 2304, px = (m) => (m / FACE.w) * SIZE, HIGH = Math.round(px(FACE.h)), X = SIZE / 2, Y = HIGH / 2;
const uri = (f, type) => `data:${type};base64,${readFileSync(f).toString('base64')}`;
const prints = PRINTS.map((p, i) => { const s = px(0.0145), low = px(RIM); return `<div class="p" style="left:${px(p.x - p.w / 2) + X}px;top:${Y - px(p.y + p.h / 2)}px;width:${px(p.w)}px;height:${px(p.h)}px;transform:rotate(${-p.turn}rad)">
 <div class="shade"></div><div class="paper" style="filter:url(#rag${i})"><div class="tone"></div><div class="wear" style="background-position:${i * 137}px ${i * 71}px"></div></div>
 <div class="photo" style="left:${s}px;right:${s}px;top:${s}px;bottom:${low}px;background-image:url(${uri(`${dir}/${p.id}.png`, 'image/png')})"></div></div>
 <svg width="0" height="0"><filter id="rag${i}" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="${i + 3}"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter></svg>`; }).join('');
const at = (y, size, extra = '') => `position:absolute;left:${px(MIDDLE) * 2}px;right:0;top:${Y - px(y)}px;font-size:${px(size)}px;line-height:1;text-align:center;${extra}`;
const heart = `<svg class="heart" viewBox="0 0 100 92"><path d="M49 89C34 74 5 57 4 31 3 13 17 3 30 4c10 1 17 8 21 18C54 11 63 2 75 4c14 2 22 14 20 29-3 24-30 41-46 56Z" fill="#c23a40"/><path d="M20 20c-6 7-5 17 0 25M31 13c-3 1-5 2-7 4" fill="none" stroke="#ef8d86" stroke-width="5" stroke-linecap="round"/><path d="M50 84c12-13 34-26 40-47" fill="none" stroke="#8f2630" stroke-width="5" stroke-linecap="round" opacity=".7"/></svg>`;
/** Zeichen für geboren und gestorben, mit demselben Pinsel gemalt */
const signs = { '*': '<path d="M20 4v32M6 12l28 16M34 12 6 28"/>', '†': '<path d="M20 3v36M8 14h24"/>' }, sign = (c) => `<svg class="sign" viewBox="0 0 40 42" fill="none" stroke="currentColor" stroke-width="6.5" stroke-linecap="round">${signs[c]}</svg>`, dates = (t) => t.replace(/[*†] /g, (c) => sign(c[0]));
const html = `<style>@font-face{font-family:B;src:url(${uri(font, 'font/woff2')})}*{margin:0;box-sizing:border-box}body{width:${SIZE}px;height:${HIGH}px;position:relative;overflow:hidden;font-family:B;background:transparent}
.p{position:absolute}.shade{position:absolute;inset:3px;box-shadow:7px 12px 16px 2px rgba(12,6,14,.62),1px 2px 4px 1px rgba(12,6,14,.5)}
/* Papier: innen noch hell, erst ganz am Rand vergilbt und berieben */
.paper{position:absolute;inset:0;background:#f4eedf;border-radius:3px;overflow:hidden}
.tone{position:absolute;inset:0;box-shadow:inset 0 0 3px 1.5px rgba(92,58,24,.75),inset 0 0 11px 3px rgba(164,112,48,.55),inset 0 0 24px 2px rgba(196,152,84,.3)}
.wear{position:absolute;inset:0;mix-blend-mode:multiply;opacity:.55;background-image:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.02' numOctaves='5' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .72 0 0 0 0 .56 0 0 0 0 .34 2.6 0 0 0 -1.15'/></filter><rect width='600' height='600' filter='url(#n)'/></svg>`)}");-webkit-mask:linear-gradient(#000,#000) exclude,linear-gradient(#000,#000) content-box;padding:9px;mask-composite:exclude}
.photo{position:absolute;background-size:cover;background-position:center;box-shadow:inset 0 0 5px 1px rgba(40,24,14,.55);filter:sepia(.1) contrast(1.02) brightness(1.06)}
.paint{color:#fffdf7;filter:url(#brush)}.heart{height:.86em;vertical-align:-.1em;margin-left:.22em}.sign{height:.72em;vertical-align:-.02em;margin-right:.14em}.pale{white-space:nowrap;opacity:.92;color:#f6f1e6}</style>
<svg width="0" height="0"><filter id="brush" x="-2%" y="-10%" width="104%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".03 .06" numOctaves="2" seed="5" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".012 .35" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 -2.2 2.25"/><feComposite in="d" operator="in"/></filter></svg>
${prints}${LINES.map((l, i) => `<div class="paint" style="${at(l.y, l.size)}">${l.text}${i === LINES.length - 1 ? heart : ''}</div>`).join('')}
${NAMES.map((n) => `<div class="paint" style="${at(n.y, 0.074, `left:${px(MIDDLE + n.x) * 2}px;`)}">${n.name}</div><div class="paint pale" style="${at(n.y - 0.076, 0.046, `left:${px(MIDDLE + n.x) * 2}px;`)}">${dates(n.life)}</div>`).join('')}`;
const b = await chromium.launch(), page = await b.newPage({ viewport: { width: SIZE, height: HIGH } }); await page.setContent(html); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300);
/** Als webp ohne Begleitdaten */
async function save(png, name, quality) {
  const web = await page.evaluate(async ([s, quality]) => { const i = await createImageBitmap(await (await fetch(s)).blob()), c = new OffscreenCanvas(i.width, i.height); c.getContext('2d').drawImage(i, 0, 0); const u = new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality })).arrayBuffer()); let t = ''; for (let k = 0; k < u.length; k += 8192) t += String.fromCharCode(...u.subarray(k, k + 8192)); return btoa(t); }, [`data:image/png;base64,${png.toString('base64')}`, quality]);
  const out = Buffer.from(web, 'base64'); writeFileSync(`${root}public/andenken/${name}.webp`, out); console.log(name, (out.length / 1024).toFixed(0), 'kB');
}
await save(await page.screenshot({ omitBackground: true, type: 'png' }), 'schild', 0.86);
// Einzeln, gerade und ohne Schatten; die Seite wird dafür doppelt so fein gezeichnet
const near = await b.newPage({ viewport: { width: SIZE, height: HIGH }, deviceScaleFactor: 2 }); await near.setContent(html); await near.addStyleTag({ content: '.shade,.paint{display:none}.p{transform:none!important;visibility:hidden}.p.on{visibility:visible}' }); await near.waitForTimeout(300);
for (const [i, p] of PRINTS.entries()) { const box = await near.evaluate((n) => { const all = [...document.querySelectorAll('.p')]; all.forEach((e, k) => e.classList.toggle('on', k === n)); const r = all[n].getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }, i); await save(await near.screenshot({ omitBackground: true, type: 'png', clip: box }), `bild_${p.id}`, 0.84); }
await b.close();
