"""Prépare le modèle 3D du char pour le jeu : python3 outils/modele.py char_leclerc.glb
Modèle « Char Leclerc » par andertan, licence CC BY 4.0 :
https://sketchfab.com/3d-models/char-leclerc-84a0918d2f534c2eb003ab3cb3029c03
Le script met le char à l'échelle, sépare caisse, tourelle, canon, viseur, galet et barbotin,
retire le train de roulement d'origine (le jeu l'anime lui-même) et compacte le tout.
Requis : numpy, scipy, pillow. Produit modele/leclerc.bin, modele/leclerc.json et modele/camo.jpg."""
import io, json, struct, sys
import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

ECHELLE, SOL, AVANCE = 1.21, .13, .51      # mètres ; sol et milieu des galets ramenés à l'origine
b = open(sys.argv[1], 'rb').read(); n = struct.unpack('<I', b[12:16])[0]
g = json.loads(b[20:20 + n]); B = b[28 + n:]; A, V = g['accessors'], g['bufferViews']

def lire(i):
    a = A[i]; v = V[a['bufferView']]; t = np.dtype({5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]); k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
    return np.ndarray((a['count'], k), t, B, v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride') or t.itemsize * k, t.itemsize)).copy()

MONDE = {}
def parcourir(i, M):
    x = g['nodes'][i]; m = np.eye(4)
    if 'matrix' in x: m = np.array(x['matrix']).reshape(4, 4).T
    else: m[:3, :3] = np.diag(x.get('scale', [1, 1, 1])); m[:3, 3] = x.get('translation', [0, 0, 0])
    M = M @ m
    if 'mesh' in x: MONDE[x['mesh']] = M
    if x.get('name') == 'turret_2': MONDE['tourelle'] = M
    for c in x.get('children', []): parcourir(c, M)
parcourir(0, np.eye(4))
TOURNE = np.array([[0, 0, -1], [0, 1, 0], [1, 0, 0]], float)   # avant du modèle (+x) vers +z, gauche vers +x

def image(i): v = V[g['images'][i]['bufferView']]; o = v.get('byteOffset', 0); return B[o:o + v['byteLength']]
sombre = np.array(Image.open(io.BytesIO(image(0))).convert('RGB'))[0, 0] / 255.
sombre = np.where(sombre <= .04045, sombre / 12.92, ((sombre + .055) / 1.055) ** 2.4)
REMPLACE = {5: [.75, .72, .6], 6: None, 16: [.03, .005, .004], 17: [.03, .03, .03], 19: [.012, .018, .022]}
def couleur(m):
    if m in REMPLACE: return REMPLACE[m]
    p = g['materials'][m]['pbrMetallicRoughness']; return list(sombre) if 'baseColorTexture' in p else p.get('baseColorFactor', [1, 1, 1])[:3]

pieces = {k: [] for k in ('caisse', 'tourelle', 'canon', 'viseur', 'galet', 'barbotin')}
def dans(lo, hi, c, r, x0, x1): return x0 < lo[0] and hi[0] < x1 and max(abs(lo[1] - c[0]), abs(hi[1] - c[0]), abs(lo[2] - c[1]), abs(hi[2] - c[1])) < r
for k, mesh in enumerate(g['meshes']):
    p = mesh['primitives'][0]; mat = p['material']; c = couleur(mat)
    if c is None: continue
    M = MONDE[k]; P = lire(p['attributes']['POSITION']) @ M[:3, :3].T + M[:3, 3]; P = P @ TOURNE.T * ECHELLE - [0, SOL, AVANCE]
    N = lire(p['attributes']['NORMAL']) @ np.linalg.inv(M[:3, :3]) @ TOURNE.T; N /= np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]
    UV = lire(p['attributes']['TEXCOORD_0']); I = lire(p['indices']).reshape(-1, 3).astype(int)
    F = np.c_[P, N, UV, np.tile(c, (len(P), 1)), np.full(len(P), float(mat == 18))]
    _, u = np.unique(np.round(P, 4), axis=0, return_inverse=True); u = u.ravel(); t = u[I]; m = u.max() + 1
    nc, l = connected_components(coo_matrix((np.ones(2 * len(t)), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), (m, m)), directed=False); l = l[t[:, 0]]
    for j in range(nc):
        q = I[l == j]; e = P[q].reshape(-1, 3); lo, hi = e.min(0), e.max(0); mi = (lo + hi) / 2; ou = 'caisse' if k < 20 else 'tourelle' if k < 26 else 'canon'
        if k < 20:
            a, z = min(abs(lo[0]), abs(hi[0])), max(abs(lo[0]), abs(hi[0]))
            if lo[0] * hi[0] > 0 and a > .88 and z < 1.66 and hi[1] < 1.29:
                if dans(lo, hi, (.41, -.41), .37, .95, 1.66): ou = 'galet'
                elif dans(lo, hi, (.78, -2.73), .42, .95, 1.66): ou = 'barbotin'
                else: continue
        elif k < 26:
            if .8 < np.ptp(e[:, 1]) and np.ptp(e[:, 0]) < .2: continue            # antennes : refaites souples dans le jeu
            if abs(mi[0] - .58) < .25 and .5 < mi[2] < 1.05 and lo[1] > 2.33: ou = 'viseur'
        pieces[ou].append(F[q].reshape(-1, 12))

