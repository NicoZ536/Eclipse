/** Anleitungen je Gerät und Browser, reine Daten. Quellen und Stand der Menünamen: docs/befunde/fassung58-installieren.md */
import type { Browser, Device, Place } from '../../../app/install';
import type { ArtId } from './art';

export interface Step { art: ArtId; text: string }
export interface Recipe {
  /** Überschrift des Fensters */ title: string; /** Was man davon hat, ein Satz */ lead: string; steps: Step[]; /** Zusatz, wenn etwas anders aussieht oder nicht geht */ note?: string;
  /** Dort beginnt das Spiel mit eigenem Speicher */ moves: boolean; /** Der Weg führt über einen anderen Browser: Adresse zum Mitnehmen anbieten */ link?: boolean;
}
const TITLE: Record<Device, string> = { iphone: 'Auf den Home-Bildschirm', ipad: 'Auf den Home-Bildschirm', android: 'Auf den Startbildschirm', windows: 'Auf den Desktop', mac: 'Als App auf den Mac', linux: 'Als App einrichten', chromeos: 'Als App einrichten', other: 'Als App einrichten' };
const PHONE = 'Als App startet Eclipse mit einem Tipp und im Vollbild.', DESK = 'Als App startet Eclipse mit einem Klick und in einem eigenen Fenster.';
const step = (art: ArtId, text: string): Step => ({ art, text });
const ADD = step('plus', 'Tippe auf „Hinzufügen“.'), HOME = 'Tippe auf „Zum Home-Bildschirm“. Siehst du das nicht, tippe erst auf „Mehr anzeigen“.', APPLE_ELSE = 'Findest du den Eintrag nicht, öffne das Spiel in Safari.';

/** iPhone und iPad */
function apple(p: Place): Pick<Recipe, 'steps' | 'note' | 'link'> {
  const pad = p.device === 'ipad';
  switch (p.browser) {
    case 'safari': // Mit iOS 26 zog „Teilen“ auf dem iPhone in das Menü neben der Adressleiste, je nach eingestelltem Tab-Layout.
      if (p.version && p.version < 26) return { steps: [step('share', pad ? 'Tippe oben auf das Teilen-Symbol.' : 'Tippe unten auf das Teilen-Symbol.'), step('home', 'Scrolle nach unten und tippe auf „Zum Home-Bildschirm“.'), step('plus', 'Tippe oben rechts auf „Hinzufügen“.')] };
      return { steps: [pad ? step('share', 'Tippe oben auf das Teilen-Symbol.') : step('dots', 'Tippe neben der Adresse auf die drei Punkte und dann auf „Teilen“.'), step('home', 'Tippe auf „Mehr anzeigen“ und dann auf „Zum Home-Bildschirm“.'), step('plus', 'Lass „Als Web-App öffnen“ an und tippe auf „Hinzufügen“.')], note: pad ? undefined : 'Siehst du das Teilen-Symbol schon in der Leiste, tippe gleich darauf.' };
    case 'chrome': return { steps: [step('share', 'Tippe rechts in der Adressleiste auf das Teilen-Symbol.'), step('home', HOME), ADD], note: 'In Chrome kann der Eintrag auch „Zum Startbildschirm hinzufügen“ heißen.' };
    case 'firefox': return { steps: [step('share', 'Tippe in der Adressleiste auf das Teilen-Symbol.'), step('home', HOME), ADD], note: APPLE_ELSE };
    case 'embedded': return outside(p, 'Safari');
    default: return { steps: [step('share', 'Öffne das Menü deines Browsers und tippe auf „Teilen“.'), step('home', HOME), ADD], note: APPLE_ELSE };
  }
}
/** Aus der Ansicht einer App in den richtigen Browser */
const outside = (p: Place, to: string): Pick<Recipe, 'steps' | 'note' | 'link'> => ({ link: true, steps: [step('dots', `Suche das Menü ${p.host ? `von ${p.host}` : 'der App'}, meist drei Punkte am Rand.`), step('compass', `Wähle „Im Browser öffnen“ oder „In ${to} öffnen“.`), step('home', 'Dort zeigt dir das Spiel, wie es weitergeht.')], note: `Gibt es den Eintrag nicht, kopiere die Adresse und füge sie in ${to} ein.` });

