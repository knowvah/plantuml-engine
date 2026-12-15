/**
 * `TContext#executeInclude` / `#executeIncludesub` / `#executeIncludeDef` /
 * `#executeImport` -- the four directives that reach OUTSIDE the source being
 * interpreted.
 *
 * Extracted from `TContext` (upstream keeps them as private methods on it) for
 * the same reason `buildCodeIterator.ts` was: this repo's per-file size gate.
 * It holds the state upstream's `TContext` holds for them -- `includedCurrent`
 * (what was already included) and the current `PathSystem` (the folder that
 * relative paths resolve in, and the archives) -- and nothing else.
 *
 * Where upstream opens a file, this reads the pre-populated, SYNCHRONOUS
 * {@link IncludeStore}: see `IncludeStore.ts` for why the I/O is split into an
 * async prefetch pass plus a sync interpreter lookup.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TContext.java#executeInclude
 */

import { EaterException } from './EaterException.js';
import { EaterImport } from './EaterImport.js';
import { EaterInclude, PreprocessorIncludeStrategy } from './EaterInclude.js';
import { EaterIncludeDef } from './EaterIncludeDef.js';
import { EaterIncludesub } from './EaterIncludesub.js';
import { extractDiagram, type ExtractedDiagram } from './DiagramExtractor.js';
import {
  DIRECTIVE,
  EMPTY_INCLUDE_STORE,
  IncludeNotFoundError,
  StdlibNotBundledError,
  isPrefetched,
  isUrlTarget,
  stdlibPathOf,
  type FailedLookup,
  type IncludeDirective,
  type IncludeStore,
} from './IncludeStore.js';
import { isLibraryFolder, type NFolder } from '../nio/NFolder.js';
import { NFolderRegular } from '../nio/NFolderRegular.js';
import { PathSystem, type FoundFile } from '../nio/PathSystem.js';
import { readLines } from './ReadLineReader.js';
import { readWithYamlHeader } from './ReadLineWithYamlHeader.js';
import { mergeEndingBackslashLines } from './ReadFilterMergeLines.js';
import { StringLocated } from './StringLocated.js';
import type { TContext } from './TContext.js';
import type { TMemory } from './TMemory.js';
import { Sub } from './iterator/Sub.js';
import { JAR_STDLIB_FOLDERS } from './stdlib-folders.js';
import { markStdlibSprites } from './stdlib-sprite-compile.js';
import { uncommentLines } from './UncommentReadLine.js';

/** Without one of these a text has no `@start` line and no line to merge, so it holds no block. */
const RE_BLOCK_MARK = /[@\\]/u;

/** The description `DiagramDetector.extractFromFile` is given (`TContext.java:1126`); an error page prints it. */
const BLOCK_DESCRIPTION = 'desc2';

interface IncludeTarget {
  readonly what: string;
  readonly suf: string | undefined;
}

interface Strategy {
  readonly strategy: PreprocessorIncludeStrategy;
}

export class IncludeExecutor {
  private readonly store: IncludeStore;
  private readonly subs: Map<string, Sub>;

  /**
   * Each (file, selector) already included. The selector counts: `file!0` and `file!1` are two includes.
   * @see ~/git/plantuml/.../tim/TContext.java#includedCurrent
   */
  private readonly includedCurrent = new Set<string>();

  private currentPathSystem = new PathSystem();

  constructor(subs: Map<string, Sub>, store: IncludeStore = EMPTY_INCLUDE_STORE) {
    this.subs = subs;
    this.store = store;
  }

  /** Where a path named by the line being run resolves. @see ~/git/plantuml/.../tim/TContext.java#pathSystem */
  get pathSystem(): PathSystem {
    return this.currentPathSystem;
  }

  /** @see ~/git/plantuml/.../tim/TContext.java#executeInclude */
  executeInclude(context: TContext, memory: TMemory, s: StringLocated): void {
    const include = new EaterInclude(s.getTrimmed());
    include.analyze(context, memory);
    const strategy = include.getPreprocessorIncludeStrategy();
    const { what, suf } = splitSuffix(include.getWhat());

    if (stdlibPathOf(what) !== undefined) this.includeStdlib(context, memory, s, what);
    else if (isUrlTarget(what)) this.includeUrl(context, memory, s, { what, suf });
    // `TContext.java:1102-1103`, reported at `:1165-1167`: upstream never finished its `[...]` form.
    else if (what.startsWith('[') && what.endsWith(']'))
      throw new EaterException('cannot include java.io.IOException: To be finished', s);
    else this.includeFile(context, memory, s, { what, suf, strategy });
  }

