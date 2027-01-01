/** Spieler ohne Bild: echte Konten mit Spielstand und Leitung am echten Dienst. Für Läufe, in denen es auf Menge und Zeitpunkte ankommt (last.mjs, verlust.mjs). */
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { WebSocket } from 'ws';
import { PASSWORD, soon } from './spielserver.mjs';

export const CLASSES = ['guardian', 'shade', 'arcanist', 'soulcaller'];
/** Lädt die Bausteine des Spiels, die eine Leitung braucht */
export async function parts() {
  const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, logLevel: 'error', appType: 'custom', optimizeDeps: { noDiscovery: true } }), load = (p) => vite.ssrLoadModule(p); await load('/src/sim/content.ts');
  const [profile, envelope, net, protocol] = await Promise.all(['/src/meta/profile.ts', '/src/meta/saving/envelope.ts', '/src/contracts/net.ts', '/src/net/protocol.ts'].map(load)); return { vite, load, ...profile, ...envelope, ...net, ...protocol };
}
/** Konto, Stand und Leitung. `n` bestimmt Namen, Klasse und Anschluss. `edit(p, c)` ändert den ersten Stand. */
export async function player(g, k, n, edit) {
  const name = `Gast${n}`, cls = CLASSES[n % 4], p = k.newProfile(), c = k.newCharacter(name, cls); p.characters.push(c); p.activeCharacter = c.id; edit?.(p, c);
  const head = { origin: g.origin, 'x-forwarded-for': `10.9.${Math.floor(n / 200)}.${(n % 200) + 1}` }, r = await fetch(`${g.url}api/register`, { method: 'POST', headers: { ...head, 'content-type': 'application/json' }, body: JSON.stringify({ name, password: PASSWORD }) }); assert.equal(r.status, 201, await r.clone().text());
  head.cookie = r.headers.get('set-cookie').split(';')[0]; const put = await fetch(`${g.url}api/save`, { method: 'PUT', headers: { ...head, 'content-type': 'text/plain', 'if-match': '"0"' }, body: k.seal(p, 1, 'gast', Date.now()) }); assert.equal(put.status, 200, await put.text());
  const me = { name, n, cls, head, characterId: c.id, id: null, hub: 0, party: null, embark: null, run: null, boot: 0, booked: [], refused: [], got: 0, bytes: 0, seq: 0, seen: 0, ws: null, /** Kennung der veröffentlichten Fassung, mit der diese Leitung spielt */ pack: g.pack ?? '',
    say(m) { if (me.ws?.readyState === 1) me.ws.send(typeof m === 'string' ? m : JSON.stringify(m)); }, get open() { return me.ws?.readyState === 1 && !!me.id; },
    async connect() {
      const { build } = await (await fetch(`${g.url}api/status`)).json(), ws = new WebSocket(`${g.url.replace('http', 'ws')}api/raum`, { headers: head }); me.ws = ws; me.id = null; me.hub = 0;
      ws.on('error', () => {}); ws.on('close', () => { if (me.ws === ws) { me.id = null; me.hub = 0; } }); await new Promise((ok) => { ws.on('open', () => ok()); ws.on('error', () => ok()); });
      ws.on('message', (x, bin) => {
        me.got++; me.bytes += x.length; if (me.ws !== ws) return; if (bin) { if (x[0] === 2) me.seen = x.readUInt32BE(2); return; } const m = JSON.parse(String(x));
        if (m.t === 'welcome') me.id = m.accountId; else if (m.t === 'hub') me.hub = m.instance; else if (m.t === 'party') me.party = m.party; else if (m.t === 'embark') me.embark = m;  else if (m.t === 'start') { me.run = m; me.seq = 0; me.say({ t: 'entered', session: m.session }); } else if (m.t === 'booked') { me.booked.push(m.receipt); me.run = null; } else if (m.t === 'left') me.run = null; else if (m.t === 'refuse') me.refused.push(m.code); me.on?.(m);
      });
      me.say({ t: 'hello', v: k.ROOM_PROTOCOL, build, ...(me.pack ? { pack: me.pack } : {}) }); return me;
    },
    home() { me.say({ t: 'presence', where: 'hub', characterId: c.id, companion: 'c_healer' }); },
    cut() { const { ws } = me; me.ws = null; me.id = null; me.hub = 0; ws?.terminate(); },
    /** Eine Eingabe je Schritt, zwei je Paket wie der Browser */ writer: new k.Writer(),
    play(i) { if (!me.run) return; const list = [0, 1].map(() => ({ mx: 0, mz: 0, aimX: 0, aimZ: 0, buttons: 0, targetId: 0, ...i, seq: ++me.seq })); if (me.ws?.readyState === 1) me.ws.send(k.encodeInputs(me.writer, me.run.session, me.seen, list).slice()); },
    /** Stand, wie er auf dem Dienst liegt */ async save() { const s = await fetch(`${g.url}api/save`, { headers: head }); assert.equal(s.status, 200); return k.importText(await s.text()).profile; },
  };
  await me.connect(); await soon(`${name} online`, async () => me.id, 20_000); return me;
}
/** Alle in eine Gruppe, über den Link des Ersten */
export async function crew(l) {
  const [lead, ...others] = l; let code = ''; lead.on = (m) => { if (m.t === 'invite.link') code = m.code ?? new URL(m.url).searchParams.get('mit'); }; lead.say({ t: 'invite.link' }); await soon('Link', async () => code, 20_000); for (const p of others) p.say({ t: 'invite.use', code }); await soon('Gruppe', async () => l.every((p) => p.party?.members.length === l.length), 20_000); lead.on = null;
}
/** Gemeinsamer Aufbruch; alle sagen zu */
export async function go(l, region = 'woods') { const [lead, ...others] = l; for (const p of l) p.embark = p.run = null; lead.say({ t: 'embark', region, difficulty: 'wanderer' }); await soon('Frage', async () => others.every((p) => p.embark), 20_000); for (const p of others) p.say({ t: 'embark.answer', yes: true }); await soon('Beginn', async () => l.every((p) => p.run), 60_000); }
