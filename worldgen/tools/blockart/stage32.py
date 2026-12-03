# ロードマップ 第 32 段階の見た目：アメジストの芽（小・中・大）、調律されたスカルクセンサー
def make(g, put, T, col, s):
    N, Img, sc, mixc, hsh, plant_cut = g['N'], g['Img'], g['sc'], g['mixc'], g['hsh'], g['plant_cut']
    pal = {'a': [168, 136, 232], 'b': [220, 200, 255], 'c': [120, 86, 180], 'd': [96, 66, 150]}
    # 小さな芽：根元に小さな粒が 3 つ
    small = plant_cut(['................'] * 11 + ['................', '.......b........', '......aba..a....', '..a..cabac.ab...', '.abc.caaac.acd..'], pal)
    # 中くらいの芽：短い柱が 3 本
    medium = plant_cut(['................'] * 8 + ['.......b........', '......aba.......', '......abc...b...', '..b...abc..aba..', '.aba..abc..abc..', '.abc.cabcd.abc..', '.abcdcaaacdaac..', '..aaaaaaaaaaa...'], pal)
    # 大きな芽：高い柱と脇の柱
    large = plant_cut(['................'] * 4 + ['.......b........', '......aba.......', '......abc.......', '......abc...b...', '..b...abc..aba..', '.aba..abc..abc..', '.abc..abc..abc..', '.abc.cabcd.abc..',
                                                  '.abc.cabcd.abc..', '.abcdcabcdcabc..', '.aaaaaaaaaaaaa..', '................'], pal)
    put('SMALL_AMETHYST_BUD', small, cut=small)
    put('MEDIUM_AMETHYST_BUD', medium, cut=medium)
    put('LARGE_AMETHYST_BUD', large, cut=large)
    # 調律されたスカルクセンサー：横の下側にアメジストの筋、上面の縁に紫の縁取り
    for key, src in (('CALIBRATED_SCULK_SENSOR', 'SCULK_SENSOR'), ('CALIBRATED_SCULK_SENSOR_ON', 'SCULK_SENSOR_ON')):
        side = T[src]['side'].copy(); top = T[src]['top'].copy()
        for x in range(N):
            for y in range(9, 16):
                if (x + y * 3) % 7 == 0 or (y == 15 and x % 3 != 1): side.set(x, y, sc([150, 112, 214], 0.85 + 0.25 * ((hsh(321, x, y) % 3) / 2.0)))
        for i in range(N):
            for (x, y) in ((i, 0), (i, 15), (0, i), (15, i)):
                top.set(x, y, sc([140, 104, 206], 0.9 + 0.2 * ((hsh(322, x, y) % 3) / 2.0)))
        put(key, side, top, T[src]['bottom'])
