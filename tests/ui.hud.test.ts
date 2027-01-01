import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import type { Actor, LevelMap, MapRoom, Zone } from '../src/contracts/sim';
import { World } from '../src/sim/World';
import { setupFor, spec } from './helpers';
import type { Member } from '../src/ui/core/party';
import { CooldownTrack, DamageTrail, cooldownText, feedMerges, fromView, helpLine, hitLabel, isSeal, lightLine, fightLine, ReviveTrack, linkNote, memberState, shortNames, stateNote, litRays, mapFit, mergeable, phaseLine, phaseNotches, projectXp, finaleLines, foeMark, goalMark, newsAt, rumoured, scripted, shapeOutline, toView, shownLife } from '../src/ui/hud/logic';
import { Projector } from '../src/ui/hud/project';
import { Space, aside, besideBody, labelAbove, titleFits, underBars, cling, newPerch, pastKey, perch } from '../src/ui/hud/space';
import { asSubject } from '../src/ui/core/format';
import { HintGuide, type HintSense } from '../src/ui/hud/hintlogic';
import { TEXT as HINT_TEXT } from '../src/ui/hud/hinttext';
import { traceContours, walkField } from '../src/ui/hud/contour';
import { Fog } from '../src/ui/hud/fog';
import { nextWatched } from '../src/ui/hud/watch';
import { absence } from '../src/ui/core/party';
import type { LobbyPlayer } from '../src/contracts/app';
import type { Ui } from '../src/ui/core/ctx';

const room = (id: number, x: number, z: number, links: number[], type: MapRoom['type'] = 'combat'): MapRoom => ({ id, type, x, z, r: 5, name: type, links, depth: 0, tags: [] });
const map = (w: number, h: number, open: (x: number, z: number) => boolean, rooms: MapRoom[] = []): LevelMap => {
  const solid = new Uint8Array(w * h); for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) solid[z * w + x] = open(x, z) ? 0 : 1;
  return { regionId: 'woods', seed: 1, w, h, solid, fill: new Uint8Array(w * h), ground: new Uint8Array(w * h), rooms, props: [], lights: [], spawn: { x: 0, z: 0, facing: 0 }, interactables: [], gates: [], arena: null };
};

describe('HUD: Richtungen', () => {
  it('Blickrichtung der Kamera zeigt auf der Karte nach oben, rechts bleibt rechts', () => {
    for (const yaw of [0, 0.7, Math.PI * 1.25, -2]) {
      const up = toView(Math.sin(yaw), Math.cos(yaw), yaw), right = toView(-Math.cos(yaw), Math.sin(yaw), yaw);
      expect(up.x).toBeCloseTo(0); expect(up.y).toBeCloseTo(-1); expect(right.x).toBeCloseTo(1); expect(right.y).toBeCloseTo(0);
    }
  });
  it('fromView kehrt toView um', () => { const v = toView(3, -7, 2.1), w = fromView(v.x, v.y, 2.1); expect(w.x).toBeCloseTo(3); expect(w.z).toBeCloseTo(-7); });
});

describe('HUD: Wegweisung', () => {
  const run = (phase: 'hub' | 'active' | 'victory') => ({ phase, goal: { x: 20, z: 0 } });
  it('zeigt das Ziel auch in der Zuflucht, dort bis kurz davor und im Bild', () => {
    expect(goalMark(run('hub'), { x: 0, z: 0 }, true)).toBe('spot'); expect(goalMark(run('hub'), { x: 15, z: 0 }, true)).toBe('spot'); expect(goalMark(run('hub'), { x: 18, z: 0 }, true)).toBeNull();
    expect(goalMark(run('active'), { x: 0, z: 0 }, true)).toBe('edge'); expect(goalMark(run('active'), { x: 15, z: 0 }, true)).toBeNull(); expect(goalMark(run('active'), { x: 0, z: 0 }, false)).toBeNull(); expect(goalMark(run('victory'), { x: 0, z: 0 }, true)).toBeNull(); expect(goalMark({ phase: 'hub', goal: null }, { x: 0, z: 0 }, true)).toBeNull();
  });
  it('weist auf den Boss, solange er lebt und gekämpft wird', () => {
    const boss = { id: 7, dead: false } as Actor; expect(foeMark({ phase: 'active', bossId: 7 }, boss)).toBe(boss); expect(foeMark({ phase: 'active', bossId: 0 }, undefined)).toBeNull(); expect(foeMark({ phase: 'active', bossId: 7 }, { ...boss, dead: true })).toBeNull(); expect(foeMark({ phase: 'victory', bossId: 7 }, boss)).toBeNull();
  });
  it('führt vom Aufwachen an wirklich zu Reesa', () => {
    const w = new World({ ...spec('hub', 7) }), p = w.addPlayer(setupFor()), v = w.state.interactables.find((i) => i.data.npc === 'veyra')!; w.step(); expect(w.state.run.goal).toEqual({ x: v.x, z: v.z }); expect(goalMark(w.state.run, p, true)).toBe('spot');
  });
  it('Neuigkeiten: erst nach Reesa, nur die eigenen, nicht direkt davor', () => {
    const at = (npc: string, news: number[]) => ({ x: 10, z: 0, data: { npc, news } }), m = at('maera', [1]), quiet = [m, at('veyra', [])];
    expect(newsAt(m, quiet, { x: 0, z: 0 }, 1)).toBe(true); expect(newsAt(m, quiet, { x: 0, z: 0 }, 2)).toBe(false); expect(newsAt(m, quiet, { x: 9, z: 0 }, 1)).toBe(false); expect(newsAt(m, [m, at('veyra', [1])], { x: 0, z: 0 }, 1)).toBe(false); expect(newsAt(m, [m, at('veyra', [2])], { x: 0, z: 0 }, 1)).toBe(true); expect(newsAt(m, [m, { ...at('talla', [1]), x: 5, z: 5 }] as never, { x: 0, z: 0 }, 1, { x: 5, z: 5 })).toBe(false); expect(newsAt(m, [m, { ...at('talla', [1]), x: 5, z: 5 }] as never, { x: 0, z: 0 }, 1, { x: 6, z: 5 })).toBe(true); expect(newsAt({ x: 1, z: 1, data: {} }, quiet, { x: 0, z: 0 }, 1)).toBe(false);
  });
  it('Ein Beiname steht im Satz zwischen zwei Kommas', () => { expect(asSubject('Karhaz')).toBe('Karhaz'); expect(finaleLines(true, false, 'Albrecht, der Haushofmeister').text).toBe('Albrecht, der Haushofmeister, ist besiegt. Jetzt geht es nach Hause.'); });
  it('Funde auf Höhe der Taste zum Ansprechen rücken daneben, links wie rechts, die anderen bleiben am Rand', () => {
    const left = { x0: 8, y0: 178, x1: 64, y1: 234 }, right = { x0: 780, y0: 178, x1: 836, y1: 234 };
    expect(pastKey(left, 844, 16, 256, 110, 170)).toBe(0); expect(pastKey(left, 844, 16, 256, 174, 230)).toBe(50); expect(pastKey(left, 844, 16, 256, 236, 290)).toBe(0); expect(pastKey(right, 844, 588, 828, 174, 230)).toBe(50); expect(pastKey(null, 844, 16, 256, 174, 230)).toBe(0);
  });
  it('Schlusstafel sagt, was geschehen ist und wohin es geht', () => { expect(finaleLines(true, false, 'Der Hohle Hirsch')).toEqual({ title: 'Geschafft!', text: 'Der Hohle Hirsch ist besiegt. Jetzt geht es nach Hause.' }); expect(finaleLines(true, true, 'Das Herz der Eclipse').title).toBe('Die Sonne ist frei!'); expect(finaleLines(false, false, '').text).toContain('Letzte Glut'); });
  it('Ein gewöhnlicher Auftrag endet nicht mit dem Sieg über den Boss, auch nicht in der Zitadelle', () => { const l = { title: 'Auftrag erfüllt!', text: 'Jetzt geht es nach Hause.' }; expect(finaleLines(true, false, '', false, true)).toEqual(l); expect(finaleLines(true, true, '', false, true)).toEqual(l); expect(finaleLines(true, true, '').title).toBe('Geschafft!'); });
});

