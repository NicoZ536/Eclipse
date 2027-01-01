/** Zusammenspiel: Freundesfenster, Auswahl, Unterhaltung, Hinweise, Schnellchat und andere in der Zuflucht. */
import { char, need, party, play, sim } from './util.mjs';

const wait = (p, ms) => p.waitForTimeout(ms);
const account = (p, status = 'active') => p.evaluate(async (s) => { const m = await import('/src/ui/dev/fakeAccount.mjs'); m.install(window.__app, { status: s, name: 'Falk' }); }, status);
/** Lage aus fakeSocial.ts einsetzen */
const stage = (p, name) => p.evaluate(async (n) => { const { STAGES } = await import('/src/ui/dev/fakeSocial.ts'); STAGES[n](window.__social);
  // Besucher stehen im Nachbau um den Nullpunkt; hier rücken sie um den eigenen Helden.
  const s = window.__social, g = window.__app.session, me = g?.state.actors.find((a) => a.id === g.localId); if (me && s.visitors.length) { const list = s.visitors.map((v) => ({ ...v, x: v.x + me.x, z: v.z + me.z })); s.set({ visitors: list, nearby: list.find((v) => v.id === s.nearby?.id) ?? null }); } }, name);
const hub = async (p, name) => { await play(p, 'hub'); await account(p); if (name) await stage(p, name); await wait(p, 300); };
const run = async (p, name) => { await play(p, 'woods'); await account(p); if (name) await stage(p, name); await wait(p, 300); };
const calls = (p) => p.evaluate(() => window.__social.calls), press = async (p, sel) => { const l = p.locator(sel).first(); if (await p.evaluate(() => navigator.maxTouchPoints > 0)) await l.tap(); else await l.click(); };
const friendsBtn = '.hud-btn[data-id=friends]';
const say = (p, l) => p.evaluate((x) => window.__social.hear({ id: `s${Math.random()}`, at: Date.now(), ch: 'near', text: '', ...x }), l);

