/** One document per engine with the elements a caller theme colours, drawn under given config lines (#312). */
import { renderSync } from '../../src/index.js';

const CLASS = `@startuml
LINES
class "[[http://x h]] head" as A<T> <<foo>> {
  + [[http://x f]] : int
  + m()
}
class GG<T>
interface I
enum E
abstract class AB
A "1" --> "*" I : label
A [q1] --> GG
A --> GG <<foo>> : tagged
note right of A <<foo>> : hi [[http://x l]]
@enduml`;

const DESCRIPTION = `@startuml
LINES
rectangle R <<foo>> {
  node N
}
rectangle L <<foo>>
actor U
usecase C
L --> N <<foo>> : t
note right of L <<foo>> : hi
@enduml`;

const STATE = `@startuml
LINES
[*] --> A : go
state A {
  state "[[http://x n]] name" as NM
  NM : [[http://x d]] body
}
A --> B <<foo>> : x\\nlonger second line
state S <<foo>> : body
note right of B <<foo>> : hi [[http://x l]]
@enduml`;

const ACTIVITY = `@startuml
LINES
|One|
start
partition P {
  :in;
}
|Two|
:act;
if (c?) then (yes)
  :b;
endif
fork
  :x;
fork again
  :y;
end fork
stop
|One|
:rest;
end
@enduml`;

const JSON_DOCUMENT = `@startjson
LINES
#highlight "a"
#highlight "b" <<foo>>
{"a": 1, "b": [1, 2], "c": {"d": "e"}}
@endjson`;

const DOCUMENTS = [CLASS, DESCRIPTION, STATE, ACTIVITY, JSON_DOCUMENT] as const;

/** What an error page prints under its source. */
const ERROR_PAGE = />\[From string \(line \d+\) \]</u;

/** `source` with `lines` after its `@start` line. An error page, which prints the lines, is no drawing. */
function draw(source: string, lines: readonly string[]): string {
  const svg = renderSync(source.replace('LINES', () => lines.join('\n') || "' none"));
  if (ERROR_PAGE.test(svg)) throw new Error(`an error page is drawn for ${lines.join(' ')}`);
  return svg;
}

/** Every document with `lines`, as one text. */
export function drawAll(lines: readonly string[]): string {
  return DOCUMENTS.map((source) => draw(source, lines)).join('\n');
}

/** The documents without lines, drawn on first use. */
const plain = new Map<string, string>();

function plainOf(source: string): string {
  const svg = plain.get(source) ?? draw(source, []);
  plain.set(source, svg);
  return svg;
}

/** True when some document draws otherwise with `lines` than without them. */
export function changesADrawing(lines: readonly string[]): boolean {
  return DOCUMENTS.some((source) => draw(source, lines) !== plainOf(source));
}
