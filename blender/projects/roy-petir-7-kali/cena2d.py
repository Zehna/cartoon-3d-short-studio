# cena2d.py : Roy (baju oranye) + awan hitam pengikut + petir + papan tahun/penghitung.
from ajuda import *
from ator25 import Ator2 as Ator, parede
import elenco
from bonecos import EL, D, simples, F as cat   # cat isi; nama F tertimpa scene F dan aktor _F
import plano

# Roy: seragam oranye kontras latar hijau/biru, topi slouch penjaga taman
EL['roy'] = D(EL['fazend'], chapeu='slouch',
              roupa=lambda *a: simples(*a, cor=('#FFB03A', '#F07D18', '#C85E0E', '#8A3E06'), cinto='#5A3420'))

def roy(P, K, caras, q0, q1, **k):
    return Ator('roy', P, K, caras, q0, q1, U=.64, sem=2, **k)

# ------------------------------------------------------------------ awan & petir
def awan(Q, q, P, tangan=0, marah=True, skala=1.0):
    """awan hitam kecil berwajah; tangan=1 mengangkat tangan menyerah"""
    bob = .05 * math.sin(q * .11)
    def fn(c):
        c.save(); c.translate(0, bob); c.scale(skala, skala)
        for (x, y, rx, ry) in ((0, 0, .78, .42), (-.52, .10, .46, .32), (.52, .10, .46, .32), (-.22, -.20, .48, .36), (.28, -.18, .44, .34)):
            c.drawPath(el(x, y, rx, ry), cat('#3A3648', 1, gl((x, y - ry), (x, y + ry), ['#5A5470', '#3A3648', '#26222F'], None)))
        for (x, y, rx, ry) in ((0, 0, .78, .42), (-.52, .10, .46, .32), (.52, .10, .46, .32)):
            c.drawPath(el(x, y, rx, ry), S(.035))
        if tangan:
            for s in (-1, 1):
                c.drawLine(s * .72, .05, s * 1.02, -.48, S(.11))
                c.drawLine(s * .72, .05, s * 1.02, -.48, S(.06, '#4A445E'))
                c.drawPath(el(s * 1.04, -.52, .11, .13), cat('#FBF6F0')); c.drawPath(el(s * 1.04, -.52, .11, .13), S(.03))
        # mata + mulut
        for s in (-1, 1):
            c.drawPath(el(s * .24, -.02, .085, .11), cat('#FFFFFF'))
            c.drawPath(el(s * .24, .01, .04, .055), cat('#1A1420'))
            if marah: c.drawLine(s * .36, -.24, s * .13, -.13, S(.045))
        c.drawPath(cur([(-.16, .24), (0, .16), (.16, .24)]) if marah else cur([(-.15, .18), (0, .27), (.15, .18)]), S(.04, '#14101C'))
        c.restore()
    sprite(Q, q, P, 1.0, fn, (-1.35, 1.35, -1.05, .75), sombra=0)

def petir(Q, q, atas, bawah, q0):
    """sambaran zigzag dari awan ke sasaran, hidup q0-2..q0+9"""
    t = q - q0
    if not -2 <= t <= 9: return
    a = 1.0 if t <= 4 else max(0., 1 - (t - 4) / 6)
    pts = []
    for i in range(7):
        u = i / 6
        p = [atas[j] + (bawah[j] - atas[j]) * u for j in range(3)]
        if 0 < i < 6: p[0] += (.16 if i % 2 else -.16) * (1 - u * .4)
        pts.append(p)
    tela = [proj(q, p)[0] for p in pts]
    def fn(c):
        for w, cor in ((17, '#FFB020'), (9, '#FFD23E'), (4, '#FFF6D0')):
            for i in range(6):
                c.drawLine(float(tela[i][0]), float(tela[i][1]), float(tela[i + 1][0]), float(tela[i + 1][1]), S(w, cor, a))
    Q.pinta(fn)
    p, z, f = proj(q, bawah)
    Q.estrela(float(p[0]), float(p[1]), 120 * a, '#FFE070', a, q * 23, 6)
    Q.brilho(float(p[0]), float(p[1]), 190 * a, '#FFD860', .5 * a)

