/**
 * `dict.keys()`, `dict.values()` or `dict.items()`: a live view of the dict.
 *
 * @see sanskrit/PyView.java:6-41 at b066ee08c
 */
import { JavaIterator } from './JavaIterator.js';
import type { PyDict } from './PyDict.js';
import { DICT_CHANGED, type PyIter } from './PyIter.js';
import { PyOps } from './PyOps.js';
import { PyTuple } from './PyTuple.js';
import type { PyType } from './PyType.js';
import { Types } from './Types.js';

export class PyView {
  /** @see sanskrit/PyView.java:7 at b066ee08c */
  static readonly KEYS = 0;
  /** @see sanskrit/PyView.java:8 at b066ee08c */
  static readonly VALUES = 1;
  /** @see sanskrit/PyView.java:9 at b066ee08c */
  static readonly ITEMS = 2;

  constructor(
    readonly dict: PyDict,
    readonly kind: number,
  ) {}

  /** @see sanskrit/PyView.java:19-21 at b066ee08c */
  type(): PyType {
    return this.kind === PyView.KEYS
      ? Types.DICT_KEYS
      : this.kind === PyView.VALUES
        ? Types.DICT_VALUES
        : Types.DICT_ITEMS;
  }

  /**
   * An iterator that fails when the dict changes size under it.
   *
   * @see sanskrit/PyView.java:23-40 at b066ee08c
   */
  iterator(): PyIter {
    const dict = this.dict;
    const kind = this.kind;
    const it = new JavaIterator(dict.map.values());
    const size = dict.size();
    const modCount = dict.modCount;
    return {
      next(): unknown {
        if (dict.size() !== size) throw PyOps.err(Types.RUNTIME_ERROR, DICT_CHANGED);
        if (!it.hasNext()) return undefined;
        if (dict.modCount !== modCount) throw PyOps.err(Types.RUNTIME_ERROR, DICT_CHANGED);
        const e = it.next();
        return kind === PyView.KEYS ? e.key : kind === PyView.VALUES ? e.value : new PyTuple([e.key, e.value]);
      },
    };
  }
}
