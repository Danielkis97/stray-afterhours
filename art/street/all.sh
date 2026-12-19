#!/bin/sh
# Renders all props and the ground in three Blender processes side by side, then packs the atlas. Run from art/street.
BL="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.2/blender.exe}"
r() { "$BL" --background --factory-startup --python "$@" 2>&1 | grep -E "^DONE|^Error|rror: |build.py|models.py|vehicles.py|kit.py"; }
r build.py -- car carup wagon container dumpster trash &
r build.py -- crate barrel hydrant vending phone_booth stall lamp bench tree bush planter cone bollard &
r ground.py &
wait
py pack.py
