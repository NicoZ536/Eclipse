/** Segen: Gaben für genau einen Lauf. Werte je Rang; Verhalten steht in effects/boons.ts. */
import type { BoonDef } from '../contracts/defs';
import type { ClassId, Element } from '../contracts/ids';
import { Abilities, Boons, reg } from '../sim/registry';

interface Row {
  id: string; name: string; element: Element; rarity: BoonDef['rarity']; classId?: ClassId;
  /** {0}, {1} … = Betrag des jeweiligen Effektwerts beim Rang; [id] = Name einer Fähigkeit */ text: string;
  /** [Effekt-ID, Werte für Rang 1, 2, 3] – die Zahl der Werte bestimmt den Höchstrang */ fx: [string, number[]][];
}
const at = (v: number[], rank: number) => v[Math.min(v.length, Math.max(1, rank)) - 1]!;
const fmt = (v: number) => String(Math.round(Math.abs(v) * 10) / 10).replace('.', ',');
const boon = (r: Row): BoonDef => ({
  id: r.id, name: r.name, icon: r.id, element: r.element, rarity: r.rarity, maxRank: r.fx[0]![1].length, ...(r.classId ? { classId: r.classId } : {}),
  desc: (rank) => r.text.replace(/\{(\d)\}/g, (_, i) => fmt(at(r.fx[+i]![1], rank))).replace(/\[(\w+)\]/g, (_, id) => `„${Abilities.find(id)?.name ?? id}“`),
  effects: (rank) => (rank > 0 ? r.fx.map(([id, v]) => ({ id, value: at(v, rank) })) : []),
});

