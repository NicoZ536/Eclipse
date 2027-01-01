/** Spielanzeige: setzt die Teile zusammen, füllt einmal je Bild das gemeinsame Bild-Objekt und verteilt Ereignisse. */
import type { Actor, SimEvent } from '../../contracts/sim';
import type { Ui, View } from '../core/ctx';
import { posing } from '../../input/targeting';
import { h, setClass, setFlag, setStyle, setText, setVar } from '../core/dom';
import { num1 } from '../core/format';
import { awayMates, memberFor, readParty } from '../core/party';
import { BossBar } from './boss';
import { BoardLines, MenuButtons, Objective } from './corner';
import { Dial } from './dial';
import { Feed } from './feed';
import { bodyBox, keyFor, type HudFrame, type HudPart, type Kit } from './frame';
import { fogOf } from './fog';
import { Hints } from './hints';
import { ReviveTrack, isSeal, lightLine, unseen } from './logic';
import { sheetFor } from './mapsheet';
import { Minimap } from './minimap';
import { BossIntro, Fate, LevelUp, Titles } from './moments';
import { LinkBar, PingMark } from './link';
import { Barks } from './barks';
import { Numbers } from './numbers';
import { Plates } from './plates';
import { Beacons, NewsMarks, Reticle, SealArrows } from './pointers';
import { DownMarks, Prompt } from './prompt';
import { PartyRows, inRows } from './partyrows';
import { SeaStrip } from './sea';
import { SealMarks } from './seals';
import { Sketch } from './sketch';
import { Projector } from './project';
import type { Reading } from './reading';
import { Space, measureSpace, pillHeight, pillShown, slotFor } from './space';
import { PartnerPanel, Vitals } from './vitals';
import { Late } from '../../core/late';
import { closeUp } from '../../render/closeup';
import { Watch } from './watch';
import { XpTally } from './xp';
import { ChatLog, NearButton, Seats, SpeechBubbles, TalkKey, VisitorNames } from '../social/hudparts';

/** Das Lesen am Holzschild kommt erst in der Zuflucht nach */ const signBook = new Late('Holzschild', () => import('./reading'));
const NO_KIT: Kit = { abilities: [], ultimate: '', special: null }, SLOW = 0.1, CALM = 13, /** s: Was nicht an der Welt klebt (Karte, Leisten, Aktionsrad), zeichnet auf schnellen Anzeigen nur jedes zweite Bild, also mit 60 je Sekunde */ STEADY = 0.01;