export default {
  /** Zwei Berührungen vom Spiel bis zur Einladung */
  soc_einladen: async (p) => { await run(p, 'einer'); await press(p, friendsBtn); await wait(p, 400); await press(p, '.soc-act:has-text("Einladen")'); await wait(p, 200); need((await calls(p)).some((c) => c[0] === 'invite'), 'Einladung nach zwei Berührungen'); },
  soc_leer: async (p) => { await hub(p, 'leer'); await press(p, friendsBtn); },
  soc_gast: async (p) => { await play(p, 'hub'); await account(p, 'guest'); await stage(p, 'gast'); await press(p, friendsBtn); },
  soc_viele: async (p) => { await hub(p, 'viele'); await press(p, friendsBtn); },
  soc_viele_unten: async (p) => { await hub(p, 'viele'); await press(p, friendsBtn); await wait(p, 300); await p.locator('.soc-scroll').evaluate((e) => { e.scrollTop = 1e5; }); },
  soc_viele_mitte: async (p) => { await hub(p, 'viele'); await press(p, friendsBtn); await wait(p, 300); await p.locator('.soc-scroll').evaluate((e) => { e.scrollTop = e.scrollHeight * 0.3; }); },
  /** Doppeltipp auf „Annehmen“ und „Zurückziehen“: Rückt die nächste Zeile unter den Finger, gilt der zweite Tipp nicht ihr */
  soc_doppelt: async (p) => {
    await hub(p, 'viele'); await press(p, friendsBtn); await wait(p, 500); await p.evaluate(() => { const s = window.__app.social; window.__calls = []; for (const k of ['answerFriend', 'cancelRequest', 'invite']) { const f = s[k].bind(s); s[k] = (...a) => { window.__calls.push(`${k} ${a.join()}`); return f(...a); }; } });
    for (const [label, sel] of [['annehmen', '.soc-row:has(.soc-act) .btn.soc-act'], ['ablehnen', '.soc-row [aria-label*="blehnen"]']]) { const l = p.locator(sel).first(); if (!(await l.count())) continue; await p.evaluate(() => { window.__calls.length = 0; }); const b = await l.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2, tap = () => p.touchscreen.tap(x, y).catch(() => p.mouse.click(x, y)); await tap(); await p.waitForTimeout(90); await tap(); await p.waitForTimeout(700); const calls = await p.evaluate(() => window.__calls); console.log('   ', label, JSON.stringify(calls)); if (calls.length !== 1) throw new Error(`Prüfung: ${label} doppelt: ${calls.join(' | ')}`); }
  },
  soc_gruppe: async (p) => { await hub(p, 'gruppe'); await press(p, friendsBtn); },
  soc_mission: async (p) => { await hub(p, 'mission'); await press(p, friendsBtn); },
  soc_aufbruch: async (p) => { await hub(p, 'aufbruch'); },
  soc_tafel: async (p) => { await hub(p, 'tafel'); },
  soc_hinweis: async (p) => { await run(p, 'einladung'); },
  soc_hinweis_zug: async (p) => { await hub(p, 'einladung'); },
  /** „Kommst du mit?“ mit dem längsten Auftrag: Auftrag und Gebiet stehen ganz da */
  soc_frage: async (p) => { await hub(p, 'aufbruchLang'); await wait(p, 500); need(await p.evaluate(() => { const e = document.querySelector('.soc-card small'); return !!e && e.scrollHeight <= e.clientHeight + 1; }), 'Das Ziel ist ganz zu lesen'); },
  soc_rueckfrage: async (p) => { await run(p, 'einladung'); await wait(p, 600); await press(p, '.soc-card .btn'); },
  soc_warten: async (p) => { await run(p); await p.evaluate(() => window.__social.set({ waiting: { kind: 'others', names: ['Mira'] } })); },
  soc_besuch: async (p) => { await hub(p, 'besuch'); await wait(p, 4000); },
  soc_person: async (p) => { await hub(p, 'besuch'); await wait(p, 500); await press(p, '.soc-near'); },
  soc_melden: async (p) => { await hub(p, 'besuch'); await wait(p, 500); await press(p, '.soc-near'); await wait(p, 300); await press(p, '.soc-item:has-text("Melden")'); },
  /** neben einem Bewohner: Schild zum Ansprechen und Taste für den Spieler zugleich */
  soc_besuch_schild: async (p) => { await play(p, 'hub'); await sim(p, (w, me) => { const i = w.state.interactables.find((x) => x.enabled !== false); me.x = me.px = i.x + 1; me.z = me.pz = i.z + 1; }); await account(p); await wait(p, 500); await stage(p, 'besuch'); await wait(p, 4000); },
  soc_blasen: async (p) => { await hub(p, 'besuch'); await say(p, { quick: 'hello', from: { id: 'p0', name: 'Mira' } }); await say(p, { text: 'Hat jemand Lust auf die Wälder? Ich brauche noch Mondholz für die Schmiede.', from: { id: 'p2', name: 'x' } }); await say(p, { quick: 'loot', from: { id: 'me', name: 'Falk' } }); await wait(p, 500); },
  soc_chat: async (p) => { await hub(p, 'besuch'); for (const [i, t] of ['Hallo zusammen!', 'Hat jemand Lust auf die Wälder? Ich brauche noch Mondholz.', 'Donaudampfschifffahrtsgesellschaftskapitänsmützenabzeichenverleihungsurkunde', '🔥🔥 gleich geht’s los 🧙‍♀️', '<b>kein HTML</b> & Co.'].entries()) await say(p, { text: t, from: { id: `p${i % 3}`, name: ['Mira', 'Torvald', 'Wolkenwanderer_X'][i % 3] } }); await say(p, { text: 'Ich komme mit.', from: { id: 'me', name: 'Falk' } }); await say(p, { quick: 'thanks', from: { id: 'p0', name: 'Mira' } }); await p.evaluate(() => document.activeElement?.blur()); await open(p); },
  soc_chat_freunde: async (p) => { await hub(p, 'viele'); await open(p); await wait(p, 200); await press(p, '[data-fk=ch-friend]'); },
  soc_chat_freund: async (p) => { await hub(p, 'viele'); await open(p); await wait(p, 200); await press(p, '[data-fk=ch-friend]'); await wait(p, 200); await press(p, '[data-fk=talk-p0]'); },
  soc_chat_tafel: async (p) => { await hub(p, 'besuch'); await open(p); await wait(p, 200); await press(p, '.soc-write .icon-btn'); },
  /** Auswahlrad (Maus) bzw. Leiste (Touch) */
  soc_rad: async (p, { touch, width, height }) => { await hub(p, 'besuch'); if (touch) { await press(p, '.soc-key'); await wait(p, 300); return; } await p.mouse.move(width / 2, height / 2); await p.mouse.move(width / 2 + 5, height / 2); await p.keyboard.down('x'); await wait(p, 150); await p.mouse.move(width / 2 + 120, height / 2 - 100); await wait(p, 200); },
  soc_rad_senden: async (p, { width, height, touch }) => { if (touch) return; await hub(p, 'besuch'); await p.mouse.move(width / 2, height / 2); await p.keyboard.down('x'); await wait(p, 100); await p.mouse.move(width / 2, height / 2 - 160); await p.keyboard.up('x'); await wait(p, 100); need((await calls(p)).some((c) => c[0] === 'quick' && c[1] === 'here'), 'Loslassen sendet das Feld oben'); },
  soc_verlauf: async (p) => { await run(p, 'gruppe'); await party(p, 4, { states: ['ok', 'ok', 'lost'] }); await wait(p, 3200); await say(p, { ch: 'party', text: 'Links ist noch eine Truhe', from: { id: 'm-shade', name: 'Nyx' } }); await say(p, { ch: 'party', quick: 'boss', from: { id: 'm-arcanist', name: 'Elowen' } }); await wait(p, 400); },
  soc_titel: async (p) => { await char(p); await account(p); await stage(p, 'viele'); await wait(p, 300); },
  soc_rast: async (p) => { await hub(p, 'gruppe'); await press(p, '.hud-btn[data-id=menu]'); },
  soc_portal: async (p) => { await hub(p, 'mission'); await p.evaluate(() => window.__app.emit('panel', 'portal')); },
  soc_einstellung: async (p) => { await hub(p); await p.evaluate(() => window.__app.emit('panel', 'settings')); await wait(p, 300); await press(p, '[data-fk=page-display]').catch(() => {}); },
};
/** Unterhaltung öffnen, wie es das Gerät tut */
async function open(p) { const bar = p.locator('.soc-key.on'); if (await bar.count()) { await bar.tap(); await wait(p, 200); await press(p, '.soc-strip .write'); } else await p.keyboard.press('Enter'); await wait(p, 300); }
