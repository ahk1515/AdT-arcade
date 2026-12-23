"""Corps humain MakeHuman (CC0) -> Blender : corps, vêtements ajustés, squelette, poids."""
import bpy, json, gzip, os, math
import numpy as np
from mathutils import Vector, Matrix
D='/tmp/mh/x/mpfb2/src/mpfb/data/'; S='/tmp/mh/sys/'
def obj(p):
    v=[];vt=[];f=[];ft=[];g=[];cur=None
    for l in open(p):
        t=l.split()
        if not t: continue
        if t[0]=='v': v.append([float(x) for x in t[1:4]])
        elif t[0]=='vt': vt.append([float(x) for x in t[1:3]])
        elif t[0] in 'go' and len(t)>1: cur=t[1]
        elif t[0]=='f':
            a=[q.split('/') for q in t[1:]]; f.append([int(q[0])-1 for q in a]); ft.append([int(q[1])-1 if len(q)>1 and q[1] else 0 for q in a]); g.append(cur)
    return np.array(v),np.array(vt),f,ft,g
def cible(V,nom,k):
    if not k: return
    p=D+'targets/'+nom+'.target.gz'
    for l in gzip.open(p,'rt'):
        if l[0]=='#': continue
        t=l.split()
        if len(t)>3: V[int(t[0])]+=k*np.array([float(x) for x in t[1:4]])
mm=lambda V:np.stack([V[:,0]*.1,-V[:,2]*.1,V[:,1]*.1],1)
def maille(nom,V,F,UV=None,FT=None,mat=None):
    m=bpy.data.meshes.new(nom); m.from_pydata(V.tolist(),[],F); 
    if UV is not None:
        u=m.uv_layers.new(name='UV'); u.data.foreach_set('uv',UV[[i for f in FT for i in f]].ravel())
    m.shade_smooth(); o=bpy.data.objects.new(nom,m); bpy.context.scene.collection.objects.link(o)
    if mat: m.materials.append(mat)
    return o
def sousmaille(V,F,FT,garder):
    F2=[f for f,k in zip(F,garder) if k]; T2=[f for f,k in zip(FT,garder) if k]; idx=sorted({i for f in F2 for i in f}); r={a:b for b,a in enumerate(idx)}
    return V[idx],[[r[i] for i in f] for f in F2],T2,np.array(idx)
def vetement(p,VB):
    """fichier mhclo : place chaque point du vêtement par rapport à trois points du corps (repère MakeHuman)."""
    n=os.path.basename(p); L=[l.split() for l in open(f'{p}/{n}.mhclo') if l.strip() and l[0]!='#']; ech={};pts=[];on=False
    for t in L:
        if t[0] in('x_scale','y_scale','z_scale'): i='xyz'.index(t[0][0]); ech[i]=abs(VB[int(t[1]),i]-VB[int(t[2]),i])/float(t[3])
        elif t[0]=='verts': on=True
        elif on:
            try: a=[float(x) for x in t]
            except ValueError: on=False; continue
            pts.append(a)
    P=np.zeros((len(pts),3)); lien=[]; s=np.array([ech.get(i,1) for i in range(3)])
    for j,a in enumerate(pts):
        if len(a)==1: i=[int(a[0])]*3; w=[1,0,0]; o=[0,0,0]
        else: i=[int(q) for q in a[:3]]; w=a[3:6]; o=a[6:9] if len(a)>=9 else [0,0,0]
        P[j]=sum(VB[i[k]]*w[k] for k in range(3))+np.array(o)*s; lien.append((i,w))
    v,vt,f,ft,g=obj(f'{p}/{n}.obj'); return P,vt,f,ft,lien
