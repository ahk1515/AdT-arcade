from equip import *; import xatlas,time
T=2048; exec(open('/tmp/sol/e5.py').read().split("m=bpy.data.materials.new('id')")[0].split('from equip import *')[1])
O=bpy.data.objects; bas=[]; H=[]
for o in L:
    if o.name=='fusil': o.data.transform(Matrix.Translation((3,0,1)))
    if o.name=='jumelles': o.data.transform(Matrix.Translation((5,0,1)))
    l=o.copy(); l.data=o.data.copy(); l.name=o.name+'_b'; sc.collection.objects.link(l); bpy.context.view_layer.objects.active=l
    m=l.modifiers.new('t','TRIANGULATE'); bpy.ops.object.modifier_apply(modifier='t'); n=len(l.data.polygons)
    if n>o['tris']*1.05: m=l.modifiers.new('d','DECIMATE'); m.ratio=o['tris']/n; bpy.ops.object.modifier_apply(modifier='d')
    print(o.name,n,'->',len(l.data.polygons)); bas.append(l); g=l.vertex_groups.new(name='P_'+o.name); g.add(list(range(len(l.data.vertices))),1,'REPLACE')
bpy.ops.object.select_all(action='DESELECT'); [b.select_set(True) for b in bas]; bpy.context.view_layer.objects.active=bas[0]; bpy.ops.object.join(); l=bas[0]; l.name='equip'
bpy.ops.object.select_all(action='DESELECT'); [b.select_set(True) for b in L]; bpy.context.view_layer.objects.active=L[0]; bpy.ops.object.join(); h=L[0]; h.name='equip_h'
P=np.array([v.co for v in l.data.vertices],np.float32); F=np.array([p.vertices for p in l.data.polygons],np.uint32)
at=xatlas.Atlas(); at.add_mesh(P,F); co=xatlas.ChartOptions(); co.max_cost=5; po=xatlas.PackOptions(); po.resolution=T; po.padding=4; po.bilinear=True; at.generate(co,po); vm,ix,uvs=at[0]; print('ilots',at.chart_count,round(at.utilization,2),at.width,at.height,'tris',len(F))
u=l.data.uv_layers.new(name='UV'); u.data.foreach_set('uv',uvs[ix.ravel()].ravel()); l.data.uv_layers.active=u
m=bpy.data.materials.new('h'); m.use_nodes=True; N=m.node_tree; out=[n for n in N.nodes if n.type=='OUTPUT_MATERIAL'][0]; ps=[n for n in N.nodes if n.type=='BSDF_PRINCIPLED'][0]; em=N.nodes.new('ShaderNodeEmission'); geo=N.nodes.new('ShaderNodeNewGeometry'); bev=N.nodes.new('ShaderNodeBevel'); bev.samples=4; bev.inputs[0].default_value=.0012; N.links.new(bev.outputs[0],ps.inputs['Normal'])
cb=N.nodes.new('ShaderNodeCombineXYZ'); 
for i,k in enumerate(('id','hasard')): a=N.nodes.new('ShaderNodeAttribute'); a.attribute_name=k; N.links.new(a.outputs['Fac'],cb.inputs[i])
# arêtes : écart entre la normale adoucie et la vraie, pour l'usure
b2=N.nodes.new('ShaderNodeBevel'); b2.samples=6; b2.inputs[0].default_value=.0025; dt=N.nodes.new('ShaderNodeVectorMath'); dt.operation='DOT_PRODUCT'; N.links.new(b2.outputs[0],dt.inputs[0]); N.links.new(geo.outputs['Normal'],dt.inputs[1]); N.links.new(dt.outputs['Value'],cb.inputs[2])
h.data.materials.clear(); h.data.materials.append(m); lm=bpy.data.materials.new('b'); lm.use_nodes=True; tn=lm.node_tree.nodes.new('ShaderNodeTexImage'); lm.node_tree.nodes.active=tn; l.data.materials.clear(); l.data.materials.append(lm)
for o in O: o.hide_render=o not in(l,h)
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; bpy.ops.object.select_all(action='DESELECT'); h.select_set(True); l.select_set(True); bpy.context.view_layer.objects.active=l
def cuire(nom,typ,src=None,ech=1):
    t=time.time(); i=bpy.data.images.new(nom,T,T,float_buffer=True); i.colorspace_settings.name='Non-Color'; tn.image=i; sc.cycles.samples=ech
    if src is not None: N.links.new(src,em.inputs[0]); N.links.new(em.outputs[0],out.inputs[0])
    else: N.links.new(ps.outputs[0],out.inputs[0])
    bpy.ops.object.bake(type=typ,use_selected_to_active=True,cage_extrusion=.0015,max_ray_distance=.004,margin=6,use_clear=True); a=np.empty(T*T*4,np.float32); i.pixels.foreach_get(a); np.save(f'/tmp/sol/q_{nom}.npy',a.reshape(T,T,4)[::-1][...,:3].astype(np.float32)); print(nom,round(time.time()-t,1),'s',flush=True)
cuire('pos','EMIT',geo.outputs['Position']); cuire('id','EMIT',cb.outputs[0],6); cuire('nrm','NORMAL',None,4); cuire('ao','AO',None,12)
bpy.data.objects.remove(h); bpy.ops.wm.save_as_mainfile(filepath='/tmp/sol/e6.blend')
