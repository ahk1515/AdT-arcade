import sys;sys.path.insert(0,'/tmp/sol')
from voir import *
def assembler():
    bpy.ops.wm.open_mainfile(filepath='/tmp/sol/e3.blend'); O=bpy.data.objects; l=O['bas']; a=O['os']; O.remove(O['haut']); raz(a); ponderer(l,a)
    with bpy.data.libraries.load('/tmp/sol/e6.blend') as (s,d): d.objects=['equip']
    e=d.objects[0]; bpy.context.scene.collection.objects.link(e)
    bpy.context.view_layer.objects.active=a; bpy.ops.object.mode_set(mode='EDIT')
    for n,p,h in(('fusil','spine_03',(3,0,1)),('jumelles','head',(5,0,1))): b=a.data.edit_bones.new(n); b.head=h; b.tail=Vector(h)+Vector((0,-.1,0)); b.roll=0; b.parent=a.data.edit_bones[p]
    bpy.ops.object.mode_set(mode='OBJECT')
    P=np.array([v.co for v in e.data.vertices]); N=NOMS+['fusil','jumelles']; g={x.index:x.name[2:] for x in e.vertex_groups if x.name.startswith('P_')}; part=[g[v.groups[0].group] for v in e.data.vertices]; e.vertex_groups.clear(); gs={}
    def met(i,n,w):
        if w>.003: gs.setdefault(n,e.vertex_groups.new(name=n) if n not in gs else gs[n]); gs[n].add([i],float(w),'REPLACE')
    for i,(p,k) in enumerate(zip(P,part)):
        if k in('fusil','jumelles'): met(i,k,1)
        elif k=='sac': met(i,'spine_03',1)
        elif k=='cou': t=float(np.interp(p[2],[1.40,1.465],[0,1])); met(i,'head',t); met(i,'neck',(1-t)); 
        elif k=='audio': t=float(np.interp(p[2],[1.39,1.47],[0,1])); met(i,'head',t); met(i,'neck',1-t)
        else: met(i,'head',1)
    m=e.modifiers.new('os','ARMATURE'); m.object=a; m.use_deform_preserve_volume=True; e.parent=a; at=e.data.attributes.new('part','INT','POINT'); at.data.foreach_set('value',[['cou','audio','feuilles','sac','fusil','jumelles'].index(k) for k in part])
    l.data.materials.clear(); l.data.materials.append(matiere('tenue','/tmp/sol/t_alb.png','/tmp/sol/t_nrm.png','/tmp/sol/t_orm.png')); e.data.materials.clear(); e.data.materials.append(matiere('equip','/tmp/sol/u_alb.png','/tmp/sol/u_nrm.png','/tmp/sol/u_orm.png')); return l,e,a
def poser_obj(a,n,M):
    b=a.pose.bones[n]; b.matrix=M@a.data.bones[n].matrix_local.to_3x3().to_4x4(); bpy.context.view_layer.update()
if __name__=='__main__':
    l,e,a=assembler(); bpy.ops.wm.save_as_mainfile(filepath='/tmp/sol/e7.blend'); genou(a); b=a.pose.bones; T=b['head'].matrix; print('tete',T.translation)
    # yeux : au repos (0,-.075,1.553)
    D=b['head'].matrix@a.data.bones['head'].matrix_local.inverted(); oe=D@Vector((0,-.100,1.552)); f=(D.to_3x3()@Vector((0,-1,0))).normalized(); print('oeil',oe,f)
    rot=D.to_3x3().to_4x4(); poser_obj(a,'jumelles',Matrix.Translation(oe)@rot)
    for c,s in(('L',1),('R',-1)):
        C=oe+f*.070+D.to_3x3()@Vector((s*.055,0,-.012)); po=C+D.to_3x3()@Vector((s*.028,.030,-.085)); ik(a,f'bras.{c}',f'avbras.{c}',po,(s*.40,oe.y-.1,oe.z-.75)); viser(a,f'main.{c}',C+D.to_3x3()@Vector((s*.012,-.02,.02))-po)
    bpy.ops.wm.save_as_mainfile(filepath='/tmp/sol/e7p.blend')
    planche([((-1.6,-2.6,1.1),(0,-.05,.62),66),((1.5,2.6,1.1),(0,0,.66),66),((-.6,-1.1,1.15),(0,-.12,1.0),75)])
