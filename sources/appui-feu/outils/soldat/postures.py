import sys;sys.path.insert(0,'/tmp/sol')
from e7 import *
Q3=lambda M:M.to_3x3().to_4x4()
def repere(a,n): return a.pose.bones[n].matrix@a.data.bones[n].matrix_local.inverted()
def main_vers(a,c,poignet,longe,pouce,coude,vrille=.5):
    """Place le poignet, puis oriente la main : longe = poignet vers doigts, pouce = côté du pouce. La torsion est partagée avec l'avant-bras."""
    s=1 if c=='L' else -1; ik(a,f'bras.{c}',f'avbras.{c}',poignet,coude); m=lambda q:Vector((q[0]*s,q[1],q[2])); d0=(m(J['main'])-m(J['poignet'])).normalized(); t0=Vector((0,-1,0)); t0=(t0-d0*t0.dot(d0)).normalized()
    d1=Vector(longe).normalized(); t1=Vector(pouce); t1=(t1-d1*t1.dot(d1)).normalized(); A=Matrix((d0,t0,d0.cross(t0))).transposed(); B=Matrix((d1,t1,d1.cross(t1))).transposed(); R=B@A.inverted()
    # torsion autour de l'axe de l'avant-bras
    ava=a.pose.bones[f'avbras.{c}']; ax=(ava.tail-ava.head).normalized(); H=repere(a,f'avbras.{c}').to_3x3(); q=(R@H.inverted()).to_quaternion(); tw=2*math.atan2(Vector((q.x,q.y,q.z)).dot(ax),q.w); tw=(tw+math.pi)%(2*math.pi)-math.pi; print(c,'torsion',round(math.degrees(tw)))
    tourner(a,f'avbras.{c}',ax,math.degrees(tw)*vrille); b=a.pose.bones[f'main.{c}']; M=(R@a.data.bones[f'main.{c}'].matrix_local.to_3x3()).to_4x4(); M.translation=b.matrix.translation; b.matrix=M; bpy.context.view_layer.update()
def pli(a,c,plis,pouce=((0,0),(0,0),(0,0))):
    s=1 if c=='L' else -1
    for d,p in plis.items():
        for i,q in enumerate(p): m=repere(a,f'main.{c}').to_3x3(); tourner(a,f'{d}{i+1}.{c}',(m@Vector((0,1,0))).normalized(),q*s)
    for i,(f,o) in enumerate(pouce): # f : flexion vers la paume, o : opposition
        m=repere(a,f'main.{c}').to_3x3(); tourner(a,f'pouce{i+1}.{c}',(m@Vector((0,1,0))).normalized(),f*s); tourner(a,f'pouce{i+1}.{c}',(m@Vector((1,0,0))).normalized(),o)
P4=lambda a,b,c:dict(index=(a,b,c),majeur=(a,b,c),annulaire=(a,b,c),auriculaire=(a,b,c))
def jum(a):
    genou(a); D=repere(a,'head'); oe=D@Vector((0,-.100,1.552)); R=D.to_3x3(); poser_obj(a,'jumelles',Matrix.Translation(oe)@Q3(D))
    for c,s in(('L',1),('R',-1)):
        w=oe+R@Vector((s*.073,-.010,-.078)); main_vers(a,c,w,R@Vector((-s*.10,-.42,.90)),R@Vector((-s*.55,.75,.15)),(s*.36,oe.y-.10,oe.z-.8)); pli(a,c,P4(22,30,22),((8,-18),(10,0),(10,0)))
def arme(a,butt,dirv,roulis=0):
    d=Vector(dirv).normalized(); y=-d; x=y.cross(Vector((0,0,1))).normalized(); z=x.cross(y); R=Matrix((x,y,z)).transposed()@Matrix.Rotation(math.radians(roulis),3,'Y'); o=Vector(butt)-R@Vector((0,.300,.01)); poser_obj(a,'fusil',Matrix.Translation(o)@R.to_4x4()); return lambda q:o+R@Vector(q),R
def mains_fusil(a,G,R,avant=-.30,cd=None,cg=None):
    main_vers(a,'R',G((-.026,.112,-.052)),R@Vector((.16,-1,.10)),R@Vector((.25,.10,1)),cd or G((-.42,.25,-.45))); pli(a,'R',dict(index=(6,12,8),majeur=(42,62,40),annulaire=(46,64,40),auriculaire=(48,64,40)),((25,10),(25,0),(20,0)))
    main_vers(a,'L',G((.060,avant+.075,.000)),R@Vector((-.52,-.85,-.05)),R@Vector((.20,-.35,1)),cg or G((.36,avant+.2,-.6))); pli(a,'L',P4(34,46,30),((10,12),(12,0),(10,0)))
def fus(a):
    genou(a); tourner(a,'spine_02',(0,0,1),-8); tourner(a,'spine_03',(0,0,1),-10); tourner(a,'neck',(0,0,1),8); tourner(a,'head',(0,0,1),10); e=a.pose.bones['bras.R'].head; G,R=arme(a,(e.x+.045,e.y-.095,e.z-.055),(.10,-1,-.30)); mains_fusil(a,G,R)
def debout(a):
    """Debout, arme en travers du buste, comme sur la photo de référence."""
    raz(a); bassin(a,0,0,-.012,0)
    for c,s in(('L',1),('R',-1)): ik(a,f'cuisse.{c}',f'jambe.{c}',(s*.150,.055,.10),(s*.22,-2,.5)); viser(a,f'pied.{c}',(s*.05,-.105,-.065)); viser(a,f'orteil.{c}',(s*.05,-1,0))
    e=a.pose.bones['bras.R'].head; f=a.pose.bones['bras.L'].head; G,R=arme(a,(-.145,-.165,1.300),(.50,-.20,-.80),-12); mains_fusil(a,G,R,-.165,(e.x-.45,e.y+.35,e.z-.55),(f.x+.40,f.y+.35,f.z-.5))
CARRURE=dict(ech=1.,haut=0.)
def tireur(a):
    """Servant du poste de tir : œil au viseur, mains aux commandes (repère du soldat)."""
    genou(a); tourner(a,'spine_02',(1,0,0),3); f=a.pose.bones['bras.L'].head; e=a.pose.bones['bras.R'].head
    C=lambda x,y,z:(x/CARRURE['ech'],y/CARRURE['ech'],(z+CARRURE['haut'])/CARRURE['ech']); main_vers(a,'L',C(.395,-.63,.885),(-.10,-.55,.80),(-.9,-.25,-.1),(f.x+.35,f.y+.05,f.z-.6)); pli(a,'L',P4(40,55,35),((12,12),(12,0),(10,0)))
    main_vers(a,'R',C(-.155,-.42,.965),(.10,-.75,.65),(.80,.10,.60),(e.x-.40,e.y+.10,e.z-.5)); pli(a,'R',P4(30,40,25),((10,10),(10,0),(8,0)))
