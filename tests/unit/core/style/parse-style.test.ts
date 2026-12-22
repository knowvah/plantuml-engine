/**
 * dsq T1: the description parse executes its `skinparam` and `<style>` declarations in source order
 * (`CommonCommands.java:64-66,89-91`), each before the first line after it; a `skinparam` marks the diagram's skin
 * param used as it executes (`CommandSkinParam.java:110`); the dispatch holds the first page's declarations only
 * (`CommandNewpage.java:68-73`).
 */
import { describe, expect, it } from 'vitest';

import { PreprocessingArtifact } from '../../../../src/core/tim/PreprocessingArtifact.js';
import { createDescriptionDiagram } from '../../../../src/diagrams/description/DescriptionDiagram.js';
import { executeStyleBefore, firstPageStyleDispatch, styleLineReader } from '../../../../src/core/style/parse-style.js';
import { descriptionSourceOf } from '../../../helpers/description-parse.js';

const SKINPARAM = 'skinparam shadowing false';
const STYLE = ['<style>', 'component { LineColor red }', '</style>'];
const SECOND_PAGE = ['newpage', 'skinparam shadowing true', '<style>', 'component { LineColor blue }', '</style>'];

describe('parse-style (dsq T1)', () => {
  it("the dispatch holds the first page's skinparam and <style>, not the second's", () => {
    const dispatch = firstPageStyleDispatch(descriptionSourceOf(SKINPARAM, ...STYLE, 'component a', ...SECOND_PAGE));
    expect(dispatch.pending.map((d) => ('key' in d ? 'skinparam' : 'style'))).toEqual(['skinparam', 'style']);
  });

  it('a source with no style source dispatches nothing', () => {
    const { styleSource: _styleSource, ...bare } = descriptionSourceOf(SKINPARAM, 'component a');
    expect(firstPageStyleDispatch(bare).pending).toEqual([]);
  });

  it('a skinparam marks the skin param used once executed, and only then', () => {
    const block = descriptionSourceOf(SKINPARAM, 'component a');
    const dispatch = firstPageStyleDispatch(block);
    const diagram = createDescriptionDiagram(block, new PreprocessingArtifact(), undefined, dispatch);
    const position = dispatch.pending[0]!.position;
    expect(executeStyleBefore(diagram, dispatch, position)).toBeNull();
    expect([diagram.isSkinParamUsed(), dispatch.pending.length]).toEqual([false, 1]);
    expect(executeStyleBefore(diagram, dispatch, position + 1)).toBeNull();
    expect([diagram.isSkinParamUsed(), dispatch.pending.length]).toEqual([true, 0]);
  });

  it('a <style> block alone leaves the skin param unused', () => {
    const block = descriptionSourceOf(...STYLE, 'component a');
    const dispatch = firstPageStyleDispatch(block);
    const diagram = createDescriptionDiagram(block, new PreprocessingArtifact(), undefined, dispatch);
    expect(executeStyleBefore(diagram, dispatch, Number.POSITIVE_INFINITY)).toBeNull();
    expect([diagram.isSkinParamUsed(), dispatch.pending.length]).toEqual([false, 0]);
  });

  it('styleLineReader counts the <style> blocks before the line and refuses nothing', () => {
    const block = descriptionSourceOf(...STYLE, 'component a', ...STYLE, 'component b');
    const dispatch = firstPageStyleDispatch(block);
    const state = { styleGeneration: -1, diagram: createDescriptionDiagram(block, new PreprocessingArtifact()) };
    const last = block.lines.length - 1;
    expect(styleLineReader(block, dispatch)(state, last)).toBeNull();
    expect([state.styleGeneration, dispatch.pending.length]).toEqual([2, 0]);
  });

  it('styleLineReader answers the refusal of a <style> block that does not parse', () => {
    const block = descriptionSourceOf('<style>', 'component { RoundCorner abc }', '</style>', 'component a');
    const dispatch = firstPageStyleDispatch(block);
    const state = { styleGeneration: 0, diagram: createDescriptionDiagram(block, new PreprocessingArtifact()) };
    expect(styleLineReader(block, dispatch)(state, block.lines.length - 1)).toMatchObject({ kind: 'execution' });
  });
});

describe('pageStyleDispatch on a source that locates no line', () => {
  it('is one page: a newpage it cannot place cuts nothing', () => {
    const {
      linePositions: _lines,
      stylePositions: _styles,
      ...block
    } = descriptionSourceOf(SKINPARAM, 'component a', ...SECOND_PAGE);
    const dispatch = firstPageStyleDispatch(block);
    expect(dispatch.pending.filter((d) => 'key' in d)).toHaveLength(2);
  });
});
