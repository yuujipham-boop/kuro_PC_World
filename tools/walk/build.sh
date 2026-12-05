#!/bin/sh
# Rebuilds assets/sprites-v2/frames/{kuro,yuki}/*-walk-1..12.png from the side-view art in src/.
set -e
cd "$(dirname "$0")"
T=${WALK_TMP:-/tmp/walk-build}; export WALK_TMP=$T
mkdir -p "$T"
python3 matte.py src/kuro-side.jpg "$T/kuro-cut.png"
python3 matte.py src/yuki-side.jpg "$T/yuki-cut.png" 500,240,640,400
python3 rig2.py kuro
python3 rig2.py yuki
