# basse définition définitive, dépliage, cuisson des cartes brutes
import sys;sys.path.insert(0,'/tmp/sol')
from corps import *; import xatlas, bmesh, time
T=int(sys.argv[1]) if len(sys.argv)>1 else 2048
bpy.ops.wm.open_mainfile(filepath='/tmp/sol/e1.blend'); sc=bpy.context.scene; O=bpy.data.objects; h=O['haut']; bpy.data.objects.remove(O['bas'])
bm=bmesh.new(); bm.from_mesh(h.data); bm.verts.ensure_lookup_table()
im=np.asarray(__import__('PIL.Image',fromlist=['x']).open('/tmp/sol/src_alb.png').convert('RGB')); uv=bm.loops.layers.uv.active
def coul(v): u=v.link_loops[0][uv].uv; return im[int((1-u.y)*4095)%4096,int(u.x*4095)%4096].astype(float)
# chignon : cheveux derrière la nuque, au-delà du crâne
def cheveu(v):
    c=v.co
    if not(.085<c.y and 1.40<c.z<1.575 and abs(c.x)<.10) or (c-Vector((0,.147,1.497))).length>.085: return False
    k=coul(v); return k.max()<95 and k[2]>=k[1]*.93
s=[v for v in bm.verts if cheveu(v)]; s2=set(s)
for _ in range(3): s2|={e.other_vert(v) for v in list(s2) for e in v.link_edges if (e.other_vert(v).co.y>.10 and e.other_vert(v).co.z<1.56)}
bmesh.ops.delete(bm,geom=list(s2),context='VERTS'); bm.verts.ensure_lookup_table(); vu=set(); parts=[]
for v in bm.verts:
    if v in vu: continue
    pile=[v];vu.add(v);C=[v]
    while pile:
        a=pile.pop()
        for e in a.link_edges:
            b=e.other_vert(a)
            if b not in vu: vu.add(b);pile.append(b);C.append(b)
    parts.append(C)
parts.sort(key=len); print('chignon',len(s2),'restes',[len(p) for p in parts[-5:]]); bmesh.ops.delete(bm,geom=[v for p in parts[:-1] for v in p],context='VERTS'); bm.to_mesh(h.data); bm.free()
l=h.copy(); l.data=h.data.copy(); l.name='bas'; sc.collection.objects.link(l); bpy.context.view_layer.objects.active=l
m=l.modifiers.new('d','DECIMATE'); m.ratio=26000/len(h.data.polygons); bpy.ops.object.modifier_apply(modifier='d')
P=np.array([v.co for v in l.data.vertices],np.float32); F=np.array([p.vertices for p in l.data.polygons],np.uint32)
at=xatlas.Atlas(); at.add_mesh(P,F); co=xatlas.ChartOptions(); co.max_cost=6; po=xatlas.PackOptions(); po.resolution=T; po.padding=4; po.bilinear=True; at.generate(co,po); vm,ix,uvs=at[0]; print('ilots',at.chart_count,'remplissage',round(at.utilization,2),'page',at.width,at.height)
while l.data.uv_layers: l.data.uv_layers.remove(l.data.uv_layers[0])
u=l.data.uv_layers.new(name='UV'); u.data.foreach_set('uv',uvs[ix.ravel()].ravel()); assert (vm[ix]==F).all()
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; hm=h.data.materials[0]; N=hm.node_tree; alb=[n for n in N.nodes if n.type=='TEX_IMAGE' and n.image==bpy.data.images[0]][0]; print(alb.image.name); out=[n for n in N.nodes if n.type=='OUTPUT_MATERIAL'][0]; surf=out.inputs[0].links[0].from_socket; em=N.nodes.new('ShaderNodeEmission'); geo=N.nodes.new('ShaderNodeNewGeometry')
lm=bpy.data.materials.new('bas'); lm.use_nodes=True; l.data.materials.clear(); l.data.materials.append(lm); tn=lm.node_tree.nodes.new('ShaderNodeTexImage'); lm.node_tree.nodes.active=tn
bpy.ops.object.select_all(action='DESELECT'); h.hide_viewport=False; h.select_set(True); l.select_set(True); bpy.context.view_layer.objects.active=l
def cuire(nom,typ,src=None,ech=1,flot=True):
    t=time.time(); i=bpy.data.images.new(nom,T,T,float_buffer=True); i.colorspace_settings.name='Non-Color'; tn.image=i; sc.cycles.samples=ech
    if src is not None: N.links.new(src,em.inputs[0]); N.links.new(em.outputs[0],out.inputs[0])
    else: N.links.new(surf,out.inputs[0])
    bpy.ops.object.bake(type=typ,use_selected_to_active=True,cage_extrusion=.012,max_ray_distance=.03,margin=6,use_clear=True); a=np.empty(T*T*4,np.float32); i.pixels.foreach_get(a); a=a.reshape(T,T,4)[::-1]; np.save(f'/tmp/sol/b_{nom}.npy',a[...,:3].astype(np.float32)); print(nom,round(time.time()-t,1),'s',a.min(),a.max(),flush=True); return a
cuire('alb','EMIT',alb.outputs[0]); cuire('pos','EMIT',geo.outputs['Position']); cuire('nrm','NORMAL',None,2); cuire('ao','AO',None,24)
bpy.ops.wm.save_as_mainfile(filepath='/tmp/sol/e3.blend')