def api(Q, q, P, q0, skala=1.0):
    """api kecil menyala di titik P sejak q0"""
    if q < q0: return
    def fn(c):
        for i, (dx, h, cor) in enumerate(((-.14, .34, '#E85A18'), (0, .48, '#F07D18'), (.14, .36, '#E85A18'), (0, .30, '#FFD23E'))):
            w = .13 * (1 + .12 * math.sin(q * .9 + i * 2))
            p = cur([(dx - w, 0), (dx - w * .5, -h * .55), (dx + .03 * math.sin(q * .7 + i), -h), (dx + w * .6, -h * .5), (dx + w, 0)], True, .6)
            c.drawPath(p, cat(cor, .92)); c.drawPath(p, S(.018, '#8A2E06', .8))
    sprite(Q, q, P, skala, fn, (-.55, .55, -.75, .15), sombra=0)

def asap(Q, q, P, q0):
    if q >= q0:
        poeira(Q, q, lambda k: P, .34, q0, cont=(q0, q0 + 70), vida=34, alfa=.55,
               cor=('#4A4456', '#7E7690', '#B8B0C4'), vz=1.6, seed=q0 % 17, prof=False)

# ------------------------------------------------------------------ papan tulisan
import skia as _skia
def letra_papan(c, teks, dy, t, cor, larg):
    """Teks papan. JANGAN pakai letra() engine di sini: ukuran font papan < 1 satuan
    dan hinting default Skia pada ukuran sekecil itu menghancurkan glyph sempit
    (huruf I hilang, spasi runtuh -> 'PETR', 'SAMBARAN1'). Gambar pada 100x
    ukuran dengan hinting mati, lalu skala turun."""
    K = 100.
    ft = _skia.Font(fonte(), t * K); ft.setHinting(_skia.FontHinting.kNone)
    w = ft.measureText(teks)
    if w > larg * K:
        t *= larg * K / w; ft = _skia.Font(fonte(), t * K); ft.setHinting(_skia.FontHinting.kNone)
        w = ft.measureText(teks)
    b = _skia.TextBlob.MakeFromString(teks, ft)
    c.save(); c.scale(1 / K, 1 / K)
    c.drawTextBlob(b, -w / 2, (dy + t * .36) * K, S(t * K * .05, '#16241F'))
    c.drawTextBlob(b, -w / 2, (dy + t * .36) * K, cat(cor))
    c.restore()

def papan(Q, q, x, y, z, baris, w=1.55):
    """baris = [(teks, ukuran, warna, geser_y)] digambar di muka papan mundo.py"""
    def fn(c):
        c.drawPath(ret(-w / 2, -.48, w / 2, .48, .05), cat('#27433A', 1, gl((0, -.48), (0, .48), ['#35604F', '#27433A', '#1A2E28'], None)))
        c.drawPath(ret(-w / 2, -.48, w / 2, .48, .05), S(.035, '#5A3A24'))
        c.drawPath(ret(-w / 2 + .07, -.41, w / 2 - .07, .41, .04), S(.016, '#E8D8A8', .8))
        for teks, t, cor, dy in baris:
            letra_papan(c, teks, dy, t, cor, w - .24)
    parede(Q, q, (x, y - .02, z), 1.0, fn, (-w / 2 - .1, w / 2 + .1, -.62, .62))

def papan_tahun(Q, q, tahun, n, q_sambar, x=1.12, y=2.1, z=1.82, w=1.55):
    k = n if q >= q_sambar else n - 1
    papan(Q, q, x, y, z, [(str(tahun), .40, '#FFF3D0', -.20), (f'SAMBARAN {k}', .27, '#FFD23E', .22)], w=w)

