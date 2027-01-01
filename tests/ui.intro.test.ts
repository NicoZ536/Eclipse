/** Die Tafel des Bossauftritts ist ausgeblendet, bevor Bossleiste und Ortstitel erscheinen: Oben angebracht läge sie sonst kurz auf beiden. */
import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { INTRO_FADE } from '../src/ui/hud/moments';
it('blendet innerhalb ihrer eigenen Zeit aus', () => { const css = readFileSync('src/ui/styles/hud.css', 'utf8'), sec = Number(/\.intro\{[^}]*transition:opacity (\.?[\d.]+)s/.exec(css)![1]); expect(sec).toBeGreaterThan(0); expect(INTRO_FADE).toBeGreaterThanOrEqual(sec); });
