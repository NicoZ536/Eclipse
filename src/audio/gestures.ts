import type { StirNote } from '../contracts/app';
import { BOSS_IDS, MINI_BOSS_IDS } from '../contracts/ids';
import { PRIO, type Cue, type Point } from './desk';

/**
 * Gesten der Figuren (render/figures/anim/stir.ts, people.ts): Was dabei etwas berührt, ist an der Figur zu hören, auf dem Augenblick der Berührung und so leise wie ein Schritt.
 * Die Figur meldet Beginn, Art und Nummer der Geste; `tests/audio.coverage.test.ts` prüft, dass die Nummern noch zu den Listen dort passen.
 */
type Beat = [name: string, at: number, db?: number, rate?: number];
type Book = Partial<Record<'calm' | 'alert' | 'talk', Record<number, Beat[]>>>;
/** Gesten des Kampfstils */
export const OF_STYLE: Record<string, Book> = {
  shield: { calm: { 1: [['ge_flip', 0.3, -2, 0.85]], 2: [['ge_tap', 0.6], ['ge_tap', 1.04, -1, 1.04]] }, alert: { 2: [['ge_tap', 0.38, 1]] } },
  sword: { calm: { 1: [['ge_flip', 0.3, -2, 0.9]] } }, great: { calm: { 0: [['ge_tap', 0.95, -2, 0.7]] } }, maul: { calm: { 0: [['ge_tap', 0.95, 0, 0.62]] }, alert: { 2: [['ge_tap', 0.58, 0, 0.62]] } },
  dual: { calm: { 0: [['ge_flip', 0.32], ['ge_flip', 0.86, -2, 1.06]], 1: [['ge_scrape', 0.5, -2, 1.35], ['ge_scrape', 1.1, -3, 1.45]] }, alert: { 1: [['ge_flip', 0.16, -2]] } },
  staff: { calm: { 0: [['ge_glyph', 0.6, -4, 0.9]], 1: [['ge_tap', 0.54, 0, 0.8], ['ge_tap', 0.94, -1, 0.76]] }, alert: { 1: [['ge_tap', 0.48, 0, 0.8]] } }, focus: { calm: { 0: [['ge_glyph', 0.6, -4]], 1: [['ge_glyph', 0.6, -4, 1.08]] } },
  totem: { calm: { 0: [['ge_glyph', 0.6, -4, 0.84]], 1: [['gear_soulcaller', 0.62, 7, 1.2], ['gear_soulcaller', 0.88, 6, 1.1], ['gear_soulcaller', 1.12, 5, 1.25]] } }, bow: { calm: { 0: [['bow', 1.15, -11, 1.2]] } },
  /* geduckt, das Maul offen */ claw: { alert: { 0: [['being', 0.3, -7, 0.9]], 1: [['being', 0.3, -7, 0.84]] } }, quad: { alert: { 0: [['being', 0.25, -6, 0.86]], 2: [['paw_step', 0.44, 0, 0.8], ['paw_step', 0.82, 1, 0.76]] } },
};
/** Eigenheiten einzelner Figuren, in der Reihenfolge ihrer eigenen Liste */
export const OF_WHO: Record<string, Book> = {
  guardian: { calm: { 0: [['ge_tap', 0.92, 1, 0.66], ['gear_guardian', 0.5, 4]], 1: [['gear_guardian', 0.75, 5, 0.9]] } }, shade: { calm: { 1: [['ge_flip', 0.5]] } }, arcanist: { calm: { 0: [['ge_glyph', 0.7]] } },
  // Begleiter (people.ts). Aldric: stützt sich auf Schild und Klinge; die Knochen knacken; zwei Schläge auf den Schild
  c_guardian: { calm: { 0: [['gear_guardian', 0.5, 4], ['ge_tap', 0.95, 1, 0.66]], 1: [['mt_bone', 0.8, -12, 1.1], ['gear_guardian', 0.9, 3], ['mt_bone', 1.25, -11, 1.22]] }, alert: { 0: [['ge_tap', 0.4, 3, 0.9], ['ge_tap', 0.78, 4, 0.86]] } },
  // Ilvara: liest im Kristall ihres Stabs; Schnee über der Hand, dann fortgeblasen; die Hand vor dem Zauber
  c_arcanist: { calm: { 0: [['ge_glyph', 1, -2, 0.9]], 1: [['ge_glyph', 0.9, 0, 1.2], ['gear_arcanist', 1.75, 5, 0.9]] }, alert: { 0: [['ge_glyph', 0.4, -1, 1.05]] } },
  // Renn: kniet und liest die Fährte; späht (Stoff); zupft zweimal die Sehne; federt (Stoff); greift nach dem Pfeil
  c_hunter: { calm: { 0: [['foot_dirt', 0.95, 2, 0.8]], 2: [['bow', 0.92, -13, 1.5], ['bow', 1.82, -13, 1.66]] }, alert: { 1: [['gear_shade', 0.2, 3], ['ge_tap', 0.55, -5, 1.6]] } },
  // Seraphe: betet (Stoff); fängt eine Seele und drückt sie ans Herz
  c_healer: { calm: { 1: [['ge_glyph', 0.7, 0, 0.8], ['gear_soulcaller', 2.5, 4]] } },
  /* die Knochen zucken */ lost: { alert: { 0: [['mt_bone', 0.12, -9, 1.1], ['mt_bone', 0.32, -11, 1.25]] } }, /* hustet Wasser */ drowned: { alert: { 0: [['being', 0.46, -4, 1.06], ['being', 0.92, -6, 0.96]] } },
  /* die Spitze zieht über den Stein */ cursed_knight: { alert: { 0: [['ge_scrape', 0.35, 2]] } }, colossus: { alert: { 0: [['mt_rock', 0.72, -5, 0.8]] } },
  ash_tyrant: { alert: { 0: [['at_step', 0.44, 5, 0.86]], 2: [['mt_ember', 0.66, 3, 0.7]] } }, fallen_guardian: { alert: { 0: [['ge_scrape', 0.3, 5, 0.75]], 1: [['mt_plate', 0.38, 1, 0.7]] } },
  // Brannoc: drei Schläge auf das Stück in der Panzerfaust; Hammer auf die Schulter; klopft ein Werkstück; Schweiß und Kreuz nur Stoff
  npc_brannoc: { calm: { 0: [['ge_tap', 0.89, 3, 0.8], ['ge_tap', 1.46, 2, 0.84], ['ge_tap', 2.03, 3, 0.78]], 1: [['ge_tap', 0.8, -3, 0.66], ['gear_guardian', 0.85, 4]], 2: [['ge_tap', 0.73, 2, 0.8], ['ge_tap', 1.23, 1, 0.84]] } },
  // Ysolde: blättert und folgt der Zeile; sucht das Wort und schreibt es; schreibt lange; die Brille ist nur Stoff
  npc_ysolde: { calm: { 0: [['lore_read', 0.4, -10, 1.1], ['gear_arcanist', 1.6, 5, 1.35]], 1: [['gear_arcanist', 2.6, 6, 1.3], ['gear_arcanist', 2.8, 5, 1.4], ['gear_arcanist', 3, 6, 1.32], ['gear_arcanist', 3.2, 4, 1.45]], 2: [['gear_arcanist', 0.4, 6, 1.3], ['gear_arcanist', 0.72, 5, 1.4], ['gear_arcanist', 1.2, 6, 1.3], ['gear_arcanist', 1.45, 4, 1.45]] } },
  // Maera: hebt die Glut zum Himmel; schirmt die Flamme; zeichnet ein Segenszeichen
  npc_maera: { calm: { 0: [['gear_soulcaller', 0.4, 3], ['mt_ember', 0.9, -12, 0.8]], 1: [['mt_ember', 1, -14, 0.9]], 3: [['ge_glyph', 0.7, -1, 0.92]] } },
  // Corvin: Hut und Pose nur Stoff; öffnet das Futter und hält ein Stück hoch
  npc_corvin: { calm: { 1: [['gear_soulcaller', 0.4, 4], ['ge_flip', 2.1, -4, 1.2]] } },
  // Talla: der Grundhieb, langsam; Faust in die Hüfte; schlägt sich zweimal an den Harnisch; Faust in die Hand
  npc_talla: { calm: { 0: [['gear_guardian', 0.5, 3], ['swing_big', 1.62, -15, 0.86]], 1: [['gear_guardian', 0.7, 4]] }, talk: { 0: [['ge_tap', 0.55, 1, 0.72], ['ge_tap', 0.92, 1, 0.76]], 1: [['ge_tap', 0.53, 0, 0.72]] } },
  // Händler: hievt die Kiepe höher; kramt darin; die verlorene Seele hebt ihre Laterne
  npc_merchant: { calm: { 0: [['ge_strap', 0.62, 2, 0.8]], 1: [['ge_strap', 0.45, 0, 0.92], ['ge_tap', 0.8, -5, 1.4], ['ge_tap', 1.05, -6, 1.25]] } }, npc_lost_soul: { calm: { 0: [['ge_scrape', 0.5, -4, 1.6]] } },
};
/** Handlungen: Der Trank klingt schon beim Trinken */ const ACTS: Record<string, Beat[]> = { wear: [['ge_strap', 0.25]], help: [['ge_strap', 0.15, 0, 0.86]], cheer: [['ge_strap', 0.45, -2, 1.1]], drink: [] };
/** Tragen Speer oder Axt im Stil der Zauberer: keine Glyphen */ const PLAIN = /^(raven_hunter|npc_(woodcutter|kid)(_[a-z]+)?\d?(_sit)?)$/;
/** Stoff und Riemen, wo sonst nichts klingt */ const CLOTH: Record<string, string> = { guardian: 'gear_guardian', c_guardian: 'gear_guardian', shade: 'gear_shade', c_hunter: 'gear_shade', arcanist: 'gear_arcanist', c_arcanist: 'gear_arcanist', soulcaller: 'gear_soulcaller', c_healer: 'gear_soulcaller' };
/** Weiter weg ist es nicht zu hören, m */ const HEARD = 12, BOSS = 30; const LIMIT = [{ key: 'gesture', every: 0.35 }], FLAT: never[] = [];

