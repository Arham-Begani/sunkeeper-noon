import json,urllib.request,os,concurrent.futures as cf
S="boulder_01 namaqualand_boulder_02 rock_moss_set_01 fern_02 periwinkle_plant flower_gazania shrub_sorrel_01 jacaranda_tree marble_bust_01 lion_head horse_statue_01 gothic_statue wooden_crate_01 wicker_basket_01 wine_barrel_01 brass_vase_01 antique_ceramic_vase_01 food_pears_asian_01 food_pomegranate_01 wooden_table_02 book_encyclopedia_set_01 wooden_bookshelf_worn Chandelier_03 brass_candleholders vintage_grandfather_clock_01 large_castle_door street_lamp_01 Lantern_01 brass_diya_lantern dutch_ship_large_01 spinning_wheel_01 wooden_barrels_01 namaqualand_cliff_01 decorative_book_set_01".split()
def get(u,p=None):
  d=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'sunkeeper-asset-fetch'}),timeout=60).read()
  if p:
    os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'wb').write(d)
  return d
def one(k):
  try:
    f=json.loads(get('https://api.polyhaven.com/files/'+k))
    g=f['gltf'].get('1k') or f['gltf'][sorted(f['gltf'])[0]]
    g=g['gltf'];get(g['url'],f'ph/{k}/{k}.gltf')
    for n,v in g['include'].items():get(v['url'],f'ph/{k}/{n}')
    return k,'ok'
  except Exception as e:return k,repr(e)
with cf.ThreadPoolExecutor(6) as p:
  for r in p.map(one,S):
    if r[1]!='ok':print(r)
