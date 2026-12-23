"""Équipement : chaque pièce est une maille détaillée, avec une couleur de repérage par matière."""
import sys;sys.path.insert(0,'/tmp/sol')
from corps import *; import bmesh, random
from mathutils.bvhtree import BVHTree
from mathutils import noise, Quaternion, Euler
IDS=dict(noir_tissu=0,noir=1,metal=2,camo=3,sangle=4,feuille=5,gomme=6,verre=7,mousse=8,chargeur=9)
def lisse(P,k=3):
    R=[]
    for i in range(len(P)-1):
        a,b,c,d=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)]
        for j in range(k): t=j/k; R.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return R+[P[-1]]
class Piece:
    def __init__(s,nom,tris): s.nom=nom; s.tris=tris; s.bm=bmesh.new(); s.c=s.bm.verts.layers.float.new('id'); s.h=s.bm.verts.layers.float.new('hasard')
    def _fin(s,vs,mat,M,h=None):
        h=random.random() if h is None else h
        for v in vs: v.co=M@v.co; v[s.c]=IDS[mat]/10; v[s.h]=h
        return vs
    def boite(s,d,p,mat,rot=(0,0,0),b=.002,n=2,h=None,cone=1):
        t=bmesh.new(); bmesh.ops.create_cube(t,size=1)
        for v in t.verts:
            k=cone if v.co.z<0 else 1; v.co=Vector((v.co.x*d[0]*k,v.co.y*d[1]*k,v.co.z*d[2]))
        if b: bmesh.ops.bevel(t,geom=t.edges[:]+t.verts[:],offset=min(b,min(d)*.45),segments=n,profile=.6,affect='EDGES')
        return s.coller(t,mat,Matrix.Translation(p)@Euler([math.radians(r) for r in rot]).to_matrix().to_4x4(),h)
    def coller(s,t,mat,M,h=None):
        r={v:s.bm.verts.new(v.co) for v in t.verts}
        for f in t.faces:
            try: s.bm.faces.new([r[v] for v in f.verts]).smooth=True
            except ValueError: pass
        t.free(); return s._fin(list(r.values()),mat,M,h)
    def tour(s,prof,mat,M=Matrix(),n=28,h=None,ferme=True):
        """révolution autour de Y : prof = [(y, rayon)…]"""
        t=bmesh.new(); A=[[t.verts.new((r*math.cos(k*2*math.pi/n),y,r*math.sin(k*2*math.pi/n))) for k in range(n)] for y,r in prof]
        for a,b in zip(A,A[1:]):
            for k in range(n): t.faces.new((a[k],a[(k+1)%n],b[(k+1)%n],b[k]))
        if ferme: t.faces.new(A[0][::-1]); t.faces.new(A[-1])
        bmesh.ops.recalc_face_normals(t,faces=t.faces[:]); return s.coller(t,mat,M,h)
    def tube(s,pts,r,mat,n=8,plat=1,h=None):
        pts=lisse([Vector(p) for p in pts]) if len(pts)>3 else [Vector(p) for p in pts]; t=bmesh.new(); A=[]; up=Vector((0,0,1))
        for i,p in enumerate(pts):
            d=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized(); u=d.cross(up if abs(d.z)<.95 else Vector((0,1,0))).normalized(); w=u.cross(d); A.append([t.verts.new(p+u*math.cos(k*2*math.pi/n)*r+w*math.sin(k*2*math.pi/n)*r*plat) for k in range(n)])
        for a,b in zip(A,A[1:]):
            for k in range(n): t.faces.new((a[k],a[(k+1)%n],b[(k+1)%n],b[k]))
        t.faces.new(A[0][::-1]); t.faces.new(A[-1]); bmesh.ops.recalc_face_normals(t,faces=t.faces[:]); return s.coller(t,mat,Matrix(),h)
    def coussin(s,c,d,mat,e=.35,n=48,plis=.004,graine=0,M=Matrix()):
        """volume souple : superquadrique légèrement froissée"""
        t=bmesh.new(); f=lambda v,p:math.copysign(abs(v)**p,v); A=[]
        for i in range(n+1):
            a=-math.pi/2+math.pi*i/n; L=[]
            for k in range(2*n):
                b=k*math.pi/n; q=Vector((f(math.cos(a),e)*f(math.cos(b),e)*d[0],f(math.cos(a),e)*f(math.sin(b),e)*d[1],f(math.sin(a),e)*d[2])); w=noise.fractal(Vector((q.x*14+graine,q.y*14,q.z*26)),.9,2.1,4); w2=1-abs(noise.noise(Vector((q.x*9,q.y*9+graine,q.z*20)))); q+=q.normalized()*plis*(w*1.3+(w2**4)*1.6-1); L.append(t.verts.new(q+Vector(c)))
            A.append(L)
        for a,b in zip(A,A[1:]):
            for k in range(2*n): t.faces.new((a[k],a[(k+1)%(2*n)],b[(k+1)%(2*n)],b[k]))
        bmesh.ops.remove_doubles(t,verts=t.verts[:],dist=1e-5); bmesh.ops.recalc_face_normals(t,faces=t.faces[:]); return s.coller(t,mat,M)
    def objet(s):
        m=bpy.data.meshes.new(s.nom); s.bm.normal_update(); s.bm.to_mesh(m); s.bm.free(); m.shade_smooth(); o=bpy.data.objects.new(s.nom,m); bpy.context.scene.collection.objects.link(o); o['tris']=s.tris; return o
