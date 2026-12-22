export type Place = { kind: 'path'; path: string; query: URLSearchParams } | { kind: 'redirect'; to: string } | { kind: 'bad' };
/**
 * Ordnet eine Anfrage dem Unterpfad zu. Der Webserver davor darf den Unterpfad mitgeben oder abschneiden, beides führt zum selben Ergebnis.
 * `/Eclipse` ohne Schrägstrich und jede andere Schreibweise leiten um; der Suchteil (Einladung) bleibt.
 */
export function locate(url: string | undefined, base: string): Place {
  const raw = url ?? '/', cut = raw.indexOf('?'), search = cut < 0 ? '' : raw.slice(cut); let path: string; try { path = decodeURIComponent(cut < 0 ? raw : raw.slice(0, cut)); } catch { return { kind: 'bad' }; }
  if (!path.startsWith('/') || /[\0-\x1f\\]/.test(path) || path.split('/').some((p) => p === '..' || p === '.')) return { kind: 'bad' };
  if (base !== '/') {
    const name = base.slice(0, -1), low = path.toLowerCase(), hit = low === name.toLowerCase() || low.startsWith(base.toLowerCase());
    if (hit && !path.startsWith(base)) return { kind: 'redirect', to: base + path.slice(base.length).split('/').map(encodeURIComponent).join('/') + search.replace(/[\r\n]/g, '') }; if (hit) path = path.slice(name.length);
  }
  return { kind: 'path', path: path.slice(1), query: new URLSearchParams(search) };
}
