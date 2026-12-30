import { prefs } from '../../core/prefs';
import { SIDES, type Side } from '../../core/flight';
import { clear, drag, h } from '../../ui/dom';
import { icon } from '../../ui/icons';
import { LINE, type MenuItem, openMenu } from '../../ui/menu';
import { numberInput, selectInput } from '../../ui/controls';
import type { Navigator } from './navigator';
import type { Views } from './views';

export const mac = /Mac|iPhone|iPad/.test(typeof navigator === 'undefined' ? '' : navigator.platform);
/** Was man über die Kamera wissen muss, passend zum Rechner */
export const howTo = (): [string, string][] => [
  ['Zwei Finger streichen', 'Bild verschieben (Trackpad)'], [`${mac ? 'Umschalt oder ⌥' : 'Umschalt oder Alt'} + zwei Finger`, 'Um das Gezeigte drehen (Trackpad)'], ['Zwei Finger spreizen', 'Heran und zurück (Trackpad)'],
  ['Mausrad', 'Heran und zurück, dorthin, wo die Maus steht'], ['Mittlere Taste + ziehen', 'Bild verschieben'], ['Rechte Taste + ziehen', 'Umsehen, dabei W A S D und Q E zum Fliegen'], [`${mac ? '⌥' : 'Alt'} + linke Taste`, 'Um das Gezeigte drehen, mit Umschalt verschieben'], ['Leertaste halten + ziehen', 'Bild verschieben'], ['Pfeiltasten', 'Bild verschieben; ist etwas gewählt, das Gewählte (Umschalt: feiner)'],
];
const SIDE: Record<Side, string> = { front: 'Vorn', back: 'Hinten', left: 'Links', right: 'Rechts', top: 'Oben', bottom: 'Unten' };

/** Befehl zu einer Seite; `view.back` ist schon „Zurück“ */ const CMD = (s: Side) => (s === 'back' ? 'view.behind' : `view.${s}`);

