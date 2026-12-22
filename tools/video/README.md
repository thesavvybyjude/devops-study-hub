# The board videos

Turns the lesson and cover scripts into finished 1080p videos: a pen draws on a board while the voice explains.

| File | Job |
|---|---|
| `scenes.txt` | What gets drawn. One line per lesson: opening drawing, short answer, marks, icons for the page's animation, and drawings for hand-written middles. `@c02` blocks are covers, one line per spoken beat |
| `icons.py` | 118 things the pen can draw. Run it to get a sheet of all of them |
| `speak.py` | How written text is said aloud (`443` becomes "four forty-three"), and the list of videos |
| `tts.py` | Records each line, checks it by listening back, and slows down anything above about 180 words a minute |
| `engine.py` | Layout, timing, camera and fast frames. `python3 engine.py check` tests every scene note |
| `sound.py`, `make.py` | Mix and render. `make.py` skips finished videos |
| `base.py`, `board.py` | Paper, ink, watercolour and handwriting |

Done so far: modules 1 to 5. For the next module, add its block to `scenes.txt` and its id to `MODS` in `speak.py`.

The voice is Supertonic 3, speaker 1, speed 0.88, through sherpa-onnx. The model files are not in this repo, and the folder paths at the top of each file match the machine these were made on.
