import type { Ctx } from '../../core/module';
import { selectInput } from '../../ui/controls';
import { button, clear, h } from '../../ui/dom';
import { icon } from '../../ui/icons';
import { type Pane, guard, partOf } from './target';

/** Versetzt den Wanderer; Rückgängig bringt ihn und seine Begleiter an den alten Platz. */
export function teleport(ctx: Ctx, x: number, z: number, name = 'Teleport', exact = false): { x: number; z: number } {
  const live = () => partOf(ctx).live, before = live().where(), at = live().teleport(x, z, exact), after = live().where(), put = (p: typeof before) => { live().putBack(p); ctx.scene.changed(); }; ctx.history.record({ label: name, scope: 'gameplay', here: true, redo: () => put(after), undo: () => put(before) }); ctx.scene.changed(); return at;
}
/** Werkzeug: Der nächste Klick ins Bild versetzt den Wanderer. Mit Umschalt bleibt es an. */
export function teleportTool(ctx: Ctx, changed: () => void) {
  let stop: (() => void) | null = null;
  return { get active() { return !!stop; }, toggle() {
    if (stop) { stop(); return; } const kit = ctx.game.need(); ctx.game.needWorld(); ctx.game.mode = 'edit'; const frame = ctx.game.frame.contentDocument?.documentElement, { THREE } = kit, layer = kit.view.layer('teleport');
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.55, 40), new THREE.MeshBasicMaterial({ color: 0xf2c766, depthTest: false, transparent: true, opacity: 0.95, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.visible = false; layer.add(ring);
    const tool = { cursor: 'crosshair', move(p: { ground: { x: number; z: number } | null }) { ring.visible = !!p.ground; if (p.ground) ring.position.set(p.ground.x, 0.05, p.ground.z); }, down(p: { ground: { x: number; z: number } | null; shift: boolean; button: number }) { if (p.button) return false; if (p.ground) guard(ctx, () => teleport(ctx, p.ground!.x, p.ground!.z))(); if (!p.shift) stop?.(); return true; }, cancel: () => stop?.() };
    kit.view.tools.unshift(tool); if (frame) frame.style.cursor = 'crosshair'; ctx.dialogs.toast('Klick ins Bild, wohin der Wanderer soll. Mit Umschalt mehrmals, Esc beendet.');
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); stop?.(); } }, windows = [window, kit.window]; for (const w of windows) w.addEventListener('keydown', esc, true); const off = ctx.game.bus.on('gone', () => stop?.());
    stop = () => { stop = null; const i = kit.view.tools.indexOf(tool); if (i >= 0) kit.view.tools.splice(i, 1); kit.view.clear('teleport'); if (frame) frame.style.cursor = ''; for (const w of windows) w.removeEventListener('keydown', esc, true); off(); changed(); }; changed();
  } };
}

