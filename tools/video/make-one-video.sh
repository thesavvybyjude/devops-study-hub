#!/bin/bash
# Joins "file 1 of N", "file 2 of N"... of each full path into one video, with its chapters.
# Put this script, the "chapters" folder and the downloaded videos in the same folder, then run:  bash make-one-video.sh
# Needs ffmpeg:  sudo apt install ffmpeg
# Nothing is re-encoded, so it takes seconds and the picture stays the same.
cd "$(dirname "$0")" || exit 1
command -v ffmpeg >/dev/null || { echo "Install ffmpeg first: sudo apt install ffmpeg"; exit 1; }
shopt -s nullglob
for first in *" - file 1 of "*.mp4; do
  name="${first%% - file 1 of *}"; n="${first##* - file 1 of }"; n="${n%.mp4}"; list=$(mktemp); ok=1
  echo "ffconcat version 1.0" > "$list"
  for i in $(seq 1 "$n"); do
    f="$name - file $i of $n.mp4"
    [ -f "$f" ] || { echo "Missing: $f"; ok=0; }
    echo "file '$PWD/$f'" >> "$list"
  done
  if [ $ok = 1 ]; then
    c="chapters/$name.chapters.txt"; extra=(); [ -f "$c" ] && extra=(-i "$c" -map_metadata 1 -map_chapters 1)
    ffmpeg -y -loglevel error -f concat -safe 0 -i "$list" "${extra[@]}" -map 0:v -map 0:a -c copy -movflags +faststart "$name.mp4" && echo "Made: $name.mp4"
  fi
  rm -f "$list"
done
