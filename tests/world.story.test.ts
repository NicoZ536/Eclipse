import { describe, expect, it } from 'vitest';
import { setupFor, spec, world } from './helpers';
import { World } from '../src/sim/World';
import type { DialogSpec, SimEvent } from '../src/contracts/sim';
import { BOSS_IDS, EXPEDITION_REGIONS, type RegionId } from '../src/contracts/ids';
import { LORE, loreById, loreOf } from '../src/data/lore';
import { HUB_NPCS, NPCS } from '../src/data/npcs';
import { ARRIVAL } from '../src/data/story/arrival';
import { BOSS_LINES } from '../src/data/story/bossLines';
import { ENDING, ENDING_AGAIN } from '../src/data/story/ending';
import { REGION_TEXT, bossLine, type BossMoment } from '../src/data/story/regions';
import { isCore, type TalkDef } from '../src/data/story/types';
import { REST, VISIONS } from '../src/data/story/visions';
import { arrivalLine, endingFor, hasNews, openTalk, openVision, readLore } from '../src/sim/world/talk';
import { story, storyOf } from '../src/sim/world/api';

const TALKS: TalkDef[] = [...NPCS.flatMap((n) => n.talks), ...VISIONS, ENDING, ENDING_AGAIN];
const BOSS_FLAGS = BOSS_IDS.map((b) => `boss_${b}`);
const MOMENTS: BossMoment[] = ['intro', 'phase2', 'phase3', 'death'];
const words = (s: string) => s.split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t)).length;
const hub = (flags: string[] = [], region: RegionId = 'hub') => world({ region, empty: true, setup: { story: flags } });
const lastDialog = (ev: SimEvent[], pid: number) => ev.filter((e): e is Extract<SimEvent, { type: 'dialog' }> => e.type === 'dialog' && e.playerId === pid).at(-1)?.dialog;
const flagsIn = (ev: SimEvent[]) => ev.filter((e): e is Extract<SimEvent, { type: 'story' }> => e.type === 'story').map((e) => e.flag);
/** beantwortet Dialoge, bis keiner mehr folgt; `pick` wählt die Antwort */
function play(w: World, pid: number, pick: (d: DialogSpec, n: number) => string) {
  const seen: DialogSpec[] = [], events: SimEvent[] = []; let ev = w.drain();
  for (let n = 0; ; n++) {
    events.push(...ev); const d = lastDialog(ev, pid); if (!d) return { seen, events };
    if (n > 30) throw new Error(`Gespräch endet nicht: ${d.id}`);
    seen.push(d); w.command(pid, { cmd: 'dialog', dialogId: d.id, option: pick(d, n) }); ev = w.drain();
  }
}
const first = (d: DialogSpec) => d.options[0]!.id;
/** alle Antwortfolgen eines Gesprächs */
function paths(t: TalkDef, step = t.start, trail: number[] = []): number[][] {
  if (trail.length > 20) throw new Error(`Kreis in ${t.id}`);
  return t.steps[step]!.options.flatMap((o, k) => (o[1] && o[1] !== 'close' ? paths(t, o[1], [...trail, k]) : [[...trail, k]]));
}
let shared: World | undefined;
/** öffnet genau dieses Gespräch für einen frischen Spieler: alles davor gilt als geführt */
function openExactly(t: TalkDef) {
  const n = NPCS.find((v) => v.talks.includes(t)), list = n?.talks ?? VISIONS, flags = [...(t.needs ?? []), ...(t.later ? [t.later] : []), ...list.slice(0, Math.max(0, list.indexOf(t))).map((v) => v.id)];
  const w = (shared ??= hub().w), p = w.addPlayer(setupFor('guardian', { story: flags })); w.drain();
  if (t === ENDING || t === ENDING_AGAIN) { if (t === ENDING_AGAIN) { story(w, p.id, ENDING.id); w.drain(); } endingFor(w, p.id); } else if (n) openTalk(w, p.id, n.id); else openVision(w, p.id);
  return { w, p };
}

