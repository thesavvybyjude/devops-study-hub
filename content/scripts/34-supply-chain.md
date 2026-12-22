---
module: supply-chain
title: The Doorman Who Waved Every Box Through
length: 106
hook_style: mistake + metaphor
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Your pipeline is a doorman who waves every box through. No questions asked. | NO QUESTIONS | An open door, and boxes sliding through it one after another | drawing | 6 |
| 2 | One library gets poisoned upstream. Your build installs it. Production runs it. | ONE BAD INGREDIENT | A row of boxes draws on. One box turns red and the red travels along the line to a server icon. | diagram: dependency, build, registry, production | 6 |
| 3 | You need three proofs. What is inside. Who built it. And that nobody changed it. | 3 PROOFS | Checklist card, three empty ticks that fill teal one at a time as each phrase is spoken. | checklist: contents, builder, integrity | 7 |
| 4 | First, the ingredients label. Syft reads the image and writes an SBOM. | SBOM WITH SYFT | Terminal card draws on. The command types out word by word and a JSON file icon drops beside it. | terminal: `syft myapp:test -o cyclonedx-json=sbom.cdx.json` | 6 |
| 5 | A new CVE hits the news. You search a folder, not forty services. | SEARCH, DON'T REBUILD | Terminal card draws on. A jq loop scrolls and one line flashes teal with a library name and version. | terminal: `jq -r '.components[] \| select(.name=="openssl") \| .version' sboms/*.cdx.json` | 6 |
| 6 | Grype scans that list. Fail on high, and the pipeline turns red. | FAIL ON HIGH | Terminal card draws on. The exit code line appears and the pipeline dot behind it flips from green to red. | terminal: `grype sbom:sbom.cdx.json --fail-on high` | 6 |
| 7 | Second, the receipt. The build platform signs provenance: repo, commit, workflow. | SIGNED RECEIPT | Line art of a receipt draws on with three lines: repo, commit, workflow. A stamp lands in teal. | diagram: provenance card with SLSA L2 badge | 5 |
| 8 | Third, the seal. Cosign signs the image digest. There is no key to steal. | COSIGN SEAL | Terminal card draws on. The word keyless fades in over the command and a key icon is struck through. | terminal: `cosign sign --yes ghcr.io/org/app@sha256:...` | 7 |
| 9 | The certificate comes from the pipeline's identity, lasts ten minutes, then vanishes. | 10 MINUTES | Giant teal "10 min" fills the frame. A clock hand sweeps and the certificate icon dissolves. | big number | 6 |
| 10 | But a signature alone is a ticket anyone can print. So check who signed. | WHO SIGNED IT? | Screen splits. Left: a ticket stamped "any identity" is accepted. Right: a ticket must match the club name to pass. | versus split: any signer vs exact workflow | 7 |
| 11 | It is signed. Is that enough to trust it? | YOUR TURN | The picture freezes and dims; a small ring counts down three seconds | pause ring: 3 2 1 | 8 |
| 12 | Verify demands the exact workflow and the exact issuer. | EXACT IDENTITY | Terminal card draws on. The two certificate flags highlight teal one after the other. | terminal: `cosign verify ... --certificate-identity ... --certificate-oidc-issuer ...` | 5 |
| 13 | Now the cluster gets a front desk. Kyverno rejects any unsigned image. | UNSIGNED DENIED | Terminal card draws on. A kubectl command types out and a denied message pops up in a thin teal frame. | terminal: `kubectl run bad --image=ghcr.io/org/unsigned:1` denied | 6 |
| 14 | Pins keep the ingredients honest. Digests, hashes, and one private registry. | PIN EVERYTHING | Checklist card ticks off three lines: base image digest, hashes in the lockfile, one index only. | checklist: `FROM ...@sha256`, `--require-hashes`, `--index-url` | 5 |
| 15 | A public package with your internal name? The build only asks the private index. | NAME CLASH BLOCKED | Two registry boxes draw on. The arrow to the public one is cut and the private one lights up teal. | diagram: private vs public registry | 7 |
| 16 | Even AI models get an ingredients list. Safetensors, pinned revisions, an AIBOM. | AI GETS AN AIBOM | A model file icon passes through a gate marked safetensors and a small document labelled AIBOM attaches to it. | diagram: model, pinned revision, sandbox | 6 |
| 17 | Push now. A stranger's image bounces. Your own walks in. The door finally has a guard. | THE DOOR HAS A GUARD | One box bounces off a shield; the signed box slides in | drawing | 7 |

**Held question:** What does the doorman need to check?
**What the viewer keeps:**
1. An SBOM lists what is inside, so you can search it later.
2. Sign the image, and check who signed it.
3. Pin versions, and let the cluster refuse strangers.

**Who shares it:** Send this to someone who installs packages without looking.
**Comment question:** Do you know every package in your last release?

**Payoff line:** SIGN IT. VERIFY IT. / Only your own pipeline gets through the door.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Scanners find known bugs. Signatures prove who built it. Do both, and make the cluster check before anything runs.
**On-screen terms:** SBOM, Syft, CycloneDX, Grype, CVE, provenance, SLSA, Cosign, keyless signing, digest, OIDC, Kyverno, admission policy, dependency pinning, AIBOM, safetensors
