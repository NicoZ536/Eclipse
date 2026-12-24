/** Blatt „Talente“: drei Sternbilder je Klasse, Einzelansicht und Lernen. */
import type { TalentDef } from '../../../contracts/defs';
import { learnTalent, resetTalents, talentResetCost, talentStatus } from '../../../meta/actions';
import { Talents } from '../../../sim/registry';
import type { Ui } from '../../core/ctx';
import { h, type Child } from '../../core/dom';
import { nbsp } from '../../core/format';
import { attachTip } from '../../core/tip';
import { btn, empty, iconBtn } from '../../core/widgets';
import { engraved, icon } from '../../icons/icon';
import type { HeroPage } from '../character';
import { confirmReset, points } from './parts';
import { figure } from './figures';
import { canLearn, detour, pathTo, placeOf, specTrees, spentIn, toNextRow, treeLinks, type SpecTree } from './tree';

export const KIND_NAME: Record<TalentDef['kind'], string> = { passive: 'Passiv', upgrade: 'Verbesserung', alternate: 'Wandlung', keystone: 'Schlüsseltalent', synergy: 'Synergie' };
const KIND_HINT: Record<TalentDef['kind'], string> = { passive: 'wirkt immer', upgrade: 'stärkt eine Fähigkeit', alternate: 'verändert eine Fähigkeit', keystone: 'prägt deinen Stil', synergy: 'belohnt Zusammenspiel' };
const poly = (n: number, r: number, r2 = r, turn = 0) => Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * Math.PI * 2, k = i % 2 ? r2 : r; return `${(30 + Math.sin(a) * k).toFixed(1)} ${(30 - Math.cos(a) * k).toFixed(1)}`; }).join('L');
/** Gestochene Fassung je Talentart: Kreis, Raute, Sechseck, Stern, verschlungene Ringe. */
const SHAPE: Record<TalentDef['kind'], [string, string]> = {
  passive: ['M30 6a24 24 0 1 0 .01 0Z', 'M30 10.500a19.500 19.500 0 1 0 .01 0Z'],
  upgrade: ['M30 1.500 58.500 30 30 58.500 1.500 30Z', 'M30 8 52 30 30 52 8 30Z'],
  alternate: [`M${poly(6, 28)}Z`, `M${poly(6, 23)}Z`],
  keystone: [`M${poly(16, 29.500, 22.500)}Z`, 'M30 11a19 19 0 1 0 .01 0Z'],
  synergy: ['M30 12.700A20 20 0 1 0 30 47.300A20 20 0 1 0 30 12.700Z', 'M20 15a15 15 0 1 0 .01 0ZM40 15a15 15 0 1 0 .01 0Z'],
};
const shape = (k: TalentDef['kind']) => { const [a, b] = SHAPE[k], e = h('i.t-shape'); e.innerHTML = `<svg viewBox="-1 -1 62 62"><path class="s-fill" d="${a}"/><path class="s-line" d="${a}"/><path class="s-fine" d="${b}"/></svg>`; return e; };

