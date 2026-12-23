/** `SvgGraphics#format` (`klimt/drawing/svg/SvgGraphics.java:540-542`) takes a number, so text is never edited. */
import { describe, expect, it } from 'vitest';

import { editAttributes, inTags } from '../../../src/core/serialized-markup.js';

describe('inTags', () => {
  const mark = (markup: string): string => inTags(markup, (tag) => `[${tag}]`);

  it('hands over each start tag whole, and nothing else', () => {
    expect(mark('a<g><text x="1">x="2"</text><rect/></g>b')).toBe('a[<g>][<text x="1">]x="2"</text>[<rect/>]</g>b');
  });

  it('reads a ">" in an attribute value as part of the tag', () => {
    expect(mark('<a title="p>q" x="1">"><b/>')).toBe('[<a title="p>q" x="1">]">[<b/>]');
  });

  it('steps over a comment, tags inside it included, and an unclosed one ends the scan', () => {
    expect(mark('<!--class <b x="1">--><i/>')).toBe('<!--class <b x="1">-->[<i/>]');
    expect(mark('<i/><!--<b/>')).toBe('[<i/>]<!--<b/>');
  });

  it('leaves an unclosed tag alone, in linear time', () => {
    const unclosed = `<a ${'"<a" '.repeat(200_000)}`;
    expect(mark(`<i/>${unclosed}`)).toBe(`[<i/>]${unclosed}`);
    expect(mark('<a x="1')).toBe('<a x="1');
  });
});

describe('editAttributes', () => {
  const upper = (markup: string): string => editAttributes(markup, (_name, value) => value.toUpperCase());

  it('hands over each attribute whole, and keeps the space before it', () => {
    expect(upper('<g>\n<a href="p"\txlink:type="q">r="s"</a><b stroke-width="t"/>')).toBe(
      '<g>\n<a href="P"\txlink:type="Q">r="s"</a><b stroke-width="T"/>',
    );
  });

  it('never reads an attribute inside the value of another', () => {
    const seen: string[] = [];
    editAttributes('<a title="set x=" y="1" class=" z=">', (name, value) => {
      seen.push(`${name}:${value}`);
      return undefined;
    });
    expect(seen).toEqual(['title:set x=', 'y:1', 'class: z=']);
  });

  it('escapes no value again', () => {
    expect(editAttributes('<a title="1 &lt; 2"/>', (_name, value) => value.replace('1', '0'))).toBe(
      '<a title="0 &lt; 2"/>',
    );
  });

  it('leaves the attributes it is answered nothing for, and hands over what follows each', () => {
    const next: string[] = [];
    const markup = '<rect fill="a" fill-opacity="0"/>';
    expect(
      editAttributes(markup, (_name, _value, rest) => {
        next.push(rest);
        return undefined;
      }),
    ).toBe(markup);
    expect(next).toEqual([' fill-opacity="0"/>', '/>']);
  });
});
