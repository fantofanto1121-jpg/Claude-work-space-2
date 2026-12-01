# ロードマップ 第 25 段階の見た目：落ち葉・野の花・低木・ホタルの茂み・サボテンの花・枯れ草・アイブロッサム・樹脂の建材
import math


def make(g, put, T, col, s):
    N, Img, sc, mixc, hsh, bricks = g['N'], g['Img'], g['sc'], g['mixc'], g['hsh'], g['bricks']

    def leaves_flat(seed, cols):
        im = Img(alpha=True)
        for i in range(14):
            cx, cy = hsh(seed, i) % 14 + 1, hsh(seed, i, 1) % 14 + 1
            c = cols[hsh(seed, i, 2) % len(cols)]
            for (dx, dy) in [(0, 0), (1, 0), (0, 1), (-1, 0), (1, 1)][:2 + hsh(seed, i, 3) % 4]:
                im.set(cx + dx, cy + dy, sc(c, 0.9 + 0.1 * ((dx + dy) % 2)))
        return im
    ll = leaves_flat(251, [[168, 108, 52], [196, 132, 60], [140, 84, 40], [200, 160, 70]])
    put('LEAF_LITTER', ll, cut=ll, all_faces=True)
    wf = Img(alpha=True)
    for i in range(9):
        cx, cy = hsh(252, i) % 13 + 1, hsh(252, i, 1) % 13 + 1
        c = [[240, 210, 70], [244, 244, 236], [200, 160, 230], [240, 150, 60]][i % 4]
        for (dx, dy) in [(0, -1), (-1, 0), (1, 0), (0, 1)]: wf.set(cx + dx, cy + dy, c)
        wf.set(cx, cy, [240, 180, 40] if i % 4 != 0 else [200, 120, 40])
        wf.set(cx + 1, cy + 2, [80, 140, 60])
    put('WILDFLOWERS', wf, cut=wf, all_faces=True)

    def plant(seed, fn):
        im = Img(alpha=True)
        for y in range(N):
            for x in range(N):
                c = fn(x, y)
                if c: im.set(x, y, c)
        return im
    def bushy(x, y, base, seed, dots=None):
        d = math.hypot(x - 7.5, (y - 9) * 1.15)
        if d > 7 or (hsh(seed, x, y) % 5 == 0 and d > 4): return None
        if dots and hsh(seed + 1, x, y) % 13 == 0: return dots
        return sc(base, 0.72 + 0.3 * (1 - d / 7) + 0.06 * (hsh(seed, x, y) % 3 - 1))
    bu = plant(253, lambda x, y: bushy(x, y, [86, 138, 58], 253))
    put('BUSH', bu, cut=bu)
    fb = plant(254, lambda x, y: bushy(x, y, [62, 98, 40], 254, [250, 240, 120]))
    put('FIREFLY_BUSH', fb, cut=fb)
    def cflower(x, y):
        if 6 <= x <= 9 and y >= 11: return [90, 140, 70]
        d = math.hypot(x - 7.5, y - 8)
        if d < 1.4: return [250, 220, 120]
        if d < 4.2 and (math.atan2(y - 8, x - 7.5) * 3 / math.pi) % 1 < 0.75: return [236, 130, 180] if d > 2.6 else [246, 170, 206]
        return None
    cf = plant(255, cflower)
    put('CACTUS_FLOWER', cf, cut=cf)
    def dry(h, seed):
        def f(x, y):
            if y < 16 - h: return None
            if (x + hsh(seed, x) % 3) % 3 == 0 and y > 15 - h * (0.6 + 0.4 * (hsh(seed, x, 7) % 10) / 10.0):
                return sc([200, 168, 106], 0.8 + 0.25 * (16 - y) / max(1, h))
            return None
        return plant(seed, f)
    sd = dry(8, 256); put('SHORT_DRY_GRASS', sd, cut=sd)
    td = dry(15, 257); put('TALL_DRY_GRASS', td, cut=td)
    def eye(openf):
        def f(x, y):
            if 7 <= x <= 8 and y >= 9: return [90, 110, 90]
            if (x in (5, 6) and y in (11, 12)) or (x in (9, 10) and y in (12, 13)): return [110, 130, 100]
            d = math.hypot(x - 7.5, y - 5.5)
            if openf:
                if d < 1.3: return [240, 130, 40]
                if d < 2.2: return [40, 30, 30]
                if d < 4.5: return [236, 232, 222] if (x + y) % 3 else [210, 206, 196]
            else:
                if abs(x - 7.5) < 2 and 2 <= y <= 9: return [120, 120, 124] if (x + y) % 2 else [96, 96, 100]
            return None
        return plant(258 + openf, f)
    ec = eye(0); put('EYEBLOSSOM_CLOSED', ec, cut=ec)
    eo = eye(1); put('EYEBLOSSOM_OPEN', eo, cut=eo)
    # 樹脂：透けるようなオレンジ、気泡
    rb = Img()
    for y in range(N):
        for x in range(N):
            v = (hsh(259, x // 3, y // 3) % 100) / 100.0
            c = sc([224, 122, 40], 0.82 + 0.3 * v)
            if hsh(260, x, y) % 23 == 0: c = [255, 210, 140]
            rb.set(x, y, c)
    put('RESIN_BLOCK', rb)
    put('RESIN_BRICKS', bricks([210, 106, 34], 261, [140, 64, 20], 4, 8))
    cr = Img()
    for y in range(N):
        for x in range(N):
            e = min(x, y, 15 - x, 15 - y)
            k = 0.78 if e == 0 else 1.12 if e == 1 else 0.86 if e in (4, 5) and (x in (4, 5, 10, 11) or y in (4, 5, 10, 11)) else 1.0
            if 6 <= x <= 9 and 6 <= y <= 9: k = 1.18 if (x + y) % 2 else 0.9
            cr.set(x, y, sc([200, 100, 32], k))
    put('CHISELED_RESIN_BRICKS', cr)
