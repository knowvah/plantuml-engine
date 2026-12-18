## Observation: upstream's command patterns are polynomial in a blank run
- **Context**: Moving the state parser onto the ported command regexes.
- **Finding**: `CommandFactoryNoteOnEntity.java:128-172` puts up to ten optional blank runs side by side. With a stray
  character after N blanks the match fails in about N^7 steps: 22 s for 100 blanks. Java has the same patterns.
  `RegexComposed#cannotMatch` now tests the line with its long blank runs cut to 8 first, which can only refuse early.
- **Impact**: Any engine that moves onto the core regex commands is covered. A pattern written as a plain `RegExp`
  is not.
- **Confidence**: High

## Observation: `NAME` carries the display of a one-line json and a map
- **Context**: Recording the written display of a core leaf command.
- **Finding**: `CommandCreateJson` names its groups `DISPLAY1`/`DISPLAY2`, but `CommandCreateJsonSingleLine` and
  `CommandCreateMap` hold the display in the first group of `NAME`.
- **Impact**: An `onLeaf` hook of another engine has to read both.
- **Confidence**: High
