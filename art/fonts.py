"""重做網頁用的字型子集（只包含會用到的字，檔案才小）。
改名字時一定要重跑，否則新的字會改用手機內建字型。
用法：python fonts.py <英文字型檔> <中文字型檔> [中文名字]
  英文：Source Serif 4 可變字型（.woff2 或 .ttf）；中文：Noto Serif TC / CJK 的 Bold（.otf、.ttf 或 .ttc）
需要：pip install fonttools brotli
"""
import os, sys
from fontTools import subset
from fontTools.ttLib import TTCollection, TTFont
OUT = os.path.dirname(os.path.abspath(__file__)) + '/../site/'


def make(font, chars, name, file):
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'liga', 'mark', 'mkmk', 'ccmp', 'locl']
    s = subset.Subsetter(o); s.populate(unicodes=chars); s.subset(font)
    # 授權規定：改過的字型不能沿用保留名稱「Source」
    for r in font['name'].names:
        if r.nameID in (1, 3, 4, 16, 25): r.string = name
        elif r.nameID == 6: r.string = name.replace(' ', '')
    font.flavor = 'woff2'; font.save(OUT + file); print(file, os.path.getsize(OUT + file), 'bytes')


def load(p):
    if not p.endswith('.ttc'): return TTFont(p)
    return next(f for f in TTCollection(p).fonts if ' TC' in f['name'].getDebugName(1))


if __name__ == '__main__':
    latin, cjk = sys.argv[1:3]; who = sys.argv[3] if len(sys.argv) > 3 else '李駢成'
    make(load(latin), list(range(32, 127)) + [0xA0, 0xB7, 0x2013, 0x2014, 0x2019, 0x201C, 0x201D, 0x2026], 'Card Serif', 'serif.woff2')
    make(load(cjk), [ord(c) for c in who], 'Card Name TC', 'name.woff2')
