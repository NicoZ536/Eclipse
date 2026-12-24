/** Worte von Albrecht und Mechthild, den Bossen im Land im Morgen. Eingehängt in ./bossLines. */
import type { Tone } from '../../contracts/sim';
import type { BossLine, BossMoments } from './bossLines';
const l = (tone: Tone, text: string): BossLine => ({ text, tone });
export const MORNING_LINES: Record<'house_steward' | 'cloth_weaver', { first: BossMoments; again: BossMoments }> = {
  house_steward: {
    first: {
      intro: [l('threat', 'Ich bin Albrecht, der Haushofmeister von Fürst Karhaz. In diesem Haus bleiben die Läden zu. Macht sie sofort wieder zu!')],
      phase2: [l('angry', 'Im Dunkeln weiß ich nicht mehr, was ich getan habe. Lasst mir das bitte!')],
      phase3: [l('hurt', 'Es hat geschneit, und ich habe gesagt: Fahrt los, das Wetter hält! Linn, die kleine Tochter des Fürsten, ist in diesem Schlitten erfroren!')],
      death: [l('sad', 'Es war mein Fehler. Jetzt habe ich es endlich gesagt. Lasst die Fenster offen, ich möchte in der Sonne sitzen.')],
    },
    again: {
      intro: [l('sad', 'Die Kette der Sonne hat mich geweckt, und schon mache ich wieder die Läden zu. Öffnet sie, sobald ich wegsehe!'), l('threat', 'Ihr seid zurück. Ich muss die Fenster schließen, die Kette zwingt mich. Haltet mich auf!')],
      phase2: [l('surprised', 'Gleich reiße ich den Vorhang an mich! Lauft schnell weg von mir!')],
      phase3: [l('hurt', 'Ich sehe nichts mehr und schlage um mich! Haltet Abstand und öffnet die letzten Fenster!')],
      death: [l('happy', 'Danke. Heute ist es ein besonders schöner Morgen.'), l('sad', 'Ich denke jeden Tag an Linn. In der Sonne tut es weniger weh.')],
    },
  },
  cloth_weaver: {
    first: {
      intro: [l('threat', 'Ich bin Mechthild, die Weberin. Wer ins Licht kommt, verschwindet für immer, hat Albrecht gesagt. Also lasst meine Tücher hängen!')],
      phase2: [l('angry', 'Ihr reißt alles herunter! Ich beschütze die Toten doch nur!')], phase3: [],
      death: [l('surprised', 'Das Licht tut ja gar nicht weh. Man wird nur müde. Albrecht hat mich angelogen!')],
    },
    again: {
      intro: [l('sad', 'Ich weiß, dass das Licht niemandem schadet. Aber die Kette lässt mich wieder weben. Reißt die Tücher herunter!'), l('threat', 'Kaum ist es Nacht, muss ich neue Tücher aufhängen. Lockt mich ins Licht, dann werde ich schwach!')],
      phase2: [l('surprised', 'Achtung, jetzt spanne ich Fäden über den Boden! Tretet nicht darauf!')], phase3: [],
      death: [l('happy', 'So warm. Heute webe ich nichts mehr.')],
    },
  },
};
