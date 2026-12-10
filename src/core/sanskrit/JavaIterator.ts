/**
 * port-only: `java.util.Iterator` (`hasNext`/`next`) over a JS iterator, with
 * the one-element look-ahead `hasNext` needs. A Java `HashMap` iterator holds
 * its next node before `next()` too, so what it yields after the map changed
 * is the same.
 *
 * @see java.util.Iterator
 */
export class JavaIterator<T> {
  private ahead: IteratorResult<T> | undefined;

  constructor(private readonly it: Iterator<T>) {}

  /** `Iterator.hasNext()`. */
  hasNext(): boolean {
    this.ahead ??= this.it.next();
    return this.ahead.done !== true;
  }

  /** `Iterator.next()`; call only after `hasNext()` answered true. */
  next(): T {
    if (!this.hasNext()) throw new Error('NoSuchElementException');
    const r = this.ahead as IteratorYieldResult<T>;
    this.ahead = undefined;
    return r.value;
  }
}
