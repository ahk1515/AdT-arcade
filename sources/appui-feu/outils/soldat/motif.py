"""Bariolage multi-environnement maison : bruit 3D dans l'espace, donc sans étirement ni couture."""
import numpy as np
def _h(i,j,k,s):
    n=(i*374761393+j*668265263+k*2147483647+s*1274126177)&0xffffffff; n=((n^(n>>13))*1274126177)&0xffffffff; n=((n^(n>>16))*2654435761)&0xffffffff; return ((n^(n>>15))&0xffffff)/float(0xffffff)
def bruit(P,s):
    f=np.floor(P); u=(P-f).astype(np.float32); i,j,k=[f[:,q].astype(np.int64) for q in range(3)]; u=u*u*(3-2*u); r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): r=r+_h(i+a,j+b,k+c,s).astype(np.float32)*(u[:,0] if a else 1-u[:,0])*(u[:,1] if b else 1-u[:,1])*(u[:,2] if c else 1-u[:,2])
    return r
def fbm(P,s,n=3,g=.5):
    r=0;a=1;t=0
    for o in range(n): r=r+a*bruit(P*2.03**o+o*7.3,s+o*17); t+=a; a*=g
    return r/t
li=lambda a,b,x:np.clip((x-a)/(b-a),0,1)
srgb=lambda *c:np.array(c,np.float32)/255
SABLE,ROSE,KAKI,VERT,ROUX,NOIR,CLAIR=srgb(165,152,120),srgb(138,124,103),srgb(140,139,98),srgb(82,93,64),srgb(97,75,56),srgb(62,48,38),srgb(205,198,180)
BEIGE,SOMBRE,BRUN=SABLE,srgb(66,76,52),ROUX   # pour le feuillage du casque
def eclats(P,taille,part,s):
    """Petits éclats allongés, semés au hasard dans une grille."""
    G=P/taille; f=np.floor(G).astype(np.int64); r=np.zeros(len(P),np.float32)
    for a in(-1,0,1):
        for b in(-1,0,1):
            for c in(-1,0,1):
                i,j,k=f[:,0]+a,f[:,1]+b,f[:,2]+c; h=[_h(i,j,k,s+q).astype(np.float32) for q in range(6)]; d=np.stack([G[:,0]-i-h[0],G[:,1]-j-h[1],G[:,2]-k-h[2]],1); d[:,2]+=(h[3]-.5)*.5*(d[:,0]+d[:,1])
                R=.17+.19*h[4]; q=np.sqrt(d[:,0]**2+d[:,1]**2+(d[:,2]*1.0)**2)/R; r=np.maximum(r,np.where(h[5]<part,li(1.05,.88,q),0))
    return r
def _bariole(P,ech=1.,graine=1):
    """Bariolage multi-environnement redessiné : fond fondu sable, brun rosé et vert clair ; taches horizontales vertes et brun-roux aux bords découpés ; éclats presque blancs. P en mètres ; rend une couleur sRGB par point."""
    Q=np.asarray(P,np.float32)/ech; E=lambda k:np.array([1,1,k],np.float32); m=lambda c,k,a:c*(1-a[:,None])+k*a[:,None]
    gros=np.stack([fbm(Q*14*E(1.6),graine+k,3,.6) for k in(90,91,92)],1)-.5; fin=np.stack([fbm(Q*55*E(1.5),graine+k,2) for k in(94,95,96)],1)-.5
    D=Q+gros*np.array([.050,.050,.022],np.float32)+fin*np.array([.013,.013,.005],np.float32)
    # fond : trois teintes fondues
    c=np.tile(SABLE,(len(Q),1)); c=m(c,ROSE,li(.42,.66,fbm(Q*6*E(1.7),graine+1,2))*.95); c=m(c,KAKI,li(.43,.62,fbm(Q*6.5*E(1.8),graine+3,2))*.95)
    fond=c; part=fbm(D*4*E(1.6),graine+7,2)     # où dominent les verts, où dominent les bruns
    # vert : taches plates, certaines s'effacent d'un côté
    n=fbm(D*11.5*E(2.9),graine+11,4,.5)+(part-.5)*.34; a=li(.548,.560,n)*(.50+.50*li(.36,.58,fbm(Q*9*E(1.3),graine+13,2))); c=m(c,VERT,a); c=m(c,VERT*.72,li(.700,.712,n)*.6)
    # brun-roux, avec un liseré plus sombre par endroits
    n=fbm(D*12*E(3.1),graine+17,4,.5)-(part-.5)*.38; b=li(.594,.606,n)*(.55+.45*li(.34,.56,fbm(Q*9*E(1.3),graine+19,2))); c=m(c,ROUX,b); s=li(.46,.58,fbm(Q*13*E(1.5),graine+21,2)); c=m(c,NOIR,li(.692,.704,n)*s*.85)
    # retours de fond clair, puis éclats
    n=fbm(D*13*E(3.2),graine+31,3,.5); c=m(c,SABLE*1.06,li(.70,.712,n)*.6)
    gr=li(.40,.60,fbm(Q*7,graine+33,2)); T=D*E(2.1); c=m(c,CLAIR,eclats(T,.044,.24,graine+40)*(.55+.45*gr)); c=m(c,CLAIR,eclats(T+.4,.024,.13,graine+50)*gr)
    return c
def bariole(P,ech=1.,graine=1):
    """Même calcul, réparti sur les cœurs de la machine."""
    P=np.asarray(P,np.float32)
    if len(P)<200000: return _bariole(P,ech,graine)
    from multiprocessing import get_context
    with get_context('fork').Pool(4) as g: return np.concatenate(g.starmap(_bariole,[(q,ech,graine) for q in np.array_split(P,16)]))