  /** The selector is dropped: `getReaderStdlibInclude` takes none. @see TContext.java:1076-1093 at b066ee08c */
  private includeStdlib(context: TContext, memory: TMemory, s: StringLocated, what: string): void {
    const { file, content } = this.open(what, DIRECTIVE.include, s);
    const raw = markedLines(what, readLines(content, what));
    const body = linesOf(blockOf(content, raw, undefined)) ?? raw;
    this.executeBody(context, memory, body, file.parentFolder);
  }

  /**
   * A url leaves the folder alone and is never remembered, and a selector that matches nothing includes nothing.
   * @see TContext.java:1094-1101 at b066ee08c; preproc2/PreprocessorUtils.java#getReaderIncludeUrl
   */
  private includeUrl(context: TContext, memory: TMemory, s: StringLocated, { what, suf }: IncludeTarget): void {
    const { content } = this.open(what, DIRECTIVE.include, s);
    const block = blockOf(content, readLines(content, what), suf);
    this.executeBody(context, memory, linesOf(block) ?? readLines(content, what, s.getLocation()), undefined);
  }

  /** @see TContext.java:1106-1147 at b066ee08c */
  private includeFile(context: TContext, memory: TMemory, s: StringLocated, target: IncludeTarget & Strategy): void {
    const { what, suf, strategy } = target;
    const { file, content } = this.open(what, DIRECTIVE.include, s);
    const included = file.identity === undefined ? undefined : JSON.stringify([file.identity, suf ?? null]);
    if (this.isAlreadyIncluded(included, strategy, s)) return;

    // A file that is itself a whole `@startuml ... @enduml` document contributes
    // only its block's lines (and `!suffix` picks WHICH block); a bare fragment
    // contributes all of them.
    const block = selectedBlock(content, target, s);
    // Before the lines run, or a file that includes itself never ends.
    if (included !== undefined) this.includedCurrent.add(included);
    this.executeBody(context, memory, linesOf(block) ?? readLines(content, what, s.getLocation()), file.parentFolder);
  }

  /**
   * Whether the include is to be left out.
   * @throws EaterException for `!include_once` (`TContext.java:1116-1120`).
   */
  private isAlreadyIncluded(
    included: string | undefined,
    strategy: PreprocessorIncludeStrategy,
    s: StringLocated,
  ): boolean {
    if (included === undefined || !this.includedCurrent.has(included)) return false;
    if (strategy === PreprocessorIncludeStrategy.ONCE)
      throw new EaterException('This file has already been included', s);

    return strategy === PreprocessorIncludeStrategy.DEFAULT;
  }

  /** Run the lines of an included text in `folder`, without its YAML header (`ReadLineWithYamlHeader`). */
  private executeBody(
    context: TContext,
    memory: TMemory,
    body: readonly StringLocated[],
    folder: NFolder | undefined,
  ): void {
    this.runIn(folder, () => {
      context.executeLines(memory, readWithYamlHeader(body).lines, undefined, false);
    });
  }

  /** Run `work` in `folder`, then come back. A url has no folder, and stays where it is named. */
  private runIn(folder: NFolder | undefined, work: () => void): void {
    const saved = this.currentPathSystem;
    if (folder !== undefined) this.currentPathSystem = saved.withCurrentDir(folder);
    try {
      work();
    } finally {
      this.currentPathSystem = saved;
    }
  }

  /** @see ~/git/plantuml/.../tim/TContext.java#executeIncludesub */
  executeIncludesub(context: TContext, memory: TMemory, s: StringLocated): void {
    const include = new EaterIncludesub(s.getTrimmed());
    include.analyze(context, memory);
    const what = include.getWhat();

    const idx = what.indexOf('!');
    const found = idx === -1 ? undefined : this.open(what.substring(0, idx), DIRECTIVE.includesub, s);
    // The folder holds for the replay of the block too. A bare name keeps the caller's.
    this.runIn(found?.file.parentFolder, () => {
      const sub = this.subOfFile(context, memory, s, what, found) ?? this.subs.get(what);
      if (sub === undefined) throw new EaterException(`cannot include ${what}`, s);

      context.executeLines(memory, sub.lines(), undefined, false);
    });
  }

  /**
   * The block that `file!bloc` names. Its reader is uncommented first and merged second, the other way round from an
   * `!include`d block (`TContext.java:871-873`, `DiagramDetector.java:111-113`).
   */
  private subOfFile(
    context: TContext,
    memory: TMemory,
    s: StringLocated,
    what: string,
    found: FoundFile | undefined,
  ): Sub | undefined {
    if (found === undefined) return undefined;

    const raw = markedLines(found.key, readLines(found.content, what, s.getLocation()));
    const blocname = what.substring(what.indexOf('!') + 1);
    return Sub.fromLines(mergeEndingBackslashLines(uncommentLines(raw)), blocname, context, memory);
  }

