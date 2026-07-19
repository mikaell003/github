# GitSacco & GitPlot

Two viral, embeddable GitHub badges for Kenyan devs.

- **GitSacco** — your GitHub scored 0–99 and assigned a real Nairobi matatu route/sacco.
- **GitPlot** — your GitHub contribution calendar replanted as a growing shamba.

## Run locally

```bash
npm install
node server.js
```

Open http://localhost:3000 — type any GitHub username, both cards render live.

Direct endpoints:
- `http://localhost:3000/api/gitsacco/<username>` — SVG card
- `http://localhost:3000/api/gitplot/<username>` — SVG shamba

## Important: set a GitHub token before deploying

**GitSacco** calls the GitHub REST API (`/users`, `/repos`, `/events`), which is
rate-limited to 60 requests/hour **per IP** when unauthenticated. That's fine
for local testing on your own machine, but on a shared host (or Vercel, where
many functions share a small pool of egress IPs) you'll hit 403s fast.

Fix: create a GitHub [personal access token](https://github.com/settings/tokens)
(no scopes needed, just a plain classic token) and set it as an env var:

```bash
export GITHUB_TOKEN=ghp_xxxxxxxxxxxx   # local
```

On Vercel: Project Settings → Environment Variables → add `GITHUB_TOKEN`.
This bumps you to 5,000 requests/hour and the 403s disappear.

**GitPlot** does *not* need a token — it reads GitHub's public, logged-out
contribution calendar page (`github.com/users/<username>/contributions`),
which has no rate limit tied to auth.

## Deploy to Vercel

```bash
npm install -g vercel
vercel
```

The `api/gitsacco/[username].js` and `api/gitplot/[username].js` files are
auto-detected as serverless functions. `public/index.html` is served as the
static landing page. Set `GITHUB_TOKEN` in the Vercel dashboard before going
live (see above).

## How the scoring works (GitSacco)

Four categories, each log-scaled 0–100 so no single stat (e.g. a viral repo
with 10k stars) blows out the whole card:

| Category | Signal |
|---|---|
| Msee wa Msimu | Push events in the last ~90 days (consistency) |
| Utility | Distinct languages × repo count (diversity) |
| Fare Collection | Followers + forks (reach) |
| Roadworthy | Total stars across owned repos (quality proxy) |

Route/sacco assignment is a deterministic hash of the username against a
fixed list of ~15 real Nairobi routes — same username always lands on the
same route, so people can compare/flex.

## How the growth mapping works (GitPlot)

GitHub's contribution calendar already buckets each day into an intensity
level 0–4. GitPlot maps that directly to crop stages:

| Level | Meaning |
|---|---|
| 0 | Bare soil |
| 1 | Seedling |
| 2 | Growing |
| 3 | Mature |
| 4 | Full harvest |

A 30+ day longest streak earns a harvest badge in the footer.

## Known limitation in this build environment

While building this, the sandbox's shared outbound IP was already
rate-limited by GitHub's REST API, so GitSacco couldn't be live-tested
end-to-end here (confirmed working with mocked data instead — see
`sample-gitsacco.svg`). GitPlot has no such limitation and was tested
live against a real profile (see `sample-gitplot.svg`, generated from
`torvalds`'s real contribution history). Once you add a `GITHUB_TOKEN`
on your own machine or Vercel deployment, GitSacco will work the same way.

## Next steps once you deploy

1. Point `gitkenya.dev` (or whatever domain) at the Vercel deployment.
2. Update the embed snippets in `public/index.html` from `gitkenya.dev` to
   your real domain.
3. Seed it — generate cards for 15–20 known Kenyan devs on X/Twitter and
   reply with their card. The embed-in-README loop does the rest.
