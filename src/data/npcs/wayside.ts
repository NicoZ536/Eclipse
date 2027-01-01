/** Begegnungen unterwegs: der Wanderhändler und die verlorenen Seelen. Beide sagen sofort, was sie anbieten oder wollen. */
import { BOSS_FLAG as B, talk, type NpcDef } from '../story/types';
export const merchant: NpcDef = {
  id: 'merchant', name: 'Wanderhändler', role: 'Verkauft Seltenes', bye: 'Ein andermal.',
  talks: [
    talk('talk_merchant_hello', {}, {
      a: { tone: 'neutral', text: 'Guten Abend! Ich ziehe mit meinem Wagen durch die Gebiete und verkaufe Segen, Tränke und Seltenes. Bei mir zahlt ihr mit Gold, aber auch mit Erfahrung oder etwas Leben.', options: [['Ist der Rucksack nicht viel zu schwer?', 'pack'], ['Zeig uns deine Ware.']] },
      pack: { tone: 'laugh', text: 'Und wie! Aber so krumm und klappernd halten mich die Verlorenen für einen von ihnen und lassen mich in Ruhe. Leider kommen seitdem auch weniger Kunden.', options: [['Zeig uns deine Ware.']] },
    }),
    talk('talk_merchant_sunrise', { needs: [B.heart] }, {
      a: { tone: 'happy', text: 'Ihr habt die Sonne befreit! Gestern stand ich auf der Straße, und plötzlich wurde es hell. So etwas Schönes habe ich noch nie gesehen.', options: [['Gibt es dafür einen Rabatt?', 'price']] },
      price: { tone: 'laugh', text: 'Nein! Aber ihr bekommt meinen herzlichsten Dank. Den bekommt sonst niemand.', options: [['Zeig uns deine Ware.']] },
    }),
  ],
  idle: [
    { tone: 'neutral', text: 'Seht euch in Ruhe um. Jedes Angebot zeigt, was es kostet und was ihr dafür bekommt.' },
    { tone: 'think', text: 'Ihr habt kein Gold? Dann zahlt mit Erfahrung oder mit etwas Leben. Ich bin da nicht so.' },
    { tone: 'neutral', text: 'Greift zu! Im nächsten Gebiet habe ich wieder andere Ware.' },
    { tone: 'laugh', text: 'Kennt ihr Corvin? Richtet ihm aus, er schuldet mir noch zwölf Gold.' },
  ],
};
export const lostSoul: NpcDef = {
  id: 'lost_soul', name: 'Verlorene Seele', role: 'Sucht ihr Grab', bye: 'Wir müssen weiter.',
  talks: [
    talk('talk_soul_hello', { until: B.heart }, {
      a: { tone: 'sad', text: 'Bitte habt keine Angst! Ich bin tot, aber ich tue euch nichts. Ich suche mein Grab, denn nur dort finde ich Ruhe.', options: [['Warum findest du es nicht?', 'dark'], ['Können wir dir helfen?', 'help']] },
      dark: { tone: 'sad', text: 'Weil es so dunkel ist. Früher hätte mir die Sonne den Weg gezeigt.', options: [['Können wir dir helfen?', 'help']] },
      help: { tone: 'happy', text: 'Ja! Bringt mich zu meinem Grab, dann schenke ich euch einen Segen. Aber passt auf: Schattlinge sind hinter mir her.', options: [['Gut, wir überlegen es uns.']] },
    }),
    talk('talk_soul_sunrise', { needs: [B.heart] }, {
      a: { tone: 'happy', text: 'Seit es tagsüber hell ist, finden die meisten von uns ihr Grab ganz allein. Ich bin leider nachts losgegangen und habe mich verlaufen.', options: [['Können wir dir helfen?', 'help']] },
      help: { tone: 'happy', text: 'Das wäre lieb! Bringt mich zu meinem Grab, und ich schenke euch einen Segen.', options: [['Gut, wir überlegen es uns.']] },
    }),
  ],
  idle: [
    { tone: 'sad', text: 'Mein Grab muss hier irgendwo sein. Bringt ihr mich hin? Ich schenke euch auch einen Segen dafür.' },
    { tone: 'sad', text: 'Ich will nicht wild werden wie die anderen Verlorenen. Bitte bringt mich zu meinem Grab.' },
    { tone: 'think', text: 'Auf meinem Grabstein steht mein Name. Den habe ich vergessen, aber den Stein erkenne ich wieder.' },
    { tone: 'sad', text: 'Geht ihr zufällig zu den Gräbern? Allein traue ich mich nicht an den Schattlingen vorbei.' },
  ],
};