/** Ort, Gegner, Räume und der laufende Auftrag */
export function placePane(ctx: Ctx, tool: { active: boolean; toggle(): void }): Pane {
  const live = () => partOf(ctx).live, list = h('div.gp-list'), quest = h('div.gp-quest'), here = h('small'), foes = h('small'), body = h('div'), empty = h('p.ed-empty', 'Noch läuft keine Szene. ', button('Szene starten …', () => void ctx.commands.run('scene.choose').catch(() => {}), { primary: true })), find = h<HTMLInputElement>('input.ed-in', { type: 'search', placeholder: 'Ziel suchen: Boss, Truhe, Raum …', 'aria-label': 'Ziel suchen' }); let sig = '', group = '';
  const act = (label: string, title: string, f: () => unknown, o: { danger?: boolean } = {}) => button(label, guard(ctx, () => { const r = f(); ctx.scene.changed(); draw(); return r; }), { title, danger: o.danger }), pick = button('Ins Bild klicken', guard(ctx, () => { tool.toggle(); draw(); }), { icon: 'pin', primary: true, title: 'Danach ins Bild klicken: Dorthin springt der Wanderer (Umschalt+T)' });
  const groups = selectInput(() => [{ value: '', label: 'Alles' }, ...[...new Set(ctx.game.kit?.session && live().read() ? live().targets().map((t) => t.group) : [])].map((g) => ({ value: g, label: g }))], () => group, (v) => { group = v; sig = ''; draw(); }, 'Art der Ziele'); find.oninput = () => { sig = ''; draw(); };
  const freeze = act('Einfrieren', 'Gegner stehen still, bis du sie wieder laufen lässt', () => ctx.commands.run('combat.freezeAll'));
  body.append(
    h('div.st-head', 'Teleport', here), h('div.gp-filter', pick, find, groups.el), list,
    h('div.st-head', 'Gegner und Raum', foes), h('div.gp-acts', act('Alle besiegen', 'Besiegt jeden Gegner der Karte. Beute und Erfahrung gibt es wie sonst', () => ctx.commands.run('combat.defeatAll')), freeze, act('Raum abschließen', 'Alle Wellen dieses Raums fallen, die Tore öffnen sich, der Lohn erscheint', () => ctx.commands.run('combat.clearRoom')), act('Tore öffnen', 'Öffnet jedes verschlossene Tor', () => ctx.commands.run('combat.openGates'))),
    h('div.st-head', 'Auftrag'), quest);
  const draw = () => {
    const r = ctx.game.kit?.session ? live().read() : null; empty.hidden = !!r; body.hidden = !r; if (!r) { sig = ''; return; } here.textContent = `${r.room || 'unterwegs'} · ${r.x.toFixed(1)} / ${r.z.toFixed(1)}`; foes.textContent = r.foes === 1 ? '1 Gegner' : `${r.foes} Gegner`; pick.classList.toggle('on', tool.active); const cold = r.cheats.includes('frozen'); freeze.classList.toggle('on', cold); freeze.textContent = cold ? 'Weiterlaufen lassen' : 'Einfrieren';
    const l = live().targets(), q = find.value.trim().toLowerCase(), hits = l.filter((t) => (!group || t.group === group) && (!q || `${t.name} ${t.group}`.toLowerCase().includes(q))), state = live().questState(), key = JSON.stringify([hits.map((t) => [t.id, t.name]), state, r.phase]); if (key === sig) { for (const t of hits) { const e = list.querySelector(`[data-target="${CSS.escape(t.id)}"] small`); if (e) e.textContent = `${t.group} · ${Math.round(t.far)} m`; } return; } sig = key; groups.refresh();
    clear(list, hits.length ? hits.map((t) => h('button.gp-row.go', { type: 'button', 'data-target': t.id, title: 'Dorthin springen', onclick: guard(ctx, () => { const now = live().targets().find((x) => x.id === t.id) ?? t; teleport(ctx, now.x, now.z, `Zu ${t.name}`); draw(); }) }, icon('pin'), h('span.gp-name', h('b', t.name), h('small', `${t.group} · ${Math.round(t.far)} m`)))) : h('p.ed-empty', 'Hier gibt es kein solches Ziel.'));
    const ended = r.phase === 'victory' || r.phase === 'failed'; clear(quest, h('p.gp-note', ended ? (r.phase === 'victory' ? 'Der Lauf ist gewonnen.' : 'Der Lauf ist verloren.') : state ? `${ctx.game.kit!.catalog.quests.find((x) => x.id === state.id)?.name ?? state.id}: ${state.complete ? 'erfüllt' : `${state.done} von ${state.need}`}${state.objective ? `. ${state.objective}` : ''}` : r.phase === 'hub' ? 'In der Zuflucht läuft kein Auftrag. Starte einen im Reiter „Fortschritt“ oder über „Szene wählen“.' : 'Freie Expedition ohne Auftrag.'),
      h('div.gp-acts', ...(r.phase === 'active' ? [...(state && !state.complete ? [act('Schritt überspringen', 'Erledigt das nächste offene Ziel', () => ctx.commands.run('quest.completeStep')), act('Auftrag abschließen', 'Erfüllt alle Ziele, das Portal nach Hause öffnet sich', () => ctx.commands.run('quest.complete'))] : []), act('Lauf gewinnen', 'Beendet die Expedition siegreich, mit Abrechnung', () => ctx.commands.run('quest.win')), act('Lauf verlieren', 'Beendet die Expedition als Niederlage', () => ctx.commands.run('quest.fail'))] : []), act('Von vorn', 'Dieselbe Szene mit demselben Startwert neu', () => ctx.commands.run('scene.restart')), act('Szene wählen …', 'Gebiet, Auftrag, Schwierigkeit und Startwert', () => void ctx.commands.run('scene.choose')), ...(r.phase === 'hub' ? [] : [act('Zur Zuflucht', 'Ohne Abrechnung heim', () => ctx.commands.run('scene.hub'))])));
  };
  draw(); return { el: h('div', empty, body), refresh: draw };
}
