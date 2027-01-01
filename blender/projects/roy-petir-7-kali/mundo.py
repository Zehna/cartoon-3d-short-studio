# mundo.py : set 3D Roy disambar petir. Satu fungsi per scene, nama sama dengan plano.py.
# Papan tahun/penghitung: tiang 3D di sini, tulisan 2D digambar cena2d.py di posisi yang sama.
from kit import *
import paisagem as PA, natureza as N, joias as JO, plano, verde as VD
from refina import chao4

def rg(s): return np.random.default_rng(s)

def base(ceu='ceu4_dia', rot=40):
    # Hutan Virginia hijau lembap: tanah hijau tanpa retakan kering (racha=0),
    # bukit hijau berlapis + garis pohon rimbun di latar, bukan mesa merah savana.
    mundo(ceu, amb='#7C94F4', forca=.62, rot=rot, chao='#4E7038')
    sol(plano.SOL, 4.6, '#FFE0B4')
    m = chao4('rumput', ('#3C5E2A', '#4E7A34', '#679A44', '#8AB85E'), 1.0,
              racha=0., cascalho=.12, umido=.55, neb=('#A8C8B8', 60, 700, .55))
    n = 60; r = np.linspace(-1, 1, n); r = np.sign(r) * np.abs(r) ** 2.2 * 900
    X, Y = np.meshgrid(r, r); D = np.hypot(X, Y)
    Z = np.where(D > 40, np.sin(X * .02) * np.cos(Y * .017) * np.clip((D - 40) / 200, 0, 1) * 3, 0)
    V = np.c_[X.ravel(), Y.ravel(), Z.ravel()]; I = np.arange(n * n).reshape(n, n)
    F = np.stack([I[:-1, :-1], I[:-1, 1:], I[1:, 1:], I[1:, :-1]], -1).reshape(-1, 4)
    malha('chao', V, F, m, V[F.ravel()][:, :2], liso=True)
    for i, (d, h) in enumerate(((900, 60), (600, 30))):
        PA.serra(('#6E9A84', '#4E7A5E')[i], d, h, 0, 360, 4 + i, cor_base=('#4E7A5E', '#38543E')[i])
    # garis hutan latar: pohon besar rimbun berlapis menutup horizon
    r = rg(31)
    for i in range(16):
        x = -46 + i * 6.1 + r.uniform(-1.6, 1.6); y = r.uniform(26, 44)
        pohon([((x, y, 0), r.uniform(2.6, 3.6))])
    for i in range(10):
        x = -34 + i * 7.4 + r.uniform(-2, 2); y = r.uniform(17, 25)
        pohon([((x, y, 0), r.uniform(2.1, 2.8))])

def rumput(area, n, seed=2):
    r = rg(seed); P = np.c_[r.uniform(area[0], area[1], n), r.uniform(area[2], area[3], n), np.zeros(n)]
    VD.capim(P, r.uniform(.14, .34, n), seed, n=(10, 16), seco=0.,
             pal=('#3E6E2E', '#548A3A', '#74AA4E', '#9CC46E'))

def pohon(L_):
    # palet hijau tua rimbun + batang cokelat gelap, daun lebih rapat (dens) dan besar (tam)
    [N.arvore(p, s, i + 3, pal=('#2E5A2E', '#3E7038', '#548A44', '#74AA56', '#8AB86A'),
              tr='#5E4230', dens=1.7, tam=.19) for i, (p, s) in enumerate(L_)]

def papan(x=1.12, y=2.1, w=1.55, z=1.82):
    """tiang papan; muka papan digambar 2D oleh cena2d di (x, y, z)"""
    md = mtex('pau_papan', 'dormente', (1, 1), alt='dormente_alt', rug=.9, tinta='#A87A52')
    for s in (-1, 1): caixa('tiang_papan', (.11, .11, z + .35), (x + s * (w / 2 - .12), y, (z + .35) / 2), md)
    caixa('punggung_papan', (w, .07, .95), (x, y + .05, z), md, bis=.02)

