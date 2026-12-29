/** Was die Bewohner zur Kette hinauf sagen: der Auftakt und alles nach Arnulf. Die Schritte dazwischen stehen in data/story/chapters/skychain. Wird in ./index an die Figuren gehängt. */
import { CHAIN_READY, SEA_READY } from '../stages';
import { BOSS_FLAG as B, talk, type NpcDef, type TalkDef, type TalkLine } from '../story/types';

const FATHER = 'boss_chain_father', GIRL = 'boss_chain_daughter', both = [FATHER, GIRL];
const CHAIN: Record<string, { talks: TalkDef[]; idle: TalkLine[] }> = {
  veyra: {
    talks: [
      talk('talk_veyra_chain', { needs: [B.keeper, 'talk_veyra_light'], until: ['done_chain_tracks', ...both], later: 'talk_veyra_light' }, {
        a: { tone: 'think', text: 'Habt ihr heute Nacht nach oben gesehen? Die Kette der Sonne ist gerissen, aber jede Nacht wächst sie wieder ein Stück nach.', options: [['Warum wächst sie nach?', 'hook']] },
        hook: { tone: 'neutral', text: 'Nesrin hat mir geschrieben: Ihr oberes Ende hängt noch an einem großen Nagel im Himmel. Und dort oben sitzt jemand und flickt. Ich höre nachts die Hämmer.', options: [['Wer macht denn so etwas?', 'climb']] },
        climb: { tone: 'think', text: 'Das möchte ich auch wissen. Hinter der Zitadelle hängt das untere Ende der Kette, und dort liegen ganz neue Glieder. Seht sie euch an! Wählt am Portal „Die Kette hinauf“.', options: [['Wir sehen nach.']] },
      }),
      talk('talk_veyra_chain_after', { needs: both }, {
        a: { tone: 'happy', text: 'Letzte Nacht habe ich kaum noch Hämmer gehört! Arnulf und Frauke haben euch also geglaubt, dass die Sonne von allein oben bleibt?', options: [['Ja. Karhaz hat sie angelogen.', 'free']] },
        free: { tone: 'think', text: 'Ganz aufhören können die beiden erst, wenn der Nagel nachgibt. Nachts wächst immer noch ein Stück nach. Jedes Glied, das ihr löst, macht den nächsten Tag länger und ihre Nacht kürzer.', options: [['Wie hoch können wir steigen?', 'high']] },
        high: { tone: 'happy', text: 'So hoch ihr wollt! Am Portal könnt ihr jetzt einfach aufsteigen. Dort hängt auch jeden Tag eine Kette des Tages, die ist für alle gleich. Heimkehren könnt ihr an jedem Rastplatz.', options: [['Und die Lichter über dem Nebel?', 'sea'], ['Dann steigen wir hinauf.']] },
        // Hinweis auf die nächste Etappe
        sea: { tone: 'surprised', text: SEA_READY ? 'Ihr habt sie auch gesehen? Dort draußen ist das Meer! Dorthin sind damals die Schiffe geflohen, und keines ist zurückgekommen. Wenn dort Licht brennt, dann lebt da jemand!' : 'Ihr habt sie auch gesehen? Ich zähle sie jeden Abend. Es sind immer gleich viele. Sterne sind das nicht, und ein Lagerfeuer brennt nicht jede Nacht an derselben Stelle.', options: [['Wir halten die Augen offen.']] },
      }),
    ],
    idle: [
      { needs: both, tone: 'happy', text: 'Am Portal hängt jeden Tag eine neue Kette des Tages. Sie ist für alle gleich. Mal sehen, wie weit ihr heute kommt!' },
      { needs: both, tone: 'neutral', text: 'Wenn ihr nachts Glieder löst, haben Arnulf und Frauke früher Feierabend. Ich höre dann, wie es oben still wird.' },
    ],
  },
  brannoc: {
    talks: [
      talk('talk_brannoc_chain_after', { needs: both }, {
        a: { tone: 'think', text: 'Er hat alle Briefe gelesen. Laut. Frauke musste ihm die Lampe halten, und ich habe Brote geschmiert. Wir waren erst mittags fertig.', options: [['Wie geht es ihm?', 'he']] },
        he: { tone: 'happy', text: 'Er hat gesagt, meine Schweißnähte sind schlampig. Dann hat er gesagt, die von meinem Urgroßvater waren es auch. Ich glaube, das war ein Lob.', options: [['Kommt er dich besuchen?', 'glad']] },
        glad: { tone: 'happy', text: 'Tagsüber, ja. Nachts zwingt die Kette sie noch an den Amboss. Heute früh lag eine Zange vor meiner Schmiede, frisch geschliffen. Dann habe ich wohl wieder eine Familie.', options: [['Das habt ihr euch verdient.']] },
      }),
    ],
    idle: [
      { needs: ['talk_brannoc_chain_after'], tone: 'happy', text: 'Arnulf hält den Hammer anders als ich. Ich habe es ausprobiert. Seine Art ist besser, und das ärgert mich.' },
      { needs: ['talk_brannoc_chain_after'], tone: 'neutral', text: 'Das Zeichen hängt wieder über meiner Tür. Oben am Nagel hängt jetzt ein zweites. Das hat Frauke gemacht.' },
    ],
  },
  maera: {
    talks: [talk('talk_maera_chain_after', { needs: both }, {
      a: { tone: 'think', text: 'Frauke hat ihren Vater mitgebracht. Er hat drei Tassen Tee getrunken, und dann hat er gefragt, warum der Tee durch ihn hindurchläuft.', options: [['Oh. Und dann?', 'told']] },
      told: { tone: 'happy', text: 'Dann war es kurz still. Und dann hat er gelacht, so laut, dass man es bis in den Hof gehört hat. „Ich habe mich schon gewundert, warum ich nie Hunger habe!“', options: [['Er nimmt es gut auf.', 'fine']] },
      fine: { tone: 'neutral', text: 'Er sagt, er bleibt, bis der Nagel nachgibt. Danach möchte er schlafen, und zwar neben seinem Bruder. Ich habe ihm den Platz schon gezeigt.', options: [['Danke, Maera.']] },
    })],
    idle: [],
  },
  talla: {
    talks: [talk('talk_talla_chain', { needs: ['talk_veyra_chain_after'] }, {
      a: { tone: 'happy', text: 'Die Kette hinauf, so weit man will? Das ist ja das beste Training der Welt! Warum habe ich mir das nicht ausgedacht?', options: [['Hast du einen Rat für uns?', 'advice']] },
      advice: { tone: 'neutral', text: 'Ja! An jedem Rastplatz teilt sich der Weg. Fragt euch: Was brauchen wir gerade, und was können wir gut? Und wenn einer zögert, geht ihr heim. Morgen ist auch noch eine Kette da!', options: [['Und wenn wir ganz hoch kommen?', 'mark'], ['Wir denken daran, Talla.']] },
      mark: { tone: 'happy', text: 'Alle paar Glieder hat Frauke eine Höhenmarke in das Eisen geschlagen. Wer eine erreicht, bekommt von ihr etwas für alle späteren Aufstiege. Das ist mal eine anständige Ausbildung!', options: [['Dann sammeln wir Marken.']] },
    })],
    idle: [{ needs: both, tone: 'happy', text: 'Und, wie hoch seid ihr heute gekommen? Ich schreibe jeden Abend eure beste Höhe an den Pfosten!' }],
  },
};
/** Hängt Gespräche und Alltagszeilen an, sobald es die Etappe gibt. */
export const withChain = (n: NpcDef): NpcDef => { const c = CHAIN_READY ? CHAIN[n.id] : undefined; return c ? { ...n, talks: [...n.talks, ...c.talks], idle: [...n.idle, ...c.idle] } : n; };
/** auch für Prüfungen, solange die Etappe noch nicht freigeschaltet ist */ export { CHAIN as CHAIN_TALKS };
