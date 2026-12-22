/**
 * csq T2: a class block parsed the way `index.ts` hands it to the engine (`core/uml-source-of-block.ts`), for tests that
 * read the style builders the parse leaves on each entity and link. `description-parse.ts` is description's.
 */
import '../../src/index.js';
import { buildBlockUmls } from '../../src/core/BlockUmlBuilder.js';
import type { UmlSource } from '../../src/core/block-extractor.js';
import { umlSourceOfBlock } from '../../src/core/uml-source-of-block.js';
import type { ClassDiagramAST, Classifier } from '../../src/diagrams/class/ast.js';
import { parseClass } from '../../src/diagrams/class/parser.js';

/** The `UmlSource` of the one block `lines` make between `@startuml` and `@enduml`. */
export function classSourceOf(...lines: string[]): UmlSource {
  const [first] = buildBlockUmls(['@startuml', ...lines, '@enduml'].join('\n'));
  if (first === undefined || !first.ok) throw new Error('no block');
  return umlSourceOfBlock(first);
}

/** The parsed AST of `lines`; throws on a refusal. */
export function parseClassLines(...lines: string[]): ClassDiagramAST {
  const ast = parseClass(classSourceOf(...lines));
  if (!('classifiers' in ast)) throw new Error(`refused: ${JSON.stringify(ast)}`);
  return ast;
}

/** The classifier `id` of `ast`. */
export function classifierOf(ast: ClassDiagramAST, id: string): Classifier {
  const found = ast.classifiers.find((c) => c.id === id);
  if (found === undefined) throw new Error(`no classifier ${id}`);
  return found;
}
