# AGENTS.md

Project notes for coding agents. The full notes (in Traditional Chinese) are in [CLAUDE.md](CLAUDE.md);
the shared rules for every project here are in the parent folder's `CLAUDE.md`, and the rules for
parallel Codex/Claude work in `../.automation/README.md`.

- A C++ Win32 + WebView2 app: `build.ps1` -> `out\electricity-calculator.exe`; `build.ps1 -Test` runs `tests/core_test.cpp`.
- `src/ui.html` is the whole window; its pure section (`tieredMonth`, `periodShares`, `touMonth`,
  `plans`, `appCost`) is tested by `node tests/core.test.js`.
- Everything is priced a month at a time; a two-month bill doubles every tier, so it is two months.
- `rules.json` holds Taipower's tariffs, each with the date it takes effect (`from`); the app uses
  the latest one in force. After editing it, bump `updated` and run `node tools/sync-rules.mjs --write`
  (the tests fail if `BUILTIN_RULES` differs). The app fetches it from this repo's main branch and
  uses it when newer, so a price change ships with a commit.
- New appliance kinds go in `APPLIANCES` with an `a_<kind>` word in both languages.
- Every word is in `WORDS.en` and `WORDS['zh-TW']` (page) and `kEnglish` / `kChinese` (main.cpp).
- UI language: English and Traditional Chinese, following Windows, switchable.
- Real-exe tests: `--data <folder>` (Copy writes `copied.txt`), `--rules-url <url>`, remote debugging.
