/**
 * G2 N12: `hide|show <visibility[,visibility...]> members|fields|methods`
 * (upstream `CommandHideShowByVisibility`) — a member-level filter keyed on
 * visibility char x field/method-ness, distinct from the fixed `hide
 * members`/`hide empty members` targets and from the entity-selector
 * `hide <name>`/`hide $tag` form (G2 N7). cmc T8: the command runs on the core
 * diagram (`class-hide-commands.ts`) and layout asks the entity's
 * `getHides()` set through `class-visibility.ts`; these tests read that answer.
 *
 * @see ~/git/plantuml/.../classdiagram/command/CommandHideShowByVisibility.java
 * @see ~/git/plantuml/.../net/atmp/CucaDiagram.java#hideOrShowVisibilityModifier
 */
import { describe, it, expect } from 'vitest';
import { parseClass } from './parse-helper.js';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import type { ClassDiagramAST, Classifier, Member } from '../../../src/diagrams/class/ast.js';
import type { Visibility } from '../../../src/diagrams/class/class-member-ast.js';
import type { UnboundAST } from '../../../src/diagrams/class/class-page-finish.js';
import { shownMembers, shownRawBodyLines } from '../../../src/diagrams/class/class-visibility.js';
import { drawnOf, withClassModel } from '../../helpers/class-model.js';

function parse(source: string): ClassDiagramAST {
  const lines = source
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const block: UmlSource = { lines, type: 'class' };
  return parseClass(block);
}

/** Whether `member` survives the hides on its classifier (core answer). */
function memberShown(c: Classifier, member: Member): boolean {
  return shownMembers(c).includes(member);
}

/** Whether member `name` of the first classifier is hidden (core answer). */
function hiddenIn(ast: ClassDiagramAST): (name: string) => boolean {
  const c = ast.classifiers[0]!;
  return (name) =>
    !memberShown(
      c,
      c.members.find((m) => m.name === name)!,
    );
}

const DUMMY = [
  'class Dummy {',
  '+fooH',
  '-dummyH',
  '#other',
  '~last',
  '+foo2H()',
  '-dummy2()',
  '#other2H()',
  '~last2()',
  '}',
];

/** Hidden member names of `Dummy` after `commands`. */
function hiddenDummy(...commands: string[]): string[] {
  const c = parse([...DUMMY, ...commands].join('\n')).classifiers[0]!;
  return c.members.filter((m) => !memberShown(c, m)).map((m) => m.name);
}

function field(visibility: Visibility, name: string, explicit = true): Member {
  return { visibility, name, isStatic: false, isAbstract: false, ...(explicit ? { visibilityExplicit: true } : {}) };
}

function modelled(members: Member[], lines: string[], rawBodyLines?: string[]): Classifier {
  const ast: UnboundAST = {
    classifiers: [
      { id: 'Foo', display: 'Foo', kind: 'class', typeParams: [], members, ...(rawBodyLines ? { rawBodyLines } : {}) },
    ],
    relationships: [],
    namespaces: [],
    notes: [],
  };
  return withClassModel(ast, lines).classifiers[0]!;
}

// ---------------------------------------------------------------------------
// The command's portion and visibility words, through the core answer
// ---------------------------------------------------------------------------

