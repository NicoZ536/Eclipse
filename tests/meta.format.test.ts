/** Formatfassung: Neue Einzelstücke und Sets heben sie, damit eine ältere Fassung den Stand ablehnt, statt ihre Wirkung zu streichen. */
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { PLAIN_SAVE, SAVE_VERSION, WORLDS_SAVE, type ProfileSave } from '../src/contracts/meta';
import { Rng } from '../src/core/rng';
import { generateItem } from '../src/data/items';
import { SETS } from '../src/data/legendaries';
import { LEGENDARIES } from '../src/data/legendaryIds';
import { newCharacter, newProfile } from '../src/meta/profile';
import { createSaveStore } from '../src/meta/save';
import { memoryBackend } from '../src/meta/saving/backends';
import { importText, exportText } from '../src/meta/saving/envelope';
import { saveFormat, stampFormat } from '../src/meta/saving/format';
import { startWorld } from '../src/meta/worlds';

const rng = new Rng(5), profile = (): ProfileSave => { const p = newProfile(), c = newCharacter('Ada', 'guardian'); p.characters.push(c); p.activeCharacter = c.id; return p; };
const fresh = LEGENDARIES.filter((l) => l.from), old = LEGENDARIES.filter((l) => !l.from), piece = (id: string) => generateItem(rng, { itemLevel: 25, classId: LEGENDARIES.find((l) => l.id === id)!.classes?.[0] ?? 'guardian', legendary: id });

describe('Formatfassung des Spielstands', () => {
  it('bleibt niedrig, solange nur Altbekanntes und neue Grundformen darin liegen', () => {
    const p = profile(); expect(saveFormat(p)).toBe(PLAIN_SAVE); for (const l of old) p.characters[0]!.inventory.push(piece(l.id)); expect(saveFormat(p)).toBe(PLAIN_SAVE);
    for (const at of ['woods', 'citadel'] as const) for (let i = 0; i < 40; i++) p.characters[0]!.inventory.push(generateItem(rng, { itemLevel: 20, classId: 'guardian', rarity: 'epic', at: [at] })); expect(saveFormat(p)).toBe(PLAIN_SAVE);
    startWorld(p, newCharacter('Bo', 'shade')); expect(p.version).toBe(WORLDS_SAVE);
  });
  it('steigt mit jedem neuen Einzelstück und Set, im Gepäck, angelegt und in der laufenden Expedition', () => {
    expect(fresh.length).toBeGreaterThan(40); for (const l of fresh) { const p = profile(), i = piece(l.id); expect(i.legendary?.id).toBe(l.id); p.characters[0]!.inventory.push(i); expect(saveFormat(p), l.id).toBe(SAVE_VERSION); }
    for (const s of SETS) { const p = profile(), i = { ...piece(old[0]!.id), legendary: null, setId: s.id }; p.characters[0]!.equipment.chest = i; expect(saveFormat(p), s.id).toBe(s.from ? SAVE_VERSION : PLAIN_SAVE); }
    const p = profile(); p.openRun = { loot: { items: [piece(fresh[0]!.id)] } } as never; expect(saveFormat(p)).toBe(SAVE_VERSION);
  });
  it('gilt beim Speichern sofort, bleibt beim Laden erhalten und sinkt wieder, wenn das Stück fort ist', async () => {
    const b = memoryBackend(), s = createSaveStore([b]), p = profile(); await s.load(); p.characters[0]!.inventory.push(piece(fresh[0]!.id)); await s.save(p); expect(p.version).toBe(SAVE_VERSION);
    const back = await createSaveStore([b]).load(); expect(back.version).toBe(SAVE_VERSION); expect(back.characters[0]!.inventory[0]!.legendary).toEqual(p.characters[0]!.inventory[0]!.legendary);
    const again = importText(exportText(stampFormat(p))).profile; expect(again.characters[0]!.inventory[0]!.legendary?.id).toBe(fresh[0]!.id); again.characters[0]!.inventory = []; expect(stampFormat(again).version).toBe(PLAIN_SAVE);
  });
});
