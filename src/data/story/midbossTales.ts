/**
 * Vorgeschichte, Verzeichniseintrag und Rahmen je Zwischengegner. Name, Beiname, Gebiet und Anfälligkeiten stehen in `Enemies`, seine eigenen Worte in midbossLines.ts.
 * Sichtbar nach der ersten Begegnung: Beim Auftritt setzt die Simulation den Merker `metFlag(id)`, beim Fall `beatenFlag(id)` (beide in `story.flags`).
 */
import type { MidbossId } from '../../contracts/ids';
import { MIDBOSS_IDS } from '../../contracts/ids';
import type { Tone } from '../../contracts/sim';

/** Satz einer Figur aus dem Hof; `who` ist zugleich die Kennung für den Laut */
export interface TaleLine { who: string; tone: Tone; text: string }
export interface MidbossTale {
  /** Vorgeschichte: wer er war und warum er kämpft */ tale: string;
  /** So kämpft er und das hilft: höchstens drei kurze Hinweise, der wichtigste zuerst */ tips: string[];
  /** freigestelltes Bild, 480 × 600, Adresse ab der Wurzel der Seite */ image: string;
  /** Auftraggeber vor dem Kampf und nach dem Sieg */ before: TaleLine; after: TaleLine;
}
export const metFlag = (id: MidbossId) => `met_${id}`, beatenFlag = (id: MidbossId) => `beat_${id}`;
const image = (id: MidbossId) => `gegner/${id}.webp`;

