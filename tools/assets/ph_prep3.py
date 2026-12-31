# Reduce heavy scans in Blender, then hand over to gltf-transform.
import bpy,sys,os,math,random
import numpy as np
T=dict(wicker_basket_01=1900,brass_diya_lantern=1300,food_pears_asian_01=800,food_pomegranate_01=420,book_encyclopedia_set_01=760,wooden_bookshelf_worn=1100,Chandelier_03=5200,brass_candleholders=4600)
os.makedirs('glb0',exist_ok=True)
for k,n in T.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=f'ph/{k}/{k}.gltf')
    ms=[o for o in bpy.context.scene.objects if o.type=='MESH']
    tot=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in ms)
    r=min(1,n/tot)
    for o in ms:
        if r<.98:
            m=o.modifiers.new('d','DECIMATE');m.ratio=r;m.use_collapse_triangulate=True
    bpy.ops.export_scene.gltf(filepath=f'glb0/{k}.glb',export_format='GLB',export_apply=True,export_yup=True,export_animations=False)
    dims=[max((o.matrix_world@__import__('mathutils').Vector(c))[i] for o in ms for c in o.bound_box)-min((o.matrix_world@__import__('mathutils').Vector(c))[i] for o in ms for c in o.bound_box) for i in range(3)]
    print('MODEL',k,tot,'->',n,'objs',len(ms),[ (o.name) for o in ms][:9],'dims',[round(d,2) for d in dims],flush=True)
