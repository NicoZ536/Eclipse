/** Einstellungen, Reiter „Konto“: Abgleich in Worten, Zugang, Geräte und ältere Stände. */
import type { AccountResult } from '../../contracts/app';
import type { DeviceInfo, SaveVersion } from '../../contracts/net';
import type { Ui } from '../core/ctx';
import { h, setText, type Child } from '../core/dom';
import { loadLine, loadRing } from '../core/ring';
import { btn } from '../core/widgets';
import { icon } from '../icons/icon';
import { heading } from '../panels/settings/fields';
import type { Page } from '../panels/settings/folio';
import { ago, heroLine, NO_SERVER, shownSync, SYNC_SIGN, syncText, versionNote } from './logic';
import { desk } from './desk';
import { stayGuest } from './access';
import { keepFocus, toTop } from './focus';
import { saveFile } from './code';
import { deleteSheet, newCodeSheet, passwordSheet } from './secure';

export function accountPage(ui: Ui): Page {
  const { app } = ui, host = h('div.acc-page'); let live: Active | null = null, drawn = '';
  const draw = () => {
    const s = app.account.state, key = [s.status, s.name, s.registration, !!app.session].join('|'); if (key === drawn) return void live?.sync(); drawn = key; live?.dispose();
    live = s.status === 'active' ? active(ui) : null; const el = live?.el ?? away(ui); keepFocus(ui, host, () => host.replaceChildren(el));
  };
  draw(); let t = 0; return { el: host, sync: draw, frame: (dt) => { if ((t += dt) > 5) { t = 0; live?.tick(); } }, dispose: () => live?.dispose() };
}

/** Ohne offenes Konto */
function away(ui: Ui): HTMLElement {
  const s = ui.app.account.state, box = (title: string, text: Child, act?: Child) => h('section.acc-away', icon('character'), h('h3', title), h('p', text), act);
  const go = () => btn(ui, 'Anmelden', () => void desk(ui).signIn(), { tone: 'primary', fk: 'acc-signin' });
  if (s.status === 'checking') return box('Konto', loadLine('Konto wird geprüft …')); if (s.status === 'unavailable') return box('Konto', `${NO_SERVER} Dein Stand bleibt auf diesem Gerät.`);
  if (s.status === 'expired') return box('Deine Anmeldung ist abgelaufen', 'Dein Spielstand liegt auf diesem Gerät. Melde dich an, damit er wieder in deinem Konto gesichert wird.', h('div.acc-ways', go(), ui.app.account.playAsGuest ? btn(ui, 'Ohne Konto weiterspielen', () => void stayGuest(ui), { tone: 'ghost', fk: 'acc-guest' }) : null));
  return box('Du spielst ohne Konto', 'Dein Spielstand liegt nur auf diesem Gerät. Mit einem Konto ist er auf dem Server gesichert und du kannst mit anderen spielen. Name und Passwort reichen.', ui.app.session ? h('p.dim', 'Geh zuerst zum Titel zurück, dort kannst du dich anmelden.') : go());
}

type Row = { b: string; small: Child; side?: Child; own?: boolean };
/** Liste, die der Server füllt: lädt, zeigt, nennt den Fehler und lässt es erneut versuchen. Bis zur Antwort bleibt stehen, was da war. */
function shelf<T>(ui: Ui, label: string, none: string, ask: () => Promise<AccountResult<T>>, rows: (r: T) => Row[]) {
  const el = h('ul.acc-list', { 'aria-label': label, 'aria-live': 'polite' }, h('li.dim', loadLine('Wird geladen …'))); let turn = 0, last: T | null = null;
  const put = (...l: HTMLElement[]) => keepFocus(ui, el, () => el.replaceChildren(...l));
  /** aus der letzten Antwort neu zeichnen */
  const redraw = () => { if (last) { const list = rows(last); put(...(list.length ? list.map((x) => h('li', { class: x.own ? 'own' : '' }, h('div', h('b', x.b), h('small', x.small)), x.side)) : [h('li.dim', none)])); } };
  /** `quiet` = von selbst aufgefrischt: Ein Fehlschlag lässt die alten Zeilen stehen. */
  const load = async (quiet = false) => {
    const mine = ++turn, r = await ask().catch(() => ({ ok: false as const, message: 'Das ließ sich gerade nicht laden.' })); if (mine !== turn || (!r.ok && quiet && last)) return;
    if (r.ok) { last = r as T; redraw(); return el.removeAttribute('aria-live'); }
    last = null; const again = task(ui, 'Erneut', 'Wird geladen …', 'refresh', () => load(), { fk: 'acc-again-' + label }); put(h('li.acc-fail', h('div', r.message), again));
  };
  return { el, load, redraw };
}
/** Knopf, der auf den Server wartet: gesperrt und mit eigener Beschriftung, bis die Antwort da ist. */
function task(ui: Ui, label: string, busy: string, glyph: string, run: () => Promise<unknown>, o: { fk?: string; disabled?: boolean } = {}) {
  let on = false; const b = btn(ui, label, () => { if (on) return; on = true; const t = b.querySelector('span')!, sign = b.firstElementChild!, ring = loadRing(); sign.replaceWith(ring); t.textContent = busy; b.setAttribute('aria-disabled', 'true'); b.toggleAttribute('data-off', true); void run().finally(() => { on = false; ring.replaceWith(sign); t.textContent = label; b.removeAttribute('aria-disabled'); b.removeAttribute('data-off'); }); }, { icon: glyph, tone: 'quiet', ...o }); return b;
}
/** Nach einem Abgleich ändern sich die Fassungen auf dem Server; in Gesellschaft geschieht das jede Sekunde. */
const FRESH_MS = 800, FRESH_GAP_MS = 5000;

