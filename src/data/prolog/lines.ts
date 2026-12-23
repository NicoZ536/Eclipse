/** Worte der ersten Mission. Regeln: docs/GESCHICHTE.md. Aldric spricht knapp und pflichtbewusst, Ilvara weiß alles besser. */
import type { CompanionId } from '../../contracts/ids';
import type { TalkLine } from '../story/types';

export type LineId =
  | 'road' | 'road2' | 'crates' | 'crates2' | 'first' | 'firstDone' | 'shield' | 'shieldHint' | 'shieldDone' | 'hollow' | 'hollowHint' | 'hollowDone' | 'bridge' | 'bridgeDone'
  | 'inn' | 'innChest' | 'innWeapon' | 'innLever' | 'yard' | 'yardDone' | 'shrine' | 'shrineDone' | 'ambush' | 'ambushDown' | 'ambushUp' | 'cross' | 'crossFire' | 'cache'
  | 'block' | 'blockWave' | 'blockChief' | 'blockUlt' | 'many' | 'manyDown' | 'manyLast' | 'fallen' | 'potion' | 'again';
type Lines = Record<LineId, TalkLine>;

const ALDRIC: Lines = {
  road: { tone: 'neutral', text: 'Komm, bleib auf der Straße. Zum Rasthaus ist es nicht mehr weit.' },
  road2: { tone: 'think', text: 'Hier war schon lange niemand mehr. Halt die Waffe bereit.' },
  crates: { tone: 'neutral', text: 'Der Karren versperrt die Straße. Schlag die Kisten kaputt, dann kommen wir durch.' },
  crates2: { tone: 'neutral', text: 'Geh zur Seite, ich mache das.' },
  first: { tone: 'threat', text: 'Ein Verlorener! Es ist nur einer. Den schaffst du allein, ich passe hinten auf.' },
  firstDone: { tone: 'happy', text: 'Gut gemacht. Aber wo einer ist, sind meistens noch mehr.' },
  shield: { tone: 'threat', text: 'Der hat einen Schild. Normale Schläge hält er damit einfach ab.' },
  shieldHint: { tone: 'neutral', text: 'Hol weit aus und schlag richtig fest zu, dann fällt der Schild!' },
  shieldDone: { tone: 'happy', text: 'So geht das. Kein Schild hält ewig.' },
  hollow: { tone: 'surprised', text: 'Vorsicht, das Wegkreuz fällt um! Und da kommt ein ganz Großer!' },
  hollowHint: { tone: 'angry', text: 'Bleib nicht stehen, wenn er ausholt! Weg da!' },
  hollowDone: { tone: 'hurt', text: 'Puh! Den hätte ich mit meinem Schild nicht aufhalten können.' },
  bridge: { tone: 'threat', text: 'Schützen auf der anderen Seite! Deckung hoch, wenn sie schießen, dann rüber!' },
  bridgeDone: { tone: 'neutral', text: 'Die Brücke ist frei. Dahinten sehe ich das Rasthaus.' },
  inn: { tone: 'happy', text: 'Das Rasthaus! Hier ruhen wir kurz aus. Im Brunnen ist sogar noch Wasser.' },
  innChest: { tone: 'think', text: 'Da steht eine Truhe. Sieh nach, ob wir etwas davon brauchen können.' },
  innWeapon: { tone: 'happy', text: 'Die ist besser als deine. Nimm sie.' },
  innLever: { tone: 'neutral', text: 'Die Straße geht hinter dem Tor weiter. Der Hebel daneben macht es auf.' },
  yard: { tone: 'surprised', text: 'Sechs auf einmal, ganz dicht beieinander! Zeig, was du kannst!' },
  yardDone: { tone: 'laugh', text: 'Alle sechs auf einmal! Das glaubt mir zu Hause keiner.' },
  shrine: { tone: 'think', text: 'Ein Schrein der alten Sonnenhüter. Leg ruhig die Hand darauf.' },
  shrineDone: { tone: 'surprised', text: 'Du leuchtest ja! So etwas habe ich noch nie gesehen.' },
  ambush: { tone: 'hurt', text: 'Der Baum! Ah, mein Bein! Pass auf, sie kommen!' },
  ambushDown: { tone: 'hurt', text: 'Ich komme nicht allein hoch. Hilf mir auf!' },
  ambushUp: { tone: 'happy', text: 'Danke. Beim nächsten Mal ziehe ich dich hoch.' },
  cross: { tone: 'neutral', text: 'Ein Lagerfeuer, und es brennt noch. Ruh dich aus. Die Straße geht oben weiter.' },
  crossFire: { tone: 'happy', text: 'Das hat gutgetan. Gehen wir weiter.' },
  cache: { tone: 'surprised', text: 'Da hat jemand Vorräte versteckt! Die braucht hier keiner mehr.' },
  block: { tone: 'think', text: 'Die Straße ist versperrt. Das haben Verlorene gebaut. Das ist eine Falle!' },
  blockWave: { tone: 'threat', text: 'Noch mehr! Rücken an Rücken!' },
  blockChief: { tone: 'surprised', text: 'Den kenne ich. Der hat früher Reisende auf dieser Straße gefahren!' },
  blockUlt: { tone: 'angry', text: 'Jetzt gib alles, was du hast!' },
  many: { tone: 'surprised', text: 'Hörst du das? Das sind Dutzende. Sie kommen von allen Seiten!' },
  manyDown: { tone: 'hurt', text: 'Es sind zu viele. Ich kann nicht mehr!' },
  manyLast: { tone: 'surprised', text: 'Da kommt ein Licht die Straße herunter!' },
  fallen: { tone: 'neutral', text: 'Ich hab dich. Weiter.' },
  potion: { tone: 'angry', text: 'Du blutest! Trink einen Heiltrank!' },
  again: { tone: 'think', text: 'Die Truhe ist leer. Klar, die hast du ja schon ausgeräumt.' },
};
const ILVARA: Lines = {
  road: { tone: 'neutral', text: 'Bleib auf der Straße. Laut meiner Karte kommt bald ein Rasthaus.' },
  road2: { tone: 'think', text: 'Hier ist seit Monaten kein Wagen mehr gefahren. Das gefällt mir gar nicht.' },
  crates: { tone: 'neutral', text: 'Da liegt ein Karren mitten auf der Straße. Schlag die Kisten kaputt, das geht am schnellsten.' },
  crates2: { tone: 'angry', text: 'Geh zur Seite, sonst stehen wir morgen noch hier.' },
  first: { tone: 'surprised', text: 'Ein Verlorener! Es ist nur einer, den schaffst du allein.' },
  firstDone: { tone: 'happy', text: 'Sehr ordentlich. Verlorene sind selten allein, also bleib wachsam.' },
  shield: { tone: 'think', text: 'Er hat einen Schild. Normale Schläge prallen daran ab, das siehst du ja.' },
  shieldHint: { tone: 'angry', text: 'Hol weit aus und schlag richtig fest zu! Dann fällt der Schild!' },
  shieldDone: { tone: 'happy', text: 'Genau so habe ich mir das vorgestellt.' },
  hollow: { tone: 'surprised', text: 'Das Wegkreuz kippt um! Und da kommt ein besonders Großer!' },
  hollowHint: { tone: 'angry', text: 'Er holt aus! Weg da, nicht stehen bleiben!' },
  hollowDone: { tone: 'happy', text: 'Wer so langsam ausholt, darf sich nicht wundern.' },
  bridge: { tone: 'surprised', text: 'Schützen am anderen Ufer! Deckung hoch, wenn sie schießen, dann laufen wir!' },
  bridgeDone: { tone: 'happy', text: 'Die Brücke ist frei. Und da drüben ist das Rasthaus, wie ich gesagt habe.' },
  inn: { tone: 'happy', text: 'Das Rasthaus! Einen Wirt gibt es nicht mehr, aber im Brunnen ist noch Wasser.' },
  innChest: { tone: 'think', text: 'Da steht eine Truhe. Mach sie auf, ich bin neugierig.' },
  innWeapon: { tone: 'happy', text: 'Die ist besser als deine. Nimm sie.' },
  innLever: { tone: 'neutral', text: 'Die Straße geht hinter dem Tor weiter. Der Hebel daneben macht es auf.' },
  yard: { tone: 'surprised', text: 'Sechs auf einmal, ganz dicht beieinander! Besser kannst du sie nicht treffen!' },
  yardDone: { tone: 'laugh', text: 'Alle sechs auf einmal! Ich habe mitgezählt.' },
  shrine: { tone: 'think', text: 'Ein Schrein der Sonnenhüter! Berühr ihn ruhig, ich glaube, dir passiert nichts.' },
  shrineDone: { tone: 'surprised', text: 'Er hat dir wirklich Kraft gegeben! Das steht in keinem meiner Bücher.' },
  ambush: { tone: 'hurt', text: 'Der Baum! Au, mein Bein! Pass auf, sie kommen!' },
  ambushDown: { tone: 'hurt', text: 'Ich komme nicht allein hoch. Hilf mir bitte auf!' },
  ambushUp: { tone: 'happy', text: 'Danke. Den Baum hätte ich sehen müssen.' },
  cross: { tone: 'neutral', text: 'Das Feuer brennt noch. Ruh dich aus. Die Straße geht oben weiter, der andere Weg ist kurz.' },
  crossFire: { tone: 'happy', text: 'Das war schön warm. Gehen wir weiter!' },
  cache: { tone: 'happy', text: 'Wusste ich es doch! Hier hat jemand Vorräte versteckt.' },
  block: { tone: 'think', text: 'Verlorene haben die Straße mit Karren versperrt. Das ist eine Falle!' },
  blockWave: { tone: 'threat', text: 'Es kommen noch mehr! Bleib dicht bei mir!' },
  blockChief: { tone: 'surprised', text: 'Der trägt eine Kutscherjacke. Er hat früher Reisende auf dieser Straße gefahren!' },
  blockUlt: { tone: 'angry', text: 'Worauf wartest du? Gib alles, was du hast!' },
  many: { tone: 'surprised', text: 'Hörst du das? Das sind Dutzende. Sie kommen von allen Seiten!' },
  manyDown: { tone: 'hurt', text: 'Es sind zu viele. Ich kann nicht mehr!' },
  manyLast: { tone: 'surprised', text: 'Da kommt ein Licht die Straße herunter!' },
  fallen: { tone: 'neutral', text: 'Ich hab dich. Weiter, und diesmal etwas vorsichtiger.' },
  potion: { tone: 'surprised', text: 'Du hast kaum noch Leben! Trink einen Heiltrank!' },
  again: { tone: 'think', text: 'Die Truhe ist leer. Du warst ja auch schon einmal hier.' },
};
/** Andere Begleiter gehen in der ersten Mission nicht mit; Aldrics Worte passen im Zweifel. */
export const prologLines = (mate: string | undefined): Lines => (mate === ('c_arcanist' satisfies CompanionId) ? ILVARA : ALDRIC);

/** Der Karrenführer: früher Kutscher auf dieser Straße */
export const CHIEF = {
  intro: { tone: 'threat', text: 'Dreißig Jahre bin ich diese Straße gefahren. Hier kommt keiner mehr durch!' } as TalkLine,
  ram: { tone: 'threat', text: 'Aus dem Weg!' } as TalkLine,
  death: { tone: 'sad', text: 'So müde … Lass mich endlich absteigen.' } as TalkLine,
};
/** Aufgabe am Bildrand */
export const GOALS = {
  road: 'Folge der Straße zum Rasthaus', crates: 'Schaffe die Kisten aus dem Weg', first: 'Besiege den Verlorenen', shield: 'Besiege den Schildträger', hollow: 'Besiege den großen Verlorenen',
  bridge: 'Besiege die Schützen am anderen Ufer', inn: 'Öffne das Tor zum Hof', yard: 'Besiege alle Verlorenen im Hof', shrine: 'Folge der Straße', ambush: 'Besiege die Angreifer', help: 'Hilf {mate} auf',
  cross: 'Folge der Straße nach oben', block: 'Überlebe an der Straßensperre', chief: 'Besiege den Karrenführer', many: 'Halte durch',
} as const;
