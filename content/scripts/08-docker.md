---
module: docker
title: Why Tunde's container worked and nobody could see it
length: 88
hook_style: quiz / edge case
character: Tunde
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Quiz time. Tunde's container is running. Nginx works inside. His browser shows nothing. Why? | QUIZ: WHY? | Tunde stick figure faces a blank browser frame; question mark draws on above his head | world scene | 6 |
| 2 | "It works on my machine," he tells his team. Then it breaks on the server. | WORKS ON MY MACHINE | Laptop glows emerald, the server box beside it flickers red and cracks | world scene | 5 |
| 3 | Docker packs the app and its dependencies into one image. | ONE IMAGE | Code, runtime and libraries fly into a single glowing box that seals shut | diagram: files into image box | 4 |
| 4 | A Dockerfile is the recipe. Copy the package file first, install, then copy the code. | DOCKERFILE | Dockerfile lines type on one by one inside a thin device frame | terminal: Dockerfile with COPY package*.json, RUN npm ci, COPY . . | 5 |
| 5 | Docker caches each layer, so an edit to code only rebuilds the last one. | CACHED LAYERS | Three stacked layers; the first two stamp CACHED, only the top one flashes and rebuilds | diagram: layer stack | 5 |
| 6 | A multi-stage build ships only the output. A Go program on scratch is about two megabytes. | MULTI-STAGE | Fat bar labelled 860 MB slides left, a sliver labelled 2 MB snaps in beside it | versus split: single-stage vs scratch | 6 |
| 7 | Now docker run starts a container from the image. | DOCKER RUN | Command types on, a container box pops out of the image box | terminal: docker run -d --name web -p 8080:80 nginx:1.27 | 5 |
| 8 | Now, back to the quiz. What is Tunde still missing? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 7 |
| 9 | That answers the quiz. Without dash p, nothing outside can reach the container. | NO -p, NO ENTRY | Browser arrow hits a closed door at the host edge; the door swings open when -p is highlighted | diagram: browser, host, container | 5 |
| 10 | Left number is the host. Right number is the container. | HOST : CONTAINER | The digits 8080 and 80 punch in huge with a colon between, each labelled in turn | big number: 8080:80 | 4 |
| 11 | Databases need a named volume. Delete the container and the data stays. | NAMED VOLUME | Container box deleted with a poof; a disk icon beside it keeps glowing, a new container plugs in | diagram: container, volume, new container | 5 |
| 12 | Compose starts the whole stack with one command. | ONE COMMAND | Command types on; api, db and cache boxes appear one after another | terminal: docker compose up -d --build | 4 |
| 13 | On one user-defined network, containers find each other by name, like api or db. | FIND BY NAME | Labelled arrows connect api to db inside a network frame; the db has no line to the outside | diagram: appnet with api and db | 5 |
| 14 | Then lock it down. Non-root, read-only, no capabilities, and a memory cap. | LOCK IT DOWN | Four flags tick off one by one, each with an emerald check mark | checklist: --user 10001:10001, --read-only, --cap-drop=ALL, --memory=256m | 6 |
| 15 | Scan the image with Trivy. Fail the build on high and critical findings. | SCAN AND GATE | Scanner beam sweeps the image; exit code 1 flashes red, then a fixed image shows exit 0 in emerald | terminal: trivy image --severity HIGH,CRITICAL --exit-code 1 | 5 |
| 16 | Tunde pushes the image to a registry. The server pulls the exact same bytes. No surprises. | SAME IMAGE | Image travels laptop to cloud to server, glowing identical at each stop; Tunde smiles | world scene | 6 |
| 17 | Build once. Ship the same image everywhere. | BUILD ONCE | Dot grid dims, the claim writes on in white with one emerald word | big number: BUILD ONCE | 5 |

**Held question:** Why does the browser show nothing?
**What the viewer keeps:**
1. An image is the package; a container is the package running.
2. -p host:container opens the door.
3. Data that matters goes in a named volume.

**Who shares it:** Send this to someone whose container is running but unreachable.
**Comment question:** Did you see the missing flag before beat eight?

**Payoff line:** BUILD ONCE, RUN ANYWHERE / One image, the same behaviour on every machine
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Container running, Nginx fine, browser blank? Check your -p flag. Docker in 80 seconds, with the commands that matter.
**On-screen terms:** image, container, Dockerfile, layer cache, multi-stage build, scratch, docker run, -p 8080:80, named volume, Docker Compose, user-defined network, --user, --read-only, --cap-drop=ALL, --memory, Trivy, registry
**Motion notes:**
- Beat 1 is the hook: hold the unanswered question on screen and do not reveal the answer until beat 9.
- Beat 6 punches in on the size drop, with the 860 MB bar sliding away and the 2 MB sliver snapping in.
- Beat 10 is the loudest moment: the 8080:80 digits slam in with a short hit sound.
- Act break after beat 9 (build then run), and another after beat 13 (run then protect).
- Beat 14 ticks the four hardening flags in time with the voiceover, and beat 17 ends on a calm hold.