function android(p: Place): Pick<Recipe, 'steps' | 'note' | 'link'> {
  const dots = step('dotsV', 'Tippe neben der Adresse auf die drei Punkte.');
  switch (p.browser) {
    case 'chrome': return { steps: [dots, step('home', 'Tippe auf „Installieren und Verknüpfung erstellen“.'), step('phone', 'Tippe auf „Installieren“.')], note: 'In manchen Fassungen heißt der Eintrag „Zum Startbildschirm hinzufügen“.' };
    case 'edge': return { steps: [step('lines', 'Tippe unten auf das Menü mit den drei Strichen.'), step('home', 'Tippe auf „Zum Smartphone hinzufügen“.'), step('plus', 'Bestätige mit „Installieren“ oder „Hinzufügen“.')], note: 'Je nach Fassung heißt der Eintrag „Zum Telefon hinzufügen“ oder „Zum Startbildschirm hinzufügen“.' };
    case 'firefox': return { steps: [step('dotsV', 'Tippe auf das Menü mit den drei Punkten.'), step('home', 'Tippe auf „Installieren“ oder „Zum Startbildschirm hinzufügen“.'), step('plus', 'Bestätige mit „Hinzufügen“.')], note: '„Zu Verknüpfungen hinzufügen“ ist etwas anderes: Das bleibt in Firefox.' };
    case 'samsung': return { steps: [step('lines', 'Tippe unten rechts auf die drei Striche.'), step('home', 'Tippe auf „Seite hinzufügen zu“ und dann auf „Startbildschirm“.'), ADD], note: 'Steht im Menü schon „Installieren“, nimm das.' };
    case 'opera': return { steps: [step('dotsV', 'Tippe auf das Menü mit den drei Punkten.'), step('home', 'Tippe auf „Hinzufügen zu“ und dann auf „Startbildschirm“.'), ADD] };
    case 'brave': return { steps: [step('dotsV', 'Tippe auf das Menü mit den drei Punkten.'), step('home', 'Tippe auf „Zum Startbildschirm hinzufügen“ oder „App installieren“.'), step('phone', 'Bestätige mit „Installieren“ oder „Hinzufügen“.')] };
    case 'embedded': return outside(p, 'Chrome');
    default: return { steps: [step('dotsV', 'Öffne das Menü deines Browsers.'), step('home', 'Suche „Installieren“ oder „Zum Startbildschirm hinzufügen“.'), step('plus', 'Bestätige mit „Hinzufügen“ oder „Installieren“.')], note: 'Fehlt der Eintrag, öffne das Spiel in Chrome.' };
  }
}

const DRAG = [step('window', 'Mach das Fenster kleiner, damit du den Desktop siehst.'), step('lock', 'Greife das Schloss links neben der Adresse mit der Maus.'), step('desktop', 'Zieh es auf den Desktop und lass los.')];
const elsewhere = (names: string): Step[] => [step('copy', 'Kopiere die Adresse des Spiels.'), step('compass', `Öffne sie in ${names}.`), step('install', 'Dort zeigt dir das Spiel, wie es weitergeht.')];
const other = (device: Device) => (device === 'windows' ? 'Edge oder Chrome' : device === 'mac' ? 'Safari oder Chrome' : 'Chrome');
/** Wo das Spiel danach steht */ const PLACE: Partial<Record<Device, string>> = { windows: 'Du findest Eclipse danach im Startmenü und meist auch auf dem Desktop.', mac: 'Du findest Eclipse danach bei deinen Programmen.', linux: 'Du findest Eclipse danach bei deinen Programmen.', chromeos: 'Du findest Eclipse danach im Launcher.' };

function desk(p: Place): Pick<Recipe, 'steps' | 'note' | 'link'> & { title?: string; lead?: string; moves?: boolean } {
  const { device: d, version: v } = p;
  switch (p.browser) {
    case 'chrome': return { steps: [step('install', 'Klicke rechts in der Adressleiste auf das Symbol zum Installieren.'), step('dotsV', 'Fehlt es: Drei-Punkte-Menü, „Streamen, speichern und teilen“, dann „… installieren“.'), step('check', 'Bestätige mit „Installieren“.')], note: PLACE[d] };
    case 'edge': return { steps: [step('install', 'Klicke rechts in der Adressleiste auf das Symbol zum Installieren.'), step('dots', 'Fehlt es: Drei-Punkte-Menü, „Weitere Tools“, „Apps“, „Diese Website als App installieren“.'), step('check', 'Bestätige mit „Installieren“.')], note: PLACE[d] };
    case 'brave': return { steps: [step('install', 'Klicke rechts in der Adressleiste auf das Symbol zum Installieren.'), step('lines', 'Fehlt es, suche im Menü von Brave den Eintrag „… installieren“.'), step('check', 'Bestätige mit „Installieren“.')], note: PLACE[d] };
    case 'safari': // „Zum Dock hinzufügen“ gibt es ab macOS 14 mit Safari 17
      if (v && v < 17) return { steps: elsewhere('Chrome oder Edge'), link: true, moves: true, lead: 'Safari kann das erst ab macOS 14. Bis dahin hilft ein anderer Browser.' };
      return { steps: [step('menubar', 'Klicke oben in der Menüleiste auf „Ablage“.'), step('dock', 'Wähle „Zum Dock hinzufügen“.'), step('plus', 'Klicke auf „Hinzufügen“.')], note: 'Das geht ab macOS 14.', moves: true };
    case 'firefox':
      if (d === 'windows' && (!v || v >= 143)) return { title: 'In die Taskleiste', steps: [step('webapp', 'Klicke rechts in der Adressleiste auf das Symbol für Web-Apps.'), step('taskbar', 'Erlaube, dass Eclipse an die Taskleiste kommt.'), step('check', 'Fertig: Eclipse steht in der Taskleiste und im Startmenü.')], note: 'Das Symbol fehlt in privaten Fenstern und in Firefox aus dem Microsoft Store vor Fassung 150.' };
      return { title: TITLE.windows, steps: DRAG, lead: d === 'windows' ? 'Dein Firefox kann noch keine Apps einrichten. Eine Verknüpfung auf dem Desktop geht trotzdem.' : 'Firefox kann hier keine Apps einrichten. Eine Verknüpfung auf dem Desktop geht trotzdem.', note: `Als richtige App läuft Eclipse mit ${other(d)}.` };
    case 'opera': return { steps: elsewhere(other(d)), link: true, moves: true, lead: `Opera richtet am Computer keine Apps ein. Mit ${other(d)} geht es.` };
    case 'embedded': return { ...outside(p, other(d)), moves: true };
    default: return { steps: [step('install', 'Suche in der Adressleiste ein Symbol zum Installieren.'), step('dots', 'Fehlt es, suche im Menü nach „App installieren“.'), step('check', 'Bestätige mit „Installieren“.')], note: `Kennt dein Browser das nicht, öffne das Spiel in ${other(d)}.` };
  }
}

