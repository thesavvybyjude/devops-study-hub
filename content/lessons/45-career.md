---
id: career
title: "Career: Interviews, CV and the Job Hunt"
group: Practice
order: 45
level: beginner → intermediate
time: 6h
summary: Turn what you learned into a job. Build a CV and profile that show evidence, answer technical, behavioural and situational questions with a clear framework, run a mock interview and apply with a method instead of luck.
---
## Overview
Knowing DevOps and getting hired are two different skills. Hiring managers see dozens of applications, so they look for evidence quickly: what you built, what problem it solved and whether you can explain it clearly. This module teaches you to produce that evidence and present it.

You will write a short CV that shows projects and results, tidy your public profiles, learn a framework for technical, behavioural and situational questions, practise a mock interview and set up a weekly job-search routine you can keep for months. Nothing here is a trick. It is about showing real work well. All advice is general; adapt it to your country, your level and the company.

**Where this fits:** this module is about getting the job: CV, profile, applications and mock interviews. Module 44 is the technical question drill, and modules 43 and 46 supply the evidence.

## Why it matters
**Before:** a graduate sends fifty identical CVs listing "Docker, Kubernetes, AWS, Linux" and hears nothing back.

**After:** the same graduate sends ten careful applications. Each CV leads with two projects, each described by a problem, an action and a measurable result, with links to the code. Four replies arrive and two interviews follow.

**Real-world example:** a pipeline project with a README, a diagram and a note saying "build time reduced from 12 minutes to 4 by caching layers" tells an interviewer more than a long list of tools.

## Diagram
```mermaid
flowchart LR
    P[Projects with proof] --> C[CV and profiles]
    C --> A[Targeted applications]
    A --> I[Screens and interviews]
    I --> T[Technical and situational rounds]
    T --> O[Offer and negotiation]
    I --> F[Feedback and improve]
    F --> P
```
It is a loop. Each rejection that comes with feedback tells you which project, answer or skill to improve next.

## Core concepts
### What employers look for in a junior or early-career engineer
They look for solid foundations (Linux, networking, Git, one cloud), evidence that you can finish things (projects with working pipelines and documentation), the habit of learning and the ability to communicate. Nobody expects a junior to know everything. They want someone who can learn quickly, ask good questions and follow a process when something breaks.

### Projects as proof
A project becomes evidence when a stranger can understand it in two minutes. Each one needs a clear README with the problem, a diagram, how to run it, what you learned and what you would do differently. Show the pipeline running, the monitoring dashboard and the tests. One project that works end to end beats ten half-started ones. Be honest about what is a tutorial copy and what is your own work.

### The CV
Keep it to one page for early career. Put your name and links (email, GitHub, LinkedIn, site) at the top, then a two-line summary, then projects, then skills, then education and any work or volunteer experience. For each project write two or three lines: what problem, what you did and the result with a number if you have one. Use plain text formats that an automatic system can read. Avoid photos, tables with hidden text, skill bars and long paragraphs.

### Writing achievement lines
A good line has an action, a thing and a result: "Built a CI pipeline for a Flask app that runs tests and a vulnerability scan, cutting release time from a manual hour to six minutes." Avoid vague claims such as "responsible for DevOps". If you do not have a number, describe a concrete outcome: "deployments no longer need manual steps". Never invent numbers or experience. Interviewers will ask about every line.

### Public profiles
Your GitHub should have a profile README, pinned repositories with good READMEs and a recent activity trail. Your LinkedIn needs a clear headline (what you do and want, for example "Junior DevOps engineer | Linux, CI/CD, Kubernetes"), a short about section and the same projects as the CV. Posting short notes about problems you solved and how builds a trail that recruiters can read. Keep private things private and never publish secrets or employer information.

### The three kinds of interview question
**Technical** questions test knowledge: "what happens when you run `docker run`?". **Behavioural** questions ask about the past: "tell me about a time you disagreed with a teammate". **Situational** questions ask what you would do: "production is down and the on-call is asleep, what do you do?". Most interviews mix all three, and most candidates prepare only the first.

