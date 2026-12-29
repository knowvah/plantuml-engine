/**
 * G2 N26 — `class Foo << (F,orange) >>` badge-customization CHAR/COLOR
 * override (upstream `StereotypeDecoration#buildComplex`) — N24 already
 * strips the `(CHAR[,COLOR])` prefix from the visible stereotype TEXT
 * (`class-stereotype.ts#stripCircledCharDecoration`); this is the badge
 * itself: the ellipse fill color and (where the char happens to be one of
 * the 17 jar-captured glyphs, T21) the vector letter.
 *
 * Jar-verified against `bejeli-39-sina124/in.svg`: `NamedStereotype`/
 * `ColoredCircle` (`<<(S,#FF7700)...>>`) both draw `fill="#F70"`;
 * `PlainCircle`/`PlainCircleStereotype` (`<<(S)...>>`, no COLOR group) both
 * fall back to the kind's own default `fill="#ADD1B2"` (spotClass).
 */
import { describe, it, expect } from 'vitest';
import { parseCircledCharDecoration } from '../../../src/core/stereotype-decoration.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderFixtureClass } from '../../oracle/svg-conformance/render-fixture-class.js';

const measurer = new DeterministicMeasurer();

// ---------------------------------------------------------------------------
// parseCircledCharDecoration — pure parse
// ---------------------------------------------------------------------------

describe('parseCircledCharDecoration', () => {
  it('extracts char + color from a labeled decoration', () => {
    expect(parseCircledCharDecoration('(S,#FF7700)Stereotype')).toEqual({
      char: 'S',
      color: '#FF7700',
    });
  });

  it('extracts char + color with no residual label', () => {
    expect(parseCircledCharDecoration('(S,#FF7700)')).toEqual({ char: 'S', color: '#FF7700' });
  });

  it('extracts char alone when no COLOR group is present', () => {
    expect(parseCircledCharDecoration('(S)')).toEqual({ char: 'S' });
    expect(parseCircledCharDecoration('(S) Stereotype')).toEqual({ char: 'S' });
  });

  it('accepts a bare named color (no #)', () => {
    expect(parseCircledCharDecoration('(F,orange)')).toEqual({ char: 'F', color: 'orange' });
  });

  it('returns undefined for a stereotype with no circled-char decoration', () => {
    expect(parseCircledCharDecoration('Entity')).toBeUndefined();
  });

  it('returns undefined for no stereotype at all', () => {
    expect(parseCircledCharDecoration(undefined)).toBeUndefined();
  });

  it('the LAST matching stacked chunk wins (upstream overwrite-in-loop)', () => {
    // Mirrors `splitStereotypeLabels`'s own doc-comment example of how a
    // stacked `<<A>><<B>>` declaration reconstructs into ONE raw blob
    // spanning the first `<<` to the last `>>`.
    expect(parseCircledCharDecoration('(A,red)First>> <<(B,blue)Second')).toEqual({
      char: 'B',
      color: 'blue',
    });
  });
});

// ---------------------------------------------------------------------------
// End-to-end render — byte-verified against the real oracle SVG
// ---------------------------------------------------------------------------

describe('renderFixtureClass — badge customization reaches the rendered <ellipse>', () => {
  it('a labeled (CHAR,COLOR) badge fills with the custom color', () => {
    const svg = renderFixtureClass(
      `@startuml
hide empty members
class NamedStereotype <<(S,#FF7700)Stereotype>>
@enduml`,
      measurer,
    );
    expect(svg).toContain('fill="#F70"');
  });

  it('a bare (CHAR) badge (no COLOR) falls back to the kind default fill', () => {
    const svg = renderFixtureClass(
      `@startuml
hide empty members
class PlainCircle <<(S)>>
@enduml`,
      measurer,
    );
    expect(svg).toContain('fill="#ADD1B2"');
  });
});
