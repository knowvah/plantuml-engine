/**
 * Member and relationship commands for the class diagram dispatch table
 * (rules 6-pre, 6, 6a of the original class-commands.ts COMMANDS array):
 * the standalone-member shorthand, the general relationship dispatch, and
 * the interface-lollipop relationship shorthand. Split out of
 * class-commands.ts to stay under the line cap; order preserved (spread
 * third in COMMANDS, right after the container group).
 */
import { addBodyLine, BAD_COLOR, withAcceptedColor } from './class-entity-attributes.js';
import { applyMemberToMapOrJson } from './class-map-commands.js';
import { executeLollipop, LOLLIPOP_RE } from './class-lollipop.js';
import { parseMemberLine } from './class-member-parser.js';
import { parseObjectField } from './class-object-commands.js';
import { parseRelationshipWithArrow, REL_DISPATCH_RE } from './class-relationship-parser.js';
import { addClassLink, classLinkShapeOf, newClassLink } from './class-link-entities.js';
import type { Command } from './class-command-types.js';
import { ensureClassifier } from './parser.js';
import { resolveEndpointPair } from './class-ensure-classifier.js';
import { commandLocation, refuseExecution, refuseSyntax } from './class-parse-state.js';

/**
 * Order matters: patterns are tested top-to-bottom; first match wins.
 */
export const RELATIONSHIP_COMMANDS: readonly Command[] = [
  // 6-pre. Standalone member (dotted ids allowed) — BEFORE relationship
  //    dispatch: CommandAddMethod runs before CommandLinkClass upstream; a
  //    bare `.` is a valid bodyless REL_ARROW (vuresa-33-kumu160).
  //    A2s R2f (dibinu-95-kavo178): upstream's NAME group is
  //    `([%pLN_.]+|[%g][^%g]+[%g])` (`%g` = double quote) — the quoted
  //    alternative was missing here, silently dropping
  //    `"this is my class" : dummy() ...` member-add lines.
  //    `ensureClassifier` already strips surrounding quotes (parser.ts,
  //    `stripQuotes(rawName)`), so the quoted form resolves to the SAME
  //    classifier a quoted declaration/relationship endpoint created.
  //    @see ~/git/plantuml/.../classdiagram/command/CommandAddMethod.java:63
  //    T3 (unknown-bucket-routing-repair): NAME's charset was ASCII `\w`
  //    (`[A-Za-z0-9_]`); upstream's is `[%pLN_.]+` -- Unicode
  //    letter/number plus underscore and dot (`CommandAddMethod.java:64`),
  //    the SAME `\p{L}\p{N}` fragment the relationship grammar's `CLASS_ID`
  //    already uses two lines earlier in the same fixture
  //    (`class-relationship-parser.ts`'s `ID_ATOM`) -- widened to match,
  //    `u` flag added for `\p{}` support.
  //    cdd5-T5d (zolaza-45-sepi570): whitespace is REQUIRED on both sides
  //    of the `:` -- `RegexLeaf.spaceOneOrMore()` twice
  //    (`CommandAddMethod.java:65,67`; `[%s]+`, `RegexLeaf.java:85-86`).
  //    `A:foo` matches no class command upstream, so the class factory
  //    refuses the block and the state factory claims it.
  {
    pattern: /^("[^"]+"|[\p{L}\p{N}_.]+)\s+:\s+(.+)$/u,
    execute(state, match) {
      const classId = match[1]!;
      const memberStr = match[2]!.trim();
      const classifier = ensureClassifier(state, classId, undefined, undefined, true);
      // cmc T6: `getBodier().addFieldOrMethod(field)` (`CommandAddMethod.java:73-77`); a json bodier throws, which
      // `applyMemberToMapOrJson` raises as the command's crash.
      if (classifier.kind !== 'json' && classifier.entity !== undefined)
        addBodyLine(state.diagram, classifier.entity, memberStr);
      if (applyMemberToMapOrJson(state, classifier, memberStr)) return;
      // An already-`object`-kind target uses object field semantics
      // (`name = value`); a missing target is created as a plain `class`
      // (CommandAddMethod always uses LeafType.CLASS) and parsed as a
      // class member line. See class-object-commands.ts#parseObjectField.
      const member = classifier.kind === 'object' ? parseObjectField(memberStr) : parseMemberLine(memberStr);
      if (member !== null) {
        classifier.members.push(member);
      }
    },
  },

  // 6. Relationship lines — BEFORE classifier declarations so a class NAMED
  //    like a keyword used as a relationship endpoint (`CLASS *-- f1`, where
  //    `CLASS` is a class named "CLASS") is parsed as a relationship, not a
  //    declaration named `*-- f1`. Declarations never match REL_DISPATCH_RE
  //    (they carry no arrow), so this ordering does not steal them. The dispatch
  //    pattern mirrors REL_RE's endpoint/qualifier/arrow alternatives (built from
  //    the same CLASS_ID/REL_ARROW fragments) so only genuine relationship lines
  //    reach parseRelationshipWithArrow.
  {
    pattern: REL_DISPATCH_RE,
    execute(state, match) {
      // match.input is always a string on a successful RegExp match
      const parsed = parseRelationshipWithArrow(match.input, state.diagram);
      if (parsed === null) return;
      const { rel, arrow, written } = parsed;
      // An arrow outside `CommandLinkClass`'s ARROW fails the command's regex, so nothing runs (no endpoint leaf).
      const shape = classLinkShapeOf(arrow);
      if (shape === undefined) return refuseSyntax(state);
      // `CommandLinkClass#executeArg` (`:326-341`): both quarks, then each data-less one's `CLASS` leaf, in
      // written order (`ENT1` then `ENT2`), whatever the arrowhead; `from`/`to` are the drawn order, so a swapped
      // record resolves its `to` first. `from`/`to` become the resolved, namespace-qualified record ids.
      const swapped = rel.swapDirection === true;
      const pair = resolveEndpointPair(state, swapped ? rel.to : rel.from, swapped ? rel.from : rel.to);
      if (pair === undefined) return;
      if (swapped) [rel.to, rel.from] = pair.ids;
      else [rel.from, rel.to] = pair.ids;
      // cmc T5: the core link in `executeArg`'s order (`:343-381`), then `addLink` (`:385-391`). A left/up link is
      // its `getInv()`, whose uid is the record's tick; a dropped `single` duplicate keeps its ticks burnt.
      const args = { ...shape, ...written, location: commandLocation(state) };
      const link = withAcceptedColor(() => newClassLink(state.diagram, rel, pair.entities, args));
      if (link === undefined) {
        return refuseExecution(state, BAD_COLOR.getError(), BAD_COLOR.getScore()); // `SingleLineCommand2.java:178-180`
      }
      if (!addClassLink(state.diagram, rel, link)) return;
      state.ast.relationships.push(rel);
    },
  },

  // 6a. Interface lollipop shorthand (CommandLinkLollipop) — registered right
  //     after the general relationship dispatch (rule 6), mirroring upstream's
  //     ClassDiagramFactory registration order (CommandLinkClass immediately
  //     followed by CommandLinkLollipop). Creates a NEW small-circle leaf and
  //     links it to an already-declared entity; see class-lollipop.ts for why
  //     this needs its own command (distinct from both the general relationship
  //     arrow's single `(`/`)` decor glyph and the standalone `() "name"`
  //     declaration, rule 5b'' above).
  {
    pattern: LOLLIPOP_RE,
    execute(state, match) {
      const outcome = executeLollipop(state, match.input);
      if (typeof outcome === 'object') {
        refuseExecution(state, outcome.refusalMessage);
      }
    },
  },
];
