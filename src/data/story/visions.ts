/** Was die Letzte Glut zeigt: Erinnerungen, die den Wanderern nicht ganz gehören. */
import { BOSS_FLAG as B, talk, type TalkDef, type TalkLine } from './types';
export const VISION_TITLE = 'Die Letzte Glut';
export const VISIONS: TalkDef[] = [
  talk('vision_prolog', { until: B.stag, title: 'Vision: Der lange Mittag' }, {
    a: { text: 'Ihr seid am Feuer erwacht, wie man aus kaltem Wasser auftaucht. Kein Name, keine Wunde. Nur das Gefühl, eben noch eine Hand gehalten zu haben.', options: [['In die Glut sehen.', 'noon']] },
    noon: { text: 'Ein Hügel, Grillen, Mittag. Ein Mittag, der seit Tagen dauert. Jemand lacht. Dann hört das Lachen auf, und alle auf dem Hügel sehen nach oben.', options: [['Was ist dort oben?', 'sparks']] },
    sparks: { text: 'Das Bild zerfällt zu Funken. An der Hofmauer tanzt der Feuerschein: Der Zaun wirft einen Schatten, der Brunnen, die alte Frau. Ihr habt nicht weitergezählt.', options: [['Aufstehen.']] },
  }),
  talk('vision_stag', { needs: [B.stag], title: 'Vision: Der weiße Hirsch' }, {
    a: { text: 'Die Glut zeigt Wald. Zwei rennen Hand in Hand, hinter ihnen Fackeln. Auf einer Hüfte sitzt ein Kind und hält sich selbst den Mund zu.', options: [['Weiter hinsehen.', 'stag']] },
    stag: { text: 'Auf dem Weg steht ein Hirsch, weiß und ganz. Er senkt den Kopf und legt etwas Schlagendes ins Moos. Hinter den dreien wachsen die Wege zu.', options: [['Eine Hand ausstrecken.', 'dew'], ['Still sitzen bleiben.', 'dew']] },
    dew: { text: 'Das Bild erlischt. Eure Hände sind nass vom Tau. Ihr habt sie den ganzen Abend ans Feuer gehalten.', options: [['Die Hände abwischen.']] },
  }),
  talk('vision_guardian', { needs: [B.guardian], title: 'Vision: Bald' }, {
    a: { text: 'Ein Tor, hoch wie ein Haus. Davor ein Mann in neuer Rüstung, eine Niete sitzt schief. „Wann kommt ihr zurück?“, fragt er. Zwei Stimmen antworten zugleich: „Bald.“', options: [['Ihn ansehen.', 'wave']] },
    wave: { text: 'Er lacht, denn er weiß noch nicht, was das Wort kosten wird. Das Kind winkt ihm über eine Schulter zu. Er winkt mit dem Schwert zurück. Das ist verboten.', options: [['Weiter hinsehen.', 'soon']] },
    soon: { text: 'Die Glut fällt zusammen. „Bald“ hängt noch in der Luft. Ihr habt es gerade laut gesagt, alle beide. Veyra dreht sich nicht um.', options: [['Schweigen.']] },
  }),
  talk('vision_oracle', { needs: [B.oracle], title: 'Vision: Das Becken' }, {
    a: { text: 'Wasser im Feuer. Hier geht das. Zwei knien vor einem Becken. „Sie blutet“, sagt das Orakel. „Der Haken hat sie aufgerissen. Was aus ihr läuft, verbrennt euch alle.“', options: [['Zuhören.', 'long']] },
    long: { text: '„Kann man die Sonne verbinden?“ – „Man kann sich davorstellen.“ – „Wie lange?“ Das Orakel schweigt so lange, bis die beiden anfangen zu nicken.', options: [['Die Gesichter ansehen.', 'faces'], ['Wegsehen.', 'away']] },
    faces: { text: 'Sie beugen sich über das Wasser. Kurz bevor ihr sie erkennt, kräuselt es sich.', options: [['Ins Dunkel blinzeln.']] },
    away: { text: 'Ihr seht weg. Und wisst trotzdem, wie das Wasser schmeckte: nach Eisen und ein wenig nach Minze.', options: [['Ins Dunkel blinzeln.']] },
  }),
  talk('vision_tyrant', { needs: [B.tyrant], title: 'Vision: Die Zwei' }, {
    a: { text: 'Eine Kette, vom Krater bis in den Himmel. An ihrem Ende etwas, das zu hell ist zum Hinsehen und blutet. Zwei klettern hinauf, Glied um Glied.', options: [['Mit ihnen steigen.', 'stand']] },
    stand: { text: 'Oben stellen sie sich davor, Rücken an Rücken. Das Licht geht nicht mehr durch. Unten wird es dunkel, und überall hört es auf zu brennen.', options: [['Hinuntersehen.', 'child']] },
    child: { text: 'Weit weg, in einem Hof, sitzt ein Kind vor einem Splitter, der brennt. An der Mauer hinter ihm bewegen sich zwei Schatten. Das Kind dreht sich um. „Da seid ihr ja“, sagt es.', options: [['Da sind wir.']] },
  }),
  talk('vision_heart', { needs: [B.heart], title: 'Vision: Heller Tag' }, {
    a: { text: 'Heute zeigt das Feuer nichts. Es ist Tag, man sieht die Flammen kaum. Nur die Luft darüber zittert.', options: [['Trotzdem hinsehen.', 'sit']] },
    sit: { text: 'Im Zittern, weit oben: zwei, die nebeneinandersitzen statt zu stehen. Eine Gestalt reibt sich die Finger, die andere sagt etwas. Ihr hört es nicht. Aber ihr müsst lachen.', options: [['Lachen.']] },
  }),
  talk('vision_night', { needs: [B.heart], later: 'vision_heart', title: 'Vision: Im Schlaf' }, {
    a: { text: 'Nacht in der Glut. Oben suchen sich zwei Hände im Schlaf und finden sich, zu fest. Ein Herz beginnt zu schlagen, das keines ist.', options: [['Zuhören.', 'ask']] },
    ask: { text: '„Kommt ihr?“, fragt jemand. Es ist eure eigene Stimme, sehr müde und ein wenig verlegen.', options: [['Wir kommen.', 'nod'], ['Schlaft noch ein bisschen.', 'slow']] },
    nod: { text: 'Die Glut leuchtet auf, als hätte jemand genickt.', options: [['Zum Tor.']] },
    slow: { text: 'Das Herz schlägt langsamer. Es hört nicht auf. Aber langsamer.', options: [['Zum Tor.']] },
  }),
];
/** Ruheszenen, wenn die Glut nichts Neues zeigt */
export const REST: TalkLine[] = [
  { text: 'Die Glut knistert. Für einen Atemzug sind eure Schultern leicht.' },
  { text: 'Ihr sitzt nebeneinander und sagt nichts. Es ist die gute Sorte Nichts.' },
  { text: 'Ein Funke steigt auf, sehr hoch. Ihr verfolgt ihn beide, bis er nur noch Himmel ist.' },
  { text: 'Jemand hat Suppe ans Feuer gestellt. Zwei Löffel, eine Schüssel.' },
  { text: 'Hinter euch auf der Mauer bewegt sich nichts. Heute stört es euch nicht mehr.', needs: [B.tyrant] },
  { text: 'Am Rand der Glut hat jemand Teig gebacken. Er ist verbrannt. Es ist herrlich.', needs: [B.heart] },
];
