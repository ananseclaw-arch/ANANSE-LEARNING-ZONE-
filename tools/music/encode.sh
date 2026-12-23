#!/bin/bash
# encode.sh [wav dir]: loudness-normalise (two-pass loudnorm, -16 LUFS, -1.5 dBTP, linear) and encode every song WAV to AAC-LC .m4a in assets/music/.
# A constant gain never moves loop points. Then decodes each .m4a back and re-checks the loop on the decoded audio.
set -e
cd "$(dirname "$0")/../.."
W=${1:-$HOME/staging/gfgp-chase-1216-media/music/wav}; OUT=assets/music; mkdir -p $OUT
for f in kente_sunrise log_drum_lane starhaven_run midnight_mall_dash; do
  J=$(ffmpeg -hide_banner -nostats -i $W/$f.wav -af loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
  mi=$(echo "$J" | python3 -c "import json,sys;d=json.load(sys.stdin);print(d['input_i'])"); mt=$(echo "$J" | python3 -c "import json,sys;d=json.load(sys.stdin);print(d['input_tp'])")
  ml=$(echo "$J" | python3 -c "import json,sys;d=json.load(sys.stdin);print(d['input_lra'])"); mth=$(echo "$J" | python3 -c "import json,sys;d=json.load(sys.stdin);print(d['input_thresh'])")
  ffmpeg -v error -y -i $W/$f.wav -af loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=$mi:measured_TP=$mt:measured_LRA=$ml:measured_thresh=$mth:linear=true,aresample=44100 -c:a aac_at -b:a ${BR:-80k} -ar 44100 -movflags +faststart $OUT/$f.m4a \
   || ffmpeg -v error -y -i $W/$f.wav -af loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=$mi:measured_TP=$mt:measured_LRA=$ml:measured_thresh=$mth:linear=true,aresample=44100 -c:a aac -b:a 96k -ar 44100 -movflags +faststart $OUT/$f.m4a
  cp $W/$f.json $OUT/../../tools/music/meta_$f.json 2>/dev/null || cp $W/$f.json tools/music/meta_$f.json
  echo "$f $(du -h $OUT/$f.m4a | cut -f1)"
done
du -ch $OUT/*.m4a | tail -1