/** Leiste im Bild: beschriftete Griffe zum Ziehen und Knöpfe für fertige Ansichten */
export function navBar(nav: Navigator, o: { menu(): MenuItem[]; key(id: string): string }): { el: HTMLElement; draw(): void; /** Hinweis weglegen: Wer schon im Bild arbeitet, braucht ihn nicht */ hush(): void } {
  const el = h('div.ed-nav', { role: 'toolbar', 'aria-label': 'Kamera' }), hint = h('div.ed-nav-hint', { hidden: true, role: 'status' }), said = h('span'); let timer = 0;
  const say = (t: string) => { said.textContent = t; hint.hidden = false; clearTimeout(timer); timer = window.setTimeout(() => { if (prefs.now.nav.hinted) hint.hidden = true; }, 2600); };
  const done = () => { prefs.nav({ hinted: true }); hint.hidden = true; };
  /** Griff: Drücken und ziehen. Ein bloßer Klick sagt, wie es geht; die Pfeiltasten bewegen in Schritten. */
  const grip = (id: string, sign: string, label: string, title: string, cursor: string, move: (dx: number, dy: number) => void) => {
    const b = h<HTMLButtonElement>('button.ed-nav-b.pull', { type: 'button', title, 'data-nav': id, style: `cursor:${cursor}` }, icon(sign), h('span', label));
    b.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); b.focus(); let x = 0, y = 0, moved = false; b.classList.add('on'); drag(e, (dx, dy) => { if (!moved && Math.hypot(dx, dy) < 2) return; moved = true; move(dx - x, dy - y); x = dx; y = dy; }, () => { b.classList.remove('on'); if (!moved) say(`„${label}“: gedrückt halten und ziehen.`); else if (!prefs.now.nav.hinted) done(); }); });
    b.addEventListener('keydown', (e) => { const k = ({ ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] } as Record<string, [number, number]>)[e.key]; if (!k) return; e.preventDefault(); e.stopPropagation(); move(...k); }); return b;
  };
  const act = (id: string, sign: string, label: string, title: string, run: () => void) => h<HTMLButtonElement>('button.ed-nav-b', { type: 'button', title, 'data-nav': id, onclick: run }, icon(sign), h('span', label));
  const back = act('back', 'undo', 'Zurück', `Zurück zur vorherigen Ansicht (${o.key('view.back')})`, () => { if (!nav.back()) say('Hier gibt es noch keine frühere Ansicht.'); }), home = h<HTMLButtonElement>('button.ed-nav-b.home', { type: 'button', 'data-nav': 'home', onclick: () => nav.eye.home?.run() }), more = act('more', 'gear', 'Mehr', 'Gemerkte Ansichten, Eingabegerät, Tempo', () => { const r = more.getBoundingClientRect(); openMenu(o.menu(), r.left, r.top - 4); });
  const row = h('div.ed-nav-row', home, grip('pan', 'hand', 'Verschieben', 'Halten und ziehen: Bild nach links, rechts, oben und unten schieben', 'grab', (dx, dy) => nav.pan(dx * 1.6, dy * 1.6, prefs.now.nav.speed)), grip('turn', 'orbit', 'Drehen', 'Halten und ziehen: um das Gezeigte herum drehen und kippen', 'move', (dx, dy) => nav.turn(dx * prefs.now.nav.speed, dy * prefs.now.nav.speed)), grip('zoom', 'zoom', 'Näher, weiter', 'Halten und ziehen: nach oben heran, nach unten zurück', 'ns-resize', (dx, dy) => nav.zoom(Math.exp((dy - dx) * 0.008 * prefs.now.nav.speed))),
    h('i'), act('pick', 'focus', 'Auswahl zeigen', `Rückt das Gewählte ins Bild (${o.key('view.focus')})`, () => nav.show('pick')), act('all', 'all', 'Alles zeigen', `Rückt alles ins Bild (${o.key('view.all')})`, () => nav.show('all')), back, h('i'), more);
  hint.append(said, h('button.ed-btn', { type: 'button', onclick: done }, 'Verstanden')); el.append(hint, row); nav.touched.add(() => { if (!prefs.now.nav.hinted) setTimeout(done, 900); });
  let was = '', told = false;
  return { el, hush() { if (told && !prefs.now.nav.hinted) done(); }, draw() {
    const hm = nav.eye.ready ? nav.eye.home : null, key = `${hm?.label}`; if (key !== was) { was = key; home.hidden = !hm; if (hm) { clear(home, icon('camera'), h('span', hm.label)); home.title = hm.title; } }
    if (!told && nav.eye.ready && !prefs.now.nav.hinted) { told = true; said.textContent = `Bild bewegen: Zieh an den Griffen. ${mac ? 'Auf dem Trackpad mit zwei Fingern streichen, spreizen zum Heranholen.' : 'Oder mittlere Maustaste ziehen, am Rad drehen, rechte Taste zum Umsehen.'}`; hint.hidden = false; }
  } };
}

