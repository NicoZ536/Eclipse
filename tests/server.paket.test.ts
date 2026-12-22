import { afterAll, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const dir = realpathSync(mkdtempSync(join(tmpdir(), 'eclipse-archiv-'))), lib = `import * as a from ${JSON.stringify(resolve('server/deploy/archiv.mjs'))}; import fs from 'node:fs';`, node = (code: string) => execFileSync(process.execPath, ['--input-type=module', '-e', lib + code], { encoding: 'utf8' });
afterAll(() => rmSync(dir, { recursive: true, force: true }));

it('schreibt ein Archiv ohne Besitzer und Beigaben, das jedes tar liest', () => {
  const long = `${'ordner-mit-langem-namen/'.repeat(5)}datei-${'x'.repeat(60)}.txt`;
  execFileSync(process.execPath, ['--input-type=module', '-e', `${lib} fs.writeFileSync(${JSON.stringify(join(dir, 'a.tar'))}, a.tar([{ path: 'p/start', body: Buffer.from('#!/bin/sh'), mode: 0o755 }, { path: 'p/leer', body: Buffer.alloc(0), mode: 0o644 }, { path: 'p/' + ${JSON.stringify(long)}, body: Buffer.alloc(1024, 65), mode: 0o644 }], 1.7e12));`]);
  mkdirSync(join(dir, 'aus')); execFileSync('tar', ['xf', join(dir, 'a.tar'), '-C', join(dir, 'aus')]); expect(readFileSync(join(dir, 'aus/p', long), 'utf8')).toBe('A'.repeat(1024)); expect(statSync(join(dir, 'aus/p/start')).mode & 0o111).toBe(0o111); expect(statSync(join(dir, 'aus/p/leer')).size).toBe(0);
  expect(execFileSync('tar', ['tvf', join(dir, 'a.tar'), '--numeric-owner'], { encoding: 'utf8' }).trim().split('\n').every((l) => / 0[/ ]+0 /.test(l))).toBe(true);
});
it('lässt Beigaben von macOS weg und listet in fester Reihenfolge', () => {
  const d = join(dir, 'baum'); for (const f of ['b/._x', 'b/x', 'b/.DS_Store', 'a', 'b.txt', '__MACOSX/a']) { mkdirSync(join(d, f, '..'), { recursive: true }); writeFileSync(join(d, f), f); }
  expect(node(`console.log(a.files(${JSON.stringify(d)}).join())`).trim()).toBe('a,b.txt,b/x');
});
it('bildet die Inhaltssumme ohne Zeit und gepackte Fassungen, nachrechenbar mit grep und sha256sum', () => {
  const l = (h: string, f: string) => `${h.repeat(64)}  ./${f}\n`, sum = (t: string) => node(`console.log(a.contentSum(${JSON.stringify(t)}))`).trim(), base = l('a', 'server/main.mjs') + l('b', 'web/index.html');
  expect(sum(base)).toBe(createHash('sha256').update(base).digest('hex')); expect(sum(l('1', 'VERSION') + base + l('2', 'web/index.html.br') + l('3', 'web/index.html.gz'))).toBe(sum(base)); expect(sum(base + l('4', 'web/VERSION'))).not.toBe(sum(base));
  writeFileSync(join(dir, 'P'), l('1', 'VERSION') + base + l('2', 'web/index.html.br')); expect(execFileSync('bash', ['-c', `grep -vE '\\.(br|gz)$|  \\./VERSION$' "${join(dir, 'P')}" | { sha256sum 2>/dev/null || shasum -a 256; }`], { encoding: 'utf8' }).slice(0, 64)).toBe(sum(base));
});
