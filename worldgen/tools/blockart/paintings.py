# 絵画：このゲームのために描いた風景画・静物画。
# 小さな絵の具で塗ったように、色を少しずつ混ぜてから点描（決まった並びの細かい点）で色数をしぼる。
# 1 枚の絵は 16×16 の区画に分けて、壁に並べたときにつながるようにする。
import math

BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def _h(*a):
    h = 2166136261
    for v in a:
        h = ((h ^ (int(v) & 0xffffffff)) * 16777619) & 0xffffffff
    return h


def rnd(seed, x, y):
    return (_h(seed, x, y) % 10007) / 10006.0


def vnoise(x, y, s, seed):
    x /= s; y /= s
    xi, yi = math.floor(x), math.floor(y)
    fx, fy = x - xi, y - yi
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
    a, b = rnd(seed, xi, yi), rnd(seed, xi + 1, yi)
    c, d = rnd(seed, xi, yi + 1), rnd(seed, xi + 1, yi + 1)
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy


def fbm(x, y, s, seed, o=3):
    t, amp, tot = 0.0, 1.0, 0.0
    for i in range(o):
        t += vnoise(x, y, s, seed + i * 31) * amp; tot += amp; s /= 2.0; amp *= 0.5
    return t / tot


def mix(a, b, t):
    t = max(0.0, min(1.0, t))
    return [a[i] + (b[i] - a[i]) * t for i in range(3)]


def grad(stops, t):
    # stops: [(位置, 色), ...]
    t = max(0.0, min(1.0, t))
    for i in range(len(stops) - 1):
        p0, c0 = stops[i]; p1, c1 = stops[i + 1]
        if t <= p1:
            return mix(c0, c1, (t - p0) / max(1e-6, p1 - p0))
    return list(stops[-1][1])


class Canvas:
    def __init__(self, w, h):
        self.W, self.H = w, h
        self.p = [[[0.0, 0.0, 0.0] for _ in range(w)] for _ in range(h)]

    def each(self, fn):
        for y in range(self.H):
            for x in range(self.W):
                c = fn(x, y, self.p[y][x])
                if c is not None:
                    self.p[y][x] = list(c)

    def blend(self, x, y, c, a):
        if 0 <= x < self.W and 0 <= y < self.H and a > 0:
            self.p[y][x] = mix(self.p[y][x], c, a)

    def add(self, x, y, c, a):
        if 0 <= x < self.W and 0 <= y < self.H and a > 0:
            o = self.p[y][x]
            self.p[y][x] = [min(255, o[i] + c[i] * a) for i in range(3)]

    def disc(self, cx, cy, r, c, soft=0.6):
        for y in range(int(cy - r - 2), int(cy + r + 3)):
            for x in range(int(cx - r - 2), int(cx + r + 3)):
                d = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
                self.blend(x, y, c, max(0.0, min(1.0, (r - d) / soft + 0.5)))

    def glow(self, cx, cy, r, c, k=1.0):
        for y in range(int(cy - r - 1), int(cy + r + 2)):
            for x in range(int(cx - r - 1), int(cx + r + 2)):
                d = math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r
                if d < 1:
                    self.add(x, y, c, k * (1 - d) ** 2)

    def poly(self, pts, c, a=1.0):
        # 凸でなくてもよい塗りつぶし（画素の中心で内外を決める）
        n = len(pts)
        for y in range(self.H):
            for x in range(self.W):
                px, py, ins = x + 0.5, y + 0.5, False
                for i in range(n):
                    x1, y1 = pts[i]; x2, y2 = pts[(i + 1) % n]
                    if (y1 > py) != (y2 > py) and px < x1 + (py - y1) * (x2 - x1) / (y2 - y1):
                        ins = not ins
                if ins:
                    self.blend(x, y, c(x, y) if callable(c) else c, a)

    def rect(self, x0, y0, x1, y1, c, a=1.0):
        for y in range(max(0, int(y0)), min(self.H, int(y1))):
            for x in range(max(0, int(x0)), min(self.W, int(x1))):
                self.blend(x, y, c(x, y) if callable(c) else c, a)

    def finish(self, seed, step=11):
        # 筆のむら → 決まった並びの点で色数をしぼる → 額縁が落とす影
        out = []
        for y in range(self.H):
            row = []
            for x in range(self.W):
                c = self.p[y][x]
                n = (rnd(seed, x, y) - 0.5) * 7 + (vnoise(x, y, 3, seed + 5) - 0.5) * 8
                th = (BAYER[y % 4][x % 4] + 0.5) / 16.0
                row.append([max(0, min(255, int(math.floor((v + n) / step + th) * step))) for v in c])
            out.append(row)
        for x in range(self.W):
            out[1][x] = [int(v * 0.72) for v in out[1][x]]
        for y in range(2, self.H):
            out[y][1] = [int(v * 0.8) for v in out[y][1]]
        # 額縁：明るい上と左、暗い下と右、角には木口
        light, mid, dark = [150, 108, 64], [118, 82, 46], [72, 48, 26]
        for x in range(self.W):
            out[0][x] = light if x < self.W - 1 else mid
            out[self.H - 1][x] = dark if x > 0 else mid
        for y in range(self.H):
            out[y][0] = light if y < self.H - 1 else mid
            out[y][self.W - 1] = dark if y > 0 else mid
        for x in range(1, self.W - 1, 5):
            out[0][x] = [134, 96, 56]
        return out


