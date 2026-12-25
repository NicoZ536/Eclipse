/** Jagdbrett offen, Land im Morgen noch nicht freigeschaltet: Davon ist nirgends etwas zu sehen, auch nicht als verschlossener Ort. */
import { describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { import.meta.env.VITE_ETAPPEN = '7'; }); // Etappen 1 bis 7 an, der Rest aus
import '../src/sim/content';
import { BOSS_IDS, EXPEDITION_REGIONS, STORY_BOSSES } from '../src/contracts/ids';
import { CHAPTERS, questText } from '../src/data/chapters';
import { GOALS } from '../src/data/goals';
import { LORE } from '../src/data/lore';
import { HUB_NPCS, NPCS } from '../src/data/npcs';
import { REGION_GATE } from '../src/data/regions';
import { VISIONS } from '../src/data/story/visions';
import { newProfile } from '../src/meta/profile';
import { updateUnlocks } from '../src/meta/run';
import { bestiary, loreGroups, loreShelf } from '../src/ui/panels/buildings/library';
import { BRANCH, PLACES, TALL, WIDE } from '../src/ui/panels/buildings/realm';
import { run, world } from './helpers';

const HINT = /Land im Morgen|Albrecht|Mechthild|Wendel|Sommerhaus|Leint(u|ü)ch|Morgenaufgabe|Am frühen Morgen/i, FOES = /veil_walker|shutter_guard|night_moth|candle_snuffer|bell_footman|scarecrow|house_steward|cloth_weaver/;
describe('Land im Morgen ausgeschaltet', () => {
  it('Karte und Freischaltung kennen es nicht, und die Reisekarte behält ihr Maß', () => {
    expect(EXPEDITION_REGIONS).not.toContain('morningland'); expect(REGION_GATE.morningland).toBeUndefined(); expect(PLACES).not.toContain('morningland'); expect(BRANCH.morningland).toBeUndefined(); for (const l of [WIDE, TALL]) expect(l.places.morningland).toEqual({ x: 0, y: 0, k: 1 }); // das Blatt bekommt keinen Platz dafür
    const p = newProfile(); for (const b of [...STORY_BOSSES, 'frost_nurse'] as const) p.story.bosses[b] = 'eclipse'; expect(updateUnlocks(p, 40).join()).not.toMatch(HINT); expect(p.story.unlockedRegions).not.toContain('morningland');
  });
  it('das Archiv zeigt weder Gegner noch Aufzeichnungen, auch keine leeren Plätze dafür', () => {
    const p = newProfile(); for (const b of BOSS_IDS) p.story.bosses[b] = 'eclipse'; p.story.flags.boss_cloth_weaver = 1; expect(bestiary(p, true).filter((b) => FOES.test(b.def.id)).map((b) => b.def.id)).toEqual([]);
    expect(LORE.some((l) => l.region === 'morningland')).toBe(false); expect(loreShelf().filter((l) => HINT.test(`${l.title} ${l.text.join(' ')}`)).map((l) => l.id)).toEqual([]); expect(loreGroups(p).some((g) => g.region === null || g.region === 'morningland')).toBe(false);
  });
  it('niemand spricht davon, kein Ziel verlangt es, kein Bild zeigt es', () => {
    for (const n of NPCS) { expect(n.id).not.toBe('guest_shepherd'); for (const l of n.idle) expect(HINT.test(l.text), l.text).toBe(false); for (const t of n.talks) for (const s of Object.values(t.steps)) expect(HINT.test(s.text), `${t.id}: ${s.text}`).toBe(false); }
    expect(HUB_NPCS.flatMap((n) => n.talks).filter((t) => /morning|shepherd|_early/.test(t.id))).toEqual([]); expect(VISIONS.some((v) => v.id === 'vision_sunrise')).toBe(false); expect(GOALS.filter((g) => g.id.startsWith('g_morning') || HINT.test(`${g.name} ${g.desc}`)).map((g) => g.id)).toEqual([]);
  });
  it('sein Kapitel gibt es nicht: kein Schritt, kein Auftrag, kein Wunsch, keine Belohnung', () => {
    expect(CHAPTERS.morningland).toBeUndefined(); const texts = JSON.stringify(CHAPTERS); expect(texts).not.toMatch(HINT); expect(texts).not.toMatch(/"dawn"|morning_|Sonnenhut|Honigbrot|Morgenlied/);
    for (const id of ['morning_trail', 'morning_lantern', 'morning_albrecht', 'morning_nap', 'morning_glass']) expect(questText(id), id).toBeUndefined();
  });
  it('Wendel zieht nicht ein, selbst wenn ein Spielstand Albrecht schon kennt', () => { const { w } = world({ region: 'hub', setup: { story: ['boss_house_steward'] } }); run(w, 1.2); expect(w.state.interactables.some((i) => i.data.npc === 'guest_shepherd')).toBe(false); });
});