def depan(seed=1):
    N.caixote((-1.7, -1.1, 0), (.62, .46, .40), .15); JO.lampiao((-1.68, -1.13, .40), s=1.1)
    JO.frente('verde', [(2.1, -1.2, .5), (-2.3, -.7, .42)])

def A():
    base(rot=60); rumput((-9, 9, -2, 14), 500, 2); pohon([((-6, 14, 0), 1.8), ((7, 18, 0), 2.0), ((2, 30, 0), 2.1)])
    N.cerca((-14, 9, 0), (14, 9, 0)); papan(); depan(1)

def B():
    base(rot=90); rumput((-9, 9, -2, 14), 500, 4); pohon([((-2.6, 2.6, 0), 1.35), ((6, 15, 0), 1.9), ((-8, 20, 0), 2.0)])
    N.cerca((-14, 10, 0), (14, 10, 0)); depan(2)

def C():
    base(rot=40); rumput((-9, 9, -2, 16), 550, 6); pohon([((-5.5, 12, 0), 1.8), ((6, 14, 0), 1.9), ((0, 32, 0), 2.2)])
    N.cerca((-14, 11, 0), (-2.4, 11, 0)); N.cerca((2.4, 11, 0), (14, 11, 0))
    papan(0, 3.4, 3.1, 2.35); depan(3)

def D():
    base(rot=120); rumput((-9, 9, -2, 16), 450, 8); pohon([((6.5, 14, 0), 1.9), ((-9, 22, 0), 2.0)])
    # menara pengawas kayu di kiri belakang
    md = mtex('mad_menara', 'tabuado9', (.6, .6), alt='tabuado9_alt', rug=.9, tinta='#B88A5E', cor_mul=1.6)
    gelap = mat('hangus', '#3A2A2E', rug=.95)
    for sx in (-1, 1):
        for sy in (-1, 1): tubo('kaki_menara', [(-1.9 + sx * .95, 3.6 + sy * .8, 0), (-1.9 + sx * .62, 3.6 + sy * .55, 3.1)], .07, md, 8)
    caixa('kabin', (1.7, 1.5, 1.25), (-1.9, 3.6, 3.75), md, bis=.03)
    caixa('jendela_hangus', (1.1, .06, .65), (-1.9, 2.83, 3.95), gelap)
    caixa('atap_menara', (2.1, 1.9, .12), (-1.9, 3.6, 4.55), mat('atap_m', '#8A4030', rug=.8), r=(.18, 0, 0), bis=.03)
    for i in range(6): caixa('anak_tangga', (.62, .07, .07), (-1.9, 2.72, .45 + i * .48), md)
    papan(); depan(4)

def truk(x, y, q0, q1, cor='#3E7AC8'):
    v, k, rs = N.caminhao(cor, arma=False)
    N.move_cam(v, k, rs, lambda q: (x, y, 0, .012 * math.sin(q * 1.7), .01 * math.sin(q * 2.3)), q0, q1)

def E():
    base(rot=150); rumput((-10, 10, 3, 18), 450, 10); pohon([((-7, 16, 0), 2.0), ((8, 20, 0), 2.1), ((0, 34, 0), 2.2)])
    mt = mat('jalan', '#9A8A7A', rug=.98); caixa('jalan', (30, 3.4, .03), (0, 1.5, .005), mt, bis=0)
    truk(.15, 1.65, 401, 504); papan(-1.30, 1.0, 1.28)
    caixa('kolong_kabin', (1.35, .10, .58), (.57, .90, .29), mat('kolong', '#2E3440', rug=.9), bis=.02)  # panel kolong menyembunyikan kaki Roy di kabin; depan(5)

