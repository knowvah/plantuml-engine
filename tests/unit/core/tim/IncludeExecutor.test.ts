/**
 * The include directives, executed INSIDE the interpreter (upstream's own
 * architecture) against the sync `IncludeStore`.
 *
 * The first describe block is the whole reason this moved out of the old
 * textual pre-pass: a pre-pass runs before conditionals, so it cannot decide
 * whether an include is live, and it cannot expand a variable-built path.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TContext.java#executeInclude
 */
import { describe, expect, it, vi } from 'vitest';
import { preprocess } from '../../../../src/core/preprocessor.js';
import { IncludeExecutor } from '../../../../src/core/tim/IncludeExecutor.js';
import { IncludeNotFoundError, MapIncludeStore, StdlibNotBundledError } from '../../../../src/core/tim/IncludeStore.js';
import { EaterException } from '../../../../src/core/tim/EaterException.js';
import { ARCHIVE, INCLUDE_URL, TWO_BLOCKS } from '../../../helpers/include-literals.js';

/** Preprocess `lines` with `store` as the include seam; return the emitted lines. */
function run(lines: readonly string[], store?: Record<string, string>): readonly string[] {
  return preprocess(lines.join('\n'), undefined, {
    includeStore: store === undefined ? undefined : new MapIncludeStore(store),
  }).lines;
}

/** What `lines` throw. */
function errorOf(lines: readonly string[], store: Record<string, string>): unknown {
  try {
    run(lines, store);
    return undefined;
  } catch (e) {
    return e;
  }
}

/** The message of the EaterException that `lines` end in. */
function messageOf(lines: readonly string[], store: Record<string, string>): string | undefined {
  const error = errorOf(lines, store);
  return error instanceof EaterException ? error.message : String(error);
}

describe('!include — resolution happens during interpretation', () => {
  it('splices the included content in place', () => {
    const lines = run(['class A', '!include shared.iuml', 'class C'], {
      'shared.iuml': 'class B',
    });
    expect(lines).toEqual(['class A', 'class B', 'class C']);
  });

  it('an !include inside a FALSE !ifdef is not executed', () => {
    const lines = run(['!ifdef NEVER', '!include dead.iuml', '!endif', 'class A'], {
      'dead.iuml': 'class Dead',
    });
    expect(lines).toEqual(['class A']);
  });

  it('an !include inside a TRUE !ifdef is executed', () => {
    const lines = run(['!define YES', '!ifdef YES', '!include live.iuml', '!endif'], {
      'live.iuml': 'class Live',
    });
    expect(lines).toEqual(['class Live']);
  });

  it('resolves a variable-built include path', () => {
    const lines = run(['!$name = "shared"', '!include $name.iuml'], { 'shared.iuml': 'class B' });
    expect(lines).toEqual(['class B']);
  });

  it('macros defined by an included file are usable afterwards', () => {
    const lines = run(['!include macros.iuml', 'BOLD(hi)'], {
      'macros.iuml': '!define BOLD(x) <b>x</b>',
    });
    expect(lines).toEqual(['<b>hi</b>']);
  });

  it('follows a nested !include inside included content', () => {
    const lines = run(['!include a.iuml'], {
      'a.iuml': 'class A\n!include b.iuml',
      'b.iuml': 'class B',
    });
    expect(lines).toEqual(['class A', 'class B']);
  });
});

describe('!include — PreprocessorIncludeStrategy', () => {
  it('DEFAULT: a file already included is silently skipped the second time', () => {
    const lines = run(['!include a.iuml', '!include a.iuml'], { 'a.iuml': 'class A' });
    expect(lines).toEqual(['class A']);
  });

  it('!include_many re-includes the file', () => {
    const lines = run(['!include_many a.iuml', '!include_many a.iuml'], { 'a.iuml': 'class A' });
    expect(lines).toEqual(['class A', 'class A']);
  });

  it('!include_once throws when the file was already included', () => {
    expect(() => run(['!include a.iuml', '!include_once a.iuml'], { 'a.iuml': 'class A' })).toThrow(EaterException);
  });

  it('!includeurl resolves through the store like any other target', () => {
    const lines = run(['!includeurl https://example.com/a.iuml'], {
      'https://example.com/a.iuml': 'class A',
    });
    expect(lines).toEqual(['class A']);
  });

  it('a URL is re-read every time it is named (no dedup outside the file branch)', () => {
    const lines = run(['!include https://example.com/a.iuml', '!include https://example.com/a.iuml'], {
      'https://example.com/a.iuml': 'class A',
    });
    expect(lines).toEqual(['class A', 'class A']);
  });
});

