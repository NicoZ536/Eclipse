import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { FILM_FILES } from '../src/audio/film';
import { BEING, BOSS_CUES, GEFAHR, signOf, strikeOf } from '../src/audio/danger';
import { FOE_FX } from '../src/audio/foes';
import { FAMILIES, MATERIAL, impactSound } from '../src/audio/hits';
import { KITS, KIT_FX, LAUNCH, ZONE_TICK, kitOf } from '../src/audio/kits';
import { MY_STATUS } from '../src/audio/self';
import { HALLS, ROOMS, lengthOf } from '../src/audio/reverb';
import type { RoomClass } from '../src/audio/rooms';
import { CAPS, MIB, TOTAL, postOf, type Post } from '../src/audio/bank';
import { MANIFEST, PIECES, SOUNDS } from '../src/audio/manifest';
import { levelOf, limitsOf } from '../src/audio/mix';
import { CORE, CORE_LOOPS, DEEP, ELITE, RARE, START, bossSounds, foeSounds, kitSounds, fewSounds, placeSounds, regionSounds, scoreSounds, share } from '../src/audio/preload';
import { soften } from '../src/audio/sounds';
import { STEP_SOUNDS } from '../src/audio/steps';
import { NPCS } from '../src/data/npcs';
import '../src/sim/content';
import { KEEPER } from '../src/ui/panels/buildings/keepers';
import type { Tone } from '../src/contracts/sim';
import { RECIPES } from '../src/audio/synth';
import { STAGE_NEEDED } from '../src/audio/stages';
import * as zones from '../src/audio/zones';
import { ARENA, LOOT_SOUND, UI_SOUND, USE_SOUND, WORLD_FX, gateSound } from '../src/audio/worldCues';
import { giftsOf } from '../src/audio/gifts';
import { LAID, PARTING, RISE, ZONE_LOOP, ZONE_SOUND } from '../src/audio/zones';
import { BOSS_IDS, MINI_BOSS_IDS, STORY_BOSSES, CLASS_WEAPONS, ELEMENTS, EXPEDITION_REGIONS, GROUND, type BossId, type ClassId, type RegionId } from '../src/contracts/ids';
import { Abilities, Classes, Enemies, Regions } from '../src/sim/registry';
import { LENT_VOICE } from '../src/audio/standIns';

/** Zonen, die ein Boss legt und die klingen (src/data/bosses, src/sim/ai/bosses) */
const BOSS_ZONES = {
  hollow_stag: ['antler_roots', 'hoof_ring', 'thorn_ring', 'thorn_trail'], fallen_guardian: ['eclipse_ring', 'eclipse_wave', 'ground_wave', 'shadow_pool', 'eclipse_burst', 'eclipse_void'],
  drowned_oracle: ['undertow', 'tide_gap', 'drowning_flood', 'gaze_beam', 'mirror_burst', 'safe_bubble', 'tidal_wave', 'cold_spring', 'geyser'], ash_tyrant: ['ash_ring', 'ember_pool', 'lava_fissure', 'leap_landing', 'ash_meteor', 'forge_embers', 'hunting_fissure', 'lava_flood'],
  eclipse_heart: ['eclipse_dark', 'wandering_void', 'echo_embers', 'echo_flood', 'echo_hammer', 'echo_shockring', 'echo_stag_lane', 'echo_wave', 'fold_exit', 'fold_scar', 'heart_counter_ring', 'heart_ring', 'void_beam', 'void_rift_line', 'void_thorn'],
  light_keeper: ['wreath_ray', 'disc_flash', 'lens_spot', 'hook_ring', 'tower_sweep', 'mirror_ray', 'open_lens', 'mirror_shade'], chain_marshal: ['jar_beam', 'light_drop', 'shard_line', 'jar_shard'],
};
const root = fileURLToPath(new URL('..', import.meta.url)), size = (f: string) => statSync(`${root}public/audio/${f}`).size;
/** alle Laute */ const voices = Object.values(MANIFEST.voice).flatMap((p) => Object.values(p).flat());
const known = (n: string) => !!MANIFEST.sfx[n]?.length || n in RECIPES;
const measured = JSON.parse(readFileSync(`${root}tools/audio/messwerte.json`, 'utf8')) as Record<string, [number, number, number, number | null]>, open = JSON.parse(readFileSync(`${root}tools/audio/offen.json`, 'utf8')) as Record<'B' | 'C' | 'D', string[]>;
/** Kanäle aus dem ersten MP3-Rahmen */
const channels = (f: string) => { const b = readFileSync(`${root}public/audio/${f}`); let o = b.toString('latin1', 0, 3) === 'ID3' ? 10 + ((b[6]! << 21) | (b[7]! << 14) | (b[8]! << 7) | b[9]!) : 0; while (b[o] !== 0xff || (b[o + 1]! & 0xe0) !== 0xe0) o++; return b[o + 3]! >> 6 === 3 ? 1 : 2; };
/** dekodierte Größe aller Fassungen in Byte */ const decoded = (n: string) => (MANIFEST.sfx[n] ?? []).reduce((s, f) => s + measured[f]![0] * SOUNDS[n]!.rate * 4 * channels(f), 0);

