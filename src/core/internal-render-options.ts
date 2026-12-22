import type { Clock } from './clock.js';
import type { TimRandomSource } from './tim/builtin/TimEnvironment.js';
import type { RenderOptions } from './render-options.js';
import { unmappedFieldsOf } from './theme-config-partial.js';
import type { Theme } from './theme.js';

/**
 * Render options the library's own conformance tooling passes alongside the
 * public {@link RenderOptions}. Deliberately NOT re-exported from
 * `src/index.ts` and not a field of `RenderOptions`: the published `.d.ts` is
 * unchanged (lengthadjust-document-wide D9, decisions.md Amendment 1).
 *
 * Not a security boundary: the readers below cast the public options, so an
 * embedder who passes an object carrying `clock` or `random` (a plain
 * JavaScript caller, or a TypeScript caller through a cast) sets that seam.
 * That only makes `%now`/`%date`/`%random` and `puml.random` deterministic in
 * the caller's own render; it reaches nothing outside it.
 */
export interface InternalRenderOptions extends RenderOptions {
  /**
   * Apply each plugin's `styleInput` -- the jar-compatible normalisation that
   * drops the styling input the jar's `StyleExtractor` path ignores for
   * json/yaml/hcl/files (`StyleExtractor.java:88-96`). Unset (the library
   * default) honours that input as a documented port extension (user ruling
   * 2026-10-23).
   */
  readonly jarCompatibleStyleInput?: boolean;
  /**
   * The injected clock for TIM `%now`/`%date` and gantt's `today` (gantt-engine-port
   * D3). Unset: `%now`/`%date` behave exactly as before the seam (instant 0, host
   * zone for a zone-less `%date`); gantt uses `DEFAULT_CLOCK`. Conformance sets the
   * jar's recorded capture clock (`oracle/capture-clock.json`).
   */
  readonly clock?: Clock;
  /**
   * The injected RNG for TIM `%random` and Python's `puml.random`. Unset: the default
   * environment's constant 0 (the jar draws from `new Random()`, `RandomFunction.java:62`, so a
   * fixture that needs real draws injects a seeded `java.util.Random` port). Conformance only.
   */
  readonly random?: TimRandomSource;
  /**
   * The description the source's lines carry (`LineLocationImpl#desc`), printed by
   * the error page as `[From <description> (line N) ]` (`PSystemError.java:282`).
   * Unset: `"string"`, as `SourceStringReader` reads a top-level source
   * (`SOURCE_STRING_DESCRIPTION`). The nested render of a `{{ }}` embed sets
   * `"block"`, as `BlockUml.convert` labels it (`BlockUml.java:119-127`). Separate
   * from `filename`, which feeds `%filename()` (`Defines.java:89-94`).
   */
  readonly sourceDescription?: string;
}

/** True when `options` asks for the jar-compatible style-input normalisation. */
export function isJarCompatibleStyleInput(options: RenderOptions | undefined): boolean {
  return (options as InternalRenderOptions | undefined)?.jarCompatibleStyleInput === true;
}

/** `options` with the jar-compatible style-input normalisation switched on (conformance renders). */
export function withJarCompatibleStyleInput(options: RenderOptions = {}): InternalRenderOptions {
  return { ...options, jarCompatibleStyleInput: true };
}

/** The explicitly injected clock, or `undefined` when the render was given none. */
export function clockOfOptions(options: RenderOptions | undefined): Clock | undefined {
  return (options as InternalRenderOptions | undefined)?.clock;
}

/** The description the source's lines carry, or `undefined` for the `"string"` default. */
export function sourceDescriptionOf(options: RenderOptions | undefined): string | undefined {
  return (options as InternalRenderOptions | undefined)?.sourceDescription;
}

/**
 * The options of a `{{ }}` embed's own render: the source `description`, and no config from the caller's theme.
 * Upstream builds the embed's `BlockUml` from its lines, which `ReadFilterAddConfig` never sees; the config's
 * skinparams reach it as the enclosing diagram's (`nested-previous.ts`). The fields no line can express are no config and have no
 * upstream counterpart: they reach the embed as they reach the diagram around it (#312, ruling of 2026-12-22).
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/EmbeddedDiagram.java:89-103
 */
export function nestedRenderOptions(options: RenderOptions | undefined, description: string): InternalRenderOptions {
  const { theme, ...own } = options ?? {};
  const unmapped = typeof theme === 'object' ? unmappedFieldsOf(theme) : undefined;
  return { ...own, ...(unmapped && { theme: unmapped as Partial<Theme> }), sourceDescription: description };
}

/** `options` with the injected `clock` (conformance renders of clock-dependent sources). */
export function withClock(options: RenderOptions, clock: Clock | undefined): InternalRenderOptions {
  return clock === undefined ? options : { ...options, clock };
}

/** The explicitly injected `%random` source, or `undefined` when the render was given none. */
export function randomOfOptions(options: RenderOptions | undefined): TimRandomSource | undefined {
  return (options as InternalRenderOptions | undefined)?.random;
}

/** `options` with the injected `%random` source (conformance renders of draw-dependent sources). */
export function withRandom(options: RenderOptions, random: TimRandomSource): InternalRenderOptions {
  return { ...options, random };
}

/** The injected clock and `%random` source, as `PreprocessOptions` fields (each omitted when not injected). */
export function injectedSeamsOf(options: RenderOptions | undefined): {
  clock: Clock | undefined;
  random: TimRandomSource | undefined;
} {
  return { clock: clockOfOptions(options), random: randomOfOptions(options) };
}