### A framework for technical answers
Use four steps: say the one-line answer first, explain how it works in two or three points, give a concrete example from your own practice and name a limit or a trade-off. For example, for "what is a container?": "A container is an isolated process that shares the host kernel. It uses namespaces for what it sees and cgroups for what it can use. I run my project's API in one built from a small image. Compared with a virtual machine it starts faster but isolates less." If you do not know, say so, say how you would find out and give what you do know that is nearby.

### STAR for behavioural answers
STAR stands for Situation, Task, Action, Result. Spend little time on the situation and task (two sentences), most on what you did, and end with the result and what you learned. Prepare five stories in advance: a time you solved a hard problem, a mistake you made and fixed, a disagreement, something you learned quickly and something you led or organised. One story can answer several questions. Use "I", not only "we", so they can see your part.

### Situational questions
These test your method. Answer with the order you would follow: assess impact, mitigate, communicate, investigate, fix, review. Example: "Production is down and the engineer is unreachable": check the impact and severity, try the runbook, escalate to the backup, post a status update, roll back if a change caused it and write down every step. Showing a calm, ordered approach matters more than the specific commands.

### The take-home task and the live exercise
Some companies give a small task (build a pipeline, write a Dockerfile, fix a broken stack) or a live terminal exercise. Read the brief twice, ask about unclear parts, keep it simple and working, write a short README explaining your choices and note what you would improve with more time. In a live exercise think aloud, because they want to see how you reason. A solution that works and is explained beats a fancy one that you cannot explain.

### Your questions for them
Interviews go both ways. Prepare questions about the team's work and process: how on-call works and how often people are paged, how deployments happen, how juniors are mentored, what the first three months look like and how the team handles incidents. The answers tell you whether you would learn and be safe there.

### The job-search method
Treat the search as a small weekly project. Pick a target role and two or three adjacent titles. Make a list of 30 to 50 companies you could work for. Each week: apply to a set number of roles that fit, send a few short messages to people on teams you like, practise one mock interview and improve one project. Track everything in a spreadsheet (company, role, date, link, status, notes). Apply even when you meet only most of the listed requirements, because a job post is a wish list. Follow up once after a week or so.

### Networking without being awkward
Networking is mostly being visible and useful. Join one or two communities, answer questions you can answer, share what you build and message people with a specific, short request ("I read your post about X, I built Y, could I ask how your team handles Z?"). Do not ask strangers for a job in the first message. Thank people who help you and tell them how it went.

### Offers, money and growth
When an offer arrives, read the whole thing: salary, benefits, hours, on-call duties, notice period, probation and learning budget. It is normal to ask questions and to ask for time to decide. You can negotiate politely with a reason ("based on the role and my skills, could the salary be closer to X?"). Do not accept pressure to decide in minutes. Early on, the team, the mentorship and the work you will do can be worth more than a small pay difference. Money details here are general ideas, not advice for your situation.

### Staying honest and sustainable
Never claim skills you do not have. Rejections are common and say little about your worth. Keep learning, keep a routine and look after your health. A long search is easier with a weekly rhythm, one friend to share progress with and breaks.

## Commands and examples
### A one-page CV skeleton (plain text)
Start here and replace everything with your own facts. Keep it honest and short.

```bash
cat > cv.md <<'EOF'
# Your Name
email | github.com/you | linkedin.com/in/you | yoursite.dev | City, Country

## Summary
Early-career DevOps engineer. I build and run small systems end to end:
containers, CI/CD, monitoring and Linux. Looking for a junior DevOps or platform role.

## Projects
**Pipeline for a Flask app** (github.com/you/flask-pipeline)
- Built a CI pipeline that runs tests, a secret scan and an image vulnerability scan, then deploys a container.
- Cut release time from a manual hour to six minutes. Documented with a diagram and a runbook.

**Monitoring stack for a small service** (github.com/you/monitoring-lab)
- Prometheus, Grafana and Loki with two alerts tied to error rate and latency, each with a runbook link.

**Two-node Kubernetes cluster built with Terraform and Ansible**
- Rebuilt the cluster from code in about 20 minutes. Practised an etcd backup and restore.

## Skills
Linux, Git, Docker, GitHub Actions, Terraform, Ansible, Kubernetes, Prometheus, Python, Bash

## Education
BSc Computer Science, University Name, Year

## Experience / Volunteering
Role, Organisation, dates: one line about what you did and the result.
EOF
wc -w cv.md
```

