/**
 * Descriptive-container helpers for the class parser. A descriptive container
 * (`rectangle`/`component`/`stack`/… opened with a `{` body — upstream
 * CommandPackageWithUSymbol) groups like a package when it has children (a
 * cluster), but an EMPTY one renders as a plain rect box, unlike an empty
 * `package` which vanishes at THIS (parse-time) chokepoint. `closeContainer`
 * performs that empty→leaf conversion when the block closes.
 *
 * A plain `package`/`namespace` is NOT collapsed here, deliberately: unlike a
 * descriptive container (which cannot be reopened by name after its `}`), a
 * dotted namespace path CAN be reopened by a later block adding real content
 * under it (`namespace f1 {}` … `namespace f1.function { class Fox }` — `f1`
 * is empty at ITS OWN close, not empty once `f1.function` exists under it).
 * Collapsing `f1` eagerly here would strand it as a classifier while a LATER
 * `namespace f1.function` opener (`class-group-entities.ts#openNamespaceBlock`)
 * finds a leaf where its parent group should be. Confirmed via regression on the oracle
 * DOT for delano-03-xino845/faxoga-34-moja699/jabeme-35-logi109 (all reopen a
 * previously-empty-closed namespace) when this collapse was broadened to
 * plain containers. The general (reopen-safe) collapse for plain
 * `package`/`namespace` instead runs ONCE on the fully-parsed AST, at the
 * layout-input boundary — see `collapseEmptyNamespacesFinal`
 * (class-namespace.ts), called from `layout.ts` alongside
 * `exportVisibility` — mirroring upstream's real timing:
 * `GraphvizImageBuilder#printGroups` (svek/GraphvizImageBuilder.java:406-419)
 * mutes an empty `GroupType.PACKAGE` to `LeafType.EMPTY_PACKAGE` at
 * DOT-export time, on the complete diagram model, not per-block-close.
 */
import { applyGroupAttributes } from './class-entity-attributes.js';
import type { ParseState } from './parser.js';
import type { Entity } from '../../core/abel/Entity.js';
import type { Namespace } from './ast.js';
import { collapseIfEmpty, openNamespaceBlock, setGroupSymbol } from './class-group-entities.js';
import { namespaceRecordOf } from './class-parse-entities.js';
import { NOTE_URL, NOTE_COLOR } from './class-notes.js';
import { stripQuotes } from './class-relationship-parser.js';
import { parseTagTokens } from './class-declaration-parser.js';
import { parseWithNewlines } from '../../core/klimt/creole/DisplayNewlines.js';
import { Pragma } from '../../core/skin/Pragma.js';
// T11: split out to keep this file under the line cap; re-exported below
// so existing/expected `from './class-container.js'` import sites work.
import { setNamespaceUrl, setNamespaceColor } from './class-namespace-decorations.js';
import { refuseExecution } from './class-parse-state.js';
export { setNamespaceUrl, setNamespaceColor, openNamespaceBlock };

/**
 * A descriptive container's `}`: the container takes its usymbol, and an empty one is drawn as a leaf from here on
 * (`collapseIfEmpty`): the usymbol, the opener's `$tags` (`CommandPackageWithUSymbol.java:214`) and its display with
 * `\n` resolved. A plain package/namespace is left to `collapseEmptyNamespacesFinal` at layout (module doc).
 */
export function closeContainer(state: ParseState, group: Entity): void {
  const ns = namespaceRecordOf(state.diagram, group);
  const usymbol = state.descriptiveContainers.get(ns.id);
  if (usymbol === undefined) return;
  ns.usymbol = usymbol;
  const leaf = collapseIfEmpty(state, group);
  if (leaf === undefined) return;
  leaf.usymbol = usymbol;
  const pending = state.pendingContainerTags.get(ns.id);
  if (pending !== undefined) {
    leaf.tags = [...new Set([...(leaf.tags ?? []), ...pending])];
    state.pendingContainerTags.delete(ns.id);
  }
  const parsed = parseWithNewlines(Pragma.createEmpty(), leaf.display);
  if (parsed !== null) leaf.display = parsed.lines.join('\n');
}

/** A one-line `{}` form: the group just opened is drawn as a leaf when empty, then left (`diagram.endGroup()`). */
export function closeEmptyBlock(state: ParseState): void {
  collapseIfEmpty(state, state.diagram.getCurrentGroup());
  state.diagram.endGroup();
}

interface Command {
  pattern: RegExp;
  execute(state: ParseState, match: RegExpExecArray): void;
}

