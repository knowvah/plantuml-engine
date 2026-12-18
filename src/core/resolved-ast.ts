import { upstreamTypeOf } from './block-extractor.js';
import { humanReadableName } from './diagram-type-set.js';
import type { Resolution } from './dispatcher.js';
import { DiagramRefusal } from './error/error-diagrams.js';

/**
 * The one place a `ParseRefusal` becomes an error diagram.
 *
 * D1 makes refusal a RETURN, not a throw, because upstream reserves `throw`
 * for its `catch (Throwable t)` crash path (`PSystemBuilder.java:261-268`),
 * which draws a different page — "Fatal crash error". A refusal is upstream's
 * `PSystemError`, and this port already models that: `DiagramRefusal` carries
 * the offending line and the assumed diagram type through to
 * `blockErrorSvg`/`PSystemErrorV2`, so the page lands where the jar's lands. The
 * throw here is an internal jump to the surrounding `catch`, not the plugin
 * contract — plugins still return.
 *
 * The refusal reaching this point is the MERGED one: every candidate refused,
 * and `resolve()` already applied upstream's max-score tie-break (D2), so the
 * engine named on the page is the one that got furthest.
 */
export function astOf(resolution: Resolution): unknown {
  if (resolution.refusal === undefined) return resolution.ast;
  // The page names the factory's `DiagramType#humanReadableName`, not this port's routing key
  // (`activity-legacy` prints `activity`, `description` prints `component`).
  const assumed = humanReadableName(upstreamTypeOf(resolution.plugin.type));
  const { message, rootCause } = resolution.refusal;
  throw new DiagramRefusal(message, resolution.refusal, assumed, rootCause);
}
