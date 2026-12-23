/** Portal: Reisekarte des Reichs, Ziel und Schwierigkeit wählen, aufbrechen. */
import { DIFFICULTY_IDS, REGION_RESOURCE, RESOURCE_NAME, type DifficultyId, type RegionId } from '../../contracts/ids';
import { BAG_FULL, BAG_LIMIT, INVENTORY_CAP, canEnter, entryHint, waitingHere } from '../../meta/actions';
import { Enemies, Regions } from '../../sim/registry';
import { DIFFICULTY } from '../../sim/world/director';
import type { Ui, View } from '../core/ctx';
import { h } from '../core/dom';
import { DIFFICULTY_NAME, DIFFICULTY_TEXT } from '../core/format';
import { btn } from '../core/widgets';
import { icon } from '../icons/icon';
import { welcome } from './buildings/keepers';
import { PLACES, realmSvg, TALL, WIDE } from './buildings/realm';
import { someOf } from './buildings/goods';
import { chosen, leftLine, milestones, openChapter, questList, stageDots, stageLine } from './chapters/quests';
import { difficultyNotes, judge, startRegion, twoLines } from './buildings/travel';
import { DRAINING } from '../screens/lobby/seats';
import { chooserText, fellowRow, fellows, inCoop, isGuest, travelText, withOthers } from './buildings/partner';
import { buildingView, keeperStrip, type BuildingView } from './buildings/shared';

