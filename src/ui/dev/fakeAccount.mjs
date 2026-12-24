/**
 * Nachgestelltes Konto (AccountApi) im Speicher: Entwicklung, Szenen, Tests. Kein Netz, keine Ablage.
 * const api = createFakeAccount({ latency: 200 }); api.ctl.fail.login = { code: 'too_many_requests', retryAfter: 30 };
 * Im Browser: (await import('/src/ui/dev/fakeAccount.mjs')).install(__app, { status: 'active' })
 */
const TEXT = {
  offline: 'Der Spielserver antwortet nicht. Dein Stand bleibt auf diesem Gerät.', too_many_requests: 'Zu viele Versuche. Warte, bis die Glut sich beruhigt hat.', wrong_credentials: 'Name oder Passwort stimmen nicht.', name_taken: 'Diesen Namen gibt es schon.',
  name_invalid: 'Dieser Name ist nicht erlaubt.', password_weak: 'Dieses Passwort errät jeder. Wähle ein anderes.', busy: 'Gerade melden sich viele an. Versuche es gleich noch einmal.', registration_closed: 'Zurzeit kann man keine neuen Konten anlegen.', unauthorized: 'Deine Anmeldung ist abgelaufen.', internal: 'Der Server hat sich verschluckt. Vorgang 7F3A.', save_conflict: 'Inzwischen liegt ein neuerer Stand im Konto.', not_found: 'Diese Fassung gibt es nicht mehr.',
};
const DAY = 864e5, ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', fold = (n) => n.normalize('NFC').toLowerCase().replace(/ß/g, 'ss');
export const SAVES = {
  phone: (now) => ({ rev: null, savedAt: now - 7 * 60e3, device: 'iPhone, Safari', characters: [{ name: 'Torvald', classId: 'guardian', level: 14 }, { name: 'Nyx', classId: 'shade', level: 9 }], playTime: 31500, regions: 3 }),
  desk: (now) => ({ rev: 41, savedAt: now - 26 * 36e5, device: 'Windows, Firefox', characters: [{ name: 'Torvald', classId: 'guardian', level: 12 }, { name: 'Elowen', classId: 'arcanist', level: 17 }, { name: 'Morwen', classId: 'soulcaller', level: 3 }], playTime: 58200, regions: 4 }),
  full: (now) => ({ rev: 77, savedAt: now - 3 * DAY, device: 'iPad, Safari', characters: ['guardian', 'shade', 'arcanist', 'soulcaller', 'guardian', 'shade'].map((classId, i) => ({ name: ['Torvald', 'Nyx', 'Elowen', 'Morwen', 'Brannwen-Isolde', 'Corvo'][i], classId, level: 30 - i * 4 })), playTime: 412000, regions: 7 }),
};

