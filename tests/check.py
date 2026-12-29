"""上線前檢查。
用法：
  python tests/check.py                                   檢查本機的 site/
  python tests/check.py --url https://pianchengli.github.io/   檢查已上線的網站
  加 --part 1,3 只跑其中幾段（可同時開好幾個一起跑，比較快）；上線前每一段都要跑過
  加 --shots 會把封面與五個動畫的截圖存到 tests/shots/
需要：pip install playwright，再執行 playwright install chromium
全部通過時結尾是 ALL PASS，程式回傳 0。
"""
import argparse, functools, http.server, os, re, sys, threading, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LINKS = {'Instagram': 'https://www.instagram.com/cheng__71/', 'LINE': 'https://line.me/ti/p/IiLP6eFXLE',
         'GitHub': 'https://github.com/PianChengLi', 'Threads': 'https://www.threads.com/@cheng__71',
         'Facebook': 'https://www.facebook.com/li.pian.cheng'}
SIZES = {'phone': (390, 780), 'inapp': (390, 664), 'small': (375, 590), 'tiny': (320, 568), 'landscape': (780, 390), 'desktop': (1280, 760)}
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox']
PARTS = '1234567'
LIST_OK = "getComputedStyle(all).visibility=='visible'&&!all.inert&&!again.className"
bad = []


def ok(name, cond, detail=''):
    print(('PASS ' if cond else 'FAIL ') + name + ('' if cond else f'  -> {detail}'), flush=True)
    if not cond: bad.append(name)


def serve():
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT + '/site'))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{s.server_port}/'


