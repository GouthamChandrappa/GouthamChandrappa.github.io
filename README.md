# gouthamchandrappa.github.io

My portfolio. A small static site with no framework and no dependencies.

## Edit the content

All text lives in `content/`. Push to `main` and the site rebuilds itself.

| To change | Edit |
|---|---|
| Intro, experience, education, skills, awards | `content/profile.json` |
| LinkedIn or resume link | `linkedin` and `resumeUrl` in `content/profile.json` (hidden while empty) |
| A project | `content/projects/<name>.json` |
| Project order | `projectOrder` in `content/profile.json` |

### Fill in a metric

Each project lists its metrics under `results`. An empty one looks like this:

```json
{ "value": "", "label": "recall on the held-out set" }
```

Put a number in `value` and it appears on the page. Empty metrics are never shown to visitors.

## Preview

```sh
node build.mjs --serve            # http://localhost:4173, as visitors see it
node build.mjs --drafts --serve   # also shows empty metrics as boxes to fill in
```

## Credits

Typeface: [Mona Sans](https://github.com/github/mona-sans), SIL Open Font License.