# ------------------------------------------------------------------ benda di tangan
def kaleng(c, s, q):
    x, y = s.J['D']
    c.save(); c.translate(float(x) + .10, float(y) + .16); c.rotate(-8)
    c.drawPath(ret(-.17, -.20, .17, .22, .04), cat('#8E96A8', 1, gl((-.17, 0), (.17, 0), ['#C8D0DC', '#8E96A8', '#5E6678'], None)))
    c.drawPath(ret(-.17, -.20, .17, .22, .04), S(.03))
    c.drawPath(ret(-.17, -.05, .17, .08, .02), cat('#3E8AC8')); c.drawPath(ret(-.17, -.05, .17, .08, .02), S(.02))
    c.drawPath(cur([(-.13, -.20), (-.13, -.34), (.13, -.34), (.13, -.20)]), S(.035, '#5E6678'))
    c.restore()

def siram(c, s, q):
    x, y = s.J['D']
    c.save(); c.translate(float(x) + .12, float(y) + .14); c.rotate(24)
    c.drawPath(cur([(-.20, .20), (-.22, -.08), (0, -.24), (.22, -.08), (.20, .20)], True, .5), cat('#3E9E6A', 1, gl((-.2, 0), (.2, 0), ['#6CC88A', '#3E9E6A', '#256844'], None)))
    c.drawPath(cur([(-.20, .20), (-.22, -.08), (0, -.24), (.22, -.08), (.20, .20)], True, .5), S(.03))
    c.drawLine(.16, .05, .52, -.22, S(.09, '#256844')); c.drawLine(.16, .05, .52, -.22, S(.05, '#3E9E6A'))
    c.drawPath(el(.56, -.25, .09, .06), cat('#256844')); c.drawPath(el(.56, -.25, .09, .06), S(.025))
    c.restore()

def setir(c, s, q):
    x, y = .30, .78
    c.drawPath(el(x, y, .34, .34), S(.075, '#2A2730'))
    c.drawPath(el(x, y, .34, .34), S(.04, '#4A4456'))
    for a in (90, 210, 330):
        c.drawLine(x, y, x + .32 * math.cos(math.radians(a)), y + .32 * math.sin(math.radians(a)), S(.045, '#4A4456'))
    c.drawPath(el(x, y, .09, .09), cat('#8E96A8')); c.drawPath(el(x, y, .09, .09), S(.025))

def pancing(c, s, q):
    x, y = s.J['D']
    c.drawLine(float(x), float(y), float(x) + 1.55, float(y) - 1.05, S(.045))
    c.drawLine(float(x), float(y), float(x) + 1.55, float(y) - 1.05, S(.022, '#7A4A2E'))
    c.drawLine(float(x) + 1.55, float(y) - 1.05, float(x) + 1.72, float(y) + .55, S(.012, '#E8E4DA', .9))
    c.drawPath(el(float(x) + 1.72, float(y) + .60, .045, .07), cat('#E8322E'))

# ------------------------------------------------------------------- A hook
@uma
def _A():
    return roy([(0, (-.28, .6))],
               {0: dict(E=(-.42, .90), D=(.42, .90), r=6), 20: dict(cab=-8), 27: dict(E=(-.72, -.55), D=(.72, -.55), ag=.18, ramp=3),
                40: dict(E=(-.50, .30), D=(.55, -.15), ag=.05), 48: dict(D=(.62, -.42), E=(-.42, .85), cab=4),
                84: dict(D=(.62, -.30), inc=3)},
               [(0, 'neutro'), (20, 'duvida'), (27, 'susto'), (45, 'uau'), (60, 'orgulho')], 0, 98,
               olhar=[(0, None), (14, (0, 1.0, 2.9)), (45, None)])

def A(Q, q):
    pinta(Q, q, [_A()])
    awan(Q, q, (-.28, 1.05, 2.85))
    petir(Q, q, (-.28, 1.05, 2.55), (-.28, .6, 1.85), 27)
    papan(Q, q, 1.12, 2.1, 1.82, [('7x', .52, '#FFD23E', -.18), ('PETIR', .25, '#FFF3D0', .24)])
    if q >= 60: exclama(Q, q, (-.62, .6, 2.2), 60, txt='!', cor='#FFD23E', esc=.9, dur=30)

