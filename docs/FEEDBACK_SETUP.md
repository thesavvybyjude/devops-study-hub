# Feedback and monitoring

## Works out of the box (no setup)
- Every lesson ends with **Was this helpful?** 👍 / 👎, plus links to report a problem, suggest an improvement, flag wrong or outdated content, and edit the lesson on GitHub. Each opens a **prefilled GitHub issue** (labels `bug`, `suggestion`, `content-error`), so everything is logged in the repo.
- If a script, data file, animation or diagram fails, a toast offers to report it with the page, browser and error attached. The last 30 errors are also kept in the visitor's browser (`localStorage` key `dsh-errors`).
- A scheduled workflow (`.github/workflows/health.yml`) opens a random sample of pages on the live site every 6 hours. If any fail it opens a `site-down` issue, and closes it when the site recovers.

## Optional: anonymous vote counts and error reports (about 10 minutes, free)
GitHub issues need a GitHub account. To also collect anonymous 👍/👎 counts and error reports from everyone:

1. Create a free Cloudflare account, then **Workers & Pages → Create → Worker**. Paste in `worker/feedback-worker.js`.
2. **KV**: create a namespace called `FEEDBACK` and bind it to the worker with the variable name `FEEDBACK`.
3. Add a secret `ADMIN_KEY` (a long random string) and a variable `ALLOWED_ORIGIN` = `https://thesavvybyjude.github.io`.
4. Deploy, then put the worker's URL in `assets/config.js` as `endpoint` and push.
5. Read your stats at `https://<your-worker>.workers.dev/stats?key=<ADMIN_KEY>`: totals, the pages with the most 👎, the best pages, recent errors and notes.

### What is collected
Page route, 👍/👎, any note the visitor chose to type, error text, browser family and screen width. No cookies, no IP stored, no user ID. At most 8 events per page load. Reports are sent only from the live site, never from local previews. If you set this up, say so in the README.

### Acting on it
- Pages with many 👎: rewrite first. They are your weakest lessons.
- Repeated `script-error`, `load-fail`, `diagram` or `motion` errors: a real bug. Open an issue, fix, push; the automated checks deploy it.
- `content-error` issues: a wrong command costs trust fastest. Fix these within a day.
