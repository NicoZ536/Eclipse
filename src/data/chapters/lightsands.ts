/**
 * Kapitel der Wüste am Leuchtturm (Etappe 4). Erst Kasimirs Spur, dann die Leute, die ihm helfen müssen, dann Licht, um sein Lager zu finden. Danach ist er selbst dran.
 * Zuletzt bringen die Helden Nesrin zurück, was er gestohlen hat. Sie sieht Fremde mit ihren Lampen und hält sie für Diebe.
 * Belohnung je Etappe: `perk`, die Wirkung steht in sim/world/sands. Bericht: docs/befunde/kapitel-wueste.md
 */
import type { ChapterDef } from './types';

export const lightsands: ChapterDef = {
  region: 'lightsands', bossLevel: 29,
  stages: [
    {
      level: 28, name: 'Kasimirs Spur', perk: { name: 'Der Wasserschlauch', text: 'In der Wüste hast du ab jetzt immer einen Trank mehr dabei.', icon: 'potion' },
      story: {
        id: 'sands_trail', kind: 'traces', by: 'guest_lodge', name: 'Kasimirs Spur', what: 'Lagerplätze', sites: ['l_strasse', 'l_kueste', 'l_rand'], rooms: ['Lager der letzten Karawane', 'Dünenkamm im Gegenwind'],
        why: 'Kasimir will das Licht aus dem Leuchtturm stehlen. Durchsucht seine alten Lagerplätze, dann wissen wir, wie er das anstellen will.',
        mark: { look: 'crate', prompt: 'Lager durchsuchen', hold: 1.6 },
        goal: 'Durchsucht Kasimirs Lager', found: ['Hier haben dreißig Leute geschlafen. Alle Lampen aus der Gegend haben sie mitgenommen.', 'Ein Zettel: „Finger weg vom Glas! Kasimir braucht jedes Stück.“', 'Eine Liste mit allen Lampenmachern der Wüste! Kasimirs Wachen haben euch gesehen.'],
        then: 'Besiegt Kasimirs Wachen', won: 'Kasimir braucht Lampenmacher. Nur sie können Gläser schleifen, in die Sonnenlicht hineinpasst.',
      },
    },
    {
      level: 28, name: 'Die Lampenmacher', perk: { name: 'Die Kopftücher', text: 'In der Wüste wird dir ab jetzt ein Viertel langsamer heiß.', icon: 'heat' },
      story: {
        id: 'sands_lampers', kind: 'free', by: 'veyra', name: 'Die Lampenmacher', what: 'Lampenmacher', sites: ['l_zelte', 'l_doerfer'], rooms: ['Zeltlager der Lampenmacher', 'Hof der Glasbläser'],
        why: 'Kasimir hat drei Lampenmacher eingesperrt. Sie sollen ihm Gläser für das Sonnenlicht schleifen. Holt sie raus, bevor sie fertig sind.',
        mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
        goal: 'Befreit die Lampenmacher', found: ['Einer ist frei. Er hat mit Absicht ganz langsam geschliffen.', 'Zwei sind frei. Der zweite hat Kasimir nur Fensterglas gegeben.', 'Alle drei sind frei. Bringt sie zurück zum Portal!'],
        then: 'Bringt die Lampenmacher zurück', won: 'Die Lampenmacher sagen: „Kasimirs Lager liegt im Dunkeln. Ohne Licht lauft ihr daran vorbei.“',
      },
    },
    {
      level: 28, name: 'Die drei großen Spiegel', perk: { name: 'Geölte Kurbeln', text: 'Holst du mit der Kurbel das Turmlicht, bleibt es 13 statt 9 Sekunden.', icon: 'lever' },
      story: {
        id: 'sands_mirrors', kind: 'light', by: 'ysolde', name: 'Die drei großen Spiegel', what: 'Spiegel', sites: ['l_rand', 'l_stadt', 'l_kueste'], rooms: ['Straße der blinden Spiegel', '', 'Halle der großen Linsen'],
        why: 'Kasimirs Lager liegt so dunkel, dass es niemand findet. Füllt drei alte Spiegel mit Turmlicht, dann wird es dort hell.',
        mark: { look: 'blind_mirror', prompt: '', lit: true },
        goal: 'Füllt die Spiegel mit Turmlicht', found: ['Der erste Spiegel leuchtet! Zwei sind noch dunkel.', 'Zwei leuchten. Hinter den Dünen steht etwas mit Fahnen. Einer fehlt noch.', 'Alle drei Spiegel leuchten!'],
        won: 'Jetzt seht ihr es: Zelte, Fahnen und sehr viele gestohlene Lampen. Das ist Kasimirs Lager!',
      },
    },
    {
      level: 29, name: 'Der letzte Hauptmann', perk: { name: 'Kasimirs Handbuch', text: 'In der Wüste erleiden geblendete Gegner von dir 40 statt 30 % mehr Schaden.', icon: 'book' },
      story: {
        id: 'sands_marshal', kind: 'hunt', by: 'guest_lodge', name: 'Der letzte Hauptmann', what: 'Wachposten', sites: ['l_stadt', 'l_doerfer'], rooms: ['', '', 'Kasimirs Feldlager'], foe: 'chain_marshal',
        why: 'Kasimir hat Jorid damals einsperren lassen, und er trägt das zwölfte Kettenglied. Besiegt ihn, dann schmiedet niemand mehr eine neue Kette.',
        how: 'Nehmt zwei Wachposten ein, dann kommt ihr in Kasimirs Feldlager. Dreht dort das Turmlicht auf ihn: So viel Licht hält sein Glas nicht aus.',
        goal: 'Nehmt Kasimirs Wachposten ein', found: ['Der erste Wachposten gehört euch. Im Topf ist noch warmer Eintopf.', 'Der zweite ist auch leer. Jetzt steht niemand mehr zwischen euch und Kasimir!'],
        then: 'Stellt Kasimir in seinem Feldlager', won: 'Kasimir ist besiegt, und das zwölfte Glied gehört euch. Es gibt keinen Hauptmann mehr.',
      },
    },
    {
      level: 29, name: 'Nesrins Lampen', perk: { name: 'Tariks Fächer', text: 'Im Schatten kühlst du in der Wüste doppelt so schnell ab.', icon: 'shaded' },
      story: {
        id: 'sands_lamps', kind: 'salvage', by: 'veyra', name: 'Nesrins Lampen', what: 'Lampen', sites: ['l_zelte', 'l_strasse', 'l_rand'], rooms: ['', 'Gräberfeld der Lichtgläubigen'],
        why: 'Kasimir hat Nesrin, der Lichtwärterin, drei Lampen gestohlen. Bringt sie ihr zurück! Vielleicht hört sie uns dann endlich zu.',
        mark: { look: 'brass_lamp', prompt: 'Lampe aufheben', hold: 0.8 },
        goal: 'Holt Nesrins Lampen', found: ['Die erste Lampe steht auf dem Karren. Sie brennt sogar noch!', 'Die zweite ist auch da. Eine fehlt noch.', 'Alle drei sind da! Aber Kasimirs Leute wollen sie behalten.'],
        then: 'Besiegt Kasimirs Leute', won: 'Ihr stellt die Lampen vor den Turm. Oben geht ein Fenster auf, und jemand ruft: „Diebe!“',
      },
    },
  ],
  boss: {
    id: 'sands_nesrin', kind: 'boss', by: 'ysolde', name: 'Nesrin, die Lichtwärterin', what: 'Boss', sites: ['l_nesrin_1', 'l_nesrin_2', 'l_nesrin_3'],
    why: 'Nesrin hält euch für Lichtdiebe. Haltet durch, bis sie euch glaubt! Nur sie weiß, wie Karhaz die Sonne festgebunden hat.',
    goal: 'Geht zu Nesrin an den Leuchtturm', found: [], won: 'Nesrin glaubt euch!',
  },
  pool: [
    {
      id: 'sands_village', kind: 'light', by: 'maera', name: 'Licht für sieben Dörfer', what: 'Spiegel', sites: ['l_doerfer', 'l_strasse', 'l_kueste'], rooms: ['Brunnenplatz der sieben Dörfer'],
      why: 'Die Seelen aus sieben Dörfern irren im Dunkeln herum. Maera bittet euch: Füllt drei Spiegel mit Licht, dann finden sie nach Hause.',
      mark: { look: 'blind_mirror', prompt: '', lit: true },
      goal: 'Füllt die Spiegel mit Turmlicht', found: ['Der erste Spiegel leuchtet. Irgendwo lacht ein Kind.', 'Zwei leuchten. Man hört Schritte im Sand, und sie klingen nicht böse.', 'Alle drei Spiegel leuchten!'],
      won: 'Die Seelen haben den Weg gefunden. Maera hat heute Nacht viel Besuch.',
    },
    {
      id: 'sands_polish', kind: 'escort', by: 'veyra', name: 'Tarik putzt Spiegel', what: 'Spiegel', sites: ['l_strasse', 'l_zelte'],
      why: 'Tarik, der Lampenmacher, will drei Spiegel putzen, die hundert Jahre lang keiner geputzt hat. Passt auf ihn auf! Er schaut dabei nie hoch.',
      mark: { look: 'blind_mirror', prompt: '', npc: 'tarik' },
      goal: 'Begleitet Tarik zu den Spiegeln', found: ['Der erste Spiegel glänzt. Tarik hat sich darin gekämmt.', 'Der zweite glänzt auch. Einer fehlt noch.', 'Alle drei glänzen! Bringt Tarik zurück zum Portal!'],
      then: 'Bringt Tarik zurück', won: 'Tarik ist wieder in seinem Zelt. Seinen Lappen hat er unterwegs verloren, sonst nichts.',
    },
    {
      id: 'sands_well', kind: 'hold', by: 'talla', name: 'Wasser für die Reisenden', what: 'Seil, Eimer und Brunnen', sites: ['l_doerfer', 'l_kueste'], rooms: ['', '', 'Brunnenplatz der sieben Dörfer'],
      why: 'Drei Familien ziehen heute durch die Wüste und haben kein Wasser mehr. Macht den alten Brunnen auf und haltet ihn, bis alle getrunken haben.',
      mark: { look: 'crate', prompt: 'Kiste mitnehmen', hold: 1.2 },
      keep: {
        look: 'well', stock: 'urn', name: 'Der Brunnen', short: 'Brunnen', bring: 'Bringt Seil und Eimer zum Brunnen', start: 'Öffnet den Brunnen', prompt: 'Brunnen öffnen', seen: 'Die Verlorenen haben auch Durst! Folgt dem Pfeil, von dort kommen sie.',
        feed: 'Winde reparieren', fell: 'Die Winde ist gebrochen. Öffnet den Brunnen wieder!', again: 'Öffnet den Brunnen wieder', retry: 'Brunnen wieder öffnen', lost: 'Der Brunnen ist eingestürzt. Der Auftrag ist gescheitert.', boon: 'Kaltes Wasser für alle',
      },
      goal: 'Holt Seil und Eimer', found: ['Das Seil habt ihr. Der Eimer fehlt noch.', 'Der Eimer hat nur ein kleines Loch. Bringt alles zum Brunnen!', 'Alle haben getrunken.'],
      then: 'Verteidigt den Brunnen', won: 'Alle Familien haben Wasser. Ein kleines Mädchen hat euch den Eimer bemalt.',
    },
    {
      id: 'sands_chains', kind: 'seals', by: 'brannoc', name: 'Reste der Kette', what: 'Kettenstücke', sites: ['l_stadt', 'l_kueste', 'l_rand'], rooms: ['Gruft der hundert Lampen'],
      why: 'Drei Stücke der alten Kette halten hier die Nacht fest. Zerschlagt sie, sagt Brannoc. Dann wird es irgendwann auch in der Wüste wieder Morgen.',
      mark: { look: 'chain_pillar', prompt: '' },
      goal: 'Zerschlagt die Kettenstücke', found: ['Das erste Stück ist kaputt. Zwei sind noch ganz.', 'Zwei sind kaputt. Eines ist noch ganz.', 'Alle drei sind kaputt! Das hat die halbe Wüste gehört. Lauft zum Portal!'],
      then: 'Lauft zum Portal', won: 'Am Himmel über der Wüste sieht man jetzt drei Sterne mehr.',
    },
    {
      id: 'sands_moth', kind: 'hunt', by: 'guest_lodge', name: 'Der Lampenfresser', what: 'Kämpfe', sites: ['l_strasse', 'l_zelte', 'l_doerfer'], foe: 'lamp_eater',
      why: 'Eine riesige Motte trinkt jede Nacht die Lampen am Weg leer, und die Leute verlaufen sich. Jorid nennt sie den Lampenfresser.',
      goal: 'Findet den Lampenfresser', found: ['Er flattert davon! Folgt dem Staub in der Luft.', 'Er wird langsamer und flattert noch einmal davon!'],
      won: 'Der Lampenfresser ist besiegt. Heute Nacht brennen alle Lampen bis zum Morgen.',
    },
    {
      id: 'sands_traders', kind: 'free', by: 'veyra', name: 'Die Händler ohne Lampe', what: 'Händler', sites: ['l_rand', 'l_strasse', 'l_stadt'],
      why: 'Drei Händler sind ohne Lampe in die Wüste gezogen, weil ihnen die Lampe zu teuer war. Jetzt sitzen sie in Käfigen. Holt sie bitte trotzdem.',
      mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' },
      goal: 'Befreit die Händler', found: ['Der erste Händler ist frei. Er fragt, was die Rettung kostet.', 'Zwei sind frei. Sie streiten, wer schuld ist. Einer fehlt noch.', 'Alle drei sind frei. Bringt sie zurück zum Portal!'],
      then: 'Bringt die Händler zurück', won: 'Alle Händler sind in Sicherheit. Reesa hat jedem eine Lampe verkauft.',
    },
    {
      id: 'sands_dark', kind: 'dark', by: 'talla', name: 'Dunkler als dunkel', what: 'Risse', sites: ['l_doerfer', 'l_zelte', 'l_stadt'],
      why: 'In der Wüste sind drei Risse offen, und mit jeder Minute kommt etwas Stärkeres heraus. Talla rät: Einen schließen und dann nichts wie weg!',
      mark: { look: 'rift', prompt: 'Riss schließen', hold: 2 },
      goal: 'Schließt einen Riss', found: ['Der erste Riss ist zu. Zwei sind noch offen.', 'Der zweite Riss ist zu. Talla wäre jetzt schon zu Hause!', 'Alle drei Risse sind zu!'],
      then: 'Kehrt heim oder schließt weitere Risse', won: 'Alle Risse sind zu. Es ist jetzt nur noch normal dunkel.',
    },
  ],
  // Rückwege: Was man für Spiegel und Kurbeln braucht, liegt in alten Gebieten
  back: [
    {
      id: 'sands_polishing', kind: 'traces', by: 'ysolde', name: 'Pulver für blinde Spiegel', what: 'Muschelbänke', sites: ['s_ufer', 's_becken'],
      why: 'Hundert Jahre alte Spiegel werden nur mit Muschelpulver wieder blank, steht in Ysoldes Buch. Die besten Muscheln liegen im Heiligtum.',
      mark: { look: 'coral', prompt: 'Muscheln sammeln', hold: 1.6 },
      goal: 'Sammelt Muscheln', found: ['Der erste Beutel ist voll. Zwei fehlen noch.', 'Der zweite Beutel ist voll. Etwas darin bewegt sich noch. Einer fehlt.', 'Alle Beutel sind voll! Die Ertrunkenen finden, das sind ihre Muscheln.'],
      then: 'Verteidigt die Beutel', won: 'Das Pulver reicht für alle Spiegel in der Wüste und für Ysoldes Lesebrille.',
    },
    {
      id: 'sands_handles', kind: 'salvage', by: 'brannoc', name: 'Griffe für die Kurbeln', what: 'Holzbündel', sites: ['w_hoefe', 'w_hang'],
      why: 'Drei Kurbeln in der Wüste haben keinen Griff mehr. Brannoc schnitzt neue, aber dafür braucht er trockenes Holz aus dem Wald.',
      mark: { look: 'firewood', prompt: 'Holz aufheben', hold: 0.8 },
      goal: 'Holt trockenes Holz', found: ['Das erste Bündel liegt auf dem Karren. Es riecht nach Harz.', 'Das zweite ist auch da. Eines fehlt noch.', 'Alle drei sind verladen! Aber der Wald gibt nichts gern her.'],
      then: 'Beschützt das Holz', won: 'Brannoc schnitzt schon. Er sagt, er habe noch nie etwas so Kleines gemacht.',
    },
  ],
  wish: {
    from: 1,
    quest: {
      id: 'sands_colors', kind: 'traces', by: 'guest_lodge', name: 'Drei Farben für Jorid', what: 'Farben', sites: ['l_kueste', 'l_doerfer', 'l_strasse'], rooms: ['', 'Der versunkene Koloss', 'Tempel ohne Dach'],
      why: 'Hundert Jahre lang hat Jorid nur Hauptleute gezeichnet, mit Kohle. Jetzt möchte sie etwas Schönes malen. Dafür fehlen ihr drei Farben.',
      mark: { look: 'urn', prompt: 'Farbe einpacken', hold: 1.6 },
      goal: 'Sammelt Farben für Jorid', found: ['Gelb, so wie die Dünen. Zwei Farben fehlen noch.', 'Türkis, von einem alten Kupferdach gekratzt. Eine fehlt noch.', 'Rot, aus einem Tonkrug! Und da kommen die Besitzer des Krugs.'],
      then: 'Verteidigt die Farben', won: 'Jorid hat jetzt Gelb, Türkis und Rot. Sie weiß auch schon, was sie malt.',
    },
  },
};
