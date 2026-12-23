/**
 * Messreise für alles, was ein stehendes Gefecht nicht zeigt: Sprint zwischen den Gruppen, Doppelrolle, Parade, Trank, ein Gefährte daneben und knappe Energie.
 * Ein Umlauf dauert so lange, wie der Held für eine Gruppe braucht; `damage` zählt die ganze Zeit samt Weg, `toughness` die Schläge gegen Held und Gefährten je verlorenem Leben.
 */
import type { Actor, EffectRef } from '../src/contracts/sim';
import type { ClassId } from '../src/contracts/ids';
import { BTN } from '../src/contracts/sim';
import { drive } from './combat.bot';
import { arena, buddy, foe, input } from './combat.kit';

export interface Trip { damage: number; toughness: number }
/** Mit `bare` ohne Fähigkeiten und unter hohem Druck: So zählt, was trägt, nicht die eigene Heilung der Klasse (wie im Messgefecht der Prägungen). */
export function journey(cls: ClassId, effects: EffectRef[], sec = 60, seed = 7, bare = false): Trip {
  const { w, p } = arena(cls, { effects, seed }), mate = buddy(w, 'soulcaller', -1.5), power = p.stats.power, home = { x: p.x, z: p.z }, blow = bare ? 0.12 : 0.05; for (const a of [p, mate]) Object.assign(a.stats, { armor: 0, hpRegen: 0, lifesteal: 0 }); p.stats.energyRegen *= 0.6;
  let foes: Actor[] = [], done = 0, lost = 0, raw = 0, mode: 'run' | 'fight' = 'run', t = 0, wave = 0; const last = new Map([p, mate].map((a) => [a, a.hp]));
  const settle = () => { for (const [a, hp] of last) { lost += (hp - a.hp) / a.stats.maxHp; if (a.hp < a.stats.maxHp * 0.15 || a.downed) { a.downed = false; a.action = a.downed ? null : a.action; a.hp = a.stats.maxHp; } last.set(a, a.hp); } };
  const smite = (a: Actor, src: Actor | undefined) => { if (!src) return; raw += blow; w.damage(src, a, { amount: a.stats.maxHp * blow, flat: true, element: 'physical', canCrit: false }); settle(); };
  const place = (a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = 0; };
  for (let i = 0; i < sec * 60; i++) {
    if (mode === 'run') { // zwei Sekunden Sprint, dann steht die nächste Gruppe da
      input(w, p.id, { mx: Math.floor(t) % 2 ? -1 : 1, buttons: BTN.sprint }); p.stamina = p.stats.maxStamina;
      if (t >= 2) { place(p, home.x, home.z); place(mate, home.x - 1.5, home.z); const elite = wave++ % 3 === 2; foes = [0, 1, 2, 3, 4].map((k) => { const e = foe(w, p, 2 + (k % 2), (k - 2) * 1.2, (elite && !k ? 32 : 11) * power); e.maxPoise = e.poise = 100; e.mem.alert = true; if (elite && !k) e.elite = ['swift']; return e; }); w.grid.rebuild(w.state.actors); mode = 'fight'; t = 0; }
    } else {
      const live = foes.filter((e) => !e.dead), beat = Math.round((t % 6) * 60), at = live[0], hold = () => { p.stamina = p.stats.maxStamina; input(w, p.id, { aimX: at!.x, aimZ: at!.z, buttons: BTN.guard }); };
      if (!at) { done += foes.reduce((s, e) => s + e.stats.maxHp, 0); mode = 'run'; t = 0; }
      else if (beat >= 60 && beat < 64) { if (beat === 60) p.action = null; hold(); if (beat === 63) smite(p, at); } // Parade
      else if (beat >= 200 && beat < 236) { if (beat === 200) p.action = null; hold(); if (beat === 230) smite(p, at); if (beat === 233) smite(mate, at); } // Block, der auch den Gefährten deckt
      else if (beat === 130 || beat === 170) { p.action = null; p.stamina = Math.max(p.stamina, 60); const d = Math.atan2(at.x - p.x, at.z - p.z); input(w, p.id, { mx: Math.sin(d), mz: Math.cos(d), buttons: BTN.dodge }); } // durch den Gegner hindurch, zweimal kurz nacheinander
      else if (beat === 300 && Math.floor(t / 6) % 2 === 0) { p.potions = 1; p.cooldowns.potion = 0; p.hp = Math.min(p.hp, p.stats.maxHp * 0.9); input(w, p.id, { buttons: BTN.potion }); }
      else drive(w, p, { abilities: !bare, ult: !bare });
      if (beat === 133) smite(p, at); // in die Rolle geschlagen: im letzten Moment ausgewichen
      if (beat % 55 === 20) smite(p, live[wave % live.length]); if (beat % 90 === 45) smite(mate, at); if (Math.hypot(mate.x - p.x, mate.z - p.z) > 4) place(mate, p.x - 1.5, p.z);
    }
    const drinks = p.potions; w.step(); w.drain(); w.state.run.phase = 'active'; if (p.potions < drinks) last.set(p, p.hp); settle(); t += 1 / 60; // der Trank selbst zählt nicht als gespartes Leben
  }
  if (mode === 'fight') for (const e of foes) done += e.stats.maxHp - Math.max(0, e.hp); return { damage: done / power / sec, toughness: raw / Math.max(0.01, lost) };
}
const plain = new Map<string, Trip>();
/** Zuwachs in Prozent auf der Messreise */
export function journeyGain(classes: readonly ClassId[], effects: EffectRef[], aid: EffectRef[] = [], seeds = 3, sec = 45): Trip {
  let damage = 0, toughness = 0;
  for (const c of classes) { const sum = { d0: 0, d1: 0, t0: 0, t1: 0 }; for (let n = 0; n < seeds; n++) { const seed = 7 + n * 4, key = `${c}${seed}${sec}${JSON.stringify(aid)}`, both = (e: EffectRef[]): Trip => ({ damage: journey(c, e, sec, seed).damage, toughness: journey(c, e, sec, seed, true).toughness }), a = plain.get(key) ?? both(aid), b = both([...aid, ...effects]); plain.set(key, a); sum.d0 += a.damage; sum.d1 += b.damage; sum.t0 += a.toughness; sum.t1 += b.toughness; } damage += sum.d1 / sum.d0 - 1; toughness += sum.t1 / sum.t0 - 1; }
  return { damage: (damage / classes.length) * 100, toughness: (toughness / classes.length) * 100 };
}
