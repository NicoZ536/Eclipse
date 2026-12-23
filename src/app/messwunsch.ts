/** Will jemand das Messblatt (messen.ts)? Eigene Datei, damit es selbst nur bei Bedarf lädt. */
const KEY = 'rd-messen';
/** Gewünscht? Gilt bis zum Schließen des Tabs, denn eine Einladung oder ein Neustart ändert die Adresse. */
export function wanted(search = location.search, box: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null = store()): boolean {
  const v = new URLSearchParams(search).get('messen'); try { if (v === 'aus') { box?.removeItem(KEY); return false; } if (v !== null) box?.setItem(KEY, '1'); return v !== null || box?.getItem(KEY) === '1'; } catch { return v !== null; }
}
function store(): Storage | null { try { return sessionStorage; } catch { return null; } }
