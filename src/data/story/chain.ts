/** Fundstücke und Bild im Feuer zur Kette hinauf. Eingehängt in data/lore und data/story/visions. */
import type { LoreDef } from '../lore';
import { talk } from './types';

/** Fraukes Arbeitsbuch: warum zwei Schmiede geblieben sind und wie sie die hundert Jahre verbracht haben. */
const PAGES: string[] = [
  'Vater, Onkel und ich bauen für Fürst Karhaz die längste Kette der Welt. Er sagt, sie ist für eine Brücke. Onkel misst nach und sagt, so breit ist kein Fluss.\n\nFrauke, Schmiedin',
  'Heute haben wir verstanden, wofür die Kette ist. Onkel hat sofort seine Sachen gepackt. Vater und er haben die ganze Nacht gestritten. Ich habe Tee gekocht, aber keiner hat ihn getrunken.\n\nFrauke, Schmiedin',
  'Karhaz war selbst hier. Er sagt, die Sonne ist krank und fällt bald herunter. Nur unsere Kette kann sie oben halten. Er hat dabei geweint, also haben wir ihm geglaubt.\n\nFrauke, Schmiedin',
  'Die Sonne hängt fest, und es ist dunkel. Alle paar Stunden reißt ein Glied. Vater und ich wohnen jetzt hier oben, dann sind wir schneller da. Die Aussicht wäre schön, wenn man etwas sehen könnte.\n\nFrauke, Schmiedin',
  'Unsere Gesellen schlafen im Stehen. Ich habe an jedes Glied Ringe geschmiedet, damit sich alle festhalten können, wenn die Kette zieht. Seitdem ist keiner mehr abgestürzt.\n\nFrauke, Schmiedin',
  'Vater isst nichts mehr, und ich auch nicht. Wir haben beide keinen Hunger. Ich glaube, wir sind schon eine Weile tot. Ich habe es ihm noch nicht gesagt, er hat gerade so viel zu tun.\n\nFrauke, Schmiedin',
  'Die Kette ist gerissen, und die Sonne ist nicht heruntergefallen. Vater sagt, das liegt nur an uns, und schmiedet schon wieder. Aber ich habe zum ersten Mal nachgesehen, wie hell es unten ist.\n\nFrauke, Schmiedin',
];
export const CHAIN_LORE: LoreDef[] = PAGES.map((text, i) => ({ id: `chain_${i + 1}`, region: 'skychain', title: `Fraukes Arbeitsbuch, ${i === PAGES.length - 1 ? 'letzte Seite' : `Seite ${i + 1}`}`, text }));

export const CHAIN_VISION = talk('vision_chain', { needs: ['boss_chain_father', 'boss_chain_daughter'], title: 'Zwei Brüder' }, {
  a: { text: 'Der Splitter im Feuer zeigt euch eine Schmiede vor hundert Jahren. Zwei Brüder stehen sich gegenüber. Der eine hat seinen Mantel an, der andere hält noch den Hammer.', options: [['Wer sind die beiden?', 'who']] },
  who: { text: 'Der im Mantel ist Brannocs Urgroßvater. Er sagt: „Komm mit, Arnulf. Das ist nicht richtig.“ Arnulf schüttelt den Kopf. Hinter ihm steht seine Tochter Frauke und sieht von einem zum anderen.', options: [['Haben sie sich je wiedergesehen?', 'end']] },
  end: { text: 'Nein. Aber der eine hat sein Leben lang Briefe geschrieben, hundert Stück, und unter jeden das Zeichen der Familie gesetzt: Hammer und Sonne. Heute hängt es oben am Nagel und unten über Brannocs Tür.', options: [['Aufstehen.']] },
});

/** Gleich nach dem ersten Sieg über Arnulf: Er liest die Briefe, und zum ersten Mal sieht man über den Nebel. */
export const CHAIN_TRUTH = talk('chain_truth', { title: 'Auf dem großen Nagel' }, {
  letter: { who: 'Arnulf', sound: 'chain_father', tone: 'sad', text: '„Lieber Arnulf, die Sonne bleibt von allein oben. Komm heim.“ Das hat er mir hundertmal geschrieben? Und ich dachte, er hat mich vergessen!', options: [['Er hat nie aufgehört zu schreiben.', 'bread']] },
  bread: { who: 'Brannoc', sound: 'brannoc', tone: 'neutral', text: 'Hier. Käse und Zwiebel. Mein Urgroßvater hat das auch so gegessen. Ich bin Brannoc. Du bist … also, wir sind verwandt.', options: [['Setzt euch zusammen hin.', 'view']] },
  view: { who: '', text: 'Der Himmel wird langsam hell, und Frauke sieht unruhig nach Osten. Zum ersten Mal seht ihr das ganze Land von oben: die Wälder, Valtheris, den verschneiten Pass. Dahinter liegt nichts als Nebel, bis zum Rand der Welt.', options: [['Und was ist hinter dem Nebel?', 'lights']] },
  lights: { who: 'Frauke', sound: 'chain_daughter', tone: 'surprised', text: 'Seht ihr das auch? Draußen über dem Nebel brennen Lichter! Vater sagt, das sind Sterne. Aber Sterne gehen nicht einzeln aus, wenn es spät wird.', options: [['Da draußen ist jemand.', 'end']] },
  end: { who: 'Arnulf', sound: 'chain_father', tone: 'happy', text: 'Bleibt die Sonne gleich von allein oben, haben wir tagsüber frei. Nachts zieht uns die Kette noch an den Amboss, solange der Nagel hält. Kommt wieder herauf und löst Glieder. Dann haben wir früher Feierabend.', options: [['Wir kommen wieder, Arnulf.']] },
});
