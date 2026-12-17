/**
 * Draws a `PSystemError` (and the black-on-white Welcome / Unsupported pages)
 * to SVG.
 *
 * This is the drawing half of upstream's `PSystemError#getTextBlock` and
 * `GraphicStrings`, composed out of `error-block.ts`'s `TextBlock` model:
 * the error page proper (`error-page-exact.ts`), the Welcome block with the
 * PlantUML logo stacked on top of it when the source is shorter than 5
 * lines, and the Arecibo image beside it when the source mentions
 * "arecibo" (unwind2-S8). The document ROOT goes through
 * `core/klimt/document-shell.ts#assembleDocumentShell` (CDD T32) with
 * `diagramType: undefined`: the jar's error/Welcome/Unsupported pages carry
 * no `data-diagram-type` root attribute.
 *
 * The time-based messages are not drawn: see {@link renderPSystemError}.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/error/PSystemError.java#getTextBlock
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/shape/GraphicStrings.java
 */

import type { StringMeasurer } from '../measurer.js';
import { ARECIBO_IMAGE } from './arecibo-image.js';
import { imageBlock, mergeLR, mergeTB, renderErrorBlock, withMargin } from './error-block.js';
import type { ErrorBlock } from './error-block.js';
import { errorPageBlock } from './error-page-exact.js';
import { blackOnWhite } from './graphic-strings.js';
import type { GraphicPosition } from './graphic-strings.js';
import { PLANTUML_LOGO } from './plantuml-logo.js';
import type { PSystemError } from './PSystemError.js';
import { PSystemWelcome } from './PSystemWelcome.js';
import type { PSystemUnsupported } from './PSystemUnsupported.js';

// --- Public API ---------------------------------------------------------

// Instrumentation seam for the aepp error-page survey. When set, every
// renderPSystemError() call (the single draw point of every upstream
// `PSystemError` page: syntax error, Empty description, preprocessor, crash)
// notifies it, so a harness learns "our render is an error page" from the
// render path rather than by sniffing SVG text. Welcome and Unsupported pages
// are not `PSystemError`s and never notify, nor does the no-valid-start image
// (`error-diagrams.ts#noValidStartSvg`, #263). Undefined (no-op) by default and in
// every production path; deliberately not exported from `src/index.ts`.
// Code review: errorPageObserver is a shared module-level global set via setErrorPageObserver; concurrent render() calls from the same process that both install an observer will race. Revisit if oracle/parity tests are ever parallelized within a single worker.
let errorPageObserver: ((system: PSystemError) => void) | undefined;

/** The observer receives the `PSystemError` it is drawing (so a test can read `getFirstError()`); a `() => void` still fits. */
export function setErrorPageObserver(fn: ((system: PSystemError) => void) | undefined): void {
  errorPageObserver = fn;
}

/** Welcome block placement on an error page (`PSystemError.java:255-258`). */
const WELCOME_ON_ERROR: GraphicPosition = 'BACKGROUND_CORNER_TOP_RIGHT';

/** `source-contains: arecibo`, the one rule of upstream's
 *  `src/main/resources/net/sourceforge/plantuml/error/messages.yaml` that the
 *  source rather than the clock selects (`MessageRule.java#matches`). */
const ARECIBO = 'arecibo';

/** `TextBlockUtils.withMargin(result, 1, 1)` (`MessageRenderer.java#render`). */
const MESSAGE_MARGIN = 1;

/**
 * Render the error diagram (`PSystemError#getTextBlock`,
 * `PSystemError.java:214-235`): the Welcome block (with the logo) on top for
 * a source of fewer than 5 lines, and the Arecibo image to the right when
 * the source mentions it.
 *
 * Upstream picks ONE message, the first matching rule of `messages.yaml`
 * (`MessageSelector.java#select`): a GitHub Sponsors banner every tenth
 * minute, Patreon at minutes 1/8/13/55, Liberapay at 15, and the Arecibo rule
 * only on the other 49 minutes. `src/` reads no clock, and only a licence or
 * Vega mode silences the clock rules; this draws what the jar draws on those
 * 49 minutes, which is what every cached error-page golden shows.
 */
export function renderPSystemError(system: PSystemError, measurer: StringMeasurer): string {
  errorPageObserver?.(system);
  let result: ErrorBlock = errorPageBlock(system, measurer);
  if (system.getTotalLineCountLessThan5()) {
    const welcome = new PSystemWelcome(WELCOME_ON_ERROR);
    result = mergeTB(welcomeBlock(welcome, measurer), result);
  }
  if (system.containsIgnoreCase(ARECIBO))
    result = mergeLR(result, withMargin(imageBlock(ARECIBO_IMAGE), MESSAGE_MARGIN));
  return renderErrorBlock(result);
}

/** `PSystemWelcome#getTextBlock`: the logo only when placed. @see PSystemWelcome.java */
function welcomeBlock(system: PSystemWelcome, measurer: StringMeasurer): ErrorBlock {
  const position = system.getPosition();
  return position === undefined
    ? blackOnWhite(system.getStrings(), measurer)
    : blackOnWhite(system.getStrings(), measurer, { img: PLANTUML_LOGO, position });
}

/** @see ~/git/plantuml/.../error/PSystemUnsupported.java#getTextBlock */
export function renderPSystemUnsupported(system: PSystemUnsupported, measurer: StringMeasurer): string {
  const position: GraphicPosition = 'BACKGROUND_CORNER_TOP_RIGHT';
  return renderErrorBlock(blackOnWhite(system.getStrings(), measurer, { img: PLANTUML_LOGO, position }));
}

/** @see ~/git/plantuml/.../eggs/PSystemWelcome.java#getTextBlock */
export function renderPSystemWelcome(system: PSystemWelcome, measurer: StringMeasurer): string {
  return renderErrorBlock(welcomeBlock(system, measurer));
}