def construire(muscle=.75,traits=()):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    V,VT,F,FT,G=obj(D+'3dobjs/base.obj'); V=V.copy()
    cible(V,'macrodetails/caucasian-male-young',1)
    cible(V,'macrodetails/universal-male-young-maxmuscle-averageweight',muscle); cible(V,'macrodetails/universal-male-young-averagemuscle-averageweight',1-muscle)
    for n,k in traits: cible(V,n,k)
    sol=min(V[i,1] for f,g in zip(F,G) if g=='body' for i in f)
    V[:,1]-=sol; W=mm(V)
    cubes={}; 
    for f,g in zip(F,G):
        if g and g.startswith('joint-'): cubes.setdefault(g,set()).update(f)
    J={k:W[list(v)].mean(0) for k,v in cubes.items()}
    R=json.load(open(D+'rigs/standard/rig.game_engine.json'))
    pt=lambda d:J[d['cube_name']] if d['strategy']=='CUBE' else W[d['vertex_indices']].mean(0)
    ad=bpy.data.armatures.new('os'); arm=bpy.data.objects.new('os',ad); bpy.context.scene.collection.objects.link(arm); bpy.context.view_layer.objects.active=arm; bpy.ops.object.mode_set(mode='EDIT')
    for k,b in R.items():
        e=ad.edit_bones.new(k); e.head=Vector(pt(b['head'])); e.tail=Vector(pt(b['tail'])); e.roll=b['roll']
        if (e.tail-e.head).length<.005: e.tail=e.head+Vector((0,0,.05))
    for k,b in R.items():
        if b['parent']: ad.edit_bones[k].parent=ad.edit_bones[b['parent']]
    bpy.ops.object.mode_set(mode='OBJECT')
    P=json.load(open(D+'rigs/standard/weights.game_engine.json'))['weights']; poids=np.zeros((len(V),len(R))); noms=list(R)
    for k,L in P.items():
        for i,w in L: poids[i,noms.index(k)]=w
    def armer(o,M):
        for j,k in enumerate(noms):
            ii=np.nonzero(M[:,j]>1e-4)[0]
            if len(ii):
                g=o.vertex_groups.new(name=k)
                for i in ii: g.add([int(i)],float(M[i,j]),'REPLACE')
        m=o.modifiers.new('os','ARMATURE'); m.object=arm; o.parent=arm
    v,f,ft,idx=sousmaille(W,F,FT,[g=='body' for g in G]); corps=maille('corps',v,f,VT,ft); armer(corps,poids[idx]); corps['idx']=idx.tolist()
    def habit(dossier,nom):
        P0,vt,f,ft,lien=vetement(S+dossier,V); o=maille(nom,mm(P0),f,vt,ft); M=np.array([sum(poids[i[k]]*w[k] for k in range(3)) for i,w in lien]); M=np.clip(M,0,None); M/=np.maximum(M.sum(1,keepdims=True),1e-6); armer(o,M); return o
    return dict(arm=arm,corps=corps,V=V,W=W,J=J,habit=habit,poids=poids,noms=noms,armer=armer,G=G,F=F,FT=FT,VT=VT)
def rendu(chemin,cam=(2.2,-3.2,1.5),vise=(0,0,.9),foc=60,res=(700,1000),ech=24):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=ech; sc.cycles.use_denoising=True; sc.cycles.device='CPU'
    c=bpy.data.objects.get('cam')
    if not c:
        c=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(c); sc.camera=c
        for n,rot,e in(('sol1',(.9,.1,.7),3.2),('sol2',(1.2,0,-2.2),.8)): l=bpy.data.objects.new(n,bpy.data.lights.new(n,'SUN')); l.data.energy=e; l.data.angle=.06; l.rotation_euler=rot; sc.collection.objects.link(l)
        w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.45,.52,.6,1); w.node_tree.nodes['Background'].inputs[1].default_value=.7
    c.location=cam; c.rotation_euler=(Vector(vise)-Vector(cam)).to_track_quat('-Z','Y').to_euler(); c.data.lens=foc; sc.render.resolution_x,sc.render.resolution_y=res; sc.render.filepath=chemin; sc.render.image_settings.file_format='JPEG'; bpy.ops.render.render(write_still=True)