describe('!include — an included @startuml document contributes only its block', () => {
  it('drops the @start / @end markers and any prose around them', () => {
    const lines = run(['class Root', '!include doc.puml'], {
      'doc.puml': 'preamble\n@startuml\nclass Inner\n@enduml\ntrailer',
    });
    expect(lines).toEqual(['class Root', 'class Inner']);
  });

  it('a numeric !suffix selects the block by index', () => {
    const lines = run(['!include doc.puml!1'], {
      'doc.puml': '@startuml\nclass First\n@enduml\n@startuml\nclass Second\n@enduml',
    });
    expect(lines).toEqual(['class Second']);
  });

  it('a non-numeric !suffix selects the block by id', () => {
    const lines = run(['!include doc.puml!TWO'], {
      'doc.puml': '@startuml(id=ONE)\nclass First\n@enduml\n@startuml(id=TWO)\nclass Second\n@enduml',
    });
    expect(lines).toEqual(['class Second']);
  });

  it('a fragment with no @start directive is included whole', () => {
    const lines = run(['!include frag.iuml'], { 'frag.iuml': 'class A\nclass B' });
    expect(lines).toEqual(['class A', 'class B']);
  });
});

describe('!includesub', () => {
  it('replays a !startsub block declared in the same source', () => {
    const lines = run(['!startsub S', 'class A', '!endsub', 'class B', '!includesub S']);
    expect(lines).toEqual(['class A', 'class B', 'class A']);
  });

  it('pulls a named sub out of another file (the file!bloc form)', () => {
    const lines = run(['!includesub shared.iuml!S'], {
      'shared.iuml': 'class Skipped\n!startsub S\nclass Wanted\n!endsub\nclass AlsoSkipped',
    });
    expect(lines).toEqual(['class Wanted']);
  });

  it('throws when the named sub does not exist', () => {
    expect(() => run(['!includesub NOPE'])).toThrow(EaterException);
  });

  it('throws when the file exists but holds no such sub', () => {
    expect(messageOf(['!includesub shared.iuml!NOPE'], { 'shared.iuml': 'class A' })).toBe(
      'cannot include shared.iuml!NOPE',
    );
  });
});

describe('!includedef', () => {
  it('executes the named definition from the store', () => {
    const lines = run(['!includedef COLORS'], { COLORS: '!define BG #eee' });
    expect(lines).toEqual([]);
  });

  it('the definition it pulled in is in scope afterwards', () => {
    const lines = run(['!includedef COLORS', 'skinparam x BG'], { COLORS: '!define BG #eee' });
    expect(lines).toEqual([]);
    // (the skinparam line is consumed by the collector, not emitted)
  });

  // TContext.java:901-925 + BlockUmlBuilder.java:150-156: getDefinition
  // returns Collections.emptyList() for an unknown name, so the directive
  // contributes no lines and never fails.
  it('adds no lines for an unknown definition and keeps preprocessing', () => {
    expect(run(['!includedef NOPE', 'Alice -> Bob'])).toEqual(['Alice -> Bob']);
  });

  it('adds no lines for a <stdlib/form> name the store cannot serve', () => {
    expect(run(['!includedef <aws/common>', 'Alice -> Bob'])).toEqual(['Alice -> Bob']);
  });
});

