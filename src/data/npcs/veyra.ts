/** Reesa, Portalwächterin: herzlich, ruhig, direkt, manchmal schelmisch. 107 Jahre alt, sieht aber jung aus, weil der Splitter sie jung hält. Erklärt immer das nächste Ziel. Wunsch: einmal noch einen Sonnenaufgang sehen. Die Kennung `veyra` ist ihr früherer Name und bleibt überall (Spielstände, Laute, Modell). */
import { REGION_FROM } from '../pace';
import { woodsLines, woodsTalks } from '../chapters/woods_talks';
import { BOSS_FLAG as B, talk, waitFlag as wait, type NpcDef } from '../story/types';
const from = (r: keyof typeof REGION_FROM) => `Level ${REGION_FROM[r]}`;
export const veyra: NpcDef = {
  id: 'veyra', name: 'Reesa', role: 'Portalwächterin', bye: 'Danke, Reesa.',
  talks: [
    talk('talk_veyra_start', {}, {
      a: { tone: 'happy', text: 'Ihr seid wach, wie schön! Ich bin Reesa. Tote haben euch auf der alten Straße überfallen, und ich habe euch in unseren Hof gebracht. Er heißt „Die Letzte Glut“, und hier seid ihr sicher.', options: [['Warum stehen Tote wieder auf?', 'lost']] },
      lost: { tone: 'sad', text: 'Weil die Sonne fehlt. Vor hundert Jahren hat Fürst Karhaz sie an seine Zitadelle gekettet, um sie für sich allein zu haben. Seitdem ist es dunkel, und die Toten finden keine Ruhe. Wir nennen sie die Verlorenen.', options: [['Warum sind wir hier sicher?', 'fire']] },
      fire: { tone: 'neutral', text: 'Weil in unserem Feuer ein Splitter der Sonne liegt. Davor haben die Verlorenen Angst. Euch hat er das Leben gerettet, und seitdem holt er euch hierher zurück, wenn ihr im Kampf fallt.', options: [['Und was sollen wir tun?', 'goal']] },
      goal: {
        tone: 'neutral', text: 'Holt uns die Sonne zurück! Vier mächtige Wesen haben je einen Splitter, und mit allen vieren öffnet sich die Zitadelle. Der erste ist beim Hohlen Hirsch im Wald hinter diesem Portal. Die Leute hier im Hof helfen euch.',
        alt: [[B.stag, 'Holt uns die Sonne zurück! Vier mächtige Wesen haben je einen Splitter, und mit allen vieren öffnet sich die Zitadelle. Den vom Hohlen Hirsch habt ihr ja schon. Die Leute hier im Hof helfen euch weiter.'], ['open_woods_fog', 'Holt uns die Sonne zurück! Vier mächtige Wesen haben je einen Splitter, und mit allen vieren öffnet sich die Zitadelle. Den ersten hat der Hohle Hirsch im Wald. Wählt hier am Portal euren ersten Auftrag, dann zeige ich euch den Weg.']],
        options: [['Wir holen die Splitter.'], ['Wir reden erst mit den anderen.']],
      },
    }),
    talk('talk_veyra_after_stag', { needs: [B.stag, 'talk_veyra_start'] }, {
      a: { tone: 'happy', text: 'Der erste Splitter! Seht ihr, wie hell er leuchtet? Und der Hirsch hat jetzt endlich keine Schmerzen mehr.', options: [['Warum war er so wild?', 'why'], ['Wohin müssen wir jetzt?', 'next']] },
      why: { tone: 'sad', text: 'Der Splitter hat ihn krank gemacht. Der Hirsch hat ihn verschluckt, damit Karhaz ihn nicht findet, aber so viel Hitze im Bauch hält niemand aus. Früher hat er verirrte Leute aus dem Wald geführt.', options: [['Und wohin müssen wir jetzt?', 'next']] },
      next: {
        tone: 'neutral', text: 'Nach Valtheris, denn in diese Richtung leuchtet euer Splitter. In den Ruinen der Stadt bewacht ein toter Ritter den zweiten, der Gefallene Wächter. Wählt am Portal „Die Ruinen von Valtheris“.',
        alt: [[B.guardian, 'Nach Valtheris, denn in diese Richtung hat der Splitter geleuchtet. Dort wart ihr ja inzwischen und habt den Gefallenen Wächter besiegt.'], [wait('valtheris'), `Nach Valtheris, dort bewacht ein toter Ritter den zweiten Splitter, der Gefallene Wächter. Er ist stark, darum öffne ich euch den Weg dorthin erst ab ${from('valtheris')}. Sammelt bis dahin im Wald Erfahrung.`]],
        options: [['Alles klar.']],
      },
    }),
    talk('talk_veyra_after_guardian', { needs: [B.guardian, 'talk_veyra_after_stag'] }, {
      a: { tone: 'happy', text: 'Zwei Splitter! So weit ist vor euch noch niemand gekommen. Sagt, hat der Wächter jetzt seine Ruhe?', options: [['Ja. Am Ende hat er uns geglaubt.', 'rest'], ['Ja. Und wo ist der dritte Splitter?', 'next']] },
      rest: { tone: 'sad', text: 'Das freut mich für ihn. Hundert Jahre lang stand er allein an diesem Tor, nur weil er es dem König versprochen hatte.', options: [['Wo ist der dritte Splitter?', 'next']] },
      next: {
        tone: 'neutral', text: 'Unter der Stadt, im Versunkenen Heiligtum. Dort ist das Orakel ertrunken, eine Frau, die in die Zukunft sehen konnte. Sie hat den Splitter bei sich. Wählt am Portal „Das Versunkene Heiligtum“.',
        alt: [[B.oracle, 'Unter der Stadt, im Versunkenen Heiligtum, beim Ertrunkenen Orakel. Aber das wisst ihr ja schon, ihr habt ihn euch inzwischen geholt.'], [wait('sanctum'), `Unter der Stadt, im Versunkenen Heiligtum. Dort hat ihn das Orakel, eine ertrunkene Frau, die in die Zukunft sehen konnte. Ich öffne euch den Weg ab ${from('sanctum')}, vorher ist es dort zu gefährlich.`]],
        options: [['Alles klar.']],
      },
    }),
    talk('talk_veyra_after_oracle', { needs: [B.oracle, 'talk_veyra_after_guardian'] }, {
      a: { tone: 'surprised', text: 'Drei Splitter, jetzt fehlt nur noch einer! Ich fürchte, den hat Fürst Karhaz. Hat das Orakel etwas über ihn gesagt?', options: [['Ja. Sie sagt, Karhaz lebt noch.', 'alive']] },
      alive: { tone: 'sad', text: 'Das habe ich befürchtet. Dann hat er den vierten Splitter, und der hält ihn am Leben. So wie mich der Splitter in unserem Feuer.', options: [['Hast du ihn gekannt?', 'known'], ['Dann holen wir uns seinen Splitter.', 'next']] },
      known: { tone: 'sad', text: 'Ich habe ihn einmal gesehen, als Kind. Er trug seine kleine Tochter Linn auf den Schultern und lachte. Im Winter danach ist sie erfroren, und er wollte nie wieder einen Winter erleben.', options: [['Trotzdem müssen wir ihn aufhalten.', 'next']] },
      next: {
        tone: 'neutral', text: 'Ja. Geht in die Aschelande, dort war früher sein Land. Wenn ihr seinen Splitter habt, sind es vier, und die Zitadelle öffnet sich. Wählt am Portal „Die Aschelande“.',
        alt: [[B.tyrant, 'Ja. Und das habt ihr inzwischen auch geschafft: Karhaz ist besiegt, und ihr habt alle vier Splitter.'], [wait('ashlands'), `Ja. Er ist in den Aschelanden, und mit seinem Splitter öffnet sich die Zitadelle. Das Portal in die Aschelande öffne ich euch ab ${from('ashlands')}, vorher ist es dort zu gefährlich.`]],
        options: [['Alles klar.']],
      },
    }),
    talk('talk_veyra_after_tyrant', { needs: [B.tyrant, 'talk_veyra_after_oracle'] }, {
      a: { tone: 'triumph', text: 'Alle vier Splitter! Jetzt ist die Zitadelle offen. Dort wartet das Herz der Eclipse. Es hält die Sonne an der Kette fest.', alt: [[wait('citadel'), 'Alle vier Splitter! Damit kann ich euch die Zitadelle öffnen. Dort wartet das Herz der Eclipse. Es hält die Sonne an der Kette fest.', 'triumph']], options: [['Was ist das Herz der Eclipse?', 'heart']] },
      heart: { tone: 'sad', text: 'Zwei Menschen, ein Bruder und eine Schwester. Sie waren die Sonnenhüter. Karhaz hat sie mit der Sonne zusammen angekettet, und in hundert Jahren sind sie zu einem Wesen verwachsen.', options: [['Müssen wir sie töten?', 'free']] },
      free: { tone: 'neutral', text: 'Nein, ihr müsst die Kette zerschlagen. Sie zwingt die beiden zu kämpfen, obwohl sie das gar nicht wollen. Wenn die Kette reißt, sind sie frei, und die Sonne auch.', options: [['Dann befreien wir sie.', 'next']] },
      next: {
        tone: 'think', text: 'Wählt am Portal „Die Zitadelle der Eclipse“. Und noch etwas: Ich war sieben, als die Sonne verschwand. Einen Sonnenaufgang würde ich gern noch einmal sehen.',
        alt: [[B.heart, 'Aber das habt ihr ja längst getan! Ich war sieben, als die Sonne verschwand. Und jetzt habe ich sie noch einmal aufgehen sehen.', 'happy'], [wait('citadel'), `Ich öffne euch das Portal zur Zitadelle ab ${from('citadel')}, vorher ist es dort zu gefährlich. Und noch etwas: Ich war sieben, als die Sonne verschwand. Einen Sonnenaufgang würde ich gern noch einmal sehen.`]],
        options: [['Das hast du dir verdient.']],
      },
    }),
    talk('talk_veyra_after_heart', { needs: [B.heart, 'talk_veyra_after_tyrant'] }, {
      a: { tone: 'happy', text: 'Die Sonne ist aufgegangen! Ich habe mit allen an der Mauer gestanden und zugesehen, und natürlich habe ich geweint. Ich danke euch von Herzen.', options: [['War es so schön wie früher?', 'nicer'], ['Ist jetzt alles vorbei?', 'night']] },
      nicer: { tone: 'laugh', text: 'Schöner! Als Kind habe ich nie richtig hingesehen. Ich dachte ja, morgen kommt sowieso der nächste.', options: [['Ist jetzt alles vorbei?', 'night']] },
      night: { tone: 'neutral', text: 'Noch nicht ganz. Nachts wächst die Kette wieder zusammen und holt die Bosse zurück. Aber jeder Sieg über sie macht die Tage länger. Sucht euch am Portal aus, wo ihr weiterkämpft.', options: [['Wir machen weiter.']] },
    }),
    talk('talk_veyra_long_days', { needs: [B.heart], later: 'talk_veyra_after_heart' }, {
      a: { tone: 'happy', text: 'Ich habe mir einen Stuhl nach draußen gestellt. Jeden Morgen sitze ich dort und sehe zu, wie die Sonne aufgeht.', options: [['Wie alt bist du eigentlich?', 'age'], ['Was können wir noch tun?', 'more']] },
      age: { tone: 'laugh', text: 'Hundertsieben. Sieht man mir nicht an, oder? Der Splitter im Feuer hält mich jung. Und neugierig war ich schon immer.', options: [['Und was können wir noch tun?', 'more']] },
      more: { tone: 'neutral', text: 'Besiegt die Bosse, sooft sie zurückkommen, dann bleibt es jeden Tag länger hell. Wird es euch zu leicht, dann stellt am Portal eine höhere Schwierigkeit ein.', options: [['Das machen wir.']] },
    }),
    ...woodsTalks,
  ],
  idle: [
    ...woodsLines,
    { tone: 'neutral', text: 'Der erste Splitter ist in den Verlorenen Wäldern, beim Hohlen Hirsch. Geht einfach hier durch das Portal.', until: [B.stag, 'chapter_woods'] },
    { tone: 'neutral', text: 'Der zweite Splitter ist in Valtheris, beim Gefallenen Wächter. Wählt am Portal die Ruinen aus.', needs: [B.stag], until: [B.guardian, wait('valtheris')] },
    { tone: 'neutral', text: `Der zweite Splitter ist in Valtheris, beim Gefallenen Wächter. Das Portal dorthin öffne ich euch ab ${from('valtheris')}.`, needs: [wait('valtheris')] },
    { tone: 'neutral', text: 'Der dritte Splitter ist im Versunkenen Heiligtum, beim Ertrunkenen Orakel. Wählt es am Portal aus.', needs: [B.guardian], until: [B.oracle, wait('sanctum')] },
    { tone: 'neutral', text: `Der dritte Splitter ist im Versunkenen Heiligtum, beim Ertrunkenen Orakel. Ich öffne euch den Weg ab ${from('sanctum')}.`, needs: [wait('sanctum')] },
    { tone: 'neutral', text: 'Den vierten Splitter hat Karhaz. Ihr findet ihn in den Aschelanden, das Portal bringt euch hin.', needs: [B.oracle], until: [B.tyrant, wait('ashlands')] },
    { tone: 'neutral', text: `Den vierten Splitter hat Karhaz in den Aschelanden. Ich öffne euch das Portal dorthin ab ${from('ashlands')}.`, needs: [wait('ashlands')] },
    { tone: 'neutral', text: 'Ihr habt alle vier Splitter. Geht durch das Portal in die Zitadelle und zerschlagt die Kette!', needs: [B.tyrant], until: [B.heart, wait('citadel')] },
    { tone: 'neutral', text: `Ihr habt alle vier Splitter. Das Portal zur Zitadelle öffne ich euch ab ${from('citadel')}.`, needs: [wait('citadel')] },
    { tone: 'neutral', text: 'Nachts kommen die Bosse zurück. Jedes Mal, wenn ihr einen besiegt, wird der nächste Tag etwas länger.', needs: [B.heart] },
    { tone: 'neutral', text: 'Wenn ihr im Kampf fallt, wacht ihr hier am Feuer wieder auf. Ihr verliert dabei einen Teil eurer Vorräte, aber nie eure Ausrüstung.' },
    { tone: 'happy', text: 'Redet auch mit den anderen. Brannoc verbessert eure Waffen, und Ysolde weiß, wie die Bosse kämpfen.' },
    { tone: 'think', text: 'Den Splitter im Feuer habe ich als Kind auf unserem Feld gefunden. Er war warm, und da habe ich ihn einfach behalten.' },
    { tone: 'happy', text: 'Setzt euch ruhig mal ans Feuer. Der Splitter zeigt manchmal Bilder von früher.' },
  ],
};
