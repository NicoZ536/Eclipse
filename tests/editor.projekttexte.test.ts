import { describe, expect, it } from 'vitest';
import { OWN_AREA, projectLines } from '../src/editor/modules/game/projekttexte';

const SECTIONS: Record<string, unknown> = {
  regions: { own: { x_moor: { name: 'Glockenmoor', desc: 'Nachts hört man sie.', base: 'woods', foes: [{ id: 'x_knecht', w: 1 }], lines: { arrive: 'Still hier.' }, hand: { cells: 'AA12', rooms: [{ name: 'Erste Lichtung', type: 'combat' }] } } } },
  quests: { own: { x_g: { name: 'Die Glocke', why: 'Niemand schläft.', by: 'x_ilse', region: 'x_moor', reward: [{ k: 'give', what: 'gold', n: 5 }, { k: 'toast', text: 'Gut gemacht!' }], steps: [{ id: 's1', kind: 'defeat', text: 'Besiegt 3 Knechte', place: 'room:1', foe: 'x_knecht', say: 'Da kommen sie!', options: [{ label: 'Nein', desc: '', next: 'end' }] }] } } },
  dialogue: { people: { x_ilse: { name: 'Ilse', role: 'Neu hier', figure: 'talla', idle: [{ text: 'Guten Abend.' }] } }, talks: { x_t: { title: 'Gruß', start: 'a', steps: { a: { text: 'Hört ihr das?\nDa!', options: [{ label: 'Ja', to: '' }] } } } } },
  creatures: { made: { x_e: { name: 'Mutter Erz', role: 'boss', figure: 'cursed_knight', family: 'boss', boss: { title: 'Die Glocke im Moor', intro: 'Kommt näher.', phases: [{ name: 'Der Zorn', line: 'Genug!' }], moves: [{ id: 'x_a' }] } } } },
  gear: { items: { x_r: { name: 'Klöppelring', kind: 'Ring', slot: 'ring', stats: [{ stat: 'power', k: 1 }] } } }, cutscenes: { films: { x_f: { name: 'Auftritt', reel: { captions: [{ from: 0, to: 2, text: 'Was war das?', who: 'Held', role: 'r:x_1' }] } } } },
  scripts: { scripts: [{ id: 's', name: 'Tor', vars: [{ name: 'schlaege' }], nodes: [{ id: 'a', type: 'hint', values: { text: 'Die Glocke hat geläutet.' } }, { id: 'b', type: 'addvar', values: { name: 'schlaege' } }, { id: 'c', type: 'light', values: { name: 'licht' } }] }] },
};
describe('Eigene Texte beim Übersetzen', () => {
  const l = projectLines((id) => SECTIONS[id]), t = l.map((x) => x.t);
  it('alles, was Spieler lesen, steht zur Wahl, Zahlen als Platzhalter', () => { for (const x of ['Gut gemacht!', 'Glockenmoor', 'Nachts hört man sie.', 'Still hier.', 'Erste Lichtung', 'Die Glocke', 'Niemand schläft.', 'Besiegt {1} Knechte', 'Da kommen sie!', 'Nein', 'Ilse', 'Neu hier', 'Guten Abend.', 'Hört ihr das?', 'Da!', 'Ja', 'Mutter Erz', 'Die Glocke im Moor', 'Kommt näher.', 'Der Zorn', 'Genug!', 'Klöppelring', 'Ring', 'Was war das?', 'Die Glocke hat geläutet.']) expect(t, x).toContain(x); });
  it('Kennungen, Werte und Namen nur für den Editor fehlen', () => { for (const x of ['gold', 'x_knecht', 'woods', 'talla', 'boss', 'cursed_knight', 'schlaege', 'licht', 'combat', 'defeat', 'room:{1}', 'ring', 'power']) expect(t, x).not.toContain(x); });
  it('ein Bereich, Fundstelle beim Namen, nichts doppelt', () => { expect(new Set(l.map((x) => x.g))).toEqual(new Set([OWN_AREA])); expect(l.find((x) => x.t === 'Genug!')!.f).toBe('Gegner „Mutter Erz“'); expect(new Set(t).size).toBe(t.length); });
  it('ein leeres Projekt ergibt nichts', () => { expect(projectLines(() => undefined)).toEqual([]); });
});
