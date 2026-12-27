// test_gp_rwguard.js - security guards (job 1226-1724): the real rules on the real map, with traffic and people. usage: node test_gp_rwguard.js [minutes] [seeds]   PACK=adult for the other version
const path=require("path"),Mod=require("module"),fs=require("fs"),AD=process.env.PACK==="adult",OWN=path.join(__dirname,"../adult-app/own"),D=path.join(__dirname,"assets/realworld");
if(AD){const o=Mod._resolveFilename;Mod._resolveFilename=function(r,...a){const f=o.call(this,r,...a),b=path.basename(f);return path.dirname(f)===D&&["rw_pack.js","rw_version.js","rw_hero_pack.js"].includes(b)?path.join(OWN,b):f;};}
const M=require(D+"/rw_map.js"),R=require(D+"/rw_sim.js"),Q=require(D+"/rw_quest_sim.js"),W2=require(D+"/rw_more_sim.js"),F=require(D+"/rw_folk.js"),G=require(D+"/rw_guard_sim.js"),mkB=require("./tools/realworld/quest_bot.js");
const MIN=+process.argv[2]||10,SEEDS=+process.argv[3]||5,DBG=process.env.DBG;let bad=0,n=0;const ok=(c,m,v)=>{n++;if(!c){bad++;console.log("FAIL "+m+(v!==undefined?" :: "+JSON.stringify(v).slice(0,400):""));}};
const hyp=Math.hypot,wrap=R.angWrap;
/* the save */
for(const j of[null,{},{n:9},{n:-1,on:7},"x",[],{n:3,on:1,door:"in",day:4,paid:2}]){const s=G.load(j);ok(s.n>=1&&s.n<=4&&(s.on===0||s.on===1)&&(s.door==="in"||s.door==="out"),"any save is harmless",j);ok(JSON.stringify(G.load(G.dump(s)))===JSON.stringify(s),"saved and loaded is the same");}
const src=fs.readFileSync(D+"/rw_guard_sim.js","utf8");ok(!/pistol|holster|baton|rifle|knife|handcuff|\bgun\b/i.test(src),"no weapon in the rules");
function world(){const lots=[W2.plots];const W=R.world(M,{lots});return W;}
function sim(seed){const W=world(),B=mkB(R,Q,W),r=R.rng(seed*77+5);G.inside.length=0;if(W.home)G.inside.push((c,x,z)=>W.home.inside(x,z)?1:0);
 const S={mode:"walk",t:0,W,car:null,walk:null,TR:R.trafficInit(W,{seed:seed*13+1,n:36}),PD:F.init(W,{seed:seed*7+3,n:22}),cam:{x:0,z:0},cy:0};
 const N=F.net(W),down=W.edges.map((E,i)=>[E,i]).filter(([E])=>E.d==="downtown"&&E.cls!=="hwy").map(q=>q[1]);
 const c={solid:0,box:0,pred:0,ped:0,exit:0,refuse:0,jump:0,carhit:0,left:0,lens:0,me:0,flap:0,nan:0,posts:0,touch:0},mx={stk:0,gap:0},T={foot:0,esc:0,car:0,board:0,out:0};let lastMode="",lastT=-9,g,prev=[];
 const view=(x,z)=>{const dx=x-S.cam.x,dz=z-S.cam.z,d=hyp(dx,dz);if(d>190)return false;if(d<3)return true;return Math.abs(wrap(Math.atan2(dx,dz)-S.cy))<0.72;};
 const box=q=>Object.assign({len:R.RW_CARS[q.id].len,w:R.RW_CARS[q.id].w},{x:q.x,z:q.z,yaw:q.yaw,v:q.v||0,yawRate:q.yawRate||0});
 const ctx=()=>{const wk=S.mode==="walk",me=wk?S.walk:S.car;return{W,me:{x:me.x,z:me.z,yaw:me.yaw,v:me.v||0},walk:wk,car:Object.assign(box(S.car),wk?{v:0,yawRate:0}:{}),cam:S.cam,view,TR:S.TR,PD:S.PD};};
 const camera=()=>{const wk=S.mode==="walk",m=wk?S.walk:S.car,d=wk?4.6:8;S.cy+=wrap(m.yaw-S.cy)*Math.min(1,(wk?1.6:4.2)/60);const p=R.pushOut(W,m.x-Math.sin(S.cy)*d,m.z-Math.cos(S.cy)*d,0.4);S.cam.x=m.x-Math.sin(S.cy)*d+p.px;S.cam.z=m.z-Math.cos(S.cy)*d+p.pz;};
 let cut=0;const dt=1/60;const step=inp=>{S.t+=dt;
  if(S.mode==="drive"){R.carStep(W,S.car,inp,dt);if(g.car)S.TR.cars.push(g.car);R.carVsTraffic(W,S.car,S.TR,dt);if(g.car)S.TR.cars.pop();}
  else R.walkerStep(W,S.walk,inp,dt,{cars:[box(S.car)].concat(S.TR.cars,g.car?[g.car]:[])});
  const wk=S.mode==="walk",me=wk?S.walk:S.car;S.TR.xo=g.xo;R.trafficStep(S.TR,W,dt,{player:wk?{x:S.car.x,z:S.car.z,yaw:S.car.yaw,v:0}:S.car,walker:wk?S.walk:null});
  const C=ctx();G.clearWay(g,S.PD,C);F.step(S.PD,W,dt,{car:wk?null:S.car,parked:wk?S.car:null,cx:me.x,cz:me.z,cars:S.TR.cars.concat(G.plain(g)),walker:wk?S.walk:null,view:{x:S.cam.x,z:S.cam.z,yaw:S.cy}});
  const C2=ctx();G.step(g,C2,dt);camera();check(C2);};
 const check=C=>{const on=g.a.filter(a=>a.st!=="in");for(const a of g.a){if(!isFinite(a.x+a.z+a.yaw+a.v))c.nan++;if(a.st==="in"){prev[a.i]=null;continue;}
   if(R.blockedAt(W,a.x,a.z,0.2))c.solid++,DBG&&c.solid<3&&console.log("solid",S.t.toFixed(1),a.x.toFixed(1),a.z.toFixed(1),g.mode);
   if(R.boxDist(C.car.x,C.car.z,C.car.yaw,C.car.len/2,C.car.w/2,a.x,a.z)<0.12)c.box++,DBG&&c.box<4&&console.log("box",S.t.toFixed(1),g.mode,a.k,C.car.v.toFixed(1));
   for(const p of S.PD.list)if(hyp(p.x-a.x,p.z-a.z)<0.5){c.ped++;DBG&&c.ped<4&&console.log("ped",S.t.toFixed(1),p.st,p.dodge>0,hyp(p.x-a.x,p.z-a.z).toFixed(2));}
   if(S.mode==="walk"&&hyp(S.walk.x-a.x,S.walk.z-a.z)<0.5)c.me++;
   const p=prev[a.i];if(p&&!cut&&hyp(p[0]-a.x,p[1]-a.z)>2&&(view(p[0],p[1])||view(a.x,a.z)))c.jump++,DBG&&console.log("jump",S.t.toFixed(1),g.mode,hyp(p[0]-a.x,p[1]-a.z).toFixed(1));prev[a.i]=[a.x,a.z];
   const far=hyp(C.me.x-a.x,C.me.z-a.z);if(a.st==="on"&&far>40&&!g.posts&&view(a.x,a.z)&&g.mode!=="board"){c.left++;DBG&&c.left%300===1&&console.log("left",S.t.toFixed(1),g.mode,far.toFixed(0));}
   if(S.mode==="walk"){const q=hyp(S.cam.x-a.x,S.cam.z-a.z);if(q<1.1)c.lens++;}}
  if(g.car){const at=k=>G.hits(g.car,Object.assign({},C.car,{len:C.car.len-k,w:C.car.w-k}));if(at(0.1)){c.touch++;/* he drove or backed into it: an ordinary bump */const al=(C.car.x-g.car.x)*Math.sin(g.car.yaw)+(C.car.z-g.car.z)*Math.cos(g.car.yaw);if(at(0.8)||g.car.v*Math.sign(al)>0.6&&Math.abs(C.car.v)<0.3){c.carhit++;DBG&&c.carhit%20===1&&console.log("carhit",S.t.toFixed(1),g.mode,at(0.8),g.car.v.toFixed(1),C.car.v.toFixed(1),al.toFixed(1));}}}
  mx.stk=Math.max(mx.stk,g.log.stk||0);if(g.mode!==lastMode){if((g.mode==="board"||g.mode==="escort")&&lastMode&&lastMode!=="foot"){if(S.t-lastT<3)c.flap++;lastT=S.t;}if(DBG>1)console.log(S.t.toFixed(1),lastMode,"->",g.mode,"v",C.car.v.toFixed(1),"gap",g.car&&g.car.gap&&g.car.gap.toFixed(0));lastMode=g.mode;}
  const k=g.mode==="escort"?"esc":g.mode;if(T[k]!=null)T[k]+=dt;cut=0;};
 const walkTo=(x,z,run,lim)=>{let k=0,st=0;const m=S.walk;while(hyp(x-m.x,z-m.z)>0.6&&k++<(lim||40)*60){const d=hyp(x-m.x,z-m.z);let y=Math.atan2(x-m.x,z-m.z);let bo=0,bs=9;for(const o of[0,0.5,-0.5,1,-1,1.6,-1.6]){let s=Math.abs(o);for(const l of[0.7,1.4])if(R.blockedAt(W,m.x+Math.sin(y+o)*l,m.z+Math.cos(y+o)*l,0.34))s+=3;if(s<bs){bs=s;bo=o;}}y+=bo;step({mx:Math.sin(y),mz:Math.cos(y),run:!!run});}return hyp(x-m.x,z-m.z)<1.5;};
 const wait=s=>{for(let i=0;i<s*60;i++)step(S.mode==="walk"?{mx:0,mz:0}:(()=>{/* the pedal that stops him also backs him up: let go of it once he stands */if(Math.abs(S.car.v)<0.4)S.car.v=0;return{gas:S.car.v<0?0.4:0,brake:S.car.v>0?1:0,steer:0,easy:1};})());};
 /* pavements: from one to the next, over the crossings too */
 let end=null;const stroll=sec=>{const t1=S.t+sec;let fi,k;if(!end){const e=down[Math.floor(r()*down.length)];const sd=W.sides?W.sides.find(s=>s.e===e):W.sideH.query(S.walk.x-60,S.walk.z-60,S.walk.x+60,S.walk.z+60,[],-1-Math.floor(r()*1e6))[0];end=N.ends.filter(q=>q&&q.links.length).sort((a,b)=>hyp(a.x-S.walk.x,a.z-S.walk.z)-hyp(b.x-S.walk.x,b.z-S.walk.z))[0];walkTo(end.x,end.z);}
  while(S.t<t1){const L=end.links.filter(l=>l.to.sd.path.len>8);const l=L[Math.floor(r()*L.length)];if(!l)break;for(const p of l.pts)walkTo(p[0],p[1],r()<0.2,15);const e=l.to,o=N.ends.find(q=>q&&q.sd===e.sd&&q!==e&&q.k!==e.k);if(!o)break;const P=e.sd.path,a=hyp(P.pts[0][0]-S.walk.x,P.pts[0][1]-S.walk.z)<hyp(P.pts[P.pts.length-1][0]-S.walk.x,P.pts[P.pts.length-1][1]-S.walk.z);for(let s=6;s<P.len-2&&S.t<t1;s+=9){const q=R.pathAt(P,a?s:P.len-s);walkTo(q.x,q.z,r()<0.25,12);}end=o;}};
 const drive=(x,z,cap,sec,o)=>{B.reset();const t1=S.t+sec;const s2={car:S.car,TR:{cars:S.TR.cars},PD:S.PD};while(S.t<t1&&hyp(x-S.car.x,z-S.car.z)>14){s2.TR=S.TR;step(B.drive(s2,{key:"d"+x+z,x,z},Object.assign({cap,noStop:1},o)));}};
 const tele=(x,z,yaw)=>{S.walk=R.newWalker(x,z,yaw||0);cut=1;prev=[];end=null;S.cy=yaw||0;camera();};
 // start: a pavement down town, the car at the kerb
 const E=W.edges[down[Math.floor(r()*down.length)]],q0=R.pathAt(E.path,E.path.len/2),lp=R.nearestLanePoint(W,q0.x+q0.dz*3,q0.z-q0.dx*3,{noHwy:true});S.car=R.newCar("suv",lp.x,lp.z,lp.yaw);
 const sd=W.sideH.query(lp.x-50,lp.z-50,lp.x+50,lp.z+50,[],-99).sort((a,b)=>{const f=q=>{const p=R.pathAt(q.path,q.path.len/2);return hyp(p.x-lp.x,p.z-lp.z);};return f(a)-f(b);})[0],w0=R.pathAt(sd.path,sd.path.len/2);
 S.walk=R.newWalker(w0.x,w0.z,0);S.cy=0;camera();g=G.make({n:1+seed%4===1?4:1+seed%4,on:0,door:"out"});if(seed===1)g.n=4;
 for(let i=0;i<60;i++)R.trafficStep(S.TR,W,dt,{player:S.car,walker:S.walk});G.call(g,ctx());ok(g.a.length===g.n&&g.mode==="foot","seed "+seed+": called, "+g.n+" come",g.a.length);
 const total=MIN*60;let loop=0;while(S.t<total){loop++;
  stroll(Math.min(70,total*0.12));
  // to the car and in
  {const L=R.nearestLanePoint(W,S.walk.x,S.walk.z,{noHwy:true});R.trafficClear(S.TR,W,L.x,L.z,30);Object.assign(S.car,{x:L.x,z:L.z,yaw:L.yaw,v:0,pin:null,rev:false,stuck:false});walkTo(L.x+Math.cos(L.yaw)*-2.3,L.z+Math.sin(L.yaw)*2.3,true,25);const d=hyp(S.walk.x-S.car.x,S.walk.z-S.car.z);if(d>4.5){S.walk.x=S.car.x-Math.cos(S.car.yaw)*2.4;S.walk.z=S.car.z+Math.sin(S.car.yaw)*2.4;}S.mode="drive";S.car.v=0;S.cy=S.car.yaw;}
  wait(1.5);const far=(d0)=>{let b=null;for(let i=0;i<60;i++){const e=down[Math.floor(r()*down.length)],q=R.pathAt(W.edges[e].path,W.edges[e].path.len*0.4),d=hyp(q.x-S.car.x,q.z-S.car.z);if(!b||Math.abs(d-d0)<Math.abs(b[2]-d0))b=[q.x,q.z,d];}return b;};
  let p=far(260);drive(p[0],p[1],6,60);const out1=g.a.filter(a=>a.st==="on").length;T.crawl=(T.crawl||0)+(out1===g.n?1:0);
  p=far(700);drive(p[0],p[1],35,55);wait(6.5);T.out+=g.a.filter(a=>a.st==="on").length===g.n?1:0;T.tr=(T.tr||0)+1;
  // back ten metres
  {const x=S.car.x,z=S.car.z;let k=0;while(hyp(S.car.x-x,S.car.z-z)<10&&k++<600)step({gas:0,brake:S.car.v>0.1?1:0,rev:1,hold:1,easy:1,steer:0.15});}wait(3);
  drive(...far(300).slice(0,2),loop%2?18:6,25);wait(4);
  // out, on both sides
  for(let i=0;i<2;i++){const s=[Math.cos(S.car.yaw),-Math.sin(S.car.yaw)],sg=i?1:-1,sp=R.RW_CARS[S.car.id];const x=S.car.x+s[0]*sg*(sp.w/2+1.6),z=S.car.z+s[1]*sg*(sp.w/2+1.6);if(R.blockedAt(W,x,z,0.35))continue;for(const a of g.a)if(a.st==="on"&&hyp(a.x-x,a.z-z)<0.6)c.exit++;S.walk=R.newWalker(x,z,S.car.yaw);S.car.v=0;S.mode="walk";wait(3);if(hyp(S.walk.x-S.car.x,S.walk.z-S.car.z)>4.5)c.refuse++;S.mode="drive";wait(1);}
  {const s=[Math.cos(S.car.yaw),-Math.sin(S.car.yaw)],sp=R.RW_CARS[S.car.id];S.walk=R.newWalker(S.car.x-s[0]*(sp.w/2+1.6),S.car.z-s[1]*(sp.w/2+1.6),S.car.yaw);S.mode="walk";}end=null;wait(2);
  if(W.home){// into the house by the front path and out again, waiting outside / coming in
   const H=W2.HOME,P=H.path.map(q=>[H.x+q[0],H.z+q[1]]);g.door=loop%2?"out":"in";tele(P[0][0],P[0][1],Math.PI/2);wait(1.5);for(const q of P.slice(1))walkTo(q[0],q[1],false,30);let q=P[P.length-1];walkTo(q[0]+4,q[1],false,10);walkTo(q[0]+6,q[1]-2,false,8);wait(5);
   const inH=W.home.inside(S.walk.x,S.walk.z);if(inH&&g.door==="out"){const o=g.a.filter(a=>!W.home.inside(a.x,a.z)).length,d=g.doorAt;c.posts+=g.posts&&o===g.a.length?0:1;if(DBG&&(!g.posts||o<g.a.length))console.log("posts",S.t.toFixed(0),o,g.posts);for(const a of g.a)if(d){const la=Math.abs((a.x-d[0])*d[3]-(a.z-d[1])*d[2]),al=(a.x-d[0])*d[2]+(a.z-d[1])*d[3];if(la<1.0&&al<2.5&&al>-0.5)c.door=(c.door||0)+1;}T.wait=(T.wait||0)+1;}
   else if(inH){const o=g.a.filter(a=>W.home.inside(a.x,a.z)).length;T.came=(T.came||0)+1;T.cameN=(T.cameN||0)+(o===g.n?1:0);if(DBG&&o<g.n)console.log("came in",o,"of",g.n,g.a.map(a=>[a.x-H.x|0,a.z-H.z|0,a.stk.toFixed(1)]));}
   for(const q of P.slice().reverse())walkTo(q[0],q[1],false,30);wait(3);const w=down[Math.floor(r()*down.length)],ss=W.sideH.query(...(e=>{const p=R.pathAt(e.path,e.path.len/2);return[p.x-40,p.z-40,p.x+40,p.z+40];})(W.edges[w]),[],-1000-loop)[0],pp=R.pathAt(ss.path,ss.path.len/2);tele(pp.x,pp.z,0);wait(1);}}
 const nn=g.n;G.dismiss(g,ctx());ok(g.on===0,"sent away");for(let i=0;i<50*60&&g.mode!=="off";i++)step({mx:Math.sin(i/500),mz:Math.cos(i/500)});ok(g.mode==="off"&&!g.a.length&&!g.car,"seed "+seed+": all gone after sending away",[g.mode,g.a.length,!!g.car]);
 console.log("seed",seed,"guards",nn,"|",Object.entries(c).map(([k,v])=>k+" "+v).join(", "),"| boarded",g.log.board,"alighted",g.log.alight,"stepped aside",g.log.moved,"longest stuck",mx.stk.toFixed(1)+"s","short cuts",g.log.short||0,"walk-ins",g.log.far,"| time",Object.entries(T).map(([k,v])=>k+" "+Math.round(v)).join(" "));
 const names={solid:"never inside a wall",box:"never touching his car",ped:"never against a passer-by",me:"never against him",exit:"never where he gets out",refuse:"getting in is never refused",jump:"nobody jumps in view",carhit:"their car never drives into his, never deep inside it",left:"nobody left behind in view",flap:"no in-and-out-again",nan:"no broken numbers",posts:"waiting outside means outside",door:"never in the doorway"};for(const k in names)ok(!c[k],"seed "+seed+": "+names[k],c[k]);
 ok(g.log.board>0&&g.log.alight>0,"seed "+seed+": they got in and out");ok(T.out/T.tr>0.6,"seed "+seed+": beside the car again soon after it stops",[T.out,T.tr]);}
for(let s=1;s<=SEEDS;s++)sim(s);
console.log(bad?"FAILED "+bad:"ALL OK "+n);process.exit(bad?1:0);
