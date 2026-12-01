# ロードマップ 第 26 段階の見た目：乾いた泣き霊（水を吸うほど白くふくらむ）・矢細工台
import math


def make(g, put, T, col, s):
    N, Img, sc, mixc, hsh = g['N'], g['Img'], g['sc'], g['mixc'], g['hsh']
    for st in range(4):
        base = mixc([128, 116, 104], [236, 236, 232], st / 3.0)
        side, top = Img(), Img()
        for y in range(N):
            for x in range(N):
                wr = (hsh(261, x, y // 2) % 5 == 0) and st < 3   # しわ
                c = sc(base, 0.9 + 0.08 * ((hsh(262, x, y) % 3) / 2.0) - (0.16 if wr else 0))
                side.set(x, y, c); top.set(x, y, sc(base, 1.04 - (0.12 if (x + y) % 7 == 0 and st < 3 else 0)))
        # 顔：閉じた目と口（水を吸うほど開く）
        for x in (4, 5, 10, 11):
            for k in range(1 + (st >= 2)):
                side.set(x, 6 + k, [50, 46, 44] if st < 3 else [40, 40, 44])
        for x in range(6, 10): side.set(x, 11, [70, 62, 58])
        if st == 3:
            for x in (3, 12): side.set(x, 9, [240, 170, 180])
        put('DRIED_GHAST_' + str(st), side, top)
    # 矢細工台：上は板に羽根と矢じりの模様、横は木目と的
    ft_top, ft_side = Img(), Img()
    for y in range(N):
        for x in range(N):
            c = sc([196, 168, 112], 0.92 + 0.08 * ((hsh(263, x, y // 3) % 3) / 2.0))
            if x in (0, 15) or y in (0, 15): c = [120, 96, 60]
            ft_top.set(x, y, c)
            c2 = sc([150, 112, 70], 0.88 + 0.1 * ((hsh(264, x // 2, y) % 3) / 2.0))
            if y in (0, 1): c2 = [196, 168, 112]
            if y == 15: c2 = [100, 76, 46]
            d = math.hypot(x - 7.5, y - 8.5)
            if 2.5 < d < 3.5: c2 = [200, 60, 50]
            elif d < 1.2: c2 = [200, 60, 50]
            ft_side.set(x, y, c2)
    for i in range(3, 13): ft_top.set(i, i, [110, 84, 50])
    for (x, y) in [(3, 4), (4, 3), (2, 4), (4, 2)]: ft_top.set(x, y, [240, 240, 236])
    for (x, y) in [(12, 11), (11, 12), (13, 12), (12, 13)]: ft_top.set(x, y, [120, 120, 130])
    put('FLETCHING_TABLE', ft_side, ft_top, T['OAK_PLANKS']['side'])