X=lambda c,r=(0,0,0):Matrix.Translation(c)@Euler([math.radians(q) for q in r]).to_matrix().to_4x4()
def tour_de_cou(bvh):
    from scipy import ndimage as nd
    p=Piece('cou',1500); n=120; nz=80; Z=np.linspace(1.385,1.535,nz); R=np.zeros((nz,n)); ax=lambda z:Vector((0,np.interp(z,[1.40,1.46,1.52],[.030,.005,-.005]),z))
    for i,z in enumerate(Z):
        for k in range(n):
            a=2*math.pi*k/n; d=Vector((math.sin(a),-math.cos(a),0)); h=bvh.ray_cast(ax(z),d,.2); R[i,k]=min(h[3] if h[0] else .06,.105)
    # drapé : l'étoffe saute les creux et relie le menton au col
    M=nd.maximum_filter(R,size=(5,9),mode=('nearest','wrap')); M=nd.gaussian_filter(M,(2.0,2.4),mode=('nearest','wrap'))
    M=np.maximum(M,nd.gaussian_filter(R,(1,1.2),mode=('nearest','wrap'))+.0015)+.0028; V=[]
    for i,z in enumerate(Z):
        L=[]
        for k in range(n):
            a=2*math.pi*k/n; f=.5+.5*math.cos(a); haut=1.498+.036*f**3+.012*(1-f)**2; zz=1.385+(haut-1.385)*i/(nz-1); r=np.interp(zz,Z,M[:,k]); bas=np.interp(zz,[1.40,1.47],[1,.12]); w=noise.fractal(Vector((math.sin(a)*2.2,math.cos(a)*2.2,zz*62+math.sin(a*2)*1.2)),.9,2,3); r+=.0042*bas*w+.0007*w+(.0016 if i>nz-4 else 0); d=Vector((math.sin(a),-math.cos(a),0)); L.append(p.bm.verts.new(ax(zz)+d*r))
        V.append(L)
    for a,b in zip(V,V[1:]):
        for k in range(n): p.bm.faces.new((a[k],a[(k+1)%n],b[(k+1)%n],b[k]))
    p._fin(p.bm.verts[:],'noir_tissu',Matrix(),.5); return p.objet()
