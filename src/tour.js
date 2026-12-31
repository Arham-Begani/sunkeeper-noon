// The short tour: six moments from the game, back to back, for someone with a few minutes.
// Each stop drops the player in just before the good part and ends as soon as they have done it.
const all=['nima','bashir','wen','sela','orin','ama','ilse']
const put=(s,x,z,face,y)=>Object.assign(s.p,{x,z,y:y??s.top(x,z),vx:0,vy:0,vz:0,face})
const quiet=s=>{for(const t of s.trig)t.done=true;if(s.star.mode==='none')s.star.mode='held';s.star.light=1;s.star.free=0}
export const STOPS=[
 {n:0,name:'The Drift Market',k:['Q','opens the star. The bridge stands while it is open.'],say:['bridge1','bridge2'],to:[0,33.5],set(s){quiet(s);put(s,0,6,0)},ok:s=>s.p.z>31.5&&!!s.p.ground},
 {n:0,name:'The Drift Market',k:['Q','on the gold ring. The light plays back what happened here.'],to:[0,35.6],set(s){quiet(s);put(s,0,33.2,0);s.echoes.delete('ec2');s.endEcho();s.star.open=false;s.star.R=0},ok:(s,T)=>T.echo,hold:3.2},
 {n:0,name:'The Drift Market',k:['E','at the cradle seats the star. Then ride the thread it makes.'],to:[0,92.6],set(s){quiet(s);put(s,0,86,0)},ok:(s,T)=>T.rode},
 {n:1,name:'The Kite Gardens',k:['Q','in the middle of each jump. Stone needs day, ice needs night.'],say:['swap1'],to:[2,97],set(s){quiet(s);put(s,2,57.4,0);s.star.open=true},ok:s=>s.p.z>92&&!!s.p.ground},
 {n:3,name:'The Drowned Choir',k:['F','throws the star. Ring the bell without melting the ice you stand on.'],say:['lake1'],to:[-22,34],set(s){quiet(s);put(s,1.6,15.2,-.35);for(const w of s.wraiths.slice(0,2))w.dead=true},ok:s=>s.bells.some(b=>b.rung),hold:2.6},
 {n:5,name:'The Hollow Crown',k:['Q','near the glowing chain, then <kbd>Shift</kbd> through it. Jump the rings.'],say:['t7'],to:[11,125.3],boss:true,set(s){quiet(s);s.startBoss();put(s,3.6,112.6,.4,30)},ok:s=>s.boss.chains[0].cut,hold:1.6}
]
export const TOURED={awake:all,glide:true}
