/** Corvin, Händler: schlagfertig, will immer verdienen, hilft am Ende umsonst. Wunsch: angeblich nur Gold, in Wahrheit ein Zuhause. */
import { doneFlag } from '../chapters/flags';
import { BOSS_FLAG as B, talk, type NpcDef } from '../story/types';
export const corvin: NpcDef = {
  id: 'corvin', name: 'Corvin', role: 'Händler', bye: 'Bis bald, Corvin.',
  talks: [
    talk('talk_corvin_start', {}, {
      a: { tone: 'laugh', text: 'Kundschaft! Corvin mein Name, bester Händler im ganzen Hof. Gut, ich bin auch der einzige, aber darauf kommt es nicht an.', options: [['Was verkaufst du?', 'goods'], ['Wie bist du hierhergekommen?', 'cart']] },
      cart: { tone: 'neutral', text: 'Verlorene haben meinen Wagen überfallen, genau wie euch. Ich wollte nur eine Nacht hierbleiben. Das ist jetzt drei Jahre her.', options: [['Und was verkaufst du?', 'goods']] },
      goods: { tone: 'happy', text: 'Waffen und Rüstung. Nach jeder eurer Reisen habe ich neue Ware. Und was ihr nicht mehr braucht, kaufe ich euch ab. Zu einem fairen Preis, also fair für mich.', options: [['Wir schauen es uns an.']] },
    }),
    talk('talk_corvin_after_stag', { needs: [B.stag], until: B.guardian }, {
      a: { tone: 'happy', text: 'Der Weg durch den Wald ist wieder frei! Wisst ihr, was das für einen Händler heißt? Ich kann endlich weiterziehen und reich werden!', options: [['Wann gehst du?', 'when']] },
      when: { tone: 'think', text: 'Morgen. Oder nächste Woche. Ich will vorher noch sehen, wie es bei euch in Valtheris läuft. Rein geschäftlich natürlich.', options: [['Natürlich.']] },
    }),
    talk('talk_corvin_after_guardian', { needs: [B.guardian] }, {
      a: { tone: 'happy', text: 'Auf der Straße nach Valtheris sind wieder Leute unterwegs. Gestern hat eine Familie mit vier Kindern bei mir eingekauft.', options: [['Hast du gut verdient?', 'blankets']] },
      blankets: { tone: 'think', text: 'Ich habe ihnen sechs Decken verkauft. Sehr günstig. Für nichts, um genau zu sein.', options: [['Du bist ja nett!', 'secret']] },
      secret: { tone: 'angry', text: 'Psst! Wenn sich das herumspricht, will jeder Decken für nichts!', options: [['Wir verraten nichts.']] },
    }),
    talk('talk_corvin_after_oracle', { needs: [B.oracle], until: B.heart }, {
      a: { tone: 'think', text: 'Mal unter uns: Wenn die Sonne wieder da ist, braucht niemand mehr diesen Hof. Was wird dann aus uns allen?', options: [['Wir bleiben hier. Das ist unser Zuhause.', 'home', 'story_corvin_hope'], ['Dann kann jeder gehen, wohin er will.', 'leave']] },
      home: { tone: 'happy', text: 'Zuhause. So, so. Das hatte ich noch nie, ein Zuhause. Klingt teuer. Aber schön.', options: [['Du gehörst auch dazu, Corvin.']] },
      leave: { tone: 'sad', text: 'Ja, klar. Weiterziehen. Das wollte ich ja auch immer. Glaube ich.', options: [['Du kannst auch einfach bleiben.']] },
    }),
    talk('talk_corvin_after_tyrant', { needs: [B.tyrant], until: B.heart }, {
      a: { tone: 'neutral', text: 'Ihr geht jetzt in die Zitadelle, oder? Heute Abend koche ich für den ganzen Hof. Es kostet nichts.', alt: [[doneFlag('valtheris_corvin'), 'Ihr geht jetzt in die Zitadelle, oder? Heute Abend koche ich für den ganzen Hof, aus dem Kochbuch von meiner Mutter. Es kostet nichts.', 'neutral']], options: [['Umsonst? Bist du krank?', 'sick'], ['Das ist sehr nett von dir.', 'kind']] },
      sick: { tone: 'laugh', text: 'Wahrscheinlich! Aber wenn euch etwas passiert, nützt mir mein ganzes Gold nichts. Also kommt gefälligst wieder.', options: [['Wir kommen wieder.']] },
      kind: { tone: 'think', text: 'Ich bin nicht nett, ich habe Angst um euch. Und wenn ich Angst habe, koche ich. Also kommt gefälligst wieder.', options: [['Wir kommen wieder.']] },
    }),
    talk('talk_corvin_after_heart', { needs: [B.heart] }, {
      a: { tone: 'think', text: 'Die Sonne scheint, und alle Straßen sind frei. Mein Wagen steht fertig gepackt am Tor. Ich könnte sofort losfahren.', alt: [[doneFlag('cit_tower'), 'Das war ein Fest! Der ganze Kuchen ist weg, die Sonne scheint, und alle Straßen sind frei. Mein Wagen steht gepackt am Tor. Ich könnte sofort losfahren.', 'think']], options: [['Bleib doch hier!', 'stay'], ['Dann gute Reise, Corvin.', 'bye']] },
      stay: {
        tone: 'laugh', text: 'Na gut, ihr habt mich überredet! Ehrlich gesagt habe ich heute früh schon wieder ausgepackt.',
        alt: [['story_corvin_hope', 'Ihr habt gesagt, der Hof ist unser Zuhause und ich gehöre dazu. Also gut, ich bleibe! Ausgepackt habe ich ehrlich gesagt schon heute früh.', 'happy']],
        options: [['Das freut uns!']],
      },
      bye: { tone: 'surprised', text: 'Halt, ihr müsst sagen: „Bleib doch hier!“ Ach, egal. Ich bleibe auch so. Es ist mein Zuhause.', options: [['Das freut uns!']] },
    }),
    talk('talk_corvin_long_days', { needs: [B.heart], later: 'talk_corvin_after_heart' }, {
      a: { tone: 'happy', text: 'Habt ihr mein neues Schild gesehen? „Corvin, Händler. Wohnt hier.“ Selbst gemalt!', options: [['Es ist schön geworden.', 'cost'], ['„Händler“ schreibt man mit ä.', 'spell']] },
      cost: { tone: 'laugh', text: 'Danke! Für euch mache ich auch eins. Zum halben Preis. Na gut, geschenkt.', options: [['Danke, Corvin.']] },
      spell: { tone: 'surprised', text: 'Was? Wo? Da steht doch … Ihr nehmt mich auf den Arm! Dafür zahlt ihr heute den vollen Preis.', options: [['Das war es wert.']] },
    }),
    talk('talk_corvin_caravan', { needs: ['event_caravan_book'] }, {
      a: { tone: 'surprised', text: 'Ihr habt das Lager einer Karawane gefunden und ihr Wagenbuch gelesen? Mit denen bin ich früher gereist, das sind Freunde von mir!', options: [['Im Buch stand, dass alle gesund sind.', 'safe']] },
      safe: { tone: 'happy', text: 'Was für ein Glück! Ihr habt mir gerade die beste Nachricht seit Jahren gebracht, und die ist ganz umsonst.', options: [['Gern geschehen.']] },
    }),
  ],
  idle: [
    { tone: 'laugh', text: 'Ich mache euch einen Freundschaftspreis. Der ist genauso hoch wie der normale, aber ich lächle dabei.' },
    { tone: 'neutral', text: 'Nach jeder Reise habe ich neue Ware. Schaut also öfter vorbei.' },
    { tone: 'neutral', text: 'Euer Gepäck ist voll? Ich kaufe euch alles ab, was ihr nicht mehr tragt.' },
    { tone: 'think', text: 'Umtausch? Selbstverständlich. Ich tausche euer Gold gegen meine Ware.' },
    { tone: 'laugh', text: 'Der Helm da hat nur ein Loch. Das ist zum Rausschauen.' },
    { tone: 'happy', text: 'Seit es wieder hell ist, sehen die Kunden, was sie kaufen. Das ist gut fürs Geschäft, meistens.', needs: [B.heart] },
  ],
};