# ------------------------------------------------------------------- B awan mengintip
@uma
def _B():
    return roy([(99, (-.65, .7)), (167, (-.25, .7))],
               {99: dict(E=(-.42, .90), D=(.42, .90), r=8), 122: dict(cab=-7, r=14), 148: dict(r=-6), 160: dict(cab=6)},
               [(99, 'neutro'), (122, 'duvida'), (150, 'confuso')], 99, 167,
               olhar=[(99, None), (120, (-2.6, 2.6, 2.2)), (150, None)])

def B(Q, q):
    pinta(Q, q, [_B()])
    x = -2.45 + 1.35 * max(0., min(1., (q - 109) / 45))    # awan bergeser mengikuti Roy
    awan(Q, q, (x, 3.15, 2.80), skala=.85)

# ------------------------------------------------------------------- C perkenalan
@uma
def _C():
    return roy([(168, (-.55, .7))],
               {168: dict(E=(-.42, .90), D=(.42, .90)), 172: dict(D=(.78, -.30), cab=3), 205: dict(D=(.55, .25)),
                231: dict(E=(-.55, -.20), D=(.55, -.20), cab=-4), 258: dict(E=(-.42, .85), D=(.42, .85), cab=0)},
               [(168, 'orgulho'), (205, 'sorri'), (237, 'duvida'), (258, 'neutro')], 168, 274,
               olhar=[(168, None), (226, (-.55, 1.1, 2.9)), (232, None)])

def C(Q, q):
    pinta(Q, q, [_C()])
    papan(Q, q, 0, 3.4, 2.35, [('ROY SULLIVAN', .42, '#FFF3D0', -.20), ('PENJAGA TAMAN', .34, '#FFD23E', .22)], w=3.1)
    x = 1.9 - 2.45 * max(0., min(1., (q - 190) / 47))      # awan berhenti di atas kepala Roy
    awan(Q, q, (x, 1.15, 2.85), skala=.9)

# ------------------------------------------------------------------- D 1942 menara
@uma
def _D():
    return roy([(275, (-1.15, 2.2)), (340, (-.25, .85)), (372, (.15, .65)), (400, (.25, .65))],
               {275: dict(E=(-.60, -.30), D=(.60, -.30), r=24, fr=12), 333: dict(E=(-.70, .15), D=(.70, -.45), fr=14),
                372: dict(E=(-.78, -.65), D=(.78, -.65), pula=.22, ag=.1, ramp=3), 384: dict(pula=0, ag=.30),
                396: dict(E=(-.45, .75), D=(.45, .75), ag=.08, cab=7)},
               [(275, 'medo'), (333, 'grita'), (372, 'susto'), (390, 'cansado')], 275, 400,
               olhar=[(275, (-1.9, 3.6, 3.8)), (340, None)])

def D(Q, q):
    pinta(Q, q, [_D()])
    api(Q, q, (-1.9, 3.35, 4.30), 275, 3.6); api(Q, q, (-2.5, 3.3, 3.45), 275, 2.4); api(Q, q, (-1.3, 3.3, 3.55), 275, 2.5)
    asap(Q, q, (-1.9, 3.4, 4.7), 275)
    awan(Q, q, (.15, 1.1, 2.9))
    petir(Q, q, (.15, 1.1, 2.6), (.28, .65, .12), 372)
    papan_tahun(Q, q, 1942, 1, 372)
    if 372 <= q <= 398:   # sepatu terbang
        t = (q - 372) / 26; p, z, f = proj(q, (.35 + 1.1 * t, .6, .25 + 1.5 * t - 1.3 * t * t))
        Q.pinta(lambda c: (c.save(), c.translate(float(p[0]), float(p[1])), c.rotate(q * 14),
                           c.drawPath(ret(-.16, -.07, .20, .08, .05), cat('#5A3420')), c.drawPath(ret(-.16, -.07, .20, .08, .05), S(.03)), c.restore()))