# ---------------- それぞれの絵 ----------------
def sky(cv, stops, y1=None, seed=0):
    y1 = y1 or cv.H
    cv.each(lambda x, y, o: grad(stops, y / float(y1)) if y < y1 else None)


def clouds(cv, y0, y1, col, seed, s=6, cut=0.58, k=1.0, shade=None):
    for y in range(int(y0), int(y1)):
        for x in range(cv.W):
            n = fbm(x * 0.6, y * 1.6, s, seed)
            if n > cut:
                a = min(1.0, (n - cut) * 6) * k
                c = col
                if shade is not None:
                    c = mix(col, shade, (y - y0) / max(1.0, y1 - y0) * 0.8)
                cv.blend(x, y, c, a)


def stars(cv, y1, seed, dens=0.05, col=(250, 246, 220)):
    for y in range(int(y1)):
        for x in range(cv.W):
            r = rnd(seed, x, y)
            if r < dens:
                cv.blend(x, y, col, 0.35 + r / dens * 0.65)


def ridge(cv, fn, col, a=1.0):
    for x in range(cv.W):
        h = fn(x)
        for y in range(cv.H):
            if y + 0.5 > h:
                cv.blend(x, y, col(x, y, h) if callable(col) else col, a)


def pine(cv, x, base, hgt, col, trunk=None):
    for y in range(int(base - hgt), int(base) + 1):
        t = (y - (base - hgt)) / max(1.0, hgt)
        w = t * hgt * 0.34 + (0.6 if (y % 2) else 0)
        for xx in range(int(x - w), int(x + w) + 1):
            cv.blend(xx, y, col, 1.0)
    if trunk:
        cv.blend(int(x), int(base) + 1, trunk, 1.0)


