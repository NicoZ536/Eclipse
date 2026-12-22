/** Corvin, Händler: trocken, geschäftstüchtig, seit sechs Jahren ohne Schatten. */
import { BOSS_FLAG as B, talk, type NpcDef } from '../story/types';
export const corvin: NpcDef = {
  id: 'corvin', name: 'Corvin', role: 'Händler', bye: 'Wir sehen uns nur um.',
  talks: [
    talk('talk_corvin_prolog', { until: B.stag }, {
      a: { text: 'Endlich Kundschaft! Corvin mein Name. Ich verkaufe alles, was ich finde, und ich finde alles, was gerade keiner bewacht. Seht euch ruhig um.', options: [['Was kostet das hier?', 'price'], ['Du hast keinen Schatten.', 'shadow']] },
      price: { text: 'Für euch ein klein wenig mehr. Ihr seht mir nämlich nach Leuten aus, die trotzdem wiederkommen.', options: [['Das haben wir vor.'], ['Du hast keinen Schatten.', 'shadow']] },
      shadow: { text: '„Den habe ich für vierzig Silber an einen Wanderhändler ohne Gesicht verkauft. Der Schatten ist mir sowieso immer nur nachgelaufen.“ Er mustert das Pflaster vor euren Füßen und hebt eine Braue. „Aber wem erzähle ich das.“', options: [['Was meinst du?', 'nothing'], ['Nur vierzig?']] },
      nothing: { text: 'Ach, nichts, das sagt man so unter Kaufleuten. Stöbert ruhig ein bisschen, aber fasst nichts an.', options: [['Schon gut.']] },
    }),
    talk('talk_corvin_stag', { needs: [B.stag] }, {
      a: { text: 'Geweihstaub, Moos im Beutel, echter Nebel im Glas! Seit ihr den Hirsch besiegt habt, geht alles aus dem Wald weg wie warme Semmeln. Ich müsste euch beinahe dankbar sein.', options: [['Ist das wirklich Nebel?', 'fog'], ['Wir hätten gern einen Anteil.', 'share']] },
      fog: { text: 'Es ist wirklich Glas.', options: [['Beeindruckend.']] },
      share: { text: '„Einen Anteil woran, am Risiko? Das tragt ihr doch schon ganz allein.“ Er schiebt euch eine hundert Jahre alte Dörrpflaume hin. „Geht aufs Haus. Aber erzählt es keinem, ich habe einen Ruf zu verlieren.“', options: [['Die Pflaume teilen.', 'plum'], ['Wir schweigen.']] },
      plum: { text: 'Genau in der Mitte, sieh an. Mit euch lohnt sich keine Versteigerung, ihr würdet euch ja nie gegenseitig überbieten.', options: [['Vermutlich.']] },
    }),
    talk('talk_corvin_guardian', { needs: [B.guardian] }, {
      a: { text: 'Ich wollte dem Wächter von Valtheris mal ein Ersatztor verkaufen. Er hat mich sehr lange angesehen, und dann hat er gefragt, ob ich zu zweit bin.', options: [['Was hast du geantwortet?', 'one'], ['Und dann?', 'ran']] },
      one: { text: 'Dass ich streng genommen nicht mal einer bin, seit ich meinen Schatten verkauft habe. Da hat er gelacht, glaube ich. Jedenfalls ist etwas Putz von der Mauer gefallen.', options: [['Er hatte wohl wenig zu lachen.']] },
      ran: { text: 'Dann hat er mich laufen lassen. Ich war wohl nicht der, auf den er gewartet hat. Das höre ich leider öfter.', options: [['Sein Verlust.']] },
    }),
    talk('talk_corvin_oracle', { needs: [B.oracle] }, {
      a: { text: '„Eine rein geschäftliche Frage: Das Orakel hat doch dieses Wasserbecken. Habt ihr da mal hineingesehen?“ Er poliert einen Handspiegel und hält ihn dabei von euch weg.', options: [['Da war niemand drin.', 'empty'], ['Warum fragst du?', 'why']] },
      empty: { text: '„Das habe ich mir gedacht.“ Er schiebt den Spiegel ganz nach hinten unter die Theke. „Der hier ist auch kaputt. Seit Wochen zeigt er nur das Regal hinter euch.“', options: [['Und das sagst du erst jetzt?', 'late'], ['Kaputt, klar.']] },
      why: { text: 'Weil ich euch gestern diesen Spiegel verkaufen wollte und es dann gelassen habe. Ausgerechnet ich lasse mir freiwillig ein Geschäft entgehen! Fragt nicht weiter, mir ist jetzt noch ganz schwindelig.', options: [['Setz dich lieber.']] },
      late: { text: 'Erst dachte ich, ihr wisst es längst. Dann dachte ich, ihr wisst es vielleicht doch nicht, und bevor ich etwas sagen konnte, war Ladenschluss.', options: [['Danke, Corvin.']] },
    }),
    talk('talk_corvin_tyrant', { needs: [B.tyrant] }, {
      a: { text: '„Moment mal. Ihr seid ein Schatten, und trotzdem lauft ihr herum, esst mein Brot und feilscht mit mir?“ Corvin setzt sich auf eine Kiste. „Ich habe meinen für vierzig Silber verkauft. Ich habe ihn nicht mal gefragt.“', options: [['Vielleicht geht es ihm gut.', 'hope', 'story_corvin_hope'], ['Vierzig Silber war zu billig.', 'cheap']] },
      hope: { text: '„Meint ihr?“ Für einen Augenblick verhandelt er nicht. „Er mochte lange Abende. Ich hätte mir so etwas merken sollen.“', options: [['Er hat es sicher schön.', 'stay']] },
      cheap: { text: '„Also, das tut jetzt wirklich weh.“ Er lacht, aber er hört gleich wieder damit auf.', options: [['Entschuldige.', 'stay']] },
      stay: { text: 'Hört mal zu. Wenn ihr da oben fertig seid und es hell wird, dann verschwindet mir bitte nicht. Gute Stammkunden sind schwer zu ersetzen.', options: [['Versprochen.']] },
    }),
    talk('talk_corvin_book', { needs: ['event_caravan_book'] }, {
      a: { text: 'Ihr habt im Wagenbuch der Karawane gelesen? Und, was steht drin? Preise, Routen, wer wem was schuldet?', options: [['Zwei Fremde kamen ans Feuer.', 'two'], ['Die Hunde bellten nicht.', 'dogs']] },
      two: { text: 'Ach, die Geschichte hat mir der Wagenführer erzählt. Die zwei haben kein Wort gesagt, alles aufgegessen und sind dann geradewegs in die Nacht gelaufen. Eine Woche später kamen sie wieder, und zwar aus derselben Richtung wie beim ersten Mal.', options: [['Dieselben zwei?', 'same'], ['Seltsame Kundschaft.']] },
      same: {
        text: '„Das behauptet er jedenfalls. Ich habe ihm kein Wort geglaubt.“ Corvin sieht erst euch an, dann eure Stiefel. „Und dabei bleibe ich auch, sonst kann ich heute Nacht nicht schlafen.“',
        alt: [[B.tyrant, '„Das wart ihr, oder? Dann muss ich mich bei dem Mann entschuldigen.“ Corvin schlägt sein Rechnungsbuch auf. „Und ihr schuldet ihm zwei Schüsseln Suppe, das schreibe ich gleich mal an.“']],
        options: [['Schlaf gut, Corvin.']],
      },
      dogs: { text: 'Karawanenhunde bellen alles an: Steine, den Mond und vor allem mich! Wenn die liegen bleiben, dann ist entweder niemand da oder jemand sehr Höfliches.', options: [['Wir sind höflich.']] },
    }),
    talk('talk_corvin_release', { needs: [B.tyrant, 'event_echo_release'] }, {
      a: { text: '„Alle Tränke? Ihr habt einem Echo alle eure Tränke gegeben?“ Corvin hält sich an der Theke fest. „Was habt ihr dafür bekommen?“', options: [['Einen Segen.', 'gift'], ['Leere Hände.', 'hands']] },
      gift: { text: 'Na gut, das ist wenigstens ein Gegenwert. Neue Fläschchen stehen links, und ihr zahlt den vollen Preis, sonst gewöhnt ihr euch noch an so etwas.', options: [['Sehr fürsorglich.']] },
      hands: { text: '„Das ist doch kein Gegenwert.“ Er rechnet trotzdem nach. „Andererseits, wenn die Zwei da oben mal leere Hände hätten, wäre es endlich hell. … Ein miserables Geschäft. Macht es ruhig wieder.“', options: [['Beim nächsten Mal.']] },
    }),
    talk('talk_corvin_heart', { needs: [B.heart] }, {
      a: { text: '„Guten Morgen! Neununddreißig Jahre lang wollte ich das mal sagen.“ Er zeigt aufs Pflaster. „Seht euch das an, jeder Eimer hier hat jetzt einen Schatten. Nur wir nicht.“', options: [['Wir haben keinen. Wir sind einer.', 'show'], ['Kauf deinen zurück.', 'buy']] },
      show: { text: '„Angeber.“ Er verbeugt sich vor euch, aber auf dem Pflaster verbeugt sich niemand mit.', options: [['Guten Morgen, Corvin.']] },
      buy: { text: '„Der Wanderhändler will dafür eine Erinnerung. Ich habe ihm eine mit wenig Gebrauchsspuren angeboten, aber er besteht auf einer schönen.“ Corvin blinzelt ins Licht. „Seit heute hätte ich eine, nur gebe ich die nicht her.“', options: [['Behalt sie.']] },
    }),
    talk('talk_corvin_night', { needs: [B.heart], later: 'talk_corvin_heart' }, {
      a: { text: 'Ich habe meinen Schatten gesehen! Gestern an der Mauer, kurz bevor es wieder dunkel wurde. Er trug einen Hut, dabei besitze ich gar keinen.', options: [['Hat er dich erkannt?', 'nod'], ['Hast du ihn angesprochen?', 'talk']] },
      nod: {
        text: 'Er hat mir zugenickt, wie unter Geschäftsleuten. Ich glaube, er ist jetzt selbst im Handel. Ich war noch nie so stolz auf jemanden. Den Hut darf er behalten.',
        alt: [['story_corvin_hope', 'Er hat mir zugenickt, wie unter Geschäftsleuten. Ihr hattet also recht, es geht ihm gut. Den Hut stelle ich ihm nicht in Rechnung.']],
        options: [['Großzügig von dir.']],
      },
      talk: { text: 'Was hätte ich denn sagen sollen? Komm zurück, ich brauche dich zum Angeben? Nein, der hat jetzt seine langen Abende und dank euch ab und zu auch einen Morgen. Dafür nehme ich übrigens neuerdings einen Morgenzuschlag.', options: [['Natürlich.']] },
    }),
  ],
  idle: [
    { text: 'Umtausch ist möglich. Ich tausche euer Geld gegen meine Ware.' },
    { text: 'Alles Einzelstücke. Auch das Paar Stiefel.' },
    { text: 'Ysolde nennt mich eine unzuverlässige Quelle. Das lasse ich mir aufs Ladenschild malen.' },
    { text: 'Ein guter Rat, ganz umsonst: Bietet Brannoc nie einen Haken an. Mich hat es einiges gekostet, das herauszufinden.', until: B.heart },
    { text: 'Das ist nicht beschädigt, das hat Geschichte. Und Geschichte kostet extra.' },
    { text: 'Sonnenhüte, hundert Jahre alt und nie getragen! Ich wusste doch, dass ich die eines Tages noch loswerde.', needs: [B.heart] },
  ],
};
