// Spielt mit echten Tasten und echter Maus, auch im fertigen Bau: liest nur, wo die Figur steht, und drückt dann, was ein Mensch drückte. Für das Spiel (`?debug`) und für das Spielbild im Editor.
import { makePaths } from './solo/path.mjs';
/** Die Kamera des Spiels dreht sich nie (`src/render/camera.ts`): Dorthin führt „W“, „D“ steht rechts davon. */ const AHEAD = [-Math.SQRT1_2, -Math.SQRT1_2];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** `page` bekommt Tasten und Maus; `frame` ist die Seite mit dem Spiel (im Editor ihr Rahmen). */
export async function spieler(page, frame = page) {
  const editor = frame !== page, state = { down: new Set(), paths: null, sig: '', shut: new Set() };
  /** Blick auf die Welt: `w` der Zustand, `m` die Karte, `me` die eigene Figur */
  const look = (fn, arg) => frame.evaluate(async ([code, ed, a]) => { const k = ed ? await window.eclipseKit : null, s = ed ? k.session : window.__app.session; if (!s) return null; const w = s.state, me = w.actors.find((x) => x.id === s.localId); return (0, eval)(`(${code})`)({ w, m: s.map ?? s.world?.map, me, s, app: ed ? k.app : window.__app, a }); }, [String(fn), editor, arg]);
  const me = () => look(({ w, me: a, app }) => a && { film: !!app.prolog?.film?.playing, x: a.x, z: a.z, hp: a.hp, max: a.stats.maxHp, down: !!(a.dead || a.downed), tick: w.tick, phase: w.run.phase });
  const keys = async (l) => { for (const k of ['w', 'a', 's', 'd']) if (l.includes(k) !== state.down.has(k)) { if (l.includes(k)) { await page.keyboard.down(k); state.down.add(k); } else { await page.keyboard.up(k); state.down.delete(k); } } };
  const paths = async () => {
    const sig = await look(({ w, m }) => `${m.w}x${m.h}/${m.props.length}/${w.gates.map((g) => +g.closed).join('')}`); if (state.paths && state.sig === sig) return state.paths; state.sig = sig;
    const d = await look(({ w, m }) => ({ w: m.w, h: m.h, solid: [...m.solid], props: m.props.filter((p) => p.collide && !p.hidden).map((p) => [p.x, p.z, p.collide]), gates: w.gates.filter((g) => g.closed).map((g) => [g.x, g.z, g.rot, g.len]) }));
    const near = new Map(); for (const p of d.props) for (let x = Math.floor(p[0] - 3); x <= p[0] + 3; x++) for (let z = Math.floor(p[1] - 3); z <= p[1] + 3; z++) { const k = z * d.w + x; (near.get(k) ?? near.set(k, []).get(k)).push(p); }
    const free = (x, z) => { const cx = Math.floor(x), cz = Math.floor(z); if (state.shut.has(`${Math.round(x * 2)},${Math.round(z * 2)}`)) return false; if (cx < 1 || cz < 1 || cx >= d.w - 1 || cz >= d.h - 1) return false; for (const [dx, dz] of [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]]) if (d.solid[Math.floor(z + dz) * d.w + Math.floor(x + dx)]) return false; for (const p of near.get(cz * d.w + cx) ?? []) if (Math.hypot(p[0] - x, p[1] - z) < p[2] + 0.5) return false; for (const [gx, gz, r, len] of d.gates) { const dx = x - gx, dz = z - gz, u = dx * Math.cos(r) - dz * Math.sin(r), v = dx * Math.sin(r) + dz * Math.cos(r); if (Math.abs(u) < len / 2 + 0.5 && Math.abs(v) < 0.9) return false; } return true; };
    return (state.paths = makePaths(d.w, d.h, free));
  };
  /** Läuft zu einem Ort; `until` bricht vorher ab */
  const go = async (x, z, { near = 1.2, ms = 40_000, until = null } = {}) => {
    const end = Date.now() + ms; let q, last = null, stuck = 0;
    while (Date.now() < end) {
      q = await me(); if (q?.film) { /* Tasten halten hieße überspringen */ await keys([]); await wait(400); continue; } if (!q || q.down || Math.hypot(x - q.x, z - q.z) < near || (until && (await until()))) break; const p = (await paths()).next(q, { x, z }) ?? { x, z }, dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz) || 1, f = AHEAD, ahead = (dx * f[0] + dz * f[1]) / d, right = (-dx * f[1] + dz * f[0]) / d, l = [];
      if (ahead > 0.38) l.push('w'); if (ahead < -0.38) l.push('s'); if (right > 0.38) l.push('d'); if (right < -0.38) l.push('a');
      stuck = last && Math.hypot(last.x - q.x, last.z - q.z) < 0.05 ? stuck + 1 : 0; last = q; if (stuck > 12) { /* Hier steht etwas, das die Karte nicht verrät (ein Baumstamm): merken und außen herum */ for (const k of [0.5, 1]) state.shut.add(`${Math.round((q.x + (dx / d) * k) * 2)},${Math.round((q.z + (dz / d) * k) * 2)}`); state.paths = null; await keys([['w', 'd'], ['a'], ['s'], ['d']][(stuck >> 2) % 4]); await wait(250); stuck = 1; } else await keys(l); await wait(60);
    }
    await keys([]); q = await me(); return !!q && Math.hypot(x - q.x, z - q.z) < near + 1;
  };
  /** Mitte des Spielbilds auf der Seite: dort steht die eigene Figur */
  const centre = async () => { const v = editor ? await (await frame.frameElement()).boundingBox() : { x: 0, y: 0, ...page.viewportSize() }; return { x: v.x + v.width / 2, y: v.y + v.height / 2, r: Math.min(v.width, v.height) * 0.22 }; };
  const foes = () => look(({ w, me: a }) => w.actors.filter((x) => x.team === 'foe' || x.kind === 'enemy' || x.kind === 'boss').filter((x) => !x.dead && x.hp > 0).map((x) => ({ id: x.id, x: x.x, z: x.z, hp: x.hp, max: x.stats.maxHp, def: x.defId, boss: x.kind === 'boss', d: Math.hypot(x.x - a.x, x.z - a.z) })).sort((p, q) => p.d - q.d));
  /** Kämpft mit der Maus, mit Fähigkeiten und Trank, bis `done` gilt */
  const fight = async ({ range = 14, ms = 60_000, done = null, only = null } = {}) => {
    const end = Date.now() + ms, c = await centre(); let n = 0, held = false, hurt = 1;
    try { while (Date.now() < end) {
      const q = await me(); if (q?.film) { if (held) await page.mouse.up(); held = false; await keys([]); await wait(400); continue; } if (!q || q.down || (done && (await done()))) break; const f = (await foes()).filter((x) => x.d < range && (!only || only(x)))[0]; if (!f) { if (!done) break; await keys([]); await wait(300); continue; }
      const dx = (f.x - q.x) / (f.d || 1), dz = (f.z - q.z) / (f.d || 1), v = AHEAD; await page.mouse.move(c.x + (-dx * v[1] + dz * v[0]) * c.r, c.y - (dx * v[0] + dz * v[1]) * c.r * 0.75);
      if (f.d > 2.4) { if (held) { await page.mouse.up(); held = false; } await go(f.x, f.z, { near: 2.1, ms: 1200 }); continue; }
      if (!held) { await page.mouse.down(); held = true; } const hp = q.hp / q.max; if (hp < 0.45 && hp < hurt) await page.keyboard.press('1'); hurt = hp; if (++n % 6 === 0) await page.keyboard.press(['q', 'e', 'r', 'f', 'v'][(n / 6) % 5 | 0]); await wait(140);
    } } finally { if (held) await page.mouse.up(); await keys([]); }
    return (await foes()).filter((x) => x.d < range && (!only || only(x))).length === 0;
  };
  /** Taste „Benutzen“, so lange gehalten, wie ein Mensch es täte */
  const use = async (ms = 250) => { await page.keyboard.down('g'); await wait(ms); await page.keyboard.up('g'); };
  return { look, me, keys, go, foes, fight, use, centre, reset() { state.paths = null; state.shut.clear(); } };
}
