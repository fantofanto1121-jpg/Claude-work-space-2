# ロードマップ 第 21 段階のブロックの見た目（gen.py から呼ぶ）
# エメラルド鉱石・原石ブロック・クォーツの建材・ハニカム・乾燥した昆布・補強された深層岩・模様入りの銅・スカルクの触媒と脈
import math


def make(g, put, T, col, s):
    N, Img, sc, mixc, hsh, ore, lumps, bricks = g['N'], g['Img'], g['sc'], g['mixc'], g['hsh'], g['ore'], g['lumps'], g['bricks']
    st, dp = T['STONE']['side'], T['DEEPSLATE']['side']

    # ---- エメラルド鉱石：ひし形の宝石が石に埋まる ----
    def emerald(base, seed):
        img = base.copy()
        for (cx, cy) in [(4, 4), (11, 6), (6, 11), (12, 12)]:
            cx += hsh(seed, cx) % 2; cy += hsh(seed, cy, 1) % 2
            for dy in range(-2, 3):
                w = 2 - abs(dy)
                for dx in range(-w, w + 1):
                    c = [20, 120, 60] if abs(dx) == w or abs(dy) == 2 else [60, 210, 110]
                    if dx == -w + 1 and dy <= 0 and w > 0: c = [170, 250, 190]
                    img.set(cx + dx, cy + dy, c)
            img.set(cx + 1, cy + 2, [12, 60, 34])
        return img
    put('EMERALD_ORE', emerald(st, 51))
    put('DEEPSLATE_EMERALD_ORE', emerald(dp, 52), emerald(T['DEEPSLATE']['top'], 53))

    # ---- 原石ブロック：ごつごつした原石の塊を固めたもの ----
    def raw(base, seed, hi):
        img = lumps(base, seed, (0.62, 0.8, 0.94, 1.06, 1.18))
        for y in range(N):
            for x in range(N):
                if hsh(seed, x, y) % 17 == 0: img.set(x, y, mixc(base, hi, 0.6))
        return img
    put('RAW_IRON_BLOCK', raw(col('RAW_IRON_BLOCK'), 61, [236, 214, 190]))
    put('RAW_COPPER_BLOCK', raw(col('RAW_COPPER_BLOCK'), 62, [120, 200, 170]))
    put('RAW_GOLD_BLOCK', raw(col('RAW_GOLD_BLOCK'), 63, [255, 244, 170]))

    # ---- クォーツの建材 ----
    q = col('QUARTZ_PILLAR')
    def qn(x, y, seed): return 0.96 + 0.05 * ((hsh(seed, x, y) % 3) / 2.0)
    qp_side, qp_top = Img(), Img()
    for y in range(N):
        for x in range(N):
            k = qn(x, y, 71)
            if x in (0, 15): k *= 0.84
            elif x in (1, 14): k *= 1.06
            elif x in (5, 10): k *= 0.92
            if y in (0, 15): k *= 0.9
            qp_side.set(x, y, sc(q, k))
            d = math.hypot(x - 7.5, y - 7.5)
            kt = qn(x, y, 72) * (0.86 if abs(d - 6.5) < 0.6 or abs(d - 3.5) < 0.6 else 1.04 if d < 1.5 else 1.0)
            qp_top.set(x, y, sc(q, kt))
    put('QUARTZ_PILLAR', qp_side, qp_top)
    put('QUARTZ_BRICKS', bricks(col('QUARTZ_BRICKS'), 73, [206, 200, 192], 8, 8))
    cq = Img()
    c0 = col('CHISELED_QUARTZ_BLOCK')
    for y in range(N):
        for x in range(N):
            k = qn(x, y, 74)
            e = min(x, y, 15 - x, 15 - y)
            if e == 0: k *= 0.82
            elif e == 1: k *= 1.08
            elif e == 3 or e == 6: k *= 0.86
            elif e == 4 or e == 7: k *= 1.07
            cq.set(x, y, sc(c0, k))
    put('CHISELED_QUARTZ_BLOCK', cq)
    sq = Img()
    for y in range(N):
        for x in range(N): sq.set(x, y, sc(col('SMOOTH_QUARTZ'), 0.97 + 0.04 * ((hsh(75, x // 2, y // 2) % 3) / 2.0)))
    put('SMOOTH_QUARTZ', sq)

    # ---- ハニカム：六角の小部屋 ----
    hc = Img(); hb = col('HONEYCOMB_BLOCK')
    for y in range(N):
        for x in range(N):
            row = y // 4; xx = (x + (2 if row % 2 else 0)) % 4; yy = y % 4
            wall = yy == 0 or xx == 0
            k = 0.66 if wall else (1.16 if (xx == 1 and yy == 1) else 1.0 + 0.04 * (hsh(76, x, y) % 3 - 1))
            hc.set(x, y, sc(hb, k))
    put('HONEYCOMB_BLOCK', hc)

    # ---- 乾燥した昆布ブロック：縦の葉を帯で束ねる。上はうず巻き ----
    kb = col('DRIED_KELP_BLOCK'); ks, kt = Img(), Img()
    for y in range(N):
        for x in range(N):
            k = 0.9 + 0.18 * ((x * 5 + hsh(77, x) % 3) % 4 == 0) - 0.12 * (x % 4 == 3)
            if y in (3, 4, 11, 12): k = 0.62 if y in (4, 12) else 0.78
            ks.set(x, y, sc(kb, k))
            a = math.atan2(y - 7.5, x - 7.5); d = math.hypot(x - 7.5, y - 7.5)
            kt.set(x, y, sc(kb, 0.75 + 0.3 * (0.5 + 0.5 * math.sin(d * 1.6 - a))))
    put('DRIED_KELP_BLOCK', ks, kt)

    # ---- 補強された深層岩：太い枠と、内側の明るい石。上は目のような模様 ----
    rd = col('REINFORCED_DEEPSLATE'); rs, rt = Img(), Img()
    for y in range(N):
        for x in range(N):
            e = min(x, y, 15 - x, 15 - y)
            if e <= 1: c = sc([60, 64, 62], 0.9 + 0.1 * (e == 1))
            elif e == 2: c = [36, 38, 38]
            else: c = sc([150, 146, 132], 0.9 + 0.12 * ((hsh(78, x, y) % 3) / 2.0))
            if 3 <= y <= 12 and x in (7, 8): c = [70, 74, 72]
            rs.set(x, y, c)
            d = math.hypot(x - 7.5, y - 7.5)
            if e <= 1: c2 = [60, 64, 62]
            elif d < 2.2: c2 = [30, 32, 34]
            elif d < 4.2: c2 = [200, 194, 176]
            else: c2 = sc(rd, 0.9 + 0.1 * ((hsh(79, x, y) % 3) / 2.0))
            rt.set(x, y, c2)
    put('REINFORCED_DEEPSLATE', rs, rt)

    # ---- 模様入りの銅：四角い彫り込みと、中の小さな四角 ----
    cc = Img(); cb = col('CHISELED_COPPER')
    for y in range(N):
        for x in range(N):
            e = min(x, y, 15 - x, 15 - y)
            k = 1.0 + 0.04 * (hsh(80, x, y) % 3 - 1)
            if e == 0: k *= 0.78
            elif e == 2: k *= 0.8
            elif e == 3: k *= 1.12
            elif 6 <= x <= 9 and 6 <= y <= 9: k *= 0.86 if (x in (6, 9) or y in (6, 9)) else 1.1
            cc.set(x, y, sc(cb, k))
    put('CHISELED_COPPER', cc)

    # ---- スカルクカタリスト：骨のような白い台にスカルクが乗る。上は光る芯 ----
    sk = T['SCULK']['side']; cs, ct = Img(), Img()
    for y in range(N):
        for x in range(N):
            if y < 5: c = sk.get(x, y)
            elif y == 5: c = [24, 70, 78] if (x + hsh(81, x)) % 3 else sk.get(x, y)
            else: c = sc([214, 208, 188], 0.84 + 0.12 * ((hsh(82, x, y // 2) % 3) / 2.0) - (0.12 if x % 5 == 0 else 0))
            cs.set(x, y, c)
            d = max(abs(x - 7.5), abs(y - 7.5))
            if d > 6: c2 = sc([214, 208, 188], 0.86)
            elif d > 4: c2 = sk.get(x, y)
            elif d > 2: c2 = [40, 150, 160]
            else: c2 = [140, 250, 250] if (x + y) % 2 else [80, 220, 230]
            ct.set(x, y, c2)
    put('SCULK_CATALYST', cs, ct, T['SCULK']['side'])

    # ---- スカルクの脈：床に張りつく細い筋と、光る粒（すき間は透明） ----
    sv = Img(alpha=True)
    for y in range(N):
        for x in range(N):
            v = (hsh(83, x // 2, y // 2) % 100) / 100.0
            line = abs(math.sin(x * 0.7 + y * 0.35 + v)) < 0.22 or abs(math.sin(y * 0.8 - x * 0.3)) < 0.16
            if line: sv.set(x, y, [16, 58, 66] if hsh(84, x, y) % 5 else [60, 200, 210])
    put('SCULK_VEIN', sv, cut=sv, all_faces=True)
