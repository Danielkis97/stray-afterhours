#!/bin/sh
# Renders all props and the ground in seven Blender processes side by side, then packs the atlas. Run from art/street.
BL="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.2/blender.exe}"
r() { "$BL" --background --factory-startup --python "$@" 2>&1 | grep -E "^DONE|^Error|rror: |build.py|models.py|vehicles.py|roof.py|plaza.py|combat.py|events.py|kit.py"; }
r build.py -- car carup wagon container dumpster trash &
r build.py -- crate barrel hydrant vending phone_booth stall lamp bench tree bush planter cone bollard &
r build.py -- roof_ac roof_vent roof_chimney roof_stair roof_tank roof_sky roof_dish roof_mast roof_solar roof_garden roof_laundry roof_pipe statue locker mirror board &
r build.py -- portal gate chains fountain workshop merchant lantern_string neon billboard &
r build.py -- lookout mortar radio stash shrine van ufo chest boat &
r build.py -- supply chute truck atm claw dealer tub clowncar cow scooter fridge disco coffin cardbox &
r ground.py &
wait
py pack.py
