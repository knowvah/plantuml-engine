/**
 * G2 N26 — `-[#color]->`/`-[bold]->`/`-[dashed]->`/`-[dotted]->`/
 * `-[thickness=N]->` inline bracket-modifier overrides for class-diagram
 * relationships (`WithLinkType.applyStyle`/`applyOneStyle`,
 * `decoration/WithLinkType.java:126-166` — the same method
 * `Link extends WithLinkType` and description's `DescriptiveLink` bracket
 * grammar both go through, `CommandLinkClass.java:368`).
 *
 * The parsed core link, then the rendered `<path style="...">`, which byte-matches
 * `test-results/dot-cache/class/<slug>/in.svg`'s own edge style string.
 */
import { describe, it, expect } from 'vitest';
import { HColorSet } from '../../../src/core/klimt/color/HColorSet.js';
import { parsedLink } from '../../helpers/class-link-view.js';
import { FormulaMeasurer } from '../../../src/core/measurer.js';
import { renderFixtureClass } from '../../oracle/svg-conformance/render-fixture-class.js';

const measurer = new FormulaMeasurer();

// ---------------------------------------------------------------------------
// The core link
// ---------------------------------------------------------------------------

describe('bracket tokens on the core link (WithLinkType.java:126-166)', () => {
  it.each([
    ['A --> B', undefined, 'NORMAL(null)'],
    ['A -[#blue]-> B', 'blue', 'NORMAL(null)'],
    ['A -[#FF0000]-> B', '#FF0000', 'NORMAL(null)'],
    ['A -[thickness=8]-> B', undefined, 'NORMAL(8.0)'],
    ['A -[dashed]-> B', undefined, 'DASHED(null)'],
    ['A -[dotted]-> B', undefined, 'DOTTED(null)'],
    ['A -[bold]-> B', undefined, 'BOLD(null)'],
    ['A <|-[#FF0000,bold]- B', '#FF0000', 'BOLD(null)'],
    ['A -[dashed,thickness=2]-> B', undefined, 'DASHED(2.0)'],
    ['A -[plain]-> B', undefined, 'NORMAL(null)'],
    ['A -[node]-> B', undefined, 'NORMAL(null)'],
    ['A -[hidden]-> B', undefined, 'NORMAL(null)'],
    ['A -[norank]-> B', undefined, 'NORMAL(null)'],
    ['A -[#red,norank]-> B', 'red', 'NORMAL(null)'],
    ['A -[single]-> B', undefined, 'NORMAL(null)'],
  ] as const)('%s: colour %s, style %s', (line, name, style) => {
    const { link } = parsedLink(line);
    expect(link.getSpecificColor()).toEqual(name === undefined ? undefined : HColorSet.instance().getColor(name));
    expect(link.getType().getStyle().toString()).toBe(style);
  });

  it('hidden, norank and single set their own flags and no other', () => {
    const flags = (token: string): boolean[] => {
      const { link } = parsedLink(`A -[${token}]-> B`);
      return [link.isHidden(), link.isConstraint(), link.isSingle()];
    };
    expect(flags('hidden')).toEqual([true, true, false]);
    expect(flags('norank')).toEqual([false, false, false]);
    expect(flags('single')).toEqual([false, true, true]);
  });
});

// ---------------------------------------------------------------------------
// End-to-end render — byte-verified against real oracle SVGs
// ---------------------------------------------------------------------------

describe('renderFixtureClass — bracket overrides reach the rendered <path style>', () => {
  // kipure-14-suli112/in.svg: jar's own `<path style="stroke:#0000FF;
  // stroke-width:1;">`.
  it('resolves a named #color through HColorSet to its jar hex value', () => {
    const svg = renderFixtureClass(
      `@startuml
class Subscriber
class IpSession
Subscriber -[#blue]-> IpSession
@enduml`,
      measurer,
    );
    expect(svg).toContain('style=\"stroke:#00F;stroke-width:1;');
  });

  // pofebo-79-nape407/in.svg: thickness=N -> stroke-width:N verbatim
  // (no scaling), the default (no bracket) association stays stroke-width:1.
  it('passes bracket thickness=N straight through as stroke-width', () => {
    const svg = renderFixtureClass(
      `@startuml
class foo
class bar1
class bar2
foo -[thickness=1]-> bar1
foo -[thickness=8]-> bar2
@enduml`,
      measurer,
    );
    expect(svg).toContain('style=\"stroke:#181818;stroke-width:1;');
    expect(svg).toContain('style=\"stroke:#181818;stroke-width:8;');
  });

  // ruzibe-92-doti700/in.svg: lnk3 `stroke:#FF0000;stroke-width:2;` (bold,
  // no dasharray -- LinkStyle.getStroke3() ignores thickness for BOLD);
  // lnk5 `stroke:#00FF00;stroke-width:1;` (plain is a no-op, base type
  // 'extension' is already undashed).
  it('bold ignores any thickness and never dashes; plain is a pure no-op', () => {
    const svg = renderFixtureClass(
      `@startuml
class a
class b
class c
a <|-[#FF0000,bold]- b
a <|-[#00FF00,plain]- c
@enduml`,
      measurer,
    );
    expect(svg).toContain('style=\"stroke:#F00;stroke-width:2;');
    expect(svg).not.toContain('stroke:#F00;stroke-width:2;stroke-dasharray');
    expect(svg).toContain('style=\"stroke:#0F0;stroke-width:1;');
  });

  // vufuko-05-lapu034/in.svg: lnk4 `stroke-width:1;stroke-dasharray:1,3;`
  // (dotted); lnk5 `stroke-width:2;stroke-dasharray:7,7;` (dashed +
  // explicit thickness=2, overriding the default dashed thickness of 1).
  it('dotted uses a 1,3 dasharray; an explicit thickness overrides dashed default', () => {
    const svg = renderFixtureClass(
      `@startuml
class c1
class c2
class c3
c1 -[dotted]-> c2
c1 -[dashed,thickness=2]-> c3
@enduml`,
      measurer,
    );
    expect(svg).toContain('stroke-dasharray:1,3;');
    expect(svg).toContain('stroke-width:2;');
    expect(svg).toContain('stroke-dasharray:7,7;');
  });

  it('an edge with no bracket keeps the pre-existing default (solid, width 1)', () => {
    const svg = renderFixtureClass(
      `@startuml
class a
class b
a --> b
@enduml`,
      measurer,
    );
    expect(svg).toContain('style=\"stroke:#181818;stroke-width:1;');
    expect(svg).not.toContain('stroke-dasharray');
  });
});
