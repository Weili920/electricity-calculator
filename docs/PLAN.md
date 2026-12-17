# electricity-calculator — plan

Electricity Calculator (電費試算) is a small Windows app that prices a Taiwanese home's electricity
use on Taipower's standard tiered rate (表燈非時間電價，住宅用) and on its simple time-of-use rates
(簡易型時間電價, two-period and three-period), and shows what appliances cost. The rates come from
`rules.json`, built in and updated from this repo.

## v0.1 (2026-12-17)

### Window
- Opens centered at 1100×780 CSS px the first time, then where it was last closed (maximized
  too). Minimum 860×560. Starting it again shows the running copy's window.
- Browser behavior is off: no browser shortcut keys (F5, Ctrl+R/P/F/G/U) or zoom, no DevTools,
  dropped files are ignored, links never navigate the window, only text fields get a context
  menu.
- The top bar: the language.

### Inputs (left)
- Use: kWh a month in summer (June to September, default 400) and in other months (default 300),
  0 to 99,999; bills every two months (default) or every month.
- Habits (for time-of-use): weekdays "out in the daytime", "home in the daytime" or "mostly at
  night", and the share used on weekends and holidays (0–100%, default 29%, about 2 days in 7).
  Under them, the resulting peak shares.
- Amounts accept commas, "度", "kWh" or "%"; a field that isn't a number keeps the last good
  value. Everything recalculates as you type and is saved 0.4 s after the last change.

### The standard rate
- A month: each tier's price on the kWh inside it (120, 330, 500, 700, 1,000 and above; summer
  and other prices apart). A two-month bill is two months' worth, every tier doubled.
- The card: a summer bill, another bill (with their kWh), the year (4 summer months and 8 others)
  and the average price a kWh. Totals are rounded to whole dollars.
- "How a summer bill adds up": each tier's kWh × price and amount, for the bill period.

### Standard or time-of-use?
- Weekday use by hour comes from the habit (relative weights a hour: out in the daytime 1.2 at
  night, 1 in the morning, 0.4 in the day, 1.6 in the evening; home 1, 1.2, 1.4; mostly at night
  2.5 from midnight to 6, then 0.8, 0.5, 1). Weekends and holidays are all off-peak.
- Each plan a month: the basic charge (75) + kWh × each period's share × its price + 1.04 a kWh
  above 2,000 kWh a month. The table: a summer bill, another bill and a year for the standard
  rate and both time-of-use plans; the cheapest is green, and the top shows what it saves.
- A note on the basic charge and the 2,000 kWh surcharge, and that switching needs an
  application to Taipower.
- "Time-of-use hours and prices": every period's price and hours, summer and other months.

### Appliances
- Rows of appliance (14 kinds with typical watts and hours, "Other" for anything), watts, hours a
  day, days a month (30): kWh a month, and what it adds to a summer and another month's bill on
  the standard rate at the kWh entered (the bill with it less the bill without it). Changing the
  kind sets its typical watts and hours. Up to 30 rows; × removes one. The total kWh.

### Copy
- The whole estimate as text: the use, each plan's bills and year, the cheapest, and the
  appliances.

### The rates
- `rules.json` in the repo: `schema` (1), `updated` (YYYY-MM-DD), `source`, and `tariffs`, each
  with `from` (YYYY-MM-DD), `summerMonths`, `tiered` ([[cap, summer, other] …, [null, summer,
  other]]), `tou2` and `tou3` ({`base`, `over` [kWh, extra], `price` {peak, semi, off: [summer,
  other]}, `hours` {summer, nonSummer: {period: [[from, to] …]}}}; hours not listed are
  off-peak).
- The tariff used is the latest whose `from` has come, so a price change can be published before
  it starts.
- 2025-10-01 (Taipower's announcement of 2025-09-30; kept unchanged by the rate review of
  2026-12-16 until at least March 2027): tiered 1.78 / 2.55 (2.26) / 3.80 (3.13) / 5.14 (4.24) /
  6.44 (5.27) / 8.86 (7.03); two-period peak 5.16 (4.93), off-peak 2.06 (1.99); three-period peak
  7.13 (summer 16–22), half-peak 4.69 (4.48), off-peak 2.06 (1.99); basic charge 75 a month;
  1.04 more above 2,000 kWh.
- `node tools/sync-rules.mjs --write` copies rules.json into `src/ui.html` (`BUILTIN_RULES`); the
  tests fail if they differ. Bump `updated` with every change.
- At start the page takes the newest of the built-in rules and the copy saved last time, then
  fetches `https://raw.githubusercontent.com/Weili920/electricity-calculator/main/rules.json`.
  Newer rules (later `updated`, or the same day with more tariffs) are used at once and saved.
  Rules with a higher `schema` are never used.
- The footer: the version, the tariff's start date, the rules' date and the update status, and a
  note that this is an estimate.

### Language
- Same as Windows (the first of the preferred languages: Traditional Chinese for
  zh-Hant/TW/HK/MO, else English), English or 繁體中文, chosen at the top right.

### Files
- `%LOCALAPPDATA%\ElectricityCalculator`: `settings.txt` (`lang`, `inputs`: the 5 numbers in
  the page's order, `apps`: `type:watts:hours:days;…`), `rules.json` (the latest fetched),
  `window.bin` (the window's place) and WebView2's cache. Nothing is written next to the exe.
- `--data <folder>` (for tests): everything goes there instead, Copy writes `copied.txt` rather
  than the clipboard, and it runs alongside a normal copy. With it, `--rules-url <url>` fetches the
  rules from there instead of GitHub.

### Page ↔ app messages
- Page to app (strings): `ready`, `lang:<auto|en|zh-TW>`, `set:<inputs|apps>=<value>`,
  `rules:<rules.json text>` (newer rules the page fetched and checked), `copy:<text>`, `quit`.
- App to page (JSON, field `t`): `boot` (`ui` the language in use, `version`, `settings`
  {lang, inputs, apps}, `rules` the saved rules.json text or "", `rulesUrl` from `--rules-url`
  or "", `test` true under `--data`), `toast` (`key`: `copyFail`).