# ------------------------------------------------------------------- E 1969 truk
def setir_kabin(Q, q):
    """setir di jendela kabin, digambar ruang-layar supaya tidak tertutup pintu truk"""
    p, z, f = proj(q, (.74, 1.02, 1.48)); r = f / z * .235
    def fn(c):
        c.drawPath(el(float(p[0]), float(p[1]), r, r), S(r * .20, '#2A2730'))
        c.drawPath(el(float(p[0]), float(p[1]), r, r), S(r * .11, '#4A4456'))
        for a in (90, 210, 330):
            c.drawLine(float(p[0]), float(p[1]),
                       float(p[0]) + r * .94 * math.cos(math.radians(a)),
                       float(p[1]) + r * .94 * math.sin(math.radians(a)), S(r * .12, '#4A4456'))
        c.drawPath(el(float(p[0]), float(p[1]), r * .26, r * .26), cat('#8E96A8'))
        c.drawPath(el(float(p[0]), float(p[1]), r * .26, r * .26), S(r * .07))
    Q.pinta(fn)

@uma
def _E():
    # Roy duduk DI DALAM kabin: posisi di tengah kabin truk (.57, 1.62),
    # badan bawah tertutup pintu truk oleh depth, kepala+tangan di jendela kabin.
    return roy([(401, (.57, 1.62))],
               {401: dict(E=(-.08, .30), D=(.62, .30), ag=.30, r=10), 450: dict(cab=3), 477: dict(E=(-.70, -.60), D=(.75, -.60), ag=.22, ramp=3),
                492: dict(E=(-.08, .30), D=(.62, .30), ag=.30, cab=8)},
               [(401, 'foco'), (460, 'neutro'), (477, 'susto'), (492, 'confuso')], 401, 504, base=lambda q: (0, 0, .62),
               olhar=[(401, (3.5, 1.2, 1.3)), (477, None)])

def E(Q, q):
    pinta(Q, q, [_E()])
    setir_kabin(Q, q)
    awan(Q, q, (.57, 1.95, 3.05))
    petir(Q, q, (.57, 1.95, 2.85), (.57, 1.62, 2.22), 477)
    papan_tahun(Q, q, 1969, 2, 477, x=-1.30, y=1.0, w=1.28)
    asap(Q, q, (.57, 1.55, 2.30), 477)
    if q >= 477: api(Q, q, (.57, 1.50, 2.16), 477, .38)   # alis/rambut hangus berasap
    if q >= 477: exclama(Q, q, (.02, .7, 2.55), 477, txt='!', cor='#FFD23E', esc=.9, dur=28)

# ------------------------------------------------------------------- F 1970 kebun
@uma
def _F():
    return roy([(505, (-.15, .65))],
               {505: dict(E=(-.42, .90), D=(.62, .55), r=16, fr=8), 543: dict(D=(.70, .38), fr=12),
                564: dict(E=(-.75, -.60), D=(.80, -.35), ag=.16, ramp=3), 582: dict(E=(-.45, .70), D=(.60, .60), ag=.05, cab=6)},
               [(505, 'calmo'), (543, 'neutro'), (564, 'susto'), (582, 'cansado')], 505, 597, frente=siram,
               olhar=[(505, (.8, 2.2, .4)), (564, None)])

def F(Q, q):
    pinta(Q, q, [_F()])
    awan(Q, q, (-.15, 1.1, 2.9))
    petir(Q, q, (-.15, 1.1, 2.6), (-.42, .65, 1.45), 564)
    papan_tahun(Q, q, 1970, 3, 564)
    asap(Q, q, (-.42, .65, 1.55), 564)

