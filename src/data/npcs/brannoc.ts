/** Brannoc, Schmied: brummig, kurz, ehrlich. Seine Familie hat die Kette geschmiedet; das sagt er nach dem Wächter. Wunsch: es wiedergutmachen. */
import { doneFlag } from '../chapters/flags';
import { BOSS_FLAG as B, talk, type NpcDef } from '../story/types';
export const brannoc: NpcDef = {
  id: 'brannoc', name: 'Brannoc', role: 'Schmied', bye: 'Bis später, Brannoc.',
  talks: [
    talk('talk_brannoc_start', {}, {
      a: { tone: 'neutral', text: 'Brannoc. Ich bin der Schmied hier. Bringt mir eure Waffen und Rüstungen, dann mache ich sie stärker.', options: [['Was brauchst du dafür?', 'cost'], ['Du redest nicht viel, oder?', 'quiet']] },
      quiet: { tone: 'neutral', text: 'Nein. Der Hammer ist laut genug.', options: [['Und was brauchst du, um uns zu helfen?', 'cost']] },
      cost: { tone: 'neutral', text: 'Gold und Material, beides findet ihr unterwegs. Ausrüstung, die ihr nicht tragt, zerlege ich zu Material. Habt ihr genug, baut meine Schmiede aus, dann kann ich mehr für euch tun.', options: [['Gut, wir kommen wieder.']] },
    }),
    talk('talk_brannoc_after_stag', { needs: [B.stag] }, {
      a: { tone: 'surprised', text: 'Ihr habt den Hirsch besiegt? Respekt. Ich kannte drei Leute, die in diesen Wald gegangen sind. Zurück kam keiner.', alt: [[doneFlag('woods_cutters'), 'Ihr habt den Hirsch besiegt? Respekt. Bevor ihr kamt, ist aus diesem Wald lange keiner mehr zurückgekommen.', 'surprised']], options: [['Hast du einen Rat für uns?', 'advice']] },
      advice: { tone: 'neutral', text: 'Ja. Verstärkt zuerst eure Waffe. An der hängt, wie viel Schaden ihr macht. Rüstung kommt danach.', options: [['Das machen wir.']] },
    }),
    talk('talk_brannoc_confession', { needs: [B.guardian] }, {
      a: { tone: 'sad', text: 'Ich muss euch etwas sagen, und es ist nichts Gutes. Die Kette, mit der Karhaz die Sonne gefangen hat, kommt aus unserer Schmiede.', options: [['Hast du sie geschmiedet?', 'family'], ['Warum sagst du das erst jetzt?', 'shame']] },
      family: { tone: 'sad', text: 'Nein, mein Urgroßvater. Karhaz hat behauptet, sie wäre für eine Brücke. Mein Urgroßvater hat das nicht geglaubt, aber er hat das Geld genommen und den Mund gehalten.', options: [['Und was hast du jetzt vor?', 'amends']] },
      shame: { tone: 'sad', text: 'Weil ich mich geschämt habe. Mein Urgroßvater hat sie gemacht und dafür viel Geld genommen. Ihr riskiert euer Leben, da will ich euch nicht länger belügen.', options: [['Und was hast du jetzt vor?', 'amends']] },
      amends: { tone: 'think', text: 'Ich will es wiedergutmachen. Meine Familie hat die Kette geschmiedet, also schmiede ich euch Waffen, die sie zerschlagen. Seid ihr mir böse?', options: [['Nein. Du kannst nichts dafür.', undefined, 'story_brannoc_spared'], ['Ein bisschen. Mach es wieder gut.', undefined, 'story_brannoc_blamed']] },
    }),
    talk('talk_brannoc_after_oracle', { needs: [B.oracle, 'talk_brannoc_confession'], until: B.heart }, {
      plans: {
        tone: 'neutral', text: 'Ich habe die alten Baupläne der Kette gefunden. Seitdem sitze ich jede Nacht darüber.',
        alt: [
          ['story_brannoc_spared', 'Ihr habt gesagt, dass ich nichts für die Kette kann. Das hat gutgetan. Ich habe trotzdem weitergesucht und die alten Baupläne gefunden.', 'happy'],
          ['story_brannoc_blamed', 'Ihr habt gesagt, ich soll es wiedergutmachen. Also habe ich gesucht und die alten Baupläne der Kette gefunden.', 'neutral'],
        ],
        options: [['Was steht darin?', 'weak']],
      },
      weak: { tone: 'neutral', text: 'Wo die Kette schwach ist. Zwei Anker halten sie in der Zitadelle fest, und ganz am Ende zwei Siegel. Wenn ihr dort seid, zerschlagt zuerst die Anker.', options: [['Das hilft uns sehr.']] },
    }),
    talk('talk_brannoc_after_tyrant', { needs: [B.tyrant, 'talk_brannoc_after_oracle'], until: B.heart }, {
      a: { tone: 'think', text: 'Ihr habt mit Karhaz gekämpft. Hat er gesagt, wofür er die Kette wollte?', alt: [[doneFlag('ash_sled'), 'Ihr habt mit Karhaz gekämpft. Hat er am Ende noch etwas gesagt?', 'think']], options: [['Damit nie wieder ein Kind erfriert.', 'linn']] },
      linn: { tone: 'sad', text: 'Seine Tochter, ja. Mein Urgroßvater hat ihr einmal einen Schlitten gebaut, das steht in seinem Auftragsbuch. Es entschuldigt nichts. Aber jetzt verstehe ich es.', alt: [[doneFlag('ash_sled'), 'Seine Tochter, ja. Ihren Schlitten sehe ich jeden Tag, er steht ja neben meinem Feuer. Es entschuldigt nichts, was Karhaz getan hat. Aber jetzt verstehe ich es.', 'sad']], options: [['Als Nächstes gehen wir in die Zitadelle.', 'smash']] },
      smash: { tone: 'angry', text: 'Dann bringt mir vorher eure Waffen, ich mache sie so stark, wie ich kann. Und dann schlagt diese verdammte Kette kaputt!', options: [['Verlass dich auf uns.']] },
    }),
    talk('talk_brannoc_after_heart', { needs: [B.heart] }, {
      a: { tone: 'happy', text: 'Die Kette ist gerissen. Das Klirren hat man bis hierher gehört. Ein schöneres Geräusch kenne ich nicht.', options: [['Ohne deine Waffen hätten wir es nicht geschafft.', 'proud'], ['Nachts wächst sie aber wieder zusammen.', 'again']] },
      proud: { tone: 'happy', text: 'Hm. Danke. Heute Nacht habe ich zum ersten Mal seit Jahren durchgeschlafen.', options: [['Das hast du dir verdient.']] },
      again: { tone: 'neutral', text: 'Dann schlagt ihr sie eben wieder kaputt. Das Schmiedefeuer bleibt an, solange ihr mich braucht.', options: [['Abgemacht.']] },
    }),
    talk('talk_brannoc_long_days', { needs: [B.heart], later: 'talk_brannoc_after_heart' }, {
      a: { tone: 'neutral', text: 'Schaut euch das Hoftor an. Die neuen Scharniere habe ich aus einem Glied der Kette gemacht.', options: [['Karhaz’ Kette hält jetzt unser Tor?', 'gate']] },
      gate: { tone: 'laugh', text: 'Ja. Jetzt ist sie wenigstens zu etwas gut. Quietscht nur ein bisschen.', options: [['Gute Arbeit, Brannoc.']] },
    }),
    talk('talk_brannoc_link', { needs: ['event_chain_link', B.guardian] }, {
      a: { tone: 'surprised', text: 'Ihr habt in den Aschelanden ein Glied der Kette gefunden? Und es hat noch geglüht?', options: [['Ja, nach hundert Jahren noch.', 'good']] },
      good: { tone: 'think', text: 'Gutes Eisen also, leider. Mein Urgroßvater war ein besserer Schmied als ich. Nur hätte er Nein sagen müssen.', options: [['Du hättest Nein gesagt.']] },
    }),
  ],
  idle: [
    { tone: 'neutral', text: 'Zeigt mir eure Waffe. Da geht noch was.' },
    { tone: 'neutral', text: 'Was ihr nicht tragt, zerlege ich. Das Material braucht ihr zum Verstärken.' },
    { tone: 'neutral', text: 'Holt ein Gegner weit aus, dann weicht aus. Keine Rüstung hält alles aus.' },
    { tone: 'laugh', text: 'Ihr müsst lauter reden. Nach dreißig Jahren am Amboss höre ich schlecht.' },
    { tone: 'sad', text: 'Meine Familie hat die Kette geschmiedet. Ich will noch erleben, wie sie reißt.', needs: ['talk_brannoc_confession'], until: B.heart },
    { tone: 'happy', text: 'Ohne Sonne musste ich beim Schmieden immer Lampen anzünden. Spart jetzt viel Öl.', needs: [B.heart] },
  ],
};