### A job-search tracker as a CSV
Open it in any spreadsheet, and add a row per application.

```bash
cat > job-tracker.csv <<'EOF'
company,role,link,applied,status,next_step,notes
ExampleCo,Junior DevOps Engineer,https://example.com/jobs/1,2026-12-14,applied,follow up 2026-12-21,referred by a community contact
EOF
column -s, -t job-tracker.csv 2>/dev/null || cat job-tracker.csv
```

### A STAR story bank
Write five stories now so you are not inventing them in the interview.

```bash
cat > star-stories.md <<'EOF'
# Story 1: Solved a hard problem
Situation:
Task:
Action (what I did):
Result (with a number or clear outcome):
Learned:

# Story 2: A mistake I fixed
# Story 3: A disagreement
# Story 4: Learned something fast
# Story 5: Led or organised something
EOF
```

### A practice question bank you can drill
This small script asks questions in random order and waits, so you can answer aloud and then read your own notes. Add your own questions.

```python
# drill.py - run: python3 drill.py
import random

QUESTIONS = [
    ("tech", "What happens when you type a URL and press Enter?"),
    ("tech", "What is the difference between a container and a virtual machine?"),
    ("tech", "How would you find why a Kubernetes pod is in CrashLoopBackOff?"),
    ("tech", "What is idempotence and why does it matter in Ansible?"),
    ("behav", "Tell me about a time you made a mistake and how you fixed it."),
    ("behav", "Tell me about a project you are proud of."),
    ("situ", "Production is down and the on-call engineer is unreachable. What do you do?"),
    ("situ", "A deploy passed all tests but errors are rising. What do you do?"),
]

random.shuffle(QUESTIONS)
for kind, q in QUESTIONS:
    print(f"\n[{kind}] {q}")
    input("Answer aloud for 2 minutes, then press Enter for the next question... ")
print("\nDone. Write down the two answers you felt weakest about.")
```

### A README template for a portfolio project
Recruiters often only read this. Fill in every heading.

```bash
cat > README-template.md <<'EOF'
# Project name
One sentence: the problem this solves and for whom.

## Architecture
![diagram](docs/diagram.png)
Short explanation of the parts.

## Run it
    git clone ... && cd ...
    make up

## What I built and what I learned
- The decision I am proudest of and why
- Something that went wrong and how I fixed it
- What I would do with more time

## Security and operations
- How secrets are handled, what is scanned, how it is monitored, how to back up and restore
EOF
```

## Try it
### Lab 1: One project to show
Goal: make one project easy to understand in two minutes.
1. Pick your best project.
2. Add a README with the template, a diagram and a screenshot of the pipeline or dashboard.
3. Ask a friend to read it for two minutes and tell you what it does.

**Verify:** your friend can say the problem, the tools and one result without asking you.

### Lab 2: The CV
Goal: a one-page CV with evidence.
1. Fill in the skeleton using only true facts.
2. Rewrite every project line as action plus result.
3. Save it as plain text or a simple PDF.

**Verify:** it fits one page, every line can be explained, and there are working links.

### Lab 3: Profiles
Goal: a consistent public presence.
1. Write a GitHub profile README and pin your three best repositories.
2. Write a LinkedIn headline and about section that match the CV.
3. Check that no secrets or private data appear in either.

**Verify:** someone who has never met you can describe what you do and want in one sentence.

### Lab 4: Story bank
Goal: five ready behavioural answers.
1. Fill in five STAR stories.
2. Say each aloud in under two minutes.
3. Make sure your own actions take most of the time.

**Verify:** each story ends with a result and a lesson, and you used "I" for your part.

