/**
 * The error pages a render draws, as upstream's VegaTest reads them (`VegaInputFile#checkErrorExpectations`,
 * VegaInputFile.java:615-647, takes the first error of the first page).
 */
import type { PSystemError } from '../../src/core/error/PSystemError.js';
import { setErrorPageObserver } from '../../src/core/error/error-renderer.js';

/**
 * The error pages `render` draws, in order. The observer is a module-level global (error-renderer.ts:42), so this
 * stays synchronous: nothing else can render between installing and clearing it.
 */
export function errorPagesOf(render: () => void): PSystemError[] {
  const drawn: PSystemError[] = [];
  setErrorPageObserver((system) => {
    drawn.push(system);
  });
  try {
    render();
  } finally {
    setErrorPageObserver(undefined);
  }
  return drawn;
}

/** The error pages an async render draws, in order. The caller must not run another render concurrently. */
export async function errorPagesOfAsync(render: () => Promise<unknown>): Promise<PSystemError[]> {
  const drawn: PSystemError[] = [];
  setErrorPageObserver((system) => {
    drawn.push(system);
  });
  try {
    await render();
  } finally {
    setErrorPageObserver(undefined);
  }
  return drawn;
}

/**
 * The error a `%load_json('<bundle/file>')` page shows when the bundle has a JSON channel without `file`: the jar's
 * uncaught `NullPointerException` (Stdlib.java:131), as `StdlibStore.ts#resolveJsonResource` words it.
 */
export const missingKeyError = (file: string, bundle: string): string =>
  `no JSON resource '${file}' in stdlib bundle '${bundle}'`;
