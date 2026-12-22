/** Spielanzeige: setzt die Teile zusammen, füllt einmal je Bild das gemeinsame Bild-Objekt und verteilt Ereignisse. */
import type { Actor, SimEvent } from '../../contracts/sim';
import type { Ui, View } from '../core/ctx';
import { h, setClass, setStyle, setText } from '../core/dom';
import { readParty } from '../core/party';
import { BossBar } from './boss';
import { MenuButtons, Objective } from './corner';
import { Dial } from './dial';
import { Feed } from './feed';
import { bodyBox, type HudFrame, type HudPart, type Kit } from './frame';
import { fogOf } from './fog';
import { Hints } from './hints';
import { isSeal, lightLine, unseen } from './logic';
import { sheetFor, type MapSheet } from './mapsheet';
import { Minimap } from './minimap';
import { BossIntro, Fate, LevelUp, Titles } from './moments';
import { LinkBar } from './link';
import { Barks } from './barks';
import { Numbers } from './numbers';
import { Plates } from './plates';
import { Beacons, Reticle } from './pointers';
import { AimArea, DownMarks, Prompt } from './prompt';
import { PartyRows } from './partyrows';
import { SealMarks } from './seals';
import { Projector } from './project';
import { Space, measureSpace } from './space';
import { PartnerPanel, Vitals } from './vitals';
import { XpTally } from './xp';

const NO_KIT: Kit = { abilities: [], ultimate: '', special: null }, SLOW = 0.1, CALM = 13;

