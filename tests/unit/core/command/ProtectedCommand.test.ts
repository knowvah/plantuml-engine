/** `ProtectedCommand`: a throw inside `execute` is the command's error result. @see ProtectedCommand.java:54-77 */
import { describe, expect, it } from 'vitest';

import { CommandExecutionResult } from '../../../../src/core/command/CommandExecutionResult.js';
import { ParserPass } from '../../../../src/core/command/ParserPass.js';
import { ProtectedCommand } from '../../../../src/core/command/ProtectedCommand.js';
import { versionString } from '../../../../src/core/version.js';

const LOG_PREFIX = `You should send a mail to plantuml@gmail.com with this log (V${versionString()}) `;

describe('ProtectedCommand', () => {
  it('returns the command result, handing it the system and the pass', () => {
    const seen: unknown[] = [];
    const command = new ProtectedCommand<string[]>({
      execute: (system, pass) => {
        seen.push(system, pass);
        return CommandExecutionResult.error('No link defined', 3);
      },
    });
    const system = ['s'];
    const result = command.execute(system, ParserPass.TWO);
    expect(seen).toEqual([system, ParserPass.TWO]);
    expect([result.getError(), result.getScore()]).toEqual(['No link defined', 3]);
  });

  it('turns a thrown Error into the mail-this-log error, with its cause', () => {
    const boom = new Error('boom');
    const result = new ProtectedCommand({
      execute: () => {
        throw boom;
      },
    }).execute(undefined, ParserPass.ONE);
    expect(result.getError()).toBe(`${LOG_PREFIX}boom`);
    expect(result.getScore()).toBe(0);
    expect(result.getRootCause()).toBe(boom);
  });

  it.each([
    ['IllegalStateException', 'java.lang.IllegalStateException'],
    ['NumberFormatException: For input string: "9"', 'java.lang.NumberFormatException: For input string: "9"'],
    ['StyleParsingException: x', 'StyleParsingException: x'],
    ['an IllegalStateException', 'an IllegalStateException'],
  ])('prints %s as Throwable#toString does', (message, printed) => {
    const result = new ProtectedCommand({
      execute: () => {
        throw new Error(message);
      },
    }).execute(undefined, ParserPass.ONE);
    expect(result.getError()).toBe(LOG_PREFIX + printed);
  });

  it('turns a thrown non-Error into the same error, without a cause', () => {
    const result = new ProtectedCommand({
      execute: () => {
        throw 'plain' as unknown as Error;
      },
    }).execute(undefined, ParserPass.ONE);
    expect(result.getError()).toBe(`${LOG_PREFIX}plain`);
    expect(result.getRootCause()).toBeUndefined();
  });
});
