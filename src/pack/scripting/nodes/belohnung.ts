/** Belohnung: Rohstoffe, Erfahrung, Gegenstände, Truhen, Segen. */
import type { Rarity, ResourceId } from '../../../contracts/ids';
import { rollItem } from '../../../sim/loot';
import { dropResource, giveXp, healOrb, offerBoons, spawnChest } from '../../../sim/world/api';
import { heroes, IN, type NodeDef, type NodePack, num, OUT, pick, where, who } from '../kit';

const nodes: NodeDef[] = [
  { type: 'give', title: 'Rohstoffe geben', group: 'reward', hint: 'Lässt Gold, Essenz oder Rohstoffe fallen', words: 'gold geld belohnung', in: [IN, who('who', 'Wem', 'players'), { id: 'what', label: 'Was', type: 'text', value: 'gold', list: 'resources' }, num('n', 'Menge', 50, { min: 1, max: 100000, step: 1 })], out: [OUT], run: (r) => { for (const p of heroes(r)) dropResource(r.w, p.id, r.text('what') as ResourceId, Math.round(r.num('n')), p.x, p.z); return 'out'; } },
  { type: 'xp', title: 'Erfahrung geben', group: 'reward', hint: 'Grad und Gebiet verändern die Menge wie bei jeder Belohnung', words: 'ep stufe belohnung', in: [IN, who('who', 'Wem', 'players'), num('n', 'Menge', 100, { min: 1, max: 1e6, step: 1 })], out: [OUT], run: (r) => { for (const p of heroes(r)) giveXp(r.w, p.id, r.num('n')); return 'out'; } },
  { type: 'item', title: 'Gegenstand geben', group: 'reward', hint: 'Würfelt für jeden einen passenden Gegenstand', words: 'ausrüstung beute loot', in: [IN, who('who', 'Wem', 'players'), { id: 'rarity', label: 'mindestens', type: 'text', value: 'rare', list: 'rarities' }], out: [OUT], run: (r) => { for (const p of heroes(r)) { const s = r.w.freeSpot(p.x, p.z + 1.2, 0.25); r.w.spawnPickup({ kind: 'item', item: rollItem(r.w, p, { min: r.text('rarity') as Rarity, fit: true }), amount: 1, ownerId: p.id, x: s.x, z: s.z }); } return 'out'; } },
  { type: 'chest', title: 'Truhe hinstellen', group: 'reward', hint: 'Stellt eine Truhe auf', words: 'beute kiste', in: [IN, where(), pick('tier', 'Güte', '1', [['1', 'einfach'], ['2', 'gut'], ['3', 'selten'], ['4', 'Bosstruhe']])], out: [OUT, { id: 'made', label: 'Truhe', type: 'object' }], run: (r) => { const s = r.spot('at'); if (s) r.out('made', [`t:${spawnChest(r.w, r.w.room(s.x, s.z), s.x, s.z, Number(r.text('tier'))).id}`]); return 'out'; } },
  { type: 'boon', title: 'Segen anbieten', group: 'reward', hint: 'Jeder darf einen Segen wählen', words: 'verstärkung wahl', in: [IN, who('who', 'Wem', 'players')], out: [OUT], run: (r) => { for (const p of heroes(r)) offerBoons(r.w, p.id); return 'out'; } },
  { type: 'orb', title: 'Heilkugeln', group: 'reward', hint: 'Lässt für jeden eine Heilkugel fallen', words: 'leben trank', in: [IN, where(), num('share', 'Heilung', 25, { min: 1, max: 100, step: 1, unit: '%' })], out: [OUT], run: (r) => { const s = r.spot('at'); if (s) healOrb(r.w, s.x, s.z, r.num('share') / 100); return 'out'; } },
];
export default { order: 8, nodes } satisfies NodePack;
