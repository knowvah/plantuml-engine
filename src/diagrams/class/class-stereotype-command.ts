/**
 * The standalone `<Name> <<stereotype>>` statement — sets the stereotype of
 * an ALREADY-DECLARED classifier (upstream `CommandStereotype`, G2 N24).
 * Split out of `class-commands.ts` (500-line cap) — mirrors
 * `class-url-command.ts`'s identical "resolve an existing entity, refuse if
 * missing" shape for the sibling `url of X is [[...]]` statement.
 *
 * @see ~/git/plantuml/.../classdiagram/command/CommandStereotype.java
 */
import { classStereotypeOf } from './class-entity-attributes.js';
import { quarkAt } from './class-ensure-classifier.js';
import { recordOfEntity } from './class-parse-entities.js';
import type { ParseState } from './parser.js';
import { refuseExecution } from './class-parse-state.js';

/**
 * `NAME <<STEREO>>` (`CommandStereotype.java:62-69`). `NAME` is a bare
 * `[%pLN_.]+` token or a quoted string; `STEREO` is a mandatory `<<...>>`
 * bracket with no other trailing content (distinguishes this from a
 * `class`/`enum`/... DECLARATION line, which requires a leading type
 * keyword this pattern has none of, and from `hide|show [<<pattern>>]
 * stereotype(s)`, which requires that literal leading keyword).
 */
export const STEREOTYPE_STATEMENT_RE = /^(\w[\w.]*|"[^"]+")\s+(<<.*>>)\s*$/;

/**
 * Resolves `rawName` to an EXISTING entity (read-only — never auto-creates;
 * a missing one is upstream's `error("No such class ...")`, cmc T4) and, if
 * found, sets its record's `stereotype` field from the bracket's inner text
 * (brackets stripped, padding kept — matches `Classifier.stereotype`'s existing
 * storage convention for the inline-declaration form,
 * `class-declaration-parser.ts#extractDecorations`'s own doc comment).
 */
export function applyStereotypeStatement(state: ParseState, rawName: string, bracket: string): void {
  const quark = quarkAt(state, rawName, true); // `CommandStereotype.java:94`, the throwing lookup
  const entity = quark.getData();
  if (entity === undefined) {
    // `CommandStereotype.java:76-78`: `error("No such class " + quark.getName())`.
    refuseExecution(state, `No such class ${quark.getName()}`);
    return;
  }
  recordOfEntity(state.diagram, entity).stereotype = bracket.slice(2, -2);
  // cmc T6: `entity.setStereotype(Stereotype.build(stereotype, ...))` (`CommandStereotype.java:80-82`).
  entity.setStereotype(classStereotypeOf(bracket));
}
