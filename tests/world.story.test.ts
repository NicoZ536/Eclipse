import { REGION_GATE, type FlagGate } from '../src/data/regions';
import { CHAIN_READY } from '../src/data/stages';
import { describe, expect, it } from 'vitest';
import { BOSSED, setupFor, spec, world } from './helpers';
import { World } from '../src/sim/World';
import type { DialogSpec, SimEvent } from '../src/contracts/sim';
import { BOSS_IDS, COMPANION_IDS, EXPEDITION_REGIONS, STORY_REGIONS, type RegionId } from '../src/contracts/ids';
import { LORE, loreById, loreOf } from '../src/data/lore';
import { HUB_NPCS, NPCS } from '../src/data/npcs';
import { ARRIVAL } from '../src/data/story/arrival';
import { BOSS_LINES } from '../src/data/story/bossLines';
import { ENDING, ENDING_AGAIN } from '../src/data/story/ending';
import { REGION_TEXT, bossLine, type BossMoment } from '../src/data/story/regions';
import { isCore, waitFlag, type TalkDef } from '../src/data/story/types';
import { REGION_FROM } from '../src/data/pace';
import { LIGHT } from '../src/data/stages';
import { COMPANION_LINES } from '../src/data/story/companions';
import { REST, VISIONS } from '../src/data/story/visions';
import { arrivalLine, endingFor, hasNews, openTalk, openVision, readLore } from '../src/sim/world/talk';
import { story, storyOf } from '../src/sim/world/api';
import { Regions } from '../src/sim/registry';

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
    for (const b of BOSS_IDS) for (const v of ['first', 'again'] as const) for (const m of MOMENTS) for (const l of BOSS_LINES[b][v][m]) expect(words(l.text), l.text).toBeLessThanOrEqual(24);
  });
  it('bleiben kurz: höchstens vier Schritte je Gespräch, drei Sätze und 240 Zeichen je Schritt', () => {
    for (const t of TALKS) { for (const p of paths(t)) expect(p.length, t.id).toBeLessThanOrEqual(4); for (const [k, s] of Object.entries(t.steps)) for (const text of [s.text, ...(s.alt ?? []).map((a) => a[1])]) { expect(text.length, `${t.id}.${k}`).toBeLessThanOrEqual(240); expect(text.replace(/„[^“]*“/g, 'X').split(/[.!?]+(?=\s|$)/).filter((x) => x.trim()).length, `${t.id}.${k}`).toBeLessThanOrEqual(5); } }
  });
  it('tragen an jeder gesprochenen Zeile Sprecher und Stimmung, Erzähltes keine', () => {
    for (const n of NPCS) { for (const t of n.talks) for (const [k, s] of Object.entries(t.steps)) if (s.who === undefined) expect(s.tone, `${t.id}.${k}`).toBeTruthy(); for (const l of n.idle) expect(l.tone, l.text).toBeTruthy(); }
    for (const t of [ENDING, ENDING_AGAIN]) for (const s of Object.values(t.steps)) expect(!!s.who, s.text).toBe(!!s.tone && !!s.sound);
    for (const v of VISIONS) for (const s of Object.values(v.steps)) expect(s.tone).toBeUndefined();
    for (const l of [...Object.values(ARRIVAL).flat(), ...Object.values(COMPANION_LINES).flatMap((c) => [...Object.values(c.arrival), c.rescue, c.hurt, c.shard, ...Object.values(c.won)])]) expect(l.tone, l.text).toBeTruthy();
    for (const b of BOSS_IDS) for (const v of ['first', 'again'] as const) for (const m of MOMENTS) for (const l of BOSS_LINES[b][v][m]) expect(l.tone, l.text).toBeTruthy();
    const { w, p } = hub(); w.drain(); openTalk(w, p.id, 'veyra'); const d = lastDialog(w.drain(), p.id)!; expect([d.who, d.tone]).toEqual(['veyra', 'happy']); openVision(w, p.id); expect(lastDialog(w.drain(), p.id)!.who).toBeUndefined();
  });
  it('lassen auf jede Frage eine Antwort folgen', () => { // „Karhaz’ Kette hält jetzt unser Tor?“ usw.: Ein Fragezeichen am Gesprächsende hieße, dass niemand antwortet
    for (const t of TALKS) for (const s of Object.values(t.steps)) for (const o of s.options) if (/\?$/.test(o[0])) expect(o[1] && o[1] !== 'close', `${t.id}: ${o[0]}`).toBeTruthy();
  });
  it('haben eindeutige IDs, und kein Text kommt doppelt vor', () => {
    const ids = [...TALKS.map((t) => t.id), ...LORE.map((l) => `lore_${l.id}`)]; expect(new Set(ids).size).toBe(ids.length);
    const texts = [...LORE.map((l) => l.text), ...NPCS.flatMap((n) => n.idle.map((l) => l.text)), ...TALKS.flatMap((t) => Object.values(t.steps).map((s) => s.text))]; expect(new Set(texts).size).toBe(texts.length);
    for (const t of TALKS) expect(t.id).toMatch(/^(talk|vision|story|ending)_/);
  });
  it('erreichen den vereinbarten Umfang', () => {
    for (const n of HUB_NPCS) { expect(n.talks.length, n.id).toBeGreaterThanOrEqual(7); expect(n.idle.length, n.id).toBeGreaterThanOrEqual(4); expect(n.talks.filter((t) => paths(t).length > 1).length, n.id).toBeGreaterThanOrEqual(2); }
    expect(LORE.length).toBeGreaterThanOrEqual(36); expect(loreOf('hub').length).toBeGreaterThanOrEqual(4); for (const r of EXPEDITION_REGIONS) expect(loreOf(r).length, r).toBeGreaterThanOrEqual(6);
    expect(VISIONS.length).toBeGreaterThanOrEqual(6); for (const v of VISIONS) for (const p of paths(v)) { expect(p.length, v.id).toBeGreaterThanOrEqual(2); expect(p.length, v.id).toBeLessThanOrEqual(4); }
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
      expect(r.seen.length, `${t.id} ${path}`).toBe(path.length); /* Wer davor schon miteinander sprach, bekommt den passenden Ersatztext */ expect(r.seen[0]!.text).toBe(t.steps[t.start]!.alt?.find(([f]) => p.setup!.story!.includes(f))?.[1] ?? t.steps[t.start]!.text);
      expect(flagsIn(r.events).filter((f) => f === t.id).length, t.id).toBe(t === ENDING_AGAIN ? 0 : 1); expect(new Set(flagsIn(r.events)).size).toBe(flagsIn(r.events).length);
    }
    expect(count).toBeGreaterThan(80);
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
      expect(new Set(talks).size).toBe(talks.length); if (HUB_NPCS.includes(n)) expect(talks.length, `${n.id} ${k}`).toBeGreaterThanOrEqual(1);
      const idle = new Set<string>(); for (let i = 0; i < 6; i++) { openTalk(w, p.id, n.id); const r = play(w, p.id, first); expect(r.seen.length).toBe(1); expect(flagsIn(r.events)).toEqual([]); idle.add(r.seen[0]!.text); }
      expect(idle.size, `${n.id} ${k}`).toBeGreaterThanOrEqual(4);
    }
  });
  it('folgen dem Fortschritt; die langen Tage erst beim nächsten Besuch, und Brannoc merkt sich die Antwort', () => {
    const { w, p } = hub(BOSS_FLAGS); w.drain(); while (hasNews(w, p.id, 'brannoc')) { openTalk(w, p.id, 'brannoc'); play(w, p.id, first); }
    expect(storyOf(w, p.id).has('talk_brannoc_after_heart')).toBe(true); expect(storyOf(w, p.id).has('story_brannoc_spared')).toBe(true); expect(storyOf(w, p.id).has('talk_brannoc_long_days')).toBe(false);
    const again = hub([...storyOf(w, p.id)]); again.w.drain(); expect(hasNews(again.w, again.p.id, 'brannoc')).toBe(true); openTalk(again.w, again.p.id, 'brannoc'); play(again.w, again.p.id, first); expect(hasNews(again.w, again.p.id, 'brannoc')).toBe(false);
    const oracle = NPCS[1]!.talks.find((t) => t.id === 'talk_brannoc_after_oracle')!, told = (mark: string) => { const h = hub([...BOSS_FLAGS.slice(0, 3), 'talk_brannoc_start', 'talk_brannoc_after_stag', 'talk_brannoc_confession', mark]); h.w.drain(); openTalk(h.w, h.p.id, 'brannoc'); return play(h.w, h.p.id, first).seen.map((d) => d.text).join(' '); };
    expect(oracle).toBeTruthy(); expect(told('story_brannoc_spared')).not.toBe(told('story_brannoc_blamed'));
  });
  it('merken Neuigkeiten mitten im Lauf und kennen Unbekannte nicht', () => {
    const { w, p } = hub(); w.drain(); openTalk(w, p.id, 'veyra'); play(w, p.id, first); expect(hasNews(w, p.id, 'veyra')).toBe(false);
    story(w, p.id, BOSS_FLAGS[0]!); expect(hasNews(w, p.id, 'veyra')).toBe(true); w.drain(); openTalk(w, p.id, 'niemand'); expect(w.drain()).toEqual([]); expect(hasNews(w, p.id, 'niemand')).toBe(false);
  });
  it('doppelt geöffnet zählt nur einmal', () => {
    const { w, p } = hub([...BOSS_FLAGS.slice(0, 4), ...['talk_brannoc_start', 'talk_brannoc_after_stag']]); w.drain(); openTalk(w, p.id, 'brannoc'); const a = lastDialog(w.drain(), p.id)!; openTalk(w, p.id, 'brannoc'); const b = lastDialog(w.drain(), p.id)!; expect(a.id).not.toBe(b.id); // das zweite Öffnen ersetzt das erste; dessen Kennung ist wertlos
    const all: SimEvent[] = []; for (const [d, opt] of [[a, 'o0'], [b, 'o1']] as const) { w.command(p.id, { cmd: 'dialog', dialogId: d.id, option: opt }); all.push(...play(w, p.id, first).events); }
    const flags = flagsIn(all); expect(flags.filter((f) => f === 'talk_brannoc_confession').length).toBe(1); expect(flags.filter((f) => f.startsWith('story_')).length).toBe(1);
  });
});

