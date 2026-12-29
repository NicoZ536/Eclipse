/** Kapitel 5: vom Tor bis zu den Ankern, dazu Reesas Laternen. Vor dem letzten Kampf hat jeder im Hof noch etwas zu sagen. */
import { adoptedFlag, doneFlag, dueFlag } from '../../chapters/flags';
import { BOSS_FLAG as B, talk, type TalkLine } from '../types';
import type { ChapterTalks } from './index';

const done = (step: string) => doneFlag(`cit_${step}`), open = (step: string) => `open_cit_${step}`, due = (step: string) => dueFlag(`cit_${step}`);
export const citadel: ChapterTalks = {
  veyra: [
    talk('talk_veyra_cit_gate', { needs: [open('gate'), 'talk_veyra_after_tyrant'], until: B.heart }, {
      a: { tone: 'think', text: 'Das Portal bringt euch in die Zitadelle, aber nur in die äußeren Höfe. Weiter innen kommt noch ein Tor, und das ist fest verschlossen.', options: [['Wie bekommen wir es auf?', 'locks']] },
      locks: { tone: 'neutral', text: 'Mit den Splittern! Das Tor hat drei Schlösser, und in jedes gehört einer. Den vierten behalte ich hier für das Portal. Das Tor geht nur langsam auf, also haltet so lange durch.', options: [['Dann gehen wir gleich zum Tor.', 'yards']] },
      yards: { tone: 'neutral', text: 'Räumt vorher die Höfe davor, sonst greifen euch am Tor alle auf einmal an. Ich habe hundert Jahre gewartet, da schaffe ich die paar Tage auch noch.', options: [['Gut, erst die Höfe.']] },
    }),
    talk('talk_veyra_cit_lanterns', { needs: [open('lanterns')], until: B.heart }, {
      a: { tone: 'sad', text: 'Darf ich mir etwas von euch wünschen? Es geht um die beiden Sonnenhüter. Sie sitzen seit hundert Jahren im Dunkeln und wissen nicht, ob noch jemand an sie denkt.', options: [['Was können wir für sie tun?', 'lamps']] },
      lamps: { tone: 'happy', text: 'In der Zitadelle stehen noch drei alte Laternen. Zündet sie mit unserem Feuer an. Als ich klein war, stand abends auch eine bei uns im Fenster, damit alle nach Hause finden.', options: [['Das machen wir.']] },
    }),
    talk('talk_veyra_cit_answer', { needs: [done('lanterns')], until: B.heart }, {
      a: { tone: 'surprised', text: 'Die Sonnenhüter haben die Laternen gesehen? Und geantwortet? Was haben sie gesagt?', options: [['Sie haben „Danke“ gerufen.', 'thanks']] },
      thanks: { tone: 'happy', text: 'Hundert Jahre in Ketten, und dann sagen sie Danke für drei Laternen. Ach, ihr beiden. Haltet noch ein bisschen durch.', options: [['Wir holen sie da heraus.']] },
    }),
    talk('talk_veyra_cit_master', { needs: [done('diary')], until: [done('master'), B.heart, adoptedFlag('citadel')] }, {
      a: { tone: 'think', text: 'Der Kettenmeister hat also den Schlüssel zum Nordturm. Karhaz hat ihn damals zum Aufseher über alle Ketten gemacht. Freiwillig gibt er ihn euch bestimmt nicht.', options: [['Warum hält er die Sonne noch fest?', 'why']] },
      why: { tone: 'sad', text: 'Weil er Angst hat, dass sie alles verbrennt wie in den Aschelanden. Dabei hing sie dort nur viel zu tief. Ich habe als Kind jeden Tag in der Sonne gespielt und höchstens mal einen roten Nacken bekommen.', options: [['Dann holen wir uns den Schlüssel.']] },
    }),
    talk('talk_veyra_cit_lights', { needs: [done('lanterns'), B.heart], later: 'talk_veyra_after_heart' }, {
      a: { tone: 'happy', text: 'Habt ihr abends einmal zur Zitadelle hinaufgeschaut? Dort leuchten drei kleine Lichter nebeneinander. Das sind meine Laternen!', options: [['Die Sonnenhüter lassen sie an?', 'on']] },
      on: { tone: 'laugh', text: 'Jeden Abend. Sie haben mir ausrichten lassen, dass sie das jetzt immer so machen, damit alle nach Hause finden. Das haben sie von mir, müsst ihr wissen.', options: [['Das hast du schön gemacht, Reesa.']] },
    }),
    talk('talk_veyra_cit_last', { needs: [done('anchors')], until: [B.heart, adoptedFlag('citadel')] }, {
      a: { tone: 'think', text: 'Jetzt ist es so weit. Die Anker sind gefallen, und nur das Herz der Eclipse hält die Sonne noch fest. Mir zittern die Hände. Dabei gehe ich nicht einmal mit.', options: [['Hast du Angst um uns?', 'fear']] },
      fear: { tone: 'neutral', text: 'Ja. Aber wenn ihr fallt, holt euch das Feuer zurück, und dann versucht ihr es noch einmal. Zerschlagt die Kette, befreit die beiden, und bringt uns die Sonne nach Hause.', options: [['Das versprechen wir dir.']] },
    }),
  ],
  ysolde: [
    talk('talk_ysolde_cit_diary', { needs: [done('gate')], until: [done('diary'), B.heart, adoptedFlag('citadel')] }, {
      a: { tone: 'happy', text: 'Ihr habt das innere Tor geöffnet! Dahinter muss das Haus der Sonnenhüter stehen. Karhaz hat seine Festung einfach drumherum gebaut. Und die beiden haben ein Dienstbuch geführt!', options: [['Warum ist das Buch wichtig?', 'why']] },
      why: { tone: 'think', text: 'Brannoc weiß aus seinen Plänen, dass zwei Anker die Kette halten. Aber nicht, wo! Die Sonnenhüter haben jeden Morgen auf die Minute genau alles notiert. Also bestimmt auch das.', options: [['Wo sollen wir suchen?', 'where']] },
      where: { tone: 'neutral', text: 'In den alten Bücherregalen. Und ich komme mit! Nur ich erkenne die Handschriften der beiden. Ihr passt auf mich auf, und ich passe auf die Seiten auf. Abgemacht?', options: [['Abgemacht. Bleib dicht bei uns!']] },
    }),
    talk('talk_ysolde_cit_pages', { needs: [done('diary')], until: [B.heart, adoptedFlag('citadel')] }, {
      a: { tone: 'laugh', text: 'Die Schwester schreibt, dass ihr Bruder schnarcht! Gleich neben der Uhrzeit vom Sonnenaufgang! Das ist das beste Dienstbuch, das ich je gelesen habe.', options: [['Steht auch etwas Nützliches darin?', 'use']] },
      use: { tone: 'sad', text: 'Ja. Die Anker sind hinter dem Nordturm, und den Schlüssel dafür hat der Kettenmeister. Und dann steht da noch: „Bitte helft uns!“ Das ist hundert Jahre alt, und ihr seid die Ersten, die es lesen.', options: [['Dann helfen wir ihnen jetzt.']] },
    }),
    talk('talk_ysolde_cit_mail', { needs: [done('diary'), B.heart], until: adoptedFlag('citadel'), later: 'talk_ysolde_after_heart' }, {
      a: { tone: 'triumph', text: 'Ich habe Post von den Sonnenhütern! Sie führen ihr Dienstbuch weiter, und die erste neue Seite haben sie mir abgeschrieben!', options: [['Was steht darauf?', 'page']] },
      page: { tone: 'laugh', text: '„Sonne pünktlich aufgegangen, 5 Uhr 12. Mein Bruder hat verschlafen.“ Und darunter: „Stimmt nicht!“ Ich habe die Seite hinten in mein Buch geklebt.', options: [['Da gehört sie auch hin.']] },
    }),
    talk('talk_ysolde_cit_last', { needs: [done('anchors')], until: [B.heart, adoptedFlag('citadel')] }, {
      a: { tone: 'surprised', text: 'Ich habe die letzte Seite in meinem Buch schon aufgeschlagen. Sie ist leer, und das macht mich ganz verrückt!', options: [['Was soll darauf stehen?', 'page']] },
      page: { tone: 'happy', text: 'Das, was ihr jetzt erlebt! Merkt euch alles: was die beiden sagen, welche Farbe der Himmel hat, einfach alles! Und kommt bitte zurück, sonst hat mein Buch kein Ende.', options: [['Wir merken uns alles.']] },
    }),
  ],
  brannoc: [
    talk('talk_brannoc_cit_tower', { needs: [done('master')], until: [done('tower'), B.heart, adoptedFlag('citadel')] }, {
      a: { tone: 'think', text: 'Ihr habt den Schlüssel zum Nordturm. Gut. Darin stehen drei Winden, die ziehen die Kette straff. Und solange sie so straff ist, prallt jede Waffe davon ab.', options: [['Wie halten wir die Winden an?', 'people']] },
      people: { tone: 'angry', text: 'Reesas Boten haben gesehen, wer sie dreht: drei Leute aus dem Tal. Die Akolythen haben sie verschleppt und eingesperrt. Holt sie da raus. Dann steht alles still.', options: [['Wir holen sie.']] },
    }),
    talk('talk_brannoc_cit_anchors', { needs: [done('tower')], until: [done('anchors'), B.heart, adoptedFlag('citadel')] }, {
      a: { tone: 'happy', text: 'Die drei aus dem Nordturm sitzen bei uns am Feuer und essen. Und die Kette hängt durch wie eine alte Wäscheleine. Jetzt sind die Anker dran.', options: [['Wie zerschlagen wir sie?', 'bolts']] },
      bolts: { tone: 'neutral', text: 'Gar nicht, die sind zu dick. Aber sie hängen an drei Bolzen in der Mauer. Schlagt die Bolzen heraus, dann fallen beide Anker von allein.', options: [['Halten unsere Waffen das aus?', 'hold'], ['Dann los.']] },
      hold: { tone: 'neutral', text: 'Ja. Ich habe sie gestern noch einmal nachgeschmiedet. Wenn sie brechen, dürft ihr mich beschimpfen. Aber sie brechen nicht.', alt: [[doneFlag('ash_hammer'), 'Ja. Ich habe sie mit dem Hammer von meinem Urgroßvater nachgeschmiedet. Damit hat er die Kette gemacht. Und damit geht sie jetzt kaputt.', 'happy']], options: [['Danke, Brannoc.']] },
    }),
    talk('talk_brannoc_cit_sled', { needs: [doneFlag('ash_sled'), B.heart], until: [adoptedFlag('ashlands'), doneFlag('frost_sled')], later: 'talk_brannoc_after_heart' }, {
      a: { tone: 'think', text: 'Linns Schlitten steht nicht mehr neben meinem Feuer. Ist euch das aufgefallen?', options: [['Wo ist er denn?', 'where']] },
      where: { tone: 'happy', text: 'Draußen, unter dem Vordach. Ich habe die Kufen gerade gebogen und neue Riemen gemacht. Wenn es wieder schneit, dürfen die Kinder damit den Hügel hinunterfahren.', options: [['Dann freust du dich auf den Winter?', 'winter']] },
      winter: { tone: 'neutral', text: 'Ja. Karhaz wollte nie wieder einen. Aber ein Winter ist nicht schlimm, wenn man weiß, dass danach die Sonne wiederkommt. Und Holz habe ich genug.', options: [['Das ist ein guter Platz für ihn.']] },
    }),
    talk('talk_brannoc_cit_last', { needs: [done('anchors')], until: [B.heart, adoptedFlag('citadel')] }, {
      a: { tone: 'think', text: 'Meine Familie hat diese Kette gebaut. Und ihr habt sie fast ganz zerschlagen. Es fehlt nur noch das letzte Stück, am Herzen der Eclipse.', options: [['Willst du mitkommen?', 'come']] },
      come: { tone: 'sad', text: 'Wollen schon. Aber ich bin Schmied und kein Kämpfer, ich stünde euch nur im Weg. Schlagt einmal für mich mit zu. Fest.', options: [['Der erste Schlag ist für dich.']] },
    }),
  ],
  maera: [
    talk('talk_maera_cit_master', { needs: [done('master')], until: [B.heart, adoptedFlag('citadel')] }, {
      a: { tone: 'think', text: 'Der Kettenmeister ist bei mir angekommen. Er wollte wissen, ob er sich hundert Jahre lang geirrt hat. Mit der Sonne, meine ich.', options: [['Was hast du ihm gesagt?', 'window']] },
      window: { tone: 'happy', text: 'Dass er am Fenster warten soll, bis sie aufgeht, dann sieht er es selbst. Jetzt sitzt er da und sagt kein Wort. So einen ruhigen Gast hatte ich lange nicht.', options: [['Dann lassen wir ihn nicht zu lange warten.']] },
    }),
    talk('talk_maera_cit_warm', { needs: [done('master'), B.heart], until: adoptedFlag('citadel'), later: 'talk_maera_after_heart' }, {
      a: { tone: 'think', text: 'Der Kettenmeister saß noch am Fenster, als die Sonne aufging. Er hat die Hand ins Licht gehalten und gewartet, ob sie ihn verbrennt.', options: [['Und was ist passiert?', 'warm']] },
      warm: { tone: 'happy', text: 'Nichts. Sie war einfach nur warm. Da hat er gelacht, zum ersten Mal seit hundert Jahren, und ist eingeschlafen. Auf meinem besten Stuhl. Aber den hat er sich verdient.', options: [['Dann hat er jetzt auch Ruhe.']] },
    }),
    talk('talk_maera_cit_last', { needs: [done('anchors')], until: [B.heart, adoptedFlag('citadel')] }, {
      a: { tone: 'surprised', text: 'Heute Nacht sind so viele Seelen bei mir wie noch nie, und keine will schlafen. Sie stehen alle am Fenster und schauen nach Osten.', options: [['Worauf warten sie?', 'wait']] },
      wait: { tone: 'happy', text: 'Auf die Sonne, genau wie ich. Ich habe mir extra einen starken Tee gekocht. Es wäre doch zu dumm, wenn ausgerechnet ich den Sonnenaufgang verschlafe.', options: [['Wir wecken dich, versprochen.']] },
    }),
  ],
  talla: [
    talk('talk_talla_cit_gate', { needs: [done('gate')], until: [B.heart, adoptedFlag('citadel')] }, {
      a: { tone: 'triumph', text: 'Ihr seid durch das innere Tor! So weit ist von den zwölf vor euch keiner gekommen! Ich habe heute früh alle ihre Namen über den Sandplatz gerufen, damit sie es auch wissen!', options: [['Sie wären stolz auf dich, Talla.', 'proud']] },
      proud: { tone: 'sad', text: 'Meint ihr? Jetzt muss ich mich kurz umdrehen. Nein, alles gut! Los, geht schon, bevor ich hier noch alles nass weine!', options: [['Bis später, Talla.']] },
    }),
    talk('talk_talla_cit_last', { needs: [done('anchors')], until: [B.heart, adoptedFlag('citadel')] }, {
      a: { tone: 'happy', text: 'Das ist also der letzte Kampf! Ich hatte eine lange Rede vorbereitet, aber ich habe sie vor Aufregung vergessen. Also kurz: Ihr seid die Besten, die ich je hatte!', options: [['Hast du noch einen letzten Rat?', 'advice']] },
      advice: { tone: 'neutral', text: 'Wird es dunkel, lauft ins Licht! Seht ihr zwei Siegel, haltet beide! Und wenn ihr Angst bekommt, dann brüllt ganz laut. Das hilft, das mache ich auch immer!', options: [['Dann hörst du uns bis hierher.']] },
    }),
  ],
  corvin: [
    talk('talk_corvin_cit_feast', { needs: [done('tower')], until: [B.heart, adoptedFlag('citadel')] }, {
      a: { tone: 'happy', text: 'Ich plane ein großes Fest für den Tag, an dem die Sonne aufgeht! Mit Musik, mit Kuchen und mit Eintritt.', options: [['Du willst Eintritt verlangen?', 'free']] },
      free: { tone: 'think', text: 'Fünf Gold. Gut, zwei. Ach, wisst ihr was, es kostet nichts, und der Kuchen auch nicht. Meine Güte, was ist nur aus mir geworden?', options: [['Ein ziemlich netter Mensch.']] },
    }),
    talk('talk_corvin_cit_garden', { needs: [doneFlag('ash_links'), B.heart], until: adoptedFlag('ashlands'), later: 'talk_corvin_after_heart' }, {
      a: { tone: 'happy', text: 'Kommt, ich muss euch etwas zeigen! Zwischen den Zelten und der alten Linde habe ich einen Garten angelegt. Tomaten!', options: [['Sind schon welche reif?', 'ripe']] },
      ripe: { tone: 'think', text: 'Noch nicht. Aber sie wachsen, das könnt ihr mir glauben. Ich sitze jeden Morgen bei ihnen und schaue zu. Rein geschäftlich, versteht sich.', options: [['Und was kosten sie später?', 'price']] },
      price: { tone: 'laugh', text: 'Die ersten drei gehören euch. Geschenkt! Ihr habt die Sonne besorgt, ich habe gegossen. Unter Geschäftspartnern teilt man.', options: [['Abgemacht, Partner.']] },
    }),
    talk('talk_corvin_cit_last', { needs: [done('anchors')], until: [B.heart, adoptedFlag('citadel')] }, {
      a: { tone: 'neutral', text: 'Ich habe euch Plätze freigehalten, ganz vorn auf der Hofmauer. Beste Sicht nach Osten. Andere würden dafür ein Vermögen zahlen.', options: [['Und was kosten sie uns?', 'price']] },
      price: { tone: 'sad', text: 'Ihr müsst zurückkommen und euch hinsetzen. Alle. Das ist der Preis, und darüber verhandle ich nicht.', options: [['Abgemacht, Corvin.']] },
    }),
  ],
};
/** Alltagszeilen, solange ein Schritt ansteht oder nachwirkt */
export const citadelIdle: Record<string, TalkLine[]> = {
  veyra: [
    { tone: 'neutral', text: 'Die äußeren Höfe sind ruhig genug. Setzt jetzt die drei Splitter in das innere Tor der Zitadelle ein.', needs: [due('gate')] },
    { tone: 'neutral', text: 'Ysolde hat ihre Tasche schon gepackt. Begleitet sie zum Haus der Sonnenhüter, gleich hinter dem inneren Tor, und passt gut auf sie auf.', needs: [due('diary')] },
    { tone: 'neutral', text: 'Der Weg zu den Kettenhallen ist frei. Dort ist der Kettenmeister, und er hat den Schlüssel zum Nordturm.', needs: [due('master')] },
    { tone: 'neutral', text: 'Ihr habt den Schlüssel zum Nordturm. Befreit dort die drei Gefangenen, dann stehen die Winden still.', needs: [due('tower')] },
    { tone: 'neutral', text: 'Die Kette hängt locker. Schlagt jetzt die drei Bolzen heraus, dann fallen die Anker.', needs: [due('anchors')] },
  ],
  brannoc: [{ tone: 'happy', text: 'Hört ihr das? Bei jedem Windstoß klappert die Kette. Früher hat sie keinen Laut gemacht.', needs: [done('tower')], until: [B.heart, adoptedFlag('citadel')] }],
};
