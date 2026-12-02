/**
 * dsq review: a description block parsed the way `index.ts` hands it to the engine (`core/uml-source-of-block.ts`),
 * for tests that read the style queries the parse leaves on each entity and link.
 */
import '../../src/index.js';
import { buildBlockUmls } from '../../src/core/BlockUmlBuilder.js';
import type { UmlSource } from '../../src/core/block-extractor.js';
import { umlSourceOfBlock } from '../../src/core/uml-source-of-block.js';
import type { DescriptionDiagramAST, DescriptiveNode } from '../../src/diagrams/description/ast.js';
import { parseDescription } from '../../src/diagrams/description/parser.js';

/** The `UmlSource` of the one block `lines` make between `@startuml` and `@enduml`. */
export function descriptionSourceOf(...lines: string[]): UmlSource {
  const [first] = buildBlockUmls(['@startuml', ...lines, '@enduml'].join('\n'));
  if (first === undefined || !first.ok) throw new Error('no block');
  return umlSourceOfBlock(first);
}

/** The parsed AST of `lines`; throws on a refusal. */
export function parseDescriptionLines(...lines: string[]): DescriptionDiagramAST {
  const ast = parseDescription(descriptionSourceOf(...lines));
  if (!('nodes' in ast)) throw new Error(`refused: ${JSON.stringify(ast)}`);
  return ast;
}

/** The top-level node `id` of `ast`. */
export function descriptionNode(ast: DescriptionDiagramAST, id: string): DescriptiveNode {
  const found = ast.nodes.find((n) => n.id === id);
  if (found === undefined) throw new Error(`no node ${id}`);
  return found;
}