describe('Feuer, Fundstücke und Ende', () => {
  it('zeigt Visionen der Reihe nach und danach Ruheszenen', () => {
    const { w, p } = hub(); w.drain(); expect(hasNews(w, p.id, 'fire')).toBe(true); openVision(w, p.id); expect(flagsIn(play(w, p.id, first).events)).toEqual(['vision_rescue']); expect(hasNews(w, p.id, 'fire')).toBe(false);
    openVision(w, p.id); const r = play(w, p.id, first); expect(r.seen.length).toBe(1); expect(flagsIn(r.events)).toEqual([]);
    for (const b of BOSS_FLAGS.filter((f) => EXPEDITION_REGIONS.some((r) => f === `boss_${Regions.get(r).boss}`) /* Bosse ausgeschalteter Etappen trifft niemand */)) { story(w, p.id, b); w.drain(); expect(hasNews(w, p.id, 'fire'), b).toBe(true); for (let i = 0; i < 2; i++) { openVision(w, p.id); play(w, p.id, first); } expect(hasNews(w, p.id, 'fire'), b).toBe(false); }
  });
  it('gibt Fundstücke in Reihenfolge aus und wiederholt danach Bekanntes', () => {
    for (const region of ['hub', ...EXPEDITION_REGIONS] as RegionId[]) {
      const { w, p } = hub(); w.drain(); const list = loreOf(region);
      for (const l of list) { expect(readLore(w, p.id, region)).toBe(true); const ev = w.drain(); expect(flagsIn(ev)).toEqual([`lore_${l.id}`]); const d = lastDialog(ev, p.id)!; expect([d.kind, d.title, d.text]).toEqual(['lore', l.title, l.text]); expect(loreById(l.id)).toBe(l); }
      expect(readLore(w, p.id, region)).toBe(false); const ev = w.drain(); expect(flagsIn(ev)).toEqual([]); expect(list.map((l) => l.text)).toContain(lastDialog(ev, p.id)!.text);
    }
  });
  it('erzählt das Ende einmal ganz, danach kurz', () => {
    const { w, p } = hub([], 'citadel'); w.drain(); endingFor(w, p.id); const a = play(w, p.id, first); expect(flagsIn(a.events)).toEqual(['story_ending_sunrise']); expect(a.seen.map((d) => d.text).join(' ')).toContain('steigt die Sonne auf');
    endingFor(w, p.id); const b = play(w, p.id, first); expect(flagsIn(b.events)).toEqual([]); expect(b.seen.length).toBeLessThan(a.seen.length); expect(b.seen.map((d) => d.text).join(' ')).toContain('Die Sonne geht auf');
  });
  it('hält zwei Spieler getrennt', () => {
    const { w, p } = hub(); const q = w.addPlayer(setupFor('shade', { story: [BOSS_FLAGS[0]!, 'talk_veyra_start'] })); w.drain();
    openTalk(w, p.id, 'veyra'); openTalk(w, q.id, 'veyra'); const ev = w.drain(), a = lastDialog(ev, p.id)!, b = lastDialog(ev, q.id)!; expect(a.text).not.toBe(b.text);
    w.command(p.id, { cmd: 'dialog', dialogId: b.id, option: 'o0' }); expect(w.drain()).toEqual([]); // fremder Dialog
    readLore(w, p.id, 'woods'); readLore(w, p.id, 'woods'); readLore(w, q.id, 'woods'); const [x, y, z] = w.drain().filter((e) => e.type === 'story') as any[]; expect([x.playerId, y.playerId, z.playerId]).toEqual([p.id, p.id, q.id]); expect(z.flag).toBe(x.flag); expect(y.flag).not.toBe(x.flag);
    expect(arrivalLine(w)!.text).toBe(ARRIVAL.hub[0]!.text); // nur gemeinsamer Fortschritt
  });
  it('läuft deterministisch', () => {
    const go = () => { const { w, p } = hub(BOSS_FLAGS.slice(0, 2)); w.drain(); const out: string[] = []; for (let i = 0; i < 12; i++) { openTalk(w, p.id, 'corvin'); out.push(...play(w, p.id, first).seen.map((d) => `${d.id} ${d.text}`)); openVision(w, p.id); play(w, p.id, first); } return out; };
    expect(go()).toEqual(go());
  });
});

