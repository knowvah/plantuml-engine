import { describe, expect, it } from 'vitest';
import { readBlockUmls } from '../../../../src/core/BlockUmlBuilder.js';
import { DiagramRefusal } from '../../../../src/core/error/error-diagrams.js';
import { IncludeResolveError } from '../../../../src/core/include-resolver-errors.js';
import { Back } from '../../../../src/core/klimt/Back.js';
import { Fore } from '../../../../src/core/klimt/Fore.js';
import { ColorMapper } from '../../../../src/core/klimt/color/ColorMapper.js';
import type { UGraphic } from '../../../../src/core/klimt/UGraphic.js';
import { URectangle } from '../../../../src/core/klimt/shape/URectangle.js';
import { jarMeasurer } from '../../../../src/core/measurer-jar.js';
import type { PreprocessorFailure } from '../../../../src/core/preprocessor.js';
import { IncludeNotFoundError, MapIncludeStore } from '../../../../src/core/tim/IncludeStore.js';
import { StringLocated } from '../../../../src/core/tim/StringLocated.js';
import { XDOT_OUTPUT, xdotOf } from '../../../../src/core/xdot-export/xdot-output.js';
import type { XdotPicture } from '../../../../src/core/xdot-export/xdot-picture.js';
import { xdotErrorOf } from '../../../../src/core/xdot-export/xdot-result.js';
import { renderXdotSync } from '../../../../src/index.js';
import { readBack } from '../../../helpers/xdot-graph.js';

function picture(over: Partial<XdotPicture> = {}): XdotPicture {
  return {
    width: 40,
    height: 20,
    option: { backcolor: undefined, colorMapper: ColorMapper.IDENTITY },
    draw: (ug: UGraphic) => ug.apply(new Fore('#000000')).apply(new Back('#000000')).draw(URectangle.build(10, 5)),
    elements: [],
    links: [],
    ...over,
  };
}

function drawn(over?: Partial<XdotPicture>): string {
  const result = xdotOf(picture(over), jarMeasurer);
  if (result.kind !== 'graph') throw new Error(JSON.stringify(result));
  return readBack(result.xdot).graph['_draw_'] ?? '';
}

describe('xdotOf', () => {
  it('draws the page without a background when the picture names none, or has no size', () => {
    expect(drawn()).toBe('S 15 -setlinewidth(1) S 5 -solid c 7 -#000000 C 7 -#000000 P 4 0 20 10 20 10 15 0 15 ');
    expect(drawn({ option: { backcolor: '#FF0000' }, width: 0 })).not.toContain('#ff0000');
  });

  it('draws the background of the page first', () => {
    expect(drawn({ option: { backcolor: '#FF0000' } })).toMatch(/^S [^P]* C 7 -#ff0000 P 4 0 20 40 20 40 0 0 0 /);
  });
});

describe('xdotErrorOf', () => {
  it('reads a refusal as the source, with its line counted from 1 when it names one', () => {
    expect(xdotErrorOf(new DiagramRefusal('Syntax Error?', { line: 4 }, 'description'))).toEqual({
      kind: 'error',
      reason: 'source',
      message: 'Syntax Error?',
      line: 5,
    });
    expect(xdotErrorOf(new DiagramRefusal('No diagram', undefined, undefined))).toEqual({
      kind: 'error',
      reason: 'source',
      message: 'No diagram',
    });
  });

  it('reads what the include resolver and the interpreter throw for an include as an include', () => {
    expect(xdotErrorOf(new IncludeResolveError('offline', 'https://example.org/x.puml'))).toMatchObject({
      reason: 'include',
    });
    expect(xdotErrorOf(new IncludeNotFoundError('x.puml'))).toMatchObject({ reason: 'include' });
  });

  it('reads anything else as a fault of the library, a thrown value that is no Error too', () => {
    expect(xdotErrorOf(new TypeError('x is not a function'))).toEqual({
      kind: 'error',
      reason: 'internal',
      message: 'x is not a function',
    });
    expect(xdotErrorOf('thrown text')).toEqual({ kind: 'error', reason: 'internal', message: 'thrown text' });
  });
});

describe('XDOT_OUTPUT: a refusal of a block', () => {
  const [block] = readBlockUmls('@startuml\nrectangle A\nrectangle B\n@enduml').blocks;
  if (block?.ok !== true) throw new Error('the block does not preprocess');

  it('has no line when the refusal names none', () => {
    const refusal = new DiagramRefusal('No diagram', undefined, undefined);
    expect(XDOT_OUTPUT.blockError(block, refusal, undefined)).toEqual({
      kind: 'error',
      reason: 'source',
      message: 'No diagram',
    });
  });

  it('is on the line that the refusal names, for a line of the source itself', () => {
    const refusal = new DiagramRefusal('Syntax Error?', { line: 2, traceIndex: 2 }, 'description');
    expect(XDOT_OUTPUT.blockError(block, refusal, undefined)).toMatchObject({ reason: 'source', line: 3 });
  });
});

describe('XDOT_OUTPUT: a failure of the preprocessor', () => {
  it('says that an include is the reason when the interpreter could not open one', () => {
    const source = '@startuml\nrectangle A\n!include nosuch.puml\n@enduml';
    expect(renderXdotSync(source, { includeStore: new MapIncludeStore() })).toMatchObject({
      kind: 'error',
      reason: 'include',
      line: 3,
    });
  });

  it('has no message and no line when the interpreter ran no line', () => {
    const failure: PreprocessorFailure = { input: [], trace: [], data: [], cause: new Error('early') };
    expect(XDOT_OUTPUT.preprocessorError(failure, undefined)).toEqual({ kind: 'error', reason: 'source', message: '' });
    const unplaced = { ...failure, trace: [new StringLocated('!x', undefined).withErrorPreprocessor('bad')] };
    expect(XDOT_OUTPUT.preprocessorError(unplaced, undefined)).toEqual({
      kind: 'error',
      reason: 'source',
      message: 'bad',
    });
  });
});
