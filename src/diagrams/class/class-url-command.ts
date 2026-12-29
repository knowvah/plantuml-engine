/**
 * The standalone `url [of|for] <Code> [is] [[url]]` statement — attaches a
 * url to an already-declared classifier (`classdiagram/command/
 * CommandUrl.java`). Split out of `class-commands.ts` (500-line cap) and
 * `class-url.ts` (that module is pure grammar, no `ParseState` — mirrors
 * `class-notes.ts` vs `class-commands.ts`'s existing split).
 *
 * @see ~/git/plantuml/.../classdiagram/command/CommandUrl.java
 */
import { UrlBuilder } from '../../core/url/UrlBuilder.js';
import { UrlMode } from '../../core/url/UrlMode.js';
import { quarkAt } from './class-ensure-classifier.js';
import { namespaceRecordOf } from './class-parse-entities.js';
import { parseUrlBracket } from './class-url.js';
import type { ParseState } from './parser.js';
import { refuseExecution } from './class-parse-state.js';

/**
 * `url [of|for] <Code> [is] [[...]]` (`CommandUrl.java:62-75`). `CODE` is
 * either a bare `[%pLN_.]+` token or a quoted string; `of`/`for` and `is`
 * are both optional keywords.
 */
export const URL_STATEMENT_RE = new RegExp(
  String.raw`^url\s*(?:of|for)?\s+(\w[\w.]*|"[^"]+")\s+(?:is\s*)?(\[\[[^\]]*\]\])$`,
  'i',
);

/**
 * Resolves `rawCode` to an EXISTING classifier (read-only — unlike
 * `ensureClassifier`, never auto-creates: `CommandUrl.java`'s own
 * `quark.getData() == null` branch errors rather than creating a phantom
 * entity, and this port's silent-no-op posture for that case must still
 * not draw a node the diagram never declared) and, if found, sets its
 * `url` field from the parsed `[[...]]` bracket. A `rawCode` that doesn't resolve to an
 * entity is refused (`${name} does not exist`), never created; the lookup is
 * `class-ensure-classifier.ts#quarkFor`, the same one relationship endpoints use.
 */
export function applyUrlStatement(state: ParseState, rawCode: string, bracket: string): void {
  const url = parseUrlBracket(bracket);
  if (url === undefined) return;

  const quark = quarkAt(state, rawCode, true); // `CommandUrl.java:96`, the throwing lookup
  const entity = quark.getData();
  if (entity === undefined) {
    // `CommandUrl.java:53-55`: `error(quark.getName() + " does not exist")`.
    refuseExecution(state, `${quark.getName()} does not exist`);
    return;
  }
  // cmc T6: `entity.addUrl(new UrlBuilder(topurl, STRICT).getUrl(urlString))` (`CommandUrl.java:57-61`).
  const built = new UrlBuilder(state.diagram.getSkinParam().getValue('topurl') ?? null, UrlMode.STRICT).getUrl(bracket);
  if (built !== null) entity.addUrl(built);
  // PORT-ONLY: the group's or the leaf's record keeps the parsed bracket; a note has none.
  const record = entity.isGroup() ? namespaceRecordOf(state.diagram, entity) : state.diagram.classifierOf(entity);
  if (record !== undefined) record.url = url;
}
