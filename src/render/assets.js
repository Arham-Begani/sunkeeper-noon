import * as THREE from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {patch,depthFor} from './materials.js'
export const MODELS='boulder_01 namaqualand_boulder_02 rock_moss_set_01 fern_02 periwinkle_plant flower_gazania marble_bust_01 lion_head horse_statue_01 gothic_statue wooden_crate_01 wicker_basket_01 wine_barrel_01 brass_vase_01 antique_ceramic_vase_01 food_pears_asian_01 food_pomegranate_01 wooden_table_02 book_encyclopedia_set_01 wooden_bookshelf_worn Chandelier_03 brass_candleholders vintage_grandfather_clock_01  brass_diya_lantern dutch_ship_large_01 tree'.split(' ')
const NEED={market:'boulder_01 rock_moss_set_01 fern_02 periwinkle_plant flower_gazania wooden_crate_01 wicker_basket_01 wine_barrel_01 brass_vase_01 antique_ceramic_vase_01 food_pears_asian_01 food_pomegranate_01 wooden_table_02 dutch_ship_large_01 brass_diya_lantern  tree',
 gardens:'wicker_basket_01 antique_ceramic_vase_01 food_pears_asian_01 food_pomegranate_01 boulder_01 namaqualand_boulder_02 rock_moss_set_01 fern_02 periwinkle_plant flower_gazania horse_statue_01 brass_diya_lantern tree',foundry:'boulder_01 rock_moss_set_01 wooden_crate_01 wine_barrel_01 brass_vase_01 brass_diya_lantern',
 choir:'antique_ceramic_vase_01 brass_vase_01 boulder_01 rock_moss_set_01 fern_02 gothic_statue brass_candleholders brass_diya_lantern',archive:'brass_vase_01 boulder_01 rock_moss_set_01 marble_bust_01 book_encyclopedia_set_01 wooden_bookshelf_worn Chandelier_03 brass_candleholders vintage_grandfather_clock_01 brass_diya_lantern wooden_table_02',crown:'antique_ceramic_vase_01 brass_vase_01 boulder_01 rock_moss_set_01 lion_head marble_bust_01 brass_diya_lantern'}
