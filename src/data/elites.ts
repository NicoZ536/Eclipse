/** Elite-Modifikatoren. Bis zu drei wirken gleichzeitig; jeder verändert, wie man den Gegner bekämpft. */
import type { EliteModDef } from '../contracts/defs';
import type { Actor } from '../contracts/sim';
import type { World } from '../sim/World';
import { EliteMods, reg } from '../sim/registry';
import { addShield, area, beam, callMinions } from '../sim/ai/kit';
import { heroNear } from '../sim/ai/util';
import { visibleHeroes } from '../sim/ai/senses';
import { isBig } from '../sim/combat/damage';
import { hypot } from '../core/math';

/** Zeitgeber je Modifikator: true, wenn `every` Sekunden vergangen sind */
function due(w: World, a: Actor, key: string, every: number, first = every * 0.5): boolean {
  const k = `t_${key}`; a.mem[k] ??= w.state.time + first; if (w.state.time < a.mem[k]) return false; a.mem[k] = w.state.time + every; return true;
}
const awake = (w: World, a: Actor, r = 16) => !!a.mem.alert && w.isAlive(a) && !w.has(a, 'stun') && !w.has(a, 'freeze') && !!heroNear(w, a.x, a.z, r);
const mod = (id: EliteModDef['id'], name: string, color: string, desc: string, o: Partial<EliteModDef>): EliteModDef => ({ id, name, color, desc, ...o });

reg(EliteMods,
  mod('volatile', 'Flüchtig', '#ffb15c', 'Explodiert kurz nach dem Tod.', { onDeath: (w, a) => { area(w, a, { x: a.x, z: a.z, shape: { k: 'circle', r: 3.4 }, look: 'volatile', element: 'fire', arm: 1.3, dmg: 1.8, heavy: true, knockback: 2, status: [{ id: 'burn', dur: 4 }] }); } }),
  mod('summoner', 'Rufer', '#a35bff', 'Ruft im Kampf Schattlinge herbei.', { onTick: (w, a) => { if (awake(w, a) && due(w, a, 'summoner', 11, 3) && callMinions(w, a, 'shadeling', 2, a.defId === 'mist_witch' ? 7 : 4)) w.emit({ type: 'fx', fx: 'summon_circle', x: a.x, z: a.z, r: 2.5, element: 'shadow' }); } }),
  mod('defiler', 'Schänder', '#7fbf3a', 'Hinterlässt giftigen Boden.', { onTick: (w, a) => { if (awake(w, a, 9) && due(w, a, 'defiler', 2.6, 1)) area(w, a, { x: a.x, z: a.z, shape: { k: 'circle', r: 1.7 }, look: 'poison_pool', element: 'poison', arm: 0.7, life: 5, every: 0.8, dmg: 0.25, status: [{ id: 'poison', dur: 3, value: a.stats.power * 0.02 }] }); } }),
  mod('mender', 'Erneuerer', '#5fe08a', 'Heilt verletzte Gegner in der Nähe.', { onTick: (w, a) => {
    if (!awake(w, a) || !due(w, a, 'mender', 4, 2)) return; let t: Actor | null = null; for (const b of w.query(a.x, a.z, 9, (x) => x.team === a.team && x !== a && !x.boss && x.hp < x.stats.maxHp * 0.95)) if (!t || b.hp / b.stats.maxHp < t.hp / t.stats.maxHp) t = b;
    if (t) { beam(w, 'mend_beam', a, t, 'spirit'); w.heal(a, t, t.stats.maxHp * (t.elite.length ? 0.05 : 0.14)); } } }),
  mod('frenzied', 'Rasend', '#ffd23d', 'Greift unter halbem Leben fast ohne Pause an und verursacht dann 25 % mehr Schaden.', { onTick: (w, a) => { if (a.hp > a.stats.maxHp * 0.5 || a.mem.frenzy) return; a.mem.frenzy = true; a.mem.tempo = 0.35; w.status(a, 'enrage', 600, { src: a }); w.emit({ type: 'fx', fx: 'enrage', x: a.x, z: a.z, r: 1.5, element: 'fire' }); } }),
  mod('shielded', 'Gepanzert', '#6fb4ff', 'Baut seinen Schild wieder auf, wenn er länger nicht getroffen wird.', { onSpawn: (_w, a) => { a.shield = a.stats.maxHp * 0.25; }, onTick: (w, a) => {
    const m = a.mem, now = w.state.time; if (a.hp + a.shield < (m.sum ?? 0) - 0.5) m.shieldAt = now + 7; m.sum = a.hp + a.shield; if (awake(w, a) && a.shield < a.stats.maxHp * 0.2 && now > (m.shieldAt ?? 0)) { addShield(w, a, a.stats.maxHp * 0.2); m.sum = a.hp + a.shield; } } }),
  mod('swift', 'Windschnell', '#e8f06a', 'Läuft und greift schneller an.', { onSpawn: (_w, a) => { a.stats.moveSpeed *= 1.35; a.mem.tempo = 0.65; } }),
  mod('vampiric', 'Blutdurstig', '#d86aa8', 'Heilt sich durch Treffer, höchstens einmal je Sekunde.', { /* höchstens das geraubte Leben, je Sekunde einmal und gedeckelt: Ein Riese füllte sich sonst schneller, als ein Held ihn verletzt */ onHit: (w, a, t, amount) => { if (amount <= 0 || (a.mem.bloodAt ?? 0) > w.state.time) return; a.mem.bloodAt = w.state.time + 1; beam(w, 'blood_drain', t, a, 'shadow'); w.heal(a, a, Math.min(amount, a.stats.maxHp * (isBig(a) ? 0.01 : 0.045))); } }),
  mod('frostbound', 'Frostgebunden', '#9fe8ff', 'Seine Treffer unterkühlen, und um ihn herum bricht Eis aus dem Boden.', { onHit: (w, a, t) => { w.status(t, 'chill', 3, { src: a }); }, onTick: (w, a) => { if (awake(w, a, 7) && due(w, a, 'frost', 7, 3)) for (let i = 0; i < 6; i++) { const an = (i / 6) * Math.PI * 2 + a.id; area(w, a, { x: a.x + Math.sin(an) * 3.2, z: a.z + Math.cos(an) * 3.2, shape: { k: 'circle', r: 1.2 }, look: 'ice_burst', element: 'ice', arm: 1.1, dmg: 0.7, status: [{ id: 'chill', dur: 3 }] }); } } }),
  mod('stormcharged', 'Sturmgeladen', '#7aa8ff', 'Blitze schlagen dort ein, wo du eben noch standest.', { onHit: (w, a, t) => { w.status(t, 'shock', 4, { src: a }); }, onTick: (w, a) => { if (!awake(w, a, 12) || !due(w, a, 'storm', 3.4, 2)) return; for (const h of visibleHeroes(w, a)) if (hypot(h.x - a.x, h.z - a.z) < 12) area(w, a, { x: h.x, z: h.z, shape: { k: 'circle', r: 1.5 }, look: 'lightning_strike', element: 'lightning', arm: 0.9, dmg: 0.8, status: [{ id: 'shock', dur: 4 }] }); } }),
);
