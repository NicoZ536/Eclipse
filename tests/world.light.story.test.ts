/** Geschichte der Wüste am Leuchtturm: Weg dorthin, zwölftes Kettenglied und Glocke, Nesrins Wahrheit, Tarik im Hof, drei Aufträge. */
import { describe, expect, it } from 'vitest';
import type { Actor, DialogSpec, SimEvent } from '../src/contracts/sim';
import { CLIMB_READY, LIGHT } from '../src/data/stages';
import { JOBS } from '../src/data/hunts/jobs';
import { NPCS } from '../src/data/npcs';
import { HOOK_TALK, LIGHT_TALKS, TARIK } from '../src/data/npcs/light';
import { LIGHT_CALLS, LIGHT_LORE, LIGHT_TRUTH, LIGHT_VISION } from '../src/data/story/light';
import { ARRIVAL } from '../src/data/story/arrival';
import { BOSS_LINES } from '../src/data/story/bossLines';
import { COMPANION_LINES } from '../src/data/story/companions';
import { BELL_FLAG, type TalkDef } from '../src/data/story/types';
import type { World } from '../src/sim/World';
import { storyOf } from '../src/sim/world/api';
import { hasNews, openTalk, tellsAfter } from '../src/sim/world/talk';
import { run, setupFor, world } from './helpers';

const KEEPER = 'boss_light_keeper', DONE = 'talk_brannoc_links_all';
const dialogs = (ev: SimEvent[], pid: number) => ev.filter((e): e is Extract<SimEvent, { type: 'dialog' }> => e.type === 'dialog' && e.playerId === pid).map((e) => e.dialog).filter((d): d is DialogSpec => !!d);
/** führt das offene Gespräch mit der jeweils ersten Antwort zu Ende */
const talkThrough = (w: World, pid: number, npc: string) => { w.drain(); openTalk(w, pid, npc); const ids: string[] = []; for (let n = 0; n < 12; n++) { const d = dialogs(w.drain(), pid).at(-1); if (!d) break; ids.push(d.text); w.command(pid, { cmd: 'dialog', dialogId: d.id, option: d.options[0]!.id }); } return ids; };
const hub = (story: string[]) => world({ region: 'hub', setup: { story } });
const npc = (w: World, id: string) => w.state.interactables.find((i) => i.data.npc === id), bell = (w: World) => w.state.interactables.find((i) => i.data.bell);
const slay = (w: World, e: Actor) => { for (let i = 0; i < 400 && !e.dead; i++) { for (const p of w.players) { w.status(p, 'invulnerable', 5); } e.statuses = e.statuses.filter((x) => x.id !== 'invulnerable'); e.hp = Math.min(e.hp, 1); w.damage(w.players[0]!, e, { amount: 1e7, flat: true, element: 'physical', canCrit: false }); if (!e.dead) w.step(); } expect(e.dead).toBe(true); };
const rings = (ev: SimEvent[]) => ev.filter((e) => e.type === 'fx' && e.fx === 'home_bell').length;

describe('Gespräche', () => {
  it('Reesa schickt erst nach Jorids letztem Gespräch in die Wüste und nennt Kasimir und Nesrin', () => {
    const has = (flags: string[]) => { const t = LIGHT_TALKS.veyra!.talks[0]!; return (t.needs ?? []).every((f) => flags.includes(f)); }; expect(has([])).toBe(false); expect(has(['talk_jorid_done'])).toBe(true);
    const all = Object.values(LIGHT_TALKS.veyra!.talks[0]!.steps).map((s) => s.text).join(' '); for (const x of ['Kasimir', 'Nesrin', 'Sonnenlicht', 'neue Kette']) expect(all).toContain(x);
  });
  it('Kasimirs Glied: Brannoc nimmt es an, dann hängt die Glocke, sie läutet bei der Heimkehr und niemand steht darin', () => {
    const { w, p } = hub([...LIGHT.gate, DONE, 'links_12', 'door_belfry', 'talk_guest_belfry']); run(w, 1.2); expect(bell(w)).toBeUndefined(); for (let i = 0; i < 40 && hasNews(w, p.id, 'brannoc') && !storyOf(w, p.id).has(BELL_FLAG); i++) talkThrough(w, p.id, 'brannoc'); expect(storyOf(w, p.id).has(BELL_FLAG)).toBe(true);
    let ev = run(w, 6); const b = bell(w)!; expect(b).toBeDefined(); expect(rings(ev)).toBe(1); ev = run(w, 20); expect(rings(ev)).toBe(0); for (const o of w.state.interactables) if (o !== b) expect(Math.hypot(o.x - b.x, o.z - b.z), `${o.kind} ${o.data.npc ?? ''}`).toBeGreaterThan(2);
    p.x = p.px = b.x + 0.2; p.z = p.pz = b.z; run(w, 1.5); expect(Math.hypot(p.x - b.x, p.z - b.z)).toBeGreaterThan(1.2);
    const said: string[] = []; for (let i = 0; i < 6 && !storyOf(w, p.id).has('talk_anselm_bell'); i++) said.push(...talkThrough(w, p.id, 'guest_belfry')); expect(said.join(' ')).toContain('Eine echte Glocke, mitten im Hof');
  });
  it('Tarik wohnt erst nach Nesrins Sieg im Hof, frei und mit eigenem Platz', () => {
    const none = hub([...LIGHT.gate]); run(none.w, 1.2); expect(npc(none.w, 'tarik')).toBeUndefined();
    const { w, p } = hub([...LIGHT.gate, KEEPER, BELL_FLAG]); run(w, 1.2); const t = npc(w, 'tarik')!; expect(t).toBeDefined(); expect(hasNews(w, p.id, 'tarik')).toBe(true); for (const o of w.state.interactables) if (o !== t) expect(Math.hypot(o.x - t.x, o.z - t.z), `${o.kind} ${o.data.npc ?? ''}`).toBeGreaterThan(2); expect(talkThrough(w, p.id, 'tarik')[0]).toContain('Ich bin Tarik, der Lampenmacher');
  });
  it('der Hinweis auf die nächste Etappe ist nirgends angehängt', () => { expect(CLIMB_READY).toBe(false); expect(NPCS.some((n) => n.talks.some((t) => t.id === HOOK_TALK.id))).toBe(false); });
});

