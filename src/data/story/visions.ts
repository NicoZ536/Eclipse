/** Was die Letzte Glut zeigt: Erinnerungen, die den Wanderern nicht ganz gehören. */
import { FROST_VISION } from './frost';
import { BOSS_FLAG as B, talk, type TalkDef, type TalkLine } from './types';
export const VISION_TITLE = 'Die Letzte Glut';
export const VISIONS: TalkDef[] = [
  talk('vision_prolog', { until: B.stag, title: 'Vision: Der lange Mittag' }, {
    a: { text: 'Ihr schreckt am Feuer hoch, als hättet ihr zu lange die Luft angehalten. Verletzt seid ihr nicht, aber eure Namen fallen euch nicht ein. Ihr wisst nur, dass ihr eben noch jemandes Hand gehalten habt.', options: [['In die Glut sehen.', 'noon']] },
    noon: { text: 'Ihr seht einen Hügel in der Mittagssonne, und überall zirpen Grillen. Es ist seit Tagen Mittag. Jemand lacht, dann wird es still, und alle auf dem Hügel schauen nach oben.', options: [['Was ist dort oben?', 'sparks']] },
    sparks: { text: 'Das Bild zerfällt zu Funken, und der Feuerschein flackert wieder an der Hofmauer. Der Zaun wirft einen Schatten, der Brunnen auch und die alte Frau ebenso. Nur von euch ist an der Mauer nichts zu sehen.', options: [['Aufstehen.']] },
  }),
  talk('vision_stag', { needs: [B.stag], title: 'Vision: Der weiße Hirsch' }, {
    a: { text: 'Die Glut zeigt euch einen Wald. Zwei Leute rennen Hand in Hand davon, und hinter ihnen leuchten Fackeln. Das Kind, das sie tragen, hält sich selbst den Mund zu.', options: [['Weiter hinsehen.', 'stag']] },
    stag: { text: 'Auf dem Weg steht der Hirsch, weiß und unversehrt. Er senkt den Kopf und legt sein schlagendes Herz ins Moos. Hinter den dreien wachsen die Wege zu.', options: [['Eine Hand ausstrecken.', 'dew'], ['Still sitzen bleiben.', 'dew']] },
    dew: { text: 'Das Bild erlischt. Eure Hände sind nass vom Tau, obwohl ihr sie den ganzen Abend ans Feuer gehalten habt.', options: [['Die Hände abwischen.']] },
  }),
  talk('vision_guardian', { needs: [B.guardian], title: 'Vision: Bald' }, {
    a: { text: 'Vor einem haushohen Tor steht ein Mann in neuer Rüstung, an der eine Niete schief sitzt. „Wann kommt ihr zurück?“, fragt er. Zwei Stimmen antworten zugleich: „Bald.“', options: [['Ihn ansehen.', 'wave']] },
    wave: { text: 'Er lacht, denn er ahnt noch nicht, wie lange er warten wird. Das Kind winkt ihm über eine Schulter hinweg zu, und er winkt mit dem Schwert zurück, obwohl das verboten ist.', options: [['Weiter hinsehen.', 'soon']] },
    soon: { text: 'Die Glut fällt zusammen. Das „Bald“ habt ihr gerade selbst gesagt, laut und wie aus einem Mund. Veyra muss es gehört haben, aber sie dreht sich nicht um.', options: [['Schweigen.']] },
  }),
  talk('vision_oracle', { needs: [B.oracle], title: 'Vision: Das Becken' }, {
    a: { text: 'Mitten in den Flammen seht ihr Wasser. Zwei Leute knien vor einem Becken. „Die Sonne blutet“, sagt das Orakel. „Der Haken hat sie aufgerissen. Was aus ihr läuft, verbrennt euch alle.“', options: [['Zuhören.', 'long']] },
    long: { text: '„Kann man sie verbinden?“ – „Nein. Aber man kann sich davorstellen.“ – „Wie lange?“ Darauf sagt das Orakel nichts mehr, und nach einer Weile nicken die beiden trotzdem.', options: [['Die Gesichter ansehen.', 'faces'], ['Wegsehen.', 'away']] },
    faces: { text: 'Die beiden beugen sich über das Wasser. Gerade als ihr ihre Gesichter erkennen könntet, kräuselt es sich.', options: [['Ins Dunkel blinzeln.']] },
    away: { text: 'Ihr seht weg und wisst trotzdem genau, wie das Wasser geschmeckt hat: nach Eisen und ein wenig nach Minze.', options: [['Ins Dunkel blinzeln.']] },
  }),
  talk('vision_tyrant', { needs: [B.tyrant], title: 'Vision: Die Zwei' }, {
    a: { text: 'Eine Kette reicht vom Krater bis in den Himmel. Oben am Haken hängt die Sonne. Sie blutet und ist viel zu hell zum Hinsehen. Zwei Leute klettern an der Kette hinauf, Glied für Glied.', options: [['Mit ihnen steigen.', 'stand']] },
    stand: { text: 'Oben stellen sie sich Rücken an Rücken vor die Sonne, und das Licht kommt nicht mehr an ihnen vorbei. Unten wird es dunkel, und überall gehen die Brände aus.', options: [['Hinuntersehen.', 'child']] },
    child: { text: 'Weit weg sitzt ein Kind in einem Hof vor einem brennenden Splitter. An der Mauer hinter ihm bewegen sich zwei Schatten. Das Kind dreht sich um. „Da seid ihr ja“, sagt es.', options: [['Da sind wir.']] },
  }),
  talk('vision_heart', { needs: [B.heart], title: 'Vision: Heller Tag' }, {
    a: { text: 'Heute zeigt das Feuer nichts. Es ist so hell, dass man die Flammen kaum sieht, nur die Luft darüber flimmert.', options: [['Trotzdem hinsehen.', 'sit']] },
    sit: { text: 'Weit oben im Flimmern sitzen zwei Gestalten nebeneinander, statt zu stehen. Eine reibt sich die Finger, die andere sagt etwas. Ihr könnt es nicht hören, aber ihr müsst trotzdem lachen.', options: [['Lachen.']] },
  }),
  FROST_VISION,
  talk('vision_night', { needs: [B.heart], later: 'vision_heart', title: 'Vision: Im Schlaf' }, {
    a: { text: 'In der Glut ist es Nacht. Oben tasten die Zwei im Schlaf nacheinander und greifen viel zu fest zu. Das Herz der Eclipse fängt wieder an zu schlagen.', options: [['Zuhören.', 'ask']] },
    ask: { text: '„Kommt ihr?“, fragt jemand. Es ist eure eigene Stimme, sehr müde und ein wenig verlegen.', options: [['Wir kommen.', 'nod'], ['Schlaft noch ein bisschen.', 'slow']] },
    nod: { text: 'Die Glut leuchtet auf, als hätte jemand genickt.', options: [['Zum Tor.']] },
    slow: { text: 'Das Herz hört nicht auf zu schlagen, aber es schlägt jetzt langsamer.', options: [['Zum Tor.']] },
  }),
];
/** Ruheszenen, wenn die Glut nichts Neues zeigt */
export const REST: TalkLine[] = [
  { text: 'Die Glut knistert, und für einen Moment fällt alles von euch ab.' },
  { text: 'Ihr sitzt nebeneinander und sagt nichts, und das ist gerade genau richtig.' },
  { text: 'Ein Funke steigt hoch in die Nacht. Ihr seht ihm nach, bis er verschwunden ist.' },
  { text: 'Jemand hat eine Schüssel Suppe ans Feuer gestellt, und daneben liegen zwei Löffel.' },
  { text: 'Hinter euch an der Mauer ist noch immer kein Schatten zu sehen. Inzwischen wisst ihr ja, warum.', needs: [B.tyrant] },
  { text: 'Jemand hat am Rand der Glut Brot gebacken. Es ist verbrannt und schmeckt trotzdem herrlich.', needs: [B.heart] },
];