export const beatsOf = (n: Pick<StirNote, 'who' | 'style' | 'kind' | 'nr' | 'own' | 'act'>): Beat[] => {
  if (n.kind === 'act') return ACTS[n.act ?? ''] ?? []; const b = (n.own ? OF_WHO[n.who] : OF_STYLE[n.style])?.[n.kind]?.[n.nr]; if (b && !(PLAIN.test(n.who) && b[0]![0] === 'ge_glyph')) return b;
  const cloth = CLOTH[n.who] ?? (n.who.startsWith('npc_') ? 'gear_soulcaller' : ''); return cloth ? [[cloth, 0.4, 3]] : [];
};
/** Klangaufträge einer Geste; `being`: Stimme des Wesens nach seiner Art */
export function gestureCues(n: StirNote, ear: Point, being: string | null): Cue[] {
  const d = Math.hypot(n.x - ear.x, n.z - ear.z), boss = n.who in BOSSES; if (d > (boss ? BOSS : HEARD)) return [];
  return beatsOf(n).flatMap(([name, at, db, rate], i): Cue[] => { const real = name === 'being' ? being : name; return real ? [{ name: real, bus: boss ? 'boss' : being ? 'foe' : 'world', prio: PRIO.back, at: { x: n.x, z: n.z }, when: at, db, rate, limits: i ? FLAT : LIMIT }] : []; });
}
const BOSSES: Record<string, true> = Object.fromEntries([...BOSS_IDS, ...MINI_BOSS_IDS].map((id) => [id, true]));
