/** Kapitel 2: Die Ruinen von Valtheris. Erst ein sicheres Lager, dann der Weg zum Königstor: aus der Stadtchronik, über die Mauer, auf den Marktplatz und durch die Siegel. */
import { valtherisBack } from './back';
import type { ChapterDef } from './types';

const CAGE = { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true, npc: 'woodcutter' } as const;
export const valtheris: ChapterDef = {
  region: 'valtheris', bossLevel: 11,
  stages: [
    {
      level: 6, name: 'Der Stadtrand',
      story: {
        id: 'valtheris_camp', kind: 'traces', by: 'veyra', name: 'Ein Lager in der Stadt', what: 'Feuerschalen', sites: ['v_tor', 'v_terrasse', 'v_mauer'], rooms: ['', '', 'Lager am Stadtrand'],
        why: 'Kaum kommt ihr aus dem Portal, fallen Verlorene über euch her. Vor der Glut aus Reesas Feuer haben sie Angst. Zündet damit drei Feuerschalen an!',
        mark: { look: 'brazier', prompt: 'Feuerschale anzünden', hold: 1.4, lit: true },
        goal: 'Zündet die Feuerschalen an', found: ['Die erste Feuerschale brennt. Die Verlorenen weichen zurück!', 'Die zweite brennt. Ein paar wollen sie wieder löschen!', 'Alle drei brennen. Jetzt greifen sie das Lager an!'],
        then: 'Verteidigt das Lager', won: 'Das Lager steht, und die Verlorenen trauen sich nicht mehr heran.',
      },
    },
    {
      level: 7, name: 'Das alte Archiv',
      story: {
        id: 'valtheris_chronicle', kind: 'salvage', by: 'ysolde', name: 'Die Stadtchronik', what: 'Truhen', sites: ['v_gassen', 'v_garten', 'v_west'], rooms: ['', 'Die Verstummte Bibliothek'],
        why: 'Niemand im Hof kennt den Weg zum Königstor. In der Stadtchronik ist ein Stadtplan, sagt Ysolde. Sie liegt in drei schweren Truhen in den Ruinen.',
        mark: { look: 'crate', prompt: 'Truhe hochheben', hold: 0.8 },
        goal: 'Bringt die Truhen zum Karren', found: ['Die erste Truhe ist auf dem Karren. Obenauf liegt ein Stadtplan!', 'Die zweite Truhe ist auf dem Karren. Eine fehlt noch.', 'Die Chronik ist vollständig. Aber jetzt greifen Verlorene den Karren an!'],
        then: 'Verteidigt den Karren', won: 'Ihr habt die ganze Stadtchronik. Bringt sie Ysolde!',
      },
    },
    {
      level: 8, name: 'Die Stadtmauer',
      story: {
        id: 'valtheris_wall', kind: 'hunt', by: 'ysolde', name: 'Die Mauerhauptfrau', what: 'Kämpfe', sites: ['v_mauer', 'v_koenig'], foe: 'wall_captain', rooms: ['Garnison der Nachtwache', '', 'Wehrgang der Schützen'],
        why: 'Der Weg zum Marktplatz führt an der Stadtmauer entlang. Dort schießen tote Schützen auf jeden, weil ihre Hauptfrau es ihnen noch immer befiehlt.',
        goal: 'Findet die Mauerhauptfrau', found: ['Sie zieht sich zurück! Folgt ihr.', 'Sie ist schwer verletzt und zieht sich noch einmal zurück!'],
        won: 'Die Mauerhauptfrau ist besiegt. Der Weg zum Marktplatz ist frei.',
      },
    },
    {
      level: 9, name: 'Der Marktplatz',
      story: {
        id: 'valtheris_market', kind: 'hold', by: 'veyra', name: 'Ein Portal am Marktplatz', what: 'Kristalle', sites: ['v_gassen', 'v_oben', 'v_turm'], rooms: ['', '', 'Marktgasse der Tuchweber'],
        why: 'Vom Lager bis zum Königstor ist es zu weit. Am Marktplatz steht ein alter Portalstein. Mit zwei Kristallen kann Reesa dort ein Portal öffnen.',
        mark: { look: 'crystal_blue', prompt: 'Kristall herausbrechen', hold: 1.2 },
        keep: {
          look: 'rune_stone', portal: true, stock: 'crystal_blue', name: 'Das Portal', short: 'Portal', bring: 'Bringt die Kristalle zum Marktplatz', start: 'Öffnet das Portal', prompt: 'Portal öffnen',
          seen: 'Die Verlorenen haben das Licht gesehen. Folgt dem Pfeil, von dort kommen sie!', feed: 'Kristall einsetzen', fell: 'Das Portal ist zugegangen. Öffnet es wieder!', again: 'Öffnet das Portal wieder', retry: 'Portal wieder öffnen',
          lost: 'Der Portalstein ist zerbrochen. Der Auftrag ist gescheitert.', boon: 'Das Portal gibt euch Kraft',
        },
        goal: 'Holt die Kristalle', found: ['Der erste Kristall leuchtet noch. Einen braucht ihr noch.', 'Das sind genug. Bringt die Kristalle zum Marktplatz!', 'Das Portal öffnet sich!'],
        then: 'Beschützt das Portal', won: 'Das zweite Portal steht fest. Bis zum Königstor ist es nicht mehr weit!',
      },
    },
    {
      level: 10, name: 'Vor dem Königstor',
      story: {
        id: 'valtheris_seals', kind: 'seals', by: 'ysolde', name: 'Die Torsiegel', what: 'Torsiegel', sites: ['v_koenig', 'v_oben', 'v_west'],
        why: 'Drei Siegel halten das Königstor zu. Zwei sind von der Stadtwache, das dritte hat der Wächter selbst gesetzt, als er schon tot war.',
        mark: { look: 'altar', prompt: '' },
        goal: 'Brecht die Torsiegel', found: ['Ein Torsiegel ist gebrochen. Zwei fehlen noch.', 'Zwei sind gebrochen. Eines fehlt noch.', 'Alle Siegel sind gebrochen! Die ganze Stadt hat es gehört. Lauft zum Portal!'],
        then: 'Lauft zum Portal', won: 'Das Königstor ist offen. Dahinter wartet der Gefallene Wächter.',
      },
    },
  ],
  boss: {
    id: 'valtheris_guardian', kind: 'boss', by: 'veyra', name: 'Der Gefallene Wächter', what: 'Boss', sites: ['v_waechter_1', 'v_waechter_2', 'v_waechter_3'],
    why: 'Am Königstor bewacht ein toter Ritter den zweiten Splitter der Sonne. Er hält jeden für einen Dieb. Das Tor ist offen, jetzt müsst ihr an ihm vorbei.',
    goal: 'Geht zum Gefallenen Wächter', found: [], won: '',
  },
  pool: [
    {
      id: 'valtheris_ore', kind: 'traces', by: 'brannoc', name: 'Erz für Brannoc', what: 'Kisten', sites: ['v_koenig', 'v_garten', 'v_turm'],
      why: 'Brannoc hat kein Valtherit mehr. Ohne dieses Erz kann er keine Rüstung flicken. In den Ruinen stehen noch drei Kisten davon.',
      mark: { look: 'crate', prompt: 'Kiste aufbrechen', hold: 1.2 },
      goal: 'Holt das Valtherit', found: ['Die erste Kiste ist voll Erz.', 'Die zweite auch. Das Krachen hat Verlorene geweckt!', 'Das ist die letzte Kiste. Aber jetzt seid ihr umzingelt!'],
      then: 'Besiegt die Verlorenen', won: 'Das reicht für viele Rüstungen. Brannoc wird sich freuen.',
    },
    {
      id: 'valtheris_names', kind: 'traces', by: 'maera', name: 'Drei vergessene Namen', what: 'Grabsteine', sites: ['v_tor', 'v_west', 'v_oben'], rooms: ['', 'Die Gräberterrasse'],
      why: 'Bei Maera sind drei Seelen aus Valtheris, die ihren Namen vergessen haben. Ohne Namen kann sie nicht für sie beten. Lest ihn auf ihren Grabsteinen!',
      mark: { look: 'gravestone', prompt: 'Namen lesen', hold: 1.2 },
      goal: 'Lest die Namen auf den Gräbern', found: ['Auf dem ersten Grab steht: Kuno, Bäcker.', 'Auf dem zweiten steht: Hilda, Lehrerin. Hinter euch stöhnt es!', 'Auf dem dritten steht: Emmerich, Nachtwächter. Und da kommt die Nachtwache!'],
      then: 'Besiegt die Nachtwache', won: 'Kuno, Hilda und Emmerich. Jetzt kann Maera für sie beten.',
    },
    {
      id: 'valtheris_brothers', kind: 'free', by: 'talla', name: 'Drei Brüder und ein Esel', what: 'Brüder', sites: ['v_terrasse', 'v_turm', 'v_gassen'],
      why: 'Drei Brüder wollten durch Valtheris zu uns ziehen, aber nur ihr Esel ist angekommen. Talla glaubt, dass sie in der Stadt gefangen sind.',
      mark: CAGE,
      goal: 'Befreit die drei Brüder', found: ['Der erste Bruder ist frei. Er fragt nach dem Esel.', 'Zwei sind frei. Einer fehlt noch.', 'Alle drei sind frei. Bringt sie zurück zum Portal!'],
      then: 'Bringt die Brüder zurück', won: 'Die drei Brüder sind in Sicherheit. Der Esel wartet schon.',
    },
    {
      id: 'valtheris_masons', kind: 'free', by: 'veyra', name: 'Steine für die Hofmauer', what: 'Maurer', sites: ['v_koenig', 'v_oben', 'v_mauer'],
      why: 'Reesa hat drei Maurer in die Ruinen geschickt, denn unsere Hofmauer braucht neue Steine. Verlorene haben sie eingesperrt.',
      mark: CAGE,
      goal: 'Befreit die Maurer', found: ['Der erste Maurer ist frei. Er bleibt bei euch.', 'Zwei sind frei. Einer fehlt noch.', 'Alle drei sind frei. Bringt sie zurück zum Portal!'],
      then: 'Bringt die Maurer zurück', won: 'Die Maurer sind in Sicherheit, und Steine haben sie auch.',
    },
    {
      id: 'valtheris_rifts', kind: 'dark', by: 'veyra', name: 'Risse im Boden', what: 'Risse', sites: ['v_garten', 'v_mauer', 'v_tor'],
      why: 'Aus drei Rissen kommen jede Nacht Schattlinge, zuletzt bis vor unsere Hofmauer. Schließt so viele, wie ihr schafft. Es wird dort schnell dunkler!',
      mark: { look: 'rift', prompt: 'Riss schließen', hold: 2 },
      goal: 'Schließt die Risse', found: ['Ein Riss ist zu. Zwei sind noch offen.', 'Zwei Risse sind zu. Einer ist noch offen.', 'Alle drei Risse sind zu!'],
      then: 'Schließt weitere Risse oder kehrt heim', won: 'Hier kommen keine Schattlinge mehr heraus.',
    },
    {
      id: 'valtheris_banners', kind: 'seals', by: 'talla', name: 'Karhaz’ Banner', what: 'Banner', sites: ['v_terrasse', 'v_gassen', 'v_turm'],
      why: 'Als Fürst Karhaz die Stadt angriff, stellten seine Soldaten drei Banner auf. Um sie sammeln sich die Toten bis heute. Reißt sie herunter!',
      mark: { look: 'banner_torn', prompt: '' },
      goal: 'Reißt die Banner herunter', found: ['Ein Banner liegt am Boden. Zwei stehen noch.', 'Zwei liegen am Boden. Eines steht noch.', 'Alle Banner sind unten! Jetzt kommt sein ganzes Heer. Lauft zum Portal!'],
      then: 'Lauft zum Portal', won: 'Karhaz’ tote Soldaten wissen nicht mehr, wo sie sich treffen sollen.',
    },
    {
      id: 'valtheris_jailer', kind: 'hunt', by: 'talla', name: 'Der Kerkermeister', what: 'Kämpfe', sites: ['v_tor', 'v_garten', 'v_west'], foe: 'jailer',
      why: 'Ein toter Kerkermeister sperrt jeden ein, den er in Valtheris erwischt. Talla hat genug davon, ständig Leute aus Käfigen zu holen.',
      goal: 'Findet den Kerkermeister', found: ['Er läuft davon! Folgt seiner Spur.', 'Er blutet und läuft noch einmal davon!'],
      won: 'Der Kerkermeister ist besiegt. Er sperrt niemanden mehr ein.',
    },
    {
      id: 'valtheris_glutton', kind: 'hunt', by: 'maera', name: 'Der Nimmersatt', what: 'Kämpfe', sites: ['v_oben', 'v_turm', 'v_koenig'], foe: 'glutton',
      why: 'Seit drei Nächten kommt bei Maera keine Seele aus Valtheris mehr an. Ein Seelenfresser verschlingt sie unterwegs. Haltet ihn auf!',
      goal: 'Findet den Nimmersatt', found: ['Er flieht mit vollem Bauch! Folgt ihm.', 'Er wird schwächer und flieht noch einmal!'],
      won: 'Der Nimmersatt ist besiegt. Alle Seelen aus seinem Bauch sind frei.',
    },
    {
      id: 'valtheris_knights', kind: 'seals', by: 'maera', name: 'Ritter ohne Schlaf', what: 'Grüfte', sites: ['v_west', 'v_koenig', 'v_garten'], rooms: ['', 'Gruft der Schwurträger'],
      why: 'Drei tote Ritter stehen jede Nacht auf und wecken alle Toten in der Nähe. Brecht die Siegel an ihren Särgen, dann kann Maera sie zur Ruhe bringen.',
      mark: { look: 'coffin', prompt: '' },
      goal: 'Brecht die Siegel an den Särgen', found: ['Der erste Ritter hat Ruhe. Zwei fehlen noch.', 'Zwei Ritter haben Ruhe. Einer fehlt noch.', 'Alle drei haben Ruhe! Aber die geweckten Toten kommen. Lauft zum Portal!'],
      then: 'Lauft zum Portal', won: 'Heute Nacht steht hier keiner auf. Vielleicht kommt sogar Maera zum Schlafen.',
    },
    {
      id: 'valtheris_traders', kind: 'free', by: 'corvin', name: 'Corvins Kundschaft', what: 'Händler', sites: ['v_tor', 'v_garten', 'v_west'],
      why: 'Drei Händler wollten bei Corvin einkaufen und sind in Valtheris verschwunden. Er sagt, es geht ihm nur ums Geschäft. Er fragt aber jede Stunde nach.',
      mark: CAGE,
      goal: 'Befreit die Händler', found: ['Der erste Händler ist frei. Er bleibt bei euch.', 'Zwei sind frei. Einer fehlt noch.', 'Alle drei sind frei. Bringt sie zurück zum Portal!'],
      then: 'Bringt die Händler zurück', won: 'Die Händler sind in Sicherheit. Corvin gibt ihnen bestimmt etwas zu essen.',
    },
    {
      id: 'valtheris_giant', kind: 'hunt', by: 'veyra', name: 'Der Koloss', what: 'Kämpfe', sites: ['v_mauer', 'v_terrasse', 'v_gassen'], foe: 'stonefoot',
      why: 'Ein Koloss aus Stein stampft durch die Stadt und tritt ein Haus nach dem anderen ein. Wenn das so weitergeht, kommt bald niemand mehr durch.',
      goal: 'Findet den Koloss', found: ['Er stampft davon! Folgt dem Lärm.', 'Er bröckelt schon und stampft noch einmal davon!'],
      won: 'Der Koloss ist zerbrochen. Aus ihm bauen wir ein Stück Hofmauer.',
    },
    {
      id: 'valtheris_tools', kind: 'escort', by: 'brannoc', name: 'Brannoc sucht Werkzeug', what: 'Werkstätten', sites: ['v_gassen', 'v_koenig', 'v_oben'],
      why: 'In Valtheris gab es die besten Schmiede im Land. Brannoc will in drei Werkstätten nach Werkzeug suchen. Er kämpft nicht, passt also auf ihn auf.',
      mark: { look: 'weapon_rack', prompt: '', npc: 'brannoc' },
      goal: 'Bringt Brannoc zu den Werkstätten', found: ['Brannoc hat eine Zange gefunden. Er lächelt fast.', 'Brannoc hat einen Hammer gefunden. Eine Werkstatt fehlt noch.', 'Brannoc hat alles, was er wollte. Bringt ihn zurück!'],
      then: 'Bringt Brannoc zum Portal', won: 'Brannoc ist wieder zu Hause. „Gut“, sagt er, und das ist bei ihm viel.',
    },
    {
      id: 'valtheris_beacon', kind: 'hold', by: 'talla', name: 'Ein Licht für Verirrte', what: 'Holzstapel', sites: ['v_terrasse', 'v_mauer', 'v_west'],
      why: 'Mehrere Familien haben sich im Dunkeln in Valtheris verlaufen. Ein großes Feuer zeigt ihnen den Weg. Haltet es am Brennen, bis alle da sind!',
      mark: { look: 'crate', prompt: 'Brennholz mitnehmen', hold: 1.2 },
      goal: 'Holt Brennholz', found: ['Der erste Stapel. Einen braucht ihr noch.', 'Das reicht für ein großes Feuer. Los, zündet es an!', 'Das Feuer brennt!'],
      then: 'Haltet das Feuer am Brennen', won: 'Alle Familien haben zum Feuer gefunden und sind in Sicherheit.',
    },
    {
      id: 'valtheris_shields', kind: 'salvage', by: 'talla', name: 'Schilde für den Sandplatz', what: 'Kisten', sites: ['v_tor', 'v_garten', 'v_turm'], rooms: ['', 'Garnison der Nachtwache'],
      why: 'Tallas Übungsschilde sind alle zerschlagen, und morgen will sie mit den Leuten im Hof üben. Die Stadtwache hatte drei Kisten voll. Holt sie!',
      mark: { look: 'crate', prompt: 'Kiste hochheben', hold: 0.8 },
      goal: 'Bringt die Kisten zum Karren', found: ['Die erste Kiste ist auf dem Karren. Die Schilde sind wie neu!', 'Zwei Kisten sind auf dem Karren. Eine fehlt noch.', 'Alle Kisten sind verladen. Jetzt greifen sie den Karren an!'],
      then: 'Verteidigt den Karren', won: 'Drei Kisten voller Schilde. Talla wird vor Freude laut werden.',
    },
  ],
  back: valtherisBack,
  wish: { from: 1, quest: {
    id: 'valtheris_corvin', kind: 'traces', by: 'corvin', name: 'Corvins Kasse', what: 'Kisten', sites: ['v_mauer', 'v_terrasse', 'v_gassen'],
    why: 'Verlorene haben vor drei Jahren Corvins Wagen überfallen. Drei seiner Kisten liegen noch in Valtheris, und in einer ist angeblich viel Gold.',
    mark: { look: 'crate', prompt: 'Corvins Kiste öffnen', hold: 1.2 },
    goal: 'Sucht Corvins Kisten', found: ['In der ersten Kiste sind nur Löffel.', 'In der zweiten sind Socken. Und ihr werdet beobachtet!', 'In der dritten liegt ein altes Kochbuch. Passt auf, Überfall!'],
    then: 'Besiegt die Angreifer', won: 'Gold war keines dabei. Bringt Corvin das Kochbuch, vielleicht freut er sich ja.',
  } },
};
