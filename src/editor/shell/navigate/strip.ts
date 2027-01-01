import { prefs } from '../../core/prefs';
import type { GripKind, GripRules, Space } from '../../game/grip';
import { options, setOptions } from '../../modules/scene/options';
import { h, keyed } from '../../ui/dom';
import { icon } from '../../ui/icons';
import { LINE, type MenuItem, openMenu } from '../../ui/menu';

/** Einstellungen der Anfasser je Art. Szene und Werkstatt teilen sich ihre eigenen (Menü Ansicht › Einrasten; die Werkstatt stellt sie beim Öffnen feiner und gibt sie danach zurück), alle anderen stehen in den Vorlieben. */
export function rulesOf(kind: GripKind): GripRules { if (kind === 'scene' || kind === 'shape') return { space: options.space, snap: options.snap, grid: options.grid, turn: options.turn, scale: options.scale }; const n = prefs.now.nav; return { space: n.space[kind], snap: n.snap, grid: n.grid[kind], turn: n.turn, scale: options.scale }; }
export function setRules(kind: GripKind, p: Partial<GripRules>): void {
  if (kind === 'scene' || kind === 'shape') { setOptions(p); return; } const n = prefs.now.nav; prefs.nav({ ...(p.space ? { space: { ...n.space, [kind]: p.space } } : {}), ...(p.grid ? { grid: { ...n.grid, [kind]: p.grid } } : {}), ...(p.turn ? { turn: p.turn } : {}), ...(p.snap === undefined ? {} : { snap: p.snap }) });
}
const NAME: Record<Space, [string, string]> = { own: ['Eigene', 'Achsen des Gewählten: vorn bleibt vorn, auch wenn es gedreht ist'], world: ['Welt', 'Achsen der Welt: immer gleich ausgerichtet'], view: ['Blick', 'Achsen des Blicks: rechts, hoch und zur Kamera hin'] };
const GRID: Record<GripKind, number[]> = { scene: [0.05, 0.1, 0.25, 0.5, 1, 2, 4], bone: [0.005, 0.01, 0.02, 0.05, 0.1], film: [0.05, 0.1, 0.25, 0.5, 1], shape: [0.01, 0.05, 0.1, 0.25, 0.5, 1] }, de = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 3 });

/** Leiste oben im Bild, solange ein Anfasser zu sehen ist: Achsen, Raster, Empfindlichkeit */
export function gripStrip(seat: () => { kind: GripKind; spaces: readonly Space[] } | null, ask: (title: string, value: number) => Promise<number | null>): { el: HTMLElement; draw(): void } {
  let kind: GripKind = 'scene'; const spaces = (Object.keys(NAME) as Space[]).map((s) => h<HTMLButtonElement>('button', { type: 'button', 'data-space': s, title: NAME[s][1], onclick: () => setRules(kind, { space: s }) }, NAME[s][0]));
  const other = (title: string, value: number, put: (v: number) => void): MenuItem => ({ label: 'Anderer Wert …', run: () => void ask(title, value).then((v) => { if (v !== null && v > 0) put(v); }) });
  const snap = h<HTMLButtonElement>('button.ed-grips-snap', { type: 'button', onclick: () => setRules(kind, { snap: !rulesOf(kind).snap }) }, icon('magnet'), h('span')), steps = h<HTMLButtonElement>('button.ed-grips-more', { type: 'button', 'aria-haspopup': 'menu', title: 'Raster und Winkelraster einstellen', 'data-grips': 'steps', onclick: () => { const r = rulesOf(kind), b = steps.getBoundingClientRect(); openMenu([{ label: 'Einrasten (Strg kehrt es um)', checked: r.snap, run: () => setRules(kind, { snap: !r.snap }) }, LINE, { label: 'Raster', icon: 'grid', items: [...GRID[kind].map((v): MenuItem => ({ label: `${de.format(v)} m`, checked: r.grid === v, run: () => setRules(kind, { grid: v, snap: true }) })), LINE, other('Raster in Metern', r.grid, (v) => setRules(kind, { grid: v, snap: true }))] }, { label: 'Winkel', icon: 'rotate', items: [...[1, 5, 10, 15, 30, 45, 90].map((v): MenuItem => ({ label: `${v}°`, checked: r.turn === v, run: () => setRules(kind, { turn: v, snap: true }) })), LINE, other('Winkelraster in Grad', r.turn, (v) => setRules(kind, { turn: v, snap: true }))] }], b.left, b.bottom + 2); } }, icon('down'));
  const pull = h<HTMLInputElement>('input', { type: 'range', min: '10', max: '150', step: '5', 'aria-label': 'Empfindlichkeit', oninput: () => prefs.nav({ pull: Number(pull.value) / 100 }), ondblclick: () => prefs.nav({ pull: 1 }) }), much = h('output'), label = h('label.ed-grips-pull', { title: 'Wie weit das Gewählte der Maus folgt. Weniger ist genauer; Doppelklick stellt 100 % ein. Alt beim Ziehen: zehnmal feiner' }, h('span', 'Empfindlichkeit'), pull, much);
  const el = h('div.ed-grips', { role: 'toolbar', 'aria-label': 'Anfasser', hidden: true }, h('div.ed-seg.ed-grips-space', { role: 'group', 'aria-label': 'Achsen' }, ...spaces), h('div.ed-seg', snap, steps), label); let was = '';
  return { el, draw() {
    const s = seat(); el.hidden = !s; if (!s) { was = ''; return; } kind = s.kind; const r = rulesOf(kind), n = prefs.now.nav.pull, key = JSON.stringify([kind, r, n, s.spaces]); if (key === was) return; was = key; const shown = s.spaces.includes(r.space) ? r.space : 'world';
    for (const b of spaces) { const x = b.dataset.space as Space; b.hidden = !s.spaces.includes(x); b.setAttribute('aria-pressed', String(x === shown)); } snap.setAttribute('aria-pressed', String(r.snap)); snap.title = keyed(`${r.snap ? 'Einrasten ist an' : 'Einrasten ist aus'}: Raster ${de.format(r.grid)} m, Winkel ${de.format(r.turn)}°. Strg beim Ziehen kehrt es um`); snap.lastElementChild!.textContent = `${de.format(r.grid)} m · ${de.format(r.turn)}°`; if (document.activeElement !== pull || Number(pull.value) !== Math.round(n * 100)) pull.value = String(Math.round(n * 100)); much.textContent = `${Math.round(n * 100)} %`;
  } };
}
