/** Störungen: anderes Fenster, Bild weg, unterbrochene Expedition, nicht gesichert, Startfehler. */
import { go, play, char, sim } from './util.mjs';

const need = (v, what) => { if (!v) throw new Error(what); }, win = (p) => p.locator('.layer-system .ask').waitFor({ timeout: 5000 });
/** Entzieht dem Spiel das 3D-Bild wie das Gerät selbst; ohne `restoreContext` bleibt es aus. */
const lose = (p) => p.evaluate(() => { const c = document.querySelector('#game'), g = c.getContext('webgl2') ?? c.getContext('webgl'); g.getExtension('WEBGL_lose_context').loseContext(); });
/** Ebenen unter dem Fenster dürfen mit Tab nicht erreichbar sein. */
const sealed = async (p) => {
  for (let i = 0; i < 8; i++) {
    await p.keyboard.press('Tab');
    const out = await p.evaluate(() => { const e = document.activeElement; return !e || e === document.body || e.closest('.layer-system') ? '' : e.className || e.tagName; });
    need(!out, 'Tab verlässt das Störungsfenster: ' + out);
  }
};
/** Der Speicher lehnt ab jetzt wirklich ab; sonst nähme der nächste gelungene Speichervorgang die Meldung zurück. */
const unsaved = async (p) => { await p.evaluate(() => { const a = window.__app; a.store.save = () => Promise.reject(new Error('voll')); a.dirty = true; a.save(); }); await p.locator('.sys-sign').waitFor({ state: 'attached' }); await p.waitForTimeout(300); };
const summary = {
  victory: false, regionId: 'valtheris', difficulty: 'veteran', time: 540, kills: 63, damage: 18400, secrets: 1, xpGained: 1840, levelsGained: 2, kept: { gold: 640, valtherite: 14, shards: 9 }, lost: { gold: 160, valtherite: 4 },
  itemsKept: ['Klinge der Glut des ewigen Winters', 'Panzer des Eidbrechers', 'Reif des Orakels', 'Stiefel der Stille'].map((name, i) => ({ uid: 'r' + i, baseId: 'x', name, slot: 'weapon', rarity: 'rare', itemLevel: 9, stats: {}, affixes: [] })),
  itemsLost: 2, unlocked: ['Region offen: Das versunkene Sanktum'],
};
const recovered = (p, s) => p.evaluate((x) => window.__app.setSystem({ recovered: { hero: 'Schattenwanderer', summary: x } }), s);

export default {
  sysConflict: async (p) => { await play(p, 'woods'); await p.evaluate(() => window.__app.conflict()); await win(p); await sealed(p); },
  sysConflictTitle: async (p) => { await char(p); await go(p, 'title'); await p.evaluate(() => window.__app.conflict()); await win(p); await sealed(p); },
  sysConflictPanel: async (p) => { await play(p, 'hub'); await p.evaluate(() => window.__app.emit('panel', 'inventory')); await p.locator('.window').waitFor(); await p.evaluate(() => window.__app.conflict()); await win(p); await sealed(p); },
  sysTakeOver: async (p) => {
    await play(p, 'woods'); await p.evaluate(() => window.__app.conflict()); await win(p); await p.locator('.layer-system button', { hasText: 'Hier weiterspielen' }).click(); await p.waitForTimeout(400);
    // Allein liegt darunter die Rast: Die Welt läuft erst weiter, wenn man bereit ist
    need(await p.evaluate(() => !window.__app.system.conflict && !document.querySelector('.layer-system .ask') && !!document.querySelector('[data-panel=pause]')), 'nach der Wahl nicht in der Rast');
    await p.locator('[data-panel=pause] .btn.primary').first().click(); await p.waitForTimeout(400);
    need(await p.evaluate(() => !document.querySelector('#ui').classList.contains('busy') && !window.__app.paused), 'Spiel läuft nicht weiter');
  },
  sysLost: async (p) => { await play(p, 'woods'); await lose(p); await win(p); },
  sysLostLate: async (p) => { await play(p, 'woods'); await lose(p); await win(p); await p.locator('.layer-system button', { hasText: 'Neu laden' }).waitFor({ timeout: 15000 }); await sealed(p); },
  sysRecovered: async (p) => { await char(p); await go(p, 'title'); await recovered(p, summary); await win(p); },
  sysRecoveredWin: async (p) => { await char(p); await go(p, 'title'); await recovered(p, { ...summary, victory: true, lost: {}, itemsLost: 0 }); await win(p); },
  /** Echter Weg: Lauf beginnen, Beute finden, Seite neu laden */
  sysRecoveredReal: async (p) => {
    await play(p, 'woods'); await sim(p, (w, me) => { const l = w.state.run.loot[me.id]; l.xp = (l.xp ?? 0) + 900; l.resources.gold = (l.resources.gold ?? 0) + 200; w.state.time += 60; });
    await p.waitForTimeout(400); await p.evaluate(async () => { await window.__app.flush(); }); await p.reload(); await win(p);
  },
  sysUnsaved: async (p) => { await play(p, 'woods'); await unsaved(p); },
  sysUnsavedHub: async (p) => { await play(p, 'hub'); await unsaved(p); },
  sysUnsavedPause: async (p) => { await play(p, 'woods'); await unsaved(p); await p.evaluate(() => window.__app.emit('panel', 'pause')); await p.locator('[data-panel=pause]').waitFor(); },
  sysUnsavedTitle: async (p) => { await char(p); await go(p, 'title'); await unsaved(p); },
  sysBootMissing: async (p) => { await p.route('**/src/main.ts*', (r) => r.abort()); await p.reload(); await p.locator('#boot.stuck button').waitFor({ timeout: 5000 }); await p.unroute('**/src/main.ts*'); },
  sysBootError: async (p) => { await p.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; }); await p.reload(); await p.locator('#boot.stuck button').waitFor({ timeout: 20000 }); },
};
