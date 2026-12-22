import type { AccountApi, AccountState } from '../../contracts/app';
import type { ApiErrorCode, DeviceInfo, SaveBrief, SaveVersion } from '../../contracts/net';
export interface FakeFailure { code: ApiErrorCode; retryAfter?: number; message?: string; times?: number }
export type FakeAction = Exclude<keyof AccountApi, 'state' | 'offerLocal'>;
export interface FakeUser { name: string; password: string; code: string; save: SaveBrief | null; versions: SaveVersion[]; devices: DeviceInfo[]; asked?: boolean }
export interface FakeControl {
  latency: number; fail: Partial<Record<FakeAction, ApiErrorCode | FakeFailure>>; failAll: ApiErrorCode | FakeFailure | null; guest: SaveBrief | null; dirty: boolean; log: string[]; accounts: Map<string, FakeUser>;
  onChange(): void; set(patch: Partial<AccountState>): void; add(name: string, password: string, extra?: Partial<FakeUser>): FakeUser; enter(name: string): FakeUser;
}
export type FakeAccount = AccountApi & { ctl: FakeControl };
export const SAVES: Record<'phone' | 'desk' | 'full', (now: number) => SaveBrief>;
export function createFakeAccount(o?: { latency?: number; now?: () => number; state?: Partial<AccountState>; guest?: SaveBrief | null; onChange?: () => void }): FakeAccount;
export function fillFake(api: FakeAccount): FakeUser;
export function install(app: unknown, state?: Partial<AccountState>, options?: Parameters<typeof createFakeAccount>[0]): FakeAccount;
