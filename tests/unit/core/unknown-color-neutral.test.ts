/**
 * The jar raises `NoSuchColorException` on an unknown bare colour
 * (`Colors.java:103`, `StereotypeDecoration.java:163`) and draws an error page.
 * We draw the diagram, so that colour paints neutral grey, not whatever a viewer
 * makes of an invalid `fill` (black). Maintainer ruling 2026-11-04, #143.
 */
import { describe, expect, it } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { UNKNOWN_COLOR_NEUTRAL } from '../../../src/core/klimt/color/HColorSet.js';

const uml = (body: string): string => `@startuml\n${body}\n@enduml`;
const RAW_UNKNOWN = /\b(?:fill|stroke)="#?zz/;

describe('an unknown bare colour where the jar errors', () => {
  it.each([
    ['class spot', 'class A <<(F, zzgrey)>>'],
    ['activity stereogroup', 'start\n:toto; <<#zzblue>>'],
    ['activity fork bar', 'start\nfork <<#zzblue>>\n:a;\nfork again\n:b;\nend fork'],
    ['activity partition', 'start\npartition P #zzblue {\n:a;\n}'],
  ])('%s paints neutral grey', (_name, body) => {
    const svg = renderSync(uml(body));
    expect(svg).toContain(`fill="${UNKNOWN_COLOR_NEUTRAL}"`);
    expect(svg).not.toMatch(RAW_UNKNOWN);
  });

  it('is LightGray', () => {
    expect(UNKNOWN_COLOR_NEUTRAL).toBe('#D3D3D3');
  });
});

// cmde T6 (#310): description sets the parsed colours on the entity (`CommandCreateElementFull.java:347-354`), so an
// unknown bare colour is the command's `NoSuchColorException` (`SingleLineCommand2.java:178-180`) and we draw the
// jar's own error page; the neutral grey only applies where we still draw.
// cmc T6: class declarations set their colours on the entity too (`CommandCreateClass.java:237-246`,
// `CommandCreateElementFull2.java:197-199`); jar oracles in /tmp/cmc-t6p (all four "No such color", line kept).
describe('an unknown bare colour that now errors as the jar does', () => {
  it.each([
    ['component background', 'component C #zzblue', 'component'],
    ['usecase background', '(U) #zzblue', 'component'],
    ['class background', 'class A #zzblue', 'class'],
    ['class block background', 'class A #zzblue {\n  x\n}', 'class'],
    ['class line colour', 'class A ##zzblue', 'class'],
    ['mixed element background', 'allowmixing\nclass B\nnode N #zzblue', 'class'],
    ['package background', 'package P #zzblue {\nclass A\n}', 'class'],
    ['namespace compound spec', 'namespace foo #back:blue;text:red {\nclass Bar\n}', 'class'],
    ['container background', 'rectangle R #zzblue {\nclass A\n}', 'class'],
    // #304: a class note sets its colours on its entity (`CommandFactoryNoteOnEntity.java:326`, `:349`), a tip on
    // its `Tip` (`CommandFactoryTipOnEntity.java:244`), a free note its back colour (`CommandFactoryNote.java:216-217`).
    ['class note', 'class A\nnote left of A #zzblue : n', 'class'],
    ['class note block', 'class A\nnote left of A #zzblue\nn\nend note', 'class'],
    ['class member tip', 'class A {\n x\n}\nnote right of A::x #zzblue\ntip\nend note', 'class'],
    ['class free note', 'class A\nnote "free" as N #zzblue\nA .. N', 'class'],
  ])('%s draws the "No such color" error page', (_name, body, type) => {
    const svg = renderSync(uml(body));
    expect(svg).toContain(`No such color (Assumed diagram type: ${type})`);
    expect(svg).not.toContain(`fill="${UNKNOWN_COLOR_NEUTRAL}"`);
  });
});

describe('where the neutral must not apply', () => {
  it.each([
    ['a known name', 'class A #red', '#F00'],
    ['a gradient keeps its stops', 'class A #red-blue', '#F00'],
    ['a known spot', 'class A <<(F, orange)>>', '#FFA500'],
    ['a known component', 'component C #orange', '#FFA500'],
    ['a known stereogroup', 'start\n:toto; <<#orange>>', '#FFA500'],
  ])('%s', (_name, body, colour) => {
    const svg = renderSync(uml(body));
    expect(svg).toContain(colour);
    expect(svg).not.toContain(UNKNOWN_COLOR_NEUTRAL);
  });

  // `Colors.java:112` reads a `name:value` part with `getColorOrNull`, so the jar
  // exits 0 and draws. That is mirror-the-jar work, never this rule.
  it('a name:value part, which the jar draws', () => {
    expect(renderSync(uml('class A #line:zzblue'))).not.toContain(UNKNOWN_COLOR_NEUTRAL);
  });
});
