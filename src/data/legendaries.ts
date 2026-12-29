/** Set-Gegenstände: Definitionen und Verhalten der Set-Boni. Legendäre Einzeleffekte stehen in legendaryIds.ts (Verhalten: Paket „Kampf“). */
import type { EffectDef } from '../contracts/defs';
import type { ClassId } from '../contracts/ids';
import type { EffectRef } from '../contracts/sim';
import type { ItemInstance, ItemSlotType } from '../contracts/meta';
import { LEGENDARIES } from './legendaryIds';
import { Effects, reg } from '../sim/registry';
import { hypot } from '../core/math';
import type { Source } from './items/sources';

export interface SetDef {
  /** Fundort; fehlt = überall */ from?: Source;
  id: string; name: string; lore: string;
  pieces: { slot: ItemSlotType; name: string; /** bevorzugtes Rüstungsgewicht */ weight?: 'heavy' | 'light' | 'cloth'; /** feste Grundform mit eigenem Aussehen (data/items/relics.ts) */ base?: string }[];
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
  {
    id: 'white_trail', name: 'Fährte des Weißen Hirsches', lore: 'Wer ihr folgt, kommt nie dort an, wo er hinwollte. Aber immer rechtzeitig.', from: 'hollow_stag',
    pieces: [{ slot: 'helm', name: 'Lauscher der Fährte', base: 's_white_trail_helm' }, { slot: 'chest', name: 'Fell der Fährte', base: 's_white_trail_chest' }, { slot: 'legs', name: 'Läufe der Fährte', base: 's_white_trail_legs' }, { slot: 'boots', name: 'Hufe der Fährte', base: 's_white_trail_boots' }],
    bonuses: [
      { count: 2, effect: { id: 'set_white_trail_2', value: 8 }, text: '+8 % Lauftempo, und Ausweichen kostet 20 % weniger Ausdauer.' },
      { count: 4, effect: { id: 'set_white_trail_4', value: 200 }, text: 'Nach 1,5 s Sprint löst dein nächster Treffer einen Hufschlag aus: Gegner im Umkreis von 3,5 m erleiden 200 % Schaden, und du bist 3 s lang in Eile.' },
    ],
  },
  {
    id: 'kings_gate', name: 'Wacht am Königstor', lore: 'Bald, haben sie gesagt. Also blieb er stehen.', from: 'fallen_guardian',
    pieces: [{ slot: 'helm', name: 'Haupt der Torwacht', base: 's_kings_gate_helm' }, { slot: 'chest', name: 'Mauer der Torwacht', base: 's_kings_gate_chest' }, { slot: 'gloves', name: 'Griff der Torwacht', base: 's_kings_gate_gloves' }, { slot: 'ring', name: 'Schwur der Torwacht', base: 's_kings_gate_ring' }],
    bonuses: [
      { count: 2, effect: { id: 'set_kings_gate_2', value: 15 }, text: '+15 % Rüstung und +20 % Haltung.' },
      { count: 4, effect: { id: 'set_kings_gate_4', value: 12 }, text: 'Blockst oder parierst du, sammelst du einen Stein, höchstens fünf. Jeder verringert erlittenen Schaden um 3 %. Dein nächster schwerer Treffer verbraucht sie und verursacht je Stein 12 % mehr Schaden.' },
    ],
  },
  {
    id: 'drowned_prayers', name: 'Gebete der Ertrunkenen', lore: 'Sie beteten weiter, als das Wasser schon über den Altar stieg.', from: 'drowned_oracle',
    pieces: [{ slot: 'helm', name: 'Haube der Ertrunkenen', base: 's_drowned_prayers_helm' }, { slot: 'chest', name: 'Gewand der Ertrunkenen', base: 's_drowned_prayers_chest' }, { slot: 'amulet', name: 'Perle der Ertrunkenen', base: 's_drowned_prayers_amulet' }, { slot: 'ring', name: 'Ring der Gebete', base: 's_drowned_prayers_ring' }],
    bonuses: [
      { count: 2, effect: { id: 'set_drowned_prayers_2', value: 12 }, text: '+12 % Energie und +12 % Heilkraft.' },
      { count: 4, effect: { id: 'set_drowned_prayers_4', value: 12 }, text: 'Deine Fähigkeiten durchnässen Gegner. Durchnässte Gegner erleiden 12 % mehr Schaden von dir.' },
    ],
  },
  {
    id: 'ash_chain', name: 'Kette des Aschefürsten', lore: 'Zweitausend Glieder reichten bis zur Sonne. Vier davon trägst du.', from: 'ash_tyrant',
    pieces: [{ slot: 'gloves', name: 'Erstes Glied', base: 's_ash_chain_gloves' }, { slot: 'legs', name: 'Zweites Glied', base: 's_ash_chain_legs' }, { slot: 'boots', name: 'Drittes Glied', base: 's_ash_chain_boots' }, { slot: 'amulet', name: 'Viertes Glied', base: 's_ash_chain_amulet' }],
    bonuses: [
      { count: 2, effect: { id: 'set_ash_chain_2', value: 8 }, text: '+8 % körperlicher Schaden und Feuerschaden.' },
      { count: 4, effect: { id: 'set_ash_chain_4', value: 80 }, text: 'Jeder zwölfte Treffer spannt die Kette: Gegner im Umkreis von 6 m werden zu dir gezogen und erleiden 80 % Schaden.' },
    ],
  },
  {
    id: 'half_dark', name: 'Halbe Finsternis', lore: 'Eine Hälfte sieht dich kommen. Die andere hat dich schon gesehen.', from: 'eclipse_heart',
    pieces: [{ slot: 'helm', name: 'Stirn der Finsternis', base: 's_half_dark_helm' }, { slot: 'gloves', name: 'Klauen der Finsternis', base: 's_half_dark_gloves' }, { slot: 'boots', name: 'Schritt der Finsternis', base: 's_half_dark_boots' }, { slot: 'ring', name: 'Rand der Finsternis', base: 's_half_dark_ring' }],
    bonuses: [
      { count: 2, effect: { id: 'set_half_dark_2', value: 5 }, text: '+5 % kritische Trefferchance und +10 % Schattenschaden.' },
      { count: 4, effect: { id: 'set_half_dark_4', value: 22 }, text: 'Nach fünf kritischen Treffern wird es 5 s lang finster: Du verursachst 22 % mehr Schaden und bist in Eile.' },
    ],
  },
  {
    id: 'gravediggers', name: 'Totengräberzunft', lore: 'Jeder von ihnen hat ein Grab zu viel ausgehoben. Zur Sicherheit.', from: 'chest',
    pieces: [{ slot: 'chest', name: 'Kittel der Zunft', base: 's_gravediggers_chest' }, { slot: 'gloves', name: 'Schwielen der Zunft', base: 's_gravediggers_gloves' }, { slot: 'legs', name: 'Erdhosen der Zunft', base: 's_gravediggers_legs' }, { slot: 'boots', name: 'Stiefel der Zunft', base: 's_gravediggers_boots' }],
    bonuses: [
      { count: 2, effect: { id: 'set_gravediggers_2', value: 2 }, text: '+2 % Lebensraub und +6 % maximales Leben.' },
      { count: 4, effect: { id: 'set_gravediggers_4', value: 100 }, text: 'Nach fünf getöteten Gegnern steigen zwei Verlorene Seelen aus der Erde und kämpfen 12 s lang mit deiner vollen Stärke für dich.' },
    ],
  },
  {
    id: 'endless_road', name: 'Straße ohne Ende', lore: 'Der Händler sagt, sie sei kaum getragen. Die Sohlen sagen etwas anderes.', from: 'market2',
    pieces: [{ slot: 'legs', name: 'Hosen der Straße', base: 's_endless_road_legs' }, { slot: 'boots', name: 'Sohlen der Straße', base: 's_endless_road_boots' }, { slot: 'amulet', name: 'Münze der Straße', base: 's_endless_road_amulet' }, { slot: 'ring', name: 'Schlaufe der Straße', base: 's_endless_road_ring' }],
    bonuses: [
      { count: 2, effect: { id: 'set_endless_road_2', value: 12 }, text: 'Du findest 12 % mehr Gold und ziehst Funde aus 40 % größerer Entfernung an.' },
      { count: 4, effect: { id: 'set_endless_road_4', value: 15 }, text: 'Je weiter du auf einer Reise läufst, desto mehr Schaden verursachst du: 1 % je 60 m, bis zu 15 %.' },
    ],
  },
  {
    id: 'back_to_back', name: 'Rücken an Rücken', lore: 'So stehen zwei, die sich nicht umdrehen müssen.', from: 'eclipse_heart',
    pieces: [{ slot: 'helm', name: 'Schleier der beiden', base: 's_back_to_back_helm' }, { slot: 'chest', name: 'Mantel der beiden', base: 's_back_to_back_chest' }, { slot: 'legs', name: 'Saum der beiden', base: 's_back_to_back_legs' }, { slot: 'amulet', name: 'Hälfte der beiden', base: 's_back_to_back_amulet' }],
    bonuses: [
      { count: 2, effect: { id: 'set_back_to_back_2', value: 8 }, text: '+8 % maximales Leben und +8 % Widerstand.' },
      { count: 4, effect: { id: 'set_back_to_back_4', value: 14 }, text: 'Ist ein Gefährte im Umkreis von 6 m, erleidet ihr beide 14 % weniger Schaden, und deine Synergien laden deine ultimative Fähigkeit um 3 % auf.' },
    ],
  },
  {
    id: 'sledge_ride', name: 'Linns Schlittenfahrt', lore: 'Edda hat für die Fahrt alles eingepackt, nur nicht genug Holz.', from: 'frost_nurse',
    pieces: [{ slot: 'helm', name: 'Mütze für die Fahrt', base: 's_sledge_ride_helm' }, { slot: 'chest', name: 'Mantel für die Fahrt', base: 's_sledge_ride_chest' }, { slot: 'legs', name: 'Decke für die Fahrt', base: 's_sledge_ride_legs' }, { slot: 'amulet', name: 'Schelle für die Fahrt', base: 's_sledge_ride_amulet' }],
    bonuses: [
      { count: 2, effect: { id: 'set_sledge_ride_2', value: 8 }, text: '+8 % maximales Leben und +10 % Frostschaden.' },
      { count: 4, effect: { id: 'set_sledge_ride_4', value: 20 }, text: 'Im Kampf stellst du alle 12 s eine Laterne auf, die 8 s lang brennt. Im Umkreis von 4 m heilst du jede Sekunde 1 % deines maximalen Lebens und verursachst 20 % mehr Schaden.' },
    ],
  },
  {
    id: 'lampwrights', name: 'Die Zunft der Lampenmacher', lore: 'Nesrin hat jedem ihrer Schüler einen Spiegel geschenkt.', from: 'light_keeper',
    pieces: [{ slot: 'helm', name: 'Spiegelkranz der Zunft', base: 's_lampwrights_helm' }, { slot: 'chest', name: 'Linsenmantel der Zunft', base: 's_lampwrights_chest' }, { slot: 'gloves', name: 'Schleifstulpen der Zunft', base: 's_lampwrights_gloves' }, { slot: 'ring', name: 'Gesellenring der Zunft', base: 's_lampwrights_ring' }],
    bonuses: [
      { count: 2, effect: { id: 'set_lampwrights_2', value: 6 }, text: '+6 % kritische Trefferchance und +10 % Feuerschaden.' },
      { count: 4, effect: { id: 'set_lampwrights_4', value: 220 }, text: 'Im Kampf blitzen alle 8 s deine Spiegel auf und werfen eine Lichtbahn auf den nächsten Gegner, 10 m lang und 3 m breit. Gegner darin erleiden 220 % Feuerschaden und sind 2 s lang geblendet, Bosse und Zwischengegner nur halb so lange.' },
    ],
  },
  {
    id: 'summer_garden', name: 'Der Sommergarten', lore: 'Jeden Sommer hat Linn hier Äpfel gepflückt. Die Leiter steht noch am Baum.', from: 'house_steward',
    pieces: [{ slot: 'helm', name: 'Blütenkranz aus dem Garten', base: 's_summer_garden_helm' }, { slot: 'chest', name: 'Schürze aus dem Garten', base: 's_summer_garden_chest' }, { slot: 'gloves', name: 'Handschuhe aus dem Garten', base: 's_summer_garden_gloves' }, { slot: 'amulet', name: 'Apfel aus dem Garten', base: 's_summer_garden_amulet' }],
    bonuses: [
      { count: 2, effect: { id: 'set_summer_garden_2', value: 8 }, text: '+8 % maximales Leben und +8 % Rüstung.' },
      { count: 4, effect: { id: 'set_summer_garden_4', value: 20 }, text: 'Im Kampf fällt alle 10 s ein Apfel ein paar Schritte neben dir ins Gras und bleibt 8 s liegen. Hebst du ihn auf, wirst du um 6 % deines maximalen Lebens geheilt und verursachst 7 s lang 20 % mehr Schaden.' },
    ],
  },
];
/** Effekte, die nur für bestimmte Klassen Sinn ergeben, erscheinen nur bei ihnen als Zufallsfund. */
export const LEGENDARY_CLASSES: Readonly<Record<string, readonly ClassId[]>> = { lg_plague_thread: ['shade'], lg_soul_anchor: ['soulcaller'], lg_ember_oath: ['arcanist'], ...Object.fromEntries(LEGENDARIES.flatMap((l) => (l.classes ? [[l.id, l.classes]] : []))) };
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
