# Visit counter

Shows how many people open the hub, which lessons they read, and which app sent them. It uses [GoatCounter](https://www.goatcounter.com), which sets no cookies. It is **off** until a site code is added.

## Switch it on
1. Create a GoatCounter account and pick a site code, for example `digitalstudyhub`.
2. Put the code in `assets/config.js` as `counter: 'digitalstudyhub'`.
3. In `README.md`, change "no tracking" to "no cookies. Page visits are counted anonymously." in the same push, so the promise stays true.
4. Push. The numbers appear at `https://<code>.goatcounter.com`.

## Links to share
Add `?from=` and the app's name before the `#`. The counter shows it as the source.

| Where | Link |
|---|---|
| TikTok bio | `https://thesavvybyjude.github.io/devops-study-hub/?from=tiktok` |
| Instagram bio | `https://thesavvybyjude.github.io/devops-study-hub/?from=instagram` |
| YouTube description, one lesson | `https://thesavvybyjude.github.io/devops-study-hub/?from=youtube#linux/permissions` |
| Telegram post, one lesson | `https://thesavvybyjude.github.io/devops-study-hub/?from=telegram#linux/permissions` |

## What is sent
The page opened, its title, and the source of the first page in a visit. Certificate links hold a learner's name, so only the word `verify` is sent for them. Local previews and automated tests are never counted.
