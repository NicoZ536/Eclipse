/** Worte der Zwischengegner: wer sie sind und warum sie kämpfen, was sich bei der Wendung ändert, wie es für sie endet. */
import type { MidbossId } from '../../contracts/ids';
import type { BossLine } from './bossLines';

export interface MidbossLines { intro: BossLine; turn: BossLine; death: BossLine; /** Zurufe im Kampf: sagen an, was gleich kommt */ calls?: Record<string, BossLine> }
export const MIDBOSS_LINES: Record<MidbossId, MidbossLines> = {
  // Geduldig und höflich; für ihn ist alles Beute
  raven_hunter: {
    intro: { tone: 'threat', text: 'Guten Abend. Ich bin der Rabenjäger. Ihr habt mir meine Köder weggenommen, die Holzfäller. Dann jage ich jetzt eben euch.' },
    turn: { tone: 'angry', text: 'Ihr wehrt euch gut. Mal sehen, ob ihr mich zwischen meinen Raben auch noch trefft!' },
    death: { tone: 'sad', text: 'Keine Köder mehr, keine Jagd. Dann ist es wohl gut. Lasst nur meine Raben fliegen.' },
    calls: { snare: { tone: 'happy', text: 'Vorsicht, wo ihr hintretet!' } },
  },
  // Knapp und pflichtbewusst; niemand hat ihren Befehl je aufgehoben
  wall_captain: {
    intro: { tone: 'threat', text: 'Halt! Ich bin die Hauptfrau dieser Mauer. Vor hundert Jahren hieß mein Befehl: Keiner kommt durch. Er gilt noch.' },
    turn: { tone: 'angry', text: 'Schützen, runter von der Mauer und zu mir! Die sind stärker als gedacht!' },
    death: { tone: 'sad', text: 'Bogen runter, Schützen. Unser Befehl ist zu Ende. Ihr habt gut gewacht.' },
    calls: { salvo: { tone: 'threat', text: 'Salve!' }, hunt: { tone: 'threat', text: 'Schützen, verfolgt sie!' } },
  },
  // Sanft und schuldbewusst; er hat das Orakel verlacht und bewacht es nun
  high_priest: {
    intro: { tone: 'sad', text: 'Ich bin der Oberpriester. Das Orakel hat uns vor der Flut gewarnt, und ich habe gelacht. Jetzt lasse ich niemanden mehr zu ihr.' },
    turn: { tone: 'hurt', text: 'Tempelwache, steht auf! Beschützt das Orakel, wie ich es nie getan habe!' },
    death: { tone: 'sad', text: 'Sagt dem Orakel, dass sie recht hatte. Ich hätte zuhören müssen.' },
    calls: { surge: { tone: 'threat', text: 'Weg von den Becken, oder sie reißen euch mit!' } },
  },
  // Mürrischer Handwerker; hört nicht auf, weil er sonst zugeben müsste, wofür er gearbeitet hat
  chain_smith: {
    intro: { tone: 'angry', text: 'Ich bin der Kettenschmied. Jedes Glied, das die Sonne sprengt, schmiede ich neu. Und ihr haltet mich von der Arbeit ab!' },
    turn: { tone: 'threat', text: 'Der Hammer glüht. Jetzt schmiede ich euch mit in die Kette!' },
    death: { tone: 'hurt', text: 'Lasst sie reißen. Hundert Jahre habe ich diese Kette geflickt, und keiner hat es mir gedankt.' },
    calls: { mend: { tone: 'think', text: 'Moment, dieses Glied muss ich noch flicken. Stört mich nicht!' } },
  },
  // Kalt und genau; er fürchtet ehrlich, was die Sonne anrichtet
  chain_master: {
    intro: { tone: 'threat', text: 'Ich bin der Kettenmeister. Ist die Sonne frei, verbrennt sie alles, wie sie die Aschelande verbrannt hat. Darum halte ich sie fest.' },
    turn: { tone: 'angry', text: 'Ihr zwingt mich, eine Kette von der Sonne zu lösen. Seht zu, wie ihr damit fertigwerdet!' },
    death: { tone: 'think', text: 'Vielleicht verbrennt sie uns ja gar nicht. Dann macht sie los. Ich halte die Ketten nicht mehr.' },
    calls: { cage: { tone: 'threat', text: 'Bleibt im Käfig!' } },
  },
};
