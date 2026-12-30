/**
 * The options `TextBlockExporter#createUGraphicSVG` reads off the skin param and the pragma
 * (`core/TextBlockExporter.java:393-425`), on a state diagram: what the jar's comparison does not weigh, the text
 * inside `<style>` and the attribute values.
 */
import { describe, expect, it } from 'vitest';

import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../src/index.js';

const draw = (...lines: string[]): string =>
  renderSync(
    ['@startuml', ...lines, 'state A [[http://example.org]]', 'state B', 'A --> B', '@enduml', ''].join('\n'),
    {
      measurer: new DeterministicMeasurer(),
    },
  );

const HOVER =
  /<defs><style type="text\/css"><!\[CDATA\[path:hover \{ stroke: (.*?) !important;\}\]\]><\/style><\/defs>/;

describe('the SvgOption of a document core exports', () => {
  it.each([
    ['green', '#008000'],
    ['#FF000080', '#FF0000'],
    ['red/blue', '#FF0000'],
    ['transparent', '#000000'],
    ['nosuchcolour', '#FFFFFF'],
  ])('writes pathHoverColor %s as the one style of the defs, %s', (color, hex) => {
    expect(HOVER.exec(draw(`skinparam pathHoverColor ${color}`))?.[1]).toBe(hex);
  });

  it('maps the hover colour with the mapper of the document', () => {
    expect(HOVER.exec(draw('skinparam monochrome true', 'skinparam pathHoverColor red'))?.[1]).toBe('#4C4C4C');
  });

  it('writes the hover style once under chrome', () => {
    const svg = draw('skinparam pathHoverColor green', 'title Hover');
    expect(svg.match(/path:hover/g)).toHaveLength(1);
    expect(HOVER.exec(svg)?.[1]).toBe('#008000');
  });

  it('writes no style without pathHoverColor', () => {
    expect(draw()).toContain('<defs/>');
  });

  it.each(['?red:blue', 'automatic'])(
    'draws the error page for the hover colour %s, which is no single one',
    (color) => {
      const svg = draw(`skinparam pathHoverColor ${color}`);
      expect(svg).toContain('UnsupportedOperationException');
      expect(svg).not.toContain('path:hover');
    },
  );

  it('opens a link in the target of svgLinkTarget, and in _top without it', () => {
    expect(draw('skinparam svgLinkTarget _blank').match(/<a target="[^"]*"/g)).toEqual(['<a target="_blank"']);
    expect(draw().match(/<a target="[^"]*"/g)).toEqual(['<a target="_top"']);
  });

  it('opens a link of the title in the same target', () => {
    const svg = draw('skinparam svgLinkTarget _self', 'title [[http://example.org/t Title]]');
    expect(svg.match(/<a target="[^"]*"/g)).toEqual(['<a target="_self"', '<a target="_self"']);
  });

  it.each([
    [['skinparam preserveAspectRatio xMidYMid'], 'xMidYMid'],
    [['skinparam preserveAspectRatio xMinYMin meet', 'title Aspect'], 'xMinYMin meet'],
    [[], 'none'],
  ])('writes the root preserveAspectRatio of %j as %s', (lines, value) => {
    expect(/ preserveAspectRatio="([^"]*)"/.exec(draw(...lines))?.[1]).toBe(value);
  });

  it.each([[[] as string[]], [['title Interactive']]])('writes the interactive style and script under %j', (lines) => {
    const svg = draw('!pragma svginteractive true', ...lines);
    expect(svg.match(/<style type="text\/css">/g)).toHaveLength(1);
    expect(svg.match(/<script>/g)).toHaveLength(1);
    expect(svg).toContain('resources/svg/default.css');
  });
});
