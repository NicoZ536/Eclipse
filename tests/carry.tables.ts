/**
 * Umzug einer Mission: Merker, um die sich kein Eintrag in src/sim/world/carry.ts kümmert, je mit Grund. Wer einen neuen Merker anlegt, entscheidet hier oder dort:
 * Muss er mitgehen (dann in den `Carry` der Regel), oder darf er drüben neu beginnen (dann hierher, mit Grund)?
 */
import type { InteractableKind, RunState } from '../src/contracts/sim';

const all = (why: string, keys: string): Record<string, string> => Object.fromEntries(keys.split(' ').map((k) => [k, why]));

/** `state.run`: Der Typ verlangt jedes Feld. `carry` = ein Eintrag in carry.ts sorgt dafür, `core` = handover.ts selbst, sonst der Grund. */
export const RUN: Record<keyof RunState, string> = {
  time: 'core', discovered: 'core', cleared: 'core', secrets: 'core', loot: 'core', boons: 'core', quest: 'core', regionId: 'core', difficulty: 'core', seed: 'core',
  fires: 'carry', frozen: 'carry', doors: 'carry', doorsClean: 'carry', tricked: 'carry', hunt: 'carry', tracks: 'carry', hunted: 'carry', jobs: 'carry', beam: 'carry', cranks: 'carry', scorched: 'carry', climb: 'carry', sea: 'carry', sun: 'carry', bright: 'carry', opened: 'carry', rested: 'carry', early: 'carry', bells: 'carry', heard: 'carry', through: 'folgt aus dem Gang im Kopf der Übergabe', onward: 'erst nach dem Boss',
  phase: 'umgezogen wird nur ein laufender Lauf', endT: 'erst nach dem Ende', objective: 'rechnet die Regie neu', goal: 'rechnet die Regie neu', enemiesLeft: 'zählt die Regie neu', bossId: 'im Bosskampf zieht niemand um', bossDown: 'nach dem Sieg kommt niemand mehr dazu', prolog: 'die erste Mission spielt jeder allein', pull: 'nur mitten in einem Kampf auf der Kette, dort zieht niemand um', firstWin: 'entsteht erst mit dem Sieg', wait: 'gibt es nur zu mehreren, umgezogen wird ein Alleinlauf', choosing: 'gibt es nur zu mehreren, umgezogen wird ein Alleinlauf',
};

/** `w.mem` */
export const WORLD: Record<string, string> = {
  signpost: 'zuletzt gezeigter Raum: Drüben zeigt der Pfeil neu, vom Platz des Helden aus',
  ...all('trägt handover.ts', 'lastKind pity talkTurn loreRead runes events storyBefore keysLeft level arrived spawned'),
  ...all('entsteht aus dem Spielstand der Figur', 'story reward xpRate synPower'),
  ...all('Fahrlinie und Platz des Wagens: folgen aus der Karte und der Strecke im Merker', 'haul lane laneDraft'),
  ...all('Auftrag: resumeQuest stellt ihn nach Zielen und Merker wieder her', 'chase chasers freed escort dark hold salvage sled pilot dawn lastTrace helped markRooms beats namedElite keepGate catch'), ...all('gemeinsame Tore: wer sie zuhält, folgt aus der Karte, dem Bosstor und den fertigen Abläufen (world/shared.ts)', 'gateHeld'),
  ...all('Höhepunkt eines Auftrags: Er schmückt nur und entscheidet nichts. Was vor dem Umzug geschah, geschieht nicht noch einmal (sim/world/quests/moments)', 'scene moment hush foretold snapped drip prayer shards shattered rock tilt lean bloom bell petals jets sheets lamp purse coins sting fall'),
  ...all('Kampf oder Boss: nur in Ruhe zieht jemand um', 'fights doorRaid order bossCheckT bossDown bossKnown bossLock bossOrbs bossPhase intro introT introLine exit endingT firstWin ghostsFade snuffed rescueT squadKey squadOn wasGroup forsaken seal'),
  ...all('Zwischenspeicher oder Takt unter einer Sekunde', 'goalT calm careT here interiors seen eventList eventsAt crewT markT eyeT washT wadeT watt huntAimT jobList jobSeen seaAim pierEarly tideTold doorLook'),
  ...all('gibt es nur zu mehreren, umgezogen wird ein Alleinlauf', 'meets choosing chooseT'),
  ...all('nur in der Zuflucht: Dort beginnt kein Umzug, und die Kater setzen sich beim Aufstellen neu hin', 'cats'), ...all('nur in der Zuflucht: Ruhe vor dem einmaligen Hinweis auf den Altar', 'paths'),
  ...all('nur drinnen, dort zieht niemand um', 'huntLevel'), ...all('gilt nur, während ein Jagdkampf aufgestellt wird', 'huntSpawn'), ...all('erst nach dem Boss', 'jobsPaid'), ...all('nur in Tests', 'huntTest'), ...all('nur im Debugging-Modus: hält die Physik an, im Spiel nie gesetzt', 'stilled'),
  ...all('Wüste: Kurbeln und Lenken beginnen drüben frei, der letzte Überfall beim Licht fangen zählt wie ein Bosskampf', 'crankPause pinned stand'),
  ...all('Wüste: Belohnungen und Lampen am Start folgen aus den Merkern der Spieler, sobald jemand ankommt', 'sandFor roadLamps'),
  ...all('Unterstadt: Einen halb umgangenen Wachraum betritt man drüben neu, der Satz zur Überraschung kommt höchstens noch einmal', 'slipIn sneakTold'),
  ...all('Unterstadt und Land im Morgen: Das Lager am Start folgt aus den Merkern der Spieler, sobald jemand ankommt', 'camp campFor'), ...all('erst nach dem Boss', 'underEnd morningEnd'), ...all('nur mitten im Bosskampf', 'morningCast'),
  ...all('laufende Nummern und offene Gespräche beginnen neu', 'serial talkSerial dialogs dialogLines lines calls'),
  ...all('kommt von selbst wieder, der nächste Rücken ist ohnehin zufällig', 'backT'), ...all('nur zwischen zwei Rucken der Kette', 'pulled pullRoom pullTold tugNext tugN'),
  ...all('nur in der Zuflucht oder der ersten Mission', 'hub wake gateTalk prolog homecoming'),
};