describe('HUD: Platzordnung', () => {
  const space = () => { const s = new Space(); s.w = 852; s.h = 393; s.rects.push({ x0: 0, y0: 0, x1: 200, y1: 60 }); s.discs.push({ x: 760, y: 300, r: 90 }); return s; };
  it('Randpfeile sitzen am freien Rand und nie unter Tasten oder Leisten', () => {
    const s = space(), o = { x: 0, y: 0 };
    s.edge(o, 426, 196, -1, 0, 17); expect(o.x).toBeCloseTo(23); expect(o.y).toBeCloseTo(196);
    s.edge(o, 426, 196, 0, 0, 17); expect(Number.isFinite(o.x + o.y)).toBe(true);
    for (let a = 0; a < 6.28; a += 0.1) { s.edge(o, 426, 196, Math.cos(a), Math.sin(a), 17); expect(s.blocked(o.x, o.y + 17, 34, 34)).toBe(false); s.begin(); expect(o.x).toBeGreaterThan(20); expect(o.x).toBeLessThan(832); expect(o.y).toBeGreaterThan(20); expect(o.y).toBeLessThan(373); }
  });
  it('Pfeile weichen Meldungen aus, statt darunter zu verschwinden; ist sonst nichts frei, bleiben sie trotzdem', () => {
    const s = space(), o = { x: 0, y: 0 }, said = { x0: 260, y0: 10, x1: 590, y1: 100, text: true }; s.rects.push(said); s.begin(); s.edge(o, 426, 220, 0, -1, 17, 15); expect(s.cramped).toBe(false); expect(o.x + 17 <= said.x0 || o.x - 17 >= said.x1 || o.y - 17 >= said.y1).toBe(true);
    const t = space(); t.rects.push({ x0: 0, y0: 0, x1: 852, y1: 393, text: true }); t.begin(); t.edge(o, 426, 220, 0, -1, 17, 15); expect(t.cramped).toBe(false);
  });
  it('zwei Pfeile in dieselbe Richtung liegen nicht aufeinander', () => { const s = space(), a = { x: 0, y: 0 }, b = { x: 0, y: 0 }; s.begin(); s.edge(a, 426, 196, 0, -1, 17); s.edge(b, 426, 196, 0, -1, 17); expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(34); });
  it('Randpfeile gleiten neben einen Ruf und melden, wenn nirgends Platz ist', () => {
    const s = space(), o = { x: 0, y: 0 }; s.begin(); s.hold(300, 220, 200, 50); s.edge(o, 426, 196, -1, 0, 17, 15); expect(s.cramped).toBe(false); expect(o.x + 17 <= 200 || o.x - 17 >= 400 || o.y + 32 <= 170 || o.y - 17 >= 220).toBe(true);
    s.hold(200, 393, 400, 393); s.edge(o, 426, 196, -1, 0, 17, 15); expect(s.cramped).toBe(true);
  });
  it('Namen weichen ein kurzes Stück und treten sonst zurück', () => {
    const s = space(), near = { x: 190, y: 75 }, deep = { x: 760, y: 310 };
    expect(s.fit(near, 80, 20, 40)).toBe(true); expect(s.blocked(near.x, near.y, 80, 20)).toBe(false); expect(s.fit(deep, 80, 20, 40)).toBe(false);
    const free = { x: 426, y: 200 }; expect(s.fit(free, 80, 20, 0)).toBe(true); expect(free).toEqual({ x: 426, y: 200 });
  });
  it('Randpfeile halten Platz für Entfernung und Spitze; die Entfernung steht der Spitze gegenüber', () => {
    expect(labelAbove(0, 1)).toBe(true); expect(labelAbove(1, 1)).toBe(true); expect(labelAbove(1, 0)).toBe(false); expect(labelAbove(-1, -1)).toBe(false);
    const s = space(), o = { x: 0, y: 0 }; s.begin(); s.edge(o, 426, 196, 0, 1, 21, 15, 34); expect(o.y + 34).toBeLessThanOrEqual(393 - 6); s.begin(); s.edge(o, 426, 196, 0, -1, 21, 15, 34); expect(o.y - 34).toBeGreaterThanOrEqual(6);
    // Tafel am unteren Rand (Hinweis): weder Marke noch Zahl liegen darunter
    s.rects.push({ x0: 300, y0: 340, x1: 560, y1: 380 }); s.begin(); s.edge(o, 426, 196, 0.2, 1, 21, 15, 34); expect(o.y + 21).toBeLessThanOrEqual(340); s.begin(); s.edge(o, 426, 196, -1, 0.2, 21, 15, 34); expect(s.blocked(o.x, o.y + 36, 42, 57)).toBe(false);
  });
  it('fest belegte Stellen verdrängen auch Namen, vergebene nur Rufe und Zahlen', () => {
    const s = space(), n = { x: 426, y: 210 }; s.begin(); s.claim(426, 210, 50, 50); expect(s.fit(n, 80, 20, 60)).toBe(true); expect(n).toEqual({ x: 426, y: 210 });
    s.hold(426, 210, 50, 50); expect(s.fit(n, 80, 20, 60)).toBe(true); expect(n.y <= 160 || n.y - 20 >= 210 || Math.abs(n.x - 426) >= 65).toBe(true); s.begin(); const m = { x: 426, y: 210 }; s.fit(m, 80, 20, 0); expect(m.y).toBe(210);
  });
  it('Rufe stehen über dem Kopf, bei großen Bossen am oberen Rand daneben, und ohne Platz gar nicht', () => {
    const s = space(), o = { x: 0, y: 0 }, small = { x: 420, y: 240, w: 24, h: 40 }, giant = { x: 500, y: 155, w: 100, h: 110 };
    s.begin(); s.claim(small.x, small.y, small.w, small.h); expect(besideBody(s, o, small, 180, 40, -1)).toBe(0); expect(o).toEqual({ x: 420, y: 193 });
    s.rects.push({ x0: 280, y0: 0, x1: 620, y1: 50 }); s.begin(); s.claim(giant.x, giant.y, giant.w, giant.h); const side = besideBody(s, o, giant, 180, 45, -1); expect(side).toBeGreaterThan(0);
    const clear = o.x + 90 <= giant.x - 50 || o.x - 90 >= giant.x + 50 || o.y <= giant.y - 110 || o.y - 45 >= giant.y; expect(clear).toBe(true); expect(besideBody(s, { ...o }, giant, 180, 45, side)).toBe(side);
    s.rects.push({ x0: -10, y0: -10, x1: 900, y1: 400 }); expect(besideBody(s, o, small, 180, 40, -1)).toBe(-1);
  });
  describe('Sprechblase der Begleiter', () => {
    const phone = () => { const s = new Space(); s.w = 393; s.h = 760; s.rects.push({ x0: 0, y0: 0, x1: 210, y1: 44 }, { x0: 300, y0: 0, x1: 393, y1: 145 }, { x0: 120, y0: 148, x1: 393, y1: 178 }); s.discs.push({ x: 72, y: 670, r: 56 }, { x: 320, y: 665, r: 46 }, { x: 218, y: 680, r: 30 }, { x: 228, y: 620, r: 30 }, { x: 174, y: 585, r: 30 }); return s; };
    /** Läuft `sec` Sekunden und zählt Ortswechsel gegenüber der Figur und den größten Ruck je Bild */
    const walk = (fps: number, sec: number, path: (t: number) => { x: number; y: number }, s = phone()) => {
      const p = newPerch(), o = { x: 0, y: 0 }; let moves = 0, jerk = 0, tx = NaN, ty = NaN, ox = NaN, oy = NaN, bx = 0, by = 0, shown = 0, blinks = 0, was = 1;
      for (let i = 0; i < sec * fps; i++) {
        const q = path(i / fps), b = { x: q.x, y: q.y, w: 36, h: 58 }; s.begin(); s.claim(196, 420, 38, 62); s.claim(b.x, b.y, b.w, b.h); if (perch(s, o, p, b, 170, 44, 1 / fps, [])) shown++; if (i > fps && p.seen < 0.5 && was >= 0.5) blinks++; was = p.seen;
        if (i) { jerk = Math.max(jerk, Math.hypot(o.x - ox, o.y - oy) - Math.hypot(b.x - bx, b.y - by)); if (Math.hypot(p.tx - tx, p.ty - ty) > 6) moves++; } tx = p.tx; ty = p.ty; ox = o.x; oy = o.y; bx = b.x; by = b.y;
      }
      return { moves, jerk: jerk * fps, shown: shown / (sec * fps), blinks };
    };
    it('bleibt ruhig, wenn der Begleiter um den Helden läuft', () => {
      for (const fps of [30, 60, 120]) for (const speed of [1.5, 3, 5]) { const r = walk(fps, 6, (t) => ({ x: 196 + Math.sin(t * speed) * 85, y: 430 + Math.cos(t * speed) * 70 })); expect(r.moves, `${fps} Bilder, Tempo ${speed}`).toBeLessThanOrEqual(2); expect(r.jerk).toBeLessThan(1400); expect(r.shown).toBe(1); expect(r.blinks).toBe(0); }
    });
    it('wechselt auch quer unter den oberen Leisten nicht ständig die Seite', () => {
      const wide = () => { const s = new Space(); s.w = 852; s.h = 393; for (const [x0, y0, x1, y1] of [[7, 4, 176, 51], [763, 4, 847, 88], [559, 0, 763, 48], [248, 4, 512, 32]] as const) s.rects.push({ x0, y0, x1, y1 }); s.discs.push({ x: 92, y: 300, r: 58 }, { x: 760, y: 310, r: 48 }, { x: 670, y: 330, r: 30 }); return s; };
      for (const fps of [30, 120]) for (const speed of [1, 2, 4]) { const r = walk(fps, 6, (t) => ({ x: 426 + Math.sin(t * speed) * 110, y: 250 + Math.cos(t * speed) * 92 }), wide()); expect(r.moves, `${fps} Bilder, Tempo ${speed}`).toBeLessThanOrEqual(3); expect(r.shown).toBe(1); expect(r.blinks, `${fps} Bilder, Tempo ${speed}: Blinken`).toBeLessThanOrEqual(1); }
    });
    it('geht mit der Figur mit und zittert nicht bei kleinen Schritten', () => {
      const r = walk(60, 6, (t) => ({ x: 196 + Math.sin(t * 9) * 22, y: 360 + Math.cos(t * 7) * 16 })); expect(r.moves).toBe(0); expect(r.jerk).toBeLessThan(2);
    });
    it('gleitet weg, wenn sie dauerhaft Anzeigen verdeckt, und bleibt am Rand im Bild', () => {
      const s = phone(), p = newPerch(), o = { x: 0, y: 0 }, b = { x: 250, y: 330, w: 36, h: 58 }; for (let i = 0; i < 120; i++) { s.begin(); perch(s, o, p, b, 170, 44, 1 / 60, []); } expect(o).toEqual({ x: 250, y: 265 });
      b.y = 250; for (let i = 0; i < 20; i++) { s.begin(); perch(s, o, p, b, 170, 44, 1 / 60, []); } expect(o.x).toBe(250); expect(o.y).toBeGreaterThan(205); expect(o.y).toBeLessThan(226); /* rutscht unter die Zeile, nicht zur Seite */ for (let i = 0; i < 100; i++) { s.begin(); perch(s, o, p, b, 170, 44, 1 / 60, []); } expect(s.clash(o.x, o.y, 170, 44, [])).toBe(0);
      b.x = 900; for (let i = 0; i < 120; i++) { s.begin(); perch(s, o, p, b, 170, 44, 1 / 60, []); } expect(o.x + 85).toBeLessThanOrEqual(387); expect(s.clash(o.x, o.y, 170, 44, [])).toBe(0);
    });
    it('verdeckt Leisten nie länger als einen Augenblick und blinkt nicht, wenn sie nur kurz streift', () => {
      const s = phone(), p = newPerch(), o = { x: 0, y: 0 }, b = { x: 100, y: 330, w: 36, h: 58 }, step = (n: number) => { let over = 0, low = 1; for (let i = 0; i < n; i++) { s.begin(); perch(s, o, p, b, 170, 44, 1 / 60, []); if (p.seen > 0.05 && s.clash(o.x, o.y, 170, 44, []) === 2) over++; low = Math.min(low, p.seen); } return { over, low }; };
      step(60); expect(p.seen).toBe(1); b.y = 60; expect(step(120).over / 60).toBeLessThan(0.4); // der Begleiter läuft oben aus dem Bild
      b.y = 330; step(120); expect(p.seen).toBe(1); b.y = 60; const brief = step(6); b.y = 330; expect(Math.min(brief.low, step(30).low)).toBe(1);
    });
    it('scheint durch, solange der eigene Held dahinter steht, ohne dafür zu springen', () => {
      const s = phone(), p = newPerch(), o = { x: 0, y: 0 }, b = { x: 196, y: 400, w: 36, h: 58 }, hero = { x: 196, y: 330, w: 38, h: 62 }; let last = 1, jump = 0;
      const step = (n: number, near: boolean) => { for (let i = 0; i < n; i++) { s.begin(); s.own = near ? hero : null; if (near) s.claim(hero.x, hero.y, hero.w, hero.h); perch(s, o, p, b, 170, 44, 1 / 60, []); jump = Math.max(jump, Math.abs(p.thin - last)); last = p.thin; } };
      step(30, false); expect(p.thin).toBe(1); const at = { ...o }; step(20, true); expect(o).toEqual(at); expect(p.thin).toBeLessThan(0.35); expect(p.seen).toBe(1); expect(jump).toBeLessThan(0.15);
      step(120, true); expect(s.clash(o.x, o.y, 170, 44, [])).toBe(0); expect(p.thin).toBeGreaterThan(0.95); // ist am neuen Platz wieder voll lesbar
    });
    it('findet auch Platz, wenn der Begleiter dicht vor dem Helden steht', () => {
      for (const [w, h] of [[120, 30], [170, 44], [210, 62], [230, 62]] as const) for (const dx of [-40, 0, 40]) for (const dy of [-90, -50, -20, 30, 50, 60, 70, 80, 90, 110]) {
        const s = phone(), p = newPerch(), o = { x: 0, y: 0 }, b = { x: 196 + dx, y: 400 + dy, w: 45, h: 70 }; for (let i = 0; i < 90; i++) { s.begin(); s.claim(196, 400, 45, 70); s.claim(b.x, b.y, b.w, b.h); perch(s, o, p, b, w, h, 1 / 60, []); }
        const at = `${w}x${h} bei ${dx}, ${dy}`; expect(p.seen, at).toBe(1); expect(s.clash(o.x, o.y, w, h, []), at).toBe(0); expect(Math.hypot(o.x - b.x, o.y - (b.y - b.h)), at).toBeLessThan(230);
      }
    });
    it('gleitet an Lebensleiste, Karte und Tasten entlang, statt darüber zu laufen, wenn die Figur am Bildrand oder außerhalb geht', () => {
      const wide = () => { const s = new Space(); s.w = 852; s.h = 393; s.safe.l = s.safe.r = 59; for (const [x0, y0, x1, y1] of [[62, 4, 235, 51], [62, 54, 180, 76], [700, 4, 790, 92], [498, 4, 690, 48], [270, 4, 490, 32]] as const) s.rects.push({ x0, y0, x1, y1 }); s.discs.push({ x: 140, y: 300, r: 62 }, { x: 725, y: 310, r: 44 }, { x: 640, y: 340, r: 32 }, { x: 600, y: 285, r: 30 }, { x: 640, y: 230, r: 30 }, { x: 700, y: 215, r: 30 }, { x: 575, y: 215, r: 48 }); return s; };
      const paths: Record<string, (t: number) => [number, number]> = { oben: (t) => [t * 150 - 50, -60], 'oben hinaus': (t) => [150, 300 - t * 80], links: (t) => [-80, t * 70], rechts: (t) => [930, t * 70], unten: (t) => [t * 150 - 50, 470], 'am oberen Rand': (t) => [180 + Math.sin(t * 2) * 90, 60 + Math.sin(t * 3) * 50] };
      for (const fps of [30, 60]) for (const [name, at] of Object.entries(paths)) for (const [w, h] of [[170, 44], [224, 62]] as const) {
        const s = wide(), p = newPerch(), o = { x: 0, y: 0 }; let over = 0, dark = 0, jump = 0, ox = NaN, oy = NaN; const n = 6 * fps;
        for (let i = 0; i < n; i++) { const [x, y] = at(i / fps); s.begin(); perch(s, o, p, { x, y, w: 36, h: 58 }, w, h, 1 / fps, []); if (p.seen > 0.05 && s.clash(o.x, o.y, w, h, []) === 2) over++; if (i > fps / 4 && p.seen < 0.5) dark++; if (p.seen > 0.2 && !Number.isNaN(ox)) jump = Math.max(jump, Math.hypot(o.x - ox, o.y - oy) * fps); [ox, oy] = p.seen > 0.2 ? [o.x, o.y] : [NaN, NaN]; }
        const what = `${name}, ${w}x${h}, ${fps} Bilder`; expect(over, what).toBe(0); expect(dark / n, what).toBeLessThan(0.1); expect(jump, what).toBeLessThan(1000);
      }
    });
    it('verschwindet weich, wenn nirgends Platz ist, und liegt nie auf einer anderen Blase', () => {
      const s = phone(), p = newPerch(), o = { x: 0, y: 0 }, b = { x: 196, y: 360, w: 36, h: 58 }, other = { x0: 196, y0: 295, x1: 170, y1: 44 }; s.begin(); expect(perch(s, o, p, b, 170, 44, 1 / 60, [])).toBe(true); s.begin(); s.claim(other.x0, other.y0, other.x1, other.y1);
      for (let i = 0; i < 100; i++) perch(s, o, p, b, 170, 44, 1 / 60, [other]); expect(s.clash(o.x, o.y, 170, 44, [other])).toBe(0); s.rects.push({ x0: -10, y0: -10, x1: 403, y1: 770 }); for (let i = 0; i < 60; i++) perch(s, o, p, b, 170, 44, 1 / 60, []); expect(p.seen).toBe(0);
    });
  });
  it('Bossworte finden im Hochformat unter den Leisten Platz, wenn neben dem Boss keiner ist', () => {
    const s = new Space(), o = { x: 0, y: 0 }; s.w = 393; s.h = 660; s.rects.push({ x0: 0, y0: 0, x1: 393, y1: 172 }); s.discs.push({ x: 330, y: 400, r: 30 });
    expect(underBars(s, o, 340, 60, [])).toBe(true); expect(o.x).toBe(196.5); expect(o.y - 60).toBeGreaterThanOrEqual(172); expect(o.y).toBeLessThan(250);
    s.rects.push({ x0: 100, y0: 185, x1: 290, y1: 210, text: true }); expect(underBars(s, o, 340, 60, [{ x0: 190, y0: 260, x1: 200, y1: 45 }])).toBe(true); expect(o.y - 60).toBeGreaterThanOrEqual(260); // Titel und Rufe bleiben lesbar
    const wide = new Space(); wide.w = 852; wide.h = 393; wide.rects.push({ x0: 300, y0: 0, x1: 560, y1: 40 }); wide.begin(); wide.hold(426, 100, 44, 44); expect(underBars(wide, o, 200, 60, [])).toBe(true); expect(o.y - 60).toBeGreaterThanOrEqual(100); // auch Randpfeile bleiben frei
    s.rects.push({ x0: 0, y0: 0, x1: 393, y1: 660 }); expect(underBars(s, o, 340, 60, [])).toBe(false);
  });
  it('Titel rücken unter die Leiste und melden, wenn der Platz nicht reicht', () => {
    const s = space(), hero = { x0: 412, y0: 180, x1: 440, y1: 230 }, line = { x0: 300, y0: 70, x1: 560, y1: 100 }; expect(titleFits(s, [line], [hero], 40)).toBe(0);
    s.rects.push({ x0: 280, y0: 0, x1: 620, y1: 80 }); const dy = titleFits(s, [line], [hero], 40)!; expect(dy).toBeGreaterThanOrEqual(10); expect(line.y1 + dy).toBeLessThan(180); expect(titleFits(s, [{ ...line, y1: 170 }], [hero], 40)).toBe(null);
    expect(titleFits(s, [{ x0: 500, x1: 720, y0: 230, y1: 260 }], [], 20)).toBe(null); // unter den Tasten
  });
  it('rückt eine Zeile nur so weit zur Seite, bis sie auf keiner Taste liegt', () => {
    const s = space(); s.discs.push({ x: 90, y: 250, r: 52 }); expect(aside(s, 20, 150, 120, 180, 8)).toBe(0); const dx = aside(s, 20, 185, 120, 215, 8); expect(dx).toBeGreaterThan(0); expect(dx % 8).toBe(0); expect(s.onDisc(20 + dx, 215, 0)).toBe(false); expect(s.onDisc(90, 250, 1)).toBe(true); expect(aside(s, 700, 240, 800, 270, -8)).toBeLessThan(0);
  });
  it('Rufe überdecken einander nicht und bleiben im Bild', () => {
    const s = space(); s.begin(); const a = { x: 400, y: 200 }, b = { x: 410, y: 195 }, c = { x: 840, y: 20 }; s.fit(a, 160, 40, 1e4, true); s.claim(a.x, a.y, 160, 40); expect(s.fit(b, 160, 40, 1e4, true)).toBe(true); expect(Math.abs(a.y - b.y)).toBeGreaterThanOrEqual(40);
    s.fit(c, 160, 40, 1e4, true); expect(c.x + 80).toBeLessThanOrEqual(846); expect(c.y - 40).toBeGreaterThanOrEqual(6); s.begin(); const d = { x: 400, y: 200 }; expect(s.fit(d, 160, 40, 0, true)).toBe(true);
  });
});