def audio():
    p=Piece('audio',1700)
    for s in(1,-1):
        M=X((s*.0905,.004,1.505),(4,0,s*4))
        t=bmesh.new(); bmesh.ops.create_cube(t,size=1); [setattr(v,'co',Vector((v.co.x*.030,v.co.y*.062,v.co.z*.080))) for v in t.verts]; bmesh.ops.bevel(t,geom=t.edges[:],offset=.013,segments=4,profile=.55,affect='EDGES'); p.coller(t,'gomme',M,.4)
        t=bmesh.new(); bmesh.ops.create_cube(t,size=1); [setattr(v,'co',Vector((v.co.x*.012-s*.018,v.co.y*.070,v.co.z*.088))) for v in t.verts]; bmesh.ops.bevel(t,geom=t.edges[:],offset=.005,segments=3,affect='EDGES'); p.coller(t,'mousse',M,.4)
        p.boite((.006,.036,.048),M@Vector((s*.0165,0,-.002)),'noir',(4,0,s*4),b=.003); p.tour([(0,.0055),(.012,.0055),(.013,.0045)],'noir',M@X((s*.012,-.036,.012)),n=14); p.tour([(0,.0055),(.012,.0055)],'noir',M@X((s*.012,-.036,-.012)),n=14)
        p.boite((.009,.018,.075),(s*.100,.010,1.565),'noir',(0,s*-10,0),b=.003)
    p.tube([(.098,-.026,1.488),(.094,-.055,1.474),(.078,-.088,1.470),(.050,-.112,1.474),(.026,-.121,1.479)],.0022,'noir',8); t=bmesh.new(); bmesh.ops.create_icosphere(t,subdivisions=3,radius=1); [setattr(v,'co',Vector((v.co.x*.013,v.co.y*.0075,v.co.z*.0075))) for v in t.verts]; p.coller(t,'mousse',X((.018,-.1225,1.480)))
    p.tube([(-.098,.030,1.475),(-.104,.050,1.44),(-.098,.075,1.415),(-.085,.100,1.40),(-.075,.125,1.385)],.0024,'noir',8); return p.objet()
def feuillage(bvh):
    random.seed(4); p=Piece('feuilles',99999); c=Vector((0,.022,1.585)); n=0
    while n<330:
        a=random.uniform(0,2*math.pi); e=math.asin(random.uniform(-.12,1)); d=Vector((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e))); h=bvh.ray_cast(c+d*.3,-d,.3)
        if not h[0] or h[0].z<1.552+.02*(h[0].y<-.05) or (abs(h[0].x)<.030 and h[0].y<-.055 and h[0].z<1.665): continue
        n+=1; N=(h[1]*.5+d*.8).normalized(); t=N.orthogonal().normalized(); t=Quaternion(N,random.uniform(0,6.3))@t; b=N.cross(t); L=random.uniform(.020,.040); w=random.uniform(.0045,.0085); lev=random.uniform(.10,.60); tw=random.uniform(-.5,.5); V=[]
        for i,(u,k) in enumerate(((0,.45),(.33,1),(.7,.85),(1,.12))):
            o=h[0]+N*(.0025+L*lev*u*u)+t*L*(u-.35); bb=(b+N*tw*u).normalized(); V.append((p.bm.verts.new(o-bb*w*k),p.bm.verts.new(o+bb*w*k)))
        q=random.random(); 
        for x,y in zip(V,V[1:]): p.bm.faces.new((x[0],x[1],y[1],y[0]))
        p._fin([v for a_ in V for v in a_],'feuille',Matrix(),q)
    return p.objet()
def sac():
    random.seed(2); p=Piece('sac',4200)
    p.coussin((0,.262,1.205),(.150,.088,.215),'camo',.38,64,.0065,1); p.coussin((0,.258,1.425),(.156,.102,.046),'camo',.45,48,.006,7); p.coussin((0,.352,1.135),(.112,.038,.118),'camo',.36,48,.005,13)
    for s in(1,-1): p.coussin((s*.163,.262,1.13),(.036,.060,.125),'camo',.4,40,.005,20+s); 
    def ruban(pts,l,mat='sangle',ep=.0022): 
        pts=[Vector(q) for q in pts]; t=bmesh.new(); A=[]
        for i,q in enumerate(pts):
            d=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized(); lat=Vector((1,0,0)); nn=lat.cross(d).normalized(); A.append([t.verts.new(q+lat*l*a+nn*ep*b) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))])
        for a,b in zip(A,A[1:]):
            for k in range(4): t.faces.new((a[k],a[(k+1)%4],b[(k+1)%4],b[k]))
        t.faces.new(A[0][::-1]); t.faces.new(A[-1]); bmesh.ops.recalc_face_normals(t,faces=t.faces[:]); p.coller(t,mat,Matrix(),.5)
    for x in(-.072,.072):
        ruban([(x,.20,1.474),(x,.29,1.477),(x,.345,1.455),(x,.366,1.42),(x,.372,1.36),(x,.379,1.29),(x,.394,1.25)],.0125); p.boite((.036,.012,.040),(x,.378,1.335),'noir',(-6,0,0),b=.004); p.boite((.030,.008,.012),(x,.383,1.300),'noir',(-6,0,0),b=.003)
        ruban([(x*.8,.387,1.24),(x*.8,.394,1.20),(x*.8,.395,1.10),(x*.8,.390,1.03)],.010); p.boite((.028,.010,.030),(x*.8,.398,1.17),'noir',b=.003)
    for k in range(3): p.boite((.19,.004,.022),(0,.3915,1.075+.045*k),'sangle',b=.0012); [p.boite((.004,.006,.022),(xx,.3925,1.075+.045*k),'sangle',b=.001) for xx in np.linspace(-.09,.09,6)]
    p.tube([(-.03,.215,1.468),(-.026,.215,1.495),(0,.215,1.503),(.026,.215,1.495),(.03,.215,1.468)],.007,'sangle',8,.45)
    # radio et antenne
    p.boite((.052,.034,.10),(.118,.205,1.455),'gomme',b=.005); p.tour([(0,.0085),(.02,.0085),(.021,.006),(.05,.0055)],'noir',X((.118,.205,1.505),(90,0,0)),14)
    p.tube([(.118,.205,1.55),(.119,.207,1.75),(.123,.214,2.0),(.131,.226,2.25),(.142,.243,2.45)],.0026,'noir',6)
    return p.objet()
