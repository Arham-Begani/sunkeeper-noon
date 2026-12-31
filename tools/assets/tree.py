import bpy,bmesh,random,numpy as np
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='ph/jacaranda_tree/jacaranda_tree.gltf')
ms=[o for o in bpy.context.scene.objects if o.type=='MESH']
for o in ms:
    print('OBJ',o.name,len(o.data.polygons),[m.name for m in o.data.materials],[round(d,2) for d in o.dimensions])
random.seed(4)
bpy.context.view_layer.objects.active=ms[0]
for o in ms:o.select_set(True)
if len(ms)>1:bpy.ops.object.join()
o=bpy.context.view_layer.objects.active
print('MATS',[m.name for m in o.data.materials],np.bincount([p.material_index for p in o.data.polygons]))
bm=bmesh.new();bm.from_mesh(o.data)
# islands per material
seen=set();stat={}
isl=[]
bm.faces.ensure_lookup_table()
for f in bm.faces:
    if f.index in seen:continue
    st=[f];seen.add(f.index);g=[]
    while st:
        a=st.pop();g.append(a)
        for e in a.edges:
            for b in e.link_faces:
                if b.index not in seen:seen.add(b.index);st.append(b)
    isl.append(g)
import collections
c=collections.Counter()
for g in isl:c[(g[0].material_index,len(g))]+=1
print('ISL',len(isl),c.most_common(14))
uv=bm.loops.layers.uv.active
leaf=[g for g in isl if g[0].material_index==2 and len(g)>=18]
allc=np.array([list(np.mean([v.co[:] for v in g[0].verts],0)) for g in leaf])
cen=allc.mean(0);cen[2]=np.percentile(allc[:,2],35);print('LEAFC',cen,allc.min(0),allc.max(0),len(leaf))
rng=np.random.default_rng(3);pick=rng.choice(len(leaf),2700,replace=False)
V=[];F=[];U=[];N=[]
for i in pick:
    P=[];Q=[]
    for f in leaf[i]:
        for l in f.loops:P.append(l.vert.co[:]);Q.append(l[uv].uv[:])
    P=np.array(P);Q=np.array(Q)
    q0,q1=Q.min(0),Q.max(0)
    if np.any(q1-q0<.01) :continue
    t=(Q-q0)/(q1-q0);A=np.c_[t,t[:,:1]*t[:,1:],(t[:,1:]-.5)**2,(t[:,:1]-.5)**2,np.ones(len(t))]
    X,_,_,_=np.linalg.lstsq(A,P,rcond=None);c=P.mean(0);s=2.25
    b=len(V)
    # 2x1 strip along longer axis
    long=0 if np.ptp(P[:,0])>-1 and np.linalg.norm(X[0])>np.linalg.norm(X[1]) else 1
    for a in (0,.5,1):
        for e in (0,1):
            u,v=(a,e) if long==0 else (e,a)
            p=np.array([u,v,u*v,(v-.5)**2,(u-.5)**2,1])@X
            p=c+(p-c)*s;V.append(p);U.append(q0+np.array([u,v])*(q1-q0))
            n=(p-cen)/np.array([1,1,.8]);n/=np.linalg.norm(n)+1e-6;n[2]+=.25;N.append(n/np.linalg.norm(n))
    for k in (0,2):F.append((b+k,b+k+1,b+k+3,b+k+2))
def mk(name,V,F,U,N,mat):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(v) for v in V],[],F);ul=me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        for li in p.loop_indices:ul.data[li].uv=U[me.loops[li].vertex_index]
    me.materials.append(mat);me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    me.normals_split_custom_set_from_vertices([tuple(n) for n in N])
    ob=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(ob);return ob
lo=mk('leaves',V,F,U,N,o.data.materials[2])
keep=set()
br=[g for g in isl if g[0].material_index==0]
br.sort(key=lambda g:-sum(f.calc_area() for f in g))
print('BR',[len(g) for g in br[:12]],[round(sum(f.calc_area() for f in g),2) for g in br[:12]])
for g in br[:900]:keep.update(f.index for f in g)
for f in bm.faces:
    if f.material_index==1:keep.add(f.index)
bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.index not in keep],context='FACES')
bm.to_mesh(o.data);bm.free()
n=sum(len(p.vertices)-2 for p in o.data.polygons);print('WOOD',n)
m=o.modifiers.new('d','DECIMATE');m.ratio=min(1,11000/n)
bpy.ops.export_scene.gltf(filepath='glb0/tree.glb',export_format='GLB',export_apply=True,export_animations=False)
print('OK tree',len(F)*2)