describe('HUD: Kamera', () => {
  it('sechs Stichproben genügen für jeden Punkt der Welt, auch weit weg und hinter der Kamera', () => {
    const cam = new PerspectiveCamera(35, 852 / 393, 1, 160), v = new Vector3(), w = 852, h = 393; cam.position.set(48, 17.2, 71); cam.lookAt(39.4, 0.7, 62.1); cam.rotateZ(0.011); cam.updateMatrixWorld();
    const real = (x: number, y: number, z: number) => { v.set(x, y, z).project(cam); return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, visible: v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 }; };
    let calls = 0; const p = new Projector(); p.read((x, y, z) => { calls++; return real(x, y, z); }, 40, 63, w, h); expect(calls).toBe(6);
    for (const [x, y, z] of [[40, 0, 63], [36, 4.7, 58], [44, 1, 66], [10, 0.5, 20], [52, 0, 40], [60, 0, 90]] as const) { const a = p.at(x, y, z), b = real(x, y, z); expect(a.x).toBeCloseTo(b.x, 3); expect(a.y).toBeCloseTo(b.y, 3); expect(a.visible).toBe(b.visible); }
  });
});

describe('HUD: Verbindung', () => {
  const OWN = 'Das Spiel verbindet dich von selbst wieder. Dein Platz bleibt frei.';
  it('schweigt allein und bei stehender Verbindung', () => { for (const s of ['offline', 'connecting', 'online', 'guest'] as const) expect(linkNote('solo', s, ['Nyx'])).toBe(null); expect(linkNote('client', 'online')).toBe(null); });
  it('spricht zuerst von der eigenen Verbindung, auch wenn andere fehlen', () => { expect(linkNote('client', 'offline', ['Nyx'])).toBe(OWN); expect(linkNote('client', 'connecting')).toBe(OWN); expect(linkNote('client', 'guest')).toBe('Die Verbindung ist abgebrochen'); });
  it('nennt zu mehreren genau die Fehlenden, mit Restzeit nur, wenn sie bekannt ist', () => { expect(linkNote('client', 'online', ['Elowen'])).toBe('Warte auf Elowen\u00a0…'); expect(linkNote('client', 'online', ['Elowen', 'Morwen'], 130)).toBe('Warte auf Elowen und Morwen, noch etwa 2\u00a0min'); });
});

