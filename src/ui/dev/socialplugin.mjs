/**
 * Setzt beim Entwickeln den steuerbaren Nachbau (fakeSocial.ts) an die Stelle von `app.social`. Wirkt nur im Dienst von Vite, der ausgelieferte Bau kennt ihn nicht.
 * `window.__social` steuert ihn; die Anfangslage nennt `?lage=viele`.
 */
export const fakeSocial = () => ({ name: 'nachbau-social', apply: 'serve', enforce: 'pre', transform(code, id) {
  if (!id.split('?')[0].endsWith('/src/ui/UI.ts')) return null; const at = 'new UiShell(root, app,'; if (!code.includes(at)) throw new Error('UI.ts: Stelle für den Nachbau fehlt');
  return { code: `import { behind as __behind, makeSocial as __makeSocial } from './dev/fakeSocial';\n${code.replace(at, `Object.defineProperty(app, 'social', { configurable: true, value: __behind(app.social, (window.__social = __makeSocial(new URLSearchParams(location.search).get('lage') ?? 'leer'))) }); app.line.start = () => {}; /* die echte Leitung wählt hier nie */ ${at}`)}`, map: null };
} });
