"""Transforme le GLB de Sketchfab en données légères pour le jeu :
coque / tourelle (tourne) / arme (s'incline), texture en JPEG."""
import json,struct,sys,base64,io
import numpy as np
from PIL import Image
b=open(sys.argv[1],'rb').read()
n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); bin=b[28+n:]
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0)
    t={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']];c={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
    s=v.get('byteStride',0) or np.dtype(t).itemsize*c
    return np.array([np.frombuffer(bin,t,c,o+k*s) for k in range(a['count'])])
def pack(P,N,U,I):
    used,inv=np.unique(I,return_inverse=True)
    e=lambda a,t:base64.b64encode(a.astype(t).tobytes()).decode()
    return dict(p=e(P[used],'<f4'),n=e(np.clip(N[used],-1,1)*127,'i1'),u=e(U[used],'<f4'),i=e(inv.ravel(),'<u2'))
out={}
for m,name in ((0,'coque'),(1,'tourelle')):
    p=j['meshes'][m]['primitives'][0];A=p['attributes']
    P,N,U=(acc(A[k]) for k in('POSITION','NORMAL','TEXCOORD_0'));I=acc(p['indices']).ravel()
    if m==0: out[name]=pack(P,N,U,I);continue
    u,inv=np.unique(P.round(4),axis=0,return_inverse=True);inv=inv.ravel();par=list(range(len(u)))
    def f(a):
        while par[a]!=a: a=par[a]
        return a
    T=inv[I].reshape(-1,3)
    for a,q,c in T: par[f(a)]=f(q);par[f(q)]=f(c)
    r=np.array([f(k) for k in range(len(u))]);tr=r[T[:,0]]
    arme=np.zeros(len(T),bool)
    for g in np.unique(tr):
        q=u[r==g]
        if q[:,1].min()>.7: arme|=tr==g      # canon, optique : au-dessus du berceau
    I3=I.reshape(-1,3)
    out['tourelle']=pack(P,N,U,I3[~arme].ravel());out['arme']=pack(P,N,U,I3[arme].ravel())
v=j['bufferViews'][j['images'][0]['bufferView']];o=v.get('byteOffset',0)
im=Image.open(io.BytesIO(bin[o:o+v['byteLength']])).convert('RGB');f=io.BytesIO();im.save(f,'JPEG',quality=88)
out['texture']='data:image/jpeg;base64,'+base64.b64encode(f.getvalue()).decode()
open(sys.argv[2],'w').write('const MODELE_GRIFFON='+json.dumps(out)+';\n')
