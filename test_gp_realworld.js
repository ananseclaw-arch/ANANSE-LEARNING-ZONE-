// test_gp_realworld.js - job 1220-1212 Real World (open city): runs the REAL sim (assets/realworld/rw_sim.js) on the REAL map (rw_map.js).
// usage: node test_gp_realworld.js [group ...]   groups: map drive collide traffic peds walker norace signals districts text
const fs=require("fs"),path=require("path");
const M=require("./assets/realworld/rw_map.js"),RWS=require("./assets/realworld/rw_sim.js");
let fails=0,passes=0;const only=process.argv.slice(2);
function ok(c,msg,v){if(c){passes++;}else{fails++;console.log("FAIL "+msg+(v!==undefined?" :: "+JSON.stringify(v).slice(0,300):""));}}
if(process.env.RWQ){const Q=require("./assets/realworld/rw_quest_sim.js"),w0=RWS.world;RWS.world=(m,o)=>{const w=w0(m,Object.assign({wash:1},o));if(!o||o.life!==false)Q.world(w);return w;};}   // job 1223-1201: the same checks with the adventure's ramps, bays and wash yard in the city
function group(n,f){if(only.length&&!only.includes(n))return;const t=Date.now();f();console.log("  "+n+" done "+((Date.now()-t)/1000).toFixed(1)+"s");}
const W=RWS.world(M);const mph=RWS.mph,ms=RWS.ms;
const BANNED=["ferrari","lamborghini","porsche","bmw","mercedes","audi","toyota","honda","ford","chevrolet","chevy","tesla","nissan","jeep","land rover","range rover","cadillac","lincoln","dodge","bugatti","mclaren","nba","nfl","mlb","walmart","target store","starbucks","mcdonald","coca","pepsi","nike","adidas","disney","manhattan","new york","chicago","los angeles","times square","central park","golden gate","brooklyn","police","cop ","sheriff","gun","kill","dead","blood","coin","buy now","purchase"];
function noComments(src){return src.replace(/\/\*[\s\S]*?\*\//g,"").replace(/(^|[^:\\"'])\/\/[^\n]*/g,"$1");}
function bannedIn(txt){return BANNED.filter(w=>new RegExp("\\b"+w.trim().replace(/ /g,"\\s")+"\\b").test(txt));}
function strings(o,acc){if(typeof o==="string")acc.push(o);else if(Array.isArray(o))o.forEach(x=>strings(x,acc));else if(o&&typeof o==="object")Object.keys(o).forEach(k=>strings(o[k],acc));return acc;}

group("map",()=>{
  const b=M.bounds;let out=0;M.edges.forEach(e=>e.pts.forEach(p=>{if(p[0]<b[0]||p[0]>b[2]||p[1]<b[1]||p[1]>b[3])out++;}));ok(out===0,"every road inside bounds",out);
  const ring=M.roads.find(r=>r.cls==="hwy");const RL=RWS.ringLoop(W);ok(RL.len>9500&&RL.len<11000,"Ring Road 9.5-11 km",RL.len);
  const first=M.edges[ring.e[0]],last=M.edges[ring.e[ring.e.length-1]];ok(first.a===last.b,"Ring Road closed",[first.a,last.b]);
  let sp=0,sd=1e9;W.nodes.forEach(N=>{const d=Math.hypot(N.x-M.spawn.x,N.z-M.spawn.z);if(d<sd){sd=d;sp=N.i;}});const R=RWS.reachable(W,sp);ok(R.size===W.nodes.length,"every node reachable from spawn",[R.size,W.nodes.length]);
  // every lane has a way out (no dead-end traps for traffic)
  const dead=W.lanes.filter(L=>!L.outs.length);ok(dead.length===0,"every lane has a connector out",dead.slice(0,3).map(L=>[L.e,L.dir,L.i]));
  const travel=M.pois.filter(p=>p.kind==="travel");ok(travel.length===6,"6 fast-travel points",travel.length);
  travel.forEach(p=>{ok(RWS.surfaceAt(W,p.x,p.z)==="road","poi on a road: "+p.id,RWS.surfaceAt(W,p.x,p.z));
    let md=1e9;W.statics.forEach(o=>{if(o.tag!=="bld"&&o.tag!=="lm")return;const q=RWS.penCircle(o,p.x,p.z,30);if(q){const d=30-q.d;md=Math.min(md,d);}});ok(md>=12,"poi >= 12 m from buildings/landmarks: "+p.id,md);
    const lp=RWS.nearestLanePoint(W,p.x,p.z,{yaw:p.yaw});ok(lp&&lp.d<0.3,"poi sits on a lane centre facing the lane direction (right-hand traffic): "+p.id,lp&&lp.d);});
  ok(!M.pois.some(p=>p.kind==="race"||p.id==="arch"||/race/i.test(p.name+" "+(p.line||""))),"no Street race pin or arch in the map");
  {const lp=RWS.nearestLanePoint(W,M.spawn.x,M.spawn.z,{yaw:M.spawn.yaw});ok(lp&&lp.d<0.3,"spawn faces its lane direction",lp&&lp.d);}
  ok(M.districts.length>=5,"5 districts",M.districts.length);
  // district rects don't overlap and cover every road point
  const rects=[];M.districts.forEach(D=>D.rects.forEach(r=>rects.push([D.id,r])));let ov=0;for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){const a=rects[i][1],c=rects[j][1];if(a[0]<c[2]&&c[0]<a[2]&&a[1]<c[3]&&c[1]<a[3])ov++;}ok(ov===0,"district rects don't overlap",ov);
  let unc=0;M.edges.forEach(e=>e.pts.forEach(p=>{if(!rects.some(([,r])=>p[0]>=r[0]&&p[0]<=r[2]&&p[1]>=r[1]&&p[1]<=r[3]))unc++;}));ok(unc===0,"districts cover all roads",unc);
  const txt=strings(M,[]).join(" | ").toLowerCase();const hits=bannedIn(txt);ok(hits.length===0,"no banned names in map strings",hits);
  ok(W.signals.length>=12&&W.signals.length<=20,"12-20 traffic signals",W.signals.length);
  // lane centres keep clear of statics (bridge railings + ring barriers excepted)
  let bad=[];W.lanes.forEach(L=>{for(let s=0;s<=L.path.len;s+=5){const p=RWS.pathAt(L.path,s);const a=W.sh.query(p.x-3,p.z-3,p.x+3,p.z+3,[],Math.random());for(const o of a){if(o.tag==="rail")continue;if(RWS.penCircle(o,p.x,p.z,1.2)){bad.push([L.e,Math.round(p.x),Math.round(p.z),o.tag]);break;}}}});
  ok(bad.length===0,"lane centres >= 1.2 m from statics",bad.slice(0,6));
});

function drive(id,secs,inp,x,z,yaw,cb){const c=RWS.newCar(id,x,z,yaw);const dt=1/60;let t=0;while(t<secs){RWS.carStep(W,c,typeof inp==="function"?inp(c,t):inp,dt);t+=dt;if(cb&&cb(c,t))break;}return c;}
group("drive",()=>{
  // the Ring Road north straight, eastbound fast lane, start well back so the straight is long: use a clean empty test strip instead
  const E=RWS.world({...M,districts:M.districts.map(d=>({...d,blds:[]})),statics:[]});   // no statics: pure physics
  const run=(id,secs)=>{const c=RWS.newCar(id,0,0,0);c._W=E;let t60=null,t=0,max=0;const dt=1/60;while(t<secs){RWS.carStep(E,c,{gas:1},dt);t+=dt;const m=mph(c.v);max=Math.max(max,m);if(t60==null&&m>=60)t60=t;c.x=0;c.z=0;}return{t60,max,c};};
  const s=run("suv",45);ok(s.t60>=4.5&&s.t60<=7,"SUV 0-60 in 4.5-7 s",s.t60);ok(s.max>=245,"SUV >= 245 mph within 45 s",s.max);ok(s.max<=252,"SUV never above 252",s.max);
  const s30=run("suv",35);ok(s30.max>=240,"SUV ~250 within 35 s (long straight)",s30.max);
  ["falcon","shogun","kente"].forEach(id=>{const r=run(id,60);ok(Math.abs(r.max-RWS.RW_CARS[id].top)<=2,id+" top = table +-2",[r.max,RWS.RW_CARS[id].top]);});
  // brakes 60 -> 0
  {const c=RWS.newCar("suv",0,0,0);c.v=ms(60);let d=0;const dt=1/120;let px=c.z;for(let i=0;i<2000&&c.v>0.01;i++){RWS.carStep(E,c,{brake:1},dt);c.x=0;}d=c.z-px;ok(d<45,"60->0 in < 45 m",d);}
  // turn radius at 30 mph, full lock
  {const c=RWS.newCar("suv",0,0,0);c.v=ms(30);const dt=1/120;let mx=0;for(let i=0;i<600;i++){c.v=ms(30);RWS.carStep(E,c,{steer:1,gas:0},dt);}const R=c.v/Math.abs(c.yawRate);ok(R>=8&&R<=16,"30 mph full-lock radius 8-16 m",R);}
  // 200 mph lateral accel
  {const c=RWS.newCar("suv",0,0,0);const dt=1/120;let mx=0;for(let i=0;i<600;i++){c.v=ms(200);RWS.carStep(E,c,{steer:1},dt);mx=Math.max(mx,c.latA);}ok(mx/9.81<=1.31,"200 mph lateral <= 1.3 g (cars hold on harder since job 1229-1518)",mx/9.81);}
  // reverse
  {const c=RWS.newCar("suv",0,0,0);const dt=1/60;for(let i=0;i<600;i++)RWS.carStep(E,c,{brake:1},dt);ok(c.rev&&c.v<0,"brake at a standstill -> reverse",[c.rev,c.v]);ok(mph(-c.v)<=15.01,"reverse capped at 15 mph",mph(-c.v));
    for(let i=0;i<300;i++)RWS.carStep(E,c,{gas:1},dt);ok(!c.rev&&c.v>0,"gas after reverse -> drives forward",[c.rev,c.v]);}
});

group("collide",()=>{
  // 100 mph into a building
  const b=W.statics.find(o=>o.tag==="bld"&&Math.abs(o.cx+700)<120&&Math.abs(o.cz)<200)||W.statics.find(o=>o.tag==="bld");
  const c=RWS.newCar("suv",b.cx-b.hx-30,b.cz,Math.PI/2);c.v=ms(100);let worst=0,nan=false;const dt=1/120;let prev=c.v;
  for(let i=0;i<240;i++){const before=Math.abs(c.v);RWS.carStep(W,c,{gas:1},dt);if(c.lastHit&&c.lastHit.t!==undefined){}const after=Math.abs(c.v);if(before>1&&after<before){const loss=1-after/before;if(c.hitCool>0.2)worst=Math.max(worst,loss);}if(!isFinite(c.x+c.z+c.v+c.yaw))nan=true;}
  const inside=RWS.penCircle(b,c.x,c.z,0.01);ok(!inside,"car ends outside the box",[c.x,c.z]);ok(worst<=0.351,"a shallow scrape loses <= 35% (head-on stops: test_gp_rwlife.js)",worst);ok(!nan,"no NaN");ok(c.bumps>=1,"a bump was registered",c.bumps);
  // 10,000 random steps: never out of bounds, never in water
  const r=RWS.rng(9);const k=RWS.newCar("suv",M.spawn.x,M.spawn.z,M.spawn.yaw);let bad=0,wet=0;const B=M.wall;
  for(let i=0;i<10000;i++){const inp={steer:r()*2-1,gas:r()<0.7?1:0,brake:r()<0.1?1:0};RWS.carStep(W,k,inp,1/30);if(k.x<B[0]-1||k.x>B[2]+1||k.z<B[1]-1||k.z>B[3]+1)bad++;if(RWS.surfaceAt(W,k.x,k.z)==="water")wet++;if(i%1500===0){const lp=RWS.nearestLanePoint(W,r()*3000-1500,r()*2400-1200);if(lp){k.x=lp.x;k.z=lp.z;k.yaw=lp.yaw;k.v=ms(40+r()*150);}}}
  ok(bad===0,"10k random steps stay in the world",bad);ok(wet===0,"10k random steps never in water",wet);
  // fast driving at the river: 150 mph at the quay
  const q=RWS.newCar("suv",300,700,0);q.v=ms(150);let w2=0;for(let i=0;i<600;i++){RWS.carStep(W,q,{gas:1,steer:Math.sin(i/40)},1/60);if(RWS.surfaceAt(W,q.x,q.z)==="water")w2++;}ok(w2===0,"can't drive into the river at 150 mph",w2);
  // off the Kora Bridge side at speed
  const kb=RWS.newCar("suv",0,850,Math.PI/2);kb.v=ms(120);let w3=0;for(let i=0;i<300;i++){RWS.carStep(W,kb,{gas:1},1/60);if(RWS.surfaceAt(W,kb.x,kb.z)==="water")w3++;}ok(w3===0,"can't drive off Kora Bridge",w3);
  ok(Math.abs(RWS.heightAt(W,0,870)-6)<0.1,"Kora Bridge deck peaks at 6 m",RWS.heightAt(W,0,870));
});

function trafficRun(secs,opt){const TR=RWS.trafficInit(W,{seed:opt.seed||1,n:opt.n||36});const dt=1/30;const pl=opt.pl||{x:M.spawn.x,z:M.spawn.z,yaw:M.spawn.yaw,v:0};W.t=0;
  let off=0,overlap=0,city=[],hwy=[],maxOff=0,maxAll=0;const pairs=[];
  for(let i=0;i<secs/dt;i++){RWS.trafficStep(TR,W,dt,{player:pl,walker:opt.walker||null});
    if(opt.each)opt.each(TR,i*dt);
    for(const c of TR.cars)maxAll=Math.max(maxAll,mph(c.v));
    if(i%3)continue;
    for(const c of TR.cars){const lp=c.piece.kind===0?c.piece:null;const P=RWS.pathAt(c.piece.path,c.s);const d=Math.hypot(P.x-c.lx,P.z-c.lz);maxOff=Math.max(maxOff,Math.abs(c.off||0));
      if(lp&&c.v>ms(15)&&c.piece.path.len-c.s>60&&c.s>30){(lp.cls==="hwy"?hwy:city).push(mph(c.v));}}
    for(let a=0;a<TR.cars.length;a++)for(let b=a+1;b<TR.cars.length;b++){const p=TR.cars[a],q=TR.cars[b];if(Math.abs(p.x-q.x)>12||Math.abs(p.z-q.z)>12)continue;
      // overlap: any of 3 points of q inside p's box
      const f=[Math.sin(q.yaw),Math.cos(q.yaw)];for(const k of [-0.45,0,0.45]){const x=q.x+f[0]*k*q.len,z=q.z+f[1]*k*q.len;if(RWS.boxDist(p.x,p.z,p.yaw,p.len/2,p.w/2,x,z)<q.w/2-0.25){overlap++;pairs.push([p.id,q.id,p.piece.id,q.piece.id,Math.round(p.x),Math.round(p.z)]);break;}}}}
  return{TR,maxOff,overlap,pairs,city,hwy,maxAll};}
group("traffic",()=>{
  const R=trafficRun(60,{seed:1});
  ok(R.TR.cars.length>=28,"pool fills (>= 28 of 36 cars)",R.TR.cars.length);
  ok(R.maxOff<=0.6,"every car within 0.6 m of a lane path",R.maxOff);
  const free=R.city.filter(v=>v>15);const cMin=Math.min(...free),cMax=Math.max(...free);ok(free.length>50&&cMax<=38.5,"city cars <= 38 mph when free",[free.length,cMin,cMax]);
  const fsorted=free.slice().sort((a,b)=>a-b),med=fsorted[Math.floor(fsorted.length/2)];ok(med>=20&&med<=36,"city cruise median 20-36 mph",med);
  ok(R.overlap===0,"no two cars overlap",[R.overlap,R.pairs.slice(0,4)]);
  // same seed twice -> identical
  const A=trafficRun(20,{seed:3}),B=trafficRun(20,{seed:3});const pa=A.TR.cars.map(c=>[c.id,c.x.toFixed(3),c.z.toFixed(3)]).join(";"),pb=B.TR.cars.map(c=>[c.id,c.x.toFixed(3),c.z.toFixed(3)]).join(";");ok(pa===pb&&pa.length>0,"same seed -> identical positions");
  // highway speeds: player on the Ring Road
  const H=trafficRun(60,{seed:2,pl:{x:-600,z:-1197,yaw:Math.PI/2,v:0}});const hf=H.hwy.filter(v=>v>40);ok(hf.length>30,"highway traffic exists",hf.length);ok(Math.min(...hf)>=40&&Math.max(...hf)<=68,"highway cars 50-68 mph when free (min>=40 allowing merges)",[Math.min(...hf),Math.max(...hf)]);
  const hs=hf.slice().sort((a,b)=>a-b);ok(hs[Math.floor(hs.length/2)]>=50,"highway median >= 50 mph",hs[Math.floor(hs.length/2)]);
  ok(H.overlap===0,"no overlaps on the Ring Road",[H.overlap,H.pairs.slice(0,3)]);
  // nothing but the player is fast (job 1220-1355): every traffic car at every step
  ok(R.maxAll<=38.5,"city traffic never above 38.5 mph (every car, every step)",R.maxAll);ok(H.maxAll<=68,"Ring Road traffic never above 68 mph (every car, every step)",H.maxAll);
  const F=trafficRun(60,{seed:5,pl:{x:-600,z:-1197,yaw:Math.PI/2,v:ms(250)}});ok(F.maxAll<=68,"traffic never speeds up because the player is fast (player at 250 mph)",F.maxAll);
  console.log("    traffic max mph: city",R.maxAll.toFixed(1),"ring",H.maxAll.toFixed(1),"ring with player at 250",F.maxAll.toFixed(1));
  // walker standing in a busy lane: cars stop, min gap >= 2 m, never hit
  const lane=W.lanes.find(L=>L.cls==="art"&&L.path.len>100&&Math.abs(L.path.pts[0][0])<2+5.6&&L.path.pts[0][1]<-150&&L.path.pts[0][1]>-400);
  const wp=RWS.pathAt(lane.path,lane.path.len*0.6);const wk={x:wp.x,z:wp.z};
  const WR=trafficRun(60,{seed:4,n:30,walker:wk,pl:{x:wp.x+30,z:wp.z,yaw:0,v:0}});ok(WR.TR.walkerHits===0,"cars never hit the walker",WR.TR.walkerHits);
  let gaps=[];WR.TR.cars.forEach(c=>{if(c.piece===lane&&c.s<lane.path.len*0.6)gaps.push(RWS.boxDist(c.x,c.z,c.yaw,c.len/2,c.w/2,wk.x,wk.z));});
  ok(WR.TR.minWalkerGap>=2||gaps.length===0,"cars stop >= 2 m from a walker in their lane",[WR.TR.minWalkerGap,gaps]);
  // red light: a car approaching a signal at red stops before the line
  const N=W.signals[0];let ranRed=0;const SR=trafficRun(90,{seed:6,n:40,pl:{x:N.x+200,z:N.z+200,yaw:0,v:0},each:(TR)=>{for(const c of TR.cars){if(c.piece.kind===1&&c.piece.node===N.i&&c._entT==null){c._entT=W.t;
        const ph=((W.t+N.sig.off)%24);const L=c.piece.from,P=L.path.pts,a=P[P.length-2],b=P[P.length-1],ns=Math.abs(b[1]-a[1])>Math.abs(b[0]-a[0]);const green=ns?ph<12.5:(ph>=11.5&&ph<24);if(!green&&!c.res)ranRed++;}}}});
  ok(ranRed===0,"no car enters a junction on red without a reservation",ranRed);
  // spawn rules
  const sl=R.TR.spawnLog.filter(s=>s.t>1);ok(sl.every(s=>s.d>=60),"never spawns within 60 m",sl.filter(s=>s.d<60).length);
});

group("peds",()=>{
  // a car driving along a sidewalk line at 40 mph for 60 s: nobody hit, distance > 0.5 m after the step-aside
  const sd=W.side.find(S=>S.path.len>150&&S.d==="midtown");const PD=RWS.pedInit(W,{n:30,seed:3});const c=RWS.newCar("suv",0,0,0);
  let s=10,dir=1;const dt=1/60;let minAfter=1e9;
  for(let i=0;i<60/dt;i++){s+=dir*ms(40)*dt;if(s>sd.path.len-5||s<5){dir*=-1;}const p=RWS.pathAt(sd.path,s);c.x=p.x;c.z=p.z;c.yaw=Math.atan2(p.dx*dir,p.dz*dir);c.v=ms(40);
    // seed pedestrians right on this sidewalk
    if(i%60===0&&PD.list.length<30){const q=RWS.pathAt(sd.path,(s+dir*80+sd.path.len)%sd.path.len);PD.list.push({side:sd,s:(s+dir*80+sd.path.len)%sd.path.len,dir:1,v:1.2,lat:0,x:q.x,z:q.z,yaw:0,dodge:0,dx:0,dz:0,wave:0,kind:0,ph:0});}
    RWS.pedStep(PD,W,dt,{car:c,cx:c.x,cz:c.z});
    for(const p of PD.list){const d=RWS.boxDist(c.x,c.z,c.yaw,RWS.RW_CARS.suv.len/2,RWS.RW_CARS.suv.w/2,p.x,p.z);minAfter=Math.min(minAfter,d);}}
  ok(PD.hits===0,"pedHits 0",PD.hits);ok(minAfter>0.5,"every pedestrian > 0.5 m from the car's box",minAfter);ok(PD.dodges>5,"pedestrians stepped aside",PD.dodges);
  console.log("    peds: dodges",PD.dodges,"backstop pushes",PD.pushes,"min gap",minAfter.toFixed(2));
});

group("walker",()=>{
  const r=RWS.rng(11);const wk=RWS.newWalker(M.spawn.x+12,M.spawn.z,0);let inB=0,wet=0;
  for(let i=0;i<20000;i++){const a=r()*6.28;RWS.walkerStep(W,wk,{mx:Math.sin(a),mz:Math.cos(a),run:r()<0.5},1/30);
    for(const o of W.sh.query(wk.x-1,wk.z-1,wk.x+1,wk.z+1,[],Math.random())){if(o.tag==="bld"&&RWS.penCircle(o,wk.x,wk.z,0.05))inB++;}if(RWS.surfaceAt(W,wk.x,wk.z)==="water")wet++;
    if(i%400===0){const lp=RWS.nearestLanePoint(W,r()*2400-1200,r()*1600-900);if(lp){wk.x=lp.x+6;wk.z=lp.z;}}}
  ok(inB===0,"walker never inside a building",inB);ok(wet===0,"walker never in water",wet);
  // walk straight at the river from the promenade
  const w2=RWS.newWalker(100,770,0);for(let i=0;i<600;i++)RWS.walkerStep(W,w2,{mx:0,mz:1,run:true},1/30);ok(RWS.surfaceAt(W,w2.x,w2.z)!=="water"&&w2.z<781,"walker stopped by the quay",[w2.z]);
  // crossing streets among traffic for 120 s: never hit
  const TR=RWS.trafficInit(W,{seed:8,n:30});const wk2=RWS.newWalker(-5,-200,0);let hits=0;W.t=0;
  for(let i=0;i<120*30;i++){const t=i/30;const dir=Math.floor(t/7)%2?-1:1;RWS.walkerStep(W,wk2,{mx:dir,mz:0.15*Math.sin(t),run:false},1/30,{cars:TR.cars});RWS.trafficStep(TR,W,1/30,{player:{x:wk2.x+5,z:wk2.z+5,yaw:0,v:0},walker:wk2,playerObstacle:false});}
  ok(TR.walkerHits===0,"traffic never overlaps the walker (120 s of crossings)",TR.walkerHits);console.log("    walker: min gap to traffic",TR.minWalkerGap.toFixed(2),"frozen events",TR.frozen,"step-back backstop",TR.walkerPush||0);
});

group("norace",()=>{
  // job 1220-1355 (Eb: "I mean cars drive at regular speeds"): no Street race, no rivals; only the player reaches 250 mph
  ok(RWS.raceInit===undefined&&RWS.raceStep===undefined&&RWS.racePlace===undefined,"no race code in the sim",[typeof RWS.raceInit,typeof RWS.raceStep,typeof RWS.racePlace]);
  const dir=path.join(__dirname,"assets/realworld");const files=fs.readdirSync(dir).filter(f=>f.endsWith(".js")).map(f=>path.join(dir,f)).concat(fs.readdirSync(path.join(dir,"districts")).filter(f=>f.endsWith(".js")).map(f=>path.join(dir,"districts",f)));
  files.forEach(f=>{const src=noComments(fs.readFileSync(f,"utf8"));const m=src.match(/street\s*race|raceAsk|raceStart|rwRace|rwCount|\brivals?\b/i);if(/rw_track_words\.js$/.test(f))return;/* job 1225-2200: Eb asked for the race track; its own words may say Rivals */ok(!m,"no race words/code in "+path.basename(f),m&&m[0]);});
});

group("signals",()=>{
  // job 1220-1355: traffic lights drawn. Heads come from the sim (W.sigHeads); lamps follow RWS.sigPhase, which must agree with the traffic rule sigGreen.
  ok(W.sigHeads.length===W.signals.length*4&&W.sigHeads.length===56,"56 signal heads (14 junctions x 4 approaches)",W.sigHeads.length);ok(!W.sigSkipped,"no head skipped",W.sigSkipped);
  const isNS=c=>{const P=c.from.path.pts,a=P[P.length-2],b=P[P.length-1];return Math.abs(b[1]-a[1])>Math.abs(b[0]-a[0]);};
  let both=0,disagree=0,cnt=0;const g={},y={};
  for(const N of W.signals){g[N.i]={ns:0,ew:0};y[N.i]={ns:0,ew:0};
    for(let k=0;k<2400;k++){W.t=k*0.02;const ph=RWS.sigPhase(W,N);cnt++;
      if(ph.ns!=="r"&&ph.ew!=="r")both++;for(const d of["ns","ew"]){if(ph[d]==="g")g[N.i][d]++;if(ph[d]==="y")y[N.i][d]++;}
      for(const c of N.conns){if(RWS.sigGreen(W,N,c)!==(ph[isNS(c)?"ns":"ew"]!=="r"))disagree++;}}}
  W.t=0;
  ok(both===0,"never both directions lit non-red",both);ok(disagree===0,"lamps agree with the traffic rule (sigGreen) on every connector",disagree);
  // 2400 samples x 0.02 s = 48 s = two cycles: 8 s green (400 samples) + 2 s amber (100) per cycle, per direction
  const badT=W.signals.filter(N=>["ns","ew"].some(d=>Math.abs(g[N.i][d]-800)>2||Math.abs(y[N.i][d]-200)>2));ok(badT.length===0,"each direction: 8 s green + 2 s amber of every 24 s",badT.map(N=>[N.i,g[N.i],y[N.i]]));
  const bad=[];W.sigHeads.forEach(h=>{const sp=RWS.surfaceAt(W,h.px,h.pz);if(sp==="road"||sp==="water"||sp==="deck")bad.push(["pole surface",h.node,sp]);
    for(const L of W.lanes){if(Math.abs(L.path.pts[0][0]-h.px)>400&&Math.abs(L.path.pts[L.path.pts.length-1][0]-h.px)>400)continue;for(let s=0;s<=L.path.len;s+=1){const q=RWS.pathAt(L.path,s);if(Math.abs(q.x-h.px)<1.5&&Math.abs(q.z-h.pz)<1.5&&Math.hypot(q.x-h.px,q.z-h.pz)<1.5){bad.push(["pole near lane",h.node,L.e]);break;}}}
    for(const C of W.conns){if(C.node!==h.node)continue;for(let s=0;s<=C.path.len;s+=0.5){const q=RWS.pathAt(C.path,s);if(Math.hypot(q.x-h.px,q.z-h.pz)<1.5){bad.push(["pole near turn path",h.node,C.id]);break;}}}
    for(const o of W.sh.query(h.px-2,h.pz-2,h.px+2,h.pz+2,[],Math.random())){if(o.tag==="bld"&&RWS.penCircle(o,h.px,h.pz,0.3))bad.push(["pole in building",h.node]);}
    if(RWS.surfaceAt(W,h.hx,h.hz)!=="road")bad.push(["arm head not over road",h.node,RWS.surfaceAt(W,h.hx,h.hz)]);
    const L=W.lanes.find(L=>L.e===h.e&&L.to===h.node);if(!L)bad.push(["no approach lane",h.node,h.e]);else{const P=L.path.pts,a=P[P.length-2],b=P[P.length-1];if((Math.abs(b[1]-a[1])>Math.abs(b[0]-a[0]))!==h.ns)bad.push(["ns flag",h.node,h.e]);
      // lenses face the approaching driver: facing vector opposite to the approach direction
      const dl=Math.hypot(b[0]-a[0],b[1]-a[1]);if(((b[0]-a[0])*h.fx+(b[1]-a[1])*h.fz)/dl>-0.9)bad.push(["lens facing",h.node,h.e]);
      // far side: the head is past the node for that driver
      if(((h.hx-W.nodes[h.node].x)*(b[0]-a[0])+(h.hz-W.nodes[h.node].z)*(b[1]-a[1]))/dl<5)bad.push(["not far side",h.node,h.e]);}});
  ok(bad.length===0,"poles on the sidewalk >= 1.5 m from every lane/turn path, heads over the road facing their approach",bad.slice(0,6));
});

group("signalahead",()=>{const W=RWS.world(M),miss=[],wrong=[],ghost=[];let n=0;
  for(const h of W.sigHeads){const N=W.nodes[h.node],L=W.lanes.find(L=>L.e===h.e&&L.to===h.node);if(!L)continue;n++;
    const P=L.path,se=Math.hypot(h.stop.x-N.x,h.stop.z-N.z),end=RWS.pathAt(P,P.len),dEnd=Math.hypot(end.x-N.x,end.z-N.z);
    const q=RWS.pathAt(P,Math.max(0,P.len-25)),yaw=Math.atan2(q.dx,q.dz);
    for(const t of[0,9,13,21]){W.t=t;const a=RWS.signalAhead(W,q.x,q.z,yaw,10);if(!a||a.node!==h.node){miss.push([h.node,h.e,a&&a.node]);break;}
      const ph=RWS.sigPhase(W,N),want=h.ns?ph.ns:ph.ew;if(a.state!==want)wrong.push([h.node,t,a.state,want]);
      if(a.state==="g"&&!RWS.sigGreen(W,N,{from:L}))wrong.push(["green but traffic held",h.node,t]);}
    const back=RWS.signalAhead(W,q.x,q.z,yaw+Math.PI,10);if(back&&back.node===h.node)ghost.push(["facing away",h.node]);
    const thru=RWS.signalAhead(W,N.x+h.fx*(se-8),N.z+h.fz*(se-8),yaw,10);if(thru&&thru.node===h.node)ghost.push(["past the line",h.node,dEnd]);}
  ok(n>20&&miss.length===0,"every approach finds its own light",[n,miss.slice(0,4)]);ok(wrong.length===0,"HUD colour matches the lamps and the traffic rule",wrong.slice(0,4));ok(ghost.length===0,"no light shown facing away or past the line",ghost.slice(0,4));});

group("cars",()=>{
  ok(JSON.stringify(RWS.RW_CAR_ORDER)===JSON.stringify(["falcon","ember","tide","formula","kente","shogun"]),"picker = the racing game's six, Rosso Falcon first",RWS.RW_CAR_ORDER);
  const src=fs.readFileSync(path.join(__dirname,"race3d.js"),"utf8"),show=JSON.parse(src.match(/const GP_SHOW=(\[[^\]]*\])/)[1]);ok(show.slice().sort().join()===RWS.RW_CAR_ORDER.slice().sort().join(),"same six as the race tracks (GP_SHOW)",show);
  ok(RWS.rwCarId("suv")==="falcon","saved SUV -> Rosso Falcon");ok([undefined,null,"","bike","__proto__",7].every(q=>RWS.rwCarId(q)==="falcon"),"unknown or missing save -> Rosso Falcon");ok(RWS.RW_CAR_ORDER.every(id=>RWS.rwCarId(id)===id),"every offered car is kept");
  for(const id of RWS.RW_CAR_ORDER){const c=RWS.RW_CARS[id];ok(c&&c.id===id&&c.top>200&&c.top<300&&c.len>4&&c.len<6&&c.w>1.8&&c.w<2.3&&c.cam&&c.cam.d>5,"numbers for "+id,c);}
  const fl=JSON.parse(fs.readFileSync(path.join(__dirname,"assets/cars3d/fleet.json"),"utf8"));for(const id of["ember","tide","formula"])ok(Math.abs(fl[id].len-RWS.RW_CARS[id].len)<0.05&&Math.abs(fl[id].w-RWS.RW_CARS[id].w)<0.05,"size of "+id+" matches its model",[fl[id].len,fl[id].w]);
});

