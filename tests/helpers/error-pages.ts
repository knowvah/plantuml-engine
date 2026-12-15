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
