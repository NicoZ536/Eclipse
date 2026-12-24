import type { AccountStatus } from '../../contracts/app';
import type { ClassId } from '../../contracts/ids';
import type { Ui, View } from '../core/ctx';
import { h, redraw, stencil } from '../core/dom';
import { btn, iconBtn } from '../core/widgets';
import { icon } from '../icons/icon';
import { swell } from '../icons/engraving';
import { Classes } from '../../sim/registry';
import { env, inIphoneTab, markTip, tipSeen, tipText, titleTip } from '../panels/settings/keep';
import { accessArea } from '../account/access';
import { followInvite } from '../social/link';
import { presentFriends, socialBadge } from '../social/logic';
import { NO_SERVER } from '../account/logic';

/** Wortmarke; die Linie darunter trägt das Leitmotiv, damit es auch vor der 3D-Szene erscheint. */
export const wordmark = () => h('div.wordmark', { 'aria-label': 'Rogue Duo: Eclipse', role: 'img' }, h('span.wm-top', 'Rogue Duo'), h('span.wm-main', 'Eclipse'), h('div.wm-rule', { html: sunMark() }));

// ---- Titelkupfer: verfinsterte Sonne über den Hügeln, Mittelpunkt der Sonne = (0, 0), Bildhöhe = 1000
const SUN = 150;
/** Schwarze Sonne als kleines Zeichen: Scheibe, Saum und wenige kräftige Strahlen. */
export function sunMark(): string {
  let d = ''; for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; d += stroke(a, 31, i % 2 ? 40 : 49, 3.6, 0.6); }
  return `<svg class="sun-mark" viewBox="-50 -50 100 100" aria-hidden="true"><path d="${d}"/><circle r="24.5"/></svg>`;
}
/** fester Pseudozufall, damit das Blatt immer gleich aussieht */
const rnd = (i: number) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const polar = (a: number, r: number): [number, number] => [Math.cos(a) * r, Math.sin(a) * r];
const stroke = (a: number, r0: number, r1: number, w0: number, w1: number) => swell(...polar(a, r0), ...polar(a, r1), w0, w1);

