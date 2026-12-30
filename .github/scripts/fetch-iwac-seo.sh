#!/usr/bin/env bash
# Unpack IWAC-SEO into the Omeka S in .integration/omeka-s, verified against its SHA-256.
# It runs beside this module on islam.zmo.de and rewrites the addresses of both. The digest:
#   gh api repos/fmadore/IWAC-SEO/releases/tags/v1.10.1 -q '.assets[].digest'
set -euo pipefail

version=1.10.1
sha256=e9ed23d2fe73a305f3687484fadb803a010eaa095db023c99ae59b3f425875ec
zip="${RUNNER_TEMP:-/tmp}/IwacSeo-$version.zip"

curl --fail --location --retry 3 -o "$zip" \
    "https://github.com/fmadore/IWAC-SEO/releases/download/v$version/IwacSeo-$version.zip"
echo "$sha256  $zip" | sha256sum -c -
unzip -q "$zip" -d .integration/omeka-s/modules
test -f .integration/omeka-s/modules/IwacSeo/Module.php
