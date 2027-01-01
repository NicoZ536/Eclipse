/** Fundstücke und Bild im Feuer zur Unterstadt. Eingehängt in data/lore und data/story/visions. */
import type { LoreDef } from '../lore';
import { MORNING_READY } from '../stages';
import { BOSS_FLAG as B, talk } from './types';

/** Gretas Backbuch: der Reihe nach, was hinter der Kellertür geschah. */
const PAGES: string[] = [
  'Karhaz’ Soldaten sind in Valtheris. Die meisten sind schon durch die Keller geflohen. Wir kamen zu spät, aber Wenzel, der Ausrufer, sagt: Bleibt im tiefen Keller, da ist es sicher. Wir sind sechzig Leute.\n\nGreta, Bäckerin',
  'Oben ist es still geworden. Heute wollte mein Mann nachsehen, aber die Kellertür ist abgeschlossen. Von außen. Bestimmt nur ein Versehen, morgen kommt jemand.\n\nGreta, Bäckerin',
  'Es ist niemand gekommen. Wir haben gerufen und geklopft, bis uns die Hände wehtaten. Ich backe jetzt für alle. Mehl haben wir für zwei Monate.\n\nGreta, Bäckerin',
  'Die Kerzen gehen zur Neige. Wir brennen nur noch eine am Tag, zum Essen. Ich läute dann mit meiner Handglocke, damit jeder im Dunkeln den Tisch findet.\n\nGreta, Bäckerin',
  'Heute Nacht kam jemand durch die Tür herein: Osric vom Rat. Er hat einen zweiten Schlüssel in der Hand. Er hat uns alles gesagt und geweint. Dann hat er sich vor die Tür gestellt und niemanden vorbeigelassen.\n\nGreta, Bäckerin',
  'Die Männer graben Gänge, weil Osric die Tür nicht aufmacht. Sie sind schon weit gekommen. Einer sagt, er hört über sich Wasser, ein anderer riecht Wald.\n\nGreta, Bäckerin',
  'Das Mehl ist aufgebraucht. Die letzten Brote haben die Kinder bekommen. Wir haben uns alle hingelegt und singen leise, damit keiner Angst hat.\n\nGreta, Bäckerin',
  'Ich weiß nicht, wie lange ich geschlafen habe. Es ist ganz dunkel, und ich habe keinen Hunger mehr. Osric steht noch immer an der Tür. Wir sind ihm nicht böse. Wir wollen nur hinaus.\n\nGreta, Bäckerin',
];
export const UNDER_LORE: LoreDef[] = PAGES.map((text, i) => ({ id: `greta_${i + 1}`, region: 'undercity', title: `Gretas Backbuch, ${i === PAGES.length - 1 ? 'letzte Seite' : `Seite ${i + 1}`}`, text }));

export const UNDER_VISION = talk('vision_under', { needs: [B.osric, B.heart], title: 'Die Kellertür' }, {
  a: { text: 'Der Splitter im Feuer zeigt euch Valtheris vor hundert Jahren. Auf der Kellertreppe steht Osric mit einem Schlüssel. Hinter ihm in der Stadt stehen gerade die ersten Toten auf.', options: [['Warum schließt er ab?', 'why'], ['Was hat er danach getan?', 'after']] },
  why: { text: 'Vierhundert Leute sind auf der Flucht, und die Toten sollen ihnen nicht durch die Keller nachlaufen. Osric weiß, dass unten noch sechzig andere sind. Er dreht den Schlüssel trotzdem um.', options: [['Was hat er danach getan?', 'after']] },
  after: { text: 'Drei Wochen lang konnte er nicht schlafen. Dann ging er zu ihnen hinunter und sagte ihnen die Wahrheit. Aufgeschlossen hat er nicht, weil er sich vor ihnen fürchtete. Dabei wollten sie nur nach Hause.', options: [['Aufstehen.']] },
});

/** Gleich nach dem ersten Sieg über Osric: Die Leute gehen an ihm vorbei, und Greta wartet auf ihn. Wer hier redet, steht auch da (sim/world/underEnd). */
export const UNDER_TRUTH = talk('under_truth', { title: 'An der offenen Kellertür' }, {
  past: { who: 'Osric', sound: 'councilman', tone: 'surprised', text: 'Sie gehen einfach an mir vorbei. Der Bäckerjunge hat mir sogar einen guten Morgen gewünscht. Warum schlägt mich denn keiner?', options: [['Frag doch Greta.', 'greta']] },
  greta: { who: 'Greta', sound: 'maera', tone: 'neutral', text: 'Weil wir nach Hause wollen, Osric, und sonst nichts. Seit hundert Jahren. Das habe ich dir auch gesagt, jeden Tag. Du hast nur nie zugehört.', options: [['Osric, was hast du da in der Hand?', 'list']] },
  list: { who: 'Osric', sound: 'councilman', tone: 'sad', text: 'Ihre Namen, alle sechzig. Ich habe sie aufgeschrieben, damit sie wenigstens nicht vergessen werden. Nehmt die Liste mit. Ich brauche sie nicht mehr, ich höre sie ja reden.', options: [['Wir bringen sie Ysolde.', 'light']] },
  light: { who: '', text: 'Oben an der Treppe wird es hell. Die Leute sehen es nicht, aber sie halten alle das Gesicht hin, weil es so warm ist. Ein Kind fragt, ob das der Morgen ist, und sechzig Leute antworten gleichzeitig.', options: [['Und was wird aus den Gängen?', 'tunnels']] },
  tunnels: { who: 'Greta', sound: 'maera', tone: 'happy', text: `Die schenken wir euch. Wir haben unter dem ganzen Land hindurchgegraben, nur nie an der richtigen Stelle.${MORNING_READY ? ' Der längste Gang führt nach Osten. Am Ende wurde es dort warm, da sind wir umgekehrt.' : ''} Nun komm schon, Osric. Es gibt Frühstück.`, options: [['Kommt gut nach Hause, Greta.']] },
});