/**
 * The `USymbols` registry names (`all` map keys, recorded UPPERCASE), for
 * the `USymbols.fromString` lookup below. The bracket-including special
 * cases at the top of `fromString` (`s.equalsIgnoreCase("package")` etc.)
 * can never match a `<<...>>`-delimited stereotype string, so only this
 * registry lookup is live on the package/namespace-header path.
 * @see ~/git/plantuml/.../decoration/symbol/USymbols.java:60-95 (record calls)
 * @see ~/git/plantuml/.../decoration/symbol/USymbols.java:98-120 (fromString)
 */
const USYMBOL_NAMES: ReadonlySet<string> = new Set([
  'ACTION',
  'ACTOR_AWESOME',
  'ACTOR_HOLLOW',
  'ACTOR_STICKMAN',
  'ACTOR_STICKMAN_BUSINESS',
  'AGENT',
  'ARCHIMATE',
  'ARTIFACT',
  'BOUNDARY',
  'CARD',
  'CLOUD',
  'COLLECTIONS',
  'COMPONENT_RECTANGLE',
  'COMPONENT1',
  'COMPONENT2',
  'CONTROL',
  'DATABASE',
  'ENTITY_DOMAIN',
  'FILE',
  'FOLDER',
  'FRAME',
  'GROUP',
  'HEXAGON',
  'INTERFACE',
  'LABEL',
  'NODE',
  'PACKAGE',
  'PARTITION',
  'PERSON',
  'PROCESS',
  'QUEUE',
  'RECTANGLE',
  'STACK',
  'STORAGE',
  'USECASE',
  'USECASE_BUSINESS',
]);

/**
 * A2s F-G mechanism A8: capturing variant of `NOTE_STEREO` for the
 * package/namespace header commands -- `StereotypePattern.mandatory`'s own
 * `(\<\<.+?\>\>)` (non-greedy), wrapped optional like
 * `StereotypePattern.optional`.
 * @see ~/git/plantuml/.../stereo/StereotypePattern.java:66-68
 */
export const HEADER_STEREO_CAPTURE = '(?:\\s*(<<.+?>>))?';

/**
 * `USymbols` registry name -> this port's descriptive-leaf keyword (the
 * `Classifier.usymbol` / `descriptiveContainers` value vocabulary,
 * `core/descriptive-keywords.ts#KEYWORD_TO_SYMBOL`'s key set). Style
 * variants collapse onto their base keyword exactly as upstream's keyword
 * grammar does (`COMPONENT1`/`COMPONENT2`/`COMPONENT_RECTANGLE` are all
 * spelled `component`, with `skinparam componentStyle` picking the face;
 * likewise the three plain-actor registry entries -> `actor` +
 * `actorStyle`). `GROUP`/`PARTITION` have NO leaf keyword in upstream's
 * `ALL_TYPES` grammar either (they are group-only USymbols) -- absent here,
 * so a `<<Group>>` package header stays consumed-but-unmapped (the
 * pre-R2h behavior for the whole gated set).
 * @see ~/git/plantuml/.../decoration/symbol/USymbols.java:60-95
 */
const USYMBOL_REGISTRY_TO_KEYWORD: ReadonlyMap<string, string> = new Map([
  ['ACTION', 'action'],
  ['ACTOR_AWESOME', 'actor'],
  ['ACTOR_HOLLOW', 'actor'],
  ['ACTOR_STICKMAN', 'actor'],
  ['ACTOR_STICKMAN_BUSINESS', 'actor/'],
  ['AGENT', 'agent'],
  ['ARCHIMATE', 'archimate'],
  ['ARTIFACT', 'artifact'],
  ['BOUNDARY', 'boundary'],
  ['CARD', 'card'],
  ['CLOUD', 'cloud'],
  ['COLLECTIONS', 'collections'],
  ['COMPONENT_RECTANGLE', 'component'],
  ['COMPONENT1', 'component'],
  ['COMPONENT2', 'component'],
  ['CONTROL', 'control'],
  ['DATABASE', 'database'],
  ['ENTITY_DOMAIN', 'entity'],
  ['FILE', 'file'],
  ['FOLDER', 'folder'],
  ['FRAME', 'frame'],
  ['HEXAGON', 'hexagon'],
  ['INTERFACE', 'interface'],
  ['LABEL', 'label'],
  ['NODE', 'node'],
  ['PACKAGE', 'package'],
  ['PERSON', 'person'],
  ['PROCESS', 'process'],
  ['QUEUE', 'queue'],
  ['RECTANGLE', 'rectangle'],
  ['STACK', 'stack'],
  ['STORAGE', 'storage'],
  ['USECASE', 'usecase'],
  ['USECASE_BUSINESS', 'usecase/'],
]);

