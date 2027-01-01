/** Portal: Die Reisekarte füllt das Fenster, das Blatt daneben (hochkant darunter) nennt das gewählte Gebiet, seine Aufträge und den Aufbruch. */
import { regionKnown, wonOn } from '../../meta/aside';
import { DIFFICULTY_IDS, REGION_RESOURCE, RESOURCE_NAME, isOwnRegion, type DifficultyId, type RegionId } from '../../contracts/ids';
import { dayOf, LEG } from '../../data/chain';
import { climbOf } from '../../meta/climb';
import { doorsAt } from '../../meta/doors';
import { MORNING } from '../../data/stages';
import { EARLY, earlyOpen } from '../../meta/early';
import { CAPTAINS } from '../../data/hunts/captains';
import { huntSpec } from '../../meta/board';
import { FREE, climbOpen, type ChapterView } from '../../meta/chapters';
import { BAG_FULL, BAG_LIMIT, INVENTORY_CAP, boardIn, boardRegion, canEnter, entryHint, waitingHere } from '../../meta/actions';
import { Enemies, Regions } from '../../sim/registry';
import { DIFFICULTY } from '../../sim/world/director';
import type { Ui, View } from '../core/ctx';
import { h, setHtml, type Child } from '../core/dom';
import { DIFFICULTY_NAME, DIFFICULTY_TEXT } from '../core/format';
import { btn } from '../core/widgets';
import { icon } from '../icons/icon';
import { runOffer } from '../social/logic';
import { runButton } from '../social/parts';
import { placeText } from '../social/words';
import { fellowRow, fellows, travelText } from './buildings/partner';
import { BRANCH, PLACES, ownStamp, realmSvg, SHARDS, trailSvg, WIDE, type RealmLayout } from './buildings/realm';
import { difficultyNotes, judge, startRegion, twoLines } from './buildings/travel';
import { doorChapter, doorList, doorPages, doorText, type DoorPage } from './chapters/doors';
import { chosen, huntList, leadCard, milestones, openChapter, perkCard, questList, stageDots, stageLine } from './chapters/quests';
import { ascentCards, ladderBox, smithCards, type Ascent } from './chapters/ascent';
import { plateImg } from './stations/art/etch';
import { gateBack } from './stations/art/gate';
import { portrait, portraitUrl } from './stations/portrait';
import { sheetHead, stationView, type Sheet, type StageView } from './stations/stage';
import { fold } from '../core/fold';

type Goal = Exclude<RegionId, 'hub'>;

