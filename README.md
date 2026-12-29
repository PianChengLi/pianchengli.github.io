# 李駢成的電子名片

純靜態網站：一頁列出五個平台，點下去播 1.5 秒動畫，再打開 App。`site/` 是上線內容，`art/` 是背景與字型的製作腳本，`tests/check.py` 是上線前檢查。

- 網址：`https://pianchengli.github.io/social`，首頁 `https://pianchengli.github.io/` 目前是同一頁（`site/social/index.html` 是指到 `site/index.html` 的連結）。之後的作品放其他路徑，例如 `/drone`。
- `site/index.html`：帳號設定、版面、點按與跳轉。`site/fx2.js`：封面與五個動畫的畫面。
- 目前用到的背景只有 `s6.js`（封面）和 `s1.js`（Instagram）。`fx.js`、`s0.js`、`s2.js` 到 `s5.js` 是舊版七頁滑動用的，網頁不會載入。
- iPhone 只承認點擊後 1 秒內的計時器，所以點下去要立刻用 `fetch` 接力到動畫播完（`index.html` 的 `hold`），不要改成先等計時器，否則會變成開網頁版。

- 換帳號或網址：改 `site/index.html` 裡的 `S`，並同步改 `<noscript>` 與 `tests/check.py` 的 `LINKS`。
- 改名字：改 `index.html` 裡所有的「李駢成」（標題、分享預覽、`<h1>`、`<noscript>`、文字遮罩），再執行 `python art/fonts.py <英文字型> <中文字型> 新名字`。
- 改背景：改 `art/scenes.py`，執行 `python art/scenes.py <場景> full`，再執行 `python art/pack.py`。
- 上線前：`python tests/check.py`，結尾要是 `ALL PASS`。可以用 `--part 1`、`--part 2`… 分段同時跑。

字型授權見 `site/FONT-LICENSE.txt`。
