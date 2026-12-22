# How the video scripts work

One script per module, in `content/scripts/`. Each runs about 70 to 100 seconds. The job of a video is to make a stranger stop, keep watching, and leave with one clear idea they can use. The module teaches the rest.

## The shape

| Part | Where | Rule |
|---|---|---|
| Hook | beat 1 | A picture and one short line anyone understands. No greeting, no logo, no field words |
| Held question | beats 2 to 3 | One question that only the end answers |
| Plain start | first three beats | Everyday words first; name the technical term only after the viewer has seen the idea |
| One idea per beat | the middle | Short spoken lines, a new picture each time, a real command where it helps |
| Your turn | around the middle | A freeze and a question, so the viewer thinks before the answer comes |
| Answer | last beats | Close the held question with the same picture the video opened with |
| What the viewer keeps | after the table | Three sentences they could repeat to a friend |
| Share line and comment question | after the table | Who would send this to whom, and a question that is easy to answer |

## Honest limits

- The people and companies are invented. Numbers in a story belong to that story; numbers stated as facts must match the lesson.
- Security scripts stay defensive: own systems, written permission, no working attack steps.
- No line promises a job, a certificate or a result.

Run `python3 tools/check_scripts.py` before pushing. It checks beat order, speaking speed, length, the question, the takeaways and filler wording.
