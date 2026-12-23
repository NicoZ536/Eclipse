/** Klang der Zwischengegner: eigene Laute zu Auftritt, Angriff, Treffer, Wendung und Tod, nichts Geliehenes, alles vorgeladen. */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { Combat } from '../src/audio/combat';
import type { Cue, Scene } from '../src/audio/desk';
import { familyOf } from '../src/audio/hits';
import { MANIFEST } from '../src/audio/manifest';
import { CRY } from '../src/audio/midbosses';
import { WorldMood } from '../src/audio/mood';
import { midbossSounds } from '../src/audio/preload';
import { MIDBOSS_IDS } from '../src/contracts/ids';
import { Enemies } from '../src/sim/registry';
import { fight } from './ai.bot';

const root = fileURLToPath(new URL('..', import.meta.url));
/** hört einen ganzen Kampf mit */
function listen(id: (typeof MIDBOSS_IDS)[number]) {
  const heard: { t: number; cue: Cue }[] = [], combat = new Combat(), desk = { play: (cue: Cue) => { heard.push({ t: now, cue }); }, loop() {}, stop() {}, retime() {}, duck: { trigger() {}, hold() {} } } as any; let now = 0, seen = 0, all: any[] = [];
  const r = fight({ region: Enemies.get(id).midboss!.region, cls: 'guardian', foes: [id], companion: null, seed: 2, max: 200, r: 13, each: (w, t) => {
    now = t; const g = { localId: w.players[0]!.id, state: w.state, map: w.map } as unknown as Scene['g']; if (!all.length) { const drain = w.drain.bind(w); w.drain = () => { const l = drain(); all.push(...l); return l; }; all.push(null); }
    for (; seen < all.length; seen++) if (all[seen]) combat.handle(all[seen], g, desk); combat.update({ g, screen: 'game', me: w.players[0], boss: null, danger: 1, eclipse: 0, now, dt: 1 / 60, room: 'platz', roomIndex: 0, mood: new WorldMood(), phone: false, speaker: false, beat: null } as unknown as Scene, desk);
  } });
  for (; seen < all.length; seen++) combat.handle(all[seen], { localId: r.heroes[0]!.id, state: r.w.state, map: r.w.map } as unknown as Scene['g'], desk);
  return { heard, names: heard.map((h) => h.cue.name) };
}
describe('Klang der Zwischengegner', () => {
  it('jeder hat fünf eigene Laute, keiner teilt sich einen, keine Aufnahme gleicht einer anderen Datei', () => {
    const cries = MIDBOSS_IDS.flatMap((id) => Object.values(CRY[id])); expect(new Set(cries).size).toBe(25); for (const c of cries) expect(MANIFEST.sfx[c]?.length ?? 0, c).toBeGreaterThan(0); for (const id of MIDBOSS_IDS) { expect(MANIFEST.sfx[CRY[id].attack]!.length).toBeGreaterThanOrEqual(3); expect(MANIFEST.sfx[CRY[id].hurt]!.length).toBeGreaterThanOrEqual(2); expect(familyOf({ defId: id })).toBeNull(); }
    const own = readdirSync(`${root}public/audio/sfx`).filter((f) => f.startsWith('mb_')), bytes = new Set(own.map((f) => readFileSync(`${root}public/audio/sfx/${f}`).toString('base64'))); expect(bytes.size).toBe(own.length);
  });
  it.each(MIDBOSS_IDS)('%s: im Kampf erklingen seine Laute, nie die eines anderen, und alles Eigene liegt bereit', (id) => {
    const { heard, names } = listen(id), ready = new Set(midbossSounds(id)), c = CRY[id]; expect(names).toContain(c.intro); expect(names).toContain(c.attack); expect(names).toContain(c.turn); for (const n of midbossSounds(id)) expect(MANIFEST.sfx[n], n).toBeDefined();
    for (const o of MIDBOSS_IDS) if (o !== id) for (const n of Object.values(CRY[o])) expect(names).not.toContain(n); for (const n of names) if (n.startsWith('mb_')) expect(ready, n).toContain(n);
    expect(names.filter((n) => /^(en_(lost|knight|caster|giant)_|fw_(lost|knight|caster|giant))/.test(n) && !['wall_captain', 'high_priest'].includes(id))).toEqual([]); // bei diesen beiden kämpfen Wachen mit
    expect(heard.length).toBeGreaterThan(20);
  });
});
