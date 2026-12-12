/**
 * Text form of a syntax tree. The format is the one written by
 * `tools/dump_ast.py` for CPython's tree, which lets the two be compared.
 * One node per line when all its fields are scalars, otherwise one field per
 * line; lists in brackets; operators and contexts as bare names; strings
 * escaped as backslash, u and the code point in braces outside printable
 * ASCII; floats as `float:<IEEE bits>`.
 *
 * Java's `StringBuilder` is a `string[]` of chunks here (the idiom of
 * `PyStr.appendCp`).
 *
 * @see sanskrit/AstDump.java:5-125 at b066ee08c
 */
import { doubleToRawBitsUnsigned } from '../double-bits.js';
import { AstEnum } from './AstEnum.js';
import { Node } from './Node.js';
import { PyFloat } from './PyFloat.js';
import { PyStr } from './PyStr.js';

/** The width of a float's bit pattern in hex digits: the `for` of AstDump.java:99-100 pads to it. */
const FLOAT_HEX_DIGITS = 16;

export class AstDump {
  private constructor() {}

  /** @see sanskrit/AstDump.java:16-21 at b066ee08c */
  static dump(node: Node): string {
    const sb: string[] = [];
    AstDump.value(sb, node, 0);
    sb.push('\n');
    return sb.join('');
  }

  /** @see sanskrit/AstDump.java:23-26 at b066ee08c */
  private static indent(sb: string[], level: number): void {
    for (let i = 0; i < level; i++) sb.push('  ');
  }

  /**
   * True if every field is a scalar, a bare name (operator, context) or an empty list.
   *
   * @see sanskrit/AstDump.java:28-40 at b066ee08c
   */
  private static flat(fields: readonly unknown[]): boolean {
    for (let i = 1; i < fields.length; i += 2) {
      const v = fields[i];
      if (v instanceof Node) {
        if (v.fields().length !== 0) return false;
      } else if (Array.isArray(v)) {
        if (v.length !== 0) return false;
      }
    }
    return true;
  }

  /** @see sanskrit/AstDump.java:42-86 at b066ee08c */
  private static value(sb: string[], v: unknown, level: number): void {
    if (v instanceof Node) {
      AstDump.value_node(sb, v, level);
    } else if (v instanceof AstEnum) {
      sb.push(v.name());
    } else if (Array.isArray(v)) {
      AstDump.value_list(sb, v as readonly unknown[], level);
    } else {
      AstDump.scalar(sb, v);
    }
  }

  /** @see sanskrit/AstDump.java:43-67 at b066ee08c */
  private static value_node(sb: string[], n: Node, level: number): void {
    const fields = n.fields();
    sb.push(n.type());
    if (fields.length === 0) return;
    sb.push('(');
    const flat = AstDump.flat(fields);
    for (let i = 0; i < fields.length; i += 2) {
      if (i > 0) sb.push(flat ? ', ' : ',');
      if (!flat) {
        sb.push('\n');
        AstDump.indent(sb, level + 1);
      }
      sb.push(fields[i] as string, '=');
      AstDump.value(sb, fields[i + 1], level + 1);
    }
    if (!flat) {
      sb.push('\n');
      AstDump.indent(sb, level);
    }
    sb.push(')');
  }

  /** @see sanskrit/AstDump.java:70-86 at b066ee08c */
  private static value_list(sb: string[], list: readonly unknown[], level: number): void {
    if (list.length === 0) {
      sb.push('[]');
      return;
    }
    sb.push('[');
    for (let i = 0; i < list.length; i++) {
      if (i > 0) sb.push(',');
      sb.push('\n');
      AstDump.indent(sb, level + 1);
      AstDump.value(sb, list[i], level + 1);
    }
    sb.push('\n');
    AstDump.indent(sb, level);
    sb.push(']');
  }

  /**
   * A scalar: `undefined` (Java `null`) is None; a `number` or `bigint` is an
   * int (Java `Integer`/`Long`); a `PyFloat` is a `Double`.
   *
   * @see sanskrit/AstDump.java:88-124 at b066ee08c
   */
  private static scalar(sb: string[], v: unknown): void {
    if (v === undefined) {
      sb.push('None');
    } else if (typeof v === 'boolean') {
      sb.push(v ? 'True' : 'False');
    } else if (typeof v === 'number' || typeof v === 'bigint') {
      sb.push(String(v));
    } else if (v instanceof PyFloat) {
      sb.push('float:', AstDump.doubleBits(v.v));
    } else if (typeof v === 'string') {
      AstDump.scalar_string(sb, v);
    } else {
      throw new Error(`cannot dump ${typeof v}`);
    }
  }

  /**
   * `Long.toHexString(Double.doubleToLongBits(d))` padded to 16 digits.
   * `doubleToLongBits` collapses every NaN to 0x7ff8000000000000.
   *
   * @see sanskrit/AstDump.java:99-102 at b066ee08c
   */
  private static doubleBits(d: number): string {
    if (Number.isNaN(d)) return '7ff8000000000000';
    return doubleToRawBitsUnsigned(d).toString(16).padStart(FLOAT_HEX_DIGITS, '0');
  }

  /** @see sanskrit/AstDump.java:104-119 at b066ee08c */
  private static scalar_string(sb: string[], s: string): void {
    sb.push('"');
    for (let i = 0; i < s.length;) {
      const c = PyStr.cpAt(s, i);
      i += PyStr.cpSize(c);
      if (c === 0x22) sb.push('\\"');
      else if (c === 0x5c) sb.push('\\\\');
      else if (c >= 0x20 && c < 0x7f) sb.push(String.fromCharCode(c));
      else sb.push('\\u{', c.toString(16), '}');
    }
    sb.push('"');
  }
}
