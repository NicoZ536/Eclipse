import type { Ui } from '../core/ctx';
import { h, setText } from '../core/dom';
import { EXPEDITION_REGIONS } from '../../contracts/ids';
import { Regions } from '../../sim/registry';

/** Übergang, bis HUD und Portal-Fenster eingebunden sind: Zustandszeile und Regionswahl, damit andere Pakete im Spiel prüfen können. */
export function interimHud(ui: Ui): { el: HTMLElement; frame(): void } {
  const line = h('span'), hub = ui.app.session?.state.run.phase === 'hub';
  const el = h('div', { style: 'position:absolute;left:1rem;top:1rem;display:flex;flex-direction:column;align-items:flex-start;gap:.5rem' }, line,
    hub ? EXPEDITION_REGIONS.map((r) => h('button.btn.quiet', { type: 'button', onclick: () => { const x = ui.app.startExpedition(r, 'wanderer'); if (!x.ok) ui.toast(x.message ?? 'Noch versiegelt.', 'bad'); } }, h('span', Regions.get(r).name))) : null);
  return { el, frame() {
    const s = ui.app.session, a = s?.state.actors.find((x) => x.id === s.localId); if (!s || !a) return; const boss = s.state.actors.find((x) => x.boss && !x.dead);
    setText(line, `Leben ${Math.round(a.hp)}/${Math.round(a.stats.maxHp)} · Energie ${Math.round(a.energy)} · Ausdauer ${Math.round(a.stamina)} · Ultimate ${Math.round(a.ult)} · Gegner ${s.state.run.enemiesLeft} · ${s.state.run.objective}${boss ? ` · ${boss.name} ${Math.round((boss.hp / boss.stats.maxHp) * 100)} % Phase ${boss.boss!.phase}` : ''}`);
  } };
}
