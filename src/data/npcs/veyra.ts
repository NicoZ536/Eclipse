/** Veyra, Portalwächterin: spricht wenig, zählt Scheite, wartet und sagt es erst spät. */
import { BOSS_FLAG as B, talk, type NpcDef } from '../story/types';
export const veyra: NpcDef = {
  id: 'veyra', name: 'Veyra', role: 'Portalwächterin', bye: 'Wir sind am Feuer.',
  talks: [
    talk('talk_veyra_prolog', { until: B.stag }, {
      a: { text: 'Bleibt ruhig noch kurz liegen und werdet erst mal wach. Ihr seid in der Letzten Glut, so heißt der Hof hier. Weiter draußen brennt nirgends mehr ein Feuer.', options: [['Was ist das für ein Feuer?', 'fire'], ['Wer bist du?', 'who']] },
      fire: { text: 'Es ist das einzige, das nie ausgegangen ist. Ich lege hier Holz nach, seit ich denken kann. Solange es brennt, kommt ihr hierher zurück, auch wenn ihr draußen sterbt. Warum das so ist, erzähle ich euch ein andermal.', options: [['Und die Nacht da draußen?', 'night']] },
      who: { text: 'Ich bin Veyra. Ich passe auf das Feuer auf und nebenbei auch auf das Tor. Solange das Feuer brennt, kommt ihr hierher zurück, auch wenn ihr draußen sterbt. Das Glück haben sonst nicht viele.', options: [['Und die Nacht da draußen?', 'night']] },
      night: { text: 'Die dauert schon hundert Jahre, so lange steht die Eclipse am Himmel. Seitdem finden die Toten nicht mehr heim und irren als Verlorene umher. In der Zitadelle schlägt das Herz, das alles dunkel hält, aber bis dahin müsst ihr durch vier Länder.', options: [['Wo fangen wir an?', 'go'], ['Warum gerade wir?', 'why']] },
      go: { text: 'Fangt in den Wäldern an, dort versteckt der Hohle Hirsch die Wege. Brannoc kümmert sich um eure Waffen, und Talla übt mit euch das Kämpfen. Und geht immer zu zweit, hört ihr?', options: [['Zu zweit.']], group: { text: 'Fangt in den Wäldern an, dort versteckt der Hohle Hirsch die Wege. Brannoc kümmert sich um eure Waffen, und Talla übt mit euch das Kämpfen. Und keiner geht allein, hört ihr?', labels: ['Keiner.'] } },
      why: { text: 'Weil ihr wieder aufgestanden seid, die meisten bleiben liegen. Fangt in den Wäldern an, dort versteckt der Hohle Hirsch die Wege. Brannoc kümmert sich um eure Waffen. Und geht immer zu zweit, hört ihr?', options: [['Zu zweit.']], group: { text: 'Weil ihr wieder aufgestanden seid, die meisten bleiben liegen. Fangt in den Wäldern an, dort versteckt der Hohle Hirsch die Wege. Brannoc kümmert sich um eure Waffen. Und keiner geht allein, hört ihr?', labels: ['Keiner.'] } },
    }),
    talk('talk_veyra_stag', { needs: [B.stag] }, {
      a: { text: 'Vorhin hat ein Scheit gezischt, da wusste ich, dass der Hirsch tot ist. Er war einmal das schönste Tier, das ich … das man je gesehen hat. Was hat er zu euch gesagt?', options: [['Dass wir nach nichts riechen.', 'smell'], ['Dass wir dort schon einmal gestorben sind.', 'died']] },
      smell: { text: '„Tiere merken so etwas.“ Sie rückt den Topf gerade, obwohl er gar nicht schief stand. „Vor hundert Jahren waren zwei auf der Flucht, und für die hat er sein Herz hergegeben. Damit hat er alle Wege im Wald versteckt.“', options: [['Und die Wege?', 'next']] },
      died: { text: '„Nur einmal? Dann hat er schlecht gezählt.“ Sie beißt sich auf die Lippe. „Er hat damals sein Herz hergegeben, um zwei Flüchtlinge im Wald zu verstecken. Da darf er sich auch mal verzählen.“', options: [['Und die Wege?', 'next']] },
      next: { text: 'Die sind jetzt wieder offen. Einer davon führt nach Valtheris. Dort steht ein Wächter am Königstor und lässt keinen durch. Seid höflich zu ihm, wenn es geht.', options: [['Zu einem, der uns töten will?', 'polite'], ['Kennst du ihn?', 'known']] },
      polite: { text: 'Gerade zu dem. Er hat versprochen, auf das Tor aufzupassen, und daran hält er sich bis heute. Das kann ich gut verstehen.', options: [['Wir versuchen es.']] },
      known: { text: 'Als Kind bin ich einmal an ihm vorbeigetragen worden, aber das ist lange her.', options: [['Von wem?', 'bye'], ['Wir grüßen ihn.']] },
      bye: { text: '„Holz ist alle“, sagt Veyra. Neben ihr liegt Holz für drei Winter.', options: [['Wir gehen dann.']] },
    }),
    talk('talk_veyra_guardian', { needs: [B.guardian] }, {
      a: { text: '„Dann ist der Wächter jetzt tot“, sagt Veyra und legt zwei Scheite nach statt nur eins. „War er zornig?“', options: [['Er war müde.', 'tired'], ['Er hat auf jemanden gewartet.', 'waited']] },
      tired: { text: 'Das glaube ich gern. Er hat hundert Jahre lang auf dieselbe leere Straße geschaut und jeden Tag gedacht, heute kommen sie.', options: [['Auf wen hat er gewartet?', 'two']] },
      waited: { text: '„Das machen hier einige.“ Ihre linke Hand schließt sich, als würde sie etwas festhalten. „Irgendwann weiß man nicht mehr, wie die Leute aussehen, und wartet trotzdem weiter.“', options: [['Auf wen hat er gewartet?', 'two']] },
      two: { text: 'Auf zwei Leute, die durch sein Tor gegangen sind. „Bald“, haben sie gesagt, und er hat das wörtlich genommen. Unter der Stadt liegt das Versunkene Heiligtum. Fragt dort das Orakel, was mit der Sonne ist. Es lügt leider nie.', options: [['Wir fragen.']] },
    }),
    talk('talk_veyra_oracle', { needs: [B.oracle] }, {
      a: { text: '„Dann hat euch das Orakel gesagt, dass die Sonne nur zugedeckt ist.“ Veyra streicht die Decke auf ihren Knien glatt. „Wenn etwas brennt, wirft man eben eine Decke darüber. Das macht doch jeder so.“', options: [['Wer hat die Sonne zugedeckt?', 'whom'], ['Du hast es gewusst.', 'knew']] },
      whom: { text: 'Zwei Leute, die gerade da waren und nicht weggelaufen sind.', options: [['Da ist doch noch was.', 'bread']] },
      knew: { text: 'Ich war damals noch ein Kind. Ich weiß, dass es furchtbar heiß war und dann dunkel, und dass mich jemand getragen hat.', options: [['Da ist doch noch was.', 'bread']] },
      bread: { text: 'Ich wollte euch schon am ersten Abend alles erzählen. Aber dann habt ihr das Brot geteilt, genau in der Mitte und ohne hinzusehen, und da konnte ich es nicht mehr. Geht erst in die Aschelande, der Fürst dort redet gern. Danach kommt ihr zu mir.', options: [['Sag es uns jetzt.', 'no'], ['Wir kommen danach.']] },
      no: { text: 'Heute schaffe ich das nicht. Ich übe es seit hundert Jahren, und es will mir immer noch nicht über die Lippen.', options: [['Dann später.']] },
    }),
    talk('talk_veyra_tyrant', { needs: [B.tyrant] }, {
      a: { text: '„Dann hat Karhaz es euch also gesagt, und freundlich war er dabei sicher nicht.“ Sie öffnet die linke Hand, die sie sonst immer geschlossen hält. In der Mitte ist eine alte Brandnarbe, rund wie eine Münze.', options: [['Was ist das?', 'child']] },
      child: { text: 'Ich war sieben, als die Zwei mich aus dem Feuer getragen haben. Hier im Hof haben sie mir einen Splitter der Sonne gegeben. „Halt ihn warm, bis wir wiederkommen“, haben sie gesagt. Dann sind sie hinaufgestiegen und haben sich vor die Sonne gestellt.', options: [['Wo ist der Splitter?', 'fire']] },
      fire: { text: 'Er brennt hier im Feuer, direkt vor euch. Das Licht kommt also von der Sonne, und vor der Sonne stehen die Zwei. Darum wirft mein Feuer ihren Schatten. Eines Nachts lag er hier neben mir und hat geatmet. Das wart ihr.', options: [['Dann sind wir nicht echt.', 'real'], ['Warum hast du geschwiegen?', 'silence']] },
      real: { text: 'Am Anfang seid ihr jedes Mal wortlos in die Nacht gelaufen und gestorben, und dann lagt ihr wieder hier. Ich habe euch zugedeckt und neunmal eure Umhänge geflickt. Eines Abends habt ihr nach Brot gefragt. Also erzählt mir nicht, ihr wärt nicht echt.', options: [['Und die Zwei?', 'up']] },
      silence: { text: 'Weil ich das Kind war, das auf die Zwei warten sollte. Wenn ihr nun ihr Schatten seid, dann stehen sie noch immer da oben und sind nie zurückgekommen. Das wollte ich nicht laut aussprechen.', options: [['Wir gehen zu ihnen.', 'up']] },
      up: { text: 'Die Sonne ist seit vierzig Jahren verheilt, Ysolde hat es schriftlich. Die Zwei halten trotzdem weiter fest. Auf mich hört da oben keiner, ich war ja nur das Kind. Aber auf ihren eigenen Schatten hören sie vielleicht. Bitte holt sie da weg.', options: [['Das tun wir.']] },
    }),
    talk('talk_veyra_tide', { needs: ['event_tide_vision'] }, {
      a: { text: '„Ihr wart ganz unten im Flutbecken, das sehe ich an euren Stiefeln. Die tropfen mir ins Feuer.“ Veyra rückt trotzdem zur Seite. „Was lag denn da unten?“', options: [['Die Sonne. Und etwas lag darauf.', 'sun']] },
      sun: { text: '„Und das sah aus wie eine Hand“, sagt sie, bevor ihr es aussprechen könnt. Dann stochert sie lange in der Glut.', options: [['Woher weißt du das?', 'know'], ['Ja. Wie eine Hand.', 'warm']] },
      know: {
        text: '„Geraten“, sagt sie viel zu schnell. „Trocknet euch erst mal ab. Und dann fragt das Orakel, das kann nicht lügen. Ich kann es schon, aber nur schlecht.“',
        alt: [
          [B.tyrant, 'Ich habe es damals von unten gesehen. Erst war da eine Hand vor dem Licht, dann waren es vier, und dann musste ich die Augen nicht mehr zukneifen.'],
          [B.oracle, '„Geraten“, sagt sie viel zu schnell. „Trocknet euch ab und geht in die Aschelande. Danach muss ich euch nichts mehr vormachen.“'],
        ],
        options: [['Wir trocknen uns ab.']],
      },
      warm: { text: '„Das ist gut“, sagt Veyra. Nach einer Weile sagt sie: „Nein, eigentlich ist es gar nicht gut.“ Dann legt sie euch die zweite Decke um.', options: [['Danke, Veyra.']] },
    }),
    talk('talk_veyra_together', { needs: [B.tyrant, 'event_echo_together'] }, {
      a: { text: 'Neulich hat das Feuer auf einmal ganz ruhig gebrannt. Ich hatte schon Angst, es geht aus. Was habt ihr da oben gemacht?', options: [['Wir standen nur beieinander.', 'stood']] },
      stood: { text: '„Das haben die Zwei am letzten Tag auch gemacht, da drüben am Zaun. Ich fand das schrecklich langweilig.“ Sie lacht leise. „Ich war sieben und wollte Fangen spielen.“', options: [['Haben sie mitgespielt?', 'play'], ['Wir spielen eine Runde mit.']] },
      play: { text: 'Eine Runde. Sie haben beide verloren, und ich war sehr stolz. Dass das Absicht war, ist mir erst mit sechzig eingefallen.', options: [['Bestimmt warst du schneller.']] },
    }),
    talk('talk_veyra_heart', { needs: [B.heart] }, {
      a: { text: 'Veyra sitzt heute nicht am Feuer, sondern vor dem Tor, und schaut nach Osten. Sie weint nicht, sie blinzelt nur viel. „Ich hatte ganz vergessen, was der Himmel morgens für Farben hat.“', options: [['Sich dazusetzen.', 'sit'], ['Wir haben die Zwei gesehen.', 'seen']] },
      sit: { text: 'Ihr setzt euch links und rechts neben sie. Auf dem Pflaster liegt nur ein einziger Schatten, und das ist ihrer. „Passt doch“, sagt sie.', options: [['Die Zwei haben nach dir gefragt.', 'asked']] },
      seen: { text: '„Haben sie …“ Veyra redet nicht weiter. „Ach, lasst gut sein. Ich war ja erst sieben, wer merkt sich schon so ein Kind.“', options: [['Sie haben nach dir gefragt.', 'asked']] },
      asked: { text: 'Eine Weile sagt sie nichts. Dann steht sie auf und legt Holz nach, am hellen Morgen. „Ich halte den Splitter trotzdem weiter warm, so war es abgemacht. Und jetzt kommt essen. Heute sieht man endlich mal, ob das Brot verbrannt ist.“', options: [['Wir kommen.']] },
    }),
    talk('talk_veyra_night', { needs: [B.heart], later: 'talk_veyra_heart' }, {
      a: { text: 'Gestern ist es wieder dunkel geworden, so dunkel wie früher. Ich habe geflucht, und dann habe ich meine Hand angesehen. Die hat den Splitter damals so fest gehalten, dass ich sie erst nach einem Jahr wieder aufbekommen habe.', options: [['Halten die Zwei wieder fest?', 'sleep']] },
      sleep: { text: 'Ja, im Schlaf. Wer hundert Jahre festgehalten hat, greift auch im Traum wieder zu, und unter jedem gelösten Finger sitzt der nächste noch fester. Aber der Morgen dauert jedes Mal ein bisschen länger, das schreibe ich mir auf.', options: [['Dann gehen wir wieder hinauf.', 'again'], ['Und wenn es nie aufhört?', 'never']] },
      again: { text: '„Das habe ich mir schon gedacht“, sagt sie und lacht. „Aber geht immer zu zweit, hört ihr?“', options: [['Immer.']], group: { text: '„Das habe ich mir schon gedacht“, sagt sie und lacht. „Aber geht immer zusammen, hört ihr?“' } },
      never: { text: 'Dann haben wir eben immer wieder einen Morgen. Vorher hatte ich hundert Jahre lang keinen einzigen, also beschwere ich mich nicht.', options: [['Leg ein Scheit für uns nach.']] },
    }),
  ],
  idle: [
    { text: 'Buche brennt ganz still, aber Kiefer knackt und erzählt. Heute wollte ich Gesellschaft, also habe ich Kiefer genommen.' },
    { text: 'Ihr habt vorhin im Schlaf nacheinander gegriffen, genau im selben Moment.' },
    { text: 'Das Tor summt schon wieder. Ich wollte mal mitsummen, aber es hält den Ton nicht.' },
    { text: 'Nicht so nah ans Feuer! Ach was, bleibt ruhig sitzen, euch tut es ja nichts.' },
    { text: 'Noch elf Scheite, dann ist Morgen. Das sagt man hier so, es sind nämlich immer elf.', until: B.heart },
    { text: 'Mittags sitze ich jetzt in der Sonne und schlafe ein. Skandalös, in meinem Alter.', needs: [B.heart] },
  ],
};
