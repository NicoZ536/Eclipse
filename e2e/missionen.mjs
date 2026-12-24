/**
 * Kartenbogen: zeichnet je Auftrag Umriss, Weg und Ziele auf ein Bild, alle im selben Maßstab. So sieht man, ob sich Karten ähneln (docs/MISSIONEN.md).
 * node e2e/missionen.mjs <ziel.png> [--region woods] [--quest woods_fog,ash_sled] [--eigen (nur Aufträge mit eigenem Abschnitt)] [--cols 8] [--seed 1] [--scale 1.6]
 * Rot umrandet: verstößt gegen eine Regel (Mängel stehen in der Ausgabe). Grau: hat noch keinen eigenen Abschnitt.
 */
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, target = a[0]?.startsWith('--') || !a[0] ? 'missionen.png' : a[0];
const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
await server.ssrLoadModule('/src/sim/content.ts');
const { generateLevel } = await server.ssrLoadModule('/src/sim/world/generator.ts'), { QUEST_KIND } = await server.ssrLoadModule('/src/data/chapters/kinds.ts');
const R = await server.ssrLoadModule('/tests/missions.rules.ts'), doc = readFileSync('docs/MISSIONEN.md', 'utf8'), highlights = doc.slice(doc.indexOf('## Aufträge und ihr eigener Höhepunkt'));
const region = opt('region'), quests = opt('quest')?.split(','), S = +opt('scale', '1.6'), seed = +opt('seed', '1') * 7919, cards = [];
const list = R.MISSIONS.filter((m) => (!region || m.site.region === region) && (!quests || quests.includes(m.id)) && (!a.includes('--eigen') || m.own)).sort((p, q) => p.site.region.localeCompare(q.site.region));
for (const m of list) {
  let flaws = m.own ? R.flaws(m, highlights) : [], map, walk;
  try { map = generateLevel(R.specOf(m, seed)); walk = R.walkOf(map); if (m.own) flaws.push(...R.mapFlaws(m, map)); } catch (e) { console.log(`${m.id}: Karte bricht ab: ${e.message}`); continue; }
  console.log(`${m.id.padEnd(22)} ${m.site.id.padEnd(24)} ${`${map.w}×${map.h}`.padEnd(8)} ${String(Math.round(walk.total)).padStart(4)} m${flaws.length ? `\n   ${flaws.join('\n   ')}` : ''}`);
  cards.push({ w: map.w, h: map.h, solid: [...map.solid], fill: [...map.fill], line: walk.line, stops: walk.stops, own: !!m.own, bad: flaws.length, title: m.text.name, place: m.site.place, info: `${QUEST_KIND[m.text.kind].name} · ${Math.round(walk.total)} m · ${map.w}×${map.h}`, beats: (m.text.beats ?? []).join(' → '), region: m.site.region });
}
await server.close(); if (!cards.length) { console.log('Kein Auftrag passt.'); process.exit(1); }
const browser = await chromium.launch(), page = await browser.newPage(); await page.setContent('<body style="margin:0"><canvas id="c"></canvas>');
const size = await page.evaluate(({ cards, S, cols }) => {
  const TONE = { woods: '#2f7d4f', valtheris: '#7a7fb8', sanctum: '#2f8fa3', ashlands: '#b8582f', citadel: '#8a52b0', frostcrown: '#7fb4d8' }, FILL = { 5: '#123a52', 6: '#7a2a10' }, n = Math.min(cols, cards.length), W = Math.max(...cards.map((c) => c.w), 110) * S + 14, H = Math.max(...cards.map((c) => c.h), 90) * S + 64;
  const cv = document.getElementById('c'); cv.width = W * n; cv.height = H * Math.ceil(cards.length / n); const g = cv.getContext('2d'); g.fillStyle = '#0b0b10'; g.fillRect(0, 0, cv.width, cv.height);
  const fit = (t, y, font, color) => { g.font = font; g.fillStyle = color; g.fillText(t, 8, y, W - 24); };
  cards.forEach((c, k) => {
    g.save(); g.translate((k % n) * W, Math.floor(k / n) * H); g.fillStyle = '#15151d'; g.fillRect(3, 3, W - 6, H - 6); g.strokeStyle = c.bad ? '#ff4b4b' : c.own ? TONE[c.region] : '#44444e'; g.lineWidth = 2; g.strokeRect(3, 3, W - 6, H - 6);
    fit(c.title, 19, 'bold 13px sans-serif', '#fff'); fit(c.place, 33, '11px sans-serif', '#c9c4b4'); fit(c.info, 46, '11px sans-serif', '#9a97a8'); fit(c.beats, 58, '10px sans-serif', '#e0b860'); g.translate((W - c.w * S) / 2, 62);
    for (let i = 0; i < c.solid.length; i++) { const col = c.solid[i] ? FILL[c.fill[i]] : c.own ? TONE[c.region] : '#5b5b66'; if (!col) continue; g.fillStyle = col; g.fillRect((i % c.w) * S, Math.floor(i / c.w) * S, S + 0.3, S + 0.3); }
    g.strokeStyle = '#ffe9a0'; g.lineWidth = 2; g.beginPath(); c.line.forEach((p, i) => (i ? g.lineTo(p.x * S, p.z * S) : g.moveTo(p.x * S, p.z * S))); g.stroke();
    g.textAlign = 'center'; g.font = 'bold 12px sans-serif'; for (const p of c.stops) { g.fillStyle = p.label === 'S' ? '#4bd37b' : p.label === 'E' ? '#6fb7ff' : p.label === 'B' ? '#ff5a5a' : '#ffb347'; g.beginPath(); g.arc(p.x * S, p.z * S, 8, 0, 7); g.fill(); g.fillStyle = '#000'; g.fillText(p.label, p.x * S, p.z * S + 4); } g.restore();
  });
  return [cv.width, cv.height];
}, { cards, S, cols: +opt('cols', '8') });
await page.setViewportSize({ width: size[0], height: size[1] }); const jpg = /\.jpe?g$/.test(target); await page.screenshot({ path: target, fullPage: true, ...(jpg ? { type: 'jpeg', quality: 82 } : {}) }); await browser.close(); console.log(`${cards.length} Karten -> ${target} (${size.join('×')})`); process.exit(0);