/** Strahlenkranz; `phase` 0/1 teilt ihn in zwei Lagen, die gegeneinander atmen. Kleine Fassungen brauchen wenige, kräftige Strahlen. */
function corona(phase: 0 | 1, n = 260, w = 1): string {
  let d = '';
  for (let i = phase; i < n; i += 2) {
    const a = (i / n) * Math.PI * 2, stream = Math.abs(Math.cos(a - 0.42)) ** 5, len = 34 + rnd(i) * 70 + stream * (90 + rnd(i + 900) * 190), r0 = SUN + 12 + rnd(i + 300) * 7;
    d += stroke(a, r0, r0 + len * 0.72, 3.1 * w, 1.1 * w); if (len > 70) d += stroke(a, r0 + len * 0.78, r0 + len, 1.2 * w, 0.2);
    if (i % 5 === phase) d += stroke(a + 0.006, r0 + len * 1.1, r0 + len * 1.55, 0.9 * w, 0.1);
  }
  return d;
}
/** Waagerechte Himmelslinien, die zum Licht hin dünner werden und davor abbrechen. */
function sky(): string {
  let d = '';
  for (let y = -470, i = 0; y < 330; y += 9.5, i++) {
    const free = Math.sqrt(Math.max(0, 285 ** 2 - y * y)) + 26 + rnd(i) * 46, w = 0.7 + Math.min(1.5, Math.abs(y) / 330);
    d += swell(-1650, y, -free, y, w + 1.1, 0.15) + swell(free + rnd(i + 50) * 30, y, 1650, y, 0.15, w + 1.1);
  }
  return d;
}
/** Kugelschraffur des Mondes: Bögen, die zur Nachtseite kräftiger werden. */
function moon(): string {
  let d = '';
  for (let i = 1; i < 21; i++) {
    const y = -SUN + i * 14.3, half = Math.sqrt(Math.max(0, (SUN - 7) ** 2 - y * y)), sag = 15 * Math.sin((i / 21) * Math.PI), w = 0.5 + (i / 21) * 1.9;
    let px = -half, py = y; for (let k = 1; k <= 8; k++) { const t = k / 8, x = -half + t * half * (1.05 + rnd(i) * 0.3), yy = y + Math.sin(Math.min(1, t) * Math.PI * 0.5) * sag; d += swell(px, py, x, yy, w * (1 - (k - 1) / 8), w * (1 - t)); px = x; py = yy; }
  }
  return d;
}
const ridgeY = (x: number, k: number) => 236 + k * 74 + Math.sin(x / 210 + k * 2.1) * 20 + Math.sin(x / 74 + k * 5) * 7 - Math.exp(-((x - 40) ** 2) / 26000) * (k === 1 ? 62 : 0) + (rnd(Math.round(x / 9) + k * 70) - 0.5) * 5;
/** Höhenzug: dunkle Fläche, helle Kammlinie und Hangschraffur. */
function ridge(k: number): string {
  let edge = '', hatch = '';
  for (let x = -1650; x <= 1650; x += 15) edge += `${edge ? 'L' : 'M'}${x} ${ridgeY(x, k).toFixed(1)}`;
  for (let x = -1650, i = 0; x <= 1650; x += 9 + k * 2, i++) {
    const y = ridgeY(x, k), lean = 9 + Math.cos(x / 210 + k * 2.1) * 16, len = 14 + rnd(i + k * 400) * (28 + k * 16), near = 1 - Math.min(1, Math.abs(x) / 900);
    hatch += swell(x, y + 3, x - lean, y + 3 + len, 1.5 + near * 1.5, 0.2); if (i % 3 === 0) hatch += swell(x - lean * 1.5, y + len + 12, x - lean * 2.6, y + len * 1.9 + 18, 1.1, 0.2);
  }
  return `<path class="ta-land" d="${edge}L1650 900H-1650Z"/><path class="ta-hatch" d="${hatch}"/><path class="ta-ridge" d="${edge}"/>`;
}
/** Zwei Wanderer: links der Wächter mit aufgestütztem Großschwert, rechts der Schatten mit Klingen. */
const WANDERERS = `<g class="ta-figure" transform="translate(-6 0)"><path d="M-9-79-7-95 0-101 7-95 9-79 21-75 23-62 19-58C26-36 33-18 44 1 30-4 18-1 8 3L5-14 1 2H-11L-12-8-16 2C-19-18-21-40-19-58L-24-62-21-75Z"/><path d="M-35-78h4v18h9v4h-8L-31-2-33 5-35-2-36-56h-8v-4h9Z"/></g>
<g class="ta-figure" transform="translate(66 7) scale(.92)"><path d="M2-94C-10-88-12-76-9-68L-17-61C-19-42-20-20-28 2-17-2-9-1-2 2L4-10 9 2 20 0C16-18 17-42 14-61L10-68C13-78 11-88 2-94Z"/><path d="M-22-44-41-24-43-19-38-21-19-41ZM17-42 36-23 39-18 33-20 14-39Z"/></g>`;
const RIM = '<path class="ta-rim soft" d="M7-95 0-101-7-95-9-79-21-75-24-62-19-58C-21-40-19-18-16 2M-35-78V-60H-44M-35-2-36-56" transform="translate(-6 0)"/><path class="ta-rim soft" d="M2-94C-10-88-12-76-9-68L-17-61C-19-42-20-20-28 2M-19-41-38-21" transform="translate(66 7) scale(.92)"/><path class="ta-rim" d="M7-95 9-79 21-75 23-62 19-58C26-36 33-18 44 1" transform="translate(-6 0)"/><path class="ta-rim" d="M2-94C11-88 13-78 10-68L14-61C17-42 16-18 20 0" transform="translate(66 7) scale(.92)"/>';
/** Verfinsterte Scheibe mit Lichtsaum und „Diamantring“; auch Emblem von Ergebnis. */
const LIMB = `M0 ${-SUN - 7}A${SUN + 7} ${SUN + 7} 0 1 1 0 ${SUN + 7} ${SUN + 7} ${SUN + 7} 0 1 1 0 ${-SUN - 7}ZM-4 ${-SUN + 5}A${SUN - 1} ${SUN - 1} 0 1 0 -4 ${SUN + 3} ${SUN - 1} ${SUN - 1} 0 1 0 -4 ${-SUN + 5}Z`;
const BEAD = `<g class="ta-bead" transform="translate(${polar(-0.78, SUN).map((v) => v.toFixed(1)).join(' ')}) rotate(12)"><path d="M0-74C4-12 12-4 74 0 12 4 4 12 0 74-4 12-12 4-74 0-12-4-4-12 0-74Z"/><circle r="11"/></g>`;
const disc = () => `<circle class="ta-moon" r="${SUN}"/><path class="ta-crater" d="${moon()}"/><path class="ta-limb" d="${LIMB}"/>${BEAD}`;
const layer = (cls: string, body: string) => `<svg class="${cls}" viewBox="-500 -500 1000 1000" aria-hidden="true">${body}</svg>`;

