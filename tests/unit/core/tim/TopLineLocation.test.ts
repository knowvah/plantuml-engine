import { describe, expect, it } from 'vitest';
import { LineLocationImpl } from '../../../../src/core/tim/LineLocationImpl.js';
import { StringLocated } from '../../../../src/core/tim/StringLocated.js';
import {
  callerPositionOf,
  readLocationOf,
  TopLineLocation,
  topLinePositionOf,
  TopLineTracker,
} from '../../../../src/core/tim/TopLineLocation.js';
import { preprocess } from '../../../../src/core/preprocessor.js';
import { buildBlockUml, rawBlocksOf } from '../../../../src/core/BlockUmlBuilder.js';
import { MapIncludeStore } from '../../../../src/core/tim/IncludeStore.js';

const INCLUDE_LINE = new LineLocationImpl('string', undefined, 4);
const READ_AT = new LineLocationImpl('parts.puml', INCLUDE_LINE, 7);

function lineAt(position: number, text = 'x'): StringLocated {
  return new StringLocated(text, new LineLocationImpl('string', undefined, position));
}

describe('TopLineLocation', () => {
  const location = new TopLineLocation(READ_AT, 4, false);

  it('is the location the line was read at, for every reader of a location', () => {
    expect([location.getDescription(), location.getPosition(), location.getParent()]).toEqual([
      'parts.puml',
      7,
      INCLUDE_LINE,
    ]);
    expect(location.toString()).toBe('parts.puml : 7');
    expect(location).toEqual(READ_AT);
  });

  it('knows the top line, and the object the line was read at', () => {
    expect(location.getTopLinePosition()).toBe(4);
    expect(location.getReadLocation()).toBe(READ_AT);
    expect(readLocationOf(location)).toBe(READ_AT);
    expect(readLocationOf(READ_AT)).toBe(READ_AT);
  });

  it('gives the top line of a line that has one, and none of a line that the interpreter did not add', () => {
    expect(topLinePositionOf(new StringLocated('x', location))).toBe(4);
    expect(topLinePositionOf(new StringLocated('x', READ_AT))).toBeUndefined();
    expect(topLinePositionOf(new StringLocated('x', undefined))).toBeUndefined();
    expect(topLinePositionOf(undefined)).toBeUndefined();
  });
});

describe('callerPositionOf', () => {
  it('is the top line of a line that an include or a procedure added', () => {
    expect(callerPositionOf(new StringLocated('x', new TopLineLocation(READ_AT, 4, false)))).toBe(4);
  });

  it('is undefined for a top line itself, and for a line that the interpreter did not add', () => {
    const top = new TopLineLocation(INCLUDE_LINE, 4, true);
    expect(top.isTopLine()).toBe(true);
    expect(callerPositionOf(new StringLocated('x', top))).toBeUndefined();
    expect(callerPositionOf(new StringLocated('x', READ_AT))).toBeUndefined();
    expect(callerPositionOf(undefined)).toBeUndefined();
  });
});

describe('TopLineTracker', () => {
  it('says which lines of the result are top lines themselves', () => {
    const tracker = new TopLineTracker([]);
    const top = lineAt(2);
    tracker.enter();
    tracker.running(top);
    expect(callerPositionOf(tracker.located(new StringLocated('as written', top.getLocation())))).toBeUndefined();
    expect(callerPositionOf(tracker.located(new StringLocated('added', READ_AT)))).toBe(2);
  });

  it('after a failure, gives the top line that called for the line that failed', () => {
    const trace: StringLocated[] = [];
    const tracker = new TopLineTracker(trace);
    expect(tracker.getCallerPosition()).toBeUndefined();
    tracker.enter();
    trace.push(lineAt(1));
    tracker.running(lineAt(1));
    // A code iterator runs line 3, an assignment, without `running`: the trace says that it is the top line.
    trace.push(lineAt(3));
    tracker.enter();
    trace.push(new StringLocated('in a function', READ_AT));
    tracker.failed();
    tracker.leave();
    tracker.failed();
    tracker.leave();
    expect(tracker.getCallerPosition()).toBe(3);
  });

  it('after a failure of a top line, gives nothing: the line is in the document at its own position', () => {
    const trace: StringLocated[] = [];
    const tracker = new TopLineTracker(trace);
    tracker.enter();
    trace.push(lineAt(1));
    tracker.running(lineAt(1));
    trace.push(lineAt(2));
    tracker.failed();
    tracker.leave();
    expect(tracker.getCallerPosition()).toBeUndefined();
  });

  it('forgets a failure that the interpreter went on after', () => {
    const trace: StringLocated[] = [lineAt(1)];
    const tracker = new TopLineTracker(trace);
    tracker.enter();
    tracker.running(lineAt(1));
    tracker.enter();
    tracker.failed();
    tracker.leave();
    tracker.running(lineAt(2));
    tracker.failed();
    tracker.leave();
    expect(tracker.getCallerPosition()).toBeUndefined();
  });

  it('follows the line that the outermost call runs, not those of a nested call', () => {
    const tracker = new TopLineTracker([]);
    tracker.enter();
    tracker.running(lineAt(2));
    expect(topLinePositionOf(tracker.located(lineAt(2)))).toBe(2);
    tracker.enter();
    tracker.running(new StringLocated('in a procedure', READ_AT));
    expect(topLinePositionOf(tracker.located(new StringLocated('added', READ_AT)))).toBe(2);
    tracker.leave();
    tracker.running(lineAt(3));
    expect(topLinePositionOf(tracker.located(lineAt(3)))).toBe(3);
    tracker.leave();
  });

  it('keeps the text, the type and the error of the line it places', () => {
    const tracker = new TopLineTracker([]);
    tracker.enter();
    tracker.running(lineAt(5));
    const placed = tracker.located(new StringLocated('!foo', READ_AT, 'PLAIN', 'bad'));
    expect([placed.getString(), placed.getType(), placed.getPreprocessorError()]).toEqual(['!foo', 'PLAIN', 'bad']);
    expect(placed.getLocation()).toEqual(READ_AT);
  });

  it('leaves a line as it is when it has no location, or when no line was run yet', () => {
    const tracker = new TopLineTracker([]);
    const early = lineAt(1);
    expect(tracker.located(early)).toBe(early);
    tracker.enter();
    tracker.running(lineAt(1));
    const unplaced = new StringLocated('x', undefined);
    expect(tracker.located(unplaced)).toBe(unplaced);
  });
});