def fusil():
    """HK416 : bouche vers -Y, origine en haut de la poignée, Z vers le haut."""
    random.seed(1); p=Piece('fusil',7000); b=p.boite
    b((.034,.200,.030),(0,-.020,.052),'noir',b=.005); b((.030,.185,.034),(0,-.012,.022),'noir',b=.004); b((.034,.072,.058),(0,-.088,.012),'noir',b=.004); b((.026,.010,.006),(0,-.055,.010),'noir')
    b((.004,.056,.016),(-.0175,-.055,.055),'metal',b=.001); b((.010,.022,.016),(-.020,.012,.050),'noir',(0,0,-20)); b((.020,.030,.008),(0,.086,.066),'metal',b=.002)      # fenêtre, appui, levier
    for i,(y,z,r) in enumerate(((-.088,-.030,4),(-.092,-.066,8),(-.099,-.101,13),(-.109,-.135,18))): b((.0225,.060,.042),(0,y,z),'chargeur',(-r,0,0),b=.003); 
    for k in range(5): b((.0245,.052,.003),(0,-.092-.004*k,-.045-.019*k),'chargeur',(-6-3*k,0,0),b=.001)
    b((.030,.036,.105),(0,.040,-.040),'gomme',(-20,0,0),b=.010,n=4); b((.032,.040,.010),(0,.060,-.094),'gomme',(-20,0,0),b=.004)
    p.tube([(0,-.050,.004),(0,-.046,-.018),(0,-.020,-.022),(0,.010,-.018),(0,.020,-.002)],.0032,'noir',8); p.tube([(0,-.018,.004),(0,-.022,-.006),(0,-.019,-.015)],.0025,'metal',8)
    # garde-main à quatre rails
    b((.040,.290,.040),(0,-.270,.050),'noir',b=.007)
    for a in range(4):
        R=Euler((0,a*math.pi/2,0)).to_matrix().to_4x4(); C=Matrix.Translation((0,-.27,.050))
        for k in range(27): M=C@R@Matrix.Translation((0,-.136+k*.01045,.0245)); t=bmesh.new(); bmesh.ops.create_cube(t,size=1); [setattr(v,'co',Vector((v.co.x*(.021 if v.co.z>0 else .017),v.co.y*.0056,v.co.z*.0065))) for v in t.verts]; p.coller(t,'noir',M,.3)
        for k in range(6): M=C@R@Matrix.Translation((.0148,-.11+k*.043,.0165)); t=bmesh.new(); bmesh.ops.create_uvsphere(t,u_segments=8,v_segments=6,radius=.0035); p.coller(t,'metal',M,.2)
    for k in range(18): b((.021,.0056,.006),(0,-.112+k*.01045,.0705),'noir',b=.0008,n=1)
    Y=lambda c:X(c); p.tour([(-.60,.0085),(-.41,.0085)],'metal',Y((0,0,.050))); p.tour([(-.645,.0105),(-.60,.0112),(-.598,.0095)],'metal',Y((0,0,.050))); p.tour([(-.505,.013),(-.480,.013)],'metal',Y((0,0,.050)))
    for k in range(5): a=k*2*math.pi/5; b((.003,.028,.006),(math.cos(a)*.0105,-.622,.050+math.sin(a)*.0105),'noir',(0,-math.degrees(a),0),b=.0008)
    # crosse
    p.tour([(.078,.0145),(.250,.0145)],'noir',Y((0,0,.045))); b((.034,.120,.034),(0,.215,.046),'gomme',b=.009,n=4); b((.026,.090,.060),(0,.236,.010),'gomme',(24,0,0),b=.008,n=3); b((.034,.020,.125),(0,.283,.006),'gomme',b=.006,n=3); b((.036,.008,.128),(0,.295,.006),'noir',b=.003)
    # viseur holographique et grossisseur
    b((.040,.066,.014),(0,-.060,.082),'noir',b=.003); b((.044,.060,.020),(0,-.056,.094),'noir',b=.004)
    for s in(1,-1): b((.005,.050,.044),(s*.0215,-.060,.119),'noir',b=.002)
    b((.047,.050,.005),(0,-.060,.142),'noir',b=.002); b((.037,.002,.034),(0,-.072,.121),'verre',b=.0005,n=1)
    p.tour([(.004,.016),(.010,.0195),(.030,.0195),(.034,.0165),(.066,.0165),(.070,.0195),(.090,.0195),(.092,.017)],'noir',Y((0,0,.118))); b((.026,.040,.026),(0,.046,.090),'noir',b=.004); p.tour([(.0925,.0155),(.0935,.0155)],'verre',Y((0,0,.118))); p.tour([(.0025,.0145),(.0035,.0145)],'verre',Y((0,0,.118)))
    b((.040,.088,.026),(0,-.335,.090),'chargeur',b=.004); p.tour([(-.386,.0085),(-.378,.0085)],'noir',Y((.010,0,.092))); p.tour([(-.384,.006),(-.378,.006)],'verre',Y((-.010,0,.092))); b((.012,.010,.020),(0,-.400,.086),'metal',b=.002)
    p.tour([(0,.0145),(.012,.0135),(.060,.0125),(.082,.0145),(.090,.0135)],'gomme',X((0,-.300,.024),(-90,0,0)))
    # sangle
    p.tube([(.014,.250,.018),(.026,.190,-.050),(.030,.090,-.125),(.028,-.060,-.175),(.026,-.200,-.120),(.024,-.300,-.020),(.022,-.330,.035)],.011,'sangle',8,.12)
    return p.objet()
