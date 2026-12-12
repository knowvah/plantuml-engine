/**
 * The part of `java.lang.Enum` the syntax tree uses: `name()`. Its own module so that `AstDump` can test for it
 * without loading the node classes (`Node` and `AstDump` import each other; this keeps the cycle free of
 * `extends`). `enumType` keeps the enums apart for the type checker.
 *
 * @see sanskrit/Ast.java:20-40 at b066ee08c
 */
export abstract class AstEnum<T extends string> {
  protected constructor(
    private readonly constantName: string,
    readonly enumType: T,
  ) {}

  /** @see java.lang.Enum#name */
  name(): string {
    return this.constantName;
  }

  toString(): string {
    return this.constantName;
  }
}
