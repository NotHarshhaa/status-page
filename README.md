# Status page

Uptime, speed, incidents and deployments for harshhaareddy.com and its sites. Made for [status.harshhaareddy.com](https://status.harshhaareddy.com).

## How it works

1. A GitHub Actions workflow (`.github/workflows/monitor.yml`) checks every site about every 10 minutes, and after every push to `main`. A small Cloudflare Worker (`scheduler/`) starts it on time, because GitHub skips most scheduled runs. A site counts as down after three failed tries.
2. It saves the results to `history.json` on the `data` branch, which always holds a single commit. There is no database.
3. The page reads that file, and also checks every site live when someone opens it.

The repository must be public: the page reads `history.json` without a key, and GitHub Actions minutes are free for public repositories.

Deployments come from the records Vercel leaves on each site's public GitHub repository.

## Set up the scheduler

GitHub's own schedule stays on as a backup, but on its own it ran the monitor only 1 to 5 times a day. The Worker fits Cloudflare's free plan.

1. Create a free [Cloudflare account](https://dash.cloudflare.com/sign-up).
2. Create a [fine-grained GitHub token](https://github.com/settings/personal-access-tokens/new). Under **Only select repositories**, choose `status-page`. Under **Repository permissions**, set **Actions** to **Read and write**.
3. Sign in, deploy the Worker, then paste the token when the last command asks for it:

```sh
npx wrangler@4 login
npx wrangler@4 deploy --config scheduler/wrangler.jsonc
npx wrangler@4 secret put GITHUB_TOKEN --config scheduler/wrangler.jsonc
```

New **Monitor** runs marked `workflow_dispatch` should then appear in the **Actions** tab every 10 minutes. The first can take up to half an hour.

If the page says the monitor has not run for a while:

- Look at the Worker's logs in Cloudflare. `GitHub answered 401` means the token has expired: create a new one and run the last command again.
- Open the **Actions** tab. GitHub pauses workflows that have a schedule after 60 days without activity in a public repository, and the Worker cannot start a paused workflow. Turn it back on there.

## Addresses

| Address | What it gives |
| --- | --- |
| `/` | Every site at a glance |
| `/blog` | One site: uptime, load time, incidents and deployments |
| `/history` | Every recorded incident by month, for all sites or one |
| `/feed.xml` | Incidents as a feed, for a feed reader or a chat app |
| `/api/status` | The recorded results as JSON |
| `/badge/blog` | A badge for a README |

On the front page, **Alert me** shows a browser notification when a site goes down or comes back, for as long as the page stays open in a tab.

## Run it

```sh
npm install
npm run check                            # checks every site once and writes history.json
HISTORY_FILE=history.json npm run dev    # PowerShell: $env:HISTORY_FILE='history.json'; npm run dev
```

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

## Add a site

Add it to `src/lib/sites.ts`. The monitor and the page both read that list. The site shows its live state at once, and its charts fill in from the monitor's next run.