def jumelles():
    """Oculaires vers +Y (les yeux), objectifs vers -Y ; origine au milieu des oculaires."""
    p=Piece('jumelles',2600)
    for s in(1,-1):
        M=X((s*.033,0,0)); p.tour([(0,.0175),(-.004,.0195),(-.018,.0195),(-.021,.0165),(-.026,.0165),(-.030,.021),(-.050,.0235),(-.095,.0245),(-.112,.0285),(-.136,.0300),(-.140,.0290),(-.141,.0255)][::-1],'gomme',M,32,.4); p.tour([(-.1405,.0245),(-.1385,.0245)],'verre',M,28); p.tour([(-.001,.0125),(.0006,.0125)],'verre',M,24)
        for k in range(9): a=k*.2-.8+(0 if s>0 else math.pi); p.boite((.0035,.050,.005),(s*.033+math.cos(a)*.0240,-.072,math.sin(a)*.0240),'gomme',(0,-math.degrees(a),0),b=.0012)
    p.boite((.040,.050,.014),(0,-.060,.006),'gomme',b=.005,n=3); p.tour([(-.085,.0085),(-.030,.0085)],'noir',X((0,0,.006)),20); p.tour([(-.052,.0125),(-.034,.0125)],'noir',X((0,0,.008)),24)
    p.tube([(.055,-.05,-.004),(.075,-.02,-.05),(.075,.03,-.12),(.05,.07,-.17),(0,.085,-.185),(-.05,.07,-.17),(-.075,.03,-.12),(-.075,-.02,-.05),(-.055,-.05,-.004)],.006,'noir_tissu',6,.3); return p.objet()
