/**
 * Vollmessung vieler Karten: alles, was sich an einer fertigen Karte messen lässt, je Fund eine Zeile.
 * `WAS=frei:woods VON=1 BIS=30 npx vite-node tests/karten.messen.ts` · `WAS=auftrag:woods SEEDS=7,11` · `WAS=tuer,prolog` · `NUR=steckt,schwebt`
 *
 * steckt     zwei Dinge am gezeichneten Modell ineinander, oder etwas im Gelände
 * schwebt    die Unterkante des Modells liegt über dem Boden, oder es ragt weit über eine Kante
 * versunken  steht im Wasser oder Abgrund und ist nicht zu sehen
 * luft       man stößt an, ohne dass dort etwas steht
 * durch      sieht fest aus, hält aber niemanden auf
 * ufer       steht auf der Kante eines Flachwassers
 * pfosten    dünner Pfosten einer Leine steckt in etwas anderem
 * weg        Räume, Objekte und Truhen, die niemand erreicht; Umwege; undichte Räume; Raumname doppelt
 * leer       Raum, in dem vom Eingangspunkt aus nichts Hohes oder Großes im Bild steht
 * licht      Lichtschein ohne Quelle
 */
import './packs.all';
import './helpers';
import type { RegionId } from '../src/contracts/ids';
import { GROUND, SOLID } from '../src/contracts/ids';
import type { LevelMap, PropPlacement } from '../src/contracts/sim';
import { bodiesOf } from '../src/sim/colliders';
import { generateLevel } from '../src/sim/world/generator';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';
import { SOFT } from '../src/render/environment/cover';
import type { Field } from '../src/render/environment/field';
import { BAND, C, FLOOR } from '../tools/solid';
import { blockedRoads, onFoot } from './helpers';
import { survey } from './karten.survey';
import { buried, clashes, name, tell, thingsOf, type Thing } from './overlap.kit';
import { doorCases, prologCases, questCases, regionCases, type Case } from './overlap.maps';

const env = process.env, only = env.NUR?.split(','), want = (k: string) => !only || only.includes(k), seeds = env.SEEDS?.split(',').map(Number) ?? Array.from({ length: Number(env.BIS ?? 30) - Number(env.VON ?? 1) + 1 }, (_, i) => Number(env.VON ?? 1) + i);
const cases: Case[] = env.WAS!.split(',').flatMap((t) => { const [k, r] = t.split(':'); return k === 'frei' ? regionCases(seeds, [r as RegionId]) : k === 'prolog' ? prologCases() : k === 'tuer' ? (env.SEEDS ? seeds : [3]).flatMap((s) => doorCases(s)) : (env.SEEDS ? seeds : [7]).flatMap((s) => questCases(s)).filter((c) => c.spec.regionId === r && (!env.QUEST || env.QUEST.split(',').includes(c.name.split('@')[0]!))); });