describe('!import', () => {
  it('registers an archive, where each later !include is looked up too', () => {
    const lines = run(['!import lib.zip', '!include a.iuml'], { 'lib.zip/a.iuml': 'class A' });
    expect(lines).toEqual(['class A']);
  });

  // The jar throws `Cannot import` for a folder. The store cannot tell the two apart (DIVERGENCES.md, `!import`).
  it.each(['lib', 'lib/'])('takes a folder for an archive: %s', (folder) => {
    expect(run([`!import ${folder}`, '!include a.iuml'], { 'lib/a.iuml': 'class A' })).toEqual(['class A']);
  });

  it.each([
    ['an empty name', ['!$z = ""', '!import $z']],
    ['a variable that nothing defines', ['!import $nope']],
  ])('registers nothing that an !include finds for %s', (_what, lines) => {
    expect(run([...lines, '!include a.iuml'], { 'a.iuml': 'class A' })).toEqual(['class A']);
    expect(() => run([...lines, '!include b.iuml'], { 'a.iuml': 'class A' })).toThrow(IncludeNotFoundError);
  });

  it('does not throw for a missing path, because the store cannot tell', () => {
    expect(run(['!import nowhere', 'class A'])).toEqual(['class A']);
  });
});

describe('the seam is loud — never a silent skip', () => {
  it('an unresolvable !include throws IncludeNotFoundError naming the path', () => {
    const err = (() => {
      try {
        run(['!include missing.iuml'], {});
        return undefined;
      } catch (e) {
        return e as IncludeNotFoundError;
      }
    })();
    expect(err).toBeInstanceOf(IncludeNotFoundError);
    expect(err?.path).toBe('missing.iuml');
  });

  it('names the key that the host must supply, and every place that was tried', () => {
    const err = errorOf([`!import ${ARCHIVE}`, '!include lib/a.iuml'], { 'lib/a.iuml': '!include b.iuml' });
    expect(err).toMatchObject({ name: 'IncludeNotFoundError', path: 'lib/b.iuml' });
    expect((err as Error).message).toBe(
      "Cannot resolve !include 'b.iuml': it is not in the IncludeStore.\n" +
        'Looked up as: lib/b.iuml, arch.zip/b.iuml.\n' +
        'Includes are resolved synchronously from a pre-populated store. Either call render() ' +
        "(which prefetches includes for you), or pass options.includeStore with an entry for 'lib/b.iuml'.",
    );
  });

  it('says that a path which climbs out of an archive names no file', () => {
    const err = errorOf([`!import ${ARCHIVE}`, '!include a'], { 'arch.zip/a': '!include ../b' });
    expect((err as Error).message).toBe(
      "Cannot resolve !include '../b': it is not in the IncludeStore.\n" +
        'From where it is named, this path names no file.',
    );
  });

  it('gives the advice about a stdlib file only inside one', () => {
    const advice = 'there, use <bundle/path>';
    const inLibrary = errorOf(['!include <lib/root>'], { '<lib/root>': '!include b.iuml' });
    expect((inLibrary as Error).message).toContain(advice);
    expect((errorOf(['!include b.iuml'], {}) as Error).message).not.toContain(advice);
  });

  // TContext.java:1102-1103 and :1165-1167 at b066ee08c.
  it('reports the form that upstream never finished as the jar does', () => {
    expect(messageOf(['!include [x]'], { '[x]': 'class A' })).toBe(
      'cannot include java.io.IOException: To be finished',
    );
  });

  it('an !include <bundle/thing> with no bundle throws StdlibNotBundledError', () => {
    const err = (() => {
      try {
        run(['!include <tupadr3/common>'], {});
        return undefined;
      } catch (e) {
        return e as StdlibNotBundledError;
      }
    })();
    expect(err).toBeInstanceOf(StdlibNotBundledError);
    expect(err?.bundle).toBe('tupadr3');
  });

  it('a host-supplied bundle resolves the angle-bracket form through the seam', () => {
    const lines = run(['!include <tupadr3/common>', 'BOLD(hi)'], {
      '<tupadr3/common>': '!define BOLD(x) <b>x</b>',
    });
    expect(lines).toEqual(['<b>hi</b>']);
  });

  it('an unresolvable !includesub file throws IncludeNotFoundError', () => {
    expect(() => run(['!includesub missing.iuml!S'], {})).toThrow(IncludeNotFoundError);
  });
});

