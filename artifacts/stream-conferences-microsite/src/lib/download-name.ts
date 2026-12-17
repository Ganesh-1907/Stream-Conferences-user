/**
 * Readable names for downloaded event files: "<short-name>-brochure" and
 * "<short-name>-scientificprogram". The backend (GET /api/files/:key and
 * /uploads/:key) turns the `?name=` query into a Content-Disposition header and
 * appends the real file extension, so the browser no longer saves the file under
 * its random storage key. A plain `download="..."` attribute is not enough here
 * because the browser ignores it when the file lives on a different origin.
 */

export type DownloadKind = 'brochure' | 'scientificprogram' | 'abstract' | 'logo' | 'banner';

interface NamedEvent {
  shortTitle?: string;
  subdomain?: string;
}

/** Lowercase, with spaces and symbols collapsed to single hyphens. */
export function slugifyShortName(value?: string | null): string {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

/** "<short-name>-<kind>", falling back to the subdomain, then "event". */
export function downloadFileName(event: NamedEvent, kind: DownloadKind): string {
  const base = slugifyShortName(event.shortTitle) || slugifyShortName(event.subdomain) || 'event';
  return `${base}-${kind}`;
}

/**
 * Adds `?name=<fileName>` to a stored-file URL so the server sends it as a download with that
 * name (the real extension is appended by the server). URLs that are not served by our file
 * routes (e.g. a link to another site) are returned as-is.
 */
export function withDownloadFileName(url: string, fileName: string): string {
  if (!url) return url;
  try {
    const parsed = new URL(url, window.location.origin);
    if (!/\/(api\/files|uploads)\/[^/]+$/.test(parsed.pathname)) return url;
    parsed.searchParams.set('name', fileName);
    return parsed.toString();
  } catch {
    return url;
  }
}

/**
 * Adds `?name=<short-name>-<kind>` to a stored-file URL. URLs that are not
 * served by our file routes (e.g. a link to another site) are returned as-is.
 */
export function withDownloadName(url: string, event: NamedEvent, kind: DownloadKind): string {
  if (!url) return url;
  try {
    const parsed = new URL(url, window.location.origin);
    if (!/\/(api\/files|uploads)\/[^/]+$/.test(parsed.pathname)) return url;
    parsed.searchParams.set('name', downloadFileName(event, kind));
    return parsed.toString();
  } catch {
    return url;
  }
}
