/** Kapitel 2: vom ersten Lager bis zum offenen Königstor, dazu Corvins Kisten. */
import { doneFlag, dueFlag } from '../../chapters/flags';
import { BOSS_FLAG as B, talk } from '../types';
import type { ChapterTalks } from './index';

const done = (step: string) => doneFlag(`valtheris_${step}`);
export const valtheris: ChapterTalks = {
  veyra: [
    talk('talk_veyra_camp', { needs: [dueFlag('valtheris_camp')], until: [done('camp'), B.guardian] }, {
      a: { tone: 'think', text: 'Ihr habt es ja gemerkt: Kaum kommt ihr in Valtheris aus dem Portal, fallen die Verlorenen über euch her. So kommt ihr nie bis zum Gefallenen Wächter. Ihr braucht dort ein sicheres Lager.', options: [['Wie halten wir die Verlorenen fern?', 'how']] },
      how: { tone: 'neutral', text: 'Mit unserem Feuer. Davor haben sie Angst, weil ein Splitter der Sonne darin liegt. Nehmt Glut mit, zündet am Stadtrand drei Feuerschalen an und bleibt dort, bis alle richtig brennen.', options: [['Das machen wir.']] },
    }),
    talk('talk_veyra_market', { needs: [done('wall')], until: [done('market'), B.guardian] }, {
      a: { tone: 'happy', text: 'Ohne ihre Hauptfrau bewachen die Schützen die Stadtmauer nicht mehr. Dann kommen wir jetzt an den Marktplatz heran. Darauf habe ich gewartet!', options: [['Was wollen wir am Marktplatz?', 'stones']] },
      stones: { tone: 'neutral', text: 'Ein zweites Portal! Am Marktplatz steht ein alter Portalstein, er braucht nur zwei Kristalle. Dann müsst ihr nicht mehr durch die halbe Stadt laufen.', options: [['Und was ist daran schwierig?', 'light']] },
      light: { tone: 'think', text: 'Bis das Portal fest steht, dauert es eine Weile, und die Verlorenen wollen es zerstören. Beschützt es, und setzt neue Kristalle ein, wenn es schwächer wird.', options: [['Das schaffen wir.']] },
    }),
  ],
  talla: [
    talk('talk_talla_camp', { needs: [done('camp')], until: [done('chronicle'), B.guardian] }, {
      a: { tone: 'triumph', text: 'Euer Lager in Valtheris brennt! Heute Nacht haben dort Leute geschlafen, und kein einziger Toter hat sie geweckt. Das gab es in dieser Stadt seit hundert Jahren nicht!', options: [['Weißt du, wie wir zum Königstor kommen?', 'way']] },
      way: { tone: 'laugh', text: 'Nein! Ich war einmal in Valtheris und habe mich dreimal verlaufen. Fragt Ysolde, die hat für alles ein Buch.', options: [['Gute Idee.']] },
    }),
    talk('talk_talla_gate', { needs: [done('seals')], until: B.guardian }, {
      a: { tone: 'happy', text: 'Ihr habt das Königstor aufbekommen! Jetzt steht nur noch der Gefallene Wächter zwischen euch und dem Splitter. Seid ihr aufgeregt?', options: [['Und wie!', 'good'], ['Kein bisschen.', 'good']] },
      good: { tone: 'neutral', text: 'Ich bin es jedenfalls! Lasst Brannoc noch einmal an eure Waffen. Und vergesst nicht: zur Seite ausweichen, nicht nach hinten! Ich will euch alle wiedersehen.', options: [['Versprochen.']] },
    }),
  ],
  ysolde: [
    talk('talk_ysolde_chronicle', { needs: [done('camp')], until: [done('chronicle'), B.guardian] }, {
      a: { tone: 'happy', text: 'Ihr sucht den Weg zum Königstor? Dafür gibt es ein Buch! Die Stadtchronik von Valtheris hat drei Bände, und in einem klebt ein Stadtplan.', options: [['Wo finden wir die Chronik?', 'where'], ['Steht darin auch etwas über den Wächter?', 'oath']] },
      where: { tone: 'think', text: 'In den Ruinen, nur leider nicht an einem Ort. Als Karhaz’ Soldaten kamen, haben drei Archivare je einen Band in einer Truhe versteckt. Die Truhen sind schwer, nehmt den Karren mit!', options: [['Wir bringen sie dir.']] },
      oath: { tone: 'happy', text: 'Ja! Er war Hauptmann der Stadt und hat dem König etwas geschworen. Ich will wissen, was genau. Die Bände liegen in drei schweren Truhen, nehmt also den Karren mit!', options: [['Wir bringen sie dir.']] },
    }),
    talk('talk_ysolde_oath', { needs: [done('chronicle')], until: [done('wall'), B.guardian] }, {
      a: { tone: 'surprised', text: 'Ich habe die ganze Nacht in der Chronik gelesen! Der Wächter hat geschworen, den Splitter zu bewachen, bis die Sonne zurück ist. Und weil sie nicht zurück ist, hört er nicht auf.', options: [['Und wie kommen wir zu ihm?', 'way']] },
      way: { tone: 'think', text: 'Der Plan zeigt nur einen Weg: an der Stadtmauer entlang und dann über den Marktplatz. Aber auf der Mauer stehen tote Schützen, und ihre Hauptfrau lässt auf jeden schießen.', options: [['Warum macht sie das?', 'why']] },
      why: { tone: 'sad', text: 'Weil sie die Mauer halten sollte, bis alle Familien geflohen sind. Das ist hundert Jahre her, aber ihr hat niemand Bescheid gesagt. Besiegt sie, dann hat sie endlich Ruhe.', options: [['Das machen wir.']] },
    }),
    talk('talk_ysolde_seals', { needs: [done('market')], until: [done('seals'), B.guardian] }, {
      a: { tone: 'happy', text: 'Ein Portal am Marktplatz! Von dort sind es nur ein paar Straßen bis zum Königstor. Ich habe aber noch einmal in der Chronik nachgesehen, und das Tor ist zu.', options: [['Wie ist es verschlossen?', 'seals']] },
      seals: { tone: 'think', text: 'Mit drei Siegeln. Zwei sind von der Stadtwache, damit Karhaz’ Soldaten nicht hineinkommen. Das dritte steht in keinem Buch. Das muss der Wächter selbst gesetzt haben, als er schon tot war.', options: [['Und wie brechen wir sie?', 'how']] },
      how: { tone: 'neutral', text: 'Besiegt die Verlorenen, die davor Wache halten, dann bricht das Siegel. Beim letzten kracht es so laut, dass euch die ganze Stadt hört. Lauft dann sofort zum Portal!', options: [['Verstanden.']] },
    }),
  ],
  corvin: [
    talk('talk_corvin_crates', { needs: ['open_valtheris_corvin'], until: [doneFlag('valtheris_corvin'), B.guardian] }, {
      a: { tone: 'think', text: 'Ihr geht doch jetzt öfter nach Valtheris. Dort haben die Verlorenen vor drei Jahren meinen Wagen überfallen, und drei Kisten liegen noch da.', options: [['Was ist denn in den Kisten?', 'gold']] },
      gold: { tone: 'happy', text: 'Meine Kasse! Also Gold. Sehr viel Gold. Bringt mir am besten alles mit, was drin ist. Auch, wenn es nicht nach Gold aussieht.', options: [['Wir halten die Augen offen.']] },
    }),
    talk('talk_corvin_cookbook', { needs: [doneFlag('valtheris_corvin')] }, {
      a: { tone: 'surprised', text: 'Ihr habt meine Kisten gefunden! Löffel, Socken und das Kochbuch! Gebt es her, aber vorsichtig!', options: [['Gold war keines dabei.', 'mother']] },
      mother: { tone: 'sad', text: 'Ich weiß. Da war nie welches. Das Kochbuch ist von meiner Mutter, das wollte ich wiederhaben. Aber ich dachte, für ein Kochbuch geht ihr nicht los.', options: [['Doch, das hätten wir gemacht.', 'thanks']] },
      thanks: { tone: 'happy', text: 'Dann frage ich das nächste Mal gleich richtig. Und irgendwann koche ich euch etwas daraus. Zu einem fairen Preis natürlich.', options: [['Natürlich.']] },
    }),
  ],
};
