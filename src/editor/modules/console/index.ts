import type { EditorModule } from '../../core/module';
import { ownCommands, spareCommands } from './commands';
import type { ConsolePart } from './game';
import { shellOf } from './shell';
import { focusInput, mountConsole } from './view';
import './console.css';

/** Konsole: Befehle eingeben, Meldungen von Editor, Spiel und Browser lesen. Sie führt nur angemeldete Befehle aus. */
export default { id: 'console', title: 'Konsole', setup(ctx) {
  const shell = shellOf(ctx); let fault = { text: '', at: 0 };
  ctx.game.on('fault', (f) => { fault = { text: f.message, at: Date.now() }; });
  ctx.game.bus.on('ready', (kit) => {
    kit.part<ConsolePart>('console').listen((l) => {
      // Fehler des Spielrahmens kommen schon als Meldung „Spiel“ mit Stapel an.
      if (l.level === 'error' && Date.now() - fault.at < 200 && fault.text.includes(l.text)) return;
      shell.log(l.level, l.text, 'Browser', l.stack);
    });
  });
  // Erst wenn alle Module da sind, steht fest, welche Befehle noch niemand anbietet.
  queueMicrotask(() => { for (const c of spareCommands(ctx)) if (!ctx.commands.get(c.id)) ctx.commands.add(c); });
  return {
    commands: [...ownCommands(ctx, shell), { id: 'console.open', title: 'Konsole öffnen', group: 'Konsole', key: 'Ctrl+Shift+K', always: true, run: () => { ctx.dock.open('console'); setTimeout(() => focusInput()); } }],
    panels: [{ id: 'console', title: 'Konsole', icon: 'console', group: 'analyse', home: 'bottom', min: { w: 240, h: 120 }, mount: (host, view) => mountConsole(ctx, shell, host, view) }],
  };
} } satisfies EditorModule;