// TContext.java:1114-1120 at b066ee08c: what is remembered is [canonical path, selector].
describe('!include — an include is remembered by (file, selector)', () => {
  it('two selectors of one file are two includes', () => {
    expect(run(['!include doc.puml!0', '!include doc.puml!1'], { 'doc.puml': TWO_BLOCKS })).toEqual([
      'class First',
      'class Second',
    ]);
  });

  it('the same selector twice is one include', () => {
    expect(run(['!include doc.puml!0', '!include doc.puml!0'], { 'doc.puml': TWO_BLOCKS })).toEqual(['class First']);
  });

  it('no selector is not selector 0', () => {
    expect(run(['!include doc.puml', '!include doc.puml!0'], { 'doc.puml': TWO_BLOCKS })).toEqual([
      'class First',
      'class First',
    ]);
  });

  it('!include_once accepts another selector, and refuses the same one', () => {
    const files = { 'doc.puml': TWO_BLOCKS };
    expect(run(['!include doc.puml!0', '!include_once doc.puml!1'], files)).toEqual(['class First', 'class Second']);
    expect(() => run(['!include doc.puml!0', '!include_once doc.puml!0'], files)).toThrow(
      'This file has already been included',
    );
  });

  it('one file written two ways is one include', () => {
    expect(run(['!include ./a.iuml', '!include x/../a.iuml'], { 'a.iuml': 'class A' })).toEqual(['class A']);
  });

  // `TContext.java:1094-1101`: the url branch remembers nothing, so even `_once` includes it again.
  it.each([INCLUDE_URL, 'HTTPS://example.com/doc.puml'])('a url is never remembered: %s', (url) => {
    expect(run([`!include ${url}`, `!include_once ${url}`], { [url]: 'class A' })).toEqual(['class A', 'class A']);
  });

  it('a file that includes itself ends', () => {
    expect(run(['!include a.iuml'], { 'a.iuml': 'class A\n!include a.iuml' })).toEqual(['class A']);
  });

  it('a name that only the host understands is remembered like a file', () => {
    expect(run(['!include repo:a', '!include repo:a'], { 'repo:a': 'class A' })).toEqual(['class A']);
  });
});

// decisions.md D5: the three branches of executeInclude differ.
describe('!include — a selector that finds no block', () => {
  it.each(['!2', '!THREE', '!', '!99999999999'])('is an error for a local file: %s', (suf) => {
    expect(messageOf([`!include doc.puml${suf}`], { 'doc.puml': TWO_BLOCKS })).toBe(`cannot include doc.puml${suf}`);
  });

  it('includes nothing for a url', () => {
    expect(run([`!include ${INCLUDE_URL}!7`, 'class A'], { [INCLUDE_URL]: TWO_BLOCKS })).toEqual(['class A']);
    const upper = 'HTTPS://example.com/doc.puml';
    expect(run([`!include ${upper}!7`, 'class A'], { [upper]: TWO_BLOCKS })).toEqual(['class A']);
  });

  it('is ignored for a stdlib file', () => {
    expect(run(['!include <lib/doc>!7'], { '<lib/doc>': TWO_BLOCKS })).toEqual(['class First']);
  });

  it('is an error for a local file that a stdlib file names by its path', () => {
    const files = { '<lib/root>': '!include /doc.puml!7', '/doc.puml': TWO_BLOCKS };
    expect(() => run(['!include <lib/root>'], files)).toThrow("Cannot resolve !include '/doc.puml'");
    const bundled = { '<lib/root>': '!include <lib/doc>!1', '<lib/doc>': TWO_BLOCKS };
    expect(run(['!include <lib/root>'], bundled)).toEqual(['class First']);
  });

  it('is ignored for a file without an @start line', () => {
    expect(run(['!include a.iuml!7'], { 'a.iuml': 'class A' })).toEqual(['class A']);
  });

  it('an index that no int holds is a fatal error for a url', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => run([`!include ${INCLUDE_URL}!99999999999`], { [INCLUDE_URL]: TWO_BLOCKS })).toThrow(
      'Fatal parsing error',
    );
    expect(error).toHaveBeenCalledTimes(1);
    error.mockRestore();
  });
});

