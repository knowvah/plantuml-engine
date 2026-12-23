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
import type { ClassImageStyles } from './class-image-style.js';
import type { MemberIconStyles } from './class-member-icon-style.js';
import type { ObjectImageStyles } from './class-object-value.js';
import type { StereotypeFontValues } from './class-stereotype-style.js';
import type { EmptyPackageStyles } from './class-group-style.js';
import type { Style } from '../../core/style/Style.js';
import type { ShapeLeafStyle } from './class-shape-leaf.js';
import type { ClassDescriptionStyles } from './class-description-style.js';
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
  /** What `EntityImageEmptyPackage` reads, of a collapsed group (`class-group-style.ts`). */
  emptyPackageStyles?: EmptyPackageStyles;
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
   * document/draw order (it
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
   * cmc D4: the core entity this record projects; absent only on a hand-built AST. Retired with the projection
   * (#301/#303).
   */
  entity?: Entity;
  /** odd T3c: a `state` leaf's merged shadow (`class-state-leaf.ts`). */
  stateShadowing?: number;
  /** csq T6: a class-like leaf's merged `EntityImageClass` styles (`class-image-style.ts`). */
  classStyles?: ClassImageStyles;
  /** The merged styles of the members' visibility icons (`class-member-icon-style.ts`). */
  memberIconStyles?: MemberIconStyles;
  /** odd T2a: what an `object`/`map`/`json` image asks its merged styles (`class-object-style.ts`). */
  objectStyles?: ObjectImageStyles;
  /** The `<<stereotype>>` label's `stereotype` style (`class-stereotype-style.ts`, upstream 53fba993513/e7e3d8063b5). */
  stereotypeFont?: StereotypeFontValues;
  /** A description leaf's merged styles (`class-description-style.ts`). */
  descriptionStyles?: ClassDescriptionStyles;
  /** A port leaf's merged style (`class-port-style.ts`). */
  portStyle?: Style;
  /** The merged style of a lollipop, an association's diamond or its point (`class-shape-leaf.ts`). */
  shapeStyle?: ShapeLeafStyle;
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
   * record; core's `Entity#addPortShortName` holds the live ones. Absent for every classifier with no subsumed-port history.
   */
  portShortNames?: Set<string>;
}
