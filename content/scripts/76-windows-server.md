---
module: windows-server
title: Forty servers done in a minute. Then came the six Windows ones.
length: 89
hook_style: contrast
style: drawn board, no characters
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Forty Linux servers, updated in one minute. | 40 IN A MINUTE | Draw server (“40 Linux”), then stopwatch (“1 min”) | big number: 40 | 4 |
| 2 | Then you open a remote desktop, and click. And click. And click. | CLICK CLICK | Draw monitor (“remote desktop”), then pointer (“click”), then pointer (“click”) | drawing | 6 |
| 3 | Six Windows servers. It takes the whole afternoon, and you miss one. | ONE MISSED | Draw clock (“all afternoon”), then server (“missed”) | drawing | 6 |
| 4 | Does Windows have to be done by hand? | BY HAND? | Draw door (“another way in”) | drawing | 4 |
| 5 | No. It has a command line too, and it is a good one. | POWERSHELL | Draw monitor (“PowerShell”) | terminal: pwsh | 6 |
| 6 | Every command is a verb and a thing. Get service. Restart service. | VERB, NOUN | Draw term (“Get-Service, Restart-Service”) | terminal: Get-Service | 6 |
| 7 | And it does not pass text along. It passes the real thing, with labels. | REAL THINGS | Draw gear (“process”), then lens (“filter”), then stack (“sort”) | diagram: object pipeline | 7 |
| 8 | So you ask for memory above one hundred megabytes. By name. | BY NAME | Draw term"$ Get-Process , ,  where memory, then 100MB", then tag (“by name”) | terminal: Get-Process | 5 |
| 9 | Now a question. You are about to delete a hundred folders. What do you type first? | WHAT FIRST? | Draw count, then folder (“100 folders”) | pause ring: 3 2 1 | 10 |
| 10 | What if. It shows you everything it would do, and does none of it. | WHAT IF | Draw term (“Remove-Item old -WhatIf”), then shield (“nothing deleted”) | terminal: Remove-Item -WhatIf | 7 |
| 11 | Next, the words you hear in meetings. Active Directory is the list of who everybody is. | WHO IS WHO | Draw badges (“who is who”), then book (“one list”) | drawing | 7 |
| 12 | Group Policy is one rule, written once, for every machine. | ONE RULE | Draw doc (“one rule”), then tiles (“every PC”) | drawing | 5 |
| 13 | And the same Ansible you use on Linux can talk to Windows too. | SAME TOOL | Draw branch (“in Git”), then gears (“Ansible”), then server (“Windows”) | terminal: ansible-playbook | 6 |
| 14 | So write the change once, in a file, and send it to all six. | ALL SIX | Draw doc (“one file”), then server (“all 6”) | drawing | 7 |
| 15 | Forty-six servers. One minute. Nobody clicked. | NOBODY CLICKED | Draw server (“46”), then pointer (“clicks”) | big number: 46 | 3 |

**Held question:** Does Windows have to be done by hand?
**What the viewer keeps:**
1. PowerShell passes real objects, so you ask by name.
2. Add -WhatIf before any command that changes or deletes.
3. Ansible and Git work for Windows servers too.

**Who shares it:** Send this to the Linux friend who hides when somebody says Windows.
**Comment question:** What do you still do by hand on Windows?

**Payoff line:** SAME HABITS, OTHER WORDS / Windows servers belong in Git too.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** Forty Linux servers in a minute, then an afternoon of clicking through six Windows ones. It does not have to be like that.
**Lessons that teach the rest:** Windows Server and how you reach it, PowerShell passes objects, not text, Find any command without memorising, Files, shares and NTFS permissions, Services, processes and event logs, Scripts that behave: parameters, errors and exit codes, Active Directory: who is who, Group Policy: settings for every machine, Windows networking: addresses, DNS and the firewall, Hosting web apps with IIS, Managing many Windows servers as code
