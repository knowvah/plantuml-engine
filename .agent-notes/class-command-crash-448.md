# Class commands that throw (#448)

## Observation: the class parser ran its commands bare
- **Context**: The xdot error of `rectangle a. [` was `internal`, `IllegalStateException`, with no line.
- **Finding**: Upstream runs every command in a `ProtectedCommand` (`AbstractDiagram.java:173-180`): a throw is an
  execution error at that command. The class parser has its own dispatch loop and did not. `runProtected`
  (`class-protected-command.ts`) does it now, and `deferThrown` (`class-body-refusal.ts`) holds what a block's opening
  line throws until its closing line, where the jar reports it.
- **Impact**: A new class command needs nothing. A new block whose opening line looks something up needs `deferThrown`.
- **Confidence**: High

## Observation: an element block closes on a later line
- **Context**: Found by comparing the pages above with the jar.
- **Finding**: `rectangle b [ x ]` on one line and a `[` block nothing closes are syntax errors in the jar
  (`PSystemCommandFactory.java:391-409`), and `rectangle b [ x ]` followed by `y ]` is a block. Ours drew the first two
  and refused the third.
- **Impact**: The class engine follows the jar. The description engine was not compared for these.
- **Confidence**: High

## Observation: the description engine draws `port p [` as a block
- **Context**: The same comparison, `component a` instead of `class a`.
- **Finding**: The jar's command throws (`CommandCreateElementMultilines.java:190-193`) and it draws an error page. Ours
  draws the port. Not changed here.
- **Impact**: A separate defect.
- **Confidence**: High
