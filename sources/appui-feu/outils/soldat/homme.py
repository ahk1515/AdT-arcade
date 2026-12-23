"""Carrure masculine : déformation douce du corps au repos, des os et de l'équipement, avant toute posture."""
import sys;sys.path.insert(0,'/tmp/sol')
import postures as _p, squelette as _s
from postures import *
J0={k:np.array(v,float) for k,v in J.items()}; DX=np.array([.028,0,.004]); li_=np.interp; bosse=lambda x,c,l:np.exp(-((x-c)/l)**2)
def tronc(p):
    x,y,z=p[:,0],p[:,1],p[:,2]; sx=li_(z,[.80,.90,.98,1.06,1.18,1.28,1.36,1.43,1.47],[.90,.90,1.0,1.09,1.13,1.18,1.18,1.13,1.10]); sy=li_(z,[.92,1.04,1.16,1.30,1.40,1.47],[1,1.03,1.08,1.10,1.10,1.10]); q=p.copy(); q[:,0]=x*sx; q[:,1]=.03+(y-.03)*sy
    # épaules carrées, trapèzes
    q[:,2]=z+.010*li_(z,[1.26,1.34,1.40],[0,1,.6])*li_(np.abs(x),[.05,.15],[.4,1]); return q
def fesses(q):
    w=.42*li_(q[:,2],[.68,.80,.93,1.02],[0,1,1,0]); y=q[:,1]; q=q.copy(); q[:,1]=np.where(y>.05,.05+(y-.05)*(1-w),y); return q
def visage(p):
    x,y,z=p[:,0],p[:,1],p[:,2]; q=p.copy(); f=li_(y,[-.05,.02],[1,0]); a=np.abs(x)
    q[:,0]=x*(1+.085*li_(z,[1.43,1.46,1.50,1.535],[.7,1,1,0])*li_(y,[.0,.06],[1,.35])); q[:,1]=y*(1+.05*bosse(z,1.465,.022)*f)      # mâchoire, menton
    q[:,1]-=.0045*bosse(z,1.571,.008)*bosse(a,.026,.026)*f                                                                  # arcade
    q[:,2]+=(1.5695-z)*-.38*bosse(z,1.5715,.0075)*li_(a,[.060,.072],[1,0])*f-.0030*bosse(z,1.572,.010)*li_(a,[.060,.072],[1,0])*f   # sourcils plus épais et plus bas
    q[:,2]+=(1.5525-z)*.16*bosse(z,1.5525,.008)*bosse(a,.034,.020)*f                                                          # paupières
    q[:,0]+=x*.16*bosse(z,1.535,.022)*bosse(a,0,.016)*f; return q                                                               # nez
def autour(a,b,k0,k1):
    def f(p,s):
        A=a*[s,1,1]; B=b*[s,1,1]; u=(B-A)/np.linalg.norm(B-A); t=(p-A)@u; k=li_(t/np.linalg.norm(b-a),[0,1],[k0,k1])[:,None]; o=A+t[:,None]*u; return o+(p-o)*k
    return f
bras=autour(J0['epaule'],J0['coude'],1.15,1.18); avbras=autour(J0['coude'],J0['poignet'],1.18,1.12); cuisse=autour(J0['hanche'],J0['genou'],.98,1.05); jambe=autour(J0['genou'],J0['cheville'],1.06,1.07); MAIN=1.11
def os_f(n):
    b=n.split('.')[0]; s=-1 if n.endswith('.R') else 1
    if b in('pelvis','spine_01','spine_02','spine_03','clav','neck'): return tronc
    if b=='head': return visage
    dx=DX*[s,1,1]
    if b=='bras': return lambda p:bras(p,s)+dx
    if b=='avbras': return lambda p:avbras(p,s)+dx
    if b=='main' or b[:-1] in DOIGTS: P0=J0['poignet']*[s,1,1]; return lambda p:P0+(p-P0)*MAIN+dx
    h=lambda p:np.stack([p[:,0]-s*.009*li_(p[:,2],[.10,.90],[0,1]),p[:,1],p[:,2]],1)
    if b=='cuisse': return lambda p:h(cuisse(p,s))
    if b=='jambe': return lambda p:h(jambe(p,s))
    if b in('pied','orteil'): C=J0['cheville']*[s,1,1]; return lambda p:np.stack([C[0]+(p[:,0]-C[0])*1.09,C[1]+(p[:,1]-C[1])*1.08,p[:,2]],1)
    return lambda p:p
def viriliser(l,e,a):
    raz(a); F={}
    def bouge(o,W,noms):
        P=np.array([v.co for v in o.data.vertices]); Q=np.zeros_like(P)
        for k,n in enumerate(noms):
            i=np.nonzero(W[:,k])[0]
            if len(i): Q[i]+=os_f(n)(P[i])*W[i,k][:,None]
        return P,Q
    P=None
    for o in(l,e):
        noms=[g.name for g in o.vertex_groups]; W=np.zeros((len(o.data.vertices),len(noms)))
        for v in o.data.vertices:
            for g in v.groups: W[v.index,g.group]=g.weight
        W/=np.maximum(W.sum(1,keepdims=True),1e-9); P,Q=bouge(o,W,noms)
        if o is l: Q=fesses(Q)
        else:
            k=np.array([x.value for x in o.data.attributes['part'].data]); r=(k==1)|(k==2); Q[r]=P[r]     # casque audio et feuillage : inchangés
            s=k==3; Q[s]=P[s]+[0,.012,.008]                                                          # le sac recule avec le dos
        o.data.vertices.foreach_set('co',Q.ravel()); o.data.update()
    bpy.context.view_layer.objects.active=a; bpy.ops.object.mode_set(mode='EDIT')
    for b in a.data.edit_bones:
        if b.name in('fusil','jumelles','head'): continue
        f=os_f(b.name); r=b.roll; h,t=[f(np.array([q],float))[0] for q in(b.head,b.tail)]; b.head=h; b.tail=t; b.roll=r
    bpy.ops.object.mode_set(mode='OBJECT')
    for n,b in dict(epaule='bras.L',coude='bras.L',poignet='avbras.L',main='main.L',hanche='cuisse.L',genou='cuisse.L',cheville='jambe.L').items(): J[n]=tuple(os_f(b)(J0[n][None])[0])
