/** Gespräche zum Nebelmeer: Reesas Gerücht, Corvins Familie, dazu Swantje und Onno, die nach dem Sieg über Runa in die Zuflucht ziehen. */
import { doneFlag, dueFlag } from '../chapters/flags';
import { SEA_READY, UNDERCITY_READY } from '../stages';
import { BOSS_FLAG as B, talk, type NpcDef, type TalkDef, type TalkLine } from '../story/types';

const after = { needs: [B.captain] }, smiths = ['boss_chain_father', 'boss_chain_daughter'], rumor = { needs: smiths, until: B.captain };
const SEA: Record<string, { talks: TalkDef[]; idle: TalkLine[] }> = {
  veyra: {
    talks: [
      talk('talk_veyra_sea', { needs: [...smiths, 'talk_veyra_chain_after'], until: B.captain }, {
        a: { tone: 'think', text: 'Ich war sieben, als es dunkel wurde. Damals sind neunzehn Schiffe vor den Toten aufs Meer geflohen. Dann kam der Nebel, und wir haben nie wieder von ihnen gehört.', options: [['Und jetzt?', 'light']] },
        light: { tone: 'surprised', text: 'Seit die Sonne scheint, reißt der Nebel auf. Gestern Nacht habe ich draußen Lichter gesehen, die sich bewegen. Dort leben Menschen, und sie wissen nicht, dass es wieder Tage gibt!', options: [['Wie kommen wir zu ihnen?', 'boat']] },
        boat: { tone: 'neutral', alt: [[dueFlag('sea_pilot'), 'Am Steg liegt ein Ruderboot. Drei der Lichter fahren jede Nacht im Kreis, das sind Fischer, die nicht mehr heimfinden. Wählt am Portal „Das Nebelmeer“ und lotst sie auf ihre Insel. Dann seht ihr auch gleich, wer dort wohnt.']], text: 'Am Steg liegt ein Ruderboot. Auf drei Inseln stehen alte Signalfeuer. Brennen sie, wissen alle: Die Küste ist sicher. Wählt am Portal „Das Nebelmeer“ und zündet sie an.', options: [['Wir rudern hinaus.']] },
      }),
      talk('talk_veyra_sea_after', after, {
        a: { tone: 'happy', text: 'Heute früh sind zwei Boote gekommen, mit elf Leuten! Ein alter Mann hat den Sand geküsst. Und Runa hat ihr Wort wirklich hundert Jahre lang gehalten?', options: UNDERCITY_READY ? [['Ja. Und sie hat uns diesen Schlüssel gegeben.', 'key']] : [['Bis sie die Sonne gesehen hat.']] },
        // Hinweis auf die nächste Etappe
        ...(UNDERCITY_READY ? {
        key: { tone: 'think', text: 'Zeigt mal her. Das ist das Wappen vom Rat von Valtheris! Der Schlüssel gehört zur Unterstadt, den großen Kellern unter den Häusern. Meine Mutter hat immer gesagt, dass sie leer sind.', options: [['Bist du dir da sicher?', 'below']] },
        below: { tone: 'sad', text: 'Nein. Warum gibt man einen Schlüssel für leere Keller auf ein Schiff, das nie zurückkommt? Hebt ihn gut auf. Ich frage die Leute von den Inseln, was sie noch wissen.', options: [['Wir passen darauf auf.']] },
        } : {}),
      }),
    ],
    idle: [
      { ...rumor, tone: 'neutral', text: 'Nachts sehe ich Lichter auf dem Meer. Dort leben noch Menschen! Ihr könnt jetzt am Portal „Das Nebelmeer“ auswählen und zu ihnen hinausrudern.' },
      { ...after, tone: 'happy', text: 'Jeden Morgen steht jemand aus den Booten auf der Mauer und schaut in die Sonne. Ich sage ihnen immer, sie sollen dabei blinzeln.' },
    ],
  },
  corvin: {
    talks: [
      talk('talk_corvin_family', { needs: [B.captain] }, {
        a: { tone: 'surprised', text: 'Da ist eine Frau aus dem Boot gestiegen und hat gesagt, sie heißt Falk. So wie ich! Ich habe ihr vor Schreck einen Topf geschenkt. Geschenkt!', options: [['Sie ist deine Verwandte.', 'who'], ['Was hat sie gesagt?', 'who']] },
        who: { tone: 'sad', text: 'Mein Großvater hatte eine Schwester, Elske. Sie ist auf das letzte Schiff gestiegen, und er hat jeden Abend eine Kerze ins Fenster gestellt. Swantje ist ihre Enkelin.', options: [['Dann hast du jetzt eine Familie.', 'home']] },
        home: { tone: 'happy', text: 'Eine Cousine zweiten Grades, mit Hammer und schlechten Manieren! Sie sagt, mein Karren steht schief. Ich bin so glücklich, dass ich fast die Preise gesenkt hätte.', options: [['Fast?', 'fast'], ['Wir freuen uns für dich.']] },
        fast: { tone: 'laugh', text: 'Wir sind Familie, aber wir sind doch nicht verrückt!', options: [['Da ist er wieder.']] },
      }),
    ],
    idle: [
      { ...rumor, until: ['talk_swantje_falk', B.captain], tone: 'think', text: 'Mein Großvater hieß Falk. Seine Schwester ist damals auf ein Schiff gestiegen. Falls ihr da draußen jemanden trefft, fragt bitte nach dem Namen.' },
      { needs: ['talk_corvin_family'], tone: 'happy', text: 'Sonntags esse ich jetzt bei Swantje. Sie kocht furchtbar, und trotzdem war ich noch nie so gern irgendwo zum Essen.' },
    ],
  },
  ysolde: {
    talks: [
      talk('talk_ysolde_sea', after, {
        a: { tone: 'happy', text: 'Neunzehn Schiffe, vier Inseln, und die Leute haben ihre eigenen Lieder! Ich habe schon drei Hefte voll geschrieben, und das war nur der erste Vormittag.', options: UNDERCITY_READY ? [['Was hast du herausgefunden?', 'key']] : [['Lass uns die Lieder hören!']] },
        ...(UNDERCITY_READY ? {
        key: { tone: 'think', text: 'In Valtheris haben vierhundertsechzig Bürger gelebt, aber nur vierhundert sind herausgekommen. Sechzig hat danach niemand mehr gesehen, und keiner weiß, wo sie geblieben sind.', options: [['Wir haben einen Schlüssel zur Unterstadt.', 'names']] },
        names: { tone: 'surprised', text: 'Zur Unterstadt? Dann schreibe ich die Namen der Vermissten lieber sorgfältig ab. Ich habe das Gefühl, dass wir sie noch brauchen.', options: [['Gute Idee, Ysolde.']] },
        } : {}),
      }),
    ],
    idle: [{ ...rumor, tone: 'happy', text: 'Mein Rat für das Nebelmeer: Achtet auf Ebbe und Flut! Bei Ebbe liegen Sandbänke und Schlick frei, und manche Gegner kommen dann nicht mehr weg.' }],
  },
  brannoc: { talks: [], idle: [{ ...rumor, tone: 'neutral', text: 'Ein Boot verträgt keine Felsen. Rudert lieber den weiten Bogen, wenn die Planken schon knacken.' }, { ...after, tone: 'neutral', text: 'Swantje wollte dreihundert Nägel von mir. Ich habe ihr vierhundert gemacht, damit sie nicht noch mal fragen muss.' }] },
  maera: { talks: [], idle: [{ ...after, tone: 'happy', text: 'Letzte Nacht kam Runa vorbei. Sie hat gefragt, ob alle gut angekommen sind. Ich habe gezählt und Ja gesagt, da hat sie salutiert.' }] },
  talla: { talks: [], idle: [{ ...rumor, tone: 'happy', text: 'Rudern ist das beste Training! Zieht alle in dieselbe Richtung, dann fliegt das Boot. Zieht ihr durcheinander, dreht ihr euch im Kreis!' }] },
  guest_boathouse: {
    talks: [talk('talk_peer_brother', { needs: [B.captain, 'talk_guest_boathouse'] }, {
      a: { tone: 'surprised', text: 'Ihr wart bei den Inseln? Mein Bruder ist damals mit einem der Boote weggekommen. Er war Fischer und hieß Enno. Hat dort jemand von ihm erzählt?', options: [['Frag Swantje, die kennt dort jeden.', 'b']] },
      b: { tone: 'happy', text: 'Das habe ich gleich gemacht! Er hat ihr als Kind das Netzeknüpfen beigebracht. Er ist alt geworden und hatte elf Enkel. So viel Gutes habe ich lange nicht an einem Tag gehört.', options: [['Das freut uns, Peer.']] },
    })],
    idle: [{ needs: ['talk_peer_brother'], tone: 'happy', text: 'Elf Enkel hatte Enno. Ich lerne gerade ihre Namen, beim siebten komme ich immer durcheinander.' }],
  },
};
/** Gespräche vor das letzte hängen (es bleibt das letzte), Zeilen hinten an. */
export const withSea = (n: NpcDef): NpcDef => { const s = SEA_READY ? SEA[n.id] : undefined; return s ? { ...n, talks: n.talks.length > 1 ? [...n.talks.slice(0, -1), ...s.talks, n.talks.at(-1)!] : [...n.talks, ...s.talks], idle: [...n.idle.map((l) => (/fragt nach Enno/.test(l.text) ? { ...l, until: 'talk_peer_brother' } : l)), ...s.idle] } : n; };

