/**
 * The estimate of the memory held by the values of a program, in units (about
 * a byte): one per character of a str, `SLOT` per item of a list or a tuple,
 * `ENTRY` per entry of a dict, `ATTR` per attribute of an object, and
 * `OBJECT` for the value itself. The numbers are not counted: they are in the
 * slots.
 *
 * MAX_LIST and MAX_STRING bound one value; this bounds their sum. The
 * interpreter counts what the program creates (`Interp.allocated`); when the
 * count passes `MAX`, it measures what the program still holds (`live`):
 * above `MAX_LIVE` it raises MemoryError, else it counts again from there.
 * So the values of a program never hold more than MAX units, and a program
 * that holds less than MAX_LIVE is never refused.
 *
 * Order and identity. `in.globals`, `in.modules`, `PyModule.members` and the
 * attribute maps are Java `HashMap`s walked only here, for a sum that does not
 * depend on the order (journal row 11), so JS `Map`s are the same. The `seen`
 * set is an `IdentityHashMap`: a JS `Set` is identity for objects. For
 * `String`s Java's identity is per object (two equal texts built apart count
 * twice, a shared one once); JS strings are values, so equal texts of 16
 * characters or more count once. That can only lower `live` for a program near
 * the limit; no host platform can tell the two apart (see
 * `.agent-notes/ppp-T5.md`). Maintainer ruling 2026-12-10 (#214 review): keep counting equal
 * texts once; recorded in DIVERGENCES.md as forced by JS strings having no
 * identity.
 *
 * @see sanskrit/Memory.java:21-167 at b066ee08c
 */
import { BoundMethod } from './BoundMethod.js';
import { Cell } from './Cell.js';
import type { Interp } from './Interp.js';
import { PyDict } from './PyDict.js';
import { PyException } from './PyException.js';
import { PyFloat } from './PyFloat.js';
import { PyFunction } from './PyFunction.js';
import { PyInstance } from './PyInstance.js';
import { PyList } from './PyList.js';
import { PyModule } from './PyModule.js';
import { PyNone } from './PyNone.js';
import { PyOps } from './PyOps.js';
import { PySet } from './PySet.js';
import { PyStr } from './PyStr.js';
import { PyTuple } from './PyTuple.js';
import { PyType } from './PyType.js';
import { PyView } from './PyView.js';
import { Types } from './Types.js';
import { OUT_OF_MEMORY } from './limit-messages.js';

export class Memory {
  // Code review: Memory.MAX (2^28 units) is calibrated to JVM object sizes; JS heap use is not measured, so real RSS
  // can exceed it. Revisit if a host reports OOM below the limit or the string-dedup rule changes.
  /** @see sanskrit/Memory.java:25 at b066ee08c */
  static readonly MAX = 2 ** 28;
  /** A list of MAX_LIST items is half of MAX: the program may hold one, and more. @see sanskrit/Memory.java:26-27 at b066ee08c */
  static readonly MAX_LIVE = (Memory.MAX / 8) * 5;
  /** @see sanskrit/Memory.java:28 at b066ee08c */
  static readonly SLOT = 8;
  /** @see sanskrit/Memory.java:29 at b066ee08c */
  static readonly ENTRY = 128;
  /** @see sanskrit/Memory.java:30 at b066ee08c */
  static readonly ATTR = 64;
  /** @see sanskrit/Memory.java:31 at b066ee08c */
  static readonly OBJECT = 40;
  /**
   * A str shorter than this is counted each time it is met: looking for the
   * ones already seen costs more.
   *
   * @see sanskrit/Memory.java:32-33 at b066ee08c
   */
  private static readonly SHARED = 16;

  /** What is being measured: the units so far, the values still to visit and the ones seen. @see sanskrit/Memory.java:68-72 at b066ee08c */
  private total = 0;
  private visited = 0;
  private readonly todo: unknown[] = [];
  private readonly seen = new Set<unknown>();

  private constructor() {}

  /**
   * For a builtin that builds a list of new values (split, zip,
   * json.loads...): MemoryError if what it has built so far is above what a
   * program may hold. The values a builtin is building are not seen by
   * {@link Memory.live}.
   *
   * @see sanskrit/Memory.java:52-60 at b066ee08c
   */
  static checkBuilt(units: number): void {
    if (units > Memory.MAX_LIVE) throw PyOps.err(Types.MEMORY_ERROR, OUT_OF_MEMORY);
  }

  /**
   * {@link Memory.checkBuilt} for a list of `count` strs cut from a text of
   * `length` characters.
   *
   * @see sanskrit/Memory.java:62-66 at b066ee08c
   */
  static checkParts(count: number, length: number): void {
    PyOps.checkList(count);
    Memory.checkBuilt(count * (Memory.OBJECT + Memory.SLOT) + length);
  }