describe('Regionen und Bosse', () => {
  it('begrüßen je nach Fortschritt', () => {
    for (const r of ['hub', ...EXPEDITION_REGIONS] as RegionId[]) { const a = arrivalLine(hub([], r).w), b = arrivalLine(hub([...BOSS_IDS.map((b) => `boss_${b}`), 'boss_chain_father', 'boss_chain_daughter'] as never, r).w); expect(a).toBeTruthy(); expect(b).toBeTruthy(); expect(a!.text).not.toBe(b!.text); for (const c of COMPANION_IDS) expect(arrivalLine(hub([], r).w, c)!.text).toBe(COMPANION_LINES[c].arrival[r].text); }
    expect(arrivalLine(new World(spec('hub')))!.text).toBe(ARRIVAL.hub[0]!.text); for (const r of EXPEDITION_REGIONS) expect(REGION_TEXT[r], r).toBeTruthy();
  });
  it('Reesa wird nur angekündigt, solange das Gespräch mit ihr noch bevorsteht', () => {
    const { w, p } = hub(['prolog_done']); expect(arrivalLine(w, 'c_guardian')!.text).toContain('Reesa'); w.mem.wake = true; expect(arrivalLine(w, 'c_guardian')).toBeNull(); w.mem.wake = false;
    openTalk(w, p.id, 'veyra'); play(w, p.id, first); expect(hasNews(w, p.id, 'veyra')).toBe(false); expect(arrivalLine(w, 'c_guardian')).toBeNull(); expect(arrivalLine(w)).toBeNull();
  });
  it('Nach einem Sieg spricht der Gefährte einmal davon, nicht bei jeder Heimkehr des nächsten Kapitels', () => {
    const { w, p } = hub(['prolog_done', 'talk_veyra_start', BOSS_FLAGS[0]!]); expect(arrivalLine(w, 'c_guardian')!.text).toBe(ARRIVAL.hub[1]!.text); while (hasNews(w, p.id, 'veyra')) { openTalk(w, p.id, 'veyra'); play(w, p.id, first); } expect(arrivalLine(w, 'c_guardian')).toBeNull();
    expect(arrivalLine(hub([...storyOf(w, p.id), BOSS_FLAGS[1]!]).w)!.text).toBe(ARRIVAL.hub[2]!.text);
  });
  it('kennen alte Gegner wieder, ohne den Zufallsstrom zu verändern', () => {
    for (const b of BOSS_IDS) for (const m of MOMENTS) {
      const a = hub([], 'woods').w, c = hub([`boss_${b}`], 'woods').w, next = hub([], 'woods').w.rng.next(); const x = bossLine(a, b, m), y = bossLine(c, b, m); expect(BOSS_LINES[b].first[m]).toContain(x); expect(BOSS_LINES[b].again[m]).toContain(y); expect(x).not.toBe(y); expect(bossLine(a, b, m)).toBe(x); expect(a.rng.next()).toBe(next);
      if (m === 'intro' || m === 'death') expect(BOSS_LINES[b].again[m].length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('Handlung', () => {
  /** alles Gesprochene und Geschriebene der Geschichte */
  const everything = () => [...TALKS.flatMap((t) => [t.title ?? '', ...Object.values(t.steps).flatMap((s) => [s.text, ...(s.alt ?? []).map((a) => a[1]), ...s.options.map((o) => o[0])])]), ...NPCS.flatMap((n) => n.idle.map((l) => l.text)), ...LORE.flatMap((l) => [l.title, l.text]), ...REST.map((l) => l.text), ...Object.values(ARRIVAL).flat().map((l) => l.text),
    ...Object.values(COMPANION_LINES).flatMap((c) => [...Object.values(c.arrival), c.rescue, c.hurt, c.shard, ...Object.values(c.won)].map((l) => l.text)), ...Object.values(BOSS_LINES).flatMap((b) => [...Object.values(b.first).flat(), ...Object.values(b.again).flat()].map((l) => l.text)), ...Object.values(REGION_TEXT).flatMap((r) => Object.values(r).filter((v): v is string => typeof v === 'string')), ...Regions.all().flatMap((r) => [r.subtitle, r.desc])];
  it('enthält keine Reste der alten Fassung', () => {
    const OLD = [/\bdie zwei\b(?! (?:Siegel|Anker|Platten|Glocken|Menschen))/i, /schatten der zwei/i, /\bhaken\b/i, /zudeck|zugedeckt/i, /kein(en)? schatten/i, /göttin/i, /ein andermal erzähl|das erzähle ich (dir|euch) (später|ein andermal)/i, /nicht (einmal )?echt\b/i];
    const all = everything(); expect(all.length).toBeGreaterThan(300); for (const t of all) for (const re of OLD) expect(re.test(t), `${re}: ${t}`).toBe(false);
  });
  it('beantwortet in Reesas erstem Gespräch alle fünf Fragen', () => {
    const v = NPCS[0]!.talks[0]!; for (const path of paths(v)) { let at = v.start; const text = [v.steps[at]!.text]; for (const k of path) { const to = v.steps[at]!.options[k]![1]; if (!to) break; at = to; text.push(v.steps[at]!.text); } const all = text.join(' ');
      for (const [frage, re] of Object.entries({ 'Wer bin ich?': /auf der alten Straße überfallen/, 'Wo bin ich?': /Die Letzte Glut/, 'Warum stehe ich wieder auf?': /holt er euch hierher zurück/, 'Was soll ich tun?': /Vier mächtige Wesen haben je einen Splitter/, 'Wohin zuerst?': /Hohlen Hirsch im Wald/, 'Wer hilft mir?': /Leute hier im Hof helfen/ })) expect(all, frage).toMatch(re); }
  });
  it('schickt den Spieler erst zu Reesa und danach ins nächste Gebiet', () => {
    for (let k = 0; k <= BOSS_FLAGS.length; k++) {
      const { w, p } = hub([...BOSS_FLAGS.slice(0, k), ...(BOSSED[k] && typeof REGION_GATE[BOSSED[k]!] === 'object' ? (REGION_GATE[BOSSED[k]!] as FlagGate).flags : [])]), npc = w.state.interactables.find((i) => i.data.npc === 'veyra')!, wait = () => { for (let i = 0; i < 90; i++) w.step(1 / 30); };
      wait(); expect(w.state.run.objective, `${k}`).toBe('Sprecht mit Reesa am Portal'); expect(w.state.run.goal).toEqual({ x: npc.x, z: npc.z });
      const said: string[] = []; w.drain(); while (hasNews(w, p.id, 'veyra')) { openTalk(w, p.id, 'veyra'); said.push(...play(w, p.id, first).seen.map((d) => d.text)); }
      const next = BOSSED[k]; wait(); if (next) { const name = Regions.get(next).name.replace(/^D/, 'd'); expect(w.state.run.objective).toBe(`Geht durch das Portal in ${name}`); if (k) expect(said.join(' ')).toContain(Regions.get(next).name); } else expect(w.state.run.objective).toMatch(CHAIN_READY ? /steigt die Kette hinauf/ : /besiegt die Bosse noch einmal/);
      const idle = NPCS[0]!.idle.filter((l) => (l.needs ?? []).every((f) => BOSS_FLAGS.slice(0, k).includes(f)) && ![l.until ?? []].flat().some((f) => BOSS_FLAGS.slice(0, k).includes(f)) && (l.needs || l.until)); expect(idle.length, `Alltagszeile zum Ziel ${k}`).toBeGreaterThanOrEqual(1);
    }
  });
  it('sagt klar, ab wann es weitergeht, solange für das nächste Gebiet Level fehlt', () => {
    for (let k = 1; k < STORY_REGIONS.length; k++) {
      const next = EXPEDITION_REGIONS[k]!, from = `Level ${REGION_FROM[next]}`, { w, p } = hub([...BOSS_FLAGS.slice(0, k), waitFlag(next)]), said: string[] = []; w.drain();
      while (hasNews(w, p.id, 'veyra')) { openTalk(w, p.id, 'veyra'); said.push(...play(w, p.id, first).seen.map((d) => d.text)); }
      const all = said.join(' '); expect(all).toContain(`ab ${from}`); expect(all).toContain(Regions.get(next).name.split(' ').at(-1)); expect(all).not.toContain(`Wählt am Portal „${Regions.get(next).name}“`); expect(all).not.toMatch(/Jetzt ist die Zitadelle offen/);
      for (let i = 0; i < 90; i++) w.step(1 / 30); expect(w.state.run.objective).toContain(from);
      const idle = new Set<string>(); for (let i = 0; i < 12; i++) { w.drain(); openTalk(w, p.id, 'veyra'); idle.add(play(w, p.id, first).seen[0]!.text); } expect([...idle].some((t) => t.includes(from))).toBe(true); expect([...idle].join(' ')).not.toMatch(/Wählt (es )?am Portal|das Portal bringt euch hin|Geht durch das Portal/);
    }
  });
  it('nennt nach jedem ersten Sieg den Splitter und den Weg zu Reesa', () => {
    BOSSED.forEach((r, i) => { const t = REGION_TEXT[r]!; if (i < 4) { expect(t.bossDown).toMatch(/Splitter/); expect(t.leave).toMatch(/Reesa/); } else expect(t.leave).toMatch(/nach Hause/); expect(t.again.leave).toBeTruthy(); expect(t.toBoss).toMatch(/^Geht zu/); });
  });
});

it('nennt in der leeren Zuflucht keinen Auftrag, mit der Ankunft sofort den richtigen', () => {
  const w = new World(spec('hub')); expect(w.state.run.objective).toBe('');
  w.addPlayer(setupFor('guardian', { story: [] })); w.step(); expect(w.state.run.objective).toBe('Sprecht mit Reesa am Portal');
});
it('nach dem Boss eines Nebengebiets spricht niemand von einem Splitter', () => { for (const [id, l] of Object.entries(COMPANION_LINES)) for (const r of ['frostcrown', 'morningland'] as const) { expect(l.won[r]?.text, `${id} ${r}`).toBeTruthy(); expect(l.won[r]!.text).not.toMatch(/Splitter/); } });