let sheet = '';
/** Ganzes Titelblatt. Jede bewegte Lage ist ein eigenes SVG und ändert nur die Deckkraft (billig auf dem Telefon). */
export function titleArt(): HTMLElement {
  sheet ||= layer('ta-sky', `<path d="${sky()}"/>`) + layer('ta-rays a', `<path d="${corona(0)}"/>`) + layer('ta-rays b', `<path d="${corona(1)}"/>`) + layer('ta-disc', disc())
    + layer('ta-ground', ridge(0) + ridge(1) + `<g transform="translate(8 ${(ridgeY(30, 1) + 7).toFixed(1)}) scale(1.42)">${WANDERERS}${RIM}</g>` + ridge(2));
  return h('div.title-art', { html: sheet, 'aria-hidden': 'true' });
}
export function eclipseEmblem(cls = ''): HTMLElement {
  const drawn = stencil('emblem', () => layer('ta-rays a', `<path d="${corona(0, 88, 2.4)}"/>`) + layer('ta-rays b', `<path d="${corona(1, 88, 2.4)}"/>`) + layer('ta-disc', disc()));
  return h('div.eclipse-emblem', { class: cls, 'aria-hidden': 'true' }, [...drawn.childNodes]);
}

// ---- Einträge des Menüs (reine Logik, geprüft in tests/ui.menu.test.ts)
export type EntryId = 'invite' | 'resume' | 'new' | 'friends' | 'load' | 'heroes' | 'settings' | 'guide';
/** `hero`: Name des Wanderers vor `sub`; nur er darf bei Platzmangel gekürzt werden */
export interface Entry { id: EntryId; label: string; glyph: string; sub: string; hero?: string; main?: boolean; closed?: boolean; /** wartet auf dich */ count?: number }
export interface MenuState { hero: { name: string; classId: ClassId; level: number } | null; count: number; invite: string | null; status: AccountStatus; /** vom Home-Bildschirm gestartet */ app: boolean; /** Freunde, die gerade da sind */ present?: number; /** Anfragen, Einladungen, Ungelesenes */ waiting?: number }
/** Oben stehen immer zwei oder drei Einträge, unten eine Zeile mit zwei oder drei: So bleibt der Aufbau in jeder Lage derselbe. */
export function menuEntries(s: MenuState): { big: Entry[]; small: Entry[] } {
  const closed = s.status === 'unavailable', invited = !!s.invite && !closed, c = s.hero, big: Entry[] = [], small: Entry[] = [];
  if (invited) big.push({ id: 'invite', label: 'Einladung annehmen', glyph: 'duo', sub: s.count ? 'Ein Freund wartet auf dich' : 'Erstelle deinen ersten Wanderer', main: true });
  if (c) big.push({ id: 'resume', label: 'Fortsetzen', glyph: 'campfire', hero: c.name, sub: `${(Classes.find(c.classId)?.name ?? '').replace(/^(Der|Die|Das) /, '')} · Level\u00a0${c.level}`, main: !invited });
  big.push({ id: 'new', label: 'Neues Spiel', glyph: 'star', sub: s.count ? 'Eigener Spielstand, alles von vorn' : 'Erstelle deinen ersten Wanderer', main: !c && !invited });
  if (!invited) big.push({ id: 'friends', label: 'Freunde', glyph: 'duo', sub: closed ? NO_SERVER : s.waiting ? 'Es gibt Neues für dich' : s.present ? `${s.present} ${s.present === 1 ? 'Freund ist' : 'Freunde sind'} da` : 'Einladen und zusammen spielen', closed, count: s.waiting });
  // Die App vom Home-Bildschirm beginnt mit leerem Speicher, auch wenn in Safari schon ein Wanderer wartet.
  if (s.app && !s.count) big.push({ id: 'load', label: 'Spielstand laden', glyph: 'save', sub: 'Kopierten Stand aus Safari einfügen' });
  if (s.count) small.push({ id: 'heroes', label: 'Spielstände', glyph: 'character', sub: '' });
  small.push({ id: 'settings', label: 'Einstellungen', glyph: 'gear', sub: '' }, { id: 'guide', label: 'Wegweiser', glyph: 'book', sub: '' });
  return { big, small };
}

/** Ab so vielen Zeichenaufrufen steht hinter dem Menü eine echte 3D-Szene; dann räumt das Titelkupfer die Bühne. */
const SCENE_CALLS = 6;
/** Von Hand weggetippt: Bis zum nächsten Start erscheint kein weiterer Hinweis. An derselben Stelle sähe er aus wie ein Kreuz ohne Wirkung. */
let tipsClosed = false;
/** Erst so lange sichtbar gilt der Hinweis beim Weitergehen als gelesen; beim Start führt der Weg oft sofort ins Spiel zurück. */
const TIP_READ_MS = 1500;