/** Würfel in der Ecke: zeigt, wie man gerade blickt. Eine Fläche anklicken stellt den Blick gerade, Ziehen dreht. */
export function viewCube(nav: Navigator, key: (id: string) => string): { el: HTMLElement; draw(): void } {
  const PLACE: Record<Side, string> = { front: '', back: 'rotateY(180deg)', left: 'rotateY(-90deg)', right: 'rotateY(90deg)', top: 'rotateX(90deg)', bottom: 'rotateX(-90deg)' }, sides = Object.keys(SIDES) as Side[];
  const box = h('div.ed-cube-box', ...sides.map((s) => h('button.ed-cube-face', { type: 'button', tabindex: '-1', 'data-side': s, title: `Blick von ${{ front: 'vorn', back: 'hinten', left: 'links', right: 'rechts', top: 'oben', bottom: 'unten' }[s]} (${key(CMD(s))}). Ziehen dreht`, style: `transform:${PLACE[s]} translateZ(24px)` }, SIDE[s])), ...(['x', 'y', 'z'] as const).map((a) => h(`b.ed-cube-ax.${a}`, a.toUpperCase()))), scene = h('div.ed-cube', { title: '' }, box);
  const flat = h<HTMLButtonElement>('button.ed-cube-flat', { type: 'button', 'data-nav': 'flat', onclick: () => nav.toggleFlat() }), pick = h<HTMLButtonElement>('button.ed-cube-pick', { type: 'button', 'aria-haspopup': 'menu', title: 'Blick von einer Seite wählen', 'data-nav': 'sides', onclick: () => { const r = pick.getBoundingClientRect(); openMenu([...sides.map((s): MenuItem => ({ label: SIDE[s], key: key(CMD(s)), run: () => nav.side(s) })), LINE, { label: 'Ohne Tiefe', checked: nav.flat, key: key('view.flat'), run: () => nav.toggleFlat() }], r.left, r.bottom + 2); } }, 'Seiten', icon('down'));
  scene.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); const side = (e.target as HTMLElement).closest<HTMLElement>('[data-side]')?.dataset.side as Side | undefined; let x = 0, y = 0, moved = false; drag(e, (dx, dy) => { if (!moved && Math.hypot(dx, dy) < 4) return; moved = true; nav.turn((dx - x) * 1.6, (dy - y) * 1.6); x = dx; y = dy; }, (canceled) => { if (!moved && !canceled && side) nav.side(side); }); });
  const el = h('div.ed-cube-wrap', scene, h('div.ed-cube-row', pick, flat)); let was = '';
  return { el, draw() {
    if (!nav.eye.ready) return; const p = nav.eye.pose(), k = `${p.yaw.toFixed(3)}/${p.pitch.toFixed(3)}/${nav.flat}`; if (k === was) return; was = k; const c = Math.cos(p.pitch), s = Math.sin(p.pitch), sy = Math.sin(p.yaw), cy = Math.cos(p.yaw), r = [-cy, 0, sy], u = [sy * s, c, cy * s], f = [sy * c, -s, cy * c], n = (v: number) => v.toFixed(5);
    /* Spalten: wohin die Achsen des Würfels im Bild zeigen; im Browser läuft y nach unten und z zum Auge. */ box.style.transform = `matrix3d(${[r[0], -u[0]!, -f[0]!, 0, -r[1]!, u[1], f[1], 0, r[2], -u[2]!, -f[2]!, 0, 0, 0, 0, 1].map((v) => n(v!)).join()})`;
    /* Schrift an den Achsen steht immer gerade und liegt vor dem Würfel, wenn die Achse zum Auge zeigt. */ box.querySelectorAll<HTMLElement>('.ed-cube-ax').forEach((e, i) => { const at = [[46, 0, 0], [0, -46, 0], [0, 0, 46]][i]!, inv = [r[0], -r[1]!, r[2], -u[0]!, u[1], -u[2]!, -f[0]!, f[1], -f[2]!]; e.style.opacity = -f[i]! > 0.8 ? '0' : '1'; e.style.transform = `translate3d(${at.map((v) => `${v}px`).join()}) matrix3d(${[inv[0], inv[1], inv[2], 0, inv[3], inv[4], inv[5], 0, inv[6], inv[7], inv[8], 0, 0, 0, 0, 1].map((v) => n(v!)).join()})`; });
    flat.textContent = nav.flat ? 'ohne Tiefe' : 'mit Tiefe'; flat.setAttribute('aria-pressed', String(nav.flat)); flat.title = nav.flat ? `Alles ist überall gleich groß, wie auf einem Plan. Klick zeigt wieder Tiefe (${key('view.flat')})` : `Klick zeigt das Bild ohne Tiefe, wie auf einem Plan (${key('view.flat')})`;
  } };
}

