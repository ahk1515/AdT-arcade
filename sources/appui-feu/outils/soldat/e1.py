import sys;sys.path.insert(0,'/tmp/sol')
from corps import *; from squelette import *
bpy.ops.wm.open_mainfile(filepath='/tmp/sol/base.blend'); sc=bpy.context.scene
o=[o for o in bpy.data.objects if o.type=='MESH'][0]; o.name='haut'; bpy.context.view_layer.objects.active=o
import bmesh
bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
c=Vector((0,.147,1.497)); s=[v for v in bm.verts if (v.co-c).length<.0605 and v.co.y>.094]; print('chignon',len(s)); bmesh.ops.delete(bm,geom=s,context='VERTS')
# petits morceaux isolés
bm.verts.ensure_lookup_table(); vu=set(); parts=[]
for v in bm.verts:
    if v in vu: continue
    pile=[v];vu.add(v);C=[v]
    while pile:
        a=pile.pop()
        for e in a.link_edges:
            b=e.other_vert(a)
            if b not in vu: vu.add(b);pile.append(b);C.append(b)
    parts.append(C)
print('morceaux',len(parts),sorted(map(len,parts))[-12:]); bm.to_mesh(o.data); bm.free(); print(len(o.data.vertices))
# intermédiaire : silhouette fermée pour les poids
p=o.copy(); p.data=o.data.copy(); sc.collection.objects.link(p); bpy.context.view_layer.objects.active=p; o.select_set(False); p.select_set(True)
m=p.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=.011; bpy.ops.object.modifier_apply(modifier='r'); p.data.transform(Matrix.Scale(10,4)); print('voxels',len(p.data.vertices))
a=armature(); a.data.transform(Matrix.Scale(10,4)); a.select_set(True); bpy.context.view_layer.objects.active=a
for b in a.data.bones: b.use_deform=b.name.split('.')[0][:-1] not in DOIGTS
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
W=np.zeros((len(p.data.vertices),len(NOMS))); g={x.index:NOMS.index(x.name) for x in p.vertex_groups}
for v in p.data.vertices:
    for q in v.groups: W[v.index,g[q.group]]=q.weight
print('sans poids',(W.sum(1)<.01).sum()); P=np.array([v.co for v in p.data.vertices])/10; k=W.sum(1)>.01; np.savez('/tmp/sol/proxy.npz',P=P[k],W=W[k]/W[k].sum(1,keepdims=True))
bpy.data.objects.remove(p); a.data.transform(Matrix.Scale(.1,4))
for b in a.data.bones: b.use_deform=True
# basse définition
l=o.copy(); l.data=o.data.copy(); l.name='bas'; sc.collection.objects.link(l); bpy.context.view_layer.objects.active=l
m=l.modifiers.new('d','DECIMATE'); m.ratio=26000/len(o.data.polygons); bpy.ops.object.modifier_apply(modifier='d'); print('bas',len(l.data.polygons),len(l.data.vertices))
bpy.ops.wm.save_as_mainfile(filepath='/tmp/sol/e1.blend')
