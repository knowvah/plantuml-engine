/** `CommonCommands.addCommonCommands1` on a real `StateDiagram`. @see CommonCommands.java:46-125 */
import { describe, expect, it } from 'vitest';

import type { UmlSource } from '../../../../src/core/block-extractor.js';
import { addCommonCommands1, type CommonCommandSystem } from '../../../../src/core/command/CommonCommands.js';
import { ParserPass } from '../../../../src/core/command/ParserPass.js';
import {
  type Claim,
  type FactoryCommand,
  PSystemCommandFactory,
} from '../../../../src/core/command/PSystemCommandFactory.js';
import { CommandHideShowByGender } from '../../../../src/core/classdiagram/command/CommandHideShowByGender.js';
import { CommandHideShowByVisibility } from '../../../../src/core/classdiagram/command/CommandHideShowByVisibility.js';
import { CommandNamespaceSeparator } from '../../../../src/core/classdiagram/command/CommandNamespaceSeparator.js';
import { CommandMinwidth } from '../../../../src/core/command/CommandMinwidth.js';
import { CommandNope } from '../../../../src/core/command/CommandNope.js';
import { CommandPage } from '../../../../src/core/command/CommandPage.js';
import { CommandPragma } from '../../../../src/core/command/CommandPragma.js';
import { CommandRotate } from '../../../../src/core/command/CommandRotate.js';
import { CommandHideEmptyDescription } from '../../../../src/core/statediagram/command/CommandHideEmptyDescription.js';
import { createAnnotations } from '../../../../src/core/annotations/index.js';
import { parseRefusalOf, type ParseRefusal } from '../../../../src/core/parse-refusal.js';
import { Pragma } from '../../../../src/core/skin/Pragma.js';
import { PragmaKey } from '../../../../src/core/skin/PragmaKey.js';
import { createSpriteRegistry } from '../../../../src/core/sprite-registry.js';
import type { DiagramType } from '../../../../src/core/TitledDiagram.js';
import { StringLocated } from '../../../../src/core/tim/StringLocated.js';

/** Upstream's registrations, in order. @see CommonCommands.java:51-123 */
const UPSTREAM = [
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
  'CommandScale',
  'CommandScaleWidthAndHeight',
  'CommandScaleWidthOrHeight',
  'CommandScaleMaxWidth',
  'CommandScaleMaxHeight',
  'CommandScaleMaxWidthAndHeight',
  'CommandHideEmptyDescription',
  'CommandHideShowByVisibility',
  'CommandHideShowByGender',
];

/** What the common commands did to a diagram. */
class FakeDiagram implements CommonCommandSystem {
  readonly annotations = createAnnotations();
  readonly sprites = createSpriteRegistry();
  scale: CommonCommandSystem['scale'] = undefined;
  namespaceSeparator: string | undefined = '.';
  hideEmptyDescription: boolean | undefined;
  engine = 'dot';
  private readonly pragma = Pragma.createEmpty();

  constructor(private readonly type: DiagramType = 'STATE') {}

  getDiagramType(): DiagramType {
    return this.type;
  }
  getPragma(): Pragma {
    return this.pragma;
  }
  setNamespaceSeparator(separator: string | undefined): void {
    this.namespaceSeparator = separator;
  }
  setHideEmptyDescription(hide: boolean): void {
    this.hideEmptyDescription = hide;
  }
  setUseSmetana(use: boolean): void {
    if (use) this.engine = 'smetana';
  }
  setUseElk(use: boolean): void {
    if (use) this.engine = 'elk';
  }
  getRequiredPass(): ReadonlySet<ParserPass> {
    return new Set([ParserPass.ONE, ParserPass.TWO, ParserPass.THREE]);
  }
  startingPass(): void {
    /* nothing to reset */
  }
  checkFinalError(): string | undefined {
    return undefined;
  }
}

class CommonFactory extends PSystemCommandFactory<FakeDiagram> {
  protected initCommandsList(cmds: FactoryCommand<FakeDiagram>[]): void {
    addCommonCommands1(cmds);
  }
}

const FACTORY = new CommonFactory();
const sourceOf = (lines: readonly string[]): UmlSource => ({ lines, type: 'state' });

function parsed(...lines: string[]): FakeDiagram {
  const diagram = new FakeDiagram();
  const result = FACTORY.createSystem(sourceOf(lines), diagram);
  if ('refused' in result) throw new Error(`refused: ${result.message}`);
  return result;
}

function refused(line: string, type: DiagramType = 'STATE'): ParseRefusal {
  const refusal = parseRefusalOf(FACTORY.createSystem(sourceOf([line]), new FakeDiagram(type)));
  if (refusal === undefined) throw new Error('not refused');
  return refusal;
}

/** The name of the command that claims the first of `lines`, and its claim. */
function claimant(...lines: string[]): { name: string; claim: Claim<FakeDiagram> } | undefined {
  return claimantOf(lines);
}

