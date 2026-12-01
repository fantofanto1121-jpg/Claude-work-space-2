# ロードマップ 第 23 段階のブロックの見た目：カメの卵・カエルの卵・大鼻獣の卵（ひびは段階ごとに増える）
import math


def make(g, put, T, col, s):
    N, Img, sc, mixc, hsh = g['N'], g['Img'], g['sc'], g['mixc'], g['hsh']
    CRACKS = [[], [(7, 2), (8, 3), (7, 4), (8, 5)], [(7, 2), (8, 3), (7, 4), (8, 5), (9, 6), (6, 5), (5, 6), (10, 7), (4, 7)]]
    for st in range(3):
        # カメの卵：クリーム色に緑の斑点
        te = Img()
        for y in range(N):
            for x in range(N):
                c = sc([232, 228, 200], 0.92 + 0.08 * ((hsh(231, x, y) % 3) / 2.0))
                if hsh(232, x // 2, y // 2) % 7 == 0: c = [120, 168, 96]
                te.set(x, y, c)
        for (x, y) in CRACKS[st]:
            for k in range(2): te.set(x + k * 4, y + k * 6, [70, 64, 50])
        put('TURTLE_EGG_1_' + str(st), te)
        # 大鼻獣の卵：赤茶に、深い緑の帯と斑
        se = Img()
        for y in range(N):
            for x in range(N):
                band = (y + int(2 * math.sin(x * 0.7))) % 6 < 2
                c = [44, 96, 76] if band else sc([168, 74, 50], 0.88 + 0.12 * ((hsh(233, x, y) % 3) / 2.0))
                if hsh(234, x // 2, y // 3) % 9 == 0: c = [210, 160, 70]
                se.set(x, y, c)
        for (x, y) in CRACKS[st]:
            for k in range(2): se.set(x + k * 3, y + k * 5, [30, 20, 16])
        put('SNIFFER_EGG_' + str(st), se)
    # カエルの卵：水面に浮かぶ透けたゼリーと、黒い粒（すき間は透明）
    fs = Img(alpha=True)
    for (cx, cy) in [(3, 3), (8, 2), (12, 5), (5, 8), (10, 10), (3, 12), (13, 13), (7, 13), (9, 6)]:
        for dy in range(-1, 2):
            for dx in range(-1, 2):
                fs.set(cx + dx, cy + dy, [150, 160, 140] if abs(dx) + abs(dy) == 2 else [190, 200, 180])
        fs.set(cx, cy, [24, 22, 20])
    put('FROGSPAWN', fs, cut=fs, all_faces=True)