/** Zugang, Wortmarke und Hinweis behalten ihr Element; nur das Menü wird neu gezeichnet, und auch das nur, wenn sich etwas darin ändert. */
export function titleScreen(ui: Ui): View {
  const { app } = ui, access = accessArea(ui), nav = h('nav.menu', { 'aria-label': 'Hauptmenü' }), slot = h('div.title-slot'), here = env();
  const el = h('div.screen.title', titleArt(), h('div.title-body', access.el, h('div.title-mark', wordmark()), nav, slot)); let seen = 0;
  ui.render.setBackdrop({ kind: 'title' }); if (!app.invite) app.prolog?.prepare(); // angefangener Wanderer: Der Film steht bereit, wenn er weiterspielt
  const act: Record<EntryId, () => void> = {
    /** Mit Einladung: Wer noch keinen Wanderer hat, erstellt erst einen; danach löst jene Ansicht den Link ein. */
    invite: () => (app.profile.characters.length ? void followInvite(ui) : app.go('create')), friends: () => ui.open('friends'),
    resume: () => app.setOut(), new: () => app.go('create'), load: () => ui.open('settings', 'save'), heroes: () => app.go('select'), settings: () => ui.open('settings'), guide: () => ui.open('guide'),
  };
  const entry = (e: Entry) => h('button.menu-entry', { type: 'button', class: `${e.main ? 'main' : ''}${e.closed ? ' acc-locked' : ''}`, disabled: e.closed, 'data-autofocus': !!e.main, 'data-fk': e.label, onclick: () => { ui.click(); act[e.id](); } },
    icon(e.glyph), h('span', h('b', e.label), e.hero ? h('small.menu-hero', h('span', e.hero), h('span', `\u00a0· ${e.sub}`)) : e.sub ? h('small', e.sub) : null), e.count ? h('b.badge', { 'aria-label': `${e.count} neu` }, e.count > 99 ? '99' : e.count) : null);
  // ---- Einmaliger Hinweis: Er gilt als gelesen, sobald er weggetippt oder das Titelblatt verlassen wird.
  let tip: ReturnType<typeof titleTip> = null, tipKey = '', gone = false, tipAt = 0;
  const drawTip = () => {
    const status = app.account.state.status, next = gone || tipsClosed ? null : titleTip({ iphoneTab: inIphoneTab(here), tall: ui.phone && ui.portrait && ui.input.touch, hints: app.settings.hints !== false, seen: (id) => tipSeen(app, id), status });
    const text = next ? tipText(next, status, !!app.character) : null, key = JSON.stringify([next, text]); if (key === tipKey) return; const was = tip; tipKey = key; tip = next; if (was !== next) tipAt = performance.now();
    if (was === 'tip_turn' && next !== was) markTip(app, was); // gedreht: erledigt
    slot.replaceChildren(...(!next || !text ? [] : [h('aside.title-tip', { class: next, role: 'note' }, icon(next === 'tip_turn' ? 'refresh' : 'share'), h('p', text.lines.map((l) => h('span', l))),
      text.copy ? btn(ui, 'Stand kopieren', () => void ui.copy(app.exportSave(), 'Spielstand kopiert.'), { icon: 'copy', cls: 'quiet' }) : null, iconBtn(ui, 'close', 'Hinweis schließen', () => { tipsClosed = true; if (tip) markTip(app, tip); drawTip(); }))]));
  };
  let drawn = '';
  const draw = () => {
    drawTip(); const c = app.character, m = menuEntries({ hero: c && { name: c.name, classId: c.classId, level: c.level }, count: app.profile.characters.length, invite: app.invite, status: app.account.state.status, app: here.app, present: presentFriends(app.social.state.friends), waiting: socialBadge(app.social) }), key = JSON.stringify(m); if (key === drawn) return; drawn = key;
    redraw(nav, [...m.big.map(entry), h('div.menu-minor', m.small.map(entry))]);
  };
  draw(); const offSocial = app.social.on('change', draw);
  return {
    el, update: () => { draw(); access.update(); }, back: () => true,
    dispose: () => { gone = true; access.dispose(); offSocial(); if (tip && performance.now() - tipAt > TIP_READ_MS) markTip(app, tip); },
    frame: () => { if (seen < 0) return; seen = ui.render.perf.drawCalls >= SCENE_CALLS ? seen + 1 : 0; if (seen > 20) { seen = -1; el.classList.add('has-scene'); } },
  };
}
