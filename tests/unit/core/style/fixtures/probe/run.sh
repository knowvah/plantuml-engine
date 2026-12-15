#!/usr/bin/env bash
# Dumps a diagram's final StyleBuilder index in the shape of ../*-storage.json.
#
# The dumps come from oracle/dist/plantuml-oracle.jar alone: its style engine
# is upstream's StyleIndex (c9d62097ff5 and later, ported in sie), and its
# skin/plantuml.skin and SName are the ones the port pins. StorageDump reads
# StyleBuilder.index -> StyleIndex#getAllStyles() in load order.
#
# Usage: run.sh <case.puml> [ideas] > out.json
# All three fixtures at once: regen-fixtures.py (same directory).
#   ideas: {storage, ideas} with every mindmap Idea.getStyle() (regular
#   branch then reverse, preorder) — mindmap-idea-styles.json.
# Sources: r.puml (plantuml-skin-storage.json), stereo.puml and
# test-results/dot-cache/mindmap/cejije-94-xibi793/in.puml (depth) for
# mindmap-idea-styles.json, each case's `source` for style-parser-storage.json.
set -euo pipefail
D="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO="$(cd "$D/../../../../../.." && pwd)"
JAR="${ORACLE_JAR:-$REPO/oracle/dist/plantuml-oracle.jar}"
OUT="${TMPDIR:-/tmp}/style-index-probe"
mkdir -p "$OUT/classes"
javac -nowarn -cp "$JAR" -d "$OUT/classes" "$D/StorageDump.java" 2>&1 | grep -v '^Note:' >&2 || true
java -Djava.awt.headless=true -DPLANTUML_DETERMINISTIC_TEXT=true -cp "$OUT/classes:$JAR" StorageDump "$1" ${2:-}
