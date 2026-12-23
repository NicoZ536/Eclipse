/** Ysolde, Archivarin: genau bis zur Unhöflichkeit. Lügt nie, lässt nur Lücken. */
import { BOSS_FLAG as B, talk, type NpcDef } from '../story/types';
export const ysolde: NpcDef = {
  id: 'ysolde', name: 'Ysolde', role: 'Archivarin', bye: 'Wir sind leise.',
  talks: [
    talk('talk_ysolde_prolog', { until: B.stag }, {
      a: { text: 'Eure Namen, bitte. Ihr habt keine? Dann schreibe ich ‚namenlos, ohne Gepäck‘. Ich bin Ysolde und führe dieses Archiv, jedenfalls den Teil, den der Regen verschont hat.', options: [['Was sammelst du?', 'collect'], ['Weißt du, wer wir sind?', 'us']] },
      collect: { text: 'Alles, was jemand wichtig genug fand, um es aufzuschreiben, und gefährlich genug, um es zu verstecken. Wenn ihr unterwegs einen Zettel findet, bringt ihn mir bitte, auch wenn er euch belanglos erscheint.', options: [['Wir halten die Augen offen.']] },
      us: { text: '„Darüber steht in keinem meiner Bücher etwas.“ Sie putzt eine Schere, die längst sauber ist. „Und ich behaupte nichts, was ich nicht belegen kann. In diesem Fall kann das niemand mehr.“', options: [['Niemand mehr?', 'scissors'], ['Schade.']] },
      scissors: { text: 'Das war ein Wort zu viel. Streicht es bitte aus eurem Gedächtnis, sonst müsste ich es selbst tun.', options: [['Schon vergessen.']] },
    }),
    talk('talk_ysolde_stag', { needs: [B.stag] }, {
      a: { text: 'Der Hirsch wird in elf Büchern erwähnt. In zehn davon versteckt er die Wege vor Jägern, im elften vor Soldaten. Dieses elfte Buch habe ich unter Gartenbau eingeordnet.', options: [['Was für Soldaten?', 'soldiers'], ['Unter Gartenbau?', 'garden']] },
      soldiers: { text: 'Soldaten mit Asche an den Stiefeln, die zwei Reisende suchten. An der Stelle, an der die Namen stehen müssten, ist die Seite beschädigt.', options: [['Beschädigt?', 'cut'], ['Danke, Ysolde.']] },
      garden: { text: 'Ein Buch im falschen Regal ist sicherer als eines hinter Schloss und Riegel. Schlösser machen neugierig, Gartenbau nicht.', options: [['Was steht darin?', 'soldiers']] },
      cut: { text: 'Herausgeschnitten, um genau zu sein. Es ist eine sehr saubere Arbeit.', options: [['Du klingst fast stolz.']] },
    }),
    talk('talk_ysolde_guardian', { needs: [B.guardian] }, {
      a: { text: 'Am Königstor von Valtheris hing eine Tafel mit zwei Namen. Habt ihr sie gesehen?', options: [['Da waren nur zwei Löcher im Stein.', 'hole'], ['Wer meißelt Namen weg?', 'chisel']] },
      hole: { text: 'Gut. Ich meine: bedauerlich.', options: [['Ysolde.', 'note']] },
      chisel: { text: 'Jemand mit einem Meißel, viel Geduld und einem Versprechen.', options: [['Wem versprochen?', 'note']] },
      note: { text: 'Merkwürdig ist etwas anderes. Üblicherweise tilgt man die Namen von Verrätern, aber über diese zwei steht nirgends ein böses Wort. Notiert euch das selbst, denn ich darf es nicht für euch tun.', options: [['Wir merken es uns.']] },
    }),
    talk('talk_ysolde_oracle', { needs: [B.oracle] }, {
      a: { text: '„Das Orakel war Zeugin. Zeugen sind lästig, weil sie aussprechen, was ich weggelassen habe.“ Ysolde legt die Schere auf den Tisch, genau zwischen euch und sich. „Fragt. Ich antworte wahrheitsgemäß oder gar nicht.“', options: [['Hast du die Namen herausgeschnitten?', 'yes'], ['Warum verschweigst du uns etwas?', 'why']] },
      yes: { text: 'Ja, aus vierhundertsechs Büchern, neun Grabplatten und einem Kinderreim. Der Reim war am schwierigsten, weil die Kinder ihr Heft nicht hergeben wollten.', options: [['Warum?', 'call']] },
      why: { text: 'Weil man mich darum gebeten hat. Es waren zwei Menschen, sehr höflich und sehr in Eile.', options: [['Worum genau?', 'call']] },
      call: { text: '„Sie sagten: Wer unsere Namen kennt, wird uns rufen, und dann würden wir kommen. Also darf niemand sie kennen.“ Sie sieht euch dabei nicht an. „Mehr sage ich dazu heute nicht.“', options: [['Das genügt für heute.']] },
    }),
    talk('talk_ysolde_tyrant', { needs: [B.tyrant] }, {
      a: { text: 'Ich muss den Aschefürsten berichtigen. Er hat gesagt, ihr wärt nur ein Schatten, und das ‚nur‘ ist falsch. Ihr seid der Schatten der Zwei, und das kann ich belegen.', options: [['Du wusstest es vom ersten Tag an.', 'shelf'], ['Dann sag uns die Namen.', 'names']] },
      shelf: { text: 'Ja, seit ihr hereingekommen und links um das Regal herumgegangen seid. Dort steht seit achtzig Jahren kein Regal mehr. Die Zwei sind früher ständig dagegengelaufen.', options: [['Das ist dein Beleg?', 'page']] },
      names: { text: 'Nein. Außer mir kennt sie niemand mehr, und ich habe versprochen zu schweigen, bis die Zwei selbst mich davon entbinden. Ihr geht ohnehin zu ihnen hinauf, also fragt sie.', options: [['Behalte sie.', 'page'], ['Dann fragen wir sie selbst.', 'page']] },
      page: { text: 'Ihr habt den Zweien übrigens etwas voraus: Ihr dürft euch nennen, wie ihr wollt. Dafür gibt es noch keine Quelle, deshalb halte ich euch in meinem Buch eine Seite frei.', options: [['Eine ganze Seite?', 'two'], ['Danke.']] },
      two: { text: 'Ja, Vorder- und Rückseite. Ihr seid schließlich mehr als einer.', options: [['Danke, Ysolde.']] },
    }),
    talk('talk_ysolde_oath', { needs: ['event_oathstone'] }, {
      a: { text: 'Ihr habt am Schwurstein in Valtheris etwas geschworen. Nennt mir bitte den genauen Wortlaut. Schwüre gehören ins Register, sonst will hinterher jeder etwas anderes gesagt haben.', options: [['Wozu ein Register?', 'register'], ['Hast du selbst einmal geschworen?', 'self']] },
      register: { text: 'Damit man nachsehen kann, wann ein Schwur erfüllt ist. Am Königstor hat einer geschworen zu warten, bis die Zwei zurückkehren, und kein Datum genannt. Das hätte ich ihm nicht durchgehen lassen.', options: [['Unserer war kürzer.']] },
      self: { text: 'Einmal, und zwar ebenfalls ohne Datum. Ich war jung und führte noch kein Register.', options: [['Und du hältst dich daran.']] },
    }),
    talk('talk_ysolde_vigil', { needs: ['event_vigil'] }, {
      a: { text: 'Ihr habt am Gedenkfeuer gewacht und dort Stimmen gehört. Schmückt bitte nichts aus. Ich brauche nur, was wörtlich gesagt wurde.', options: [['„Sie standen ganz nah beieinander.“', 'near'], ['„Niemand fragte sie, ob sie müde sind.“', 'tired']] },
      near: { text: 'Das deckt sich mit elf anderen Aussagen, und zwar von elf Toten, die einander nie begegnet sind. So gut belegt ist sonst nur schlechtes Wetter.', options: [['Schreib es auf.']] },
      tired: { text: '„Das steht in keinem meiner Bücher.“ Ysolde legt die Feder hin. „Ich habe sie damals auch nicht danach gefragt. … Streicht den letzten Satz.“', options: [['Welchen Satz?']] },
    }),
    talk('talk_ysolde_heart', { needs: [B.heart] }, {
      a: { text: 'Auf Ysoldes Pult liegt ein neues Buch, in dem erst zwei Wörter stehen. „Erster Tag“, liest sie vor. „Ich habe es viermal geschrieben, um sicherzugehen.“', options: [['Was kommt hinein?', 'bread'], ['Darfst du die Namen jetzt eintragen?', 'names']] },
      bread: { text: 'Das Wetter, die Brotpreise und wer wen geheiratet hat. Ich habe hundert Jahre lang den Weltuntergang katalogisiert. Jetzt möchte ich Brotpreise.', options: [['Brot gibt es bei Veyra.']] },
      names: { text: '„Nein, sie haben mich noch nicht entbunden.“ Sie legt ein Lesezeichen in die Seite. „Aber ich habe den Platz schon ausgemessen. Es sind zwei Spalten, direkt nebeneinander.“', options: [['Lass sie frei.']] },
    }),
    talk('talk_ysolde_night', { needs: [B.heart], later: 'talk_ysolde_heart' }, {
      a: { text: 'Der Genauigkeit halber: Es war sechs Stunden und elf Minuten lang hell, dann wurde es wieder dunkel. In meinem Entwurf stand ‚für immer‘. Das habe ich gestrichen.', options: [['Ist das nicht traurig?', 'sad'], ['Wie geht es weiter?', 'volume']] },
      sad: { text: 'Nein. ‚Für immer‘ ist die Formulierung, die Karhaz benutzt hat.', options: [['Dann ist es gut gestrichen.']] },
      volume: { text: 'Mit Band zwei. Schreibt bitte mit, wie ihr sie jedes Mal überredet. Sie werden es euch schwerer machen, also sagt nicht immer dasselbe. Die Leser werden es euch danken.', options: [['Wir geben uns Mühe.']] },
    }),
  ],
  idle: [
    { text: 'Bitte fasst hier nichts mit nassen Fingern an. Mit blutigen auch nicht, da bin ich streng.' },
    { text: 'In einem Register stand einmal mein Todestag. Ich hatte die Schere ohnehin gerade in der Hand.' },
    { text: 'In der Sprache von Valtheris gibt es siebzehn Wörter für die Nacht, aber nur eines für den Morgen. Ich musste es nachschlagen.', until: B.heart },
    { text: 'Corvins Rechnungen führe ich unter Dichtung.' },
    { text: 'Ihr geht schon wieder links herum, obwohl dort gar nichts im Weg steht. Ach, macht nur.' },
    { text: 'Ein Roggenbrot kostet zwei Kupfer. Das steht jetzt im Buch, und ich habe es schon dreimal nachgelesen.', needs: [B.heart] },
  ],
};
