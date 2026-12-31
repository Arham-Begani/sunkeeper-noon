import numpy as np,os
from PIL import Image
L=[ # name, sat, target mean luminance, tint
('sandstone_cracks',.16,.62,(1.01,1,.965)),('white_sandstone_blocks_02',.6,.56,(1.02,1,.95)),('marble_cliff_03',.30,.40,(1,1,1.0)),('leafy_grass',1.0,.33,(.86,1.08,.62)),
('grass_path_2',.8,.40,(1.03,1,.9)),('seaworn_stone_tiles',.7,.52,(1.03,1,.94)),('cobblestone_floor_08',.8,.46,(1.04,1,.95)),('wood_planks_grey',1,.30,(1.35,1,.72)),
('grey_roof_tiles',.45,.30,(.72,1.0,1.12)),('rust_coarse_01',.75,.34,(1,1,1)),('slab_tiles',.8,.20,(1,1,1)),('marble_01',.35,.68,(1,1,1)),
('snow_02',.4,.86,(.98,1,1.03)),('mossy_rock',.9,.36,(.92,1.05,.8)),('poly_wool_herringbone',.0,.62,(1,1,1)),('large_floor_tiles_02',.8,.36,(.95,1.02,1.04))]
def load(p,mode):
    im=Image.open('tex/'+p+'.jpg').convert(mode)
    return np.asarray(im.resize((1024,1024),Image.LANCZOS),np.float32)/255
for i,(n,sat,lum,tint) in enumerate(L):
    c=load(n,'RGB');nm=load(n+'_nor_gl','RGB');r=load(n+'_rough','L')
    try: ao=load(n+'_ao','L')
    except Exception as e: print('noao',n);ao=np.ones((1024,1024),np.float32)
    g=c.mean(2,keepdims=True);c=g+(c-g)*sat
    c=c*np.array(tint)*(ao[...,None]**.55)
    c=c*(lum/c.mean())
    # keep contrast but avoid clipping
    c=np.where(c>.85,.85+(1-np.exp(-(c-.85)/.15))*.15,c)
    Image.fromarray((np.clip(c,0,1)*255).astype('u1')).save(f'out/tex/c{i:02d}.webp',quality=82,method=6)
    o=np.dstack([nm[...,0],nm[...,1],r])
    Image.fromarray((np.clip(o,0,1)*255).astype('u1')).save(f'out/tex/n{i:02d}.webp',quality=84,method=6)
