/**
 * What the xdot functions return (ADR-004, decision 1). A result is plain data: it survives `structuredClone`
 * and `JSON.stringify`, so it can be sent to a worker or another process, and its `xdot` saved as a file.
 *
 * Upstream PlantUML has no such output.
 */
import type { DiagramType } from '../block-extractor.js';
import { DiagramRefusal } from '../error/error-diagrams.js';
import {
  CircularIncludeError,
  CorsIncludeError,
  CspIncludeError,
  IncludeResolveError,
} from '../include-resolver-errors.js';
import { IncludeError } from '../tim/IncludeStore.js';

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
      /** The line of the source, counted from 1, when it is known. */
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

export function xdotError(reason: XdotErrorReason, message: string, line?: number): XdotError {
  return { kind: 'error', reason, message, ...(line === undefined ? {} : { line }) };
}

/** Whether `err` says that an include did not resolve. */
export function isIncludeError(err: unknown): boolean {
  return INCLUDE_ERRORS.some((kind) => err instanceof kind);
}

/** The error result of something that was thrown. */
export function xdotErrorOf(err: unknown): XdotError {
  // `RefusedLine#line` counts from 0.
  if (err instanceof DiagramRefusal) return xdotError('source', err.message, err.at && err.at.line + 1);
  const message = err instanceof Error ? err.message : String(err);
  return xdotError(isIncludeError(err) ? 'include' : 'internal', message);
}
