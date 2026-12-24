/**
 * Das Land im Morgen, das letzte Kapitel: Verlorene wandern nach Osten, um in der Sonne einzuschlafen, aber jemand hängt dort alles zu. Zuerst fallen die
 * Webstühle, dann erzählen drei aus Albrechts Haushalt, was sie wissen. Die Morgenglocke ruft alle zusammen, und Brannoc trägt Linns Laterne voran bis vor
 * das Sommerhaus. Plan: docs/befunde/kapitel-morgenland.md.
 */
import type { ChapterDef } from './types';

export const morningland: ChapterDef = {
  region: 'morningland', bossLevel: 34,
  stages: [
    {
      level: 32, name: 'Die Felder im Dunst',
      perk: { icon: 'helm', name: 'Tallas Sonnenhut', text: 'Im Land im Morgen heilt dich Tageslicht um die Hälfte stärker.' },
      story: {
        id: 'morning_trail', kind: 'traces', by: 'veyra', name: 'Wohin gehen sie alle?', what: 'Lagerplätze', sites: ['m_felder', 'm_obst'],
        why: 'Jede Nacht ziehen Verlorene ganz friedlich nach Osten. Reesa will wissen, warum sie dort nicht zur Ruhe kommen. Folgt ihren Lagerplätzen!',
        mark: { look: 'straw_mat', prompt: 'Lager ansehen', hold: 1.4 },
        goal: 'Seht euch die Lagerplätze an', found: ['Neun Paar Schuhe stehen ordentlich in einer Reihe. Hier haben sich Verlorene zum Schlafen hingelegt.', 'Ein Zettel liegt im Stroh: „Weckt mich, wenn die Sonne kommt.“ Darüber hängt ein großes Tuch.', 'Überall Tücher, und die Knoten sind ganz frisch. Jemand hängt sie mit Absicht auf, und er hat euch gesehen!'],
        then: 'Besiegt die Tuchgänger', won: 'Jetzt wisst ihr es: Jemand hängt jede Nacht Tücher vor die Sonne, damit die Verlorenen nicht einschlafen.',
      },
    },
    {
      level: 32, name: 'Das Weberdorf',
      perk: { icon: 'gloves', name: 'Mechthilds Schere', text: 'Im Land im Morgen öffnest du Tücher und Läden doppelt so schnell.' },
      story: {
        id: 'morning_looms', kind: 'seals', by: 'corvin', name: 'Zweihundertzwölf Tücher', what: 'Webstühle', sites: ['m_dorf', 'm_garten'], chief: true,
        why: 'Was ihr am Tag herunterreißt, hängt am nächsten Morgen wieder. Corvin hat nachgezählt: Dafür müssen drei Webstühle die ganze Nacht laufen.',
        mark: { look: 'loom', prompt: '' },
        goal: 'Haltet die Webstühle an', found: ['Der erste Webstuhl steht still. Zwei klappern noch.', 'Der zweite Webstuhl steht. Am letzten sitzt jemand mit sehr vielen Armen.', 'Alle Webstühle stehen still, und Mechthild sitzt in der Sonne! Nur ihre Gehilfen sind wütend. Lauft zum Portal!'],
        then: 'Lauft zum Portal', won: 'Es wird kein neues Tuch mehr gewebt. Mechthild sagt: Albrecht, der Haushofmeister, hat sie angelogen.',
      },
    },
    {
      level: 33, name: 'Die Dorfstraße',
      perk: { icon: 'haste', name: 'Bertas Honigbrot', text: 'Im Land im Morgen bist du im Tageslicht 25 % schneller.' },
      story: {
        id: 'morning_witness', kind: 'free', by: 'ysolde', name: 'Drei, die sich erinnern', what: 'Eingesperrte', sites: ['m_haus', 'm_dorf'],
        why: 'Warum hat Albrecht solche Angst vor dem Licht? Drei Leute von früher haben sich an früher erinnert, und er hat sie sofort eingesperrt.',
        mark: { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true },
        goal: 'Befreit Albrechts Leute', found: ['Berta, die Köchin von Karhaz, ist frei. Sie sagt: „Er deckt jeden Morgen den Tisch für ein Kind, das nicht mehr kommt.“', 'Jost, der Stallknecht, ist frei. Er sagt: „Nachts ruft Albrecht im Schlaf, der Schlitten soll umkehren.“', 'Lore, das Zimmermädchen, ist frei. Sie sagt: „Er hat Angst, dass ihm etwas einfällt.“ Bringt alle drei zurück!'],
        then: 'Bringt sie zurück', won: 'Alle drei sind in Sicherheit. Albrecht quält etwas von früher, aber was es ist, hat er keinem gesagt.',
      },
    },
    {
      level: 33, name: 'Die Kapelle',
      perk: { icon: 'bell', name: 'Maeras Morgenlied', text: 'Im Land im Morgen schlafen Verlorene in deiner Nähe im Tageslicht schon bei 35 % Leben ein, sonst bei 25 %.' },
      story: {
        id: 'morning_bell', kind: 'hold', by: 'maera', name: 'Die Morgenglocke', what: 'Seil und Klöppel', sites: ['m_garten', 'm_felder'], rooms: ['', '', 'Kapelle der letzten Nacht'],
        why: 'Im Tal irren noch viele durch den Schatten und hören auf niemanden. Die Morgenglocke der Kapelle kennen sie aber alle. Ihr fehlen Seil und Klöppel.',
        mark: { look: 'crate', prompt: 'Kiste durchsuchen', hold: 1.2 },
        keep: {
          look: 'bell_frame', stock: 'crate', name: 'Die Glocke', short: 'Glocke', bring: 'Bringt Seil und Klöppel zur Kapelle', start: 'Läutet die Morgenglocke', prompt: 'Glocke läuten',
          seen: 'Das ganze Tal hört die Glocke, auch Albrechts Diener! Folgt dem Pfeil, von dort kommen sie.', feed: 'Seil nachknoten', fell: 'Das Seil ist gerissen. Läutet weiter!', again: 'Läutet die Glocke wieder', retry: 'Glocke wieder läuten',
          lost: 'Die Glocke ist vom Balken gefallen. Der Auftrag ist gescheitert.', boon: 'Die ersten bleiben stehen und hören zu',
        },
        goal: 'Sucht Seil und Klöppel', found: ['Ein langes Seil, noch ganz fest. Jetzt fehlt der Klöppel.', 'Der Klöppel! Jemand hat ihn in Leintücher gewickelt, damit er nicht mehr läutet.', 'Die Glocke läutet zum ersten Mal seit hundert Jahren!'],
        then: 'Beschützt die Glocke', won: 'Alle im Tal sind stehen geblieben und schauen nach Osten. Aber durch den Schatten traut sich keiner.',
      },
    },
    {
      level: 34, name: 'Der Weg zum Sommerhaus',
      perk: { icon: 'lantern', name: 'Brannocs Laterne', text: 'Im Land im Morgen machen dir Verlorene im Schatten keinen zusätzlichen Schaden mehr.' },
      story: {
        id: 'morning_lantern', kind: 'dawn', by: 'brannoc', name: 'Linns Laterne geht nach Hause', what: 'Wartende', sites: ['m_felder', 'm_dorf'],
        why: 'Die Glocke hat alle geweckt, durch den Schatten traut sich aber keiner. Brannoc trägt Linns Laterne voran, bis in den Garten, in dem sie so gern war.',
        mark: { look: 'cloth_line', prompt: '', npc: 'brannoc' }, band: ['snow_warden', 'frost_nurse', 'lost_soul'],
        goal: 'Bringt Linns Laterne zum Sommerhaus', found: ['Unter dem Tuch steht Halvar, der Kutscher. „Ich habe den Schlitten gelenkt“, sagt er. „Ich war schuld.“ Dann geht er mit.', 'Unter dem Tuch sitzt Edda, Linns Amme. „Nein, ich war schuld“, sagt sie. „Ich bin Holz holen gegangen.“ Halvar gibt ihr die Hand.', 'Das ist Berta, sie war schon vorausgegangen. „Ich habe Albrecht damals gerufen“, sagt sie. Im Sommerhaus fallen alle Läden zu: Er hat euch gesehen!'],
        then: 'Beschützt den Zug', won: 'Linns Laterne steht im Garten des Sommerhauses. Nur einer fehlt noch, und der hat sich eingeschlossen.',
      },
    },
  ],
  boss: {
    id: 'morning_albrecht', kind: 'boss', by: 'veyra', name: 'Albrecht, der Haushofmeister', what: 'Boss', sites: ['m_albrecht_1', 'm_albrecht_2', 'm_albrecht_3'],
    why: 'Halvar, Edda und Berta stehen im Garten und warten auf Albrecht. Er hat sich im Wintergarten eingeschlossen. Macht dort alle Fenster auf!',
    goal: 'Geht zu Albrecht in den Wintergarten', found: [], won: 'Albrecht hat es ausgesprochen. Im ganzen Tal wird es hell!',
  },
  pool: [
    {
      id: 'morning_scarecrow', kind: 'hunt', by: 'talla', name: 'Die Vogelscheuche läuft weg', what: 'Kämpfe', sites: ['m_obst', 'm_felder', 'm_park'], foe: 'walking_scarecrow',
      why: 'Eine Vogelscheuche ist von ihrem Feld gestiegen und verjagt jeden, der sich dort hinlegen will. Drei Meter groß! Talla ist ein bisschen neidisch.',
      goal: 'Findet die Vogelscheuche', found: ['Sie läuft davon, mit riesigen Schritten! Folgt der Spur aus Stroh.', 'Ihr ist der Hut heruntergefallen. Sie rennt noch einmal weg, diesmal ohne!'],
      won: 'Die Vogelscheuche liegt im Heu. Die Krähen sitzen schon auf ihr und wirken sehr zufrieden.',
    },
    {
      id: 'morning_apples', kind: 'salvage', by: 'corvin', name: 'Äpfel für alle', what: 'Apfelkisten', sites: ['m_obst', 'm_park', 'm_haus'],
      why: 'In den Obstwiesen liegen hundert Jahre alte Apfelsorten im Gras, und niemand hebt sie auf. Corvin kann das kaum mit ansehen.',
      mark: { look: 'crate', prompt: 'Apfelkiste aufheben', hold: 0.8 },
      goal: 'Bringt die Äpfel zum Karren', found: ['Die erste Kiste ist verladen. Ein Apfel fehlt, und euer Begleiter kaut.', 'Die zweite Kiste ist verladen. Eine fehlt noch.', 'Alle Äpfel sind verladen! Leider mögen Verlorene auch Äpfel.'],
      then: 'Verteidigt die Äpfel', won: 'Drei Kisten Äpfel. Corvin riecht an jedem einzelnen und sagt eine ganze Weile gar nichts.',
    },
    {
      id: 'morning_dark', kind: 'dark', by: 'maera', name: 'Drei Stellen ohne Morgen', what: 'Risse', sites: ['m_dorf', 'm_garten', 'm_haus'],
      why: 'An drei Stellen im Tal wird es auch ohne Tücher nicht hell. Dort sind Risse, aus denen Dunkelheit kommt. Schließt wenigstens einen!',
      mark: { look: 'rift', prompt: 'Riss schließen', hold: 2 },
      goal: 'Schließt einen Riss', found: ['Der erste Riss ist zu. Zwei sind noch offen.', 'Der zweite Riss ist zu. Der letzte ist der größte!', 'Alle drei Risse sind zu!'],
      then: 'Kehrt heim oder schließt weitere Risse', won: 'Alle Risse sind zu. Jetzt wird es überall hell, wo kein Tuch mehr hängt.',
    },
    {
      id: 'morning_sleepless', kind: 'dawn', by: 'maera', name: 'Drei, die nicht schlafen können', what: 'Schlaflose', sites: ['m_park', 'm_obst', 'm_garten'],
      why: 'Drei alte Bekannte von euch sind bis ins Tal gelaufen und finden trotzdem keine Ruhe. Maera geht mit dem Licht voran und holt sie ab.',
      mark: { look: 'cloth_line', prompt: '', npc: 'maera' }, band: ['cap_chainer', 'kiln_warden', 'town_crier'],
      goal: 'Holt die Schlaflosen ab', found: ['Das ist Bodo, der ganz vorn an der Kette der Sonne gezogen hat. „Darf ich jetzt wirklich Feierabend machen?“, fragt er.', 'Das ist Egil, der Köhler. Er trägt Brennholz unter dem Arm. „Für die, denen ich keines gegeben habe“, sagt er.', 'Das ist Wenzel, der Ausrufer. Er ruft: „Hier entlang, hier ist es wirklich sicher!“ Leider hören das auch Albrechts Diener.'],
      then: 'Beschützt den Zug', won: 'Bodo, Egil und Wenzel liegen nebeneinander im Gras. Bodo schnarcht.',
    },
    {
      id: 'morning_beacon', kind: 'hold', by: 'veyra', name: 'Ein Feuer auf dem Hügel', what: 'Holz und Feuer', sites: ['m_haus', 'm_dorf', 'm_felder'], rooms: ['', '', 'Reesas Hügel'],
      why: 'Wer nachts ankommt, findet das Tal nicht. Runa hat Reesa erzählt, wie sie es auf dem Meer machen: ein großes Feuer, das man von überall sieht.',
      mark: { look: 'firewood', prompt: 'Brennholz mitnehmen', hold: 1.2 },
      goal: 'Holt Brennholz', found: ['Das erste Holz habt ihr. Eine Ladung fehlt noch.', 'Das reicht. Tragt es auf den Hügel!', 'Unten im Dunst gehen kleine Lichter in eure Richtung.'],
      then: 'Haltet das Feuer am Brennen', won: 'Das Feuer brennt bis zum Morgen. Von hier oben sieht man zuerst, wenn es hell wird.',
    },
    {
      id: 'morning_bells', kind: 'seals', by: 'brannoc', name: 'Wer läutet da die ganze Nacht?', what: 'Klingeln', sites: ['m_haus', 'm_obst', 'm_park'],
      why: 'Albrechts Diener läuten nachts mit drei großen Klingeln, damit keiner einschläft. Brannoc sagt: Eine Klingel, die nur stört, gehört eingeschmolzen.',
      mark: { look: 'bell_frame', prompt: '' },
      goal: 'Bringt die Klingeln zum Schweigen', found: ['Die erste Klingel ist still. Zwei läuten noch.', 'Die zweite Klingel ist still. Eine fehlt.', 'Endlich Ruhe! Nur die Glockendiener schreien jetzt selbst. Lauft zum Portal!'],
      then: 'Lauft zum Portal', won: 'Alle drei Klingeln sind still. Brannoc macht Türschilder daraus.',
    },
    {
      id: 'morning_names', kind: 'traces', by: 'ysolde', name: 'Die Namen auf den Steinen', what: 'Steine', sites: ['m_park', 'm_garten', 'm_obst'], rooms: ['Friedhof der neuen Namen'],
      why: 'Wer sich im Tal erinnert, ritzt seinen Namen in einen Stein, bevor er einschläft. Ysolde möchte sie alle in ihr Buch schreiben, damit keiner fehlt.',
      mark: { look: 'gravestone', prompt: 'Namen abschreiben', hold: 1.6, lit: true },
      goal: 'Schreibt die Namen ab', found: ['„Tilda, Bäckerin. Ich habe gern gesungen.“ Ihr schreibt es genau so ab.', '„Familie Brandt, alle fünf.“ Daneben liegt ein kleiner Holzhund.', '„Ich weiß meinen Namen wieder!“ steht auf dem letzten, sonst nichts. Hinter euch raschelt es.'],
      then: 'Besiegt die Verlorenen', won: 'Siebenundvierzig neue Namen für Ysoldes Buch. Und ein Mann, dem es reicht, dass er ihn selbst wieder weiß.',
    },
  ],
  back: [
    {
      id: 'morning_glass', kind: 'salvage', by: 'brannoc', name: 'Das Glas für Linns Zimmer', what: 'Glaskisten', sites: ['a_haus', 'a_rand', 'a_ader'],
      why: 'Karhaz hatte für Linns kaltes Zimmer Spiegelglas bestellt. Es kam drei Tage zu spät und wurde nie ausgepackt. Brannoc will es im Sommerhaus einsetzen.',
      mark: { look: 'crate', prompt: 'Glaskiste aufheben', hold: 0.8 },
      goal: 'Bringt das Glas zum Karren', found: ['Die erste Kiste ist verladen. Auf dem Deckel steht: „Für Linn, bitte vorsichtig.“', 'Die zweite ist verladen. Nichts klirrt, zum Glück.', 'Alle Kisten sind verladen! Jetzt darf nur niemand darauf herumtrampeln.'],
      then: 'Verteidigt das Glas', won: 'Das Glas ist heil. Nach hundert Jahren wird doch noch ein warmes Zimmer daraus.',
    },
    {
      id: 'morning_roses', kind: 'traces', by: 'talla', name: 'Rosen für den Garten', what: 'Rosenstöcke', sites: ['w_hoefe', 'w_see', 'w_grat'],
      why: 'Im Garten des Sommerhauses ist alles vertrocknet. Talla weiß, wo im Wald wilde Rosen wachsen. Sie sagt: Graben ist gutes Training für die Arme!',
      mark: { look: 'roots', prompt: 'Rosenstock ausgraben', hold: 1.6 },
      goal: 'Grabt Rosenstöcke aus', found: ['Der erste Rosenstock ist draußen. Er hat Dornen, das merkt ihr sofort.', 'Der zweite auch. Hinter euch knackt ein Ast.', 'Drei Rosenstöcke mit allen Wurzeln! Die Verlorenen hier mögen es nicht, wenn man gräbt.'],
      then: 'Besiegt die Verlorenen', won: 'Drei Rosenstöcke für den Garten. Tallas Arme sind zufrieden, eure weniger.',
    },
  ],
  wish: {
    from: 2,
    quest: {
      id: 'morning_nap', kind: 'escort', by: 'maera', name: 'Maera schläft aus', what: 'Schlafplätze', sites: ['m_dorf', 'm_garten', 'm_haus'],
      why: 'Maera hat gehört, dass man im Tal so gut schläft wie nirgends sonst. Sie möchte den besten Platz finden, rein beruflich natürlich.',
      mark: { look: 'straw_mat', prompt: '', npc: 'maera' },
      goal: 'Sucht mit Maera einen Schlafplatz', found: ['Zu viel Stroh, sagt Maera. Es piekst.', 'Schön weich, aber hier schnarcht schon jemand.', 'Perfekt! Maera ist im Stehen eingeschlafen. Ihr müsst sie leider wecken.'],
      then: 'Bringt Maera zurück', won: 'Maera kennt jetzt den besten Schlafplatz im ganzen Tal. Sobald es dort ruhig ist, kommt sie wieder.',
    },
  },
};
