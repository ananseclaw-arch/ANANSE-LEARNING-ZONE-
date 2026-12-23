#!/bin/bash
# render.sh [wav dir]: re-render the two Claude songs from code (numpy only, ~5 s) and re-make the Gemini loops from their originals.
# then: bash tools/music/encode.sh && python3 tools/music/loop_check.py && python3 tools/music/previews.py <dir> && python3 tools/music/manifest.py
set -e; cd "$(dirname "$0")"; W=${1:-$HOME/staging/gfgp-chase-1216-media/music/wav}; G=${G:-$HOME/staging/gfgp-chase-1216-media/music/gemini}; mkdir -p $W
python3 song_kente_sunrise.py $W
python3 song_log_drum_lane.py $W
[ -f $G/s3_starhaven.m4a ] && python3 loopfind.py $G/s3_starhaven.m4a $W/starhaven_run.wav 110 starhaven "Starhaven Run" Gemini
[ -f $G/s4_midnight.m4a ] && python3 loopfind.py $G/s4_midnight.m4a $W/midnight_mall_dash.wav 120.9 midnight "Midnight Mall Dash" Gemini
python3 analyze.py $W/*.wav
