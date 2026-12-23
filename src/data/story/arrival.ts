/** Ein Satz beim Betreten einer Region. Der letzte passende Eintrag gilt. */
import type { RegionId } from '../../contracts/ids';
import { BOSS_FLAG as B, type TalkLine } from './types';
export const ARRIVAL: Record<RegionId, TalkLine[]> = {
  hub: [
    { text: 'Am Feuer sitzt eine alte Frau und wirkt kein bisschen überrascht.' },
    { needs: [B.stag], text: 'Das Feuer brennt ruhiger, seit der Wald wieder Wege hat.' },
    { needs: [B.guardian], text: 'Eine von Tallas Puppen trägt jetzt einen Helm aus Valtheris.' },
    { needs: [B.oracle], text: 'Neben dem Feuer liegen zwei Decken. Die lagen schon am ersten Abend da.' },
    { needs: [B.tyrant], text: 'Das Feuer wirft Schatten in den Hof, und die klopfen sich gerade die Asche von den Stiefeln.' },
    { needs: [B.heart], text: 'Über der Hofmauer steht ein blasser Streifen Morgen.' },
  ],
  woods: [
    { text: 'Zwischen den Stämmen hängt Nebel, und der Weg zurück ist schon nicht mehr zu sehen.' },
    { needs: [B.stag], text: 'Die Wege sind wieder offen, aber der Wald macht nur ungern Platz.' },
    { needs: [B.tyrant], text: 'Der Boden ist weich, und trotzdem bleiben keine Fußspuren zurück. Kein Wunder bei einem Schatten.' },
    { needs: [B.heart], text: 'Auf dem Moos liegt Tau. Darunter schlägt ganz leise noch das Herz des Hirsches.' },
  ],
  valtheris: [
    { text: 'Die Straßen sind leer, und jede führt zum Königstor.' },
    { needs: [B.guardian], text: 'Am Königstor steht wieder der Wächter. Die Nacht hat ihn zurückgeholt.' },
    { needs: [B.tyrant], text: 'Durch dieses Tor haben die Zwei damals das Kind getragen. Seltsam, wie von selbst tritt man hier um die lockeren Steine herum.' },
    { needs: [B.heart], text: 'Auf den Statuen liegt noch etwas Morgenlicht. Ein paar sehen aus, als würden sie blinzeln.' },
  ],
  sanctum: [
    { text: 'Das ganze Heiligtum steht unter Wasser, und überall tropft es.' },
    { needs: [B.oracle], text: 'Das Wasser ist spiegelglatt. Man sieht darin die Säulen und die Decke, aber niemanden, der davorsteht.' },
    { needs: [B.tyrant], text: 'Im Wasser ist noch immer niemand zu sehen. Ein Schatten hat eben kein Spiegelbild.' },
    { needs: [B.heart], text: 'Einmal ist das Morgenlicht hier bis auf den Grund gefallen. Seitdem ist das Wasser nicht mehr ganz so schwarz.' },
  ],
  ashlands: [
    { text: 'Hier hat der Himmel zuerst gebrannt. Der Boden ist noch immer heiß.' },
    { needs: [B.tyrant], text: 'Es fällt wieder Asche. Karhaz sitzt bestimmt schon am Krater und zählt seine Kettenglieder.' },
    { needs: [B.heart], text: 'Zwischen den Schlacken wächst ein grüner Halm. Bloß nicht drauftreten.' },
  ],
  citadel: [
    { text: 'Es ist so still, als wollte hier einer den anderen nicht wecken.' },
    { needs: [B.heart], text: 'Die Zwei halten sich wieder fest. Sie haben einfach im Schlaf zugegriffen.' },
  ],
  frostcrown: [
    { text: 'Auf diesem Pass ist Linn erfroren, die Tochter von Karhaz. Ohne Feuer hält das hier keiner lange aus.' },
    { needs: [B.nurse], text: 'Es hat über Nacht geschneit. Halvar räumt bestimmt schon wieder den Pass.' },
    { needs: [B.heart], text: 'An der Burgmauer tropfen die Eiszapfen. Tagsüber scheint hier jetzt manchmal die Sonne.' },
  ],
};