### Lab 5: Mock interview
Goal: practise under mild pressure.
1. Ask a friend or mentor to ask you six questions from the drill script (two technical, two behavioural, two situational).
2. Record yourself or ask for notes.
3. Mark where you rambled, guessed or went silent.

**Verify:** you have a list of three weak answers and a plan to rewrite each.

### Lab 6: The weekly routine
Goal: a search you can keep up.
1. Make the tracker and list 30 target companies.
2. Set a weekly target such as five applications, three messages, one mock interview and one project improvement.
3. Run it for four weeks and review the numbers.

**Verify:** the tracker shows steady activity and you adjusted your approach after the first review.

## Common mistakes
- **A list of tools instead of proof** — it looks like everyone else's → lead with projects and results.
- **Mass-sending one CV** — it ignores what each job asks → tailor the top lines to the posting.
- **Lying or inflating** — you will be asked and found out → be honest about your level and learn the gaps.
- **Silence when you do not know** — it looks like panic → say what you know, how you would find out and what you would try.
- **Only technical prep** — behavioural and situational questions decide many interviews → prepare stories and a method.
- **No questions for them** — it looks like you have no interest → prepare four real questions.
- **Not tracking** — you forget follow-ups and repeat applications → keep the spreadsheet.
- **Waiting for 100% of the requirements** — you never apply → apply when you meet most of them.
- **Publishing secrets in portfolio repos** — it is an instant red flag → scan before you push.

## Security notes
- **Check every public repository for secrets** — a leaked key in a portfolio project can be used by attackers and shows poor habits; scan before you make it public.
- **Do not publish employer or client information** — it can breach contracts, so describe the problem generally.
- **Watch for fake recruiters and job scams** — real employers do not ask for money, bank details or ID numbers before a contract; check the company and the sender's domain.
- **Be careful with take-home tasks** — never run unknown code on your main machine, and use a virtual machine if the task asks you to execute provided files.
- **Limit personal information** on public profiles (home address, phone number, ID numbers).
- **Use unique passwords and two-factor authentication** on job and email accounts.

## Interview questions
**Q:** Tell me about yourself.
**A:** Two sentences on what I do and my background, two on a project I am proud of with its result, one on what I want next and why this role.

**Q:** What happens when you type a URL into a browser?
**A:** DNS resolves the name, routing and ARP find the next hop, TCP connects, TLS secures it, HTTP sends the request, a proxy may forward it and the application answers.

**Q:** Describe a project and your part in it.
**A:** State the problem, the design, my own work, one difficulty and how I solved it, the result and what I would improve.

**Q:** Tell me about a mistake.
**A:** Use STAR: what happened, my responsibility, what I did to fix it and prevent it, the result and what I changed in my habits.

**Q:** Production is down at night and nobody is answering. What do you do?
**A:** Check impact, follow the runbook, escalate to the backup, post an update, mitigate (for example roll back) and write down every step for the review.

**Q:** What do you do when you do not know the answer?
**A:** I say so, explain what I do know that is related, describe how I would find out and ask a clarifying question.

**Q:** Why DevOps?
**A:** I like building things that run reliably and removing manual work, and I enjoy the mix of code, systems and teamwork. Give a real moment from a project that made it clear.

**Q:** How do you stay up to date?
**A:** I build small projects, read release notes and documentation, follow a few trusted sources, and write notes on what I learn.

**Q:** Do you have questions for us?
**A:** Ask about on-call, deployment process, mentoring, the first three months, how incidents are reviewed and what success looks like in the role.

**Q:** What are your salary expectations?
**A:** Give a researched range for the role and location, say it is flexible depending on the whole package, and ask what range they have in mind if the question comes early.

**Q:** How do you present a project you built alone in an interview?
**A:** I explain the problem, the design choices and trade-offs, what went wrong and how I fixed it, and how I know it works, with a repository and a short demo. Specific failures I debugged are more convincing than a list of tools.

**Q:** What belongs on a junior DevOps CV?
**A:** A short summary, skills grouped honestly, two or three projects with measurable outcomes and links, relevant certificates and education. Every line should be something you can discuss in depth.

