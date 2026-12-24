/** Der Bau soll nicht alle Kerne belegen: Nebenan laufen Tests, die Zeiten messen. Muss vor Vite geladen werden. */
for (const k of ['RAYON_NUM_THREADS', 'ROLLDOWN_WORKER_THREADS', 'ROLLDOWN_MAX_BLOCKING_THREADS', 'TOKIO_WORKER_THREADS']) process.env[k] ??= '1';
