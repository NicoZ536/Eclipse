/** Gespräche rund um die Wüste am Leuchtturm: der Weg dorthin, Kasimirs Kettenglied und die Glocke, Nesrins Funke, und Tarik, der in den Hof zieht. Wird in ./index an die Figuren gehängt. */
import { CLIMB_READY, LIGHT_READY } from '../stages';
import { BELL_FLAG, BOSS_FLAG as B, talk, type NpcDef, type TalkDef, type TalkLine } from '../story/types';

const OPEN = 'talk_jorid_done', LINK = 'links_12', after = { needs: [B.keeper] }, before = { needs: [OPEN], until: B.keeper };
interface More { talks: TalkDef[]; idle: TalkLine[]; /** Zeilen, die nicht mehr stimmen, sobald das Flag gesetzt ist */ stale?: { match: RegExp; until: string } }
const LIGHT: Record<string, More> = {
  veyra: {
    talks: [
      talk('talk_veyra_lightway', before, {
        a: { tone: 'think', text: 'Jorid hat mir von Kasimir erzählt, dem letzten Hauptmann von Karhaz. Er ist in die Wüste im Süden gegangen. Dort ist es auch tagsüber dunkel, und nur ein Leuchtturm gibt Licht.', options: [['Warum ist es dort noch dunkel?', 'dark'], ['Was will Kasimir dort?', 'want']] },
        dark: { tone: 'sad', text: 'Weil dort ein Rest der Kette liegt und die Nacht festhält. Solange er da ist, kommt unsere Sonne nicht bis in die Wüste.', options: [['Und was will Kasimir dort?', 'want']] },
        want: { tone: 'neutral', text: 'Im Leuchtturm brennt das letzte Sonnenlicht von damals. Nesrin, die Lichtwärterin, bewacht es. Kasimir will es stehlen und damit eine neue Kette für die Sonne schmieden.', options: [['Dann halten wir ihn auf.', 'go']] },
        go: { tone: 'neutral', text: 'Danke! Passt auf, der Strahl vom Turm ist glühend heiß. Stellt euch hinter hohe Steine, wenn er kommt. Wählt am Portal „Die Wüste am Leuchtturm“.', options: [['Wir machen uns auf den Weg.']] },
      }),
      talk('talk_veyra_light', after, {
        a: { tone: 'surprised', text: 'In eurer Tasche leuchtet etwas! Habt ihr mir etwas vom Leuchtturm mitgebracht?', options: [['Einen Funken Tageslicht, von Nesrin.', 'spark']] },
        spark: { tone: 'happy', text: 'Echtes Tageslicht, hundert Jahre alt! So hell war es an dem Morgen, bevor die Sonne verschwand. Ich war sieben und hatte ganz vergessen, wie das aussah.', options: [['Was machst du damit?', 'use'], ['Bist du Nesrin böse?', 'nesrin']] },
        nesrin: { tone: 'sad', text: 'Nein. Sie wollte Karhaz helfen, weil sein Kind fror. Dass er daraus die Kette macht, konnte sie nicht wissen. Sagt ihr das bitte, wenn ihr sie wieder besucht.', options: [['Und was machst du mit dem Funken?', 'use']] },
        use: { tone: 'happy', text: 'Ich lege ihn in die Laterne am Tor. Dann sehen alle, die nachts noch unterwegs sind, wo es nach Hause geht.', options: [['Das ist ein guter Platz dafür.']] },
      }),
    ],
    idle: [
      { ...before, tone: 'neutral', text: 'Kasimir, der letzte Hauptmann, ist in der Wüste am Leuchtturm. Wählt sie am Portal aus und bleibt im Schatten, wenn der Strahl kommt.' },
      { needs: ['talk_veyra_light'], tone: 'happy', text: 'Nesrins Funke brennt jetzt in der Laterne am Tor. Gestern Nacht haben drei Reisende deswegen zu uns gefunden.' },
    ],
  },
  guest_lodge: {
    talks: [talk('talk_jorid_kasimir', { needs: [LINK, OPEN] }, {
      a: { tone: 'neutral', text: 'Kasimir ist also besiegt. Er hat damals den Befehl gegeben, mich einzusperren. Heute früh habe ich seine Zeichnung verbrannt, das war die letzte.', options: [['Wie geht es dir damit?', 'now']] },
      now: { tone: 'happy', text: 'Gut! Hundert Jahre lang hatte ich zwölf Gesichter im Kopf. Heute habe ich zum ersten Mal wieder etwas anderes gezeichnet: Flocke, meinen Hund.', options: [['Dürfen wir das Bild sehen?', 'pic'], ['Das freut uns, Jorid.']] },
      pic: { tone: 'laugh', text: 'Lieber nicht. Er sieht aus wie ein Schaf mit Zähnen. Aber die Nase ist mir gelungen!', options: [['Nasen kannst du wirklich gut.']] },
    })],
    idle: [
      { needs: [OPEN], until: LINK, tone: 'think', text: 'Kasimir trägt gestohlenes Licht in einem Glas. Zu viel davon hält das Glas nicht aus. Dreht mit der Kurbel das große Turmlicht auf ihn!' },
      { needs: [LINK], tone: 'happy', text: 'Am Jagdbrett hängen jetzt nur noch Aufträge von Leuten, die ich mag. Das ist viel schöner als vorher.' },
    ],
  },
  brannoc: {
    talks: [talk('talk_brannoc_links_12', { needs: [LINK, 'talk_brannoc_links_all'] }, {
      a: { tone: 'surprised', text: 'Kasimirs Kettenglied, das zwölfte. Gebt her. Jetzt haben wir alle, und niemand kann damit eine neue Kette anfangen.', options: [['Was wird aus dem Glied?', 'clap'], ['Bist du jetzt zufrieden?', 'feel']] },
      feel: { tone: 'happy', text: 'Ja. Meine Familie hat die Kette gebaut, und ich habe sie eingeschmolzen. Seit dem elften Glied schlafe ich nachts durch.', options: [['Und was wird aus diesem Glied?', 'clap']] },
      clap: { tone: 'neutral', text: 'Der Klöppel für die Glocke. Die habe ich aus den anderen elf gegossen, aber ohne Klöppel läutet sie nicht. Gebt mir eine Stunde, dann hängt sie im Hof.', options: [['Weiß Anselm schon davon?', 'anselm']] },
      anselm: { tone: 'think', text: 'Der Glöckner von Valtheris? Nein, der sitzt noch hinter einer vereisten Tür in den Ruinen. Bis ihr ihn da herausholt, läute ich selbst. Aber nicht so schön.', alt: [['door_belfry', 'Der steht seit heute früh vor meiner Tür und fragt, ob er helfen darf. Geht zu ihm, wenn sie hängt. Er soll als Erster läuten.', 'laugh']], options: [['Das hast du gut gemacht, Brannoc.']] },
    })],
    idle: [
      { needs: ['talk_brannoc_links_all', OPEN], until: LINK, tone: 'neutral', text: 'Kasimir hat noch das zwölfte Kettenglied. Holt es aus der Wüste, dann bekommt die Glocke ihren Klöppel.' },
      { needs: [BELL_FLAG], tone: 'happy', text: 'Die Glocke hält. Ich habe die Aufhängung dreimal geprüft. Schönes Eisen, wenn es keine Sonne festhalten muss.' },
    ],
  },
  guest_belfry: {
    talks: [talk('talk_anselm_bell', { needs: [BELL_FLAG, 'talk_guest_belfry'] }, {
      a: { tone: 'triumph', text: 'Habt ihr sie gesehen? Eine echte Glocke, mitten im Hof! Brannoc hat sie aus den Kettengliedern der zwölf Hauptleute gemacht.', options: [['Wie klingt sie?', 'sound']] },
      sound: { tone: 'happy', text: 'Tief und warm, und am Ende brummt sie ein bisschen, genau wie Brannoc! Heute bei Sonnenaufgang habe ich geläutet, und alle sind aufgewacht. Sogar Maera!', options: [['Läutest du jetzt jeden Morgen?', 'when']] },
      when: { tone: 'happy', text: 'Jeden Morgen, wenn die Sonne aufgeht. Und jedes Mal, wenn ihr nach Hause kommt! Dann wissen alle im Hof, dass ihr wieder da seid.', options: [['Danke, Anselm.']] },
    })],
    idle: [
      { needs: [BELL_FLAG], tone: 'happy', text: 'Als ihr vorhin durch das Portal kamt, habe ich geläutet. Habt ihr es gehört? Ich kann auch lauter!' },
      { needs: [BELL_FLAG], tone: 'think', text: 'In Valtheris habe ich zuletzt geläutet, um alle zu warnen. Jetzt läute ich, weil es Morgen wird. Das ist die bessere Arbeit.' },
    ],
    stale: { match: /eine Glocke/, until: BELL_FLAG },
  },
  ysolde: {
    talks: [
      talk('talk_ysolde_light', before, {
        a: { tone: 'happy', text: 'Ihr geht in die Wüste am Leuchtturm! Dort wohnt Nesrin, die Lichtwärterin. Sie hat Karhaz gezeigt, wie man Sonnenlicht mit Spiegeln einfängt.', options: [['Dann ist sie schuld an der Kette?', 'guilt'], ['Worauf müssen wir achten?', 'how']] },
        guilt: { tone: 'think', text: 'Nein! Karhaz hat ihr nur geschrieben, dass seine Tochter Linn friert und ein warmes Zimmer braucht. Von einer Kette hat er ihr nichts gesagt. Ich habe den Brief hier.', options: [['Und worauf müssen wir achten?', 'how']] },
        how: { tone: 'neutral', text: 'Auf den Strahl vom Turm! Er macht euch heiß, aber die Verlorenen sehen darin nichts mehr. Stellt euch hinter hohe Steine und dreht ihn mit den Kurbeln auf eure Gegner!', options: [['Und wenn Nesrin gegen uns kämpft?', 'boss']] },
        boss: { tone: 'think', text: 'An ihrem Turm stehen drei Spiegel. Dreht zwei davon so, dass der große Strahl auf sie fällt! Dann sieht sie ein paar Sekunden lang nichts, und ihr könnt zuschlagen.', options: [['Das merken wir uns.']] },
      }),
      talk('talk_ysolde_chain', after, {
        a: { tone: 'surprised', text: 'Nesrin hat euch alles erzählt? Moment, ich brauche Papier! Viel Papier! Also: Wie hat Karhaz die Sonne angekettet?', options: [['Mit Spiegeln, Eisen und zwölf Hauptleuten.', 'how']] },
        how: { tone: 'think', text: 'Ich schreibe mit: Mit Nesrins Spiegeln hat er so viel Sonnenlicht gesammelt, dass es ins Eisen ging. Darum hält die Kette die Sonne fest. Und die Hauptleute haben sie hinaufgezogen!', options: [['Warum schreibst du das auf?', 'why']] },
        why: { tone: 'happy', text: 'Weil es jeder wissen soll! Wenn dann noch einmal jemand zweihundert Spiegel bestellt, fragen alle: Wofür? Und Nesrins Handspiegel könnt ihr gleich hier im Archiv lernen.', options: [['Danke, Ysolde.']] },
      }),
    ],
    idle: [
      { ...before, tone: 'think', text: 'Mein Rat für Nesrin, die Lichtwärterin: Bleibt hinter den hohen Steinen! Und dreht zwei der drei Spiegel auf sie, dann sieht sie nichts mehr.' },
      { needs: ['talk_ysolde_chain'], tone: 'happy', text: 'Das Kapitel über die Kette ist fertig! Brannoc hat es gelesen und zwei Rechtschreibfehler gefunden. Und dann hat er sich bedankt.' },
    ],
  },
  maera: {
    talks: [talk('talk_maera_light', after, {
      a: { tone: 'think', text: 'Heute Nacht sind viele Seelen aus der Wüste zu mir gekommen. Sie sagen, seit ihr dort wart, finden sie den Weg wieder.', options: [['Wer waren diese Leute?', 'who']] },
      who: { tone: 'sad', text: 'Reisende. Als die Sonne verschwand, war der Leuchtturm das einzige Licht weit und breit. Alle wollten dorthin, und die meisten sind auf dem Weg verdurstet.', options: [['Haben sie jetzt ihre Ruhe?', 'rest']] },
      rest: { tone: 'happy', text: 'Ja, alle. Ich habe bis zum Morgen mit ihnen gebetet, und es war schön. Falls ich gleich im Stehen einschlafe, lasst mich bitte einfach stehen.', options: [['Schlaf gut, Maera.']] },
    })],
    idle: [{ ...before, tone: 'neutral', text: 'Aus der Wüste am Leuchtturm kommt keine einzige Seele zu mir. Ich glaube, sie finden im Dunkeln den Weg nicht.' }],
  },
  corvin: {
    talks: [talk('talk_corvin_light', after, {
      a: { tone: 'happy', text: 'Ihr wart in der Wüste am Leuchtturm! Dort gibt es Sonnenglas, das klarste Glas der Welt. Ich kenne vier Leute, die dafür jeden Preis zahlen.', options: [['Wir brauchen es leider selbst.', 'need'], ['Tarik, der Lampenmacher, zieht zu uns.', 'tarik']] },
      need: { tone: 'laugh', text: 'Natürlich. Alle brauchen immer alles selbst! Dann verkaufe ich eben Kopftücher gegen die Hitze. Ich habe dreißig bestellt, als es hier noch geschneit hat.', options: [['Viel Erfolg damit, Corvin.']] },
      tarik: { tone: 'surprised', text: 'Ein Handwerker, direkt neben meinem Stand? Er macht die Lampen, und ich verkaufe sie. Das wird das beste Geschäft meines Lebens! Er weiß nur noch nichts davon.', options: [['Frag ihn lieber vorher.']] },
    })],
    idle: [{ ...before, tone: 'happy', text: 'In der Wüste am Leuchtturm gibt es Sonnenglas. Bringt mir welches mit! Und nehmt Wasser mit. Das bekommt ihr bei mir umsonst, aber erzählt es nicht weiter.' }],
  },
  talla: {
    talks: [talk('talk_talla_light', after, {
      a: { tone: 'surprised', text: 'Ihr habt Kasimir besiegt, den obersten Hauptmann von Karhaz? Das muss ich hören! Wie habt ihr das geschafft?', options: [['Mit dem Licht vom Turm.', 'light'], ['Wir haben einfach nicht aufgegeben.', 'hard']] },
      light: { tone: 'laugh', text: 'Erst blenden und dann zuschlagen! Das kommt in den Unterricht! Morgen üben wir das mit Topfdeckeln und der Mittagssonne!', options: [['Wir bringen Deckel mit.']] },
      hard: { tone: 'happy', text: 'So muss das sein! Das sage ich meinen Schülern jeden Tag! Ihr habt heute frei, und zwar den ganzen Nachmittag. Das ist ein Befehl!', options: [['Zu Befehl, Talla.']] },
    })],
    idle: [{ ...before, tone: 'happy', text: 'In der Wüste lauft ihr von einem hohen Stein zum nächsten! Und wenn der Strahl auf eure Gegner fällt, dann sofort draufhauen!' }],
  },
  guest_mill: { talks: [], idle: [{ needs: ['talk_tarik'], tone: 'happy', text: 'Tarik hat Svea eine Lampe gebaut, die Hasen an die Wand wirft. Jetzt will sie nicht mehr schlafen, aber sie ist sehr glücklich.' }] },
  guest_kiln: { talks: [], idle: [{ needs: ['talk_tarik'], tone: 'surprised', text: 'Finn darf bei Tarik Gläser putzen. Gestern kam er mit sauberen Händen nach Hause! Ich habe ihn zuerst gar nicht erkannt.' }] },
  guest_archive: { talks: [], idle: [{ needs: [B.keeper], tone: 'sad', text: 'Ich habe Karhaz’ Briefe an Nesrin gelesen. Am Anfang war er nur ein Vater, der Angst um sein Kind hatte. Das schreibe ich auch auf.' }] },
};
/** Haken am Himmel, Hinweis auf die nächste Etappe: erscheint erst mit `CLIMB_READY`. */
export const HOOK_TALK = talk('talk_veyra_hook', { needs: [B.keeper, 'talk_veyra_light'] }, {
  a: { tone: 'think', text: 'Nesrin hat mir einen Brief geschickt. Sie weiß noch, wie die Kette oben am Himmel festgemacht ist: an einem Haken. Solange er hält, wächst sie jede Nacht nach.', options: [['Kommt man da hinauf?', 'up']] },
  up: { tone: 'surprised', text: 'An der Kette selbst, glaube ich. Tagsüber hängt sie still, und man kann von Glied zu Glied steigen. Wer oben ankommt, kann den Haken lösen.', options: [['Das sehen wir uns an.']] },
});

