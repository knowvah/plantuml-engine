/**
 * Type-level test: every engine's local `Command` dispatch-entry type
 * lines up with the shared `core/command/Command.ts` generic the way T7
 * (`plans/shared-seam-extraction/batch-1b/T7-generic-command.md`) says it
 * should. No runtime assertions — `expectTypeOf` is checked by
 * `npm run typecheck` (tsconfig.json's `include` covers `tests`); the
 * `it()` bodies just need to execute without throwing.
 */
import { describe, expectTypeOf, it } from 'vitest';
import type { Command as CoreCommand } from '../../../../src/core/command/Command.js';
import type { Command as ClassCommand } from '../../../../src/diagrams/class/class-command-types.js';
import type { ParseState as ClassParseState } from '../../../../src/diagrams/class/parser.js';
import type { Command as DescriptionCommand } from '../../../../src/diagrams/description/command-table-types.js';
import type { ParseState as DescriptionParseState } from '../../../../src/diagrams/description/parse-state.js';
import type {
  Command as SequenceCommand,
  ParseState as SequenceParseState,
} from '../../../../src/diagrams/sequence/sequence-parse-helpers.js';

describe('Command<S> — engine aliases (T7)', () => {
  it('class.Command is CoreCommand<class.ParseState>', () => {
    expectTypeOf<ClassCommand>().toEqualTypeOf<CoreCommand<ClassParseState>>();
  });

  it('description.Command is CoreCommand<description.ParseState>', () => {
    expectTypeOf<DescriptionCommand>().toEqualTypeOf<CoreCommand<DescriptionParseState>>();
  });

  it('sequence.Command is CoreCommand<sequence.ParseState>', () => {
    expectTypeOf<SequenceCommand>().toEqualTypeOf<CoreCommand<SequenceParseState>>();
  });
});
