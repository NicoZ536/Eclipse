/** Archiv: Fähigkeiten, Aufzeichnungen, Geschichte, Synergien, Bestiarium. */
import { EXPEDITION_REGIONS, STORY_REGIONS } from '../../contracts/ids';
import { SPECIALS } from '../../data/specials';
import { abilityCost, canAfford, entryHint, learnables, learnBlock, unlockAbility, type Learnable } from '../../meta/actions';
import { Enemies, Regions, Synergies } from '../../sim/registry';
import type { Ui, View } from '../core/ctx';
import { h, type Child } from '../core/dom';
import { DIFFICULTY_NAME, nbsp, num1 } from '../core/format';
import { empty, iconBtn } from '../core/widgets';
import { ELEMENT_COLOR, ELEMENT_NAME, engraved, icon } from '../icons/icon';
import { affinities, bestiary, FAMILY, loreGroups, ROLE, synergyCues, visions, type Cue } from './buildings/library';
import { fellows } from './buildings/partner';
import { actBar, buildingView, detail, hush, split, type BuildingView } from './buildings/shared';
import { vignetteSvg } from './buildings/vignettes';

const KIND: Record<Learnable['kind'], { many: string; one: string }> = { ability: { many: 'Fähigkeiten', one: 'Fähigkeit' }, ultimate: { many: 'Ultimative Fähigkeiten', one: 'Ultimative Fähigkeit' }, special: { many: 'Spezialgegenstände', one: 'Spezialgegenstand' } };

