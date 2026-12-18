/**
 * clst T13: the state engine stays on the core command layer (#300, state step).
 *
 * - No `src/diagrams/state` file is an engine-local copy of a class of `src/core/{command,classdiagram,objectdiagram,
 *   statediagram}` in the fork pin (`cuca-fork-pin.json`, the re-mirror fitness function).
 * - No state file brings back the retired regex table or its pending-block machines: it declares none of their names.
 * - Only the commands and `StateDiagramFactory.ts` build a command's regex, whatever the file or the class is called.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CORE_CUCA_DIRS, coreCucaClasses, type CucaFork, forkedClassesIn } from '../helpers/cuca-forks.js';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const STATE_DIR = 'src/diagrams/state/';
const COMMAND_LAYER_DIRS = [
  'src/core/command',
  'src/core/classdiagram',
  'src/core/objectdiagram',
  'src/core/statediagram',
];
/** Declarations of the retired parser whose return would mean a second command layer (clst README "Done when"). */
const RETIRED_NAMES = [
  'COMMANDS',
  'DECLARATION_COMMANDS',
  'NOTE_COMMANDS',
  'JSON_COMMANDS',
  'ParseState',
  'PendingNote',
  'PendingJson',
  'executeCommand',
  'declareState',
  'declareGroup',
  'emitTransition',
  'parseTransitionLine',
  'noteOpenerAfter',
  'finalizePendingNote',
  'stepPendingJson',
  'badNoteColor',
];

/** The layer's core classes, and the state commands, which only `src/diagrams/state/command/` may port. */
function layerClasses(): Set<string> {
  const files = [...COMMAND_LAYER_DIRS, `${STATE_DIR}command`].flatMap((dir) =>
    readdirSync(join(REPO, dir), { recursive: true, encoding: 'utf8' }),
  );
  return new Set(files.filter((f) => f.endsWith('.ts')).map((f) => basename(f, '.ts')));
}

/** The state copies of command-layer classes that `forks` lists. */
function stateCommandForks(forks: readonly CucaFork[]): string[] {
  const layer = layerClasses();
  return forks
    .filter((f) => f.file.startsWith(STATE_DIR) && layer.has(f.upstream))
    .map((f) => `${f.file} ${f.upstream}`);
}

function pin(): CucaFork[] {
  const raw = readFileSync(join(REPO, 'tests/architecture/cuca-fork-pin.json'), 'utf8');
  return (JSON.parse(raw) as { forks: CucaFork[] }).forks;
}

function stateSources(): { name: string; source: string }[] {
  return readdirSync(join(REPO, STATE_DIR), { recursive: true, encoding: 'utf8' })
    .filter((name) => name.endsWith('.ts'))
    .map((name) => ({ name, source: readFileSync(join(REPO, STATE_DIR, name), 'utf8') }));
}

/** The retired names `source` declares, exported or not. */
function retiredNamesIn(source: string): string[] {
  return RETIRED_NAMES.filter((name) =>
    new RegExp(`\\b(?:function|const|let|class|interface|type)\\s+${name}\\b`).test(source),
  );
}

/** Builds a command's regex: upstream only an `IRegex` of a `Command` is made of these. */
const buildsCommandRegex = (source: string): boolean => /\bRegex(?:Concat|Leaf|Or|Optional)\b/.test(source);

describe('the state engine stays on the core command layer (clst T13)', () => {
  it('is watched: the fork detector reads every command directory', () => {
    expect(COMMAND_LAYER_DIRS.filter((dir) => !CORE_CUCA_DIRS.includes(dir))).toEqual([]);
  });

  it('pins no state copy of a command-layer class', () => {
    expect(stateCommandForks(pin())).toEqual([]);
  });

  it('fails on a pin that brings a copy back', () => {
    const copies: CucaFork[] = [
      { file: 'src/diagrams/state/state-commands.ts', upstream: 'CommandCreateState' },
      { file: 'src/diagrams/state/state-commands.ts', upstream: 'PSystemCommandFactory' },
      { file: 'src/diagrams/state/state-notes.ts', upstream: 'CommandFactoryNoteOnEntity' },
      { file: 'src/diagrams/state/state-json-commands.ts', upstream: 'CommandCreateJson' },
    ];
    for (const copy of copies) expect(stateCommandForks([...pin(), copy])).toEqual([`${copy.file} ${copy.upstream}`]);
  });

  it('finds a copy that cites its class and does not import it', () => {
    const core = coreCucaClasses(REPO);
    const copy = '/** @see ~/git/plantuml/CommandCreateJson.java */\nconst openJson = () => undefined;\n';
    expect(forkedClassesIn(copy, core)).toEqual(['CommandCreateJson']);
    const imported = `import { CommandCreateJson } from '../../core/objectdiagram/command/CommandCreateJson.js';\n${copy}`;
    expect(forkedClassesIn(imported, core)).toEqual([]);
  });

  it('declares none of the retired table, pending-block or hand-regex helpers', () => {
    expect(retiredNamesIn('const COMMANDS = [];\nexport function declareState() {}')).toEqual([
      'COMMANDS',
      'declareState',
    ]);
    const offenders = stateSources().flatMap(({ name, source }) =>
      retiredNamesIn(source).map((helper) => `${name} ${helper}`),
    );
    expect(offenders).toEqual([]);
  });

  it('builds a command regex only in a command or the factory, so an uncited copy shows too', () => {
    expect(buildsCommandRegex('const table = [RegexConcat.build("x")];')).toBe(true);
    const builders = stateSources()
      .filter(({ source }) => buildsCommandRegex(source))
      .map(({ name }) => name);
    expect(builders).toContain('command/CommandCreateState.ts');
    expect(builders.filter((name) => !name.startsWith('command/') && name !== 'StateDiagramFactory.ts')).toEqual([]);
  });

  it('holds one file per command class of `statediagram/command`, under the Java name', () => {
    const commands = stateSources()
      .map(({ name }) => name)
      .filter((name) => /^command\/Command/.test(name))
      .sort();
    expect(commands).toEqual(
      [
        'CommandAddField',
        'CommandConcurrentState',
        'CommandCreatePackage2',
        'CommandCreatePackageState',
        'CommandCreateState',
        'CommandEndState',
        'CommandLinkState',
        'CommandLinkStateCommon',
        'CommandLinkStateReverse',
      ].map((name) => `command/${name}.ts`),
    );
  });
});
