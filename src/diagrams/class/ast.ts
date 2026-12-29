/**
 * AST type definitions for PlantUML class diagrams.
 */

// ---------------------------------------------------------------------------
// Member types — split into class-member-ast.ts to keep this file under the
// line cap; re-exported here so `import type { Member, Visibility } from
// './ast.js'` still works for existing/expected import sites.
// ---------------------------------------------------------------------------

import type { ClassDiagram } from './ClassDiagram.js';
import type { Entity } from '../../core/abel/Entity.js';
import type { Member, Visibility } from './class-member-ast.js';
export type { Member, Visibility };
import type { UrlInfo } from './class-url.js';
export type { UrlInfo };

import type { RefusedLine } from '../../core/parse-refusal.js';
import type { DiagramAnnotations } from '../../core/annotations/index.js';
import type { SpriteRegistry } from '../../core/sprite-commands.js';
import type { ScaleSpec } from '../../core/scale-command.js';
import type { Warning } from '../../core/warning/Warning.js';

export interface MapRow {
  key: string;
}

// ---------------------------------------------------------------------------
// JSON leaf value type — ONE definition shared by class and state, under
// core/command/JsonNode.ts (mission shared-seam-extraction D7). Re-exported
// here so `import type { JsonNode } from './ast.js'` still works for
// existing/expected import sites.
// ---------------------------------------------------------------------------

import type { JsonNode } from '../../core/command/JsonNode.js';
export type { JsonNode };

// ---------------------------------------------------------------------------
// Classifier / Relationship / Note types moved to sibling modules to keep
// this file under the line cap. Imported for local use by Namespace /
// ClassDiagramAST below AND re-exported so `from './ast.js'` sites are
// unchanged.
// ---------------------------------------------------------------------------

import type { ClassifierKind, Classifier } from './class-classifier-ast.js';
export type { ClassifierKind, Classifier };
import type { Relationship } from './class-relationship-ast.js';
export type { Relationship };
import type { NotePosition, ClassNote } from './class-note-decl-ast.js';
export type { NotePosition, ClassNote };

// ---------------------------------------------------------------------------
// Namespace types
// ---------------------------------------------------------------------------

export interface Namespace {
  id: string;
  display: string;
  /**
   * ccb D3: the group quark's own name (`Quark#getName`, `plasma/Quark.java:84-86`), stamped where the group is made
   * (`class-group-entities.ts#openNamespaceBlock`, `class-ast-from-diagram.ts` projecting the group quark). `Cluster#drawU`'s
   * comment prints it (`svek/Cluster.java:309-311`), and so does the leaf a collapsed group mutes to.
   */
  quarkName?: string;
  /** Classifier ids contained within this namespace. */
  classifiers: string[];
  /**
   * Enclosing namespace id for nested packages/namespaces (dotted names split
   * on the namespace separator, e.g. `a.b.c` → nested `a` > `a.b` > `a.b.c`);
   * absent ⇒ top-level. Mirrors upstream's Quark hierarchy.
   */
  parentId?: string;
  /**
   * cmc D4: the core entity this record projects; absent only on a hand-built AST. Retired with the projection
   * (#301/#303).
   */
  entity?: Entity;
  /**
   * T11 (diagnosis A2b E4): the header's own `[[url]]` bracket --
   * upstream wraps the cluster's ENTIRE contents in an `<a>`
   * (`svek/Cluster.java:337-341`, `ug.startUrl(url)` before the
   * outline/line/title, closed at `:379-382`'s `finally`). Parsed via
   * `class-url.ts#parseUrlBracket`, the same `UrlInfo` shape
   * {@link Classifier.url} already uses. Grammar-captured by both
   * `package`'s and `namespace`'s header commands
   * (`class-command-containers.ts`, `class-container.ts`'s
   * `NAMESPACE_COMMANDS`); render consumer is T12 (`renderer-group.ts`'s
   * `wrapCluster`, unbuilt this task -- parse-side field only).
   * @see ~/git/plantuml/.../command/CommandPackage.java:179-181
   */
  url?: UrlInfo;
  /**
   * cdd-T31 (E5 defect b): `package NAME $tag {`'s `$tag` tokens
   * (`Stereotag.pattern()`, `CommandPackage.java:88-90`), set by
   * `setNamespaceTags`. `hide $tag` on a package reads the group entity's
   * stereotags in core (`CucaDiagram#isHidden`, cmc T8); absent == `[]`.
   */
  tags?: string[];
  /**
   * cdd3-T9 S-1: set by `class-final-error.ts` from core `packSomePackage` under
   * `!pragma useIntermediatePackages false` -- a single-child group whose
   * first display line was prepended to its child's. Its uid tick is
   * already burned, but it emits no DOT subgraph and is never drawn.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/abel/Entity.java:717-741
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/ClusterDotString.java:83-88
   */
  packed?: true;
}

// ---------------------------------------------------------------------------
// Root AST
// ---------------------------------------------------------------------------

