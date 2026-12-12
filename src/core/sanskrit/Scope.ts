/**
 * The names of one module, function, lambda, comprehension or class body, and
 * how each is stored. The resolver fills it, the code generator reads it, and
 * the nodes of `Ast` that open a scope hold it in their `scope` field (which
 * imports this module as a type only).
 *
 * @see sanskrit/Scope.java:10-109 at b066ee08c
 */
import type { Node } from './Node.js';

/** The name of the scope of a module (Resolver.java:30, CodeGen.java:14). */
export const MODULE_SCOPE_NAME = '<module>';
/** The name of the scope of a lambda (Resolver.java:374, CodeGen.java:987). */
export const LAMBDA_SCOPE_NAME = '<lambda>';
/**
 * The implicit parameter of a comprehension: the iterator of its first generator (Resolver.java:389-390). It is the
 * only parameter, so `CodeGen` reads it as slot 0 (`LOAD_FAST 0`).
 */
export const COMPREHENSION_PARAM = '.0';

export class Scope {
  // kinds
  /** @see sanskrit/Scope.java:12 at b066ee08c */
  static readonly MODULE = 0;
  /** @see sanskrit/Scope.java:13 at b066ee08c */
  static readonly FUNCTION = 1;
  /** @see sanskrit/Scope.java:14 at b066ee08c */
  static readonly COMPREHENSION = 2;
  /**
   * A class body: compiled like a function that returns its locals; invisible
   * to the functions nested in it.
   *
   * @see sanskrit/Scope.java:15-16 at b066ee08c
   */
  static readonly CLASS = 3;

  // symbol flags
  /** @see sanskrit/Scope.java:19 at b066ee08c */
  static readonly BOUND = 1;
  /** @see sanskrit/Scope.java:20 at b066ee08c */
  static readonly USED = 2;
  /** @see sanskrit/Scope.java:21 at b066ee08c */
  static readonly GLOBAL = 4;
  /** @see sanskrit/Scope.java:22 at b066ee08c */
  static readonly NONLOCAL = 8;
  /** @see sanskrit/Scope.java:23 at b066ee08c */
  static readonly PARAM = 16;
  /**
   * Set by the resolver: a local that an inner scope refers to.
   *
   * @see sanskrit/Scope.java:24-25 at b066ee08c
   */
  static readonly CELL = 32;

  // result of a lookup
  /** @see sanskrit/Scope.java:28 at b066ee08c */
  static readonly K_GLOBAL = 0;
  /** @see sanskrit/Scope.java:29 at b066ee08c */
  static readonly K_LOCAL = 1;
  /** @see sanskrit/Scope.java:30 at b066ee08c */
  static readonly K_CELL = 2;
  /** @see sanskrit/Scope.java:31 at b066ee08c */
  static readonly K_FREE = 3;

  /**
   * The flags of every name mentioned in the scope, in order of first
   * mention (Java `LinkedHashMap`; a `Map` iterates in insertion order too,
   * and `addFlags` replaces a value in place as `put` does).
   */
  readonly symbols = new Map<string, number>();
  /** Parameter names in slot order: positional, keyword-only, *args, **kwargs. */
  readonly params: string[] = [];
  argcount = 0;
  kwonlycount = 0;
  varargs: string | undefined;
  kwargs: string | undefined;
  /** The names captured from an enclosing function, in order of first capture (Java `LinkedHashSet`). */
  readonly freeNames = new Set<string>();

  // layout, filled by layout()
  readonly slots = new Map<string, number>();
  firstFree = 0;
  nslots = 0;
  readonly slotNames: string[] = [];

  /** @see sanskrit/Scope.java:52-57 at b066ee08c */
  constructor(
    readonly kind: number,
    readonly name: string,
    readonly parent: Scope | undefined,
    readonly node: Node,
  ) {}

  /** @see sanskrit/Scope.java:59-62 at b066ee08c */
  flags(n: string): number {
    return this.symbols.get(n) ?? 0;
  }

  /** @see sanskrit/Scope.java:64-66 at b066ee08c */
  addFlags(n: string, f: number): void {
    this.symbols.set(n, this.flags(n) | f);
  }

  /**
   * True if the name is a local variable of this scope.
   *
   * @see sanskrit/Scope.java:68-72 at b066ee08c
   */
  isLocal(n: string): boolean {
    const f = this.flags(n);
    return (f & (Scope.BOUND | Scope.PARAM)) !== 0 && (f & (Scope.GLOBAL | Scope.NONLOCAL)) === 0;
  }

  /**
   * Assigns a slot to each parameter, then to each other local, then to each
   * free name.
   *
   * @see sanskrit/Scope.java:74-94 at b066ee08c
   */
  layout(): void {
    for (const p of this.params) {
      this.slots.set(p, this.slotNames.length);
      this.slotNames.push(p);
    }
    if (this.kind !== Scope.MODULE) {
      for (const n of this.symbols.keys()) {
        if (!this.slots.has(n) && this.isLocal(n)) {
          this.slots.set(n, this.slotNames.length);
          this.slotNames.push(n);
        }
      }
    }
    this.firstFree = this.slotNames.length;
    for (const n of this.freeNames) {
      this.slots.set(n, this.slotNames.length);
      this.slotNames.push(n);
    }
    this.nslots = this.slotNames.length;
  }

  /**
   * How a name of this scope is stored: one of the `K_*` results.
   *
   * @see sanskrit/Scope.java:96-104 at b066ee08c
   */
  kindOf(n: string): number {
    if (this.kind === Scope.MODULE) return Scope.K_GLOBAL;
    if (this.freeNames.has(n)) return Scope.K_FREE;
    if (this.isLocal(n)) return (this.flags(n) & Scope.CELL) !== 0 ? Scope.K_CELL : Scope.K_LOCAL;
    return Scope.K_GLOBAL;
  }

  /**
   * The slot of a name that has one; Java's `slots.get(n).intValue()` throws a
   * `NullPointerException` for any other, so does this.
   *
   * @see sanskrit/Scope.java:106-108 at b066ee08c
   */
  slotOf(n: string): number {
    const slot = this.slots.get(n);
    if (slot === undefined) throw new TypeError(`no slot for '${n}'`);
    return slot;
  }
}
