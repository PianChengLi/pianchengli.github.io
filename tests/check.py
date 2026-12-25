"""上線前檢查。
用法：
  python tests/check.py                                   檢查本機的 site/
  python tests/check.py --url https://pianchengli.github.io/   檢查已上線的網站
  加 --shots 會把七頁截圖存到 tests/shots/
需要：pip install playwright，再執行 playwright install chromium
全部通過時結尾是 ALL PASS，程式回傳 0。
"""
import argparse, functools, http.server, os, re, sys, threading, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = ['李駢成', 'Instagram', 'LINE', 'GitHub', 'Threads', 'Facebook', 'Stay in touch']
LINKS = {'Instagram': 'https://www.instagram.com/cheng__71/', 'LINE': 'https://line.me/ti/p/IiLP6eFXLE',
         'GitHub': 'https://github.com/PianChengLi', 'Threads': 'https://www.threads.com/@cheng__71',
         'Facebook': 'https://www.facebook.com/li.pian.cheng'}
SIZES = {'phone': (390, 780), 'small': (375, 590), 'tiny': (320, 568), 'landscape': (780, 390), 'desktop': (1280, 760)}
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox']
bad = []


def ok(name, cond, detail=''):
    print(('PASS ' if cond else 'FAIL ') + name + ('' if cond else f'  -> {detail}'))
    if not cond: bad.append(name)


def serve():
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT + '/site'))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{s.server_port}/'


