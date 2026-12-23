import sys;sys.path.insert(0,'/tmp/sol')
import numpy as np; from PIL import Image; from motif import *; from scipy import ndimage as nd
A=np.load('b_alb.npy'); A=np.where(A<.0031308,A*12.92,1.055*np.power(np.clip(A,1e-6,1),1/2.4)-.055).astype(np.float32); P=np.load('b_pos.npy'); AO=np.load('b_ao.npy')[...,0]; T=A.shape[0]
ok=(np.abs(P).sum(2)>1e-5); x,y,z=P[...,0],P[...,1],P[...,2]; r,g,b=A[...,0],A[...,1],A[...,2]; L=A@np.array([.3,.59,.11],np.float32); s=A.sum(2)+.02
fl=lambda m,k=1.6:nd.gaussian_filter(m.astype(np.float32),k)
peau=((r-g)/s>.085)&(r>.32)&((z>1.41)&(np.abs(x)<.12)|(np.abs(x)>.385)&(z<.955)); main=(np.abs(x)>.385)&(z<.955)&((r-g)/s>.05)
main=nd.binary_closing(main,iterations=2); botte=(z<.222)&((r-g)/s>.03); botte|=(z<.19)
tan=((r-g)/s>.036)&(z>.93)&(z<1.45)&(np.abs(x)<.23)&~peau; bleu=(b>r*1.02)&(z>.2)&(z<1.75)&(s>.12); cheveu=(z>1.40)&(s<.75)&(b>g*.93)&(y>-.03)&~bleu; cheveu=(z>1.40)&(z<1.57)&(y>.0)&(L<.22)
casque=(z>1.535)&~((np.abs(x)<.074)&(y<.05)&(z<1.61)&(peau|(L<.2))); ceint=tan&(z<1.03)
C=np.zeros_like(A); i=np.nonzero(ok); Q=P[i]; c1=bariole(Q,1.,3); c2=bariole(Q*[1,1,1]+[.31,.2,.13],.92,21)
def carte(e,s,n):
    a=np.zeros((T,T),np.float32); a[i]=fbm(Q*e,s,n); return a
def det(m,lo=.5,hi=1.5,f=1.):
    q=np.median(L[m&ok]); return np.clip(1+(L/q-1)*f,lo,hi)
B=np.zeros_like(A); B[i]=c1; G=np.zeros_like(A); G[i]=c2
uni=ok&~peau&~tan&~botte&~main&~cheveu; C=B*det(uni,.45,1.55,1.05)[...,None]
def poser(m,coul,f=1.,k=1.):
    global C; w=fl(m,k)[...,None]; C=C*(1-w)+coul*det(m,.45,1.6,f)[...,None]*w
poser(tan&~ceint,G*.86,.95); poser(ceint,srgb(108,92,66)*np.ones_like(A),.9); an=np.arctan2(x,y-.02)*7.2; fil=np.maximum(np.abs(np.sin(an*4+z*170)),np.abs(np.sin(an*4-z*170))); poser(casque,G*(.62+.38*li(.995,.94,fil))[...,None],.8)
poser(botte,srgb(86,68,47)*np.ones_like(A),1.05); poser(main,srgb(128,104,72)*np.ones_like(A)*(0.92+.16*carte(400,5,2)[...,None]),1.2)
# paupières sans maquillage : le trait sombre autour des yeux reprend la teinte de la peau voisine
ax=np.abs(x); yeux=ok&(y<-.03)&(z>1.538)&(z<1.566)&(ax>.012)&(ax<.070)&~((ax>.0195)&(ax<.0455)&(z>1.5465)&(z<1.5575)); clair=np.stack([np.kron(nd.gaussian_filter(nd.percentile_filter(A[::4,::4,k],70,size=11),1),np.ones((4,4),np.float32)) for k in range(3)],2) if yeux.any() else A
w=(fl(yeux,2)*li(1.0,.80,L/(clair@np.array([.3,.59,.11],np.float32)+1e-3)))[...,None]*.8; A=A*(1-w)+clair*w
w=fl(peau&~main,1)[...,None]; C=C*(1-w)+A*w; w=fl(cheveu,1)[...,None]; C=C*(1-w)+np.array([.10,.085,.075])*w; w=fl(bleu,1.)[...,None]; C=C*(1-w)+np.array([.085,.085,.08])*(.5+L[...,None]*1.6)*w
# poussière et usure : genoux, semelles, bas de pantalon
sal=np.clip(li(.30,.0,z)*.55+np.exp(-((z-.51)/.06)**2)*li(-.0,-.05,y)*.5,0,1)*(.35+.65*carte(28,31,3)); C=C*(1-.55*sal[...,None])+srgb(140,120,88)*.55*sal[...,None]
C*=(.55+.45*AO)[...,None]; C=np.clip(C,0,1)
# rugosité : tissu mat, cuir, plastique
R=np.full((T,T),.9,np.float32); 
for m,v in((botte,.62),(bleu,.45),(peau&~main,.52),(main,.78),(casque,.82)): w=fl(m); R=R*(1-w)+v*w
Image.fromarray((C*255).astype(np.uint8)).save('t_alb.png'); N=np.load('b_nrm.npy'); Image.fromarray((np.clip(N,0,1)*255).astype(np.uint8)).save('t_nrm.png'); Image.fromarray((np.stack([AO,R,np.zeros_like(R)],2)*255).astype(np.uint8)).save('t_orm.png')
