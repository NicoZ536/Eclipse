// Spielt ein Projekt des Editors ins Spiel ein:
//   npm run editor:einspielen <datei.eclipse.json>            prüfen und schreiben
//   npm run editor:einspielen -- <datei> --trocken            nur zeigen, was sich änderte
//   npm run editor:einspielen -- --leeren [--trocken]         eingespielten Inhalt zurücknehmen
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), /** Anderer Zielordner, nur für Tests */ target = process.env.EINSPIELEN_ZIEL ? resolve(process.env.EINSPIELEN_ZIEL) : root;
// Über Vite, denn die Prüfung lädt die echten Spielregeln.
const vite = await createServer({ root, configFile: join(root, 'vite.config.ts'), logLevel: 'error', appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
let code = 1;
try { const { einspielen } = await vite.ssrLoadModule('/tools/einspielen/run.ts'); code = await einspielen(process.argv.slice(2), target, { say: (l) => console.log(l), fault: (l) => console.error(l) }); }
catch (e) { console.error(e instanceof Error ? e.message : e); } finally { await vite.close(); }
process.exit(code);