/** Der Lampenmacher aus der Wüste. Nach Nesrins Sieg wohnt er im Hof (sim/world/hub), sein Zelt steht weiter in der Wüste (data/events/light). */
export const TARIK: NpcDef = {
  id: 'tarik', name: 'Tarik', role: 'Lampenmacher', bye: 'Bis bald, Tarik.',
  talks: [
    talk('talk_tarik', {}, {
      a: { tone: 'happy', text: 'Da seid ihr ja! Ich bin Tarik, der Lampenmacher. Ich habe bei einem Schüler von Nesrin gelernt. Sie sagt, hier könnte man mich brauchen.', options: [['Wie geht es Nesrin?', 'nesrin'], ['Was hast du hier vor?', 'work']] },
      nesrin: { tone: 'happy', text: 'Gut! Zum ersten Mal seit hundert Jahren hat sie jemanden zum Tee eingeladen, nämlich mich. Nachts zwingt die Kette sie noch zu kämpfen, aber tagsüber lacht sie wieder.', options: [['Und was hast du hier vor?', 'work']] },
      work: { tone: 'neutral', text: 'Ich stelle Lampen an alle Wege rund um euren Hof, damit nachts niemand mehr im Dunkeln nach Hause geht. Und wenn ihr in der Wüste seid, besucht mich in meinem Zelt!', options: [['Willkommen bei uns, Tarik.']] },
    }),
    talk('talk_tarik_tent', { needs: ['talk_tarik', 'event_light_lampers'] }, {
      a: { tone: 'laugh', text: 'Wir kennen uns ja aus meinem Zelt in der Wüste! Als ihr hereinkamt, dachte ich, ihr raubt mich aus. Dann habt ihr bezahlt. Das hat mich sehr verwirrt.', options: [['Warum hast du allein dort gelebt?', 'why']] },
      why: { tone: 'neutral', text: 'Weil jemand die Lampen am Weg putzen muss. Nesrin hat zwar das große Licht, aber sie hat den Turm nie verlassen. Nachts bin ich darum immer noch dort.', options: [['Dann sehen wir uns heute Nacht.']] },
    }),
  ],
  idle: [
    { tone: 'laugh', text: 'Wenn ihr Nesrin besucht, dann fragt sie nach Linsen. Aber nehmt euch Zeit mit, sie redet drei Stunden darüber.' },
    { tone: 'think', text: 'Im Turmlicht sehen Verlorene nichts mehr. Dreht es mit der Kurbel auf sie und schlagt erst dann zu.' },
    { tone: 'happy', text: 'Reesa hat mir Nesrins Funken gezeigt. Ich habe ihr für die Laterne am Tor ein neues Glas geschliffen.' },
    { tone: 'surprised', text: 'Corvin wollte mir heute meine eigene Lampe verkaufen. Er ist wirklich gut in seinem Beruf.' },
    { tone: 'happy', text: 'Hier geht das Licht morgens einfach an, ohne dass jemand kurbelt! Daran muss ich mich noch gewöhnen.' },
  ],
};
export const withLight = (n: NpcDef): NpcDef => {
  const m = LIGHT_READY ? LIGHT[n.id] : undefined; if (!m) return n; const { stale } = m;
  return { ...n, talks: [...n.talks, ...m.talks, ...(CLIMB_READY && n.id === 'veyra' ? [HOOK_TALK] : [])], idle: [...n.idle.map((l) => (stale?.match.test(l.text) ? { ...l, until: stale.until } : l)), ...m.idle] };
};
/** auch für Prüfungen */ export { LIGHT as LIGHT_TALKS };
