/**
 * Entwicklerwerkzeug: zeichnet generierte Karten als PNG zur Beurteilung der Grundrisse.
 * node e2e/map.mjs <ziel.png> [--region woods] [--seeds 1,2,3] [--scale 5] [--cols 2] [--level 0..3 (Gebäudestufe der Basis)] [--crop x,z,breite,höhe] [--quest ash_sled,ash_smith (eigener Abschnitt je Auftrag) | --quest ash_sled --sites a_haus,a_rand (Auftrag je Schauplatz)]
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
await server.ssrLoadModule('/src/sim/content.ts');
const { generateLevel } = await server.ssrLoadModule('/src/sim/world/generator.ts');
const lvl = +opt('level', '1'), region = opt('region', 'woods'), maps = [];
const { questText } = await server.ssrLoadModule('/src/data/chapters/index.ts'), { siteOf } = await server.ssrLoadModule('/src/sim/world/gen/sites.ts'), texts = opt('quest', '').split(',').map((q) => questText(q)).filter(Boolean), own = (t) => (siteOf(`q_${t.id}`) ? [`q_${t.id}`] : t.sites);
for (const [text, site] of texts.length ? texts.flatMap((t) => (opt('sites', '') ? opt('sites').split(',') : own(t)).map((s) => [t, s])) : [[null, null]]) for (const seed of opt('seeds', '1').split(',').map(Number)) {
  const t = performance.now(), m = generateLevel({ regionId: region, seed, difficulty: 'wanderer', buildings: { smithy: lvl, archive: lvl, sanctuary: lvl, market: lvl, training: lvl, portal: lvl }, ...(site ? { quest: { id: text.id, kind: text.kind, step: 'free', stage: 0, level: 1, site } } : {}) });
  console.log(`${region} ${seed}: ${m.w}x${m.h}, ${m.rooms.length} Räume, ${m.props.length} Requisiten, ${m.lights.length} Lichter, ${m.interactables.length} Objekte, ${m.gates.length} Tore, ${(performance.now() - t).toFixed(0)} ms`, m.rooms.filter((r) => r.tags.includes('leaky')).map((r) => 'UNDICHT ' + r.name).join(' '));
  maps.push({ ...m, solid: [...m.solid], fill: [...m.fill], ground: [...m.ground] });
}
await server.close();
const browser = await chromium.launch(), page = await browser.newPage();
await page.setContent('<body style="margin:0;background:#08080c"><canvas id="c"></canvas>');
const size = await page.evaluate(({ maps, S, cols, crop }) => {
  const m0 = maps[0].regionId; // Wüste: Was anderswo Wald ist, sind hier Dünen
  const GROUND = ['#3f5a3a', '#a08f68', '#7d7f8c', '#6e5a41', '#3f8d96', '#57504e', '#8f8da6', '#6a3f86', '#3d6b4c', '#94482a', '#7a5a38', '#c9d3e0', '#8fb8d0', '#c9a868', '#8e8272', '#dfe6f0', '#a9cbe0', '#b59a4e'], SOLID = ['#000', '#0a0716', '#3a3a44', '#55505f', m0 === 'lightsands' ? '#5d4a2c' : '#16281c', '#123a52', '#a33612', '#463f4a'];
  const W = Math.max(...maps.map((m) => (crop ? crop[2] : m.w))) * S + 8, H = Math.max(...maps.map((m) => (crop ? crop[3] : m.h))) * S + 8, cv = document.getElementById('c'); cv.width = W * Math.min(cols, maps.length); cv.height = H * Math.ceil(maps.length / cols); const g = cv.getContext('2d');
  const NAT = /tree|bush|fern|roots|reeds|vines|mushroom|stump|log|coral/, LIT = /torch|brazier|lantern|brass_lamp|lighthouse|campfire|candles|crystal|shard|rift|vent/;
  maps.forEach((m, k) => {
    g.save(); g.translate((k % cols) * W, Math.floor(k / cols) * H); g.beginPath(); g.rect(0, 0, W - 8, H - 8); g.clip(); if (crop) g.translate(-crop[0] * S, -crop[1] * S);
    for (let i = 0; i < m.solid.length; i++) { g.fillStyle = m.solid[i] ? SOLID[m.fill[i]] : GROUND[m.ground[i]]; g.fillRect((i % m.w) * S, Math.floor(i / m.w) * S, S, S); }
    for (const l of m.lights) { const r = g.createRadialGradient(l.x * S, l.z * S, 0, l.x * S, l.z * S, l.range * S * 0.6); r.addColorStop(0, l.color + '55'); r.addColorStop(1, l.color + '00'); g.fillStyle = r; g.fillRect((l.x - l.range) * S, (l.z - l.range) * S, l.range * 2 * S, l.range * 2 * S); }
    for (const p of m.props) {
      g.save(); g.translate(p.x * S, p.z * S); g.rotate(-p.rot); g.fillStyle = LIT.test(p.kind) ? '#ffc060' : NAT.test(p.kind) ? '#79b765' : '#d8d2c4'; const r = p.collide * S;
      if (r > 0) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.strokeStyle = '#000'; g.stroke(); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, r + 2); g.stroke(); } else { g.globalAlpha = 0.75; g.fillRect(-S * 0.25, -S * 0.25, S * 0.5, S * 0.5); g.globalAlpha = 1; }
      if (S >= 9 && !/fern|bush/.test(p.kind)) { g.rotate(p.rot); g.fillStyle = '#fff'; g.font = '9px sans-serif'; g.fillText(p.kind, 4, 3); } g.restore();
    }
    for (const t of m.gates) { g.strokeStyle = t.closed ? '#ff3b3b' : '#ffd24a'; g.lineWidth = 3; g.beginPath(); const ux = Math.cos(t.rot) * t.len / 2, uz = -Math.sin(t.rot) * t.len / 2; g.moveTo((t.x - ux) * S, (t.z - uz) * S); g.lineTo((t.x + ux) * S, (t.z + uz) * S); g.stroke(); g.lineWidth = 1; }
    g.font = `bold ${Math.max(9, S * 1.8)}px sans-serif`;
    for (const i of m.interactables) { if (i.kind === 'breakable') { g.fillStyle = '#c98a4b'; g.fillRect(i.x * S - 2, i.z * S - 2, 5, 5); continue; } g.fillStyle = '#ff4fd8'; g.beginPath(); g.arc(i.x * S, i.z * S, S * 0.7, 0, 7); g.fill(); if (/^sun_/.test(i.kind)) { const l = (i.kind === 'sun_cloth' ? 5.5 : 12) * S; g.save(); g.translate(i.x * S, i.z * S); g.rotate(-i.rot); g.globalAlpha = 0.16; g.fillStyle = '#fff3c0'; if (i.kind === 'sun_cloth') { g.beginPath(); g.arc(0, 0, l, 0, 7); g.fill(); } else g.fillRect(-2 * S, 0, 4 * S, l); g.restore(); } g.fillStyle = '#ffd9f6'; g.fillText(i.data.event || i.data.npc || i.data.building || i.kind, i.x * S + S, i.z * S); }
    g.textAlign = 'center'; for (const r of m.rooms) { g.fillStyle = '#fff'; g.shadowColor = '#000'; g.shadowBlur = 4; g.fillText(`${r.id} ${r.type} ${r.depth.toFixed(2)}${r.tags.includes('lock') ? ' L' : ''}`, r.x * S, r.z * S); g.fillText(r.name, r.x * S, (r.z + 2) * S); g.shadowBlur = 0; } g.textAlign = 'left';
    g.fillStyle = '#0f0'; g.beginPath(); g.arc(m.spawn.x * S, m.spawn.z * S, S, 0, 7); g.fill(); g.restore();
  });
  return [cv.width, cv.height];
}, { maps, S: +opt('scale', '5'), cols: +opt('cols', '2'), crop: opt('crop', '') ? opt('crop', '').split(',').map(Number) : null });
await page.setViewportSize({ width: size[0], height: size[1] }); await page.locator('#c').screenshot({ path: a[0] }); await browser.close();
