# How the video scripts work

Two kinds of video share one look and one voice:

| Kind | How many | Length | Where the script lives |
|---|---|---|---|
| Cover: sells the idea of the module | one per module, 76 | about 1.5 to 2 minutes | `content/scripts/NN-id.md` |
| Lesson: teaches one page | one per page, 1007 | about 30 to 65 seconds | `content/lesson-scripts/id.json`, readable copy in `NN-id.md` beside it |

A learner watches the lesson video, reads the page, does the exercise and the activity under it, and takes the exam at the end of the module.

## The look

- One paper board, drawn with a pen while she talks. No characters and no mascots.
- She speaks to "you", in everyday words, at about 150 words a minute. Leave a breath after every question.
- A drawing starts on the word it belongs to, never before it. Keep earlier drawings on the board; the camera moves between them.
- The opening drawing comes back at the end, finished.
- Teal marks what works and red marks what breaks. A real command goes on a small terminal card.
- No greeting and no logo in the first three seconds. End on one second of quiet, then the closing card.

The tool that draws and records them is in `tools/video/`. All 1,054 videos are made, one introduction per module and one per lesson, plus 14 long ones that join each path from start to end. `tools/video/README.md` explains how to add a finished video to the hub, and `tools/video/thumbnails/` holds the three thumbnail designs.

## Lesson videos

| Part | Rule |
|---|---|
| Hook | A small true surprise anyone understands, with one drawing |
| Question | One question that only the end answers |
| Middle | The narration of the page's own animation, in the same order, so the video and the page teach the same picture. Pages with no animation, or a very short one, have a hand-written `middle` |
| Answer | Closes the question on the opening drawing |
| Your turn | Points at the exercise below the video |

Edit the JSON, then run `python3 tools/build.py && python3 tools/lesson_scripts.py`. It rewrites the readable copies and fails on a missing page, a repeated hook, a wrong length or a symbol nobody can say.

The tables keep file names, addresses and flags as they are written on screen. Spell them the way they are said ("slash twenty-four", "dot env") when the voice is recorded.

## Cover videos

| Part | Where | Rule |
|---|---|---|
| Hook | beat 1 | A picture and one short line anyone understands. No field words |
| Held question | beats 2 to 5 | One question that only the end answers |
| Plain start | first three beats | Everyday words first; name the technical term only after the viewer has seen the idea |
| One idea per beat | the middle | Short spoken lines, a new drawing each time, a real command where it helps |
| Your turn | around the middle | A freeze and a question, so the viewer thinks before the answer comes |
| Answer | last beats | Close the held question with the picture the video opened with |
| What the viewer keeps | after the table | Three sentences they could repeat to a friend |
| Share line and comment question | after the table | Who would send this to whom, and a question that is easy to answer |

Run `python3 tools/check_scripts.py` before pushing. It checks beat order, speaking speed, length, the question, the takeaways, filler wording and that no character has crept back in.

## Honest limits

- Situations are invented. Numbers in a story belong to that story; numbers stated as facts must match the lesson.
- Security scripts stay defensive: own systems, written permission, no working attack steps.
- No line promises a job, a certificate or a result.
