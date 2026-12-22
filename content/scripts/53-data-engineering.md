---
module: ai-data-engineering
title: The model did not get worse. The data did.
length: 84
hook_style: detective
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | On Monday the model is brilliant. On Tuesday it is useless. Nobody touched it. | MONDAY, TUESDAY | A small AI box juggles, then drops everything | drawing | 7 |
| 2 | You check the code. Same. The model. Same. | SAME, SAME | Two ticks appear | checklist: code, model | 4 |
| 3 | So who changed something? | WHO? | Three name tags in a row, all blank | drawing | 3 |
| 4 | Follow the data back. It passes through many hands before it arrives. | MANY HANDS | A parcel goes from hand to hand | diagram: source to model | 6 |
| 5 | An app writes it. A job copies it. A job cleans it. A table stores it. | 4 STOPS | Four stations light up | diagram: pipeline | 7 |
| 6 | At stop one, you find it. The app team changed naira to kobo. | NAIRA TO KOBO | 500 becomes 50,000 | big number: x100 | 6 |
| 7 | Every price is a hundred times bigger. Nobody told you. | NOBODY SAID | An unread message sits in another team's chat | drawing | 5 |
| 8 | So build a gate. Each row must keep a promise. | A PROMISE | A gate with a small checklist | diagram: data contract | 5 |
| 9 | Price is a number, above zero, below one million. Date is not in the future. | THE RULES | Rules tick on, one at a time | terminal: price > 0 and price < 1_000_000 | 7 |
| 10 | Bad rows are not deleted. They go to a waiting room, so somebody can look. | WAITING ROOM | Three red rows step aside | diagram: quarantine | 7 |
| 11 | And if too many are bad, everything stops. | STOP | The gate slams at 5% | big number: 5% | 4 |
| 12 | One more trap. The job runs twice after a crash. Are the sales counted twice? | RUNS TWICE | The same parcel arrives again | drawing | 7 |
| 13 | Not if each row has its own ID, and the second copy simply replaces the first. | SAME ID | The parcel lands on itself | terminal: insert ... on conflict do update | 7 |
| 14 | On Wednesday, somebody changes a column again. The gate turns red at six a.m. The model never sees it. | GATE HOLDS | The gate lights up; the small AI box juggles calmly | drawing | 9 |

**Held question:** Who changed the numbers?
**What the viewer keeps:**
1. When a model suddenly fails, check the data first.
2. Write rules for each column, keep bad rows aside, stop when too many fail.
3. Give rows an ID so running twice changes nothing.

**Who shares it:** Send this to the team that changes columns without telling anyone.
**Comment question:** Has a changed column ever broken your work?

**Payoff line:** CHECK DATA AT THE DOOR / The model believes everything you feed it.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** The model did not get worse. Somebody changed naira to kobo and told nobody. Put a gate in front of your data.
**Lessons that teach the rest:** Data collection and ingestion, Data cleaning and validation, Preprocessing for models, ETL and ELT pipelines, Warehouses, lakes and file formats, Feature engineering, Data quality, privacy and governance, Data contracts and schema changes
