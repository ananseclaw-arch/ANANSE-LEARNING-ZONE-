// test_gp_rwpeople.js - job 1224-1834: the people of Fable City. Runs the REAL rules (rw_folk.js + rw_sim.js) on the REAL map with lights and traffic.
// usage: node test_gp_rwpeople.js [minutes=10]
const M=require("./assets/realworld/rw_map.js"),R=require("./assets/realworld/rw_sim.js"),F=require("./assets/realworld/rw_folk.js");
if(process.env.RWQ){const Q=require("./assets/realworld/rw_quest_sim.js"),w0=R.world;R.world=(m,o)=>{const w=w0(m,Object.assign({wash:1},o));if(!o||o.life!==false)Q.world(w);return w;};}
const W=R.world(M),dt=1/60,ms=R.ms;let fails=0,passes=0;function ok(c,m,v){if(c)passes++;else{fails++;console.log("FAIL "+m+(v!==undefined?" :: "+JSON.stringify(v).slice(0,400):""));}}
const N=F.net(W);console.log("  pavement: sides",W.side.length,"corners",N.corners,"crossings",N.crossings,"dead ends",N.ends.filter(e=>!e.links.length).length);ok(N.crossings>30&&N.corners>60,"the pavements are joined up",[N.crossings,N.corners]);
/* the long run: parked player's car, then a slow drive; lights + traffic; the player on foot walks through the crowd for a third of it */
const MIN=+(process.argv[2]||10);
{const PL=[[5.55,-60],[-820,130],[0,-300],[300,130],[0,300],[-400,130]],st={wall:0,car:0,each:0,snap:0,spin:0,acc:0,road:0,red:0,n:0,minP:1e9,minC:1e9,maxTurn:0,spd:[],states:{},clone:0,clone4:0,walkwall:0};
 for(let k=0;k<PL.length;k++){W.t=k*7;const lp=R.nearestLanePoint(W,PL[k][0],PL[k][1]),c=R.newCar("falcon",lp.x,lp.z,lp.yaw),TR=R.trafficInit(W,{seed:k+3,n:36}),PD=F.init(W,{seed:k+5,n:22});const foot=k%3===2,wk=foot?R.newWalker(lp.x+Math.cos(lp.yaw)*-7,lp.z+Math.sin(lp.yaw)*7,lp.yaw):null;const prev=new Map();
  for(let i=0;i<60*60*MIN/PL.length;i++){W.t+=dt;if(wk){R.walkerStep(W,wk,{mx:Math.sin(i/900),mz:Math.cos(i/900),run:i%1800>1500},dt,{cars:[{x:c.x,z:c.z,yaw:c.yaw,len:4.5,w:2}].concat(TR.cars)});}
   R.trafficStep(TR,W,dt,{player:{x:c.x,z:c.z,yaw:c.yaw,v:0},walker:wk});
   F.step(PD,W,dt,{car:foot?null:c,parked:foot?c:null,cx:wk?wk.x:c.x,cz:wk?wk.z:c.z,cars:TR.cars,walker:wk});
   for(const p of PD.list){st.n++;st.states[p.st]=(st.states[p.st]||0)+1;const o=prev.get(p.id);
    if(p.st!=="sit"){const w=R.pushOut(W,p.x,p.z,0.2);if(Math.hypot(w.px,w.pz)>0.04)st.wall++;}
    for(const v of TR.cars){if(Math.abs(v.x-p.x)>9||Math.abs(v.z-p.z)>9)continue;const d=R.boxDist(v.x,v.z,v.yaw,v.len/2,v.w/2,p.x,p.z);st.minC=Math.min(st.minC,d);if(d<=0.02)st.car++;}
    for(const q of PD.list)if(q.id>p.id){const d=Math.hypot(q.x-p.x,q.z-p.z);st.minP=Math.min(st.minP,d);if(d<0.36)st.each++;if(q.m===p.m&&d<12)st.clone++;if(q.m===p.m&&d<4)st.clone4++;}
    if(R.surfaceAt(W,p.x,p.z)==="road"&&p.st!=="cross"&&p.dodge<=0)st.road++;
    if(o){const mv=Math.hypot(p.x-o.x,p.z-o.z);if(mv/dt>3.4&&p.dodge<=0&&PD.dodges===0){st.snap++;if(st.snap<6)console.log('snap',k,i,p.id,p.st,mv/dt,p.x-o.x,p.z-o.z,o.st,wk&&Math.hypot(wk.x-p.x,wk.z-p.z),p.sit);}const tr=Math.abs(R.angWrap(p.yaw-o.yaw))/dt;if(p.dodge<=0){st.maxTurn=Math.max(st.maxTurn,tr);if(tr>4)st.spin++;}}
    prev.set(p.id,{x:p.x,z:p.z,yaw:p.yaw,st:p.st});if(p.st==="walk"&&p.real>0.9)st.spd.push(p.real);}}
  console.log("   place",k,"crossed",PD.crossed,"waited",PD.waited,"held",PD.held||0,"chats",PD.chats,"sits",PD.sits,"moved aside for a car",PD.pushes,"cleared",PD.clear||0,"people",PD.list.length,"made",PD.id-1);st.cr=(st.cr||0)+PD.crossed;st.clear=(st.clear||0)+(PD.clear||0);}
 st.spd.sort((a,b)=>a-b);const q=f=>st.spd[Math.floor(f*(st.spd.length-1))];const T=st.n;for(const s in st.states)st.states[s]=+(st.states[s]/T*100).toFixed(1);st.speed=[q(0.1),q(0.5),q(0.9)].map(v=>+v.toFixed(2));delete st.spd;console.log("  ",JSON.stringify(st));
 ok(st.wall===0,"nobody inside a wall, tree or lamp post",st.wall);ok(st.car===0,"nobody inside a car",st.car);ok(st.each/T<0.0001,"nobody inside somebody else",st.each);ok(st.snap===0,"no jumps",st.snap);ok(st.spin===0,"no spinning",[st.spin,st.maxTurn]);ok(st.road/T<0.002,"on the road only at crossings",st.road/T);ok(st.cr>=MIN,"people do cross",st.cr);ok(st.speed[0]>=1.1&&st.speed[2]<=1.55,"everyday walking speed",st.speed);ok(st.clone/T<0.003,"no two alike near each other (12 m)",st.clone/T);ok(st.clone4/T<0.001,"two alike side by side (4 m): less than 0.1% of the time",st.clone4/T);
 for(const s of["walk","stand","chat","sit","wait","cross"])ok(st.states[s]>0.2,"seen: "+s,st.states[s]);}
