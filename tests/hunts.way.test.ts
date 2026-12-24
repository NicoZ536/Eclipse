/** Der Weg zur Jagd: Das Ziel in der Zuflucht und die Reisekarte kennen Jorid, das Brett und die gewählte Jagd. */
import { describe, expect, it } from 'vitest';
import { run, setupFor, spec } from './helpers';
import { CAPTAIN_IDS } from '../src/contracts/ids';
import type { BoardPick } from '../src/contracts/sim';
import { linkFlag } from '../src/data/hunts/captains';
import { npcById } from '../src/data/npcs';
import { boardIn, boardRegion, pickHunt, pickJob } from '../src/meta/actions';
import { newCharacter, newProfile } from '../src/meta/profile';
import { World } from '../src/sim/World';

const BOSSES = ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', 'frost_nurse'].map((b) => `boss_${b}`);
const HEARD = [...npcById('veyra')!.talks.map((t) => t.id), 'prolog_done'];
/** Zuflucht eines Spielers, der diese Merker hat; fünf Kapitel und die Winterburg sind geschafft, bei Reesa gibt es nichts Neues */
function home(flags: string[], board?: BoardPick) {
  const w = new World(spec('hub')), p = w.addPlayer({ ...setupFor('guardian'), story: [...HEARD, ...BOSSES, ...flags], ...(board ? { board } : {}) }); run(w, 1.2); return { w, p, text: w.state.run.objective, goal: w.state.run.goal };
}
const at = (w: World, ok: (i: World['state']['interactables'][number]) => boolean) => { const i = w.state.interactables.find(ok)!; return { x: i.x, z: i.z }; };

describe('Ziel in der Zuflucht', () => {
  it('schickt zu Jorid, solange sie etwas Neues weiß', () => { const { w, text, goal } = home(['door_lodge']); expect(text).toBe('Sprecht mit Jorid, sie weiß etwas Neues'); expect(goal).toEqual(at(w, (i) => i.data.npc === 'guest_lodge')); });
  it('schickt danach ans Brett, bis das erste Kettenglied da ist', () => { const { w, text, goal } = home(['door_lodge', 'talk_guest_lodge', 'talk_jorid_board']); expect(text).toBe('Wählt am Jagdbrett einen Hauptmann aus'); expect(goal).toEqual(at(w, (i) => i.kind === 'hunt_board')); });
  it('nennt die angenommene Jagd samt Gebiet und führt zum Portal', () => {
    const { w, text, goal } = home(['door_lodge', 'talk_guest_lodge', 'talk_jorid_board'], { hunt: 'cap_houndmaster' }); expect(text).toBe('Geht durch das Portal in die Verlorenen Wälder und jagt Rurik'); expect(goal).toEqual(at(w, (i) => i.data.building === 'portal'));
  });
  it('nach dem elften Glied führt es zu Jorids letztem Gespräch, ohne das bliebe die Wüste verschlossen', () => {
    const links = CAPTAIN_IDS.flatMap((id, k) => [linkFlag(id), `links_${k + 1}`]); const { text } = home(['door_lodge', 'talk_guest_lodge', 'talk_jorid_board', 'talk_jorid_more', 'talk_jorid_last', ...links]); expect(text).toMatch(/Jorid/);
  });
  it('nennt kein Gebiet, das noch verschlossen ist: weder die Kette noch Unterstadt oder Morgenland', () => {
    expect(home([]).text).toBe('Geht durch das Portal und besiegt die Bosse noch einmal'); expect(home(['door_lodge', 'talk_guest_lodge', 'talk_jorid_board', linkFlag('cap_shield'), 'links_1']).text).toBe('Wählt am Jagdbrett den nächsten Hauptmann aus');
  });
  it('ohne Jorid ändert sich nichts', () => { expect(home([]).text).not.toMatch(/Jorid|Jagdbrett/); });
});

describe('Reisekarte', () => {
  const hero = () => { const p = newProfile(), c = newCharacter('Probe', 'guardian'); p.characters.push(c); p.activeCharacter = c.id; p.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands']; return { p, c }; };
  it('ohne Brett gilt keine Wahl, auch wenn sie im Spielstand steht', () => { const { p } = hero(); p.story.board = { hunt: 'cap_shield' }; expect(boardRegion(p)).toBeNull(); expect(boardIn(p, 'valtheris')).toEqual({ hunt: null, job: null }); });
  it('führt zur Jagd, sonst zum Auftrag seines Gebiets, und nennt beides nur dort', () => {
    const { p, c } = hero(); p.story.flags.talk_guest_lodge = 1; expect(boardRegion(p)).toBeNull(); expect(pickJob('gather_maera')(p, c).ok).toBe(true); expect(boardRegion(p)).toBe('sanctum');
    expect(pickHunt('cap_shield')(p, c).ok).toBe(true); expect(boardRegion(p)).toBe('valtheris'); expect(boardIn(p, 'valtheris').hunt?.id).toBe('cap_shield'); expect(boardIn(p, 'valtheris').job).toBeNull(); expect(boardIn(p, 'sanctum').job?.id).toBe('gather_maera'); expect(boardIn(p, 'woods')).toEqual({ hunt: null, job: null });
  });
  it('ein Auftrag für alle Gebiete legt keines fest, steht aber überall', () => { const { p, c } = hero(); p.story.flags.talk_guest_lodge = 1; pickJob('elites_brannoc')(p, c); expect(boardRegion(p)).toBeNull(); expect(boardIn(p, 'woods').job?.id).toBe('elites_brannoc'); });
});
