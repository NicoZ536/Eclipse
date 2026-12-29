/** Was die Bewohner zur Unterstadt sagen: Ysolde schickt die Helden los, nach Osric hat jeder ein Gespräch. Wird in ./index an die Figuren gehängt. */
import { doneFlag } from '../chapters/flags';
import { MORNING_READY, UNDERCITY_READY } from '../stages';
import { BOSS_FLAG as B, talk, type NpcDef, type TalkDef, type TalkLine } from '../story/types';

/** Wer als Gast in einer fremden Mission hier war, kennt den Sonnenaufgang noch nicht: Davon erzählt der Hof erst nach dem Herz der Eclipse. */
const after = { needs: [B.osric, B.heart] }, rumor = { needs: [B.captain], until: B.osric };
/** Der Schlüssel zur Kellertür kommt von Runa aus dem Nebelmeer (E6); Ysolde findet heraus, wozu er gehört. */
const WAY = talk('talk_ysolde_underway', { needs: [B.captain, 'talk_ysolde_sea'], until: B.osric }, {
  a: { tone: 'surprised', text: 'Ich weiß jetzt, wozu Runas Schlüssel gehört: zur Tür der tiefen Keller von Valtheris! Es gab nur zwei davon. Einen behielt der Rat, den anderen gab er aufs Meer mit, damit ihn niemand findet.', options: [['Was wollte der Rat verstecken?', 'door']] },
  door: { tone: 'think', text: 'In Miras Wachbuch steht, dass alle Leute durch die Keller geflohen sind. Sechzig fehlen auf meiner Liste. Sie müssen dort unten zurückgeblieben sein!', options: [['Sind sie noch dort unten?', 'help']] },
  help: { tone: 'sad', text: 'Ich fürchte, ja. Nach hundert Jahren im Dunkeln sehen sie nichts mehr, aber sie hören jeden Schritt. Geht leise! Wählt am Portal „Die Unterstadt von Valtheris“.', options: [['Wir schließen ihnen auf.']] },
});
/** Reesa schickt nach dem Nebelmeer weiter */
const HINT = talk('talk_veyra_underway', { needs: [B.captain, 'talk_veyra_sea_after'], until: B.osric }, {
  a: { tone: 'surprised', text: 'Habt ihr schon mit Ysolde gesprochen? Sie weiß jetzt, zu welcher Tür Runas Schlüssel passt, und redet von nichts anderem mehr.', options: [['Zu welcher denn?', 'door']] },
  door: { tone: 'think', text: 'Zu einer Kellertür tief unter der Stadt. Dahinter könnten noch Leute sein. Sie sehen nach hundert Jahren nichts mehr, aber sie hören jeden Schritt. Geht also leise! Wählt am Portal „Die Unterstadt von Valtheris“.', options: [['Wir sehen nach.']] },
});
const UNDER: Record<string, { talk: TalkDef; idle: TalkLine[] }> = {
  veyra: {
    talk: talk('talk_veyra_under', after, {
      a: { tone: 'neutral', text: 'Letzte Nacht sind Leute an unserer Mauer vorbeigegangen, ganz viele, und alle ganz leise. Eine Frau hat nach frischem Brot gerochen. War das Greta?', options: [['Ja. Die Kellertür ist offen.', 'door']] },
      door: { tone: 'sad', text: 'Hundert Jahre hinter einer Tür, und wir haben oben gelebt und nichts gemerkt. Ich war damals sieben. Ich habe die Glocken gehört und gedacht, das sei der Wind.', options: [['Du konntest es nicht wissen.', 'tunnel'], ['Jetzt sind sie frei.', 'tunnel']] },
      tunnel: { tone: 'happy', text: 'Sie haben Gänge gegraben, die weit unter dem Land durchführen. Ist ein Boss besiegt, könnt ihr jetzt durch einen Gang gleich ins nächste Gebiet weiterziehen!', options: [['Das probieren wir aus.'], ...(MORNING_READY ? [['Wohin führt der längste Gang?', 'east'] as [string, string]] : [])] },
      // Hinweis auf die nächste Etappe
      ...(MORNING_READY ? { east: { tone: 'think' as const, text: 'Nach Osten, dorthin, wo die Sonne zuerst aufgeht. Und deshalb habe ich jetzt eine Bitte an euch. Habt ihr noch einen Augenblick Zeit?', options: [['Für dich immer.']] as [string][] } } : {}),
    }),
    idle: [
      { ...rumor, tone: 'think', text: 'Unter Valtheris liegen tiefe Keller. Ihr könnt sie am Portal auswählen. Geht dort unten auf Erde und Moos, das ist leiser als Stein.' },
      { ...after, tone: 'happy', text: 'Die Gänge aus der Unterstadt führen wirklich überallhin! Nach einem Boss könnt ihr durch einen davon gleich weiterziehen.' },
    ],
  },
  brannoc: {
    talk: talk('talk_brannoc_under', after, {
      a: { tone: 'think', text: 'Dieses Schloss an der Kellertür hat mein Urgroßvater gebaut. In seinem Auftragsbuch steht stolz: „Von innen bekommt es keiner auf.“', options: [['Er konnte nicht ahnen, wofür es dient.', 'lock']] },
      lock: { tone: 'sad', text: 'Mag sein. Aber ab heute baue ich keine Tür mehr, die sich nur von einer Seite öffnen lässt. Das habe ich mir versprochen.', options: [['Das ist ein gutes Versprechen.']] },
    }),
    idle: [{ ...rumor, tone: 'neutral', text: 'In den Kellern von Valtheris hängen noch die alten Glocken. Läutet eine, dann laufen die Blinden dorthin und nicht zu euch.' }],
  },
  ysolde: {
    talk: talk('talk_ysolde_under', after, {
      a: { tone: 'surprised', text: 'Das ist also Osrics Liste! Sechzig Namen, jeder in Schönschrift! Greta, die Bäckerin. Wenzel, der Ausrufer. Er hat keinen einzigen vergessen.', options: [['Er wollte, dass man sich an sie erinnert.', 'book'], ['Haben sie ihm verziehen?', 'forgive']] },
      forgive: { tone: 'think', text: 'Greta schreibt in ihrem Backbuch: „Wir sind ihm nicht böse.“ Er hat sich hundert Jahre lang vor Leuten gefürchtet, die nur nach Hause wollten.', options: [['Schreibst du das auf?', 'book']] },
      book: { tone: 'happy', text: 'Ich schreibe alle sechzig in mein Buch. Und wisst ihr was? Damit ist auch der zweite Band fertig! Auf der letzten Seite steht: „Jetzt fehlt niemand mehr.“', options: [['Herzlichen Glückwunsch, Ysolde!']] },
    }),
    idle: [
      { ...rumor, tone: 'happy', text: 'Mein Rat für die Unterstadt: Bleibt stehen, sobald dort unten jemand lauscht! Die Leute sehen euch nicht, sie hören euch nur.' },
      { needs: ['talk_ysolde_under'], until: 'talk_ysolde_morning', tone: 'happy', text: 'Der zweite Band ist fertig! Ich habe gleich den dritten angefangen. Darin steht, was die Leute heute zu Mittag gegessen haben. Das ist auch wichtig.' },
    ],
  },
  maera: {
    talk: talk('talk_maera_under', after, {
      a: { tone: 'happy', text: 'Heute Nacht waren sie alle bei mir, einer nach dem anderen. Sechzig Leute! Ich habe jedem die Hand gegeben. Jetzt tut mir der Arm weh.', options: [['Was haben sie gesagt?', 'said'], ['War Osric auch dabei?', 'osric']] },
      said: { tone: 'neutral', text: 'Die meisten haben gefragt, ob es oben wirklich hell ist. Ich habe die Tür aufgemacht, und da ging gerade die Sonne auf. Mehr musste ich nicht sagen.', options: [['War Osric auch dabei?', 'osric']] },
      osric: { tone: 'sad', text: 'Er kam als Letzter und wollte gar nicht hereinkommen. Da hat Greta ihn am Ärmel genommen und gesagt: „Nun komm schon.“ Dann sind sie zusammen gegangen.', options: [['Danke, Maera.']] },
    }),
    idle: [{ ...rumor, until: [B.osric, doneFlag('cellar_knocks')], tone: 'think', text: 'Manchmal höre ich nachts ein Klopfen von ganz tief unten. Dreimal kurz, dann Pause. Das sind keine Mäuse.' }],
  },
  corvin: {
    talk: talk('talk_corvin_under', after, {
      a: { tone: 'think', text: 'In den Kellern lag ein Fass Wein von vor hundert Jahren, ganz voll. Dabei sind sie verhungert. Sie haben daneben einen Zettel gelegt: „Für die Hochzeit.“', options: [['Was machst du mit dem Wein?', 'wine']] },
      wine: { tone: 'happy', text: 'Verkaufen, dachte ich zuerst. Aber dann habe ich ihn in den Hof gerollt. Heute Abend trinken wir ihn auf sechzig Leute, und keiner bezahlt etwas.', options: [['Wir kommen gern.']] },
    }),
    idle: [{ ...rumor, tone: 'laugh', text: 'Glockenmessing aus der Unterstadt klingt sogar in der Hosentasche. Zum Schleichen ist das nichts, zum Verkaufen schon!' }],
  },
  talla: {
    talk: talk('talk_talla_under', after, {
      a: { tone: 'laugh', text: 'Ihr habt gewonnen, indem ihr stillgestanden habt? Das muss ich meinen Schülern erzählen! Bei mir steht nie einer still.', options: [['Es war schwerer, als es klingt.', 'still']] },
      still: { tone: 'neutral', text: 'Das glaube ich sofort. Zuschlagen kann jeder. Aber zuhören, warten und dann das Richtige tun, das ist die hohe Schule! Ich bin stolz auf euch.', options: [['Danke, Talla.']] },
    }),
    idle: [{ ...rumor, tone: 'happy', text: 'Tipp für die Unterstadt: Mit gehobener Deckung lauft ihr langsam, aber fast ohne Geräusch. Übt das hier auf dem Sand!' }],
  },
};
/** Hängt das Gespräch vor das letzte (es bleibt das letzte) und die Zeilen hinten an. */
export const withUnder = (n: NpcDef): NpcDef => { const u = UNDERCITY_READY ? UNDER[n.id] : undefined; return u ? { ...n, talks: [...n.talks.slice(0, -1), ...(n.id === 'ysolde' ? [WAY] : n.id === 'veyra' ? [HINT] : []), u.talk, n.talks.at(-1)!], idle: [...n.idle, ...u.idle] } : n; };
