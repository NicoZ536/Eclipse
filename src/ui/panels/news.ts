import type { AppApi } from '../../contracts/app';
import type { ContentMark } from '../../contracts/release';
import { pageMark } from '../../pack/release/mark';
import { LATEST_NOTE, PATCH_NOTES, olderNotes, unreadNotes, type PatchNote } from '../../data/patchnotes';
import type { Ui, View } from '../core/ctx';
import { h } from '../core/dom';
import { btn, frame } from '../core/widgets';
import type { Page } from './settings/folio';
import '../styles/news.css';

const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
/** „2026-12-23“ → „23. Dezember 2026“, unabhängig von Zeitzone und Sprache des Geräts */
export const noteDate = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return `${d}. ${MONTHS[m! - 1]} ${y}`; };
const told = (nr: number) => String(nr).replace('.', ',');
/** Eine Testfassung trägt eine eigene hohe Nummer, damit ihre Neuigkeiten bei jedem Test erscheinen. Zu lesen ist, wozu sie gehört. */
export const noteTitle = (nr: number, mark: Pick<ContentMark, 'nr' | 'probe' | 'will'> | null = pageMark()) => (mark?.probe && mark.nr === nr && mark.will ? `Testfassung zu Update ${told(mark.will)}` : `Update ${told(nr)}`);
const article = (n: PatchNote) => h('article.news-note', h('header', h('h3', noteTitle(n.nr)), h('time', { datetime: n.date }, noteDate(n.date))), h('ul', n.lines.map((l) => h('li', l))));
/** `older` wählt aus den nachgeladenen Fassungen; bis sie da sind, steht darunter ein Hinweis */
function sheet(list: readonly PatchNote[], older?: (all: readonly PatchNote[]) => readonly PatchNote[]): HTMLElement {
  const el = h('div.news', list.map(article)); if (!older) return el;
  if (olderNotes.now) { el.append(...older(olderNotes.now).map(article)); return el; }
  const wait = h('p.news-wait', 'Ältere Updates werden geladen …'); el.append(wait);
  void olderNotes.whole().then((all) => wait.replaceWith(...older(all).map(article))); return el;
}

/** Seite in den Einstellungen: alle Patchnotes */
export const newsPage = (): Page => ({ el: sheet(PATCH_NOTES, (all) => all) });

/** Fenster nach einem Update: nur, was dazukam */
export function newsPanel(ui: Ui): View {
  const seen = ui.app.settings.notesSeen, list = unreadNotes(seen), before = PATCH_NOTES.at(-1)!.nr - 1; markNews(ui.app);
  const news = seen !== undefined && seen < before ? sheet(list, (all) => unreadNotes(seen, all)) : sheet(list.length ? list : PATCH_NOTES.slice(0, 1));
  return { el: frame(ui, { title: 'Das ist neu', icon: 'scroll', cls: 'news-window' }, [h('div.news-list.scroll', news), h('footer.news-foot', h('p', 'Alle Patchnotes findest du in den Einstellungen.'), btn(ui, 'Alles klar', () => ui.close(), { sound: false, tone: 'primary' }))]) };
}
const markNews = (app: Pick<AppApi, 'settings' | 'updateSettings'>) => { if (app.settings.notesSeen !== LATEST_NOTE) app.updateSettings((s) => { s.notesSeen = LATEST_NOTE; }, true); };

type Quiet = Pick<AppApi, 'screen' | 'session' | 'settings' | 'account' | 'system' | 'uiBusy'> & Partial<Pick<AppApi, 'prolog' | 'profile'>>;
/** Steht das Titelbild ruhig? Fenster gehen nur dort von selbst auf, nie über Film und Mission: nicht über einem anderen Fenster, nicht vor der Anmeldung (deren Stand weiß es besser) und nicht, während schon die nächste Fassung lädt. */
export const titleRests = (app: Quiet, renewing: boolean) =>
  app.screen === 'title' && !app.session && !app.prolog?.filming && app.account.state.status !== 'checking' && !app.account.state.choice && !renewing && !app.uiBusy?.() && !app.system.lost && !app.system.conflict && !app.system.recovered;
/** Dürfen die Patchnotes jetzt von selbst aufgehen? */
export const newsDue = (app: Quiet, renewing: boolean) => titleRests(app, renewing) && app.profile?.characters.length !== 0 /* wer noch nie gespielt hat, hat nichts verpasst */ && (app.settings.notesSeen ?? 0) < LATEST_NOTE;
/** Darf die Anleitung zum Einrichten von selbst aufgehen? Bei jedem Öffnen einmal, nach den Patchnotes; nicht, wenn sie abgewählt ist oder das Spiel schon als App läuft. */
export const installDue = (app: Quiet, renewing: boolean, o: { told: boolean; hidden: boolean; app: boolean }) => !o.told && !o.hidden && !o.app && titleRests(app, renewing) && !newsDue(app, renewing);
/** Öffnet nach einem Update die Patchnotes, sobald der Titel ruhig steht. */
export function followNews(ui: Ui) {
  let calm = 0;
  ui.app.on('frame', ({ dt }) => { if (!newsDue(ui.app, ui.root.classList.contains('renewing')) || ui.panel) { calm = 0; return; } if ((calm += dt) > 0.6) { calm = 0; ui.open('news'); } });
}
