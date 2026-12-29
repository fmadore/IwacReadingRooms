#!/usr/bin/env bash
# The version lives in four files that nothing else keeps in step: config/module.ini,
# package.json, CITATION.cff and the newest released section of CHANGELOG.md.
# An "## Unreleased" section above that one is allowed.
#
# Usage: check-version.sh [expected]
#   With no argument (ordinary CI), the four must agree with module.ini.
#   With one (the release workflow, given the tag), they must all equal it.
# Prints the version on success.
set -euo pipefail

ini=$(sed -n 's/^version *= *"\(.*\)"/\1/p' config/module.ini)
npm=$(sed -n 's/^  "version": *"\(.*\)",*$/\1/p' package.json)
cff=$(sed -n 's/^version: *"\(.*\)"/\1/p' CITATION.cff)
log=$(sed -n 's/^## \([0-9][^ ]*\).*/\1/p' CHANGELOG.md | head -n 1)
expected=${1:-$ini}

fail=
[ "$ini" = "$expected" ] || fail="config/module.ini says '$ini'"
[ "$npm" = "$expected" ] || fail="${fail:+$fail; }package.json says '$npm'"
[ "$cff" = "$expected" ] || fail="${fail:+$fail; }CITATION.cff says '$cff'"
[ "$log" = "$expected" ] || fail="${fail:+$fail; }the newest CHANGELOG.md release is '$log'"
if [ -n "$fail" ]; then
    echo "::error::Version mismatch: expected '$expected', but $fail." >&2
    exit 1
fi
echo "$expected"
