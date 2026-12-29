/**
 * Object member separator spacing round-trip.
 *
 * Upstream never reconstructs a member's display text: `Member`'s constructor
 * stores the raw line verbatim (only `StringUtils.trin`-trimmed at the ends
 * and guillemet-managed) and `getDisplay(false)` hands that same string back,
 * so `a=1` renders as `a=1` and `a  =  1` keeps both runs of spaces
 * (`cucadiagram/Member.java`, constructor + `getDisplayWithoutVisibilityChar`).
 *
 * The drawn text is core's `Member#getDisplay` (`EntityImageObject`, `MethodsOrFieldsArea`); the parsed `name`/`type`
 * split of the AST stays what the commands read.
 *
 * `DeterministicMeasurer` measures a space as width 0, so no geometry sees the spacing: only the `<text>` content
 * differs. The jar's own is `tests/fixtures/class-entity-images/object-separator-spacing.svg`.
 *
 * @see ~/git/plantuml/.../cucadiagram/Member.java (constructor)
 * @see .agent-notes/si20-object-body-is-bodyenhanced1.md
 */

import { describe, it, expect } from 'vitest';
import { parseClass } from './parse-helper.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../src/index.js';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import type { Member } from '../../../src/diagrams/class/ast.js';

/** The members of a one-object diagram whose body is `fieldLines`. */
function membersOf(...fieldLines: string[]): Member[] {
  const lines = ['object AA {', ...fieldLines, '}'];
  const block: UmlSource = { lines, type: 'class' };
  const ast = parseClass(block);
  const aa = ast.classifiers.find((c) => c.id === 'AA');
  if (aa === undefined) throw new Error('Expected classifier "AA"');
  return aa.members;
}

/** The text drawn for a single body line: upstream's `getDisplay(false)`. */
function displayOf(line: string): string {
  const svg = renderSync(['@startuml', 'object AA {', line, '}', '@enduml'].join('\n'), {
    measurer: new DeterministicMeasurer(),
  });
  const [, ...members] = [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((match) => match[1]!);
  if (members.length !== 1) throw new Error(`Expected 1 member for "${line}", got ${members.length}`);
  return members[0]!;
}

describe('object member separator spacing round-trips (getDisplay(false))', () => {
  it('preserves a tight `=` rather than canonicalizing it to " = "', () => {
    expect(displayOf('a=1')).toBe('a=1');
  });

  it('preserves asymmetric spacing on either side of the `=`', () => {
    expect(displayOf('a= 1')).toBe('a= 1');
    expect(displayOf('a =1')).toBe('a =1');
  });

  it('preserves a widened separator verbatim — trin trims only the ends', () => {
    expect(displayOf('a  =  1')).toBe('a  =  1');
  });

  it('leaves the canonical " = " spelling untouched', () => {
    expect(displayOf('a = 1')).toBe('a = 1');
  });

  it('still strips the visibility character, per Member.java:129-136', () => {
    expect(displayOf('-alpha=1')).toBe('alpha=1');
  });

  it('keeps the parsed name/type split intact regardless of spacing', () => {
    const [member] = membersOf('a=1');
    expect(member!.name).toBe('a');
    expect(member!.type).toBe('1');
  });

  it('leaves a bare name — which has no separator — alone', () => {
    expect(displayOf('alpha')).toBe('alpha');
  });
});
