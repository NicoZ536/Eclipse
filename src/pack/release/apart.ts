/**
 * Muss als Erstes geladen werden. Auf der Seite einer Testfassung bekommt das Spiel einen eigenen Namensraum im Browserspeicher: Stände, Merkzettel und Vorlieben des echten Spiels liegen unter derselben Adresse und blieben sonst nicht unberührt.
 * Auf jeder anderen Seite geschieht hier nichts.
 */
import { scoped } from '../../core/scoped';
import { pageMark } from './mark';

const FRONT = 'eclipse-test-', ROOM = 1_500_000;
export function apart(w: Window & typeof globalThis, token: string): void {
  const prefix = `${FRONT}${token}:`;
  for (const name of ['localStorage', 'sessionStorage'] as const) {
    let store: Storage | null = null; try { const real = w[name]; for (const k of Array.from({ length: real.length }, (_, i) => real.key(i))) if (k?.startsWith(FRONT) && !k.startsWith(prefix)) real.removeItem(k); /* Reste früherer Tests */ store = scoped(real, prefix, ROOM); } catch { /* gesperrt */ }
    Object.defineProperty(w, name, { configurable: true, get: () => { if (!store) throw new DOMException('Kein Speicher', 'SecurityError'); return store; } });
  }
  let db: IDBFactory | undefined; try { db = w.indexedDB; } catch { /* gesperrt */ } if (!db) return; const real = db;
  Object.defineProperty(w, 'indexedDB', { configurable: true, value: { open: (n: string, v?: number) => real.open(prefix + n, v), deleteDatabase: (n: string) => real.deleteDatabase(prefix + n), cmp: real.cmp.bind(real) } });
  void real.databases?.().then((l) => { for (const { name } of l) if (name?.startsWith(FRONT) && !name.startsWith(prefix)) real.deleteDatabase(name); }).catch(() => {});
}
const probe = pageMark()?.probe; if (probe) apart(window, probe);
/** Band am Rand: Wer hier spielt, soll es nie mit dem echten Spiel verwechseln. */
export function probeRibbon(root: HTMLElement): void {
  const el = root.ownerDocument.createElement('div'); el.textContent = 'Testfassung · eigener Spielstand'; el.id = 'eclipse-testfassung'; el.setAttribute('role', 'note');
  el.style.cssText = 'position:fixed;z-index:60;left:50%;bottom:0;transform:translateX(-50%);padding:2px 12px;font:600 11px/1.6 system-ui;letter-spacing:.04em;color:#1c1626;background:#f0c674;border-radius:6px 6px 0 0;pointer-events:none;opacity:.85'; root.append(el);
}
