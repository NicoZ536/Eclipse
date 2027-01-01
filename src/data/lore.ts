/** Fundstücke. Je Gebiet schreibt eine Person, und die Seiten erzählen der Reihe nach eine kleine Geschichte. Reihenfolge = Lesereihenfolge. */
import type { RegionId } from '../contracts/ids';
import { FROST_LORE } from './story/frost';
import { LIGHT_LORE } from './story/light';
import { CHAIN_LORE } from './story/chain';
import { SEA_LORE } from './story/sea';
import { SEA_READY } from './stages';
import { MORNING_LORE } from './story/morning';
import { UNDER_LORE } from './story/under';
export interface LoreDef { id: string; region: RegionId; title: string; text: string }
/** Seiten eines Schreibers: Kennung, Überschrift, Text */
const pages = (region: RegionId, list: [id: string, title: string, text: string][]): LoreDef[] => list.map(([id, title, text]) => ({ id, region, title, text }));
export const LORE: LoreDef[] = [
  // Die Letzte Glut: Reesa als Kind und wie der Hof entstand
  ...pages('hub', [
    ['veyra_1', 'Reesas Tagebuch, Tag 1', 'Ich heiße Reesa und bin sieben. Heute ist die Sonne weggegangen. Auf unserem Feld lag danach ein Stein, der leuchtet und warm ist. Mama sagt, ich soll ihn niemandem zeigen.'],
    ['veyra_2', 'Reesas Tagebuch, Tag 3', 'Unser Nachbar ist gestorben und am nächsten Tag wieder aufgestanden. Er wollte in unser Haus. Da habe ich ihm den warmen Stein gezeigt, und er ist weggelaufen.'],
    ['veyra_3', 'Reesas Tagebuch, Tag 40', 'Mama hat den Stein ins Feuer gelegt. Seitdem kommt kein Toter mehr auf unseren Hof. Elf Leute wohnen jetzt bei uns. Ich muss mein Bett mit zwei Kindern teilen.'],
    ['veyra_4', 'Reesas Tagebuch, Jahr 12', 'Wir nennen unseren Hof jetzt „Die Letzte Glut“. Mama ist im Herbst gestorben. Sie ist nicht wieder aufgestanden, das Feuer hat sie beschützt. Jetzt passe ich darauf auf.'],
    ['veyra_5', 'Reesas Tagebuch, Jahr 60', 'Ein Händler hat erzählt, dass es noch vier Splitter gibt. Mächtige Wesen bewachen sie. Mit allen vieren könnte man die Zitadelle öffnen. Wir bräuchten nur jemanden, der sich das traut.'],
    ['veyra_6', 'Reesas Tagebuch, Jahr 100', 'Heute Nacht habe ich Wanderer von der Straße geholt. Sie waren fast tot, aber der Splitter im Feuer hat sie gerettet. Sobald sie wach sind, frage ich sie, ob sie uns helfen.'],
  ]),
  // Die Verlorenen Wälder: Jost, der Holzfäller, sieht, wie der Hirsch den Splitter verschluckt
  ...pages('woods', [
    ['jost_1', 'Jost an Anna, erster Brief', 'Liebe Anna, ich fälle heute Holz bei den alten Eichen. Gestern hatte ich mich verlaufen, aber der große Hirsch hat mir den Weg gezeigt. Das macht er bei jedem. Morgen bin ich zu Hause.\n\nDein Jost'],
    ['jost_2', 'Jost an Anna, zweiter Brief', 'Liebe Anna, heute ist die Sonne verschwunden, und etwas Leuchtendes ist in den Wald gefallen. Der Hirsch steht davor und lässt niemanden heran. Ich warte, bis es wieder hell wird.\n\nDein Jost'],
    ['jost_3', 'Jost an Anna, dritter Brief', 'Liebe Anna, hier sind Soldaten von Fürst Karhaz. Sie suchen das leuchtende Ding. Der Hirsch hat es verschluckt, damit sie es nicht finden! Ich habe es gesehen und nichts verraten.\n\nDein Jost'],
    ['jost_4', 'Jost an Anna, vierter Brief', 'Liebe Anna, der Hirsch ist krank. Er leuchtet von innen und schreit die ganze Nacht. Gestern hat er alle zwölf Soldaten umgerannt. Früher hat er nicht einmal Hasen erschreckt.\n\nDein Jost'],
    ['jost_5', 'Jost an Anna, fünfter Brief', 'Liebe Anna, ich finde nicht mehr aus dem Wald. Hinter mir wachsen die Wege zu. Ich glaube, der Hirsch lässt niemanden mehr gehen, damit keiner Karhaz etwas erzählt.\n\nDein Jost'],
    ['jost_6', 'Jost an Anna, sechster Brief', 'Liebe Anna, die toten Soldaten laufen wieder herum. Ich schlafe jetzt oben in einem Baum. Mach dir keine Sorgen, ich habe noch Käse.\n\nDein Jost'],
    ['jost_7', 'Josts letzter Zettel', 'An alle, die das hier finden: Bitte helft dem Hirsch! Er war immer gut zu uns, und er kann nichts dafür. Und wenn ihr aus dem Wald kommt, grüßt meine Anna von mir.\n\nJost, Holzfäller'],
  ]),
  // Die Ruinen von Valtheris: Mira von der Stadtwache über ihren Hauptmann, den späteren Gefallenen Wächter
  ...pages('valtheris', [
    ['mira_1', 'Wachbuch von Valtheris, Seite 1', 'Der König hat unserem Hauptmann einen Splitter der Sonne gegeben. Er soll ihn bewachen, bis die Sonne zurück ist. Der Hauptmann hat es geschworen, und er hält immer sein Wort.\n\nMira, Stadtwache'],
    ['mira_2', 'Wachbuch von Valtheris, Seite 2', 'Die Soldaten von Fürst Karhaz stehen vor der Stadt. Sie wollen den Splitter. Der König hat Nein gesagt. Wir haben das Königstor mit zwei Siegeln verschlossen.\n\nMira, Stadtwache'],
    ['mira_3', 'Wachbuch von Valtheris, Seite 3', 'Tag zwölf der Belagerung. Das Brot wird knapp. Der Hauptmann gibt seines den Kindern und behauptet, er hätte schon gegessen. Hat er nicht.\n\nMira, Stadtwache'],
    ['mira_4', 'Wachbuch von Valtheris, Seite 4', 'Karhaz’ Soldaten sind in der Stadt! Wir haben alle Familien durch die Keller hinausgebracht, vierhundert Menschen. Der Hauptmann ist allein am Königstor geblieben, damit wir Zeit haben.\n\nMira, Stadtwache'],
    ['mira_5', 'Wachbuch von Valtheris, Seite 5', 'Der Hauptmann ist tot. Er ist am Königstor gefallen, aber den Splitter haben sie nicht bekommen. Er hielt ihn so fest, dass ihn niemand aus seiner Hand lösen konnte.\n\nMira, Stadtwache'],
    ['mira_6', 'Wachbuch von Valtheris, Seite 6', 'Ich war noch einmal in der Stadt. Der Hauptmann steht wieder am Tor, als Toter. Er hat mich nicht erkannt. „Halt, Dieb!“, hat er gerufen, und ich bin weggelaufen.\n\nMira, Stadtwache'],
    ['mira_7', 'Wachbuch von Valtheris, letzte Seite', 'Ich bin jetzt alt und komme nicht mehr her. Falls jemand den Hauptmann einmal ablöst: Sagt ihm bitte, dass alle vierhundert überlebt haben. Das wollte er bestimmt wissen.\n\nMira, Stadtwache'],
  ]),
  // Das Versunkene Heiligtum: Elin, Schülerin des Orakels
  ...pages('sanctum', [
    ['elin_1', 'Elins Heft, Seite 1', 'Heute war mein erster Tag im Heiligtum! Ich darf beim Orakel lernen. Sie sieht die Zukunft im Wasser, aber nur, wenn es ganz still ist. Ich rede leider sehr viel.\n\nElin, neun Jahre'],
    ['elin_2', 'Elins Heft, Seite 2', 'Das Orakel hat heute geweint. Sie hat im Wasser gesehen, wie Fürst Karhaz die Sonne ankettet. Morgen geht sie in die Stadt und warnt alle.\n\nElin'],
    ['elin_3', 'Elins Heft, Seite 3', 'Alle haben sie ausgelacht. Der Bürgermeister hat gesagt, dass man die Sonne nicht anketten kann, das weiß doch jedes Kind. Auf dem Heimweg hat das Orakel kein Wort gesagt.\n\nElin'],
    ['elin_4', 'Elins Heft, Seite 4', 'Die Sonne ist weg, das Orakel hatte recht. Ein Splitter ist durch unser Dach ins Wasser gefallen. Sie bewacht ihn jetzt. Jetzt würden ihr alle glauben, aber sie will mit niemandem mehr reden.\n\nElin'],
    ['elin_5', 'Elins Heft, Seite 5', 'Karhaz’ Soldaten sind am Damm. Das Orakel sagt, dass sie ihn heute Nacht öffnen. Sie hat uns alle hinausgeschickt. Sie selbst bleibt beim Splitter.\n\nElin'],
    ['elin_6', 'Elins Heft, Seite 6', 'Das Heiligtum ist voll Wasser gelaufen. Wir standen oben und haben sie rufen hören. Keiner ist hineingegangen, alle hatten zu viel Angst. Ich auch.\n\nElin'],
    ['elin_7', 'Elins Heft, letzte Seite', 'Liebes Orakel, es tut mir so leid. Wir hätten dir glauben und dich retten müssen. Wenn jemand das hier liest und dich trifft, soll er dir das bitte sagen.\n\nDeine Elin'],
  ]),
  // Die Aschelande: Berta, Köchin bei Karhaz, über Linn und die Kette
  ...pages('ashlands', [
    ['berta_1', 'Bertas Küchenbuch, Sommer', 'Die kleine Linn hat heute sechs Pfannkuchen gegessen und den siebten dem Hund gegeben. Ihr Vater, Fürst Karhaz, hat so gelacht, dass er sich hinsetzen musste.\n\nBerta, Köchin'],
    ['berta_2', 'Bertas Küchenbuch, Winter', 'So einen kalten Winter hatten wir noch nie. Wir heizen schon mit den Stühlen. Linn hustet. Der Fürst trägt sie die ganze Nacht im Haus herum. Morgen schickt er sie in seine Winterburg am Pass, dort gibt es noch Brennholz.\n\nBerta, Köchin'],
    ['berta_3', 'Bertas Küchenbuch, ein Morgen', 'Linn ist auf dem Weg zur Winterburg erfroren. Sie war sechs. Ich habe trotzdem Pfannkuchen gemacht, weil ich nicht wusste, was ich sonst tun soll.\n\nBerta, Köchin'],
    ['berta_4', 'Bertas Küchenbuch, Frühling', 'Der Fürst redet nur noch mit dem Schmied. Er lässt eine Kette bauen, dicker als ein Baum. Damit will er die Sonne festbinden. „Nie wieder Winter“, sagt er immer.\n\nBerta, Köchin'],
    ['berta_5', 'Bertas Küchenbuch, der Tag danach', 'Er hat es wirklich getan. Die Sonne hängt an der Zitadelle, gleich hinter den Hügeln. Bei uns ist es so heiß, dass die Fenster schmelzen. Überall sonst soll es jetzt dunkel sein.\n\nBerta, Köchin'],
    ['berta_6', 'Bertas Küchenbuch, Ernte', 'Unsere Felder brennen, und die Leute ziehen fort. Ich habe den Fürsten gebeten, die Sonne loszulassen. Er hat gesagt: „Dann wird es wieder Winter.“\n\nBerta, Köchin'],
    ['berta_7', 'Bertas Küchenbuch, letzte Seite', 'Ich gehe heute auch. Der Fürst sitzt allein am Krater, mit einem Splitter der Sonne in der Hand. Ich habe ihm Pfannkuchen hingestellt. Er war einmal ein guter Mann.\n\nBerta, Köchin'],
  ]),
  // Die Zitadelle der Eclipse: das Dienstbuch der beiden Sonnenhüter, die zum Herzen werden
  ...pages('citadel', [
    ['keepers_1', 'Dienstbuch der Sonnenhüter, Seite 1', 'Sonne pünktlich aufgegangen, 5 Uhr 12. Meine Schwester hat verschlafen, ich habe alles allein gemacht. Das steht jetzt für immer in diesem Buch.\n\nDer Bruder'],
    ['keepers_2', 'Dienstbuch der Sonnenhüter, Seite 2', 'Sonne pünktlich aufgegangen, 5 Uhr 10. Mein Bruder vergisst, dass ich dieses Buch auch lese. Er schnarcht übrigens. Das steht jetzt auch für immer hier.\n\nDie Schwester'],
    ['keepers_3', 'Dienstbuch der Sonnenhüter, Seite 3', 'Fürst Karhaz hat uns besucht. Er wollte wissen, wie schwer die Sonne ist. Er tut mir leid, seine Tochter ist gestorben. Aber die Frage war seltsam.\n\nDie Schwester'],
    ['keepers_4', 'Dienstbuch der Sonnenhüter, Seite 4', 'Karhaz baut eine Festung um unser Haus. Angeblich will er uns beschützen. Heute haben seine Leute eine Kette gebracht, länger als die ganze Straße.\n\nDer Bruder'],
    ['keepers_5', 'Dienstbuch der Sonnenhüter, Seite 5', 'Er hat die Kette um die Sonne geworfen! Wir haben versucht, sie loszumachen, und jetzt hält die Kette uns auch fest. Mein Bruder hält meine Hand.\n\nDie Schwester'],
    ['keepers_6', 'Dienstbuch der Sonnenhüter, Seite 6', 'Wir können unsere Hände nicht mehr voneinander lösen. Kommt jemand in unsere Nähe, zwingt uns die Kette, ihn anzugreifen. Wir wollen das nicht.\n\nDer Bruder'],
    ['keepers_7', 'Dienstbuch der Sonnenhüter, letzte Seite', 'Wer auch immer das liest: Zerschlagt die Kette! Habt keine Angst, uns wehzutun. Wir möchten nur noch einmal sehen, wie die Sonne aufgeht.\n\nBeide'],
  ]),
  // Die Frostkrone: Halvar, der Kutscher, über Linns letzte Fahrt
  ...FROST_LORE, ...LIGHT_LORE,
  ...CHAIN_LORE,
  // Das Nebelmeer: Elske Falk über die neunzehn Schiffe
  ...(SEA_READY ? SEA_LORE : []),
  // Das Land im Morgen: Albrecht, der Haushofmeister, über den letzten Sommer mit Linn und die Abfahrt
  ...MORNING_LORE,
  // Die Unterstadt: Greta, die Bäckerin, über das Leben hinter der Kellertür
  ...UNDER_LORE,
];
const byId = new Map(LORE.map((l) => [l.id, l]));
export const loreById = (id: string): LoreDef | undefined => byId.get(id);
export const loreOf = (region: RegionId): LoreDef[] => LORE.filter((l) => l.region === region);
