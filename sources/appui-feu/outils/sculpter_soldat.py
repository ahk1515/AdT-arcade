"""Sculpte les soldats à genou du jeu et écrit src/modele-soldat.js.
Le corps est décrit par des volumes simples fondus entre eux, puis transformé en surface.
pip install numpy scikit-image fast-simplification ; python3 outils/sculpter_soldat.py
Repère : avant = +z, gauche du soldat = +x, sol = 0, en mètres."""
import base64, json
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification as fs

V = lambda *a: np.array(a, float)
def caps(p, a, b, ra, rb=None):
    a, b = V(*a), V(*b); rb = ra if rb is None else rb; d = b - a; t = np.clip(((p - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(p - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)
def elli(p, c, r):
    r = V(*r); q = (p - V(*c)) / r; k = np.linalg.norm(q, axis=-1); return (k - 1) * r.min() * np.where(k < 1, 1, .5 + .5 / np.maximum(k, 1e-6) * r.max() / r.min()).clip(.4, 1.2)
def rot(p, c, rx=0, ry=0, rz=0):
    q = p - V(*c); cx, sx, cy, sy, cz, sz = np.cos(rx), np.sin(rx), np.cos(ry), np.sin(ry), np.cos(rz), np.sin(rz)
    R = np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]]) @ np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]]) @ np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]]); return q @ R
def boite(p, c, d, r=.012, **k):
    q = np.abs(rot(p, c, **k)) - (V(*d) / 2 - r); return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def fondu(k, *l):
    m = l[0]
    for b in l[1:]: h = np.clip(.5 + .5 * (b - m) / k, 0, 1); m = b + (m - b) * h - k * h * (1 - h)
    return m
def bruit(p, f):
    q = p * f; i = np.floor(q).astype(int); t = q - i; t = t * t * (3 - 2 * t); s = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                n = (i[..., 0] + a) * 374761 + (i[..., 1] + b) * 668265 + (i[..., 2] + c) * 951274; h = (np.sin(n * .0127) * 43758.5453) % 1
                s = s + h * (t[..., 0] if a else 1 - t[..., 0]) * (t[..., 1] if b else 1 - t[..., 1]) * (t[..., 2] if c else 1 - t[..., 2])
    return s