# ------------------------------------------------------------------- G 1972 pos jaga
@uma
def _G():
    return roy([(598, (0, .65))],
               {598: dict(E=(-.42, .90), D=(.42, .90)), 640: dict(cab=-6), 667: dict(E=(-.72, -.72), D=(.72, -.72), ag=.18, ramp=3),
                682: dict(E=(-.55, -.35), D=(.55, -.35), ag=.06, cab=5)},
               [(598, 'neutro'), (632, 'duvida'), (667, 'grita'), (684, 'medo')], 598, 692,
               olhar=[(598, None), (630, (0, 1.1, 2.9)), (667, None)])

def G(Q, q):
    pinta(Q, q, [_G()])
    awan(Q, q, (0, 1.15, 3.05), skala=.9)
    petir(Q, q, (0, 1.15, 2.75), (0, .65, 2.05), 667)
    api(Q, q, (0, .6, 2.02), 667, .85)
    papan_tahun(Q, q, 1972, 4, 667)

# ------------------------------------------------------------------- H kaleng air
@uma
def _H():
    return roy([(693, (0, .6))],
               {693: dict(E=(-.42, .90), D=(.55, .45)), 708: dict(D=(.72, -.62), E=(-.50, .70), cab=5, inc=3),
                745: dict(D=(.68, -.45), cab=-3)},
               [(693, 'neutro'), (715, 'orgulho'), (740, 'sorri')], 693, 757, frente=kaleng)

def H(Q, q):
    pinta(Q, q, [_H()])
    awan(Q, q, (-1.15, 1.6, 2.7), skala=.8)
    if q >= 723: exclama(Q, q, (.85, .6, 2.35), 723, txt='!', cor='#3E8AC8', esc=.85, dur=30)

# ------------------------------------------------------------------- I 1973 awan mengejar
@uma
def _I():
    return roy([(758, (-.55, .6)), (840, (.15, .6)), (938, (.2, .6))],
               {758: dict(E=(-.55, .35), D=(.60, .45), r=20, fr=10), 820: dict(cab=-8, fr=12),
                861: dict(E=(-.72, -.72), D=(.72, -.72), ag=.18, ramp=3), 880: dict(D=(.55, -.95), E=(-.50, -.30), cab=6),
                899: dict(D=(.30, -1.08), E=(-.45, .55), cab=9), 922: dict(D=(.62, -.25), E=(-.42, .80), cab=2)},
               [(758, 'medo'), (820, 'susto'), (861, 'grita'), (899, 'cansado'), (922, 'sorri')], 758, 938, frente=kaleng,
               olhar=[(758, (-2.5, 1.4, 2.6)), (845, None)])

def I(Q, q):
    pinta(Q, q, [_I()])
    x = -2.3 + 2.5 * max(0., min(1., (q - 790) / 60))
    awan(Q, q, (x, 1.15, 2.95))
    petir(Q, q, (.2, 1.15, 2.65), (.2, .6, 2.05), 861)
    if 861 <= q < 899: api(Q, q, (.2, .55, 2.02), 861, .85)
    if q >= 899:   # air menyiram kepala
        r = random.Random(4); L_ = []
        for j in range(72):
            t = ((q - 899) * .05 + j * .37) % 1
            p, z, f = proj(q, (.2 + r.uniform(-.30, .30), .55, 2.35 - 1.15 * t))
            L_.append((p, f / z * .036, .9 * (1 - t)))
        Q.pinta(lambda c: [c.drawPath(el(float(p[0]), float(p[1]), w, w * 1.7), cat('#7AC4F0', a)) for p, w, a in L_])
    papan_tahun(Q, q, 1973, 5, 861, x=-1.30, y=1.1, w=1.28)