/** Menü „Mehr“: gemerkte Ansichten und Einstellungen */
export function moreMenu(nav: Navigator, views: Views, o: { ask(value: string): Promise<string | null>; settings(): void }): MenuItem[] {
  const { eye } = nav, scope = eye.scope, l = eye.ready ? views.of(scope) : [], set = prefs.now.nav;
  return [
    { label: 'Ansicht merken …', icon: 'star', disabled: !eye.ready, run: () => void (async () => { const n = await o.ask(views.fresh(scope)); if (n?.trim()) views.save(scope, n.trim(), eye.pose()); })() }, ...l.map((v): MenuItem => ({ label: v.name, icon: 'camera', run: () => nav.to(v.pose) })), ...(l.length ? [{ label: 'Gemerkte löschen', icon: 'trash', items: l.map((v): MenuItem => ({ label: v.name, danger: true, run: () => views.drop(scope, v.name) })) }] : []), LINE,
    { label: 'Eingabegerät', icon: 'gameplay', items: ([['auto', 'Selbst erkennen'], ['mouse', 'Maus: Rad holt heran'], ['trackpad', 'Trackpad: zwei Finger schieben']] as const).map(([k, label]) => ({ label, checked: set.device === k, run: () => prefs.nav({ device: k }) })) },
    { label: 'Tempo der Kamera', icon: 'move', items: ([[0.25, 'Sehr ruhig'], [0.5, 'Ruhig'], [1, 'Gewöhnlich'], [1.6, 'Schnell'], [2.5, 'Sehr schnell']] as const).map(([v, label]) => ({ label, checked: Math.abs(set.speed - v) < 0.01, run: () => prefs.nav({ speed: v }) })) },
    { label: 'Heranholen andersherum', checked: set.flip, run: () => prefs.nav({ flip: !set.flip }) }, { label: 'Alle Einstellungen …', icon: 'settings', run: o.settings }, LINE, { label: 'Leiste und Würfel ausblenden', icon: 'eyeoff', run: () => prefs.nav({ bar: false }) },
  ];
}
/** Einstellungen zu Kamera und Anfassern, für das Fenster „Projekt“ und als eigener Dialog */
export function navSettings(): HTMLElement[] {
  const n = () => prefs.now.nav, row = (label: string, el: HTMLElement, hint: string) => h('div.ed-field', h('span.ed-lab', { title: hint }, label), el), check = (label: string, get: () => boolean, set: (v: boolean) => void) => h('label.ed-row', h('input', { type: 'checkbox', checked: get(), onchange: (e: Event) => set((e.target as HTMLInputElement).checked) }), label);
  return [row('Eingabegerät', selectInput([{ value: 'auto', label: 'Selbst erkennen' }, { value: 'mouse', label: 'Maus' }, { value: 'trackpad', label: 'Trackpad' }], () => n().device, (v) => prefs.nav({ device: v as 'auto' }), 'Eingabegerät').el, 'Erkennt der Editor Maus und Trackpad nicht richtig, lege es hier fest.'), row('Tempo der Kamera', numberInput({ get: () => n().speed, set: (v) => prefs.nav({ speed: v }), min: 0.1, max: 4, step: 0.1, unit: '×', label: 'Tempo der Kamera' }).el, 'Gilt für Trackpad, Rad, Fliegen und die Griffe der Leiste'), row('Empfindlichkeit', numberInput({ get: () => Math.round(n().pull * 100), set: (v) => prefs.nav({ pull: v / 100 }), min: 5, max: 200, step: 5, unit: '%', label: 'Empfindlichkeit der Anfasser' }).el, 'So weit folgt das Gewählte beim Ziehen der Maus'), row('', check('Heranholen andersherum', () => n().flip, (v) => prefs.nav({ flip: v })), 'Rad und Kneifen umkehren'), row('', check('Leiste und Würfel im Bild', () => n().bar, (v) => prefs.nav({ bar: v })), 'Auch im Menü Ansicht')];
}
