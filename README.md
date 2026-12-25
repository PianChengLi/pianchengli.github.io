# 李駢成的電子名片

純靜態網站。`site/` 是上線內容，`art/` 是背景與字型的製作腳本，`tests/check.py` 是上線前檢查。

- 換帳號或網址：改 `site/index.html` 裡的 `S`，並同步改 `<noscript>` 與 `tests/check.py` 的 `LINKS`。
- 改名字：改 `S` 第一行與 `<title>`、`og:title`，再執行 `python art/fonts.py <英文字型> <中文字型> 新名字`。
- 改背景：改 `art/scenes.py`，執行 `python art/scenes.py <場景> full`，再執行 `python art/pack.py`。
- 上線前：`python tests/check.py`，結尾要是 `ALL PASS`。

字型授權見 `site/FONT-LICENSE.txt`。