def p_sunset(cv):
    W, H = cv.W, cv.H
    sky(cv, [(0, [58, 44, 102]), (0.35, [150, 70, 110]), (0.7, [236, 120, 72]), (1, [255, 196, 110])], 9)
    clouds(cv, 2, 7, [246, 150, 130], 11, s=5, cut=0.6, shade=[180, 80, 110])
    cv.glow(8, 9, 7, [255, 170, 90], 0.6)
    cv.disc(8, 9, 3.0, [255, 236, 170])
    cv.each(lambda x, y, o: grad([(0, [96, 60, 96]), (1, [24, 26, 60])], (y - 9) / 7.0) if y >= 9 else None)
    for y in range(9, H):
        w = 3.4 - (y - 9) * 0.25
        for x in range(W):
            if abs(x + 0.5 - 8) < w * (0.6 + 0.4 * rnd(12, x // 2, y)) and y % 2 == 1:
                cv.blend(x, y, [255, 200, 120], 0.75 - (y - 9) * 0.06)
    cv.poly([(0, 9.2), (0, 7.6), (2, 7.0), (3.6, 8.0), (4.6, 9.2)], [44, 30, 52])


def p_flower(cv):
    W, H = cv.W, cv.H
    cv.each(lambda x, y, o: mix([132, 112, 88], [92, 74, 60], y / 12.0 + (fbm(x, y, 4, 3) - 0.5) * 0.4))
    cv.rect(0, 12, W, H, lambda x, y: [120, 78, 46] if y == 12 else [86, 54, 32])
    cv.rect(9, 12, 13, 13, [70, 44, 26], 0.6)
    # 花瓶
    for y in range(7, 13):
        for x in range(4, 13):
            dx = (x + 0.5 - 8) / (2.7 if y >= 9 else 1.3)
            if abs(dx) < 1:
                c = mix([110, 152, 210], [44, 66, 118], (dx + 1) / 2.0)
                cv.blend(x, y, c, 1.0)
    cv.blend(6, 9, [190, 216, 240], 0.9); cv.blend(6, 10, [150, 186, 226], 0.8)
    # 茎と葉
    for (tx, ty) in [(4.5, 3), (8, 1.6), (11.5, 3.6)]:
        for i in range(8):
            t = i / 7.0
            cv.blend(int(8 + (tx - 8) * t), int(7.5 + (ty - 7.5) * t), [60, 120, 52], 1.0)
    cv.disc(5.2, 5.6, 1.1, [80, 150, 64]); cv.disc(10.8, 6, 1.0, [70, 136, 58])
    for (tx, ty, c, cc) in [(4.5, 3, [214, 64, 70], [250, 210, 90]), (8, 1.8, [244, 206, 74], [190, 110, 40]), (11.5, 3.6, [236, 232, 224], [240, 190, 70])]:
        cv.disc(tx, ty, 1.7, c); cv.blend(int(tx), int(ty), cc, 1.0)
        cv.blend(int(tx - 1), int(ty - 1), [255, 255, 255], 0.25)


def p_fruit(cv):
    W, H = cv.W, cv.H
    cv.each(lambda x, y, o: mix([110, 86, 66], [40, 30, 30], x / 15.0 * 0.7 + y / 15.0 * 0.4))
    cv.rect(0, 11, W, H, lambda x, y: mix([236, 230, 214], [170, 160, 150], (x / 15.0) * 0.6 + (y - 11) * 0.08))
    for x in range(2, 15):
        cv.blend(x, 11, [120, 110, 100], 0.4)
    # 鉢
    for y in range(10, 14):
        for x in range(2, 15):
            dx = (x + 0.5 - 8.5) / 5.6
            if abs(dx) < 1 and (y - 10) < 3.2 * math.sqrt(max(0, 1 - dx * dx)):
                cv.blend(x, y, mix([190, 130, 70], [100, 60, 32], (dx + 1) / 2 + (y - 10) * 0.08), 1.0)
    cv.rect(3, 10, 14, 11, [210, 160, 96])
    cv.disc(6.2, 8.6, 2.3, [196, 40, 44]); cv.blend(5, 7, [250, 170, 160], 0.8); cv.blend(6, 6, [90, 60, 30], 1.0)
    cv.disc(10, 8.2, 2.0, [196, 200, 76]); cv.disc(10.3, 6.4, 1.2, [196, 200, 76]); cv.blend(9, 7, [240, 240, 170], 0.7)
    cv.blend(10, 4, [90, 60, 30], 1.0)
    for (gx, gy) in [(12.5, 9), (13.5, 9), (13, 10), (12, 10), (14, 10)]:
        cv.disc(gx, gy, 0.8, [92, 50, 120])
    cv.blend(12, 8, [170, 140, 200], 0.6)


def p_boat(cv):
    W, H = cv.W, cv.H
    sky(cv, [(0, [96, 150, 214]), (1, [196, 222, 244])], 10)
    clouds(cv, 1, 6, [250, 250, 252], 21, s=5, cut=0.55, shade=[200, 210, 230])
    cv.rect(0, 9, 6, 10, [120, 140, 132])
    cv.each(lambda x, y, o: mix([60, 140, 170], [22, 80, 120], (y - 10) / 6.0) if y >= 10 else None)
    for y in range(11, H):
        for x in range(W):
            if rnd(77, x // 2, y) < 0.25:
                cv.blend(x, y, [200, 236, 244], 0.6)
    cv.poly([(4.5, 10), (12.5, 10), (11, 12), (6, 12)], [110, 66, 40])
    cv.rect(5, 10, 12, 11, [150, 96, 56])
    cv.rect(8, 2, 9, 10, [80, 52, 32])
    cv.poly([(9, 2.5), (9, 9.5), (13, 9.5)], lambda x, y: [250, 248, 240] if x < 11 else [214, 210, 204])
    cv.poly([(8, 3.5), (8, 9.5), (5, 9.5)], [232, 226, 214])


def p_mountains(cv):
    W, H = cv.W, cv.H
    sky(cv, [(0, [110, 160, 226]), (1, [214, 228, 242])], 12)
    clouds(cv, 1, 5, [250, 250, 252], 31, s=7, cut=0.6)
    f1 = lambda x: 6.5 + 2.6 * math.sin(x * 0.27 + 1.0) + 1.4 * math.sin(x * 0.71)
    ridge(cv, f1, lambda x, y, h: [236, 240, 246] if y < h + 1.6 + math.sin(x) * 0.6 else mix([150, 166, 196], [130, 148, 180], (y - h) / 5.0))
    f2 = lambda x: 9 + 2.2 * math.sin(x * 0.33 + 3) + 1.2 * math.sin(x * 0.9 + 1)
    ridge(cv, f2, lambda x, y, h: [226, 232, 240] if y < h + 1.0 and h < 8.6 else mix([96, 112, 140], [74, 88, 112], (y - h) / 4.0))
    for y in range(9, 12):
        for x in range(W):
            cv.blend(x, y, [210, 222, 236], 0.22 * fbm(x, y * 3, 6, 33))
    ridge(cv, lambda x: 12.4 + 0.8 * math.sin(x * 0.5), lambda x, y, h: mix([96, 140, 72], [56, 96, 50], (y - h) / 3.0))
    for tx in [1, 3, 5, 24, 26.5, 29, 30.5]:
        pine(cv, tx, 14, 5 + (tx * 7 % 3), [30, 62, 44])


def p_lake(cv):
    W, H = cv.W, cv.H
    sky(cv, [(0, [120, 170, 226]), (1, [230, 236, 240])], 9)
    clouds(cv, 1, 5, [255, 252, 246], 41, s=7, cut=0.6)
    hill = lambda x: 6.6 + 1.6 * math.sin(x * 0.2 + 0.5) + 0.7 * math.sin(x * 0.6)
    ridge(cv, hill, lambda x, y, h: mix([110, 150, 120], [80, 120, 80], (y - h) / 3.0))
    cv.rect(0, 9, W, 10, lambda x, y: [94, 140, 70])
    # 家
    cv.rect(18, 5, 26, 9.5, lambda x, y: [226, 214, 180] if x < 24 else [188, 176, 146])
    cv.poly([(17, 5.4), (22, 1.6), (27, 5.4)], lambda x, y: [176, 64, 50] if x < 22 else [134, 46, 40])
    cv.rect(24, 2, 25, 4, [110, 96, 90])
    for i in range(3):
        cv.blend(25 + i, 1 - i // 2, [220, 220, 224], 0.5 - i * 0.12)
    cv.rect(19, 6.5, 21, 8, [250, 214, 120]); cv.rect(22, 7, 23, 9.5, [92, 58, 34])
    for tx in [3, 6, 9, 12]:
        cv.disc(tx, 6.4 - (tx % 2), 2.4, [52, 104, 52]); cv.blend(tx, 9, [80, 54, 34], 1)
    # 湖（上の景色が揺れて映る）
    src = [row[:] for row in cv.p]
    for y in range(10, H):
        my = 9 - (y - 10) - 1
        for x in range(W):
            sx = x + (1 if (y + x // 4) % 3 == 0 else 0)
            c = src[max(0, my)][min(W - 1, sx)]
            cv.p[y][x] = mix(c, [40, 80, 120], 0.35 + (y - 10) * 0.05)
            if rnd(43, x // 3, y) < 0.18:
                cv.blend(x, y, [230, 240, 246], 0.45)
    for x in [1, 2, 4, 28, 29, 31]:
        for y in range(13, 16 - (x % 2)):
            cv.blend(x, y, [70, 110, 50], 1)


def p_dunes(cv):
    W, H = cv.W, cv.H
    sky(cv, [(0, [70, 90, 156]), (0.6, [214, 150, 130]), (1, [252, 200, 130])], 9)
    cv.glow(24, 7.5, 6, [255, 200, 120], 0.6); cv.disc(24, 7.5, 1.8, [255, 238, 190])
    for layer, (base, amp, fr, ph, lit, sh) in enumerate([(8.6, 1.2, 0.18, 0, [222, 166, 110], [170, 104, 80]),
                                                           (10.6, 1.8, 0.14, 2, [236, 178, 104], [176, 108, 72]),
                                                           (13, 1.6, 0.21, 4, [244, 190, 110], [186, 112, 70])]):
        f = lambda x, b=base, a=amp, q=fr, p=ph: b + a * math.sin(x * q + p)
        ridge(cv, f, lambda x, y, h, q=fr, p=ph, l=lit, s=sh: mix(l, s, 0.5 + 0.5 * math.tanh(math.cos(x * q + p) * 2.5) - min(0.4, (y - h) * 0.08)))
    cac = [60, 104, 62]
    cv.rect(7, 4, 8, 11, cac); cv.rect(5, 5, 6, 9, cac); cv.rect(6, 8, 7, 9, cac)
    cv.rect(9, 6, 10, 9, cac); cv.rect(8, 8, 9, 9, cac); cv.rect(11, 10, 30, 11, [150, 90, 70], 0.25)


def p_tower(cv):
    W, H = cv.W, cv.H
    sky(cv, [(0, [14, 18, 48]), (0.7, [52, 44, 96]), (1, [120, 80, 110])], 23)
    stars(cv, 20, 51, 0.05)
    cv.each(lambda x, y, o: mix([30, 40, 80], [10, 16, 36], (y - 23) / 9.0) if y >= 23 else None)
    for y in range(24, H):
        for x in range(W):
            if rnd(53, x // 2, y) < 0.18:
                cv.blend(x, y, [120, 140, 200], 0.4)
    # 光の帯
    for y in range(0, 14):
        for x in range(8, W):
            t = (x - 8) / 8.0
            if abs(y + 0.5 - (6.5 - t * 3)) < 0.6 + t * 2.2:
                cv.add(x, y, [255, 236, 160], 0.35 * (1 - t * 0.6))
    cv.poly([(0, 32), (0, 22), (3, 20), (6, 21.5), (11, 20.5), (14, 22.5), (16, 23), (16, 32)], lambda x, y: mix([70, 70, 80], [30, 30, 40], (y - 20) / 6.0))
    for y in range(8, 22):
        hw = 1.6 + (y - 8) * 0.07
        for x in range(4, 12):
            dx = x + 0.5 - 8
            if abs(dx) < hw:
                c = [236, 234, 228] if (y // 3) % 2 else [190, 52, 46]
                cv.blend(x, y, mix(c, [40, 40, 60], max(0.0, dx / hw) * 0.55), 1)
    cv.rect(6, 5, 10, 8, [255, 226, 130]); cv.rect(6, 5, 7, 8, [60, 50, 50]); cv.rect(9, 5, 10, 8, [60, 50, 50])
    cv.glow(8, 6.5, 5, [255, 220, 120], 0.6)
    cv.poly([(5.5, 5), (8, 2.4), (10.5, 5)], [120, 36, 36]); cv.rect(5, 8, 11, 9, [80, 70, 70])


def p_waterfall(cv):
    W, H = cv.W, cv.H
    sky(cv, [(0, [130, 180, 230]), (1, [210, 230, 240])], 7)
    for tx in [2, 13]:
        cv.disc(tx, 4, 3, [52, 110, 56])
    cliff = lambda x, y: mix([110, 116, 108], [62, 70, 66], fbm(x, y, 4, 61)) if fbm(x, y * 0.6, 5, 62) < 0.62 else [74, 120, 64]
    cv.rect(0, 5, 5, 26, cliff); cv.rect(11, 5, W, 26, cliff)
    cv.rect(5, 5, 11, 6, [60, 110, 150])
    for y in range(6, 25):
        for x in range(5, 11):
            s = vnoise(x * 3, y * 0.25 - 0.0, 1, 63)
            cv.p[y][x] = mix([120, 180, 220], [244, 250, 252], s * 0.8 + (0.2 if x in (5, 10) else 0))
    cv.rect(0, 25, W, H, lambda x, y: mix([60, 150, 160], [24, 80, 100], (y - 25) / 7.0))
    for y in range(24, 28):
        for x in range(3, 13):
            if rnd(65, x, y) < 0.55 - (y - 24) * 0.12:
                cv.blend(x, y, [246, 250, 252], 0.85)
    for x in [0, 1, 14, 15]:
        cv.rect(x, 22 + (x % 2) * 2, x + 1, 30, [56, 104, 52])


def p_forest(cv):
    W, H = cv.W, cv.H
    cv.each(lambda x, y, o: mix([150, 190, 140], [40, 84, 52], y / 22.0 + (fbm(x, y, 6, 71) - 0.5) * 0.4))
    cv.each(lambda x, y, o: mix([70, 120, 56], [44, 86, 40], (y - 22) / 10.0) if y >= 22 else None)
    # 道（手前ほど広い）
    for y in range(18, H):
        t = (y - 18) / 14.0
        w = 1 + t * 7
        cx = 16 + math.sin(t * 2.5) * 2
        for x in range(W):
            if abs(x + 0.5 - cx) < w:
                cv.blend(x, y, mix([200, 172, 120], [150, 116, 76], rnd(72, x, y) * 0.6), 1)
    for (tx, tw, dark) in [(3, 2, 0.6), (8, 1, 0.3), (11, 1, 0.2), (22, 1, 0.25), (25, 1, 0.35), (29, 2, 0.6)]:
        for y in range(0, 26 + int(dark * 6)):
            for x in range(tx, tx + tw + 1):
                cv.blend(x, y, mix([110, 80, 54], [40, 28, 20], dark + (0.25 if x == tx + tw else 0)), 1)
    for y in range(0, 10):
        for x in range(W):
            n = fbm(x, y, 5, 74)
            if n > 0.42 - y * 0.02:
                cv.blend(x, y, mix([60, 120, 56], [30, 70, 38], n), 1)
    # 差しこむ光
    for y in range(H):
        for x in range(W):
            k = (x - y * 0.55 - 4) % 11
            if k < 2.2:
                cv.add(x, y, [255, 240, 190], 0.16 * (1 - y / 40.0))
    for i in range(22):
        x, y = int(rnd(75, i, 0) * W), 22 + int(rnd(75, i, 1) * 9)
        cv.blend(x, y, [[240, 230, 120], [240, 140, 160], [250, 250, 250]][i % 3], 1)


def p_stars(cv):
    W, H = cv.W, cv.H
    sky(cv, [(0, [8, 10, 34]), (0.7, [30, 40, 90]), (1, [70, 70, 120])], 22)
    for y in range(22):
        for x in range(W):
            d = abs((x - 4) * 0.55 - (y - 0)) - 2
            band = max(0.0, 1 - abs(y - (x * 0.55 + 2)) / 6.0)
            n = fbm(x, y, 4, 81)
            cv.add(x, y, [130, 120, 170], band * n * 0.5)
    stars(cv, 22, 82, 0.06)
    cv.glow(24, 7, 6, [200, 210, 240], 0.25)
    cv.disc(24, 7, 3.6, [244, 238, 212])
    cv.disc(25.6, 6, 3.0, mix([8, 10, 34], [30, 40, 90], 0.3))
    ridge(cv, lambda x: 19 + 2.2 * math.sin(x * 0.18 + 1) + 0.8 * math.sin(x * 0.5), lambda x, y, h: mix([28, 40, 54], [18, 26, 36], (y - h) / 5.0))
    ridge(cv, lambda x: 24 + 1.5 * math.sin(x * 0.25 + 3), lambda x, y, h: mix([24, 44, 40], [14, 28, 26], (y - h) / 6.0))
    for (hx, hy) in [(6, 22), (10, 23), (13, 22)]:
        cv.rect(hx, hy, hx + 3, hy + 2, [40, 36, 40]); cv.poly([(hx - 0.5, hy), (hx + 1.5, hy - 1.6), (hx + 3.5, hy)], [30, 26, 34])
        cv.blend(hx + 1, hy + 1, [255, 210, 110], 1); cv.glow(hx + 1.5, hy + 1.5, 2.4, [255, 190, 90], 0.35)
    for tx in [20, 23, 27, 30]:
        pine(cv, tx, 25 + (tx % 2), 5, [12, 22, 22])


def p_volcano(cv):
    W, H = cv.W, cv.H
    sky(cv, [(0, [30, 16, 20]), (0.4, [96, 34, 26]), (0.62, [180, 70, 34]), (1, [120, 50, 30])])
    for y in range(0, 12):
        for x in range(W):
            n = fbm(x, y, 5, 91)
            if n > 0.45 and abs(x - 16 - (12 - y) * 0.4) < 3 + (12 - y) * 0.9:
                cv.blend(x, y, mix([90, 70, 70], [40, 30, 34], n), min(1.0, (n - 0.45) * 5))
    cv.glow(16, 9, 8, [255, 130, 50], 0.6)
    cv.poly([(2, 32), (13.5, 9.5), (18.5, 9.5), (30, 32)], lambda x, y: mix([70, 50, 46], [34, 26, 28], (x - 8) / 18.0 + fbm(x, y, 3, 92) * 0.3))
    for (x0, ph) in [(15, 0.0), (17.5, 2.0)]:
        for y in range(10, 30):
            x = x0 + math.sin(y * 0.35 + ph) * 1.4 + (y - 10) * (0.2 if ph else -0.25)
            cv.blend(int(x), y, [255, 170, 60], 1); cv.blend(int(x) + 1, y, [220, 80, 30], 0.8)
            cv.glow(x, y, 2.2, [255, 100, 40], 0.12)
    cv.rect(14, 9, 19, 10, [255, 210, 110])
    for i in range(14):
        cv.disc(16 + (rnd(93, i, 0) - 0.5) * 8, 8 - rnd(93, i, 1) * 6, 0.6, [255, 180, 80])
    ridge(cv, lambda x: 28 + math.sin(x * 0.4) * 1.2, [20, 16, 18])


def p_valley(cv):
    W, H = cv.W, cv.H
    sky(cv, [(0, [104, 156, 222]), (1, [220, 232, 242])], 12)
    clouds(cv, 1, 7, [255, 255, 255], 101, s=9, cut=0.57, shade=[200, 208, 226])
    ridge(cv, lambda x: 8 + 3 * math.sin(x * 0.11 + 1) + 1.4 * math.sin(x * 0.37), lambda x, y, h: [236, 240, 246] if y < h + 1.4 and h < 7.5 else mix([140, 156, 186], [116, 134, 166], (y - h) / 4.0))
    ridge(cv, lambda x: 12 + 1.4 * math.sin(x * 0.16 + 2), lambda x, y, h: mix([100, 140, 110], [76, 116, 82], (y - h) / 4.0))
    ridge(cv, lambda x: 15 + 0.8 * math.sin(x * 0.2), lambda x, y, h: grad([(0, [120, 170, 80]), (1, [76, 132, 56])], (y - h) / 16.0))
    # 畑の区画
    for y in range(16, H):
        for x in range(W):
            px, py = (x + y * 0.6) // 7, (y - 16) // 4
            v = _h(104, px, py) % 5
            if v < 3:
                c = [[200, 190, 96], [140, 170, 70], [170, 130, 80]][v]
                cv.blend(x, y, c, 0.55 if (x + y) % 2 else 0.45)
    # 手前に向かって太くなる川
    for y in range(13, H):
        t = (y - 13) / float(H - 13)
        cx = 32 + math.sin(t * 5.5) * 14 * t
        w = 0.6 + t * 4
        for x in range(W):
            d = abs(x + 0.5 - cx)
            if d < w:
                cv.blend(x, y, mix([150, 196, 232], [70, 130, 180], t) if d < w - 0.8 else [226, 236, 244], 1)
    for i in range(40):
        x, y = rnd(105, i, 0) * W, 15 + rnd(105, i, 1) * 14
        cv.disc(x, y, 0.7 + (y - 15) * 0.06, [44, 90, 44])


def p_sea(cv):
    W, H = cv.W, cv.H
    sky(cv, [(0, [82, 146, 216]), (1, [204, 228, 244])], 13)
    clouds(cv, 2, 8, [255, 255, 255], 111, s=8, cut=0.6, shade=[214, 222, 236])
    cv.glow(46, 4, 6, [255, 250, 220], 0.4); cv.disc(46, 4, 1.6, [255, 252, 236])
    cv.each(lambda x, y, o: mix([60, 140, 196], [24, 90, 150], (y - 13) / 19.0) if y >= 13 else None)
    for y in range(14, H):
        for x in range(W):
            if rnd(112, (x + y * 2) // 3, y) < 0.16:
                cv.blend(x, y, [210, 240, 250], 0.55)
    for y in range(13, H):
        for x in range(W):
            if abs(x - 46) < 2 + (y - 13) * 0.3 and (x + y) % 3 == 0:
                cv.blend(x, y, [255, 252, 230], 0.6)
    cliff = lambda x, y: mix([196, 186, 160], [120, 108, 92], (x / 22.0) * 0.6 + fbm(x, y, 4, 113) * 0.5)
    cv.poly([(0, 6), (8, 5), (16, 7), (21, 10), (24, 18), (27, 24), (30, 32), (0, 32)], cliff)
    cv.poly([(0, 6), (8, 5), (16, 7), (21, 10), (19, 10.8), (10, 8), (0, 8.4)], [92, 150, 70])
    cv.poly([(22, 26), (40, 32), (22, 32)], [230, 214, 170])
    for y in range(24, H):
        for x in range(22, 46):
            if abs(x - (22 + (y - 24) * 2.4)) < 1.2:
                cv.blend(x, y, [250, 252, 252], 0.85)
    for (gx, gy) in [(34, 6), (38, 8), (30, 4)]:
        cv.blend(gx, gy, [60, 60, 70], 1); cv.blend(gx + 1, gy - 1, [60, 60, 70], 1); cv.blend(gx - 1, gy - 1, [60, 60, 70], 1)


def p_castle(cv):
    W, H = cv.W, cv.H
    sky(cv, [(0, [70, 94, 168]), (0.5, [216, 156, 160]), (1, [252, 214, 150])], 30)
    clouds(cv, 3, 14, [255, 220, 200], 121, s=9, cut=0.6, shade=[200, 140, 160])
    cv.glow(50, 26, 10, [255, 220, 150], 0.5); cv.disc(50, 26, 2.4, [255, 244, 210])
    ridge(cv, lambda x: 27 + 2 * math.sin(x * 0.12 + 1), lambda x, y, h: mix([150, 130, 160], [120, 106, 140], (y - h) / 5.0))
    ridge(cv, lambda x: 34 - 12 * math.exp(-((x - 24) / 13.0) ** 2) + math.sin(x * 0.5) * 0.4, lambda x, y, h: mix([96, 130, 70], [52, 84, 46], (y - h) / 12.0 + fbm(x, y, 4, 122) * 0.2))
    stone = lambda x, y: mix([206, 196, 180], [150, 140, 130], (0.6 if x > 28 else 0.1) + rnd(123, x, y // 2) * 0.2)
    cv.rect(13, 15, 35, 23, stone)
    for x in range(13, 35, 2):
        cv.rect(x, 14, x + 1, 15, stone)
    for (tx, ty, tw) in [(10, 9, 5), (22, 6, 5), (33, 10, 5)]:
        cv.rect(tx, ty + 2, tx + tw, 23, stone)
        for x in range(tx, tx + tw, 2):
            cv.rect(x, ty + 1, x + 1, ty + 2, stone)
        cv.poly([(tx - 0.8, ty + 2.2), (tx + tw / 2.0, ty - 4), (tx + tw + 0.8, ty + 2.2)], lambda x, y: [70, 74, 120] if x < tx + tw / 2.0 else [48, 52, 90])
        cv.rect(tx + tw // 2, ty + 5, tx + tw // 2 + 1, ty + 7, [255, 214, 120])
    cv.rect(24, 0, 25, 3, [90, 70, 50]); cv.rect(25, 0, 28, 2, [200, 50, 50])
    cv.rect(23, 18, 26, 23, [70, 50, 40]); cv.rect(24, 17, 25, 18, [70, 50, 40])
    for wx in [16, 19, 29, 32]:
        cv.rect(wx, 17, wx + 1, 19, [255, 210, 120])
    # 城への道
    for y in range(23, H):
        t = (y - 23) / float(H - 23)
        cx = 24.5 + math.sin(t * 4) * 6 * t
        for x in range(W):
            if abs(x + 0.5 - cx) < 0.8 + t * 3:
                cv.blend(x, y, [196, 170, 120], 1)
    for i in range(26):
        x, y = rnd(124, i, 0) * W, 25 + rnd(124, i, 1) * 22
        if abs(x - 24.5) > 5:
            cv.disc(x, y, 1.0 + (y - 20) * 0.04, [40, 80, 42]); cv.blend(int(x - 0.5), int(y - 0.5), [80, 130, 60], 0.8)


def p_aurora(cv):
    W, H = cv.W, cv.H
    sky(cv, [(0, [6, 10, 30]), (0.7, [14, 30, 60]), (1, [30, 60, 90])], 34)
    stars(cv, 34, 131, 0.05)
    # 光のカーテン：縦に伸びる帯がゆれる
    for x in range(W):
        for band, (y0, amp, ph, col, top) in enumerate([(12, 4, 0.0, [70, 240, 160], [200, 90, 210]), (19, 3, 2.2, [80, 220, 200], [120, 120, 240])]):
            base = y0 + math.sin(x * 0.09 + ph) * amp + math.sin(x * 0.27 + ph * 2) * 1.5
            k = 0.4 + 0.6 * fbm(x, band * 7, 3, 132 + band)
            for y in range(0, 34):
                d = base - y
                if 0 <= d < 14:
                    a = (1 - d / 14.0) ** 1.4 * k
                    if d < 1.5: a = k * (d / 1.5) * 1.1
                    cv.add(x, y, mix(col, top, d / 14.0), a * 0.95)
    peaks = [(20, 18, 17.0), (46, 14, 13.0), (2, 8, 8.0), (62, 9, 8.0)]
    mh = lambda x: 34 - max(hh * max(0.0, 1 - abs(x - px) / wd) for (px, hh, wd) in peaks) + math.sin(x * 0.9) * 0.5
    def snow(x, y, h):
        px = min(peaks, key=lambda p: abs(x - p[0]) / p[2])[0]
        lit = x < px
        if y < 26 + math.sin(x * 1.3) * 1.5:
            return [222, 232, 246] if lit else [150, 170, 200]
        return mix([60, 76, 104] if lit else [36, 46, 70], [20, 26, 40], (y - 26) / 8.0)
    ridge(cv, mh, snow)
    cv.rect(0, 34, W, 36, [200, 214, 230])
    # 湖に映る
    src = [row[:] for row in cv.p]
    for y in range(36, 52):
        my = 34 - (y - 36) - 1
        for x in range(W):
            c = src[max(0, my)][min(W - 1, x + (1 if (y + x // 5) % 4 == 0 else 0))]
            cv.p[y][x] = mix(c, [8, 20, 40], 0.4 + (y - 36) * 0.02)
    cv.rect(0, 52, W, H, lambda x, y: mix([230, 238, 248], [170, 186, 210], (y - 52) / 12.0 + rnd(133, x, y) * 0.15))
    for (tx, base, hh) in [(3, 56, 14), (8, 55, 11), (12, 57, 9), (52, 56, 12), (57, 55, 15), (61, 57, 10)]:
        pine(cv, tx, base, hh, [12, 22, 26])
        for y in range(int(base - hh) + 2, int(base), 3):
            cv.blend(tx - 1, y, [210, 224, 236], 0.8)


ARTS = [('SUNSET', 1, 1, p_sunset), ('FLOWER', 1, 1, p_flower), ('FRUIT', 1, 1, p_fruit), ('BOAT', 1, 1, p_boat),
        ('MOUNTAINS', 2, 1, p_mountains), ('LAKE', 2, 1, p_lake), ('DUNES', 2, 1, p_dunes),
        ('TOWER', 1, 2, p_tower), ('WATERFALL', 1, 2, p_waterfall),
        ('FOREST', 2, 2, p_forest), ('STARS', 2, 2, p_stars), ('VOLCANO', 2, 2, p_volcano),
        ('VALLEY', 4, 2, p_valley), ('SEA', 4, 2, p_sea), ('CASTLE', 4, 3, p_castle), ('AURORA', 4, 4, p_aurora)]


def render(name, w, h, fn):
    cv = Canvas(w * 16, h * 16)
    fn(cv)
    return cv.finish(_h(len(name), w, h))


def make(extra, Img):
    for i, (name, w, h, fn) in enumerate(ARTS):
        pix = render(name, w, h, fn)
        for j in range(h):
            for k in range(w):
                tile = Img()
                for y in range(16):
                    for x in range(16):
                        tile.set(x, y, pix[j * 16 + y][k * 16 + x])
                extra['PAINT_' + name + '_' + str(j * w + k)] = tile
