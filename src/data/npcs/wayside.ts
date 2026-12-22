/** Begegnungen unterwegs: Wanderhändler und verlorene Seelen. */
import { BOSS_FLAG as B, talk, type NpcDef } from '../story/types';
export const merchant: NpcDef = {
  id: 'merchant', name: 'Händler ohne Gesicht', role: 'Handelt mit Erinnerungen', bye: 'Ein andermal.',
  talks: [
    talk('talk_merchant_first', {}, {
      a: { text: 'Nicht erschrecken. Der Wagen sieht nur aus wie ein Sarg, er rollt besser. Ich kaufe Erinnerungen, Jahre, gelegentlich einen Schatten. Ich verkaufe, was übrig bleibt.', options: [['Wozu brauchst du Erinnerungen?', 'birthday'], ['Kennst du Corvin?', 'corvin']] },
      birthday: { text: 'Ich habe keine eigenen. Die erste, die ich kaufte, war ein siebter Geburtstag mit Honigkuchen. Seitdem weiß ich, was mir fehlt.', options: [['Das tut uns leid.']] },
      corvin: { text: 'Der Mann, der seinen Schatten hergab. Ein fairer Handel. Der Schatten war erleichtert, er wollte schon immer reisen.', options: [['Grüß ihn, falls du ihn siehst.']] },
    }),
    talk('talk_merchant_oracle', { needs: [B.oracle] }, {
      a: { text: 'Eure Erinnerungen würde ich gern schätzen, aber da ist wenig. Keine Kindheit, kein Zuhause. Nur ein sehr heller Mittag, zweimal derselbe, von zwei Seiten gesehen.', options: [['Was ist der wert?', 'worth'], ['Unverkäuflich.', 'keep']] },
      worth: { text: 'Er klappt sein Rechenbrett zu, was er sonst nie tut. „Mehr, als auf den Wagen passt.“', options: [['Dann behalten wir ihn.']] },
      keep: { text: 'Das sagen alle. Bei euch glaube ich es.', options: [['Gute Fahrt.']] },
    }),
    talk('talk_merchant_tyrant', { needs: [B.tyrant] }, {
      a: { text: 'Neulich habe ich heimlich eure Lebenszeit gewogen. Verzeiht, Berufskrankheit. Die Waage blieb stehen. Nicht bei null. Sie blieb einfach stehen.', options: [['Was heißt das?', 'means'], ['Weil wir ein Schatten sind.', 'shadow']] },
      means: { text: 'Dass ihr so lange dauert wie das Licht hinter euch. Hütet euer Feuer. Und lasst euch von niemandem etwas auf Raten verkaufen.', options: [['Auch nicht von dir?']] },
      shadow: { text: 'Mit Verlaub, ich handle damit. Schatten sind dünn, folgsam und fragen nach dem Preis. Ihr seid nichts davon.', options: [['Danke. Glauben wir.']] },
    }),
    talk('talk_merchant_heart', { needs: [B.heart] }, {
      a: { text: 'Ich habe heute etwas erlebt. Selbst! Ich stand auf der Straße, und es wurde hell. Das ist jetzt meine. Meine erste.', options: [['Was willst du dafür haben?', 'price'], ['Pass gut darauf auf.']] },
      price: { text: 'Er legt die Hand auf die Brusttasche, sehr schnell. „Der Laden“, sagt er würdevoll, „ist geschlossen.“', options: [['Sehr gut.']] },
    }),
  ],
  idle: [
    { text: 'Heute im Angebot: ein Sonntag, kaum getragen. Er gehörte einem Glaser.' },
    { text: 'Ich feilsche nicht. Ich warte nur, bis ihr den Preis verstanden habt.' },
    { text: 'Ein Jahr eures Lebens? Ihr würdet es kaum merken. Die anderen schon.' },
    { text: 'Bitte nicht in die Kiste sehen. Da drin ist noch Winter.' },
  ],
};
export const lostSoul: NpcDef = {
  id: 'lost_soul', name: 'Verlorene Seele', role: 'Sucht das Licht', bye: 'Geh ruhig weiter.',
  talks: [
    talk('talk_soul_first', {}, {
      a: { text: '„Verzeihung. Geht es hier nach Hause?“ Die Gestalt hält eine Türklinke in der Hand, ohne Tür daran.', options: [['Wo ist dein Zuhause?', 'window'], ['Folge dem Licht.', 'light']] },
      window: { text: 'Es hatte ein Fenster nach Osten. Morgens kam immer etwas herein und legte sich auf die Decke. Ich habe vergessen, wie es hieß.', options: [['Wir finden es wieder.']] },
      light: { text: '„Welchem?“ Sie sieht euch an, dann an euch vorbei, als stünde weit hinter euch eine Lampe. „Ach. Dem.“', options: [['Welchem denn?', 'gone'], ['Geh nur.']] },
      gone: { who: '', text: 'Sie antwortet nicht. Sie zählt schon wieder ihre Schritte.', options: [['Gute Reise.']] },
    }),
    talk('talk_soul_oracle', { needs: [B.oracle] }, {
      a: { text: 'Ich war schon an der Wand. Alle sind dort. Sie ist gar nicht kalt, wisst ihr. Man lehnt sich an und hört es klopfen, zweimal, immer kurz nacheinander.', options: [['Was klopft da?', 'knock'], ['Hattest du Angst?', 'fear']] },
      knock: { text: 'Ich dachte, jemand will herein. Aber es klang mehr wie jemand, der sich nicht traut hinauszugehen.', options: [['Wir sehen nach.']] },
      fear: { text: 'Nein. Es war wie früher, wenn man krank war und jemand im selben Zimmer saß.', options: [['Ruh dich aus.']] },
    }),
    talk('talk_soul_heart', { needs: [B.heart] }, {
      a: { text: 'Es war offen! Ich war nur zu langsam. Kinder zuerst, sagte der Soldat an der Tür. Das ist doch richtig so?', options: [['Ganz richtig.', 'right'], ['Es geht wieder auf.', 'again']] },
      right: { text: 'Dann habe ich ja nicht verloren. Dann habe ich nur gewartet. Das ist etwas ganz anderes.', options: [['Etwas ganz anderes.']] },
      again: { text: 'Ich weiß. Ich habe es gesehen. Es heißt Morgen, jetzt fällt es mir wieder ein.', options: [['Bis dahin.']] },
    }),
  ],
  idle: [
    { text: 'Ich hatte einen Hund. Habt ihr einen Hund gesehen? Er hört auf Pfeifen.' },
    { text: 'Sagt ihnen, der Herd ist aus. Ich habe nachgesehen. Dreimal.' },
    { text: 'Ihr seid leise. Ihr macht beim Gehen gar kein Dunkel.' },
    { text: 'Einmal noch um die Ecke, dann kenne ich mich wieder aus.' },
  ],
};
