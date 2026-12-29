// test_gp_rwmodes.js - job 1227-0049: Street / Sport / Track. Runs the REAL sim on the REAL map (buildings and street things left out, so only the road counts).
// usage: node test_gp_rwmodes.js
const M=require("./assets/realworld/rw_map.js"),R=require("./assets/realworld/rw_sim.js");
const W=R.world({...M,districts:M.districts.map(q=>({...q,blds:[]})),statics:[]}),dt=1/60,mph=v=>v*R.MPH;
let fails=0,passes=0;const ok=(c,msg,v)=>{if(c)passes++;else{fails++;console.log("FAIL "+msg+(v!==undefined?" :: "+JSON.stringify(v).slice(0,300):""));}};
const inp=mode=>({easy:1,feel:0,help:0,hold:1,aid:null,brake:0,rev:0,steer:0,gas:1,dh:2,real:1,mode,hw:1,str:1});
const spec=R.RW_CARS.falcon;
for(const k of["street","art","hwy"]){ok(R.capMph(spec,"street",k)===R.LIMIT[k]+40,"Street is 40 over on "+k,R.capMph(spec,"street",k));
 ok(R.capMph(spec,"sport",k)===R.LIMIT[k]+60,"Sport is 60 over on "+k,R.capMph(spec,"sport",k));
 ok(R.capMph(spec,"track",k)===(k==="hwy"?Math.round(spec.top*1.15):R.LIMIT[k]+60),"Track: full speed on the Ring Road only, "+k,R.capMph(spec,"track",k));}
const on=(cls,mode,v0)=>{const lp=R.nearestLanePoint(W,cls==="hwy"?-1000:0,cls==="hwy"?-1185:0,cls==="hwy"?{yaw:Math.PI/2,cls}:{cls}),c=R.newCar("falcon",lp.x,lp.z,lp.yaw);c.v=R.ms(v0||0);return c;};
const drive=(c,mode,sec)=>{let max=0,worst=0;for(let t=0;t<sec;t+=dt){const v=c.v;R.carStep(W,c,inp(mode),dt);worst=Math.max(worst,(v-c.v)/dt);max=Math.max(max,mph(c.v));W.ev=[];}return{max,worst};};
// speed on the Ring Road
const top={};for(const m of["street","sport","track"]){const c=on("hwy",m),r=drive(c,m,20);top[m]=Math.round(r.max);}
ok(top.street>=108&&top.street<=111,"Ring Road, Street: about 110",top);ok(top.sport>=128&&top.sport<=131,"Ring Road, Sport: about 130",top);ok(top.track>top.sport+40,"Ring Road, Track: the car's own speed",top);
// leaving the Ring Road at speed in Track: the car eases down, it is not snatched
{const c=on("art","track",180),r=drive(c,"track",4);ok(r.worst<6,"leaving the Ring Road: slowing stays gentle (m/s2)",r.worst.toFixed(1));ok(mph(c.v)<180&&mph(c.v)>85,"and it is on its way down",Math.round(mph(c.v)));}
// switching down on the move is gentle too
{const c=on("hwy","track",200),r=drive(c,"street",3);ok(r.worst<6,"Track to Street at 200: gentle",r.worst.toFixed(1));}
// the over-the-limit note: quiet (ok) at what the mode allows, said above it
for(const[m,v,want]of[["street",110,"none"],["sport",130,"quiet"],["track",200,"quiet"],["street",160,"loud"],["sport",200,"loud"]]){const c=on("hwy",m,v),ev=[],L=R.lifeInit(W);for(let t=0;t<6;t+=dt){R.carStep(W,c,inp(m),dt);R.lifeStep(W,L,c,dt,true);for(const e of W.ev)if(e.k==="speed")ev.push({...e,mph:Math.round(mph(c.v))});W.ev=[];}
 const got=!ev.length?"none":ev.every(e=>e.ok)?"quiet":"loud";ok(got===want,m+" at "+v+" on a 70 road: note "+want,[got,ev.slice(0,2)]);}
console.log(passes+" passed, "+fails+" failed",JSON.stringify(top));process.exit(fails?1:0);
