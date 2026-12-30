/** Helfer von `charts.ts`: Karten abseits des Hauptfadens (./chartsWork), samt eingespieltem Inhalt des Editors, damit sie überall gleich sind. */
import '../pack/content/maps';
import './chartsWork';

/**
 * Gibt es eine veröffentlichte Fassung, ist ihre Regelfassung die erste Nachricht. Alles Weitere wartet, bis sie gilt. Scheitert das, meldet sich der Helfer als ausgefallen
 * und die Seite baut die Karten selbst: Still eine andere zu liefern als der Spielserver wäre schlimmer.
 */
const port = self as unknown as { onmessage: ((e: MessageEvent) => void) | null }, work = port.onmessage!; let wait: MessageEvent[] | null = null;
port.onmessage = (e: MessageEvent<{ inhalt?: Record<string, object> }>) => {
  if (wait) { wait.push(e); return; } if (!e.data || !('inhalt' in e.data)) return work.call(self, e); wait = [];
  void import('../pack/release/rules').then(({ useRules }) => { useRules(e.data.inhalt!); const l = wait!; wait = null; for (const m of l) port.onmessage!(m); }).catch((x: unknown) => { setTimeout(() => { throw x; }); });
};
