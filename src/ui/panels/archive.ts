/** Archiv: Lehren als Buchrücken im Regal, Aufzeichnungen als Blätter, die Geschichte, Synergien als Rezepte und das Bestiarium. */
import { knownRegions, specialShown } from '../../meta/aside';
import { EXPEDITION_REGIONS, STORY_REGIONS, type RegionId } from '../../contracts/ids';
import { SPECIALS } from '../../data/specials';
import { abilityCost, canAfford, entryHint, learnables, learnBlock, unlockAbility, type Learnable } from '../../meta/actions';
import { Abilities, Enemies, Regions, Synergies } from '../../sim/registry';
import type { Ui, View } from '../core/ctx';
import { h, type Child } from '../core/dom';
import { asSubject, DIFFICULTY_NAME, nbsp, num1 } from '../core/format';
import { ELEMENT_COLOR, ELEMENT_NAME, engraved, icon } from '../icons/icon';
import { affinities, bestiary, familyOf, loreGroups, RANK_NAME, roleOf, synergyCues, traitsOf, visions, type Beast, type Cue, type Rank } from './buildings/library';
import { fellows } from './buildings/partner';
import { listed } from './buildings/lack';
import { actBar, pips, toWorks } from './buildings/shared';
import { vignetteSvg } from './buildings/vignettes';
import { plateImg } from './stations/art/etch';
import { libraryBack, libraryFront } from './stations/art/library';
import { portrait, portraitUrl } from './stations/portrait';
import { sheetHead, stationView, type Sheet, type StageView } from './stations/stage';

const KIND: Record<Learnable['kind'], string> = { ability: 'Fähigkeit', ultimate: 'Ultimative Fähigkeit', special: 'Spezialgegenstand' };