/** Unterste und oberste sichtbare Schicht je Zelle des Modells in Weltmaß */
function* columns(t: Thing) { const S = t.solid, c = Math.cos(t.rot) * t.scale, s = Math.sin(t.rot) * t.scale; for (const i of S.cells) { const lx = ((i % S.w) + S.x0 + 0.5) * C, lz = (Math.floor(i / S.w) + S.z0 + 0.5) * C, f = S.full[i]!; yield { x: t.x + lx * c + lz * s, z: t.z + lz * c - lx * s, lo: t.y + (FLOOR + (31 - Math.clz32(f & -f)) * BAND) * t.sy, hi: t.y + (FLOOR + (32 - Math.clz32(f)) * BAND) * t.sy, f }; } }
const where = (m: LevelMap, x: number, z: number) => { const r = [...m.rooms].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]!; return `${x.toFixed(1)},${z.toFixed(1)} [${r.id} ${r.name}, ${(((x - r.x) - (z - r.z)) * Math.SQRT1_2).toFixed(0)} re ${((-(x - r.x) - (z - r.z)) * Math.SQRT1_2).toFixed(0)} hi]`; };
/** Hängt mit Absicht: über dem Weg, an Seilen, in der Luft */
/* Siegel schweben über ihrem Tor, Treibgut auf den Wellen */ const AIR = /^(sealed_gate|flotsam|lamp_line|bunting|laundry|cloth_line|chain_link|nets|bridge|b_)/;
/** trägt Flamme, Glut oder eigenes Leuchten */ const GLOWS = /^(path_altar|campfire|torch|brazier|lantern|candles|candle_wall|mushroom_glow|crystal_|eclipse_shard|rift|lava_vent|forge_ruin|chimney|glass_kiln|glass_orbs|sun_link|fire_bowl|ice_spire|frozen_fountain|brass_lamp|lighthouse|lamp_line|hearth|cold_forge|bread_oven|bath_stove|altar|chain_pillar|rune_stone|monolith|obelisk|telescope|tower_ruin|frozen_traveler|smoke_hut|charcoal_kiln|anvil|giant_clam|beehive)/;
const WET = new Set<number>([SOLID.water]), DEEP = new Set<number>([SOLID.void, SOLID.lava]);
const total: Record<string, number> = {}, seenKind: Record<string, number> = {};
for (const c of cases) {
  let m: LevelMap; try { m = generateLevel(c.spec); } catch (e) { console.log(`${c.name} | bricht ab | ${(e as Error).message}`); continue; }
  const say = (k: string, what: string, key = '') => { total[k] = (total[k] ?? 0) + 1; if (key) seenKind[`${k} ${key}`] = (seenKind[`${k} ${key}`] ?? 0) + 1; console.log(`${c.name} | ${k} | ${what}`); };
  const { things, field } = thingsOf(m);
  if (want('steckt')) { for (const q of clashes(things)) say('steckt', `${tell(m, q)} ${where(m, q.a.x, q.a.z)}`, [name(q.a), name(q.b)].sort().join('+')); for (const b of buried(things, field)) say('steckt', `im Gelände: ${name(b.t)} ${b.area.toFixed(2)} m² ${where(m, b.t.x, b.t.z)}`, `Gelände+${name(b.t)}`); }
  for (const t of things) {
    if (t.group === 'rand' || t.group === 'tor') continue; const cols = [...columns(t)]; if (!cols.length) continue;
    if (want('schwebt') && !AIR.test(t.kind)) floats(t, cols, field, (s) => say('schwebt', `${name(t)} ${s} ${where(m, t.x, t.z)}`, name(t)));
    if (want('versunken') && t.kind !== 'flotsam') { const top = Math.max(...cols.map((q) => q.hi)), near = field.fillAt(t.x, t.z); if (t.off && WET.has(near) && top < -0.1) say('versunken', `${name(t)} Oberkante ${top.toFixed(2)} ${where(m, t.x, t.z)}`, name(t)); if (t.off && DEEP.has(near) && top < -1.2) say('versunken', `${name(t)} im Abgrund, Oberkante ${top.toFixed(1)} ${where(m, t.x, t.z)}`, name(t)); }
  }
  if (want('ufer')) for (const t of things) { if ((t.group !== 'prop' && t.group !== 'ding') || t.off || !/^(well|flower_bed|wheat|haystack|table|feast|bunk|tent|bath_tub|statue|statue_giant|obelisk|altar|loom|lore|quest|smoke_hut|farmhouse|easel|bookshelf|candles)$/.test(t.kind)) continue; let wet = 0, all = 0; for (const q of columns(t)) if (q.lo < t.y + 0.25) { all++; if (m.ground[Math.floor(q.z) * m.w + Math.floor(q.x)] === GROUND.shallow) wet++; } if (wet > all * 0.1 && (wet < all * 0.9 || /^(flower_bed|wheat|haystack|candles|table|feast|bunk|tent|lore|loom|bookshelf|easel)$/.test(t.kind))) say('ufer', `${name(t)} ${((wet / all) * 100).toFixed(0)} % im Flachwasser ${where(m, t.x, t.z)}`, name(t)); }
  if (want('pfosten')) for (const t of things) { if (!/^(bunting|laundry|lamp_line|cloth_line)$/.test(t.kind)) continue; const feet = [...columns(t)].filter((q) => q.lo < t.y + 0.3); for (const o of things) { if (o === t || o.kind === t.kind || o.group === 'rand' || (o.kind === 'beat' /* Zielring gehört zum Bild */) || Math.hypot(o.x - t.x, o.z - t.z) > (o.solid.reach * o.scale + t.solid.reach * t.scale) || SOFT.has(o.kind)) continue; const S = o.solid, c = Math.cos(o.rot) / o.scale, s = Math.sin(o.rot) / o.scale; let n = 0; for (const q of feet) { const dx = q.x - o.x, dz = q.z - o.z, u = Math.floor((dx * c - dz * s) / C) - S.x0, v = Math.floor((dx * s + dz * c) / C) - S.z0; if (u >= 0 && v >= 0 && u < S.w && v < S.h && S.full[v * S.w + u]! & 0xff0) n++; } if (n > 1) say('pfosten', `${t.kind} in ${name(o)} ${where(m, t.x, t.z)}`, `${t.kind}+${name(o)}`); } }
  if (want('durch')) m.props.forEach((p) => solidLook(m, p, things, (s) => say('durch', s, `${p.kind}/${p.variant}`)));
  if (want('luft')) { const r = survey(m); for (const e of r.props) if (e.gap > 0.3 && !e.at.startsWith('mushroom_glow') /* gilt der Messung als Bewuchs */) say('luft', `${e.at} ${e.gap.toFixed(2)} m`, e.at.split(' ')[0]!); for (const e of r.edges) if (e.gap > 0.35) say('luft', `${e.at} ${e.gap.toFixed(2)} m`, e.at.slice(0, 6)); for (const e of r.drops) if (e.gap > 0.7) say('luft', `${e.at} ${e.gap.toFixed(2)} m`, e.at.slice(0, 7)); }
  if (want('weg')) {
    const seen = onFoot(m, 0.55), all = m.sea ? (() => { const s = seen.slice(); for (const l of m.sea!.landings) flood(walkMask(m, 0.55), m.w, l.x, l.z).forEach((v, i) => { if (v) s[i] = 1; }); return s; })() : seen;
    /* Orte hinter vereisten Türen betritt man durch die Tür */ for (const i of m.interactables) if (i.kind === 'ice_door' && i.data.exit) flood(walkMask(m, 0.55), m.w, i.x + Math.sin(i.rot) * 2, i.z + Math.cos(i.rot) * 2).forEach((v, k) => { if (v) all[k] = 1; });
    for (const r of m.rooms) { if (!reached(all, m.w, r.x, r.z, 6)) say('weg', `${r.name} nicht erreichbar`); if (r.tags.includes('leaky')) say('weg', `${r.name} undicht (${r.type})`); }
    for (const i of m.interactables) if (!/^(flotsam|boat)$/.test(i.kind) && !reached(all, m.w, i.x, i.z, i.radius + 1.2)) say('weg', `${i.kind} nicht erreichbar ${where(m, i.x, i.z)}`, i.kind);
    if (!m.sea) for (const b of blockedRoads(m)) say('weg', b); const twice = m.rooms.map((r) => r.name).filter((n, i, l) => l.indexOf(n) !== i); if (twice.length) say('weg', `Raum doppelt: ${twice.join(', ')}`);
  }
  if (want('leer')) for (const r of m.rooms) { const seen = things.filter((t) => { if (t.group === 'rand' || t.group === 'tor') return false; const dx = t.x - r.x, dz = t.z - r.z, re = (dx - dz) * Math.SQRT1_2, hi = (-dx - dz) * Math.SQRT1_2; return Math.abs(re) < 12 && hi > -6 && hi < 9.5; }), big = seen.filter((t) => { let top = 0; for (const q of columns(t)) top = Math.max(top, q.hi); return top > 1.9 || t.solid.reach * t.scale > 1.6; }); if (big.length < 2 && !r.tags.includes('annex') && r.type !== 'boss') say('leer', `${r.name}: ${big.length} Großes, ${seen.length} Dinge im Bild (${big.map(name).join(' ')})`, r.name); }
  if (want('licht')) for (const l of m.lights) { const d = Math.min(...things.map((t) => (GLOWS.test(t.kind) || t.group === 'ding' ? Math.hypot(t.x - l.x, t.z - l.z) - t.solid.reach * t.scale * 0.6 : 99)), 99); if (d > 1.2) say('licht', `Schein ${l.color} ohne Quelle, nächstes Leuchtende ${d.toFixed(1)} m ${where(m, l.x, l.z)}`, l.color); }
}
function floats(t: Thing, cols: { x: number; z: number; lo: number; hi: number }[], field: Field, say: (s: string) => void) {
  const low = Math.min(...cols.map((q) => q.lo)); let gap = 1e9, base = 0, bare = 0;
  for (const q of cols) { const h = field.heightAt(q.x, q.z), wet = field.solidAt(q.x, q.z) && WET.has(field.fillAt(q.x, q.z)); gap = Math.min(gap, q.lo - (wet ? Math.max(h, -0.18) : h)); if (q.lo < low + 0.2 * t.sy) { base++; if (h < q.lo - 0.8 && !wet) bare++; } }
  if (gap > 0.12) say(`${gap.toFixed(2)} m über dem Boden`); else if (bare / base > 0.5 /* Felsen, Trümmer und Türme am Rand dürfen überstehen */ && base * (C * t.scale) ** 2 > 0.05) say(`ragt zu ${((bare / base) * 100).toFixed(0)} % über die Kante`);
}
function solidLook(m: LevelMap, p: PropPlacement, things: Thing[], say: (s: string) => void) {
  if (p.hidden || SOFT.has(p.kind) || p.kind === 'kelp' /* Pflanze */ || p.kind === 'rubble' /* Schutt übersteigt man */ || bodiesOf(p).length || AIR.test(p.kind)) return; if (m.solid[Math.floor(p.z) * m.w + Math.floor(p.x)]) return; const t = things.find((q) => q.group === 'prop' && q.kind === p.kind && q.x === p.x && q.z === p.z); if (!t) return;
  const lo = Math.max(0, Math.ceil((0.45 / t.sy - FLOOR) / BAND)), hi = Math.min(31, Math.floor((1.5 / t.sy - FLOOR) / BAND)); let area = 0; for (const i of t.solid.cells) { let n = 0; for (let b = lo; b <= hi; b++) if ((t.solid.full[i]! >>> b) & 1) n++; if (n >= 2) area += (C * t.scale) ** 2; }
  if (area > 0.12) say(`${p.kind}/${p.variant} ${area.toFixed(2)} m² auf Leibhöhe${p.soft ? ' (soft)' : ''} ${where(m, p.x, p.z)}`);
}
console.log(`\n${cases.length} Karten`, JSON.stringify(total)); for (const [k, n] of Object.entries(seenKind).sort((a, b) => b[1] - a[1]).slice(0, Number(env.ARTEN ?? 60))) console.log(`  ${n}× ${k}`);
