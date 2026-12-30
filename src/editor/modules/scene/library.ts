import type { Ctx } from '../../core/module';
import type { ScenePart } from './game';

/** Was sich platzieren und auswählen lässt. Wird einmal je Spielstart geholt, sobald ein Fenster oder Feld danach fragt. */
export class Library {
  kinds: { kind: string; n: number }[] = []; loops: string[] = []; sounds: string[] = []; elites: { id: string; name: string }[] = []; private asked: Promise<void> | null = null; readonly ready = new Set<() => void>();
  constructor(private ctx: Ctx) { ctx.game.bus.on('gone', () => { this.asked = null; }); ctx.game.on('world', (w) => { if (w) void this.load(); }); }
  /** Eigene Gegenstände kamen oder gingen: beim nächsten Bedarf neu holen */ renew(): void { if (!this.asked) return; this.asked = null; void this.load(); }
  load(): Promise<void> { return (this.asked ??= (async () => { const l = await this.ctx.game.need().part<ScenePart>('scene').library(); Object.assign(this, l); for (const f of this.ready) f(); this.ctx.scene.changed(); })().catch((e) => { this.asked = null; this.ctx.log('error', `Requisiten ließen sich nicht laden: ${e.message}`); })); }
}