export function recipe(p: Place): Recipe {
  if (p.browser === 'embedded') { const mobile = p.device === 'iphone' || p.device === 'ipad' || p.device === 'android'; const r = p.device === 'android' ? android(p) : mobile ? apple(p) : desk(p); return { title: 'Erst in den Browser', lead: `${p.host ? `Du bist gerade in ${p.host}` : 'Du bist gerade in einer anderen App'}. Von dort lässt sich Eclipse nicht einrichten.`, moves: true, ...r }; }
  if (p.device === 'iphone' || p.device === 'ipad') return { title: TITLE[p.device], lead: PHONE, moves: true, ...apple(p) };
  if (p.device === 'android') return { title: TITLE.android, lead: PHONE, moves: false, ...android(p) };
  return { title: TITLE[p.device], lead: DESK, moves: false, ...desk(p) };
}

// ---- Auswahl in den Einstellungen
export const DEVICES: { id: Device; label: string }[] = [{ id: 'iphone', label: 'iPhone' }, { id: 'ipad', label: 'iPad' }, { id: 'android', label: 'Android' }, { id: 'windows', label: 'Windows' }, { id: 'mac', label: 'Mac' }, { id: 'linux', label: 'Linux' }, { id: 'chromeos', label: 'Chromebook' }];
export const BROWSER: Record<Browser, string> = { safari: 'Safari', chrome: 'Chrome', edge: 'Edge', firefox: 'Firefox', samsung: 'Samsung Internet', opera: 'Opera', brave: 'Brave', embedded: 'In einer App', other: 'Anderer' };
export const browsersOf = (d: Device): Browser[] => (d === 'iphone' || d === 'ipad' ? ['safari', 'chrome', 'edge', 'firefox', 'opera', 'brave', 'embedded', 'other'] : d === 'android' ? ['chrome', 'samsung', 'edge', 'firefox', 'opera', 'brave', 'embedded', 'other'] : d === 'mac' ? ['safari', 'chrome', 'edge', 'firefox', 'opera', 'brave', 'other'] : d === 'chromeos' ? ['chrome', 'other'] : ['chrome', 'edge', 'firefox', 'opera', 'brave', 'other']);
export const placeName = (p: Place) => { const d = DEVICES.find((x) => x.id === p.device)?.label ?? 'Unbekanntes Gerät'; return p.browser === 'embedded' ? `${d}, geöffnet in ${p.host ?? 'einer App'}` : p.browser === 'other' ? d : `${d} mit ${BROWSER[p.browser]}`; };

/** Was mit dem Spielstand geschieht, wo die App einen eigenen Speicher hat. `copy`: Der Stand liegt nur hier und muss mit. */
export function moveNote(status: string, hero: boolean): { text: string; copy: boolean } {
  const own = 'Dort hat das Spiel einen eigenen Speicher.';
  if (status === 'active') return { text: `${own} Melde dich dort einmal an, dann ist dein Stand da.`, copy: false };
  if (!hero) return { text: `${own} Fang am besten gleich dort an.`, copy: false };
  return { text: status === 'unavailable' ? `${own} Kopiere vorher deinen Stand und füge ihn dort unter „Spielstand laden“ ein.` : `${own} Kopiere vorher deinen Stand und füge ihn dort unter „Spielstand laden“ ein, oder melde dich jetzt an.`, copy: true };
}
