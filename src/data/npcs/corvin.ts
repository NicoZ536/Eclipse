/** Corvin, Händler: trocken, geschäftstüchtig, seit sechs Jahren ohne Schatten. */
import { BOSS_FLAG as B, talk, type NpcDef } from '../story/types';
export const corvin: NpcDef = {
  id: 'corvin', name: 'Corvin', role: 'Händler', bye: 'Wir sehen uns nur um.',
  talks: [
    talk('talk_corvin_prolog', { until: B.stag }, {
      a: { text: 'Kundschaft! Und gleich zwei, da gibt es Rabatt auf den Rabatt. Corvin. Ich verkaufe alles, was ich finde, und finde alles, was keiner bewacht.', options: [['Was kostet das hier?', 'price'], ['Du wirfst keinen Schatten.', 'shadow']] },
      price: { text: 'Für euch? Etwas mehr. Ihr seht aus, als kämt ihr wieder.', options: [['Das haben wir vor.'], ['Du wirfst keinen Schatten.', 'shadow']] },
      shadow: { text: '„Verkauft. An einen Wanderhändler ohne Gesicht, vierzig Silber. Er lief mir ohnehin nur nach.“ Er mustert das Pflaster vor euren Füßen und hebt eine Braue. „Aber wem erzähle ich das.“', options: [['Was meinst du?', 'nothing'], ['Vierzig Silber.']] },
      nothing: { text: 'Nichts. Kundengespräch. Seht euch um, fasst nichts an.', options: [['Schon gut.']] },
    }),
    talk('talk_corvin_stag', { needs: [B.stag] }, {
      a: { text: 'Geweihstaub, Moos im Beutel, echter Nebel im Glas. Seit ihr den Hirsch besiegt habt, verkauft sich Wald großartig. Ich schulde euch beinahe Dank.', options: [['Ist das wirklich Nebel?', 'fog'], ['Wir hätten gern einen Anteil.', 'share']] },
      fog: { text: 'Es ist wirklich Glas.', options: [['Beeindruckend.']] },
      share: { text: '„Woran, am Risiko? Das habt ihr schon ganz.“ Er schiebt euch eine Dörrpflaume hin, hundert Jahre gereift. „Gratis. Erzählt es keinem, ich habe einen Ruf.“', options: [['Die Pflaume teilen.', 'plum'], ['Deinen Ruf auch.']] },
      plum: { text: 'Genau in der Mitte, sieh an. Mit euch zu handeln wäre langweilig. Ihr würdet euch nie überbieten.', options: [['Vermutlich.']] },
    }),
    talk('talk_corvin_guardian', { needs: [B.guardian] }, {
      a: { text: 'Ich wollte dem Wächter von Valtheris einmal ein Ersatztor verkaufen. Er hat mich angesehen, sehr lange. Dann fragte er, ob ich zu zweit bin.', options: [['Was hast du geantwortet?', 'one'], ['Und dann?', 'ran']] },
      one: { text: 'Dass ich streng genommen nicht einmal einer bin, seit dem Geschäft mit dem Schatten. Er hat gelacht. Glaube ich. Es fiel etwas Putz herunter.', options: [['Er hatte wohl wenig zu lachen.']] },
      ran: { text: 'Er ließ mich gehen. Ich war offenbar nicht, auf wen er gewartet hat. Das höre ich öfter.', options: [['Sein Verlust.']] },
    }),
    talk('talk_corvin_oracle', { needs: [B.oracle] }, {
      a: { text: '„Eine rein geschäftliche Frage. Das Orakel hat so ein Becken. Habt ihr hineingesehen?“ Er poliert einen Handspiegel und hält ihn dabei von euch weg.', options: [['Es war niemand darin.', 'empty'], ['Warum fragst du?', 'why']] },
      empty: { text: '„Dachte ich mir.“ Der Spiegel wandert unter die Theke, ganz nach hinten. „Der hier ist auch kaputt. Zeigt seit Wochen nur das Regal hinter euch.“', options: [['Und das sagst du erst jetzt?', 'late'], ['Kaputt. Sicher.']] },
      why: { text: 'Weil ich euch gestern diesen Spiegel verkaufen wollte und es dann gelassen habe. Ich! Einen Verkauf! Gelassen! Fragt nicht weiter, mir ist noch ganz schwindelig.', options: [['Setz dich lieber.']] },
      late: { text: 'Ich dachte, ihr wisst es. Und dann dachte ich, ihr wisst es nicht. Und dann war Ladenschluss.', options: [['Danke, Corvin.']] },
    }),
    talk('talk_corvin_tyrant', { needs: [B.tyrant] }, {
      a: { text: '„Moment. Ihr seid ein Schatten. Und lauft herum, esst mein Brot, feilscht.“ Corvin setzt sich auf eine Kiste. „Ich habe meinen für vierzig Silber verkauft. Ich habe ihn nicht einmal gefragt.“', options: [['Vielleicht geht es ihm gut.', 'hope', 'story_corvin_hope'], ['Vierzig Silber war zu billig.', 'cheap']] },
      hope: { text: '„Meint ihr?“ Für einen Augenblick verhandelt er nicht. „Er mochte lange Abende. Ich hätte mir so etwas merken sollen.“', options: [['Er hat es sicher schön.', 'stay']] },
      cheap: { text: '„Das ist das Erste von euch, was wirklich wehtut.“ Er lacht, aber nicht zu Ende.', options: [['Entschuldige.', 'stay']] },
      stay: { text: 'Hört zu. Wenn ihr da oben fertig seid und es hell wird: Verschwindet mir nicht. Stammkunden sind schwer zu ersetzen.', options: [['Schreib es an.']] },
    }),
    talk('talk_corvin_book', { needs: ['event_caravan_book'] }, {
      a: { text: 'Ihr habt im Wagenbuch der Karawane gelesen! Und? Preise? Routen? Wer wem was schuldet?', options: [['Zwei Fremde kamen ans Feuer.', 'two'], ['Die Hunde bellten nicht.', 'dogs']] },
      two: { text: 'Ach, die Stelle. Davon hat mir der Wagenführer erzählt. Zwei, die kein Wort sagten, aufaßen und geradewegs in die Nacht liefen. Eine Woche später kamen sie wieder ans Feuer. Aus derselben Richtung wie beim ersten Mal.', options: [['Dieselben zwei?', 'same'], ['Seltsame Kundschaft.']] },
      same: {
        text: '„Behauptet er. Ich habe ihm kein Wort geglaubt.“ Corvin sieht erst euch an, dann eure Stiefel. „Und dabei bleibe ich. Ich möchte heute nämlich schlafen.“',
        alt: [[B.tyrant, '„Das wart ihr, oder? Ich schulde dem Mann eine Entschuldigung.“ Corvin schlägt sein Rechnungsbuch auf. „Und ihr schuldet ihm zwei Schüsseln Suppe. Ich schreibe es an.“']],
        options: [['Schlaf gut, Corvin.']],
      },
      dogs: { text: 'Karawanenhunde bellen alles an. Steine. Den Mond. Mich! Wenn die liegen bleiben, ist entweder niemand da oder jemand sehr Höfliches.', options: [['Wir sind höflich.']] },
    }),
    talk('talk_corvin_release', { needs: [B.tyrant, 'event_echo_release'] }, {
      a: { text: '„Alle Tränke? Ihr habt einem Echo alle eure Tränke gegeben?“ Corvin hält sich an der Theke fest. „Was habt ihr dafür bekommen?“', options: [['Einen Segen.', 'gift'], ['Leere Hände.', 'hands']] },
      gift: { text: 'Gut, das ist ein Gegenwert. Neue Fläschchen stehen links. Für euch zum vollen Preis, sonst gewöhnt ihr euch an so etwas.', options: [['Sehr fürsorglich.']] },
      hands: { text: '„Das ist kein Gegenwert.“ Er rechnet trotzdem nach. „Andererseits: Hätten die zwei da oben leere Hände, wäre es hell. … Schlechter Handel. Macht ihn wieder.“', options: [['Beim nächsten Mal.']] },
    }),
    talk('talk_corvin_heart', { needs: [B.heart] }, {
      a: { text: '„Guten Morgen! Neununddreißig Jahre lang wollte ich das sagen.“ Er zeigt aufs Pflaster. „Seht euch das an. Jeder Eimer hier hat jetzt einen Schatten. Nur wir drei nicht.“', options: [['Wir haben keinen. Wir sind einer.', 'show'], ['Kauf deinen zurück.', 'buy']] },
      show: { text: '„Angeber.“ Er verbeugt sich. Auf dem Pflaster verbeugt sich niemand.', options: [['Guten Morgen, Corvin.']] },
      buy: { text: '„Der Wanderhändler will dafür eine Erinnerung. Ich habe ihm eine angeboten, mit wenig Gebrauchsspuren. Er will eine schöne.“ Corvin blinzelt ins Licht. „Seit heute hätte ich eine. Aber die gebe ich nicht her.“', options: [['Behalt sie.']] },
    }),
    talk('talk_corvin_night', { needs: [B.heart], later: 'talk_corvin_heart' }, {
      a: { text: 'Ich habe ihn gesehen. Meinen Schatten. Gestern an der Mauer, kurz bevor die Nacht zufiel. Er trug einen Hut. Ich besitze keinen Hut.', options: [['Hat er dich erkannt?', 'nod'], ['Hast du ihn angesprochen?', 'talk']] },
      nod: {
        text: 'Er hat genickt, wie unter Geschäftsleuten. Ich glaube, er ist im Handel. Ich war noch nie so stolz auf jemanden.',
        alt: [['story_corvin_hope', 'Er hat genickt, wie unter Geschäftsleuten. Ihr hattet recht, es geht ihm gut. Ich habe ihm den Hut nicht in Rechnung gestellt.']],
        options: [['Großzügig von dir.']],
      },
      talk: { text: 'Um was zu sagen? Komm zurück, ich brauche dich zum Wichtigtun? Nein. Der hat jetzt lange Abende. Und seit ihr da oben ein und aus geht, auch Morgen. Übrigens: Morgenzuschlag.', options: [['Natürlich.']] },
    }),
  ],
  idle: [
    { text: 'Umtausch ist möglich. Ich tausche euer Geld gegen meine Ware.' },
    { text: 'Alles Einzelstücke. Auch das Paar Stiefel.' },
    { text: 'Ysolde nennt mich eine unzuverlässige Quelle. Ich lasse mir ein Schild machen.' },
    { text: 'Verkauft Brannoc nie einen Haken. Diese Beratung war kostenlos, meine war es nicht.', until: B.heart },
    { text: 'Beschädigt? Das ist Geschichte. Geschichte kostet extra.' },
    { text: 'Sonnenhüte! Nie getragen, hundert Jahre alt. Ich wusste, dass sich das Lager auszahlt.', needs: [B.heart] },
  ],
};
