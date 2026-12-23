/**
 * `skinparam pathHoverColor` stands inside `<style><![CDATA[..]]>`, so only a hex may reach it. The jar prints
 * `HColor#toRGB` (`core/TextBlockExporter.java:505-514`), and draws its error page for a colour that is no single one
 * (`klimt/color/HColor.java:65-67`).
 */
import { describe, expect, it } from 'vitest';

import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../src/index.js';

const draw = (...lines: string[]): string =>
  renderSync(['@startuml', ...lines, 'class A', 'class B', 'A -> B', '@enduml', ''].join('\n'), {
    measurer: new DeterministicMeasurer(),
  });

const hoverOf = (color: string): string | undefined =>
  /path:hover \{ stroke: (.*?) !important;\}/.exec(draw(`skinparam pathHoverColor ${color}`))?.[1];

describe('skinparam pathHoverColor', () => {
  it.each([
    ['red', '#FF0000'],
    ['#FF000080', '#FF0000'],
    ['transparent', '#000000'],
    ['nosuchcolour', '#FFFFFF'],
  ])('prints %s as %s', (color, hex) => {
    expect(hoverOf(color)).toBe(hex);
  });

  it.each(['?red:blue', '?red:blue:green', 'automatic'])('draws the error page for %s', (color) => {
    const svg = draw(`skinparam pathHoverColor ${color}`);
    expect(svg).toContain('UnsupportedOperationException');
    expect(svg).not.toContain('path:hover');
  });

  it.each(['pathHoverColor', 'diagramBorderColor', 'classBackgroundColor', 'classBorderColor', 'arrowColor'])(
    '%s lets no markup out of a colour',
    (key) => {
      const svg = draw(`skinparam ${key} ?]]></style><img src=x onerror=alert(1)>:x:red`);
      expect(svg).not.toContain('<img');
      expect(svg).not.toContain(']]></style><');
    },
  );
});
