import type { AccountApi, AccountResult, AccountState } from '../contracts/app';

/** Konto ohne Spielserver: Entwicklung und Übergang. Alles Lokale funktioniert, jede Kontoaktion wird freundlich abgelehnt. */
export function noAccount(): AccountApi {
  const state: AccountState = { status: 'unavailable', name: null, registration: false, sync: 'offline', syncedAt: 0, choice: null };
  const no = async (): Promise<Extract<AccountResult, { ok: false }>> => ({ ok: false, code: 'offline', message: 'Der Spielserver ist nicht erreichbar. Dein Stand bleibt auf diesem Gerät.' });
  return {
    state, register: no, login: no, recover: no, logout: no, logoutAll: no, changePassword: no, newRecoveryCode: no, deleteAccount: no,
    devices: no, choose: no, offerLocal: () => false, syncNow: no, versions: no, restoreVersion: no,
  };
}