describe('HUD: Ring eines Gefallenen', () => {
  const field = () => { const s = new Space(); s.w = 667; s.h = 375; s.discs.push({ x: 480, y: 200, r: 40 }, { x: 560, y: 200, r: 30 }); s.rects.push({ x0: 0, y0: 0, x1: 180, y1: 150 }); s.begin(); return s; };
  it('gilt unter Tasten, unter Tafeln und halb außerhalb als verdeckt', () => { const s = field(); expect(s.buried(480, 200, 16)).toBe(true); expect(s.buried(170, 140, 16)).toBe(true); expect(s.buried(660, 300, 16)).toBe(true); expect(s.buried(300, 300, 16)).toBe(false); });
  it('rückt an den nächsten Ort, an dem er samt Held und anderen Ringen Platz hat', () => {
    const s = field(), o = { x: 470, y: 205 }; s.claim(333, 230, 60, 90); expect(s.nearest(o, 30, Math.PI)).toBe(true); expect(s.onDisc(o.x, o.y, 30)).toBe(false); expect(Math.hypot(o.x - 470, o.y - 205)).toBeLessThan(76);
    s.hold(o.x, o.y + 25, 50, 50); const b = { x: 470, y: 205 }; expect(s.nearest(b, 30, Math.PI)).toBe(true); expect(Math.max(Math.abs(b.x - o.x), Math.abs(b.y - o.y))).toBeGreaterThanOrEqual(54);
  });
  it('findet auch ohne freien Ort ein Ende', () => { const s = field(), o = { x: 300, y: 200 }; s.rects.push({ x0: 0, y0: 0, x1: 667, y1: 375 }); expect(s.nearest(o, 30, 0)).toBe(false); expect(o).toEqual({ x: 300, y: 200 }); });
});
describe('HUD: Randpfeil', () => {
  it('hält auch die Spitze von Tafeln fern', () => {
    const make = (y0: number) => { const s = new Space(); s.w = 667; s.h = 375; s.rects.push({ x0: 300, y0, x1: 367, y1: y0 + 12 }); s.begin(); return s.edge({ x: 0, y: 0 }, 333, 190, 0, -1, 21, 15, 32); };
    const o = make(10); expect(o.x > 367 || o.x < 300 || o.y - 32 >= 21.9).toBe(true);
  });
  it('gibt für einen Gefallenen nicht auf, wenn in seiner Richtung alles belegt ist', () => {
    const s = new Space(); s.w = 667; s.h = 375; s.rects.push({ x0: 340, y0: 0, x1: 667, y1: 375 }, { x0: 250, y0: 40, x1: 340, y1: 340 }); s.begin();
    s.edge({ x: 0, y: 0 }, 333, 190, 1, 0, 21, 15, 32); expect(s.cramped).toBe(true); const o = s.edge({ x: 0, y: 0 }, 333, 190, 1, 0, 21, 15, 32, true); expect(s.cramped).toBe(false); expect(s.blocked(o.x, o.y + 32, 64, 64)).toBe(false);
  });
});

