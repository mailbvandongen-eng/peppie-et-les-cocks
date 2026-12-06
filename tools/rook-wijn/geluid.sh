#!/bin/sh
# sh tools/rook-wijn/geluid.sh <map met freesound-voorbeelden <id>.mp3> — boeren en scheten voor de steigertalk (Bob 5-12), uit Freesound (CC0).
# Per opname: stilte voor en na eraf, lichte ruisonderdrukking (afftdn; RNNoise niet: dat is op spraak getraind en haalt een scheet als "ruis" weg),
# onder 45 Hz weg, korte in- en uitfade, en op -16 LUFS (twee rondes loudnorm). Mono, 44,1 kHz, mp3 96 kbit/s. Uit: assets/geluid/talk/<naam>.mp3
set -e
F="${FFMPEG:-/tmp/ffm/node_modules/ffmpeg-static/ffmpeg}"; IN="$1"; UIT=assets/geluid/talk
mkdir -p "$UIT"
maak() { id=$1; naam=$2
  pre="silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse,highpass=f=45,afftdn=nr=10:nf=-50"
  m=$("$F" -hide_banner -i "$IN/$id.mp3" -af "$pre,loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json" -f null - 2>&1 | sed -n '/^{/,/^}/p' | tr -d ' \n')
  ii=$(echo "$m" | sed 's/.*"input_i":"\([^"]*\)".*/\1/'); tp=$(echo "$m" | sed 's/.*"input_tp":"\([^"]*\)".*/\1/'); lra=$(echo "$m" | sed 's/.*"input_lra":"\([^"]*\)".*/\1/'); th=$(echo "$m" | sed 's/.*"input_thresh":"\([^"]*\)".*/\1/'); off=$(echo "$m" | sed 's/.*"target_offset":"\([^"]*\)".*/\1/')
  "$F" -hide_banner -loglevel error -y -i "$IN/$id.mp3" -af "$pre,loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=$ii:measured_TP=$tp:measured_LRA=$lra:measured_thresh=$th:offset=$off:linear=true,afade=t=in:d=0.02,areverse,afade=t=in:d=0.08,areverse" -ac 1 -ar 44100 -b:a 96k "$UIT/$naam.mp3"
  echo "$naam: $("$F" -hide_banner -i "$UIT/$naam.mp3" -af ebur128 -f null - 2>&1 | grep -E '^ +I:' | tr -s ' ') $("$F" -hide_banner -i "$UIT/$naam.mp3" 2>&1 | grep -o 'Duration: [0-9:.]*')"; }
maak 12730 boer-1; maak 221516 boer-2; maak 570266 boer-3; maak 323650 boer-4; maak 132717 boer-5; maak 346147 boer-6
maak 26216 scheet-1; maak 241000 scheet-2; maak 242004 scheet-3; maak 177050 scheet-4; maak 555418 scheet-5; maak 445998 scheet-6
# de aansteker (0,7 s) is te kort om de luidheid te meten: alleen ontdaan van stilte en ruis, en op -6 dBFS piek (een klikje hoort zachter dan een boer)
kort() { id=$1; naam=$2; pre="silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse,highpass=f=80,afftdn=nr=10:nf=-50"
  pk=$("$F" -hide_banner -i "$IN/$id.mp3" -af "$pre,volumedetect" -f null - 2>&1 | sed -n 's/.*max_volume: \(-*[0-9.]*\) dB.*/\1/p')
  "$F" -hide_banner -loglevel error -y -i "$IN/$id.mp3" -af "$pre,volume=$(awk "BEGIN{print -6 - ($pk)}")dB,afade=t=in:d=0.005,areverse,afade=t=in:d=0.05,areverse" -ac 1 -ar 44100 -b:a 96k "$UIT/$naam.mp3"; echo "$naam: piek $pk dB -> -6 dB"; }
kort 398977 aansteker