/** Swantje und Onno: auf Heringsholm trifft man sie am Steg, nach dem Sieg über Runa im Hafen der Zuflucht. */
export const ISLANDERS: NpcDef[] = [
  {
    id: 'swantje', name: 'Swantje', role: 'Bootsbauerin', bye: 'Bis bald, Swantje.',
    talks: [
      talk('talk_swantje_falk', { needs: ['isle_holm'], until: B.captain }, {
        a: { tone: 'surprised', text: 'Ein Boot! Aus dem Nebel! Wer seid ihr, und warum ist es am Himmel so hell? Ich heiße Swantje Falk und baue hier Boote, aber hinausfahren darf damit niemand.', options: [['Das Helle ist die Sonne. Es gibt wieder Tage.', 'sun'], ['Falk? So heißt auch ein Freund von uns.', 'falk']] },
        falk: { tone: 'think', text: 'Wirklich? Meine Großmutter Elske hatte einen Bruder an der Küste. Sie hat bis zuletzt von ihm erzählt. Sagt eurem Freund, dass ich ihn gern kennenlernen würde.', options: [['Das machen wir. Und das Helle ist die Sonne.', 'sun']] },
        sun: { tone: 'happy', text: 'Die Sonne! Dann ist die Küste sicher, und wir dürfen heim! Dafür sind die Signalfeuer da. Aber an jedem steht jemand, der schon lange tot ist und keinen hinauslässt.', options: [['Wer steht bei euch?', 'net']] },
        net: { tone: 'sad', text: 'Sönke, der Netzmeister. Seine Söhne sind ertrunken, und jetzt fängt er jeden mit dem Netz ein. Wartet auf die Ebbe: Dann liegt der Schlick frei, und er rennt sich darin fest.', options: [['Danke. Wir zünden das Feuer an.']] },
      }),
      talk('talk_swantje_harbor', { needs: [B.captain] }, {
        a: { tone: 'happy', text: 'Hier ist also die Küste! Ich habe mir einen Platz am Wasser ausgesucht, das wird unser Hafen.', options: [['Willkommen bei uns!', 'meet']] },
        // Wer Heringsholm ausgelassen hat, lernt sie erst hier kennen
        meet: { tone: 'neutral', text: 'Danke! Ich bin Swantje Falk von Heringsholm und baue Boote. Eures habe ich mir schon angesehen. Es schwimmt, mehr kann man nicht sagen.', alt: [[doneFlag('sea_keel'), 'Danke! Euer Boot habe ich mir noch einmal angesehen. Der Kiel ist gut, der ist ja von mir. Der Rest schwimmt, mehr kann man nicht sagen.'], ['talk_swantje_falk', 'Danke! Euer Boot habe ich mir auch schon angesehen. Es schwimmt, mehr kann man nicht sagen.']], options: [['Kannst du es besser machen?', 'boat']] },
        boat: { tone: 'neutral', text: 'Schneller, fester und mit mehr Platz! Dafür brauche ich Gold und Nebelbernstein, damit dichte ich die Fugen ab. Kommt einfach zum Bootssteg, dort zeige ich euch die Pläne.', options: [['Wir bringen dir Bernstein.']] },
      }),
    ],
    idle: [
      { until: B.captain, tone: 'neutral', text: 'Haltet auf dem Wasser Abstand zu den Felsen! Und wenn sich unter euch etwas Großes bewegt, rudert zur Seite, nicht zurück.' },
      { until: B.captain, tone: 'think', text: 'Bei Ebbe könnt ihr über die Sandbank zur Nachbarinsel laufen. Aber geht rechtzeitig herunter, sonst spült euch die Flut ans Ufer.' },
      { until: B.captain, tone: 'happy', text: 'Meine Großmutter hat gesagt, Boote sind wie Pferde: Man muss sie loben, dann laufen sie besser. Lobt eures ruhig ein bisschen!' },
      { until: [B.captain, doneFlag('sea_keel')], tone: 'sad', text: 'Harm hat mir vierzehn Boote zerlegt. Er entschuldigt sich jedes Mal dabei. Das macht es nicht besser.' },
      { ...after, tone: 'laugh', text: 'Corvin wollte mir ein Boot verkaufen. Es war mein eigenes, er hatte nur das Schild vertauscht. Der gehört eindeutig zur Familie.' },
      { ...after, tone: 'neutral', text: 'Ein gutes Boot erkennt ihr am Klang. Klopft auf die Planken: Klingt es hohl, ist es dicht. Klingt es nass, dann schwimmt ihr besser an Land.' },
      { ...after, tone: 'think', text: 'Brannoc hat mir vierhundert Nägel gemacht. Bestellt hatte ich dreihundert. Ist das hier so üblich, oder mag er mich?' },
      { ...after, tone: 'happy', text: 'Meine Großmutter hat mir jeden Abend den Sonnenaufgang beschrieben. Sie hat das Gelb vergessen. Das Gelb ist ja das Beste!' },
    ],
  },
  {
    id: 'onno', name: 'Onno', role: 'Fischer und Koch', bye: 'Guten Appetit, Onno.',
    talks: [
      talk('talk_onno_hello', { needs: ['isle_holm'], until: B.captain }, {
        a: { tone: 'happy', text: 'Besuch! Setzt euch, es gibt Hering. Gestern gab es Hering, und morgen gibt es Hering. Ich bin Onno, ich koche hier für alle.', options: [['Was weißt du über die anderen Inseln?', 'isles'], ['Wir nehmen gern Hering.', 'isles']] },
        isles: { tone: 'neutral', text: 'Auf dem Glockenriff läutet Gesche. Versteckt euch hinter den Felsen, wenn sie weit ausholt! Am Wrackstrand zerlegt Harm Boote. Stellt euch hinter einen Rumpf, dann bleibt seine Axt stecken.', options: [['Und Runas Wacht?', 'runa']] },
        runa: { tone: 'think', text: 'Da kommt ihr erst hin, wenn zwei Feuer brennen, vorher ist der Nebel zu dicht. Brennen alle drei, dann seht ihr auf ihrem Deck auch besser. Aber erst essen!', options: [['Danke für den Rat.']] },
      }),
      talk('talk_onno_harbor', after, {
        a: { tone: 'surprised', text: 'Ihr habt hier Zwiebeln! Und Butter! Hundert Jahre lang gab es bei uns nur Hering. Ich habe vorhin geweint, und das lag nicht nur an den Zwiebeln.', options: [['Kochst du jetzt für uns?', 'cook']] },
        cook: { tone: 'happy', text: 'Vor jeder Abfahrt, wenn ihr wollt! Sucht euch am Bootssteg etwas aus. Die Mahlzeit hält eine ganze Expedition lang, egal, wohin ihr geht.', options: [['Das klingt gut, Onno.']] },
      }),
    ],
    idle: [
      { until: B.captain, tone: 'neutral', text: 'Wenn eine Laterne schaukelt, obwohl kein Wind weht, dann ist sie ein Köder. Geht nicht hin!' },
      { until: B.captain, tone: 'laugh', text: 'Hering gebraten, Hering gekocht, Hering im Hering. Ich habe ein Kochbuch geschrieben. Es ist kurz.' },
      { until: B.captain, tone: 'happy', text: 'Hört ihr die Kinder? Die haben noch nie einen Schatten gesehen. Jetzt versuchen sie, ihren eigenen zu fangen.' },
      { until: B.captain, tone: 'neutral', text: 'An jedem Anleger flicke ich euer Boot ein bisschen, auch wenn ihr mich nicht seht. Ich habe überall Neffen.' },
      { ...after, tone: 'laugh', text: 'Bruna sagt, in meine Suppe gehört Kohl. Mirja sagt, in meine Suppe gehört Dill. Ich sage: In meine Suppe gehört ein Hering.' },
      { ...after, tone: 'neutral', text: 'Wer lange unterwegs ist, isst am besten Brot. Wer kurz unterwegs ist, isst Suppe. Wer nicht weiß, wie lange, nimmt Hering.' },
      { ...after, tone: 'surprised', text: 'Bei euch wächst das Essen auf Bäumen! Ich habe eine Birne gepflückt und mich vorher umgesehen, ob das erlaubt ist.' },
      { ...after, tone: 'happy', text: 'Fiete hat heute zum ersten Mal einen Apfel gegessen. Er hat gefragt, aus welchem Meer der kommt.' },
    ],
  },
];