describe('Texte', () => {
  it('bleiben unter 50 Wörtern und ohne Leerstellen', () => {
    const all: [string, string][] = [
      ...TALKS.flatMap((t) => Object.entries(t.steps).flatMap(([k, s]) => [[`${t.id}.${k}`, s.text], ...(s.alt ?? []).map((a) => [`${t.id}.${k}.alt`, a[1]])] as [string, string][])),
      ...NPCS.flatMap((n) => n.idle.map((l, k) => [`${n.id}.${k}`, l.text] as [string, string])), ...LORE.map((l) => [l.id, l.text] as [string, string]), ...REST.map((l) => ['rest', l.text] as [string, string]),
      ...Object.values(ARRIVAL).flat().map((l) => ['arrival', l.text] as [string, string]),
    ];
    for (const [id, t] of all) { expect(words(t), id).toBeLessThanOrEqual(50); expect(words(t), id).toBeGreaterThan(0); expect(t, id).not.toMatch(/"|\s{3,}|TODO|\.\.\./); expect((t.match(/„/g) ?? []).length, `${id}: Anführungszeichen`).toBe((t.match(/“/g) ?? []).length); }
    for (const t of TALKS) for (const s of Object.values(t.steps)) for (const o of s.options) expect(words(o[0]), `${t.id}: ${o[0]}`).toBeLessThanOrEqual(9);
    for (const b of BOSS_IDS) for (const v of ['first', 'again'] as const) for (const m of MOMENTS) for (const l of BOSS_LINES[b][v][m]) expect(words(l), l).toBeLessThanOrEqual(22);
  });
  it('haben eindeutige IDs, und kein Text kommt doppelt vor', () => {
    const ids = [...TALKS.map((t) => t.id), ...LORE.map((l) => `lore_${l.id}`)]; expect(new Set(ids).size).toBe(ids.length);
    const texts = [...LORE.map((l) => l.text), ...NPCS.flatMap((n) => n.idle.map((l) => l.text)), ...TALKS.flatMap((t) => Object.values(t.steps).map((s) => s.text))]; expect(new Set(texts).size).toBe(texts.length);
    for (const t of TALKS) expect(t.id).toMatch(/^(talk|vision|story|ending)_/);
  });
  it('erreichen den vereinbarten Umfang', () => {
    for (const n of HUB_NPCS) { expect(n.talks.length, n.id).toBeGreaterThanOrEqual(7); expect(n.idle.length, n.id).toBeGreaterThanOrEqual(4); expect(n.talks.filter((t) => paths(t).length > 1).length, n.id).toBeGreaterThanOrEqual(5); }
    expect(LORE.length).toBeGreaterThanOrEqual(36); expect(loreOf('hub').length).toBeGreaterThanOrEqual(4); for (const r of EXPEDITION_REGIONS) expect(loreOf(r).length, r).toBeGreaterThanOrEqual(6);
    expect(VISIONS.length).toBeGreaterThanOrEqual(6); for (const v of VISIONS) for (const p of paths(v)) { expect(p.length, v.id).toBeGreaterThanOrEqual(2); expect(p.length, v.id).toBeLessThanOrEqual(4); }
    const intro = NPCS[0]!.talks[0]!; for (const p of paths(intro)) expect(p.length).toBeLessThanOrEqual(4);
  });
});

describe('Gespräche', () => {
  it('bestehen nur aus erreichbaren Schritten mit gültigen Zielen', () => {
    for (const t of TALKS) {
      const seen = new Set<string>(), todo = [t.start];
      while (todo.length) { const k = todo.pop()!; if (seen.has(k)) continue; seen.add(k); const s = t.steps[k]; expect(s, `${t.id}.${k}`).toBeTruthy(); expect(s!.options.length, `${t.id}.${k}`).toBeGreaterThan(0); for (const o of s!.options) if (o[1] && o[1] !== 'close') todo.push(o[1]); }
      expect([...seen].sort(), t.id).toEqual(Object.keys(t.steps).sort());
    }
  });
  it('lassen sich über jede Antwortfolge beenden und setzen ihr Flag genau einmal', () => {
    let count = 0;
    for (const t of TALKS) for (const path of paths(t)) {
      const { w, p } = openExactly(t), r = play(w, p.id, (_d, n) => _d.options[path[n]!]!.id); count++;
      expect(r.seen.length, `${t.id} ${path}`).toBe(path.length); expect(r.seen[0]!.text).toBe(t.steps[t.start]!.text);
      expect(flagsIn(r.events).filter((f) => f === t.id).length, t.id).toBe(t === ENDING_AGAIN ? 0 : 1); expect(new Set(flagsIn(r.events)).size).toBe(flagsIn(r.events).length);
    }
    expect(count).toBeGreaterThan(120);
  });
  it('bleiben neu, wenn man vor dem Kern geht, und gelten als gelesen, wenn der Kern zu sehen war', () => {
    for (const t of TALKS.filter((v) => v !== ENDING_AGAIN)) {
      const early = openExactly(t), a = play(early.w, early.p.id, () => 'close'); expect(flagsIn(a.events), t.id).toEqual(isCore(t.steps[t.start]!) ? [t.id] : []);
      const path = paths(t)[0]!, late = openExactly(t), b = play(late.w, late.p.id, (d, n) => (n === path.length - 1 ? 'close' : d.options[path[n]!]!.id)); expect(flagsIn(b.events), t.id).toContain(t.id);
    }
  });
  it('gibt es zu jedem Fortschrittsstand, dazu danach mindestens vier Alltagszeilen', () => {
    for (let k = 0; k <= BOSS_FLAGS.length; k++) for (const n of NPCS) {
      const { w, p } = hub(BOSS_FLAGS.slice(0, k)); w.drain(); if (HUB_NPCS.includes(n)) expect(hasNews(w, p.id, n.id), `${n.id} ${k}`).toBe(true);
      let guard = 0; const talks: string[] = []; while (hasNews(w, p.id, n.id)) { openTalk(w, p.id, n.id); talks.push(play(w, p.id, first).seen[0]!.text); expect(++guard).toBeLessThan(20); }
      expect(new Set(talks).size).toBe(talks.length); if (HUB_NPCS.includes(n)) expect(talks.length, `${n.id} ${k}`).toBe(Math.max(1, k));
      const idle = new Set<string>(); for (let i = 0; i < 6; i++) { openTalk(w, p.id, n.id); const r = play(w, p.id, first); expect(r.seen.length).toBe(1); expect(flagsIn(r.events)).toEqual([]); idle.add(r.seen[0]!.text); }
      expect(idle.size, `${n.id} ${k}`).toBeGreaterThanOrEqual(4);
    }
  });
  it('folgen dem Fortschritt; die letzte Nacht erst beim nächsten Besuch', () => {
    const { w, p } = hub(BOSS_FLAGS); w.drain(); while (hasNews(w, p.id, 'brannoc')) { openTalk(w, p.id, 'brannoc'); play(w, p.id, first); }
    expect(storyOf(w, p.id).has('talk_brannoc_heart')).toBe(true); expect(storyOf(w, p.id).has('talk_brannoc_night')).toBe(false);
    const again = hub([...storyOf(w, p.id)]); again.w.drain(); expect(hasNews(again.w, again.p.id, 'brannoc')).toBe(true); openTalk(again.w, again.p.id, 'brannoc');
    const r = play(again.w, again.p.id, first); expect(r.seen[1]!.text).toBe(NPCS[1]!.talks.at(-1)!.steps.turn!.alt![1]![1]); // erinnert sich an die erste Antwort
    expect(hasNews(again.w, again.p.id, 'brannoc')).toBe(false);
  });
  it('merken Neuigkeiten mitten im Lauf und kennen Unbekannte nicht', () => {
    const { w, p } = hub(); w.drain(); openTalk(w, p.id, 'veyra'); play(w, p.id, first); expect(hasNews(w, p.id, 'veyra')).toBe(false);
    story(w, p.id, BOSS_FLAGS[0]!); expect(hasNews(w, p.id, 'veyra')).toBe(true); w.drain(); openTalk(w, p.id, 'niemand'); expect(w.drain()).toEqual([]); expect(hasNews(w, p.id, 'niemand')).toBe(false);
  });
  it('doppelt geöffnet zählt nur einmal', () => {
    const { w, p } = hub([...BOSS_FLAGS.slice(0, 4), ...NPCS[1]!.talks.slice(0, 4).map((t) => t.id)]); w.drain(); openTalk(w, p.id, 'brannoc'); const a = lastDialog(w.drain(), p.id)!; openTalk(w, p.id, 'brannoc'); const b = lastDialog(w.drain(), p.id)!; expect(a.id).not.toBe(b.id); // das zweite Öffnen ersetzt das erste; dessen Kennung ist wertlos
    const all: SimEvent[] = []; for (const [d, opt] of [[a, 'o0'], [b, 'o1']] as const) { w.command(p.id, { cmd: 'dialog', dialogId: d.id, option: opt }); all.push(...play(w, p.id, first).events); }
    const flags = flagsIn(all); expect(flags.filter((f) => f === 'talk_brannoc_tyrant').length).toBe(1); expect(flags.filter((f) => f.startsWith('story_')).length).toBe(1);
  });
});

describe('Feuer, Fundstücke und Ende', () => {
  it('zeigt Visionen der Reihe nach und danach Ruheszenen', () => {
    const { w, p } = hub(); w.drain(); expect(hasNews(w, p.id, 'fire')).toBe(true); openVision(w, p.id); expect(flagsIn(play(w, p.id, first).events)).toEqual(['vision_prolog']); expect(hasNews(w, p.id, 'fire')).toBe(false);
    openVision(w, p.id); const r = play(w, p.id, first); expect(r.seen.length).toBe(1); expect(flagsIn(r.events)).toEqual([]);
    for (const b of BOSS_FLAGS) { story(w, p.id, b); w.drain(); expect(hasNews(w, p.id, 'fire'), b).toBe(true); openVision(w, p.id); play(w, p.id, first); expect(hasNews(w, p.id, 'fire'), b).toBe(false); }
  });
  it('gibt Fundstücke in Reihenfolge aus und wiederholt danach Bekanntes', () => {
    for (const region of ['hub', ...EXPEDITION_REGIONS] as RegionId[]) {
      const { w, p } = hub(); w.drain(); const list = loreOf(region);
      for (const l of list) { expect(readLore(w, p.id, region)).toBe(true); const ev = w.drain(); expect(flagsIn(ev)).toEqual([`lore_${l.id}`]); const d = lastDialog(ev, p.id)!; expect([d.kind, d.title, d.text]).toEqual(['lore', l.title, l.text]); expect(loreById(l.id)).toBe(l); }
      expect(readLore(w, p.id, region)).toBe(false); const ev = w.drain(); expect(flagsIn(ev)).toEqual([]); expect(list.map((l) => l.text)).toContain(lastDialog(ev, p.id)!.text);
    }
  });
  it('erzählt das Ende einmal ganz, danach kurz', () => {
    const { w, p } = hub([], 'citadel'); w.drain(); endingFor(w, p.id); const a = play(w, p.id, first); expect(flagsIn(a.events)).toEqual(['story_ending']); expect(a.seen.at(-1)!.text).toContain('Also gibt es uns');
    endingFor(w, p.id); const b = play(w, p.id, first); expect(flagsIn(b.events)).toEqual([]); expect(b.seen.length).toBeLessThan(a.seen.length); expect(b.seen.at(-1)!.text).toContain('nicht beim ersten Mal');
  });
  it('hält zwei Spieler getrennt', () => {
    const { w, p } = hub(); const q = w.addPlayer(setupFor('shade', { story: [BOSS_FLAGS[0]!] })); w.drain();
    openTalk(w, p.id, 'veyra'); openTalk(w, q.id, 'veyra'); const ev = w.drain(), a = lastDialog(ev, p.id)!, b = lastDialog(ev, q.id)!; expect(a.text).not.toBe(b.text);
    w.command(p.id, { cmd: 'dialog', dialogId: b.id, option: 'o0' }); expect(w.drain()).toEqual([]); // fremder Dialog
    readLore(w, p.id, 'woods'); readLore(w, p.id, 'woods'); readLore(w, q.id, 'woods'); const [x, y, z] = w.drain().filter((e) => e.type === 'story') as any[]; expect([x.playerId, y.playerId, z.playerId]).toEqual([p.id, p.id, q.id]); expect(z.flag).toBe(x.flag); expect(y.flag).not.toBe(x.flag);
    expect(arrivalLine(w)).toBe(ARRIVAL.hub[0]!.text); // nur gemeinsamer Fortschritt
  });
  it('läuft deterministisch', () => {
    const go = () => { const { w, p } = hub(BOSS_FLAGS.slice(0, 2)); w.drain(); const out: string[] = []; for (let i = 0; i < 12; i++) { openTalk(w, p.id, 'corvin'); out.push(...play(w, p.id, first).seen.map((d) => `${d.id} ${d.text}`)); openVision(w, p.id); play(w, p.id, first); } return out; };
    expect(go()).toEqual(go());
  });
});

describe('Regionen und Bosse', () => {
  it('begrüßen je nach Fortschritt', () => {
    for (const r of ['hub', ...EXPEDITION_REGIONS] as RegionId[]) { const a = arrivalLine(hub([], r).w), b = arrivalLine(hub(BOSS_FLAGS, r).w); expect(a).toBeTruthy(); expect(b).toBeTruthy(); expect(a).not.toBe(b); }
    expect(arrivalLine(new World(spec('hub')))).toBe(ARRIVAL.hub[0]!.text); for (const r of EXPEDITION_REGIONS) expect(REGION_TEXT[r], r).toBeTruthy();
  });
  it('kennen alte Gegner wieder, ohne den Zufallsstrom zu verändern', () => {
    for (const b of BOSS_IDS) for (const m of MOMENTS) {
      const a = hub([], 'woods').w, c = hub([`boss_${b}`], 'woods').w, next = hub([], 'woods').w.rng.next(); const x = bossLine(a, b, m), y = bossLine(c, b, m); expect(BOSS_LINES[b].first[m]).toContain(x); expect(BOSS_LINES[b].again[m]).toContain(y); expect(x).not.toBe(y); expect(bossLine(a, b, m)).toBe(x); expect(a.rng.next()).toBe(next);
      if (m === 'intro' || m === 'death') expect(BOSS_LINES[b].again[m].length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('Wendung', () => {
  // Andeutungen (kein Geruch, kein Schatten, kein Spiegelbild) sind erlaubt; die Auflösung nicht.
  const SPOILER = [/ihr seid [^.!?]*schatten/i, /schatten der zwei/i, /(ihr(en)?|unser(en)?) schatten/i, /ihr seid die zwei/i, /splitter der sonne|glut ist sonne/i, /vor (der|meiner|die) sonne|sich davor/i, /zugedeckt\. das|zugedeckt wurde|zudecken/i, /nicht (einmal )?echt/i];
  const hits = (t: string) => SPOILER.some((r) => r.test(t));
  it('wird vor dem Orakel nirgends ausgesprochen', () => {
    const early = BOSS_FLAGS.slice(0, 2), { w, p } = hub(early); w.drain(); const texts: string[] = [];
    for (const n of NPCS) for (const t of n.talks) if (!(t.needs ?? []).some((f) => !early.includes(f)) && !t.later) texts.push(...Object.values(t.steps).flatMap((s) => [s.text, ...s.options.map((o) => o[0])]));
    for (const n of NPCS) texts.push(...n.idle.filter((l) => !l.needs?.length).map((l) => l.text));
    for (const v of VISIONS) if (!(v.needs ?? []).some((f) => !early.includes(f)) && !v.later) texts.push(...Object.values(v.steps).map((s) => s.text));
    for (const n of [...NPCS.map((v) => v.id), 'fire']) for (let i = 0; i < 14; i++) { openTalk(w, p.id, n); texts.push(...play(w, p.id, (d) => d.options.at(-1)!.id).seen.map((d) => d.text)); }
    for (const r of ['hub', 'woods', 'valtheris', 'sanctum'] as RegionId[]) { texts.push(...loreOf(r).map((l) => l.text), arrivalLine(hub(early, r).w)!); }
    for (const b of ['hollow_stag', 'fallen_guardian'] as const) for (const v of ['first', 'again'] as const) texts.push(...Object.values(BOSS_LINES[b][v]).flat());
    texts.push(...BOSS_LINES.drowned_oracle.first.intro, ...BOSS_LINES.drowned_oracle.first.phase2, ...BOSS_LINES.drowned_oracle.first.phase3, ...REST.filter((l) => !l.needs).map((l) => l.text));
    expect(texts.length).toBeGreaterThan(150); for (const t of texts) expect(hits(t), t).toBe(false);
  });
  it('wird danach ausgesprochen', () => {
    const after = NPCS.flatMap((n) => n.talks).filter((t) => t.needs?.includes('boss_ash_tyrant')).flatMap((t) => Object.values(t.steps).map((s) => s.text));
    expect(after.some(hits)).toBe(true); expect(BOSS_LINES.ash_tyrant.first.death.some(hits)).toBe(true); expect(Object.values(ENDING.steps).some((s) => hits(s.text))).toBe(true);
  });
});