def corps(pose):
    jum = pose == 'jumelles'; E = {'G': (.30, .93, .20), 'D': (-.30, .93, .20)} if jum else {'G': (.22, .88, .30), 'D': (-.33, .93, .10)}
    M = {'G': (.065, 1.275, .285), 'D': (-.065, 1.275, .285)} if jum else {'G': (.035, 1.045, .52), 'D': (-.10, 1.02, .24)}
    T = (0, 1.315, .085)
    def tenue(p):
        torse = fondu(.07, elli(p, (0, .62, -.03), (.165, .13, .135)), caps(p, (0, .70, -.02), (0, 1.0, .02), .135, .15), elli(p, (0, 1.03, .02), (.20, .13, .125)))
        epaules = fondu(.05, caps(p, (-.19, 1.10, .02), (.19, 1.10, .02), .072), caps(p, (0, 1.12, .03), (0, 1.19, .05), .066))
        jD = fondu(.045, caps(p, (-.10, .60, -.02), (-.135, .12, .05), .105, .078), caps(p, (-.135, .115, .03), (-.145, .10, -.36), .078, .062))
        jG = fondu(.045, caps(p, (.10, .60, .0), (.165, .555, .40), .105, .082), caps(p, (.165, .54, .405), (.175, .19, .385), .080, .064))
        bras = [fondu(.03, caps(p, (s * .215, 1.09, .02), E[c], .066, .053), caps(p, E[c], M[c], .053, .037)) for c, s in (('G', 1), ('D', -1))]
        poches = fondu(.02, boite(p, (.225, .60, .20), (.05, .16, .17), .02, rx=.1), boite(p, (-.215, .36, .02), (.05, .17, .15), .02))
        d = fondu(.05, torse, epaules, jD, jG, *bras); d = fondu(.02, d, poches)
        pli = (bruit(p * V(1, 2.1, 1), 17) - .5) * .021 + (bruit(p * V(1.5, 1, 2), 38) - .5) * .008; return d + pli
    def gilet(p):
        d = fondu(.02, np.maximum(elli(p, (0, .96, .02), (.215, .215, .168)), np.abs(p[..., 1] - .945) - .155), boite(p, (0, .75, -.01), (.36, .055, .29), .02))
        for x in (-.115, -.038, .038, .115): d = np.minimum(d, boite(p, (x, .885, .178 - abs(x) * .25), (.066, .13, .055), .012, ry=x * 2.2))
        d = np.minimum(d, boite(p, (.17, 1.0, .10), (.055, .13, .06), .01)); d = np.minimum(d, boite(p, (-.205, .77, .03), (.07, .13, .13), .02)); d = np.minimum(d, boite(p, (.205, .77, -.02), (.07, .12, .14), .02))
        for s in (-1, 1): d = np.minimum(d, caps(p, (s * .115, 1.14, -.10), (s * .115, 1.165, .03), .026)); d = np.minimum(d, caps(p, (s * .115, 1.165, .03), (s * .125, 1.0, .145), .024))
        return d + (bruit(p, 45) - .5) * .004
    def sac(p):
        d = boite(p, (0, .93, -.255), (.34, .46, .20), .055, rx=-.08); d = fondu(.015, d, boite(p, (0, 1.175, -.245), (.32, .10, .23), .045, rx=-.08))
        d = np.minimum(d, boite(p, (0, .83, -.375), (.23, .22, .08), .03, rx=-.08)); d = np.minimum(d, boite(p, (0, 1.02, -.365), (.21, .10, .06), .025, rx=-.08))
        for s in (-1, 1): d = np.minimum(d, boite(p, (s * .195, .84, -.25), (.075, .22, .14), .03)); d = np.minimum(d, boite(p, (s * .075, .97, -.372 + .02), (.022, .42, .06), .006, rx=-.08))
        d = np.minimum(d, caps(p, (-.17, .675, -.27), (.17, .675, -.27), .062)); return d + (bruit(p, 14) - .5) * .014
    def casque(p):
        q = rot(p, (0, 1.355, .068), rx=-.06 if jum else .06); d = elli(q, (0, 0, 0), (.128, .126, .150)); coupe = -q[..., 1] - .035 - .035 * np.clip(-q[..., 2] * 9, -1, 1); d = np.maximum(d, coupe)
        d = fondu(.01, d, np.maximum(np.abs(elli(q, (0, -.005, .012), (.134, .128, .160))) - .006, np.abs(q[..., 1] + .018) - .012)); d = np.minimum(d, boite(q, (0, .045, .142), (.045, .05, .03), .008))
        for s in (-1, 1): d = np.minimum(d, elli(q, (s * .118, -.055, -.005), (.028, .045, .038)))
        return d + (bruit(p, 26) - .5) * .006
    def peau(p):
        d = fondu(.025, elli(p, T, (.078, .108, .094)), caps(p, (0, 1.19, .045), (0, 1.27, .065), .055), elli(p, (0, 1.245, .125), (.045, .035, .045)), elli(p, (0, 1.30, .182), (.014, .024, .018))); return d
    def gants(p):
        l = []
        for c, s in (('G', 1), ('D', -1)):
            m = V(*M[c]); l.append(fondu(.018, elli(p, m, (.036, .045, .042)), caps(p, m + V(-s * .01, .02, .02), m + V(-s * .035, .03, .045), .016), caps(p, m + V(s * .012, .025, .01), m + V(-s * .01, .055, .035), .014)))
        return np.minimum(*l)
    def bottes(p):
        d = fondu(.03, caps(p, (.175, .25, .385), (.175, .09, .385), .062, .058), elli(p, (.177, .062, .46), (.052, .055, .135))); d = np.minimum(d, boite(p, (.177, .018, .445), (.10, .036, .30), .012))
        e = fondu(.03, caps(p, (-.145, .10, -.33), (-.145, .10, -.43), .060, .057), elli(p, (-.147, .075, -.48), (.05, .10, .055)))
        return np.minimum(np.minimum(d, e), np.minimum(elli(p, (.168, .565, .475), (.066, .075, .045)), elli(p, (-.135, .10, .118), (.07, .07, .045))))
    def optique(p):
        if not jum: return np.full(p.shape[:-1], 9.)
        d = np.minimum(caps(p, (-.036, 1.31, .20), (-.036, 1.31, .345), .026, .034), caps(p, (.036, 1.31, .20), (.036, 1.31, .345), .026, .034)); return np.minimum(d, boite(p, (0, 1.313, .265), (.05, .04, .08), .01))
    # couleur, part de camouflage
    return [(tenue, (1, 1, 1), 1), (gilet, (.72, .72, .62), 1), (sac, (.86, .88, .78), 1), (casque, (.96, .96, .90), 1), (peau, (.62, .40, .28), 0), (gants, (.060, .055, .045), 0), (bottes, (.095, .070, .045), 0), (optique, (.028, .030, .026), 0)]

out = {'pieces': {}}
for pose, faces in (('jumelles', 9000), ('fusil', 6500)):
    P = corps(pose); pas = .0105; X = np.arange(-.46, .46, pas); Y = np.arange(-.02, 1.52, pas); Z = np.arange(-.60, .66, pas); G = np.stack(np.meshgrid(X, Y, Z, indexing='ij'), -1)
    tout = lambda p: np.min([f(p) for f, _, _ in P], 0); v, t, _, _ = marching_cubes(tout(G), 0, spacing=(pas,) * 3); v += V(X[0], Y[0], Z[0]); v, t = fs.simplify(v.astype(np.float32), t.astype(np.int32), target_count=faces, agg=4); v = v.astype(float)
    e = .004; n = np.stack([tout(v + e * d) - tout(v - e * d) for d in np.eye(3)], -1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); 
    if (np.einsum('ij,ij->i', fn, n[t[:, 0]]) < 0).mean() > .5: t = t[:, ::-1]
    oc = sum((np.maximum(0, k * .028 - tout(v + n * k * .028)) / (k * .028)) * .5 ** k for k in range(1, 6)); ao = np.clip(1 - 1.05 * oc, .22, 1)
    qui = np.argmin([f(v) for f, _, _ in P], 0); c = np.array([P[i][1] for i in qui]) * ao[:, None]; cam = np.array([P[i][2] for i in qui])
    m, M = v.min(0), v.max(0); b = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode(); out['pieces'][pose] = {'m': m.round(4).tolist(), 'e': (M - m).round(4).tolist(), 'p': b(((v - m) / (M - m) * 65535).round().astype('<u2')), 'n': b((n * 127).round().astype(np.int8)), 'c': b((np.c_[c ** .5, cam] * 255).round().clip(0, 255).astype(np.uint8)), 'i': b(t.astype('<u2'))}
    print(pose, len(v), 'sommets', len(t), 'faces')
js = '/* Soldats sculptés pour ce jeu : voir outils/sculpter_soldat.py */\nconst MODELE_SOLDAT = ' + json.dumps(out, separators=(',', ':')) + ';\n'; open('src/modele-soldat.js', 'w').write(js); print(len(js) >> 10, 'Ko')