group("districts",()=>{
  const dir=path.join(__dirname,"assets/realworld");
  M.districts.forEach(D=>{const f=path.join(dir,D.file);if(!fs.existsSync(f)){ok(false,"district file exists: "+D.file);return;}const src=noComments(fs.readFileSync(f,"utf8"));ok(src.includes('id:"'+D.id+'"'),"district file registers its id: "+D.id);ok(!/Math\.random/.test(src),"no Math.random in "+D.file);ok(!/fetch\(|XMLHttpRequest|WebSocket|sendBeacon/.test(src),"no network calls in "+D.file);});
  // every building inside its district's rects
  let outB=0;M.districts.forEach(D=>D.blds.forEach(b=>{if(!D.rects.some(r=>b[0]>=r[0]&&b[0]<=r[2]&&b[1]>=r[1]&&b[1]<=r[3]))outB++;}));ok(outB===0,"every building inside its district",outB);
});

group("text",()=>{
  const dir=path.join(__dirname,"assets/realworld");const files=fs.readdirSync(dir).filter(f=>f.endsWith(".js")).map(f=>path.join(dir,f)).concat(fs.existsSync(path.join(dir,"districts"))?fs.readdirSync(path.join(dir,"districts")).map(f=>path.join(dir,"districts",f)):[]);
  files.forEach(f=>{const src=noComments(fs.readFileSync(f,"utf8"));const lits=(src.match(/"[^"\n]{2,}"|'[^'\n]{2,}'|`[^`]{2,}`/g)||[]).join(" ").toLowerCase();const h=bannedIn(lits).filter(w=>!(w==="coin"&&/rw_(more|pack)\.js$/.test(f)));   // job 1224-2139: the game's own earned coins
    ok(h.length===0,"no banned words in strings: "+path.basename(f),h);
    if(!/rw_map/.test(f)){const s2=/rw_real\.js$/.test(f)?src.replace("fetch(DIR()+f+Q()",""):/rw_more\.js$/.test(f)?src.replace('fetch(GP_RW.dir+"house/house.bin?v="+GP_RW.v)',""):/rw_track\.js$/.test(f)?src.replace("fetch(f[0],{signal:c.signal})",""):/rw_home\.js$/.test(f)?src.replace('fetch(GP_RW.dir+"rooms/"+id+".bin?v="+GP_RW.v)',""):src;   // rw_track.js (job 1225-2200) loads the race's own picture files ahead, in one place. rw_real.js may load the game's own picture files, from its own folder, in exactly one place
      ok(!/fetch\(|XMLHttpRequest|WebSocket|sendBeacon|navigator\.share/.test(s2),"no network calls: "+path.basename(f));}});
  {const src=fs.readFileSync(path.join(dir,"rw_real.js"),"utf8"),names=(src.match(/const FILES=\{([^}]*)\}/)||[])[1].split(",").map(q=>q.split(":")[0].replace(/"/g,"")).map(n=>n.includes(".")?n:n+".ktx2");const miss=names.filter(n=>!fs.existsSync(path.join(dir,"city",n)));ok(names.length>30&&miss.length===0,"every city file in the loader list exists",miss);
   const sz=names.concat("basis_transcoder.js").reduce((a,n)=>a+(fs.existsSync(path.join(dir,"city",n))?fs.statSync(path.join(dir,"city",n)).size:0),0);ok(sz<15e6,"city download under 15 MB",sz);
   ok(/const DIR=\(\)=>\(window\.GP_RW\?GP_RW\.dir:"assets\/realworld\/"\)\+"city\/"/.test(src),"city files only come from the game's own folder");}
  const sim=noComments(fs.readFileSync(path.join(dir,"rw_sim.js"),"utf8"));ok(!/Math\.random/.test(sim),"no Math.random in the sim");ok(!/\bdamage\b|\bhealth\b/.test(sim),"no damage state in the sim");
});

console.log((fails?fails+" FAILED":"ALL OK")+" ("+passes+" passed)");process.exit(fails?1:0);