describe('Nach den Siegen', () => {
  it.each([1, 4])('Nesrin erzählt nach dem ersten Sieg jedem der %i Spieler, wie die Kette entstand, danach nie wieder', (n) => {
    const { w } = world({ region: 'lightsands', setup: { story: [...LIGHT.gate] } }); while (w.players.length < n) w.addPlayer(setupFor('shade', { story: [...LIGHT.gate] })); run(w, 0.2);
    const win = () => { const e = w.spawnEnemy('light_keeper', w.players[0]!.x + 6, w.players[0]!.z); slay(w, e); for (const p of w.players) w.status(p, 'invulnerable', 60); return run(w, 12); };
    const ev = win(); for (const p of w.players) { expect(storyOf(w, p.id).has(KEEPER)).toBe(true); expect(dialogs(ev, p.id).some((d) => d.text === LIGHT_TRUTH.steps[LIGHT_TRUTH.start]!.text), `Spieler ${p.id}`).toBe(true); }
    expect(tellsAfter(w, 'light_keeper')).toBe(true); for (const p of w.players) { let d = dialogs(ev, p.id).at(-1); for (let i = 0; i < 9 && d; i++) { w.command(p.id, { cmd: 'dialog', dialogId: d.id, option: d.options[0]!.id }); d = dialogs([...w.drain(), ...run(w, 2)], p.id).at(-1); } } expect(tellsAfter(w, 'light_keeper')).toBe(false);
  });
  it('Kasimirs Niederlage bringt jedem das zwölfte Glied', () => {
    const { w } = world({ region: 'lightsands', setup: { story: [...LIGHT.gate] } }); w.addPlayer(setupFor('arcanist', { story: [...LIGHT.gate] })); run(w, 0.2); const e = w.spawnEnemy('chain_marshal', w.players[0]!.x + 6, w.players[0]!.z); slay(w, e); run(w, 1); for (const p of w.players) expect(storyOf(w, p.id).has('links_12')).toBe(true);
  });
});

describe('Texte', () => {
  const talks: TalkDef[] = [...Object.values(LIGHT_TALKS).flatMap((m) => m.talks), ...TARIK.talks, LIGHT_TRUTH, HOOK_TALK];
  const spoken = [...talks.flatMap((t) => Object.values(t.steps).flatMap((s) => [s.text, ...(s.alt ?? []).map((a) => a[1])])), ...Object.values(LIGHT_TALKS).flatMap((m) => m.idle.map((l) => l.text)), ...TARIK.idle.map((l) => l.text), ...LIGHT_LORE.map((l) => l.text), ...JSON.stringify([LIGHT_CALLS, LIGHT_VISION, ARRIVAL.lightsands, BOSS_LINES.light_keeper, BOSS_LINES.chain_marshal]).matchAll(/"text":"([^"]+)"/g)].map((x) => (typeof x === 'string' ? x : x[1]!));
  it('Umfang: zwölf Gespräche, zehn Schriftstücke, jeder Begleiter sagt etwas zum Sieg', () => { expect(talks).toHaveLength(14); expect(LIGHT_LORE).toHaveLength(10); for (const c of Object.values(COMPANION_LINES)) expect(c.won.lightsands?.text).toBeTruthy(); });
  it('kurz, ohne Wiederholung und ohne Vorgriff auf die nächste Etappe', () => {
    expect(new Set(spoken).size).toBe(spoken.length); for (const t of spoken) { expect(t.length, t).toBeLessThanOrEqual(420); expect(t.split(/\s+/).length, t).toBeLessThanOrEqual(50); expect(t).not.toMatch(/"|\.\.\./); }
    for (const t of talks) if (t !== HOOK_TALK) for (const s of Object.values(t.steps)) { expect(s.text.length, s.text).toBeLessThanOrEqual(240); expect(s.text).not.toMatch(/\bHaken\b/i); for (const o of s.options) if (/\?$/.test(o[0])) expect(o[1] && o[1] !== 'close', `${t.id}: ${o[0]}`).toBeTruthy(); }
  });
});

describe('Jagdbrett', () => { it('drei Aufträge führen in die Wüste, von drei verschiedenen Leuten', () => { const l = JOBS.filter((d) => d.region === 'lightsands'); expect(l.map((d) => d.who).sort()).toEqual(['brannoc', 'tarik', 'ysolde']); }); });