/** Boss des Gebiets; auf der Kette steht stattdessen eine Schmiedin am Amboss */ const lordOf = (r: RegionId): BossId => Regions.get(r).boss ?? 'chain_daughter';
describe('Audiodateien', () => {
  it('jede Datei im Verzeichnis existiert, ist MP3 und hat eine brauchbare Größe', () => {
    const all: [string, number, number][] = [...Object.values(MANIFEST.sfx).flat().map((f): [string, number, number] => [f, 1_000, 600_000]), ...voices.map((f): [string, number, number] => [f, 1_500, 16_000]), ...Object.values(MANIFEST.ambience).map((f): [string, number, number] => [f, 100_000, 800_000]), ...Object.values(MANIFEST.music).map((f): [string, number, number] => [f, 50_000, 6_000_000])];
    expect(all.length).toBeGreaterThan(800);
    for (const [f, min, max] of all) { const n = size(f); expect(n, f).toBeGreaterThan(min); expect(n, f).toBeLessThan(max); const b = readFileSync(`${root}public/audio/${f}`).subarray(0, 3); expect(b.toString('latin1') === 'ID3' || (b[0] === 0xff && (b[1]! & 0xe0) === 0xe0), f).toBe(true); }
  });
  it('das Verzeichnis entspricht dem Ordnerinhalt', () => { expect(() => execFileSync(process.execPath, [`${root}tools/audiomanifest.mjs`, '--check'], { stdio: 'pipe' })).not.toThrow(); });
  it('jedes Gebiet hat seine Umgebung', () => { for (const r of ['hub', ...EXPEDITION_REGIONS]) expect(MANIFEST.ambience[r], r).toBeTruthy(); });
});

describe('Sparen ohne hörbaren Verlust', () => {
  it('Dauertöne und Rufe mit hörbaren Höhen behalten ihre Dekodierrate', () => {
    for (const n of ['eclipse_bed', 'ak_ton_d', 'ak_puls_d', 'ak_puls_e', 'em_void', 'em_crystal', 'eclipse_shift', 'mill_grind', 'bell_tower']) expect(SOUNDS[n]!.rate, n).toBeGreaterThanOrEqual(24000);
    for (const n of ['boss_hollow_stag_roar', 'do_gasp', 'elite_mark', ...Object.keys(SOUNDS).filter((x) => /^mb_(captain|smith)_|^mb_priest_(intro|turn)/.test(x))]) expect(SOUNDS[n]!.rate, n).toBeGreaterThanOrEqual(32000);
  });
  it('eine Datei, die im leisen Rest endet, klingt weich aus; was schon still endet, bleibt unberührt', () => {
    const make = (end: number) => { const d = new Float32Array(24000).fill(end); d.fill(0.5, 0, 12000); return { length: d.length, numberOfChannels: 1, sampleRate: 24000, duration: 1, getChannelData: () => d } as unknown as AudioBuffer; };
    const cut = make(0.002); soften(cut); const d: number[] = Array.from(cut.getChannelData(0) as Float32Array); expect(d.at(-1)).toBe(0); expect(Math.max(...d.slice(-289).map((v, i, a) => (i ? Math.abs(v - a[i - 1]!) : 0)))).toBeLessThan(2e-5); expect(d[24000 - 289]).toBeCloseTo(0.002, 6);
    const calm = make(1e-4); soften(calm); expect(calm.getChannelData(0).at(-1)).toBeCloseTo(1e-4, 8);
  });
  it('Schleifen kehren weit genug vor dem Dateiende um, um davon nichts zu merken', () => { for (const [n, s] of Object.entries(SOUNDS)) s.loop?.forEach((l, i) => expect(measured[MANIFEST.sfx[n]![i]!]![0] - l[1], n).toBeGreaterThan(0.03)); });
});