describe('CommandHideShowByVisibility words', () => {
  it('a single visibility + plural portion hides that visibility only', () => {
    expect(hiddenDummy('hide private members')).toEqual(['dummyH', 'dummy2']);
  });

  it('the singular portion word ("member") means both portions', () => {
    expect(hiddenDummy('hide public member')).toEqual(['fooH', 'foo2H']);
  });

  it('comma-separated visibility tokens', () => {
    expect(hiddenDummy('hide private,public members')).toEqual(['fooH', 'dummyH', 'foo2H', 'dummy2']);
  });

  it('"fields"/"attributes" and "methods" portions', () => {
    expect(hiddenDummy('hide private fields')).toEqual(['dummyH']);
    expect(hiddenDummy('hide private attributes')).toEqual(['dummyH']);
    expect(hiddenDummy('hide protected methods')).toEqual(['other2H']);
  });

  it('"show" undoes a hide', () => {
    expect(hiddenDummy('hide package methods', 'show package methods')).toEqual([]);
  });

  it('a fixed global target hides no single member by visibility', () => {
    const d = drawnOf(parse([...DUMMY, 'hide members'].join('\n')).classifiers[0]!);
    expect(d).toMatchObject({ fields: null, methods: null });
    expect(hiddenDummy('hide empty members')).toEqual([]);
  });

  it('an entity-selector target hides no member', () => {
    expect(hiddenDummy('hide Dummy')).toEqual([]);
    expect(hiddenDummy('hide Dummy circle')).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// The core answer on a hand-built AST (withClassModel)
// ---------------------------------------------------------------------------

describe('member visibility hides on the core model', () => {
  it('hides only the matching (visibility, field) members', () => {
    const c = modelled([field('+', 'a'), field('-', 'b')], ['hide private fields']);
    expect(memberShown(c, c.members[0]!)).toBe(true); // public 'a' untouched
    expect(memberShown(c, c.members[1]!)).toBe(false); // private 'b' hidden
  });

  it('never hides a member with no explicit visibility char (implicit "+")', () => {
    // Upstream: Member#visibilityModifier is null (not PUBLIC_FIELD) when no
    // char was written -- hideVisibilityModifier.contains(null) is always
    // false, so "hide public fields" must NOT touch an implicit member.
    const c = modelled([field('+', 'bare', false)], ['hide public fields']);
    expect(memberShown(c, c.members[0]!)).toBe(true);
  });

  it('"member" portion hides both fields and methods of that visibility', () => {
    const c = modelled([field('-', 'field1'), { ...field('-', 'method1'), params: [] }], ['hide private members']);
    expect(c.members.map((m) => memberShown(c, m))).toEqual([false, false]);
  });

  // G2 N43: the raw-line companion -- mirrors upstream's `rawBodyWithoutHidden()`
  // (`cucadiagram/BodierLikeClassOrObject.java:192-206`), the input the
  // enhanced-body render path (`class-body-enhanced-layout.ts`) consumes.
  it('drops a hidden-by-visibility raw line from the shown raw body', () => {
    const c = modelled([field('+', 'a'), field('-', 'b')], ['hide private fields'], ['+ a', '-- A --', '- b']);
    expect(shownRawBodyLines(c)).toEqual(['+ a', '-- A --']);
  });

  it('never drops a block-separator or tree-list raw line (neither can be visibility-explicit)', () => {
    const c = modelled([], ['hide private,public,protected,package members'], ['--', '|_ cell', '== Section ==']);
    expect(shownRawBodyLines(c)).toEqual(['--', '|_ cell', '== Section ==']);
  });

  it('a later "show" removes an earlier "hide" for the same (visibility, portion)', () => {
    const c = modelled([field('-', 'b')], ['hide private fields', 'show private fields']);
    expect(memberShown(c, c.members[0]!)).toBe(true);
  });
});

describe('hide <visibility> members/fields/methods — end to end (G2 N12)', () => {
  it('jar-verified: benemi-22-dufo622 (hide private members)', () => {
    const ast = parse(`
      class class1 {
        + public_member
        --
        - private_member
      }
      hide private members
    `);
    const hidden = hiddenIn(ast);
    expect(hidden('public_member')).toBe(false);
    expect(hidden('private_member')).toBe(true);
  });

  it('jar-verified: kexecu-14-xesa311 (three independent visibility hides)', () => {
    const ast = parse(`
      hide private members
      hide protected members
      hide package members
      class Foo {
        - private
        # protected
        ~ package
      }
    `);
    const c = ast.classifiers[0]!;
    expect(c.members.map((m) => memberShown(c, m))).toEqual([false, false, false]);
  });

  it('jar-verified: rotebe-88-nise503 (comma-separated visibilities)', () => {
    const ast = parse(`
      class Dummy {
        +fooH
        -dummyH
        #other
        ~last
        +foo2H()
        -dummy2()
        #other2H()
        ~last2()
      }
      hide private,public members
    `);
    const byName = hiddenIn(ast);
    expect(byName('fooH')).toBe(true); // public
    expect(byName('dummyH')).toBe(true); // private
    expect(byName('other')).toBe(false); // protected -- untouched
    expect(byName('last')).toBe(false); // package -- untouched
    expect(byName('foo2H')).toBe(true);
    expect(byName('dummy2')).toBe(true);
  });

  it('jar-verified: volexu-59-luva429 (per-portion qualifier forms)', () => {
    const ast = parse(`
      class Dummy {
        +fooH
        -dummyH
        #other
        ~last
        +foo2H()
        -dummy2()
        #other2H()
        ~last2()
      }
      hide private fields
      hide public member
      hide protected methods
    `);
    const byName = hiddenIn(ast);
    expect(byName('dummyH')).toBe(true); // private field -- hidden
    expect(byName('dummy2')).toBe(false); // private METHOD -- untouched (fields only)
    expect(byName('fooH')).toBe(true); // public field -- hidden (public member = both)
    expect(byName('foo2H')).toBe(true); // public method -- hidden (public member = both)
    expect(byName('other2H')).toBe(true); // protected method -- hidden
    expect(byName('other')).toBe(false); // protected FIELD -- untouched (methods only)
    expect(byName('last')).toBe(false); // package -- untouched entirely
    expect(byName('last2')).toBe(false);
  });

  // ---------------------------------------------------------------------------
  // G2 N43: hide <visibility> members + the enhanced-body render path
  // ---------------------------------------------------------------------------

  describe('hide <visibility> members + enhanced body (G2 N43)', () => {
    it('an UNINDENTED block separator triggers isEnhancedBody, and a hidden-by-visibility member is dropped from rawBodyLines', () => {
      // Unlike the `benemi-22-dufo622`/`xosiza-60-sobu480` cached fixtures
      // (both INDENTED, so `isBlockSeparatorLine`'s raw-untrimmed check never
      // triggers `isEnhancedBody` for them -- see `ledger.md` N43), this test
      // uses the harness's own `parse()` (every line `.trim()`-ed) to actually
      // exercise the enhanced-body path end to end.
      const ast = parse(`
      class class1 {
        + public_member
        --
        - private_member
      }
      hide private members
    `);
      const classifier = ast.classifiers[0]!;
      expect(shownRawBodyLines(classifier)).toEqual(['+ public_member', '--']);
    });
  });
});
