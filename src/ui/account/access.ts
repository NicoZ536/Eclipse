/** Zugang auf dem Titel und Weg ins gemeinsame Spiel: erst das Konto, dann der Wanderer, dann der Raum. */
import type { Ui } from '../core/ctx';
import { h, redraw } from '../core/dom';
import { loadRing } from '../core/ring';
import { icon } from '../icons/icon';
import { accessOf, CHECK_QUIET_MS, NO_SERVER, roomGate, SYNC_SIGN, syncText } from './logic';
import { desk } from './desk';

export interface AccessArea { el: HTMLElement; update(): void; dispose(): void }
/** Hat auf dem Titel einen eigenen, stets freigehaltenen Platz und behält sein Element. Der Knopf steht in jeder Lage an derselben Stelle, Erklärungen folgen darunter. */
export function accessArea(ui: Ui): AccessArea {
  const { app } = ui, el = h('div.acc-access'); let began = performance.now(), timer: ReturnType<typeof setTimeout> | undefined, drawn = '';
  const text = (label: string, fk: string, fn: () => void, sign = 'character') => h('button.acc-door', { type: 'button', 'data-fk': fk, onclick: () => { ui.click(); fn(); } }, icon(sign), h('span', label));
  const signIn = () => void desk(ui).signIn();
  const update = () => {
    const s = app.account.state; clearTimeout(timer); if (s.status !== 'checking') began = -1; else { if (began < 0) began = performance.now(); const left = CHECK_QUIET_MS - (performance.now() - began); if (left > 0) timer = setTimeout(update, left + 5); }
    const a = accessOf(s, performance.now() - began), key = JSON.stringify(a); if (key === drawn) return; drawn = key; el.dataset.kind = a.kind; ui.root.classList.toggle('signed-off', a.kind === 'expired');
    redraw(el, a.kind === 'checking' ? [h('p.acc-checking', { role: 'status' }, loadRing(), a.text)] : a.kind === 'signin' ? [text('Anmelden', 'acc-door', signIn)]
      : a.kind === 'expired' ? [text('Anmelden', 'acc-door', signIn), h('p.acc-gone', { role: 'status' }, (a.text.match(/[^.]+\./g) ?? [a.text]).map((l) => h('span', l.trim()))), app.account.playAsGuest ? text('Ohne Konto weiterspielen', 'acc-guest', () => void stayGuest(ui), 'campfire') : null]
      : a.kind === 'account' ? [h('button.acc-door.own', { type: 'button', 'data-fk': 'acc-door', 'aria-label': `Konto ${a.name}. ${a.note ?? syncText({ sync: a.sync, syncedAt: 0 }, 0)}`, onclick: () => { ui.click(); if (app.account.state.choice) void desk(ui).decide(); else ui.open('settings', 'account'); } },
        icon('character'), h('span', h('b', a.name), a.note ? h('small', a.note) : null), h('i.acc-sync', { class: SYNC_SIGN[a.sync].tone }, icon(SYNC_SIGN[a.sync].glyph)))] : []);
  };
  update(); return { el, update, dispose: () => { clearTimeout(timer); ui.root.classList.remove('signed-off'); } };
}

/** Abgelaufene Anmeldung: auf Wunsch ohne Konto weiter. Der Stand dieses Geräts bleibt, nur gesichert wird er nicht mehr. */
export async function stayGuest(ui: Ui): Promise<void> {
  const { account, session } = ui.app; if (!account.playAsGuest) return; const away = !!session && session.state.run.phase !== 'hub';
  const ok = await ui.confirm({ title: 'Ohne Konto weiterspielen?', text: `Dein Spielstand bleibt auf diesem Gerät, dein Konto sichert ihn aber nicht mehr. Meldest du dich später wieder an, kannst du ihn übernehmen.${away ? ' Deine Expedition endet vorher.' : ''}`, yes: 'Ohne Konto spielen', no: 'Abbrechen' }); if (!ok) return;
  const r = await account.playAsGuest(); if (r.ok) return ui.toast('Du spielst jetzt ohne Konto.'); ui.audio.ui('error'); ui.toast(r.message, 'bad');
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
      if (gate === 'wait') { ui.toast('Konto wird geprüft …'); if (!await settled(ui)) return; }
      else if (gate === 'signin') { if (!await desk(ui).signIn({ why: app.invite ? 'Für die Einladung brauchst du ein Konto.' : 'Zum gemeinsamen Spielen brauchst du ein Konto.' })) return; }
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