def F():
    base(rot=70); rumput((-9, 9, 4, 16), 400, 12); pohon([((-6, 15, 0), 1.9), ((7, 18, 0), 2.0)])
    N.cerca((-8, 6.5, 0), (8, 6.5, 0))
    # barisan tanaman kebun
    r = rg(7); P = []
    for fila, y in enumerate((2.2, 3.1, 4.0)):
        for x in np.arange(-3.4, 3.6, .62): P.append([x + r.uniform(-.08, .08), y + r.uniform(-.08, .08), 0])
    pedras('tanaman', np.array(P), r.uniform(.20, .34, len(P)), 7, 2, pal=['#4E8A3C', '#68A84C', '#86C25E'], ach=(.55, .8))
    [JO.flor((x, y, 0), 1.1, c, i) for i, (x, y, c) in enumerate(((-1.4, .2, '#E8524A'), (1.6, .5, '#FFD23E'), (-.9, -.4, '#FF8AB0')))]
    papan(); depan(6)

def G():
    base(rot=100); rumput((-9, 9, -2, 14), 450, 14); pohon([((-6.5, 13, 0), 1.9), ((7, 16, 0), 2.0)])
    N.casa((-.4, 8.5, 0), .95, 0)          # pos jaga di belakang
    md = mtex('pau_pos', 'dormente', (1, 1), alt='dormente_alt', rug=.9, tinta='#A87A52')
    for s in (-1, 1): caixa('tiang_teras', (.13, .13, 2.9), (s * 1.85, 2.6, 1.45), md)   # tiang teras membingkai Roy
    caixa('balok_teras', (3.95, .14, .16), (0, 2.6, 2.92), md)
    papan(); depan(7)

def H():
    base(rot=55); rumput((-8, 8, -2, 12), 450, 16); pohon([((-5, 12, 0), 1.8), ((6, 15, 0), 1.9)])
    N.cerca((-12, 8, 0), (12, 8, 0))
    N.caixote((1.15, .9, 0), (.58, .44, .38), -.15); JO.cantil((1.12, .88, .38), (0, 0, .3), 1.2)
    depan(8)

def I():
    base(rot=160); rumput((-10, 10, 3.5, 18), 450, 18); pohon([((-7, 15, 0), 2.0), ((8, 19, 0), 2.1)])
    mt = mat('jalan2', '#9A8A7A', rug=.98); caixa('jalan', (30, 3.4, .03), (0, 1.6, .005), mt, bis=0)
    truk(.15, 1.75, 758, 938, '#C85A3E'); papan(-1.30, 1.1, 1.28); depan(9)

def J():
    base(rot=80); rumput((-9, 9, -2, 16), 550, 20)
    pohon([((-3.0, 3.2, 0), 1.5), ((3.4, 4.2, 0), 1.6), ((-5.5, 9, 0), 1.9), ((6, 11, 0), 2.0), ((0, 24, 0), 2.2)])
    mt = mat('setapak', '#C8A878', rug=.98); caixa('setapak', (16, 1.5, .03), (0, .75, .005), mt, bis=0)
    papan(1.42, 2.6); depan(10)

def K():
    base(rot=45); rumput((-9, 9, -2, 5), 400, 22); pohon([((-6, 10, 0), 1.9), ((7, 12, 0), 2.0)])
    air = mat('danau', '#3E8AC8', rug=.15, esp=.9, emi=.08)
    caixa('danau', (34, 16, .07), (0, 10.5, .01), air, bis=0)
    md = mtex('mad_dermaga', 'tabuado9', (.7, .7), alt='tabuado9_alt', rug=.9, tinta='#C89A6E', cor_mul=1.6)
    for i in range(5): caixa('papan_dermaga', (1.7, .34, .09), (.1, .35 + i * .38, .10), md, bis=.015)
    for s in (-1, 1): caixa('tiang_dermaga', (.12, .12, .5), (.1 + s * .75, 1.9, .05), md)
    papan(1.48, 2.7); JO.frente('verde', [(-2.1, -1.0, .55), (2.3, -1.2, .5)])

def L():
    base('ceu4_por', rot=10); rumput((-9, 9, -2, 16), 550, 24); pohon([((-6, 14, 0), 1.9), ((6.5, 16, 0), 2.0), ((0, 32, 0), 2.2)])
    N.cerca((-14, 10, 0), (14, 10, 0)); papan(0, 3.3, 3.2, 2.4); depan(11)