# ------------------------------------------------------------------- J 1976 lari
@uma
def _J():
    return roy([(939, (-.85, .7)), (1000, (.25, .7)), (1011, (.38, .7)), (1040, (.45, .7))],
               {939: dict(E=(-.62, .20), D=(.62, -.35), r=26, fr=16), 975: dict(E=(-.62, -.35), D=(.62, .20), fr=16, cab=-7),
                1011: dict(E=(-.78, -.65), D=(.78, -.65), pula=.20, ramp=3), 1024: dict(pula=0, ag=.34, inc=7),
                1038: dict(E=(-.45, .75), D=(.45, .75), ag=.12, inc=4)},
               [(939, 'medo'), (985, 'susto'), (1011, 'grita'), (1028, 'cansado')], 939, 1040,
               olhar=[(939, (-2.2, 1.2, 2.6)), (1000, None)])

def J(Q, q):
    pinta(Q, q, [_J()])
    x = -1.7 + 2.1 * max(0., min(1., (q - 950) / 55))
    awan(Q, q, (x, 1.15, 2.9))
    petir(Q, q, (.38, 1.15, 2.6), (.52, .7, .14), 1011)
    papan_tahun(Q, q, 1976, 6, 1011, x=1.42, y=2.6)

# ------------------------------------------------------------------- K 1977 memancing
@uma
def _K():
    return roy([(1041, (-.1, .55))],
               {1041: dict(E=(.18, .68), D=(.62, .55), ag=.30, r=12), 1086: dict(cab=4),
                1128: dict(E=(-.75, -.62), D=(.80, -.62), ag=.14, ramp=3), 1144: dict(E=(.10, .75), D=(.60, .70), ag=.30, cab=7)},
               [(1041, 'calmo'), (1100, 'neutro'), (1128, 'susto'), (1144, 'confuso')], 1041, 1152, frente=pancing,
               olhar=[(1041, (1.6, 2.4, .3)), (1128, None)])

def K(Q, q):
    pinta(Q, q, [_K()])
    awan(Q, q, (-.1, 1.2, 2.95))
    petir(Q, q, (-.1, 1.2, 2.65), (-.1, .55, 1.35), 1128)
    asap(Q, q, (-.1, .55, 1.45), 1128)
    papan_tahun(Q, q, 1977, 7, 1128, x=1.48, y=2.7)
    if 1096 <= q <= 1126:   # ikan melompat
        t = (q - 1096) / 30; p, z, f = proj(q, (1.55, 2.3, .15 + 1.15 * t - 1.05 * t * t))
        Q.pinta(lambda c: (c.save(), c.translate(float(p[0]), float(p[1])), c.rotate(-50 + 100 * t),
                           c.drawPath(el(0, 0, 52, 24), cat('#7AC4D8')), c.drawPath(el(0, 0, 52, 24), S(4)),
                           c.drawPath(pol([(-48, 0), (-82, -26), (-82, 26)]), cat('#3E8AC8')), c.drawPath(el(30, -6, 6, 6), cat('#1A1420')), c.restore()))

# ------------------------------------------------------------------- L penutup
@uma
def _L():
    return roy([(1153, (0, .65))],
               {1153: dict(E=(-.42, .90), D=(.42, .90), cab=5), 1204: dict(E=(-.58, -.25), D=(.58, -.25)),
                1260: dict(E=(-.42, .85), D=(.62, -.45), cab=3), 1300: dict(D=(.62, -.32), inc=2)},
               [(1153, 'cansado'), (1204, 'neutro'), (1260, 'orgulho')], 1153, 1318,
               olhar=[(1153, (1.2, 1.3, 2.7)), (1245, None)])

def L(Q, q):
    pinta(Q, q, [_L()])
    papan(Q, q, 0, 3.3, 2.4, [('7 SAMBARAN', .44, '#FFD23E', -.20), ('35 TAHUN', .40, '#FFF3D0', .22)], w=3.2)
    x = .4 + 1.9 * max(0., min(1., (q - 1233) / 85))       # awan menyerah lalu pergi
    awan(Q, q, (x, 1.35, 2.95), tangan=1 if q >= 1233 else 0, marah=q < 1233)
    if q >= 1260: confete(Q, q, 1252, (0, .7, 2.65), 90, seed=7, dur=60)
