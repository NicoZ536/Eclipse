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
  { id: 'b_ember_touch', name: 'Glutfinger', element: 'fire', rarity: 'common', fx: [['b_ember_touch', [20, 32, 44]]],
    text: 'Leichte Treffer entzünden mit {0} % Chance für 4 s.' },
  { id: 'b_stone_calm', name: 'Steinerne Ruhe', element: 'physical', rarity: 'common', fx: [['b_stone_calm', [12, 18, 24]]],
    text: 'Läufst und rollst du 1 s lang nicht, erleidest du {0} % weniger Schaden, bis du weichst.' },
  { id: 'b_gathered_force', name: 'Gesammelte Wucht', element: 'physical', rarity: 'common', fx: [['b_gathered_force', [30, 45, 60]]],
    text: 'Nach einer Fähigkeit richtet dein nächster schwerer Angriff innerhalb von 6 s {0} % mehr Schaden an.' },
  { id: 'b_long_breath', name: 'Langer Atem', element: 'spirit', rarity: 'common', fx: [['dodge_cost', [15, 25, 35]], ['st_move', [4, 6, 8]]],
    text: 'Ausweichen kostet {0} % weniger Ausdauer, du läufst {1} % schneller.' },
  { id: 'b_honed_dark', name: 'Geschliffenes Dunkel', element: 'shadow', rarity: 'common', fx: [['st_crit', [4, 7, 10]], ['st_critdmg', [10, 18, 26]]],
    text: '+{0} % kritische Trefferchance und +{1} % kritischer Schaden.' },
  { id: 'b_crimson_ebb', name: 'Rote Neige', element: 'shadow', rarity: 'common', fx: [['b_crimson_ebb', [8, 12, 16]]],
    text: 'Unter 40 % Leben heilen dich Treffer um {0} % ihres Schadens.' },
  { id: 'b_frost_trail', name: 'Raureifspur', element: 'ice', rarity: 'common', fx: [['b_frost_trail', [25, 40, 55]]],
    text: 'Ausweichen hinterlässt 3 s lang eine Frostwolke, die jede Sekunde {0} % Schaden verursacht und unterkühlt.' },
  { id: 'b_close_ranks', name: 'Schulter an Schulter', element: 'spirit', rarity: 'common', fx: [['b_close_ranks', [7, 11, 15]], ['b_close_ranks_guard', [5, 8, 11]]],
    text: 'Bis 8 m neben deinem Partner verursachst du {0} % mehr und erleidest {1} % weniger Schaden.' },
  { id: 'b_dusk_harvest', name: 'Abendernte', element: 'shadow', rarity: 'common', fx: [['dmg_low', [15, 25, 35]], ['b_dusk_harvest', [4, 6, 8]]],
    text: 'Gegner unter 35 % Leben erleiden {0} % mehr Schaden. Jeder Kill gibt {1} Energie.' },
  // ---------------------------------------------------------- Selten
  { id: 'b_venom_wake', name: 'Giftiger Abschied', element: 'poison', rarity: 'rare', fx: [['b_venom_wake', [2, 3]]],
    text: 'Ausweichen hinterlässt 4 s lang eine Giftwolke, die jede Sekunde 10 % Schaden und {0} Stapel Gift verursacht.' },
  { id: 'b_moon_ward', name: 'Mondschild', element: 'arcane', rarity: 'rare', fx: [['b_moon_ward', [10, 14, 18]]],
    text: 'Solange Gegner bis 12 m nahe sind, schützt dich alle 12 s für 6 s ein Schild über {0} % deines Lebens.' },
  { id: 'b_storm_tally', name: 'Zorn der Sechs', element: 'lightning', rarity: 'rare', fx: [['b_storm_tally', [60, 85, 110]]],
    text: 'Jeder sechste Treffer ruft einen Kettenblitz: {0} % Schaden am Ziel und an bis zu 3 weiteren Gegnern.' },
  { id: 'b_bursting_husks', name: 'Berstende Hüllen', element: 'shadow', rarity: 'rare', fx: [['b_bursting_husks', [80, 115, 150]]],
    text: 'Getötete Gegner zerbersten und richten im Umkreis von 3 m {0} % Schaden an.' },
  { id: 'b_perfect_moment', name: 'Zwischen zwei Herzschlägen', element: 'arcane', rarity: 'rare', fx: [['b_perfect_moment', [1.5, 2.5]]],
    text: 'Perfektes Ausweichen und Parieren verkürzen alle Abklingzeiten um {0} s.' },
  { id: 'b_woven_stars', name: 'Verwobene Sterne', element: 'arcane', rarity: 'rare', fx: [['syn_all', [30, 50, 70]]],
    text: 'Synergien, an denen du beteiligt bist, wirken {0} % stärker.' },
  { id: 'b_accord', name: 'Einklang', element: 'spirit', rarity: 'rare', fx: [['b_accord', [4, 6]]],
    text: 'Deine Synergien heilen dich und deinen Partner um {0} % des Lebens (höchstens einmal je Sekunde).' },
  { id: 'b_black_sun', name: 'Schwarze Sonne', element: 'shadow', rarity: 'rare', fx: [['st_ult', [20, 35]], ['b_black_sun', [5, 8]]],
    text: 'Deine Ultimate lädt {0} % schneller und ermächtigt dich {1} s lang (30 % mehr Schaden).' },
  // ---------------------------------------------------------- Episch
  { id: 'b_last_ember', name: 'Die letzte Glut', element: 'fire', rarity: 'epic', fx: [['b_last_ember', [35]]],
    text: 'Einmal je Lauf: Tödlicher Schaden lässt dich mit {0} % Leben zurück, macht dich 1,5 s unverwundbar und entfesselt 200 % Feuerschaden im Umkreis von 5 m.' },
  { id: 'b_blood_price', name: 'Blutpreis', element: 'physical', rarity: 'epic', fx: [['st_power', [30]], ['st_hp', [-20]]],
    text: 'Du verursachst {0} % mehr Schaden, verlierst aber {1} % deines maximalen Lebens.' },
  { id: 'b_hollow_pact', name: 'Hohler Pakt', element: 'arcane', rarity: 'epic', fx: [['st_cdr', [25]], ['dmg_taken', [-15]]],
    text: '+{0} % Abklingzeitverkürzung, doch du erleidest {1} % mehr Schaden.' },

  // ---------------------------------------------------------- Wächter
  { id: 'b_oathbreaker', name: 'Eidbrecher', element: 'physical', rarity: 'common', classId: 'guardian', fx: [['poise_damage', [25, 40, 55]], ['dmg_stagger', [15, 25, 35]]],
    text: 'Du richtest {0} % mehr Haltungsschaden an; taumelnde Gegner erleiden {1} % mehr Schaden.' },
  { id: 'b_iron_answer', name: 'Eiserne Antwort', element: 'physical', rarity: 'rare', classId: 'guardian', fx: [['b_iron_answer', [130, 190]]],
    text: 'Jede Parade entlädt eine Schockwelle: {0} % Schaden im Umkreis von 3,5 m.' },
  { id: 'b_unbowed', name: 'Ungebeugt', element: 'arcane', rarity: 'epic', classId: 'guardian', fx: [['b_unbowed', [12, 18]], ['cd_unyielding', [20, 30]], ['cd_challenge', [20, 30]]],
    text: '[unyielding] und [challenge] haben {1} % kürzere Abklingzeit und geben dir 6 s lang einen Schild über {0} % deines Lebens.' },
  // ---------------------------------------------------------- Schattenläufer
  { id: 'b_night_venom', name: 'Nachtgift', element: 'poison', rarity: 'common', classId: 'shade', fx: [['b_night_venom', [35, 60, 85]]],
    text: 'Treffer in den Rücken vergiften mit {0} % Chance für 4 s.' },
  { id: 'b_mist_dancer', name: 'Nebeltänzer', element: 'shadow', rarity: 'rare', classId: 'shade', fx: [['b_mist_dancer', [1.5, 2.5]]],
    text: 'Perfektes Ausweichen macht dich {0} s lang unsichtbar und erneuert [miststep].' },
  { id: 'b_twin_shades', name: 'Geborgte Schatten', element: 'shadow', rarity: 'epic', classId: 'shade', fx: [['b_twin_shades', [70, 110]]],
    text: 'Aus jedem Kill erhebt sich für 6 s ein Schattenbild mit {0} % Stärke (höchstens zwei).' },
  // ---------------------------------------------------------- Arkanist
  { id: 'b_deep_winter', name: 'Tiefer Winter', element: 'ice', rarity: 'common', classId: 'arcanist', fx: [['b_deep_winter', [18, 28, 38]], ['dur_freeze', [20, 35, 50]]],
    text: 'Eingefrorene Gegner erleiden {0} % mehr Schaden von dir; Einfrieren hält {1} % länger.' },
  { id: 'b_prism_tear', name: 'Prismenriss', element: 'arcane', rarity: 'rare', classId: 'arcanist', fx: [['b_prism_tear', [45, 70]]],
    text: 'Jeder Elementwechsel reißt am Ziel einen Spalt auf: {0} % Schaden im Umkreis von 2,2 m (höchstens alle 0,5 s).' },
  { id: 'b_third_verse', name: 'Der dritte Vers', element: 'arcane', rarity: 'epic', classId: 'arcanist', fx: [['b_third_verse', [80, 120]]],
    text: 'Jede dritte Fähigkeit lässt drei suchende Sterne auf Gegner bis 10 m los, je {0} % Schaden.' },
  // ---------------------------------------------------------- Seelenrufer
  { id: 'b_spirit_feast', name: 'Geistermahl', element: 'spirit', rarity: 'common', classId: 'soulcaller', fx: [['summon_power', [15, 25, 35]], ['summon_hp', [20, 30, 40]], ['cd_spirit_guardian', [10, 15, 20]]],
    text: 'Beschworene Geister sind {0} % stärker und haben {1} % mehr Leben; [spirit_guardian] hat {2} % kürzere Abklingzeit.' },
  { id: 'b_open_gate', name: 'Offene Pforte', element: 'spirit', rarity: 'epic', classId: 'soulcaller', fx: [['b_open_gate', [35, 60]]],
    text: 'Kills rufen mit {0} % Chance für 10 s eine Verlorene Seele an deine Seite (höchstens drei).' },
  { id: 'b_soul_tide', name: 'Überfließende Seele', element: 'spirit', rarity: 'rare', classId: 'soulcaller', fx: [['b_soul_tide', [40, 65]]],
    text: 'Deine Heilung hinterlässt 6 s lang einen Schild über {0} % der geheilten Menge.' },
] satisfies Row[]).map(boon));