describe('!include — the folder of a nested path', () => {
  it('is the parent of the file that names it, and is restored afterwards', () => {
    const lines = run(['!include lib/a.iuml', '!include b.iuml'], {
      'lib/a.iuml': '!include b.iuml\n!include ../c.iuml',
      'lib/b.iuml': 'class LibB',
      'b.iuml': 'class RootB',
      'c.iuml': 'class C',
    });
    expect(lines).toEqual(['class LibB', 'class C', 'class RootB']);
  });

  it('does not fall back to the folder of the diagram', () => {
    expect(() => run(['!include lib/a.iuml'], { 'lib/a.iuml': '!include b.iuml', 'b.iuml': 'x' })).toThrow(
      IncludeNotFoundError,
    );
  });

  it('is the caller for a procedure body', () => {
    const lines = run(['!include lib/m.iuml', '$go()'], {
      'lib/m.iuml': '!procedure $go()\n!include c.iuml\n!endprocedure',
      'lib/c.iuml': 'class Lib',
      'c.iuml': 'class Root',
    });
    expect(lines).toEqual(['class Root']);
  });

  it('is the caller for a url', () => {
    const lines = run(['!include lib/a.iuml'], {
      'lib/a.iuml': `!include ${INCLUDE_URL}`,
      [INCLUDE_URL]: '!include b.iuml',
      'lib/b.iuml': 'class B',
    });
    expect(lines).toEqual(['class B']);
  });

  it('is the path of the stdlib file itself, which no library holds', () => {
    const files = { '<lib/root>': '!include x.puml', '<lib/x.puml>': 'x', 'x.puml': 'x', 'arch.zip/x.puml': 'x' };
    expect(() => run([`!import ${ARCHIVE}`, '!include <lib/root>'], files)).toThrow("Cannot resolve !include 'x.puml'");
  });

  it('holds for the block of !includesub file!bloc, and for its replay', () => {
    const lines = run(['!includesub lib/s.iuml!X', '!include c.iuml'], {
      'lib/s.iuml': '!startsub X\n!include c.iuml\n!endsub',
      'lib/c.iuml': 'class Lib',
      'c.iuml': 'class Root',
    });
    expect(lines).toEqual(['class Lib', 'class Root']);
  });

  it('is the caller for a replayed !startsub block', () => {
    const lines = run(['!include lib/a.iuml', '!includesub Y'], {
      'lib/a.iuml': '!startsub Y\n!include_many c.iuml\n!endsub',
      'lib/c.iuml': 'class Lib',
      'c.iuml': 'class Root',
    });
    expect(lines).toEqual(['class Lib', 'class Root']);
  });

  it('plays no part in !includedef, whose argument is a name', () => {
    const lines = run(['!include lib/a.iuml'], { 'lib/a.iuml': '!includedef COLORS', COLORS: 'class FromDef' });
    expect(lines).toEqual(['class FromDef']);
  });
});

describe('!include — how the lines of a file are read', () => {
  it('merges a trailing backslash in a block only (DiagramDetector.java:111-113)', () => {
    expect(run(['!include m.puml'], { 'm.puml': '@startuml\nclass A \\\n{\n}\n@enduml' })).toEqual(['class A {', '}']);
    expect(run(['!include m.iuml'], { 'm.iuml': 'class A \\\n{\n}' })).toEqual(['class A \\', '{', '}']);
  });

  it('removes the comment prefix of a block', () => {
    expect(run(['!include m.c'], { 'm.c': '/**\n * @startuml\n * class A\n * @enduml\n */' })).toEqual([' class A']);
  });

  it('removes the comment prefix of an !includesub file', () => {
    const text = '/*\n * @startuml\n * !startsub X\n * class A\n * !endsub\n * @enduml\n */';
    expect(run(['!includesub m.c!X'], { 'm.c': text })).toEqual([' class A']);
  });

  it.each([
    ['a fragment', '---\nk: v\n---\nclass A'],
    ['a block', '@startuml\n---\nk: v\n---\nclass A\n@enduml'],
  ])('drops the YAML header of %s', (_what, text) => {
    expect(run(['!include m.iuml'], { 'm.iuml': text })).toEqual(['class A']);
  });
});

