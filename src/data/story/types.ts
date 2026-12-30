import type { RegionId } from '../../contracts/ids';
import type { Tone } from '../../contracts/sim';
/** Datenform für Gespräche, Visionen und das Ende. Die Ausführung liegt in `sim/world/talk.ts`. */

/** Antwort: Beschriftung, nächster Schritt (fehlt = Ende, 'close' = folgenlos gehen), gemerktes Flag */
export type TalkOption = [label: string, to?: string, mark?: string];
export interface TalkStep {
  /** Sprecher, falls abweichend von der Figur; '' = Erzählstimme */ who?: string; /** Kennung für den Laut eines abweichenden Sprechers */ sound?: string;
  text: string; /** Stimmung für den Laut; fehlt = neutral */ tone?: Tone;
  /** Ersatztexte, sobald ein Flag gesetzt ist (erstes passendes gilt) */ alt?: [flag: string, text: string, tone?: Tone][];
  options: TalkOption[];
  /** Fassung für drei und vier Spieler, wo der Text ihre Zahl nennt; `labels` ersetzt Beschriftungen der Reihe nach */ group?: { text: string; labels?: string[]; tone?: Tone };
}
export interface TalkGate {
  /** Flags, die alle gesetzt sein müssen */ needs?: string[];
  /** entfällt, sobald eines dieser Flags gesetzt ist */ until?: string | string[];
  /** Flag, das schon vor dem Betreten dieser Welt gesetzt war (erst beim nächsten Besuch) */ later?: string;
}
export interface TalkDef extends TalkGate {
  /** zugleich das Flag, das nach dem Lesen gesetzt wird */ id: string;
  title?: string;
  start: string; steps: Record<string, TalkStep>;
}
export interface TalkLine extends TalkGate { text: string; tone?: Tone }
export interface NpcDef {
  id: string; name: string; role: string;
  talks: TalkDef[]; /** kurze Alltagszeilen, wenn nichts Neues ansteht */ idle: TalkLine[];
  /** Beschriftung zum Verlassen der Alltagszeile */ bye: string;
  /** nur Inhaltspaket: Bewohner, dessen Gestalt und Stimme er hat, und sein Laden */ figure?: string; voice?: string; shop?: string;
}

export const BOSS_FLAG = {
  stag: 'boss_hollow_stag', guardian: 'boss_fallen_guardian', oracle: 'boss_drowned_oracle', tyrant: 'boss_ash_tyrant', heart: 'boss_eclipse_heart',
  /** Nebengebiet Frostkrone */ nurse: 'boss_frost_nurse', /** Wüste am Leuchtturm */ keeper: 'boss_light_keeper', /** Nebelmeer */ captain: 'boss_fleet_captain', /** Land im Morgen */ steward: 'boss_house_steward', /** Unterstadt */ osric: 'boss_councilman',
} as const;

/** Brannoc hat den Klöppel gegossen: Die Glocke hängt im Hof (sim/world/hub) */ export const BELL_FLAG = 'talk_brannoc_links_12';
/** Der Boss davor ist besiegt, für dieses Gebiet fehlt aber noch Level. Wird nie gespeichert, `buildSetup` leitet das Flag aus dem Spielstand ab. */
export const waitFlag = (r: RegionId) => `wait_${r}`;
/** Hinweise der Zuflucht: Der erste Ausbau ist bezahlbar, im Archiv gibt es Neues zu lernen. Beides leitet `meta/hints.ts` ab; gespeichert wird nur, dass man es gesehen hat. */
export const buildFlag = (b: string) => `can_build_${b}`, toldFlag = (b: string) => `told_build_${b}`, LEARN = 'learn_', learnFlag = (key: string) => LEARN + key, sawFlag = (key: string) => `saw_${key}`;

/** Der erste Schritt ist der Einstieg. */
export function talk(id: string, gate: TalkGate & { title?: string }, steps: Record<string, TalkStep>): TalkDef {
  return { id, ...gate, start: Object.keys(steps)[0]!, steps };
}
/** Ein Schritt gilt als Kern, sobald das Gespräch dort enden darf: Wer ihn gesehen hat, hat das Gespräch gelesen. */
export const isCore = (s: TalkStep) => s.options.some((o) => o[1] === undefined);
export const gateOpen = (g: TalkGate, flags: Set<string>, before: Set<string>) =>
  (g.needs ?? []).every((f) => flags.has(f)) && ![g.until ?? []].flat().some((f) => flags.has(f)) && !(g.later && !before.has(g.later));
