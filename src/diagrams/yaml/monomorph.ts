/**
 * Monomorph — a single YAML node that can be a scalar, list, or map.
 *
 * Ported from:
 *   net.sourceforge.plantuml.yaml.parser.Monomorph
 *   net.sourceforge.plantuml.yaml.parser.MonomorphType
 *   net.sourceforge.plantuml.yaml.parser.MonomorphToJson
 *   net.sourceforge.plantuml.yaml.parser.MonomorphToPlain
 */

import { JsonObject } from '../json/JsonObject.js';
import { YamlSyntaxException } from './yaml-syntax-exception.js';

// ---------------------------------------------------------------------------
// MonomorphType
// ---------------------------------------------------------------------------

export type MonomorphType = 'UNDETERMINATE' | 'SCALAR' | 'LIST' | 'MAP';

// ---------------------------------------------------------------------------
// Monomorph
// ---------------------------------------------------------------------------

/**
 * A Monomorph represents a single YAML node that can be one of three
 * possible types: a scalar (string value), a list (ordered sequence),
 * or a map (key-value pairs).  It starts in an UNDETERMINATE state and
 * its type is fixed on first use (setValue, addInList, or putInMap).
 */
export class Monomorph {
  private _type: MonomorphType = 'UNDETERMINATE';
  private _value: string | null = null;
  private _list: Monomorph[] | null = null;
  private _map: Map<string, Monomorph> | null = null;

  get type(): MonomorphType {
    return this._type;
  }

  setValue(value: string): void {
    if (this._type === 'LIST' || this._type === 'MAP') {
      throw new Error(`Cannot setValue on a Monomorph of type ${this._type}`);
    }
    this._value = value;
    this._list = null;
    this._map = null;
    this._type = 'SCALAR';
  }

  addInList(el: Monomorph): void {
    if (this._type === 'UNDETERMINATE') {
      this._list = [];
      this._type = 'LIST';
    } else if (this._type !== 'LIST') {
      throw new Error(`Cannot addInList on a Monomorph of type ${this._type}`);
    }
    this._list!.push(el);
  }

  putInMap(key: string, val: Monomorph): void {
    if (this._type === 'UNDETERMINATE') {
      this._map = new Map<string, Monomorph>();
      this._type = 'MAP';
    } else if (this._type !== 'MAP') {
      throw new Error(`Cannot putInMap on a Monomorph of type ${this._type}`);
    }
    // Monomorph.java:110-111 (0537b558644): a repeated key is an error, no longer a silent overwrite.
    if (this._map!.has(key)) throw new YamlSyntaxException(`duplicate key '${key}'`);
    this._map!.set(key, val);
  }

  getValue(): string {
    if (this._type !== 'SCALAR') {
      throw new Error('Not a scalar value.');
    }
    // _value is non-null when type is SCALAR
    return this._value!;
  }

  getElementAt(i: number): Monomorph {
    if (this._type !== 'LIST') {
      throw new Error('Not a list.');
    }
    const el = this._list![i];
    if (el === undefined) {
      throw new RangeError(`Index ${i} out of bounds (size ${this._list!.length})`);
    }
    return el;
  }

  getMapValue(key: string): Monomorph {
    if (this._type !== 'MAP') {
      throw new Error('Not a map.');
    }
    const val = this._map!.get(key);
    if (val === undefined) {
      throw new Error(`Key not found in map: ${key}`);
    }
    return val;
  }

  keys(): IterableIterator<string> {
    if (this._type !== 'MAP') {
      throw new Error('Not a map.');
    }
    return this._map!.keys();
  }

  size(): number {
    if (this._type === 'LIST') {
      return this._list!.length;
    }
    if (this._type === 'MAP') {
      return this._map!.size;
    }
    throw new Error('Not a container type.');
  }

  static scalar(value: string): Monomorph {
    const m = new Monomorph();
    m.setValue(value);
    return m;
  }

  static list(items: string[]): Monomorph {
    const m = new Monomorph();
    // Force LIST type even for empty input, matching Java behaviour
    m._list = [];
    m._type = 'LIST';
    for (const item of items) {
      m.addInList(Monomorph.scalar(item));
    }
    return m;
  }
}

// ---------------------------------------------------------------------------
// monomorphToJson
// ---------------------------------------------------------------------------

/**
 * Convert a Monomorph tree to a plain JS value suitable for JSON serialisation.
 *
 * Ported from MonomorphToJson.convert / convertToArray / convertToObject.
 *
 * Return type is `unknown` because JsonDiagramAST.root is typed as `unknown`.
 */
export function monomorphToJson(input: Monomorph): unknown {
  switch (input.type) {
    case 'SCALAR':
      return input.getValue();

    case 'LIST':
      return convertToArray(input);

    case 'MAP':
      return convertToObject(input);

    case 'UNDETERMINATE':
      return null;
  }
}

function convertToArray(input: Monomorph): unknown[] {
  const result: unknown[] = [];
  for (let i = 0; i < input.size(); i++) {
    const element = input.getElementAt(i);
    switch (element.type) {
      case 'SCALAR':
        result.push(element.getValue());
        break;
      case 'MAP':
        result.push(convertToObject(element));
        break;
      case 'LIST':
        throw new Error('LIST-of-LIST not supported');
      case 'UNDETERMINATE':
        throw new Error('LIST element is UNDETERMINATE');
    }
  }
  return result;
}

/** `MonomorphToJson.java:69-86`: `add` per `LinkedHashMap` key, in order. */
function convertToObject(input: Monomorph): JsonObject {
  const obj = new JsonObject();
  for (const key of input.keys()) {
    const element = input.getMapValue(key);
    switch (element.type) {
      case 'SCALAR':
        obj.add(key, element.getValue());
        break;
      case 'MAP':
        obj.add(key, convertToObject(element));
        break;
      case 'LIST':
        obj.add(key, convertToArray(element));
        break;
      case 'UNDETERMINATE':
        throw new Error('MAP value is UNDETERMINATE');
    }
  }
  return obj;
}

// ---------------------------------------------------------------------------
// monomorphToPlain
// ---------------------------------------------------------------------------

/** What {@link monomorphToPlain} returns: strings, arrays and insertion-ordered maps. */
export type PlainValue = string | PlainValue[] | Map<string, PlainValue>;

/**
 * Converts a Monomorph tree to plain values: a map becomes a `Map` (the
 * `LinkedHashMap`: keys in document order, integer-like ones included), a list
 * an array and a scalar a string. Every scalar stays a string, whatever it
 * looks like ("3.5", "true"). An UNDETERMINATE node (an empty document) is an
 * empty map.
 *
 * Upstream's one caller is `TContext#parseYamlHeader` (the Python
 * preprocessor's view of the YAML header, TContext.java:431-453), ported in
 * `src/core/tim/TContextPython.ts`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/yaml/parser/MonomorphToPlain.java:49-66
 */
export function monomorphToPlain(input: Monomorph): PlainValue {
  if (input.type === 'SCALAR') return input.getValue();
  if (input.type === 'LIST') {
    const result: PlainValue[] = [];
    for (let i = 0; i < input.size(); i++) result.push(monomorphToPlain(input.getElementAt(i)));
    return result;
  }
  const result = new Map<string, PlainValue>();
  if (input.type === 'MAP') for (const key of input.keys()) result.set(key, monomorphToPlain(input.getMapValue(key)));
  return result;
}
