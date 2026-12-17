/**
 * The ELK backend, loaded on demand (eeb D3). This module is the ONLY place
 * under `src/` that imports `@knowvah/elk-engine` as a value (fitness test
 * `tests/unit/elk/elk-import-boundary.test.ts`), and it does so through a
 * dynamic `import()`, so the package is fetched only for a diagram laid out
 * by ELK (`CucaDiagram.java:478-479`, `isUseElk()`).
 */
import type { ElkBackend } from './elk-backend.js';
import { createElkEngineBackend } from './elk-engine-backend.js';

export type { ElkBackend } from './elk-backend.js';

/**
 * A new elk-engine-backed `ElkBackend`. Pass it as `RenderOptions.elk` to lay
 * out `!pragma layout elk` diagrams with `renderSync`; `render()` calls this
 * itself when it needs one and none was passed.
 *
 * elk-engine is a synchronous TypeScript port of ELK that starts no worker of
 * its own. Node and a browser main thread are tested; a Web Worker is not.
 */
export async function loadElk(): Promise<ElkBackend> {
  const module = await import('@knowvah/elk-engine');
  return createElkEngineBackend(module);
}
