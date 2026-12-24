/** Worte der vier Bosse im Nebelmeer. Eingehängt in ./bossLines. */
import { UNDERCITY_READY } from '../stages';
import type { SeaBossId } from '../../contracts/ids';
import type { Tone } from '../../contracts/sim';
import type { BossLine, BossMoments } from './bossLines';
const l = (tone: Tone, text: string): BossLine => ({ text, tone });
export const SEA_LINES: Record<SeaBossId | 'fleet_captain', { first: BossMoments; again: BossMoments }> = {
  net_master: {
    first: {
      intro: [l('threat', 'Ich bin Sönke. Hier fährt keiner mehr hinaus! Meine zwei Söhne sind draußen geblieben, und das passiert mir nicht noch einmal!')],
      phase2: [l('angry', 'Haltet still! Im Netz ist noch nie jemand ertrunken!')], phase3: [],
      death: [l('sad', 'Meine Söhne kommen nicht wieder, egal wie viele Netze ich spanne. Zündet das Feuer an. Vielleicht sieht es jemand, der noch draußen ist.')],
    },
    again: {
      intro: [l('sad', 'Die Kette der Sonne hat mich geweckt, und schon habe ich wieder ein Netz in der Hand. Passt auf euch auf!'), l('threat', 'Ihr wollt wieder hinaus aufs Meer? Dann müsst ihr an meinen Netzen vorbei!')],
      phase2: [l('surprised', 'Jetzt hole ich alle Netze auf einmal ein! Sucht die Lücke!')], phase3: [],
      death: [l('happy', 'Danke. Und wenn ihr hinausfahrt, dann kommt bitte wieder.')],
    },
  },
  fog_ringer: {
    first: {
      intro: [l('threat', 'Ich bin Gesche, und ich läute die Nebelglocke. Wenn ich aufhöre, laufen die Schiffe auf die Felsen. Also lasst mich läuten!')],
      phase2: [l('angry', 'Es liegen so viele Schiffe am Riff! Ich muss lauter läuten, viel lauter!')], phase3: [],
      death: [l('sad', 'Die Schiffe sind wegen meiner Glocke gekommen? Dann muss sie still sein. Ein Feuer lockt niemanden auf die Felsen. Zündet es an.')],
    },
    again: {
      intro: [l('sad', 'Ich weiß, dass meine Glocke die Schiffe in die Irre führt. Aber die Kette zwingt mich zu läuten. Haltet mich auf!'), l('threat', 'Es ist wieder neblig, und ich muss wieder läuten. Stellt euch hinter die Felsen, dort ist es leise!')],
      phase2: [l('surprised', 'Hört ihr das? Jetzt klingen auch die Felsen!')], phase3: [],
      death: [l('happy', 'Danke. So schön still war es hier lange nicht.')],
    },
  },
  wreck_bosun: {
    first: {
      intro: [l('threat', 'Befehl von Kapitänin Runa: Jedes Boot wird zerlegt, damit keiner zurückfährt! Ich bin Harm, der Bootsmann. Und wo steht euer Boot?')],
      phase2: [l('angry', 'Befehl ist Befehl! Den hat mir in hundert Jahren keiner aufgehoben!')], phase3: [],
      death: [l('sad', 'Die Küste ist wieder sicher? Dann war der Befehl ja längst vorbei. Es tut mir leid um die vielen schönen Boote.')],
    },
    again: {
      intro: [l('sad', 'Ich will kein Boot mehr zerlegen, aber die Kette der Sonne drückt mir die Axt in die Hand. Los, haltet mich auf!'), l('threat', 'Ihr schon wieder, und wieder mit einem heilen Boot! Das kann ich so nicht lassen!')],
      phase2: [l('surprised', 'Achtung, Masten fallen!')], phase3: [],
      death: [l('happy', 'Danke. Und euer Boot ist gut gebaut. Das bleibt heil.')],
    },
  },
  fleet_captain: {
    first: {
      intro: [l('threat', 'Ich bin Kapitänin Runa. Ich habe versprochen, diese Leute nie zu den Toten zurückzubringen. Wer sie heimholen will, muss an mir vorbei!')],
      phase2: [l('angry', 'Spürt ihr, wie das Deck schwankt? Mein Schiff ist nie gesunken, und mein Wort gilt auch noch!')],
      phase3: [l('hurt', 'Ihr habt Feuer gemacht. Das heißt: Die Küste ist sicher. Aber was, wenn ihr lügt? Nebel, komm her und versteck uns!')],
      death: [l('happy', UNDERCITY_READY ? 'Da drüben geht wirklich die Sonne auf. Dann habe ich mein Wort gehalten! Nehmt den Schlüssel zur Unterstadt und bringt meine Leute heim.' : 'Da drüben geht wirklich die Sonne auf. Dann habe ich mein Wort gehalten! Bringt meine Leute heim, bitte.')],
    },
    again: {
      intro: [l('sad', 'Die Küste ist sicher, das weiß ich jetzt. Aber die Kette der Sonne stellt mich wieder ans Steuer. Zieht eure Waffen!'), l('threat', 'Ihr seid zurück an Bord. Die Kette hat meine Mannschaft geweckt, und mich mit ihr. Macht euch bereit!')],
      phase2: [l('surprised', 'Haltet euch fest, das Deck kippt!')],
      phase3: [l('hurt', 'Der Nebel gehorcht mir nicht mehr! Bleibt an den Lichtern!')],
      death: [l('happy', 'Danke. Von hier oben sieht man den Morgen am besten.'), l('happy', 'Gut gekämpft. Grüßt mir die Leute auf Heringsholm.')],
    },
  },
};
