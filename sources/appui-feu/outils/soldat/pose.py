import bpy, math, numpy as np
from mathutils import Vector, Matrix, Quaternion
def raz(a):
    for b in a.pose.bones: b.matrix_basis=Matrix()
    bpy.context.view_layer.update()
def viser(a,n,dirv,cote=None):
    """Oriente l'os n selon dirv (repère de l'objet), en tournant au plus court depuis sa position héritée."""
    b=a.pose.bones[n]; bpy.context.view_layer.update(); M=b.matrix.copy(); y=(M.to_3x3()@Vector((0,1,0))).normalized(); q=y.rotation_difference(Vector(dirv).normalized()); R=q.to_matrix().to_4x4()@M.to_3x3().to_4x4(); R.translation=M.translation; b.matrix=R; bpy.context.view_layer.update()
def tourner(a,n,axe,deg):
    """Rotation autour d'un axe du repère de l'objet."""
    b=a.pose.bones[n]; bpy.context.view_layer.update(); M=b.matrix.copy(); R=Quaternion(Vector(axe),math.radians(deg)).to_matrix().to_4x4()@M.to_3x3().to_4x4(); R.translation=M.translation; b.matrix=R; bpy.context.view_layer.update()
def rouler(a,n,deg):
    b=a.pose.bones[n]; b.matrix_basis=b.matrix_basis@Matrix.Rotation(math.radians(deg),4,'Y'); bpy.context.view_layer.update()
def ik(a,haut,bas,but,pole):
    """Deux os : le bout de `bas` atteint `but`, l'articulation part vers `pole`."""
    bpy.context.view_layer.update(); H=a.pose.bones[haut]; B=a.pose.bones[bas]; A=H.head.copy(); l1=(H.tail-H.head).length; l2=(B.tail-B.head).length; d=Vector(but)-A; L=min(d.length,(l1+l2)*.9995); u=d.normalized(); p=Vector(pole)-A; p-=u*p.dot(u); p.normalize(); c=(l1*l1+L*L-l2*l2)/(2*l1*L); c=max(-1,min(1,c)); K=A+u*(l1*c)+p*(l1*math.sqrt(1-c*c)); viser(a,haut,K-A); viser(a,bas,Vector(but)-a.pose.bones[bas].head)
def doigts(a,c,plis,pouce=(20,20,20),ecart=0):
    """Flexion des doigts, en degrés par phalange."""
    M=a.pose.bones[f'main.{c}'].matrix.to_3x3()
    for d,p in plis.items():
        for i,q in enumerate(p):
            n=f'{d}{i+1}.{c}'; b=a.pose.bones[n]; bpy.context.view_layer.update()
            r=a.data.bones; m=a.pose.bones[f'main.{c}'].matrix@a.data.bones[f'main.{c}'].matrix_local.inverted(); ax=(m.to_3x3()@Vector((0,1 if c=='L' else 1,0))).normalized(); tourner(a,n,ax,q*(1 if c=='L' else -1))
