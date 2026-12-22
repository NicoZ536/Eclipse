/** Zugang auf dem Titel und Weg ins gemeinsame Spiel: erst das Konto, dann der Wanderer, dann der Raum. */
import type { Ui } from '../core/ctx';
import { h, redraw } from '../core/dom';
import { icon } from '../icons/icon';
import { accessOf, CHECK_QUIET_MS, NO_SERVER, roomGate, SYNC_SIGN, syncText } from './logic';
import { desk } from './desk';

export interface AccessArea { el: HTMLElement; update(): void; dispose(): void }
/** Steht außerhalb des Menüs und behält sein Element, damit beim Neuzeichnen des Titels nichts springt. */
export function accessArea(ui: Ui): AccessArea {
  const { app } = ui, el = h('div.acc-access'); let began = performance.now(), timer: ReturnType<typeof setTimeout> | undefined, drawn = '';
  const text = (label: string, fk: string, fn: () => void) => h('button.acc-door', { type: 'button', 'data-fk': fk, onclick: () => { ui.click(); fn(); } }, icon('character'), h('span', label));
  const signIn = () => void desk(ui).signIn();
  const update = () => {
    const s = app.account.state; clearTimeout(timer); if (s.status !== 'checking') began = -1; else { if (began < 0) began = performance.now(); const left = CHECK_QUIET_MS - (performance.now() - began); if (left > 0) timer = setTimeout(update, left + 5); }
    const a = accessOf(s, performance.now() - began), key = JSON.stringify(a); if (key === drawn) return; drawn = key; el.dataset.kind = a.kind;
    redraw(el, a.kind === 'checking' ? [h('p.acc-checking', { role: 'status' }, a.text)] : a.kind === 'signin' ? [text('Anmelden', 'acc-door', signIn)]
      : a.kind === 'expired' ? [h('p', { role: 'status' }, a.text), text('Anmelden', 'acc-door', signIn)]
      : a.kind === 'account' ? [h('button.acc-door.own', { type: 'button', 'data-fk': 'acc-door', 'aria-label': `Konto ${a.name}. ${a.note ?? syncText({ sync: a.sync, syncedAt: 0 }, 0)}`, onclick: () => { ui.click(); if (app.account.state.choice) void desk(ui).decide(); else ui.open('settings', 'account'); } },
        icon('character'), h('span', h('b', a.name), a.note ? h('small', a.note) : null), h('i.acc-sync', { class: SYNC_SIGN[a.sync].tone }, icon(SYNC_SIGN[a.sync].glyph)))] : []);
  };
  update(); return { el, update, dispose: () => clearTimeout(timer) };
}

/** Sperrt einen Menüeintrag, solange kein Spielserver antwortet, und nennt den Grund. */
export function gated<T extends HTMLElement>(ui: Ui, entry: T): T {
  if (roomGate(ui.app.account.state) !== 'closed') return entry; const small = entry.querySelector('small'); entry.setAttribute('disabled', ''); entry.classList.add('acc-locked'); if (small) small.textContent = NO_SERVER; return entry;
}
/** Räume und Einladungen stehen offen (Konto da, nichts zu entscheiden) */
export const roomsOpen = (ui: Ui) => roomGate(ui.app.account.state) === 'open';

let walking = false;
/** Führt `then` aus, sobald Räume offenstehen; dazwischen anmelden und über offene Stände entscheiden. Die Einladung bleibt in `app.invite` liegen. */
export async function together(ui: Ui, then: () => void): Promise<void> {
  const { app } = ui; if (walking) return; walking = true;
  try {
    for (let step = 0; step < 4; step++) {
      const gate = roomGate(app.account.state); if (gate === 'open') return then();
      if (gate === 'closed') { ui.audio.ui('error'); return ui.toast(NO_SERVER, 'bad'); }
      if (gate === 'wait') { ui.toast('Die Glut wird geprüft …'); if (!await settled(ui)) return; }
      else if (gate === 'signin') { if (!await desk(ui).signIn({ why: app.invite ? 'Für die Einladung brauchst du ein Konto.' : 'Für gemeinsame Reisen brauchst du ein Konto.' })) return; }
      else if (!await desk(ui).decide()) return;
    }
  } finally { walking = false; }
}
/** Auffangnetz für alle übrigen Wege in die Lobby (Pause, Rückkehr): ohne Konto erst zurück zum Titel und anmelden. Ohne Spielserver gilt noch der alte Weg. */
export function guardLobby(ui: Ui) {
  const { app } = ui; app.on('screen', (s) => { if (s === 'lobby') queueMicrotask(() => { const g = roomGate(app.account.state); if (app.screen !== 'lobby' || app.lobby.role || g === 'open' || g === 'closed') return; app.go('title'); void together(ui, () => app.go('lobby')); }); });
}
/** Wartet das Ende der Prüfung ab; false, wenn der Spieler inzwischen woanders ist oder es zu lange dauert. */
const settled = (ui: Ui, ms = 12_000) => new Promise<boolean>((res) => {
  const { app } = ui, at = app.screen, end = (v: boolean) => { clearTimeout(t); offA(); offS(); res(v); }, t = setTimeout(() => end(false), ms);
  const offA = app.on('account', () => { if (app.account.state.status !== 'checking') end(app.screen === at); }), offS = app.on('screen', () => end(false));
});