reg(Boons, ...([
  // ---------------------------------------------------------- Gewöhnlich
  { id: 'b_ember_touch', name: 'Glutfinger', element: 'fire', rarity: 'common', fx: [['b_ember_touch', [12, 20, 30]]],
    text: 'Leichte Angriffe setzen Gegner mit {0} % Chance für 4 s in Brand.' },
  { id: 'b_stone_calm', name: 'Steinerne Ruhe', element: 'physical', rarity: 'common', fx: [['b_stone_calm', [12, 20, 28]]],
    text: 'Stehst du 1 s lang still, erleidest du {0} % weniger Schaden, bis du wieder läufst oder ausweichst. Angreifen und Blocken darfst du dabei.' },
  { id: 'b_gathered_force', name: 'Gesammelte Wucht', element: 'physical', rarity: 'common', fx: [['b_gathered_force', [40, 60, 80]]],
    text: 'Nach dem Einsatz einer Fähigkeit verursacht dein nächster schwerer Angriff innerhalb von 6 s {0} % mehr Schaden.' },
  { id: 'b_long_breath', name: 'Langer Atem', element: 'spirit', rarity: 'common', fx: [['dodge_cost', [20, 30, 40]], ['st_move', [6, 9, 12]]],
    text: 'Ausweichen kostet {0} % weniger Ausdauer und du läufst {1} % schneller.' },
  { id: 'b_honed_dark', name: 'Geschliffenes Dunkel', element: 'shadow', rarity: 'common', fx: [['st_crit', [6, 9, 12]], ['st_critdmg', [15, 23, 30]]],
    text: '+{0} % kritische Trefferchance und +{1} % kritischer Schaden.' },
  { id: 'b_crimson_ebb', name: 'Rote Neige', element: 'shadow', rarity: 'common', fx: [['b_crimson_ebb', [5, 8, 11]]],
    text: 'Hast du weniger als 40 % Leben, heilt dich jeder Treffer um {0} % seines Schadens.' },
  { id: 'b_frost_trail', name: 'Raureifspur', element: 'ice', rarity: 'common', fx: [['b_frost_trail', [30, 45, 60]]],
    text: 'Weichst du aus, bleibt 3 s lang eine Frostwolke mit 2,4 m Radius zurück. Sie verursacht jede Sekunde {0} % Schaden und unterkühlt Gegner. Unterkühlte werden langsamer und frieren bei vier Stapeln ein.' },
  { id: 'b_close_ranks', name: 'Schulter an Schulter', element: 'spirit', rarity: 'common', fx: [['b_close_ranks', [7, 11, 15]], ['b_close_ranks_guard', [5, 8, 11]]],
    text: 'Ist ein Gefährte höchstens 8 m entfernt, verursachst du {0} % mehr Schaden und erleidest {1} % weniger.' },
  { id: 'b_dusk_harvest', name: 'Abendernte', element: 'shadow', rarity: 'common', fx: [['dmg_low', [20, 32, 44]], ['b_dusk_harvest', [6, 9, 12]]],
    text: 'Gegner unter 35 % Leben erleiden {0} % mehr Schaden von dir. Tötest du einen Gegner, erhältst du {1} Energie.' },
  // ---------------------------------------------------------- Selten
  { id: 'b_venom_wake', name: 'Giftiger Abschied', element: 'poison', rarity: 'rare', fx: [['b_venom_wake', [1, 2]]],
    text: 'Weichst du aus, bleibt 4 s lang eine Giftwolke mit 2,4 m Radius zurück. Sie verursacht jede Sekunde 10 % Schaden und {0} Stapel Gift, das 5 s lang weiterwirkt.' },
  { id: 'b_moon_ward', name: 'Mondschild', element: 'arcane', rarity: 'rare', fx: [['b_moon_ward', [8, 12, 16]]],
    text: 'Sind Gegner im Umkreis von 12 m, erhältst du alle 12 s einen Schild in Höhe von {0} % deines maximalen Lebens. Er hält 6 s.' },
  { id: 'b_storm_tally', name: 'Zorn der Sechs', element: 'lightning', rarity: 'rare', fx: [['b_storm_tally', [50, 65, 80]]],
    text: 'Jeder sechste Treffer löst einen Kettenblitz aus, der am Ziel und an bis zu 2 weiteren Gegnern {0} % Schaden verursacht. Gleichzeitige Treffer zählen als einer. Höchstens alle 1,5 s.' },
  { id: 'b_bursting_husks', name: 'Berstende Hüllen', element: 'shadow', rarity: 'rare', fx: [['b_bursting_husks', [80, 115, 150]]],
    text: 'Tötest du einen Gegner, explodiert er und verursacht {0} % Schaden im Umkreis von 3 m.' },
  { id: 'b_perfect_moment', name: 'Zwischen zwei Herzschlägen', element: 'arcane', rarity: 'rare', fx: [['b_perfect_moment', [1.1, 1.4]]],
    text: 'Weichst du im letzten Moment aus oder parierst du, verkürzen sich deine laufenden Abklingzeiten um {0} s. Höchstens alle 4 s.' },
  { id: 'b_woven_stars', name: 'Verwobene Sterne', element: 'arcane', rarity: 'rare', fx: [['syn_all', [30, 45, 60]]],
    text: 'Synergien (Kombinationen zweier Fähigkeiten) wirken {0} % stärker, wenn du an ihnen beteiligt bist.' },
  { id: 'b_accord', name: 'Einklang', element: 'spirit', rarity: 'rare', fx: [['b_accord', [5, 8]]],
    text: 'Bist du an einer Synergie (Kombination zweier Fähigkeiten) beteiligt, heilt sie dich und einen Gefährten um {0} % des Lebens. Höchstens einmal je Sekunde.' },
  { id: 'b_black_sun', name: 'Schwarze Sonne', element: 'shadow', rarity: 'rare', fx: [['st_ult', [15, 20]], ['b_black_sun', [4, 5]]],
    text: 'Deine ultimative Fähigkeit lädt sich {0} % schneller auf. Setzt du sie ein, verursachst du danach {1} s lang 30 % mehr Schaden.' },
  // ---------------------------------------------------------- Episch
  { id: 'b_last_ember', name: 'Die letzte Glut', element: 'fire', rarity: 'epic', fx: [['b_last_ember', [35]]],
    text: 'Einmal pro Lauf überlebst du tödlichen Schaden mit {0} % Leben. Du bist dann 1,5 s lang unverwundbar und verursachst 200 % Feuerschaden im Umkreis von 5 m.' },
  { id: 'b_blood_price', name: 'Blutpreis', element: 'physical', rarity: 'epic', fx: [['st_power', [22]], ['st_hp', [-18]]],
    text: 'Du verursachst {0} % mehr Schaden, aber dein maximales Leben sinkt um {1} %.' },
  { id: 'b_hollow_pact', name: 'Hohler Pakt', element: 'arcane', rarity: 'epic', fx: [['st_cdr', [22]], ['dmg_taken', [-8]]],
    text: '+{0} % Abklingzeitverkürzung (insgesamt höchstens 50 %), aber du erleidest {1} % mehr Schaden.' },

  // ---------------------------------------------------------- Wächter
  { id: 'b_oathbreaker', name: 'Eidbrecher', element: 'physical', rarity: 'common', classId: 'guardian', fx: [['poise_damage', [30, 50, 70]], ['dmg_stagger', [20, 32, 44]]],
    text: 'Du verursachst {0} % mehr Haltungsschaden, Gegner taumeln also früher. Taumelnde Gegner erleiden {1} % mehr Schaden von dir.' },
  { id: 'b_iron_answer', name: 'Eiserne Antwort', element: 'physical', rarity: 'rare', classId: 'guardian', fx: [['b_iron_answer', [160, 240]]],
    text: 'Jede Parade löst eine Schockwelle mit {0} % Schaden im Umkreis von 3,5 m aus.' },
  { id: 'b_unbowed', name: 'Ungebeugt', element: 'arcane', rarity: 'epic', classId: 'guardian', fx: [['b_unbowed', [5, 8]], ['cd_unyielding', [10, 18]], ['cd_challenge', [10, 18]]],
    text: '[unyielding] und [challenge] haben {1} % kürzere Abklingzeit und geben dir zusätzlich 6 s lang einen Schild in Höhe von {0} % deines maximalen Lebens.' },
  // ---------------------------------------------------------- Schattenläufer
  { id: 'b_night_venom', name: 'Nachtgift', element: 'poison', rarity: 'common', classId: 'shade', fx: [['b_night_venom', [35, 60, 85]]],
    text: 'Treffer in den Rücken vergiften mit {0} % Chance für 4 s.' },
  { id: 'b_mist_dancer', name: 'Nebeltänzer', element: 'shadow', rarity: 'rare', classId: 'shade', fx: [['b_mist_dancer', [1.5, 2.5]]],
    text: 'Weichst du im letzten Moment aus, bist du {0} s lang unsichtbar und [miststep] ist sofort wieder bereit.' },
  { id: 'b_twin_shades', name: 'Geborgte Schatten', element: 'shadow', rarity: 'epic', classId: 'shade', fx: [['b_twin_shades', [70, 100]]],
    text: 'Tötest du einen Gegner, kämpft 6 s lang ein Schattenbild mit {0} % Stärke für dich. Höchstens zwei zugleich.' },
  // ---------------------------------------------------------- Arkanist
  { id: 'b_deep_winter', name: 'Langer Frost', element: 'ice', rarity: 'common', classId: 'arcanist', fx: [['b_deep_winter', [20, 30, 40]], ['dur_freeze', [20, 35, 50]]],
    text: 'Eingefrorene Gegner erleiden {0} % mehr Schaden von dir, auch noch 3 s nach dem Auftauen. Sie bleiben {1} % länger eingefroren. Bosse und Zwischengegner frieren nicht ein, bei ihnen zählt Unterkühlung.' },
  { id: 'b_prism_tear', name: 'Prismenriss', element: 'arcane', rarity: 'rare', classId: 'arcanist', fx: [['b_prism_tear', [50, 65]]],
    text: 'Triffst du mit einem anderen Element als zuvor, öffnet sich am Ziel ein Riss mit {0} % Schaden im Umkreis von 2,2 m. Höchstens alle 0,7 s.' },
  { id: 'b_third_verse', name: 'Der dritte Vers', element: 'arcane', rarity: 'epic', classId: 'arcanist', fx: [['b_third_verse', [110, 135]]],
    text: 'Jede dritte Fähigkeit schickt drei zielsuchende Sterne auf Gegner im Umkreis von 10 m. Jeder verursacht {0} % Schaden.' },
  // ---------------------------------------------------------- Seelenrufer
  { id: 'b_spirit_feast', name: 'Geistermahl', element: 'spirit', rarity: 'common', classId: 'soulcaller', fx: [['summon_power', [20, 32, 44]], ['summon_hp', [25, 40, 55]], ['cd_spirit_guardian', [15, 22, 30]]],
    text: 'Beschworene Geister sind {0} % stärker und haben {1} % mehr Leben. [spirit_guardian] hat {2} % kürzere Abklingzeit.' },
  { id: 'b_open_gate', name: 'Offene Pforte', element: 'spirit', rarity: 'epic', classId: 'soulcaller', fx: [['b_open_gate', [60, 90]]],
    text: 'Tötest du einen Gegner, kämpft er mit {0} % Chance 12 s lang als Verlorene Seele für dich. Höchstens fünf zugleich.' },
  { id: 'b_soul_tide', name: 'Überfließende Seele', element: 'spirit', rarity: 'rare', classId: 'soulcaller', fx: [['b_soul_tide', [40, 65]]],
    text: 'Heilst du dich oder einen Gefährten, entsteht für 6 s ein Schild in Höhe von {0} % der Heilung.' },
] satisfies Row[]).map(boon));