describe('HUD: Gruppe', () => {
  const m = (name: string, o: Partial<Actor> = {}, x: Partial<Member> = {}): Member => ({ name, actor: { name, x: 0, z: 0, downed: false, dead: false, revive: 0, bleedout: 45, action: null, ...o } as Actor, glyph: 'shade', color: '#fff', human: true, connected: true, ...x });
  const me = { x: 0, z: 0 }, asks = (l: Member[]) => helpLine(l, me, false), helped = (l: Member[]) => helpLine(l, me, true);
  it('sagt am Boden, wer helfen könnte', () => {
    expect(asks([m('Aldric', {}, { human: false })])).toBe('Aldric kämpft sich zu dir durch'); expect(asks([m('Nyx')])).toBe('Nyx kann dich aufrichten');
    expect(asks([m('Nyx'), m('Elowen', { downed: true }), m('Morwen')])).toBe('Nyx und Morwen können dich aufrichten'); expect(asks([m('Nyx', {}, { connected: false }), m('Elowen', { dead: true })])).toBe('Niemand kann dich mehr aufrichten');
    expect(asks([m('Schattenwanderer'), m('Morgendämmerung'), m('Kerzenflüsterin')])).toBe('Drei Gefährten können dich aufrichten');
  });
  it('nennt den Helfer nur, wenn kein anderer es sein kann', () => {
    expect(helped([m('Nyx', { x: 9 }), m('Morwen', { x: 1.5 })])).toBe('Morwen richtet dich auf'); expect(helped([m('Nyx', { x: 1 }), m('Morwen', { x: 1.5 })])).toBe('Du wirst aufgerichtet'); expect(helped([m('Nyx', { x: 9 })])).toBe('Du wirst aufgerichtet');
    expect(helped([m('Nyx', { x: 1 }), m('Elowen', { x: 1, action: { id: 'x' } as never }), m('Morwen', { x: 1 }, { connected: false }), m('Astra', { x: 1, downed: true })])).toBe('Nyx richtet dich auf');
  });
  it('erkennt am steigenden Fortschritt, ob jemand hilft, und am sinkenden, dass er losließ', () => {
    const t = new ReviveTrack(), a = { id: 1, downed: true, dead: false, revive: 0 }, at = (v: number) => { a.revive = v; t.see(a); return t.helped(a); };
    expect(at(0)).toBe(false); expect(at(0.1)).toBe(true); expect(at(0.1)).toBe(true); expect(at(0.2)).toBe(true); expect(at(0.19)).toBe(false); expect(at(0.19)).toBe(false); expect(at(0.21)).toBe(true); expect(at(0)).toBe(false);
    at(0.6); a.downed = false; t.see(a); a.downed = true; expect(at(0)).toBe(false); expect(new ReviveTrack().helped({ id: 9, revive: 0.5 })).toBe(false);
  });
  it('sagt dem Gefallenen, wer noch kämpft', () => {
    expect(fightLine([m('Nyx', { id: 2 }), m('Elowen', { id: 3 })], 2)).toBe('Nyx und Elowen kämpfen weiter'); expect(fightLine([m('Nyx', { id: 2 }), m('Elowen', { id: 3, downed: true })], 2)).toBe('Nyx kämpft weiter, Elowen liegt am Boden');
    expect(fightLine([m('Nyx', { id: 2 }), m('Elowen', { id: 3, downed: true, dead: true })], 2)).toBe('Sonst steht keiner mehr'); expect(fightLine([m('Nyx', { id: 2 }, { connected: false }), m('Elowen', { id: 3 })], 2)).toBe('Elowen kämpft weiter'); expect(fightLine([m('Nyx', { downed: true })], 0)).toBe('');
    const off = { connected: false }; expect(fightLine([m('Nyx', { id: 2 }, off), m('Elowen', { id: 3, dead: true })], 2)).toBe('Nyx ist getrennt. Kehrt Nyx nicht gleich zurück, endet die Expedition.'); expect(fightLine([m('Nyx', { id: 2 }, off), m('Elowen', { id: 3 }, off)], 2)).toBe('Nyx und Elowen sind getrennt. Kehrt niemand gleich zurück, endet die Expedition.'); expect(fightLine([m('Nyx', { id: 2 }, off), m('Elowen', { id: 3, downed: true })], 2)).toBe('');
  });
  it('reiht beim Zuschauen um und bietet allein keinen Wechsel', () => {
    const l = [m('Nyx', { id: 2 }), m('Elowen', { id: 3, dead: true }), m('Morwen', { id: 4, downed: true })]; expect(nextWatched(l, 2)?.actor.id).toBe(4); expect(nextWatched(l, 4)?.actor.id).toBe(2); expect(nextWatched(l, 2, -1)?.actor.id).toBe(4); expect(nextWatched(l.slice(0, 2), 2)).toBeNull();
  });
  it('kürzt lange Aufzählungen zur Zahl', () => { expect(shortNames(['Nyx', 'Elowen', 'Morwen'])).toBe('Nyx, Elowen und Morwen'); expect(shortNames(['Schattenwanderer', 'Morgendämmerung'])).toBe('Zwei Gefährten'); expect(shortNames(['Schattenwanderer von weit her'])).toBe('Schattenwanderer von weit her'); });
  it('Gruppenzeile meldet nur, was abweicht', () => {
    const note = (x: Member, left = 0, helped = false) => stateNote(memberState(x, helped), x.actor, left); expect(note(m('Nyx'))).toBe(''); expect(note(m('Nyx', { downed: true, bleedout: 18.2 }))).toBe('Am Boden, noch 19\u00a0s'); expect(note(m('Nyx', { downed: true, revive: 0.45 }), 0, true)).toBe('Wird aufgerichtet, 45\u00a0%'); expect(note(m('Nyx', { downed: true, revive: 0.45, bleedout: 12 }))).toBe('Am Boden, noch 12\u00a0s'); expect(note(m('Nyx', { downed: true, dead: true }))).toBe('Gefallen');
    expect(note(m('Nyx', {}, { connected: false }))).toBe('Getrennt'); expect(note(m('Nyx', {}, { connected: false }), 171)).toBe('Getrennt, noch etwa 3\u00a0min'); expect(note(m('Nyx', {}, { connected: false }), 34)).toBe('Getrennt, noch etwa 40\u00a0s'); expect(stateNote('away', null, 0, 'In der Zuflucht')).toBe('In der Zuflucht'); expect(stateNote('away', null)).toBe('Nicht hier'); expect(stateNote('down', { revive: 0, bleedout: 45 }, 0, undefined, false)).toBe('Am Boden'); // erste Mission: ohne Frist
  });
});

