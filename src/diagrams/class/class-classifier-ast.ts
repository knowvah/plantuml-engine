/**
 * Class-diagram Classifier AST types. Split out of `ast.ts` to keep it
 * under the module line cap; re-exported from `ast.ts` so existing
 * `import type { Classifier, ClassifierKind } from './ast.js'` sites work.
 */

import type { Entity } from '../../core/abel/Entity.js';
import type { Member, Visibility } from './class-member-ast.js';
import type { JsonNode } from '../../core/command/JsonNode.js';
import type { UrlInfo } from './class-url.js';
import type { MapRow } from './ast.js';
import type { ObjectStyleScope } from './class-object-style.js';
import type { StereotypeFontValues } from './class-stereotype-style.js';
import type { Style } from '../../core/style/Style.js';
import type { DisplayPositioned } from '../../core/annotations/index.js';
import type { LeafSizingStereotypeSprite } from '../../core/svek/image/LeafSizingSubject.js';

// cdd7 T2b: `ClassifierKind` moved to `class-classifier-kind.ts` (500-line
// cap) -- a pure move, re-exported so no consumer's import path changed.
import type { ClassifierKind } from './class-classifier-kind.js';
export type { ClassifierKind } from './class-classifier-kind.js';

export interface Classifier {
  /** Unique identifier — alias if declared, otherwise display name. */
  id: string;
  display: string;
  kind: ClassifierKind;
  /**
   * ccb D3: `Entity#getName()` (`abel/Entity.java:686-688`), the quark's own name (`plasma/Quark.java:84-86`): the
   * segment `Quark#child` made the quark with under the separator active at creation -- the last path segment, or the
   * whole reference under `set separator none` -- and the code or alias, never the display. Stamped where the leaf is
   * made (`class-namespace.ts#makeClassifier`); every `<!--class …-->`/`<!--entity …-->` comment prints it.
   */
  quarkName?: string;
  /** Generic type parameters, e.g. ['T', 'U']. */
  typeParams: string[];
  /**
   * G2 N49: the VERBATIM source text captured between `<`/`>` for a
   * `typeParams`-carrying declaration (e.g. "K,V", no re-split/rejoin) --
   * upstream never decomposes the generic clause at all
   * (`CommandCreateClass.java:139`'s `generic` is a single raw regex-
   * captured group, `entity.setGeneric(generic)` stores it unchanged), so a
   * source clause with no space after a comma (`<K,V>`) renders literally
   * "K,V", not the "K, V" `typeParams.join(', ')` alone would produce
   * (jar-verified `camuna-58-veca254`: `<Long,Customer>` -> tag text
   * "Long,Customer"). Present whenever `typeParams.length > 0` for a
   * real-parsed classifier; absent only for hand-built AST literals (unit
   * tests) that construct `typeParams` directly without going through
   * `class-declaration-parser.ts` -- `class-stereotype.ts#measureGenericTagDim`/
   * `buildGenericTagGeo` fall back to `typeParams.join(', ')` in that case.
   */
  typeParamsRawText?: string;
  members: Member[];
  stereotype?: string;
  /** A collapsed group's corner, `EntityImageEmptyPackage.java:104` off the merged style (`class-cluster-corner.ts`). */
  emptyLeafRoundCorner?: number;
  /** A collapsed group's title wrap width, `EntityImageEmptyPackage.java:118-119` (`class-cluster-corner.ts`). */
  emptyLeafTitleWrapWidth?: number;
  /**
   * G2 N24: the classifier's stereotype, split into individual labels and
   * filtered through `hide|show [<<pattern>>] stereotype(s)` directives
   * (`class-stereotype.ts#applyStereotypeHideShow`) -- populated for EVERY
   * classifier with a `stereotype`, even when no directive hides anything
   * (in which case it equals the full unfiltered split). Absent when
   * `stereotype` is undefined, or for AST literals built by hand (unit
   * tests) that bypass the post-parse directive pass --
   * `class-layout-helpers.ts#measureGenericClassifier` falls back to
   * `splitStereotypeLabels(stereotype)` unfiltered in that case.
   */
  visibleStereotypeLabels?: string[];
  /**
   * cdd7 T2b (dezobu-62-vuzu421): the sprite half of the `<<$name{scale}>>`
   * run (`Stereotype#getSprite`, `stereo/Stereotype.java:108-117`) -- a
   * resolving sprite REPLACES a USymbol leaf's stereotype block
   * (`EntityImageDescription.java:192-194`). Resolved at size/draw time.
   */
  stereotypeSprite?: LeafSizingStereotypeSprite;
  /**
   * G2 N31: the trailing background/border-color spec off a classifier
   * declaration (`class-declaration-parser.ts#extractDecorations`'s own doc
   * comment for the full grammar -- bare `#colorname`, compound
   * `#part:color;...`, or a `##[style]colorname` LINECOLOR, space-joined
   * when both are present). Consumed by `class-geo-builders.ts` ->
   * `layout.ts#ClassifierGeo.color` -> `renderer-classifier-box.ts
   * #classifierFill`'s bare/`back:`-component background override; the
   * LINECOLOR (`##...`) and non-`back` compound parts (`text:`/`line:`/
   * `shadowing`) are parsed here but not yet consumed by any render-side
   * field -- named remainder, not this iteration's scope.
   * @see ~/git/plantuml/.../klimt/color/ColorParser.java:43-46 (simpleColor(BACK))
   */
  color?: string;
  namespace?: string;
  /**
   * G2 N15 (README item #7): the classifier's own `[[url]]` link -- either
   * from an inline `class Foo [[url]]` declaration suffix, or a later
   * standalone `url [of|for] Foo [is] [[url]]` statement (last-writer-wins,
   * a single field -- mirrors upstream `Entity#addUrl`'s plain `this.url =
   * url` assignment, NOT an accumulating list). Member-line `[[[url]]]`
   * urls are a separate, not-yet-built mechanism (see `class-url.ts`'s
   * module doc comment) and do not populate this field.
   * @see ~/git/plantuml/.../abel/Entity.java:262-281 getUrl99/addUrl
   */
  url?: UrlInfo;
  /** `$tag` names from `class Foo $a $b` — upstream `Entity#stereotags()`;
   *  mirrored onto the entity's stereotags, read by core `hide`/`remove $tag` (cmc T8).
   * @see ~/git/plantuml/.../stereo/Stereotag.java
   * @see ~/git/plantuml/.../classdiagram/command/CommandCreateClassMultilines.java#addTags */
  tags?: string[];
  /** cdd5-T4b: `+class A`'s VISIBILITY char (`Entity#setVisibilityModifier`, METHOD variant).
   *  @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageClassHeader.java:109-121 */
  visibilityModifier?: Visibility;
  /**
   * For `kind: 'descriptive'`, the source keyword (`database`, `node`, …) — the
   * upstream USymbol. Preserved for rendering; does not affect DOT structure.
   */
  usymbol?: string;
  /**
   * Set (to `true`) ONLY by `class-namespace.ts#collapseEmptyNamespace`: this
   * classifier IS an empty `package`/`namespace`/descriptive container muted
   * to a leaf — upstream's `g.muteToType(LeafType.EMPTY_PACKAGE)`
   * (`svek/GraphvizImageBuilder.java:408-422`). It stays a GROUP for
   * document/draw order (`class-leaf-order.ts#collapsedGroupRankMap`: it
   * prints at its slot among its parent's child groups, never among the
   * parent's leaves). Needed because `kind`/`usymbol` alone cannot tell a
   * collapsed `package X <<Database>> {}` (usymbol stamped from the
   * stereotype, `class-container.ts#closeContainer`) from a declared
   * `database X` leaf (`class-declaration-parser.ts` TYPE_MAP) — jar
   * fixture `daxeno-00-kasu166`. Never set by any declaration path.
   */
  collapsedGroup?: true;
  /**
   * cdd6-T3d (bijufi-98-xafa015): a collapsed group's OWN legend
   * (`Namespace.legend`, copied by `class-namespace.ts#collapseEmptyNamespace`
   * -- the mute keeps the SAME entity). `EntityImageEmptyPackage` draws it as
   * the leaf's stereo block (`EntityImageEmptyPackage.java:121-124`).
   */
  legend?: DisplayPositioned;
  /**
   * For `kind: 'lollipop'` only — `'half'` (required interface / socket, a
   * half-circle notch) vs `'full'` (provided interface, a full circle), from
   * whether the two paren glyphs matched (`((`/`))`) or differed (`()`)
   * (`CommandLinkLollipop#getType`). SVG-rendering-only: the DOT node shape is
   * `circle` either way, so this does not affect layout/DOT parity.
   */
  lollipopKind?: 'full' | 'half';
  /**
   * For `kind: 'map'` only — the table rows collected from the body
   * (`key => value` / `key *-> dest`), in source order. Absent (not `[]`)
   * for a map with no parseable body rows, matching every other optional
   * AST field's absent-vs-empty convention in this file.
   * @see {@link MapRow}
   */
  rows?: MapRow[];
  /**
   * For `kind: 'json'` only — the parsed JSON value. Absent when the JSON
   * failed to parse: upstream creates the leaf entity FIRST (`executeArg0`)
   * then errors on invalid data WITHOUT calling `BodierJSon#setJson` — this
   * parser has no error-diagram machinery (see {@link MapRow}'s duplicate-
   * name doc for the same no-error-channel posture), so the leaf is kept and
   * measured as an empty json object instead (class-json-sizing.ts's
   * empty-node fallback).
   * @see {@link JsonNode}
   */
  jsonValue?: JsonNode;
  /**
   * G2 N2 (mechanism 3, entity/cluster/link `<g>` wrapping + uid assignment):
   * parse-time creation order, mirroring upstream `CucaDiagram#cpt1`'s
   * shared `AtomicInteger` (`getUniqueSequenceValue()`) -- stamped once, at
   * the single classifier-creation chokepoint (`class-ensure-classifier.ts#ensureClassifier`),
   * for BOTH an explicit declaration (`class Foo`) and an auto-created
   * relationship-endpoint reference. Absent for a classifier built by hand
   * (most unit tests) or reached via a relationship-creation code path this
   * iteration did not wire (`class-map-commands.ts`/`class-declaration-
   * parser.ts`/`class-lollipop.ts`/`class-assoc-entities.ts` -- see
   * `class/renderer-uid.ts`'s doc comment for the exact/fallback gate this
   * feeds and `plans/g2-class-svg/ledger.md` N2 for the named remainder).
   */
  creationIndex?: number;
  /**
   * cmc D4: the core entity this record projects; absent only on a hand-built AST. Retired with the projection
   * (#301/#303).
   */
  entity?: Entity;
  /** odd T3c: a `state` leaf's merged `RoundCorner` and shadow (`class-state-leaf.ts`). */
  stateRoundCorner?: number;
  stateShadowing?: number;
  /** odd T2a: what an `object`/`map`/`json` image asks its merged styles (`class-object-style.ts`). */
  objectStyle?: ObjectStyleScope;
  /** The `<<stereotype>>` label's `stereotype` style (`class-stereotype-style.ts`, upstream 53fba993513/e7e3d8063b5). */
  stereotypeFont?: StereotypeFontValues;
  /** cuts T2 (#195): a description leaf's merged `styleTitle` (`class-usymbol-title-style.ts`,
   *  `EntityImageDescription.java:148-151`). */
  usymbolTitleStyle?: Style;
  /** cdd-T3 (A1 SB3): standalone rank of the DOUBLE-couple `apoint` NAME tick, which upstream burns two ranks
   *  BEFORE the point entity (`objectdiagram/AbstractClassOrObjectDiagram.java:120-129`) -- so {@link phantomSlot}'s
   *  "rank at `creationIndex - 1`" encoding cannot express it. Single couples (`:226-231`) keep `phantomSlot`. */
  apointNameCreationIndex?: number;
  /**
   * G2 N39: source-order count of `<style>` blocks that had ALREADY been
   * dispatched (`ParseState.currentLine` strictly AFTER the block's own
   * `stylePositions` entry) at the moment THIS classifier was created --
   * mirrors upstream `Entity#currentStyleBuilder`, a snapshot of the live
   * `StyleBuilder` captured at `CucaDiagram#createLeaf`/`#createGroup`
   * (`net/atmp/CucaDiagram.java:808-819`), NOT re-resolved against later
   * `<style>` block mutations. Stamped at the SAME chokepoint as
   * {@link creationIndex}
   * (`class-ensure-classifier.ts#ensureClassifier`), unconditionally -- like `creationIndex`,
   * absent only for a classifier built by hand (most unit tests construct
   * `Classifier` literals directly, bypassing `ensureClassifier`). Computes
   * to `0` for every classifier when the source carries 0 or 1 `<style>`
   * blocks (the overwhelming majority) -- harmless, since `theme.ts
   * #classTagCascadeGenerations` is itself only ever populated for a
   * source with MORE than one block, so this value is never consulted in
   * that case. See `preprocessor.ts#PreprocessorResult.stylePositions`'s
   * doc comment for the full jar derivation.
   */
  styleGeneration?: number;
  /**
   * G2 N19: true when this classifier's `creationIndex` was preceded by a
   * discarded phantom counter slot -- mirrors `ClassNote.phantomSlot`'s
   * doc comment (G2 N15) exactly: jar's shared `cpt1` counter burns TWO
   * consecutive slots per single-coupled assoc-circle/lollipop entity (one
   * for the `apointN`/`<name>lolN` entity name's embedded value, one for the entity's own
   * uid), with no other creation event in between. `renderer-uid.ts` folds
   * the discarded slot into the SAME dense-renumbering merge as a note's
   * `phantomSlot` (a `type: 'phantom'` `Ranked` entry at `creationIndex -
   * 1`, consuming a rank without writing any uid map).
   */
  phantomSlot?: true;
  /**
   * G2 N19: for `kind: 'assoc-circle'` only -- true when this classifier's
   * OWN `creationIndex` slot must ALSO consume a numbering rank without
   * ever writing a `classifierUid` map entry, because
   * `EntityImageAssociationPoint#drawU` never wraps its `<ellipse>` in a
   * `<g id="...">` at all (a bare shape, no group/comment/uid -- unlike
   * `EntityImageLollipopInterface#drawU`, which DOES emit `<g class=
   * "entity" id="ent%04d">` via `UGroupType.DATA_UID`). Distinct from
   * {@link phantomSlot} (the PRECEDING name-slot burn, which ALSO never
   * writes a uid): both consume a rank, this flag names which of the
   * classifier's own two burns is the invisible one. Absent (falsy) for
   * `kind: 'lollipop'`, which gets a normal, rendered `classifierUid`
   * entry at `creationIndex`.
   */
  noUidSlot?: true;
  /**
   * G2 N19: for `kind: 'assoc-circle'` only -- the `creationIndex` of an
   * explicit A-B association this circle SUBSUMED and removed
   * (`class-assoc-entities.ts#projectHalves`). Jar's shared
   * counter already advanced past that relationship's OWN real `Link()`
   * construction when first parsed; `Association#createNew`'s
   * `removeLink(existingLink)` (no NEW `Link()` call) does not un-burn
   * that slot. `renderer-uid.ts` injects a phantom Ranked entry at this
   * value (see `SubsumedLink.creationIndex`'s doc comment). Absent when
   * the couple's A-B pair had no explicit association to subsume.
   */
  subsumedLinkCreationIndex?: number;
  /** E3-16: subsumed link was itself inverted — see `SubsumedLink.phantomSlot`. */
  subsumedLinkPhantomSlot?: true;
  /**
   * G2 N20: for `kind: 'assoc-circle'` only, on the OLDER (PRIOR) circle of
   * a repeat-coupled pair -- the class-edge's own creationIndex value
   * BEFORE `Association#createInSecond`'s conditional inversion
   * (`other.pointToAssocied = other.pointToAssocied.getInv()`,
   * `AbstractClassOrObjectDiagram.java:326-330`, fires only when the prior
   * circle's class edge currently points circle->C, i.e. a "leading"-form
   * first coupling). `getInv()` constructs a BRAND NEW `Link` object (a
   * fresh `getUniqueSequence("lnk")` burn) -- the edge's rendered `<g
   * class="link" id="lnkN">` uid must reflect that NEW, later burn (already
   * overwritten onto the SAME `Relationship.creationIndex` in place by
   * `class-assoc-entities.ts#reinvert`), while this field
   * preserves the ORPHANED old rank so `renderer-uid.ts` still consumes it
   * as a phantom (the gap it left in jar's real counter must not be
   * silently collapsed by dense re-numbering -- same principle as {@link
   * subsumedLinkCreationIndex}, just for an edge's own re-burn rather than
   * a removed link). Absent when the inversion never fires (a "trailing"-
   * form first coupling already points C->circle, matching createInSecond's
   * own always-circle-to-C target -- no swap needed, no extra burn).
   */
  invertedClassEdgeOldCreationIndex?: number;
  /**
   * G2 N20: for `kind: 'assoc-circle'` only, on the NEWER (SECOND) circle
   * of a repeat-coupled pair -- `Association#createInSecond`'s FINAL burn,
   * an invisible sibling link connecting the prior circle to this one
   * (`AbstractClassOrObjectDiagram.java:335-339`, `new Link(...,
   * NONE/NONE, ...); lnode.setInvis(true); addLink(lnode);`). The
   * corresponding `Relationship` (pushed with `invis: true`,
   * `class-assoc-entities.ts#projectAssociation`) is filtered OUT of
   * `geo.edges` entirely at layout time (`buildEdgeGeos`'s `if (rel.invis)
   * continue` -- a load-bearing invariant `note-freestanding.ts` also
   * depends on, so it cannot carry its own `creationIndex` through the
   * normal edge-numbering path) -- this classifier-level field is the ONLY
   * way its real jar rank reaches `renderer-uid.ts`'s dense re-numbering,
   * the SAME "standalone phantom rank on a classifier" shape {@link
   * subsumedLinkCreationIndex} already established. Absent for a
   * single (non-repeat) coupling, which never emits this sibling link.
   */
  repeatCoupleInvisLinkCreationIndex?: number;
  /**
   * G2 N42: the classifier's raw, UNPARSED multi-line body source, one
   * entry per physical source line INSIDE the `{ ... }` body, in
   * declaration order -- populated alongside (not instead of) {@link
   * members} at the member-body call sites (`parser.ts
   * #handlePendingBodyLine`, `class-commands.ts`'s post-hoc `X : text`
   * rule; ocb T2 removed the one-line `{ … }` body, which the jar refuses).
   * Mirrors upstream `BodierAbstract#rawBody` (`List<CharSequence>`,
   * `BodierLikeClassOrObject#addFieldOrMethod`'s unconditional `rawBody.add
   * (s)`) -- upstream defers the fields/methods-vs-"enhanced body" decision
   * to RENDER time by re-scanning this raw list
   * (`BodierLikeClassOrObject#isBodyEnhanced`), rather than deciding it
   * eagerly at parse time, so this port keeps the SAME raw text available
   * alongside the eagerly-`parseMemberLine`'d {@link members} array instead
   * of replacing it -- a `--`/`==`/`..`/`__` block-separator or `|_`
   * tree-list line still gets pushed onto `members` via the existing
   * per-line parse (harmless, backward-compatible dead data): `class-body-
   * enhanced.ts#isEnhancedBody`'s detection over THIS field is what decides
   * whether `measureGenericClassifier`/`measureObjectClassifier` uses the
   * classic fields/methods (or field-only, for object) split ({@link
   * members}) or the new block-based layout (this field), never both.
   * G3/O4 (correction): ALSO captured for `kind: 'object'` -- upstream's
   * OBJECT body ALWAYS routes through the SAME `BodyEnhanced1` renderer
   * class does only when a separator is present (`BodierLikeClassOrObject
   * #getBody`'s own doc citation below), jar-verified `linazi-45-gevo553`.
   * Still absent for `kind: 'map'`/`'json'` (their own, separate body
   * grammars, zero corpus reach for a separator inside either) and for a
   * classifier built by hand (unit tests bypassing the parser).
   * @see ~/git/plantuml/.../cucadiagram/BodierAbstract.java#rawBody
   * @see ~/git/plantuml/.../cucadiagram/BodierLikeClassOrObject.java#isBodyEnhanced
   */
  rawBodyLines?: string[];
  /**
   * B2 (SI17): `Entity#portShortNames`'s own persistent registry
   * (`abel/Entity.java:112` `private final Collection<String> portShortNames
   * = new HashSet<>()`, `abel/Entity.java:538` `addPortShortName`) — outlives
   * the removal of the `Class::member` link that first named it
   * (`Link#setPortMembers`, `abel/Link.java:515-522`, invoked once at that
   * link's own creation, independent of the link's later lifecycle). An
   * association-class couple `(A,B) arrow C` that subsumes an explicit
   * `Foo::method --> Bar` association (`class-assoc-entities.ts
   * #keepPorts`) still shields `Foo` even though the couple's own
   * replacement edges (`entity1ToPoint`/`pointToEntity2`,
   * `AbstractClassOrObjectDiagram.java:264-273`) are built from a fresh
   * `LinkArg` that names no port of its own — this field is that surviving
   * record. Read by `class-port-rows.ts#classPortShortNamesById` ALONGSIDE
   * (not instead of) its live `ast.relationships` scan, so an ordinary
   * still-connected `Class::member` edge keeps registering the same way it
   * always did. Absent for every classifier with no subsumed-port history.
   */
  portShortNames?: Set<string>;
}
