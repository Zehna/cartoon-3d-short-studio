# som/cena.py : musik ringan + guntur tiap sambaran, jatuh di frame aksinya.
from sons import *
SAMBAR = (27, 372, 477, 564, 667, 861, 1011, 1128)
PANCADAS = tuple((q, 5, .5) for q in SAMBAR)
CAM = -12

def efeitos(X):
    for q0, q1, s in ((0, 274, 1), (275, 597, 4), (598, 938, 7), (939, 1318, 9)):
        X.amb(norm(vento(6.0, s)), q0, q1, -27)
    for i, q in enumerate(SAMBAR):
        X(explode(1.1, i + 3), q, -11, .1 if i % 2 else -.1)
        X(estalo(1400, 300, .07), q, -13)
        X(tinido(2400 + 200 * (i % 3), .4, i), q + 4, -24, .3)
    X(crepita(2.5, 70, 5), 300, -22, -.4)                 # menara terbakar
    X(motor(3.2, 26, 2, [20, 30, 36, 30]), 410, -20, -.1)  # truk 1969
    X(motor(3.6, 28, 6, [22, 34, 40, 32]), 770, -20, .1)   # truk 1973
    X(pop(500, 1300), 723, -14, .2)                        # kaleng air diangkat
    X(vapor(1.0, 8, .05, .4), 899, -16, .1)                # siraman air
    for i, q in enumerate(range(945, 1005, 11)): X(passo(i, 150), q, -19, (-1) ** i * .2)
    X(pop(420, 980), 1112, -15, .35)                       # ikan melompat
    X(viva(1.4, 3), 1260, -19); X(aplauso(1.6, 2), 1262, -22)

def musica(Mu):
    m = Mu(15, 6)                   # 15 frame per ketukan = 120 BPM, 88 ketukan
    t = m.toca
    for i in range(88):
        c = ['C3 E4 G4 C5', 'F2 F4 A4 C5', 'G2 F4 G4 B4', 'C3 E4 G4 C5'][(i // 4) % 4]
        t('baixo', baixo, i, c.split()[0], .6, .9, g=-13); m.ac('dedo', pizz, i + .5, c.split()[1:], .3, .8, g=-17, pan=.2)
        t('perc', bumbo, i, None, None, .8 if i % 2 == 0 else .5, g=-16)
    mel = 'G4:.5! G4:.25 G4:.25 C5:1! E5:.5 C5:.5 G5:1! F5:.5 D5:.5 C5:1 A4:.5 C5:.5 F5:1! E5:.5 D5:.5 C5:1!'
    for b in (0, 22, 44, 66):
        m.mel('sopro', assobio, b, mel, oit=1, g=-20, pan=.15, rev=-10)
    return m
