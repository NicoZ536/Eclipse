/** Einladungslink am Rechner: Safari lässt nur innerhalb der Geste kopieren, der Link kommt aber erst mit der Antwort des Servers. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Ui } from '../src/ui/core/ctx';
import { shareLink } from '../src/ui/social/friends';

const table = (link: Promise<string | null>, touch = false) => { const said: string[] = [], copied: (string | Promise<string>)[] = []; const ui = { app: { social: { inviteLink: () => link } }, input: { touch }, audio: { ui: () => {} }, toast: (t: string) => said.push(t), copy: async (t: string | Promise<string>) => { copied.push(t); await t; } } as unknown as Ui; return { ui, said, copied }; };
afterEach(() => vi.unstubAllGlobals());

describe('Link verschicken', () => {
  it('ruft das Kopieren noch in der Geste, bevor der Link da ist', async () => {
    vi.stubGlobal('navigator', {}); let come!: (u: string) => void; const { ui, copied } = table(new Promise((ok) => { come = ok; })), done = shareLink(ui); expect(copied.length).toBe(1); expect(typeof copied[0]).toBe('object'); come('https://beispiel/#x'); await done; expect(await copied[0]).toBe('https://beispiel/#x');
  });
  it('sagt es, wenn es keinen Link gibt', async () => { vi.stubGlobal('navigator', {}); const { ui, said } = table(Promise.resolve(null)); await shareLink(ui); expect(said).toEqual(['Gerade gibt es keinen Link. Versuche es gleich noch einmal.']); });
  it('nimmt am Telefon das Teilen-Blatt und kopiert nichts', async () => { const share = vi.fn(async () => {}); vi.stubGlobal('navigator', { share }); const { ui, copied } = table(Promise.resolve('https://beispiel/#x'), true); await shareLink(ui); expect(share).toHaveBeenCalledOnce(); expect(copied).toEqual([]); });
});