  /**
   * PLANTUML-TS DIVERGENCE: upstream reads the named definition from its
   * `DefinitionsContainer` -- the `@startuml(id=NAME)` blocks of the file set
   * the CLI happens to be processing (`BlockUmlBuilder#getDefinition`). This
   * port has no such container (it is handed one source string, not a file set),
   * so a `!includedef NAME` resolves through the include seam, keyed by NAME. A
   * name is not a path, so the folder of the file that names it plays no part.
   *
   * @see ~/git/plantuml/.../tim/TContext.java#executeIncludeDef
   */
  executeIncludeDef(context: TContext, memory: TMemory, s: StringLocated): void {
    const include = new EaterIncludeDef(s.getTrimmed());
    include.analyze(context, memory);
    const definitionName = include.getLocation();
    // `TContext.java:901-925` + `BlockUmlBuilder.java:150-156`: an unknown name
    // yields `Collections.emptyList()` -- an empty body, never an error.
    const found = this.pathSystem.withCurrentDir(new NFolderRegular()).getInputFile(this.store, definitionName);
    if (found === undefined) return;

    const body = markedLines(found.key, readLines(found.content, definitionName, s.getLocation()));
    context.executeLines(memory, body, undefined, false);
  }

  /**
   * PLANTUML-TS DIVERGENCE: upstream throws `Cannot import` when the archive is
   * missing or is a folder. The store cannot tell, so the path is registered
   * whatever it names ({@link PathSystem.addImportFile}). A stdlib path and a
   * url skip the lookup (`special`, `TContext.java:799`), and no file has such a
   * name, so those two always throw, as upstream.
   *
   * @see ~/git/plantuml/.../tim/TContext.java#executeImport
   */
  executeImport(context: TContext, memory: TMemory, s: StringLocated): void {
    const _import = new EaterImport(s.getTrimmed());
    _import.analyze(context, memory);
    const named = new StringLocated(_import.getWhat(), s.getLocation());
    const what = context.applyFunctionsAndVariables(memory, named) ?? '';
    if (what.startsWith('<') || isUrlTarget(what)) throw new EaterException('Cannot import', s);

    this.currentPathSystem.addImportFile(what);
  }

  /**
   * The seam: where upstream opens a file, this reads the store. A miss is a
   * thrown, TYPED error naming the path -- never a silent skip.
   *
   * For the `<bundle/thing>` stdlib form, an exact-key `get()` hit (a host
   * keying `'<bundle/thing>'` or `'bundle/thing'` directly, e.g.
   * `MapIncludeStore`) still wins first -- {@link IncludeStore#getPumlResource}
   * (SI5b's `StdlibStore.ts`, mirroring `Stdlib.getPumlResource`) is consulted
   * only once that misses, right before this would otherwise throw
   * `StdlibNotBundledError`.
   *
   * @throws IncludeNotFoundError  the store cannot serve `what`.
   * @throws EaterException        an `!include <bundle/thing>` miss the jar
   *                               itself reports -- see {@link throwJarStdlibMiss}.
   * @throws StdlibNotBundledError `what` is the `<bundle/thing>` stdlib form, the
   *                               jar ships that bundle, and no host bundle/store
   *                               resolves it.
   */
  private open(what: string, directive: IncludeDirective, s: StringLocated): FoundFile {
    const found = this.currentPathSystem.getInputFile(this.store, what);
    if (found !== undefined) return found;

    const stdlib = stdlibPathOf(what);
    if (stdlib !== undefined) {
      if (directive === DIRECTIVE.include) throwJarStdlibMiss(stdlib, s);
      throw new StdlibNotBundledError(what, stdlib);
    }

    throw new IncludeNotFoundError(what, directive, this.failedLookup(what));
  }

  /** What to tell the host about a path that its store cannot serve. */
  private failedLookup(what: string): FailedLookup {
    const { store, currentPathSystem: paths } = this;
    const keys = [...new Set(paths.candidates(what).flatMap((file) => file.keys))];
    const inLibrary = isLibraryFolder(paths.currentFolder);
    if (!isPrefetched(store)) return { keys, inLibrary };

    const failure = keys.map((key) => store.failureOf(key)).find((reason) => reason !== undefined);
    return { keys, inLibrary, prefetched: true, failure };
  }

  /**
   * The text of a file found like an included one (puml.read): the same finder, so the same places as
   * !include. The line ends are those of Python in text mode (universal newlines): every "\r\n" and "\r"
   * becomes "\n". Undefined (upstream's `null`) if it cannot be read.
   * @see TContext.java:939-967 `readResource` at b066ee08c
   */
  readResource(what: string): string | undefined {
    return this.currentPathSystem
      .getInputFile(this.store, what)
      ?.content.replaceAll('\r\n', '\n')
      .replaceAll('\r', '\n');
  }
}