def main():
    a = argparse.ArgumentParser(); a.add_argument('--url'); a.add_argument('--part', default=','.join(PARTS)); a.add_argument('--shots', action='store_true'); a = a.parse_args()
    url = a.url or serve(); host = re.match(r'https?://[^/]+', url).group(0); part = a.part.split(',')
    assert part and all(x in PARTS for x in part), part
    with sync_playwright() as p:
        b = p.chromium.launch(args=GL, executable_path=os.environ.get('CHROME') or None)

        # 跳出去的網址一律攔下來，不會真的連到外面。stay：像打開 App 那樣，網頁留在原地
        def page(size='phone', stay=True, wait=2500, init='', **kw):
            c = b.new_context(viewport=dict(zip(('width', 'height'), SIZES[size] if isinstance(size, str) else size)), device_scale_factor=1, **kw)
            log = dict(err=[], third=[], nav=[], size=0, n=0)

            def out(r):
                q = r.request
                if q.is_navigation_request(): log['nav'].append((q.url, time.time()))
                else: log['third'].append(q.url)
                r.fulfill(status=204) if stay else r.fulfill(body='<h1>X</h1>', content_type='text/html')
            c.route(lambda u: not u.startswith((host, 'data:', 'blob:')), out)
            c.set_default_timeout(10000)
            if init: c.add_init_script(init)
            pg = c.new_page(); pg.on('pageerror', lambda e: log['err'].append(str(e)))

            def res(r): log['size'] += int(r.headers.get('content-length') or 0); log['n'] += 1
            pg.on('response', res); pg.goto(url); pg.wait_for_timeout(wait); return pg, log

        def until(pg, cond, sec=6):
            end = time.time() + sec
            while time.time() < end:
                if cond(): return True
                pg.wait_for_timeout(20)
            return False
        row = lambda pg, i: pg.locator('#all a').nth(i)
        back = lambda pg: pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))")  # 從 App 回來
        # 記下每次點擊的時間，以及點擊後第一個接力請求的時間
        SPY = "{self.__c=[];self.__f=[];const o=self.fetch;self.fetch=(...a)=>{__f.push(performance.now());return o(...a)};addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#all a'))__c.push(performance.now())},true)}"

        # 檢查線上網站時，先確認線上就是這份最新的檔案；部署失敗時線上會停在舊版，其他檢查照樣會過
        if a.url:
            c = b.new_context(); old = []
            for f in ['', 'social', 'fx2.js?v=3', 'og-2.jpg']:
                r = c.request.get(f'{host}/{f}'); want = open(ROOT + '/site/' + (f.split('?')[0] if '.' in f else 'index.html'), 'rb').read()
                if r.status != 200 or r.body() != want: old.append((f or '首頁', r.status))
            ok('線上是最新版本', not old, old); c.close()

        # 1 五個平台：動畫播完才跳、網址正確、回來後清單還在；同一頁連點第二輪也一樣
        if '1' in part:
            pg, log = page(init=SPY)
            print(f"INFO 首次載入 {log['size']/1e6:.2f} MB，{log['n']} 個檔案")
            ok('清單順序與連結', pg.evaluate("[...document.querySelectorAll('#all a')].map(x=>[x.firstChild.nextSibling.textContent,x.href])") == [list(x) for x in LINKS.items()])
            for r in (1, 2):
                for i, (n, u) in enumerate(LINKS.items()):
                    k = len(log['nav']); row(pg, i).click(); t = pg.evaluate('(performance.timeOrigin+__c[__c.length-1])/1000'); pg.wait_for_timeout(350)  # 從網頁收到點擊算起
                    play = pg.evaluate("all.inert&&getComputedStyle(all).visibility=='hidden'"); until(pg, lambda: len(log['nav']) > k)
                    nav = log['nav'][k:]; d = nav[0][1] - t if nav else 0
                    ok(f'第 {r} 輪 {n} 播完動畫才跳到正確網址', play and [x[0] for x in nav] == [u] and 1.5 <= d < 3, (play, nav, round(d, 2)))
                    # 接力不能等計時器：手機一卡，超過 1 秒，iPhone 就會變成開網頁版
                    lag = pg.evaluate("(()=>{const c=__c[__c.length-1];return __f.find(x=>x>=c)-c})()"); ok(f'第 {r} 輪 {n} 點下去立刻開始接力', lag is not None and lag < 120, lag)
                    back(pg); pg.wait_for_timeout(150); ok(f'第 {r} 輪 {n} 回來後看得到清單', pg.evaluate(LIST_OK))
            ok('沒有程式錯誤', not log['err'], log['err']); ok('沒有連到第三方', not log['third'], log['third'][:3]); pg.context.close()
            pg, log = page(stay=False); row(pg, 2).click(); pg.wait_for_url(LINKS['GitHub']); pg.go_back(); pg.wait_for_timeout(1500)
            ok('按上一頁回到清單', pg.evaluate(LIST_OK) and not log['err'], log['err']); pg.context.close()

        # 2 各種螢幕：名字、校名、清單不重疊也不超出；五個連結夠高好按
        if '2' in part:
            for size in SIZES:
                pg, log = page(size, wait=800)
                r = pg.evaluate("(()=>{const q=e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]};return{n:q(nm),s:q(sb),a:q(all),w:innerWidth,h:innerHeight,links:[...document.querySelectorAll('#all a')].map(x=>[x.href,x.offsetHeight])}})()")
                ok(f'{size} 版面', 0 <= r['n'][1] and r['n'][3] <= r['s'][1] + 2 and r['s'][3] <= r['a'][1] and r['a'][3] <= r['h'] and r['a'][0] >= 0 and r['a'][2] <= r['w'], r)
                ok(f'{size} 五個連結與點按高度', [x[0] for x in r['links']] == list(LINKS.values()) and min(x[1] for x in r['links']) >= 44, r['links']); pg.context.close()

            # 名片也放在 /social：打得開、五個連結都在、檔案都抓得到，網址有沒有結尾的斜線都可以
            for tail in ('social', 'social/'):
                c = b.new_context(viewport={'width': 390, 'height': 780}); pg = c.new_page(); miss = []; pg.on('response', lambda r: r.status >= 400 and miss.append(r.url)); pg.on('pageerror', lambda e: miss.append(str(e)))
                pg.goto(host + '/' + tail); pg.wait_for_timeout(2500)
                got = pg.evaluate("[...document.querySelectorAll('#all a')].map(x=>x.href)"); pic = pg.evaluate("!!self.__at&&__at(-1)")
                ok(f'/{tail} 也是名片', got == list(LINKS.values()) and pic and not miss, (got, pic, miss)); c.close()

            # 貼連結時的預覽圖：檔案抓得到，尺寸和標示的一樣
            pg, log = page(wait=300)
            r = pg.evaluate("(async()=>{const m=p=>document.querySelector(`meta[property='og:${p}']`).content,i=new Image();i.src=new URL(m('image')).pathname;await i.decode().catch(()=>{});return[i.naturalWidth,i.naturalHeight,+m('image:width'),+m('image:height'),m('image')]})()")
            ok('連結預覽圖', r[:2] == r[2:4] == [1200, 630] and r[4].startswith('https://pianchengli.github.io/'), r); pg.context.close()

        # 3 五個動畫都畫得出來，最後停在該平台的顏色
        if '3' in part:
            pg, log = page(); until(pg, lambda: pg.evaluate('__at(-1)'), 20)
            shots = ROOT + '/tests/shots'
            if a.shots: os.makedirs(shots, exist_ok=True); pg.screenshot(path=shots + '/cover.png')
            for k, (n, rgb) in enumerate([('Instagram', (250, 235, 205)), ('LINE', (100, 130, 92)), ('GitHub', (60, 60, 48)), ('Threads', (250, 243, 226)), ('Facebook', (228, 218, 198))], 1):
                for t in (.3, .8):
                    px = pg.evaluate("([t,k])=>{__at(t,k,140,460);const g=fx.getContext('webgl'),p=new Uint8Array(4),W=g.drawingBufferWidth,H=g.drawingBufferHeight;g.readPixels(W*.5|0,H*.57|0,1,1,g.RGBA,g.UNSIGNED_BYTE,p);return[...p].slice(0,3)}", [t, k])
                    if a.shots: pg.screenshot(path=f'{shots}/{k}-{t}.png')
                ok(f'{n} 動畫停在正確的畫面', max(abs(x - y) for x, y in zip(px, rgb)) <= 40, px)
            ok('動畫沒有程式錯誤', not log['err'], log['err']); pg.context.close()

        # 4 顯示卡資源被收回再恢復（切換 App 時會發生），包含動畫播到一半的時候
        if '4' in part:
            lose = "self.X=self.X||fx.getContext('webgl').getExtension('WEBGL_lose_context');X.loseContext()"
            pg, log = page(); pg.evaluate(lose); pg.wait_for_timeout(500)
            ok('顯示卡中斷時改用純色版', pg.evaluate("document.body.className=='flat'&&getComputedStyle(fx).display=='none'&&getComputedStyle(nm).color!='rgba(0, 0, 0, 0)'"))
            pg.evaluate('X.restoreContext()'); pg.wait_for_timeout(2500)
            ok('恢復後回到紙雕畫面', pg.evaluate("document.body.className==''&&getComputedStyle(fx).display!='none'") and not log['err'], log['err'])
            k = len(log['nav']); row(pg, 0).click(); until(pg, lambda: len(log['nav']) > k); pg.evaluate(lose); pg.wait_for_timeout(300); back(pg); pg.wait_for_timeout(300)
            ok('跳到 App 時資源被收回，回來仍看得到清單', pg.evaluate(LIST_OK) and not log['err'], (pg.evaluate("getComputedStyle(all).visibility"), log['err']))
            row(pg, 1).click(); ok('資源沒恢復時連結仍可用', until(pg, lambda: log['nav'][-1][0] == LINKS['LINE'], 4), log['nav'][-1:]); pg.context.close()
            # 剛打開、動畫還在背景準備的時候被收回：在不同時間點各試一次
            err = []
            for ms in range(150, 1350, 100):
                pg, log = page(wait=ms); pg.evaluate(lose + ';const q=requestAnimationFrame;q(()=>0)'); pg.wait_for_timeout(250); err += [(ms, e) for e in log['err']]; pg.context.close()
            ok('剛打開就被收回也不出錯', not err, err)

        # 5 完全不支援 WebGL、關閉 JavaScript、網路很慢（背景圖晚 5 秒才到）
        if '5' in part:
            pg, log = page(wait=1200, init="const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...r){return /webgl/.test(t)?null:g.call(this,t,...r)}")
            vis = pg.evaluate("getComputedStyle(nm).color!='rgba(0, 0, 0, 0)'"); row(pg, 4).click()
            ok('不支援 WebGL 仍可使用', vis and until(pg, lambda: log['nav'] and log['nav'][-1][0] == LINKS['Facebook'], 4) and not log['err'], (vis, log)); pg.context.close()
            c = b.new_context(java_script_enabled=False); pg = c.new_page(); pg.goto(url)
            ok('關閉 JavaScript 仍有名字與五個連結', [x.get_attribute('href') for x in pg.locator('nav a').all()] == list(LINKS.values()) and pg.locator('.nj h1').is_visible()); c.close()
            c = b.new_context(viewport={'width': 390, 'height': 780}); err = []; held = []; late = []; nav = []
            c.route(lambda u: not u.startswith((host, 'data:', 'blob:')), lambda r: (nav.append(r.request.url), r.fulfill(status=204)))
            pg = c.new_page(); pg.on('pageerror', lambda e: err.append(str(e))); pg.route(re.compile(r'/s\d\.js'), lambda r: held.append((time.time() + 5, r)))

            def slow(cond, sec):  # 等到條件成立或超時；背景圖滿 5 秒才放行
                end = time.time() + sec
                while time.time() < end:
                    while held and held[0][0] <= time.time(): late.append(1); held.pop(0)[1].continue_()
                    if cond(): return True
                    pg.wait_for_timeout(50)
                return False
            pg.goto(url, wait_until='commit')
            # 名字畫在 canvas 上：量名字中央那一帶有沒有深色筆畫
            ink = "(()=>{if(!self.fx||!self.all||!all.children.length)return 0;if(document.body.className=='flat')return 1;const g=fx.getContext('webgl');if(!g||!self.__at)return 0;const r=nm.getBoundingClientRect(),d=fx.width/innerWidth;__at(-1);const w=fx.width,p=new Uint8Array(w*4);let n=0;for(const f of[.3,.5,.7]){g.readPixels(0,fx.height-(r.top+r.height*f)*d|0,w,1,g.RGBA,g.UNSIGNED_BYTE,p);for(let i=0;i<w;i++)if(p[i*4]<70)n++}self.__stop=0;return n>20&&p[0]>120?1:0})()"
            ok('慢速網路 2.5 秒內看到名字與清單', slow(lambda: pg.evaluate(ink), 2.5) and not late, late)
            while held: held.pop(0)[1].abort()
            c.unroute_all(behavior='ignoreErrors'); pg.unroute_all(behavior='ignoreErrors'); c.close()
            c = b.new_context(viewport={'width': 390, 'height': 780}); held.clear(); late.clear()
            c.route(lambda u: not u.startswith((host, 'data:', 'blob:')), lambda r: (nav.append(r.request.url), r.fulfill(status=204)))
            pg = c.new_page(); pg.on('pageerror', lambda e: err.append(str(e))); pg.route(re.compile(r'/s\d\.js'), lambda r: held.append((time.time() + 5, r))); pg.goto(url, wait_until='commit')
            slow(lambda: pg.evaluate("!!self.all&&all.children.length==5"), 3); row(pg, 0).click()
            ok('慢速網路 背景未到仍可點按', slow(lambda: LINKS['Instagram'] in nav, 4) and not late, (nav, late)); slow(lambda: False, 5)
            while held: held.pop(0)[1].continue_()  # 關閉前放行剩下的請求
            ok('慢速網路 沒有程式錯誤', late and not err, (late, err)); c.unroute_all(behavior='ignoreErrors'); pg.unroute_all(behavior='ignoreErrors'); c.close()

        # 6 App 沒打開：出現「再按一次」與「All links」；動畫中連點不會重複跳。?fps 才顯示量測
        if '6' in part:
            pg, log = page()
            for i, (n, u) in enumerate(LINKS.items()):
                k = len(log['nav']); row(pg, i).click(); pg.wait_for_timeout(150); pg.mouse.click(195, 640); pg.locator('#again.on').wait_for(timeout=9000); pg.wait_for_timeout(400)
                ct = pg.evaluate("(()=>{const L=c=>{const v=c.match(/[\\d.]+/g).slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]},s=getComputedStyle(re),a=L(s.color),b=L(s.backgroundColor);return(Math.max(a,b)+.05)/(Math.min(a,b)+.05)})()")
                m = len(log['nav']); pg.click('#re'); again = until(pg, lambda: len(log['nav']) > m, 3)
                ok(f'{n} 沒開 App 時可再按一次', m == k + 1 and again and log['nav'][-1][0] == u and pg.inner_text('#re').strip() == 'Open ' + n and ct >= 4.5, (m - k, log['nav'][-1:], ct))
                back(pg)
                if not pg.evaluate(LIST_OK): pg.click('#bk')
                pg.wait_for_timeout(200)
            row(pg, 0).click(); pg.locator('#again.on').wait_for(timeout=9000); pg.click('#bk'); pg.wait_for_timeout(200); ok('All links 回到清單', pg.evaluate(LIST_OK) and not log['err'], log['err'])
            ok('不加 ?fps 沒有量測', pg.evaluate("document.getElementById('fps')") is None); pg.goto(url + '?fps')
            until(pg, lambda: pg.evaluate("(document.getElementById('fps')||{}).textContent||''"), 40); text = pg.evaluate("(document.getElementById('fps')||{}).textContent||''")
            ok('加 ?fps 顯示量測', re.search(r'中位數 [\d.]+ ms\n95% [\d.]+ ms\n解析度 \S+\n畫面 390×780', text), repr(text)); pg.context.close()

        # 7 減少動態效果：不播動畫直接打開；按 Play motion 才播，按鈕不碰到清單、夠高好按
        if '7' in part:
            for w, h in [*SIZES.values(), (360, 740)]:
                pg, log = page((w, h), wait=900, reduced_motion='reduce')
                r = pg.evaluate("(()=>{const s=mv.querySelector('span'),a=s.getBoundingClientRect(),l=all.getBoundingClientRect();return{paper:getComputedStyle(s).boxShadow!='none',gap:a.top-l.bottom,low:innerHeight-a.bottom,tap:mv.offsetHeight,text:mv.textContent.trim(),name:nm.getBoundingClientRect().top}})()")
                ok(f'{w}×{h} Play motion 樣式與間距', r['paper'] and r['text'] == 'Play motion' and r['gap'] >= 8 and r['low'] >= 0 and r['tap'] >= 44 and r['name'] >= 0, r)
                if w == 360:
                    t = time.time(); row(pg, 0).click(); until(pg, lambda: log['nav'], 4); ok('減少動態效果時直接打開', log['nav'] and log['nav'][0][1] - t < 1.2, log['nav'])
                    pg.click('#mv'); pg.wait_for_timeout(900); t = time.time(); row(pg, 1).click(); until(pg, lambda: len(log['nav']) > 1)
                    ok('按 Play motion 後恢復動畫', pg.evaluate('mv.hidden') and len(log['nav']) == 2 and log['nav'][1][1] - t >= 1.5 and not log['err'], (log['nav'], log['err']))
                pg.context.close()
        b.close()
    whole = set(part) == set(PARTS)
    print(('ALL PASS' if whole else f'PART {a.part} PASS') if not bad else f'{len(bad)} FAILED: {bad}'); sys.exit(bool(bad))


main()
