/**
 * The text form of the scopes a resolved tree holds, in the layout of the Java
 * driver that produced `Resolver.expected.ts` (`Map.toString` and
 * `List.toString` shapes, so that the strings compare byte for byte).
 */
import * as Ast from '../../src/core/sanskrit/Ast.js';
import { Node } from '../../src/core/sanskrit/Node.js';
import type { Scope } from '../../src/core/sanskrit/Scope.js';

const javaMap = (m: ReadonlyMap<string, unknown>): string =>
  `{${[...m].map(([k, v]) => `${k}=${String(v)}`).join(', ')}}`;
const javaList = (l: Iterable<string>): string => `[${[...l].join(', ')}]`;

/** The scope a node opens, if it opens one. */
function scopeOf(n: Node): Scope | undefined {
  if (n instanceof Ast.Module || n instanceof Ast.FunctionDef || n instanceof Ast.ClassDef) return n.scope;
  if (n instanceof Ast.Lambda || n instanceof Ast.CompExpr) return n.scope;
  return undefined;
}

/** The scopes under `o`, pre-order, following `Node.fields()`. */
export function collectScopes(o: unknown, out: Scope[] = []): Scope[] {
  if (o instanceof Node) {
    const s = scopeOf(o);
    if (s !== undefined) out.push(s);
    for (const f of o.fields()) collectScopes(f, out);
  } else if (Array.isArray(o)) {
    for (const e of o) collectScopes(e, out);
  }
  return out;
}

/** One scope: kind, name, parameters, symbols, free names, slots and how each name is stored. */
export function dumpScope(s: Scope): string {
  const kinds = [...s.symbols.keys()]
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
    .map((n) => `${n}=${s.kindOf(n)}${s.slots.has(n) ? `@${s.slotOf(n)}` : ''}`);
  return [
    `${s.kind} ${s.name} parent=${s.parent?.name ?? '-'} at ${s.node.line}:${s.node.col}`,
    `  params=${javaList(s.params)} argcount=${s.argcount} kwonlycount=${s.kwonlycount} varargs=${s.varargs ?? 'null'} kwargs=${s.kwargs ?? 'null'}`,
    `  symbols=${javaMap(s.symbols)}`,
    `  free=${javaList(s.freeNames)}`,
    `  slots=${javaMap(s.slots)} firstFree=${s.firstFree} nslots=${s.nslots} slotNames=${javaList(s.slotNames)}`,
    `  kindOf={${kinds.join(', ')}}`,
    '',
  ].join('\n');
}

/** Every scope of a resolved module. */
export function dumpScopes(module: Ast.Module): string {
  return collectScopes(module).map(dumpScope).join('');
}
