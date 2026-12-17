#!/usr/bin/env bash
# Re-stage the planning probe's 43 inputs and oracles (2026-12-15). Run from the repo root.
set -euo pipefail
mkdir -p /tmp/pm249/in /tmp/pm249/jar
V=~/git/knowvah/plantuml/src/test/resources/vega
cd "$V"
for f in stdlib/office/*.puml stdlib2/office/*.puml stdlib/gcp/T15.01-example.puml stdlib2/gcp/T14.01-example.puml \
  stdlib2/material7.4.47/*.puml stdlib/material7/*.puml stdlib/azure/*.puml stdlib2/azure/*.puml \
  stdlib2/awslib/T03.01-example.puml stdlib/awslib14/T05.01-raster.puml stdlib/awslib/T04.01-iot.puml \
  stdlib/preproc/T24.02-include-awslib-common.puml; do
  awk 'NR==1&&/^---$/{fm=1;next} fm&&/^---$/{fm=0;next} !fm' "$f" > "/tmp/pm249/in/$(echo "$f" | tr '/' '_')"
done
cd - >/dev/null
scripts/oracle-render.sh /tmp/pm249/jar /tmp/pm249/in/*.puml
rm -f svek-*.dot
