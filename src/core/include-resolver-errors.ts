/**
 * The include seam's error types, split out of `include-resolver.ts` (which
 * sits at the repo's 500-line cap) and re-exported from it unchanged.
 */
import type { SecurityProfile } from './security/SecurityProfile.js';

/**
 * Thrown when a CSP connect-src policy blocks an include fetch.
 * The `requiredDirective` property contains the exact directive the page needs.
 */
export class CspIncludeError extends Error {
  readonly url: string;
  readonly requiredDirective: string;

  constructor(url: string, origin: string) {
    const directive = `connect-src 'self' ${origin}`;
    super(
      `CSP blocked !include fetch from ${url}.\n` +
        `Add the following to your Content-Security-Policy to allow it:\n` +
        `  Content-Security-Policy: ${directive}`,
    );
    this.name = 'CspIncludeError';
    this.url = url;
    this.requiredDirective = directive;
  }
}

/**
 * Thrown when a CORS failure prevents an include fetch.
 * Browsers hide the CORS detail — this error is inferred from URL patterns.
 * Updating CSP will not resolve a CORS issue.
 */
export class CorsIncludeError extends Error {
  readonly url: string;

  constructor(url: string) {
    super(
      `CORS error fetching !include from ${url}.\n` +
        `The server does not send Access-Control-Allow-Origin headers; browsers block the response.\n` +
        `Updating your Content-Security-Policy will not help — this is a server-side CORS issue.\n` +
        `Options:\n` +
        `  • Bundle the include content at build time using a local resolver\n` +
        `  • Host the file on a server that sends CORS headers\n` +
        `  • Use a CORS proxy service`,
    );
    this.name = 'CorsIncludeError';
    this.url = url;
  }
}

/**
 * Thrown when include resolution fails for a reason other than CSP or CORS.
 */
export class IncludeResolveError extends Error {
  readonly url: string;

  constructor(message: string, url: string) {
    super(message);
    this.name = 'IncludeResolveError';
    this.url = url;
  }
}

/**
 * A url include the security profile refuses. Upstream's `SURL#openStream`
 * returns null and `PreprocessorUtils#getReaderInclude` throws
 * `EaterException("Cannot open URL")` (PreprocessorUtils.java:157-159).
 */
export function blockedUrlError(url: string, profile: SecurityProfile): IncludeResolveError {
  return new IncludeResolveError(`Cannot open URL ${url}: blocked by security profile ${profile}`, url);
}

/**
 * A fetch that outlived the profile's `getTimeout()`. Upstream's
 * `Future#get` times out, `SURL#getBytes` returns null (SURL.java:357-366),
 * and the include fails as `Cannot open URL`.
 */
export function includeTimeoutError(url: string, timeoutMs: number): IncludeResolveError {
  return new IncludeResolveError(`Cannot open URL ${url}: no response within ${timeoutMs} ms`, url);
}

/** How much of a key, and of the chain that leads to it, a message shows. */
const MAX_KEY_SHOWN = 80;
const MAX_CHAIN_SHOWN = 3;

const shortened = (key: string): string => (key.length > MAX_KEY_SHOWN ? `…${key.slice(-MAX_KEY_SHOWN)}` : key);

/** A path that names no file from where it stands. `chain` is the files that lead to the text that names it. */
export function noFileError(
  { url, directive }: { readonly url: string; readonly directive: string },
  chain: readonly string[],
  inArchive: boolean,
): IncludeResolveError {
  const includer = chain[chain.length - 1];
  const where = includer === undefined ? '' : `, named in ${shortened(includer)}`;
  const reason = inArchive ? 'it climbs out of the archive, or names a folder in it' : 'it names a folder';
  return new IncludeResolveError(`Cannot resolve ${directive} '${shortened(url)}'${where}: ${reason}`, url);
}

/** A chain that reached the depth where the prefetch walk stops. */
export function tooDeepError(url: string, chain: readonly string[], limit: number): IncludeResolveError {
  const last = chain.slice(-MAX_CHAIN_SHOWN).map(shortened).join(' → ');
  return new IncludeResolveError(
    `Cannot resolve !include '${shortened(url)}': it is more than ${limit} files deep, ` +
      `the fixed limit of plantuml-engine.\nThe chain ends with: ${last}`,
    url,
  );
}

/** A diagram that reached the number of files where the prefetch walk stops. */
export function tooManyFilesError(url: string, limit: number): IncludeResolveError {
  return new IncludeResolveError(
    `Cannot resolve !include '${shortened(url)}': the diagram names more than ${limit} files, ` +
      `the fixed limit of plantuml-engine. A server that answers every path can cause this.`,
    url,
  );
}

/**
 * Thrown when a circular !include chain is detected.
 * The `chain` property contains the inclusion path leading to the cycle.
 */
export class CircularIncludeError extends Error {
  readonly url: string;
  readonly chain: readonly string[];

  constructor(url: string, chain: string[]) {
    super(`Circular !include detected: ${[...chain, url].join(' → ')}`);
    this.name = 'CircularIncludeError';
    this.url = url;
    this.chain = chain;
  }
}
