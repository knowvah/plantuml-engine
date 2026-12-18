/** `CommandRemoveRestore`, `CommandHideShow2` and `CommandUrl` on a real `StateDiagram`. @see StateDiagramFactory.java:82-119 */
import { describe, expect, it } from 'vitest';

import { Stereotag } from '../../../../src/core/abel/Stereotag.js';
import { CommandHideShow2 } from '../../../../src/core/classdiagram/command/CommandHideShow2.js';
import { CommandRemoveRestore } from '../../../../src/core/classdiagram/command/CommandRemoveRestore.js';
import { CommandUrl } from '../../../../src/core/classdiagram/command/CommandUrl.js';
import { CommandControl } from '../../../../src/core/command/CommandControl.js';
import { Stereotype } from '../../../../src/core/stereo/Stereotype.js';
import { StringLocated } from '../../../../src/core/tim/StringLocated.js';
import { diagramWith, entityOf, runLine } from '../../../helpers/state-commands.js';

describe('CommandUrl', () => {
  it.each([
    'url for A is [[http://x.com]]',
    'url of A is [[http://x.com]]',
    'url A [[http://x.com]]',
    'urlfor "A" is [[http://x.com]]',
  ])('%s puts the link on A', (line) => {
    const diagram = diagramWith(['A']);
    const a = entityOf(diagram, 'A');
    expect(runLine(new CommandUrl(), diagram, line)).toBe('ok');
    expect(a.getUrl99()!.getUrl()).toBe('http://x.com');
  });

  it('prefixes topurl and keeps the tooltip', () => {
    const diagram = diagramWith(['A'], { topurl: 'http://base/' });
    const a = entityOf(diagram, 'A');
    expect(runLine(new CommandUrl(), diagram, 'url for A is [[page{tip}]]')).toBe('ok');
    expect([a.getUrl99()!.getUrl(), a.getUrl99()!.getTooltip()]).toEqual(['http://base/page', 'tip']);
  });

  it('refuses a name that is no entity', () => {
    expect(runLine(new CommandUrl(), diagramWith(), 'url for Z is [[http://x.com]]')).toBe('Z does not exist');
  });

  it('explains itself', () => {
    expect(new CommandUrl().explain(new StringLocated('url for "A" is [[http://x.com]]', undefined))).toBe(
      "Attaching a URL link to 'A': [[http://x.com]]",
    );
  });
});

describe('CommandHideShow2', () => {
  it('hides and shows a tag', () => {
    const diagram = diagramWith(['A', 'B']);
    const a = entityOf(diagram, 'A');
    const b = entityOf(diagram, 'B');
    a.addStereotag(new Stereotag('t1'));
    expect(runLine(new CommandHideShow2(), diagram, 'hide $t1')).toBe('ok');
    expect([a.isHidden(), b.isHidden()]).toEqual([true, false]);
    expect(runLine(new CommandHideShow2(), diagram, 'show-class $t1')).toBe('ok');
    expect(a.isHidden()).toBe(false);
  });

  it('takes a stereotype with blanks, and no other blank', () => {
    const diagram = diagramWith(['A']);
    const a = entityOf(diagram, 'A');
    a.setStereotype(Stereotype.build('<<a b>>'));
    expect(runLine(new CommandHideShow2(), diagram, 'hide <<a b>>')).toBe('ok');
    expect(a.isHidden()).toBe(true);
    expect(new CommandHideShow2().isValid(new StringLocated('hide A B', undefined))).toBe(CommandControl.NOT_OK);
  });

  it.each([
    ['hide $t1', "Hiding the elements matching '$t1'"],
    ['show <<foo>>', 'Showing the elements stereotyped <<foo>>'],
    ['hide-class A', "Hiding the elements matching 'A' (the '-class' suffix has no specific effect)"],
  ])('explains %s', (line, text) => {
    expect(new CommandHideShow2().explain(new StringLocated(line, undefined))).toBe(text);
  });
});

describe('CommandRemoveRestore', () => {
  it('remove * then restore A leaves only A', () => {
    const diagram = diagramWith(['A', 'B']);
    const a = entityOf(diagram, 'A');
    const b = entityOf(diagram, 'B');
    expect(runLine(new CommandRemoveRestore(), diagram, 'remove *')).toBe('ok');
    expect([a.isRemoved(), b.isRemoved()]).toEqual([true, true]);
    expect(runLine(new CommandRemoveRestore(), diagram, 'restore A')).toBe('ok');
    expect([a.isRemoved(), b.isRemoved()]).toEqual([false, true]);
  });

  it.each([
    ['remove A', "Removing the elements matching 'A'"],
    ['Restore <<foo>>', 'Restoring the elements stereotyped <<foo>>'],
  ])('explains %s', (line, text) => {
    expect(new CommandRemoveRestore().explain(new StringLocated(line, undefined))).toBe(text);
  });
});
