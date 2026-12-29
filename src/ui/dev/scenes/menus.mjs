import { char, go, play } from './util.mjs';
const on = async (p, want, what) => { const s = await p.evaluate(() => window.__app.screen); if (s !== want) throw new Error(`${what}: ${s} statt ${want}`); };
const back = (p) => p.locator('.screen-head .icon-btn').click();

export default {
  title: async (p) => { await go(p, 'title'); },
  titleSaved: async (p) => { await char(p); await go(p, 'title'); },
  create: async (p, s) => { await go(p, 'create'); await p.getByRole('radio', { name: /Arkanist/ }).click(); if (s.touch) return; await p.locator('input.field').fill('Orin'); await p.keyboard.press('Enter'); const at = await p.evaluate(() => [window.__app.screen, document.activeElement?.textContent.trim()].join()); if (at !== 'create,Erstellen') throw new Error(`Enter im Namensfeld führt nach ${at}`); },
  /** „Zurück“ führt dorthin, woher man kam: Titel, Auswahl oder laufende Zuflucht */
  createBack: async (p) => {
    await char(p); await go(p, 'create'); await back(p); await on(p, 'title', 'vom Titel'); await go(p, 'select'); await p.getByRole('button', { name: 'Neues Spiel' }).click(); await on(p, 'create', 'Auswahl'); await back(p); await on(p, 'select', 'aus der Auswahl');
    await play(p, 'hub'); await go(p, 'create'); await back(p); await on(p, 'game', 'aus der Zuflucht'); if (!(await p.locator('.hud').count())) throw new Error('Anzeige fehlt nach der Rückkehr');
  },
  select: async (p) => { await char(p, 'shade', 12); await char(p, 'soulcaller', 4); await char(p, 'guardian', 21); await go(p, 'select'); },
  /** Startbildschirm, wenn das Spiel nicht geladen werden kann oder lange braucht */
  bootFailed: async (p) => { await p.route('**/src/main.ts*', (r) => r.abort()); await p.reload(); await p.locator('#boot.stuck button').waitFor({ timeout: 5000 }); await p.unroute('**/src/main.ts*'); },
  /** main.ts selbst scheitert und schreibt seinen Fehler: Der Knopf muss sofort da sein */
  bootThrows: async (p) => { await p.route('**/src/main.ts*', (r) => r.fulfill({ contentType: 'text/javascript', body: "import('/src/app/startFault.ts').then((m) => window.bootFailed(m.startFault(new Error('Error creating WebGL context.'))));" })); await p.reload(); await p.locator('#boot.stuck button').waitFor({ timeout: 5000 }); await p.unroute('**/src/main.ts*'); },
  bootSlow: async (p) => { await p.clock.install(); await p.route('**/src/main.ts*', () => {}); await p.reload({ waitUntil: 'commit' }); await p.locator('#boot').waitFor(); await p.clock.runFor(21000); await p.locator('#boot button').waitFor({ timeout: 5000 }); },
};
