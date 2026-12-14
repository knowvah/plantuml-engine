#!/usr/bin/env bash
# Render every case of <probes> through the oracle jar into <out>/<case>/diagram.svg.
#   capture.sh <probes> <out> [case ...]
# The jar runs inside the case folder: `::path` resolves from the process folder, not the diagram's.
# Exit 1 when a case gave no svg, with the end of its log.
set -uo pipefail

die() { echo "capture.sh: $1" >&2; exit 2; }

[ $# -ge 2 ] || die 'usage: capture.sh <probes> <out> [case ...]'
[ -d "$1" ] || die "no folder $1"
REPO="$(git -C "$(dirname "${BASH_SOURCE[0]}")" rev-parse --show-toplevel)" || die 'not in a git repository'
PROBES="$(cd "$1" && pwd)" || die "cannot open $1"
mkdir -p "$2" && OUT="$(cd "$2" && pwd)" || die "cannot open $2"
shift 2
if [ $# -eq 0 ]; then
  for dir in "$PROBES"/*/; do set -- "$@" "$(basename "$dir")"; done
fi

failed=0
for c in "$@"; do
  svg="$OUT/$c/diagram.svg"
  rm -f "$svg"
  (cd "$PROBES/$c" && "$REPO/scripts/oracle-render.sh" "$OUT/$c" "$PROBES/$c/diagram.puml") >"$OUT/$c.log" 2>&1
  [ -f "$svg" ] && continue

  failed=$((failed + 1))
  echo "no svg: $c" >&2
  tail -3 "$OUT/$c.log" >&2
done
echo "$(($# - failed)) of $# cases rendered"
[ "$failed" -eq 0 ]
