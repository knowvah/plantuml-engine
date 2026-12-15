/**
 * `!$var = <expr>` (and `!local`/`!global $var = <expr>`, `!$var ?= <expr>`
 * conditional assignment).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/EaterAffectation.java
 */

import { Eater } from './Eater.js';
import type { StringLocated } from './StringLocated.js';
import type { TContext } from './TFunction.js';
import type { TMemory } from './TMemory.js';
import { lazzyParse, type TVariableScope } from './TVariableScope.js';

/**
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/EaterAffectation.java
 */
export class EaterAffectation extends Eater {
  constructor(sl: StringLocated) {
    super(sl.getTrimmed());
  }

  /** The name after a `let`/`local`/`global` word, or `undefined` when that word is itself what is assigned. */
  private eatNameUnlessAssigned(): string | undefined {
    this.skipSpaces();
    return this.peekChar() === '?' || this.peekChar() === '=' ? undefined : this.eatAndGetVarname();
  }

  /** `first`, or the name after it when it is a scope. */
  private eatScopedName(first: string): { varname: string; scope: TVariableScope | undefined } {
    const scope = lazzyParse(first);
    const scoped = scope === undefined ? undefined : this.eatNameUnlessAssigned();
    // Assigned at once, the variable itself is "local" or "global", which is not a good idea by the way
    return scoped === undefined ? { varname: first, scope: undefined } : { varname: scoped, scope };
  }

  /** @throws EaterException (thrown, not returned) on a malformed directive. */
  analyze(context: TContext, memory: TMemory): void {
    this.skipSpaces();
    this.checkAndEatChar('!');
    this.skipSpaces();
    const first = this.eatAndGetVarname();
    // `!let name = value`: a variable of the legacy preprocessor, written without `$` on purpose, so
    // neither a Python line nor a deprecated syntax.
    const afterLet = first === 'let' ? this.eatNameUnlessAssigned() : undefined;
    const isLet = afterLet !== undefined;
    const { varname, scope } = isLet ? { varname: afterLet, scope: undefined } : this.eatScopedName(first);
    if (!isLet) this.checkVariableStartsWithDollar(context, varname);
    this.skipSpaces();
    const conditional = this.peekChar() === '?';
    if (conditional) this.checkAndEatChar('?');
    this.checkAndEatChar('=');
    if (conditional && memory.getVariable(varname) !== undefined) return;

    this.skipSpaces();
    const value = this.eatExpression(context, memory);
    memory.putVariable(varname, value, scope, this.getStringLocated());
  }
}
