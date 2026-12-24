/**
 * Übergang für Spielstände aus der Zeit vor den Kapiteln: Reesa erklärt einmal, warum am Portal jetzt Aufträge hängen und wie es mit den Splittern weitergeht.
 * Erscheint nur mit dem Merker ADOPTED, den die Übernahme setzt (meta/chapters), und nie nach dem Ende der Geschichte: Dann gibt es keine Aufträge mehr.
 */
import { ADOPTED, dueFlag } from '../../chapters/flags';
import { BOSS_FLAG as B, talk } from '../types';
import type { ChapterTalks } from './index';

const boss = (quest: string, name: string): [string, string] => [dueFlag(quest), `Alles, was ihr geschafft habt, bleibt. Der Weg zu ${name} ist für euch schon frei, ihr könnt am Portal sofort dorthin aufbrechen. Die übrigen Aufträge dort sind freiwillig.`];
export const passage: ChapterTalks = {
  veyra: [
    talk('talk_veyra_requests', { needs: [ADOPTED, 'talk_veyra_start'], until: B.heart }, {
      a: { tone: 'happy', text: 'Gut, dass ihr da seid! Im Hof hat sich herumgesprochen, was ihr könnt. Jetzt kommen alle mit ihren Sorgen zu mir, und ich habe ihre Bitten ans Portal gehängt.', options: [['Was für Bitten sind das?', 'orders'], ['Und was ist mit den Splittern?', 'shards']] },
      orders: { tone: 'neutral', text: 'Ganz verschiedene. Jemand sitzt in einem Käfig, Brannoc braucht Erz, so etwas. Wählt am Portal ein Gebiet, dann seht ihr die Aufträge. Jeder bringt euch Lohn und Erfahrung.', options: [['Und was ist mit den Splittern?', 'shards']] },
      shards: {
        tone: 'neutral', text: 'Alles, was ihr geschafft habt, bleibt. Aber zum nächsten Splitter kennt noch niemand den Weg, den müssen wir Stück für Stück finden. Habt ihr genug Leuten geholfen, öffnet sich am Portal der Hauptauftrag.',
        alt: [boss('woods_stag', 'dem Hohlen Hirsch'), boss('valtheris_guardian', 'dem Gefallenen Wächter'), boss('sanctum_oracle', 'dem Ertrunkenen Orakel'), boss('ash_karhaz', 'Fürst Karhaz'), boss('cit_heart', 'dem Herzen der Eclipse')],
        options: [['Dann sehen wir uns die Bitten an.']],
      },
    }),
  ],
};
