import { describe, expect, it } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { nestedRenderOptions, type InternalRenderOptions } from '../../../src/core/internal-render-options.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { callerConfigOf } from '../../../src/core/theme-config.js';

// Code review: `as never` fixtures are not type-checked. Revisit if a theme field is renamed or retyped.
describe('nestedRenderOptions', () => {
  const measurer = new DeterministicMeasurer();

  it('keeps the other options and labels the lines', () => {
    const options: InternalRenderOptions = { measurer, theme: 'dark', jarCompatibleStyleInput: true };
    expect(nestedRenderOptions(options, 'block')).toMatchObject({
      measurer,
      jarCompatibleStyleInput: true,
      sourceDescription: 'block',
    });
  });

  it.each([['dark'], [{ colors: { border: '#123456' } }]])('writes no config line into the embed for %j', (theme) => {
    expect(callerConfigOf({ theme } as never)).not.toEqual([]);
    expect(callerConfigOf(nestedRenderOptions({ theme } as never, 'block'))).toEqual([]);
  });

  it('keeps only the fields of a theme object that no config line can express', () => {
    const sequence = { participantGap: 200, activationWidth: 10 };
    const theme = { fontSize: 20, colors: { border: '#123456' }, sequence } as never;
    expect(nestedRenderOptions({ theme }, 'block')).toEqual({ theme: { sequence }, sourceDescription: 'block' });
  });

  it.each([['dark'], [null], [{ fontSize: 20 }]])('has no theme for %j, which has no such field', (theme) => {
    expect(nestedRenderOptions({ theme } as never, 'block')).toEqual({ sourceDescription: 'block' });
  });

  it("spaces the participants of an embed by the caller's participantGap", () => {
    const source = [
      '@startuml',
      'participant X',
      'note over X',
      '{{',
      'Alice -> Bob : hi',
      '}}',
      'end note',
      '@enduml',
    ].join('\n');
    const embedWidth = (options: InternalRenderOptions): number =>
      Number(/<image width="(\d+)"/.exec(renderSync(source, { measurer, ...options }))?.[1]);
    const gapOf = (participantGap: number) => embedWidth({ theme: { sequence: { participantGap } } as never });
    expect(gapOf(300) - gapOf(200)).toBe(100);
  });

  it('takes a render without options', () => {
    expect(nestedRenderOptions(undefined, 'block')).toEqual({ sourceDescription: 'block' });
  });
});