/* the car on the pavement: the old rule, unchanged - nobody is ever touched */
{const PD=F.init(W,{n:24,seed:3}),r=R.rng(5);let min=1e9;for(const v of[20,60,150])for(let t=0;t<60;t++){const sd=W.side[Math.floor(r()*W.side.length)];if(sd.path.len<80)continue;const p=R.pathAt(sd.path,5),c=R.newCar(R.RW_CAR_ORDER[t%6],p.x,p.z,Math.atan2(p.dx,p.dz));c.v=ms(v);PD.list.slice().forEach(q=>F.drop(PD,q));
  for(let k=0;k<12;k++){const q=R.pathAt(sd.path,10+k*5);PD.list.push({side:sd,s:10+k*5,dir:k%2?1:-1,v:1.2,x:q.x,z:q.z,yaw:0,dodge:0,dx:0,dz:0,wave:0,kind:0,ph:0});}
  for(let i=0;i<180;i++){R.carStep(W,c,{gas:1,steer:Math.sin(i/30)*0.2},dt);F.step(PD,W,dt,{car:c,cx:c.x,cz:c.z,cars:[]});const s=R.RW_CARS[c.id];for(const q of PD.list)min=Math.min(min,R.boxDist(c.x,c.z,c.yaw,s.len/2,s.w/2,q.x,q.z));}}
 ok(min>0.05,"driving along pavements at 20/60/150 mph: nobody is ever touched",min);console.log("   nearest anyone came",min.toFixed(2),"m; jumped clear",PD.dodges,"out of the way",PD.clear||0);}
console.log(passes+" passed, "+fails+" failed");process.exit(fails?1:0);