export interface ClassDiagramAST {
  /** `CommandSkinParam#executeArg`'s warnings for the line-form `skinparam` lines (`CommandSkinParam.java:92-99`). */
  warnings?: readonly Warning[];
  classifiers: Classifier[];
  relationships: Relationship[];
  namespaces: Namespace[];
  /**
   * Command-execution errors that make the whole diagram unrenderable, in
   * source order — upstream's `CommandExecutionResult.error(...)`, which
   * aborts the diagram and draws an error page instead. Only
   * `CommandDiamondAssociation`'s refusal populates this.
   *
   * Optional: absent is equivalent to `[]` for every reader, so existing AST
   * literal constructors (object-diagram reuse, unit-test fixtures) are unaffected.
   */
  errors?: string[];
  /** Where the refusal in `errors` stands. */
  errorAt?: RefusedLine | undefined;
  notes: ClassNote[];
  /**
   * Set to `'LR'` by `left to right direction` (upstream CommandRankDir →
   * skinparam Rankdir=LEFT_TO_RIGHT). Absent = top-to-bottom default (svek emits
   * no `rankdir` attribute then).
   */
  rankdir?: 'LR';
  /**
   * All pages, in source order, when the source contains `newpage`
   * (upstream `NewpagedDiagram`) — the first element is this same AST
   * object. Absent for single-page sources so existing callers/tests that
   * only look at the top-level AST fields are unaffected.
   * @see ~/git/plantuml/.../NewpagedDiagram.java:61-162
   */
  pages?: ClassDiagramAST[];
  /**
   * The document line of the `newpage` that opened this page, which places the declarations it owns. Read
   * structurally by `core/later-pages.ts#laterPageStarts`, which takes any engine's AST. Absent on the first page and
   * on a hand-built AST.
   */
  pageStart?: number;
  /**
   * title/caption/legend/header/footer/mainframe chrome, populated by
   * {@link matchAnnotationCommand} at the parser's command-dispatch position
   * (mission G0b, decisions.md D3). Optional (unlike `directives`) so
   * existing hand-authored AST literal fixtures compile unchanged; a real
   * `parseClass()` call always sets it via `createAnnotations()` --
   * `isEmpty()` distinguishes "no chrome present" from "not yet populated".
   */
  annotations?: DiagramAnnotations;
  /**
   * `sprite $name [WxH/N[z]] { ... }` definitions (mission SI5b/T4),
   * populated by {@link matchSpriteCommand} at the SAME dispatch position
   * as {@link matchAnnotationCommand} (tried immediately after it, mirroring
   * upstream's `CommonCommands.addTitleCommands` then `addCommonCommands2`
   * registration order). Optional so hand-authored AST literal fixtures
   * compile unchanged; a real `parseClass()` call always sets it via
   * `createSpriteRegistry()`.
   */
  sprites?: SpriteRegistry;
  /**
   * `scale ...` directive (6 forms -- see `core/scale-command.ts`'s module
   * doc for the full mechanism and jar Java citations), captured
   * type-only, no layout math reads it (scale is an SVG-emission-time
   * concern only, `core/TextBlockExporter.java:205-209`) -- mirrors the
   * description engine's identical `DescriptionDiagramAST.scale` (`ast.ts`
   * doc comment) and the sequence engine's `SequenceDiagramAST.scale`.
   * `layoutClass` hands it on (`ClassGeometry.scale`) and the export resolves
   * it against the chrome-composed dimension (`core/TextBlockExporter.ts
   * #exportTo`). Absent = no `scale` directive.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandScale.java
   */
  scale?: ScaleSpec;
  /**
   * T3c (D8, `smetana-pragma-ignored`): `!pragma layout smetana` --
   * upstream's `CommandPragma#executeArg` calls `system.setUseSmetana(true)`
   * for this one name/value pair (case-insensitive on both), later read by
   * `CucaDiagram#getCucaDiagramFileMaker` to swap in
   * `CucaDiagramFileMakerSmetana`/`SmetanaEdge` for the WHOLE document. This
   * port still lays out with @knowvah/dot-engine regardless (CLAUDE.md "One
   * layout engine" ruling 2026-08-09) -- only an edge's STRUCTURAL draw
   * shape (element order, emitted attributes) is meant to mirror
   * `SmetanaEdge#drawU`; numeric geometry stays the accepted Smetana-
   * arithmetic delta. Absent = the svek/SvekEdge draw shape (today's
   * behavior, unchanged). Core draws it (`src/core/sdot/SmetanaEdge.ts`). Projected from core `isUseElk`/`isUseSmetana` (`CucaDiagram.java:478-481`;
   * `class-ast-from-diagram.ts#layoutEngineOf`, cmc T10).
   * @see ~/git/plantuml/.../command/CommandPragma.java:104-117
   *
   * cdd8 T1b: `'elk'` is `!pragma layout elk` -- `CommandPragma.java:128-129`
   * (`setUseElk(true)`), read first by `CucaDiagram.java:478-479` to swap in
   * `CucaDiagramFileMakerElk`. `classPlugin.requiresElk` reports it; T3a routes
   * the layout. Wins over `'smetana'` (upstream tests `isUseElk()` first).
   */
  layoutEngine?: 'smetana' | 'elk';
  /**
   * csd D2: the parsed core diagram this AST projects, which the svek driver lays out.
   * Laying it out mutates it, as upstream, so one parse is laid out once.
   */
  diagram: ClassDiagram;
}