export function createHud(ui: Ui): View {
  const { app } = ui, session = app.session!, xp = new XpTally(app, session.localId);
  const dial = new Dial(ui, xp), vitals = new Vitals(ui, xp), partner = new PartnerPanel(ui), rows = new PartyRows(), minimap = new Minimap(ui), menu = new MenuButtons(ui), objective = new Objective(ui);
  const boss = new BossBar(ui), titles = new Titles(ui), link = new LinkBar(ui), feed = new Feed(ui.phone ? 3 : 6), levelUp = new LevelUp(ui, xp), barks = new Barks(ui), hints = new Hints(ui, () => ui.phone && barks.speaking), fps = h('div.fps.tnum');
  const intro = new BossIntro(), fate = new Fate(ui), space = new Space(), plates = new Plates(ui);
  // Reihenfolge = Vorrang beim Platz: Aktion, Rufe, Namen, Zahlen. Die Ebenen regelt das Stylesheet.
  const world: HudPart[] = [new AimArea(ui), new SealMarks(ui), new Reticle(ui), new Prompt(ui), new DownMarks(), barks, plates, new Numbers(ui, ui.phone ? 24 : 40), new Beacons(ui)];
  const parts: HudPart[] = [...world, partner, rows, minimap, menu, objective, boss, link, titles, feed, intro, fate, levelUp, hints];
  const el = h('div.hud', h('div.hud-world', world.map((p) => p.el!)), fate.el, intro.el, h('div.hud-tl', vitals.el, partner.el, rows.el, feed.el), h('div.hud-tr', minimap.el, menu.el), h('div.hud-tc', boss.el, objective.el, link.el), dial.el, hints.el, titles.el, levelUp.el, fps);

  const f = { s: session, me: null as unknown as Actor, kit: NO_KIT, party: [], boss: null, veiled: false, light: '', dt: 0, now: 0, byId: new Map(), seals: [], space, cam: new Projector(), touch: false, calm: true, busy: false, stage: true } as HudFrame;
  let slowT = SLOW, spaceT = 0, fresh = false, greeted = false;
  /** Akteure dieses Bildes nachschlagen; false, solange die eigene Figur noch nicht da ist. */
  const sync = () => {
    fresh = true; f.byId.clear(); f.boss = null; const st = session.state; f.seals.length = 0; for (const z of st.zones) if (isSeal(z)) f.seals.push(z); f.light = lightLine(st.zones);
    for (const a of st.actors) f.byId.set(a.id, a);
    const me = f.byId.get(session.localId); if (!me) return false; f.me = me; f.kit = me.setup ?? app.character?.loadout ?? NO_KIT;
    readParty(st.actors, me.id, app.lobby, f.party);
    for (const a of st.actors) if (a.boss && a.team === 'foes' && (!f.boss || a.id === st.run.bossId)) f.boss = a;
    f.veiled = !!f.boss && unseen(f.boss); return true;
  };
  const look = (x: number, y: number, z: number) => ui.render.worldToScreen(x, y, z);
  /** Landkarte nebenbei vorzeichnen, damit ihr Fenster sofort aufgeht: kleine Häppchen, höchstens ein Achtel der Zeit. */
  let pause = 1, sheet: MapSheet | null = null;
  const sketch = (dt: number) => { if ((pause -= dt) > 0 || sheet?.ready) return; const t = performance.now(); (sheet ??= sheetFor(session.map, ui.render.yaw, fogOf(session.map))).advance(1); pause = (performance.now() - t) * 0.008; };
  const active = (): HudPart => (f.touch ? vitals : dial);
  const onSim = (e: SimEvent) => { if (!fresh && !sync()) return; if (!f.me) return; xp.event(e); active().event?.(e, f); for (const p of parts) p.event?.(e, f); };
  const refresh = () => { f.touch = ui.root.classList.contains('touch'); for (const p of parts) p.refresh?.(); dial.refresh(); slowT = SLOW; spaceT = 0; };

  const resized = () => { minimap.refresh(); plates.refresh(); spaceT = 0; }; addEventListener('resize', resized);
  const off = [app.on('sim', onSim), () => removeEventListener('resize', resized)];

  const calm = () => { for (const a of session.state.actors) if (a.team === 'foes' && !a.dead && a.defId !== 'training_dummy' && Math.hypot(a.x - f.me.x, a.z - f.me.z) < CALM) return false; return true; };
  const slow = () => {
    f.calm = calm(); setClass(el, 'calm', f.calm); setClass(el, 'hub', session.state.run.phase === 'hub'); setClass(el, 'crowd', f.party.length > 1); const show = app.settings.showFps, p = ui.render.perf; setStyle(fps, 'display', show ? '' : 'none');
    if (show) setText(fps, `${Math.round(p.fps)} B/s · ${p.frameMs.toFixed(1)} ms · ${p.drawCalls} Aufrufe · ${Math.round(p.triangles / 1000)}k`);
    active().slow?.(f); for (const x of parts) x.slow?.(f); if ((spaceT -= SLOW) <= 0) { spaceT = 0.3; measureSpace(space, ui.root); }
  };
  return {
    el, update: refresh,
    frame(dt) {
      fresh = false; f.busy = ui.root.classList.contains('busy'); if (!sync()) return; fresh = false; f.dt = Math.min(dt, 0.1);
      // Hinter einem Fenster ist die Anzeige unsichtbar: Hinweise, Titel, Rufe und Funde warten, bis man sie sehen kann. Der Bossauftritt richtet sich nach der Welt.
      if (f.busy) { slowT = SLOW; hints.slow(f); intro.frame(f); return; } f.now += f.dt;
      if (!greeted) { greeted = true; refresh(); if (!titles.region(f)) barks.mute(6, f.now); const ph = session.state.run.phase; if (ph === 'victory' || ph === 'failed') fate.finish(ph === 'victory', f); }
      if ((slowT += dt) >= SLOW) { slowT = 0; slow(); }
      f.stage = titles.big || intro.playing; setClass(el, 'titled', f.stage);
      if (space.stale) measureSpace(space, ui.root);
      f.cam.read(look, f.me.x, f.me.z, space.w, space.h); space.begin(); const hero = bodyBox(f, f.me); space.claim(hero.x, hero.y, hero.w, hero.h); // der eigene Held bleibt frei
      active().frame?.(f); for (const p of parts) p.frame?.(f); sketch(f.dt);
      setClass(el, 'has-boss', !!f.boss && boss.visible && !f.boss.dead); setClass(el, 'over', session.state.run.phase === 'victory' || session.state.run.phase === 'failed'); setClass(el, 'cinema', intro.playing); setClass(el, 'fallen', f.me.downed);
    },
    dispose() { for (const o of off) o(); dial.dispose(); for (const p of parts) p.dispose?.(); },
  };
}
