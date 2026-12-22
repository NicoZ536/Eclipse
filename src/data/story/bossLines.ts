/** Worte der Bosse. `first` beim ersten Kampf, `again`, sobald alle Spieler ihn schon einmal besiegt haben. */
import type { BossId } from '../../contracts/ids';
type Moments = { intro: string[]; phase2: string[]; phase3: string[]; death: string[] };
/** `group`: Fassung für drei und vier Spieler, wo eine Zeile ihre Zahl nennt */
export const BOSS_LINES: Record<BossId, { first: Moments; again: Moments; group?: { first?: Partial<Moments>; again?: Partial<Moments> } }> = {
  hollow_stag: {
    first: {
      intro: ['Ihr riecht nach nichts. Ihr seid hier schon einmal gestorben.'],
      phase2: ['Wo mein Herz war, laufen jetzt Wege. Keiner führt hinaus.'],
      phase3: ['Ich versprach, sie zu verstecken. Vor allen. Auch vor euch!'],
      death: ['Dann kennt ihr den Weg. Ich muss ihn niemandem mehr verschweigen.'],
    },
    again: {
      intro: ['Schon wieder kein Geruch, schon wieder ihr.', 'Ihr habt mich schlafen gelegt. Die Nacht hat mich geweckt.'],
      phase2: ['Es ist so viel Platz in mir. Der Wald zieht ein.', 'Lauft. Ich kenne jeden Weg, ich habe sie alle verschluckt.'],
      phase3: ['Einmal noch. Der Wald will sehen, ob ihr es ernst meint.'],
      death: ['Gut. Lasst mich liegen. Die Nacht findet mich früh genug.', 'Legt mich ins Moos. Dort schlägt es noch.'],
    },
  },
  fallen_guardian: {
    group: { first: { intro: ['Ich warte auf die Zwei. Ihr seid mehr. Zwei zu sein, ist schwerer.'] } },
    first: {
      intro: ['Ich warte auf die Zwei. Ihr seid auch zwei. Zwei kann jeder sein.'],
      phase2: ['Dieser Schritt. Woher habt ihr diesen Schritt?'],
      phase3: ['Ich habe nicht geblinzelt! Hundert Jahre lang! Sagt es ihnen!'],
      death: ['Ihr seid es. „Bald“, habt ihr gesagt. … Dann darf ich fallen.'],
    },
    again: {
      intro: ['Ihr seid zurück. Und ich stehe wieder hier. Die Nacht löst mich nicht ab.', 'Parole? … Schon gut. Ich kenne eure Füße.'],
      phase2: ['Nicht nachlassen. Mir zuliebe.', 'Der Eid ist gelöst. Nur die Rüstung weiß es noch nicht.'],
      phase3: ['Fester! Diesmal will ich länger schlafen!'],
      death: ['Wachablösung. Diesmal pünktlich.', 'Ihr habt Wort gehalten. Mehr wollte ich nicht.'],
    },
  },
  drowned_oracle: {
    first: {
      intro: ['Ich sah euch gehen. Ich sah euch kommen. Dazwischen sah ich niemanden.'],
      phase2: ['Seht ins Wasser. Es zeigt alles, was da ist. Und euch?'],
      phase3: ['Alle flehen um Licht. Keiner fragt, was davorsteht!'],
      death: ['Die Sonne erlosch nicht. Sie wurde … zugedeckt.'],
    },
    again: {
      intro: ['Diese Frage habt ihr schon gestellt. Stellt sie tiefer.', 'Ich wusste, dass ihr wiederkommt. Ich habe trotzdem gehofft.'],
      phase2: ['Das Wasser übt noch, euch zu zeigen.', 'Ihr sucht eine andere Antwort. Es gibt nur mehr davon.'],
      phase3: ['Ich sage nichts mehr voraus. Ihr haltet euch nie daran!'],
      death: ['Zugedeckt. Dabei bleibe ich. Den Rest müsst ihr die Zwei fragen.', 'Still. Endlich stellt das Wasser keine Fragen.'],
    },
  },
  ash_tyrant: {
    first: {
      intro: ['Ihr steht noch immer vor meiner Sonne.'],
      phase2: ['Ja, ich schmiedete die Kette. Ich zog, und die Sonne kam! Wer von euch kann das sagen?'],
      phase3: ['Kein Winter mehr! Kein Kind, das erfriert! Und ihr habt es zugedeckt!'],
      death: ['Ein Schatten … Mich besiegt der Schatten der Zwei. Mir ist kalt, Linn.'],
    },
    again: {
      intro: ['Die Schatten sind zurück. Sagt euren Herren da oben, ich ziehe noch.', 'Asche brennt kein zweites Mal? Dann seht her.'],
      phase2: ['Ich habe mich nicht entschuldigt. Ich habe nur kurz gelegen.', 'Eine Kette hat viele Glieder. Ich zähle jede Nacht nach.'],
      phase3: ['Ein Sommer! Nur ein einziger, der bleibt!'],
      death: ['Warm. Ohne Kette. Wie macht ihr das?', 'Linn? Deck dich zu. Ich … bin gleich da.'],
    },
  },
  eclipse_heart: {
    first: {
      intro: ['Ihr klingt wie wir. – Wir klingen wie ihr. – Geht weg, es ist heiß.'],
      phase2: ['Wenn ich loslasse, verbrennt alles. – Wenn du loslässt, bin ich allein.'],
      phase3: ['Meine Hand ist deine Hand. – Welche soll ich denn öffnen? Welche?'],
      death: ['Halt mich. – Ich halte dich doch. – Halt mich … weniger.'],
    },
    again: {
      intro: ['Wir haben geträumt, es brennt. – Wir haben wieder zugefasst. – Verzeiht.', 'Ihr schon wieder. – Wir schon wieder.'],
      phase2: ['Nur noch diese eine Nacht. – Das sagst du jede Nacht.', 'Ich war als Erstes müde. – Nein, ich.'],
      phase3: ['Es will nicht aufgehen! – Dann zieht fester, ihr da unten!'],
      death: ['Das ging schneller. – Ein bisschen. – Zählt es trotzdem.', 'Ist schon Morgen? – Gleich. – Dann lass los.'],
    },
  },
};
