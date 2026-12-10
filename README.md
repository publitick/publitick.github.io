# PUBLIēTIKA website

https://publitick.github.io/ — static HTML/CSS on GitHub Pages. Preview with `./serve.sh` (port 8099).

- **Languages:** Spanish at `/`, English at `en/`, French at `fr/`. Change all three together.
- **GEO:** each page has an `index.md` twin, listed in `llms.txt`. Update the `.md` when page text changes.
- **Version:** bump `<meta name="version">` on all three pages for meaningful changes.
- **Tests:** `npm test` runs the functional tests (Playwright, desktop and phone). Run them before each push.