export function createFakeAccount(o = {}) {
  const now = o.now ?? (() => Date.now()), accounts = new Map(), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let user = null, revs = 100, seed = 7;
  const state = { status: 'guest', name: null, registration: true, sync: 'saved', syncedAt: 0, choice: null, ...o.state };
  const ctl = {
    /** Millisekunden je Anfrage */ latency: o.latency ?? 0, /** erzwungener Fehler je Vorgang: 'code' oder { code, retryAfter, message, times } */ fail: {}, /** gilt für alles */ failAll: null,
    /** Stand ohne Konto auf diesem Gerät */ guest: o.guest === undefined ? SAVES.phone(now()) : o.guest, /** nicht hochgeladen */ dirty: false, /** Protokoll der Vorgänge, ohne Eingaben */ log: [], accounts,
    onChange: o.onChange ?? (() => {}), set(patch) { Object.assign(state, patch); ctl.onChange(); },
    add(name, password, extra = {}) { const a = { name, password, code: code(), save: null, versions: [], devices: [{ id: 'd1', label: 'iPhone, Safari', createdAt: now() - 9 * DAY, lastSeen: now(), current: true }], ...extra }; accounts.set(fold(name), a); return a; },
    enter(name) { user = accounts.get(fold(name)); Object.assign(state, { status: 'active', name: user.name, sync: 'saved', syncedAt: now() - 2 * 60e3 }); ctl.onChange(); return user; },
  };
  const code = () => { let c = ''; for (let i = 0; i < 20; i++) { seed = (seed * 48271) % 2147483647; c += ALPHABET[seed % 32]; } return c.match(/.{5}/g).join('-'); };
  const bad = (c, extra) => ({ ok: false, code: c, message: TEXT[c] ?? TEXT.internal, ...extra });
  /** Jeder Vorgang läuft hier durch: warten, erzwungenen Fehler liefern oder ausführen. */
  const run = (action, fn, open = false) => async (...args) => {
    ctl.log.push(action); if (ctl.latency) await wait(ctl.latency); else await null;
    const f = ctl.fail[action] ?? ctl.failAll; if (f) { const x = typeof f === 'string' ? { code: f } : { ...f }; if (typeof f === 'object' && f.times !== undefined && --f.times <= 0) { if (ctl.fail[action]) delete ctl.fail[action]; else ctl.failAll = null; } delete x.times; return bad(x.code, x); }
    if (!open && !user) return bad('unauthorized'); const r = fn(...args); ctl.onChange(); return r;
  };
  const enter = (a) => { user = a; Object.assign(state, { status: 'active', name: a.name, sync: 'saved', syncedAt: a.save ? a.save.savedAt : 0, choice: null }); if (ctl.guest?.characters.length && !a.asked) { a.asked = true; state.choice = { kind: 'adopt', local: ctl.guest, server: a.save }; } };
  const leave = () => { user = null; Object.assign(state, { status: 'guest', name: null, sync: 'offline', syncedAt: 0, choice: null }); };
  const store = (b, source) => { if (user.save) user.versions.push({ ...user.save, source: user.save.source ?? 'client', current: false }); user.save = { ...b, rev: ++revs, source }; Object.assign(state, { sync: 'saved', syncedAt: now() }); };
  return {
    state, ctl,
    register: run('register', (name, password) => { if (!state.registration) return bad('registration_closed'); if (accounts.has(fold(name))) return bad('name_taken'); if (/^(passwort|12345678|password)/i.test(password)) return bad('password_weak'); const a = ctl.add(name, password); enter(a); return { ok: true, recoveryCode: a.code }; }, true),
    login: run('login', (name, password) => { const a = accounts.get(fold(name)); if (!a || a.password !== password) return bad('wrong_credentials'); enter(a); return { ok: true }; }, true),
    recover: run('recover', (name, given, password) => { const a = accounts.get(fold(name)), flat = (c) => c.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!a || flat(a.code) !== flat(given)) return bad('wrong_credentials', { message: 'Name oder Code stimmen nicht.' }); a.password = password; a.code = code(); a.devices = a.devices.filter((d) => d.current); enter(a); return { ok: true, recoveryCode: a.code }; }, true),
    logout: async (force) => { if (force) { ctl.log.push('logout!'); leave(); ctl.onChange(); return { ok: true }; } return run('logout', () => { if (ctl.dirty) return bad('offline'); leave(); return { ok: true }; })(); },
    playAsGuest: run('playAsGuest', () => { if (state.status !== 'expired') return bad('invalid_request'); leave(); return { ok: true }; }, true),
    logoutAll: run('logoutAll', () => { const n = user.devices.length; user.devices = user.devices.filter((d) => d.current); return { ok: true, ended: n - user.devices.length }; }),
    changePassword: run('changePassword', (current, next) => { if (current !== user.password) return bad('wrong_credentials', { message: 'Das ist nicht dein bisheriges Passwort.' }); user.password = next; user.devices = user.devices.filter((d) => d.current); return { ok: true }; }),
    unseenRuns: async () => [], seenRuns: async () => {},
    newRecoveryCode: run('newRecoveryCode', (password) => { if (password !== user.password) return bad('wrong_credentials', { message: 'Das Passwort stimmt nicht.' }); user.code = code(); return { ok: true, recoveryCode: user.code }; }),
    deleteAccount: run('deleteAccount', (password) => { if (password !== user.password) return bad('wrong_credentials', { message: 'Das Passwort stimmt nicht.' }); accounts.delete(fold(user.name)); leave(); return { ok: true }; }),
    devices: run('devices', () => ({ ok: true, devices: user.devices.map((d) => ({ ...d })) })),
    choose: run('choose', (pick) => { const c = state.choice; if (!c) return bad('not_found'); if (pick === 'later' && c.kind === 'conflict') return bad('invalid_request'); if (pick === 'local') store(c.local, c.kind === 'conflict' ? 'resolve' : 'adopt'); else if (c.kind === 'conflict') { user.versions.push({ ...c.local, rev: ++revs, source: 'conflict', current: false }); Object.assign(state, { sync: 'saved', syncedAt: now() }); } state.choice = null; return { ok: true }; }),
    offerLocal: () => { if (state.choice) return state.choice.kind !== 'conflict'; if (!user || !ctl.guest?.characters.length) return false; state.choice = { kind: 'adopt', local: ctl.guest, server: user.save }; ctl.onChange(); return true; },
    syncNow: run('syncNow', () => { ctl.dirty = false; Object.assign(state, { sync: 'saved', syncedAt: now() }); return { ok: true }; }),
    versions: run('versions', () => ({ ok: true, versions: [...(user.save ? [{ source: 'client', ...user.save, current: true }] : []), ...user.versions] })),
    restoreVersion: run('restoreVersion', (rev) => { const v = user.versions.find((x) => x.rev === rev); if (!v) return bad('not_found'); store({ ...v, savedAt: now() }, 'restore'); return { ok: true }; }),
  };
}
/** Konto „Astra“ mit Passwort „mondlicht“, mehreren Geräten und älteren Fassungen */
export function fillFake(api) {
  const now = Date.now(), base = SAVES.desk(now);
  return api.ctl.add('Astra', 'mondlicht', {
    asked: true, save: { ...base, savedAt: now - 2 * 60e3, device: 'iPhone, Safari' },
    versions: [{ ...base, rev: 40, savedAt: now - 70 * 60e3, source: 'run', current: false }, { ...base, rev: 33, savedAt: now - 27 * 36e5, characters: base.characters.slice(0, 2), source: 'client', current: false }, { ...SAVES.phone(now), rev: 21, savedAt: now - 8 * DAY, source: 'conflict', current: false }],
    devices: [{ id: 'a', label: 'iPhone, Safari', createdAt: now - 40 * DAY, lastSeen: now, current: true }, { id: 'b', label: 'Windows, Firefox', createdAt: now - 30 * DAY, lastSeen: now - 26 * 36e5, current: false }, { id: 'c', label: 'iPad, Safari', createdAt: now - 12 * DAY, lastSeen: now - 4 * DAY, current: false }],
  });
}
/** Ersetzt das Konto einer laufenden App (nur Entwicklung). */
export function install(app, state = {}, options = {}) {
  const api = createFakeAccount({ ...options, onChange: () => app.emit('account', undefined) }); fillFake(api); const real = app.account; for (const k of ['setRoom', 'check', 'ready', 'unseenRuns', 'seenRuns', 'knows']) api[k] ??= real[k]?.bind(real); /* was nur das Spiel braucht */ app.account = api; if (state.status === 'active') api.ctl.enter('Astra'); api.ctl.set(state); return api;
}
