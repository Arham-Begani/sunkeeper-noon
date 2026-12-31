mkdir -p out/m
G=npm/node_modules/.bin/gltf-transform
for f in glb0/*.glb; do k=$(basename $f .glb); s=512; case $k in boulder_01|namaqualand*|tree|gothic_statue|dutch*|rock_moss*|wooden_bookshelf_worn|large_castle_door) s=1024;; food*|brass_vase*|brass_diya*|wine*|wicker*|shrub*|Lantern*) s=256;; esac
 $G optimize $f out/m/$k.glb --compress quantize --texture-compress webp --texture-size $s --simplify false --palette false --instance false >/dev/null 2>&1 || echo fail $k; done; du -sh out/m; ls -la out/m | awk '{print $5,$9}'
