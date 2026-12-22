#!/bin/sh
# (six-fold size, 12 rays, no denoiser: 432 rays for one pixel of the game, the same sprite in a fifth of the time)
# Renders figures on idle processor threads, for the times when a game needs the card: sh art/figures/cpu.sh sludge:0,5 nest ...
cd "$(dirname "$0")"; FIG_CPU=1 FIG_SS=${FIG_SS:-6} FIG_RAW=1 FIG_SPP=${FIG_SPP:-12} "/c/Program Files/Blender Foundation/Blender 5.2/blender.exe" --background --factory-startup -t ${THREADS:-4} --python build.py -- "$@" --fast > "cache/cpu-$$.log" 2>&1 &
p=$!; sleep 1; powershell -NoProfile -c "Get-CimInstance Win32_Process -Filter \"Name='blender.exe'\" | Where-Object { \$_.CommandLine -match 'build\.py' } | ForEach-Object { (Get-Process -Id \$_.ProcessId).PriorityClass = 'Idle' }"
wait $p; grep -E "^DONE|File .*art.figures|^[A-Z][a-zA-Z]*Error: " "cache/cpu-$$.log" | head -${LINES_MAX:-12}; rm -f "cache/cpu-$$.log"
