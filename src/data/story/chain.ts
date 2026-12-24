/** Fundstücke und Bild im Feuer zur Kette hinauf. Eingehängt in data/lore und data/story/visions. */
import type { LoreDef } from '../lore';
import { talk } from './types';

/** Fraukes Arbeitsbuch: warum zwei Schmiede geblieben sind und wie sie die hundert Jahre verbracht haben. */
const PAGES: string[] = [
  'Vater, Onkel und ich bauen für Fürst Karhaz die längste Kette der Welt. Er sagt, sie ist für eine Brücke. Onkel misst nach und sagt, so breit ist kein Fluss. Frauke, Schmiedin',
  'Heute haben wir verstanden, wofür die Kette ist. Onkel hat sofort seine Sachen gepackt. Vater und er haben die ganze Nacht gestritten. Ich habe Tee gekocht, aber keiner hat ihn getrunken. Frauke, Schmiedin',
  'Karhaz war selbst hier. Er sagt, die Sonne ist krank und fällt bald herunter. Nur unsere Kette kann sie oben halten. Er hat dabei geweint, also haben wir ihm geglaubt. Frauke, Schmiedin',
  'Die Sonne hängt fest, und es ist dunkel. Alle paar Stunden reißt ein Glied. Vater und ich wohnen jetzt hier oben, dann sind wir schneller da. Die Aussicht wäre schön, wenn man etwas sehen könnte. Frauke, Schmiedin',
  'Unsere Gesellen schlafen im Stehen. Ich habe an jedes Glied Ringe geschmiedet, damit sich alle festhalten können, wenn die Kette zieht. Seitdem ist keiner mehr abgestürzt. Frauke, Schmiedin',
  'Vater isst nichts mehr, und ich auch nicht. Wir haben beide keinen Hunger. Ich glaube, wir sind schon eine Weile tot. Ich habe es ihm noch nicht gesagt, er hat gerade so viel zu tun. Frauke, Schmiedin',
  'Die Kette ist gerissen, und die Sonne ist nicht heruntergefallen. Vater sagt, wir hatten nur Glück, und schmiedet schon wieder. Aber ich habe zum ersten Mal nachgesehen, wie hell es unten ist. Frauke, Schmiedin',
];
export const CHAIN_LORE: LoreDef[] = PAGES.map((text, i) => ({ id: `chain_${i + 1}`, region: 'skychain', title: `Fraukes Arbeitsbuch, ${i === PAGES.length - 1 ? 'letzte Seite' : `Seite ${i + 1}`}`, text }));

export const CHAIN_VISION = talk('vision_chain', { needs: ['boss_chain_father', 'boss_chain_daughter'], title: 'Zwei Brüder' }, {
  a: { text: 'Der Splitter im Feuer zeigt euch eine Schmiede vor hundert Jahren. Zwei Brüder stehen sich gegenüber. Der eine hat seinen Mantel an, der andere hält noch den Hammer.', options: [['Wer sind die beiden?', 'who']] },
  who: { text: 'Der im Mantel ist Brannocs Urgroßvater. Er sagt: „Komm mit, Arnulf. Das ist nicht richtig.“ Arnulf schüttelt den Kopf. Hinter ihm steht seine Tochter Frauke und sieht von einem zum anderen.', options: [['Haben sie sich je wiedergesehen?', 'end']] },
  end: { text: 'Nein. Aber über der Tür der Schmiede hängt das Zeichen der Familie, und es hängt heute über Brannocs Tür. So haben die beiden da oben euch am Ende doch geglaubt.', options: [['Aufstehen.']] },
});
