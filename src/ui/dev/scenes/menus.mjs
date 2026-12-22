import { char, go } from './util.mjs';
export default {
  title: async (p) => { await go(p, 'title'); },
  titleSaved: async (p) => { await char(p); await go(p, 'title'); },
  create: async (p) => { await go(p, 'create'); await p.getByRole('radio', { name: /Arkanist/ }).click(); },
  select: async (p) => { await char(p, 'shade', 12); await char(p, 'soulcaller', 4); await char(p, 'guardian', 21); await go(p, 'select'); },
  lobby: async (p) => { await char(p); await go(p, 'lobby'); },
  lobbyRoom: async (p) => { await char(p); await p.evaluate(() => { Object.assign(window.__app.lobby, { status: 'connected', role: 'host', code: 'GLUT42', link: 'https://example.org/?join=GLUT42', ping: 38, players: [{ name: 'Torvald', classId: 'guardian', level: 7, ready: true, host: true, local: true, connected: true }, { name: 'Nyx', classId: 'shade', level: 6, ready: false, host: false, local: false, connected: true }] }); }); await go(p, 'lobby'); },
};
