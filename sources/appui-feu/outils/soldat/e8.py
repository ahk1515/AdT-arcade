from postures import *
from homme import viriliser
l,e,a=assembler(); n=sys.argv[1]
if 'femme' not in sys.argv: viriliser(l,e,a); CARRURE.update(ech=1.06,haut=.05)
dict(jum=jum,fus=fus,debout=debout,tireur=tireur)[n](a); e.data.attributes
import bmesh
hors={'jum':[4],'fus':[5],'debout':[5,3],'tireur':[4,5,3]}[n]; at=[x.value for x in e.data.attributes['part'].data]; bm=bmesh.new(); bm.from_mesh(e.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[v for v in bm.verts if at[v.index] in hors],context='VERTS'); bm.to_mesh(e.data); bm.free()
z=.62 if n!='debout' else .9
S={'jum':[((-1.7,-2.4,1.1),(0,-.05,.62),66),((-.55,-1.05,1.15),(0,-.15,1.02),75),((1.4,-.7,1.05),(0,-.15,1.0),80)],'fus':[((-1.7,-2.4,1.1),(0,-.05,.62),66),((1.1,-1.3,1.05),(0,-.25,.86),62),((-1.2,-.5,1.05),(-.05,-.25,.86),62)],'debout':[((-1.2,-3.6,1.2),(0,-.05,.86),68),((.5,-1.5,1.35),(0,-.1,1.2),62),((-1.2,-1.0,1.25),(-.0,-.15,1.15),62)],'tireur':[((-1.7,-2.4,1.1),(0,-.05,.62),66),((1.3,-1.5,1.15),(0,-.25,.95),62),((-1.3,-.6,1.1),(-.05,-.25,.95),62)]}[n]
planche(S,f'/tmp/sol/p_{n}.jpg',ech=5)
