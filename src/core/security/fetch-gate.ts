/**
 * The access decision for a url that the host's `fetch` opens.
 *
 * `SURL#isUrlOk` judges the url as it is written, and the jar then resolves the host through DNS, so a loopback address
 * that is written in another way fails there (`URLCheck.java:93-95`). `src/` has no DNS, and `fetch` reads such a
 * spelling as the address itself: `https://0x7f.0.0.1/x`, `https://localhost./x`, a tab inside the host. So the url is
 * judged twice: as written, and as `fetch` requests it.
 */
import type { SecurityProfile } from './SecurityProfile.js';
import { isUrlOk } from './SURL.js';

/** The ports that `SURL#cleanPath` removes, with the `/` after them. */
const WEB_PORTS: ReadonlySet<string> = new Set(['80', '443']);

/** `url` as the WHATWG parser reads it, without the root dot of its host. A text that is no url is returned as it is. */
function asRequested(url: string): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  parsed.hostname = parsed.hostname.replace(/\.+$/u, '');
  if (WEB_PORTS.has(parsed.port)) parsed.port = '';
  return parsed.href;
}

/** Whether `fetch` may open `url` under `profile`. `allowlist` is that of {@link isUrlOk}. */
export function isFetchOk(url: string, profile: SecurityProfile, allowlist: readonly string[]): boolean {
  if (!isUrlOk(url, profile, allowlist)) return false;
  return isUrlOk(asRequested(url), profile, [...allowlist, ...allowlist.map(asRequested)]);
}