/**
 * The `!include <...>` misses whose jar output does not depend on which assets
 * a host supplied, mirrored exactly. Before any reader exists,
 * `TContext#executeInclude` calls `PathSystem#getInputFile(what)`
 * (`TContext.java:1090`), which lowercases the path, cuts the folder name at the
 * first `/` and calls `Stdlib.retrieve(libname)` (`PathSystem.java:349-353`).
 * With no `/`, `substring(0, -1)` throws, and `executeOneLineSafe` turns that into
 * `Fatal parsing error` (`TContext.java:290-301`). For a folder the jar does not
 * ship, `Stdlib.retrieve` throws the `FileNotFoundException` of its `info.spm`
 * (`Stdlib.java:187-202`), reported as `cannot include <exception>`
 * (`TContext.java:1123-1125`). Jar fixtures:
 * tests/fixtures/unwind-U3/include-stdlib-{unknown,no-slash}.svg.
 *
 * Only reached once the store has missed: a host's exact-key entry or bundle
 * wins first (the port's include seam), where the jar would fail regardless.
 * Returns -- and the caller throws `StdlibNotBundledError` -- for a folder the
 * jar DOES ship: the jar then either renders the include or reports `cannot
 * include <what>` (`TContext.java:1176-1178`) for a file the folder lacks, and an
 * asset-free core that was not handed the bundle cannot tell those apart.
 */
function throwJarStdlibMiss(stdlib: string, s: StringLocated): void {
  const full = stdlib.toLowerCase();
  const slash = full.indexOf('/');
  if (slash === -1) throw new EaterException('Fatal parsing error', s);
  const folder = full.substring(0, slash);
  if (JAR_STDLIB_FOLDERS.has(folder)) return;
  throw new EaterException(
    `cannot include java.io.FileNotFoundException: stdlib/${folder}/info.spm (No such file or directory)`,
    s,
  );
}

/**
 * `!include file.puml!SUF` -> `{ what: 'file.puml', suf: 'SUF' }`. The suffix
 * selects one diagram block out of the included file (see `DiagramExtractor`).
 * @see ~/git/plantuml/.../tim/TContext.java#executeInclude (`what.lastIndexOf('!')`)
 */
function splitSuffix(target: string): IncludeTarget {
  const idx = target.lastIndexOf('!');
  if (idx === -1) return { what: target, suf: undefined };

  return { what: target.substring(0, idx), suf: target.substring(idx + 1) };
}

/** How a file that holds an `@start` line is read. @see preproc/DiagramDetector.java#uncommentAndMerge */
function mergeAndUncomment(lines: readonly StringLocated[]): StringLocated[] {
  return uncommentLines(mergeEndingBackslashLines(lines));
}

/**
 * The block that `suf` chooses in `lines`, the lines of `content`. Undefined when the text holds none.
 * @throws RangeError see {@link extractDiagram}.
 */
function blockOf(
  content: string,
  lines: readonly StringLocated[],
  suf: string | undefined,
): ExtractedDiagram | undefined {
  return RE_BLOCK_MARK.test(content) ? extractDiagram(mergeAndUncomment(lines), suf) : undefined;
}

/** The lines to include: none for a block that is not there, and undefined when the text is included whole. */
function linesOf(block: ExtractedDiagram | undefined): readonly StringLocated[] | undefined {
  if (block === undefined) return undefined;
  return block.isFound ? block.lines : [];
}

/** A stdlib read marks its sprite blocks, because the jar's stdlib holds them compiled (`stdlib-sprite-compile.ts`). */
function markedLines(key: string, lines: StringLocated[]): StringLocated[] {
  const stdlib = stdlibPathOf(key);
  if (stdlib !== undefined) markStdlibSprites(lines, stdlib);
  return lines;
}

/**
 * The block that the selector chooses, or undefined for a file that holds none, which is included whole.
 * @throws EaterException no block answers to the selector (`TContext.java:1125-1131` at b066ee08c).
 */
function selectedBlock(content: string, { what, suf }: IncludeTarget, s: StringLocated): ExtractedDiagram | undefined {
  const cannotInclude = (cause?: unknown): EaterException =>
    new EaterException(`cannot include ${what}!${suf ?? ''}`, s, { cause });
  let block: ExtractedDiagram | undefined;
  try {
    block = blockOf(content, readLines(content, BLOCK_DESCRIPTION), suf);
  } catch (e) {
    throw cannotInclude(e);
  }
  if (block?.isFound === false) throw cannotInclude();
  return block;
}
