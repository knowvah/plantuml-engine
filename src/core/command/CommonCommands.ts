/**
 * `CommonCommands`: the commands every diagram factory registers, in upstream's registration order.
 *
 * Where core already ports a family of them as one line matcher, the family is registered over that matcher and keeps
 * the Java class names (clst D3): the title commands (`annotations/commands.ts`), the sprite commands
 * (`sprite-commands.ts`), the scale commands (`scale-command.ts`) and `CommandAssumeTransparent`. The members of a
 * family stand side by side upstream, so its first entry claims for all of them: no other command could have taken the
 * line in between. `CommandSkinParam*`, `CommandSkin` and `CommandStyle*` are executed by the preprocessor and the
 * style dispatch; their entries accept the lines only a hand-built source still holds.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommonCommands.java:46-125
 */
import { createAnnotations, type DiagramAnnotations, matchAnnotationCommand } from '../annotations/index.js';
import { isAssumeTransparent } from '../assume-transparent.js';
import { CommandHideShowByGender } from '../classdiagram/command/CommandHideShowByGender.js';
import {
  CommandHideShowByVisibility,
  type DiagramTypeOwner,
} from '../classdiagram/command/CommandHideShowByVisibility.js';
import {
  CommandNamespaceSeparator,
  type NamespaceSeparatorTarget,
} from '../classdiagram/command/CommandNamespaceSeparator.js';
import { compileInternal } from '../regex/Pattern2.js';
import { isScaleCommand, matchScaleCommand, type ScaleSpec } from '../scale-command.js';
import { matchSpriteCommand } from '../sprite-commands.js';
import { createSpriteRegistry, type SpriteRegistry } from '../sprite-registry.js';
import {
  CommandHideEmptyDescription,
  type HideEmptyDescriptionTarget,
} from '../statediagram/command/CommandHideEmptyDescription.js';
import { trin } from '../string-utils-trim.js';
import { CommandExecutionResult } from './CommandExecutionResult.js';
import { CommandMinwidth } from './CommandMinwidth.js';
import { CommandNope } from './CommandNope.js';
import { CommandPage } from './CommandPage.js';
import { CommandPragma, type PragmaTarget } from './CommandPragma.js';
import { CommandRotate } from './CommandRotate.js';
import { ParserPass } from './ParserPass.js';
import { type Claim, type CommandSystem, type FactoryCommand, singleLine } from './PSystemCommandFactory.js';

/** The diagram members the common commands act on. */
export interface CommonCommandSystem
  extends CommandSystem, PragmaTarget, NamespaceSeparatorTarget, HideEmptyDescriptionTarget, DiagramTypeOwner {
  /** `TitledDiagram`'s title, caption, legend, header, footer and mainframe. */
  readonly annotations: DiagramAnnotations;
  /** `SkinParam#getSprite`'s table. */
  readonly sprites: SpriteRegistry;
  /** `UmlDiagram#setScale`. */
  scale: ScaleSpec | undefined;
}

/** A matcher's claim on line `i`: the lines it takes and what it does to the diagram. */
interface MatcherClaim<S> {
  readonly consumed: number;
  readonly execute: (system: S) => CommandExecutionResult;
}

type Matcher<S> = (lines: readonly string[], i: number) => MatcherClaim<S> | undefined;

/**
 * One entry per Java class of a family, `match` claiming on the first (see the file comment). No class of these
 * families overrides `isEligibleFor`, so each runs on pass ONE (`SingleLineCommand2.java:188-191`).
 */
function matched<S>(names: readonly string[], match: Matcher<S>): readonly FactoryCommand<S>[] {
  return names.map((name, member) => ({
    name,
    isEligibleFor: (pass) => pass === ParserPass.ONE,
    claim({ lines, index }): Claim<S> | undefined {
      const claim = member === 0 ? match(lines, index) : undefined;
      return claim && { nextIndex: index + claim.consumed, execute: (system) => claim.execute(system) };
    },
  }));
}

const ok = (): CommandExecutionResult => CommandExecutionResult.ok();

/** A matcher that takes one line and does nothing. */
function ignoring(accepts: (trimmed: string) => boolean): Matcher<unknown> {
  return (lines, i) => (accepts(trin(lines[i]!)) ? { consumed: 1, execute: ok } : undefined);
}

/** The outcome of the run on the diagram: a matcher that claimed a line has to take it again. */
function ranAs(name: string, match: object | null): CommandExecutionResult {
  return match === null ? CommandExecutionResult.error(`The ${name} cannot be read again`) : ok();
}

/** `matchAnnotationCommand`, tried on a throwaway target, then run on the diagram's. */
function matchTitle(lines: readonly string[], i: number): MatcherClaim<CommonCommandSystem> | undefined {
  const match = matchAnnotationCommand(lines, i, createAnnotations());
  if (match === null) return undefined;
  return {
    consumed: match.consumed,
    execute: (system) => ranAs('title command', matchAnnotationCommand(lines, i, system.annotations)),
  };
}

/** `matchSpriteCommand`, the same way. */
function matchSprite(lines: readonly string[], i: number): MatcherClaim<CommonCommandSystem> | undefined {
  const match = matchSpriteCommand(lines, i, createSpriteRegistry());
  if (match === null) return undefined;
  return {
    consumed: match.consumed,
    execute: (system) => ranAs('sprite', matchSpriteCommand(lines, i, system.sprites)),
  };
}

