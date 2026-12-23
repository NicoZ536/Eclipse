import type { ActionId } from '../../../contracts/meta';
import { GAMEPAD_HELP } from '../../../input/Input';
import { defaultSettings } from '../../../meta/profile';
import type { Ui } from '../../core/ctx';
import { h, type Child } from '../../core/dom';
import { keyLabel } from '../../core/format';
import { btn } from '../../core/widgets';
import type { Page } from './folio';
import { group, heading, toggleField } from './fields';

export const ACTION_NAME: Record<ActionId, string> = {
  up: 'Vorwärts', down: 'Rückwärts', left: 'Links', right: 'Rechts', sprint: 'Sprinten', dodge: 'Ausweichen', attack: 'Angriff', heavy: 'Schwerer Angriff', guard: 'Blocken und Parieren', lockTarget: 'Ziel festlegen',
  ability1: 'Fähigkeit 1', ability2: 'Fähigkeit 2', ability3: 'Fähigkeit 3', ability4: 'Fähigkeit 4', ultimate: 'Ultimative Fähigkeit', potion: 'Heiltrank', special: 'Spezialgegenstand',
  interact: 'Interagieren, Aufrichten', ping: 'Stelle markieren', inventory: 'Gepäck', character: 'Charakter', map: 'Karte', menu: 'Rast und Zurück', friends: 'Freunde', chat: 'Schreiben', quickchat: 'Schnellchat (halten)',
};
export const KEY_GROUPS: { title: string; actions: ActionId[] }[] = [
  { title: 'Bewegung', actions: ['up', 'down', 'left', 'right', 'sprint', 'dodge'] }, { title: 'Kampf', actions: ['attack', 'heavy', 'guard', 'lockTarget'] },
  { title: 'Fähigkeiten', actions: ['ability1', 'ability2', 'ability3', 'ability4', 'ultimate'] }, { title: 'Vorräte und Welt', actions: ['potion', 'special', 'interact', 'ping'] }, { title: 'Fenster', actions: ['inventory', 'character', 'map', 'menu'] }, { title: 'Miteinander', actions: ['friends', 'chat', 'quickchat'] },
];
const MOUSE: Record<string, string> = { Mouse0: 'Maus links', Mouse1: 'Maus Mitte', Mouse2: 'Maus rechts', Mouse3: 'Maus 4', Mouse4: 'Maus 5' };
/** Ausgeschriebene Maustasten; im HUD stehen aus Platzgründen Kürzel. */
export const longKey = (code: string | undefined) => MOUSE[code ?? ''] ?? keyLabel(code);
/** Belegt eine Aktion neu. Trägt die Taste schon eine andere Aktion, tauschen beide ihre Plätze; so bleibt nie etwas unbelegt. */
export function rebind(keys: Record<ActionId, string>, action: ActionId, code: string): { keys: Record<ActionId, string>; swapped: ActionId | null } {
  const next = { ...keys }, swapped = (Object.keys(keys) as ActionId[]).find((a) => a !== action && keys[a] === code) ?? null;
  if (swapped) next[swapped] = keys[action]; next[action] = code; return { keys: next, swapped };
}

export function controlsPage(ui: Ui): Page {
  const { app } = ui, caps = new Map<ActionId, HTMLElement>(); let waiting: ActionId | null = null;
  const sync = () => { for (const [a, el] of caps) { const on = waiting === a; el.classList.toggle('waiting', on); el.textContent = on ? 'Taste drücken' : longKey(app.settings.keys[a]); } };
  const start = (a: ActionId) => {
    if (!ui.input.captureKey || waiting) return; ui.click(); waiting = a; sync();
    ui.input.captureKey((code, refused?: string) => {
      if (waiting !== a) return; waiting = null; if (refused) { ui.audio.ui('error'); ui.toast(`${longKey(refused)} gehört dem Browser oder dem System. Wähle eine andere Taste.`, 'bad'); } if (!code) return sync();
      const r = rebind(app.settings.keys, a, code); app.updateSettings((s) => { s.keys = r.keys; }); sync(); ui.audio.ui('equip');
      if (r.swapped) ui.toast(`Getauscht: ${ACTION_NAME[r.swapped]} liegt jetzt auf ${longKey(r.keys[r.swapped])}.`);
    });
  };
  // Escape bricht jede Belegung ab und bleibt deshalb fest auf „Rast und Zurück“.
  const keyRow = (a: ActionId): Child => { const fixed = a === 'menu', b = h('button.keycap', { type: 'button', 'data-fk': 'key-' + a, 'aria-label': `${ACTION_NAME[a]} neu belegen`, disabled: fixed, title: fixed ? 'Diese Taste lässt sich nicht ändern.' : undefined, onclick: () => start(a) }); caps.set(a, b); return h('div.set-row.key', h('div.set-label', ACTION_NAME[a]), b); };
  const reset = () => void ui.confirm({ title: 'Belegung zurücksetzen?', text: 'Alle Tasten bekommen wieder ihre ursprüngliche Belegung.', yes: 'Zurücksetzen' }).then((ok) => { if (!ok) return; app.updateSettings((s) => { s.keys = defaultSettings().keys; }); sync(); ui.toast('Ursprüngliche Belegung wiederhergestellt.', 'good'); });
  const hold = group('Halten oder Umschalten', [toggleField(ui, 'Blocken umschalten', 'Einmal drücken hebt die Deckung, noch einmal drücken senkt sie.', (s) => !!s.toggleGuard, (s, v) => { s.toggleGuard = v; }), toggleField(ui, 'Sprint umschalten', 'Endet von selbst, wenn du stehen bleibst.', (s) => !!s.toggleSprint, (s, v) => { s.toggleSprint = v; })]);
  const el = h('div.set-stack', hold.el,
    h('section.set-group', heading('Tastatur und Maus', 'Wähle eine Belegung aus und drücke dann die neue Taste. Escape bricht ab.'), h('div.key-groups', KEY_GROUPS.map((g) => h('div.key-group', h('h4', g.title), g.actions.map(keyRow)))),
      h('p.set-note', 'Das Mausrad ändert den Abstand der Kamera.'), h('div.set-actions', btn(ui, 'Belegung zurücksetzen', reset, { icon: 'refresh', tone: 'quiet' }))),
    h('section.set-group', heading('Gamepad', 'Die Knöpfe heißen wie bei Xbox, dahinter steht PlayStation.'), h('dl.pad-list', GAMEPAD_HELP.map((g) => h('div', h('dt', h('span.keycap.small', g.button), g.ps !== g.button ? h('small', g.ps) : null), h('dd', g.text))))));
  sync(); return { el, sync: () => { hold.sync(); sync(); }, back: () => waiting !== null,
    // Schließt das Fenster ohne Zutun des Spielers (die Gruppe bricht auf), darf die nächste Taste nichts mehr umbelegen.
    dispose: () => { if (waiting === null) return; waiting = null; (ui.input as { captureKey?(fn: null): void }).captureKey?.(null); } };
}
