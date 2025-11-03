#!/usr/bin/env bash
set -euo pipefail

# Build EPUB from this template into book.epub (in repo root)
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

EPUB="book.epub"
rm -f "$EPUB"

# 1) Store-only mimetype first (no compression)
zip -X0 "$EPUB" mimetype
# 2) Add the rest
zip -Xr9D "$EPUB" META-INF OEBPS

echo "Built: $EPUB"

