/** Set-Gegenstände: Definitionen und Verhalten der Set-Boni. Legendäre Einzeleffekte stehen in legendaryIds.ts (Verhalten: Paket „Kampf“). */
import type { EffectDef } from '../contracts/defs';
import type { ClassId } from '../contracts/ids';
import type { EffectRef } from '../contracts/sim';
import type { ItemInstance, ItemSlotType } from '../contracts/meta';
import { Effects, reg } from '../sim/registry';
import { hypot } from '../core/math';

export interface SetDef {
  id: string; name: string; lore: string;
  pieces: { slot: ItemSlotType; name: string; /** bevorzugtes Rüstungsgewicht */ weight?: 'heavy' | 'light' | 'cloth' }[];
  bonuses: { count: number; effect: EffectRef; text: string }[];
}
export const SETS: readonly SetDef[] = [
  {
    id: 'last_oath', name: 'Eid der Letzten Mauer', lore: 'Die Rüstung der Wachen von Valtheris. Sie haben ihre Stadt bis zuletzt verteidigt.',
    pieces: [{ slot: 'helm', name: 'Stirn der Letzten Mauer', weight: 'heavy' }, { slot: 'chest', name: 'Herzplatte der Letzten Mauer', weight: 'heavy' }, { slot: 'gloves', name: 'Fäuste der Letzten Mauer', weight: 'heavy' }, { slot: 'boots', name: 'Stand der Letzten Mauer', weight: 'heavy' }],
    bonuses: [
      { count: 2, effect: { id: 'set_last_oath_2', value: 12 }, text: '+12 % maximales Leben und Rüstung.' },
      { count: 4, effect: { id: 'set_last_oath_4', value: 18 }, text: 'Fällst du unter 50 % Leben oder parierst du, erhältst du 6 s lang einen Schild in Höhe von 18 % deines maximalen Lebens. Höchstens alle 12 s.' },
    ],
  },
  {
    id: 'moonless_hunt', name: 'Mondlose Jagd', lore: 'Die Kleidung der besten Jäger im Wald. Damit hört und sieht dich niemand kommen.',
    pieces: [{ slot: 'helm', name: 'Maske der Mondlosen Jagd', weight: 'light' }, { slot: 'gloves', name: 'Krallen der Mondlosen Jagd', weight: 'light' }, { slot: 'legs', name: 'Pirsch der Mondlosen Jagd', weight: 'light' }, { slot: 'boots', name: 'Pfoten der Mondlosen Jagd', weight: 'light' }],
    bonuses: [
      { count: 2, effect: { id: 'set_moonless_hunt_2', value: 6 }, text: '+6 % kritische Trefferchance und +5 % Lauftempo.' },
      { count: 4, effect: { id: 'set_moonless_hunt_4', value: 3 }, text: 'Nach dem Ausweichen verursachst du 3 s lang 30 % mehr Schaden. Höchstens alle 6 s.' },
    ],
  },
  {
    id: 'ash_voices', name: 'Stimmen unter der Asche', lore: 'Magier aus den Aschelanden haben sie getragen. Ihre Zauber wirken darin stärker.',
    pieces: [{ slot: 'helm', name: 'Lauschende Asche', weight: 'cloth' }, { slot: 'chest', name: 'Flüsternde Asche', weight: 'cloth' }, { slot: 'amulet', name: 'Kehle der Asche' }, { slot: 'ring', name: 'Schwur der Asche' }],
    bonuses: [
      { count: 2, effect: { id: 'set_ash_voices_2', value: 15 }, text: '+15 % Energieregeneration und +6 % Abklingzeitverkürzung.' },
      { count: 4, effect: { id: 'set_ash_voices_4', value: 160 }, text: 'Jede vierte Fähigkeit löst einen Aschestoß um dich herum aus, der 160 % Schaden verursacht.' },
    ],
  },
];
/** Effekte, die nur für bestimmte Klassen Sinn ergeben, erscheinen nur bei ihnen als Zufallsfund. */
export const LEGENDARY_CLASSES: Readonly<Record<string, readonly ClassId[]>> = { lg_plague_thread: ['shade'], lg_soul_anchor: ['soulcaller'], lg_ember_oath: ['arcanist'] };
export const findSet = (id: string | undefined): SetDef | undefined => id ? SETS.find((s) => s.id === id) : undefined;