/** `matchScaleCommand`; a zero scale is `CommandScale`'s error. @see CommandScale.java:97-105 */
function matchScale(lines: readonly string[], i: number): MatcherClaim<CommonCommandSystem> | undefined {
  const line = trin(lines[i]!);
  if (!isScaleCommand(line)) return undefined;
  return {
    consumed: 1,
    execute: (system) => {
      const scale = matchScaleCommand(line);
      if (scale === undefined) return CommandExecutionResult.error('Scale cannot be zero');
      system.scale = scale;
      return ok();
    },
  };
}

/** @see CommandSkinParam.java:62-69 */
const SKIN_PARAM = compileInternal(
  '^(skinparam|skinparamlocked)[%s]+([\\w.]*(?:\\<\\<[^<>]*\\>\\>)?[\\w.]*)[%s]+([^{}]*)$',
);
/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/sequencediagram/command/CommandSkin.java:63-68 */
const SKIN = compileInternal('^skin[%s]+([\\w.]+)$');

/** @see CommandStyleSingleLineCSS.java:65-71 */
const STYLE_SINGLE_LINE = compileInternal('^\\<style\\>([-#.\\w%s;:{}]+)\\</style\\>$');
/** @see CommandStyleMultilinesCSS.java:59, 67-71 */
const STYLE_START = compileInternal('^\\<style\\>$');
const STYLE_END = compileInternal('^[%s]*\\</?style\\>[%s]*$');

/** A `<style>` line or closed block. An unclosed one is refused as such (`parse-refusal.ts#getSyntaxErrorMessage`). */
function matchStyle(lines: readonly string[], i: number): MatcherClaim<unknown> | undefined {
  const line = trin(lines[i]!);
  if (STYLE_SINGLE_LINE.test(line)) return { consumed: 1, execute: ok };
  if (!STYLE_START.test(line)) return undefined;
  const end = lines.findIndex((other, j) => j > i && STYLE_END.test(other));
  return end === -1 ? undefined : { consumed: end - i + 1, execute: ok };
}

/** @see CommonCommands.java:51-56 */
export function addCommonCommands1<S extends CommonCommandSystem>(cmds: FactoryCommand<S>[]): void {
  addTitleCommands(cmds);
  addCommonCommands2(cmds);
  addCommonScaleCommands(cmds);
  addCommonHides(cmds);
}

/** @see CommonCommands.java:58-91 */
export function addCommonCommands2<S extends CommonCommandSystem>(cmds: FactoryCommand<S>[]): void {
  cmds.push(
    singleLine('CommandNope', new CommandNope<S>()),
    singleLine('CommandPragma', new CommandPragma<S>()),
    ...matched<S>(['CommandAssumeTransparent'], ignoring(isAssumeTransparent)),
    ...matched<S>(
      ['CommandSkinParam', 'CommandSkinParamJaws', 'CommandSkinParamMultilines'],
      ignoring((line) => SKIN_PARAM.test(line)),
    ),
    ...matched<S>(
      ['CommandSkin'],
      ignoring((line) => SKIN.test(line)),
    ),
    singleLine('CommandMinwidth', new CommandMinwidth<S>()),
    singleLine('CommandPage', new CommandPage<S>()),
    singleLine('CommandRotate', new CommandRotate<S>()),
    ...matched<S>(SPRITE_COMMANDS, matchSprite),
    ...matched<S>(['CommandStyleSingleLineCSS', 'CommandStyleMultilinesCSS', 'CommandStyleImport'], matchStyle),
  );
}

/** @see CommonCommands.java:71-85 */
const SPRITE_COMMANDS: readonly string[] = [
  'CommandFactorySprite',
  'CommandFactorySprite',
  'CommandSpriteBase64',
  'CommandSpriteMd5',
  'CommandSpriteSvg',
  'CommandSpriteStdlib',
  'CommandSpriteStdlibSvg',
  'CommandSpriteSvgMultiline',
  'CommandSpriteFile',
];

/** @see CommonCommands.java:93-100 */
export function addCommonScaleCommands<S extends CommonCommandSystem>(cmds: FactoryCommand<S>[]): void {
  cmds.push(
    ...matched<S>(
      [
        'CommandScale',
        'CommandScaleWidthAndHeight',
        'CommandScaleWidthOrHeight',
        'CommandScaleMaxWidth',
        'CommandScaleMaxHeight',
        'CommandScaleMaxWidthAndHeight',
      ],
      matchScale,
    ),
  );
}

/** @see CommonCommands.java:102-106 */
export function addCommonHides<S extends CommonCommandSystem>(cmds: FactoryCommand<S>[]): void {
  cmds.push(
    singleLine('CommandHideEmptyDescription', new CommandHideEmptyDescription<S>()),
    singleLine('CommandHideShowByVisibility', new CommandHideShowByVisibility<S>()),
    singleLine('CommandHideShowByGender', new CommandHideShowByGender<S>()),
  );
}

/** @see CommonCommands.java:108-123 */
export function addTitleCommands<S extends CommonCommandSystem>(cmds: FactoryCommand<S>[]): void {
  cmds.push(
    ...matched<S>(
      [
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
      ],
      matchTitle,
    ),
    singleLine('CommandNamespaceSeparator', new CommandNamespaceSeparator<S>()),
  );
}
