# mailles posées -> tableaux bruts pour outils/emballer_soldat.mjs
from postures import *
GARDE=['pelvis','spine_01','spine_02','spine_03','neck','head','clav.L','bras.L','avbras.L','main.L','clav.R','bras.R','avbras.R','main.R','fusil','jumelles']; PAR=[-1,0,1,2,3,4,3,6,7,8,3,10,11,12,3,5]
def vers(n):
    if n in GARDE: return GARDE.index(n)
    if n.split('.')[0][:-1] in DOIGTS: return GARDE.index('main.'+n[-1])
    return 0
l,e,a=assembler(); D='/tmp/sol/brut/'; import os,json; os.makedirs(D,exist_ok=True); info={'os':GARDE,'parents':PAR,'poses':{}}; T3=lambda v:np.stack([v[:,0],v[:,2],-v[:,1]],1)
cle={}
for nom,o in(('corps',l),('equip',e)):
    me=o.data; me.calc_loop_triangles(); nl=len(me.loops); vi=np.empty(nl,int); me.loops.foreach_get('vertex_index',vi); u=np.empty(nl*2); me.uv_layers.active.data.foreach_get('uv',u); u=np.round(u.reshape(-1,2)*65535).astype(np.int64); k=np.stack([vi,u[:,0],u[:,1]],1); K,inv=np.unique(k,axis=0,return_inverse=True); inv=inv.ravel(); tr=np.array([t.loops for t in me.loop_triangles]); F=inv[tr]
    W=np.zeros((len(me.vertices),16)); g={x.index:vers(x.name) for x in o.vertex_groups}
    for v in me.vertices:
        for q in v.groups: W[v.index,g[q.group]]+=q.weight
    t=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,t,1); w/=w.sum(1,keepdims=True); wi=np.round(w*255).astype(int); wi[:,0]+=255-wi.sum(1); s=K[:,0]
    part=np.zeros(len(F),int) if nom=='corps' else np.array([x.value for x in me.attributes['part'].data])[K[F[:,0],0]]; r=np.argsort(part,kind='stable'); F=F[r]; part=part[r]
    F.astype('<u4').tofile(D+nom+'.i'); part.astype('<u4').tofile(D+nom+'.part'); K[:,1:].astype('<u2').tofile(D+nom+'.u'); t[s].astype('u1').tofile(D+nom+'.b'); wi[s].astype('u1').tofile(D+nom+'.w'); cle[nom]=s; info[nom]={'pts':len(K),'tris':len(F)}; print(nom,len(K),len(F))
from homme import viriliser
for n,f in dict(f_jumelles=jum,homme=None,jumelles=jum,fusil=fus,debout=debout,tireur=tireur).items():
    if f is None: viriliser(l,e,a); CARRURE.update(ech=1.06,haut=.05); continue
    f(a); dg=bpy.context.evaluated_depsgraph_get(); bas=9
    for nom,o in(('corps',l),('equip',e)):
        ev=o.evaluated_get(dg).to_mesh(); c=np.empty(len(ev.vertices)*3); ev.vertices.foreach_get('co',c); nn=np.empty(len(ev.vertices)*3); ev.vertices.foreach_get('normal',nn); c=c.reshape(-1,3); 
        if nom=='corps': bas=c[:,2].min(); print(n,'point bas',round(bas,3))
        T3(c)[cle[nom]].astype('<f4').tofile(D+f'{n}_{nom}.p'); T3(nn.reshape(-1,3))[cle[nom]].astype('<f4').tofile(D+f'{n}_{nom}.n')
    info['poses'][n]={'sol':float(bas),'os':[[p.x,p.z,-p.y] for p in (a.pose.bones[b].head for b in GARDE)]}
json.dump(info,open(D+'info.json','w'))
