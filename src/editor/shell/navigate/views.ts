import type { Pose } from '../../game/view';

/** Gemerkte Ansichten, je Schauplatz. Sie gehören zum Arbeitsplatz und bleiben im Browser. */
export interface Saved { name: string; scope: string; pose: Pose }
const KEY = 'eclipse-editor.ansichten', MOST = 200, NUMS = ['x', 'y', 'z', 'yaw', 'pitch', 'fov'] as const;
export function cleanViews(raw: unknown): Saved[] { return (Array.isArray(raw) ? raw : []).filter((v): v is Saved => !!v && typeof v.name === 'string' && typeof v.scope === 'string' && !!v.pose && NUMS.every((k) => Number.isFinite(v.pose[k])) && v.pose.fov >= 1 && v.pose.fov <= 150).map((v) => ({ name: v.name.slice(0, 60), scope: v.scope, pose: Object.fromEntries(NUMS.map((k) => [k, v.pose[k]])) as unknown as Pose })).slice(-MOST); }
export class Views {
  private list: Saved[]; constructor(private store: Pick<Storage, 'getItem' | 'setItem'> | null = typeof localStorage === 'undefined' ? null : localStorage) { let raw: unknown; try { raw = JSON.parse(this.store?.getItem(KEY) ?? '[]'); } catch { raw = []; } this.list = cleanViews(raw); }
  of(scope: string): Saved[] { return this.list.filter((v) => v.scope === scope); }
  /** Derselbe Name am selben Ort wird ersetzt. */ save(scope: string, name: string, pose: Pose) { this.drop(scope, name); this.list.push({ scope, name, pose: { ...pose } }); this.keep(); }
  drop(scope: string, name: string) { this.list = this.list.filter((v) => v.scope !== scope || v.name !== name); this.keep(); }
  /** nächster freier Name */ fresh(scope: string): string { const have = new Set(this.of(scope).map((v) => v.name)); for (let i = 1; ; i++) if (!have.has(`Ansicht ${i}`)) return `Ansicht ${i}`; }
  private keep() { this.list = cleanViews(this.list); try { this.store?.setItem(KEY, JSON.stringify(this.list)); } catch { /* gilt dann nur bis zum Schließen */ } }
}