export function archivePanel(ui: Ui, arg?: string): View {
  const { app } = ui, choose = (id: string) => () => { ui.click(); view.pick(id); }, inTurn = (ids: readonly string[]) => (by: 1 | -1) => view.pick(ids[(ids.indexOf(view.picked ?? '') + by + ids.length) % ids.length]!);
  const cue = (c: Cue) => h('li', { style: `--e:${c.element ? ELEMENT_COLOR[c.element] : 'var(--moon)'}` }, h('span.rune', engraved(c.icon, c.element)), h('span', c.word));

  // ---- Lehren: ein Buch je Fähigkeit
  const books = () => learnables(app.character!).filter((l) => specialShown(app.profile, app.character!, l.id)), known = (l: Learnable) => app.character!.unlockedAbilities.includes(l.id), barred = (l: Learnable) => learnBlock(app.profile, app.character!, l.id), ripe = (l: Learnable) => !known(l) && !barred(l) && canAfford(app.profile, abilityCost(app.profile, app.character!, l.id) ?? {});
  const el = (l: Learnable) => l.def?.element ?? 'physical', sp = (l: Learnable) => SPECIALS.find((s) => s.id === l.id), glyph = (l: Learnable) => l.def?.icon || sp(l)?.icon || l.id;
  const spine = (l: Learnable, i: number) => { const why = known(l) ? null : barred(l); return h('button.lib-book', { type: 'button', 'data-pick': l.id, 'data-fk': 'teach' + l.id, 'aria-pressed': 'false', class: [l.kind, known(l) ? 'known' : why ? 'shut' : 'ripe'].join(' '), style: `--e:${ELEMENT_COLOR[el(l)]};--tall:${[100, 93, 97, 90][(i * 7 + l.name.length) % 4]}%`, 'aria-label': `${l.name}, ${known(l) ? 'erlernt' : why ?? 'bereit zum Erlernen'}`, onclick: choose(l.id) },
    h('span.lib-seal', engraved(glyph(l), l.def?.element)), h('b', l.name), h('small', known(l) ? icon('check') : why ? [icon('lock'), /Level/.test(why) ? String(l.level) : `${'I'.repeat(l.archive)}`] : icon('plus'))); };
  /** Oben steht, was jetzt geht; Späteres erst auf Wunsch */ let ahead = false;
  const shelves = () => {
    const all = books(), late = all.filter((l) => !known(l) && barred(l)), row = (cap: string, of: Learnable[]): Child => (of.length ? h('section', h('h4', cap), h('div.lib-row', of.map(spine))) : null);
    return { cls: 'books', list: h('div.lib-shelves.scroll', { 'data-keep': 'teach' }, row('Das kannst du jetzt lernen', all.filter((l) => !known(l) && !barred(l))) ?? h('p.lib-hint', 'Gerade gibt es nichts Neues zu lernen. Mit jedem Level und jedem Ausbau kommt etwas dazu.'), row('Das kannst du schon', all.filter(known)),
      late.length ? h('button.lib-later', { type: 'button', 'aria-expanded': String(ahead), 'data-fk': 'later', onclick: () => { ui.click(); ahead = !ahead; view.redraw(); } }, icon('lock'), h('span', ahead ? 'Spätere wieder ausblenden' : `${late.length} weitere kommen später dazu`), icon('next')) : null, ahead ? row('Später', late) : null) };
  };
  const lesson = (id: string | null): Sheet | null => {
    const l = books().find((x) => x.id === id); if (!l) return null; const d = l.def, done = known(l), fact = (glyph: string, k: string, v: string) => h('li', icon(glyph), h('small', k), h('b', v));
    return { key: 'teach-' + l.id, step: inTurn(books().map((x) => x.id)), head: sheetHead(h('span.rune.big', { class: l.kind === 'ultimate' ? 'ult' : '', style: `--e:${ELEMENT_COLOR[el(l)]}` }, engraved(glyph(l), d?.element)), l.name, `${KIND[l.kind]}${d ? ' · ' + ELEMENT_NAME[d.element] : ''}`),
      brief: [h('p.lib-text', nbsp(d?.desc || sp(l)?.desc || 'Dazu gibt es keine Beschreibung.')), d ? h('ul.lib-facts', l.kind === 'ultimate' ? fact('ultimate', 'Lädt auf', 'durch Treffer') : fact('refresh', 'Abklingzeit', d.cooldown ? `${num1(d.cooldown)} s` : 'keine'), d.energy ? fact('essence', 'Energie', num1(d.energy)) : null, d.stamina ? fact('dodge', 'Ausdauer', num1(d.stamina)) : null, fact('target', 'Reichweite', d.aim === 'self' ? 'um dich' : `${num1(d.range)} m`)) : null],
      foot: done ? h('footer.bl-act', h('p.bl-note', icon('check'), 'Erlernt. Im Charakterfenster legst du sie auf einen Platz.')) : actBar(ui, { label: 'Lernen', icon: 'archive', cost: abilityCost(app.profile, app.character!, l.id), block: barred(l), way: toWorks(ui, barred(l), () => view), run: () => { ui.act(unlockAbility(l.id), undefined, 'ui_ability_learn'); } }) };
  };

  // ---- Aufzeichnungen: Blätter je Gebiet
  const found = () => loreGroups(app.profile).flatMap((g) => g.found);
  const records = () => {
    const groups = loreGroups(app.profile), n = found().length, total = groups.reduce((s, g) => s + g.total, 0);
    return { cls: 'leaves', list: h('div.lib-leaves.scroll', { 'data-keep': 'records' }, h('p.lib-count', h('b', n), ` von ${total} Aufzeichnungen gefunden`), n ? null : h('p.lib-hint', 'Halte unterwegs Ausschau nach losen Blättern und Tafeln.'), groups.map((g) => h('section', h('h4', g.name, h('small', ` ${g.found.length} von ${g.total}`)), h('div.lib-pages',
      g.found.map((x) => h('button.lib-leaf', { type: 'button', 'data-pick': x.id, 'data-fk': 'records' + x.id, 'aria-pressed': 'false', onclick: choose(x.id) }, icon('scroll'), h('b', x.title))), Array.from({ length: g.total - g.found.length }, () => h('i.lib-gap', { 'aria-hidden': 'true' })))))) };
  };
  const page = (id: string | null): Sheet | null => { const all = found(), x = all.find((l) => l.id === id); return x ? { key: 'page-' + x.id, step: inTurn(all.map((l) => l.id)), head: sheetHead(h('span.lib-stamp', icon('scroll')), x.title, x.from || (x.region ? Regions.find(x.region)?.name : null)), brief: h('article.lib-page.paper', x.text.map((t) => h('p', t)), x.region ? h('div.lib-vig', { html: vignetteSvg(x.region) }) : null), foot: ui.phone && ui.portrait ? undefined : h('footer.lib-turn', h('button.btn.quiet', { type: 'button', 'data-fk': 'page-back', onclick: () => { ui.click(); inTurn(all.map((l) => l.id))(-1); } }, h('span', 'Zurück')), h('span', `${all.indexOf(x) + 1} / ${all.length}`), h('button.btn.quiet', { type: 'button', 'data-fk': 'page-next', onclick: () => { ui.click(); inTurn(all.map((l) => l.id))(1); } }, h('span', 'Weiter'))) } : null; };

  // ---- Geschichte
  const chronicle = () => {
    const p = app.profile, s = p.story, seen = visions(p);
    return { cls: 'story', list: h('div.lib-story.scroll', { 'data-keep': 'story', tabindex: '0' }, knownRegions(p).map((id, i) => {
      const r = Regions.find(id); if (!r) return null; const open = s.unlockedRegions.includes(id), foe = r.boss ? Enemies.find(r.boss) : null, won = r.boss ? s.bosses[r.boss] : undefined, face = r.boss ? portraitUrl(r.boss) : undefined;
      if (!open) return h('section.lib-chapter.blank', h('div.lib-land', h('b', ['I', 'II', 'III', 'IV', 'V'][i] ?? 'Nebenweg')), h('div', h('h3', 'Noch ungeschrieben'), h('p.lib-hint', icon('lock'), entryHint(p, id, 'wanderer') ?? 'Hier warst du noch nicht.')));
      return h('section.lib-chapter', { class: won ? 'won' : '' }, h('div.lib-land', { html: vignetteSvg(id, true) }, h('b', ['I', 'II', 'III', 'IV', 'V'][i] ?? 'Nebenweg')), h('div', h('h3', r.name), h('p.dim', r.subtitle), h('p', r.desc)),
        h('div.lib-fall', face ? (won ? portrait(r.boss!, '', true) : shade(r.boss!)) : null, won && foe ? h('p', h('b', `${asSubject(foe.name)} ist gefallen.`), foe.boss?.epitaph ? ` ${foe.boss.epitaph}` : '', h('small', `Schon besiegt auf: ${DIFFICULTY_NAME[won]}`)) : h('p.dim', 'Den Boss dieses Gebiets hast du noch nicht besiegt.')));
    }), seen.length ? h('section.lib-visions', h('h3', 'Was du am Feuer gesehen hast'), seen.map((v) => h('div', h('h4', v.title.replace(/^Vision: /, '')), v.text.map((t) => h('p', t))))) : null) };
  };

  // ---- Synergien: Rezeptkarten
  const recipes = () => Synergies.all(), sigil = (c: Cue) => h('span.rune', { title: c.word, style: `--e:${c.element ? ELEMENT_COLOR[c.element] : 'var(--moon)'}` }, engraved(c.icon, c.element));
  const synergies = () => ({ cls: 'recipes', list: h('div.lib-recipes.scroll', { 'data-keep': 'syn' }, recipes().map((x) => { const q = synergyCues(x); return h('button.lib-recipe', { type: 'button', 'data-pick': x.id, 'data-fk': 'syn' + x.id, 'aria-pressed': 'false', style: `--e:${ELEMENT_COLOR[x.element]}`, onclick: choose(x.id) }, h('span.lib-mix', q.setup.slice(0, 2).map(sigil), h('i', '+'), q.trigger.slice(0, 2).map(sigil)), h('b', x.name), x.coop ? h('small.with', icon('duo'), 'Nur zu zweit') : h('small', 'Auch allein')); })) });
  const recipe = (id: string | null): Sheet | null => {
    const x = recipes().find((s) => s.id === id); if (!x) return null; const q = synergyCues(x), group = fellows(app).length > 1, or = (l: Cue[]): Child => h('ul.lib-cues', l.map(cue));
    return { key: 'syn-' + x.id, step: inTurn(recipes().map((s) => s.id)), head: sheetHead(h('span.rune.big', { style: `--e:${ELEMENT_COLOR[x.element]}` }, engraved(x.icon, x.element)), x.name, h('span', { class: x.coop ? 'with' : '' }, x.coop ? (group ? 'Braucht zwei Helden. Welche zwei von euch, ist egal.' : 'Braucht zwei Helden. Dein Begleiter zählt.') : `Gelingt auch allein, ${group ? 'gemeinsam' : 'zu zweit'} aber leichter.`)),
      brief: [h('div.lib-steps', h('div', h('h4', 'Zuerst'), or(q.setup)), h('div', h('h4', 'Dann'), or(q.trigger))), q.setup.length > 1 || q.trigger.length > 1 ? h('p.bl-note', 'Von jeder Seite reicht eines.') : null, h('p.lib-text', nbsp(x.desc))] };
  };

  // ---- Bestiarium
  /** Umriss eines Unbekannten: Die Figur dient nur als Schablone, zu erkennen ist sie noch nicht. */
  /** Bild eines Wesens: Zwischengegner bringen ihr eigenes mit */ const face = (b: Beast) => b.tale?.image ?? portraitUrl(b.def.id);
  const shade = (id: string, src = portraitUrl(id)) => h('span.lib-shade', src ? { style: `--shape:url("${new URL(src, document.baseURI).href}")` } : {}, src ? null : icon('skull'));
  const beasts = () => bestiary(app.profile), hint = (b: Beast) => { const r = b.regions.find((x) => app.profile.story.unlockedRegions.includes(x)); return b.tale ? (r ? `Treibt sich hier herum: ${Regions.find(r)?.name}. Nach der ersten Begegnung steht hier mehr.` : 'Sein Gebiet ist noch verschlossen.') : b.def.boss ? (r ? `Wartet hier: ${Regions.find(r)?.name}. Nach deinem ersten Sieg steht hier mehr.` : 'Sein Gebiet ist noch verschlossen.') : `Lebt in einem Gebiet, das du noch nicht kennst. ${entryHint(app.profile, b.regions[0]!, 'wanderer') ?? ''}`; };
  const accent = (r: RegionId | undefined) => Regions.find(r ?? 'woods')?.palette.accent ?? 'var(--line)';
  const plate = (b: Beast) => h('button.lib-beast', { type: 'button', 'data-pick': b.def.id, 'data-fk': 'beast' + b.def.id, 'aria-pressed': 'false', class: `${b.rank}${b.known ? '' : ' unknown'}`, style: `--c:${accent(b.regions[0])}`, 'aria-label': b.known ? b.def.name : 'Noch unbekannt', onclick: choose(b.def.id) }, h('span.lib-niche', b.known ? portrait(b.def.id, '', false, face(b)) ?? engraved(familyOf(b.def).icon) : shade(b.def.id, face(b))), h('b', b.known ? b.def.name : '?'), h('small', !b.known ? 'Unbekannt' : b.tale ? (b.tale.beaten ? 'Besiegt' : 'Noch nicht besiegt') : familyOf(b.def).word));
  const menagerie = () => { const all = beasts(), ranks: Rank[] = ['common', 'mid', 'boss']; return { cls: 'beasts', list: h('div.lib-beasts.scroll', { 'data-keep': 'beast' }, h('p.lib-count', h('b', all.filter((b) => b.known).length), ` von ${all.length} Wesen beschrieben`), ranks.map((r) => { const of = all.filter((b) => b.rank === r); return of.length ? h('section', h('h4', RANK_NAME[r], h('small', ` ${of.filter((b) => b.known).length} von ${of.length}`)), h('div.lib-plates', of.map(plate))) : null; })) }; };
  const beast = (id: string | null): Sheet | null => {
    const all = beasts(), b = all.find((x) => x.def.id === id); if (!b) return null; const d = b.def, a = affinities(d), step = inTurn(all.map((x) => x.def.id)), art = h('div.lib-show', { class: b.rank, style: `--c:${accent(b.regions[0])}` }, b.known ? portrait(d.id, '', false, face(b)) ?? engraved(familyOf(d).icon) : shade(d.id, face(b)));
    if (!b.known) return { key: 'beast-' + d.id, step, head: h('div.lib-intro', art, h('div', h('h3', 'Noch unbekannt'), h('p', b.rank === 'boss' ? 'Ein Boss' : b.rank === 'mid' ? 'Ein Zwischengegner' : 'Ein Gegner'))), brief: h('p.lib-hint', icon('eye'), hint(b)) };
    const marks = (cap: string, l: typeof a.weak, cls: string) => h('div', { class: cls }, h('h4', cap), l.length ? h('ul.lib-cues', l.map((e) => cue({ icon: e, element: e, word: ELEMENT_NAME[e] }))) : h('p.dim', 'Nichts Bestimmtes')), hits = [...new Map(d.abilities.map((x) => Abilities.find(x)).filter((x) => !!x).map((x) => [x.name, x])).values()], won = d.boss ? app.profile.story.bosses[d.boss.id] : undefined;
    return { key: 'beast-' + d.id, step, head: h('div.lib-intro', art, h('div', h('h3', d.name), h('p', d.boss?.title ?? d.midboss?.title ?? [familyOf(d).word, roleOf(d)].filter(Boolean).join(', ')), won ? h('p.lib-won', icon('crown'), `Besiegt: ${DIFFICULTY_NAME[won]}`) : b.tale?.beaten ? h('p.lib-won', icon('crown'), 'Besiegt') : null)),
      brief: [h('div.lib-steps', marks('Schwach gegen', a.weak, 'weak'), marks('Stark gegen', a.strong, 'strong')), h('ul.lib-traits', traitsOf(d).map((t) => h('li', icon(t.icon), h('span', t.label), pips(t.n, 5))))],
      more: [b.tale ? [h('div', h('h4', 'Kampfhinweise'), h('ol.lib-tips', b.tale.tips.map((t) => h('li', nbsp(t))))), h('div', h('h4', 'Vorgeschichte'), h('p.lib-text', b.tale.tale))] : d.desc ? h('p.lib-text', d.desc) : null, d.boss?.epitaph ? h('p.bl-note', d.boss.epitaph) : null, hits.length ? h('div', h('h4', 'Angriffe'), h('ul.lib-hits', hits.map((x) => h('li', x.name, x.unblockable ? h('small', icon('warn'), 'nicht zu blocken') : null)))) : null, h('div', h('h4', 'Gesichtet in'), h('p.dim', b.regions.filter((r) => app.profile.story.unlockedRegions.includes(r)).map((r) => Regions.find(r)?.name).join(', ')))] };
  };

  const view: StageView = stationView(ui, 'archive', [
    { id: 'teach', label: 'Fähigkeiten', icon: 'archive', choice: () => { const r = books().filter(ripe), l = r[0]; return { label: 'Fähigkeit lernen', text: 'Neue Angriffe und Hilfen für den Kampf.', good: !!l, note: l ? `${l.name}: ${listed(abilityCost(app.profile, app.character!, l.id) ?? {})}` : null }; }, draw: shelves, sheet: lesson, first: () => (books().find((l) => ripe(l)) ?? books().find((l) => !known(l)) ?? books()[0])?.id ?? null, badge: () => (app.character ? books().filter(ripe).length : 0) },
    { id: 'records', label: 'Fundstücke', icon: 'scroll', choice: () => ({ label: 'Fundstücke lesen', text: 'Blätter und Tafeln von unterwegs.', minor: true }), draw: records, sheet: page, first: () => found()[0]?.id ?? null, idle: () => h('div.lib-none', icon('scroll'), h('p', '„Du hast mir noch keine Aufzeichnungen mitgebracht.“')) },
    { id: 'story', label: 'Geschichte', icon: 'quill', choice: () => ({ label: 'Was bisher geschah', text: 'Die Geschichte bis hierher.', minor: true }), draw: chronicle },
    { id: 'syn', label: 'Synergien', icon: 'duo', choice: () => ({ label: 'Angriffe verbinden', text: 'Was zusammen stärker wirkt.', minor: true }), draw: synergies, sheet: recipe, first: () => recipes()[0]?.id ?? null },
    { id: 'beasts', label: 'Gegner', icon: 'skull', choice: () => ({ label: 'Gegner nachschlagen', text: 'Wogegen sie schwach sind.', minor: true }), draw: menagerie, sheet: beast, first: () => beasts().find((b) => b.known)?.def.id ?? null },
  ], { start: arg, purpose: 'Hier lernst du neue Fähigkeiten.', back: () => plateImg('lib-back', libraryBack), front: () => plateImg('lib-front', libraryFront, 'front') });
  return view;
}
