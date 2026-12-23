/** Ein Satz beim Betreten eines Gebiets, gesprochen von einem Begleiter oder Spieler. Der letzte passende Eintrag gilt; beim ersten haben Begleiter eigene Worte. */
import type { RegionId } from '../../contracts/ids';
import { REGION_FROM } from '../pace';
import { BOSS_FLAG as B, waitFlag, type TalkLine } from './types';
export const ARRIVAL: Record<RegionId, TalkLine[]> = {
  hub: [
    { tone: 'neutral', text: 'Die Frau dort am Portal ist Reesa. Sie hat mich gerettet und hierher ans Feuer gebracht.' },
    { needs: [B.stag], tone: 'happy', text: 'Zurück am Feuer. Reesa weiß, wo der nächste Splitter ist.' },
    { needs: [B.guardian], tone: 'happy', text: 'Wieder zu Hause, und zwei Splitter haben wir schon.' },
    { needs: [B.oracle], tone: 'think', text: 'Drei Splitter haben wir. Der letzte liegt bei Karhaz.' },
    { needs: [B.tyrant], tone: 'happy', text: 'Alle vier Splitter! Jetzt kommen wir in die Zitadelle.' },
    { needs: [waitFlag('citadel')], tone: 'happy', text: `Alle vier Splitter! Ab Level ${REGION_FROM.citadel} öffnet uns Reesa die Zitadelle.` },
    { needs: [B.heart], tone: 'happy', text: 'Über der Hofmauer wird es hell. Daran muss ich mich erst noch gewöhnen.' },
  ],
  woods: [
    { tone: 'think', text: 'So viel Nebel! Hinter uns ist der Weg schon zugewachsen.' },
    { needs: [B.stag], tone: 'neutral', text: 'Der Nebel ist wieder da. Dann ist der Hirsch auch zurück.' },
  ],
  valtheris: [
    { tone: 'think', text: 'Alles hier ist verlassen. Irgendwo in dieser Stadt ist das Königstor, und davor steht der Wächter.' },
    { needs: [B.guardian], tone: 'neutral', text: 'Der Wächter steht wieder am Königstor. Lösen wir ihn noch einmal ab.' },
  ],
  sanctum: [
    { tone: 'surprised', text: 'Das ganze Heiligtum steht unter Wasser!' },
    { needs: [B.oracle], tone: 'neutral', text: 'Das Wasser ist wieder gestiegen. Das Orakel wartet unten.' },
  ],
  ashlands: [
    { tone: 'surprised', text: 'Der Boden glüht noch! So nah hat Karhaz die Sonne herangezogen.' },
    { needs: [B.tyrant], tone: 'neutral', text: 'Karhaz sitzt wieder am Krater. Die Kette hat ihn zurückgeholt.' },
  ],
  citadel: [
    { tone: 'surprised', text: 'Da oben hängt die Sonne, ganz schwarz und in Ketten. Wir holen sie zurück!' },
    { needs: [B.heart], tone: 'threat', text: 'Die Kette hat die Sonne wieder gepackt. Reißen wir sie noch einmal auf!' },
  ],
  undercity: [
    { tone: 'think', text: 'Hier unten ist es stockdunkel und ganz still. Geht leise! Wer hier lebt, sieht nichts, aber er hört alles.' },
    { needs: [B.osric], tone: 'neutral', text: 'Die Tür steht offen, und von oben kommt frische Luft herein. Ein paar haben den Ausgang noch nicht gefunden.' },
    { needs: [B.osric], tone: 'happy', text: 'An der Kellertreppe brennen jetzt Kerzen. Ysolde hat sie aufgestellt, damit jeder den Weg findet.' },
  ],
  frostcrown: [
    { tone: 'sad', text: 'Auf diesem Pass ist Linn erfroren, die Tochter von Karhaz. Ohne Feuer hält das hier keiner lange aus.' },
    { needs: [B.nurse], tone: 'neutral', text: 'Es hat wieder geschneit. Halvar, der Schneeräumer, ist bestimmt schon bei der Arbeit.' },
    { needs: [B.nurse], tone: 'happy', text: 'An der Burgmauer tropfen die Eiszapfen. Tagsüber scheint hier jetzt manchmal die Sonne.' },
  ],
};
