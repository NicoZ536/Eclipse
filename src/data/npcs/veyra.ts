/** Veyra, Portalwächterin: spricht wenig, zählt Scheite, wartet und sagt es erst spät. */
import { BOSS_FLAG as B, talk, type NpcDef } from '../story/types';
export const veyra: NpcDef = {
  id: 'veyra', name: 'Veyra', role: 'Portalwächterin', bye: 'Wir sind am Feuer.',
  talks: [
    talk('talk_veyra_prolog', { until: B.stag }, {
      a: { text: 'Langsam. Erst die Finger, dann die Knie. Ihr seid in der Letzten Glut, einem Hof am Ende aller Straßen. Weiter draußen brennt nichts mehr.', options: [['Was ist das für ein Feuer?', 'fire'], ['Wer bist du?', 'who']] },
      fire: { text: 'Das letzte, das nie ausging. Ich lege nach, seit ich denken kann. Solange es brennt, kommt ihr hierher zurück, auch wenn ihr draußen fallt. Fragt mich nicht, warum. Nicht heute.', options: [['Und die Nacht da draußen?', 'night']] },
      who: { text: 'Veyra. Ich hüte das Tor und das Feuer, in umgekehrter Reihenfolge. Solange es brennt, kommt ihr hierher zurück, auch wenn ihr draußen fallt. Das ist mehr, als andere haben.', options: [['Und die Nacht da draußen?', 'night']] },
      night: { text: 'Seit hundert Jahren steht die Eclipse am Himmel. Die Toten finden nicht mehr heim und wandern als Verlorene. In der Zitadelle schlägt das Herz, das alles dunkel hält. Vier Länder liegen davor.', options: [['Wo fangen wir an?', 'go'], ['Warum gerade wir?', 'why']] },
      go: { text: 'In den Wäldern. Dort versteckt der Hohle Hirsch die Wege. Brannoc gibt euch Stahl, Talla bringt euch das Stehen bei. Und geht zu zweit. Immer.', options: [['Zu zweit.']], group: { text: 'In den Wäldern. Dort versteckt der Hohle Hirsch die Wege. Brannoc gibt euch Stahl, Talla bringt euch das Stehen bei. Und keiner geht allein. Nie.', labels: ['Keiner.'] } },
      why: { text: 'Weil ihr aufgestanden seid. Andere bleiben liegen. Beginnt in den Wäldern, dort versteckt der Hohle Hirsch die Wege. Brannoc gibt euch Stahl. Und geht zu zweit. Immer.', options: [['Zu zweit.']], group: { text: 'Weil ihr aufgestanden seid. Andere bleiben liegen. Beginnt in den Wäldern, dort versteckt der Hohle Hirsch die Wege. Brannoc gibt euch Stahl. Und keiner geht allein. Nie.', labels: ['Keiner.'] } },
    }),
    talk('talk_veyra_stag', { needs: [B.stag] }, {
      a: { text: 'Das Scheit da hat gezischt, als der Hirsch fiel. Er war einmal das schönste Tier, das ich … das man je gesehen hat. Was hat er gesagt?', options: [['Dass wir nach nichts riechen.', 'smell'], ['Dass wir dort schon einmal gestorben sind.', 'died']] },
      smell: { text: '„Tiere merken so etwas.“ Sie rückt den Topf gerade, der gerade stand. „Er gab sein Herz her, um die Wege zu verstecken. Vor hundert Jahren, für zwei auf der Flucht. Ein Herz ist viel für ein Versteck.“', options: [['Und die Wege?', 'next']] },
      died: { text: '„Nur einmal? Dann hat er schlecht gezählt.“ Sie beißt sich auf die Lippe. „Er gab sein Herz her, um zwei auf der Flucht zu verstecken. Da darf man sich verzählen.“', options: [['Und die Wege?', 'next']] },
      next: { text: 'Sind offen. Der nächste führt nach Valtheris. Dort steht einer vor einem Tor und lässt keinen durch. Seid höflich zu ihm, wenn es geht.', options: [['Zu einem, der uns töten will?', 'polite'], ['Kennst du ihn?', 'known']] },
      polite: { text: 'Gerade zu dem. Er tut nur, was er versprochen hat. Das kenne ich.', options: [['Wir versuchen es.']] },
      known: { text: 'Ich bin einmal an ihm vorbeigetragen worden. Das ist lange her, und ich war leicht.', options: [['Von wem?', 'bye'], ['Wir grüßen ihn.']] },
      bye: { text: '„Holz ist alle“, sagt Veyra. Neben ihr liegt Holz für drei Winter.', options: [['Wir gehen dann.']] },
    }),
    talk('talk_veyra_guardian', { needs: [B.guardian] }, {
      a: { text: '„Er ist gefallen.“ Es ist keine Frage. Veyra legt zwei Scheite nach statt einem. „War er zornig?“', options: [['Er war müde.', 'tired'], ['Er hat auf jemanden gewartet.', 'waited']] },
      tired: { text: 'Müde. Ja. Man wird nicht vom Stehen müde, wisst ihr. Man wird vom Hinsehen müde.', options: [['Worauf hat er geachtet?', 'two']] },
      waited: { text: '„Das tun hier manche.“ Ihre linke Hand schließt sich um etwas, das nicht da ist. „Irgendwann weiß man die Gesichter nicht mehr und wartet trotzdem.“', options: [['Auf wen hat er gewartet?', 'two']] },
      two: { text: 'Zwei gingen durch sein Tor und sagten: bald. Er hat das wörtlich genommen. Unter der Stadt beginnt das Wasser. Fragt dort nach der Sonne. Das Orakel lügt nicht. Leider.', options: [['Wir fragen.']] },
    }),
    talk('talk_veyra_oracle', { needs: [B.oracle] }, {
      a: { text: '„Zugedeckt. Das hat es gesagt, nicht wahr? Nicht erloschen.“ Veyra streicht die Decke auf ihren Knien glatt. „So etwas tut man für jemanden, der friert. Oder für jemanden, der brennt.“', options: [['Wer hat die Sonne zugedeckt?', 'whom'], ['Du hast es gewusst.', 'knew']] },
      whom: { text: 'Zwei, die gerade da waren. Mehr braucht es selten für etwas Großes.', options: [['Da ist noch etwas.', 'bread']] },
      knew: { text: 'Ich weiß, was ein Kind weiß: dass es heiß war und dann dunkel. Und dass mich jemand getragen hat.', options: [['Da ist noch etwas.', 'bread']] },
      bread: { text: 'Ich wollte es euch am ersten Abend sagen. Dann habt ihr das Brot geteilt, genau in der Mitte, ohne hinzusehen. Da konnte ich nicht. Geht in die Aschelande. Der Fürst dort redet gern. Kommt danach zu mir.', options: [['Sag es uns jetzt.', 'no'], ['Wir kommen danach.']] },
      no: { text: 'Nein. Ich habe es hundert Jahre lang geübt und kann es immer noch nicht.', options: [['Dann danach.']] },
    }),
    talk('talk_veyra_tyrant', { needs: [B.tyrant] }, {
      a: { text: '„Dann hat er es euch gesagt. Auf seine Art, wie einen Vorwurf.“ Sie öffnet die linke Hand, die sonst immer geschlossen ist. In der Mitte eine alte Brandnarbe, rund wie eine Münze.', options: [['Was ist das?', 'child']] },
      child: { text: 'Ich war sieben. Die Zwei trugen mich aus dem Feuer und gaben mir einen Splitter der Sonne. „Halt ihn warm, bis wir wiederkommen.“ Dann stiegen sie hinauf und stellten sich davor.', options: [['Wo ist der Splitter?', 'fire']] },
      fire: { text: 'Er brennt vor euch. Diese Glut ist Sonne, und vor der Sonne stehen die Zwei. Also wirft auch mein Feuer ihren Schatten. Eines Nachts lag er hier und atmete. Ihr.', options: [['Dann sind wir nicht echt.', 'real'], ['Warum hast du geschwiegen?', 'silence']] },
      real: { text: 'Die ersten Male seid ihr wortlos in die Nacht gelaufen und gefallen, und dann lagt ihr wieder hier. Ich habe euch zugedeckt und neunmal die Umhänge geflickt. Eines Abends habt ihr nach Brot gefragt. Erzählt mir nichts von echt.', options: [['Und die Zwei?', 'up']] },
      silence: { text: 'Weil ich das Kind bin, das warten sollte. Wenn ihr ihr Schatten seid, dann stehen sie noch dort oben. Dann ist nie jemand wiedergekommen. Das wollte ich nicht laut hören.', options: [['Wir gehen zu ihnen.', 'up']] },
      up: { text: 'Die Wunde der Sonne ist seit vierzig Jahren verheilt, Ysolde hat es schriftlich. Die Zwei halten trotzdem fest. Auf mich hört da oben keiner, ich war nur das Kind. Auf den eigenen Schatten vielleicht. Holt sie da weg.', options: [['Das tun wir.']] },
    }),
    talk('talk_veyra_tide', { needs: ['event_tide_vision'] }, {
      a: { text: '„Ihr wart auf dem Grund des Flutbeckens. Eure Stiefel tropfen mir ins Feuer.“ Veyra rückt trotzdem zur Seite. „Was lag da unten?“', options: [['Die Sonne. Und etwas lag darauf.', 'sun']] },
      sun: { text: '„Wie eine Hand“, sagt sie, bevor ihr es sagen könnt. Dann hat sie lange mit der Glut zu tun.', options: [['Woher weißt du das?', 'know'], ['Ja. Wie eine Hand.', 'warm']] },
      know: {
        text: '„Geraten.“ Das kam zu schnell. „Trocknet euch ab. Fragt das Orakel, das kann nicht lügen. Ich kann es, nur schlecht.“',
        alt: [
          [B.tyrant, 'Ich habe es von unten gesehen, damals. Erst eine Hand vor dem Licht, dann vier. Dann musste ich die Augen nicht mehr zukneifen.'],
          [B.oracle, '„Geraten.“ Das kam zu schnell. „Trocknet euch ab und geht in die Aschelande. Danach muss ich nicht mehr raten.“'],
        ],
        options: [['Wir trocknen uns ab.']],
      },
      warm: { text: '„Gut“, sagt Veyra. Und nach einer Weile: „Nein. Nicht gut.“ Sie legt euch die zweite Decke um.', options: [['Danke, Veyra.']] },
    }),
    talk('talk_veyra_together', { needs: [B.tyrant, 'event_echo_together'] }, {
      a: { text: 'Neulich brannte die Glut auf einmal ganz ruhig. Ich hatte schon Angst, sie geht aus. Was habt ihr da oben gemacht?', options: [['Nichts. Wir standen beieinander.', 'stood']] },
      stood: { text: '„Das haben sie auch getan, am letzten Tag, dort am Zaun. Ich fand es langweilig.“ Sie lacht leise. „Ich war sieben. Ich wollte Fangen spielen.“', options: [['Haben sie mitgespielt?', 'play'], ['Wir spielen eine Runde mit.']] },
      play: { text: 'Eine Runde. Sie haben beide verloren, und ich war sehr stolz. Dass das Absicht war, ist mir erst mit sechzig eingefallen.', options: [['Bestimmt warst du schneller.']] },
    }),
    talk('talk_veyra_heart', { needs: [B.heart] }, {
      a: { text: 'Veyra sitzt nicht am Feuer, sondern vor dem Tor, das Gesicht nach Osten. Sie weint nicht, sie blinzelt nur viel. „Ich hatte vergessen, dass es für morgens eigene Farben gibt.“', options: [['Sich dazusetzen.', 'sit'], ['Wir haben sie gesehen.', 'seen']] },
      sit: { text: 'Ihr sitzt zu dritt. Auf dem Pflaster liegt ein einziger Schatten, ihrer. Ihr sitzt links und rechts davon. „Passt doch“, sagt sie.', options: [['Sie haben nach dem Kind gefragt.', 'asked']] },
      seen: { text: '„Haben sie …“ Sie sucht lange nach dem Rest des Satzes. „Ach, lasst. Ich war nur sieben. Wer merkt sich schon ein Kind.“', options: [['Sie haben nach dir gefragt.', 'asked']] },
      asked: { text: 'Eine Weile sagt sie nichts. Dann steht sie auf und legt nach, am hellen Morgen. „Ich halte es trotzdem warm. So war es abgemacht. Kommt essen. Heute sieht man endlich, ob das Brot verbrannt ist.“', options: [['Wir kommen.']] },
    }),
    talk('talk_veyra_night', { needs: [B.heart], later: 'talk_veyra_heart' }, {
      a: { text: 'Gestern wurde es wieder dunkel. Nicht wie Abend, sondern wie früher. Ich habe geflucht. Dann habe ich meine Hand angesehen. Nach damals hat es ein Jahr gedauert, bis sie wieder aufging.', options: [['Sie halten wieder fest?', 'sleep']] },
      sleep: { text: 'Im Schlaf. Wer hundert Jahre hält, der hält auch im Traum. Unter jedem gelösten Finger sitzt ein festerer. Aber die Morgen werden länger. Ich mache Striche.', options: [['Dann gehen wir wieder hinauf.', 'again'], ['Und wenn es nie aufhört?', 'never']] },
      again: { text: '„Natürlich geht ihr.“ Sie lächelt, diesmal mit Zähnen. „Zu zweit. Immer zu zweit.“', options: [['Immer.']], group: { text: '„Natürlich geht ihr.“ Sie lächelt, diesmal mit Zähnen. „Zusammen. Immer zusammen.“' } },
      never: { text: 'Dann haben wir immer wieder einen Morgen. Ich hatte hundert Jahre lang keinen. Ich kann rechnen.', options: [['Leg ein Scheit für uns nach.']] },
    }),
  ],
  idle: [
    { text: 'Buche brennt ruhig, Kiefer erzählt. Heute wollte ich Gesellschaft, also Kiefer.' },
    { text: 'Ihr habt im Schlaf nacheinander gegriffen. Alle beide, im selben Moment.' },
    { text: 'Das Tor summt. Das tut es, wenn es Hunger hat oder recht.' },
    { text: 'Nicht so nah ans Feuer. Ach was, setzt euch ruhig nah. Euch tut es nichts.' },
    { text: 'Zählt mit: elf Scheite bis zum Morgen. So sagt man das hier. Es sind immer elf.', until: B.heart },
    { text: 'Mittags sitze ich jetzt in der Sonne und schlafe ein. Skandalös, in meinem Alter.', needs: [B.heart] },
  ],
};