  /**
   * The units held by what the program can reach: its globals, its modules
   * and the frames of its calls.
   *
   * @see sanskrit/Memory.java:74-88 at b066ee08c
   */
  static live(interp: Interp): number {
    const m = new Memory();
    m.map(interp.globals);
    for (const module of interp.modules.values()) m.todo.push(module);
    for (const frame of interp.frames) m.array(frame);
    for (const e of interp.handled) m.todo.push(e);
    while (m.todo.length > 0) m.visit(m.todo.pop());
    interp.work(m.visited);
    return m.total;
  }

  /** @see sanskrit/Memory.java:90-95 at b066ee08c */
  private array(items: readonly unknown[]): void {
    this.visited += items.length;
    for (const o of items) if (o !== undefined && typeof o !== 'number') this.todo.push(o);
  }

  /** @see sanskrit/Memory.java:97-104 at b066ee08c */
  private map(map: ReadonlyMap<string, unknown> | undefined): void {
    if (map === undefined || this.seen.has(map)) return;
    this.seen.add(map);
    this.total += Memory.ATTR * map.size;
    this.visited += map.size;
    for (const o of map.values()) this.todo.push(o);
  }

  /**
   * The units of one value, without the values it holds.
   *
   * @see sanskrit/Memory.java:35-50 at b066ee08c
   */
  static weight(v: unknown): number {
    if (typeof v === 'string') return Memory.OBJECT + v.length;
    if (v instanceof PyStr) return Memory.OBJECT + v.s.length;
    if (v instanceof PyList) return Memory.OBJECT + Memory.SLOT * v.items.length;
    if (v instanceof PyTuple) return Memory.OBJECT + Memory.SLOT * v.items.length;
    if (v instanceof PyDict) return Memory.OBJECT + Memory.ENTRY * v.size();
    if (v instanceof PySet) return Memory.OBJECT + Memory.ENTRY * v.size();
    return 0;
  }

  /**
   * Counts one value and queues what it holds. The Java `if` chain
   * after `total += weight(o)` is split in two at its statement boundary
   * (D4): {@link Memory.visit_container} then {@link Memory.visit_other}.
   *
   * @see sanskrit/Memory.java:106-166 at b066ee08c
   */
  private visit(o: unknown): void {
    if (Memory.isScalar(o)) return;
    if (o instanceof PyStr) o = o.s;
    if (typeof o === 'string') {
      this.visit_string(o);
      return;
    }
    if (this.seen.has(o)) return;
    this.seen.add(o);
    this.total += Memory.weight(o);
    if (!this.visit_container(o)) this.visit_other(o);
  }

  /** The first `if` of `visit` (Memory.java:107-109): an immutable scalar is not counted. */
  private static isScalar(o: unknown): boolean {
    return typeof o === 'number' || o instanceof PyFloat || typeof o === 'boolean' || o === PyNone.NONE;
  }

  /** The string arm of `visit` (Memory.java:111-117). */
  private visit_string(o: string): void {
    const n = o.length;
    // Java `n < SHARED || seen.put(o, TRUE) == null` (Memory.java:113): a short str never enters `seen`; see the
    // class comment on string identity.
    if (n < Memory.SHARED) {
      this.total += Memory.OBJECT + n;
      return;
    }
    if (this.seen.has(o)) return;
    this.seen.add(o);
    this.total += Memory.OBJECT + n;
  }

  /** The first half of the chain of `visit` (Memory.java:120-140); false when `o` is none of them. */
  private visit_container(o: unknown): boolean {
    if (o instanceof PyList) {
      this.array(o.items);
    } else if (o instanceof PyTuple) {
      this.array(o.items);
    } else if (o instanceof PyDict) {
      this.visited += o.size();
      for (const e of o.map.values()) {
        this.todo.push(e.key);
        this.todo.push(e.value);
      }
    } else if (o instanceof PySet) {
      this.visited += o.size();
      for (const item of o.map.values()) this.todo.push(item);
    } else if (o instanceof PyInstance) {
      this.total += Memory.ATTR;
      this.map(o.attrs);
      this.todo.push(o.type);
    } else if (o instanceof PyException) {
      this.array(o.args);
      this.map(o.attrs);
    } else return false;
    return true;
  }

  /** The second half of the chain of `visit` (Memory.java:141-165), first part: functions, cells, bound methods. */
  private visit_other(o: unknown): void {
    if (o instanceof PyFunction) {
      this.map(o.globals);
      this.map(o.kwdefaults);
      if (o.defaults !== undefined) this.array(o.defaults);
      if (o.closure !== undefined) for (const c of o.closure) this.todo.push(c);
    } else if (o instanceof Cell) {
      if (o.value !== undefined) this.todo.push(o.value);
    } else if (o instanceof BoundMethod) {
      this.todo.push(o.self);
      if (o.function !== undefined) this.todo.push(o.function);
    } else this.visit_other_rest(o);
  }

  /** The tail of the chain of `visit` (Memory.java:141-165): types, modules, views. */
  private visit_other_rest(o: unknown): void {
    if (o instanceof PyType) {
      this.map(o.dict);
      if (o.parent !== undefined) this.todo.push(o.parent);
    } else if (o instanceof PyModule) {
      this.map(o.members);
    } else if (o instanceof PyView) {
      this.todo.push(o.dict);
    }
  }
}
