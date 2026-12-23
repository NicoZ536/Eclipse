/** Messgefecht für Prägungen: Wellen, Elite und Boss sterben wirklich, der Held steckt ein, weicht aus und blockt. */
import type { Actor, EffectRef } from '../src/contracts/sim';
import type { ClassId, Rarity } from '../src/contracts/ids';
import { BTN } from '../src/contracts/sim';
import type { ItemInstance, ItemSlotType } from '../src/contracts/meta';
import { rollTraits, wornTraits } from '../src/data/traits';
import { usedElements } from '../src/sim/elements';
import { drive } from './combat.bot';
import { arena, foe, input, setupFor } from './combat.kit';

const SLOTS: ItemSlotType[] = ['weapon', 'offhand', 'helm', 'chest', 'gloves', 'legs', 'boots', 'amulet', 'ring', 'ring'];
/** Prägungen einer zufälligen Ausrüstung aus zehn Stücken einer Seltenheit */
export function outfit(cls: ClassId, rarity: Rarity, n: number): EffectRef[] {
  const elements = usedElements(setupFor(cls)); return wornTraits(SLOTS.map((slot, i) => { const it = { uid: `m${n}-${i}-${cls}`, slot, rarity, classId: cls, upgrade: 0 } as ItemInstance; it.traits = rollTraits(it, { classId: cls, elements }); return it; }));
}
/**
 * `damage`: verursachter Schaden in Vielfachen der Kraft je Sekunde · `toughness`: ankommende Schläge je verlorenem Leben.
 * Mit `bare` kämpft der Held ohne Fähigkeiten, Regeneration und Lebensraub unter hohem Druck: Sonst verdeckt die eigene Heilung der Klasse, was die Prägungen tragen.
 */
export function skirmish(cls: ClassId, effects: EffectRef[], sec = 90, seed = 7, bare = false): { damage: number; toughness: number } {
  const { w, p } = arena(cls, { effects, seed }), power = p.stats.power, home = { x: p.x, z: p.z }, blow = p.stats.maxHp * (bare ? 0.12 : 0.03); if (bare) { p.stats.hpRegen = 0; p.stats.lifesteal = 0; } p.stats.armor = 0; let wave = 0, done = 0, lost = 0, raw = 0, foes: Actor[] = [], next = 1, dodgeAt = 3, guardAt = 5, last = p.hp;
  const add = (dx: number, dz: number, hp: number) => { const e = foe(w, p, dx, dz, hp * power); e.maxPoise = e.poise = 100; foes.push(e); return e; };
  const spawn = () => {
    foes = []; const kind = wave++ % 4; p.x = p.px = home.x; p.z = p.pz = home.z;
    if (kind === 3) add(3, 0, 110).boss = { id: 'ash_tyrant', phase: 1, phases: 1, transition: 0 }; else { for (let i = 0; i < 4; i++) add(i < 3 ? 2.5 + i * 0.6 : 7, (i - 1.5) * 1.5, 5); if (kind === 1) add(4, 0, 28).elite = ['swift']; }
  };
  /** Bezahltes Leben: Nach jedem Tick zählt, was fehlt, abzüglich der Heilung */
  const settle = () => { lost += last - p.hp; if (p.hp < p.stats.maxHp * 0.15) p.hp = p.stats.maxHp; last = p.hp; };
  const smite = (src: Actor | undefined) => { if (!src) return; raw += blow; w.damage(src, p, { amount: blow, flat: true, element: 'physical', canCrit: false }); if (p.downed || p.hp <= 0) { p.downed = false; p.action = null; p.hp = 1; } settle(); };
  for (let i = 0; i < sec * 60; i++) {
    const now = i / 60, live = foes.filter((e) => !e.dead); if (!live.length) { for (const e of foes) done += e.stats.maxHp; spawn(); }
    if (now >= dodgeAt && now < dodgeAt + 0.05) input(w, p.id, { mx: 1, buttons: BTN.dodge }); else if (now >= guardAt && now < guardAt + 0.6) input(w, p.id, { aimX: live[0]?.x ?? p.x, aimZ: live[0]?.z ?? p.z, buttons: BTN.guard }); else drive(w, p, { abilities: !bare, ult: !bare });
    if (now > dodgeAt + 0.12) { smite(live[0]); dodgeAt += 4.3; } if (now > guardAt + 0.55) { smite(live[0]); guardAt += 7.1; }
    if (now >= next) { smite(live[wave % Math.max(1, live.length)]); next += 1.1; }
    w.step(); w.drain(); settle();
  }
  for (const e of foes) done += e.stats.maxHp - Math.max(0, e.hp); return { damage: done / power / sec, toughness: raw / Math.max(1, lost) };
}
/** Mittlerer Zuwachs einer Seltenheit in Prozent über `sets` Ausrüstungen. Je Ausrüstung ein eigener Startwert, sonst entschiede ein glücklicher Verlauf ohne Prägungen. */
export function gain(cls: ClassId, rarity: Rarity, sets: number, sec = 60) {
  const sum = { d0: 0, d1: 0, t0: 0, t1: 0 };
  for (let n = 0; n < sets; n++) { const seed = 7 + n * 4, worn = outfit(cls, rarity, n); sum.d0 += skirmish(cls, [], sec, seed).damage; sum.d1 += skirmish(cls, worn, sec, seed).damage; sum.t0 += skirmish(cls, [], sec, seed, true).toughness; sum.t1 += skirmish(cls, worn, sec, seed, true).toughness; }
  return { damage: (sum.d1 / sum.d0 - 1) * 100, toughness: (sum.t1 / sum.t0 - 1) * 100 };
}
