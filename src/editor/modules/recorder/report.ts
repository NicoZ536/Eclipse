import { type TapeFile, KINDS, timeText } from './tape';

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** Fehlerbericht als eine einzige Datei: im Browser lesbar und zugleich im Recorder wieder ladbar. */
export function reportHtml(f: TapeFile): string {
  const o = f.origin, mark = f.marks[f.marks.length - 1], last = f.events.filter((e) => e.k !== 'anim').slice(-60), row = (a: string, b: unknown) => `<tr><th>${esc(a)}</th><td>${esc(b)}</td></tr>`;
  const place = o.start.place === 'run' ? `${f.place} (Schwierigkeit ${o.spec.difficulty}, Startwert ${o.spec.seed}${o.spec.quest ? `, Auftrag ${o.spec.quest.id}` : ''})` : f.place;
  // Kein „<“ im Datenteil: Es könnte das Skript vorzeitig beenden.
  return `<!doctype html><html lang="de"><meta charset="utf-8"><title>${esc(f.name)}</title><style>body{font:15px/1.5 system-ui,sans-serif;max-width:900px;margin:24px auto;padding:0 16px;color:#222}h1{font-size:22px}h2{font-size:17px;margin-top:28px}img{max-width:100%;border-radius:6px}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:3px 10px 3px 0;vertical-align:top;border-bottom:1px solid #ddd;font-weight:400}th{color:#666;white-space:nowrap}pre{white-space:pre-wrap;background:#f4f2ee;padding:10px;border-radius:6px}.fault td{color:#b3261e}</style>
<h1>${esc(f.name)}</h1>${f.note ? `<p>${esc(f.note)}</p>` : ''}${f.picture ? `<img alt="Bild der Szene" src="${esc(f.picture)}">` : ''}
<h2>Umstände</h2><table>${row('Ort', place)}${row('Held', `${o.hero.name}, ${o.hero.cls}, Level ${o.hero.level}`)}${row('Dauer', `${timeText(f.ticks)} min, davon ab ${timeText(f.from)} genau aufgezeichnet`)}${row('Aufgenommen', new Date(f.made.at).toLocaleString('de-DE'))}${row('Fassung', f.made.build)}${row('Browser', f.made.browser)}${row('Bildschirm', f.made.screen)}${row('Grafik', f.made.gpu)}</table>
${mark ? `<h2>Fehler bei ${timeText(mark.t)}</h2><pre>${esc(mark.text)}${mark.stack ? `\n\n${esc(mark.stack)}` : ''}</pre>` : ''}
<h2>Letzte Meldungen</h2><table>${(f.logs ?? []).slice(-40).map((l) => `<tr class="${l.level === 'error' ? 'fault' : ''}"><th>${new Date(l.at).toLocaleTimeString('de-DE')}</th><td>${esc(l.from)}</td><td>${esc(l.text)}${l.count > 1 ? ` (${l.count}×)` : ''}</td></tr>`).join('') || '<tr><td>keine</td></tr>'}</table>
<h2>Letzte Ereignisse</h2><table>${last.map((e) => `<tr class="${e.k === 'fault' ? 'fault' : ''}"><th>${timeText(e.t)}</th><td>${KINDS[e.k]}</td><td>${esc(e.text)}</td></tr>`).join('')}</table>
<p>Zum Nachspielen: im Debugging-Modus das Fenster „Aufzeichnung“ öffnen, „Aus Datei laden“ und diese Datei wählen.</p>
<script type="application/json" id="eclipse-recording">${JSON.stringify(f).replace(/</g, '\\u003c')}</script></html>`;
}
/** Liest eine Aufzeichnung aus einer Datei: reine Daten oder ein Fehlerbericht. */
export function readFile(text: string): unknown {
  const json = /<script type="application\/json" id="eclipse-recording">([\s\S]*?)<\/script>/.exec(text)?.[1] ?? text; try { return JSON.parse(json); } catch { throw new Error('Diese Datei enthält keine lesbare Aufzeichnung.'); }
}
