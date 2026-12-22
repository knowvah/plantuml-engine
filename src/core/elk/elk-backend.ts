/**
 * The ELK seam (cdd8 D2): one interface that a layout backend implements and
 * the ELK maker (`CucaDiagramFileMakerElk` port) calls. Upstream isolates ELK
 * behind a reflection proxy (`net/sourceforge/plantuml/elk/proxy/`) so the jar
 * runs without ELK on the classpath; that proxy layer, ported to
 * `src/core/elk/proxy/`, IS this seam. Its one backend drives
 * `@knowvah/elk-engine`, a TypeScript ELK port (`elk-engine-backend.ts`, eeb
 * D1); a backend passes the contract suite
 * (`tests/unit/elk/elk-backend.contract.ts`).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/elk/proxy/graph/util/ElkGraphUtil.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/elk/proxy/core/RecursiveGraphLayoutEngine.java
 */
import type { StyleBuilder } from '../style/StyleBuilder.js';
import type { Theme } from '../theme.js';
import type { ElkLayoutRunner } from './proxy/core/RecursiveGraphLayoutEngine.js';
import type { ElkGraphUtil } from './proxy/graph/util/ElkGraphUtil.js';

/**
 * `ElkGraphUtil.create*` plus `RecursiveGraphLayoutEngine#layout`.
 *
 * Contract: `layout(root)` is synchronous, lays out the whole graph under
 * `root`, and writes positions, sizes, edge sections and bend points back
 * onto the same proxy objects, in ELK's coordinate conventions. A backend
 * only lays out graphs it created. A backend instance is not re-entrant:
 * one `layout` runs to completion before the next starts, which holds
 * because `layout` never yields.
 */
export interface ElkBackend extends ElkGraphUtil, ElkLayoutRunner {}

/**
 * Everything a plugin's layout may need beyond AST, theme and measurer: the
 * optional fourth argument of `SyncPlugin.layoutSync` (cdd8 D2b).
 */
export interface LayoutServices {
  /** Present when the caller passed `RenderOptions.elk`, or `render()` loaded elk-engine for a diagram that requires ELK. */
  readonly elk?: ElkBackend | undefined;
  /**
   * `Entity#getCurrentStyleBuilder` (`Entity.java:755-768`): the builder after `generation` `<style>` blocks, or the
   * diagram's last one where the diagram used `skinparam` or `generation` is absent. Built once per generation on first
   * read; `undefined` for a `<style>` the parser rejects. A thunk: only the engines that read it pay for it (D2).
   * `positional` is `Link#getStyleBuilder` (`Link.java:130`), which has no `isSkinParamUsed` gate.
   */
  readonly styleBuilder?: ((generation?: number, positional?: boolean) => StyleBuilder | undefined) | undefined;
  /**
   * The builder current at a document line (`activity-box-builder-at.ts#builderAtPosition`): every `skinparam` and
   * `<style>` block located before `position`, as the commands executed up to it. `Link.java:93,130` keeps the one a
   * link was made with. `undefined` when the diagram has no declaration located after `position` (the last builder is
   * then the right one: read `styleBuilder`) or the `<style>` does not parse.
   */
  readonly styleBuilderAt?: ((position: number) => StyleBuilder | undefined) | undefined;
  /** The theme of each page after the first (`later-pages.ts`); a page without one reads the first page's. */
  readonly laterPageThemes?: readonly Theme[] | undefined;
}

/** A backend could not lay a graph out: ELK failed, or the graph is not one it built. */
export class ElkBackendError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ElkBackendError';
  }
}
