/** Zustände des Hauptmenüs am echten Dienst. `p` ist ein Gerät (menu.mjs), Konten und Räume entstehen wirklich. Zustände mit Verhalten werfen einen Fehler, wenn es nicht stimmt. */
const PASS = 'mond-und-asche'; let serial = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), app = (p, fn, arg) => p.evaluate(fn, arg), until = (p, fn, arg, timeout = 30_000) => p.waitForFunction(fn, arg, { timeout, polling: 100 });
const guest = (p) => until(p, () => window.__app.account.state.status !== 'checking'), saved = (p) => until(p, () => window.__app.account.state.sync === 'saved' && window.__app.account.state.status === 'active');
const wake = (p, ...list) => app(p, (l) => { const a = window.__app; for (const [name, cls, level] of l) { const c = a.createCharacter(name, cls); c.level = level ?? 1; } a.updateSettings(() => {}); a.go('title'); }, list);
const HERO = ['Torvald', 'guardian', 12], MORE = [['Nyx', 'shade', 7], ['Elowen', 'arcanist', 21], HERO];
/** Hinweise gelten als gelesen */ const calm = (p) => app(p, () => { window.__app.updateSettings((s) => { s.seenHints = ['tip_install', 'tip_turn', 'tip_keep']; }); window.__app.go('title'); });
const account = async (p, name = `Astra${++serial}`) => { const r = await app(p, ([n, w]) => window.__app.account.register(n, w), [name, PASS]); if (!r.ok) throw new Error(r.message); return name; };
const login = async (p, name) => { const r = await app(p, ([n, w]) => window.__app.account.login(n, w), [name, PASS]); if (!r.ok) throw new Error(r.message); };
const start = async (p, q) => { await p.open(q); await guest(p); await calm(p); };
const tap = (p, sel, text) => p.locator(sel, text ? { hasText: text } : {}).first().tap(), entry = (p, text) => tap(p, '.menu-entry', text);
/** Bildschirmtastatur: Das iPhone verkleinert nur den sichtbaren Ausschnitt, nicht die Seite. */
const keyboard = (p, on = true) => app(p, (v) => { const w = window.visualViewport; if (v) Object.defineProperty(w, 'height', { configurable: true, get: () => Math.round(innerHeight > innerWidth ? innerHeight - 336 : innerHeight - 200) }); else delete w.height; w.dispatchEvent(new Event('resize')); }, on);
/** Orte aller sichtbaren Knöpfe, Felder und Texte: Nach dem Drehen und Zurückdrehen muss alles genau dort liegen, wo es vorher lag. */
const places = (p) => app(p, () => [...document.querySelectorAll('#ui :is(button,input,h1,h2,h3,p,b,small,label,.wordmark,.window,.ask)')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return `${e.tagName}.${e.classList[0] ?? ''} ${(e.textContent || e.name || '').trim().replace(/\d+/g, '#').slice(0, 20)} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}×${Math.round(r.height)}`; }));
/** Quer, hoch, quer; mehrmals, einmal davon schneller, als sich alles setzen kann. */
const turning = async (p) => {
  await p.turn('852x393'); await sleep(500); const before = await places(p); for (const [size, ms] of [['390x844', 500], ['852x393', 60], ['393x660', 40], ['852x331', 60], ['390x844', 400], ['852x393', 700]]) { await p.turn(size); await sleep(ms); }
  const after = await places(p), off = before.filter((x) => !after.includes(x)); if (off.length || before.length !== after.length) throw new Error(`nach dem Drehen verschoben (${off.length}): ${off.slice(0, 3).join(' | ')} → ${after.filter((x) => !before.includes(x)).slice(0, 3).join(' | ')}`);
  const at = await app(p, () => `${scrollX},${scrollY}`); if (at !== '0,0') throw new Error(`Seite verschoben: ${at}`);
};
/** Finger ohne Umweg über Playwright: zwei Tipps im Abstand eines Doppeltipps. Gezählt wird, was bei den Ansichten wirklich ankommt. */
const watchClicks = (p) => app(p, () => { window.__hits = []; window.__watch ??= (document.addEventListener('click', (e) => { const b = e.target.closest('button,a,input,label'); if (b) window.__hits.push(`${b.getAttribute('aria-label') ?? b.textContent}`.trim().slice(0, 30)); }), 1); });
const twice = async (p, sel, gone) => {
  const b = await p.locator(sel).first().boundingBox(), at = { x: b.x + b.width / 2, y: b.y + b.height / 2 }; await watchClicks(p);
  // Nicht auf die Antwort der Seite warten: Ein echter Finger tippt auch dann zum zweiten Mal, wenn sie noch mit dem ersten beschäftigt ist.
  const sent = []; for (let i = 0; i < 2; i++) { sent.push(p.finger('touchStart', [at])); await sleep(20); sent.push(p.finger('touchEnd', [])); await sleep(110); }
  await Promise.all(sent); await sleep(500); const hits = await app(p, () => window.__hits); if (hits.length !== 1) throw new Error(`Doppeltipp auf ${sel} trifft ${hits.length}-mal: ${hits.join(' | ')}`); await gone?.();
};
const noRing = async (p, when) => { const r = await app(p, () => { const e = document.activeElement; if (!e || e === document.body || e.matches('input,textarea')) return ''; const s = getComputedStyle(e); return (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || (e.matches('.btn') && parseFloat(getComputedStyle(e, '::before').top) > 2) ? `${e.tagName}.${e.className} ${e.textContent.slice(0, 20)}` : ''; }); if (r) throw new Error(`Fokusrahmen nach Berührung (${when}): ${r}`); };
const reload = async (p) => { await p.reload(); await p.ready(); };
/** Angemeldet mit gesichertem Stand */ const member = async (p, heroes = [HERO], name) => { await start(p); const n = await account(p, name); if (heroes.length) await wake(p, ...heroes); await saved(p); return n; };
const lobby = async (p) => { await member(p); await entry(p, 'Gemeinsam'); await until(p, () => window.__app.screen === 'lobby'); };
const room = async (p) => { await lobby(p); await app(p, () => window.__app.hostCoop()); await until(p, () => window.__app.lobby.status === 'waiting'); return app(p, () => window.__app.lobby.code); };

export const STATES = {
  // ---- erster Besuch, mit Hinweisen
  erstbesuch: async (p) => { await p.open(); await guest(p); },
  erstbesuchHeld: async (p) => { await p.open(); await guest(p); await wake(p, HERO); },
  gast0: async (p) => { await start(p); },
  gast1: async (p) => { await start(p); await wake(p, HERO); },
  gastMehrere: async (p) => { await start(p); await wake(p, ...MORE); },
  konto0: async (p) => { await member(p, []); },
  konto1: async (p) => { await member(p); },
  kontoMehrere: async (p) => { await member(p, MORE); },
  langeNamen: async (p) => { await member(p, [['Morgendämmerung', 'soulcaller', 100]], 'Schattenwanderer'); },
  // ---- Verbindung und Abgleich
  pruefung: async (p) => { await p.route('**/api/**', async (r) => { await sleep(60_000); await r.abort().catch(() => {}); }); await p.open(); await wake(p, HERO); await calm(p); await sleep(1500); },
  abgleich: async (p) => { await member(p); await p.route('**/api/save', async (r) => { await sleep(60_000); await r.abort().catch(() => {}); }); await app(p, () => { const a = window.__app; a.act((q) => { q.resources.gold += 5; return { ok: true }; }); void a.account.syncNow(); }); await until(p, () => window.__app.account.state.sync === 'sending'); },
  abgleichWartet: async (p) => { await member(p); await p.route('**/api/save', (r) => r.abort()); await app(p, () => { const a = window.__app; a.act((q) => { q.resources.gold += 5; return { ok: true }; }); void a.account.syncNow(); }); await until(p, () => window.__app.account.state.sync === 'offline'); },
  abgelaufen: async (p) => { await member(p); await p.context().clearCookies(); await reload(p); await guest(p); },
  abgelaufenLang: async (p) => { await member(p, [['Morgendämmerung', 'soulcaller', 100]], 'Mondschattenherz'); await p.context().clearCookies(); await reload(p); await guest(p); },
  konflikt: async (p, { device }) => {
    const n = await member(p), q = await device(); await start(q); await login(q, n); await saved(q); await p.route('**/api/**', (r) => r.abort());
    const gold = (x, v) => app(x, (g) => { window.__app.act((s) => { s.resources.gold = g; return { ok: true }; }); return window.__app.account.syncNow(); }, v);
    await gold(p, 77); await gold(q, 99); await saved(q); await p.unroute('**/api/**'); await gold(p, 78).catch(() => {}); await until(p, () => !!window.__app.account.state.choice); await sleep(500);
  },
  konfliktSpaeter: async (p, d) => { await STATES.konflikt(p, d); await tap(p, '[data-fk=acc-close]'); await sleep(400); },
  serverAus: async (p) => { await p.route('**/api/**', (r) => r.abort()); await p.open(); await until(p, () => window.__app.account.state.status !== 'checking', null, 60_000); await calm(p); await wake(p, HERO); },
  serverAusNeu: async (p) => { await p.route('**/api/**', (r) => r.abort()); await p.open(); await until(p, () => window.__app.account.state.status !== 'checking', null, 60_000); await calm(p); },
  keinNetz: async (p) => { await member(p); await p.context().setOffline(true); await app(p, () => { const a = window.__app; a.act((q) => { q.resources.gold += 5; return { ok: true }; }); void a.account.syncNow(); }); await sleep(2500); },
  neueFassung: async (p, { g }) => {
    let hold = true; await p.route('**/assets/neu-*', async (r) => { while (hold) await sleep(200); await r.abort().catch(() => {}); });
    await p.route((u) => u.href.split('?')[0] === g.url, async (r) => { if (r.request().resourceType() === 'document') return r.continue(); const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace(/assets\/index-[\w-]+\.js/, 'assets/neu-1.js') }); });
    await start(p); await wake(p, HERO); await p.locator('.update-sign.on').waitFor({ timeout: 20_000 }); p.context().on('close', () => { hold = false; });
  },
  // ---- Reise
  offenerLauf: async (p) => { await start(p); await wake(p, HERO); await app(p, () => window.__app.startExpedition('woods', 'wanderer')); await until(p, () => window.__app.session?.state.run.phase === 'active'); await sleep(1200); await app(p, async () => { const a = window.__app, l = a.session.world.lootOf(a.session.localId); l.xp += 900; l.resources.gold = (l.resources.gold ?? 0) + 200; await a.flush(); }); await reload(p); await p.locator('.layer-system .ask').waitFor(); },
  einladung0: async (p) => { await start(p, '&koop=GLUT42'); },
  einladung1: async (p) => { await start(p, '&koop=GLUT42'); await wake(p, HERO); },
  einladungKonto: async (p) => { await member(p, MORE); await p.open('&koop=GLUT42'); await guest(p); },
  gruppe: async (p) => { await room(p); await p.open(); await until(p, () => window.__app.screen === 'lobby' && window.__app.lobby.status === 'waiting'); },
  // ---- Darstellung
  gross: async (p) => { await member(p, MORE); await app(p, () => window.__app.updateSettings((s) => { s.uiScale = 1.3; })); },
  grossErst: async (p) => { await p.open(); await guest(p); await wake(p, HERO); await app(p, () => window.__app.updateSettings((s) => { s.uiScale = 1.3; })); },
  grossEinladung: async (p) => { await start(p, '&koop=GLUT42'); await wake(p, HERO); await app(p, () => window.__app.updateSettings((s) => { s.uiScale = 1.3; })); },
  klein: async (p) => { await member(p); await app(p, () => window.__app.updateSettings((s) => { s.uiScale = 0.85; })); },
  ruhig: async (p) => { await member(p); await app(p, () => window.__app.updateSettings((s) => { s.reducedMotion = true; s.highContrast = true; })); },
  // ---- Unterseiten
  anmelden: async (p) => { await start(p); await tap(p, '.acc-door'); await p.locator('.acc-sheet').waitFor(); },
  registrieren: async (p) => { await start(p); await tap(p, '.acc-door'); await tap(p, '.acc-sheet [role=tab]', 'Registrieren'); },
  konto: async (p) => { await member(p); await tap(p, '.acc-door'); await p.locator('.window').waitFor(); },
  wanderer: async (p) => { await member(p, MORE); await tap(p, '.menu-entry[data-fk=Spielstände]'); await until(p, () => window.__app.screen === 'select'); },
  erstellen: async (p) => { await start(p); await entry(p, 'Neues Spiel'); },
  einstellungen: async (p) => { await member(p); await entry(p, 'Einstellungen'); await p.locator('.window').waitFor(); },
  wegweiser: async (p) => { await member(p); await entry(p, 'Wegweiser'); await p.locator('.window').waitFor(); },
  lobby,
  raum: async (p) => { await room(p); },
  // ---- Wechsel, während das Menü offen steht
  hinweisZu: async (p) => { await p.open(); await guest(p); await wake(p, HERO); await tap(p, '.title-tip .icon-btn'); await p.locator('.title-tip').waitFor({ state: 'detached' }); },
  serverZurueck: async (p) => {
    await STATES.serverAus(p); await p.unroute('**/api/**'); await sleep(5200); await app(p, () => window.__app.account.wake(true)); // frühestens fünf Sekunden nach dem letzten Versuch
    await until(p, () => window.__app.account.state.status === 'guest', null, 60_000); await sleep(300);
    if (!await p.locator('.menu-entry[data-fk=Gemeinsam]').isEnabled()) throw new Error('„Gemeinsam“ bleibt gesperrt, obwohl der Server wieder antwortet');
  },
  gastAngemeldet: async (p) => {
    await start(p); await wake(p, HERO); await tap(p, '.acc-door'); await tap(p, '.acc-sheet [role=tab]', 'Registrieren'); await p.locator('.acc-sheet input[name=username]').fill(`Wechsel${++serial}`); await p.locator('.acc-sheet input[name=password]').fill(PASS); await tap(p, '.acc-submit');
    await p.locator('.acc-code').waitFor(); await sleep(700); await tap(p, '.acc-check'); await tap(p, '.acc-keep .btn'); await sleep(900); if (await p.locator('.acc-choice').count()) await tap(p, '.acc-card .btn'); await saved(p); await p.locator('.acc-sheet').waitFor({ state: 'detached' }); await noRing(p, 'angemeldet');
  },
  // ---- Finger: Fokusrahmen, Doppeltipp, Wechsel unter dem Finger, langes Drücken
  fokus: async (p) => {
    await member(p, MORE); await app(p, () => document.querySelector('[data-fk=Einstellungen]').click()); await p.locator('.window').waitFor(); await noRing(p, 'Fenster offen'); await tap(p, '.window-tools .icon-btn'); await sleep(200); await noRing(p, 'Fenster zu');
    await app(p, () => window.__app.go('select')); await app(p, () => [...document.querySelectorAll('.btn')].find((b) => /Löschen/.test(b.textContent)).click()); await sleep(100); await noRing(p, 'Rückfrage'); await sleep(200); await tap(p, '.ask .btn', 'Abbrechen'); await sleep(200); await noRing(p, 'Rückfrage zu');
    await app(p, () => window.__app.go('title')); await tap(p, '.menu-entry[data-fk=Wegweiser]'); await tap(p, '.window-tools .icon-btn'); await sleep(250); await noRing(p, 'zurück im Menü');
  },
  doppeltipp: async (p) => {
    await start(p); await wake(p, HERO); for (const fk of ['Einstellungen', 'Wegweiser']) { await twice(p, `.menu-entry[data-fk=${fk}]`, () => p.locator('.window').waitFor()); await sleep(400); await twice(p, '.window-tools .icon-btn'); await sleep(400); }
    await twice(p, '.menu-entry[data-fk=Gemeinsam]', () => p.locator('.acc-sheet').waitFor()); await sleep(400); await twice(p, '[data-fk=acc-close]'); await sleep(400); await twice(p, '[data-fk=Spielstände]', () => p.locator('.screen.select').waitFor()); await sleep(400); await twice(p, '.screen-head .icon-btn'); await sleep(400); await twice(p, '.menu-entry[data-fk="Neues Spiel"]', () => p.locator('.screen.create').waitFor());
  },
  unterDemFinger: async (p) => {
    await start(p); await wake(p, HERO); for (const to of ['create', 'select', 'title']) { const b = await p.locator('.screen button').last().boundingBox(); await watchClicks(p); await p.finger('touchStart', [{ x: b.x + 10, y: b.y + b.height / 2 }]); await sleep(60); await app(p, (s) => window.__app.go(s), to); await sleep(120); await p.finger('touchEnd', []); await sleep(300); const hits = await app(p, () => window.__hits); if (hits.length) throw new Error(`Finger lag beim Wechsel nach ${to} auf, danach ausgelöst: ${hits}`); }
  },
  langesDruecken: async (p) => {
    await start(p); await wake(p, HERO); await app(p, () => { window.__menus = 0; addEventListener('contextmenu', (e) => { if (!e.defaultPrevented) window.__menus++; }); }); for (const sel of ['.wordmark', '.menu-entry small', '.menu-entry']) { const b = await p.locator(sel).first().boundingBox(); await p.finger('touchStart', [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }]); await sleep(900); await p.finger('touchEnd', []); await sleep(150); if (await app(p, () => window.__app.screen !== 'title')) await app(p, () => window.__app.go('title')); }
    const r = await app(p, () => ({ text: getSelection().toString(), menus: window.__menus })); if (r.text || r.menus) throw new Error(`langes Drücken: Auswahl „${r.text}“, Menüs ${r.menus}`);
  },
  // ---- Drehen, je Lage mit Rückweg zum Ausgangsbild
  drehenMenue: async (p) => { await member(p, MORE); await turning(p); }, drehenErst: async (p) => { await p.open(); await guest(p); await wake(p, HERO); await sleep(500); await p.turn('852x393'); await turning(p); },
  drehenEinstellungen: async (p) => { await member(p); await entry(p, 'Einstellungen'); await p.locator('.window').waitFor(); await turning(p); }, drehenRueckfrage: async (p) => { await STATES.wanderer(p); await tap(p, '.btn', 'Löschen'); await sleep(300); await turning(p); },
  drehenErstellen: async (p) => { await start(p); await entry(p, 'Neues Spiel'); await p.locator('.name-row .field').fill('Morgenrot'); await turning(p); if (await p.locator('.name-row .field').inputValue() !== 'Morgenrot') throw new Error('Name beim Drehen verloren'); },
  drehenTastatur: async (p) => {
    await start(p); await tap(p, '.acc-door'); await p.locator('.acc-sheet input[name=username]').fill('Nachtfalke'); await p.locator('.acc-sheet input[name=password]').tap(); await keyboard(p); await turning(p);
    const at = await app(p, () => [document.activeElement?.name, document.querySelector('.acc-sheet input[name=username]')?.value].join()); if (at !== 'password,Nachtfalke') throw new Error(`Feld oder Eingabe beim Drehen verloren: ${at}`);
  },
  /** Fahrende Adressleiste: Der sichtbare Ausschnitt ist kurz niedriger als die Seite, ohne dass eine Tastatur offen ist. */
  leisteFaehrt: async (p) => { await start(p); await tap(p, '.acc-door'); await p.locator('.acc-sheet').waitFor(); await app(p, () => { const w = window.visualViewport; Object.defineProperty(w, 'height', { configurable: true, get: () => innerHeight - 56 }); w.dispatchEvent(new Event('resize')); }); },
  tastaturZu: async (p) => {
    await STATES.drehenTastatur(p); await keyboard(p, false); await app(p, () => document.activeElement.blur()); await tap(p, '[data-fk=acc-close]'); await sleep(400); await noRing(p, 'nach der Tastatur'); const at = await app(p, () => [scrollX, scrollY, document.querySelector('#ui').getBoundingClientRect().top, document.querySelector('.layer-screen').inert].join()); if (at !== '0,0,0,false') throw new Error(`nach der Tastatur verschoben oder gesperrt: ${at}`);
  },
  /** Zurück aus dem Seitenspeicher: Inzwischen wurde gedreht, und die Meldung über die neue Größe kam nie an. */
  seitenspeicher: async (p) => {
    await member(p); await p.turn('393x660'); await sleep(400); const want = await places(p); await p.turn('852x331'); await sleep(400);
    await app(p, () => { window.__deaf = (e) => { if (e.isTrusted) e.stopImmediatePropagation(); }; for (const t of ['resize', 'orientationchange']) addEventListener(t, window.__deaf, true); }); await p.turn('393x660'); await app(p, () => { for (const t of ['resize', 'orientationchange']) removeEventListener(t, window.__deaf, true); dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); }); await sleep(400);
    const off = (await places(p)).filter((x) => !want.includes(x)); if (off.length) throw new Error(`nach der Rückkehr verschoben: ${off.slice(0, 3).join(' | ')}`); await tap(p, '.menu-entry[data-fk=Einstellungen]'); await p.locator('.window').waitFor(); await tap(p, '.window-tools .icon-btn');
  },
  /** Zusammenziehen, Doppeltipp und Federn: Safari hört auf keine Angabe im Kopf der Seite, nur auf verhinderte Ereignisse. */
  gesten: async (p) => {
    await start(p); await wake(p, HERO); const free = async (where) => { const r = await app(p, () => {
      const out = [], at = [...document.querySelectorAll('.menu-entry,.wordmark,.window-title,.window p,.acc-sheet label,.layer-screen .screen')].filter((e) => e.getClientRects().length && !e.closest('[inert]')).slice(0, 8), send = (e, ev) => !e.dispatchEvent(ev);
      for (const e of at) { for (const t of ['gesturestart', 'gesturechange', 'dblclick']) if (!send(e, new Event(t, { bubbles: true, cancelable: true }))) out.push(`${t} auf ${e.className}`);
        const f = (id, x) => new Touch({ identifier: id, target: e, clientX: x, clientY: 200 }), move = (list) => new TouchEvent('touchmove', { bubbles: true, cancelable: true, touches: list, targetTouches: list, changedTouches: list }); if (!send(e, move([f(1, 100), f(2, 200)]))) out.push(`zwei Finger auf ${e.className}`); }
      return out; }); if (r.length) throw new Error(`${where}: Safari würde zoomen: ${r.slice(0, 3).join(', ')}`); };
    const pull = async (where, sel) => { const b = await p.locator(sel).first().boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; await app(p, () => { window.__free = 0; addEventListener('touchmove', (e) => { if (!e.defaultPrevented) window.__free++; }, { passive: true }); }); await p.finger('touchStart', [{ x, y }]); for (let i = 1; i < 6; i++) { await p.finger('touchMove', [{ x, y: y + i * 12 }]); await sleep(16); } await p.finger('touchEnd', []); if (await app(p, () => window.__free)) throw new Error(`${where}: Die Seite federt mit`); };
    await free('Menü'); await pull('Menü', '.wordmark'); await tap(p, '.menu-entry[data-fk=Wegweiser]'); await free('Wegweiser'); await pull('Wegweiser', '.window-title'); await tap(p, '.window-tools .icon-btn'); await sleep(400); await tap(p, '.acc-door'); await p.locator('.acc-sheet').waitFor(); await free('Anmelden'); await pull('Anmelden', '.acc-sheet .window-title'); await tap(p, '[data-fk=acc-close]');
    if (await app(p, () => visualViewport.scale) !== 1) throw new Error('Seite gezoomt');
  },
  // ---- Störungen über dem Menü
  stoerung: async (p) => {
    await member(p); await app(p, () => { const a = window.__app; a.system.conflict = true; a.emit('system', undefined); }); await p.locator('.sys-veil').waitFor(); await noRing(p, 'Störung');
    const open = await app(p, () => [...document.querySelectorAll('#ui>.layer:not(.layer-system,.layer-toast),#ui>.touch-layer')].filter((e) => !e.inert).map((e) => e.className)); if (open.length) throw new Error(`unter der Störung noch bedienbar: ${open.join(', ')}`);
  },
  stoerungGross: async (p) => { await member(p); await app(p, () => { const a = window.__app; a.updateSettings((s) => { s.uiScale = 1.3; }); a.system.conflict = true; a.emit('system', undefined); }); },
  stoerungUeberFrage: async (p) => {
    await STATES.wanderer(p); await tap(p, '.btn', 'Löschen'); await sleep(300); await app(p, () => { const a = window.__app; a.system.conflict = true; a.emit('system', undefined); }); await sleep(200); await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
    if (!await app(p, () => !!document.activeElement?.closest('.sys-veil'))) throw new Error('Tab erreicht das Störungsfenster nicht'); await app(p, () => { const a = window.__app; a.system.conflict = false; a.emit('system', undefined); }); await sleep(150);
    if (!await app(p, () => !!document.activeElement?.closest('.layer-ask'))) throw new Error('Fokus kehrt nicht zur Rückfrage zurück'); await app(p, () => { const a = window.__app; a.system.conflict = true; a.emit('system', undefined); }); await tap(p, '.sys-veil h3'); // wieder mit dem Finger
  },
};
