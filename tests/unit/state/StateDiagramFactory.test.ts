/** `StateDiagramFactory`: the registered list, and what a source is parsed to or refused with (clst T11). */
import { describe, expect, it } from 'vitest';

import type { UmlSource } from '../../../src/core/block-extractor.js';
import type { ParseRefusal } from '../../../src/core/parse-refusal.js';
import type { StateDiagramAST } from '../../../src/diagrams/state/ast.js';
import { parseState } from '../../../src/diagrams/state/parser.js';
import { StateDiagramFactory } from '../../../src/diagrams/state/StateDiagramFactory.js';
import { noteText, transitionView } from '../../helpers/state-view.js';

/** `cmds.add` order. @see StateDiagramFactory.java:82-121 */
const STATE_COMMANDS = [
  'CommandFootboxIgnored',
  'CommandRankDir',
  'CommandRemoveRestore',
  'CommandCreateState',
  'CommandLinkState',
  'CommandLinkStateReverse',
  'CommandCreatePackageState',
  'CommandCreatePackage2',
  'CommandEndState',
  'CommandAddField',
  'CommandConcurrentState',
  'CommandFactoryNoteOnEntity',
  'CommandFactoryNoteOnEntity',
  'CommandFactoryNoteOnEntity',
  'CommandFactoryNoteOnLink',
  'CommandFactoryNoteOnLink',
  'CommandUrl',
  'CommandFactoryNote',
  'CommandFactoryNote',
  'CommandCreateMap',
  'CommandCreateJson',
  'CommandCreateJsonSingleLine',
];
/** @see CommonCommands.java:108-124 */
const TITLE_COMMANDS = [
  'CommandTitle',
  'CommandMainframe',
  'CommandCaption',
  'CommandMultilinesCaption',
  'CommandMultilinesTitle',
  'CommandMultilinesLegend',
  'CommandLegend',
  'CommandFooter',
  'CommandMultilinesFooter',
  'CommandHeader',
  'CommandMultilinesHeader',
  'CommandNamespaceSeparator',
];
/** @see CommonCommands.java:58-91 */
const COMMON_COMMANDS_2 = [
  'CommandNope',
  'CommandPragma',
  'CommandAssumeTransparent',
  'CommandSkinParam',
  'CommandSkinParamJaws',
  'CommandSkinParamMultilines',
  'CommandSkin',
  'CommandMinwidth',
  'CommandPage',
  'CommandRotate',
  'CommandFactorySprite',
  'CommandFactorySprite',
  'CommandSpriteBase64',
  'CommandSpriteMd5',
  'CommandSpriteSvg',
  'CommandSpriteStdlib',
  'CommandSpriteStdlibSvg',
  'CommandSpriteSvgMultiline',
  'CommandSpriteFile',
  'CommandStyleSingleLineCSS',
  'CommandStyleMultilinesCSS',
  'CommandStyleImport',
];
/** @see CommonCommands.java:93-100 */
const SCALE_COMMANDS = [
  'CommandScale',
  'CommandScaleWidthAndHeight',
  'CommandScaleWidthOrHeight',
  'CommandScaleMaxWidth',
  'CommandScaleMaxHeight',
  'CommandScaleMaxWidthAndHeight',
];
/** @see CommonCommands.java:102-106 */
const HIDE_COMMANDS = ['CommandHideEmptyDescription', 'CommandHideShowByVisibility', 'CommandHideShowByGender'];

/** The lines of a document with no preprocessing; its trace counts the `@startuml` line before them. */
function sourceOf(...lines: string[]): UmlSource {
  return { type: 'state', lines, traceIndexes: lines.map((_, i) => i + 1) };
}

function astOf(...lines: string[]): StateDiagramAST {
  const result = parseState(sourceOf(...lines));
  if ('refused' in result) throw new Error(`refused: ${result.message}`);
  return result;
}

function refusalOf(...lines: string[]): Pick<ParseRefusal, 'kind' | 'message' | 'line' | 'traceIndex'> {
  const result = parseState(sourceOf(...lines));
  if (!('refused' in result)) throw new Error('accepted');
  return { kind: result.kind, message: result.message, line: result.line, traceIndex: result.traceIndex };
}

describe('StateDiagramFactory#initCommandsList', () => {
  it('registers the Java commands in the Java order', () => {
    expect(new StateDiagramFactory().getCommands().map((c) => c.name)).toEqual([
      ...STATE_COMMANDS,
      ...TITLE_COMMANDS,
      ...COMMON_COMMANDS_2,
      ...SCALE_COMMANDS,
      ...HIDE_COMMANDS,
      'CommandHideShow2',
    ]);
  });
});

describe('parseState', () => {
  it('projects the diagram the three passes leave', () => {
    const ast = astOf('state A {', 'state B : one', '}', 'A --> C : go', 'note right of C : hi', 'title T');
    expect(ast.states.map((s) => [s.id, s.kind, s.children.map((c) => c.id)])).toEqual([
      ['A', 'normal', ['B']],
      ['C', 'normal', []],
    ]);
    expect(ast.states[0]!.children[0]!.description).toEqual(['one']);
    expect(ast.transitions.map((t) => [t.from, t.to, transitionView(t).label])).toEqual([['A', 'C', 'go']]);
    expect(ast.notes!.map((n) => [n.target, n.position, noteText(n)])).toEqual([['C', 'right', 'hi']]);
    expect(ast.annotations?.title).toBeDefined();
  });

  it('keeps two parses apart on the shared factory', () => {
    astOf('state A', 'scale 2', 'hide empty description', 'left to right direction');
    const second = astOf('state B');
    expect(second.states.map((s) => s.id)).toEqual(['B']);
    expect([second.scale, second.diagram?.isHideEmptyDescriptionForState(), second.rankdir]).toEqual([
      undefined,
      false,
      undefined,
    ]);
  });

  it('refuses a line no command takes', () => {
    expect(refusalOf('state A', 'bogus line here')).toEqual({
      kind: 'syntax',
      message: 'Syntax Error?',
      line: 1,
      traceIndex: 2,
    });
  });

  it.each([
    [['state A', '}'], 'No inner state defined', 1, 2],
    [['state A', 'A --> B', 'note left of A #badcol : hi'], 'No such color', 2, 3],
    [['state A', 'map A {', 'a => b', '}'], 'Map already exists: A', 1, 4],
  ])('refuses %j with the text of the command', (lines, message, line, traceIndex) => {
    expect(refusalOf(...lines)).toEqual({ kind: 'execution', message, line, traceIndex });
  });

  it('refuses a note whose embedded diagram never ends, at its opener', () => {
    expect(refusalOf('state A', 'note right of A', '{{', 'state B', 'end note')).toEqual({
      kind: 'syntax',
      message: 'Syntax Error?',
      line: 1,
      traceIndex: 2,
    });
  });

  it('takes an embedded state diagram as the note text', () => {
    const ast = astOf('state A', 'note right of A', '{{', 'state B', 'B --> C', '}}', 'end note', 'A --> D');
    expect(ast.states.map((s) => s.id)).toEqual(['A', 'D']);
    expect(noteText(ast.notes![0])).toBe('{{\nstate B\nB --> C\n}}');
  });

  it('cuts a one-line note at its newline marks', () => {
    expect(noteText(astOf('state A', 'note right of A : one\\ntwo').notes![0])).toBe('one\ntwo');
  });

  it('reads the url a later line gives a state', () => {
    const ast = astOf('state A', 'url of A is [[http://x.com{tip}]]');
    expect(ast.states[0]!.link).toEqual({ url: 'http://x.com', tooltip: 'tip' });
  });
});
