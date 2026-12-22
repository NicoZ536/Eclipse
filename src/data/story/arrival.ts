/** Ein Satz beim Betreten einer Region. Der letzte passende Eintrag gilt. */
import type { RegionId } from '../../contracts/ids';
import { BOSS_FLAG as B, type TalkLine } from './types';
export const ARRIVAL: Record<RegionId, TalkLine[]> = {
  hub: [
    { text: 'Ein Hof, ein Feuer, eine alte Frau, die nicht überrascht wirkt.' },
    { needs: [B.stag], text: 'Das Feuer brennt ruhiger, seit der Wald wieder Wege hat.' },
    { needs: [B.guardian], text: 'Eine von Tallas Puppen trägt jetzt einen Helm aus Valtheris.' },
    { needs: [B.oracle], text: 'Am Feuer liegen zwei Decken. Sie lagen schon immer dort.' },
    { needs: [B.tyrant], text: 'Das Feuer wirft zwei Schatten in den Hof. Sie klopfen sich die Asche von den Stiefeln.' },
    { needs: [B.heart], text: 'Über der Hofmauer steht ein blasser Streifen Morgen.' },
  ],
  woods: [
    { text: 'Nebel zwischen den Stämmen. Der Weg hinter euch ist schon nicht mehr da.' },
    { needs: [B.stag], text: 'Der Wald macht euch Platz, aber ungern.' },
    { needs: [B.tyrant], text: 'Weicher Boden, und keine Spur hinter euch. Jetzt wisst ihr, warum.' },
    { needs: [B.heart], text: 'Tau auf dem Moos. Darunter schlägt es noch, sehr leise.' },
  ],
  valtheris: [
    { text: 'Leere Straßen, und jede führt zum Tor.' },
    { needs: [B.guardian], text: 'Am Königstor steht wieder einer. Die Nacht stellt ihre Wachen neu auf.' },
    { needs: [B.tyrant], text: 'Durch dieses Tor gingen die Zwei, ein Kind im Arm. Eure Füße weichen den losen Steinen von allein aus.' },
    { needs: [B.heart], text: 'Morgenlicht hängt noch in den Statuen. Einige sehen aus, als blinzelten sie.' },
  ],
  sanctum: [
    { text: 'Tropfen zählen die Stunden. Niemand zählt mit.' },
    { needs: [B.oracle], text: 'Das Becken ist glatt. Es zeigt die Säulen, die Decke, sonst nichts.' },
    { needs: [B.tyrant], text: 'Das Wasser zeigt noch immer niemanden. Ein Schatten spiegelt sich nicht.' },
    { needs: [B.heart], text: 'Einmal fiel Licht bis auf den Grund. Das Wasser erzählt noch davon.' },
  ],
  ashlands: [
    { text: 'Hier brannte der Himmel zuerst. Der Boden hat es nicht vergessen.' },
    { needs: [B.tyrant], text: 'Die Asche fällt wieder. Irgendwo darunter zählt ein Fürst Kettenglieder.' },
    { needs: [B.heart], text: 'Zwischen den Schlacken steht ein grüner Halm. Tretet nicht darauf.' },
  ],
  citadel: [
    { text: 'Es ist still, wie es still ist, wenn zwei einander nicht wecken wollen.' },
    { needs: [B.heart], text: 'Die Hände haben sich wieder geschlossen. Ihr kennt diesen Griff. Es ist eurer.' },
  ],
};
