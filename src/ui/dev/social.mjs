/** Entwicklungsseite fürs Zusammenspiel: `node src/ui/dev/social.mjs [port]`, dann http://…/?lage=viele. Lagen stehen in fakeSocial.ts (STAGES), `__social` und `__app` steuern in der Konsole. */
import { createServer } from 'vite';
import { fakeSocial } from './socialplugin.mjs';
const server = await createServer({ server: { port: +(process.argv[2] ?? 5199), host: true }, plugins: [fakeSocial()] }); await server.listen(); server.printUrls();
