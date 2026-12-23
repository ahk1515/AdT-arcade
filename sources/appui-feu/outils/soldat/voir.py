import sys;sys.path.insert(0,'/tmp/sol')
from corps import *; from squelette import *; from pose import *
def matiere(nom,alb,nrm=None,orm=None):
    m=bpy.data.materials.new(nom); m.use_nodes=True; N=m.node_tree; p=[n for n in N.nodes if n.type=='BSDF_PRINCIPLED'][0]
    def t(f,cs): n=N.nodes.new('ShaderNodeTexImage'); n.image=bpy.data.images.load(f,check_existing=True); n.image.colorspace_settings.name=cs; return n
    N.links.new(t(alb,'sRGB').outputs[0],p.inputs['Base Color']); p.inputs['Specular IOR Level'].default_value=.3
    if nrm: k=N.nodes.new('ShaderNodeNormalMap'); N.links.new(t(nrm,'Non-Color').outputs[0],k.inputs['Color']); N.links.new(k.outputs[0],p.inputs['Normal'])
    if orm: q=N.nodes.new('ShaderNodeSeparateColor'); N.links.new(t(orm,'Non-Color').outputs[0],q.inputs[0]); N.links.new(q.outputs['Green'],p.inputs['Roughness'])
    return m
def ponderer(l,a):
    z=np.load('/tmp/sol/proxy.npz'); kd=KDTree(len(z['P'])); [kd.insert(p,i) for i,p in enumerate(z['P'])]; kd.balance(); P=np.array([v.co for v in l.data.vertices]); W=poids(P,proxy=(kd,z['W']))
    im=np.load('/tmp/sol/b_alb.npy',mmap_mode='r'); T=im.shape[0]; uv=np.zeros((len(P),2)); u=np.empty(len(l.data.loops)*2); l.data.uv_layers[0].data.foreach_get('uv',u); vi=np.empty(len(l.data.loops),int); l.data.loops.foreach_get('vertex_index',vi); uv[vi]=u.reshape(-1,2)
    C=im[((1-uv[:,1])*(T-1)).astype(int),(uv[:,0]*(T-1)).astype(int)]; C=np.power(np.clip(C,0,1),1/2.2); g=np.clip(((C[:,0]-C[:,1])/(C.sum(1)+.01)-.035)/.03,0,1)*((P[:,2]>1.03)&(P[:,2]<1.43)&(np.abs(P[:,0])<.2))
    E=np.array([e.vertices for e in l.data.edges]); dg=np.bincount(E.ravel(),minlength=len(P))
    for _ in range(6): s=np.zeros(len(P)); np.add.at(s,E[:,0],g[E[:,1]]); np.add.at(s,E[:,1],g[E[:,0]]); g=np.maximum(g*.9,s/np.maximum(dg,1))
    g*=(P[:,2]>1.0)&(P[:,2]<1.44)&(np.abs(P[:,0])<.2); W=rigidifier(P,W,g); appliquer(l,W,a)
def bassin(a,dx,dy,dz,pen,lacet=0):
    B=a.data.bones['pelvis']; a.pose.bones['pelvis'].matrix=Matrix.Translation(Vector(B.head_local)+Vector((dx,dy,dz)))@Matrix.Rotation(math.radians(lacet),4,'Z')@Matrix.Rotation(math.radians(pen),4,'X')@B.matrix_local.to_3x3().to_4x4(); bpy.context.view_layer.update()
def genou(a,b=None):
    raz(a); bassin(a,0,0,-.42,6); ik(a,'cuisse.L','jambe.L',(.13,-.27,.10),(.16,-1.5,.6)); viser(a,'pied.L',(0.03,-.105,-.065)); viser(a,'orteil.L',(.03,-1,0)); ik(a,'cuisse.R','jambe.R',(-.13,.40,.12),(-.16,-.6,-.4)); viser(a,'pied.R',(0,.02,-.105)); viser(a,'orteil.R',(0,-.08,-.02))
    for n,d in(('spine_01',4),('spine_02',5),('spine_03',5),('neck',-3),('head',-6)): tourner(a,n,(1,0,0),d)
def planche(S,out='/tmp/sol/f.jpg',res=(700,800),ech=12):
    from PIL import Image as I
    L=[]
    for k,(c,v,f) in enumerate(S): rendu(f'{out}.{k}.jpg',cam=c,vise=v,foc=f,res=res,ech=ech); L.append(I.open(f'{out}.{k}.jpg'))
    o=I.new('RGB',(res[0]*len(L),res[1])); [o.paste(q,(i*res[0],0)) for i,q in enumerate(L)]; o.save(out,quality=92)
