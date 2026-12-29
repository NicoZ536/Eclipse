/** Die Unterstadt nach dem Nebelmeer: wer um den nächsten Schritt bittet und was der letzte geändert hat. Nur mit eingeschalteter Etappe 7 (./index). Nach Osric übernehmen die Gespräche in data/npcs/under. */
import { adoptedFlag, doneFlag, dueFlag } from '../../chapters/flags';
import { BOSS_FLAG as B, talk, type TalkLine } from '../types';
import type { ChapterTalks } from './index';

const done = (step: string) => doneFlag(`cellar_${step}`), open = (step: string) => `open_cellar_${step}`, due = (step: string) => dueFlag(`cellar_${step}`);
/** Wer Osric vor diesem Kapitel besiegt hat, hört nichts über Schritte, die er nie gegangen ist. */
const old = adoptedFlag('undercity');
export const undercity: ChapterTalks = {
  maera: [
    talk('talk_maera_cellar_knocks', { needs: [due('knocks'), 'talk_ysolde_underway'], until: [done('knocks'), B.osric, old] }, {
      a: { tone: 'surprised', text: 'Ich war mit Runas Schlüssel an der Kellertür. Er passt, und er dreht sich sogar! Aber die Tür geht nicht auf. Auf der anderen Seite hält jemand zu.', options: [['Da unten ist jemand?', 'knock']] },
      knock: { tone: 'think', text: 'Es kommt noch besser. Als ich gehen wollte, hat es geklopft, ganz tief unten. Dreimal kurz, dann Pause. Das höre ich nachts schon seit Wochen, und Mäuse zählen nicht bis drei.', options: [['Wie kommen wir hinunter?', 'pipes']] },
      pipes: { tone: 'neutral', text: 'Reesas Portal bringt euch hinein. Durch die Keller laufen alte Wasserrohre: Klopft an drei Stellen zurück, dann wissen wir mehr. Geht auf Erde und Moos, sonst hört euch der ganze Keller.', options: [['Dreimal klopfen. Verstanden.']] },
    }),
    talk('talk_maera_cellar_oven', { needs: [done('bell')], until: [done('oven'), B.osric, old] }, {
      a: { tone: 'think', text: 'Mit Gretas Glocke kommt die eine Hälfte sofort. Die andere schläft weiter. Ich kenne das. Mich weckt eine Glocke auch nicht, aber Frühstück schon.', options: [['Frühstück? Dort unten?', 'bread']] },
      bread: { tone: 'happy', text: 'Gretas Ofen steht noch. Ich habe zwei Säcke Mehl durch die Kellerluken geworfen, allerdings durch die falschen. Findet die Säcke, heizt den Ofen an und lasst ihn nicht ausgehen!', options: [['Es gibt also frisches Brot.', 'smell'], ['Wir backen.']] },
      smell: { tone: 'happy', text: 'Seit hundert Jahren das erste. Wer davon nicht aufwacht, den hole ich selbst.', options: [['Wir backen.']] },
    }),
  ],
  talla: [
    talk('talk_talla_cellar_crier', { needs: [done('knocks')], until: [done('crier'), B.osric, old] }, {
      a: { tone: 'surprised', text: 'Da unten sind Leute, und sie klopfen zurück? Und warum kommen die dann nicht einfach zur Tür?', options: [['Jemand ruft, sie sollen unten bleiben.', 'crier']] },
      crier: { tone: 'angry', text: 'Wenzel, der Ausrufer! Ein Mann, eine Stimme, und die hört nie auf! Damals hat er alle in den Keller geschickt, weil es dort sicher sei. Er ruft es heute noch, und die Braven gehorchen.', options: [['Dann bringen wir ihn zum Schweigen.', 'tip']] },
      tip: { tone: 'happy', text: 'Reißt erst seine Aushänge ab, dann kommt er selbst! Und wenn er brüllt: Steht still! Dann fallen seine Zuhörer über ihn her und nicht über euch.', options: [['Stillstehen. Ausgerechnet von dir.']] },
    }),
    talk('talk_talla_cellar_awake', { needs: [done('oven')], until: [B.osric, old] }, {
      a: { tone: 'laugh', text: 'Ich habe heute mit verbundenen Augen trainiert, damit ich weiß, wie das für die Leute dort unten ist! Drei Schritte, dann stand da ein Fass.', options: [['Und das Fass?', 'barrel']] },
      barrel: { tone: 'neutral', text: 'Steht noch. Ich nicht so. Im Ernst: Die gehen seit hundert Jahren so herum und fallen nicht um. Vor denen habe ich Respekt!', options: [['Wir auch, Talla.']] },
    }),
  ],
  ysolde: [
    talk('talk_ysolde_cellar_bell', { needs: [done('crier')], until: [done('bell'), B.osric, old] }, {
      a: { tone: 'happy', text: 'Ihr habt mir eine Seite aus einem Backbuch mitgebracht! Von Greta, der Bäckerin. Sie hat dort unten für alle sechzig gekocht und mittags mit einer Handglocke geläutet.', options: [['Und auf die Glocke haben alle gehört?', 'bell']] },
      bell: { tone: 'think', text: 'Immer! Diesem Klang würden sie heute noch folgen, sogar blind. Leider hat sie jetzt jemand, der gar nicht mehr aufhört zu läuten. Die Leute nennen ihn den Dauerläuter.', options: [['Den finden wir. Man hört ihn ja.']] },
    }),
    talk('talk_ysolde_cellar_osric', { needs: [done('walk')], until: [B.osric, old] }, {
      a: { tone: 'surprised', text: 'Jetzt weiß ich, wer die Tür zuhält: Osric, ein Ratsherr! Er hat damals abgeschlossen, obwohl noch sechzig Leute unten waren. Später ist er selbst hinuntergegangen, aber aufgemacht hat er nie.', options: [['Warum macht er nicht auf?', 'fear']] },
      fear: { tone: 'sad', text: 'Er glaubt, sie wollen sich rächen. Dabei will Greta nur wissen, ob ihr Laden noch steht. Wenn er „Ruhe im Saal!“ ruft, bleibt sofort stehen! Das ist wie unter der morschen Decke.', options: [['Und die Tür?', 'door']] },
      door: { tone: 'think', text: 'Runas Schlüssel steckt schon. Läutet die Glocken im Saal, dann kommen euch die Leute durch die Tür zu Hilfe. Sechzig gegen einen, das hält kein Ratsherr aus!', options: [['Dann schließen wir jetzt auf.']] },
    }),
  ],
  veyra: [
    talk('talk_veyra_cellar_walk', { needs: [done('oven')], until: [done('walk'), B.osric, old] }, {
      a: { tone: 'happy', text: 'Riecht ihr das auch? Der ganze Hof hat heute Morgen Hunger bekommen. Und unten sind jetzt wirklich alle wach? Dann holt sie doch durch das Portal!', options: [['Tote können nicht hindurch. Und sie sehen nichts.', 'lead']] },
      lead: { tone: 'think', text: 'Dann müssen sie durch die Tür. Nehmt Gretas Glocke! Wer sie trägt, läutet beim Laufen, und die Leute gehen dem Klang nach. Bleibt ihr stehen, dann warten sie.', options: [['Und die Verlorenen?', 'foes'], ['Wir holen sie alle.']] },
      foes: { tone: 'neutral', text: 'Die hören die Glocke leider auch. Läutet eine von den großen Glocken an der Wand, dann laufen sie dorthin. Und lasst niemanden zurück. Das ist ihnen schon einmal passiert.', options: [['Wir holen sie alle.']] },
    }),
  ],
  brannoc: [
    talk('talk_brannoc_cellar_locks', { needs: [open('locks')], until: [B.osric, old] }, {
      a: { tone: 'think', text: 'In den Kellern sind drei Schlösser von meinem Urgroßvater. Ich habe nur seine Zeichnungen. Gesehen habe ich noch keines.', options: [['Willst du mitkommen?', 'come']] },
      come: { tone: 'happy', text: 'Wenn ihr so fragt. Der Werkzeugkasten ist schon gepackt. Seit Dienstag. Ich fasse auch nichts an.', options: [['Natürlich nicht, Brannoc.']] },
    }),
    talk('talk_brannoc_cellar_after', { needs: [done('locks')], until: [B.osric, old] }, {
      a: { tone: 'think', text: 'Gutes Handwerk. Alle drei. Aber wisst ihr, was mich stört? Man kann sie nur von einer Seite aufmachen.', options: [['Und die Leute waren auf der anderen.', 'side']] },
      side: { tone: 'sad', text: 'Ja. Er hat das bestimmt nicht so gemeint. Er hat bloß nicht gefragt. Ich frage ab jetzt.', options: [['Das ist eine gute Regel.']] },
    }),
  ],
  corvin: [
    talk('talk_corvin_cellar_map', { needs: [done('crier')], until: [B.osric, old] }, {
      a: { tone: 'think', text: 'Rein aus Neugier: Habt ihr dort unten zufällig drei Leute mit Schatzkarten getroffen? Mit sehr ähnlichen Schatzkarten?', options: [['Hast du ihnen die verkauft?', 'sold']] },
      sold: { tone: 'surprised', text: 'Verkauft ist so ein hartes Wort! Ich habe ihnen Hoffnung vermietet. Außerdem gibt es dort unten wirklich etwas Wertvolles. Ich hatte nur nicht gewusst, dass es Leute sind.', options: [['Das war fast schön, Corvin.']] },
    }),
  ],
};
/** Alltagszeilen, solange das Kapitel läuft: was man im Hof von unten merkt */
export const undercityIdle: Record<string, TalkLine[]> = {
  veyra: [
    { needs: [due('knocks')], tone: 'neutral', text: 'Klopft unten an die alten Rohre, sagt Maera. Wenn jemand zurückklopft, wissen wir, dass wir uns beeilen müssen.' },
    { needs: [due('crier')], tone: 'neutral', text: 'Wenzel ruft noch immer, dass alle im Keller bleiben sollen. Solange man ihn hört, traut sich dort unten niemand heraus.' },
    { needs: [due('bell')], tone: 'neutral', text: 'Der Dauerläuter hat Gretas Essensglocke. Geht einfach dorthin, wo es am lautesten ist.' },
    { needs: [due('oven')], tone: 'happy', text: 'Maera hat Mehl in den Keller geworfen, und jetzt soll Gretas Ofen wieder an. Bringt uns ein Brot mit, ja?' },
    { needs: [due('walk')], tone: 'neutral', text: 'Die Leute sind wach. Holt sie mit Gretas Glocke ab und bringt sie zur großen Kellertür.' },
    { needs: [due('osric')], tone: 'sad', text: 'Sechzig Leute stehen vor der großen Tür, und Osric hält sie zu. Geht zu ihm. Ich glaube, er wartet auch schon lange.' },
    { needs: [done('knocks')], until: [B.osric, old], tone: 'think', text: 'Ich lege nachts manchmal das Ohr auf den Boden. Seit ihr geklopft habt, klopft es dort unten viel fröhlicher.' },
  ],
  maera: [{ needs: [done('oven')], until: [B.osric, old], tone: 'happy', text: 'Greta hat ausrichten lassen, das Mehl sei zu grob gewesen. Sie ist also richtig wach.' }],
  talla: [{ needs: [done('crier')], until: [B.osric, old], tone: 'laugh', text: 'Seit Wenzel still ist, bin ich wieder die Lauteste weit und breit. So gehört sich das!' }],
  ysolde: [{ needs: [done('bell')], until: [B.osric, old], tone: 'happy', text: 'Ich habe Gretas Glocke nur einmal kurz geläutet. Corvin stand sofort mit einem Teller da.' }],
  corvin: [{ needs: [done('walk')], until: [B.osric, old], tone: 'think', text: 'Sechzig Leute ohne Schuhe, ohne Hut und ohne Frühstück. Ich rechne gerade und komme auf nichts. Die kriegen das umsonst.' }],
};
/** Ein Satz beim Betreten, je Auftrag einer: Er sagt, was einen erwartet, und keiner kommt zweimal. */
export const cellarArrival: Record<string, TalkLine> = {
  cellar_knocks: { tone: 'think', text: 'Psst. Hier unten hört man jeden Schritt. Bleiben wir auf dem Moos und suchen die Rohre.' },
  cellar_crier: { tone: 'surprised', text: 'Hört ihr ihn? „Alle in den Keller!“ Und das ruft er seit hundert Jahren, jeden Tag.' },
  cellar_bell: { tone: 'laugh', text: 'Da vorn läutet es schon wieder. Verlaufen können wir uns heute jedenfalls nicht.' },
  cellar_oven: { tone: 'think', text: 'Hier riecht es noch ein bisschen nach Mehl. Oder nach sehr altem Mehl.' },
  cellar_walk: { tone: 'happy', text: 'Die Ersten warten schon. Nehmt die Glocke, sie folgen nur dem Klang.' },
  cellar_osric: { tone: 'threat', text: 'Hinter diesen Stuben liegt die große Tür. Dort steht Osric, und er lässt keinen durch.' },
  cellar_seekers: { tone: 'laugh', text: 'Überall Löcher, und in keinem war etwas. Corvins Karten sind wirklich gut verkauft.' },
  cellar_files: { tone: 'surprised', text: 'Regale bis zur Decke! Ysolde darf das nie sehen, sonst zieht sie hier ein.' },
  cellar_hinges: { tone: 'neutral', text: 'Quietsch. Da war die erste Tür. Brannoc hat recht, das hält kein Mensch aus.' },
  cellar_beams: { tone: 'think', text: 'Hier fehlt eine Stütze. Und da auch. Wir sollten nirgends lange stehen bleiben.' },
  cellar_dark: { tone: 'sad', text: 'Keine einzige Kerze brennt mehr. Eigentlich müssten es sechzig sein.' },
  cellar_family: { tone: 'happy', text: 'Eine Fußmatte, mitten im Keller! „Bei Lindners bitte klopfen“ steht darauf.' },
  cellar_bats: { tone: 'think', text: 'Unter diesen Glocken schläft etwas, und zwar kopfüber. Seid leise.' },
  cellar_locks: { tone: 'happy', text: 'Brannoc ist schon vorgegangen. Er sagt, er schaut nur. Er hat drei Zangen in der Hand.' },
  cellar_moss: { tone: 'happy', text: 'So weich! Hier könnte man eine ganze Armee verstecken. Oder sehr viele Frösche.' },
  cellar_hatches: { tone: 'think', text: 'Unter diesem Pflaster sitzen sechzig Leute und atmen seit hundert Jahren dieselbe Luft.' },
};
