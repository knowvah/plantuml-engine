/**
 * What an error page says (`PSystemError#getGraphicalFormatted`), read off its SVG: the jar's or ours.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/error/PSystemError.java:124-142
 */
import { WELCOME_MARKER } from './error-diagram.js';

export interface ErrorPageText {
  /** The `N` of each `[From … (line N) ]`, the line's own first, then each parent's (`getTextFromStack`). */
  readonly from: readonly number[];
  /** The source listing (`getTextFullBody`), blank lines apart. */
  readonly listing: readonly string[];
  /** The message, with its assumed diagram type (`getTextError`). */
  readonly label: string;
  readonly welcome: boolean;
}

const RE_TEXT = /<text\b[^>]*>([\s\S]*?)<\/text>/gu;
const RE_VERSION = /^(?:PlantUML|plantuml-engine) version/u;
const RE_FROM = /^\[From .* \(line (\d+)\) \]$/u;

function decoded(text: string): string {
  return text
    .replace(/&#160;|\u00a0/gu, ' ')
    .replace(/&lt;/gu, '<')
    .replace(/&gt;/gu, '>')
    .replace(/&quot;/gu, '"')
    .replace(/&amp;/gu, '&');
}

/** The error page `svg` draws. Throws when it draws none. */
export function errorPageText(svg: string): ErrorPageText {
  const texts = [...svg.matchAll(RE_TEXT)].map((m) => decoded(m[1]!).trim());
  const version = texts.findIndex((t) => RE_VERSION.test(t));
  if (version === -1) throw new Error('not an error page: no version line');
  const body = texts.slice(version + 1).filter((t) => t !== '');
  const from = body.flatMap((t) => RE_FROM.exec(t)?.[1] ?? []).map(Number);
  return {
    from,
    listing: body.slice(from.length, -1),
    label: body.at(-1) ?? '',
    welcome: texts.includes(WELCOME_MARKER),
  };
}
