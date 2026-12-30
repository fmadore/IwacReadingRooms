#!/usr/bin/env bash
# Unpack IWAC-theme into the Omeka S in .integration/omeka-s, verified against its SHA-256.
# It is the theme of islam.zmo.de, and the page block wears its colours. The digest:
#   gh api repos/fmadore/IWAC-theme/releases/tags/v2.48.1 -q '.assets[]|select(.name|endswith(".zip")).digest'
set -euo pipefail

version=2.48.1
sha256=02c552f4b02edfd3f7b42af897fdbc77ed50bb3b671233cddf6fbc42e275e16f
zip="${RUNNER_TEMP:-/tmp}/IWAC-theme-$version.zip"

curl --fail --location --retry 3 -o "$zip" \
    "https://github.com/fmadore/IWAC-theme/releases/download/v$version/IWAC-theme-v$version.zip"
echo "$sha256  $zip" | sha256sum -c -
unzip -q "$zip" -d .integration/omeka-s/themes
test -f .integration/omeka-s/themes/IWAC-theme/config/theme.ini
