/** Ysolde, Archivarin: genau bis zur Unhöflichkeit. Lügt nie, lässt nur Lücken. */
import { BOSS_FLAG as B, talk, type NpcDef } from '../story/types';
export const ysolde: NpcDef = {
  id: 'ysolde', name: 'Ysolde', role: 'Archivarin', bye: 'Wir sind leise.',
  talks: [
    talk('talk_ysolde_prolog', { until: B.stag }, {
      a: { text: 'Namen, bitte. Keine? Dann trage ich ein: zwei Personen, aufrecht, ohne Gepäck. Ich bin Ysolde. Dies ist das Archiv, oder was der Regen davon übrig ließ.', options: [['Was sammelst du?', 'collect'], ['Weißt du, wer wir sind?', 'us']] },
      collect: { text: 'Was jemand wichtig genug fand, um es aufzuschreiben, und gefährlich genug, um es zu verstecken. Bringt mir jeden Zettel. Zettel lügen weniger als Grabsteine.', options: [['Wir halten die Augen offen.']] },
      us: { text: '„Das ist die Frage nach einem Eintrag, den es nicht gibt.“ Sie putzt eine Schere, die schon sauber ist. „Ich behaupte nichts, was ich nicht belegen kann. Und dies kann niemand mehr belegen.“', options: [['Niemand mehr?', 'scissors'], ['Schade.']] },
      scissors: { text: 'Ein Wort zu viel. Streicht es bitte aus eurer Erinnerung. Ich würde es sonst selbst tun.', options: [['Schon vergessen.']] },
    }),
    talk('talk_ysolde_stag', { needs: [B.stag] }, {
      a: { text: 'Der Hirsch steht in elf Büchern. In zehn versteckt er die Wege vor Jägern, im elften vor Soldaten. Das elfte steht bei mir unter Gartenbau.', options: [['Was für Soldaten?', 'soldiers'], ['Unter Gartenbau?', 'garden']] },
      soldiers: { text: 'Soldaten mit Asche an den Stiefeln. Sie suchten zwei Reisende. An der Stelle mit den Namen ist die Seite beschädigt.', options: [['Beschädigt?', 'cut'], ['Danke, Ysolde.']] },
      garden: { text: 'Ein Buch im falschen Regal ist sicherer als eines hinter Schloss und Riegel. Schlösser machen neugierig, Gartenbau nicht.', options: [['Was steht darin?', 'soldiers']] },
      cut: { text: 'Ausgeschnitten, um genau zu sein. Sehr saubere Arbeit.', options: [['Du klingst fast stolz.']] },
    }),
    talk('talk_ysolde_guardian', { needs: [B.guardian] }, {
      a: { text: 'Am Königstor von Valtheris hing eine Tafel mit zwei Namen. Habt ihr sie gesehen?', options: [['Da waren nur zwei Löcher im Stein.', 'hole'], ['Wer meißelt Namen aus Stein?', 'chisel']] },
      hole: { text: 'Gut. Ich meine: bedauerlich.', options: [['Ysolde.', 'note']] },
      chisel: { text: 'Jemand mit Geduld, einem Meißel und einem Versprechen.', options: [['Wem versprochen?', 'note']] },
      note: { text: 'Merkwürdig, nicht wahr? Man tilgt die Namen von Verrätern. Aber über die beiden, die fehlen, steht nirgends ein böses Wort. Notiert euch das. Ich darf es nicht für euch tun.', options: [['Wir merken es uns.']] },
    }),
    talk('talk_ysolde_oracle', { needs: [B.oracle] }, {
      a: { text: '„Das Orakel war Zeugin. Zeugen sind lästig, sie halten sich nicht an Lücken.“ Ysolde legt die Schere auf den Tisch, genau zwischen euch und sich. „Fragt. Ich antworte wahr oder gar nicht.“', options: [['Hast du die Namen herausgeschnitten?', 'yes'], ['Warum verschweigst du uns etwas?', 'why']] },
      yes: { text: 'Ja. Aus vierhundertsechs Büchern, neun Grabplatten und einem Kinderreim. Der Reim war am schwersten. Kinder geben nichts her.', options: [['Warum?', 'call']] },
      why: { text: 'Weil man mich darum gebeten hat. Zwei Menschen, sehr höflich, sehr in Eile.', options: [['Worum genau?', 'call']] },
      call: { text: '„Sie sagten: Wer unsere Namen kennt, wird uns rufen. Und wir würden kommen. Also darf niemand rufen.“ Sie sieht euch dabei nicht an. „Mehr belege ich heute nicht.“', options: [['Das genügt für heute.']] },
    }),
    talk('talk_ysolde_tyrant', { needs: [B.tyrant] }, {
      a: { text: 'Eine Berichtigung zum Aschefürsten. Er nennt euch sein Werk. Falsch. Ein Schatten gehört dem, der steht, nicht dem, der das Licht verstellt.', options: [['Du wusstest es vom ersten Tag an.', 'shelf'], ['Dann sag uns die Namen.', 'names']] },
      shelf: { text: 'Seit ihr hereinkamt und links um das Regal herumgegangen seid. Da steht seit achtzig Jahren keines mehr. Die Zwei sind früher ständig dagegengelaufen.', options: [['Das ist dein Beleg?', 'page']] },
      names: { text: 'Nein. Ich bin der letzte Ort, an dem sie stehen, und ich habe Schweigen versprochen, bis die beiden selbst mich davon entbinden. Ihr geht doch hinauf. Fragt sie.', options: [['Behalte sie.', 'page'], ['Dann fragen wir sie selbst.', 'page']] },
      page: { text: 'Ihr habt etwas, das ihnen fehlt: Ihr dürft euch selbst nennen, wie ihr wollt. Dazu gibt es keine Quelle. Ich halte euch eine Seite frei.', options: [['Eine ganze Seite?', 'two'], ['Danke.']] },
      two: { text: 'Vorder- und Rückseite. Ihr seid schließlich zwei.', options: [['Danke, Ysolde.']] },
    }),
    talk('talk_ysolde_oath', { needs: ['event_oathstone'] }, {
      a: { text: 'Ihr habt am Schwurstein in Valtheris etwas versprochen. Den Wortlaut, bitte. Schwüre gehören ins Register, sonst weiß es hinterher jeder besser.', options: [['Wozu ein Register?', 'register'], ['Hast du selbst einmal geschworen?', 'self']] },
      register: { text: 'Damit jemand nachsehen kann, wann es genug ist. Am Königstor schwor einer „bis sie zurückkehren“. Ohne Datum. Das hätte ich ihm nicht durchgehen lassen.', options: [['Unserer war kürzer.']] },
      self: { text: 'Einmal. Ebenfalls ohne Datum. Ich war jung und hatte noch kein Register.', options: [['Und du hältst dich daran.']] },
    }),
    talk('talk_ysolde_vigil', { needs: ['event_vigil'] }, {
      a: { text: 'Ihr habt am Gedenkfeuer gewacht und Stimmen gehört. Nicht ausschmücken, bitte. Nur, was gesagt wurde.', options: [['„Sie standen ganz nah beieinander.“', 'near'], ['„Niemand fragte sie, ob sie müde sind.“', 'tired']] },
      near: { text: 'Das deckt sich mit elf anderen Aussagen. Elf Tote, die einander nie begegnet sind. So gut belegt ist sonst nur schlechtes Wetter.', options: [['Schreib es auf.']] },
      tired: { text: '„Das steht in keinem meiner Bücher.“ Ysolde legt die Feder hin. „Ich habe es sie auch nicht gefragt. … Streicht den letzten Satz.“', options: [['Welchen Satz?']] },
    }),
    talk('talk_ysolde_heart', { needs: [B.heart] }, {
      a: { text: 'Auf Ysoldes Pult liegt ein neues Buch, leer bis auf zwei Wörter. „Erster Tag. Ich habe es viermal geschrieben, um sicherzugehen.“', options: [['Was kommt hinein?', 'bread'], ['Darfst du die Namen jetzt eintragen?', 'names']] },
      bread: { text: 'Wetter. Brotpreise. Wer wen geheiratet hat. Ich habe hundert Jahre lang den Weltuntergang katalogisiert. Ich möchte Brotpreise.', options: [['Brot gibt es bei Veyra.']] },
      names: { text: '„Sie haben mich noch nicht entbunden.“ Sie legt ein Band in die Seite. „Aber ich habe den Platz ausgemessen. Zwei Zeilen, nebeneinander.“', options: [['Lass sie frei.']] },
    }),
    talk('talk_ysolde_night', { needs: [B.heart], later: 'talk_ysolde_heart' }, {
      a: { text: 'Der Genauigkeit halber: Es war sechs Stunden und elf Minuten hell. Dann schloss sich die Nacht. In meinem Entwurf stand „für immer“. Ich habe es gestrichen.', options: [['Ist das nicht traurig?', 'sad'], ['Wie geht es weiter?', 'volume']] },
      sad: { text: 'Nein. „Für immer“ war das Wort, das Karhaz benutzte.', options: [['Dann ist es gut gestrichen.']] },
      volume: { text: 'Mit Band zwei. Schreibt mit, wie ihr sie jedes Mal überredet. Sie werden es euch schwerer machen, also variiert ein wenig. Die Leser werden es danken.', options: [['Wir geben uns Mühe.']] },
    }),
  ],
  idle: [
    { text: 'Bitte nichts mit nassen Fingern anfassen. Auch nicht mit blutigen. Da bin ich streng.' },
    { text: 'Mein Todestag stand einmal in einem Register. Die Schere lag gerade da.' },
    { text: 'In der Sprache von Valtheris gibt es siebzehn Wörter für Nacht. Für Morgen gab es eines. Es ist verstaubt.', until: B.heart },
    { text: 'Corvins Rechnungen führe ich unter Dichtung.' },
    { text: 'Ihr geht schon wieder links herum. Da steht nichts. Ach, macht nur.' },
    { text: 'Roggenbrot, zwei Kupfer. Steht jetzt im Buch. Ich habe es dreimal gelesen.', needs: [B.heart] },
  ],
};
