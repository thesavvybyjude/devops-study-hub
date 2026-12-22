---
module: docker
title: Why the container worked and nobody could see it
length: 104
hook_style: quiz / edge case
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Quiz time. Your container is running. Nginx works inside. Your browser shows nothing. Why? | QUIZ: WHY? | A blank browser frame with a question mark above it | drawing | 7 |
| 2 | "It works on my machine," you tell your team. Then it breaks on the server. | WORKS ON MY MACHINE | Laptop lights up teal, the server box beside it flickers red and cracks | drawing | 7 |
| 3 | Docker packs the app and its dependencies into one image. | ONE IMAGE | Code, runtime and libraries fly into a single box that seals shut | diagram: files into image box | 5 |
| 4 | A Dockerfile is the recipe. Copy the package file first, install, then copy the code. | DOCKERFILE | Dockerfile lines type on one by one inside a thin device frame | terminal: Dockerfile with COPY package*.json, RUN npm ci, COPY . . | 7 |
| 5 | Docker caches each layer, so an edit to code only rebuilds the last one. | CACHED LAYERS | Three stacked layers; the first two stamp CACHED, only the top one flashes and rebuilds | diagram: layer stack | 7 |
| 6 | A multi-stage build ships only the output. A Go program on scratch is about two megabytes. | MULTI-STAGE | Fat bar labelled 860 MB slides left, a sliver labelled 2 MB snaps in beside it | versus split: single-stage vs scratch | 7 |
| 7 | Now docker run starts a container from the image. | DOCKER RUN | Command types on, a container box pops out of the image box | terminal: docker run -d --name web -p 8080:80 nginx:1.27 | 5 |
| 8 | Now, back to the quiz. What is still missing? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 8 |
| 9 | That answers the quiz. Without dash p, nothing outside can reach the container. | NO -p, NO ENTRY | Browser arrow hits a closed door at the host edge; the door swings open when -p is highlighted | diagram: browser, host, container | 6 |
| 10 | Left number is the host. Right number is the container. | HOST : CONTAINER | The digits 8080 and 80 punch in huge with a colon between, each labelled in turn | big number: 8080:80 | 5 |
| 11 | Databases need a named volume. Delete the container and the data stays. | NAMED VOLUME | Container box deleted with a poof; a disk icon beside it keeps , a new container plugs in | diagram: container, volume, new container | 6 |
| 12 | Compose starts the whole stack with one command. | ONE COMMAND | Command types on; api, db and cache boxes appear one after another | terminal: docker compose up -d --build | 4 |
| 13 | On one user-defined network, containers find each other by name, like api or db. | FIND BY NAME | Labelled arrows connect api to db inside a network frame; the db has no line to the outside | diagram: appnet with api and db | 7 |
| 14 | Then lock it down. Non-root, read-only, no capabilities, and a memory cap. | LOCK IT DOWN | Four flags tick off one by one, each with a teal check mark | checklist: --user 10001:10001, --read-only, --cap-drop=ALL, --memory=256m | 6 |
| 15 | Scan the image with Trivy. Fail the build on high and critical findings. | SCAN AND GATE | Scanner beam sweeps the image; exit code 1 flashes red, then a fixed image shows exit 0 in teal | terminal: trivy image --severity HIGH,CRITICAL --exit-code 1 | 6 |
| 16 | Push the image to a registry. The server pulls the exact same bytes. No surprises. | SAME IMAGE | One box travels from laptop to cloud to server and looks the same at every stop | drawing | 7 |
| 17 | Build once. Ship the same image everywhere. | BUILD ONCE | Board dims, the claim writes on in white with one teal word | big number: BUILD ONCE | 4 |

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
