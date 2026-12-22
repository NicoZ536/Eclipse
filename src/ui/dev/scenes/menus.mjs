import { char, go } from './util.mjs';
export default {
  title: async (p) => { await go(p, 'title'); },
  titleSaved: async (p) => { await char(p); await go(p, 'title'); },
  create: async (p) => { await go(p, 'create'); await p.getByRole('radio', { name: /Arkanist/ }).click(); },
  select: async (p) => { await char(p, 'shade', 12); await char(p, 'soulcaller', 4); await char(p, 'guardian', 21); await go(p, 'select'); },
  lobby: async (p) => { await char(p); await go(p, 'lobby'); },
};
