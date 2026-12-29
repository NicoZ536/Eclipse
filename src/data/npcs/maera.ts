/** Maera, Priesterin: freundlich, müde, trockener Humor. Hilft Seelen zur Ruhe. Wunsch: ihren Bruder Joren finden; das gelingt im Heiligtum. */
import { adoptedFlag, doneFlag } from '../chapters/flags';
import { BOSS_FLAG as B, talk, type NpcDef } from '../story/types';
export const maera: NpcDef = {
  id: 'maera', name: 'Maera', role: 'Priesterin', bye: 'Schlaf gut, Maera.',
  talks: [
    talk('talk_maera_start', {}, {
      a: { tone: 'happy', text: 'Willkommen. Ich bin Maera, die Priesterin. Wenn ihr einen Verlorenen besiegt, kommt seine Seele zu mir, und ich bete für sie, damit sie Ruhe findet.', options: [['Du siehst müde aus.', 'tired'], ['Kannst du uns auch helfen?', 'help']] },
      tired: { tone: 'laugh', text: 'Seelen kommen leider immer nachts, und seit hundert Jahren ist hier nur Nacht. Ihr könnt euch ausrechnen, wie viel ich schlafe.', options: [['Kannst du uns trotzdem helfen?', 'help']] },
      help: { tone: 'neutral', text: 'Ja. Bringt mir Seelenessenz, die lassen besiegte Gegner zurück. Dafür bekommt ihr hier im Heiligtum Verbesserungen, die für immer bleiben, zum Beispiel mehr Leben.', options: [['Können wir etwas für dich tun?', 'brother']] },
      brother: { tone: 'sad', text: 'Haltet bitte nach meinem Bruder Ausschau. Joren ist vor elf Jahren gestorben und läuft irgendwo als Verlorener herum. Er trägt einen roten Schal.', options: [['Wir achten darauf.']] },
    }),
    talk('talk_maera_after_stag', { needs: [B.stag, 'talk_maera_start'], until: doneFlag('sanctum_brother') }, {
      a: { tone: 'happy', text: 'Seit der Hirsch besiegt ist, kommen die Seelen aus dem Wald endlich heraus. Vierzig waren es in einer Nacht. Ich habe im Stehen gebetet, damit ich nicht einschlafe.', options: [['War dein Bruder dabei?', 'scarf']] },
      scarf: { tone: 'think', text: 'Nein. Aber eine der Seelen hat jemanden mit einem roten Schal gesehen. Er ist nach Valtheris gegangen.', options: [['Dann suchen wir ihn dort.']] },
    }),
    talk('talk_maera_after_guardian', { needs: [B.guardian, 'talk_maera_after_stag'], until: doneFlag('sanctum_brother') }, {
      a: { tone: 'think', text: 'Habt ihr in Valtheris jemanden mit einem roten Schal gesehen? Meinen Bruder Joren?', options: [['Leider nicht.', 'below']] },
      below: { tone: 'neutral', text: 'Schon gut. Ein Soldat aus der Stadt hat mir gesagt, dass Joren hinunter ins Heiligtum gestiegen ist. Er wartet also nur noch eine Treppe tiefer.', options: [['Dort müssen wir sowieso hin.']] },
    }),
    talk('talk_maera_after_oracle', { needs: [B.oracle, 'talk_maera_start'] }, {
      a: { tone: 'happy', text: 'Ich habe meinen Bruder gefunden! Seit ihr das Orakel besiegt habt, steht im Heiligtum weniger Wasser, also bin ich hingegangen. Da saß Joren auf der Treppe, mit seinem roten Schal.', alt: [[doneFlag('sanctum_brother'), 'Ich war bei meinem Bruder! Seit ihr das Orakel besiegt habt, steht im Heiligtum weniger Wasser, und ich konnte endlich zu ihm. Joren saß unten an der Treppe, mit seinem roten Schal.', 'happy']], options: [['Hat er dich erkannt?', 'knew'], ['Wie geht es ihm jetzt?', 'rest']] },
      knew: { tone: 'laugh', text: 'Ja. Er hat gesagt, dass ich alt geworden bin. Da wusste ich, dass er es wirklich ist.', options: [['Und wie geht es ihm jetzt?', 'rest']] },
      rest: { tone: 'sad', text: 'Er schläft. Ich habe seine Hand gehalten und das Gebet gesprochen, und er steht nicht mehr auf. Danke. Ohne euch wäre ich nie zu ihm gekommen.', options: [['Das haben wir gern getan.']] },
    }),
    talk('talk_maera_after_tyrant', { needs: [B.tyrant] }, {
      a: { tone: 'surprised', text: 'Heute Nacht war die Seele eines kleinen Mädchens bei mir. Sie heißt Linn.', options: [['Die Tochter von Karhaz?', 'father']] },
      father: { tone: 'sad', text: 'Ja. Sie hat hundert Jahre auf ihren Vater gewartet. Als er kam, hat sie seine Hand genommen, und dann sind sie zusammen gegangen.', options: [['Dann hat er sie wieder.']] },
    }),
    talk('talk_maera_after_heart', { needs: [B.heart] }, {
      a: { tone: 'happy', text: 'Heute Nacht ist keine einzige Seele gekommen. Ich habe zehn Stunden geschlafen! Zehn!', options: [['Bist du jetzt arbeitslos?', 'work']] },
      work: { tone: 'laugh', text: 'Schön wär’s. Solange die Kette nachts wieder zusammenwächst, stehen auch noch ein paar Tote auf. Aber damit bin ich jetzt vor dem Abendessen fertig.', options: [['Dann guten Appetit.']] },
    }),
    talk('talk_maera_long_days', { needs: [B.heart], later: 'talk_maera_after_heart' }, {
      a: { tone: 'happy', text: 'Ich habe meinem Bruder ein Grab vor dem Tor gemacht. Morgens scheint dort als Erstes die Sonne hin.', options: [['Das hätte ihm gefallen.', 'dazzle']] },
      dazzle: { tone: 'laugh', text: 'Er hätte sich beschwert, dass sie ihn blendet. Aber ja, es hätte ihm gefallen.', options: [['Bestimmt.']] },
    }),
    talk('talk_maera_soul_home', { needs: ['event_soul_home'] }, {
      a: { tone: 'happy', text: 'Eine Seele hat mir von euch erzählt. Ihr habt sie zu ihrem Grab gebracht, obwohl die Schattlinge hinter euch her waren.', options: [['Geht es ihr gut?', 'fine']] },
      fine: { tone: 'happy', text: 'Ja, sie hat jetzt Ruhe. Und ich hatte eine Seele weniger zu versorgen. Macht das ruhig öfter.', options: [['Gern.']] },
    }),
    talk('talk_maera_soul_taken', { needs: ['event_soul_taken'] }, {
      a: { tone: 'angry', text: 'Ihr habt einer Seele ihre Kraft weggenommen. Ich weiß es, denn sie ist nie bei mir angekommen.', options: [['Es tut uns leid.', 'sorry'], ['Wir haben die Kraft gebraucht.', 'needed']] },
      sorry: { tone: 'neutral', text: 'Gut, dass ihr es einseht. Bringt die nächste Seele zu ihrem Grab. Dann bekommt ihr auch etwas dafür, und ich muss nicht mit euch schimpfen.', options: [['Versprochen.']] },
      needed: { tone: 'sad', text: 'Das glaube ich euch. Aber diese Seele war einmal ein Mensch, so wie mein Bruder. Bringt die nächste bitte zu ihrem Grab.', options: [['Versprochen.']] },
    }),
  ],
  idle: [
    { tone: 'neutral', text: 'Am Weiher steht der Altar der vier Wege. Werft Gold in seine Schale, und sein Feuer macht aus euch einen Wächter, Schattenläufer, Arkanisten oder Seelenrufer. Was ihr könnt und besitzt, geht dabei nicht verloren.' },
    { tone: 'neutral', text: 'Bringt mir Seelenessenz. Im Heiligtum tausche ich sie gegen Verbesserungen, die für immer bleiben.' },
    { tone: 'laugh', text: 'Ich habe die Augen nicht zu, weil ich bete. Ich bin nur kurz eingeschlafen.' },
    { tone: 'neutral', text: 'Trefft ihr unterwegs eine verlorene Seele, dann bringt sie zu ihrem Grab. Sie bedankt sich mit einem Segen.' },
    { tone: 'sad', text: 'Mein Bruder Joren trägt einen roten Schal. Sagt mir bitte Bescheid, wenn ihr ihn seht.', until: [B.oracle, doneFlag('sanctum_brother')] },
    { tone: 'sad', text: 'Mein Bruder sitzt im Heiligtum unten an der Treppe. Sobald das Wasser weg ist, gehe ich zu ihm.', needs: [doneFlag('sanctum_brother')], until: [B.oracle, adoptedFlag('sanctum')] },
    { tone: 'happy', text: 'Mein Bruder hat jetzt seine Ruhe. Seitdem schlafe ich auch besser.', needs: ['talk_maera_after_oracle'] },
    { tone: 'neutral', text: 'Besiegt ruhig jeden Verlorenen, den ihr seht. Ihr tut ihnen damit einen Gefallen.' },
  ],
};
