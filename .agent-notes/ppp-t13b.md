## Observation: upstream sanskrit syntax and builtin gaps seen while porting PyOps
- **Context**: Running upstream programs at b066ee08c to get PyOps expected values.
- **Finding**: Starred expressions are rejected in list displays ("starred
  expressions are not supported"), as targets (`a, *b = x`) and `finally` is
  not parsed; `*x` works only in call arguments (CALL_EX). Java has no `iter`
  builtin, so a `PyIter` value only comes from `enumerate`/`zip`. `print`
  counts `work(text.length)`.
- **Impact**: Programs for `extend`/`getIter` must use `f(*x)`; `Interp` cannot
  be constructed until T15 (`Builtins.install`), so the scripts ratchet stays
  at 0 passing until then.
- **Confidence**: High
