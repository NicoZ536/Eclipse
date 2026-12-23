/**
 * Abgleich von Simulation und Klang: node tools/audio/abgleich.mjs [--alles] [--md ziel.md]
 * Listet, was geschehen kann und dabei stumm bleibt; `--alles` nennt auch, was klingt, `--md` schreibt die Liste als Tabellen.
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
const root = new URL('../../', import.meta.url).pathname, read = (...dirs) => Object.fromEntries(dirs.flatMap((d) => readdirSync(root + d, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts')).map((f) => [`${d}/${f}`, readFileSync(`${root}${d}/${f}`, 'utf8')])));
const args = process.argv.slice(2), md = args.includes('--md') ? args[args.indexOf('--md') + 1] : null, vite = await createServer({ root, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error' });
try {
  const { audit } = await vite.ssrLoadModule('/tools/audio/vokabular.ts'), rows = audit(read('src/sim', 'src/data'), read('src/render/fx')), kinds = [...new Set(rows.map((r) => r.kind))], text = [];
  for (const k of kinds) {
    const l = rows.filter((r) => r.kind === k), mute = l.filter((r) => !r.heard.length && !r.quiet), still = l.filter((r) => !r.heard.length && r.quiet); console.log(`\n${k}: ${l.length}, klingt ${l.length - mute.length - still.length}, bewusst still ${still.length}, OHNE KLANG ${mute.length}`);
    for (const r of args.includes('--alles') ? l : mute) console.log(`  ${r.name.padEnd(24)} ${r.heard.join(' ') || r.quiet || '—'}   [${r.from}]`);
    text.push(`### ${k}`, '', `${l.length} Einträge: ${l.length - mute.length - still.length} klingen, ${still.length} bewusst still, ${mute.length} ohne Klang.`, '', '| Name | Herkunft | Zu hören |', '|---|---|---|', ...l.map((r) => `| \`${r.name}\` | ${r.from} | ${r.heard.length ? r.heard.map((h) => `\`${h}\``).join(' ') : r.quiet ? `still: ${r.quiet}` : '**nichts**'} |`), '');
  }
  if (md) writeFileSync(md, text.join('\n')); process.exitCode = rows.some((r) => !r.heard.length && !r.quiet) ? 1 : 0;
} finally { await vite.close(); }
