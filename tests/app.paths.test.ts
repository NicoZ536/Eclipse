/** Der Altar in der App: wann er sperrt, dass der Wechsel sofort gesichert ist, und was die Übersicht ankündigt. */
import { describe, expect, it } from 'vitest';
import { PATH_PRICE, pathPreview } from '../src/meta/paths';
import { camp, invite, make } from './app.kit';
import { hero, item } from './meta.helpers';

/** Das Fenster hört beim Laden auf die Seite; die steht erst im Test bereit */
const panel = () => import('../src/ui/panels/altar');
const rich = (a: any) => { a.profile.resources.gold = PATH_PRICE + 40; return a; };

describe('App: Klasse wechseln', () => {
  it('wechselt nur in der Zuflucht, bezahlt einmal und sichert sofort', () => {
    const a = rich(make('guardian')); expect(a.changeClass('shade').ok).toBe(false); expect(a.character.classId).toBe('guardian'); expect(a.profile.resources.gold).toBe(PATH_PRICE + 40);
    a.enterHub(); expect(a.classBlock).toBe(''); const id = a.character.id, n = a.saves.length; expect(a.changeClass('shade').ok).toBe(true);
    expect([a.character.id, a.character.classId, a.profile.resources.gold]).toEqual([id, 'shade', 40]); expect(a.saves.length).toBeGreaterThan(n); expect(a.saves.at(-1).characters[0].classId).toBe('shade');
    expect(a.changeClass('guardian').ok).toBe(false); expect([a.character.classId, a.profile.resources.gold]).toEqual(['shade', 40]);
  });
  it('sperrt während einer Mission und nimmt dabei kein Gold', () => {
    const a = rich(make('guardian')); a.enterHub(); expect(a.startExpedition('woods', 'wanderer').ok).toBe(true);
    expect(a.classBlock).not.toBe(''); expect(a.changeClass('shade').ok).toBe(false); expect([a.character.classId, a.profile.resources.gold]).toEqual(['guardian', PATH_PRICE + 40]);
  });
  it('sperrt, sobald die Gruppe aufbricht', async () => {
    const g = await camp('guardian', 'arcanist'), [a, b] = g.l; await invite(g, a, b); expect([a.classBlock, b.classBlock]).toEqual(['', '']);
    a.startExpedition('woods', 'wanderer'); await g.sim(0.5); expect(b.classBlock).toContain('Gruppe'); expect(b.changeClass('shade').ok).toBe(false); expect(b.character.classId).toBe('arcanist');
  });
});

describe('Übersicht vor dem Wechsel', () => {
  it('nennt, was ins Gepäck wandert, was der Altar gibt und welche Punkte frei werden', async () => {
    const { overview } = await panel();
    const { p, c } = hero({ level: 6, cls: 'guardian' }); p.resources.gold = PATH_PRICE; const w = item({ slot: 'weapon', classId: 'guardian' } as any); c.equipment = { weapon: w }; c.inventory = [];
    const v = pathPreview(p, c, 'arcanist'), rows = overview(v, { from: 'guardian', to: 'arcanist', level: 6, twin: 'Mira' }), text = (t: string) => rows.find((r) => r[1] === t)?.[2] ?? '';
    expect(text('Das bleibt')).toContain('Level 6'); expect(text('Das wandert ins Gepäck')).toContain(w.name); expect(text('Das trägst du danach')).toContain('Vom Altar');
    expect(text('Deine Punkte')).toContain('Frei zum Verteilen'); expect(text('Dein Begleiter')).toContain('Mira'); expect(rows.every((r) => r[2].length > 0)).toBe(true);
    expect(overview(v, { from: 'guardian', to: 'arcanist', level: 6 }).some((r) => r[1] === 'Dein Begleiter')).toBe(false);
  });
  it('zählt lange Listen zusammen', async () => { const { namesOf } = await panel(), l = ['A', 'B', 'C', 'D', 'E'].map((name) => ({ ...item(), name })); expect(namesOf(l.slice(0, 2))).toBe('A und B'); expect(namesOf(l)).toBe('A, B, C und 2 weitere'); });
});
