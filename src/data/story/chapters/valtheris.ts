/**
 * Kapitel 2: vom ersten Lager bis zum offenen Königstor, dazu Corvins Kisten.
 * `done_` und `open_`: Was hat sich geändert, was kommt als Nächstes, und warum geht es noch nicht sofort? `due_`: Jetzt ist es so weit, und so geht es.
 */
import { adoptedFlag, doneFlag, dueFlag, openFlag } from '../../chapters/flags';
import { BOSS_FLAG as B, talk, type TalkLine } from '../types';
import type { ChapterTalks } from './index';

const done = (step: string) => doneFlag(`valtheris_${step}`), open = (step: string) => openFlag(`valtheris_${step}`), due = (step: string) => dueFlag(`valtheris_${step}`);
export const valtheris: ChapterTalks = {
  veyra: [
    talk('talk_veyra_ruins', { needs: ['talk_veyra_after_stag', open('camp')] }, {
      a: { tone: 'neutral', text: 'Bevor ihr zum Gefallenen Wächter geht, seht euch erst einmal in Valtheris um. In dieser Stadt war seit Jahren niemand mehr von uns.', options: [['Was sollen wir dort tun?', 'help']] },
      help: { tone: 'happy', text: 'Helft den Leuten, die dort etwas brauchen. Maera, Talla und Brannoc haben mir schon Aufträge gebracht, ihr findet sie am Portal. Dabei lernt ihr die Straßen kennen.', options: [['Dann schauen wir uns um.']] },
    }),
    talk('talk_veyra_camp', { needs: [due('camp')] }, {
      a: { tone: 'think', text: 'Ihr habt es ja gemerkt: Kaum kommt ihr in Valtheris aus dem Portal, fallen die Verlorenen über euch her. So kommt ihr nie bis zum Gefallenen Wächter. Ihr braucht dort ein sicheres Lager.', options: [['Wie halten wir die Verlorenen fern?', 'how']] },
      how: { tone: 'neutral', text: 'Mit unserem Feuer. Davor haben sie Angst, weil ein Splitter der Sonne darin liegt. Nehmt Glut mit, zündet am Stadtrand drei Feuerschalen an und bleibt dort, bis alle richtig brennen.', options: [['Gib uns die Glut, wir gehen los.']] },
    }),
    talk('talk_veyra_market', { needs: [done('wall'), open('market')] }, {
      a: { tone: 'happy', text: 'Ohne ihre Hauptfrau bewachen die Schützen die Stadtmauer nicht mehr. Dann kommen wir jetzt an den Marktplatz heran. Darauf habe ich gewartet!', options: [['Was wollen wir am Marktplatz?', 'stones']] },
      stones: { tone: 'neutral', text: 'Ein zweites Portal! Dort steht ein alter Portalstein. Wenn er wach ist, müsst ihr nicht mehr vom Stadtrand aus durch die halbe Stadt laufen.', options: [['Können wir gleich anfangen?', 'wait']] },
      wait: { tone: 'think', text: 'Noch nicht. Ich muss unser Portal hier erst auf den Stein dort einstellen, und das ist Fummelei. Helft so lange den anderen, ich rufe euch.', options: [['Sag Bescheid, wenn du fertig bist.']] },
    }),
    talk('talk_veyra_gatestone', { needs: [due('market')] }, {
      a: { tone: 'happy', text: 'Mein Portal ist eingestellt! Jetzt braucht der alte Portalstein am Marktplatz nur noch Kraft. Zwei Kristalle genügen, die wachsen in den Ruinen.', options: [['Und dann geht das Portal auf?', 'guard']] },
      guard: { tone: 'think', text: 'Ja, aber langsam, und die Verlorenen werden versuchen, es zu zerstören. Beschützt es, bis es fest steht. Wird es schwächer, setzt ihr einen neuen Kristall ein.', options: [['Es wird stehen bleiben.']] },
    }),
  ],
  talla: [
    talk('talk_talla_camp', { needs: [done('camp'), open('chronicle')] }, {
      a: { tone: 'triumph', text: 'Euer Lager in Valtheris brennt! Heute Nacht haben dort Leute geschlafen, und kein einziger Toter hat sie geweckt. Das gab es in dieser Stadt seit hundert Jahren nicht!', options: [['Weißt du, wie wir zum Königstor kommen?', 'way']] },
      way: { tone: 'laugh', text: 'Nein! Ich war einmal in Valtheris und habe mich dreimal verlaufen. Fragt Ysolde, die hat für alles ein Buch.', options: [['Dann gehen wir zu Ysolde.']] },
    }),
    talk('talk_talla_wall', { needs: [due('wall')] }, {
      a: { tone: 'happy', text: 'Ich habe die halbe Nacht in eurem Lager gesessen und die Stadtmauer beobachtet! Die tote Hauptfrau läuft dort oben auf und ab und lässt auf alles schießen, was sich bewegt.', options: [['Wie kommen wir an sie heran?', 'how']] },
      how: { tone: 'neutral', text: 'Ruft sie „Salve!“, dann stellt euch zwischen die roten Bahnen! Und holt sie zum großen Schlag aus, dann weicht aus, den hält kein Schild auf. Wird es eng für sie, zieht sie sich zurück. Hinterher!', options: [['Zwischen die Bahnen und hinterher. Los!']] },
    }),
    talk('talk_talla_gate', { needs: [done('seals')], until: [B.guardian, adoptedFlag('valtheris')] }, {
      a: { tone: 'happy', text: 'Ihr habt das Königstor aufbekommen! Jetzt steht nur noch der Gefallene Wächter zwischen euch und dem Splitter. Seid ihr aufgeregt?', options: [['Und wie!', 'good'], ['Kein bisschen.', 'good']] },
      good: { tone: 'neutral', text: 'Ich bin es jedenfalls! Lasst Brannoc noch einmal an eure Waffen. Und vergesst nicht: zur Seite ausweichen, nicht nach hinten! Ich will euch alle wiedersehen.', options: [['Versprochen.']] },
    }),
  ],
  ysolde: [
    talk('talk_ysolde_chronicle', { needs: [done('camp'), open('chronicle')] }, {
      a: { tone: 'happy', text: 'Ihr sucht den Weg zum Königstor? Dafür gibt es ein Buch! Die Stadtchronik von Valtheris hat drei Bände, und in einem klebt ein Stadtplan.', options: [['Wo finden wir die Chronik?', 'where'], ['Steht darin auch etwas über den Wächter?', 'oath']] },
      where: { tone: 'think', text: 'Als Karhaz’ Soldaten kamen, haben drei Archivare je einen Band versteckt. Ich suche gerade heraus, wo sie gewohnt haben. Gebt mir etwas Zeit, bei den anderen gibt es ja genug zu tun!', options: [['Gut, wir kommen wieder.']] },
      oath: { tone: 'happy', text: 'Ganz bestimmt! Er war Hauptmann der Stadt und hat dem König etwas geschworen. Ich will wissen, was genau! Ich suche gerade heraus, wo die Bände versteckt sind. Helft bis dahin den anderen.', options: [['Gut, wir kommen wieder.']] },
    }),
    talk('talk_ysolde_trunks', { needs: [due('chronicle')] }, {
      a: { tone: 'surprised', text: 'Ich habe die drei Häuser gefunden! In jedem steht eine Truhe mit einem Band der Stadtchronik. Zusammen zeigen sie uns den Weg zum Königstor.', options: [['Dann tragen wir sie her.', 'cart']] },
      cart: { tone: 'think', text: 'Tragen? Habt ihr eine Ahnung, was Pergament wiegt? Nehmt den Karren mit! Wer eine Truhe trägt, kann nicht kämpfen, also stellt sie ab, wenn jemand kommt. Aber sanft!', options: [['Wir stellen sie ganz sanft ab.']] },
    }),
    talk('talk_ysolde_oath', { needs: [done('chronicle'), open('wall')] }, {
      a: { tone: 'surprised', text: 'Ich habe die ganze Nacht in der Chronik gelesen! Der Wächter hat geschworen, den Splitter zu bewachen, bis die Sonne zurück ist. Und weil sie nicht zurück ist, hört er nicht auf.', options: [['Und wie kommen wir zu ihm?', 'way']] },
      way: { tone: 'think', text: 'Der Plan zeigt nur einen Weg: an der Stadtmauer entlang und dann über den Marktplatz. Aber auf der Mauer stehen tote Schützen, und ihre Hauptfrau lässt auf jeden schießen.', options: [['Warum macht sie das?', 'why']] },
      why: { tone: 'sad', text: 'Sie sollte die Mauer halten, bis alle Familien geflohen sind. Das hat geklappt, aber ihr hat niemand Bescheid gesagt. Talla will die Mauer erst beobachten, bevor ihr hingeht. Sie meldet sich.', options: [['Dann warten wir auf Talla.']] },
    }),
    talk('talk_ysolde_seals', { needs: [done('market'), open('seals')] }, {
      a: { tone: 'happy', text: 'Ein Portal am Marktplatz! Von dort sind es nur ein paar Straßen bis zum Königstor. Leider habe ich noch einmal in der Chronik nachgesehen: Das Tor ist versiegelt.', options: [['Wer hat es versiegelt?', 'seals']] },
      seals: { tone: 'think', text: 'Zwei Siegel sind von der Stadtwache, damit Karhaz’ Soldaten nicht hineinkommen. Ein drittes steht in keinem Buch. Das muss der Wächter selbst gesetzt haben, als er schon tot war.', options: [['Weißt du, wie man sie bricht?', 'wait']] },
      wait: { tone: 'happy', text: 'Noch nicht, aber ich habe drei Bände Chronik und eine Kanne Tee. Morgen weiß ich es! Macht euch bis dahin woanders nützlich.', options: [['Viel Spaß beim Lesen.']] },
    }),
    talk('talk_ysolde_break', { needs: [due('seals')] }, {
      a: { tone: 'triumph', text: 'Seite vierhundertzwölf! Die drei Siegel am Königstor halten nur, solange jemand sie bewacht. Besiegt die Wachen, dann brechen sie von allein.', options: [['Das klingt machbar.', 'loud']] },
      loud: { tone: 'think', text: 'Ist es auch. Nur steht da noch, dass es beim letzten Siegel in der ganzen Stadt kracht. Danach kommen also alle auf einmal. Lauft dann sofort zum Portal!', options: [['Wachen besiegen, dann rennen.']] },
    }),
  ],
  corvin: [
    talk('talk_corvin_crates', { needs: [openFlag('valtheris_corvin')] }, {
      a: { tone: 'think', text: 'Ihr geht doch jetzt öfter nach Valtheris. Dort haben die Verlorenen vor drei Jahren meinen Wagen überfallen, und drei Kisten liegen noch da.', options: [['Was ist denn in den Kisten?', 'gold']] },
      gold: { tone: 'happy', text: 'Meine Kasse! Also Gold. Sehr viel Gold. Bringt mir am besten alles mit, was drin ist. Auch, wenn es nicht nach Gold aussieht.', options: [['Wir halten die Augen offen.']] },
    }),
    talk('talk_corvin_cookbook', { needs: [doneFlag('valtheris_corvin')] }, {
      a: { tone: 'surprised', text: 'Ihr habt meine Kisten gefunden! Löffel, Socken und das Kochbuch! Gebt es her, aber vorsichtig!', options: [['Gold war keines dabei.', 'mother']] },
      mother: { tone: 'sad', text: 'Ich weiß. Da war nie welches. Das Kochbuch ist von meiner Mutter, das wollte ich wiederhaben. Aber ich dachte, für ein Kochbuch geht ihr nicht los.', options: [['Doch, das hätten wir gemacht.', 'thanks']] },
      thanks: { tone: 'happy', text: 'Dann frage ich das nächste Mal gleich richtig. Und irgendwann koche ich euch etwas daraus. Zu einem fairen Preis natürlich.', options: [['Fair für dich, nehmen wir an.']] },
    }),
  ],
};
/** Reesas Alltagszeilen, sobald ein Schritt ansteht */
export const valtherisIdle: Record<string, TalkLine[]> = {
  veyra: [
    { tone: 'neutral', text: 'Nehmt Glut aus unserem Feuer mit und zündet am Stadtrand von Valtheris drei Feuerschalen an. Dann habt ihr dort ein sicheres Lager.', needs: [due('camp')] },
    { tone: 'neutral', text: 'Ysolde wartet auf die Stadtchronik. Die drei Truhen stehen in Valtheris, und der Karren steht schon am Portal.', needs: [due('chronicle')] },
    { tone: 'neutral', text: 'Die Mauerhauptfrau versperrt den Weg zum Marktplatz von Valtheris. Besiegt sie, dann hat auch sie endlich Ruhe.', needs: [due('wall')] },
    { tone: 'neutral', text: 'Der Portalstein am Marktplatz von Valtheris braucht zwei Kristalle. Beschützt ihn danach, bis das Portal fest steht.', needs: [due('market')] },
    { tone: 'neutral', text: 'Drei Siegel halten das Königstor von Valtheris zu. Brecht sie, dann ist der Weg zum Gefallenen Wächter frei.', needs: [due('seals')] },
  ],
};
