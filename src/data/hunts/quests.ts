/**
 * Die Läufe des Kapitels „Das Jagdbrett“: je Hauptmann einer in seinem eigenen Abschnitt, dazu der letzte Zettel mit Jorid. Ablauf: data/quests/captain, bei Jorid `escort`.
 * Ziele der Reihe nach: erste Spur, Lager, Versteck. Die zweite Spur liegt im Raum dazwischen. Plan: docs/befunde/kapitel-jagdbrett.md.
 */
import { CAPTAIN_IDS, type CaptainId, type HuntPick, type RegionId } from '../../contracts/ids';
import type { BeatId, BeatOpts, QuestText, TraceKind } from '../chapters/types';
import { LIGHT_READY } from '../stages';
import { CAPTAINS } from './captains';

/** Kennung des Laufs und seines Abschnitts (`q_…`) */
export const huntId = (id: HuntPick): string => (id === 'last_camp' ? 'hunt_last' : id.replace('cap_', 'hunt_'));
/** Merker im Spielstand, sobald der letzte Zettel erledigt ist */ export const LAST_FLAG = 'hunt_last_camp';

/** Was die Flüchtenden hinterlassen, so wie es ihre Meldungen sagen */ const TRACKS: Partial<Record<CaptainId, TraceKind>> = { cap_houndmaster: 'paw', cap_shield: 'drag', cap_ferryman: 'wet', cap_chainer: 'rust', cap_quarter: 'sausage' };
const hunt = (id: CaptainId, name: string, why: string, beats: BeatId[], acts: (BeatOpts | null)[], goal: string, found: [string, string], then: string, won: string): QuestText => ({
  id: huntId(id), kind: 'captain', by: 'guest_lodge', name, why, what: 'Stationen', sites: [`q_${huntId(id)}`], beats, acts, foe: id, goal, found: [...found], then, won, ...(TRACKS[id] ? { track: TRACKS[id] } : {}),
});
const LIST: Record<CaptainId, QuestText> = {
  cap_houndmaster: hunt('cap_houndmaster', 'Der Mann mit den Hunden', 'Rurik hat mit seinen Hunden jeden gejagt, der von der Kette weglief. Auch Jorids Hund Flocke hat er mitgenommen.', ['sleepers', 'levers', 'lure'],
    [{ foe: 'war_hound', call: 'Hier schläft die halbe Meute! Geht langsam, die Spur liegt mitten zwischen den Hunden.', line: 'Schleicht zur Spur' }, { look: 'cage', prompt: 'Zwinger zuschlagen' }, { look: 'barrel' }],
    'Schleicht zu Ruriks Spur', ['Ruriks Meute frisst an diesem Platz. Folgt den Pfoten!', 'Rurik flieht mit der Meute. Folgt den Hunden!'], 'Stellt Rurik in der Wolfsgrube', 'Rurik ist besiegt, und seine Hunde laufen frei. Einer hat graue Schlappohren.'),
  cap_banner: hunt('cap_banner', 'Jubeln auf Befehl', 'Unter Gerlinds Fahne mussten die Leute Karhaz zujubeln, während man ihnen das Brennholz wegnahm.', ['clues', 'bridge', 'falling'],
    [{ look: 'banner_torn', target: 'banner_torn', count: 3, call: 'Vier Fahnen stehen hier, aber nur eine hat Gerlind heute berührt. Folgt den Fußspuren!', line: 'Findet die frische Fahne', prompt: 'Fahne untersuchen' }, { mode: 'trunk' }, { mode: 'pennant_drop' }],
    'Findet Gerlinds frische Fahne', ['An der Stange klebt noch nasse Erde. Gerlind ist den Hügel hinauf!', 'Gerlind nimmt ihre Fahne und läuft davon. Hinterher!'], 'Stellt Gerlind am großen Mast', 'Gerlind ist besiegt. Aus der großen Fahne werden warme Decken.'),
  cap_shield: hunt('cap_shield', 'Ein Tor als Schild', 'Baldur hat das Stadttor von Valtheris aus den Angeln gerissen und sich dahinter versteckt. Bis heute kommt niemand an ihm vorbei.', ['winch', 'lure', 'levers'],
    [{ mode: 'gate', call: 'Baldur hat das Fallgitter hinter sich heruntergelassen. Die Kurbel daneben geht noch!', line: 'Beschützt die Kurbel', done: 'Das Gitter ist oben. Darunter sieht man die Schleifspur.' }, { look: 'barrel' }, { look: 'gearwork', prompt: 'Torkette lösen' }],
    'Öffnet das Fallgitter', ['So eine Schleifspur macht nur einer. Baldur ist nicht weit!', 'Baldur zieht seinen Schild hinter sich her. Diese Spur kann man nicht übersehen!'], 'Stellt Baldur am leeren Torbogen', 'Baldur ist besiegt. Das Stadttor kommt zurück in seine Angeln.'),
  cap_powder: hunt('cap_powder', 'Vorsicht. Wirklich.', 'Für die Straße zur Zitadelle hat Alma einen ganzen Berg gesprengt. Unten im Tal stand ein Dorf, und das wusste sie.', ['falling', 'bridge', 'lure'],
    [{ mode: 'rockfall', call: 'Alma sprengt über euch! Weicht den Steinen aus und holt euch die Spur.', line: 'Holt die Spur aus dem Steinschlag' }, { mode: 'wall' }, { look: 'barrel' }],
    'Holt Almas Spur aus dem Steinschlag', ['Die Lunte ist noch warm. Alma legt schon die nächste!', 'Alma sprengt sich den Weg frei. Folgt dem Rauch!'], 'Stellt Alma im verschütteten Dorf', 'Alma ist besiegt, und unter dem Schutt kommt das Dorf wieder zum Vorschein.'),
  cap_drummer: hunt('cap_drummer', 'Zweitausend im Takt', 'Tjark hat den Takt geschlagen, in dem zweitausend Leute an der Kette ziehen mussten. Wer langsamer war, bekam kein Essen.', ['nest', 'lure', 'levers'],
    [{ look: 'coffin', foe: 'lost', count: 2, call: 'Tjarks Trommel weckt die Toten in ihren Särgen. Zerschlagt die Särge!', line: 'Zerschlagt die Särge' }, { look: 'urn' }, { look: 'chain_pillar', prompt: 'Kulisse fallen lassen' }],
    'Bringt Tjarks Weckruf zum Schweigen', ['Von weiter vorn hört man schon den Takt. Immer dem Lärm nach!', 'Tjark läuft weg und trommelt dabei weiter!'], 'Stellt Tjark auf der Bühne', 'Tjark ist besiegt. Im Theater ist es zum ersten Mal seit hundert Jahren still.'),
  cap_ferryman: hunt('cap_ferryman', 'Drei Boote im Weg', 'Imke hat die Glieder der Kette auf Flößen gebracht. Drei Fischerboote waren im Weg, und die hat sie einfach überfahren.', ['flood', 'whirl', 'lure'],
    [{ call: 'Das Wasser steigt und fällt. Nur auf den hellen Podesten bleibt ihr trocken!', line: 'Holt die Spur zwischen zwei Fluten' }, null, { look: 'crystal_blue' }],
    'Holt Imkes Spur aus dem Wasser', ['Das Seil ist frisch geknotet. Imke liegt gleich hier vor Anker!', 'Imke flieht durch das Wasser. Folgt den nassen Spuren!'], 'Stellt Imke auf dem großen Floß', 'Imke ist besiegt. Peers Boot und die beiden anderen schwimmen wieder.'),
  cap_chainer: hunt('cap_chainer', 'Der Stärkste von allen', 'Bodo hat ganz vorn an der Kette gezogen, weil Karhaz ihm versprach, dass er danach nie wieder arbeiten muss.', ['ore_cart', 'winch', 'falling'],
    [{ call: 'Bodo hat volle Loren auf dem Gleis stehen lassen. Stoßt sie in seine Leute!', line: 'Stoßt die Loren an' }, { look: 'gearwork', prompt: 'Zugkette lösen' }, { mode: 'rockfall' }],
    'Räumt das Gleis und findet Bodos Spur', ['Hier hat Bodo seine Schellen mit bloßen Händen aufgebogen. Folgt dem Rost!', 'Bodo läuft davon, und seine Ketten klirren weithin hörbar.'], 'Stellt Bodo am Ende der Zugstrecke', 'Bodo ist besiegt, und die alte Zugkette liegt endlich still.'),
  cap_watcher: hunt('cap_watcher', 'Ein Auge über allem', 'Selma hat vom Turm aus auf jeden geschossen, der der Kette zu nah kam. Eine Warnung bekam niemand.', ['runner', 'bridge', 'falling'],
    [{ foe: 'sol_crossbow', name: 'Selmas Späher', look: 'lantern', call: 'Selmas Späher hat euch gesehen und rennt los! Holt ihn ein, bevor er sie warnt.', line: 'Fangt den Späher', done: 'Der Späher ist gefasst. Seht nach, was er verloren hat!' }, { mode: 'portcullis' }, { mode: 'rockfall' }],
    'Fangt Selmas Späher', ['Durch dieses Fernrohr hat sie euch schon den ganzen Weg beobachtet.', 'Selma wechselt die Stellung. Bleibt in Deckung und folgt ihr!'], 'Stellt Selma am letzten Turm', 'Selma ist besiegt. Durch ihr Fernrohr sieht man bis nach Hause.'),
  cap_surgeon: hunt('cap_surgeon', 'Der Doktor lässt niemanden schlafen', 'Doktor Veit hat den Arbeitern Tränke gegeben, von denen sie nicht mehr müde wurden, bis sie umfielen.', ['clues', 'levers', 'spores'],
    [{ look: 'urn', target: 'urn', count: 3, call: 'Veit hat seine Notizen in einem dieser Krüge versteckt. Folgt den Fußspuren!', line: 'Findet den richtigen Krug', prompt: 'In den Krug sehen' }, { look: 'bookshelf', prompt: 'Arzneiregal umstoßen' }, null],
    'Findet Veits Notizen', ['Er hat jeden Patienten aufgeschrieben, aber keinen einzigen Namen. Weiter!', 'Veit verbindet sich im Laufen. Holt ihn ein, bevor er wieder gesund ist!'], 'Stellt Veit im Schlafsaal', 'Doktor Veit ist besiegt. Im Lazarett dürfen alle endlich schlafen.'),
  cap_twins: hunt('cap_twins', 'Wer lügt am schönsten?', 'Hanno hat ganz Valtheris erzählt, die Kette sei für eine Brücke. Er kam als Bote des Königs, und alle haben ihm geglaubt.', ['ally', 'bridge', 'levers'],
    [{ npc: 'woodcutter_courier', name: 'Der echte Bote', call: 'Dort kämpft der echte Bote des Königs! Hanno hat ihm vor hundert Jahren den Mantel gestohlen.', line: 'Helft dem echten Boten', done: 'Der echte Bote kommt mit euch. Er möchte seinen Mantel zurück.' }, { mode: 'veil' }, { look: 'crystal_violet', prompt: 'Kristall zerbrechen' }],
    'Helft dem echten Boten', ['Eine Scherbe von Hannos Spiegel. Darin winkt euch jemand zu!', 'Drei Hannos laufen in drei Richtungen. Nur einer hinterlässt Fußspuren!'], 'Stellt Hanno im Spiegelsaal', 'Hanno ist besiegt, und der echte Bote hat seinen Mantel wieder.'),
  cap_quarter: hunt('cap_quarter', 'Angeblich leer', 'Ottmar hat Pelze und Brennholz verwaltet. Den Arbeitern hat er gesagt, es sei nichts mehr da, und selbst drei Pelze getragen.', ['thaw', 'winch', 'lure'],
    [{ call: 'Ottmars Spur steckt mitten im Eis. Zündet die Feuerschalen an!', line: 'Taut die Spur auf' }, { look: 'gearwork', prompt: 'Lastenaufzug lösen' }, { look: 'barrel' }],
    'Taut Ottmars Spur auf', ['Butterbrot, frisch angebissen. Von wegen, es sei nichts mehr da!', 'Ottmar rennt, und aus seinen Taschen fallen Würste. Einfach hinterher!'], 'Stellt Ottmar in Kammer drei', 'Ottmar ist besiegt. Kammer drei war bis unter die Decke voll.'),
};
/** Der letzte Zettel: Jorid geht selbst mit. Von Kasimir steht hier erst etwas, wenn die Wüste offen ist. */
const LAST: QuestText = {
  id: huntId('last_camp'), kind: 'escort', by: 'guest_lodge', name: 'Dorthin, wo ich damals stand', what: 'Stationen', sites: ['q_hunt_last'], beats: ['clues', 'winch', 'duel'],
  why: 'Am Waldrand hat Jorid gesehen, wie die Kette hinaufgezogen wurde. Dort sammeln sich die letzten Soldaten, und diesmal will sie nicht wieder wegsehen.',
  mark: { look: 'rune_stone', prompt: '', npc: 'guest_lodge' },
  acts: [
    { count: 3, call: 'Jorid sucht ihren alten Unterstand. Welcher Stein ist es?', line: 'Findet Jorids Stein', prompt: 'Stein ansehen' },
    { look: 'gearwork', target: 'chain_link', mode: 'still', prompt: 'Winde drehen', line: 'Beschützt die Winde', call: 'Mit dieser Winde haben sie die Kette hochgezogen. Dreht sie zurück!' },
    { foe: 'last_sergeant', target: 'banner', name: 'Der letzte Feldwebel', mode: 'guard', call: 'Der letzte Feldwebel! Hinter seiner Deckung trefft ihr kaum. Wartet, bis der Schein um ihn erlischt.' },
  ],
  talk: ['Hier entlang. Ich bin den Weg hundert Jahre lang im Kopf gegangen.', 'Dort drüben haben sie gezogen, zweitausend Leute. Und ich saß im Gebüsch.', 'Sie haben mich damals gefunden, weil mein Hund gebellt hat. Dann war da nur noch Eis.', LIGHT_READY ? 'Da vorn ist Kasimirs Zelt. Er hat die anderen elf angeführt.' : 'Da vorn ist ihr letztes Lager. Diesmal bleibe ich stehen.'],
  goal: 'Begleitet Jorid zum Waldrand', found: ['Das ist mein Stein. Ich habe damals für jeden Hauptmann einen Strich hineingeritzt.', 'Die Winde dreht sich nie wieder. Danke. Jetzt zu ihrem Lager!', 'Der Feldwebel ist besiegt. Kommt, wir sehen in das Zelt!'], then: 'Bringt Jorid ins letzte Lager',
  won: LIGHT_READY ? 'Kasimirs Zelt ist leer, und seine Spur führt nach Süden. Aber hier zieht nie wieder jemand an einer Kette.' : 'Das letzte Lager ist geräumt. Hier zieht nie wieder jemand an einer Kette.',
};
export const HUNT_QUESTS: QuestText[] = [...CAPTAIN_IDS.map((id) => LIST[id]), LAST];
/** Gebiet und Name eines Zettels, auch des letzten */
export const pickRegion = (id: HuntPick): RegionId => (id === 'last_camp' ? 'woods' : CAPTAINS[id].region);
export const pickName = (id: HuntPick): string => (id === 'last_camp' ? 'Das letzte Lager' : CAPTAINS[id].name);
export const huntText = (id: HuntPick): QuestText => HUNT_QUESTS.find((q) => q.id === huntId(id))!;
export const pickOf = (questId: string | undefined): HuntPick | undefined => (questId === LAST.id ? 'last_camp' : CAPTAIN_IDS.find((id) => huntId(id) === questId));