interface Active { el: HTMLElement; sync(): void; tick(): void; dispose(): void }
function active(ui: Ui): Active {
  const { app } = ui, { account } = app, name = account.state.name ?? '', word = h('p.acc-word', { role: 'status' }), sign = h('i.acc-sync'), acts = h('div.acc-acts'); let shown = '', open = !!account.state.choice, synced = account.state.syncedAt;
  const refuse = (r: { message: string }) => { ui.audio.ui('error'); ui.toast(r.message, 'bad'); };
  const plain = (label: string, glyph: string, fk: string, fn: () => void) => btn(ui, label, fn, { icon: glyph, tone: 'quiet', fk });

  // ---- Kopf: wie steht es um den Stand?
  const syncNow = () => task(ui, 'Jetzt sichern', 'Wird gesichert …', 'refresh', async () => { const r = await account.syncNow(); if (!r.ok) refuse(r); else ui.toast('Gesichert.', 'good'); }, { fk: 'acc-sync' });
  const exportFile = () => plain('Als Datei sichern', 'save', 'acc-export', () => { const d = new Date(); void saveFile(`rogue-duo-eclipse-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.txt`, app.exportSave()).then((ok) => { if (ok) ui.toast('Spielstand als Datei gesichert.', 'good'); }); });
  const inWorld = 'Geh dafür zuerst zum Titel zurück.';
  const decide = () => (app.session ? h('small.dim', inWorld) : btn(ui, 'Entscheiden', () => void desk(ui).decide(), { icon: 'swap', tone: 'primary', cls: 'quiet', fk: 'acc-decide' }));
  const tick = () => { const s = account.state; setText(word, s.choice && s.choice.kind !== 'conflict' ? 'Ein Stand wartet auf deine Entscheidung.' : syncText({ sync: shownSync(s), syncedAt: s.syncedAt }, Date.now())); };
  const sync = () => {
    tick(); const c = !!account.state.choice, at = account.state.syncedAt; if (c !== open || at !== synced) fresh(c !== open && !c ? 0 : FRESH_GAP_MS); synced = at; if (c !== open) { open = c; first.hidden = !c; versions.redraw(); }
    const s = shownSync(account.state); if (s === shown) return; shown = s; sign.className = `acc-sync ${SYNC_SIGN[s].tone}`; sign.replaceChildren(icon(SYNC_SIGN[s].glyph));
    keepFocus(ui, acts, () => acts.replaceChildren(...(s === 'conflict' ? [decide()] : s === 'blocked' ? [exportFile()] : s === 'offline' ? [syncNow()] : [])));
  };

  // ---- Listen
  const end = task(ui, 'Alle anderen abmelden', 'Wird abgemeldet …', 'door', async () => {
    if (!await ui.confirm({ title: 'Alle anderen abmelden?', text: 'Nur dieses Gerät bleibt angemeldet. Auf den anderen brauchst du wieder Name und Passwort.', yes: 'Abmelden' })) return;
    const r = await account.logoutAll(); if (!r.ok) return refuse(r); ui.toast(r.ended === 1 ? 'Ein Gerät abgemeldet.' : `${r.ended}\u00a0Geräte abgemeldet.`, 'good'); await devices.load();
  }, { fk: 'acc-others' }), ending = h('div.acc-list-acts.more', { hidden: true }, end);
  const devices = shelf<{ devices: DeviceInfo[] }>(ui, 'Geräte', 'Kein Gerät angemeldet.', () => account.devices(), (r) => { const had = ending.contains(document.activeElement); ending.hidden = r.devices.every((d) => d.current); if (had && ending.hidden) toTop(ui); return [...r.devices].sort((a, b) => +b.current - +a.current || b.lastSeen - a.lastSeen).map((d) => ({ b: d.label, small: d.current ? 'Dieses Gerät' : `Zuletzt ${ago(d.lastSeen, Date.now())}`, own: d.current })); });
  const versions = shelf<{ versions: SaveVersion[] }>(ui, 'Ältere Stände', 'Noch keine. Sie entstehen von selbst, während du spielst.', () => account.versions(), (r) => [...r.versions].sort((a, b) => b.rev - a.rev).map((v) => ({ b: heroLine(v, ui.phone && !ui.portrait ? 1 : 2), small: versionNote(v, Date.now()), own: v.current, side: v.current ? h('span.acc-now', 'Aktuell') : task(ui, 'Zurückholen', 'Einen Moment …', '', () => restore(v), { fk: `acc-rev-${v.rev}`, disabled: open }) })));
  /** Solange eine Entscheidung offen ist, wird nichts überschrieben. */
  const first = h('p.acc-first', { hidden: !open }, 'Entscheide zuerst, welcher Stand gilt.');
  let timer: ReturnType<typeof setTimeout> | undefined, read = performance.now(); const reread = (quiet = false) => { clearTimeout(timer); timer = undefined; read = performance.now(); return versions.load(quiet); };
  const fresh = (gap: number) => { if (timer && gap) return; clearTimeout(timer); timer = setTimeout(() => void reread(true), Math.max(FRESH_MS, read + gap - performance.now())); };
  const restore = async (v: SaveVersion) => {
    if (!await ui.confirm({ title: 'Diesen Stand zurückholen?', text: `${heroLine(v, 6)}\n${versionNote(v, Date.now())}\n\nDein jetziger Stand bleibt unter den älteren erhalten.${app.session ? ' Dein laufendes Spiel wird beendet.' : ''}`, yes: 'Zurückholen' })) return; if (account.state.choice) return ui.toast(first.textContent!, 'bad');
    const r = await account.restoreVersion(v.rev); if (!r.ok) return refuse(r); ui.audio.ui('success'); ui.toast('Der ältere Stand ist wieder geladen.', 'good'); await reread();
  };
  // ---- Zugang und Abschied
  const own = () => { if (account.state.choice) return void desk(ui).decide(); if (!account.offerLocal()) return ui.toast('Auf diesem Gerät liegt kein weiterer Stand.'); void desk(ui).decide(); };
  const leave = task(ui, 'Abmelden', 'Wird abgemeldet …', 'door', async () => {
    if (app.session && !await ui.confirm({ title: 'Abmelden?', text: 'Dein laufendes Spiel wird beendet und vorher gesichert.', yes: 'Abmelden' })) return; if (app.session) app.quitToTitle(); // rechnet die Reise ab; der Stand geht dann noch vor dem Abmelden zum Konto
    let r = await account.logout(); if (!r.ok && r.code === 'offline') { if (!await ui.confirm({ title: 'Noch nicht alles ist gesichert', text: 'Trotzdem abmelden? Der Rest bleibt auf diesem Gerät, bis du dich hier wieder anmeldest.', yes: 'Trotzdem abmelden', no: 'Bleiben', danger: true })) return; r = await account.logout(true); }
    if (r.ok) ui.toast('Abgemeldet.', 'info'); else refuse(r);
  }, { fk: 'acc-leave' });
  void devices.load(); void versions.load(); sync();

  const el = h('div.set-cols',
    h('section.set-group', h('header.acc-head', h('h3', { style: `--len:${name.length}` }, name), h('div.acc-state', sign, word), acts),
      heading('Zugang'), h('div.acc-list-acts', plain('Passwort ändern', 'lock', 'acc-password', () => desk(ui).show(passwordSheet(ui, desk(ui), () => void devices.load(true)))), plain('Neuer Wiederherstellungscode', 'scroll', 'acc-code', () => desk(ui).show(newCodeSheet(ui, desk(ui)))),
        app.session ? null : plain('Stand dieses Geräts übernehmen', 'save', 'acc-local', own)),
      heading('Abmelden', 'Nach dem Abmelden siehst du hier den Spielstand ohne Konto. In deinem Konto bleibt alles erhalten.'), h('div.acc-list-acts', leave, app.session ? null : plain('Konto löschen', 'close', 'acc-delete', () => desk(ui).show(deleteSheet(ui, desk(ui)))))),
    h('section.set-group', heading('Geräte'), devices.el, ending, heading('Ältere Stände', 'Der Server bewahrt ältere Stände auf. Wenn du einen zurückholst, bleiben die anderen erhalten.'), first, versions.el));
  return { el, sync, tick, dispose: () => clearTimeout(timer) };
}
