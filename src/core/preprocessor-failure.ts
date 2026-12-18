/**
 * The located-line helpers `preprocessor.ts` builds a `PreprocessorFailure`
 * and its `BlockUml#data` with -- split out of `preprocessor.ts` (500-line cap).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TimLoader.java#load
 */
import { EaterException } from './tim/EaterException.js';
import { StringLocated } from './tim/StringLocated.js';
import type { TContext } from './tim/TContext.js';
import { foldStdlibSprites } from './tim/stdlib-sprite-compile.js';
import { mutateExpands1 } from './uml-source-lines.js';

/**
 * `TimLoader#load`'s catch: `context.getResultList().add(e.getLocation()
 * .withErrorPreprocessor(e.getMessage()))`, then `BlockUml`'s
 * `Jaws.mutateExpands1(tmp)`. A throw that is not an `EaterException` (this
 * port's include errors) has no upstream location; its marked trace line
 * stands in for it. Stdlib sprites are the compiled lines the jar reads.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TimLoader.java:76-85
 */
export function failureDataOf(context: TContext, e: unknown, trace: readonly StringLocated[]): StringLocated[] {
  const location = e instanceof EaterException ? e.getLocation() : undefined;
  const errorLine = location instanceof StringLocated ? location.withErrorPreprocessor(messageOf(e)) : trace.at(-1);
  const result = [...foldStdlibSprites(context.getResultList()).lines];
  if (errorLine !== undefined) result.push(errorLine);
  return mutateExpands1(result);
}

/** @see ~/git/plantuml/.../tim/TimLoader.java#changeLastLine */
export function markLastLine(debug: readonly StringLocated[], message: string): readonly StringLocated[] {
  const num = debug.length - 1;
  if (num < 0) return debug;

  const result = [...debug];
  result[num] = debug[num]!.withErrorPreprocessor(message);
  return result;
}

/**
 * An `EaterException`'s message is the error text upstream prints verbatim. Any
 * other throw has no upstream counterpart here, so it is reported as it reads.
 */
export function messageOf(e: unknown): string {
  if (e instanceof EaterException) return e.getMessage();

  return e instanceof Error ? e.message : String(e);
}