/**
 * T11: applies a gated stereotype's mapped USymbol keyword to BOTH
 * `state.descriptiveContainers` (the EMPTY-collapse path's source of
 * truth, unchanged) and the Namespace itself (a copy, for the
 * non-collapsed real-cluster case -- see `Namespace.usymbol`'s doc
 * comment). Split out of `setNamespaceStereotype` to keep that function's
 * complexity under the project cap.
 */
function applyNamespaceUsymbol(state: ParseState, ns: Namespace, keyword: string): void {
  state.descriptiveContainers.set(ns.id, keyword);
  ns.usymbol = keyword;
}

/**
 * Store a `package`/`namespace` header's `<<stereotype>>` on its Namespace
 * (A2s F-G mechanism A8; consumed by `collapseEmptyNamespace`,
 * class-namespace.ts, when the group ends EMPTY). `stereoRaw` is the full
 * `<<...>>` capture (undefined when the header has none). When `gated`, a
 * stereotype naming a USymbol selects the package SHAPE upstream instead of
 * being displayed (`if (stereotype != null && usymbol == null)
 * p.setStereotype(...)`) -- mirror `USymbols.fromString`'s
 * `goUpperCase(s.replaceAll("\\W", ""))` registry lookup and, instead of
 * displaying it, record the mapped descriptive keyword in
 * `state.descriptiveContainers` (A2s R2h, daxeno-00): upstream passes the
 * `USymbols.fromString` hit to `gotoGroup` as the group's OWN USymbol
 * (CommandPackage.java:179-183), and the existing `closeContainer` collapse
 * then attaches it to the collapsed-empty leaf, routing sizing through
 * `tryMeasureDescriptionLeaf` -> `measureLeafNode`.
 * `CommandNamespace2` (quoted `"Display" as alias` form) passes
 * `gated: false`: upstream sets its stereotype unconditionally.
 * Stored as the inner text (`<<`/`>>` stripped, padding kept) -- the same
 * convention as `Classifier.stereotype` (class-declaration-extractors.ts).
 * @see ~/git/plantuml/.../command/CommandPackage.java:178-191
 * @see ~/git/plantuml/.../command/CommandNamespace.java:113-124
 * @see ~/git/plantuml/.../command/CommandNamespace2.java:122-124
 */
export function setNamespaceStereotype(
  state: ParseState,
  ns: Namespace,
  stereoRaw: string | undefined,
  gated: boolean,
): string | undefined {
  if (stereoRaw === undefined) return undefined;
  const registryName = stereoRaw.replace(/\W/g, '').toUpperCase();
  if (gated && USYMBOL_NAMES.has(registryName)) {
    const keyword = USYMBOL_REGISTRY_TO_KEYWORD.get(registryName);
    if (keyword !== undefined) applyNamespaceUsymbol(state, ns, keyword);
    setGroupSymbol(state, registryName);
    return undefined;
  }
  // Kept verbatim: StereotypePattern.java:68 captures `<<.+?>>` untrimmed and
  // Guillemet.java:87-100 drops one padding space per side at use.
  const inner = /<<(.+)>>/.exec(stereoRaw)?.[1];
  if (inner === undefined || inner.length === 0) return undefined;
  ns.stereotype = inner;
  return `<<${inner}>>`;
}

/**
 * cdd-T31 round 2 (E5 defect b): a `package NAME $tag {` header's TAGS1/
 * TAGS2 runs (`Stereotag.pattern()` either side of the stereotype,
 * `CommandPackage.java:87,89`) -- `CommandPackage.java:198` calls
 * `CommandCreateClassMultilines.addTags(p, arg.getLazzy("TAGS", 0))`, which
 * strips each `$`-prefixed token and calls `Entity#addStereotag`
 * (`classdiagram/command/CommandCreateClassMultilines.java:321-329`) --
 * the SAME per-token strip {@link parseTagTokens} already implements for a
 * classifier declaration's own `$tag` tokens. `raw` is the TWO capture
 * runs joined with a space (mirrors upstream's single lazy "TAGS" group
 * spanning both regex slots); a no-op when neither run matched.
 */
export function setNamespaceTags(ns: Namespace, raw: string): void {
  const tags = parseTagTokens(raw);
  if (tags.length === 0) return;
  ns.tags = [...new Set([...(ns.tags ?? []), ...tags])];
}

/**
 * `CommandNamespaceEmpty` refuses a name whose quark already holds an entity. The quark stays registered, as
 * upstream's `quarkInContext(false, ...)` leaves it.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandNamespaceEmpty.java:78-81
 */
