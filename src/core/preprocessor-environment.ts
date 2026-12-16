/**
 * The stdlib JSON half of the preprocessor's {@link TimEnvironment} (#249, sjc D3). Split out of
 * `preprocessor.ts` (500-line limit).
 */
import type { IncludeStore } from './tim/IncludeStore.js';
import type { TimEnvironment } from './tim/builtin/TimEnvironment.js';
import type { JsonValue } from './tim/expression/Token.js';

/**
 * `%load_json('<bundle/file.json>')` reads the include store's stdlib JSON
 * channel (`IncludeStore#getJsonResource`, sjc D3). The parse happens here, so
 * it runs inside `LoadJson#executeReturnFunction`'s `try` and a malformed text
 * is still `JSON parse issue in source ...`, as `Json.parse` at Stdlib.java:131
 * would be.
 *
 * No store, or a store that lacks the `getJsonResource` member: `env` unchanged,
 * whose default answers `undefined`. The stdlib wrappers (`withStdlib`,
 * `withThemes`, `BackedIncludeStore`) always define the member and forward to
 * the store they wrap, so for them an `undefined` answer, not a missing member,
 * is what means "no such JSON resource".
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/preproc/Stdlib.java#getJsonResource
 */
export function stdlibJsonEnvironment(env: TimEnvironment, includeStore: IncludeStore | undefined): TimEnvironment {
  if (includeStore?.getJsonResource === undefined) return env;
  const read = includeStore.getJsonResource.bind(includeStore);
  return {
    ...env,
    getStdlibJsonResource: (name) => {
      const text = read(name);
      return text === undefined ? undefined : (JSON.parse(text) as JsonValue);
    },
  };
}