export function portalPanel(ui: Ui, arg?: string): View {
  const { app } = ui, wanted: Partial<Record<RegionId, string>> = {}, trail = h('div.rm-over'); /** wo die Reise weitergeht */ const ahead = startRegion(app.profile) as Goal;
  /** Ziele auf der Karte. Nebengebiete kommen erst nach der Haupthandlung dazu */ const places = PLACES.filter((r) => regionKnown(app.profile, r)), GOALS = places.slice(1) as Goal[];
  /** wohin die Wahl am Jagdbrett führt */ const picked = boardRegion(app.profile) as Goal | null, called = picked && GOALS.includes(picked) ? picked : null;
  let region: Goal = called ?? ahead, diff: DifficultyId = 'wanderer', sheet: RealmLayout = WIDE;
  /** Gunnars Buch: der gewählte Auftrag des Türen-Kapitels, solange dessen Reiter offen ist */ let doorQuest: string | undefined; const book = () => (view.tab === 'doors' ? doorChapter(app.profile) : null), doorOffer = () => { const v = book(); return v?.offers.length ? chosen(v, doorQuest) : null; };
  /** Kapitel, dessen Aufträge gerade zur Wahl stehen: nur auf Wanderer */
  const chapter = () => (diff === 'wanderer' ? openChapter(app.profile, region) : null), /** Ist das Kapitel geschafft, stehen eigene Aufträge neben der freien Expedition, und diese ist vorgewählt */ wish = (v: ChapterView) => wanted[region] ?? (v.done && !(isOwnRegion(region) && v.offers.length) /* dort ist der Auftrag der Grund der Reise */ ? FREE : undefined), offer = () => { const v = chapter(); if (!v) return null; const id = wish(v); return id === FREE ? null : chosen(v, id); }, quest = (): string | undefined => { const door = doorOffer(), hunt = huntSpec(app.profile, region); return door ? door.spec.id : hunt && !roams.has(region) ? hunt.id : trip() ?? (hunt ? FREE : undefined); }, trip = (): string | undefined => (climbing(region) ? ascent() : offer()?.spec.id ?? (early(region) ? EARLY : chapter()?.done ? FREE : undefined));
  /** Der Aufstieg ohne Ende steht erst nach dem Kapitel zur Wahl */ const climbing = (r: RegionId) => r === 'skychain' && !chapter();
  /** Die Kette hinauf: freier Aufstieg oder Kette des Tages, diese immer auf Wanderer */ const ascent = (): Ascent => (wanted.skychain as Ascent | undefined) ?? 'free';
  /** Morgen statt Nacht: erst nach Albrecht, in Gebieten der Haupthandlung */ /** Hier geht es trotz angenommener Jagd frei durch das Gebiet */ const roams = new Set<RegionId>(); const mornings = new Set<RegionId>(), early = (r: RegionId) => mornings.has(r) && earlyOpen(app.profile, r);
  /** Ein Auftrag kann in ein früheres Gebiet führen */
  const where = () => doorOffer()?.region ?? (climbing(region) || (huntSpec(app.profile, region) && !roams.has(region)) ? region : offer()?.region ?? region);
  /** Schon beim Wählen lädt der erste Kampf dieses Gebiets */
  const aim = () => { if (doorOffer() || canEnter(app.profile, region, diff)) app.aim?.(where(), quest()); };
  const isOpen = (r: RegionId) => app.profile.story.unlockedRegions.includes(r), bossOf = (r: RegionId) => Regions.find(r)?.boss ?? null, beatenOn = (r: RegionId) => wonOn(app.profile, r);
  const beaten = () => GOALS.filter((r) => beatenOn(r));
  const march = () => setHtml(trail, trailSvg(sheet, { open: GOALS.filter(isOpen), beaten: beaten(), target: region, miles: milestones(app.profile) }));
  const choose = (r: Goal) => { ui.audio.ui(r === region ? 'click' : 'ui_travel'); if (r !== region) { region = r; if (!canEnter(app.profile, r, diff)) diff = 'wanderer'; aim(); march(); } view.pick(r); };

  // ---- Karte
  const spot = (r: Goal): Child => {
    const d = Regions.find(r); if (!d) return null; const at = sheet.places[r], open = isOpen(r), won = !!beatenOn(r), level = openChapter(app.profile, r)?.offers[0]!.spec.level ?? d.level, next = open && r === ahead && !won && !(r === 'skychain' && climbOf(app.profile).best >= LEG), mark = open && r === called ? (boardIn(app.profile, r).hunt ? 'Eure Jagd' : 'Euer Auftrag') : next ? 'Als Nächstes' : null;
    return h('button.rm-spot', { type: 'button', 'data-pick': r, 'data-fk': 'rg-' + r, 'aria-pressed': 'false', class: `${open ? '' : 'veiled'}${mark ? ' next' : ''}`, style: `left:${((at.x / sheet.w) * 100).toFixed(2)}%;top:${((at.y / sheet.h) * 100).toFixed(2)}%`, onclick: () => choose(r),
      'aria-label': open ? `${d.name}, empfohlenes Level ${level}${won ? ', Boss besiegt' : next ? ', hier geht es weiter' : ''}${r === called ? `, ${mark}` : ''}` : `${d.name}, verschlossen. ${entryHint(app.profile, r, 'wanderer') ?? ''}` },
      h('span.rm-tag', mark ? h('em', mark) : null, h('b.rm-name', twoLines(d.name).map((t, i) => [i ? h('br') : null, t])), h('small', open ? [won ? icon('crown') : null, `Level ${level}`] : [icon('lock'), 'Verschlossen'])));
  };
  const map = (): Child => {
    const open = GOALS.filter(isOpen), n = SHARDS.filter((r) => beatenOn(r)).length, [sx, sy, sr] = sheet.sun, home = sheet.places.hub; march();
    return h('div.rm-view', { 'data-keep': 'map' }, h('div.rm-map', { style: `--w:${sheet.w};--h:${sheet.h}` }, plateImg(`realm-${sheet.w}-${places.length}-${open.join()}${ownStamp()}`, () => realmSvg(sheet, open, places), 'rm-plate'), trail,
      h('span.rm-home', { style: `left:${((home.x / sheet.w) * 100).toFixed(2)}%;top:${((home.y / sheet.h) * 100).toFixed(2)}%` }, Regions.get('hub').name),
      h('span.rm-shards', { style: `left:${((sx / sheet.w) * 100).toFixed(2)}%;top:${(((sy + sr) / sheet.h) * 100).toFixed(2)}%` }, h('b', `${n} von ${SHARDS.length}`), ' Splittern'), GOALS.map(spot)));
  };

  // ---- Blatt
  const fact = (glyph: string, k: string, v: Child, cls = '') => h('li', { class: cls }, icon(glyph), h('small', k), v);
  const grades = (r: Goal): Child => {
    const p = app.profile, won = beatenOn(r);
    return h('div.rm-diff', h('div.rm-grades', { role: 'radiogroup', 'aria-label': 'Schwierigkeit' }, DIFFICULTY_IDS.map((d) => {
      const ok = canEnter(p, r, d), done = !!won && DIFFICULTY_IDS.indexOf(d) <= DIFFICULTY_IDS.indexOf(won);
      return h('button', { type: 'button', role: 'radio', 'aria-checked': String(d === diff), 'data-fk': 'df-' + d, class: ok ? '' : 'shut', 'aria-label': DIFFICULTY_NAME[d] + (ok ? (done ? ', hier bestanden' : '') : `, verschlossen: ${entryHint(p, r, d)}`), onclick: () => { ui.click(); diff = d; view.pick(r); } }, ok ? (done ? icon('crown') : null) : icon('lock'), h('span', DIFFICULTY_NAME[d]));
    })), h('p.rm-effect', h('b', DIFFICULTY_TEXT[diff]), ' ', h('span', `${difficultyNotes(DIFFICULTY[diff]).join(', ')}.`)));
  };
  const daytime = (r: Goal): Child => !earlyOpen(app.profile, r) || (diff === 'wanderer' && openChapter(app.profile, r)) ? null : h('div.rm-diff', h('div.rm-grades', { role: 'radiogroup', 'aria-label': 'Tageszeit' }, ([[false, 'In der Nacht'], [true, 'Am frühen Morgen']] as const).map(([day, label]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(day === early(r)), 'data-fk': day ? 'day-early' : 'day-night', onclick: () => { ui.click(); if (day) mornings.add(r); else mornings.delete(r); aim(); view.pick(r); } }, h('span', label)))),
    early(r) ? h('p.rm-effect', h('b', 'Reißt Tücher herunter, dann bleibt es dort hell.'), ' ', h('span', 'Gegner aus dem Tal, so stark wie ihr, und eine Morgenaufgabe.')) : null);
  const foes = (r: Goal): Child => h('ul.rm-foes', { 'aria-label': 'Gegner in diesem Gebiet' }, Regions.get(r).enemies.map((e) => { const d = Enemies.find(e.id); return d ? h('li', portrait(e.id, '', true) ?? icon('skull'), h('span', fold(d.name))) : null; }));
  const bossCard = (r: Goal): Child => {
    const id = bossOf(r), won = beatenOn(r), src = id ? portraitUrl(id) : undefined; if (!id) return null;
    return h('div.rm-boss', { class: won ? 'won' : '' }, h('span.rm-lord', won ? portrait(id, '', true) : src ? h('i', { style: `--shape:url("${new URL(src, document.baseURI).href}")` }) : icon('skull')), h('div', h('small', won ? 'Besiegt' : 'Boss des Gebiets'), h('b', won ? Enemies.find(id)?.name ?? '' : 'Noch unbekannt'), won ? h('span', icon('crown'), DIFFICULTY_NAME[won]) : !SHARDS.includes(r) ? null : h('span', 'Hat einen Splitter der Sonne')));
  };
  /** Aufträge zu den Türen gibt es nur auf Wanderer */ const grade = (): DifficultyId => (doorOffer() ? 'wanderer' : diff);
  /** Blatt neben Gunnars Buch: die Aufträge des Kapitels oder, was zu einer Tür zu sagen ist */
  const doorSheet = (id: string | null): Sheet | null => {
    const v = doorChapter(app.profile), l = doorPages(app.profile), at = l.findIndex((d) => d.id === id), d = l[at]; if (!v || !d) return null;
    const own = app.character!.level, wait = !v.step?.due && d.state !== 'open' && d.state !== 'hidden' && !v.done;
    if (d.state === 'open' || d.state === 'hidden' || (v.step?.due && d.state === 'later') || v.done) return { key: 'door-' + d.id, head: sheetHead(null, d.name, d.where), brief: [doorText(d)], foot: v.offers.length ? h('footer.rm-foot', btn(ui, 'Zu den Aufträgen', () => openDoor(l.find((x) => x.state === 'choice') ?? l.find((x) => x.state === 'later') ?? d), { icon: 'map', fk: 'to-quests', sound: false })) : null };
    return { key: 'doors-' + v.stage, head: sheetHead(null, 'Vereiste Türen', stageLine(v), stageDots(v)), brief: [wait ? leadCard(v) : null, questList(v, own, doorQuest, (q) => { ui.audio.ui('ui_map_slip'); doorQuest = q; aim(); const t = l.find((x) => x.quest === q); view.pick(t?.id ?? d.id); })], more: [doorText(d)], foot: foot() };
  };
  const openDoor = (d: DoorPage) => { ui.audio.ui('ui_map_slip'); if (d.state === 'choice') doorQuest = d.quest; view.pick(d.id); aim(); };
  /** Die Tür, die zum gewählten Auftrag gehört, sonst die erste wählbare oder noch vereiste */
  const firstDoor = (): string | null => { const l = doorPages(app.profile); return (l.find((d) => d.quest === doorQuest) ?? l.find((d) => d.state === 'choice') ?? l.find((d) => d.state === 'later') ?? l[0])?.id ?? null; };
  const shut = (r: Goal): Sheet => {
    const d = Regions.get(r), wait = waitingHere(app.profile)?.id === r;
    return { key: 'shut-' + r, head: sheetHead(null, d.name, d.subtitle), brief: [h('p.rm-lock', icon('lock'), entryHint(app.profile, r, 'wanderer')), h('p', wait ? 'Der Boss davor ist besiegt. Reesa öffnet dir das Portal, sobald du stark genug bist.' : BRANCH[r] ? d.rumor ?? d.desc : r === 'citadel' ? 'Mit vier Splittern der Sonne öffnet sich das Tor.' : 'Sein Splitter öffnet dir den Weg hierher.')], more: [h('ul.rm-facts', fact('empower', 'Empfohlen', h('b', `Level ${d.level}`)), fact(REGION_RESOURCE[r], 'Rohstoff', h('b', fold(RESOURCE_NAME[REGION_RESOURCE[r]])), 'res-' + REGION_RESOURCE[r])), bossCard(r)], foot: h('footer.rm-foot', btn(ui, 'Zum offenen Gebiet', () => choose(ahead), { icon: 'map', fk: 'ahead', sound: false })) };
  };
  const foot = (): Child => {
    const c = app.character!, group = fellows(app), why = canEnter(app.profile, where(), grade()) ? null : entryHint(app.profile, where(), grade()), offer = runOffer(app.social.party), gone = offer.kind === 'join' || offer.kind === 'waits' ? app.social.party?.run : null, n = c.inventory.length;
    return h('footer.rm-foot', fellowRow(group),
      n >= INVENTORY_CAP - 10 ? h('p.rm-why', { class: n >= INVENTORY_CAP ? '' : 'calm' }, icon('bag'), n >= BAG_FULL ? `Dein Gepäck ist randvoll: ${n} Gegenstände. Zerlege oder verkaufe zuerst etwas.` : n >= INVENTORY_CAP ? h('span', `Dein Gepäck ist übervoll: ${n} von ${INVENTORY_CAP}.`, h('span.rm-more', ` Ab ${BAG_LIMIT} werden gewöhnliche und ungewöhnliche Funde zerlegt.`)) : `Dein Gepäck ist fast voll: ${n} von ${INVENTORY_CAP}.`) : null,
      // Ist die Gruppe schon unterwegs, führt der kürzere Weg zu ihr
      gone ? h('div.rm-band', { role: 'status' }, icon('duo'), h('span', `Schon unterwegs: ${gone.quest ? placeText(gone.region, gone.difficulty, gone.quest) : Regions.find(gone.region)?.name ?? 'Mission'}.`), runButton(ui)) : null,
      why ? h('p.rm-why', icon('lock'), why) : group.length && !gone && !(ui.phone && group.length > 1) ? h('p.rm-why.calm', icon('duo'), travelText(group)) : null,
      btn(ui, 'Aufbrechen', () => { const res = app.startExpedition(where(), grade(), quest()); ui.audio.ui(res.ok ? 'ui_embark' : 'error'); if (!res.ok) ui.toast(res.message ?? 'Das Portal öffnet sich nicht.', 'bad'); else if (app.departing) ui.closeAll(); /* die Wartetafel zeigt, auf wen gewartet wird */ }, { tone: gone ? undefined : 'primary', icon: 'portal', disabled: !!why, fk: 'go', sound: false }));
  };
  /** Welche vereisten Türen des Gebiets noch zu sind, sobald Linns Laterne sie auftaut */
  const iceDoors = (r: Goal): Child => { const l = (doorsAt(app.profile.story.flags, r) ?? []).filter((d) => !d.open); return l.length ? h('p.rm-why.calm', icon('ice'), `${l.length > 1 ? 'Noch vereiste Türen' : 'Noch eine vereiste Tür'}: ${l.map((d) => d.name).join(', ')}`) : null; };
  /** Was vom Jagdbrett hier ansteht. Der Hauptmann wächst mit den Helden, das empfohlene Level gilt nur für das Gebiet. */
  const fromBoard = (r: Goal): Child => { const b = boardIn(app.profile, r); return b.job ? h('div.rm-board', b.job ? h('p.rm-why.calm', icon('scroll'), `Auftrag vom Brett: ${b.job.title}`) : null) : null; };
  const land = (r: Goal): Sheet => {
    const hunt = huntSpec(app.profile, r), roam = roams.has(r); if (!hunt) return tour(r); const cards = huntList(hunt, app.character!.level, roam, (on) => { ui.audio.ui('ui_map_slip'); if (on) roams.add(r); else roams.delete(r); aim(); view.pick(r); });
    if (roam) { const s = tour(r); return { ...s, key: `roam-${s.key}`, brief: [cards, s.brief] }; }
    const d = Regions.get(r), foe = Object.values(CAPTAINS).find((c) => c.id === hunt.foe); return { key: 'hunt-' + r, head: sheetHead(null, d.name, foe ? `Hier versteckt sich ${foe.name.split(',')[0]}` : 'Jorid kommt diesmal mit'), brief: [cards, fromBoard(r)], more: [DIFFICULTY_IDS.some((g) => g !== 'wanderer' && canEnter(app.profile, r, g)) ? grades(r) : null], foot: foot() };
  };
  const tour = (r: Goal): Sheet => {
    const p = app.profile, own = app.character!.level, d = Regions.get(r), v = chapter(), about = [perkCard(p, r), bossCard(r), h('p', d.desc), foes(r)];
    /** Solange nur Wanderer offen ist, gibt es im Kapitel nichts zu wählen */ const choice = !v || DIFFICULTY_IDS.some((g) => g !== 'wanderer' && canEnter(p, r, g)) ? grades(r) : null;
    if (v) return { key: 'quest-' + r, head: sheetHead(null, d.name, stageLine(v), stageDots(v)), brief: [fromBoard(r), leadCard(v), questList(v, own, wish(v), (id) => { ui.audio.ui('ui_map_slip'); wanted[r] = id; aim(); view.pick(r); })], more: [choice, about], foot: foot() };
    if (r === 'skychain') { const a = ascent(), free = a === 'free'; if (!free) diff = 'wanderer'; const j = judge(own, d.level + DIFFICULTY[diff].level); return { key: `chain-${a}`, head: sheetHead(null, d.name, `Empfohlen: Level ${d.level + DIFFICULTY[diff].level}, ${j.text}`), brief: [ascentCards(p, a, Date.now(), (x) => { ui.audio.ui('ui_map_slip'); wanted.skychain = x; if (x !== 'free') diff = 'wanderer'; aim(); view.pick(r); }, climbOpen(p)), free ? grades(r) : null], more: [free ? null : ladderBox(ui, dayOf(Date.now())), h('p', d.desc), smithCards(p), foes(r)], foot: foot() }; }
    const least = d.level + DIFFICULTY[diff].level, /* am Morgen wachsen die Gegner mit */ level = early(r) ? Math.max(least, own - MORNING.below) : least, j = judge(own, level), res = REGION_RESOURCE[r];
    return { key: 'land-' + r, head: sheetHead(null, d.name, d.subtitle), brief: [h('ul.rm-facts', fact('empower', `Empfohlen: Level ${level}`, h('b', { class: 'j-' + j.tone }, j.text)), fact(res, 'Rohstoff', h('b', fold(RESOURCE_NAME[res])), 'res-' + res)), fromBoard(r), iceDoors(r), daytime(r), choice], more: about, foot: foot() };
  };

  const doors = doorChapter(app.profile), view: StageView = stationView(ui, 'portal', [{ id: 'map', label: 'Reisen', icon: 'map', eager: true, hint: 'Wähle auf der Karte ein Gebiet. „Aufbrechen“ bringt dich hin.', first: () => region, draw: () => ({ list: map() }), sheet: (id) => (!id ? null : isOpen(region) ? land(region) : shut(region)) }, ...(doors ? [{ id: 'doors', label: 'Vereiste Türen', short: 'Türen', icon: 'ice', eager: true, first: firstDoor, draw: () => ({ list: doorList(doorPages(app.profile), openDoor) }), sheet: doorSheet }] : [])], { start: arg ?? (doors && !doors.done && !called ? 'doors' : undefined), back: () => plateImg('gate', gateBack, 'gate') });
  aim(); return view;
}