def main():
    a = argparse.ArgumentParser(); a.add_argument('--url'); a.add_argument('--shots', action='store_true'); a = a.parse_args()
    url = a.url or serve(); host = re.match(r'https?://[^/]+', url).group(0)
    with sync_playwright() as p:
        b = p.chromium.launch(args=GL, executable_path=os.environ.get('CHROME') or None)

        def page(size='phone', **kw):
            c = b.new_context(viewport=dict(zip(('width', 'height'), SIZES[size])), device_scale_factor=2 if size != 'desktop' else 1, **kw)
            pg = c.new_page(); log = dict(err=[], out=[], size=0, n=0)
            pg.on('pageerror', lambda e: log['err'].append(str(e)))
            def req(r):
                if not r.url.startswith((host, 'data:', 'blob:')): log['out'].append(r.url)
            pg.on('request', req)
            def res(r):
                log['size'] += int(r.headers.get('content-length') or 0); log['n'] += 1
            pg.on('response', res); pg.goto(url); pg.wait_for_timeout(3500); return pg, log

        name = lambda pg: pg.evaluate('nm.textContent')

        # 1 逐頁往下：順序、按鈕帳號、點名稱與點按鈕都到對的網址，走一圈會回到封面
        for motion in ('no-preference', 'reduce'):
            pg, log = page(reduced_motion=motion); tag = 'motion' if motion != 'reduce' else 'reduced'
            if tag == 'motion': print(f"INFO 首次載入 {log['size']/1e6:.2f} MB，{log['n']} 個檔案")
            seen = [name(pg)]
            for i in range(1, 8):
                pg.click('#nx')
                for _ in range(60):
                    pg.wait_for_timeout(100)
                    if name(pg) == PAGES[i % 7] and pg.evaluate('Math.abs(sc.scrollTop/sc.clientHeight%1)<.002'): break
                seen.append(name(pg))
                if seen[-1] in LINKS:
                    hit = pg.evaluate("""[.535,1].map((k,i)=>{const h=innerHeight,e=document.elementFromPoint(innerWidth/2,i?h-118:h*k);return e&&e.closest('a')?e.closest('a').href:null})""")
                    ok(f'{tag} {seen[-1]} 點名稱與按鈕', hit == [LINKS[seen[-1]]] * 2, hit)
            ok(f'{tag} 順序與循環', seen == PAGES + PAGES[:1], seen)
            ok(f'{tag} 沒有程式錯誤', not log['err'], log['err'])
            ok(f'{tag} 沒有連到第三方', not log['out'], log['out'][:3]); pg.context.close()

        # 2 各種螢幕：最後一頁的聯絡卡不蓋到標題與下方按鈕
        for size in SIZES:
            pg, log = page(size); pg.evaluate('__f(20,0,1)'); pg.wait_for_timeout(1500); pg.evaluate('__f(20,0,1)')
            r = pg.evaluate("(()=>{const a=document.getElementById('all').getBoundingClientRect(),n=nx.getBoundingClientRect();return{top:a.top,bottom:a.bottom,left:a.left,right:a.right,nav:n.top,w:innerWidth,links:[...document.querySelectorAll('#all a')].map(x=>[x.href,x.getBoundingClientRect().height])}})()")
            ok(f'{size} 聯絡卡位置', r['bottom'] <= r['nav'] and r['left'] >= 0 and r['right'] <= r['w'], r)
            ok(f'{size} 五個連結與點按高度', [x[0] for x in r['links']] == list(LINKS.values()) and min(x[1] for x in r['links']) >= 44, r['links'])
            if a.shots:
                os.makedirs(ROOT + '/tests/shots', exist_ok=True)
                for i in range(7):
                    for _ in range(30):
                        if pg.evaluate(f'__f({14+i},0,1)'): break
                        pg.wait_for_timeout(100)
                    pg.wait_for_timeout(200); pg.evaluate(f'__f({14+i},0,1)'); pg.screenshot(path=f'{ROOT}/tests/shots/{size}-{i}.png')
            pg.context.close()

        # 3 顯示卡資源被收回再恢復（切換 App 時會發生）
        pg, log = page()
        pg.evaluate("self.X=fx.getContext('webgl').getExtension('WEBGL_lose_context');X.loseContext()"); pg.wait_for_timeout(600)
        ok('顯示卡中斷時改用純色版', pg.evaluate("getComputedStyle(dr).display!='none'&&getComputedStyle(fx).display=='none'"))
        pg.evaluate('X.restoreContext()'); pg.wait_for_timeout(3000)
        ok('恢復後回到紙雕畫面', pg.evaluate("getComputedStyle(dr).display=='none'&&getComputedStyle(fx).display!='none'") and not log['err'], log['err']); pg.context.close()

        # 4 完全不支援 WebGL、以及關閉 JavaScript
        c = b.new_context(viewport={'width': 390, 'height': 780}); c.add_init_script("const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...r){return /webgl/.test(t)?null:g.call(this,t,...r)}")
        pg = c.new_page(); err = []; pg.on('pageerror', lambda e: err.append(str(e))); pg.goto(url); pg.wait_for_timeout(1500); pg.click('#nx'); pg.wait_for_timeout(2500)
        ok('不支援 WebGL 仍可使用', name(pg) == 'Instagram' and not err, (name(pg), err)); c.close()
        c = b.new_context(java_script_enabled=False); pg = c.new_page(); pg.goto(url)
        ok('關閉 JavaScript 仍有五個連結', [x.get_attribute('href') for x in pg.locator('nav a').all()] == list(LINKS.values())); c.close()

        # 5 網路很慢：背景圖晚 5 秒才到，這之前仍要看得到名字、可以換頁
        c = b.new_context(viewport={'width': 390, 'height': 780}); pg = c.new_page(); err = []; held = []; late = []
        pg.on('pageerror', lambda e: err.append(str(e)))
        pg.route(re.compile(r'/s\d\.js'), lambda r: held.append((time.time() + 5, r)))

        def slow(cond, sec):  # 等到條件成立或超時；背景圖滿 5 秒才放行
            end = time.time() + sec
            while time.time() < end:
                while held and held[0][0] <= time.time(): late.append(1); held.pop(0)[1].continue_()
                if pg.evaluate(cond): return True
                pg.wait_for_timeout(50)
            return False
        pg.goto(url, wait_until='commit')
        ok('慢速網路 2 秒內看到名字', slow("!!self.sb&&!sb.hidden&&nm.textContent=='李駢成'", 2) and not late, (name(pg), late))
        pg.click('#nx')
        ok('慢速網路 背景未到仍可換頁', slow("nm.textContent=='Instagram'", 4) and not late, (name(pg), late))
        slow('false', 6)
        while held: held.pop(0)[1].continue_()  # 關閉前放行剩下的請求
        ok('慢速網路 沒有程式錯誤', late and not err, (late, err)); c.close();

        # 6 量測：網址加 ?fps 才顯示每格時間，平常不建立任何元素
        c = b.new_context(viewport={'width': 390, 'height': 780}); pg = c.new_page(); pg.goto(url + '?fps'); text = ''
        for _ in range(80):
            text = pg.evaluate("(document.getElementById('fps')||{}).textContent||''")
            if text: break
            pg.wait_for_timeout(100)
        ok('加 ?fps 顯示量測', re.search(r'中位數 [\d.]+ ms\n95% [\d.]+ ms\n解析度 \S+\n畫面 390×780', text), repr(text))
        pg.goto(url); pg.wait_for_timeout(1500)
        ok('不加 ?fps 沒有量測', pg.evaluate("document.getElementById('fps')") is None); c.close()

        # 7 減少動態效果：Play motion 按鈕不碰到箭頭、夠高好按，按下後恢復動畫
        for w, h in [*SIZES.values(), (360, 740)]:
            c = b.new_context(viewport={'width': w, 'height': h}, reduced_motion='reduce'); pg = c.new_page(); pg.goto(url); pg.wait_for_timeout(1200)
            r = pg.evaluate("(()=>{const s=mv.querySelector('span'),a=(s||mv).getBoundingClientRect(),n=nx.getBoundingClientRect();return{paper:!!s&&getComputedStyle(s).boxShadow!='none',left:a.left,gap:n.left-a.right,tap:mv.offsetHeight,text:mv.textContent.trim()}})()")
            ok(f'{w}px Play motion 樣式與間距', r['paper'] and r['text'] == 'Play motion' and r['left'] >= 0 and r['gap'] >= 8 and r['tap'] >= 44, r)
            if w == 360:
                pg.click('#mv'); pg.wait_for_timeout(2500)
                ok('按 Play motion 後恢復動畫', pg.evaluate('mv.hidden') and name(pg) == 'Instagram', name(pg))
            c.close()
        b.close()
    print('ALL PASS' if not bad else f'{len(bad)} FAILED: {bad}'); sys.exit(bool(bad))


main()
