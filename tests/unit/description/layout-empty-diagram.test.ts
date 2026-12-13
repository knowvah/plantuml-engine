/**
 * A pass `GraphvizImageBuilder#buildImage` answers with `EntityImageSimpleEmpty` (`:210-211`, 10x10, `:168`): no jar
 * source reaches it from a description diagram (one with no entity is a class diagram), so the AST is built by hand,
 * its record beside a diagram that holds no entity.
 */
import { describe, expect, it } from 'vitest';

import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { PreprocessingArtifact } from '../../../src/core/tim/PreprocessingArtifact.js';
import { createStyleDispatch } from '../../../src/core/style/style-dispatch.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { createDescriptionDiagram } from '../../../src/diagrams/description/DescriptionDiagram.js';
import { layoutDescription } from '../../../src/diagrams/description/layout.js';
import { parseDescriptionLines } from '../../helpers/description-parse.js';

describe('the layout of a pass with no entity', () => {
  it('is the 10x10 of EntityImageSimpleEmpty before the document margin', () => {
    const ast = parseDescriptionLines('component A');
    ast.diagram = createDescriptionDiagram(
      {},
      new PreprocessingArtifact(),
      undefined,
      createStyleDispatch({ styleSource: { skin: undefined, skinparam: new Map(), styles: [] } }),
      ast.sprites,
    );
    const geo = layoutDescription(ast, defaultTheme, new DeterministicMeasurer());
    expect([geo.preChromeWidth, geo.preChromeHeight, geo.nodes]).toEqual([10, 10, []]);
  });
});
