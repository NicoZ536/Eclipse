/** Verzeichnis und Vorgeschichte der Zwischengegner: Texte nach docs/GESCHICHTE.md, Bild vorhanden, sichtbar erst nach der Begegnung. */
import { existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { MANIFEST } from '../src/audio/manifest';
import { MIDBOSS_IDS } from '../src/contracts/ids';
import type { SimEvent } from '../src/contracts/sim';
import { NPCS } from '../src/data/npcs';
import { MIDBOSS_LINES } from '../src/data/story/midbossLines';
import { MIDBOSS_TALES, beatenFlag, metFlag, midbossCodex } from '../src/data/story/midbossTales';
import { newProfile } from '../src/meta/profile';
import { recordStory } from '../src/meta/story';
import { Enemies } from '../src/sim/registry';
import { fight } from './ai.bot';

const words = (s: string) => s.split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t)).length, pub = fileURLToPath(new URL('../public/', import.meta.url));
describe('Verzeichnis der Zwischengegner', () => {
  it.each(MIDBOSS_IDS)('%s: Texte sind kurz und vollständig, Sprecher haben ihren Laut, das Bild liegt bereit', (id) => {
    const t = MIDBOSS_TALES[id]; expect(words(t.tale)).toBeGreaterThan(20); expect(words(t.tale)).toBeLessThanOrEqual(50); expect(t.tips.length).toBeGreaterThanOrEqual(2); expect(t.tips.length).toBeLessThanOrEqual(3); for (const p of t.tips) expect(words(p), p).toBeLessThanOrEqual(20);
    for (const l of [t.before, t.after]) { expect(NPCS.some((n) => n.id === l.who), l.who).toBe(true); expect(MANIFEST.voice[l.who]?.[l.tone]?.length ?? 0, `${l.who}/${l.tone}`).toBeGreaterThan(0); expect(l.text.length, l.text).toBeLessThanOrEqual(220); expect(l.text.split(/[.!?](?:\s|$)/).filter(Boolean).length, l.text).toBeLessThanOrEqual(4); }
    for (const k of ['intro', 'turn', 'death'] as const) expect(words(MIDBOSS_LINES[id][k].text), MIDBOSS_LINES[id][k].text).toBeLessThanOrEqual(24);
    for (const s of [t.tale, ...t.tips, t.before.text, t.after.text]) expect(s).not.toMatch(/"|\s{2,}|TODO|\.\.\./); expect(existsSync(pub + t.image)).toBe(true); expect(statSync(pub + t.image).size).toBeLessThan(60_000);
  });
  it('erscheint nach der ersten Begegnung, gilt nach dem Sieg als besiegt und meldet beides jedem Spieler einmal', () => {
    const p = newProfile(); expect(midbossCodex(p.story.flags).some((e) => e.met || e.beaten)).toBe(false);
    for (const id of MIDBOSS_IDS) {
      const r = fight({ region: Enemies.get(id).midboss!.region, party: ['guardian', 'soulcaller'], foes: [id], companion: null, seed: 3, max: 240, r: 13 }); expect(r.won).toBe(true); r.w.step(); const said = [...r.events, ...r.w.drain()].filter((e): e is Extract<SimEvent, { type: 'story' }> => e.type === 'story');
      for (const h of r.heroes) expect(said.filter((e) => e.playerId === h.id).map((e) => e.flag)).toEqual([metFlag(id), beatenFlag(id)]);
      recordStory(p, metFlag(id)); const e = midbossCodex(p.story.flags).find((x) => x.id === id)!; expect([e.met, e.beaten]).toEqual([true, false]); recordStory(p, beatenFlag(id)); expect(midbossCodex(p.story.flags).find((x) => x.id === id)!.beaten).toBe(true);
    }
    expect(p.story.lore).toEqual([]);
  });
});