function refuseExistingNamespace(state: ParseState, nsId: string): boolean {
  const safe = state.diagram.quarkInContextSafe(false, nsId);
  if (safe.isFail() || safe.get().getData() === undefined) return false;
  refuseExecution(state, `Already exists ${safe.get().getName()}`);
  return true;
}

/**
 * Namespace-block command pair, moved out of class-commands.ts (line cap):
 * CommandNamespace2 (`namespace "Display" as alias {`, tried first) and
 * CommandNamespace (`namespace NAME {`). Spread into `COMMANDS` in place —
 * order preserved.
 */
export const NAMESPACE_COMMANDS: readonly Command[] = [
  // CommandNamespace2: `namespace "Display <img:...>" as alias {`. The quoted
  // DISPLAY group is `[^"]+` upstream (CommandNamespace2.java:70) — no
  // restriction on `<`/`>`/`{`/`}` inside it, so an embedded
  // `<img:...{scale=1.5}>` tag is just display text, not grammar. Tried
  // BEFORE the plain-NAME form below, whose bare-token alternative would
  // otherwise consume the opening quote and then fail on ` as alias {`.
  {
    pattern: new RegExp(
      '^namespace\\s+"([^"]+)"\\s+as\\s+(\\S+)' +
        HEADER_STEREO_CAPTURE +
        NOTE_URL +
        NOTE_COLOR +
        '\\s*\\{(\\s*\\})?\\s*$',
      'i',
    ),
    execute(state, match) {
      const display = match[1]!;
      const ns = openNamespaceBlock(state, match[2]!, display);
      if (ns === undefined) return;
      // A2s F-G mechanism A8: stereo capture (group 3) -- UNGATED,
      // CommandNamespace2.java:122-124 calls setStereotype without any
      // `USymbols.fromString` check (unlike CommandNamespace/CommandPackage).
      const stereotype = setNamespaceStereotype(state, ns, match[3], false);
      // G2 N34/N70: NOTE_COLOR/NOTE_URL are capturing (url group 4, color
      // group 5); A8's stereo group above shifted url/color/brace by one
      // more -- the same-line-brace group is match[6]. T11 (E4/M3): both
      // are now read onto the Namespace (setNamespaceUrl/setNamespaceColor,
      // class-namespace-decorations.ts).
      setNamespaceUrl(ns, match[4]);
      setNamespaceColor(ns, match[5]);
      // cmc T6: `CommandNamespace2.java:118-130` on the group.
      const written = { stereotype, url: match[4], color: match[5], automaticPackageStyle: true, colors: false };
      if (!applyGroupAttributes(state, state.diagram.getCurrentGroup(), written)) return;
      if (match[6] !== undefined) closeEmptyBlock(state);
    },
  },

  // CommandNamespace (opens, closed by a later '}') and CommandNamespaceEmpty
  // (same-line 'X {}', group 2 — collapsed to a rect leaf) share this
  // pattern. URL sits before COLOR so a tooltip's own '{'/'}' is consumed as
  // part of the bracket run, not the trailing brace.
  {
    pattern: new RegExp(
      '^namespace\\s+("[^"]*"|[^\\s#<{]+)' + HEADER_STEREO_CAPTURE + NOTE_URL + NOTE_COLOR + '\\s*\\{(\\s*\\})?\\s*$',
      'i',
    ),
    execute(state, match) {
      const nsId = stripQuotes(match[1]!);
      const empty = match[5] !== undefined;
      if (empty && refuseExistingNamespace(state, nsId)) return;
      const ns = openNamespaceBlock(state, nsId, nsId, empty ? 'namespace' : undefined);
      if (ns === undefined) return;
      // A2s F-G mechanism A8: stereo capture (group 2) -- GATED, a
      // USymbol-naming stereotype selects the shape instead
      // (CommandNamespace.java:113-124).
      const stereotype = setNamespaceStereotype(state, ns, match[2], true);
      // G2 N34/N70: NOTE_COLOR/NOTE_URL are capturing (url group 3, color
      // group 4); A8's stereo group above shifted url/color/brace by one
      // more -- the same-line-brace group is match[5]. T11 (E4/M3): both
      // are now read onto the Namespace (setNamespaceUrl/setNamespaceColor,
      // class-namespace-decorations.ts).
      setNamespaceUrl(ns, match[3]);
      setNamespaceColor(ns, match[4]);
      // cmc T6: `CommandNamespace.java:113-128` (`CommandNamespaceEmpty` the same) on the group.
      const written = { stereotype, url: match[3], color: match[4], automaticPackageStyle: true, colors: false };
      if (!applyGroupAttributes(state, state.diagram.getCurrentGroup(), written)) return;
      if (empty) closeEmptyBlock(state);
    },
  },
];
