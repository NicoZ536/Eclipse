/** Regionstexte und Bossworte. */
import { UNDERCITY_READY } from '../stages';
import type { BossId, RegionId } from '../../contracts/ids';
import type { World } from '../../sim/World';
import { hash2, hashString } from '../../core/rng';
import { storyOf } from '../../sim/world/api';
import { isGroup } from '../../sim/party';
import { BOSS_LINES, type BossLine } from './bossLines';
export interface RegionText {
  /** Ziel, solange Siegel bestehen */ seals: string; sealBroken: string; bossOpen: string; toBoss: string;
  /** erster Sieg: Meldung und nächster Schritt */ bossDown: string; leave: string;
  /** spätere Siege */ again: { bossDown: string; leave: string };
  /** Grundfinsternis 0..1 */ gloom: number;
}
const HOME = 'Bringt den Splitter durch das Portal zu Reesa';
export const REGION_TEXT: Partial<Record<RegionId, RegionText>> = {
  woods: { seals: 'Brecht die Dornensiegel', sealBroken: 'Ein Dornensiegel ist gebrochen. Eines versperrt noch den Weg.', bossOpen: 'Beide Siegel sind gebrochen. Der Weg zum Hohlen Hirsch ist frei!', toBoss: 'Geht zum Hohlen Hirsch', bossDown: 'Ihr habt den ersten Splitter der Sonne!', leave: HOME, again: { bossDown: 'Der Hohle Hirsch hat wieder Ruhe.', leave: 'Kehrt heim oder erkundet den Wald' }, gloom: 0.25 },
  valtheris: { seals: 'Brecht die Torsiegel', sealBroken: 'Ein Torsiegel ist gebrochen. Eines hält das Königstor noch zu.', bossOpen: 'Beide Siegel sind gebrochen. Das Königstor steht offen!', toBoss: 'Geht zum Gefallenen Wächter', bossDown: 'Ihr habt den zweiten Splitter der Sonne!', leave: HOME, again: { bossDown: 'Der Gefallene Wächter ist abgelöst.', leave: 'Kehrt heim oder erkundet die Ruinen' }, gloom: 0.35 },
  sanctum: { seals: 'Läutet die Glocken im Wasser', sealBroken: 'Eine Glocke läutet. Eine fehlt noch.', bossOpen: 'Beide Glocken läuten. Der Weg zum Orakel ist frei!', toBoss: 'Geht zum Ertrunkenen Orakel', bossDown: 'Ihr habt den dritten Splitter der Sonne!', leave: HOME, again: { bossDown: 'Das Ertrunkene Orakel ist wieder still.', leave: 'Kehrt heim oder erkundet das Heiligtum' }, gloom: 0.45 },
  ashlands: { seals: 'Löscht die Schmiedefeuer', sealBroken: 'Ein Schmiedefeuer ist aus. Eines brennt noch.', bossOpen: 'Beide Feuer sind aus. Der Weg zu Karhaz ist frei!', toBoss: 'Geht zu Karhaz am Krater', bossDown: 'Ihr habt alle vier Splitter der Sonne!', leave: HOME, again: { bossDown: 'Karhaz ist noch einmal besiegt.', leave: 'Kehrt heim oder erkundet die Aschelande' }, gloom: 0.5 },
  citadel: { seals: 'Zerschlagt die Anker der Kette', sealBroken: 'Ein Anker ist zerschlagen. Einer hält die Kette noch.', bossOpen: 'Beide Anker sind zerschlagen. Der Weg zum Herzen ist frei!', toBoss: 'Geht zum Herzen der Eclipse', bossDown: 'Die Kette ist gerissen. Die Sonne ist frei!', leave: 'Geht durch das Portal nach Hause', again: { bossDown: 'Die Kette ist wieder gerissen. Es wird Tag!', leave: 'Kehrt heim oder erkundet die Zitadelle' }, gloom: 0.8 },
  morningland: { seals: 'Öffnet die beiden Gartentore', sealBroken: 'Ein Gartentor ist offen. Eines ist noch zu.', bossOpen: 'Beide Gartentore sind offen. Der Weg zum Sommerhaus ist frei.', toBoss: 'Geht zu Albrecht in den Wintergarten', bossDown: 'Albrecht sitzt in der Sonne. Das ganze Tal ist hell!', leave: 'Geht durch das Portal nach Hause und erzählt Reesa vom Sonnenaufgang', again: { bossDown: 'Albrecht sitzt wieder in der Sonne.', leave: 'Kehrt heim oder seht euch im Tal um' }, gloom: 0.15 },
  undercity: { seals: 'Öffnet die Riegel der Kellertür', sealBroken: 'Ein Riegel ist offen. Einer hält die Kellertür noch zu.', bossOpen: 'Beide Riegel sind offen. Der Weg zur Kellertür ist frei!', toBoss: 'Geht zu Osric an die Kellertür', bossDown: 'Die Kellertür ist offen. Die Leute können hinaus!', leave: 'Bringt Osrics Namensliste durch das Portal nach Hause', again: { bossDown: 'Osric gibt die Tür wieder frei.', leave: 'Kehrt heim oder durchsucht die Keller' }, gloom: 0.55 },
  frostcrown: { seals: 'Zerschlagt die Eisschlösser', sealBroken: 'Ein Eisschloss ist zerschlagen. Eines hält das Tor zum Schlittenhof noch zu.', bossOpen: 'Beide Eisschlösser sind zerschlagen. Der Weg zu Edda ist frei!', toBoss: 'Geht zu Edda in den Schlittenhof', bossDown: 'Edda hat Frieden. Ihr habt Linns Laterne!', leave: 'Bringt Linns Laterne durch das Portal nach Hause', again: { bossDown: 'Edda ruht sich wieder aus.', leave: 'Kehrt heim oder durchsucht die Burg' }, gloom: 0.3 },
  lightsands: { seals: 'Zerschlagt die Kettenschlösser', sealBroken: 'Ein Kettenschloss ist zerschlagen. Eines hält das Tor zum Leuchtturm noch zu.', bossOpen: 'Beide Kettenschlösser sind zerschlagen. Der Weg zum Leuchtturm ist frei!', toBoss: 'Geht zu Nesrin an den Leuchtturm', bossDown: 'Nesrin glaubt euch. Ihr bekommt einen Funken Tageslicht!', leave: 'Bringt den Funken durch das Portal nach Hause', again: { bossDown: 'Nesrin ruht sich wieder aus.', leave: 'Kehrt heim oder durchsucht die Wüste' }, gloom: 0.6 },
  // Die Ziele des Aufstiegs nennt sim/world/climb selbst; das hier gilt im Auftrag am großen Nagel
  skychain: { seals: 'Steigt die Kette hinauf', sealBroken: 'Der Amboss ist still.', bossOpen: 'Der Weg nach oben ist frei!', toBoss: 'Geht zu Arnulf auf den großen Nagel', bossDown: 'Arnulf legt den Hammer weg. Die Sonne bleibt von allein oben!', leave: 'Kehrt durch das Portal heim', again: { bossDown: 'Der Amboss ist still.', leave: 'Kehrt durch das Portal heim' }, gloom: 0.2 },
  mistsea: { seals: 'Entzündet die Signalfeuer', sealBroken: 'Ein Signalfeuer brennt. Noch eines, dann hebt sich der Nebel.', bossOpen: 'Zwei Feuer brennen, und der Nebel hebt sich. Jetzt könnt ihr zu Runas Wacht fahren!', toBoss: 'Geht zu Kapitänin Runa auf ihr Schiff', bossDown: UNDERCITY_READY ? 'Runa hat ihr Wort gehalten und gibt euch den Schlüssel zur Unterstadt!' : 'Runa hat ihr Wort gehalten. Ihre Leute dürfen heim!', leave: UNDERCITY_READY ? 'Bringt den Schlüssel durch das Portal nach Hause' : 'Kehrt durch das Portal nach Hause zurück', again: { bossDown: 'Runa schaut wieder in den Morgen.', leave: 'Kehrt heim oder erkundet die Inseln' }, gloom: 0.3 },
};
export type BossMoment = 'intro' | 'phase2' | 'phase3' | 'death';
/** Bosswort zum Kampfmoment. Wählt über den Kartenstartwert, damit der Zufallsstrom der Simulation unberührt bleibt. */
export function bossLine(w: World, boss: BossId, when: BossMoment): BossLine | null {
  const lines = BOSS_LINES[boss]; if (!lines) return null;
  const players = w.players, seen = (w.mem.bossKnown ??= {}) as Partial<Record<BossId, boolean>>;
  // Gilt vom Auftritt bis zum letzten Satz: Der Sieg steht bei Zwischenbossen schon im Spielstand, bevor sie ihn sagen, und beim ersten Mal ginge sonst die Auflösung verloren.
  const known = (seen[boss] ??= players.length > 0 && players.every((p) => storyOf(w, p.id).has(`boss_${boss}`))); if (when === 'death') delete seen[boss];
  const kind = known ? 'again' : 'first', list = (isGroup(w) ? lines.group?.[kind]?.[when] : undefined) ?? lines[kind][when];
  return list[hash2(w.state.run.seed, hashString(`${boss}:${when}`)) % list.length] ?? null;
}
