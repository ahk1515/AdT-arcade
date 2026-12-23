import sys;sys.path.insert(0,'/tmp/sol')
import numpy as np; from PIL import Image; from motif import *; from scipy import ndimage as nd
P=np.load('q_pos.npy'); I=np.load('q_id.npy'); AO=np.load('q_ao.npy')[...,0]; T=P.shape[0]; id_=np.rint(I[...,0]*10).astype(int); H=I[...,1]; U=np.clip(1-I[...,2],0,1); ok=np.abs(P).sum(2)>1e-5
C=np.zeros((T,T,3),np.float32); R=np.full((T,T),.8,np.float32); M=np.zeros((T,T),np.float32); q=P.reshape(-1,3)
def zone(k): return np.nonzero(ok&(id_==k))
def met(k,f,r,m=0): i=zone(k); C[i]=f(P[i],H[i],U[i]); R[i]=r; M[i]=m; return i
g=lambda p,e,s,n=3:fbm(p*e,s,n)[:,None]
met(0,lambda p,h,u:srgb(27,27,29)*(.75+.6*g(p,60,1))+srgb(16,15,13)*(np.sin(p[:,2:3]*2600)*.5+.5)*.35,.95)
usure=lambda p,u,s:(np.clip(u*5-.10,0,1)*li(.35,.62,fbm(p*130,s,3)))[:,None]
def metal(base,clair): return lambda p,h,u:(lambda w:srgb(*base)*(.8+.45*g(p,45,3))*(1-w)+srgb(*clair)*w)(usure(p,u,7))+srgb(150,132,100)*.10*li(.5,.75,g(p,24,8))
met(1,metal((36,36,37),(104,103,100)),.52,.25); met(2,metal((58,58,60),(140,138,134)),.38,.75); met(6,metal((46,48,42),(84,84,76)),.72); met(8,lambda p,h,u:srgb(24,24,25)*(.7+.7*g(p,300,2)),.98); met(7,lambda p,h,u:srgb(22,34,48)*np.ones((len(p),1)),.08,.3)
met(9,lambda p,h,u:srgb(128,108,74)*(.8+.4*g(p,60,4))*(1-usure(p,u,9)*.35),.68); met(4,lambda p,h,u:srgb(112,97,70)*(.72+.35*g(p,90,5)+.12*np.sin((p[:,:1]+p[:,2:3])*2200)),.93)
def tissu(p,h,u): t=np.maximum(np.abs(np.sin(p[:,0]*620)),np.abs(np.sin(p[:,2]*620)))[:,None]; return bariole(p+[.2,.5,.1],.95,33)*(.88+.10*(t>.985)+.22*(g(p,220,6,2)-.3))
met(3,tissu,.93)
pal=np.stack([VERT,SOMBRE,BRUN*.95,BEIGE*.85,SOMBRE*1.15,VERT*.8]); met(5,lambda p,h,u:pal[np.minimum((h*6).astype(int),5)]*(.95+.7*g(p,160,2)),.92)
AO=np.where(id_==5,.72+.28*AO,AO); C*=(.45+.55*AO)[...,None]; C=np.clip(C,0,1)
# débord des îlots
ind=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True); C=C[tuple(ind)]; R=R[tuple(ind)]; M=M[tuple(ind)]
sv=lambda a,n:Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).save(n); sv(C,'u_alb.png'); N=np.load('q_nrm.npy'); N[id_==5]=(.5,.5,1); sv(N,'u_nrm.png'); sv(np.stack([AO,R,M],2),'u_orm.png')
