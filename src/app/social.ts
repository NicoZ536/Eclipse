import type { SocialApi } from '../contracts/social';

/** Zusammenspiel ohne Konto oder Server: nichts da, nichts geht. Die Oberfläche führt dann zur Anmeldung. */
export function idleSocial(): SocialApi {
  const none = () => {};
  return {
    status: 'guest', state: { friends: [], incoming: [], outgoing: [], blocked: [] }, party: null, invites: [], embark: null, visitors: [], nearby: null, instance: 0, lines: () => [], unread: { near: 0, party: 0, friends: 0 }, waiting: null, ping: 0, muted: new Set(),
    addFriend: none, answerFriend: none, cancelRequest: none, removeFriend: none, block: none, mute: none, report: none, invite: none, answerInvite: none, inviteLink: async () => null,
    leaveParty: none, removeMember: none, answerEmbark: none, joinRun: none, say: none, quick: none, markRead: none, history: none, on: () => none,
  };
}
