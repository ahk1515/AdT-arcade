import bpy, numpy as np, math
from mathutils import Vector, Matrix, Quaternion
from mathutils.kdtree import KDTree
J=dict(pelvis=(0,.03,.93),spine_01=(0,.04,1.02),spine_02=(0,.045,1.13),spine_03=(0,.04,1.24),neck=(0,.045,1.40),head=(0,.02,1.49),top=(0,.02,1.66),
 clav=(.03,.02,1.36),epaule=(.155,.04,1.345),coude=(.285,.048,1.135),poignet=(.425,.008,.932),main=(.462,-.004,.868),
 hanche=(.10,.045,.88),genou=(.12,.02,.50),cheville=(.155,.055,.10),avant=(.155,-.05,.035),orteil=(.155,-.13,.03))
DOIGTS=dict(index=[(.470,-.032,.868),(.478,-.032,.826),(.480,-.031,.800),(.479,-.030,.777)],majeur=[(.474,-.011,.870),(.484,-.011,.826),(.486,-.0105,.795),(.485,-.010,.763)],annulaire=[(.470,.010,.868),(.481,.011,.827),(.483,.0115,.798),(.482,.012,.770)],auriculaire=[(.462,.030,.862),(.474,.031,.830),(.476,.032,.810),(.476,.033,.791)],pouce=[(.425,-.028,.897),(.438,-.047,.862),(.4425,-.053,.843),(.447,-.058,.823)])
OS=[('pelvis',None,'pelvis','spine_01'),('spine_01','pelvis','spine_01','spine_02'),('spine_02','spine_01','spine_02','spine_03'),('spine_03','spine_02','spine_03','neck'),('neck','spine_03','neck','head'),('head','neck','head','top')]
def liste():
    L=[(n,p,J[a],J[b]) for n,p,a,b in OS]
    for c,s in(('L',1),('R',-1)):
        m=lambda q:(q[0]*s,q[1],q[2]); k=lambda n:f'{n}.{c}'
        for n,p,a,b in(('clav','spine_03','clav','epaule'),('bras','clav','epaule','coude'),('avbras','bras','coude','poignet'),('main','avbras','poignet','main'),('cuisse','pelvis','hanche','genou'),('jambe','cuisse','genou','cheville'),('pied','jambe','cheville','avant'),('orteil','pied','avant','orteil')):
            L.append((k(n),p if p in('spine_03','pelvis') else k(p),m(J[a]),m(J[b])))
        for d,q in DOIGTS.items():
            for i in range(3): L.append((k(f'{d}{i+1}'),k('main') if i==0 else k(f'{d}{i}'),m(q[i]),m(q[i+1])))
    return L
def armature():
    ad=bpy.data.armatures.new('os'); a=bpy.data.objects.new('os',ad); bpy.context.scene.collection.objects.link(a); bpy.context.view_layer.objects.active=a; bpy.ops.object.mode_set(mode='EDIT')
    for n,p,h,t in liste():
        e=ad.edit_bones.new(n); e.head=h; e.tail=t
        if p: e.parent=ad.edit_bones[p]
    # axe z local : plan de flexion homogène
    for e in ad.edit_bones:
        n=e.name
        e.align_roll(Vector((0,-1,0)) if n.split('.')[0] in('pelvis','spine_01','spine_02','spine_03','neck','head','cuisse','jambe','clav','bras','avbras') else Vector((0,0,1)) if n[:4] in('pied','orte') else Vector((1 if n.endswith('L') else -1,0,.35)))
    bpy.ops.object.mode_set(mode='OBJECT'); return a
NOMS=[l[0] for l in liste()]
def seg(P,a,b):
    a=np.array(a);b=np.array(b);d=b-a;t=np.clip(((P-a)@d)/(d@d),0,1);return np.linalg.norm(P-a-t[:,None]*d,axis=1),t