function claimantOf(lines: readonly string[]): { name: string; claim: Claim<FakeDiagram> } | undefined {
  const lineAt = (i: number): StringLocated => new StringLocated(lines[i]!, undefined);
  for (const command of FACTORY.getCommands()) {
    const claim = command.claim({ lines, index: 0, lineAt });
    if (claim !== undefined) return { name: command.name, claim };
  }
  return undefined;
}

describe('addCommonCommands1', () => {
  it('registers the classes upstream registers, in its order', () => {
    expect(FACTORY.getCommands().map((c) => c.name)).toEqual(UPSTREAM);
  });

  it('runs every common command on pass ONE only', () => {
    for (const pass of [ParserPass.TWO, ParserPass.THREE])
      expect(FACTORY.getCommands().filter((c) => c.isEligibleFor(pass))).toEqual([]);
  });

  it('claims a title without touching the diagram, and sets it on pass ONE', () => {
    const diagram = new FakeDiagram();
    const { name, claim } = claimant('title Hello')!;
    expect([name, claim.nextIndex]).toEqual(['CommandTitle', 1]);
    expect(diagram.annotations).toEqual(createAnnotations());
    expect(claim.execute(diagram, ParserPass.ONE).isOk()).toBe(true);
    expect(diagram.annotations.title.display).toEqual(['Hello']);
  });

  it.each([
    ['title Hello', 'CommandTitle', 'The title command cannot be read again'],
    ['sprite $s <svg width="1" height="1"></svg>', 'CommandFactorySprite', 'The sprite cannot be read again'],
  ])('%s: an error when its lines are gone at execution', (line, name, message) => {
    const lines = [line];
    const found = claimantOf(lines)!;
    expect(found.name).toBe(name);
    lines[0] = 'gone';
    expect(found.claim.execute(new FakeDiagram(), ParserPass.ONE).getError()).toBe(message);
  });

  it('reads a multi-line legend up to its end, blank lines included', () => {
    const diagram = parsed('legend left', 'one', '', 'two', 'end legend', 'caption c');
    expect(diagram.annotations.legend.display).toEqual(['one', '', 'two']);
    expect(diagram.annotations.caption.display).toEqual(['c']);
  });

  it.each([
    ['minwidth 300'],
    ['page 2x3'],
    ['page 2 3'],
    ['rotate'],
    [''],
    ['  \t '],
    ['!assume transparent dark'],
    ['skinparam backgroundColor red'],
    ['skin rose'],
    ['<style> root { } </style>'],
    ['hide private members'],
    ['show methods'],
    ['hide <<foo>> stereotype'],
  ])('accepts %j and changes nothing', (line) => {
    expect(parsed(line)).toEqual(new FakeDiagram());
  });

  it('skips a closed <style> block, and refuses an unclosed one as such', () => {
    expect(parsed('<style>', 'root { }', '</style>', 'rotate')).toEqual(new FakeDiagram());
    expect(refused('<style>').message).toBe("Unclosed <style> block: '</style>' is missing");
  });

  it.each([
    ['page 0x3', 'Argument must be positive'],
    ['page 3x0', 'Argument must be positive'],
    ['scale 0', 'Scale cannot be zero'],
    ['scale 1/0', 'Scale cannot be zero'],
    [
      '!pragma graphviz_dot jdot',
      "This directive has been renamed to '!pragma layout smetana'. Please update your diagram.",
    ],
    [
      '!pragma graphviz_dot elk',
      "This directive has been renamed to '!pragma layout elk'. Please update your diagram.",
    ],
    ['!pragma graphviz_dot', "This directive has been renamed to '!pragma layout null'. Please update your diagram."],
  ])('refuses %j at execution', (line, message) => {
    const refusal = refused(line);
    expect([refusal.kind, refusal.message]).toEqual(['execution', message]);
  });

  it.each([['minwidth 99999999999'], ['page 1x99999999999']])('reports the int overflow of %j', (line) => {
    expect(refused(line).message).toMatch(/ java\.lang\.NumberFormatException: For input string: "99999999999"$/);
  });

  it.each([
    ['minwidth x'],
    ['page x'],
    ['rotate 3'],
    ['scale'],
    ['skinparam'],
    ['skinparam a {'],
    ['set separator ab'],
  ])('leaves %j unclaimed', (line) => {
    expect(claimant(line)).toBeUndefined();
  });
});

