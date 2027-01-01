# cici

A beautifully simple, git-backed blog & memo app. Write Markdown, keep everything in
your own Git repo, serve it anywhere. Inspired by [tinymind](https://github.com/mazzzystar/tinymind);
live at [blog.minghe.me](https://blog.minghe.me).

**cici is pure tooling.** Your content — posts, memos, config — lives in *your* repo or
folder. You install cici (`npm i cici` / `npx cici`) and point it at that content. This
repo ships only the app plus a tiny `sample-content/` demo used for local dev and tests.

## Content layout

Your content lives under a **`data/`** folder — in a Git repo this sits at the repo root,
and it's exactly what a deploy serves:

```
data/
  blog/            # one <slug>.md per post (front-matter + Markdown)
  memos.json       # short-form memos
  cici.json       # title, author, social links, analytics (optional)
  highlights/      # one <slug>.json per post (optional)
  likes.json       # like counts (optional)
  assets/          # images uploaded from the editor (local mode)
```

## Use it locally

Run cici against a local folder or a GitHub repo — no clone, no build:

```bash
# Serve AND edit local content (open /editor to write; changes save to disk).
# --dir points at the folder that contains blog/ — in a content repo that's data/:
npx cici --dir ./data

# Serve a GitHub content repo (reads its data/ automatically, read-only)
npx cici --repo owner/name

# ...with a token, edit it too (commits back to the repo)
npx cici --repo owner/name --token ghp_xxx --port 4000
```

Options: `--port, -p` (default 3000), `--host` (default 127.0.0.1). Run `npx cici --help`.

## Deploy on Vercel

Your **content repo** is the thing you deploy — it just depends on cici. No app source,
no fork of this repo.

**1.** In your content repo, add `package.json`:

```json
{
  "private": true,
  "scripts": { "build": "cici build" },
  "dependencies": { "cici": "^0.10.0" }
}
```

**2.** Add `vercel.json` (so Vercel serves cici's output instead of running its own Next build):

```json
{ "framework": null, "buildCommand": "cici build" }
```

`cici build` emits Vercel's Build Output API (`.vercel/output/`) — cici's prebuilt server
as one function plus static assets. Vercel serves it directly.

**3.** Set environment variables on the Vercel project:

| Var | Value |
|-----|-------|
| `CICI_REPO` | `owner/name` of your content repo |
| `GITHUB_ID` / `GITHUB_SECRET` | a [GitHub OAuth app](https://github.com/settings/developers) (callback `<site>/api/auth/callback/github`) — `/editor` sign-in |
| `NEXTAUTH_SECRET` | any random string (signs the session) |
| `NEXTAUTH_URL` | your site URL, e.g. `https://blog.example.com` |

Use a **public** content repo for a hosted deploy: cici reads it anonymously (no token),
`/editor` requires GitHub sign-in, and only the **repo owner** can publish — everyone else
just reads.

> **Don't set `CICI_TOKEN` on a hosted deploy.** cici ≥ 0.6.0 ignores it in OAuth mode —
> a shared server token would otherwise authorize *every* visitor to write via `/editor`.
> `CICI_TOKEN` is only for the localhost CLI (`npx cici --repo … --token …`) on your own
> machine; that's also where a **private** content repo is edited.

Deploy. cici reads your content from `CICI_REPO` at request time, so edits (via `/editor`
or a `git push`) show up without a redeploy.

> Prefer a plain Node host (Railway / Render / Fly / a VPS / Docker)? Skip `cici build`
> and run `cici start` with the same `CICI_*` env — it boots the server directly.

## Editing

Open `/editor` to write posts and memos. In `--dir` mode it writes to disk; on the localhost
CLI a `--token` commits back to the repo. On a hosted deploy, `/editor` requires GitHub
sign-in and only the repo owner can commit (see the deploy note about `CICI_TOKEN` above).

Photos and screenshots added in the editor are shrunk in the browser before they are
uploaded: at most 2048 pixels wide, JPEG for photos and WebP for PNGs (a smaller PNG in
Safari, which cannot write WebP). Other formats (GIF, SVG, WebP) are stored as they are.

## Analytics (Umami)

cici has built-in support for [Umami](https://umami.is) — privacy-focused analytics with
no cookies and no GDPR banner needed.

**Enable in `data/cici.json`** (your content repo):

```json
{
  "analytics": {
    "enabled": true,
    "umamiWebsiteId": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
  }
}
```

That's it — works on Vercel and locally. For the CLI, you can also pass it inline:

```bash
npx cici --dir ./data --umami-site xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
```

The CLI flag overrides `cici.json`. Self-hosted Umami? Add `"umamiScriptUrl"`.

## Language

cici's own labels (the tab titles, the editor) are in English. Set `locale` in `cici.json`
to change that for the whole site:

```json
{ "locale": "zh" }
```

Available: `en`, `zh`, `zh-TW`, `zh-HK`, `ja`, `ko`, `fr`, `de`, `es`, `pt`, `ru`, `ar`, `hi`,
`it`, `nl`, `tr`, `pl`, `vi`, `th`, `id`.

## Caching

The home page, `/blog`, `/memos` and each post are the same for every visitor, and are sent
with `Cache-Control: s-maxage=60, stale-while-revalidate=604740`. A CDN in front of cici
(Vercel's, without any setup) answers from its copy, and refreshes it in the background
once it is a minute old. So a page can show the old version for a minute after an edit, and
once more on the first view after that. A change pushed to the content repository with git
can take five more minutes, which is how long cici keeps what it reads from GitHub.

The owner's controls, the owner's current post list and drafts load in the browser after
sign-in. A draft is only served at `/blog/<id>/draft`.

Feeds, the sitemap and canonical links are built from `NEXTAUTH_URL`, or on Vercel from the
project's production domain. On another host, set `NEXTAUTH_URL` to the site's public URL.

> **Migrating from `site-config.json`?** Rename it to `cici.json`. Both names are
> supported, but `cici.json` is preferred.

## Develop cici itself

```bash
git clone https://github.com/metrue/cici.git
cd cici && npm install && npm run dev   # serves the bundled sample-content/
npm test
```

### Architecture

- **Runtime layer** (`lib/runtime/`): a `ContentProvider` interface with `LocalProvider`
  and `GitHubProvider`; `getProvider()` picks one from `CICI_DIR` / `CICI_REPO` env.
- **Render layer** (`app/`, `components/`): depends only on `getProvider()` — never on
  `fs` or Octokit directly.
- **CLI** (`bin/cici.js`): `--dir` / `--repo` (serve), `build` (Vercel Build Output), `start` (boot from env).

## Documentation

**[→ The Complete cici Guide](/blog/cofe)** — setup, customization, GraphQL API, deployment, and tips.