describe('!import — an archive', () => {
  it('expands its argument', () => {
    expect(run(['!$z = "arch"', '!import $z.zip', '!include x'], { 'arch.zip/x': 'class X' })).toEqual(['class X']);
  });

  it('is looked up in the folder of the file that names it, and stays registered', () => {
    const files = { 'lib/i.iuml': `!import ${ARCHIVE}`, 'lib/arch.zip/x': 'class X' };
    expect(run(['!include lib/i.iuml', '!include x'], files)).toEqual(['class X']);
  });

  it('resolves the relative paths of its entries inside itself, and never beside the diagram', () => {
    const files = {
      'arch.zip/lib/a': 'class A\n!include ../c',
      'arch.zip/c': 'class C',
      'arch.zip/lib/o': '!include z',
    };
    expect(run([`!import ${ARCHIVE}`, '!include lib/a'], files)).toEqual(['class A', 'class C']);
    expect(() => run([`!import ${ARCHIVE}`, '!include lib/o'], { ...files, z: 'class Z' })).toThrow(
      IncludeNotFoundError,
    );
  });

  // PathSystem.java:446-452 compares the file name of the archive, without its folder.
  it('leaves out a second archive with the same file name', () => {
    const files = { 'a/x.zip/one': 'class A', 'b/x.zip/one': 'class B', 'b/x.zip/two': 'class Two' };
    const imports = ['!import a/x.zip', '!import b/x.zip'];
    expect(run([...imports, '!include one'], files)).toEqual(['class A']);
    expect(() => run([...imports, '!include two'], files)).toThrow("Cannot resolve !include 'two'");
  });

  it('never remembers an entry', () => {
    const files = { 'arch.zip/x': 'class X' };
    expect(run([`!import ${ARCHIVE}`, '!include x', '!include_once x'], files)).toEqual(['class X', 'class X']);
  });

  // TContext.java:799-811: `special` skips the lookup, and no file has such a name.
  it.each(['https://example.com/arch.zip', 'HTTPS://example.com/arch.zip', '<lib/arch.zip>'])(
    'throws for %s',
    (what) => {
      expect(() => run([`!import ${what}`])).toThrow('Cannot import');
    },
  );
});

// TContext.java#readResource at b066ee08c.
describe('puml.read — the text of a file found like an included one', () => {
  const readAll = (what: string, store: Record<string, string>, from?: string): string | undefined => {
    const executor = new IncludeExecutor(new Map(), new MapIncludeStore(store));
    if (from !== undefined) executor.pathSystem.addImportFile(from);
    return executor.readResource(what);
  };

  it('takes the line ends of Python in text mode', () => {
    expect(readAll('t.txt', { 't.txt': 'a\r\nb\rc\n' })).toBe('a\nb\nc\n');
  });

  it('reads from an archive, and gives undefined for a file that is nowhere', () => {
    expect(readAll('t.txt', { 'arch.zip/t.txt': 'ZIP' }, ARCHIVE)).toBe('ZIP');
    expect(readAll('t.txt', {}, ARCHIVE)).toBeUndefined();
  });

  it('reads in the folder of the file that asks', () => {
    const python = '!python\nemit(puml.read("t.txt"))\n!endpy';
    expect(
      run(['!include lib/a.iuml'], { 'lib/a.iuml': python, 'lib/t.txt': 'class Lib', 't.txt': 'class Root' }),
    ).toEqual(['class Lib']);
  });
});
