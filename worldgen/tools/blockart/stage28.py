# ロードマップ 第 28 段階の見た目：銅のたいまつ・ランタン・格子・鎖・チェスト、棚
def make(g, put, T, col, s):
    N, Img, sc, mixc, hsh, torch = g['N'], g['Img'], g['sc'], g['mixc'], g['hsh'], g['torch']
    def lumv(c): return (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255.0
    def tocopper(c, k=1.0):   # 灰色の金属を銅の色に（明るさは元のまま）
        l = lumv(c) * k
        return [min(255, int(70 + 186 * l)), min(255, int(30 + 120 * l)), min(255, int(16 + 80 * l))]
    def rec(img, fn):
        o = img.copy()
        for y in range(N):
            for x in range(N):
                c = img.p[y][x]
                if c: o.p[y][x] = fn(c, x, y)
        return o
    def metal(c, x, y):
        sat = max(c) - min(c)
        if sat > 60: return c   # 灯りなど色のある所はそのまま
        v = tocopper(c, 1.15)
        if hsh(281, x, y) % 11 == 0: v = mixc(v, [90, 170, 140], 0.5)   # 少しの緑青
        return v
    t = torch([120, 236, 160]); put('COPPER_TORCH', t, cut=t)
    lan = T['LANTERN']
    def lglow(c, x, y):
        if c[0] > 200 and c[2] < 140: return [140, 240, 180] if c[1] > 200 else [90, 210, 150]   # 緑の灯り
        return metal(c, x, y)
    put('COPPER_LANTERN', rec(lan['side'], lglow), rec(lan['top'], metal), rec(lan['bottom'], metal))
    bars = rec(T['IRON_BARS']['cut'], metal); put('COPPER_BARS', bars, cut=bars, all_faces=True)
    ch = rec(T['CHAIN']['cut'], metal); put('COPPER_CHAIN', ch, cut=ch, all_faces=True)
    def chestc(c, x, y):
        if max(c) - min(c) < 30: return tocopper(c, 1.2)   # 金具は明るい銅
        v = tocopper(c, 1.25)
        if hsh(282, x // 2, y // 2) % 9 == 0: v = mixc(v, [96, 176, 146], 0.45)
        return v
    cst = T['CHEST']
    put('COPPER_CHEST', rec(cst['side'], chestc), rec(cst['top'], chestc), rec(cst['bottom'], chestc))
    # 棚：木の枠と、物を置く横板 3 段
    sh = Img()
    for y in range(N):
        for x in range(N):
            c = sc([154, 116, 72], 0.9 + 0.08 * ((hsh(283, x // 4, y) % 3) / 2.0))
            if x in (0, 15) or y in (0, 15): c = [104, 76, 44]
            elif y in (5, 10): c = [120, 88, 52]
            elif y in (4, 9, 14) and 1 <= x <= 14: c = [70, 50, 30]
            sh.set(x, y, c)
    top = Img()
    for y in range(N):
        for x in range(N): top.set(x, y, sc([154, 116, 72], 0.92 + 0.06 * ((x + y // 3) % 2)) if not (x in (0, 15) or y in (0, 15)) else [104, 76, 44])
    put('SHELF_N', sh, top, top)
