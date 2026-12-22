/**
 * Zugangsdienst für TURN (Cloudflare Worker): gibt dem Spiel kurzlebige Zugänge zum Relay, damit Koop auch in Netzen ohne Direktverbindung geht.
 * Der dauerhafte Schlüssel bleibt hier als Geheimnis und gelangt nie in die Webseite. Einrichtung: docs/DEPLOYMENT.md.
 * Einstellungen: TURN_KEY_ID, TURN_KEY_TOKEN (Geheimnis), ALLOWED_ORIGINS (Kommaliste, z. B. https://nicoz536.github.io).
 */
const TTL = 6 * 3600, API = 'https://rtc.live.cloudflare.com/v1/turn/keys/';

export default {
  async fetch(req, env) {
    const origin = req.headers.get('origin') ?? '', allowed = (env.ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    const answer = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', vary: 'origin', ...(allowed.includes(origin) ? { 'access-control-allow-origin': origin } : {}) } });
    if (!allowed.includes(origin)) return answer(403, { iceServers: [] });
    if (req.method !== 'GET') return answer(405, { iceServers: [] });
    if (!env.TURN_KEY_ID || !env.TURN_KEY_TOKEN) return answer(503, { iceServers: [] });
    try {
      const r = await fetch(`${API}${encodeURIComponent(env.TURN_KEY_ID)}/credentials/generate-ice-servers`, { method: 'POST', headers: { authorization: `Bearer ${env.TURN_KEY_TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify({ ttl: TTL }) });
      if (!r.ok) return answer(502, { iceServers: [] });
      const got = (await r.json()).iceServers, iceServers = (Array.isArray(got) ? got : got ? [got] : []).map(usable).filter((s) => s.urls.length);
      return answer(200, { iceServers });
    } catch { return answer(502, { iceServers: [] }); }
  },
};

/** Port 53 sperren Browser; solche Adressen verzögern nur den Aufbau. */
const usable = (s) => ({ ...s, urls: [s.urls].flat().filter((u) => typeof u === 'string' && !/:53(\?|$)/.test(u)) });