/** `mem` von Figuren und Gegnern, soweit Regeln der Welt (src/sim/world, src/data/events) sie anlegen */
export const ACTOR: Record<string, string> = {
  ...all('nur mitten in einem Kettenglied, dort zieht niemand um', 'weighed glow'),
  ...all('trägt handover.ts', 'runFx fed'), ...all('folgt aus runFx', 'runSetup'),
  ...all('Takt unter zwei Sekunden', 'frostT sunT treadT outT calmHp interactHeld interactLock lastHp insight din dinAt'),
  ...all('nur Gegner und Begleiter', 'odd alert awakened resting fell brain broken den freeSlots homeX homeZ life named order partyDmg partyHp place risen steady stoke trapSide wary target ear hunch lure lastX lastZ'),
  ...all('nach dem Umzug kommt die Warnung höchstens einmal früher', 'burnTold'),
  ...all('Ort der letzten Befreiung: Fehlt er, kommt eine zweite Hilfe an derselben Stelle anderthalb Sekunden später', 'freedX freedZ'),
  ...all('Belohnungen der Wüste: sandPerks setzt sie aus den Merkern neu', 'perkHold glare coolRate'), ...all('trägt beamCarry: Der Trank aus dem Wasserschlauch ist schon ausgeteilt', 'sandFlask'),
  ...all('Belohnungen der Unterstadt: folgen aus den Merkern des Helden', 'hush'), ...all('Takt von Sekunden', 'hushT'), ...all('nur Gegner: Sekunden ohne ein Geräusch, Überraschung', 'lull calmT caught'),
  ...all('nur in der Zuflucht: gut eine Sekunde Verwandlung am Altar', 'turn'), ...all('nur Zonen', 'hit'), ...all('nur die erste Mission', 'prolog'),
};

/** `mem` der Heldenfigur, wie der Kampf es anlegt: Sperren und Zähler von Sekunden. Umgezogen wird in Ruhe, dann beginnen sie neu. */
export const HERO = new RegExp(`^(${[
  'bot\\w*', 'jam\\w*', 'b[A-Z]\\w*', 'g_\\w+', 'lg[A-Z]\\w*', 'ult\\w*', 'dodge\\w*', 'evade\\w*', 'last\\w+', 'buf\\w*', 'clock', 'fxv?', 'sip', 'prev', 'row', 'cc', 'shy', 'dots', 'cost', 'lunge', 'givers', 'shieldT', 'poiseT', 'armored', 'threat', 'alert', 'outT', 'healAcc', 'interact\\w+', 'calmHp', 'guardT', 'winded', 'trapT', 'shadeTo', 'flask\\w*', 'parr\\w+',
].join('|')})$`);

/** Dinge: Der Typ verlangt jede Art. `simple` = steht in `SIMPLE` (handover.ts), `carry` = `things` eines Eintrags, `event` = Merker stehen neben dem Ereignis (`keep`), sonst der Grund. */
export const THINGS: Record<InteractableKind, string> = {
  chest: 'simple', shrine: 'simple', campfire: 'simple', resource: 'simple', breakable: 'simple', secret_wall: 'simple', sealed_gate: 'simple', lore: 'simple', lever: 'simple', chain_bolt: 'simple', flotsam: 'simple', convoy: 'stellt resumeQuest wieder her',
  firebowl: 'carry', crank: 'carry', stand_mirror: 'carry', wind_stone: 'carry', ice_door: 'carry', boat: 'carry', landing: 'carry', signal_fire: 'carry', sun_cloth: 'carry', sun_shutter: 'carry', chime: 'carry', tunnel: 'erst nach dem Boss',
  event: 'event', cursed_shrine: 'event', merchant: 'event', lost_soul: 'event', blood_altar: 'event',
  rune_plate: 'folgt aus Hebel oder Siegel', quest: 'stellt resumeQuest wieder her', beat: 'stellt resumeBeats wieder her', hold_ring: 'nur mitten in einem Kettenglied, dort zieht niemand um', exit_portal: 'erst nach dem Boss', npc: 'setzt die Regie wieder hin',
  hunt_track: 'stellt die Jagd an denselben Orten wieder auf', hunt_camp: 'stellt die Jagd wieder auf', hunt_find: 'stellt der Auftrag an denselben Orten wieder hin', hunt_board: 'nur in der Zuflucht', path_altar: 'nur in der Zuflucht', cat: 'nur in der Zuflucht', keepsake: 'nur in der Zuflucht', building: 'nur in der Zuflucht', harbor: 'nur in der Zuflucht',
};
