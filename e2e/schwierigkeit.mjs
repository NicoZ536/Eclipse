/**
 * Schwierigkeit messen, ohne Bild: Helden entstehen mit echter Beute und vernünftiger Verwaltung (tests/meta.tempo.ts) und spielen dann mit dem Laufbot ganze Expeditionen auf echten Karten.
 * node e2e/schwierigkeit.mjs <ziel.jsonl> [--gebiete ashlands,citadel] [--klassen …] [--stand ankunft,level,kapitel] [--helden 6] [--karten 4] [--teil 1/4]
 * l12: heutiges Tempo, Level 12 erreicht · ankunft: sobald das Gebiet heute offen steht · level: heutiges Tempo, Gebietslevel erreicht · kapitel: Tempo der Kapitel (CHAPTERS_LIVE), Gebietslevel erreicht
 * Je Lauf eine Zeile: Sieg, Minuten, Raum und Verursacher der Niederlage. `node e2e/schwierigkeit.mjs --tabelle <datei …>` fasst zusammen.
 */
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, pct = (n, m) => (m ? `${Math.round((n / m) * 100)} %` : '–');
if (a[0] === '--tabelle') {
  const rows = a.slice(1).flatMap((f) => readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l))), by = (l, f) => l.reduce((m, r) => { const k = f(r); (m[k] ??= []).push(r); return m; }, {}), top = (l, f, n = 4) => Object.entries(by(l, f)).sort((x, y) => y[1].length - x[1].length).slice(0, n).map(([k, v]) => `${k} ${v.length}`).join(', '), mid = (l) => { const s = [...l].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : NaN; };
  console.log('| Stand | Gebiet | Klasse | Level | Schaden / Zähigkeit | Siege | in zwei Anläufen | Minuten bis zum Sieg | fällt vor dem Boss / beim Boss |\n|---|---|---|---:|---:|---:|---:|---:|---:|');
  for (const [k, l] of Object.entries(by(rows, (r) => `${r.stand} | ${r.region} | ${r.cls}`))) { const win = l.filter((r) => r.win), lost = l.filter((r) => !r.win), two = Object.values(by(l, (r) => r.held)).map((h) => { const q = 1 - h.filter((r) => r.win).length / h.length; return 1 - q * q; }); console.log(`| ${k} | ${mid(l.map((r) => r.level))} | ${mid(l.map((r) => r.damage)).toFixed(2)} / ${mid(l.map((r) => r.toughness)).toFixed(2)} | ${win.length} von ${l.length} | ${pct(two.reduce((s, x) => s + x, 0), two.length)} | ${win.length ? `${mid(win.map((r) => r.min)).toFixed(1)} (${Math.min(...win.map((r) => r.min))} bis ${Math.max(...win.map((r) => r.min))})` : '–'} | ${lost.filter((r) => !r.boss).length} / ${lost.filter((r) => r.boss).length} |`); }
  for (const [k, l] of Object.entries(by(rows.filter((r) => !r.win), (r) => `${r.stand} ${r.region}`))) console.log(`\n${k}, ${l.length} Niederlagen\n  letzter Treffer: ${top(l, (r) => r.last, 7)}\n  meister Schaden: ${top(l, (r) => r.most, 6)}\n  Raum: ${top(l, (r) => r.room, 6)}\n  Tränke übrig: ${top(l, (r) => r.potions)}\n  ohne Ausgang: ${l.filter((r) => r.stuck).map((r) => `${r.seed} ${r.stuck}`).join('; ') || 'keine'}`);
  process.exit(0);
}
const [part, parts] = opt('teil', '1/1').split('/').map(Number), out = a[0]; writeFileSync(out, '');
const v = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, logLevel: 'error', optimizeDeps: { noDiscovery: true } }), load = (p) => v.ssrLoadModule(p), [{ tempo }, { playRun }, { edge }, { buildSetup }, { usePace }, { Regions, Enemies }] = await Promise.all(['/tests/meta.tempo.ts', '/tests/world.bot.ts', '/tests/meta.sim.ts', '/src/meta/setup.ts', '/src/data/pace.ts', '/src/sim/registry.ts'].map(load));
let n = 0;
for (const stand of opt('stand', 'ankunft,level,kapitel').split(',')) for (const region of opt('gebiete', 'ashlands,citadel').split(',')) for (const cls of opt('klassen', 'guardian,arcanist,shade,soulcaller').split(',')) for (let h = 1; h <= +opt('helden', 6); h++) {
  if (n++ % parts !== part - 1) continue; usePace(stand === 'kapitel'); const want = /^l\d+$/.test(stand) ? +stand.slice(1) : Regions.get(region).level, { p, c } = tempo({ cls, seed: 100 + h, runs: 150, until: (r) => r.p.story.unlockedRegions.includes(region) && (stand === 'ankunft' || r.c.level >= want) }), e = edge(p, c, region, 'wanderer'), setup = buildSetup(p, c);
  for (let k = 1; k <= +opt('karten', 4); k++) {
    const seed = h * 1000 + k * 37, hurt = {}; let last = '', room = '', boss = false; const name = (w, id, el) => { const s = w.actor(id), o = s?.ownerId ? w.actor(s.ownerId) ?? s : s; return o ? Enemies.find(o.defId)?.name ?? o.defId : `Boden (${el})`; };
    const r = playRun({ region, seed, full: true, setups: [setup], companion: cls === 'guardian' ? 'c_healer' : 'c_guardian', maxMin: 30, watch: (w, me, ev) => { for (const x of ev) if (x.type === 'hit' && x.dstId === me.id && x.amount > 0) { const who = name(w, x.srcId, x.element); hurt[who] = (hurt[who] ?? 0) + x.amount; if (me.hp <= 0 || me.downed) last = who; } else if (x.type === 'downed' && x.actorId === me.id) { const q = w.map.rooms.find((o) => o.id === w.room(me.x, me.z)); room = q?.type ?? 'Weg'; boss = !!w.state.run.bossId; } } }), me = r.w.players[0];
    appendFileSync(out, JSON.stringify({ stand, region, cls, held: h, seed, level: c.level, damage: +e.damage.toFixed(2), toughness: +e.toughness.toFixed(2), win: r.phase === 'victory', min: r.minutes, last, room, boss, most: Object.entries(hurt).sort((x, y) => y[1] - x[1])[0]?.[0] ?? '', potions: me?.potions ?? 0, downs: r.downs, rooms: r.rooms, stuck: r.stuck || (r.phase === 'active' ? 'Zeit' : '') }) + '\n');
  }
}
await v.close(); process.exit(0);