/** Anzahl getragener Teile je Set (verschiedene Slots; zwei gleiche Ringe zählen einmal). */
export function countSets(items: Iterable<ItemInstance | undefined>): Map<string, number> {
  const slots = new Map<string, Set<string>>();
  for (const it of items) if (it?.setId) { let s = slots.get(it.setId); if (!s) slots.set(it.setId, (s = new Set())); s.add(it.slot); }
  return new Map([...slots].map(([id, s]) => [id, s.size]));
}
export function setEffects(items: Iterable<ItemInstance | undefined>): EffectRef[] {
  const out: EffectRef[] = [];
  for (const [id, n] of countSets(items)) for (const b of findSet(id)?.bonuses ?? []) if (n >= b.count) out.push({ ...b.effect });
  return out;
}

const pct = (v: number) => 1 + v / 100;
/** Gemeinsame Bremse: true, wenn der Effekt bereit ist, und startet dann die Sperrzeit. */
const ready = (c: { w: { state: { time: number } }; a: { mem: Record<string, any> } }, key: string, cooldown: number): boolean => {
  const now = c.w.state.time; if (now < (c.a.mem[key] ?? 0)) return false; c.a.mem[key] = now + cooldown; return true;
};
const OATH_TIME = 6;
const oathShield: NonNullable<EffectDef['onDodge']> = (c) => {
  if (!ready(c, 'setOath', 12)) return;
  c.a.shield = Math.max(c.a.shield, (c.a.stats.maxHp * c.value) / 100);
  c.a.mem.shieldT = Math.max(c.a.mem.shieldT ?? 0, OATH_TIME); // Laufzeit wie bei jedem Schild, sonst zerfiele er mit einem älteren
  c.w.emit({ type: 'fx', fx: 'set_last_oath', x: c.a.x, z: c.a.z, r: 1.6, element: 'arcane' });
};
reg(Effects,
  // Klassenneutrales Beinteil aus legendaryIds; das Verhalten der übrigen liefert Paket „Kampf“
  { id: 'lg_pilgrims_burden', incoming(c) { let n = 0; c.w.grid.each(c.a.x, c.a.z, 6, (b) => { if (b.team !== c.a.team && !b.dead && hypot(b.x - c.a.x, b.z - c.a.z) <= 6 + b.radius) n++; }); return 1 - (c.value / 100) * Math.min(1, n / 5); } },
  { id: 'set_last_oath_2', stats(s, v) { s.maxHp *= pct(v); s.armor *= pct(v); } },
  { id: 'set_last_oath_4', onHurt(c) { if (c.a.hp > 0 && c.a.hp < c.a.stats.maxHp * 0.5) oathShield(c); }, onParry: oathShield },
  { id: 'set_moonless_hunt_2', stats(s, v) { s.critChance += v / 100; s.moveSpeed *= 1.05; } },
  { id: 'set_moonless_hunt_4', onDodge(c) { if (ready(c, 'setHunt', 6)) c.w.status(c.a, 'empower', c.value, { src: c.a }); } },
  { id: 'set_ash_voices_2', stats(s, v) { s.energyRegen *= pct(v); s.cdr = Math.min(0.5, s.cdr + 0.06); } },
  {
    id: 'set_ash_voices_4',
    onCast(c) {
      if (c.ability.slot !== 'active' && c.ability.slot !== 'ultimate') return;
      const n = (c.a.mem.setVoices ?? 0) + 1; c.a.mem.setVoices = n % 4; if (n < 4) return;
      for (const t of c.w.enemiesOf(c.a, c.a.x, c.a.z, 4.5)) c.w.damage(c.a, t, { amount: c.value / 100, element: 'fire', secondary: true, tags: ['aoe', 'set'], knockback: 0.6 });
      c.w.emit({ type: 'fx', fx: 'set_ash_voices', x: c.a.x, z: c.a.z, r: 4.5, element: 'fire' });
    },
  },
);
