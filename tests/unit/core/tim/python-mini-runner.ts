/**
 * Just enough of `PythonRunner` to drive `PythonMacros` and the `color` module without it: an
 * interpreter with `emit`, `macro`, `puml._text` and the colour module, run chunk by chunk. The
 * error text is what `PythonRunner.translate` gives for a Python error (the diagram line it is
 * reported on, and `puml.error`, are the runner's, tested in `PythonRunner.test.ts`).
 */
import { Interp } from '../../../../src/core/sanskrit/Interp.js';
import { ExecutionLimitError } from '../../../../src/core/sanskrit/ExecutionLimitError.js';
import { Builtin } from '../../../../src/core/sanskrit/Builtin.js';
import { PyError } from '../../../../src/core/sanskrit/PyError.js';
import { PyModule } from '../../../../src/core/sanskrit/PyModule.js';
import { PySyntaxError } from '../../../../src/core/sanskrit/PySyntaxError.js';
import { create as createColorModule } from '../../../../src/core/tim/PythonColorModule.js';
import { PythonMacros } from '../../../../src/core/tim/PythonMacros.js';

/** The name the mini runner's legacy diagram already has (`PythonMacros.LegacyNames`). */
export const LEGACY_NAME = 'legacy';

export type MiniResult = { ok: string[] | string | boolean } | { err: string };

/** `PythonRunner.emitLines`: a string with several lines is several lines of text. */
function emitLines(emitted: string[], text: string): unknown {
  for (const line of text.split(/\r?\n/u)) emitted.push(line);
  return Builtin.none();
}

function text(fn: string, args: readonly unknown[]): string {
  if (args.length !== 1) throw Builtin.typeError(`${fn}() takes exactly 1 argument (${args.length} given)`);
  if (typeof args[0] !== 'string') throw Builtin.typeError(`${fn}() argument must be str`);
  return args[0];
}

export class MiniRunner {
  readonly emitted: string[] = [];
  readonly macros: PythonMacros;
  private readonly interp = new Interp(() => undefined);

  constructor() {
    this.macros = new PythonMacros(this.interp, this.emitted, { exists: (name) => name === LEGACY_NAME });
    const puml = new PyModule('puml');
    puml.put('emit', (_in, a) => emitLines(this.emitted, text('emit', a)));
    puml.put('macro', (_in, a) => this.macros.macro(a));
    puml.put('_text', (_in, a) => emitLines(this.emitted, this.macros.expand(text('_text', a))));
    this.interp.addModule(puml);
    this.interp.addModule(createColorModule());
    this.interp.setGlobal('puml', puml);
    this.interp.setGlobal('color', this.interp.getModule('color'));
    this.interp.setGlobal('emit', puml.get('emit'));
    this.interp.setGlobal('macro', puml.get('macro'));
    this.interp.setMaxSteps(10_000_000);
  }

  /** `PythonRunner.run` without the diagram lines. */
  run(code: string): MiniResult {
    this.emitted.length = 0;
    return this.guarded(() => {
      this.interp.run(code, '<mini>');
      return [...this.emitted];
    });
  }

  /** `PythonRunner.expandMacros`. */
  expand(textLine: string): MiniResult {
    return this.guarded(() => this.macros.expand(textLine));
  }

  private guarded(body: () => string[] | string): MiniResult {
    try {
      return { ok: body() };
    } catch (e) {
      if (e instanceof PySyntaxError) return { err: `Python syntax error: ${e.detail} (column ${e.col + 1})` };
      if (e instanceof PyError) {
        const t = e.text();
        return { err: `Python error: ${e.typeName()}${t === '' ? '' : `: ${t}`}` };
      }
      if (e instanceof ExecutionLimitError) return { err: `Python error: ${e.message}` };
      throw e;
    }
  }
}
