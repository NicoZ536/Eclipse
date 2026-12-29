/** Die Frostkrone nach dem Ende: wer um den nächsten Schritt bittet und was der letzte geändert hat. Nur mit eingeschalteter Etappe 1 (./index). Nach Edda übernehmen die Gespräche in data/npcs/frost. */
import { adoptedFlag, doneFlag, dueFlag } from '../../chapters/flags';
import { BOSS_FLAG as B, talk, type TalkLine } from '../types';
import type { ChapterTalks } from './index';

const done = (step: string) => doneFlag(`frost_${step}`), open = (step: string) => `open_frost_${step}`, due = (step: string) => dueFlag(`frost_${step}`);
/** Wer Edda vor diesem Kapitel besiegt hat, hört nichts über Schritte, die er nie gegangen ist. */
const old = adoptedFlag('frostcrown');
export const frostcrown: ChapterTalks = {
  veyra: [
    talk('talk_veyra_frost_flags', { needs: [due('flags'), 'talk_veyra_frostway'], until: [done('flags'), B.nurse, old] }, {
      a: { tone: 'think', text: 'Meine Boten hatten den Weg zur Burg mit drei Fahnen markiert. Heute früh war keine mehr zu sehen. Der Schnee hat sie einfach umgeworfen.', options: [['Kommt man ohne sie nicht hinauf?', 'lost']] },
      lost: { tone: 'neutral', text: 'Hinauf schon. Aber nicht wieder herunter, und das ist mir wichtiger. Stellt sie bitte wieder auf. Und lauft von Feuer zu Feuer, dann friert ihr nicht.', options: [['Drei Fahnen. Machen wir.']] },
    }),
    talk('talk_veyra_frost_last', { needs: [done('sled')], until: [B.nurse, old] }, {
      a: { tone: 'surprised', text: 'Meine Boten sagen, oben im Schlittenhof steht Linns Schlitten, und eine alte Frau geht immer wieder um ihn herum. Sie hat die Decke glatt gestrichen.', options: [['Das ist Edda. Hat sie aufgehört?', 'fire']] },
      fire: { tone: 'sad', text: 'Nein. Der Schlitten ist da, aber er ist leer, und jetzt sucht sie Linn erst recht. Sie nimmt wieder jedes Feuer. Geht zu ihr und haltet eure Feuer am Brennen, bis sie es glaubt: Sie darf aufhören.', options: [['Wir gehen zu ihr.']] },
    }),
  ],
  talla: [
    talk('talk_talla_frost_pass', { needs: [done('flags')], until: [done('pass'), B.nurse, old] }, {
      a: { tone: 'laugh', text: 'Habt ihr es gehört? Auf dem Pass steht ein Toter mit einer Schneeschaufel und schiebt jeden den Berg hinunter! Gestern einen Bauern, samt Esel!', options: [['Ist jemand verletzt?', 'who']] },
      who: { tone: 'neutral', text: 'Nur der Stolz vom Esel. Der Tote heißt Halvar, er war Linns Kutscher. Er sperrt die Straße mit drei Schneewällen, damit sie frei bleibt. Ja, ich weiß. Erklärt ihm das mal!', options: [['Wir versuchen es.', 'tip']] },
      tip: { tone: 'happy', text: 'Und wenn er nicht zuhört: Lasst ihn rennen! Mit so einer Schaufel vor der Nase sieht keiner, wohin er läuft.', options: [['Guter Rat, Talla.']] },
    }),
    talk('talk_talla_frost_cow', { needs: [done('gate')], until: [B.nurse, old] }, {
      a: { tone: 'think', text: 'Die Schaufler aus dem Tal fragen, ob sie bald nach Hause dürfen. Sie schaufeln den ganzen Tag, und nachts schneit es alles wieder zu.', options: [['Bald. Edda wartet nur noch auf jemanden.', 'wait']] },
      wait: { tone: 'happy', text: 'Dann sage ich ihnen: noch ein paar Tage, und Suppe gibt es umsonst. Für Suppe schaufeln die auch den ganzen Berg weg!', options: [['Halt sie bei Laune.']] },
    }),
  ],
  brannoc: [
    talk('talk_brannoc_frost_gate', { needs: [done('pass')], until: [done('gate'), B.nurse, old] }, {
      a: { tone: 'think', text: 'Ihr steht also vor dem Burgtor, und es ist zu. Das Schloss ist von meinem Urgroßvater. Da kommt niemand durch, auch ihr nicht.', options: [['Du könntest es doch aufbrechen.', 'key']] },
      key: { tone: 'neutral', text: 'Könnte ich nicht. Er war besser als ich. Aber es gibt einen Schlüssel, und den hat der Torwächter am Gürtel. Er ist tot und dreht trotzdem jeden Abend seine Runde.', options: [['Dann holen wir uns den Schlüssel.']] },
    }),
    talk('talk_brannoc_frost_sled', { needs: [done('things')], until: [done('sled'), B.nurse, old] }, {
      a: { tone: 'think', text: 'Edda wartet auf einen Schlitten. Seit hundert Jahren. Ich habe einen. Er steht draußen unter meinem Vordach.', options: [['Linns kleinen Schlitten?', 'stove']] },
      stove: { tone: 'neutral', text: 'Ja. Linns Sachen sind schon drauf, und hinten ein Ofen. Einer zieht am Seil, die anderen schieben und schauen sich um. Bleibt neben dem Ofen, wenn der Sturm kommt, und legt Holz nach.', options: [['Und wenn der Ofen ausgeht?', 'out'], ['Dann bringen wir ihn hinauf.']] },
      out: { tone: 'happy', text: 'Dann zündet ihr ihn wieder an. Ist nur ein Ofen. Der Schlitten ist wichtiger. Einmal soll er ankommen.', options: [['Diesmal kommt er an.']] },
    }),
    talk('talk_brannoc_frost_back', { needs: [doneFlag('frost_sled'), B.nurse], until: old, later: 'talk_brannoc_frost' }, {
      a: { tone: 'think', text: 'Der Schlitten steht jetzt oben im Hof. Ich wollte ihn erst zurückholen. Dann habe ich es gelassen.', options: [['Warum?', 'why']] },
      why: { tone: 'happy', text: 'Weil er dort hingehört. Für die Kinder hier baue ich neue. Drei Stück. Corvin will einen vierten, für sich. Den baue ich größer.', options: [['Viel größer, Brannoc.']] },
    }),
  ],
  maera: [
    talk('talk_maera_frost_things', { needs: [done('gate')], until: [done('things'), B.nurse, old] }, {
      a: { tone: 'think', text: 'Letzte Nacht habe ich Edda gehört. Sie redet mit niemandem, aber sie singt. Immer dasselbe Lied, und immer nur die erste Strophe.', options: [['Können wir mit ihr reden?', 'hear']] },
      hear: { tone: 'sad', text: 'Sie hört nur noch auf Linn. Aber in der Burg gibt es ein Kinderzimmer, dort liegen noch Linns Sachen. Bringt sie mir nicht. Bringt sie Edda, dann schaut sie euch wenigstens an.', options: [['Wir holen sie.']] },
    }),
  ],
  ysolde: [
    talk('talk_ysolde_frost_ledger', { needs: [open('guestbook')], until: [B.nurse, old] }, {
      a: { tone: 'happy', text: 'In der Winterburg gibt es ein Burgbuch! Jeder Gast steht darin, mit Datum, Gepäck und Lieblingssuppe. Ich habe ganz schlecht geschlafen, seit ich das weiß.', options: [['Und du willst es haben.', 'come']] },
      come: { tone: 'think', text: 'Ich will wissen, wer damals im Schlitten erwartet wurde. Leider weiß nur ich, wie so ein Buch aussieht. Also komme ich mit. Ich habe schon zwei Paar Socken an!', options: [['Zieh noch ein drittes an.']] },
    }),
    talk('talk_ysolde_frost_reading', { needs: [done('guestbook')], until: [B.nurse, old] }, {
      a: { tone: 'triumph', text: 'Ich fange ganz vorn an und bin schon auf Seite zweihundert! Fast alle Gäste waren Onkel. Karhaz hatte sehr viele Onkel, und alle mochten Erbsensuppe.', options: [['Und der Schlitten?', 'later']] },
      later: { tone: 'happy', text: 'Linn war der letzte Eintrag, den kennt ihr ja. Wer mit ihr im Schlitten saß, steht woanders. Wenn ihr bei Edda wart, bin ich durch. Dann erzähle ich euch alles, auch das mit der Suppe.', options: [['Wir freuen uns drauf. Glaube ich.']] },
    }),
  ],
  corvin: [
    talk('talk_corvin_frost_road', { needs: [done('pass')], until: [B.nurse, old] }, {
      a: { tone: 'happy', text: 'Die Passstraße ist frei! Wisst ihr, was das heißt? Handel! Handschuhe hinauf, Eis herunter, und an beidem verdiene ich.', options: [['Wer kauft denn Eis?', 'summer']] },
      summer: { tone: 'think', text: 'Bald jeder. Es wird Sommer, und zwar der erste seit hundert Jahren. Keiner hier weiß, wie warm das wird. Ich auch nicht. Aber ich habe ein gutes Gefühl.', options: [['Das hast du immer, Corvin.']] },
    }),
  ],
};
/** Alltagszeilen, solange das Kapitel läuft: was man im Hof vom Pass merkt */
export const frostcrownIdle: Record<string, TalkLine[]> = {
  veyra: [
    { needs: [due('flags')], tone: 'neutral', text: 'Stellt die drei Fahnen auf dem Pass wieder auf, dann findet ihr auch wieder nach Hause.' },
    { needs: [due('pass')], tone: 'neutral', text: 'Auf der Passstraße steht Halvar mit seiner Schaufel. An ihm müsst ihr vorbei, sonst kommt ihr nicht zur Burg.' },
    { needs: [due('gate')], tone: 'neutral', text: 'Das Burgtor ist zu. Den Schlüssel hat der Torwächter, und der dreht dort oben seine Runden.' },
    { needs: [due('things')], tone: 'neutral', text: 'Das Burgtor ist offen. Holt Linns Sachen aus dem Kinderzimmer, sagt Maera, dann hört Edda euch zu.' },
    { needs: [due('sled')], tone: 'neutral', text: 'Linns Schlitten ist beladen, und der Ofen brennt. Zieht ihn hinauf zum Schlittenhof und bleibt dicht bei ihm.' },
    { needs: [due('edda')], tone: 'sad', text: 'Edda ist im Schlittenhof und wartet neben dem leeren Schlitten. Geht zu ihr.' },
    { needs: [done('flags')], until: [B.nurse, old], tone: 'happy', text: 'Bei gutem Wetter sieht man eure Fahnen von hier aus. Drei kleine Punkte. Ich zähle sie jeden Morgen.' },
  ],
  talla: [{ needs: [done('pass')], until: [B.nurse, old], tone: 'laugh', text: 'Der Esel geht wieder über den Pass! Aber er schaut sich bei jeder Schaufel zweimal um.' }],
  brannoc: [{ needs: [done('sled')], until: [B.nurse, old], tone: 'think', text: 'Unter meinem Vordach ist jetzt ein leerer Platz. Sieht komisch aus. Ist aber gut so.' }],
  maera: [{ needs: [done('things')], until: [B.nurse, old], tone: 'neutral', text: 'Edda hat letzte Nacht die zweite Strophe gesungen. Ich wusste gar nicht, dass es eine gibt.' }],
  corvin: [{ needs: [done('gate')], until: [B.nurse, old], tone: 'think', text: 'Eine Burg, die hundert Jahre abgeschlossen war. Ich sage nur: Fundsachen. Nein? Gut, dann eben nicht.' }],
};
