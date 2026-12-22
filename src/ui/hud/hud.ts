/** Spielanzeige: setzt die Teile zusammen, füllt einmal je Bild das gemeinsame Bild-Objekt und verteilt Ereignisse. */
import type { Actor, SimEvent } from '../../contracts/sim';
import type { Ui, View } from '../core/ctx';
import { h, setClass, setStyle, setText } from '../core/dom';
import { BossBar } from './boss';
import { MenuButtons, Objective } from './corner';
import { Dial } from './dial';
import { Feed } from './feed';
import type { HudFrame, HudPart, Kit } from './frame';
import { Hints } from './hints';
import { Minimap } from './minimap';
import { BossIntro, Fate, LevelUp, Titles } from './moments';
import { Barks, Numbers } from './numbers';
import { Plates } from './plates';
import { Beacons, Reticle } from './pointers';
import { AimArea, DownMark, Prompt } from './prompt';
import { PartnerPanel, Vitals } from './vitals';
import { XpTally } from './xp';

const NO_KIT: Kit = { abilities: [], ultimate: '', special: null }, SLOW = 0.1, CALM = 13;

export function createHud(ui: Ui): View {
  const { app } = ui, session = app.session!, xp = new XpTally(app, session.localId);
  const dial = new Dial(ui, xp), vitals = new Vitals(ui, xp), partner = new PartnerPanel(ui), minimap = new Minimap(ui), menu = new MenuButtons(ui), objective = new Objective(ui);
  const boss = new BossBar(ui), titles = new Titles(), feed = new Feed(ui.phone ? 4 : 6), levelUp = new LevelUp(ui, xp), hints = new Hints(ui), fps = h('div.fps.tnum');
  const intro = new BossIntro(), fate = new Fate(ui), beacons = new Beacons(ui), world: HudPart[] = [new AimArea(ui), new Reticle(ui), new Plates(ui), new DownMark(ui), beacons, new Barks(ui), new Numbers(ui, ui.phone ? 26 : 40), new Prompt(ui)];
  const parts: HudPart[] = [...world, partner, minimap, menu, objective, boss, titles, feed, intro, fate, levelUp, hints];
  const el = h('div.hud', h('div.hud-world', world.map((p) => p.el!)), fate.el, intro.el, h('div.hud-tl', vitals.el, partner.el, feed.el), h('div.hud-tr', minimap.el, menu.el), objective.el, boss.el, dial.el, hints.el, titles.el, levelUp.el, fps);

  const f = { s: session, me: null as unknown as Actor, kit: NO_KIT, partner: null, boss: null, dt: 0, now: 0, byId: new Map(), touch: false, calm: true } as HudFrame;
  let slowT = SLOW, fresh = false, greeted = false;
  /** Akteure dieses Bildes nachschlagen; false, solange die eigene Figur noch nicht da ist. */
  const sync = () => {
    fresh = true; f.byId.clear(); f.partner = f.boss = null; const st = session.state;
    for (const a of st.actors) f.byId.set(a.id, a);
    const me = f.byId.get(session.localId); if (!me) return false; f.me = me; f.kit = me.setup ?? app.character?.loadout ?? NO_KIT;
    for (const a of st.actors) {
      if (a.id !== me.id && (a.kind === 'player' || (a.kind === 'companion' && !f.partner))) f.partner = a;
      else if (a.boss && a.team === 'foes' && (!f.boss || a.id === st.run.bossId)) f.boss = a;
    }
    return true;
  };
  const active = (): HudPart => (f.touch ? vitals : dial);
  const onSim = (e: SimEvent) => { if (!fresh && !sync()) return; if (!f.me) return; xp.event(e); active().event?.(e, f); for (const p of parts) p.event?.(e, f); };
    const refresh = () => { f.touch = ui.root.classList.contains('touch'); for (const p of parts) p.refresh?.(); dial.refresh(); slowT = SLOW; };

  const resized = () => { minimap.refresh(); beacons.refresh(); }; addEventListener('resize', resized);
  const off = [app.on('sim', onSim), () => removeEventListener('resize', resized)];

  const calm = () => { for (const a of session.state.actors) if (a.team === 'foes' && !a.dead && a.defId !== 'training_dummy' && Math.hypot(a.x - f.me.x, a.z - f.me.z) < CALM) return false; return true; };
  const slow = () => {
    f.calm = calm(); setClass(el, 'calm', f.calm); const show = app.settings.showFps, p = ui.render.perf; setStyle(fps, 'display', show ? '' : 'none');
    if (show) setText(fps, `${Math.round(p.fps)} B/s · ${p.frameMs.toFixed(1)} ms · ${p.drawCalls} Aufrufe · ${Math.round(p.triangles / 1000)}k`);
    active().slow?.(f); for (const x of parts) x.slow?.(f);
  };
  return {
    el, update: refresh,
    frame(dt) {
      fresh = false; if (!sync()) return; f.dt = Math.min(dt, 0.1); f.now += f.dt; fresh = false;
      if (!greeted) { greeted = true; refresh(); titles.region(f); const ph = session.state.run.phase; if (ph === 'victory' || ph === 'failed') fate.finish(ph === 'victory', f); }
      if ((slowT += dt) >= SLOW) { slowT = 0; slow(); }
      active().frame?.(f); for (const p of parts) p.frame?.(f);
      setClass(el, 'has-boss', !!f.boss && boss.visible && !f.boss.dead); setClass(el, 'over', session.state.run.phase === 'victory' || session.state.run.phase === 'failed'); setClass(el, 'cinema', intro.playing); setClass(el, 'fallen', f.me.downed);
    },
    dispose() { for (const o of off) o(); dial.dispose(); for (const p of parts) p.dispose?.(); },
  };
}
