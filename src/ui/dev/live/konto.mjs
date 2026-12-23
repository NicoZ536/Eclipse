/** Konto über die Oberfläche: registrieren, Code aufbewahren, abmelden, falsches Passwort, wieder anmelden, neu laden. */
import { PASSWORD, leaks, wait } from './kit.mjs';

export default async function konto(t) {
  const a = await t.device('Astra'); let code = ''; await a.shot('titel');
  await a.tap('.acc-door'); await a.shot('blatt'); await a.tap(['.acc-sheet .tab', 'Registrieren']);
  await a.type('.acc-sheet input[name="username"]', 'As'); await a.tap('.acc-submit'); await a.expectVisible('.acc-error:not([hidden])'); await a.shot('name-zu-kurz'); t.ok('Zu kurzer Name wird im Feld erklärt');
  await a.signIn('Astra', { fresh: true, seen: async (c) => { code = c; if (!/^([A-Z0-9]{5}-){3}[A-Z0-9]{5}$/.test(c)) t.flaw('Der Code hat nicht vier Gruppen zu fünf Zeichen'); await a.expectVisible('Dieser Code erscheint nur jetzt.'); await a.shot('code'); const at = await leaks(a, [c]); if (at.length) t.flaw(`Wiederherstellungscode liegt offen: ${at.join(', ')}`); } });
  await a.signedIn(); await a.shot('angemeldet'); t.ok('Registriert, Code gezeigt und bestätigt');

  await a.tap('Neues Spiel'); await a.screen('create'); await a.tap('Erstellen'); await a.world('hub', 1); await a.tap('.hud-btn[data-id="menu"]'); await a.shot('rast'); await a.tap('[data-fk="rest-leave"]'); await a.expectVisible('Zum Titel zurück?'); await a.shot('zum-titel'); await a.tap(['.layer-ask .btn', 'Zum Titel']); await a.screen('title'); await a.signedIn(); t.ok('Wanderer geweckt und im Konto gesichert');

  await a.tap('.acc-door'); await a.expectVisible('.acc-head'); await a.until(() => !document.querySelector('.acc-page')?.textContent.includes('Wird gelesen')); await a.shot('konto'); await a.tap('Abmelden'); await a.until(() => window.__app.account.state.status === 'guest'); await wait(300); if (await a.has('.layer-panel .window')) await a.tap('Schließen'); await a.shot('abgemeldet'); t.ok('Abgemeldet, der Titel zeigt den Gast');

  await a.signIn('Astra', { password: 'ganz-falsches-wort' }); await a.until(() => [...document.querySelectorAll('.acc-sheet .acc-note, .acc-sheet .acc-error:not([hidden])')].some((e) => e.textContent.trim())); await a.shot('falsches-passwort'); t.ok('Falsches Passwort wird abgewiesen');
  await a.type('.acc-sheet input[name="password"]', PASSWORD); await a.tap('.acc-submit'); await a.signedIn(); await a.until(() => window.__app.profile.characters.length === 1); await a.shot('wieder-da'); t.ok('Angemeldet, der Wanderer ist wieder da');

  await a.reload(); await a.signedIn(); const at = await leaks(a, [PASSWORD, 'ganz-falsches-wort', code]); if (at.length) t.flaw(`Geheimes liegt offen: ${at.join(', ')}`); t.ok('Nach dem Neuladen noch angemeldet, nichts Geheimes liegen geblieben');
}