describe('HUD: Siegel und Licht', () => {
  const z = (look: string, tags: string[], o: Partial<Zone> = {}) => ({ look, tags, team: 'heroes', progress: 0.5, ...o }) as Zone;
  it('Lichtkreise der Finsternis sind keine Siegel und bekommen eine eigene Zeile', () => {
    expect(isSeal(z('oath', ['seal']))).toBe(true); expect(isSeal(z('lone_light', ['light']))).toBe(false); expect(isSeal(z('oath', ['seal'], { team: 'foes' }))).toBe(false);
    expect(lightLine([z('oath', ['seal'])])).toBe(''); /* Wüste: Lichtbahnen und Spiegel sind weder Zuflucht noch Siegel */ expect(lightLine([z('jar_beam', ['light']), z('open_lens', ['light'])])).toBe(''); expect(isSeal(z('mirror_ray', ['mark']))).toBe(false); expect(lightLine([z('fallen_light', ['light']), z('lone_light', ['light'])])).toBe('Bleibt im Licht'); expect(lightLine([z('shared_light', ['light'])])).toBe('Bleibt zusammen im Licht');
  });
});

describe('HUD: Werte', () => {
  it('letzter Strahl erst bei voller Ladung', () => { expect(litRays(0, 40)).toBe(0); expect(litRays(99.9, 40)).toBe(39); expect(litRays(100, 40)).toBe(40); });
  it('Abklingzeit: Anteil bezieht sich auf die gemessene Dauer', () => {
    const c = new CooldownTrack(); expect(c.step(8)).toBe(1); expect(c.step(4)).toBeCloseTo(0.5); expect(c.step(0)).toBe(0); expect(c.step(3)).toBe(1);
    expect(cooldownText(3.2)).toBe('4'); expect(cooldownText(0.43)).toBe('0,4'); expect(cooldownText(0.02), 'noch nicht bereit').toBe('0,1'); expect(cooldownText(0)).toBe('');
  });
  it('Schadensspur hält kurz und schließt dann auf', () => {
    const t = new DamageTrail(); t.step(1, 0.1); expect(t.step(0.5, 0.1)).toBe(1); for (let i = 0; i < 60; i++) t.step(0.5, 0.05); expect(t.value).toBeCloseTo(0.5); expect(t.step(0.9, 0.1)).toBe(0.9);
  });
  it('Erfahrung läuft über mehrere Stufen und endet am Höchstlevel', () => {
    const need = (l: number) => l * 100; expect(projectXp({ level: 1, xp: 50 }, 300, need, 30)).toMatchObject({ level: 3, xp: 50, frac: 50 / 300 });
    expect(projectXp({ level: 2, xp: 0 }, 9999, need, 2).level).toBe(2);
  });
  it('Phasenmarken absteigend, ohne Ränder', () => { expect(phaseNotches([0.3, 0.7, 0, 1])).toEqual([0.7, 0.3]); expect(phaseNotches(undefined)).toEqual([]); });
  it('Schadenszahlen: Wörter, Vorzeichen, Zusammenfassung', () => {
    const e = { amount: 42, crit: true, blocked: false, shielded: false, heavy: false, dot: false }, f = String;
    expect(hitLabel(e, false, f)).toMatchObject({ text: '42', cls: 'crit' }); expect(hitLabel(e, true, f).text).toBe('−42');
    expect(hitLabel({ ...e, amount: 0, blocked: true }, false, f).text).toBe('Geblockt'); expect(hitLabel({ ...e, amount: 0 }, false, f).text).toBe('Immun');
    expect(mergeable({ key: 'a', age: 0.5, dot: true }, 'a', true)).toBe(true); expect(mergeable({ key: 'a', age: 0.5, dot: false }, 'a', false)).toBe(false);
  });
  it('Funde sammeln sich nur gleichartig und zeitnah', () => {
    expect(feedMerges({ key: 'gold', amount: 1, t: 1 }, 'gold', 2)).toBe(true); expect(feedMerges({ key: 'gold', amount: 1, t: 1 }, 'gold', 9)).toBe(false); expect(feedMerges(undefined, 'gold', 1)).toBe(false); expect(feedMerges({ key: '', amount: 1, t: 1 }, '', 1)).toBe(false);
  });
});