export const needs=k=>NEED[k].split(' ').filter(Boolean)
const FOL={fern_02:1,periwinkle_plant:1,flower_gazania:1}
const float=(a)=>{const o=new Float32Array(a.count*a.itemSize);for(let i=0;i<a.count;i++)for(let k=0;k<a.itemSize;k++)o[i*a.itemSize+k]=a.getComponent(i,k);return new THREE.BufferAttribute(o,a.itemSize)}
export class Assets{
 constructor(url){this.url=url;this.m={};this.loader=new GLTFLoader();
  // decode embedded textures directly: no blob: fetches, so it runs under a strict content policy
  this.loader.register(p=>({name:'EXT_texture_webp',loadTexture:async i=>{const d=p.json.textures[i],im=p.json.images[d.extensions?.EXT_texture_webp?.source??d.source],bv=await p.getDependency('bufferView',im.bufferView),b=await createImageBitmap(new Blob([bv],{type:im.mimeType}),{premultiplyAlpha:'none',colorSpaceConversion:'none'}),t=new THREE.Texture(b);t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.needsUpdate=true;p.associations.set(t,{textures:i});return t}}))}
 async load(names,step=()=>{}){
  await Promise.all(names.filter(n=>!this.m[n]).map(async n=>{const b=await this.url(`m/${n}.glb`);const g=await new Promise(async(ok,no)=>this.loader.parse(await b.arrayBuffer(),'',ok,no));this.m[n]=this.prep(n,g.scene);step()}))
 }
 prep(name,scene){
  scene.updateMatrixWorld(true);const by=new Map(),sub=[]
  scene.traverse(o=>{if(!o.isMesh)return;const g=new THREE.BufferGeometry(),s=o.geometry;g.setAttribute('position',float(s.attributes.position));g.setAttribute('normal',float(s.attributes.normal));g.setAttribute('uv',s.attributes.uv?float(s.attributes.uv):new THREE.BufferAttribute(new Float32Array(s.attributes.position.count*2),2))
   if(s.index)g.setIndex(new THREE.BufferAttribute(new Uint32Array(s.index.array),1));g.applyMatrix4(o.matrixWorld);const k=o.material.uuid;if(!by.has(k))by.set(k,{mat:o.material,g:[]});by.get(k).g.push(g);sub.push([o.name||o.parent?.name,g,o.material])})
  const parts=[];const box=new THREE.Box3()
  for(const {mat,g} of by.values()){const G=g.length>1?mergeGeometries(g.map(a=>a.index?a.toNonIndexed():a)):g[0];G.computeBoundingBox();box.union(G.boundingBox);parts.push({g:G,mat:this.mat(name,mat,G)})}
  const c=box.getCenter(new THREE.Vector3()),y=box.min.y;for(const p of parts)if(name!=='tree')p.g.translate(-c.x,-y,-c.z)
  const out={parts,size:box.getSize(new THREE.Vector3())}
  if(/set|moss|fern|peri|gaz/.test(name)){ // keep separate pieces too
   out.sub=sub.map(([n,g,m])=>{g=g.clone();g.computeBoundingBox();const b=g.boundingBox,c=b.getCenter(new THREE.Vector3());g.translate(-c.x,-b.min.y,-c.z);return {parts:[{g,mat:parts.find(p=>p.src===m.uuid)?.mat||parts[0].mat}]}})
  }
  return out
 }
 mat(name,src,G){
  const leaf=name==='tree'&&/leaves/.test(src.name),fol=FOL[name]
  const m=new THREE.MeshStandardMaterial({map:src.map,normalMap:src.normalMap,roughnessMap:src.roughnessMap,metalnessMap:src.metalnessMap,roughness:src.roughness,metalness:src.metalness,color:src.color,side:leaf||fol?THREE.DoubleSide:THREE.FrontSide})
  if(m.map){m.map.colorSpace=THREE.SRGBColorSpace;m.map.anisotropy=4}
  if(/glass/i.test(src.name)){m.map=null;m.color.set(0xffe2b0);m.emissive=new THREE.Color(2.4,1.3,.5)}
  if(leaf||fol){m.alphaTest=.45;m.alphaToCoverage=true;m.roughness=.75;m.metalness=0;m.metalnessMap=null;m.roughnessMap=null}
  if(leaf){
   const n=G.attributes.position.count,par=[...Array(n).keys()],f=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i},ix=G.index.array;for(let i=0;i<ix.length;i+=3){par[f(ix[i])]=f(ix[i+1]);par[f(ix[i+1])]=f(ix[i+2])}
   const C=new Map(),P=G.attributes.position;for(let i=0;i<n;i++){const r=f(i);let c=C.get(r);if(!c)C.set(r,c=[0,0,0,0,Math.random()]);c[0]+=P.getX(i);c[1]+=P.getY(i);c[2]+=P.getZ(i);c[3]++}
   const A=new Float32Array(n*4);for(let i=0;i<n;i++){const c=C.get(f(i));A.set([c[0]/c[3],c[1]/c[3],c[2]/c[3],c[4]],i*4)}G.setAttribute('aCard',new THREE.BufferAttribute(A,4))
   patch(m,{leaf:1,black:1,trans:1.5});m.userData.depth=depthFor({leaf:1,black:1,map:m.map,side:THREE.DoubleSide})
  }else patch(m,fol?{black:1,trans:.9}:{})
  if(fol)m.userData.depth=depthFor({black:1,map:m.map,side:THREE.DoubleSide})
  return m
 }
}
/** Collects placements, then makes one instanced mesh per model part */
export class Placer{
 constructor(assets){this.a=assets;this.b=new Map()}
 put(name,x,y,z,{ry=0,s=1,rx=0,rz=0,sub=-1}={}){
  const m=this.a.m[name];if(!m)return;const src=sub>=0&&m.sub?m.sub[sub%m.sub.length]:m,M=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),typeof s==='number'?new THREE.Vector3(s,s,s):new THREE.Vector3(...s))
  if(!this.b.has(src))this.b.set(src,{});const k=Math.floor((z+20)/46),q=this.b.get(src);(q[k]||=[]).push(M)
 }
 build(group){
  for(const [src,by] of this.b)for(const Ms of Object.values(by))for(const p of src.parts){
   const i=new THREE.InstancedMesh(p.g,p.mat,Ms.length);Ms.forEach((M,k)=>i.setMatrixAt(k,M));i.castShadow=i.receiveShadow=true;i.computeBoundingSphere();if(p.mat.userData.depth)i.customDepthMaterial=p.mat.userData.depth;group.add(i)
  }
 }
}
