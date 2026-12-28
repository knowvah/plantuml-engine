/**
 * What the xdot functions return (ADR-004, decision 1). A result is plain data: it survives `structuredClone`
 * and `JSON.stringify`, so it can be sent to a worker or another process, and its `xdot` saved as a file.
 *
 * Upstream PlantUML has no such output.
 */
import type { DiagramType } from '../block-extractor.js';
import type { BlockUmlOk } from '../BlockUmlBuilder.js';
import { DiagramRefusal, refusedLineOf } from '../error/error-diagrams.js';
import {
  CircularIncludeError,
  CorsIncludeError,
  CspIncludeError,
  IncludeResolveError,
} from '../include-resolver-errors.js';
import { IncludeError } from '../tim/IncludeStore.js';
import { callerPositionOf } from '../tim/TopLineLocation.js';

/** Why there is no graph: the author's source, an include that did not resolve, or a fault of this library. */
export type XdotErrorReason = 'source' | 'include' | 'internal';

export type XdotResult =
  | {
      readonly kind: 'graph';
      /** The diagram as `dot -Txdot` writes a graph: DOT text with positions and drawing steps. */
      readonly xdot: string;
      /** How many nodes and edges the text has. */
      readonly nodes: number;
      readonly edges: number;
    }
  | {
      /** The diagram is of a type that is not drawn as a graph. The SVG functions draw it. */
      readonly kind: 'unsupported';
      readonly diagramType: DiagramType;
    }
  | {
      readonly kind: 'error';
      readonly reason: XdotErrorReason;
      readonly message: string;
      /**
       * The line of the caller's source, counted from 1, when it is known. For a fault in an included file, in
       * a theme or in the body of a procedure, it is the line of the source that includes it or calls it.
       */
      readonly line?: number;
    };

/** The result of a kind `error`. */
export type XdotError = Extract<XdotResult, { kind: 'error' }>;

/** What the include resolver throws, and what the interpreter throws for an include it cannot open. */
const INCLUDE_ERRORS = [
  IncludeResolveError,
  CspIncludeError,
  CorsIncludeError,
  CircularIncludeError,
  IncludeError,
] as const;

/** An error at `position`, a line of the source counted from 0, when it is known. */
export function xdotError(reason: XdotErrorReason, message: string, position?: number): XdotError {
  return { kind: 'error', reason, message, ...(position === undefined ? {} : { line: position + 1 }) };
}

/** Whether `err` says that an include did not resolve. */
export function isIncludeError(err: unknown): boolean {
  return INCLUDE_ERRORS.some((kind) => err instanceof kind);
}

/** What something that was thrown says. */
export function messageOf(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/**
 * Where a refusal stands in the caller's source. `RefusedLine#line` is the line the refused command starts on,
 * in the text that holds it; for a command that an include or a procedure added, the line that called for it
 * is the one in the source.
 */
function refusedPosition(block: BlockUmlOk, refusal: DiagramRefusal): number | undefined {
  if (refusal.at === undefined) return undefined;
  return callerPositionOf(refusedLineOf(block, refusal)) ?? refusal.at.line;
}

/** The error result of something that was thrown while `block` was parsed, laid out or drawn. */
export function xdotErrorOf(err: unknown, block?: BlockUmlOk): XdotError {
  if (err instanceof DiagramRefusal) {
    return xdotError('source', err.message, block === undefined ? err.at?.line : refusedPosition(block, err));
  }
  return xdotError(isIncludeError(err) ? 'include' : 'internal', messageOf(err));
}
