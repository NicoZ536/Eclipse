/** Gespräche rund um das Land im Morgen: Reesas Bitte, Rat und Laterne vor der Reise, danach von jedem ein Wort. Dazu Wendel, der Hirte, der nach dem Sieg über Albrecht einzieht. */
import { EARLY_REGIONS, earlyFlag, MORNING_READY } from '../stages';
import { BOSS_FLAG as B, talk, type NpcDef, type TalkDef, type TalkLine } from '../story/types';

/** Boss der Etappe davor; derselbe wie in REGION_GATE */ const LAST = B.osric;
/** Vor der Reise */ const before = { needs: [LAST, B.heart], until: B.steward };
const asked = { needs: ['talk_veyra_morningway'], until: B.steward };
/** Danach: Wer Albrecht als Gast besiegt, bevor sein eigener Weg zu Ende ist, hört davon erst nach dem Herzen der Eclipse */ const after = { needs: [B.heart, B.steward] };
const MORNING: Record<string, { talks: TalkDef[]; idle: TalkLine[] }> = {
  veyra: {
    talks: [
      talk('talk_veyra_morningway', { needs: [LAST, B.heart], until: B.steward }, {
        a: { tone: 'think', text: 'Der längste Gang aus der Unterstadt führt nach Osten, und das bringt mich auf etwas. Ich warte hier jeden Morgen auf die Sonne. Aber wenn sie über die Hofmauer kommt, habe ich den Anfang schon verpasst.', options: [['Wo sieht man ihn denn?', 'east']] },
        east: { tone: 'happy', text: 'Ganz im Osten, im Land im Morgen. Dort geht die Sonne zuerst auf, und von den Hügeln sieht man alles, vom ersten hellen Streifen an. So wie damals, als ich sieben war. Das möchte ich noch einmal erleben.', options: [['Warum gehst du nicht hin?', 'cloth']] },
        cloth: { tone: 'sad', text: 'Weil es dort dunkel gemacht wird. Viele Verlorene wandern in dieses Tal, denn im Sonnenlicht erinnern sie sich, wer sie waren, und schlafen ein. Aber jemand verhängt alles mit Tüchern, und nun finden sie keine Ruhe.', options: [['Dann machen wir es wieder hell.', 'go']] },
        go: { tone: 'neutral', text: 'Danke! Reißt die Tücher herunter, öffnet die Läden und findet heraus, wer das tut. Die Gegner dort sind stark, also rüstet euch gut. Wählt am Portal „Das Land im Morgen“, und wenn es hell ist, komme ich nach.', options: [['Du bekommst deinen Sonnenaufgang.']] },
      }),
      talk('talk_veyra_morning', after, {
        a: { tone: 'happy', text: 'Ich denke noch immer an den Hügel über dem Sommerhaus. Ich habe den ganzen Sonnenaufgang gesehen, von Anfang an!', options: [['Wie war es für dich?', 'how'], ['Hast du Albrecht getroffen?', 'steward']] },
        steward: { tone: 'sad', text: 'Ja, er saß im Garten auf einer Bank. Er hat mir von der kleinen Linn erzählt und von dem Schneesturm, in den er ihren Schlitten geschickt hat. Danach haben wir zusammen zugesehen, wie es hell wird.', options: [['Und wie war der Sonnenaufgang?', 'how']] },
        how: { tone: 'think', text: 'Ganz still. Erst war da ein grauer Streifen, der wurde rosa und dann golden. Und dann kam sie über die Hügel, so langsam, dass ich vergessen habe zu atmen.', options: [['So wie früher?', 'wish']] },
        wish: { tone: 'happy', text: 'Ja, genau so. Hundert Jahre lang habe ich mir das gewünscht, und ihr habt es mir geschenkt. Morgen früh gehe ich wieder hin, und diesmal kommt ihr mit! Setzt euch bis dahin ans Feuer.', options: [['Wir kommen gern mit.']] },
      }),
      talk('talk_veyra_early', { ...after, later: 'talk_veyra_morning' }, {
        a: { tone: 'neutral', text: 'Seit ich im Osten war, stehe ich noch früher auf. Und ich habe etwas entdeckt: Ich kann euch jetzt auch in die alten Gebiete schicken, bevor dort die Sonne aufgeht.', options: [['Was ist dort dann anders?', 'rule']] },
        rule: { tone: 'think', text: 'Ein Teil von Albrechts Dienern ist dorthin geflohen und hängt wieder Tücher auf. Es gilt also dasselbe wie in seinem Tal: Reißt die Tücher herunter und kämpft im Licht.', options: [['Und was haben wir davon?', 'task']] },
        task: { tone: 'happy', text: 'Eine Morgenaufgabe mit eigener Belohnung! Mal sollt ihr Verlorene zur Ruhe bringen, mal Tücher herunterreißen, mal schnell beim Boss sein. Wählt am Portal ein altes Gebiet und dazu „Am frühen Morgen“.', options: [['Wir stehen früh auf.']] },
      }),
    ],
    idle: [
      { ...before, tone: 'neutral', text: 'Im Land im Morgen geht die Sonne zuerst auf, aber jemand hängt dort überall Tücher davor. Ihr könnt es am Portal auswählen. Macht es bitte wieder hell!' },
      { needs: ['talk_veyra_morning'], tone: 'happy', text: 'Manchmal gehe ich noch vor dem Frühstück durch das Portal und setze mich auf den Hügel. Ihr dürft gern mitkommen, wenn ihr leise seid.' },
      { needs: ['talk_veyra_early'], tone: 'neutral', text: 'Wählt am Portal bei einem alten Gebiet „Am frühen Morgen“, dann bekommt ihr dort eine Morgenaufgabe. Wendel sucht sie aus.' },
    ],
  },
  ysolde: {
    talks: [
      talk('talk_ysolde_morningway', asked, {
        a: { tone: 'happy', text: 'Ihr reist ins Land im Morgen? Dort steht das Sommerhaus von Fürst Karhaz! Seine Tochter Linn war jeden Sommer da. Albrecht hat das Haus geführt. Er war der Haushofmeister, also der oberste Diener.', options: [['Hängt Albrecht die Tücher auf?', 'why'], ['Wie kämpft man dort am besten?', 'rule']] },
        why: { tone: 'sad', text: 'Ich glaube schon. Seit Linn im Schnee erfroren ist, hat er im Sommerhaus alle Läden geschlossen. Im Sonnenlicht erinnern sich die Toten an früher, und vielleicht will er sich an etwas nicht erinnern. Fragt ihn danach!', options: [['Und wie kämpft man dort?', 'rule']] },
        rule: { tone: 'neutral', text: 'Im Hellen! Im Tageslicht heilt ihr, und die Verlorenen werden schwach. Im Schatten sind sie dafür stärker als sonst. Reißt also zuerst die Tücher herunter und öffnet die Läden, dann kämpft.', options: [['Gilt das auch für Albrecht?', 'boss']] },
        boss: { tone: 'happy', text: 'Für ihn ganz besonders! Je mehr Fenster in seinem Wintergarten offen sind, desto schwächer wird er. Ist alles hell, sinkt er auf die Knie. Dann schlagt zu!', options: [['Fenster auf, verstanden.']] },
      }),
      talk('talk_ysolde_morning', after, {
        a: { tone: 'surprised', text: 'Albrecht hat es zugegeben? Dann kenne ich jetzt Linns ganze letzte Fahrt! Karhaz hat sie losgeschickt, Albrecht hat den Tag bestimmt, Halvar hat den Schlitten gelenkt, und Edda ging Holz holen.', options: [['Wer von ihnen war denn schuld?', 'who']] },
        who: { tone: 'think', text: 'Keiner allein. Es war ein Schneesturm, und alle vier wollten, dass Linn es warm hat. Aber jeder von ihnen hat hundert Jahre lang geglaubt, dass nur er schuld ist.', options: [['Schreib das genau so auf.', 'book']] },
        book: { tone: 'triumph', text: 'Das ist der letzte Satz in meinem Buch! Drei Bände, und jetzt sind sie wirklich fertig. Ab morgen schreibe ich nur noch auf, was neu ist. Heute zum Beispiel: Corvins erste Tomate.', options: [['Herzlichen Glückwunsch, Ysolde!']] },
      }),
    ],
    idle: [
      { ...before, tone: 'happy', text: 'Mein Rat für das Land im Morgen: erst Licht, dann kämpfen! Wo ein Tuch hängt oder ein Laden zu ist, macht ihr auf. Im Hellen sind die Verlorenen viel schwächer!' },
      { ...after, tone: 'happy', text: 'Ich habe nachgemessen: Im Land im Morgen geht die Sonne neun Minuten früher auf als bei uns. Dafür bin ich zweimal gerannt!' },
    ],
  },
  brannoc: {
    talks: [
      talk('talk_brannoc_lantern', { needs: [B.nurse, 'talk_veyra_morningway'], until: B.steward }, {
        a: { tone: 'neutral', text: 'Hier, für euch. Ich habe Linns Laterne nachgebaut. Das Feuer habe ich aus der alten hinübergetragen, es ist also dasselbe.', options: [['Warum brauchen wir zwei Laternen?', 'why']] },
        why: { tone: 'sad', text: 'Weil die alte Laterne Linn gehört hat. Im Land im Morgen steht das Sommerhaus, in dem sie jeden Sommer war. Sobald der Weg frei ist, bringen wir sie dort in den Garten. Da gehört sie hin.', options: [['Und die neue?', 'ours']] },
        ours: { tone: 'happy', text: 'Die behaltet ihr. Sie kann alles, was die alte kann. Nur der Griff ist besser. Mein Urgroßvater hätte das nicht gern gehört.', options: [['Danke, Brannoc.']] },
      }),
      talk('talk_brannoc_morning', after, {
        a: { tone: 'neutral', text: 'Albrecht hat also geredet. Hundert Jahre lang hat er keinem gesagt, dass er Linns Schlitten losgeschickt hat. Ich weiß, wie das ist.', options: [['Wegen der Kette?', 'chain']] },
        chain: { tone: 'think', text: 'Ja. Ich habe auch lange verschwiegen, dass meine Familie sie geschmiedet hat. Als es heraus war, konnte ich wieder schlafen. Das geht ihm jetzt hoffentlich auch so.', options: [['Woran arbeitest du da gerade?', 'hinge']] },
        hinge: { tone: 'happy', text: 'An Scharnieren für das Sommerhaus. Die Läden sollen leicht aufgehen und schwer zu.', alt: [[B.nurse, 'An Scharnieren für das Sommerhaus. Die Läden sollen leicht aufgehen und schwer zu. Dann sehe ich auch gleich nach Linns alter Laterne. Die steht dort jetzt im Garten, und ihr habt den Nachbau.', 'happy']], options: [['Gute Idee, Brannoc.']] },
      }),
    ],
    idle: [{ ...before, tone: 'neutral', text: 'Im Land im Morgen klemmen die Fensterläden. Werkzeug braucht ihr nicht. Kräftig ziehen reicht.' }],
  },
  maera: {
    talks: [
      talk('talk_maera_morning', after, {
        a: { tone: 'happy', text: 'Im Land im Morgen legen sich die Toten in die Sonne und schlafen ein. Ganz von allein, ohne dass ich für sie beten muss. So schön hat noch nie jemand meine Arbeit gemacht.', options: [['War jemand von ihnen bei dir?', 'weaver']] },
        weaver: { tone: 'sad', text: 'Ja, Mechthild, die Weberin. Sie hat gefragt, ob ihre Tücher den Toten geschadet haben. Ich habe gesagt: Nein, sie mussten nur etwas länger warten.', options: [['Hat ihr das geholfen?', 'calm']] },
        calm: { tone: 'happy', text: 'Ja. Sie hat sich bedankt, ist hinaus in die Sonne gegangen und eingeschlafen. Ich habe mich danebengelegt und bin auch eingeschlafen. Bei mir war es aber nur bis zum Mittagessen.', options: [['Das hast du dir verdient.']] },
      }),
    ],
    idle: [
      { ...before, tone: 'neutral', text: 'Seelen haben mir vom Land im Morgen erzählt. Dort würden sie gern in der Sonne einschlafen, aber jemand hängt Tücher davor. Helft ihnen bitte, ich komme mit dem Beten nicht hinterher.' },
      { ...after, tone: 'laugh', text: 'Wer jetzt nachts noch zu mir kommt, den schicke ich nach Osten in die Sonne. Das geht schneller, und ich kann liegen bleiben.' },
    ],
  },
  corvin: {
    talks: [
      talk('talk_corvin_morning', after, {
        a: { tone: 'triumph', text: 'Zweihundertzwölf Leintücher lagen da im Gras! Handgewebt, beste Ware! Ich bin dreimal mit dem Wagen ins Land im Morgen gefahren, bis ich alle hatte.', options: [['Was verlangst du dafür?', 'price'], ['Hat Mechthild nichts dagegen?', 'weaver']] },
        weaver: { tone: 'think', text: 'Nein, die Weberin hat sie mir selbst gegeben. Sie hat gesagt, ein Tuch gehört auf ein Bett und nicht vor die Sonne.', options: [['Und was sollen sie kosten?', 'price']] },
        price: { tone: 'surprised', text: 'Nichts. Ich habe sie verschenkt. Die Leute hier haben alle auf Stroh geschlafen, und jetzt hat jeder ein Laken. Erzählt das bloß keinem Kunden!', options: [['Dein Geheimnis ist sicher.']] },
      }),
    ],
    idle: [
      { ...before, tone: 'laugh', text: 'Im Land im Morgen hängt überall bestes Leinen herum. Wenn ihr die Tücher herunterreißt, dann bitte vorsichtig! Mit Loch sind sie nur die Hälfte wert.' },
      { ...after, tone: 'happy', text: 'Ich verkaufe jetzt Äpfel aus dem Land im Morgen. Der erste ist geschenkt, dann kommen alle wieder. Das ist ein uralter Trick, und er schmeckt süß.' },
    ],
  },
  talla: {
    talks: [
      talk('talk_talla_morning', after, {
        a: { tone: 'surprised', text: 'Mir gehen die Vogelscheuchen aus dem Land im Morgen nicht aus dem Kopf. Drei Meter groß! So eine brauche ich sofort für meinen Sandplatz!', options: [['Sie werfen auch mit Krähen.', 'crow'], ['Viele Tote wollten gar nicht kämpfen.', 'rest']] },
        crow: { tone: 'laugh', text: 'Dann nehme ich eine ohne Krähen! Ihr habt bestimmt gewartet, bis sie ausholt, und seid dann zur Seite gesprungen. Genau so habe ich euch das beigebracht!', options: [['Viele Tote wollten gar nicht kämpfen.', 'rest']] },
        rest: { tone: 'happy', text: 'Sie haben sich einfach hingelegt und geschlafen? Das ist das Beste, was ich je von einem Kampf gehört habe! Wenn das so weitergeht, bringe ich den Leuten bald das Tanzen bei!', options: [['Da kommen wir auch, Talla.', 'all']] },
        all: { tone: 'happy', text: 'Und wisst ihr, was das Schönste ist? Ich habe euch ausgebildet, und ihr seid alle wieder da. Jeder Einzelne! Das hatte ich mir hundert Mal gewünscht.', options: [['Danke für alles, Talla.']] },
      }),
    ],
    idle: [{ ...before, tone: 'neutral', text: 'Im Land im Morgen kämpft ihr nie im Schatten! Lockt die Gegner ins Helle, dort haben sie weiche Knie. Und dann drauf!' }],
  },
};
/** Wer aus den anderen Etappen im Hof wohnt, bekommt ebenfalls einen Schluss: ein kurzes Gespräch oder eine neue Alltagszeile */
const last = (id: string, ask: string, a: [TalkLine['tone'], string], b: [TalkLine['tone'], string], bye: string): TalkDef => talk(`talk_${id}_morning`, after, { a: { tone: a[0], text: a[1], options: [[ask, 'b']] }, b: { tone: b[0], text: b[1], options: [[bye]] } });
const said = (tone: TalkLine['tone'], text: string): TalkLine => ({ ...after, tone, text });
Object.assign(MORNING, {
  guest_lodge: { talks: [last('guest_lodge', 'Und was steht jetzt darauf?', ['think', 'Ich habe das Jagdbrett heute zum ersten Mal abgewischt. Zwölf Hauptleute standen darauf, und für keinen von ihnen muss ich noch eine Karte zeichnen.'], ['happy', 'Ein Hase. Mit Pfeil daneben, wo er wohnt. Damit ihn niemand aus Versehen weckt.'], 'Ein gutes Brett, Jorid.')], idle: [said('neutral', 'Ich war die ganze Nacht draußen. Keine einzige Spur, die mir Sorgen macht. Daran muss ich mich erst gewöhnen.')] },
  tarik: { talks: [last('tarik', 'Bist du jetzt arbeitslos?', ['laugh', 'Wisst ihr, was ein Lampenmacher macht, wenn überall die Sonne scheint? Er schläft aus! Und Nesrin hat geschrieben, ihr Turm leuchtet jetzt nur noch für die Schiffe.'], ['happy', 'Ach was! Nachts wird es ja trotzdem dunkel, und das ist auch gut so. Seht euch das an: eine Lampe, die man ausmachen kann.'], 'Sehr praktisch, Tarik.')], idle: [said('happy', 'Gestern sind drei Kinder ohne Licht nach Hause gegangen, einfach so. Sie haben dabei gesungen. Genau so soll es sein.')] },
  swantje: { talks: [last('swantje', 'Wohin geht die erste Fahrt?', ['happy', 'Ein neues Boot ist fertig! Größer als alle davor. Ich habe es „Wieder da“ genannt, weil meine Großmutter das immer sagen wollte.'], ['laugh', 'Nirgendwohin. Einmal im Kreis, mit allen Kindern, und dann gibt es Fischsuppe. Weit weg waren wir lange genug.'], 'Wir fahren gern mit.')], idle: [said('neutral', 'Die Signalfeuer brennen noch jeden Abend. Es muss niemand mehr gerufen werden. Aber es sieht so freundlich aus.')] },
  onno: { talks: [last('onno', 'Und, wie hat es geschmeckt?', ['triumph', 'Achtundsiebzig Leute an einem Tisch! Ich habe heute für alle gekocht, für die von den Inseln, für die aus dem Hof und für einen Hirten mit einem sehr hungrigen Schaf.'], ['laugh', 'Das Schaf hat zweimal Nachschlag genommen. Ein größeres Lob gibt es für einen Koch nicht.'], 'Dann sind wir morgen auch da.')], idle: [said('happy', 'Fisch, Äpfel aus dem Osten und Corvins Tomaten. Früher hätte ich gesagt, das passt nicht zusammen. Es passt.')] },
  guest_mill: { talks: [], idle: [said('happy', 'Weizen aus dem Land im Morgen! Svea hat das erste Brot daraus gebacken. Es ist ein bisschen schief und das beste, das ich je gegessen habe.')] },
  guest_archive: { talks: [], idle: [said('happy', 'Ysolde hat mir ihre drei Bände gegeben, damit ich sie abschreibe. Sie sagt, ein Buch, das es nur einmal gibt, ist zu leicht zu verlieren.')] },
  guest_belfry: { talks: [], idle: [said('surprised', 'Bei Ostwind hört man morgens eine zweite Glocke! Ganz weit weg. Ich warte immer ab, bis sie fertig ist. Dann antworte ich ihr.')] },
  guest_bath: { talks: [], idle: [said('happy', 'Heute war das Wasser schon warm, bevor ich Feuer gemacht habe. Die Sonne war schneller! Ole und ich haben einfach die Füße hineingehängt.')] },
  guest_boathouse: { talks: [], idle: [said('neutral', 'Lone und ich waren heute einfach nur spazieren. Kein Netz, kein Boot. Hat uns beiden gutgetan.')] },
  guest_chainforge: { talks: [], idle: [said('neutral', 'Arnulf und Frauke waren tagsüber hier. Brannoc hat ihnen Tee gemacht. Drei Schmiede, und keiner hat über Ketten geredet.')] },
  guest_kiln: { talks: [], idle: [said('laugh', 'Mein Enkel fragt, ob es wieder Winter wird. Bestimmt, sage ich. Aber diesmal haben wir Holz. Und zwar genug für alle.')] },
} satisfies typeof MORNING);
/** Bewohner nach dem Sieg über Albrecht. Alle Gespräche nacheinander, je Besuch eines, damit er immer wieder etwas zu erzählen hat. */
const WENDEL: NpcDef = {
  id: 'guest_shepherd', name: 'Wendel', role: 'Hirte', bye: 'Bis bald, Wendel.',
  talks: [
    talk('talk_guest_shepherd', after, {
      a: { tone: 'happy', text: 'Ihr seid das, die das Tal hell gemacht haben! Ich bin Wendel, ein Hirte aus den Hügeln im Osten. Reesa hat gesagt, bei euch ist noch Platz für mich und mein Schaf.', options: [['Woher kommst du genau?', 'home'], ['Wie heißt dein Schaf?', 'sheep']] },
      sheep: { tone: 'laugh', text: 'Montag. Sie ist an einem Montag geboren, und so schaut sie auch. Passt auf eure Taschen auf, sie frisst alles. Gestern war es ein Knopf.', options: [['Und woher kommt ihr zwei?', 'home']] },
      home: { tone: 'neutral', text: 'Von hinter dem Nebel. Hundert Jahre lang ging da keiner durch, weil man die eigene Hand nicht gesehen hat. Seit die Sonne scheint, wird er dünner. Da habe ich Montag genommen und bin losgelaufen.', options: [['Willkommen in der Zuflucht!']] },
    }),
    talk('talk_shepherd_fog', { ...after, later: 'talk_guest_shepherd' }, {
      a: { tone: 'think', text: 'Ihr wollt sicher wissen, wie man im Dunkeln Schafe hütet. Bei uns im Osten war es nie ganz dunkel. Morgens gab es immer einen grauen Streifen am Himmel.', options: [['Konntet ihr davon leben?', 'live'], ['Wie viele Leute wohnen dort?', 'folk']] },
      folk: { tone: 'happy', text: 'Dreiundvierzig, in einem Dorf auf dem höchsten Hügel. Dazu zweihundert Schafe. Wenn bei uns einer niest, sagt das ganze Dorf Gesundheit.', options: [['Und davon konntet ihr leben?', 'live']] },
      live: { tone: 'neutral', text: 'Ja. Für Gras und Rüben hat das bisschen Licht gereicht. Mein Großvater hat immer von Kirschen erzählt. Wir dachten alle, die hat er sich ausgedacht.', options: [['Und wie ist es dort jetzt?', 'now']] },
      now: { tone: 'laugh', text: 'Hell! Am ersten Tag haben sich die Kinder unter dem Tisch versteckt. Am zweiten Tag wollten sie nicht mehr ins Haus. Und meine Schwester hat einen Sonnenbrand auf der Nase.', options: [['Dann ist ja alles gut.']] },
    }),
    talk('talk_shepherd_saw', { ...after, later: 'talk_shepherd_fog' }, {
      a: { tone: 'think', text: 'Von meiner Weide aus habe ich die Verlorenen ins Tal wandern sehen. Erst drei, dann jede Nacht mehr. Sie haben mir nichts getan. Sie sind einfach an mir vorbeigegangen.', options: [['Hattest du keine Angst?', 'fear'], ['Was wollten sie im Tal?', 'want']] },
      fear: { tone: 'hurt', text: 'Doch, und wie! Ich lag hinter Montag im Gras. Da blieb ein alter Soldat stehen und fragte mich, wo die Sonne aufgeht. Ich habe nach Osten gezeigt, und er hat sich bedankt.', options: [['Und was wollten sie im Tal?', 'want']] },
      want: { tone: 'sad', text: 'Schlafen. Wo die Sonne hinkam, haben sie ihren Namen gesagt und sich ins Gras gelegt. Dann hingen eines Morgens überall Tücher, und sie sind im Schatten herumgeirrt.', options: [['Jetzt können sie schlafen.', 'soldier']] },
      soldier: { tone: 'happy', text: 'Ja, das können sie. Den alten Soldaten habe ich auch wiedergefunden. Er heißt Ewald und liegt unter einem Apfelbaum. Wenn ich dort bin, lasse ich ihm einen Apfel da.', options: [['Das ist schön, Wendel.']] },
    }),
    talk('talk_shepherd_early', { needs: ['talk_guest_shepherd', 'talk_veyra_early'] }, {
      a: { tone: 'happy', text: 'Reesa schickt euch jetzt vor Sonnenaufgang los? Das ist meine Zeit! Hirten stehen immer als Erste auf. Deshalb darf ich eure Morgenaufgaben aussuchen.', options: [['Was sind das für Aufgaben?', 'task'], ['Hast du einen Rat für uns?', 'tip']] },
      task: { tone: 'neutral', text: 'Es gibt drei. Entweder legt ihr eine bestimmte Zahl Verlorener zur Ruhe, oder ihr reißt genug Tücher herunter, oder ihr seid beim Boss, bevor die Sonne ganz oben steht.', options: [['Hast du einen Rat dafür?', 'tip']] },
      tip: { tone: 'think', text: 'Ja. Lauft den Verlorenen nicht hinterher. Macht irgendwo Licht und wartet dort, dann kommen sie zu euch. Mit Schafen geht das genauso, nur brauche ich da Rüben.', options: [['Danke, Wendel.']] },
    }),
    talk('talk_shepherd_all', { needs: ['talk_shepherd_early', ...EARLY_REGIONS.map(earlyFlag)] }, {
      a: { tone: 'triumph', text: 'Fünf alte Gebiete, und in jedem habt ihr die Morgenaufgabe geschafft! Ich habe gestern bis Mitternacht nach Osten geschaut und keine einzige wandernde Seele gesehen.', options: [['Wo sind sie alle?', 'home']] },
      home: { tone: 'happy', text: 'Sie schlafen schon, jeder in seiner eigenen Heimat. Den weiten Weg in unser Tal brauchen sie nicht mehr. Dafür habt ihr gesorgt. Montag hat vor Freude meinen Hut gefressen.', options: [['Gut gemacht, Montag.']] },
    }),
  ],
  idle: [
    { tone: 'laugh', text: 'Habt ihr Montag gesehen? Sie war gerade noch hier. Und mein Frühstück auch.' },
    { tone: 'happy', text: 'Corvin hat mir eine Kirsche geschenkt. Eine einzige. Ich habe eine halbe Stunde daran gegessen. Mein Großvater hatte recht!' },
    { tone: 'neutral', text: 'Wenn ein Verlorener ein Tuch über dem Kopf trägt, schützt es ihn vor dem Licht. Schlagt schwer zu, dann fällt es herunter.' },
    { tone: 'think', text: 'Abends zähle ich die Schafe. Hier habe ich nur eins, darum bin ich schnell fertig. Einschlafen kann ich trotzdem.' },
    { tone: 'happy', text: 'Talla wollte Montag das Kämpfen beibringen. Montag hat sich hingesetzt und gekaut. Talla sagt, so ruhig war noch keiner ihrer Schüler.' },
    { needs: ['talk_shepherd_early'], tone: 'neutral', text: 'Wer vor Sonnenaufgang loszieht, hat die Morgenaufgabe schon halb geschafft. Die andere Hälfte sind die Tücher.' },
    { needs: [earlyFlag('woods')], tone: 'happy', text: 'Im Wald ist es morgens jetzt richtig schön. Die Verlorenen schlafen im Moos, und der Nebel geht ihnen nur noch bis zu den Ohren.' },
    { needs: [earlyFlag('valtheris')], tone: 'happy', text: 'Ihr habt in Valtheris vor Sonnenaufgang aufgeräumt! Meine Großmutter kam aus der Stadt. Sie hat immer gesagt, morgens ist sie am schönsten.' },
  ],
};
/** nur vorhanden, solange die Etappe eingeschaltet ist */ export const SHEPHERD: NpcDef[] = MORNING_READY ? [WENDEL] : [];
export const withMorning = (n: NpcDef): NpcDef => { const m = MORNING_READY ? MORNING[n.id] : undefined; return m ? { ...n, talks: [...n.talks, ...m.talks], idle: [...n.idle, ...m.idle] } : n; };