export function archivePanel(ui: Ui, arg?: string): View {
  const { app } = ui, pick: Record<string, string> = {}, choose = (tab: string, id: string) => () => { ui.click(); pick[tab] = id; view.redraw(); };
  const row = (tab: string, id: string, on: boolean, lead: Child, title: string, sub: Child, end?: Child, cls = '') => h('button.bl-row', { type: 'button', 'aria-pressed': String(on), 'data-fk': tab + id, class: cls, onclick: choose(tab, id) }, lead, h('span', h('b', title), sub ? h('small', sub) : null), end);

  // ---- Fähigkeiten
  const teach = () => {
    const p = app.profile, c = app.character!, all = learnables(c), known = (l: Learnable) => c.unlockedAbilities.includes(l.id), ready = (l: Learnable) => !learnBlock(p, c, l.id);
    const cur = all.find((l) => l.id === pick.teach) ?? all.find(ready) ?? all[0]; if (!cur) return empty('archive', 'Leere Regale', 'Für deine Klasse gibt es hier noch nichts.');
    const el = (l: Learnable) => l.def?.element ?? 'physical', sp = (l: Learnable) => SPECIALS.find((s) => s.id === l.id), glyph = (l: Learnable) => l.def?.icon || sp(l)?.icon || l.id;
    const rune = (l: Learnable) => h('span.rune', { style: `--e:${ELEMENT_COLOR[el(l)]}`, class: l.kind === 'ultimate' ? 'ult' : '' }, engraved(glyph(l), l.def?.element));
    const state = (l: Learnable) => (known(l) ? h('span.good', 'Erlernt') : ready(l) ? h('span.gold', 'Bereit zum Erlernen') : learnBlock(p, c, l.id));
    const list = h('div.bl-grid.scroll', { 'data-keep': 'teach' }, (['ability', 'ultimate', 'special'] as const).map((k) => { const of = all.filter((l) => l.kind === k); return of.length ? [h('h4', KIND[k].many), h('div.ar-rows', of.map((l) => row('teach', l.id, l === cur, rune(l), l.name, state(l), known(l) ? icon('check', undefined, 'good') : ready(l) ? null : icon('lock', undefined, 'faint'), known(l) || ready(l) ? '' : 'far')))] : null; }));
    const d = cur.def, fact = (k: string, v: string) => h('li', h('small', k), h('b', v)), cost = abilityCost(p, c, cur.id), done = known(cur);
    return split(list, detail('teach-' + cur.id, [h('div.al-head', rune(cur), h('div', h('h3', cur.name), h('p.dim', `${KIND[cur.kind].one}${d ? ' · ' + ELEMENT_NAME[d.element] : ''}`))), h('p', nbsp(d?.desc || sp(cur)?.desc || 'Dazu gibt es keine Beschreibung.')),
      d ? h('ul.ar-facts', cur.kind === 'ultimate' ? fact('Aufladung', 'durch Treffer') : fact('Abklingzeit', d.cooldown ? `${num1(d.cooldown)} s` : 'keine'), d.energy ? fact('Energie', num1(d.energy)) : null, d.stamina ? fact('Ausdauer', num1(d.stamina)) : null, fact('Reichweite', d.aim === 'self' ? 'um dich' : `${num1(d.range)} m`), fact('Ab Level', String(cur.level))) : null, done ? h('p.bl-note', 'Im Charakterfenster kannst du sie auf einen Platz legen.') : null],
    done ? null : actBar(ui, { label: 'Erlernen', icon: 'archive', cost, block: learnBlock(p, c, cur.id), run: () => { pick.teach = cur.id; ui.act(unlockAbility(cur.id), undefined, 'ui_ability_learn'); } })));
  };

  // ---- Aufzeichnungen
  const records = () => {
    const groups = loreGroups(app.profile), found = groups.flatMap((g) => g.found), total = groups.reduce((s, g) => s + g.total, 0);
    if (!found.length) return h('div.ar-bare', hush('archive', 'Du hast mir noch keine Aufzeichnungen mitgebracht.', total ? `Draußen liegen ${total} Aufzeichnungen verstreut. Halte unterwegs Ausschau nach losen Blättern und Tafeln.` : 'Halte unterwegs Ausschau nach losen Blättern und Tafeln.'));
    const i = Math.max(0, found.findIndex((x) => x.id === pick.records)), cur = found[i]!, step = (d: number) => { pick.records = found[(i + d + found.length) % found.length]!.id; view.redraw(); };
    return split(h('div.bl-grid.scroll', { 'data-keep': 'records' }, h('p.ar-count', h('b', found.length), ` von ${total} Aufzeichnungen gefunden`), groups.map((g) => [h('h4', g.name, h('small', ` ${g.found.length}/${g.total}`)), h('div.ar-rows', g.found.map((x) => row('records', x.id, x === cur, icon('scroll'), x.title, x.from || null)), g.total > g.found.length ? h('div.ar-blanks', { 'aria-label': `${g.total - g.found.length} leere Seiten` }, Array.from({ length: Math.min(12, g.total - g.found.length) }, () => h('i')), h('small', g.total - g.found.length === 1 ? 'Eine Seite ist noch leer' : `${g.total - g.found.length} Seiten sind noch leer`)) : null)])),
      h('article.sheet.paper.ar-page', h('div.scroll', { 'data-keep': 'page-' + cur.id }, h('h3', cur.title), cur.from ? h('p.dim', cur.from) : null, h('div.rule', h('i')), cur.text.map((t) => h('p', t)), cur.region ? h('div.ar-vig', { html: vignetteSvg(cur.region) }) : null), found.length > 1 ? h('footer', iconBtn(ui, 'back', 'Vorige Aufzeichnung', () => step(-1)), h('span', `${i + 1} / ${found.length}`), iconBtn(ui, 'next', 'Nächste Aufzeichnung', () => step(1))) : null), 'records');
  };

  // ---- Geschichte
  const chronicle = () => {
    const p = app.profile, s = p.story, seen = visions(p);
    return h('div.ar-story', h('div.scroll', { 'data-keep': 'story' }, EXPEDITION_REGIONS.map((id, i) => {
      const r = Regions.find(id); if (!r) return null; const open = s.unlockedRegions.includes(id), foe = r.boss ? Enemies.find(r.boss) : null, won = r.boss ? s.bosses[r.boss] : undefined;
      if (!open) return h('section.ar-chapter.blank', h('div.ar-vig', h('i.ar-ring')), h('div', h('h3', STORY_REGIONS.includes(id) ? `Kapitel ${i + 1}` : `Nebenweg: ${r.name}`), h('p.dim', 'Diese Seite ist noch unbeschrieben.'), h('p.ar-hint', icon('lock'), entryHint(p, id, 'wanderer') ?? '')));
      return h('section.ar-chapter', h('div.ar-vig', { html: vignetteSvg(id, true) }), h('div', h('h3', r.name), h('p.ar-sub', r.subtitle), h('p', r.desc),
        won && foe ? h('p.ar-seal', icon('crown'), h('span', h('b', `${foe.name} ist gefallen.`), foe.boss?.epitaph ? ` ${foe.boss.epitaph}` : '', h('small', `Schon besiegt auf: ${DIFFICULTY_NAME[won]}`))) : h('p.ar-hint', icon('eye'), 'Den Boss dieses Gebiets hast du noch nicht besiegt.')));
    }), seen.length ? h('section.ar-visions', h('h3', 'Was dir die Glut gezeigt hat'), seen.map((v) => h('div', h('h4', v.title.replace(/^Vision: /, '')), v.text.map((t) => h('p', t))))) : null));
  };

  // ---- Synergien
  const cue = (c: Cue) => h('li', { style: `--e:${c.element ? ELEMENT_COLOR[c.element] : 'var(--moon)'}` }, h('span.rune', engraved(c.icon, c.element)), h('span', c.word));
  const synergies = () => {
    const all = Synergies.all(), group = fellows(app).length > 1, cur = all.find((x) => x.id === pick.syn) ?? all[0]; if (!cur) return empty('duo', 'Noch unerforscht', 'Ysolde sammelt noch, welche Elemente zusammenwirken.'); const q = synergyCues(cur), or = (l: Cue[]): Child => h('ul.ar-cues', l.map(cue));
    return split(h('div.bl-grid.scroll', { 'data-keep': 'syn' }, h('div.ar-rows.two', all.map((x) => row('syn', x.id, x === cur, h('span.rune', { style: `--e:${ELEMENT_COLOR[x.element]}` }, engraved(x.icon, x.element)), x.name, x.coop ? h('span.with', group ? 'Nur gemeinsam' : 'Nur zu zweit') : 'Auch allein')))),
      detail('syn-' + cur.id, [h('div.al-head', h('span.rune', { style: `--e:${ELEMENT_COLOR[cur.element]}` }, engraved(cur.icon, cur.element)), h('div', h('h3', cur.name), h('p', { class: cur.coop ? 'with' : 'dim' }, cur.coop ? (group ? 'Braucht zwei Helden. Welche zwei von euch, ist egal.' : 'Braucht zwei Helden. Dein Begleiter zählt.') : `Gelingt auch allein, ${group ? 'gemeinsam' : 'zu zweit'} aber leichter.`))), h('p', cur.desc), h('div.ar-recipe', h('div', h('h4', 'Zuerst'), or(q.setup)), icon('next', undefined, 'faint'), h('div', h('h4', 'Dann'), or(q.trigger))), (q.setup.length > 1 || q.trigger.length > 1) ? h('p.bl-note', 'Von jeder Seite reicht eines.') : null]));
  };

  // ---- Bestiarium
  const beasts = () => {
    const all = bestiary(app.profile), known = all.filter((b) => b.known), cur = known.find((b) => b.def.id === pick.beast) ?? known[0]; if (!cur) return empty('skull', 'Noch keine Begegnung', 'Wenn du draußen einem Wesen begegnest, trägt Ysolde es hier ein.');
    const d = cur.def, f = FAMILY[d.family], a = affinities(d), marks = (cap: string, l: typeof a.weak) => (l.length ? h('div', h('h4', cap), h('ul.ar-cues.row', l.map((e) => cue({ icon: e, element: e, word: ELEMENT_NAME[e] })))) : null);
    return split(h('div.bl-grid.scroll', { 'data-keep': 'beast' }, h('p.ar-count', h('b', known.length), ` von ${all.length} Wesen beschrieben`), h('div.ar-rows.two', known.map((b) => row('beast', b.def.id, b === cur, h('span.rune', engraved(FAMILY[b.def.family].icon)), b.def.name, FAMILY[b.def.family].word))), all.length > known.length ? h('div.ar-blanks', Array.from({ length: Math.min(12, all.length - known.length) }, () => h('i')), h('small', `${all.length - known.length} noch unbekannt`)) : null),
      detail('beast-' + d.id, [h('div.al-head', h('span.rune', engraved(f.icon)), h('div', h('h3', d.name), h('p.dim', d.boss?.title ?? `${f.word}, ${ROLE[d.role]}`))), d.desc ? h('p', d.desc) : null, d.boss?.epitaph ? h('p.bl-note', d.boss.epitaph) : null, marks('Schwach gegen', a.weak), marks('Stark gegen', a.strong), h('div', h('h4', 'Gesichtet in'), h('p.dim', cur.regions.filter((r) => app.profile.story.unlockedRegions.includes(r)).map((r) => Regions.find(r)?.name).join(', ')))]));
  };

  const view: BuildingView = buildingView(ui, 'archive', [
    { id: 'teach', label: 'Fähigkeiten', short: 'Lehren', icon: 'archive', draw: teach, badge: () => { const p = app.profile, c = app.character; return c ? learnables(c).filter((l) => !learnBlock(p, c, l.id) && canAfford(p, abilityCost(p, c, l.id) ?? {})).length : 0; } },
    { id: 'records', label: 'Aufzeichnungen', short: 'Schriften', icon: 'scroll', draw: records }, { id: 'story', label: 'Geschichte', icon: 'quill', draw: chronicle },
    { id: 'syn', label: 'Synergien', icon: 'duo', draw: synergies }, { id: 'beasts', label: 'Bestiarium', short: 'Bestien', icon: 'skull', draw: beasts },
  ], { start: arg });
  return view;
}