ax = MONDE['tourelle'][:3, 3] @ TOURNE.T * ECHELLE - [0, SOL, AVANCE]
canon = np.concatenate(pieces['canon']); tranches = [canon[abs(canon[:, 2] - z) < .06] for z in np.arange(2.6, 5.8, .1)]        # axe du tube : la tranche la plus fine
fut = min((q for q in tranches if len(q) > 20), key=lambda q: np.ptp(q[:, 0]) + np.ptp(q[:, 1])); cx, cy = [float(fut[:, i].min() + fut[:, i].max()) / 2 for i in (0, 1)]; print('axe du tube', cx, cy, np.ptp(fut[:, :2], axis=0))
AXE = [float(ax[0]), 1.3, float(ax[2])]; TOURILLON = [cx, cy, 1.45]
vi = np.concatenate(pieces['viseur']); VISEUR = [(vi[:, 0].min() + vi[:, 0].max()) / 2, float(vi[:, 1].min()), (vi[:, 2].min() + vi[:, 2].max()) / 2]
gal = np.concatenate(pieces['galet']); xg = (gal[:, 0].min() + gal[:, 0].max()) / 2
ORIGINE = {'caisse': [0, 0, 0], 'tourelle': AXE, 'canon': TOURILLON, 'viseur': VISEUR, 'galet': [xg, .41, -.41], 'barbotin': [xg, .78, -2.73]}
infos = {'axe': AXE, 'tourillon': [TOURILLON[i] - AXE[i] for i in range(3)], 'viseur': [VISEUR[i] - AXE[i] for i in range(3)], 'bouche': float(canon[:, 2].max() - 1.45), 'xGalet': float(xg), 'pieces': {}}
sortie = bytearray()
def ecrire(a):
    while len(sortie) % 4: sortie.append(0)
    o = len(sortie); sortie.extend(a.tobytes()); return o
for nom, L in pieces.items():
    F = np.concatenate(L); P = F[:, :3] - ORIGINE[nom]; lo, hi = P.min(0), P.max(0); ech = np.maximum(hi - lo, 1e-6)
    ulo, uhi = F[:, 6:8].min(0), F[:, 6:8].max(0); uv = np.where(F[:, 11:12] > .5, F[:, 6:8], 0)
    q = np.c_[np.round((P - lo) / ech * 65535), np.round(F[:, 3:6] * 127), np.round(np.clip(uv, 0, 1) * 65535), np.round(np.sqrt(np.clip(F[:, 8:11], 0, 1)) * 255), F[:, 11] * 255].astype(int)
    S, inv = np.unique(q, axis=0, return_inverse=True); inv = inv.ravel(); ordre = np.full(len(S), -1); vus = []        # sommets dans l'ordre d'usage : le fichier se compresse mieux
    pr = np.unique(inv, return_index=True)[1]; vus = np.argsort(pr); ordre[vus] = np.arange(len(S)); S = S[vus]; T = ordre[inv].reshape(-1, 3); T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
    Q = S[:, :3] / 65535. * ech; f = np.cross(Q[T[:, 1]] - Q[T[:, 0]], Q[T[:, 2]] - Q[T[:, 0]]); envers = (f * S[T, 3:6].sum(1)).sum(1) < 0; T[envers] = T[envers][:, ::-1]; print(int(envers.sum()), 'faces retournées', end=' ; ')
    infos['pieces'][nom] = {'n': len(S), 't': T.size, 'min': lo.tolist(), 'ech': ech.tolist(), 'p': ecrire(S[:, :3].astype('<u2')), 'no': ecrire(S[:, 3:6].astype('i1')), 'uv': ecrire(S[:, 6:8].astype('<u2')), 'c': ecrire(S[:, 8:12].astype('u1')), 'i': ecrire(T.astype('<u2' if len(S) < 65536 else '<u4'))}
    print(nom, len(S), 'sommets', len(T), 'triangles', lo.round(2), hi.round(2), 'uv', ulo.round(2), uhi.round(2))
arrondi = lambda x: {k: arrondi(v) for k, v in x.items()} if isinstance(x, dict) else [arrondi(v) for v in x] if isinstance(x, list) else round(x, 5) if isinstance(x, float) else x
open('modele/leclerc.bin', 'wb').write(sortie); json.dump(arrondi(infos), open('modele/leclerc.json', 'w')); open('modele/camo.jpg', 'wb').write(image(1))
print(len(sortie) // 1024, 'Ko', {k: arrondi(v) for k, v in infos.items() if k != 'pieces'}, Image.open('modele/camo.jpg').size)