describe('HUD: Schadenszahlen', () => {
  it('Reesas Licht zeigt keine Millionen, ein Volltreffer und Brand ohne Angreifer dagegen schon', () => {
    expect(scripted({ srcId: 0, amount: 1.2e6 }, 90)).toBe(true); expect(scripted({ srcId: 7, amount: 1.2e6 }, 90)).toBe(false); expect(scripted({ srcId: 0, amount: 300 }, 90)).toBe(false);
  });
});
describe('HUD: Zielanzeige', () => {
  it('Kegel, Rechteck, Kreis und Ring liegen in Blickrichtung', () => {
    const cone = shapeOutline({ k: 'cone', r: 4, arc: 1 }, 1, 2, 0).outer; expect(cone.slice(0, 2)).toEqual([1, 2]);
    for (let i = 2; i < cone.length; i += 2) { expect(Math.hypot(cone[i]! - 1, cone[i + 1]! - 2)).toBeCloseTo(4); expect(cone[i + 1]!).toBeGreaterThan(5); }
    const rect = shapeOutline({ k: 'rect', l: 6, w: 2 }, 0, 0, Math.PI / 2).outer; expect(Math.max(...rect.filter((_, i) => i % 2 === 0))).toBeCloseTo(6); expect(Math.max(...rect.filter((_, i) => i % 2))).toBeCloseTo(1);
    const c = shapeOutline({ k: 'circle', r: 2, offset: 3 }, 0, 0, 0).outer; expect(Math.max(...c.filter((_, i) => i % 2))).toBeCloseTo(5);
    expect(shapeOutline({ k: 'ring', r: 5, inner: 3 }, 0, 0, 0).inner).toBeTruthy();
  });
});

describe('Karte', () => {
  it('nennt unentdeckte Nachbarn, aber keine Geheimräume', () => {
    const m = { rooms: [room(0, 0, 0, [1, 2]), room(1, 9, 0, [0, 3]), room(2, 0, 9, [0], 'secret'), room(3, 18, 0, [1])] };
    expect(rumoured(m, [0]).map((r) => r.id)).toEqual([1]); expect(rumoured(m, [0, 1]).map((r) => r.id)).toEqual([3]);
  });
  it('Ausschnitt zeigt auch die Beschriftungen am oberen und unteren Rand', () => {
    const b = { u0: 0, v0: 0, u1: 100, v1: 60 }, f = mapFit(b, [{ u: 50, v: 1, w: 30, h: 32 }, { u: 40, v: 59, w: 30, h: 32 }], 560, 300, 7, 1, 7), y = (v: number) => 150 + (v - f.v) * f.k;
    expect(y(1) - 32).toBeGreaterThanOrEqual(0); expect(y(59) + 32).toBeLessThanOrEqual(300); expect(f.k).toBeGreaterThan(3); expect(mapFit(b, [], 560, 300, 7, 1, 7).k).toBeGreaterThan(f.k); expect(mapFit(b, [], 50, 30, 7, 2, 7).k).toBe(2);
  });
  it('Küstenlinien sind geschlossen und umschließen die begehbare Fläche', () => {
    const m = map(20, 20, (x, z) => Math.hypot(x + 0.5 - 10, z + 0.5 - 10) < 6 && Math.hypot(x + 0.5 - 10, z + 0.5 - 10) > 2), lines = traceContours(walkField(m), m.w, m.h);
    expect(lines.length).toBe(2);
    const area = (l: Float32Array) => { let a = 0; for (let i = 0; i < l.length; i += 2) { const j = (i + 2) % l.length; a += l[i]! * l[j + 1]! - l[j]! * l[i + 1]!; } return Math.abs(a / 2); };
    const [big, small] = lines.map(area).sort((a, b) => b - a); expect(big).toBeGreaterThan(90); expect(big).toBeLessThan(125); expect(small).toBeGreaterThan(4); expect(small).toBeLessThan(18);
  });
  it('Nebel weicht mit entdeckten Räumen und begangenen Wegen', () => {
    const m = map(60, 20, () => true, [room(0, 10, 10, [1]), room(1, 50, 10, [0])]), f = new Fog(m), v0 = f.version;
    expect(f.seen(10, 10)).toBe(false); f.sync([0]); expect(f.version).toBeGreaterThan(v0); expect(f.seen(10, 10)).toBe(true); expect(f.seen(50, 10)).toBe(false);
    const v1 = f.version; f.sync([0]); expect(f.version).toBe(v1); f.walk(30, 10); expect(f.seen(30, 10)).toBe(true); expect(f.version).toBeGreaterThan(v1);
  });
});

describe('Kartennebel', () => {
  it('verrät Geheimräume nicht im Vorbeigehen', () => {
    const m = map(60, 30, () => true, [room(0, 10, 10, []), room(1, 30, 22, [], 'secret')]), f = new Fog(m); f.sync([0]); f.walk(30, 12);
    expect(f.seen(30, 12)).toBe(true); expect(f.seen(30, 22)).toBe(false); f.sync([0, 1]); expect(f.seen(30, 22)).toBe(true);
  });
});

