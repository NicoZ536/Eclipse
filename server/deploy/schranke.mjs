// Wird vor dem Dienst geladen (bin/start) und nimmt ihm, was er nur beim Start braucht. Nötig, weil Nodes --permission allein Lücken lässt:
//  - Ein Arbeitsfaden mit leerem execArgv läuft ganz ohne Beschränkung und könnte Programme starten und das Heimverzeichnis lesen.
//  - --allow-net erlaubt auch örtliche Sockel, darunter den D-Bus des Nutzers; darüber startet systemd Programme außerhalb aller Grenzen.
// Der Dienst braucht genau einen Arbeitsfaden (den Helfer) und stellt nach dem Start keine Verbindung mehr her, er nimmt nur an.
// Abgegebene Rechte bekommt der Prozess nie zurück; geprüft wird in Node selbst, nicht hier.
import net from 'node:net';
import threads from 'node:worker_threads';
import { syncBuiltinESMExports } from 'node:module';

const rights = process.permission, drop = (scope) => rights.drop(scope);
if (!rights?.drop) console.error('Hinweis: Dieses Node kann Rechte nicht abgeben. Mit dem mitgelieferten Node ist der Dienst besser abgeschirmt.');
else if (!threads.isMainThread) { drop('worker'); drop('net'); } // Der Helfer kennt nur Datenbank und Dateien
else {
  const { Worker } = threads, { listen } = net.Server.prototype;
  threads.Worker = class extends Worker { constructor(file, options = {}) { super(file, { ...options, execArgv: undefined, env: undefined }); threads.Worker = Worker; syncBuiltinESMExports(); drop('worker'); } };
  // Der Steuersockel wird als Letztes geöffnet, danach ist der Start abgeschlossen
  net.Server.prototype.listen = function (...a) { if (typeof a[0] === 'string') this.once('listening', () => { net.Server.prototype.listen = listen; drop('net'); }); return listen.apply(this, a); };
  syncBuiltinESMExports();
}
