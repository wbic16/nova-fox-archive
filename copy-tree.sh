#!/bin/bash
# copy-tree.sh — copy a Nova Fox demo tree WITHOUT its generated
# per-epoch snapshot dirs (GATE-RULES rule 6, EE 1631). The new tree's
# own build regenerates exactly one snapshot dir: its own EE.
# Usage: copy-tree.sh builds/demo141 builds/demo142
set -euo pipefail
src=${1:?usage: copy-tree.sh <src-tree> <dst-tree>}
dst=${2:?usage: copy-tree.sh <src-tree> <dst-tree>}
[ -d "$src" ] || { echo "no such tree: $src" >&2; exit 1; }
[ ! -e "$dst" ] || { echo "destination exists: $dst" >&2; exit 1; }
left=$(find "$src/assets" -maxdepth 1 -type d -regextype posix-extended -regex '.*/[0-9]+' 2>/dev/null | wc -l)
rsync -a --exclude 'assets/[0-9]*/' "$src/" "$dst/"
echo "copy-tree: $src -> $dst (left behind $left generated snapshot dirs; new tree size $(du -sh "$dst" | cut -f1))"
