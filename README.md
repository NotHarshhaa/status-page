# Status page

Uptime, speed, incidents and deployments for harshhaareddy.com and its sites. Made for [status.harshhaareddy.com](https://status.harshhaareddy.com).

## How it works

1. A GitHub Actions workflow (`.github/workflows/monitor.yml`) checks every site about every 10 minutes, and after every push to `main`. A site counts as down after three failed tries.
2. It saves the results to `history.json` on the `data` branch, which always holds a single commit. There is no database.
3. The page reads that file, and also checks every site live when someone opens it.

The repository must be public: the page reads `history.json` without a key, and GitHub Actions minutes are free for public repositories.

Deployments come from the records Vercel leaves on each site's public GitHub repository.

GitHub pauses scheduled workflows in a public repository after 60 days without activity. If the page says the monitor has not run for a while, open the **Actions** tab and turn it back on.

## Addresses

| Address | What it gives |
| --- | --- |
| `/` | Every site at a glance |
| `/blog` | One site: uptime, load time, incidents and deployments |
| `/feed.xml` | Incidents as a feed, for a feed reader or a chat app |
| `/api/status` | The recorded results as JSON |
| `/badge/blog` | A badge for a README |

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

Add it to `src/lib/sites.ts`. The monitor and the page both read that list.