let lastSpec = 0; /** Für den ersten Punkt: was hier zu tun ist */ const NEXT = 'Wähle einen leuchtenden Stern, um ihn zu lernen.';
export function talentsTab(ui: Ui, again: () => void): HeroPage {
  const { app } = ui; let sel: string | null = null;
  const hero = () => app.character!;
  const reset = async () => { if (await confirmReset(ui, 'Talente', talentResetCost(app.profile, hero()))) ui.act(resetTalents()); };

  const node = (t: TalentDef, tree: SpecTree, flat: boolean): Child => {
    const c = hero(), s = talentStatus(c, t.id), p = placeOf(t, tree.rows, flat), can = canLearn(c, t.id);
    const n = h('button.talent', { type: 'button', class: `k-${t.kind} s-${s.state}${can ? ' can' : ''}${sel === t.id ? ' sel' : ''}`, style: `left:${(p.x * 100).toFixed(2)}%;top:${(p.y * 100).toFixed(2)}%`, 'data-fk': 't-' + t.id, 'aria-label': `${t.name}, ${KIND_NAME[t.kind]}, Rang ${s.rank} von ${t.maxRank}${s.reason ? ', ' + s.reason : ''}`, 'aria-pressed': String(sel === t.id), onclick: () => { ui.click(); sel = t.id; again(); reveal(t.id); } },
      shape(t.kind), engraved(t.icon || t.id), h('b.t-rank', t.maxRank > 1 || s.rank ? `${s.rank}/${t.maxRank}` : icon(s.state === 'locked' ? 'lock' : 'plus')));
    attachTip(ui, n, () => h('div.t-tip', h('h4', t.name), h('small', `${KIND_NAME[t.kind]}, Rang ${s.rank}/${t.maxRank}`), h('p', nbsp(t.desc(Math.max(1, s.rank)))), s.reason ? h('p.bad', s.reason) : null), false); return n;
  };
  const chart = (tree: SpecTree, flat: boolean): HTMLElement => {
    const c = hero(), way = sel ? pathTo(tree, sel) : null, at = (t: TalentDef) => { const p = placeOf(t, tree.rows, flat); return [p.x * 300, p.y * 300] as const; };
    let lines = ''; for (const l of treeLinks(c, tree)) {
      const [x1, y1] = at(l.from), [x2, y2] = at(l.to), bend = detour(l, tree.talents), bx = flat ? 0 : bend, by = flat ? bend : 0, via = (k: number) => `${(x1 + (x2 - x1) * k + bx).toFixed(1)} ${(y1 + (y2 - y1) * k + by).toFixed(1)}`, d = bend ? `M${x1} ${y1}C${via(0.25)} ${via(0.75)} ${x2} ${y2}` : `M${x1} ${y1}L${x2} ${y2}`;
      const on = way?.has(l.to.id) && l.state !== 'lit' ? ' way' : ''; lines += `<path class="${l.state}${on}" data-to="${l.to.id}" d="${d}"/>${l.state === 'lit' ? `<path class="fine" d="${d}"/>` : ''}`;
    }
    const sky = h('i.t-sky'); sky.innerHTML = `<svg viewBox="0 0 300 300" preserveAspectRatio="none">${dust(tree.spec.id)}${lines}</svg>`;
    const gates = tree.gates.map((g, r) => { if (!g || r === 0) return null; const met = spentIn(c, tree, r) >= g; return h('span.gate', { class: met ? 'met' : '', style: `--at:${((r / tree.rows) * 100).toFixed(2)}%`, title: `${g} Punkte in den Reihen davor` }, h('b', g)); });
    return h('div.chart', { class: flat ? 'flat' : '', style: `--rows:${tree.rows}` }, figure(tree.spec.id, spentIn(c, tree) / tree.talents.reduce((s, t) => s + t.maxRank, 0)), sky, gates, tree.talents.map((t) => node(t, tree, flat)));
  };
  const heading = (t: SpecTree) => h('header.spec-head', engraved(t.spec.icon || t.spec.id), h('div', h('h3', t.spec.name), h('p', t.spec.desc)), h('b', { title: 'Vergebene Punkte' }, spentIn(hero(), t), h('small', 'Punkte')));

  /** Hochkant nimmt das Blatt Platz weg: den gewählten Stern in den Rest des Himmels holen */
  const reveal = (id: string) => requestAnimationFrame(() => {
    const e = ui.root.querySelector<HTMLElement>(`[data-fk="t-${id}"]`), box = e?.closest<HTMLElement>('.skies'); if (!e || !box) return; const a = e.getBoundingClientRect(), b = box.getBoundingClientRect(), pad = 26;
    if (a.top < b.top + pad || a.bottom > b.bottom - pad) box.scrollTop += a.top + a.height / 2 - b.top - b.height / 2;
  });
  /** Der Stern flammt auf und seine Linie zündet; erst nach dem Neuaufbau, sonst wäre die Bewegung sofort zu Ende */
  const flare = (id: string) => requestAnimationFrame(() => {
    const e = ui.root.querySelector<HTMLElement>(`[data-fk="t-${id}"]`); if (!e || ui.root.matches('.reduced')) return; const rays = h('i.t-burst'); e.append(rays); e.querySelector('.t-shape')?.animate?.([{ transform: 'scale(1.5)' }, { transform: getComputedStyle(e.querySelector('.t-shape')!).transform }], { duration: 320, easing: 'cubic-bezier(.2,.8,.3,1)' });
    const a = rays.animate?.([{ transform: 'scale(.4)', opacity: 1 }, { transform: 'scale(2.1) rotate(24deg)', opacity: 0 }], { duration: 560, easing: 'ease-out' }); if (a) a.onfinish = a.oncancel = () => rays.remove(); else rays.remove();
    e.closest('.chart')?.querySelectorAll(`[data-to="${id}"]`).forEach((l) => l.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 360 }));
  });
  const detail = (t: TalentDef): Child => {
    const c = hero(), s = talentStatus(c, t.id), can = canLearn(c, t.id), why = s.state === 'maxed' ? 'Höchster Rang erreicht' : s.reason ?? (c.talentPoints < 1 ? 'Keine Talentpunkte frei' : null);
    // Mehrere Ränge desselben Talents werden zügig hintereinander gelernt.
    const learn = btn(ui, s.state === 'maxed' ? 'Vollendet' : s.rank ? 'Weiter lernen' : 'Lernen', () => { if (ui.act(learnTalent(t.id), '', 'levelup').ok) flare(t.id); }, { tone: 'primary', disabled: !can, fk: 'learn', sound: false }); learn.dataset.rapid = '';
    return [h('header.ab-head', h('span.talent.still', { class: `k-${t.kind} s-${s.state}` }, shape(t.kind), engraved(t.icon || t.id)), h('div', h('h3', t.name), h('p.dim', `${KIND_NAME[t.kind]}, ${KIND_HINT[t.kind]}`)), iconBtn(ui, 'close', 'Schließen', () => { sel = null; again(); }, 'sheet-close')),
      h('div.detail-scroll.scroll', { 'data-keep': 't-' + t.id },
        t.maxRank > 1 ? h('p.ranks', Array.from({ length: t.maxRank }, (_, i) => h('i', { class: i < s.rank ? 'on' : '' })), h('span', `Rang ${s.rank} von ${t.maxRank}`)) : null,
        h('div.rank-pair', s.rank ? h('div.rank-text', h('small', t.maxRank > 1 ? 'Jetzt' : 'Erlernt'), h('p', nbsp(t.desc(s.rank)))) : null, s.rank < t.maxRank ? h('div.rank-text.next', h('small', s.rank ? 'Nächster Rang' : 'Mit dem ersten Punkt'), h('p', nbsp(t.desc(s.rank + 1)))) : null),
        t.requires.length ? h('p.dim.small', 'Baut auf: ', t.requires.map((r) => Talents.find(r)?.name ?? r).join(', ')) : null),
      h('footer.detail-foot', why && s.state !== 'maxed' ? h('p.why', icon('lock'), why) : null, learn)];
  };
  const next = (t: SpecTree) => { const n = toNextRow(hero(), t); return h('p.sky-next', n ? ['Nächste Reihe: noch ', h('b', n)] : 'Alle Reihen offen'); };
  const legend = (trees: SpecTree[], only: SpecTree | null): Child => {
    const kinds = [...new Set(trees.flatMap((t) => t.talents.map((x) => x.kind)))];
    return h('div.detail-empty.scroll', { 'data-keep': 'legend' }, hero().talentPoints ? h('p.t-next', NEXT) : null, only ? [h('h3', only.spec.name), h('p', only.spec.desc), next(only)] : [h('h3', 'Drei Sternbilder'), h('p', 'Jeder Punkt entzündet einen Stern. Du kannst alle drei Sternbilder mischen.')],
      h('ul.t-legend', kinds.map((k) => h('li', h('span.talent.still.s-available', { class: 'k-' + k }, shape(k)), h('span', h('b', KIND_NAME[k]), h('small', KIND_HINT[k]))))), h('p.dim.small', 'Die Zahl am Rand zeigt, wie viele Punkte du davor im selben Bild brauchst.'));
  };

  const view = (): Child => {
    const c = hero(), trees = specTrees(c.classId); if (!trees.length) return empty('star', 'Noch keine Talente', 'Für deine Klasse gibt es hier noch kein Sternbild.');
    const one = ui.phone, flat = one && !ui.portrait; lastSpec = Math.min(lastSpec, trees.length - 1); const picked = trees.flatMap((t) => t.talents).find((t) => t.id === sel), shown = one ? [trees[lastSpec]!] : trees, any = Object.keys(c.talents).length > 0;
    const pts = points(c.talentPoints, 'Punkt', 'Punkte'), clear = one ? iconBtn(ui, 'refresh', 'Talente zurücksetzen', () => void reset(), 'reset') : btn(ui, 'Zurücksetzen', () => void reset(), { tone: 'quiet', icon: 'refresh', disabled: !any, fk: 't-reset' }); if (one) (clear as HTMLButtonElement).disabled = !any;
    return [
      h('div.sky-col', h('div.sky-bar', one ? h('div.groups.specbar', { role: 'radiogroup', 'aria-label': 'Spezialisierung' }, trees.map((t, i) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(i === lastSpec), 'data-fk': 'spec-' + i, onclick: () => { ui.click(); lastSpec = i; sel = null; again(); } }, icon(t.spec.icon || t.spec.id), h('span', t.spec.name), h('small', spentIn(c, t))))) : pts, one ? [pts, next(shown[0]!)] : null, one && ui.portrait && c.talentPoints ? h('small.t-next', NEXT) : null, clear),
        h('div.skies.scroll.xy', { 'data-keep': 'sky-' + (one ? lastSpec : 'all') }, shown.map((t) => h('section.sky', one ? null : heading(t), chart(t, flat))))),
      h('aside.ab-detail', { class: picked ? 'open' : '' }, picked ? detail(picked) : legend(trees, one ? shown[0]! : null)),
    ];
  };
  return { view, back: () => { if (sel) { sel = null; again(); return true; } return false; } };
}
/** Sternenstaub, je Sternbild fest gestreut. */
function dust(seed: string): string {
  let s = 7; for (let i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) >>> 0; const r = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); let d = '';
  for (let i = 0; i < 60; i++) d += `M${(r() * 300).toFixed(1)} ${(r() * 300).toFixed(1)}h.01`; return `<path class="dust" d="${d}"/>`;
}
