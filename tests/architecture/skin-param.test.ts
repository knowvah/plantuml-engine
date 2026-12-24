/**
 * csp T11 (#350): upstream has one `skin/SkinParam.java`, and the port has one `src/core/skin/SkinParam.ts`.
 *
 * Thirteen engines each carried a copy, and a fix to one (`lazyAtomOps`' `isDrawable`) did not reach the others.
 * - Only `src/core/klimt/creole/lazy-atom-ops.ts` declares `lazyAtomOps`.
 * - A class under `src/diagrams/` that is named `SkinParam`, ends in `SkinParam`, or implements one of the core
 *   skin-param interfaces extends the core class, directly or through another engine's subclass.
 *   {@link OWN_SKIN_PARAM} names the one exception.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIAGRAMS_DIR = 'src/diagrams/';
const LAZY_ATOM_OPS_HOME = 'src/core/klimt/creole/lazy-atom-ops.ts';
/** The core class, and the subclass chain that starts at it. */
const CORE_CLASS = 'SkinParam';

/** `file: class` of each skin-param class of an engine csp left out of scope (D9), with its reason. */
const OWN_SKIN_PARAM: Readonly<Record<string, string>> = {
  'src/diagrams/salt/PSystemSalt.ts: SaltSkinParam': 'a creole-only slice of `ISkinParam`, no `sheet` and no sprites',
};

const DECLARES_LAZY_ATOM_OPS = /\b(?:function|const|let|class)\s+lazyAtomOps\b/;
/** The name, the parent without qualifier or type arguments, and the `implements` clause up to the body's brace. */
const CLASS_HEADER =
  /\bclass\s+(\w+)(?:<[^>]*>)?(?:\s+extends\s+(?:\w+\.)*(\w+)(?:<[^>]*>)?)?(?:\s+implements\s+((?:<[^>]*>|[^{<])+))?\s*\{/g;
const SKIN_PARAM_INTERFACE = /\b(?:ISkinParam|ISkinParamWithSimple|\w+SkinParam)\b/;

interface SkinParamClass {
  readonly name: string;
  readonly parent: string | undefined;
}

/** The skin-param classes `source` declares: by name, or by the interface they implement. */
function skinParamClassesIn(source: string): SkinParamClass[] {
  return [...source.matchAll(CLASS_HEADER)]
    .filter(([, name, , interfaces]) => name!.endsWith(CORE_CLASS) || SKIN_PARAM_INTERFACE.test(interfaces ?? ''))
    .map(([, name, parent]) => ({ name: name!, parent }));
}

/** `file: class` of every skin-param class that does not descend from the core class. */
export function ownSkinParams(sources: ReadonlyMap<string, string>): string[] {
  const all = [...sources].flatMap(([file, source]) => skinParamClassesIn(source).map((c) => ({ ...c, file })));
  const descends = ({ name, parent }: SkinParamClass): boolean => {
    if (name === CORE_CLASS || parent === undefined) return false;
    if (parent === CORE_CLASS) return true;
    const next = all.find((c) => c.name === parent);
    return next !== undefined && descends(next);
  };
  return all.filter((c) => !descends(c)).map(({ file, name }) => `${file}: ${name}`);
}

function tsFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return tsFiles(path);
    return path.endsWith('.ts') && !path.endsWith('.d.ts') ? [path] : [];
  });
}

/** Every source file under `src/`, by its repo path. */
function sourceFiles(): Map<string, string> {
  return new Map(
    tsFiles(join(REPO, 'src')).map((path) => [relative(REPO, path).split(sep).join('/'), readFileSync(path, 'utf8')]),
  );
}

const SOURCES = sourceFiles();

describe('one SkinParam, in core (#350)', () => {
  it('only the core module declares lazyAtomOps', () => {
    const homes = [...SOURCES].filter(([, source]) => DECLARES_LAZY_ATOM_OPS.test(source)).map(([file]) => file);
    expect(homes).toEqual([LAZY_ATOM_OPS_HOME]);
  });

  it('every skin-param class of an engine extends the core class', () => {
    const engines = new Map([...SOURCES].filter(([file]) => file.startsWith(DIAGRAMS_DIR)));
    const own = ownSkinParams(engines);
    expect(own).toEqual(Object.keys(OWN_SKIN_PARAM));
  });
});

describe('ownSkinParams', () => {
  const own = (source: string): string[] => ownSkinParams(new Map([['a.ts', source]]));

  it('names a class called SkinParam, whatever it extends', () => {
    expect(own('export class SkinParam implements ISkinParamWithSimple {')).toEqual(['a.ts: SkinParam']);
    expect(own('class SkinParam extends SkinParam {')).toEqual(['a.ts: SkinParam']);
  });

  it('names a class that implements the interface under another name', () => {
    expect(own('class Skin implements Foo, ISkinParamWithSimple {')).toEqual(['a.ts: Skin']);
    expect(own('class Skin implements MindMapSkinParam {')).toEqual(['a.ts: Skin']);
  });

  it('reads generic and qualified parents, and a type literal among type arguments', () => {
    expect(own('class ASkinParam extends SkinParam<{ a: 1 }> implements X {')).toEqual([]);
    expect(own('class ASkinParam extends core.SkinParam {')).toEqual([]);
    expect(own('class Skin<T> extends Base<T> implements Pick<X, "a">, ISkinParam {')).toEqual(['a.ts: Skin']);
    expect(own('class Skin implements Foo<{ a: 1 }>, ISkinParam {')).toEqual(['a.ts: Skin']);
  });

  it('passes a subclass of the core class, and a subclass of that', () => {
    expect(own('class ASkinParam extends SkinParam implements X {}\nclass BSkinParam extends ASkinParam {}')).toEqual(
      [],
    );
    expect(own('class BSkinParam extends Other {}')).toEqual(['a.ts: BSkinParam']);
  });
});
