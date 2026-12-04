# Locales

opmio reads locale files from `<settings folder>/locales/<tag>.json`: a JSON object whose keys are the app's
Chinese source strings and whose values are the translation. A missing key falls back to the Chinese source.

To try a file from here, copy it into that folder (Settings → 通用 shows the language switch when more than one
locale is installed). `en.json` is the English locale the app ships as an example.

Rules for contributions:

- Keep every key exactly as it appears in the app source; do not translate the keys.
- Use the same placeholders as the source (`{}`, `{name}` …) and keep them in the same order.
- Do not rename product terms: opmio, Markdown, PNG, SVG, PDF, WebDAV, GitHub, MCP.
- One file per language, named with its BCP 47 tag (`en.json`, `ja.json`, `zh-TW.json`).
