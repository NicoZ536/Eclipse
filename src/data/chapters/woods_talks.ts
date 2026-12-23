/**
 * Reesa über die Etappen im Wald. `open_<schritt>`: Es fehlen noch freie Aufträge, `due_<schritt>`: Er steht am Portal an, `done_<schritt>`: geschafft.
 * Die Flags leitet meta/chapters ab; ohne Kapitel gibt es sie nicht, dann schweigen diese Gespräche.
 */
import { talk, type TalkDef, type TalkLine } from '../story/types';

const after = 'talk_veyra_start';
export const woodsTalks: TalkDef[] = [
  talk('talk_woods_fog', { needs: [after, 'due_woods_fog'] }, {
    a: { tone: 'happy', text: 'Das habt ihr gut gemacht! Jetzt kommt der schwierige Teil: Weiter hinten im Wald ist der Nebel so dicht, dass jeder im Kreis läuft.', options: [['Wie kommen wir da durch?', 'stones']] },
    stones: { tone: 'neutral', text: 'Mit den Wegsteinen. Sie haben früher Reisenden den Weg gezeigt, und vor ihrem Licht weicht der Nebel zurück. Drei davon müsst ihr anzünden. Am Portal heißt der Auftrag „Die Wegsteine“.', options: [['Wir zünden sie an.']] },
  }),
  talk('talk_woods_lost_cutters', { needs: [after, 'done_woods_fog', 'open_woods_cutters'] }, {
    a: { tone: 'happy', text: 'Die Wegsteine leuchten wieder! Ich sehe ihr Licht sogar von hier aus. Jetzt könnt ihr tiefer in den Wald.', options: [['Und wo finden wir den Hohlen Hirsch?', 'where']] },
    where: { tone: 'think', text: 'Das wissen nur unsere Holzfäller, sie kennen dort jeden Pfad. Aber drei von ihnen sind verschwunden. Talla sucht nach ihnen. Helft so lange den Leuten im Hof, am Portal findet ihr ihre Aufträge.', options: [['Das machen wir.']] },
  }),
  talk('talk_woods_cutters', { needs: [after, 'due_woods_cutters'] }, {
    a: { tone: 'surprised', text: 'Talla hat die Holzfäller gefunden! Jemand hat sie im Wald in Käfige gesperrt, und Verlorene bewachen sie.', options: [['Wir holen sie da raus.', 'go']] },
    go: { tone: 'neutral', text: 'Danke! Brecht die drei Käfige auf und bringt alle zum Portal zurück. Dann erfahren wir auch, wo der Hirsch schläft. Am Portal heißt der Auftrag „Die verschwundenen Holzfäller“.', options: [['Wir brechen auf.']] },
  }),
  talk('talk_woods_glade', { needs: [after, 'done_woods_cutters', 'open_woods_hunter'] }, {
    a: { tone: 'happy', text: 'Die Holzfäller sind zurück und haben als Erstes drei Teller Suppe gegessen. Und sie wissen, wo der Hirsch schläft: auf der Geweihlichtung, ganz hinten im Wald.', options: [['Wer hat sie eingesperrt?', 'who']] },
    who: { tone: 'think', text: 'Der Rabenjäger, ein toter Fallensteller. Er hat sie als Köder benutzt, um noch mehr Leute zu fangen. Ich sehe mir an, wo seine Raben fliegen. Erledigt bis dahin noch einen Auftrag, dann weiß ich, wo er steckt.', options: [['Bis gleich, Reesa.']] },
  }),
  talk('talk_woods_hunter', { needs: [after, 'due_woods_hunter'] }, {
    a: { tone: 'neutral', text: 'Seine Raben kreisen über dem Wald, also ist auch der Rabenjäger in der Nähe. Solange er dort lauert, kommt niemand lebend zur Geweihlichtung.', options: [['Worauf müssen wir achten?', 'how']] },
    how: { tone: 'neutral', text: 'Auf den Boden, denn er legt Fangeisen aus. Wird es eng für ihn, läuft er weg, also bleibt an ihm dran. Am Portal heißt der Auftrag „Der Rabenjäger“.', options: [['Wir stellen ihn.']] },
  }),
  talk('talk_woods_hedge', { needs: [after, 'done_woods_hunter', 'open_woods_thorns'] }, {
    a: { tone: 'happy', text: 'Der Rabenjäger ist besiegt! Seine Raben sitzen jetzt auf unserer Mauer und wollen Brot. Der Weg zur Geweihlichtung ist fast frei.', options: [['Nur fast?', 'hedge']] },
    hedge: { tone: 'think', text: 'Ja, rund um die Lichtung wächst eine Hecke aus Dornen, dicker als unser Tor. Ysolde sucht in ihren Büchern, wie man sie loswird. Helft in der Zeit noch den Leuten im Hof.', options: [['Das machen wir.']] },
  }),
  talk('talk_woods_thorns', { needs: [after, 'due_woods_thorns'] }, {
    a: { tone: 'happy', text: 'Ysolde weiß es! Drei Siegel halten die Dornenhecke am Leben. Brecht ihr alle drei, vertrocknet sie.', options: [['Das klingt zu einfach.', 'catch']] },
    catch: { tone: 'laugh', text: 'Ist es auch! An jedem Siegel warten Verlorene. Und beim letzten wacht der ganze Wald auf, dann kämpft nicht, sondern lauft zum Portal! Der Auftrag heißt „Die Dornensiegel“.', options: [['Kämpfen, brechen, laufen. Verstanden.']] },
  }),
  talk('talk_woods_stag', { needs: [after, 'due_woods_stag', 'done_woods_thorns'] }, {
    a: { tone: 'neutral', text: 'Die Hecke ist weg, und der Weg zum Hohlen Hirsch ist frei. Er hat den ersten Splitter verschluckt, damit Karhaz ihn nicht findet. Seitdem hat er Schmerzen und greift jeden an.', options: [['Können wir ihm helfen?', 'help']] },
    help: { tone: 'sad', text: 'Nur, wenn ihr ihn besiegt und den Splitter herausholt. Ruht euch aus, trinkt etwas und lasst Brannoc auf eure Waffen schauen. Dann wählt am Portal „Der Hohle Hirsch“.', options: [['Wir sind bereit.']] },
  }),
];
/** Alltagszeilen, solange das Kapitel läuft */
export const woodsLines: TalkLine[] = [
  { tone: 'neutral', text: 'Am Portal warten Aufträge aus dem Hof. Sucht euch einen aus, dabei lernt ihr den Wald kennen.', needs: ['open_woods_fog'] },
  { tone: 'neutral', text: 'Zündet die drei Wegsteine an, dann weicht der Nebel zurück. Der Auftrag wartet am Portal.', needs: ['due_woods_fog'] },
  { tone: 'neutral', text: 'Talla sucht noch nach den drei Holzfällern. Am Portal gibt es so lange andere Aufträge.', needs: ['open_woods_cutters'] },
  { tone: 'neutral', text: 'Die Holzfäller sitzen in Käfigen im Wald. Holt sie bitte zurück, der Auftrag wartet am Portal.', needs: ['due_woods_cutters'] },
  { tone: 'neutral', text: 'Ich suche noch nach dem Rabenjäger. Erledigt am Portal so lange einen anderen Auftrag.', needs: ['open_woods_hunter'] },
  { tone: 'neutral', text: 'Der Rabenjäger lauert auf dem Weg zur Geweihlichtung. Stellt ihn, der Auftrag wartet am Portal.', needs: ['due_woods_hunter'] },
  { tone: 'neutral', text: 'Ysolde liest noch nach, wie man die Dornenhecke loswird. Am Portal gibt es so lange andere Aufträge.', needs: ['open_woods_thorns'] },
  { tone: 'neutral', text: 'Brecht die drei Dornensiegel, dann ist der Weg zum Hirsch frei. Der Auftrag wartet am Portal.', needs: ['due_woods_thorns'] },
  { tone: 'neutral', text: 'Der Weg zum Hohlen Hirsch ist frei. Wählt ihn am Portal, wenn ihr bereit seid.', needs: ['due_woods_stag'] },
];
