/**
 * Kapitel 5: Die Zitadelle der Eclipse. Erst durch das Tor, dann herausfinden, wo die Kette hängt und wer den Schlüssel hat, dann die Winden im
 * Nordturm anhalten, damit die Kette locker wird. Erst danach fallen die Anker, und nur noch das Herz der Eclipse hält die Sonne fest.
 */
import { citadelBack } from './back';
import type { ChapterDef } from './types';

export const citadel: ChapterDef = {
  region: 'citadel', bossLevel: 26,
  stages: [
    {
      level: 21, name: 'Die äußeren Höfe',
      story: {
        id: 'cit_gate', kind: 'hold', by: 'veyra', name: 'Das Tor der Splitter', what: 'Schlösser', sites: ['z_vorhof', 'z_sued'],
        why: 'Das innere Tor der Zitadelle hat drei Schlösser. In jedes gehört ein Splitter der Sonne. Den vierten braucht Reesa für das Portal.',
        mark: { look: 'rune_stone', prompt: 'Splitter einsetzen', hold: 1.8, lit: true },
        // Die Glut aus Reesas Feuer hält die Splitter im Schloss warm, solange das Tor langsam aufgeht
        keep: {
          look: 'rune_stone', stock: 'brazier', name: 'Das letzte Schloss', short: 'Schloss', bring: 'Geht zum letzten Schloss', start: 'Setzt den dritten Splitter ein', prompt: 'Splitter einsetzen',
          seen: 'Das Tor geht langsam auf! Folgt dem Pfeil, von dort kommen sie!', feed: 'Glut nachlegen', fell: 'Der Splitter ist herausgefallen. Setzt ihn wieder ein!', again: 'Setzt den Splitter wieder ein', retry: 'Splitter wieder einsetzen',
          lost: 'Das Tor ist wieder zugefallen. Der Auftrag ist gescheitert.', boon: 'Das Tor ist halb offen',
        },
        goal: 'Setzt die Splitter ein', found: ['Der Splitter vom Hohlen Hirsch passt! Das erste Schloss ist offen.', 'Der Splitter aus Valtheris passt! Jetzt fehlt nur noch der vom Orakel.', 'Alle drei Schlösser sind offen!'],
        then: 'Beschützt das Schloss, bis das Tor offen ist', won: 'Das Tor steht offen und geht nicht mehr zu. Ihr seid in der Zitadelle!',
      },
    },
    {
      level: 22, name: 'Das Haus der Sonnenhüter',
      story: {
        id: 'cit_diary', kind: 'escort', by: 'ysolde', name: 'Das Dienstbuch der Sonnenhüter', what: 'Seiten', sites: ['z_hallen', 'z_nord', 'z_ketten'], rooms: ['', '', 'Bibliothek der Leeren Bücher'],
        why: 'Niemand weiß, wo die Kette der Sonne festgemacht ist. Ysolde glaubt, dass es im Dienstbuch der Sonnenhüter steht, und will selbst mitkommen.',
        mark: { look: 'bookshelf', prompt: '', npc: 'ysolde' },
        goal: 'Begleitet Ysolde zu den Regalen', found: ['Ysolde liest vor: „Die Kette hängt an zwei Ankern hinter dem Nordturm.“', 'Ysolde liest vor: „Den Schlüssel zum Nordturm hat der Kettenmeister.“', 'Ysolde liest leise: „Wir wollen niemandem wehtun. Bitte helft uns!“'],
        then: 'Bringt Ysolde zurück', won: 'Ysolde ist in Sicherheit. Jetzt wisst ihr, wo die Anker sind und wer den Schlüssel hat.',
      },
    },
    {
      level: 23, name: 'Die Kettenhallen',
      story: {
        id: 'cit_master', kind: 'hunt', by: 'veyra', name: 'Der Kettenmeister', what: 'Kämpfe', sites: ['z_ketten', 'z_hallen'], foe: 'chain_master', rooms: ['', '', 'Die Gefesselte Sonne'],
        why: 'Der Kettenmeister hat den Schlüssel zum Nordturm. Er gibt ihn nicht her, denn er glaubt, dass die freie Sonne alles verbrennt.',
        goal: 'Findet den Kettenmeister', found: ['Er zieht sich an einer Kette davon! Folgt ihm.', 'Er ist schwer verletzt und flieht noch einmal!'],
        won: 'Der Kettenmeister ist besiegt. Ihr habt den Schlüssel zum Nordturm!',
      },
    },
    {
      level: 24, name: 'Der Nordturm',
      story: {
        id: 'cit_tower', kind: 'free', by: 'brannoc', name: 'Die Winden im Nordturm', what: 'Gefangene', sites: ['z_turm', 'z_nord'],
        why: 'Drei Gefangene müssen im Nordturm die Winden drehen, die die Kette spannen. Sind sie frei, hängt die Kette locker, sagt Brannoc.',
        mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
        goal: 'Befreit die Gefangenen', found: ['Einer ist frei, und eine Winde steht still. Zwei drehen sich noch.', 'Zwei Winden stehen still. Eine dreht sich noch.', 'Alle Winden stehen still! Bringt die drei zurück zum Portal!'],
        then: 'Bringt die Gefangenen zurück', won: 'Alle drei sind in Sicherheit, und die Kette hängt endlich locker.',
      },
    },
    {
      level: 25, name: 'Die Anker der Kette',
      story: {
        id: 'cit_anchors', kind: 'seals', by: 'brannoc', name: 'Die Anker der Kette', what: 'Bolzen', sites: ['z_hallen', 'z_ketten', 'z_sued'], rooms: ['', '', 'Vertäuung der Letzten Scholle'],
        why: 'Zwei Anker halten die Kette der Sonne, und drei Bolzen halten die Anker in der Mauer. Die Kette ist jetzt locker. Schlagt die Bolzen heraus!',
        mark: { look: 'chain_pillar', prompt: '' },
        goal: 'Schlagt die Bolzen heraus', found: ['Der erste Bolzen ist heraus. Die Anker wackeln schon!', 'Der zweite Bolzen ist heraus, und ein Anker fällt!', 'Beide Anker sind gefallen! Die ganze Zitadelle ist hinter euch her. Lauft zum Portal!'],
        then: 'Lauft zum Portal', won: 'Jetzt hält nur noch das Herz der Eclipse die Sonne fest!',
      },
    },
  ],
  boss: {
    id: 'cit_heart', kind: 'boss', by: 'veyra', name: 'Das Herz der Eclipse', what: 'Boss', sites: ['z_herz_1', 'z_herz_2', 'z_herz_3'],
    why: 'Im Herzen der Eclipse sind die beiden Sonnenhüter gefangen. Zerschlagt das letzte Stück der Kette, dann sind sie frei. Und die Sonne auch.',
    goal: 'Geht zum Herzen der Eclipse', found: [], won: 'Die Sonne ist frei!',
  },
  pool: [
    {
      id: 'cit_seeds', kind: 'salvage', by: 'corvin', name: 'Saatgut für morgen', what: 'Fässer', sites: ['z_vorhof', 'z_turm', 'z_nord'],
      why: 'Wenn die Sonne wieder scheint, will jeder etwas anpflanzen. In der Zitadelle liegt trockenes Saatgut, und Corvin will es vor allen anderen.',
      mark: { look: 'barrel', prompt: 'Fass aufheben', hold: 0.8 },
      goal: 'Bringt das Saatgut zum Karren', found: ['Ein Fass Weizen ist verladen. Zwei fehlen noch.', 'Ein Fass Bohnen ist verladen. Eines fehlt noch.', 'Und Tomatensamen! Corvin wird tanzen. Aber die Wachen haben euch entdeckt!'],
      then: 'Verteidigt das Saatgut', won: 'Weizen, Bohnen und Tomaten. Jetzt fehlt nur noch die Sonne.',
    },
    {
      id: 'cit_iron', kind: 'traces', by: 'brannoc', name: 'Eisen aus der Kette', what: 'Kettenstücke', sites: ['z_ketten', 'z_sued', 'z_hallen'],
      why: 'Nur Eisen aus der Kette ist so hart wie die Kette selbst. Brannoc braucht drei Stücke davon, um damit eure Waffen zu härten.',
      mark: { look: 'chain_pillar', prompt: 'Kettenstück abschlagen', hold: 1.8 },
      goal: 'Sammelt Eisen aus der Kette', found: ['Das erste Stück ist ab. Es ist schwerer, als es aussieht.', 'Das zweite Stück ist ab. Das Klirren hat jemand gehört!', 'Das dritte Stück ist ab. Jetzt kommen sie alle!'],
      then: 'Besiegt die Wachen', won: 'Brannoc hat genug Eisen. Eure Waffen werden härter als die Kette.',
    },
    {
      id: 'cit_clocks', kind: 'traces', by: 'ysolde', name: 'Zwölf nach fünf', what: 'Uhren', sites: ['z_nord', 'z_turm', 'z_vorhof'],
      why: 'Als Karhaz die Sonne anketten ließ, blieben in der Zitadelle drei Uhren stehen. Ysolde braucht die genaue Uhrzeit für ihr Buch.',
      mark: { look: 'obelisk', prompt: 'Uhr ablesen', hold: 1.4 },
      goal: 'Lest die alten Uhren ab', found: ['Die erste Uhr steht auf zwölf nach fünf.', 'Die zweite Uhr steht auch auf zwölf nach fünf. Ihr hört Schritte!', 'Zwölf nach fünf, auch hier. Mitten im Sonnenaufgang! Jetzt haben sie euch entdeckt.'],
      then: 'Besiegt die Wachen', won: 'Jetzt weiß Ysolde genau, wann es dunkel wurde: um zwölf nach fünf.',
    },
    {
      id: 'cit_heralds', kind: 'free', by: 'veyra', name: 'Schon wieder die Boten', what: 'Boten', sites: ['z_sued', 'z_ketten', 'z_vorhof'],
      why: 'Reesas drei Boten sollten allen im Tal sagen, dass die Sonne bald zurückkommt. Akolythen haben sie erwischt. Ja, es sind dieselben drei.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit Reesas Boten', found: ['Der erste Bote ist frei. Er wird ein bisschen rot.', 'Zwei Boten sind frei. Einer sitzt noch.', 'Alle drei sind wieder frei. Bringt sie zurück zum Portal!'],
      then: 'Bringt die Boten zurück', won: 'Die Boten sind frei und laufen gleich weiter. Bald weiß es das ganze Tal.',
    },
    {
      id: 'cit_band', kind: 'free', by: 'corvin', name: 'Die Musik ist weg', what: 'Musikanten', sites: ['z_hallen', 'z_nord', 'z_turm'],
      why: 'Corvin hat drei Musikanten für das Fest bestellt, das er am ersten Sonnentag feiern will. Sie sind falsch abgebogen und sitzen in Käfigen.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit die Musikanten', found: ['Der Trommler ist frei. Er hat noch beide Stöcke.', 'Die Flöte ist auch dabei. Eine Geige fehlt noch.', 'Die Musik ist vollzählig. Bringt alle zurück zum Portal!'],
      then: 'Bringt die Musikanten zurück', won: 'Die Musik ist gerettet. Jetzt braucht Corvin nur noch ein Fest.',
    },
    {
      id: 'cit_beacon', kind: 'hold', by: 'talla', name: 'Ein Zeichen für das Tal', what: 'Holz und Feuer', sites: ['z_ketten', 'z_vorhof', 'z_sued'],
      why: 'Im Tal glaubt niemand, dass ihr wirklich in der Zitadelle seid. Talla sagt: Macht dort ein Feuer, das alle sehen, und lasst es nicht ausgehen!',
      mark: { look: 'crate', prompt: 'Brennholz mitnehmen', hold: 1.2 },
      goal: 'Holt Brennholz', found: ['Das erste Holz habt ihr. Eine Ladung fehlt noch.', 'Das reicht. Bringt es zur Feuerstelle!', 'Das ganze Tal weiß jetzt, dass ihr hier oben kämpft.'],
      then: 'Haltet das Feuer am Brennen', won: 'Unten im Tal zünden sie jetzt auch Feuer an. Sie haben euch gesehen!',
    },
    {
      id: 'cit_dark', kind: 'dark', by: 'veyra', name: 'Die dunkelste Stunde', what: 'Risse', sites: ['z_hallen', 'z_turm', 'z_sued'],
      why: 'In der Zitadelle sind drei Risse offen, und gestern stand ein Schattenjäger vor dem Hoftor. Schließt wenigstens einen, bittet Reesa.',
      mark: { look: 'rift', prompt: 'Riss schließen', hold: 2 },
      goal: 'Schließt einen Riss', found: ['Der erste Riss ist zu. Damit ist der Auftrag erfüllt.', 'Der zweite Riss ist zu. Hinter dem letzten wird es richtig gefährlich!', 'Alle drei Risse sind zu!'],
      then: 'Kehrt heim oder schließt weitere Risse', won: 'Alle Risse sind zu. Vor dem Hoftor bleibt es heute Nacht ruhig.',
    },
    {
      id: 'cit_crystals', kind: 'seals', by: 'ysolde', name: 'Die dunklen Kristalle', what: 'Kristalle', sites: ['z_turm', 'z_hallen', 'z_nord'],
      why: 'Drei Kristalle saugen in der Zitadelle das Licht auf. Ysolde sagt: Zerschlagt sie, sonst seht ihr am Ende die Hand vor Augen nicht.',
      mark: { look: 'crystal_violet', prompt: '' },
      goal: 'Zerschlagt die Kristalle', found: ['Der erste Kristall ist zersprungen. Zwei fehlen noch.', 'Zwei sind zersprungen. Hier wird es schon heller!', 'Alle Kristalle sind zersprungen! Jetzt sehen euch auch die Wachen. Lauft zum Portal!'],
      then: 'Lauft zum Portal', won: 'In den Hallen ist es wieder hell genug, um seine Füße zu sehen.',
    },
    {
      id: 'cit_poison', kind: 'seals', by: 'veyra', name: 'Gift für unseren Brunnen', what: 'Giftkrüge', sites: ['z_nord', 'z_ketten', 'z_vorhof'],
      why: 'Akolythen brauen Gift und wollen es in unseren Brunnen schütten. Reesas Boten haben sie belauscht. Zerschlagt die Krüge, bevor sie aufbrechen!',
      mark: { look: 'urn', prompt: '' },
      goal: 'Zerschlagt die Giftkrüge', found: ['Der erste Krug ist zerschlagen. Zwei fehlen noch.', 'Zwei Krüge sind zerschlagen. Einer fehlt noch.', 'Das ganze Gift ist ausgelaufen! Das riechen sogar die Akolythen. Lauft zum Portal!'],
      then: 'Lauft zum Portal', won: 'Das Gift ist weg. Aus unserem Brunnen kann man weiter trinken.',
    },
    {
      id: 'cit_altars', kind: 'seals', by: 'maera', name: 'Gebete um die Nacht', what: 'Altäre', sites: ['z_sued', 'z_turm', 'z_hallen'], rooms: ['', 'Der Zerbrochene Altar'],
      why: 'Akolythen beten an drei Altären dafür, dass es für immer dunkel bleibt. Maera betet seit Jahren dagegen an und hätte gern Verstärkung.',
      mark: { look: 'altar', prompt: '' },
      goal: 'Zerstört die Altäre', found: ['Der erste Altar ist zerstört. Zwei fehlen noch.', 'Zwei Altäre sind zerstört. Einer fehlt noch.', 'Alle Altäre sind zerstört! Das nehmen sie euch übel. Lauft zum Portal!'],
      then: 'Lauft zum Portal', won: 'Hier betet niemand mehr um die Nacht. Jetzt betet nur noch Maera.',
    },
    {
      id: 'cit_knight', kind: 'hunt', by: 'talla', name: 'Der Schwarze Ritter', what: 'Kämpfe', sites: ['z_vorhof', 'z_nord', 'z_ketten'], foe: 'black_knight',
      why: 'Ein Ritter in schwarzer Rüstung lauert am inneren Tor. Vor Jahren hat er Tallas beste Schülerin getötet. Besiegt ihn, bevor er noch jemanden erwischt.',
      goal: 'Findet den Schwarzen Ritter', found: ['Er weicht zurück! Folgt ihm.', 'Sein Schild ist zerbrochen, und er flieht noch einmal!'],
      won: 'Der Schwarze Ritter ist besiegt. Talla wird heute laut singen.',
    },
    {
      id: 'cit_preacher', kind: 'hunt', by: 'ysolde', name: 'Der Nachtprediger', what: 'Kämpfe', sites: ['z_turm', 'z_sued', 'z_hallen'], foe: 'night_preacher',
      why: 'Ein Akolyth erzählt jede Nacht vor der Hofmauer, dass die Sonne böse ist. Zwei Leute glauben ihm schon. Ysolde ist empört.',
      goal: 'Findet den Nachtprediger', found: ['Er löst sich in Schatten auf! Folgt seiner Spur.', 'Ihm gehen die Worte aus, und er flieht noch einmal!'],
      won: 'Der Nachtprediger schweigt. Bald sieht jeder selbst, wie die Sonne ist.',
    },
    {
      id: 'cit_prowler', kind: 'hunt', by: 'corvin', name: 'Der Schleicher', what: 'Kämpfe', sites: ['z_hallen', 'z_sued', 'z_ketten'], foe: 'prowler',
      why: 'Ein Schattenjäger schleicht jedem nach, der durch das Portal geht. Corvin hat ihn zweimal hinter seinem Wagen gesehen und schläft nicht mehr.',
      goal: 'Findet den Schleicher', found: ['Er verschwindet im Schatten! Folgt seiner Spur.', 'Er hinkt und verschwindet noch einmal!'],
      won: 'Der Schleicher ist besiegt. Corvin schaut trotzdem noch einmal nach.',
    },
  ],
  back: citadelBack,
  wish: {
    from: 1,
    quest: {
      id: 'cit_lanterns', kind: 'traces', by: 'veyra', name: 'Reesas Laternen', what: 'Laternen', sites: ['z_nord', 'z_ketten', 'z_hallen'], rooms: ['', '', 'Kammer der Zwei Stimmen'],
      why: 'Reesa wünscht sich, dass die Sonnenhüter nicht mehr im Dunkeln warten. Zündet für sie drei Laternen mit dem Feuer aus unserem Hof an.',
      mark: { look: 'lantern', prompt: 'Laterne anzünden', hold: 1.6, lit: true },
      goal: 'Zündet Reesas Laternen an', found: ['Die erste brennt. Eine Frau flüstert in der Ferne: „Bruder, siehst du das Licht?“', 'Die zweite brennt. Ein Mann antwortet: „Ja. Da kommt jemand zu uns!“', 'Alle drei brennen. „Danke!“, rufen die beiden. Das haben auch die Akolythen gehört!'],
      then: 'Beschützt die Laterne', won: 'Die Laternen leuchten weiter. Die Sonnenhüter wissen jetzt, dass ihr kommt.',
    },
  },
};
