/**
 * `Namespace.url` / `Namespace.color` setters, split out of
 * `class-container.ts` to keep that file under the project's 500-line
 * cap (T11) -- re-exported there so `import { setNamespaceUrl } from
 * './class-container.js'` call sites are unaffected, mirroring `ast.ts`'s
 * own split-and-re-export convention for the same reason.
 */
import type { Namespace } from './ast.js';
import { parseUrlBracket } from './class-url.js';

/**
 * T11 (diagnosis A2b E4): thread a namespace header's captured `[[url]]`
 * bracket onto its Namespace. `bracket`/the parse result may be undefined
 * (no url written, or a malformed bracket that fails `parseUrlBracket`'s
 * 5-way grammar) -- both are silent no-ops, same posture as
 * {@link applyUrlStatement}'s (class-url-command.ts) unresolvable-target
 * case. A no-op too when `nsId` no longer resolves to a `Namespace` (a
 * same-line `package X [[url]] {}` collapses to a Classifier via
 * `collapseEmptyNamespace` immediately after this call site runs).
 */
export function setNamespaceUrl(ns: Namespace, bracket: string | undefined): void {
  if (bracket === undefined) return;
  const url = parseUrlBracket(bracket);
  if (url !== undefined) ns.url = url;
}