describe('the interpreter: the top line of each line of its result', () => {
  function topLines(source: string, includeStore?: MapIncludeStore): [string, number | undefined][] {
    const [raw] = rawBlocksOf(source);
    const block = buildBlockUml(raw!, includeStore === undefined ? undefined : { includeStore });
    if (!block.ok) throw new Error('the block does not preprocess');
    return block.source.lines.map((line, i) => [line, block.source.topLinePositions![i]]);
  }

  it('is the line itself for a line of the document', () => {
    expect(topLines('@startuml\nrectangle a\n\nrectangle b\n@enduml')).toEqual([
      ['rectangle a', 1],
      ['', 2],
      ['rectangle b', 3],
    ]);
  });

  it('is the include for the lines of an included resource, with or without a location chain', () => {
    const store = new MapIncludeStore();
    store.set('parts.puml', 'rectangle one\nrectangle two');
    store.set('blocks.puml', '@startuml(id=PART)\nrectangle three\n@enduml');
    const source = '@startuml\nrectangle a\n!include parts.puml\n!include blocks.puml!PART\nrectangle b\n@enduml';
    expect(topLines(source, store)).toEqual([
      ['rectangle a', 1],
      ['rectangle one', 2],
      ['rectangle two', 2],
      ['rectangle three', 3],
      ['rectangle b', 4],
    ]);
  });

  it('is the call for what a procedure adds, also a procedure that an include defines', () => {
    const store = new MapIncludeStore();
    store.set('lib.puml', '!procedure $box($name)\nrectangle $name\nnote right of $name : made\n!endprocedure');
    const source = '@startuml\n!include lib.puml\n$box("a")\n\n$box("b")\n@enduml';
    expect(topLines(source, store)).toEqual([
      ['rectangle a', 2],
      ['note right of a : made', 2],
      ['', 3],
      ['rectangle b', 4],
      ['note right of b : made', 4],
    ]);
  });

  it('says of each line whether a top line called for it, and which', () => {
    const store = new MapIncludeStore();
    store.set('lib.puml', '!procedure $box($name)\nrectangle $name\n!endprocedure');
    const source = '@startuml\n!include lib.puml\nrectangle own\n$box("a")\n@enduml';
    const [raw] = rawBlocksOf(source);
    const block = buildBlockUml(raw!, { includeStore: store });
    if (!block.ok) throw new Error('the block does not preprocess');
    expect(block.source.lines.map((line, i) => [line, block.source.callerPositions![i]])).toEqual([
      ['rectangle own', undefined],
      ['rectangle a', 3],
    ]);
  });

  it('is the line of the body for a loop, which runs at the top', () => {
    const source = '@startuml\n!$i = 0\n!while $i < 2\nrectangle r$i\n!$i = $i + 1\n!endwhile\n@enduml';
    expect(topLines(source)).toEqual([
      ['rectangle r0', 3],
      ['rectangle r1', 3],
    ]);
  });

  it('does not change what the preprocessor gives', () => {
    const store = new MapIncludeStore();
    store.set('parts.puml', 'rectangle one');
    const result = preprocess('@startuml\n!include parts.puml\nrectangle a\n@enduml', undefined, {
      includeStore: store,
    });
    expect(result.lines).toEqual(['@startuml', 'rectangle one', 'rectangle a', '@enduml']);
    expect(result.linePositions).toEqual([0, 0, 2, 3]);
  });
});
