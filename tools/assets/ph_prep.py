# Reduce heavy scans in Blender, then hand over to gltf-transform.
import bpy,sys,os,math,random
import numpy as np
T=dict(boulder_01=5000,namaqualand_boulder_02=7000,rock_moss_set_01=9000,namaqualand_cliff_01=9000,fern_02=6300,periwinkle_plant=9000,flower_gazania=9000,shrub_sorrel_01=3400,marble_bust_01=7000,lion_head=9000,horse_statue_01=9000,gothic_statue=12000,wooden_crate_01=1500,wicker_basket_01=6000,wine_barrel_01=2600,brass_vase_01=2600,antique_ceramic_vase_01=2000,food_pears_asian_01=2200,food_pomegranate_01=900,wooden_table_02=200,book_encyclopedia_set_01=7000,wooden_bookshelf_worn=2400,Chandelier_03=12000,brass_candleholders=12000,vintage_grandfather_clock_01=6000,large_castle_door=6000,street_lamp_01=7000,Lantern_01=7000,brass_diya_lantern=4000,dutch_ship_large_01=42000,spinning_wheel_01=9000,wooden_barrels_01=6000)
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