describe('Laute der Personen', () => {
  const TONES: Tone[] = ['neutral', 'happy', 'laugh', 'sad', 'surprised', 'angry', 'think', 'hurt', 'threat', 'triumph'], BOSS_TONES: Tone[] = ['neutral', 'laugh', 'sad', 'angry', 'hurt', 'threat', 'triumph'], people = [...NPCS.map((n) => n.id).filter((id) => !LENT_VOICE[id]), 'c_guardian', 'c_arcanist', 'c_hunter', 'c_healer'];
  const heard = JSON.parse(readFileSync(`${root}tools/audio/laute.messwerte.json`, 'utf8')) as Record<string, [seconds: number, lufs: number, peak: number, lead: number]>, isBoss = (f: string) => (STORY_BOSSES as string[]).includes(f.split('/')[0]!);
  it('jede Person hat zu jeder Stimmung einen Laut in mindestens zwei Fassungen', () => {
    for (const p of people) for (const t of TONES) expect(MANIFEST.voice[p]?.[t]?.length ?? 0, `${p}/${t}`).toBeGreaterThanOrEqual(['neutral', 'think', 'happy'].includes(t) ? 3 : 2);
    for (const b of STORY_BOSSES) for (const t of BOSS_TONES) expect(MANIFEST.voice[b]?.[t]?.length ?? 0, `${b}/${t}`).toBeGreaterThanOrEqual(2);
  });
  it('jeder Sprecher in den Texten hat genau die Stimmung, die seine Zeile verlangt', () => {
    const lines: [who: string, tone: Tone, text: string][] = [], own = (w: string | undefined, d: string) => (w === undefined ? d : null);
    for (const n of NPCS) { for (const l of n.idle) lines.push([n.id, l.tone ?? 'neutral', l.text]); for (const t of n.talks) for (const s of Object.values(t.steps)) { const who = s.sound ?? own(s.who, n.id); if (who) for (const [tone, text] of [[s.tone, s.text], ...(s.alt ?? []).map((a) => [a[2] ?? s.tone, a[1]]), ...(s.group ? [[s.group.tone ?? s.tone, s.group.text]] : [])] as [Tone | undefined, string][]) lines.push([who, tone ?? 'neutral', text]); } }
    for (const k of Object.values(KEEPER)) for (const l of k.lines) lines.push([k.npc, l.tone, l.text]);
    for (const [name, tone, text] of lines) { const who = LENT_VOICE[name] ?? name; expect(MANIFEST.voice[who]?.[tone]?.length ?? 0, `${who}/${tone}: ${text}`).toBeGreaterThan(0); } expect(lines.length).toBeGreaterThan(100);
  });
  it('jede Datei gehört zu einer Person und einer Stimmung, keine zwei sind gleich', () => {
    expect(Object.keys(MANIFEST.voice).sort()).toEqual([...people, ...STORY_BOSSES].sort()); const found = readdirSync(`${root}public/audio/voice`, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.mp3')).map((f) => `voice/${f}`).sort(); expect(found).toEqual([...voices].sort()); expect(new Set(voices.map((f) => readFileSync(`${root}public/audio/${f}`).toString('base64'))).size).toBe(voices.length);
  });
  it('alle sind kurz, setzen sofort ein, sind gleich laut und übersteuern nicht; zusammen bleiben sie klein', () => {
    expect(Object.keys(heard).map((k) => `voice/${k}.mp3`).sort()).toEqual([...voices].sort());
    for (const [k, [seconds, lufs, peak, lead]] of Object.entries(heard)) { expect(seconds, k).toBeGreaterThanOrEqual(0.29); expect(seconds, k).toBeLessThanOrEqual(isBoss(k) ? 1.65 : 1.25); expect(Math.abs(lufs + 18), `${k}: ${lufs} LUFS`).toBeLessThanOrEqual(0.7); expect(peak, k).toBeLessThanOrEqual(-1.5); expect(lead, k).toBeLessThanOrEqual(10); }
    expect(voices.reduce((s, f) => s + size(f), 0)).toBeLessThan(2.4e6);
  });
});

describe('Klangnamen', () => {
  /** ohne die eigenen Klänge der Etappen: Die kommen mit dem, der sie braucht (tests/audio.stages.test.ts) */ const ZONE_SOUND = Object.fromEntries(Object.entries(zones.ZONE_SOUND).filter(([, z]) => !STAGE_NEEDED.has(z.name)));
  it('jeder Name aus den Tabellen hat Datei oder Rezept', () => {
    const names = [...CORE, ...CORE_LOOPS, ...DEEP, ...RARE, ...START, ...Object.values(ARENA), ...Object.values(UI_SOUND).flat(), ...Object.values(WORLD_FX).flatMap((s) => [s[0], ...(s[2] ? [s[2]] : [])]), ...STEP_SOUNDS, 'sy_coop', ...ELEMENTS.map(impactSound).filter((n) => n !== null), ...Object.values(LOOT_SOUND), ...Object.values(USE_SOUND).filter((n) => n !== null), ...Object.values(FOE_FX).map((f) => f[0]), ...Object.values(ZONE_SOUND).flatMap((s) => [s.name, ...(s.plus ? [s.plus] : [])]), ...Object.values(ZONE_LOOP),
      ...Object.values(GEFAHR).filter((n) => n !== null), ...Object.values(BEING).map((b) => `fw_${b}`), ...Object.values(BOSS_CUES).flat().filter(Boolean), ...Object.keys(BEING).map(strikeOf), ...Object.values(MATERIAL), ...Object.values(MY_STATUS), ...Object.keys(KITS).flatMap(kitOf), ...Object.values(KIT_FX).map((f) => f.name), ...Object.values(LAUNCH).map((l) => l[0]), ...Object.values(ZONE_TICK).map((l) => l[0]),
      ...FAMILIES.flatMap((f) => ['attack', 'hurt', 'death'].map((k) => `en_${f}_${k}`)), ...BOSS_IDS.flatMap((b) => ['roar', 'phase', 'death'].map((k) => `boss_${b}_${k}`)), ...BOSS_IDS.flatMap(bossSounds), ...(['hub', ...EXPEDITION_REGIONS] as RegionId[]).flatMap(regionSounds), ...Object.values(CLASS_WEAPONS).flat().flatMap((w) => [...kitOf(`${w}_l1`), ...kitOf(`${w}_h`)])];
    expect([...new Set(names)].filter((n) => !known(n!))).toEqual([]);
  });
  it('jeder wörtlich genannte Name im Code hat Datei oder Rezept', () => {
    const src = readdirSync(`${root}src/audio`).map((f) => readFileSync(`${root}src/audio/${f}`, 'utf8')).join('\n'), ui = [...readFileSync(`${root}src/contracts/app.ts`, 'utf8').matchAll(/ui\(sound: ([^)]+)\)/g)][0]![1]!;
    const names = [...src.matchAll(/(?:cue\((?:[^'(),]*\? )?|name: |fallback: |load\(|play\(\{ name: |own\(|say\(|layer\()'([a-z_]+)'/g), ...ui.matchAll(/'([a-z]+)'/g)].map((m) => (m[1]! in UI_SOUND ? UI_SOUND[m[1] as keyof typeof UI_SOUND][0] : m[1]!)); expect(names.length).toBeGreaterThan(30); expect(names.filter((n) => !known(n))).toEqual([]);
  });
  it('jede Datei wird irgendwo ausgelöst oder steht als offen in der Liste, jede hat einen gemessenen Pegel', () => {
    const src = ['src/audio', 'src/contracts', /* Drehbücher lösen auch aus */ 'src/film'].flatMap((d) => readdirSync(`${root}${d}`).filter((f) => f !== 'manifest.ts' && f !== 'mix.ts').map((f) => readFileSync(`${root}${d}/${f}`, 'utf8'))).join('\n');
    const pattern = /^(wp_|en_|fw_|cs_|boss_)/, chords = new Set([...EXPEDITION_REGIONS.flatMap((r, i) => [false, true].flatMap((fight) => [null, BOSS_IDS[i]!].flatMap((b) => scoreSounds(r, b, fight)))), ...[...BOSS_IDS, ...MINI_BOSS_IDS].flatMap((b) => scoreSounds('frostcrown', b, true)), /* auch bei ausgeschalteter Etappe angelegt */ ...scoreSounds('undercity', 'councilman', true), ...scoreSounds('hub'), /* Bosse ausgeschalteter Etappen */ ...BOSS_IDS.slice(EXPEDITION_REGIONS.length).flatMap((b) => scoreSounds('frostcrown', b, true))]), gates = ['thorns', 'fire', 'portcullis', 'veil'].flatMap((look) => [true, false].map((c) => gateSound({ look } as any, c)));
    const used = (n: string) => src.includes(`'${n}'`) || pattern.test(n) || chords.has(n) || gates.includes(n) || (n.startsWith('bed_') && MANIFEST.ambience[n.slice(4)] !== undefined);
    const idle = Object.values(open).flat(); expect(new Set(idle).size).toBe(idle.length); expect(Object.keys(SOUNDS).filter((n) => !used(n)).sort()).toEqual([...idle].sort());
    for (const [n, i] of Object.entries(SOUNDS)) { expect(Number.isFinite(i.level), n).toBe(true); expect(i.lufs.length, n).toBeGreaterThan(0); for (const [k, l] of i.lufs.entries()) { expect(Number.isFinite(l), n).toBe(true); expect(levelOf(n, k), n).toBeLessThan(24); } expect(limitsOf(n).length, n).toBeGreaterThan(0); }
  });
  it('Bodenarten sind vollständig vertont', () => { expect(Object.keys(GROUND)).toHaveLength(16); expect([...STEP_SOUNDS].sort()).toEqual(['foot_crystal', 'foot_dirt', 'foot_grass', 'foot_stone', 'foot_tile', 'foot_wood', 'step_ash', 'step_water']); });
  it('jede Fähigkeit und Ultimative der vier Klassen hat ihr eigenes Zeichen, jeder schwere Angriff eine Ansage', () => {
    const ids = (Object.keys(CLASS_WEAPONS) as ClassId[]).flatMap((c) => [...Classes.get(c).abilities, ...Classes.get(c).ultimates].map((x) => x.id)); expect(ids).toHaveLength(40);
    const marks = ids.map((id) => new Set(kitOf(id).filter((n) => !n.startsWith('cs_')))); for (const [i, m] of marks.entries()) { expect(m.size, ids[i]).toBeGreaterThan(0); expect(marks.filter((o) => [...o].sort().join() === [...m].sort().join()), ids[i]).toHaveLength(1); }
    for (const w of Object.values(CLASS_WEAPONS).flat()) expect(kitOf(`${w}_h`).length, w).toBeGreaterThanOrEqual(2);
  });
  it('vorgeladen wird, was beim Wirken wirklich erklingt', () => {
    for (const [c, weapons] of Object.entries(CLASS_WEAPONS)) for (const w of weapons) {
      const ids = [`${w}_l1`, `${w}_h`, ...Classes.get(c as ClassId).abilities.slice(0, 4).map((x) => x.id)], kit = kitSounds({ defId: c, level: 60, setup: { weapon: w, abilities: ids.slice(2), ultimate: Classes.get(c as ClassId).ultimates[0]!.id } } as any);
      for (const id of ids) for (const n of kitOf(id)) expect(kit, id).toContain(n);
    }
    for (const [i, r] of EXPEDITION_REGIONS.entries()) { for (const e of Regions.get(r).enemies) for (const n of [strikeOf(e.id)!, `fw_${BEING[e.id]}`, ...FAMILIES.includes(Enemies.get(e.id).family) ? [`en_${Enemies.get(e.id).family}_hurt`] : []]) expect(foeSounds(r), e.id).toContain(n); for (const id of Enemies.get(lordOf(r)).abilities) for (const n of BOSS_CUES[id]!.filter(Boolean)) expect([...bossSounds(lordOf(r)), ...CORE], id).toContain(n); }
    // Zeichen und Material liegen bei dem Gegner, der sie braucht, Einschläge kleiner Zonen im Kern
    for (const e of Enemies.all()) { const near = [...CORE, ...EXPEDITION_REGIONS.filter((r) => Regions.get(r).enemies.some((x) => x.id === e.id)).slice(0, 1).flatMap(foeSounds), ...(BOSS_IDS.includes(e.id as any) ? bossSounds(e.id as any) : [])]; if (near.length === CORE.length) continue; for (const n of [...e.abilities.map((a) => signOf(Abilities.get(a))), MATERIAL[e.id]]) if (n) expect(near, `${e.id}: ${n}`).toContain(n); }
    for (const z of Object.values(ZONE_SOUND)) if (!/^(boss_|ab_|eh_|fg_|hs_|ar_|at_|meteor|eclipse_blast|sp_)/.test(z.name) && !['beam_ignite', 'arrow_rain', 'pool_poison', 'co_trap_snap', 'co_trap_set'].includes(z.name)) expect(CORE).toContain(z.name);
    // Zonen der Bosse: Kommen, Einschlag, Schleife und Nachklang liegen bei jedem, der sie legt
    for (const [id, looks] of Object.entries(BOSS_ZONES)) { const near = [...CORE, ...CORE_LOOPS, ...bossSounds(id as any)]; for (const l of looks) { const names = [LAID[l]?.name, RISE[l]?.name, ZONE_SOUND[l]?.name, ZONE_LOOP[l], PARTING[l]?.name].filter(Boolean); expect(names, l).not.toEqual([]); expect(near, `${id}: ${l}`).toEqual(expect.arrayContaining(names)); } }
    const special = new Set(Object.values(BOSS_ZONES).flat()); for (const [l, n] of Object.entries(ZONE_LOOP)) if (!special.has(l) && n !== 'wk_pull_loop') expect(CORE_LOOPS).toContain(n);
    // Fangeisen und Sog kommen mit dem, der sie legt
    expect(giftsOf('c_hunter')).toEqual(expect.arrayContaining(['co_trap_set', 'co_trap_snap'])); for (const id of ['g_split_pull', 'g_leap_pull', 'lg_void_heart']) expect(giftsOf(id), id).toContain('wk_pull_loop');
    // Eliten gibt es in jedem Gebiet, ohne Boss
    for (const r of EXPEDITION_REGIONS) expect(share([...foeSounds(r), ...ELITE], r, false).stock).toEqual(expect.arrayContaining(['pool_poison', 'elite_mark', 'elite_death', 'ambush_hit'])); expect(foeSounds('valtheris')).toContain('arrow_rain');
  });
  it('alles Vorgeladene passt je Posten und zusammen in den Speicher, ganze Läufe samt Boss', () => {
    for (const [i, r] of EXPEDITION_REGIONS.entries()) for (const [c, weapons] of Object.entries(CLASS_WEAPONS)) for (const w of weapons) {
      const names = new Set(share([...START, ...kitSounds({ defId: c, level: 60, setup: null, look: { weapon: w } } as any), ...CORE, ...DEEP, ...CORE_LOOPS, ...bossSounds(lordOf(r)), ...fewSounds(r), ...placeSounds(r), ...RARE], r, true).ready), sum = {} as Record<Post, number>; for (const n of names) { const p = postOf(n, c as ClassId); sum[p] = (sum[p] ?? 0) + decoded(n) / MIB; }
      for (const [p, n] of Object.entries(sum)) expect(n, `${r}/${c}/${w}: ${p}`).toBeLessThan(CAPS[p as Post]); expect(Object.values(sum).reduce((x, y) => x + y, 0)).toBeLessThan(TOTAL);
    }
    const halls = Object.keys(ROOMS).map((r) => (lengthOf(r as RoomClass) * 48000 * 2 * 4) / MIB).sort((a, b) => b - a).slice(0, HALLS).reduce((a, b) => a + b, 0); expect((TOTAL + halls + 3 + 10) * MIB).toBeLessThan(56e6); // dazu die drei längsten Hallräume, Stimme und Musik
  });
  it('das Titelbild lädt unter 0,1 MB, alles Vorgeladene eines Gebiets ist sofort oder auf Bedarf da', () => {
    expect(START.flatMap((n) => MANIFEST.sfx[n]!).reduce((s, f) => s + size(f), 0)).toBeLessThan(100_000); for (const r of EXPEDITION_REGIONS) for (const n of placeSounds(r)) expect(SOUNDS[n]?.load, n).not.toBe('stream');
  });
  it('die Listen nennen jede Musikdatei, und keine Datei liegt unbenutzt im Ordner', () => {
    const listed = new Set([...Object.values(MANIFEST.sfx).flat(), ...voices, ...Object.values(MANIFEST.ambience), ...Object.values(PIECES).flatMap((p) => p.files), ...FILM_FILES]), found = readdirSync(`${root}public/audio`, { recursive: true, encoding: 'utf8' }).filter((f) => /\.\w+$/.test(f)); expect(found.filter((f) => !listed.has(f))).toEqual([]);
  });
});
