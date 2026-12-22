import type { AppApi, AudioApi, InputApi, RenderApi } from '../contracts/app';
/** Minimale Oberfläche zum Entwickeln; Paket „UI & Eingabe“ ersetzt sie vollständig. */
export function mountUI(root: HTMLElement, app: AppApi, _input: InputApi, _render: RenderApi, _audio: AudioApi) {
  const el = document.createElement('div'); el.style.cssText = 'position:absolute;inset:0;font:14px sans-serif;padding:12px'; root.append(el);
  const btn = (t: string, f: () => void) => { const b = document.createElement('button'); b.textContent = t; b.style.pointerEvents = 'auto'; b.onclick = f; el.append(b); };
  const draw = () => { el.innerHTML = ''; if (app.screen === 'title') { btn('Neues Spiel', () => { app.createCharacter('Test', 'guardian'); app.enterHub(); }); btn('Wälder', () => { if (!app.character) app.createCharacter('Test', 'guardian'); app.startExpedition('woods', 'wanderer'); }); } if (app.screen === 'result') btn('Zur Basis', () => app.returnToHub()); if (app.screen === 'game') { const p = document.createElement('pre'); p.id = 'hud'; el.append(p); } };
  app.on('screen', draw); app.on('panel', (p) => { if (p === 'portal') app.startExpedition('woods', 'wanderer'); });
  app.on('frame', () => { const p = document.getElementById('hud'), s = app.session; if (!p || !s) return; const a = s.state.actors.find((x) => x.id === s.localId); p.textContent = a ? `LP ${a.hp | 0}/${a.stats.maxHp | 0}  Ausdauer ${a.stamina | 0}  Gegner ${s.state.run.enemiesLeft}` : ''; });
}