describe('Hinweise', () => {
  const base: HintSense = { foeNear: false, foeAttacking: false, abilityReady: false, lowLife: false, potions: 3, interact: false, hurt: 0, partnerDown: false, ult: false, items: 0, rooms: 1, kills: 0 };
  it('zeigt nie zwei zugleich, verschwindet bei Ausführung und bleibt dann aus', () => {
    const g = new HintGuide([]); let id = null as string | null; for (let i = 0; i < 40 && !id; i++) id = g.step(0.1, base); expect(id).toBe('move');
    g.done('move'); expect(g.step(0.1, base)).toBe(null); for (let i = 0; i < 100; i++) id = g.step(0.1, base); expect(id).toBe(null); expect(g.takeSeen()).toEqual(['move']); expect(g.takeSeen()).toEqual([]);
  });
  it('wählt das Dringendste, überspringt Gesehenes und läuft nach einigen Sekunden ab', () => {
    const g = new HintGuide(['move', 'attack']); let id = null as string | null; const s = { ...base, foeNear: true, lowLife: true };
    for (let i = 0; i < 40 && !id; i++) id = g.step(0.1, s); expect(id).toBe('potion'); for (let i = 0; i < 120; i++) id = g.step(0.1, base); expect(id).toBe(null); expect(g.takeSeen()).toEqual(['potion']);
  });
  it('neben dem Aktionsschild wartet Unwichtiges, ohne als gesehen zu gelten', () => {
    const g = new HintGuide(['move']), run = (n: number, s: HintSense) => { let id: string | null = null; for (let i = 0; i < n; i++) id = g.step(0.1, s); return id; }, fight = { ...base, foeNear: true };
    expect(run(20, fight)).toBe('attack'); expect(run(1, { ...fight, pill: true })).toBe(null); expect(run(20, { ...fight, pill: true })).toBe(null); expect(g.takeSeen()).toEqual([]); expect(run(20, { ...fight, pill: true, foeAttacking: true })).toBe('dodge'); g.done('dodge'); for (let i = 0; i < 40; i++) g.step(0.1, base); expect(run(30, fight)).toBe('attack');
  });
  it('der Hinweis zum Aufrichten gilt erst als gelernt, wenn man selbst geholfen hat', () => {
    const down = { ...base, partnerDown: true, pill: true }, run = (g: HintGuide, n: number, s: HintSense) => { let id: string | null = null; for (let i = 0; i < n; i++) id = g.step(0.1, s); return id; }, make = () => { const g = new HintGuide(['move']); expect(run(g, 21, down)).toBe('revive'); return g; };
    const other = make(); expect(run(other, 1, base)).toBe(null); expect(other.takeSeen()).toEqual([]); expect(run(other, 30, down)).toBe('revive'); // ein anderer half, beim nächsten Sturz kommt er wieder
    const idle = make(); expect(run(idle, 200, down)).toBe(null); expect(idle.takeSeen()).toEqual([]); run(idle, 1, base); expect(run(idle, 30, down)).toBe('revive');
    const self = make(); self.done('revive'); run(self, 20, down); expect(self.takeSeen()).toEqual(['revive']); expect(run(self, 60, down)).toBe(null);
  });
  it('Fingergesten kommen spät und nur am Touchgerät', () => {
    const run = (s: HintSense, seen: string[]) => { const g = new HintGuide(seen); let id: string | null = null; for (let i = 0; i < 30 && !id; i++) id = g.step(0.1, s); return id; }, basics = ['move', 'attack', 'heavy', 'abilities', 'map'], fight = { ...base, foeNear: true, foes: 3, kills: 9 }, rest = { ...base, rooms: 4, mates: 2 };
    expect(run({ ...fight, touch: true }, basics)).toBe('target'); expect(run(fight, basics)).toBe(null); expect(run({ ...fight, touch: true, foes: 1 }, basics)).toBe(null); expect(run({ ...fight, touch: true }, ['move', 'attack', 'heavy'])).toBe(null);
    expect(run({ ...rest, touch: true }, basics)).toBe('mark'); expect(run({ ...rest, touch: true, mates: 0 }, basics)).toBe(null);
  });
  it('was der Spieler schon kann, wird nicht mehr erklärt', () => { const g = new HintGuide([]); g.done('move'); g.done('attack'); let id = null as string | null; for (let i = 0; i < 100; i++) id = g.step(0.1, { ...base, foeNear: true }) ?? id; expect(id).toBe(null); });
});

describe('Lebensanzeige', () => {
  it('steht nie über dem Höchstwert und nie auf 0, solange der Held lebt', () => { expect(shownLife(194.4, 194.4)).toBe(194); expect(shownLife(0.2, 194.4)).toBe(1); expect(shownLife(100.1, 194.6)).toBe(101); expect(shownLife(194.6, 194.6)).toBe(195); });
});

describe('Vorzeichnen hinter dem Ladebild', () => {
  it('liefert in Häppchen dieselben Küstenlinien und rechnet sie je Karte einmal', async () => {
    const { coastOf, coastSteps, traceContours, walkField } = await import('../src/ui/hud/contour'), w = 60, h = 50, solid = new Uint8Array(w * h).fill(1); for (let z = 8; z < 40; z++) for (let x = 6; x < 50; x++) if (Math.hypot(x - 28, z - 24) < 15 || (z > 20 && z < 26)) solid[z * w + x] = 0;
    const map = { w, h, solid } as unknown as Parameters<typeof coastOf>[0], work = coastSteps(map); let steps = 0, r = work.next(); while (!r.done) { steps++; r = work.next(); }
    expect(steps).toBeGreaterThan(1); expect(r.value).toEqual(traceContours(walkField(map), w, h)); expect(coastOf(map)).toBe(r.value); expect(coastSteps(map).next()).toEqual({ done: true, value: r.value });
  });
});

describe('HUD: Hinweise in Worten', () => {
  it('kein Satz bricht nach „halte“ ab: Die Taste wird gedrückt gehalten', () => {
    const now = { side: 'links', thing: 'Hebel', hold: true, near: false, who: '', shield: false };
    for (const [id, [say]] of Object.entries(HINT_TEXT)) for (const who of ['', 'Nyx']) { const line = say((a) => `[${a}]`, '[WASD]', { ...now, who }).join(''); expect(line, id).not.toMatch(/halte \[\w+\]$/i); }
    expect(HINT_TEXT.revive[0]((a) => `[${a}]`, '', now).join('')).toBe('Dein Gefährte liegt am Boden. Geh hin und halte [interact] gedrückt');
  });
});

describe('Beschriftung an einer Figur', () => {
  it('macht jede Bewegung sofort mit, nur das Ausweichen gleitet', () => {
    const c = { x: NaN, y: NaN }; let ax = 100, ay = 200; cling(c, { x: ax, y: ay }, ax, ay, 1);
    for (let i = 0; i < 30; i++) { ax += 9; ay -= 4; cling(c, { x: ax, y: ay }, ax, ay, 0.2); expect(ax + c.x).toBeCloseTo(ax, 6); expect(ay + c.y).toBeCloseTo(ay, 6); }
    cling(c, { x: ax + 40, y: ay }, ax, ay, 0.2); expect(c.x).toBeCloseTo(8, 6); for (let i = 0; i < 60; i++) cling(c, { x: ax + 40, y: ay }, ax, ay, 0.2); expect(c.x).toBeCloseTo(40, 2);
  });
});

describe('Phasenwechsel', () => {
  it('nennt den Kampf nicht härter, wenn ein Hauptmann im Lager gerade flieht; Gebietsbosse und das Versteck bleiben, wie sie sind', () => {
    const hunt = (step: 'camp' | 'chase') => ({ hunt: { id: 'cap_shield' as const, step, read: 2, goal: null } }); expect(phaseLine(2, hunt('camp'), 'cap_shield')).toBeNull(); expect(phaseLine(2, hunt('camp'), 'fallen_guardian')).toBe('Der Kampf wird härter'); expect(phaseLine(3, hunt('chase'), 'cap_shield')).toBe('Jetzt gibt es kein Halten mehr'); expect(phaseLine(2, {})).toBe('Der Kampf wird härter');
  });
});
