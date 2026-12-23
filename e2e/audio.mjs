/**
 * Messstand für den Klang: node e2e/audio.mjs [szenen|<Szene>|treffer|musik|töne|speicher|pegel|absenken|boden|hall|verdichter|--handy|--zufall=2] …   ohne Angabe alles, einige Minuten.
 * Spielt echte Kämpfe der Simulation durch das Mischpult (OfflineAudioContext) und prüft die Abnahme aus docs/SOUNDDESIGN.md, 10.
 * Chromium, nicht Safari: Dort können die Verdichter etwas anders arbeiten. Kein Ersatz für Ohren.
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const args = process.argv.slice(2), phone = args.includes('--handy'), seed = +(args.find((a) => a.startsWith('--zufall='))?.slice(9) ?? 1), what = args.filter((a) => !a.startsWith('--')), on = (n) => !what.length || what.includes(n), server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen();
/** So weit darf ein Laut höchstens unter allem Übrigen liegen, dB */ const UNDER = -5; /** So viel tritt die Welt zurück, solange ich am Boden liege, dB */ const LOWER = [6, 11]; let bad = 0; const check = (ok, text) => { if (!ok) bad++; console.log(ok ? '✓' : '✗', text); };
const browser = await chromium.launch();
try {
  const p = await browser.newPage(), url = `http://127.0.0.1:${server.httpServer.address().port}/`; p.on('pageerror', (e) => check(false, e.message)); await p.route(url, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' })); await p.goto(url);
  const run = (fn, ...args) => p.evaluate(async ([f, a]) => (await import('/e2e/audio.lab.ts'))[f](...a), [fn, args]);
  if (on('verdichter')) for (const [n, [got, set]] of Object.entries(await run('makeup'))) check(Math.abs(got - set) < 0.1, `${n}: Eigenverstärkung ${got} dB, zurückgenommen ${set} dB`);
  if (on('absenken')) {
    const rows = await run('ducks'), off = Math.max(...rows.map((r) => Math.abs(r.got - r.want))), late = Math.max(...rows.map((r) => Math.max(Math.abs(r.reach), Math.abs(r.back)))); check(off <= 0.5 && late <= 20 && rows.every((r) => r.got >= -14.01), `Absenktabelle: ${rows.length} Werte, größte Abweichung ${off.toFixed(2)} dB, ${late.toFixed(1)} ms`);
  }
  if (on('boden')) for (const [name, rows] of Object.entries(Object.groupBy(await run('fallen', phone), (r) => r.place))) { /* Die Obergrenze gilt für die Summe und die Musik. Weltgrund und Fremdes allein bestehen teils fast nur aus Höhen, die nimmt der Tiefpass (1,2 kHz) mit Absicht: dort zählt nur die Untergrenze. */
    check(rows.every((r) => r.deeper >= LOWER[0] && (r.deeper <= LOWER[1] || r.what === 'Welt' || r.what === 'Fremdes')), `Am Boden, ${name}: ${rows.map((r) => `${r.what} −${r.deeper}`).join(' · ')} dB gegen das Stehen (alles und Musik ${LOWER.join(' bis ')}, einzeln mindestens ${LOWER[0]})`); check(rows.every((r) => r.back <= 1), `   nach dem Aufstehen zurück in ${rows.map((r) => r.back.toFixed(2)).join(' · ')} s (höchstens 1)`); }
  if (on('hall')) for (const r of await run('halls')) { /* Tiefe Bänder streuen auf einem kurzen Kanal um rund 10 %, da entscheidet das Rauschen mit. */ const ok = r.off.every((v, k) => Math.abs(v) <= (r.mono && k < 2 ? 25 : 10)); check(ok && r.corr >= -0.05 && r.corr <= 0.3, `${r.room}${r.mono ? ' (Handy)' : ''}: Nachhall ${r.off.join(' ')} % am Soll${r.mono ? ` (gekürzt um ${r.cut.join(' ')} %)` : ''} · Kanäle ${r.corr} · ${r.mb} MiB · ${r.ms} ms`); }
  if (on('pegel')) {
    const rows = []; for (let i = 0; i < 6; i++) rows.push(...(await run('levels', i, 6))); const loud = (r) => r.raw > -8, off = (r) => (loud(r) ? r.off > 1.5 || r.off < -4.5 : Math.abs(r.off) > 1.5), far = rows.filter(off), held = rows.filter((r) => loud(r) && r.off < -1.5);
    check(!far.length, `${rows.length} Fassungen einzeln auf ±1,5 dB am Ziel, ${far.length} Ausreißer ${far.map((r) => `${r.name}/${r.take} ${r.off}`).join(', ')}`); console.log(`  ${held.length} sehr laute hält die Verdichtung 1,5 bis ${-Math.min(...held.map((r) => r.off))} dB unter dem Ziel: ${[...new Set(held.map((r) => r.name))].join(' ')}`); check(rows.every((r) => r.peak <= -1), `höchste Spitze einzeln ${Math.max(...rows.map((r) => r.peak))} dBTP`);
  }
  if (on('treffer')) {
    const s = await run('strikes'), a = s.leicht.short, up = [s.schwer.short - a, s['tödlich'].short - a], gap = -24.4 + 40 * Math.log10(0.8 / 0.7) - s.leicht.long;
    check(Math.abs(a + 20) <= 2.5, `leichter Treffer mit allen Schichten ${a} LUFS (Ziel −20)`); check(up[0] >= 2.5 && up[1] >= 2.5, `schwer +${up[0].toFixed(1)} dB, tödlich +${up[1].toFixed(1)} dB darüber`);
    /* Ein einzelner Treffer steht allein; im Kampf fallen rund 20 Klänge je Sekunde, dort zählt der Abstand in den Szenen (höchstens 7,5 dB) */ check(Math.abs(gap) <= 6, `Kampfmusik (−24,4 LUFS, siehe „musik“) bei gleichem Regler ${gap >= 0 ? '+' : ''}${gap.toFixed(1)} dB gegen den leichten Treffer (400 ms)`);
  }
  if (on('musik')) for (const [name, { all, parts, want, off }] of Object.entries(await run('tracks'))) check(Math.abs(all - want) <= off, `Musik ${name}: ${all} LUFS über die ganze Schleife (Ziel ${want} ± ${off}), je 20 s ${parts[0]} bis ${parts[1]}`);
  if (on('töne')) { const rows = await run('tuning'), top = rows.reduce((x, y) => (y.cents > x.cents ? y : x)); check(top.cents <= 10, `${rows.length} eingestimmte Töne, höchstens ${top.cents} Cent daneben (${top.name} in ${top.key}), höchstens ${Math.max(...rows.map((r) => Math.abs(r.semis)))} Halbtöne verschoben`); }
  if (on('speicher')) { const { worstLoad } = await server.ssrLoadModule('/tests/audio.memory.ts'), l = worstLoad(), mb = (l.all + 16) * 1.048576; check(mb <= 56, `Speicher im teuersten Fall ${l.all.toFixed(1)} MiB Klänge (${l.place}) + 16 MiB für Hall, Stimme, Musik = ${mb.toFixed(1)} MB: ${Object.entries(l.posts).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}`); }
  if (on('szenen') || what.some((w) => w.includes('_') || /\d/.test(w))) {
    const all = await p.evaluate(async () => Object.keys((await import('/tests/audio.scene.ts')).SCENES)), names = on('szenen') ? all : all.filter((n) => what.includes(n)), sum = {};
    for (const n of names) {
      const r = await run('scene', n, undefined, phone, seed); for (const [k, v] of Object.entries(r.lift)) (sum[k] ??= []).push(v);
      check(r.peak <= -1 && !r.missing.length, `${n}: Spitze ${r.peak} dBTP (vor dem Begrenzer ${r.before}), im Mittel ${r.loud} LUFS, ${r.ms} ms je Bild, höchstens ${r.msMax} ${r.missing.join(' ')}`);
      check(r.starts <= 25 && !r.mute && !r.stolen.length && !r.unsaid.length, `   ${r.starts} Anschläge/s · ${r.mute} von ${r.hits} eigenen Treffern stumm · ${r.stolen.length} vor 80 ms verdrängt ${r.stolen.slice(0, 5).join(' ')} · ${r.unsaid.length} von ${r.casts} Bossangriffen ohne Ansage ${r.unsaid.join(' ')}`);
      /* Das Ziel gilt im Stehen: Am Boden weicht die Welt mit Absicht, und wer liegt, schlägt nicht. */ check(Math.abs(r.standing.all + 18) <= 2 && (!n.startsWith('boss_') || r.music >= -25.5), `   Gesamt, solange ich stehe, ${r.standing.all} LUFS (Ziel −18 ± 2), über alles ${r.loud}${n.startsWith('boss_') ? ` · Bossmusik samt Absenkung ${r.music} LUFS (mindestens −25,5)` : ''}`); if (r.lying) check(r.lying.deeper >= LOWER[0] && r.lying.deeper <= LOWER[1], `   ${r.lying.seconds} s am Boden: Musik ${r.lying.deeper} dB tiefer als im Stehen (${LOWER.join(' bis ')}), am Ausgang ${r.lying.all} LUFS`); check(r.speech.length > 0 && r.speech.every((x) => x.over >= UNDER), `   Laute im Kampf: ${r.speech.map((x) => x.over).join(', ')} dB gegen alles Übrige (mindestens ${UNDER})`);
      /* Wie bei den Bossen (−21,5 → −25,5): Absenken darf die Musik im Mittel höchstens 4 dB kosten. Der Abstand zum Eigenen rechnet auf die ganze Schleife um; 7,5 dB, gemessen hinter der Verdichtung: bei gleichem Regler etwa so laut wie die Effekte. */ const up = r.standing, lost = up.plain - up.music, gap = up.near - (-24 - lost);
      check(lost <= 4 && (n.startsWith('boss_') || gap <= 7.5), `   Musik, solange ich stehe (${Math.round(up.share * 100)} % der Zeit): ${up.music} LUFS, dieselbe Stelle ungesenkt ${up.plain}, also −${lost.toFixed(1)} dB (höchstens 4)${n.startsWith('boss_') ? '' : ` · ${gap.toFixed(1)} dB unter Eigenem und Gefahr (höchstens 7,5)`}`); console.log(`   Musik ${r.music} · Gefahr ${r.buses.gefahr} · Eigenes ${r.buses.eigenes} · beides verdichtet ${r.buses.nah} · übriges ${r.buses.rest} · Stimme ${r.speech.map((x) => x.voice).join(', ')} LUFS`);
      /* Unter fünf Fällen sagt ein Median nichts: Diese Werte stehen nur da. */ check(Object.values(r.lift).every((v) => v.n < 5 || v.db >= 3), `   Abhebung über 350 Hz (Median, Anteil ≥ 3 dB): ${Object.entries(r.lift).map(([k, v]) => `${k} ${v.db} dB, ${Math.round(v.over * 100)} % von ${v.n}`).join(' · ')}`);
    }
    for (const [k, rows] of Object.entries(sum)) { const good = rows.filter((v) => v.n), n = good.reduce((a, v) => a + v.n, 0), mean = good.reduce((a, v) => a + v.db * v.n, 0) / n; check(mean >= 3, `Abhebung ${k}: ${mean.toFixed(1)} dB im Mittel der Szenenmediane, ${Math.round((good.reduce((a, v) => a + v.over * v.n, 0) / n) * 100)} % von ${n} über 3 dB`); }
  }
} catch (e) { check(false, e.message); }
await browser.close(); await server.close(); process.exit(bad ? 1 : 0);
