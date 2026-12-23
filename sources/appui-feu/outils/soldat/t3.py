import sys;sys.path.insert(0,'/tmp/sol')
from corps import *
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/mnt/user-data/uploads/54a426fa-female-soldier.glb')
o=[o for o in bpy.data.objects if o.type=='MESH'][0]; bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.transform_apply()
for i,n in((0,'alb'),(1,'mr'),(2,'nrm')):
    im=bpy.data.images[i]; im.file_format='PNG'; im.save(filepath=f'/tmp/sol/src_{n}.png')
bpy.ops.wm.save_as_mainfile(filepath='/tmp/sol/base.blend')
P=np.empty(len(o.data.vertices)*3); o.data.vertices.foreach_get('co',P); P=P.reshape(-1,3); np.save('/tmp/sol/P.npy',P); print(P.min(0),P.max(0),len(P))
for k,c,v,f in(('a',(1.0,-.5,.75),(.44,0,.78),90),('b',(-.9,-.45,.75),(-.44,0,.78),90),('c',(.3,-1.2,.5),(.1,0,.15),70),('d',(0,-1,1.55),(0,0,1.58),70)):
    rendu(f'/tmp/sol/f_{k}.jpg',cam=c,vise=v,foc=f,res=(700,700),ech=10)
