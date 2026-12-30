// Bedienhilfen für die Läufe des Szenen-Editors: Menüs mit der Maus, Spielen mit echten Tasten
/** Bedienung nur mit der Maus */
export const maus = (s) => { const { p, js, warte } = s; const M = {
  async leiste(top, ...l) { await p.keyboard.press('Escape'); await p.locator('.ed-menubar button', { hasText: new RegExp(`^${top}$`) }).click(); await warte(120); await M.folge(...l); },
  async folge(...l) { for (const [i, t] of l.entries()) { const b = p.locator('.ed-menu').nth(i).locator('button', { hasText: new RegExp(`^${t}`) }).first(); await b.hover(); await warte(180); if (i === l.length - 1) await b.click(); } await warte(250); },
  async rechts(x, z, ...l) { const c = await s.stelle(x, 0, z); await p.mouse.click(c.x, c.y, { button: 'right' }); await warte(180); await M.folge(...l); return js((e) => e.selection.main); },
  async klick(x, z, y = 0) { const c = await s.stelle(x, y, z); await p.mouse.click(c.x, c.y); await warte(150); },
  feld: (name) => p.locator('.ed-dock [data-panel="inspector"], body').first().locator(`.ed-field:has(.ed-lab:text-is("${name}"))`).first(),
  async wahl(name, label) { await M.feld(name).locator('select').selectOption(typeof label === 'string' ? { label } : label); await warte(250); } }; return M; };
/** Läuft mit echten Tasten zu einer Stelle und handelt dort */
export const spieler = (s) => { const { p, js, warte } = s; const me = () => js((e) => { const w = e.game.kit.world, a = w.players[0], c = e.game.kit.view.camera, d = c.getWorldDirection(new e.game.kit.THREE.Vector3()); return { x: a.x, z: a.z, hp: a.hp, dead: a.dead || a.downed, dx: d.x, dz: d.z, t: w.state.tick }; });
  const G = { me, async tasten(l) { for (const k of ['w', 'a', 's', 'd']) if (l.includes(k) !== G.an.has(k)) { if (l.includes(k)) { await p.keyboard.down(k); G.an.add(k); } else { await p.keyboard.up(k); G.an.delete(k); } } }, an: new Set(),
    async geh(x, z, nah = 1, ms = 20000) { const t0 = Date.now(); let q; while (Date.now() - t0 < ms) { q = await me(); const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz); if (d < nah || q.dead) break; const n = Math.hypot(q.dx, q.dz), fx = q.dx / n, fz = q.dz / n, vor = (dx * fx + dz * fz) / d, re = (-dx * fz + dz * fx) / d, l = []; if (vor > .38) l.push('w'); if (vor < -.38) l.push('s'); if (re > .38) l.push('d'); if (re < -.38) l.push('a'); await G.tasten(l); await warte(60); } await G.tasten([]); q = await me(); return Math.hypot(x - q.x, z - q.z) < nah + 0.6; } }; return G; };
