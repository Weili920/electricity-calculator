# electricity-calculator

A small Windows app that works out a Taiwanese home's electricity bill and compares Taipower's
standard tiered rate with its simple time-of-use rates. The interface is in English or
Traditional Chinese (電費試算), following Windows.

- **One exe, nothing installed.** About 260 KB, using the WebView2 that ships with Windows 11. The
  rates are built in, so it works offline.
- **The standard rate, tier by tier.** Summer (June to September) and other months apart, for
  one-month or two-month bills, with the year's total and the average price a kWh.
- **Standard or time-of-use?** The same use priced on the two-period and three-period
  time-of-use rates, spread over the day by your habits, with the cheapest plan and what it saves
  a year.
- **What appliances use.** Watts × hours a day × days a month for each appliance, and what it
  adds to your bill in summer and in other months.
- **Taipower's current rates.** The tariff of 1 October 2025 (frozen at least until March 2027).
  New rates are picked up from this repo's `rules.json` when the app is online; the exe doesn't
  need an update.

## Use

1. Download `electricity-calculator.exe` from [Releases](../../releases) and run it.
2. Fill in your use a month in summer and in other months: the kWh on your bill, halved for a
   two-month bill. Choose whether you get a bill every month or every two months.
3. For the time-of-use comparison, choose when you use electricity on weekdays (out in the
   daytime, home in the daytime, mostly at night) and how much of it is on weekends.
4. Add appliances to see what each one costs. **Copy** puts the whole estimate on the clipboard.

It is an estimate for a home on low voltage. Time-of-use prices depend on when you really use
electricity, which the habits only approximate.

Windows SmartScreen may warn about an unknown publisher the first time, because the exe isn't
signed. Click "More info", then "Run anyway".

Your inputs and the latest rates are kept in `%LOCALAPPDATA%\ElectricityCalculator`. To
uninstall, delete the exe and that folder.

**Requirements:** Windows 10 or 11 (x64) with the
[Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/).
Windows 11 already has it.

## How it works

`rules.json` holds Taipower's tariffs: the tiered prices, and each time-of-use plan's prices and
hours, with the date each takes effect. A copy is built into the page; when the app starts it
fetches the file from this repo and uses it if it is newer, so new rates only need a commit here.
See [docs/PLAN.md](docs/PLAN.md) for the details.

## Build

You need Visual Studio 2022 or later, or just the Build Tools, with the
**Desktop development with C++** workload. Then run:

```powershell
powershell -ExecutionPolicy Bypass -File build.ps1        # out\electricity-calculator.exe
powershell -ExecutionPolicy Bypass -File build.ps1 -Test  # tests of src\core.h
node tests/core.test.js                                   # tests of the calculations
node tools/sync-rules.mjs --write                         # copy rules.json into src\ui.html
```

The script downloads the WebView2 SDK from nuget.org into `third_party\` the first time. The icon
is drawn by `tools\make-icon.ps1`.

## Disclaimer

This is an unofficial tool, not made or endorsed by Taiwan Power Company. The results are
estimates; your bill is what Taipower charges.