type Goal = Exclude<RegionId, 'hub'>;
export function portalPanel(ui: Ui, arg?: string): View {
  const { app } = ui, said = welcome(ui, 'portal'); let region: Goal = startRegion(app.profile) as Goal, diff: DifficultyId = 'wanderer', drawn = ''; /** gewählter Auftrag je Gebiet */ const wanted: Partial<Record<RegionId, string>> = {};
  /** Kapitel, dessen Aufträge gerade zur Wahl stehen: auf Wanderer und nur für den, der das Ziel wählt */ const chapter = () => (diff === 'wanderer' && !isGuest(ui) ? openChapter(app.profile, region) : null), quest = () => { const v = chapter(); return v ? chosen(v, wanted[region]).spec.id : undefined; };
  /** Schon beim Wählen lädt der erste Kampf dieses Gebiets */ const aim = () => { if (!isGuest(ui) && canEnter(app.profile, region, diff)) app.aim?.(region, quest()); }; aim();
  const choose = (r: Goal) => { if (r === region) return; ui.click(); region = r; if (!canEnter(app.profile, r, diff)) diff = 'wanderer'; aim(); view.redraw(); };

  const map = () => {
    const p = app.profile, s = p.story, l = ui.phone && ui.portrait ? TALL : WIDE, beaten = PLACES.filter((r) => { const b = Regions.find(r)?.boss; return !!b && !!s.bosses[b]; }), march = `${region}|${l.w}`;
    const el = h('div.rm-map', { class: march === drawn ? 'still' : '', style: `--w:${l.w};--h:${l.h}` }, h('div.rm-plate', { html: realmSvg(l, { open: s.unlockedRegions, beaten, target: region }) }),
      milestones(p, l), PLACES.map((r) => { const at = l.places[r], open = r === 'hub' || s.unlockedRegions.includes(r), d = Regions.find(r); if (!d) return null; const level = openChapter(p, r)?.offers[0]!.spec.level ?? d.level; const spot = `left:${((at.x / l.w) * 100).toFixed(2)}%;top:${(((at.y + (r === 'hub' ? 14 : 26)) / l.h) * 100).toFixed(2)}%`;
        if (r === 'hub') return h('span.rm-name.home', { style: spot }, d.name);
        return h('button.rm-spot', { type: 'button', 'aria-pressed': String(r === region), 'aria-label': open ? `${d.name}, empfohlenes Level ${level}${beaten.includes(r) ? ', bezwungen' : ''}` : `${d.rumor ? d.name : 'Noch verschlossen'}. ${entryHint(p, r, 'wanderer') ?? ''}`, 'data-fk': 'rg-' + r, class: open ? '' : 'veiled', style: spot, onclick: () => choose(r as Goal) },
          h('span.rm-name', open || d.rumor ? twoLines(d.name).map((t, i) => [i ? h('br') : null, t]) : h('i', 'Verschlossen')), open ? h('small', beaten.includes(r) ? icon('crown') : null, `Level ${level}`) : h('small', icon('lock'))); }));
    drawn = march; return el;
  };
  const card = () => {
    const p = app.profile, c = app.character!, r = Regions.get(region), open = p.story.unlockedRegions.includes(region), hint = entryHint(p, region, 'wanderer'), foe = r.boss ? Enemies.find(r.boss) : null, won = r.boss ? p.story.bosses[r.boss] : undefined;
    if (!open && r.rumor) return h('aside.rm-card', h('div.rm-info.scroll', { 'data-keep': 'rm-' + region }, h('h3', r.name), h('p.rm-sub', 'Nebengebiet'), h('p.rm-desc', r.rumor), h('p.rm-lock', icon('lock'), hint)), h('footer', h('p.rm-why', 'Der Weg hinauf ist noch zugeschneit.')));
    if (!open) return h('aside.rm-card', h('div.rm-info.scroll', { 'data-keep': 'rm-' + region }, h('h3', 'Noch verschlossen'), h('p.rm-sub', 'Dieses Gebiet kannst du noch nicht betreten.'), h('p.rm-desc', waitingHere(p)?.id === region ? 'Der Boss davor ist besiegt. Reesa öffnet dir das Portal, sobald du stark genug bist.' : 'Besiege zuerst den Boss des Gebiets davor. Sein Splitter öffnet dir den Weg hierher.'), h('p.rm-lock', icon('lock'), hint)), h('footer', h('p.rm-why', 'Der Weg dorthin ist noch zu.')));
    const level = r.level + DIFFICULTY[diff].level, j = judge(c.level, level), fact = (glyph: string, k: string, v: unknown, cls = '') => h('li', { class: cls }, icon(glyph), h('span', h('small', k), v as string));
    const guest = isGuest(ui), group = fellows(app), why = guest ? chooserText(ui) : canEnter(p, region, diff) ? null : entryHint(p, region, diff), waits = inCoop(ui) && !!app.lobby.draining;
    // Entscheidendes zuerst: Level, Rohstoff und Herr des Gebiets stehen ohne Blättern da, die Beschreibung darunter. Bestandene Grade tragen die Krone.
    const v = chapter(), left = v && leftLine(v), info = v ? h('div.rm-info.scroll', { 'data-keep': 'rq-' + region }, h('h3', r.name), h('p.rm-sub', stageLine(v)), stageDots(v), questList(v, c.level, wanted[region], (id) => { ui.click(); wanted[region] = id; aim(); view.redraw(); }), left ? h('p.rm-left', left) : null)
      : h('div.rm-info.scroll', { 'data-keep': 'rm-' + region }, h('h3', r.name), h('p.rm-sub', r.subtitle),
      h('ul.rm-facts', fact('empower', `Empfohlen: Level ${level}`, h('b', { class: 'j-' + j.tone }, j.text)), fact(REGION_RESOURCE[region], 'Rohstoff', h('b', RESOURCE_NAME[REGION_RESOURCE[region]]), 'res-' + REGION_RESOURCE[region]), fact(won ? 'crown' : 'skull', won ? 'Besiegt' : 'Boss des Gebiets', won && foe ? h('b', foe.name) : h('b', 'Noch unbekannt'))),
      h('p.rm-desc', r.desc), h('p.rm-seen', h('b', 'Gesichtet: '), someOf(r.enemies.map((e) => Enemies.find(e.id)?.name).filter((n): n is string => !!n), ui.phone ? 4 : 6)));
    /** Solange nur Wanderer offen ist, gibt es im Kapitel nichts zu wählen */ const grades = !v || DIFFICULTY_IDS.some((d) => d !== 'wanderer' && canEnter(p, region, d));
    return h('aside.rm-card', info,
      !grades ? null : h('div.rm-diff', h('div.rm-grades', { role: 'radiogroup', 'aria-label': 'Schwierigkeit' }, DIFFICULTY_IDS.map((d) => { const ok = canEnter(p, region, d), done = !!won && DIFFICULTY_IDS.indexOf(d) <= DIFFICULTY_IDS.indexOf(won); return h('button', { type: 'button', role: 'radio', 'aria-checked': String(d === diff), 'data-fk': 'df-' + d, class: ok ? '' : 'shut', 'aria-label': DIFFICULTY_NAME[d] + (ok ? done ? ', hier bestanden' : '' : `, verschlossen: ${entryHint(p, region, d)}`), onclick: () => { ui.click(); diff = d; view.redraw(); } }, ok ? done ? icon('crown') : null : icon('lock'), h('span', DIFFICULTY_NAME[d])); })),
        h('p.rm-effect', h('b', DIFFICULTY_TEXT[diff]), h('span', difficultyNotes(DIFFICULTY[diff]).join(', ')))),
      h('footer', fellowRow(group), c.inventory.length >= INVENTORY_CAP - 10 ? h('p.rm-why', { class: c.inventory.length >= INVENTORY_CAP ? '' : 'calm' }, icon('bag'), c.inventory.length >= BAG_FULL ? `Dein Gepäck ist randvoll: ${c.inventory.length} Gegenstände. Zerlege oder verkaufe zuerst etwas.` : c.inventory.length >= INVENTORY_CAP ? `Dein Gepäck ist übervoll: ${c.inventory.length} von ${INVENTORY_CAP}. Ab ${BAG_LIMIT} werden gewöhnliche und ungewöhnliche Funde zerlegt.` : `Dein Gepäck ist fast voll: ${c.inventory.length} von ${INVENTORY_CAP}.`) : null, waits ? h('p.rm-band', { role: 'status' }, icon('clock'), h('span', DRAINING)) : null, why ? h('p.rm-why', { class: guest ? 'calm' : '' }, icon(guest ? 'duo' : 'lock'), why) : withOthers(ui) && !waits && !(ui.phone && group.length > 1) ? h('p.rm-why.calm', icon('duo'), travelText(group)) : null, guest ? null : btn(ui, 'Aufbrechen', () => { const res = app.startExpedition(region, diff, quest()); ui.audio.ui(res.ok ? 'ui_embark' : 'error'); if (!res.ok) ui.toast(res.message ?? 'Das Portal öffnet sich nicht.', 'bad'); }, { tone: 'primary', icon: 'portal', disabled: !!why || waits, fk: 'go', sound: false })));
  };
  const view: BuildingView = buildingView(ui, 'portal', [{ id: 'map', label: 'Reisekarte', icon: 'map', draw: () => h('div.rm', h('div.rm-sheet', h('div.sheet.paper.rm-paper', h('div.rm-field', map())), card()), ui.phone ? null : keeperStrip(ui, 'portal', said)) }], { start: arg, keeper: 'none' });
  return view;
}
