/** Was die Bewohner zur Kette hinauf sagen: Aufbruch, Rückkehr und Alltagszeilen. Wird in ./index an die Figuren gehängt. */
import { CHAIN_READY, SEA_READY } from '../stages';
import { BOSS_FLAG as B, talk, type NpcDef, type TalkDef, type TalkLine } from '../story/types';

const FATHER = 'boss_chain_father', GIRL = 'boss_chain_daughter', both = [FATHER, GIRL], idle = { needs: [B.keeper], until: both };
const CHAIN: Record<string, { talks: TalkDef[]; idle: TalkLine[] }> = {
  veyra: {
    talks: [
      talk('talk_veyra_chain', { needs: [B.keeper, 'talk_veyra_light'], until: both, later: 'talk_veyra_light' }, {
        a: { tone: 'think', text: 'Habt ihr heute Nacht nach oben gesehen? Die Kette der Sonne ist gerissen, aber jede Nacht wächst sie wieder ein Stück nach.', options: [['Warum wächst sie nach?', 'hook']] },
        hook: { tone: 'neutral', text: 'Nesrin hat mir geschrieben: Ihr oberes Ende hängt noch an einem großen Nagel im Himmel. Und dort oben sitzt jemand und flickt. Ich höre nachts die Hämmer.', options: [['Was können wir tun?', 'climb']] },
        climb: { tone: 'happy', text: 'Hinaufsteigen und Glieder lösen! Jedes gelöste Glied macht den nächsten Tag ein bisschen länger. Wählt am Portal „Die Kette hinauf“. An jedem Rastplatz könnt ihr wieder heimkehren.', options: [['Dann steigen wir hinauf.']] },
      }),
      talk('talk_veyra_chain_after', { needs: both }, {
        a: { tone: 'happy', text: 'Letzte Nacht habe ich kaum noch Hämmer gehört! Arnulf und Frauke haben euch also geglaubt, dass die Sonne von allein oben bleibt?', options: [['Ja. Karhaz hat sie angelogen.', 'free']] },
        free: { tone: 'think', text: 'Dann ist es bald vorbei. Ganz aufhören können die beiden erst, wenn der Nagel nachgibt. Bis dahin wächst jede Nacht noch ein kleines Stück.', options: [SEA_READY ? ['Das lösen wir auch noch.', 'sea'] : ['Das lösen wir auch noch.']] },
        // Hinweis auf die nächste Etappe
        ...(SEA_READY ? { sea: { tone: 'surprised', text: 'Seht euch oben einmal um, wenn es klar ist. Arnulf sagt, draußen auf dem Meer brennen Lichter. Dorthin sind damals die Schiffe gefahren!', options: [['Wir halten die Augen offen.']] } } : {}),
      }),
    ],
    idle: [
      { ...idle, tone: 'neutral', text: 'Nachts höre ich oben an der Kette Hämmer. Wählt am Portal „Die Kette hinauf“, dann könnt ihr nachsehen, wer das ist.' },
      { needs: both, tone: 'happy', text: 'Am Portal hängt jeden Tag eine neue Kette des Tages. Sie ist für alle gleich. Mal sehen, wie weit ihr heute kommt!' },
    ],
  },
  brannoc: {
    talks: [
      talk('talk_brannoc_chain', { needs: [B.keeper, 'talk_veyra_chain'], until: both }, {
        a: { tone: 'think', text: 'Ihr wollt die Kette hinauf. Dann müsst ihr etwas wissen. Mein Urgroßvater hat sie nicht allein gebaut.', options: [['Wer hat ihm geholfen?', 'kin']] },
        kin: { tone: 'sad', text: 'Sein Bruder Arnulf und dessen Tochter Frauke. Mein Urgroßvater ist gegangen, die beiden nicht. Bei uns zu Hause hat keiner über sie gesprochen.', options: [['Und jetzt hämmern sie da oben?', 'rings']] },
        rings: { tone: 'neutral', text: 'Das kann nur unsere Familie sein, ich erkenne den Takt. Der Geselle in den Aschelanden hat unten geflickt, die beiden flicken oben. An den Gliedern sind Ringe. Haltet euch daran fest, wenn die Kette rasselt. Und seid nicht zu grob zu ihnen.', options: [['Wir geben uns Mühe.']] },
      }),
      talk('talk_brannoc_chain_after', { needs: both }, {
        a: { tone: 'surprised', text: 'Ihr habt mit ihnen gesprochen. Wie waren sie?', options: [['Müde. Sie wollten alle beschützen.', 'sign'], ['Frauke lässt dich grüßen.', 'greet']] },
        greet: { tone: 'happy', text: 'Mich? Sie kennt mich doch gar nicht. Trotzdem schön. Dann habe ich wohl so etwas wie eine Tante.', options: [['Was machst du jetzt?', 'sign']] },
        sign: { tone: 'think', text: 'Ich habe ihnen unser Zeichen hinaufgeschickt, das von der Tür. Und einen Zettel: „Ihr dürft aufhören.“ Heute lag eine Zange vor meiner Schmiede, frisch geschliffen.', options: [['Sie haben dir geantwortet.', 'glad']] },
        glad: { tone: 'happy', text: 'Sieht so aus. Nachts zwingt sie die Kette noch. Aber tagsüber sitzen sie jetzt oben auf dem Nagel und lassen die Beine baumeln. Sagt Reesa.', options: [['Das haben sie sich verdient.']] },
      }),
    ],
    idle: [
      { ...idle, needs: ['talk_brannoc_chain'], tone: 'neutral', text: 'Auf der Kette zieht es euch alle paar Sekunden weg. Stellt euch an einen Haltering. Die Gegner vergessen das.' },
      { needs: ['talk_brannoc_chain_after'], tone: 'happy', text: 'Arnulf hält den Hammer anders als ich. Ich habe es ausprobiert. Seine Art ist besser. Ärgerlich.' },
    ],
  },
  ysolde: {
    talks: [talk('talk_ysolde_smiths', { needs: ['talk_brannoc_chain'], until: both }, {
      a: { tone: 'happy', text: 'Ich habe alles über die beiden Schmiede herausgesucht! Frauke ist schnell und wirft mit Hämmern. Ihr Vater Arnulf ist langsam, aber seine Schläge gehen im Kreis um ihn herum.', options: [['Und wie besiegen wir sie?', 'trick']] },
      trick: { tone: 'think', text: 'Mit ihrer eigenen Kette! Wenn sie daran ziehen, haltet ihr euch alle an den Ringen fest. Dann reißt es sie selbst um, und ihr könnt zuschlagen.', options: [['Alle zugleich festhalten. Gut!']] },
    })],
    idle: [{ needs: [B.keeper], tone: 'think', text: 'Frauke hat oben an der Kette ein Arbeitsbuch geführt. Sieben Seiten müssen es sein. Bringt mir jede, die ihr findet!' }],
  },
  maera: {
    talks: [talk('talk_maera_chain', { needs: both }, {
      a: { tone: 'think', text: 'Heute früh war eine junge Frau mit Ruß im Gesicht bei mir. Sie wollte wissen, ob man das merkt, wenn man gestorben ist.', options: [['Das war Frauke. Was hast du gesagt?', 'told']] },
      told: { tone: 'happy', text: 'Dass die meisten es an der Müdigkeit merken. Sie hat gesagt, müde ist sie erst, seit sie schlafen darf. Das verstehe ich so gut.', options: [['Kommt sie wieder?', 'back']] },
      back: { tone: 'neutral', text: 'Bestimmt, sie bringt nächstes Mal ihren Vater mit. Er weiß es nämlich noch nicht. Ich setze schon mal Tee auf.', options: [['Viel Glück dabei, Maera.']] },
    })],
    idle: [],
  },
  corvin: {
    talks: [talk('talk_corvin_chain', { needs: ['talk_veyra_chain', GIRL] }, {
      a: { tone: 'happy', text: 'Ihr wart ganz oben auf der Kette? Dann habt ihr Eisen gesehen, so viel wie in hundert Wagen! Und keiner verkauft es!', options: [['Es hält die Sonne fest, Corvin.', 'hold']] },
      hold: { tone: 'think', text: 'Hielt. Es hielt die Sonne fest. Jetzt liegt es herum. Na gut, ich lasse es liegen. Meine Tomaten brauchen die Sonne nämlich auch.', options: [['Eine kluge Entscheidung.']] },
    })],
    idle: [],
  },
  talla: {
    talks: [talk('talk_talla_chain', { needs: ['talk_veyra_chain'], until: both }, {
      a: { tone: 'happy', text: 'Die Kette hinauf, so weit man will? Das ist ja das beste Training der Welt! Warum habe ich mir das nicht ausgedacht?', options: [['Hast du einen Rat für uns?', 'advice']] },
      advice: { tone: 'neutral', text: 'Ja! Hört auf, bevor ihr umfallt! Am Rastplatz fragt ihr euch: Schaffen wir den nächsten Abschnitt noch? Wenn einer zögert, geht ihr heim. Morgen ist auch noch eine Kette da!', options: [['Wir denken daran, Talla.']] },
    })],
    idle: [{ needs: both, tone: 'happy', text: 'Und, wie hoch seid ihr heute gekommen? Ich schreibe jeden Abend eure beste Höhe an den Pfosten!' }],
  },
};
/** Hängt Gespräche und Alltagszeilen an, sobald es die Etappe gibt. */
export const withChain = (n: NpcDef): NpcDef => { const c = CHAIN_READY ? CHAIN[n.id] : undefined; return c ? { ...n, talks: [...n.talks, ...c.talks], idle: [...n.idle, ...c.idle] } : n; };
/** auch für Prüfungen, solange die Etappe noch nicht freigeschaltet ist */ export { CHAIN as CHAIN_TALKS };