export const MIDBOSS_TALES: Record<MidbossId, MidbossTale> = {
  raven_hunter: {
    tale: 'Er war der beste Fallensteller im Wald und hat die Holzfäller mit Fleisch versorgt. Als der Hirsch krank wurde und die Wege zuwuchsen, liefen ihm die Tiere davon, und er ist verhungert. Nun jagt er als Toter weiter, nur dass in seinen Fallen keine Hasen mehr sitzen, sondern Menschen.',
    tips: ['Lock ihn bei der Sauhatz gegen einen Baum, dann ist er kurz betäubt.', 'Rolle über Fangeisen hinweg oder geh um sie herum. Wer hineintritt, hängt fest.', 'Seine Raben fliegen in geraden Bahnen. Dazwischen ist Platz.'], image: image('raven_hunter'),
    before: { who: 'talla', tone: 'angry', text: 'Der Rabenjäger hat unsere Holzfäller als Köder benutzt! Jetzt sind sie frei, aber er stellt schon neue Fallen auf. Besiegt ihn, und schaut dabei auf den Boden!' },
    after: { who: 'talla', tone: 'happy', text: 'Der Rabenjäger stellt keine Fallen mehr, und die Holzfäller können wieder in den Wald. Das habt ihr großartig gemacht!' },
  },
  wall_captain: {
    tale: 'Während der Belagerung von Valtheris führte sie die Schützen auf der Stadtmauer. Ihr Hauptmann befahl ihr, niemanden durchzulassen, damit die Familien fliehen können. Vierhundert Menschen kamen davon, aber sie fiel mit ihren Schützen, bevor ihr jemand sagen konnte, dass es geklappt hat.',
    tips: ['Bei einer Salve sind die Streifen zwischen den roten Bahnen sicher. Danach wechselt sie die Seite.', 'Verfolgen dich die Schützen, bleib in Bewegung, bis sie aufhören.', 'Den Mauerbrecher kannst du nicht blocken. Weich ihm aus.'], image: image('wall_captain'),
    before: { who: 'ysolde', tone: 'think', text: 'Auf der Mauer von Valtheris befiehlt noch immer die tote Hauptfrau der Schützen. Sie weiß nicht, dass die Belagerung vorbei ist. Löst sie bitte ab!' },
    after: { who: 'ysolde', tone: 'sad', text: 'Ich schreibe in mein Buch, dass alle vierhundert Menschen dank ihr entkommen sind. Schade, dass sie es nie erfahren hat.' },
  },
  high_priest: {
    tale: 'Er leitete das Heiligtum und hielt das Orakel für eine Schwindlerin. Als sie warnte, dass Karhaz’ Soldaten in der Nacht den Damm öffnen, gingen alle anderen fort. Er blieb mit der Tempelwache sitzen, lachte und ertrank. Seitdem lässt er aus Scham niemanden mehr zum Orakel.',
    tips: ['Lock ihn von seinen Taufbecken weg. Sie brechen weiter auf, als sie breit sind.', 'Zwischen den Flutringen ist Platz. Nach der Wendung kommen sie auch zurück.', 'Wasser leitet: Blitze tun ihm besonders weh.'], image: image('high_priest'),
    before: { who: 'maera', tone: 'think', text: 'Im Heiligtum steht der alte Oberpriester mit seiner Tempelwache im Weg. Er schämt sich, weil er das Orakel ausgelacht hat. Helft ihm, damit seine Seele zu mir findet.' },
    after: { who: 'maera', tone: 'happy', text: 'Seine Seele ist gerade angekommen. Er hat sich dreimal entschuldigt und schläft jetzt endlich.' },
  },
  chain_smith: {
    tale: 'Er war Geselle in der Schmiede, aus der die Kette der Sonne stammt. Als sein Meister fortging, blieb er bei Karhaz und flickte jedes Glied, das in der Hitze sprang. Längst ist er verbrannt, aber er hämmert weiter. Würde er aufhören, müsste er zugeben, dass seine Arbeit ein Unglück war.',
    tips: ['Weich dem glühenden Haken zur Seite aus. Wen er trifft, den zieht er unter den Hammer.', 'Kniet er sich hin und flickt seine Kette, schlag kräftig zu. Sonst heilt er sich.', 'Bleib nicht auf den glühenden Ketten stehen, sie brennen mehrere Sekunden.'], image: image('chain_smith'),
    before: { who: 'brannoc', tone: 'sad', text: 'In den Aschelanden flickt einer noch immer die Kette der Sonne. Er war Geselle bei meinem Urgroßvater. Haltet ihn auf, sonst reißt sie nie.' },
    after: { who: 'brannoc', tone: 'think', text: 'Dann flickt die Kette jetzt keiner mehr. Er war ein guter Schmied. Er hätte nur einmal Nein sagen müssen.' },
  },
  chain_master: {
    tale: 'Karhaz machte ihn zum Aufseher über alle Ketten der Sonne. Von der Zitadelle aus sah er, wie sie die Aschelande verbrannte, und glaubt seitdem, dass eine freie Sonne überall so brennt. Dabei brannte sie nur dort, weil Karhaz sie so nah herangezogen hatte.',
    tips: ['Beim Kettenwirbel bist du dicht bei ihm sicher, außen nicht.', 'Im Käfig bleib in der Mitte und in Bewegung, denn dort fallen Kettenglieder.', 'Kreist die große Kette, roll durch sie hindurch. Wo sie gerade war, bist du sicher.'], image: image('chain_master'),
    before: { who: 'veyra', tone: 'think', text: 'In der Zitadelle bewacht der Kettenmeister die Ketten der Sonne. Er hat Angst, dass sie uns verbrennt. Aber ich habe sie als Kind gesehen: Sie war einfach nur warm.' },
    after: { who: 'veyra', tone: 'happy', text: 'Der Kettenmeister hält die Ketten nicht mehr fest. Jetzt ist es nicht mehr weit bis zum Sonnenaufgang!' },
  },
};
/** Verzeichnis: alle fünf in der Reihenfolge der Gebiete; wen man noch nicht getroffen hat, trägt `met: false` und soll nur als leerer Platz erscheinen */
export const midbossCodex = (flags: Record<string, unknown>): (MidbossTale & { id: MidbossId; met: boolean; beaten: boolean })[] => MIDBOSS_IDS.map((id) => ({ id, ...MIDBOSS_TALES[id], met: !!flags[metFlag(id)], beaten: !!flags[beatenFlag(id)] }));
