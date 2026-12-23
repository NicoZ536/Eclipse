/** Begegnungen unterwegs: Wanderhändler und verlorene Seelen. */
import { BOSS_FLAG as B, talk, type NpcDef } from '../story/types';
export const merchant: NpcDef = {
  id: 'merchant', name: 'Händler ohne Gesicht', role: 'Handelt mit Erinnerungen', bye: 'Ein andermal.',
  talks: [
    talk('talk_merchant_first', {}, {
      a: { text: 'Erschreckt bitte nicht, das ist kein Sarg, sondern mein Wagen. Ich kaufe Erinnerungen, Lebensjahre und hin und wieder einen Schatten. Was ich nicht selbst behalte, könnt ihr bei mir kaufen.', options: [['Wozu brauchst du Erinnerungen?', 'birthday'], ['Kennst du Corvin?', 'corvin']] },
      birthday: { text: 'Ich habe keine eigenen. Die erste, die ich gekauft habe, war ein siebter Geburtstag mit Honigkuchen. Seitdem weiß ich, was mir fehlt.', options: [['Das tut uns leid.']] },
      corvin: { text: 'Das ist der Mann, der mir seinen Schatten verkauft hat. Es war ein fairer Handel, und der Schatten war erleichtert. Er wollte schon immer reisen.', options: [['Grüß ihn, falls du ihn siehst.']] },
    }),
    talk('talk_merchant_oracle', { needs: [B.oracle] }, {
      a: { text: 'Ich würde den Wert eurer Erinnerungen gern schätzen, aber es sind nur wenige. Eine Kindheit oder ein Zuhause finde ich nicht, nur einen sehr hellen Mittag. Den habt ihr zweimal, von zwei Seiten gesehen.', options: [['Was ist der wert?', 'worth'], ['Unverkäuflich.', 'keep']] },
      worth: { text: 'Er klappt sein Rechenbrett zu, was er sonst nie tut. „Mehr, als auf den Wagen passt.“', options: [['Dann behalten wir ihn.']] },
      keep: { text: 'Das sagen alle. Bei euch glaube ich es.', options: [['Gute Fahrt.']] },
    }),
    talk('talk_merchant_tyrant', { needs: [B.tyrant] }, {
      a: { text: 'Verzeiht bitte, ich habe neulich heimlich eure Lebenszeit gewogen, das ist eine Berufskrankheit. Die Waage hat nicht null angezeigt, der Zeiger hat sich einfach nicht mehr bewegt.', options: [['Was heißt das?', 'means'], ['Weil wir ein Schatten sind.', 'shadow']] },
      means: { text: 'Dass ihr so lange da sein werdet, wie das Licht hinter euch brennt. Passt gut auf euer Feuer auf. Und kauft bei niemandem etwas auf Raten.', options: [['Auch nicht bei dir?']] },
      shadow: { text: 'Da muss ich widersprechen, denn ich handle damit. Schatten sind dünn und folgsam und fragen, was sie wert sind. Nichts davon trifft auf euch zu.', options: [['Das freut uns.']] },
    }),
    talk('talk_merchant_heart', { needs: [B.heart] }, {
      a: { text: 'Ich habe heute selbst etwas erlebt! Ich stand auf der Straße, und es wurde hell. Diese Erinnerung habe ich nicht gekauft, es ist meine erste eigene.', options: [['Was willst du dafür haben?', 'price'], ['Pass gut darauf auf.']] },
      price: { text: 'Er legt die Hand auf die Brusttasche, sehr schnell. „Der Laden“, sagt er würdevoll, „ist geschlossen.“', options: [['Sehr gut.']] },
    }),
  ],
  idle: [
    { text: 'Heute habe ich einen Sonntag im Angebot, kaum benutzt. Er hat einem Glaser gehört.' },
    { text: 'Ich feilsche nicht. Ich warte aber gern, bis ihr euch an den Preis gewöhnt habt.' },
    { text: 'Ihr könntet mir auch ein Jahr eures Lebens verkaufen. Ihr selbst merkt davon kaum etwas, eure Freunde vermutlich schon.' },
    { text: 'Bitte seht nicht in diese Kiste. Darin ist noch ein Rest Winter.' },
  ],
};
export const lostSoul: NpcDef = {
  id: 'lost_soul', name: 'Verlorene Seele', role: 'Sucht das Licht', bye: 'Geh ruhig weiter.',
  talks: [
    talk('talk_soul_first', {}, {
      a: { text: '„Verzeihung. Geht es hier nach Hause?“ Die Gestalt hält eine Türklinke in der Hand, ohne Tür daran.', options: [['Wo ist dein Zuhause?', 'window'], ['Folge dem Licht.', 'light']] },
      window: { text: 'Es hatte ein Fenster nach Osten. Morgens ist da immer etwas Warmes hereingekommen und hat sich auf meine Decke gelegt. Wisst ihr, wie das heißt? Ich habe es vergessen.', options: [['Wir finden es wieder.']] },
      light: { text: '„Welchem Licht?“ Sie sieht euch an und dann an euch vorbei, als stünde weit hinter euch eine Lampe. „Ach, dem da.“', options: [['Welchem denn?', 'gone'], ['Geh nur.']] },
      gone: { who: '', text: 'Sie antwortet nicht. Sie zählt schon wieder ihre Schritte.', options: [['Gute Reise.']] },
    }),
    talk('talk_soul_oracle', { needs: [B.oracle] }, {
      a: { text: 'Ich war schon an der Wand, da sind alle. Sie ist gar nicht kalt, wisst ihr? Wenn man sich anlehnt, hört man es klopfen, immer zweimal kurz nacheinander.', options: [['Was klopft da?', 'knock'], ['Hattest du Angst?', 'fear']] },
      knock: { text: 'Erst dachte ich, da will jemand herein. Aber es klang eher so, als ob sich jemand nicht hinaustraut.', options: [['Wir sehen nach.']] },
      fear: { text: 'Nein. Es war wie früher, wenn ich krank war und jemand bei mir im Zimmer saß.', options: [['Ruh dich aus.']] },
    }),
    talk('talk_soul_heart', { needs: [B.heart] }, {
      a: { text: 'Die Wand war offen! Ich war nur zu langsam. Der Soldat hat gesagt, dass die Kinder zuerst gehen. Das ist doch richtig so, oder?', options: [['Ganz richtig.', 'right'], ['Es geht wieder auf.', 'again']] },
      right: { text: 'Dann bin ich ja gar nicht zu spät gekommen, dann habe ich nur gewartet. Das ist etwas ganz anderes.', options: [['Etwas ganz anderes.']] },
      again: { text: 'Ich weiß, ich habe es ja gesehen. Es heißt Morgen, jetzt ist mir das Wort wieder eingefallen.', options: [['Bis morgen.']] },
    }),
  ],
  idle: [
    { text: 'Ich hatte mal einen Hund. Habt ihr ihn vielleicht gesehen? Er kommt, wenn man pfeift.' },
    { text: 'Könnt ihr zu Hause bitte sagen, dass der Herd aus ist? Ich habe dreimal nachgesehen.' },
    { text: 'Bei euch fehlt etwas am Boden. Bei anderen läuft da immer so etwas Dunkles mit, ich komme nur nicht auf das Wort.' },
    { text: 'Ich glaube, ich muss nur noch um die nächste Ecke, dann kenne ich mich wieder aus.' },
  ],
};