**Q:** How do you handle a question you do not know the answer to?
**A:** I say what I do know, reason out loud from first principles, say how I would find out and admit the gap. Honesty with a clear method is better than guessing.

**Q:** How do you keep learning once you land the role?
**A:** I keep a small lab, read incident reviews and release notes, write short notes on what I fix, and ask for work slightly beyond my current level.

## Quiz
### What makes a project line on a CV strong?
- [ ] A long list of tools
- [x] An action, the thing built and a concrete result
- [ ] The word "responsible"
- [ ] A skill bar chart
> Evidence of impact is what interviewers remember.

### What does STAR stand for?
- [ ] Skill, Time, Aim, Result
- [x] Situation, Task, Action, Result
- [ ] Study, Test, Apply, Repeat
- [ ] Start, Think, Act, Review
> Spend most of your time on the action and result.

### What should you do when you do not know a technical answer?
- [ ] Guess confidently
- [ ] Stay silent
- [x] Say you do not know, share what you know nearby and explain how you would find out
- [ ] Change the subject
> Honest reasoning builds more trust than a bluff.

### Which is a situational question?
- [ ] What is a subnet?
- [ ] Tell me about a time you led a team
- [x] Production is down and the on-call is unreachable, what do you do?
- [ ] What is your degree?
> Situational questions test your method in a hypothetical case.

### What belongs at the top of a one-page early-career CV after contact details?
- [ ] Hobbies
- [x] A short summary followed by your best projects
- [ ] A photo
- [ ] References
> Projects with results are the strongest evidence for early careers.

### What is a sensible attitude to job requirements lists?
- [ ] Apply only if you meet every line
- [x] Treat them as a wish list and apply when you meet most of them and can learn the rest
- [ ] Ignore them completely
- [ ] Only apply to jobs with no requirements
> Many successful candidates do not tick every box.

### Why track applications in a spreadsheet?
- [ ] It guarantees an offer
- [x] You can follow up on time, avoid duplicates and see what is working
- [ ] Recruiters require it
- [ ] It replaces your CV
> Data lets you adjust the method after a few weeks.

### What is a red flag in a public portfolio repository?
- [ ] A clear README
- [ ] A diagram
- [x] A committed password or API key
- [ ] A screenshot of a dashboard
> Leaked secrets show poor security habits and can be abused.

### What should you ask the interviewer?
- [ ] Nothing
- [x] How on-call, deployments, mentoring and incident reviews work
- [ ] Only about holidays
- [ ] For their personal phone number
> Good questions show interest and reveal the real working conditions.

### How should you treat a request from a "recruiter" for money or ID numbers before a contract?
- [ ] Send it quickly
- [x] Treat it as a likely scam and verify the company independently
- [ ] Send half
- [ ] Post it online
> Legitimate employers do not charge candidates or need ID numbers at the application stage.

## Cheat sheet
| Area | Rule |
|---|---|
| CV | One page, projects first, action plus result, honest |
| Project README | Problem, diagram, run steps, lessons, security notes |
| Technical answer | One-line answer, how it works, example, trade-off |
| Behavioural | STAR, five stories, "I" for your part |
| Situational | Assess, mitigate, communicate, investigate, fix, review |
| Take-home | Read twice, keep simple, document choices, note improvements |
| Search routine | Weekly applications, messages, mock interview, project work |
| Tracker | Company, role, date, status, next step |
| Offers | Read all of it, ask questions, take time, negotiate politely |
| Safety | No secrets in repos, verify recruiters, protect personal data |

## Go deeper
- Your own mentors, your community and alumni networks are the best source of honest feedback.
- GitHub documentation on profile READMEs: https://docs.github.com/en/account-and-profile
- The Pragmatic Programmer, and The Phoenix Project for DevOps culture.
- Roadmap.sh DevOps roadmap for skills mapping: https://roadmap.sh/devops
- Module 26 (On-Call Shift and Final Practical) and Module 46 (Ten Pet Projects) in this course.
