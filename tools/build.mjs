// Bundles the game and copies assets into dist/. `node tools/build.mjs --single` also writes the one-file version.
import {build} from 'esbuild'
import {cpSync,mkdirSync,readFileSync,writeFileSync,readdirSync,statSync,rmSync} from 'fs'
import {join,relative} from 'path'
const root=new URL('..',import.meta.url).pathname,dist=join(root,'dist');rmSync(dist,{recursive:true,force:true});mkdirSync(dist)
await build({entryPoints:[join(root,'src/main.js')],bundle:true,minify:!process.argv.includes('--dev'),format:'esm',outfile:join(dist,'game.js'),target:'es2022',logLevel:'warning'})
cpSync(join(root,'public'),dist,{recursive:true})
{ // voices and effects travel as one file
 const h={},parts=[];let o=0;for(const k of ['vo','sx']){for(const f of readdirSync(join(dist,'assets',k)).sort()){const b=readFileSync(join(dist,'assets',k,f));h[k+'/'+f.replace('.mp3','')]=[o,b.length];parts.push(b);o+=b.length}rmSync(join(dist,'assets',k),{recursive:true})}
 const j=Buffer.from(JSON.stringify(h)),n=Buffer.alloc(4);n.writeUInt32LE(j.length);writeFileSync(join(dist,'assets/audio.pack'),Buffer.concat([n,j,...parts]))
}
if(process.argv.includes('--single')){
 const files={},walk=d=>readdirSync(d).forEach(f=>{const p=join(d,f);statSync(p).isDirectory()?walk(p):files[relative(join(dist,'assets'),p)]=readFileSync(p).toString('base64')});walk(join(dist,'assets'))
 let html=readFileSync(join(dist,'index.html'),'utf8'),js=readFileSync(join(dist,'game.js'),'utf8').replaceAll('</script','<\\/script')
 html=html.replace(/url\(fonts\/([\w-]+\.woff2)\)/g,(_,f)=>`url(data:font/woff2;base64,${readFileSync(join(dist,'fonts',f)).toString('base64')})`)
 html=html.replace('<script type="module" src="game.js"></script>',()=>`<script>window.SUNKEEPER_FILES=${JSON.stringify(files)}</script><script type="module">${js}</script>`)
 writeFileSync(join(root,'SUNKEEPER.html'),html);console.log('single',(html.length/1e6).toFixed(1)+'MB')
}