def poids(P,coul=None,proxy=None):
    """P : points au repos. proxy : (points, poids chaleur). Rend une matrice points x os."""
    W=np.zeros((len(P),len(NOMS))); I={n:i for i,n in enumerate(NOMS)}
    kd,WP=proxy
    for i,p in enumerate(P):
        s=kd.find_n(p,4); w=np.array([1/(d*d+1e-7) for _,_,d in s]); W[i]=(w[:,None]*WP[[j for _,j,_ in s]]).sum(0)/w.sum()
    li=np.interp
    for c,s in(('L',1),('R',-1)):
        # mains : segment le plus proche
        wr=np.array(J['poignet'])*[s,1,1]; ma=np.array(J['main'])*[s,1,1]; ax=ma-wr; t=((P-wr)@ax)/(ax@ax); M=(P[:,0]*s>.36)&(P[:,2]<1.02)&(t>-.55)
        ii=np.nonzero(M)[0]; Q=P[ii]; os=[(I[f'main.{c}'],J['poignet'],J['main'])]
        for d,q in DOIGTS.items():
            for k in range(3): os.append((I[f'{d}{k+1}.{c}'],q[k],q[k+1]))
        D=np.stack([seg(Q,np.array(a)*[s,1,1],np.array(b)*[s,1,1])[0] for _,a,b in os],1); w=1/(D+.0015)**6
        # la paume reste avec la main : les premières phalanges n'agissent qu'au-delà de leur base
        for k,(j,a,b) in enumerate(os):
            if k and (k-1)%3==0:
                a=np.array(a)*[s,1,1];b=np.array(b)*[s,1,1];u=((Q-a)@(b-a))/((b-a)@(b-a)); w[:,k]*=li(u,[-.25,.25],[0,1])
        w/=w.sum(1,keepdims=True); f=li(t[ii],[-.45,.05],[0,1])[:,None]; av=np.zeros_like(W[ii]); av[:,I[f'avbras.{c}']]=1
        N=np.zeros_like(av); 
        for k,(j,_,_) in enumerate(os): N[:,j]+=w[:,k]
        W[ii]=N*f+av*(1-f)
        # chaussures : rigides au-dessus de la cheville basse
        F=(P[:,2]<.235)&(P[:,0]*s>0); z=P[F,2]; k=li(z,[.10,.17],[1,0]); tt=li(P[F,1],[-.075,-.035],[1,0])*(z<.09)
        N=np.zeros((F.sum(),len(NOMS))); N[:,I[f'pied.{c}']]=k*(1-tt); N[:,I[f'orteil.{c}']]=k*tt; N[:,I[f'jambe.{c}']]=1-k; W[F]=N
    # casque et tête d'un bloc
    z=P[:,2]; k=li(z,[1.415,1.465],[0,1]); T=(np.abs(P[:,0])<.14)&(z>1.415)&~((np.abs(P[:,0])>.075)&(z<1.44))
    N=np.zeros((T.sum(),len(NOMS))); N[:,I['head']]=k[T]; N[:,I['neck']]=1-k[T]; W[T]=N
    return W/np.maximum(W.sum(1,keepdims=True),1e-9)
def rigidifier(P,W,gilet):
    """Gilet et poches : le buste seulement, en transition douce, pour ne pas suivre les bras ni les cuisses."""
    I={n:i for i,n in enumerate(NOMS)}; z=P[:,2]; N=np.zeros_like(W); a=np.interp(z,[1.06,1.24],[0,1]); N[:,I['spine_02']]=1-a; N[:,I['spine_03']]=a; g=gilet[:,None]; return W*(1-g)+N*g
def appliquer(o,W,arm):
    o.vertex_groups.clear()
    top=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,top,1); w/=w.sum(1,keepdims=True); gs=[o.vertex_groups.new(name=n) for n in NOMS]
    for i in range(len(W)):
        for j,k in zip(top[i],w[i]):
            if k>.004: gs[j].add([i],float(k),'REPLACE')
    m=o.modifiers.new('os','ARMATURE'); m.object=arm; m.use_deform_preserve_volume=True; o.parent=arm
