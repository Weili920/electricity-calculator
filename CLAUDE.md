# 電費試算（electricity-calculator）

算住家電費：台電累進電價（夏月、非夏月分開）、和簡易型時間電價（二段式、三段式）比較哪個划算，加上家電耗電估算。功能與規則見 [docs/PLAN.md](docs/PLAN.md)。共用規則在上層的 `CLAUDE.md`，並行開發規則在 `../.automation/README.md`；這裡只寫本專案的結構和例外。

## 結構
- `src/main.cpp`：視窗、WebView2、設定（`set:<key>=<value>`）、剪貼簿（`copy:`）、存頁面抓到的新電價（`rules:` → `rules.json`）；頁面訊息一律 `Defer` 後在 `OnPage` 處理。從 salary-calculator 改來
- `src/core.h`：settings.txt（`lang`、`inputs`、`apps`）和 JSON，`tests/core_test.cpp` 測。`inputs` 是頁面 5 個數字（順序在 ui.html 的 `INPUTS`），`apps` 是 `type:watts:hours:days;…`；C++ 只檢查字元
- `src/ui.html`：整個介面。純函式區 `// ---------- core (pure: no DOM) ----------` 到 `// ---------- page ----------`，`tests/core.test.js` 測（別改這兩行）
  - `tieredMonth`（累進）、`periodShares` + `touMonth`（時間電價）、`plans`（三個方案的一期和全年）、`appCost`（家電的邊際電費）
  - 一律先算「一個月」：兩個月一期時每段度數加倍，等於一個月的兩倍，所以帳單 = 月 × 期數
  - 時間電價的時段比例用 `PROFILES`（平日每小時的相對用電）推估；週末和假日全算離峰
  - 新增家電種類：加在 `APPLIANCES`，`WORDS` 要有 `a_<種類>`（兩種語言）
- `rules.json`：台電電價，`tariffs` 每筆有 `from`（生效日）。程式用「已生效的最新一筆」，所以調價可以先 commit。改完要 `node tools/sync-rules.mjs --write`，並更新 `updated`
  - 頁面啟動時從 GitHub main 分支抓這個檔，比內建和上次存的新就用：調價只要 commit，不用發新版 exe
  - 格式要改（不相容）就把 `schema` 和頁面的 `RULES_SCHEMA` 一起加一
- 資料在 `%LOCALAPPDATA%\ElectricityCalculator`：`settings.txt`、`rules.json`、`window.bin`、`EBWebView\`

## 電價來源
- 台電「電價表」頁（`taipower.com.tw/2289/2290/46940/simpleList`）的「調整電價公告」PDF：curl 抓得到，用 node 的 zlib 解開 PDF 的 Flate 串流、照 ToUnicode 對應出文字再找數字。簡要電價表 PDF 的文字這樣抽不出來，改看公告 PDF
- 電價費率審議會每年約 3–4 月、9–10 月開會（2026-12-16 決議凍漲到 2027 年 3 月底）；有調整就在 `tariffs` 加一筆新的 `from`

## 建置與驗證
- 建置 → `out\electricity-calculator.exe`（約 260 KB）；視窗類別 `Weili920.ElectricityCalculator`
- 測試：`node tests/core.test.js`、`build.ps1 -Test`
- 實際 exe 測試：`--data <暫存資料夾>`、`--rules-url http://127.0.0.1:<port>/rules.json`、遠端除錯；做法和陷阱同 leave-planner 的 CLAUDE.md
  - 家電表的輸入框用 `change` 事件（不是 `input`），每格有 `data-app="<列>:<欄位>"`

## 慣例
- 介面語言：英文和繁體中文（預設跟隨 Windows 慣用語言清單第一個，可切換）。頁面的字放 `WORDS`（兩種語言鍵要一致），HTML 用 `data-t`；main.cpp 自己說的字放 `Words`（`kEnglish`／`kChinese`）
- 這是試算：介面和 README 都要保留「實際以電費單為準」的提醒