describe('the commands that act on the diagram', () => {
  it('defines a pragma under its lower-case name, with or without a value', () => {
    const pragma = parsed('!pragma Graph_Attributes Bar=1', '!pragma kermor').getPragma();
    expect(pragma.getValue(PragmaKey.GRAPH_ATTRIBUTES)).toBe('Bar=1');
    expect([pragma.isDefine(PragmaKey.KERMOR), pragma.isTrue(PragmaKey.KERMOR)]).toEqual([true, false]);
  });

  it('defines no pragma for svgsize', () => {
    expect(parsed('!pragma svgsize 10 20').getPragma()).toEqual(Pragma.createEmpty());
  });

  it.each([
    ['!pragma layout smetana', 'smetana'],
    ['!pragma layout ELK', 'elk'],
    ['!pragma layout dot', 'dot'],
    ['!pragma layout', 'dot'],
  ])('%s selects the %s engine', (line, engine) => {
    expect(parsed(line).engine).toBe(engine);
  });

  it.each([
    ['set separator none', undefined],
    ['set namespaceSeparator NULL', undefined],
    ['set separator ::', '::'],
    ['set separator \\', '\\'],
    ['set separator /', '/'],
  ])('%s', (line, separator) => {
    expect(parsed(line).namespaceSeparator).toBe(separator);
  });

  it.each([
    ['hide empty description', true],
    ['show empty description', false],
  ])('%s', (line, hide) => {
    expect(parsed(line).hideEmptyDescription).toBe(hide);
  });

  it('sets the scale', () => {
    expect(parsed('scale 3/2').scale).toEqual({ kind: 'simple', factor: 1.5 });
    expect(parsed('scale max 200*100').scale).toEqual({ kind: 'maxWidthAndHeight', width: 200, height: 100 });
  });

  it('registers a sprite once, on pass ONE', () => {
    const { sprites } = parsed('sprite $s [2x2/16] {', '0F', 'F0', '}', 'rotate');
    expect([...sprites.byName.keys()]).toEqual(['s']);
    expect(sprites.collisions).toEqual([]);
  });
});

describe('hide and show on the engines whose branches are not ported', () => {
  it.each<[DiagramType, string]>([
    ['CLASS', 'CommandHideShowByGender.java:227-296'],
    ['OBJECT', 'CommandHideShowByGender.java:227-296'],
    ['DESCRIPTION', 'CommandHideShowByGender.java:181-225'],
    ['SEQUENCE', 'CommandHideShowByGender.java:168-179'],
  ])('%s names the Java lines', (type, lines) => {
    expect(refused('hide methods', type).message).toContain(`unported: ${lines}`);
  });

  it('names the class branch of CommandHideShowByVisibility', () => {
    expect(refused('hide private members', 'CLASS').message).toContain(
      'unported: CommandHideShowByVisibility.java:128-141',
    );
  });
});

describe('explain', () => {
  const explain = (command: { explain(line: StringLocated): string | undefined }, line: string): string | undefined =>
    command.explain(new StringLocated(line, undefined));

  it.each([
    [new CommandNope(), '', undefined],
    [new CommandRotate(), 'rotate', "Accepted but ignored: 'rotate' has no effect"],
    [
      new CommandMinwidth(),
      'minwidth 30',
      'Setting the minimum width of the diagram to 30 pixels (currently ignored by the rendering engine)',
    ],
    [new CommandPage(), 'page 2x3', 'Splitting the diagram into 2 x 3 pages (2 horizontally, 3 vertically)'],
    [
      new CommandPage(),
      'page 0x3',
      'Splitting the diagram into 0 x 3 pages (0 horizontally, 3 vertically) (rejected at execution: arguments must be positive)',
    ],
    [new CommandPragma(), '!pragma svgsize a b', "Setting the SVG size to 'a b'"],
    [
      new CommandPragma(),
      '!pragma svgsize a',
      'Setting the SVG size (ignored: two space-separated values are expected)',
    ],
    [
      new CommandPragma(),
      '!pragma graphviz_dot jdot',
      "Selecting the layout engine (rejected at execution: this directive has been renamed to '!pragma layout ...')",
    ],
    [new CommandPragma(), '!pragma layout elk', "Selecting the 'elk' layout engine"],
    [new CommandPragma(), '!pragma A', "Defining the pragma 'a'"],
    [new CommandPragma(), '!pragma a B', "Defining the pragma 'a' with value 'B'"],
    [
      new CommandNamespaceSeparator(),
      'set separator none',
      'Disabling the namespace separator: element names are no longer split into namespaces',
    ],
    [new CommandNamespaceSeparator(), 'set separator ::', "Setting the namespace separator to '::'"],
    [new CommandHideEmptyDescription(), 'hide empty description', 'Hiding the empty description compartment of states'],
    [
      new CommandHideEmptyDescription(),
      'show empty description',
      'Showing the empty description compartment of states',
    ],
    [
      new CommandHideShowByVisibility(),
      'hide private, package members',
      'Hiding the private, package members (fields and methods) of classes',
    ],
    [new CommandHideShowByVisibility(), 'show public methods', 'Showing the public methods of classes'],
    [
      new CommandHideShowByVisibility(),
      'hide  fields',
      'Hiding the fields of classes (no visibility modifier given: ignored at execution)',
    ],
    [new CommandHideShowByGender(), 'hide circle', 'Hiding the circled character icon of all elements'],
    [
      new CommandHideShowByGender(),
      'show <<a b>> stereotype',
      'Showing the stereotype of the elements stereotyped <<a b>>',
    ],
    [
      new CommandHideShowByGender(),
      'hide Enum empty members',
      'Hiding the empty members (fields and methods) of every enum',
    ],
    [new CommandHideShowByGender(), 'hide "a b" fields', "Hiding the fields of 'a b'"],
  ])('%o explains %j', (command, line, text) => {
    expect(explain(command, line)).toBe(text);
  });
});