export function createHud(ui: Ui): View {
  const { app } = ui, session = app.session!, xp = new XpTally(app, session.localId);
  const dial = new Dial(ui, xp), vitals = new Vitals(ui, xp), partner = new PartnerPanel(ui), rows = new PartyRows(ui), minimap = new Minimap(ui), menu = new MenuButtons(ui), objective = new Objective(ui), board = new BoardLines(), sea = new SeaStrip();
  const boss = new BossBar(ui), titles = new Titles(ui), link = new LinkBar(ui), ping = new PingMark(ui), watch = new Watch(ui), feed = new Feed(ui, ui.phone ? 3 : 5), levelUp = new LevelUp(ui, xp, titles), barks = new Barks(ui), hints = new Hints(ui, () => ui.phone && barks.speaking), fps = h('div.fps.tnum');
  const intro = new BossIntro(), fate = new Fate(ui), space = new Space(), plates = new Plates(ui), seats = new Seats(), near = new NearButton(ui), said = new ChatLog(ui), talk = new TalkKey(ui);
  // Reihenfolge = Vorrang beim Platz: Aktion, Siegelpfeile, Rufe, Namen, Zahlen. Die Ebenen regelt das Stylesheet.
  const world: HudPart[] = [new SealMarks(ui), new Reticle(ui), new Prompt(ui), new DownMarks(), new SealArrows(ui), barks, new SpeechBubbles(ui, seats), plates, new VisitorNames(ui, seats), new Numbers(ui, ui.phone ? 24 : 40), new Beacons(ui), new NewsMarks(ui)];
  const still: HudPart[] = [partner, rows, minimap, menu, objective, board, sea, boss, link, ping, watch, titles, feed, intro, fate, levelUp, hints, near, said, talk], parts: HudPart[] = [...world, ...still];
  /** liegt über Anzeige und Tasten, die beim Lesen verschwinden */ let reading: Reading | null = null;
  /** Schwarzblende der ersten Mission */ const night = h('div.nightfall');
  const top = h('div.hud-tc', boss.el, objective.el, board.el, sea.el, link.el);
  const el = h('div.hud', h('div.hud-world', world.map((p) => p.el!)), fate.el, intro.el, h('div.hud-tl', vitals.el, partner.el, rows.el, feed.el), h('div.hud-tr', minimap.el, h('div.hud-mp', menu.el, ping.el)), top, dial.el, hints.el, titles.el, watch.el, said.el, near.el, talk.el, night, fps);

  const f = { s: session, me: null as unknown as Actor, eye: null as unknown as Actor, kit: NO_KIT, party: [], away: [], mends: new ReviveTrack(), boss: null, veiled: false, light: '', dt: 0, now: 0, byId: new Map(), seals: [], space, cam: new Projector(), touch: false, calm: true, busy: false, stage: true } as HudFrame;
  let slowT = SLOW, spaceT = 0, owed = STEADY, fresh = false, greeted = false, settled = 0;
  /** Akteure dieses Bildes nachschlagen; false, solange die eigene Figur noch nicht da ist. */
  const sync = () => {
    fresh = true; f.boss = null; const st = session.state, { byId } = f; f.seals.length = 0; for (const z of st.zones) if (isSeal(z)) f.seals.push(z); f.light = lightLine(st.zones);
    for (const a of st.actors) { if (byId.get(a.id) !== a) byId.set(a.id, a); if (a.team === 'heroes') f.mends.see(a); }
    // Geleert würde die Tabelle in jedem Bild neu wachsen; so fällt nur heraus, wer nicht mehr da ist
    if (byId.size !== st.actors.length) for (const [id, a] of byId) if (!st.actors.includes(a)) byId.delete(id);
    const me = byId.get(session.localId); if (!me) return false; f.me = me; f.kit = me.setup ?? app.character?.loadout ?? NO_KIT;
    const crew = app.social.party; readParty(st.actors, me.id, crew, f.party); f.away = awayMates(crew, f.party); f.eye = watch.eye(st.actors, me);
    for (const a of st.actors) if ((a.boss || a.id === st.run.bossId) && a.team === 'foes' && (!f.boss || a.id === st.run.bossId)) f.boss = a;
    if (!f.boss) for (const a of st.actors) if (a.midboss && a.team === 'foes' && (!f.boss || f.boss.dead)) f.boss = a; // Zwischengegner nur, solange kein Boss da ist
    f.veiled = !!f.boss && unseen(f.boss); f.posed = posing(st.actors); return true;
  };
  const catAt = { x: 0, y: 0, visible: false }, look = (x: number, y: number, z: number) => ui.render.worldToScreen(x, y, z);
  /** Landkarte nebenbei vorzeichnen, damit ihr Fenster sofort aufgeht. Fehlt noch etwas, zeichnet das Fenster den Rest selbst nach. */
  const sketch = new Sketch(() => sheetFor(session.map, ui.render.yaw, fogOf(session.map)));
  const active = (): HudPart => (f.touch ? vitals : dial);
  /** In diesem Bild haben Ereignisse schon in die Anzeige geschrieben: Jetzt zu messen, zwänge den Browser zu einem zusätzlichen Umbruch (im Gefecht bis 2 ms) */ let wrote = false;
  const onSim = (e: SimEvent) => { if (!fresh && !sync()) return; if (!f.me) return; if (!wrote) { wrote = true; if (space.stale && surveyed && !f.busy) survey(); /* noch ist nichts geschrieben */ } xp.event(e); active().event?.(e, f); for (const p of parts) p.event?.(e, f); };
  const refresh = () => { f.touch = ui.root.classList.contains('touch'); for (const p of parts) p.refresh?.(); dial.refresh(); slowT = SLOW; spaceT = 0; space.stale = true; };

  const resized = () => { minimap.refresh(); plates.refresh(); space.stale = true; }; addEventListener('resize', resized);
  const off = [app.on('sim', onSim), () => removeEventListener('resize', resized)];

  const calm = () => { for (const a of session.state.actors) if (a.team === 'foes' && !a.dead && a.defId !== 'training_dummy' && Math.hypot(a.x - f.eye.x, a.z - f.eye.z) < CALM) return false; return true; };
  /** Zu Beginn eines Bildes, ehe etwas geschrieben ist: Da steht der Umbruch des letzten Bildes noch, und Messen kostet fast nichts. */
  /** Der feste Platz der Ansagen folgt aus dem, was darüber und daneben steht. Meldungen aus Fenstern stehen an derselben Stelle. */
  const slot = () => {
    const rem = parseFloat(document.documentElement.style.fontSize) || 16, r = top.getBoundingClientRect(), s = slotFor(space, Math.max(r.bottom + 6, ui.phone ? space.safe.t + 48 : rem * 6.4), ui.phone ? 84 : rem * 5, ui.phone ? 0 : rem * 20), key = `${s.x}|${s.y}|${s.w}`; if (key === placed) return; placed = key;
    // Nur an die Teile, die sie lesen: An der Wurzel rechnete der Browser dafür den Stil der ganzen Oberfläche neu (WebKit 12 ms, Chrome 3 ms)
    for (const e of [titles.el, intro.el, ...ui.root.querySelectorAll<HTMLElement>(':scope>.layer-toast,:scope>.update-sign')]) for (const [k, v] of [['--say-x', s.x], ['--say-y', s.y], ['--say-w', s.w]] as const) e.style.setProperty(k, `${v}px`);
  };
  /** Ein Bild mit Zeitschritt 0, solange das Ladebild noch steht: Beim ersten Mal übersetzt der Browser jeden Teil, in Safari 25 bis 40 ms. Was erzählt oder zählt, was man gesehen hat (Titel, Hinweise, Auftritte, Aufstieg, Funde), bleibt aus. */
  const quiet = new Set<HudPart>([titles, hints, intro, fate, levelUp, feed, barks]);
  const rehearse = () => {
    f.dt = 0; f.cam.read(look, f.eye.x, f.eye.z, space.w, space.h); space.begin(); space.own = null; active().slow?.(f); active().frame?.(f);
    for (const p of parts) if (!quiet.has(p)) { p.slow?.(f); p.frame?.(f); } space.begin();
  };
  let placed = '', surveyed = false;
  const survey = () => { surveyed = true; measureSpace(space, ui.root); slot(); active().measured?.(f); for (const p of parts) p.measured?.(f); };
  const slow = () => {
    f.calm = calm(); setFlag(el, 'calm', f.calm); setFlag(el, 'hub', session.state.run.phase === 'hub'); setFlag(el, 'crowd', inRows(f)); const show = app.settings.showFps, p = ui.render.perf; setStyle(fps, 'display', show ? '' : 'none');
    if (show) setText(fps, `${Math.round(p.fps)} Bilder/s · ${num1(p.frameMs)} ms · ${p.drawCalls} Aufrufe · ${Math.round(p.triangles / 1000)}k`);
    active().slow?.(f); for (const x of parts) x.slow?.(f); if ((spaceT -= SLOW) <= 0) { spaceT = 0.3; space.stale = true; }
  };
  return {
    el, update: refresh,
    // Der erste Umbruch, die Karte und der erste Durchlauf aller Teile kosten am meisten: verteilt auf die beiden Bilder hinter dem Ladebild
    prepare() { if (settled > 1 || !sync()) return; if (!settled++) refresh(); else { survey(); rehearse(); } },
    frame(dt) {
      const late = wrote && surveyed; wrote = false; fresh = false; f.busy = ui.root.classList.contains('busy') && !ui.root.classList.contains('chatting'); if (!sync()) return; fresh = false; f.dt = Math.min(dt, 0.1); setFlag(night, 'on', !!session.state.run.prolog?.dark);
      // Hinter einem Fenster ist die Anzeige unsichtbar: Hinweise, Titel, Rufe und Funde warten, bis man sie sehen kann. Der Bossauftritt richtet sich nach der Welt.
      setFlag(ui.root, 'talking', closeUp.talk > 0.05); if (f.busy) { slowT = SLOW; hints.slow(f); intro.frame(f); return; } f.now += f.dt;
      if (!greeted) { greeted = true; if (settled < 2) refresh(); /* sonst eben hinter dem Ladebild geschehen */ if (!titles.region(f)) barks.mute(6, f.now); const ph = session.state.run.phase; if (ph === 'victory' || ph === 'failed') fate.finish(ph === 'victory', f); }
      if (space.stale && !late) survey(); // sonst zu Beginn des nächsten Bildes, siehe onSim
      if ((slowT += dt) >= SLOW) { slowT = 0; slow(); }
      titles.quiet = intro.playing; f.stage = titles.big || intro.playing;
      f.cam.read(look, f.eye.x, f.eye.z, space.w, space.h); space.begin(); const hero = bodyBox(f, f.eye); space.claim(hero.x, hero.y, hero.w, hero.h); space.own = hero.visible && !f.me.dead ? hero : null; // der Held in der Bildmitte bleibt frei
      if (session.state.run.phase === 'hub') for (const i of session.state.interactables) if (i.kind === 'cat' && i.data.cat) { const p = f.cam.at(i.x, 0, i.z, catAt); if (p.visible) space.claim(p.x, p.y, hero.h * 0.7, hero.h * 0.7); } // Kuschel und Gizmo auch
      for (const p of world) p.frame?.(f); const step = f.dt; if ((owed += step) >= STEADY) { f.dt = owed; owed = 0; active().frame?.(f); for (const p of still) p.frame?.(f); f.dt = step; } sketch.step(step, f.calm); setFlag(document.body, 'caught', !f.touch && !!ui.input.targetId); // Zeiger zeigt, dass der nächste Hieb ein Ziel hat
      const { phase } = session.state.run, over = phase === 'victory' || phase === 'failed', dead = f.me.dead && f.eye !== f.me; if (dead !== el.classList.contains('dead')) space.stale = true;
      setFlag(el, 'has-boss', !!f.boss && boss.visible && !f.boss.dead); setFlag(el, 'over', over); setFlag(ui.root, 'hud-over', over); setFlag(el, 'cinema', intro.playing); setFlag(ui.root, 'petting', closeUp.talk > 0.05 || phase === 'hub' && (closeUp.read > 0.97 || session.state.interactables.some((i) => (i.kind === 'cat' && !!i.data.pat?.includes(f.me.id)) || (i.kind === 'keepsake' && !!i.data.read?.includes(f.me.id))))); const sign = phase === 'hub' ? session.state.interactables.find((i) => i.kind === 'keepsake') : undefined; if (sign && !reading) { const book = signBook.fetch(); if (book) reading = new book.Reading(ui, () => keyFor(ui, 'interact')); } if (reading) { reading.show(!!sign?.data.read?.includes(f.me.id)); reading.frame(f.cam, sign, space.w, space.h, f.dt); } setFlag(el, 'fallen', f.me.downed && !f.me.dead); setFlag(el, 'dead', dead); setFlag(ui.root, 'hud-dead', dead); setFlag(ui.root, 'aboard', f.me.statuses.some((q) => q.id === 'aboard')); setFlag(el, 'turning', watch.turning);
      // Was sonst `:has()` im Stylesheet herausfinden müsste, bei jeder Änderung irgendwo darunter
      setFlag(el, 'naming', titles.naming); setFlag(el, 'titled', f.stage); setFlag(el, 'saying', titles.showing); setFlag(el, 'linked', link.on); setFlag(el, 'pilled', f.touch && pillShown(ui.root)); if (ui.phone && f.touch) { const tall = pillHeight(ui.root); if (tall) setVar(el, '--pill-h', `${tall}px`); } setFlag(el, 'meeting', near.el.classList.contains('on'));
    },
    dispose() { reading?.dispose(); setFlag(ui.root, 'petting', false); setFlag(document.body, 'caught', false); setFlag(ui.root, 'hud-dead', false); setFlag(ui.root, 'aboard', false); setFlag(ui.root, 'hud-over', false); for (const o of off) o(); dial.dispose(); for (const p of parts) p.dispose?.(); },
  };
}
