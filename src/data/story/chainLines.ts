/** Worte von Arnulf und Frauke, den Schmieden oben an der Kette. Eingehängt in ./bossLines. */
import type { SmithId } from '../../contracts/ids';
import type { Tone } from '../../contracts/sim';
import type { BossLine, BossMoments } from './bossLines';
const l = (tone: Tone, text: string): BossLine => ({ text, tone });
export const CHAIN_LINES: Record<SmithId, { first: BossMoments; again: BossMoments }> = {
  chain_daughter: {
    first: {
      intro: [l('angry', 'Ich bin Frauke, die Schmiedin. Hört auf, die Glieder zu lösen! Wenn die Kette reißt, fällt die Sonne auf das Land!')],
      phase2: [l('threat', 'Ihr wollt nicht hören? Dann ziehe ich euch von der Kette! Haltet euch lieber fest!')],
      phase3: [l('hurt', 'Ich mache doch nur, was mein Vater mir beigebracht hat!')],
      death: [l('surprised', 'Das Glied ist offen, und die Sonne fällt nicht? Das muss ich meinem Vater sagen.')],
    },
    again: {
      intro: [l('sad', 'Ihr schon wieder! Ich weiß ja, dass ihr recht habt. Aber nachts zieht mich die Kette an den Amboss.'), l('neutral', 'Tagsüber schlafe ich jetzt aus. Aber nachts muss ich schmieden, ob ich will oder nicht. Haltet mich auf!')],
      phase2: [l('surprised', 'Gleich ziehe ich an der Kette! Stellt euch an die Ringe!')],
      phase3: [l('hurt', 'Weiter, gleich habt ihr es geschafft!')],
      death: [l('happy', 'Danke. Dann gehe ich heute früher schlafen.'), l('laugh', 'Gut gemacht! Grüßt mir den Brannoc.')],
    },
  },
  chain_father: {
    first: {
      intro: [l('threat', 'Ich bin Arnulf. Mein Bruder ist damals gegangen, ich bin geblieben. Einer muss die Sonne ja festhalten!')],
      phase2: [l('angry', 'Fürst Karhaz hat es mir selbst gesagt: Ohne Kette stürzt sie ab und verbrennt alle!')],
      phase3: [l('hurt', 'Hundert Jahre habe ich gehämmert. Das kann nicht umsonst gewesen sein!')],
      death: [l('sad', 'Der Hammer liegt still, und sie fällt nicht. Karhaz hat uns angelogen, und mein Bruder hat es gewusst.')],
    },
    again: {
      intro: [l('sad', 'Setzen würde ich mich gern. Aber nachts hebt die Kette meinen Arm, und dann schlägt der Hammer zu.'), l('neutral', 'Da seid ihr ja. Macht es kurz, ich habe morgen frei.')],
      phase2: [l('surprised', 'Achtung, ich ziehe die Kette an! Wer einen Ring hat, bleibt stehen!')],
      phase3: [l('hurt', 'Noch ein paar Schläge, dann lasse ich los!')],
      death: [l('happy', 'So ist es gut. Der Hammer darf jetzt liegen bleiben.'), l('happy', 'Feierabend. Das Wort hat mir hundert Jahre lang gefehlt.')],
    },
  },
};
