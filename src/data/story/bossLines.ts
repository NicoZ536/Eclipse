/** Worte der Bosse. `first` beim ersten Kampf, `again`, sobald alle Spieler ihn schon einmal besiegt haben. */
import type { BossId } from '../../contracts/ids';
import { DOOR_LINES } from './doorLines';
type Moments = { intro: string[]; phase2: string[]; phase3: string[]; death: string[] };
/** `group`: Fassung für drei und vier Spieler, wo eine Zeile ihre Zahl nennt */
export const BOSS_LINES: Record<BossId, { first: Moments; again: Moments; group?: { first?: Partial<Moments>; again?: Partial<Moments> } }> = {
  hollow_stag: {
    first: {
      intro: ['Ihr riecht nach gar nichts. Genau wie beim letzten Mal, als ihr hier gestorben seid.'],
      phase2: ['Für diese Wege habe ich mein Herz gegeben. Hinaus führt keiner davon!'],
      phase3: ['Ich habe versprochen, die Zwei zu verstecken. Vor jedem, auch vor euch!'],
      death: ['Geht nur, die Wege sind offen. Ich muss sie vor niemandem mehr verstecken.'],
    },
    again: {
      intro: ['Da kommt wieder jemand ohne Geruch. Das könnt nur ihr sein.', 'Durch euch durfte ich endlich schlafen. Aber die Nacht hat mich wieder geweckt.'],
      phase2: ['Ich bin innen ganz leer. Jetzt wächst mir der Wald hinein.', 'Umkehren könnt ihr nicht mehr. Hinter euch ist der Weg schon zugewachsen.'],
      phase3: ['Zeigt mir noch einmal, dass ihr es ernst meint! Umsonst kommt hier keiner durch!'],
      death: ['Lasst mich einfach liegen. Die Nacht weckt mich noch früh genug.', 'Legt mich ins Moos, da bin ich bei meinem Herzen.'],
    },
  },
  fallen_guardian: {
    group: { first: { intro: ['Ich warte hier auf die Zwei. Und ihr seid schon mal zu viele.'] } },
    first: {
      intro: ['Ich warte hier auf die Zwei. Dass ihr zu zweit kommt, beweist noch gar nichts.'],
      phase2: ['Diese Schritte kenne ich doch. Wer hat euch beigebracht, so zu gehen?'],
      phase3: ['Ich habe hundert Jahre lang nicht geblinzelt! Sagt ihnen das, wenn ihr sie seht!'],
      death: ['Ihr seid es ja wirklich. „Bald“, habt ihr gesagt. … Dann ist meine Wache jetzt zu Ende.'],
    },
    again: {
      intro: ['Ihr seid zurück, und ich stehe wieder hier. Die Nacht hat mir keine Ablösung geschickt.', 'Parole? … Schon gut. Ich habe euch am Schritt erkannt.'],
      phase2: ['Lasst jetzt bloß nicht nach, ich will abgelöst werden!', 'Meinen Eid habe ich längst erfüllt. Aber die Rüstung kämpft einfach weiter.'],
      phase3: ['Schlagt fester zu! Diesmal will ich länger schlafen!'],
      death: ['Wachablösung. Diesmal pünktlich.', 'Ihr habt Wort gehalten. Mehr wollte ich nicht.'],
    },
  },
  drowned_oracle: {
    first: {
      intro: ['Ich habe euch fortgehen sehen und wiederkommen. Nur dazwischen wart ihr nirgends.'],
      phase2: ['Seht ins Wasser. Es zeigt alles, was davorsteht. Warum euch nicht?'],
      phase3: ['Alle bitten mich um Licht, und keiner fragt, was es verdeckt!'],
      death: ['Die Sonne ist nie erloschen. Jemand hat sie … zugedeckt.'],
    },
    again: {
      intro: ['Ihr wollt wieder wissen, was mit der Sonne ist. Fragt diesmal genauer.', 'Ich habe gewusst, dass ihr wiederkommt. Gehofft habe ich, dass ich mich irre.'],
      phase2: ['Ich suche euch noch immer im Wasser. Es zeigt euch einfach nicht.', 'Ihr hofft auf eine andere Antwort. Ich habe aber nur diese eine.'],
      phase3: ['Euch sage ich nichts mehr voraus. Ihr haltet euch ja doch nie daran!'],
      death: ['Die Sonne ist zugedeckt, dabei bleibe ich. Alles andere müsst ihr die Zwei fragen.', 'Wie still es ist. Endlich fragt mich keiner mehr etwas.'],
    },
  },
  ash_tyrant: {
    first: {
      intro: ['Hundert Jahre, und ihr steht noch immer vor meiner Sonne!'],
      phase2: ['Ja, ich habe die Kette schmieden lassen! Ich habe gezogen, und die Sonne ist gekommen! Macht mir das erst mal nach!'],
      phase3: ['Nie wieder Winter, nie wieder ein Kind, das erfriert! Das hatte ich geschafft, und ihr habt die Sonne zugedeckt!'],
      death: ['Ihr seid ja nur … der Schatten der Zwei. Und so etwas besiegt mich. … Mir ist kalt, Linn.'],
    },
    again: {
      intro: ['Ah, der Schatten ist zurück! Richtet den Zweien da oben aus, dass ich noch immer ziehe!', 'Ihr denkt, Asche brennt kein zweites Mal? Dann seht gut zu!'],
      phase2: ['Glaubt bloß nicht, dass mir etwas leidtut! Ich habe nur kurz gelegen!', 'Zweitausend Glieder hat meine Kette! Ich zähle sie jede Nacht, und es fehlt kein einziges!'],
      phase3: ['Ich wollte doch nur einen Sommer! Einen einzigen, der bleibt!'],
      death: ['Es ist ja warm … Und ganz ohne Kette. Wie macht ihr das?', 'Linn? Deck dich zu. Ich … bin gleich da.'],
    },
  },
  eclipse_heart: {
    first: {
      intro: ['Ihr klingt wie wir. – Wir klingen wie ihr. – Geht weg, es ist heiß.'],
      phase2: ['Wenn ich loslasse, verbrennt alles. – Wenn du loslässt, bin ich allein.'],
      phase3: ['Ich weiß nicht mehr, welche Hand meine ist. – Ich auch nicht. Welche soll ich denn loslassen?'],
      death: ['Halt mich. – Ich halte dich doch. – Halt mich … weniger.'],
    },
    again: {
      intro: ['Wir haben geträumt, es brennt. – Wir haben wieder zugefasst. – Verzeiht.', 'Ihr schon wieder. – Wir schon wieder.'],
      phase2: ['Nur noch diese eine Nacht. – Das sagst du jede Nacht.', 'Ich war zuerst müde. – Nein, ich.'],
      phase3: ['Die Finger gehen nicht auf! – Dann zieht fester, ihr da unten!'],
      death: ['Das ging schneller als gestern. – Ein bisschen. – Das zählt auch.', 'Ist schon Morgen? – Gleich. – Dann lass los.'],
    },
  },
  frost_nurse: {
    first: {
      intro: ['Ich bin Edda, die Amme von Linn. Das Kind friert, also brauche ich jedes Feuer. Eures auch!'],
      phase2: ['Gebt mir das Feuer! Linn hat eiskalte Hände, und ihr steht hier und wärmt euch!'],
      phase3: ['Ich war nur kurz Holz holen! Als ich zurückkam, war sie schon erfroren!'],
      death: ['Linn ist tot. … Das weiß ich schon lange. Nehmt ihre Laterne mit, sie soll nicht hier im Dunkeln stehen.'],
    },
    again: {
      intro: ['Da seid ihr ja wieder. Kommt herein, aber zieht die nassen Stiefel aus.', 'Heute Nacht ist es wieder so kalt. Da brauche ich eben doch noch ein Feuer für Linn.'],
      phase2: ['Das Feuer bleibt hier! Ich habe lange genug daran gesammelt!', 'Wer hat euch erlaubt, mit dem Feuer zu spielen?'],
      phase3: ['Noch einmal lasse ich sie nicht allein! Diesmal bleibe ich bei ihr!'],
      death: ['Ihr habt ja recht. Linn friert nicht mehr, und ich darf mich ausruhen.', 'Es ist gar nicht mehr so kalt, oder? Dann kann ich ja aufhören.'],
    },
  },
  snow_warden: {
    first: {
      intro: ['Halt! Ich bin Halvar, ich räume den Pass. Gleich kommt der Schlitten mit Linn, also geht mir aus dem Weg!'],
      phase2: ['Jetzt habt ihr mir alles wieder zugetrampelt!'], phase3: [],
      death: ['Der Schlitten kommt gar nicht mehr, oder? … Dann darf ich ja endlich aufhören.'],
    },
    again: {
      intro: ['Ihr schon wieder. Und über Nacht hat es wieder geschneit.', 'Geht außen herum! In der Mitte habe ich gerade geräumt.'],
      phase2: ['Immer tretet ihr genau dahin, wo ich fertig bin!'], phase3: [],
      death: ['Dann mache ich eben Pause. Aber nur, bis es wieder schneit.'],
    },
  },
  ...DOOR_LINES,
};
