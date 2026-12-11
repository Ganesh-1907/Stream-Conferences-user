/**
 * Fixes the "the site needs a reload" problem that appears after a new deployment.
 *
 * Every deployment renames the site's script files. A tab that was opened BEFORE the deployment still
 * asks for the OLD file names (for lazily loaded parts such as the event microsites). The server no
 * longer has them, that part fails to load and the page goes blank until someone reloads by hand.
 * These helpers detect that situation and reload the page once, automatically.
 */

const RELOAD_FLAG = 'stream-stale-reload-at';
const RELOAD_COOLDOWN_MS = 30_000;

/** True when the error means "a script file of an older version of the site could not be downloaded". */
export function isStaleVersionError(error: unknown): boolean {
  const message = String((error as { message?: unknown } | null)?.message ?? error ?? '');
  return /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|ChunkLoadError|Loading (CSS )?chunk [\w-]+ failed/i.test(message);
}

/**
 * Reloads the page to pick up the newest version of the site. Reloads at most once per 30 seconds,
 * so a real outage can never cause a reload loop. Returns true when a reload was started.
 */
export function reloadForNewVersion(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_FLAG) || 0);
    if (Date.now() - last < RELOAD_COOLDOWN_MS) return false;
    sessionStorage.setItem(RELOAD_FLAG, String(Date.now()));
  } catch {
    // sessionStorage can be unavailable (e.g. private mode): allow one reload per page view instead.
    const w = window as unknown as { __streamReloaded?: boolean };
    if (w.__streamReloaded) return false;
    w.__streamReloaded = true;
  }
  window.location.reload();
  return true;
}
