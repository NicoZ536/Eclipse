/** Aufträge der Bewohner am Jagdbrett: 24 Aufträge aus acht Regeln. Was eine Regel im Lauf ändert, steht in sim/world/hunts/jobs. */
import { CAPTAIN_IDS, type JobRule, type RegionId } from '../../contracts/ids';
import type { BoardPick } from '../../contracts/sim';
import { HUNT, LIGHT_READY } from '../stages';
import { boardTier } from './captains';

export interface JobDef { id: string; rule: JobRule; /** NpcDef.id */ who: string; /** nur in diesem Gebiet; null = überall */ region: RegionId | null; tier: 0 | 1 | 2; title: string; /** Warum, in den Worten des Auftraggebers */ text: string; /** Anzahl oder Sekunden der Regel */ n: number }
const j = (id: string, rule: JobRule, who: string, region: RegionId | null, tier: JobDef['tier'], n: number, title: string, text: string): JobDef => ({ id, rule, who, region, tier, n, title, text });
const clock = (s: number) => `${Math.floor(s / 60)}${s % 60 ? `:${String(s % 60).padStart(2, '0')}` : ''}`;
/** Auf einer Jagd genügen bei Kampfaufträgen weniger Gegner, und eilige Aufträge bekommen mehr Zeit: Der Weg ist kürzer, hat aber Rätsel. */
export const huntNeed = (rule: JobRule, n: number): number => (rule === 'elites' ? Math.ceil(n * 0.6) : rule === 'patrol' ? Math.ceil(n * 0.5) : n);
export const HUNT_TIME = 180;
/** Was die Regel verlangt, in einem Satz mit Zahl. Am Ziel steht der Boss oder, auf einer Jagd, der Hauptmann. */
export const RULE_TEXT: Record<JobRule, (n: number) => string> = {
  parcel: (n) => `Tragt ein zerbrechliches Paket bis zum Boss oder zu eurem Hauptmann und besiegt ihn. Jeder schwere Treffer macht einen Riss, jeder Sturz zwei. Beim ${n}.\u00a0Riss ist es kaputt.`,
  gather: (n) => `Am Weg liegen sechs Fundstücke. Sammelt mindestens ${n} und besiegt den Boss oder euren Hauptmann. Alle sechs bringen die Hälfte mehr.`,
  dry: () => 'Besiegt den Boss oder euren Hauptmann, ohne dass jemand einen Trank trinkt. Dafür heilt jeder geräumte Raum alle um 20 % ihres Lebens.',
  swift: (n) => `Besiegt den Boss, bevor die Zeit abläuft. Ihr startet mit ${clock(n)} Minuten, auf einer Jagd mit ${clock(n + HUNT_TIME)}. Jeder geräumte Raum bringt 40 Sekunden dazu.`,
  elites: (n) => `In jedem Kampf steht ein starker Gegner mehr, der doppelte Beute fallen lässt. Besiegt ${n} von ihnen und den Boss. Auf einer Jagd genügen ${huntNeed('elites', n)} und der Hauptmann.`,
  patrol: (n) => `Alle 75 Sekunden sucht euch ein Trupp Soldaten. Besiegt ${n} Trupps und den Boss. Auf einer Jagd genügen ${huntNeed('patrol', n)} und der Hauptmann.`,
  standing: (n) => (n ? 'Besiegt den Boss oder euren Hauptmann. Höchstens einmal darf einer von euch zu Boden gehen.' : 'Besiegt den Boss oder euren Hauptmann, ohne dass jemand zu Boden geht.'),
  pages: (n) => `Findet ${n} versteckte Seiten abseits des Weges und besiegt den Boss oder euren Hauptmann.`,
};
export const JOBS: JobDef[] = [
  j('parcel_corvin', 'parcel', 'corvin', 'woods', 0, 6, 'Zwölf Teller', 'Porzellan aus dem Süden! Ein Kunde wartet am anderen Ende des Waldes. Wenn ihr hinfallt, fallt bitte auf den Rücken.'),
  j('parcel_peer', 'parcel', 'guest_boathouse', 'sanctum', 1, 6, 'Eine Laterne fürs Boot', 'Bringt das Glas für meine Bootslaterne ins Heiligtum. Dort liegt mein altes Boot. Vielleicht wird es noch einmal eins.'),
  j('parcel_ysolde', 'parcel', 'ysolde', 'ashlands', 2, 5, 'Das Messgerät', 'Ich möchte wissen, wie heiß es am Krater ist! Das Gerät ist aus dünnem Glas. Bitte nicht schütteln, nicht werfen und nicht hinfallen!'),
  j('gather_bertil', 'gather', 'guest_mill', 'woods', 0, 4, 'Mehl aus dem Wald', 'Bei uns im Wald wachsen Eicheln, daraus kann man Mehl machen. Svea wünscht sich einen Kuchen, und mein altes Mehl läuft inzwischen von allein.'),
  j('gather_maera', 'gather', 'maera', 'sanctum', 0, 4, 'Kräuter gegen das Fieber', 'Im Heiligtum wächst ein Kraut, das Fieber senkt. Ole braucht es. Mich hält es übrigens wach, also bringt gern etwas mehr mit.'),
  j('gather_bruna', 'gather', 'guest_kiln', 'ashlands', 1, 5, 'Gute Kohle', 'In den Aschelanden liegt Kohle, die ewig brennt. Finn sammelt gern, aber dort lasse ich ihn nicht hin. Holt ihr sie mir?'),
  j('dry_mirja', 'dry', 'guest_bath', 'sanctum', 0, 0, 'Wasser statt Trank', 'Ihr trinkt zu viele Tränke! Probiert es einmal ohne. Wenn ihr nach jedem Kampf kurz durchatmet, werdet ihr auch so gesund.'),
  j('dry_maera', 'dry', 'maera', 'valtheris', 1, 0, 'Leere Regale', 'Mir sind die Flaschen ausgegangen. Könnt ihr eine Expedition lang ohne Tränke auskommen? Ich bete dafür, sofern ich wach bleibe.'),
  j('dry_talla', 'dry', 'talla', 'citadel', 2, 0, 'Harte Schule', 'Tränke sind für Leute, die sich treffen lassen! Geht ohne in die Zitadelle und zeigt mir, was ihr gelernt habt!'),
  j('swift_corvin', 'swift', 'corvin', 'woods', 0, 360, 'Eilige Lieferung', 'Mein Kunde hat eine Uhr und keine Geduld. Räumt den Wald, bevor er es sich anders überlegt!'),
  j('swift_talla', 'swift', 'talla', 'valtheris', 1, 330, 'Laufschritt!', 'Früher bin ich durch ganz Valtheris gelaufen, bevor der Tee fertig war! Mal sehen, wie schnell ihr seid!'),
  j('swift_anselm', 'swift', 'guest_belfry', 'citadel', 2, 330, 'Bevor es läutet', 'Ich zähle die Schläge mit, wie früher im Turm. Seid zurück, bevor ich fertig bin. Ich zähle langsam, versprochen.'),
  j('elites_brannoc', 'elites', 'brannoc', null, 0, 5, 'Gutes Eisen', 'Die starken Gegner tragen das bessere Eisen. Davon brauche ich mehr. Ihr müsst nur mit ihnen fertig werden.'),
  j('elites_talla', 'elites', 'talla', 'ashlands', 1, 7, 'Nur die Besten', 'Schwache Gegner kann jeder! In den Aschelanden stehen die harten Brocken. Sucht euch die größten aus!'),
  j('elites_ragna', 'elites', 'guest_chainforge', 'citadel', 2, 8, 'Mein altes Werk', 'In der Zitadelle tragen einige noch Rüstungen aus meiner Schmiede. Bringt mir das Eisen zurück. Ich mache Pflüge daraus.'),
  j('patrol_jorid', 'patrol', 'guest_lodge', 'woods', 0, 3, 'Wir werden gesucht', 'Die Soldaten der Hauptleute suchen nach mir. Zeigt euch im Wald, dann laufen sie euch in die Arme und nicht mir.'),
  j('patrol_ragna', 'patrol', 'guest_chainforge', 'ashlands', 1, 4, 'Streit mit der Wache', 'An der alten Schmiede gehen wieder Soldaten Streife. Sie suchen Leute für eine neue Kette. Jagt sie fort, bitte.'),
  j('patrol_reesa', 'patrol', 'veyra', 'valtheris', 2, 5, 'Aufsehen erregen', 'Ich will ein paar Leute sicher durch Valtheris bringen. Dafür müssen alle Soldaten zu euch schauen. Aufsehen erregen könnt ihr doch gut, oder?'),
  j('standing_mirja', 'standing', 'guest_bath', 'woods', 0, 1, 'Keine blauen Flecken', 'Ich habe nur noch eine Salbe. Kommt also bitte möglichst heil zurück. Einmal hinfallen ist erlaubt.'),
  j('standing_maera', 'standing', 'maera', null, 1, 1, 'Eine ruhige Nacht', 'Jedes Mal, wenn einer von euch umfällt, wache ich auf. Bitte schenkt mir eine einzige ruhige Nacht.'),
  j('standing_reesa', 'standing', 'veyra', 'citadel', 2, 0, 'Alle auf den Beinen', 'Der Splitter holt euch zurück, wenn ihr fallt. Jedes Mal wird sein Licht dabei ein wenig müde. Kommt ihr einmal ohne ihn aus?'),
  j('pages_henrike', 'pages', 'guest_archive', 'valtheris', 0, 3, 'Fehlende Seiten', 'Im Katalog fehlen drei Seiten. Ich weiß sogar, welche! Sie müssen irgendwo in den Nebenräumen von Valtheris liegen.'),
  j('pages_ysolde', 'pages', 'ysolde', 'sanctum', 1, 3, 'Was das Orakel wusste', 'Das Orakel hat alles aufschreiben lassen, was es gesehen hat! Drei Seiten davon sind noch lesbar. Schaut bitte abseits der Wege nach!'),
  j('pages_anselm', 'pages', 'guest_belfry', 'frostcrown', 2, 3, 'Das alte Lied', 'In der Winterburg gab es ein Lied für die Glocken, drei Notenblätter lang. Ich würde es so gern noch einmal läuten.'),
  ...(LIGHT_READY ? [
    j('gather_tarik', 'gather', 'tarik', 'lightsands', 1, 5, 'Glas für den Hof', 'Für die Lampen rund um euren Hof brauche ich Glas aus der Wüste. Am Tag bin ich hier, und nachts sieht man es im Sand nicht. Sammelt ihr mir etwas?'),
    j('patrol_brannoc', 'patrol', 'brannoc', 'lightsands', 2, 5, 'Kasimirs letzte Leute', 'Kasimirs Soldaten suchen in der Wüste noch immer Eisen für eine neue Kette. Sorgt dafür, dass sie damit aufhören. Eisen braucht man für Pflüge.'),
    j('pages_ysolde_light', 'pages', 'ysolde', 'lightsands', 2, 3, 'Antworten aus dem Turm', 'Ich habe Karhaz’ Briefe an Nesrin, aber ihre Antworten fehlen mir! Drei Seiten davon hat der Wind in die Wüste geweht. Bitte schaut abseits der Wege nach!'),
  ] : []),
];
export const jobById = (id: string | undefined): JobDef | undefined => JOBS.find((d) => d.id === id);
/** Merker im Spielstand, sobald ein Auftrag das erste Mal erfüllt ist */ export const jobFlag = (id: string) => `job_${id}`;
/** Hängt der Auftrag schon? Gerettete geben Aufträge erst, wenn man sie kennt. */
export const jobOpen = (d: JobDef, has: (flag: string) => boolean, regions: readonly RegionId[]): boolean => d.tier <= boardTier(has) && (!d.region || regions.includes(d.region)) && (!(d.who.startsWith('guest_') || d.who === 'tarik') || has(`talk_${d.who}`));
export const jobPrice = (d: JobDef) => HUNT.jobs[d.tier]!;
/** Nur bekannte Kennungen: Die Wahl kommt aus Spielstand oder Netz. */
export const boardPick = (raw: BoardPick): BoardPick => ({ ...(raw.hunt === 'last_camp' || CAPTAIN_IDS.includes(raw.hunt!) ? { hunt: raw.hunt } : {}), ...(jobById(raw.job) ? { job: raw.job } : {}) });
