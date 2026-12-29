// test_gp_rwmodes.js - job 1227-0049: Street / Sport / Track. Runs the REAL sim on the REAL map (buildings and street things left out, so only the road counts).
// usage: node test_gp_rwmodes.js
const M=require("./assets/realworld/rw_map.js"),R=require("./assets/realworld/rw_sim.js");
const W=R.world({...M,districts:M.districts.map(q=>({...q,blds:[]})),statics:[]}),dt=1/60,mph=v=>v*R.MPH;
let fails=0,passes=0;const ok=(c,msg,v)=>{if(c)passes++;else{fails++;console.log("FAIL "+msg+(v!==undefined?" :: "+JSON.stringify(v).slice(0,300):""));}};
const inp=(mode,dh=2)=>({easy:1,feel:0,help:0,hold:1,aid:null,brake:0,rev:0,steer:0,gas:1,dh,real:1,mode,hw:1,str:1});
const spec=R.RW_CARS.falcon;
for(const k of["street","art","hwy"]){ok(R.capMph(spec,"street",k)===(k==="hwy"?200:135),"Street: 135 on every street, 200 on the Ring Road, "+k,R.capMph(spec,"street",k));
 ok(R.capMph(spec,"sport",k)===(k==="hwy"?230:150)&&R.capMph(spec,"sport",k)>=R.capMph(spec,"street",k),"Sport: 150 and 230, never slower than Street, "+k,R.capMph(spec,"sport",k));
 ok(R.capMph(spec,"track",k)===(k==="hwy"?Math.round(spec.top*1.15):150),"Track: full speed on the Ring Road only, "+k,R.capMph(spec,"track",k));}
const on=(cls,mode,v0)=>{const lp=R.nearestLanePoint(W,cls==="hwy"?-1000:0,cls==="hwy"?-1185:0,cls==="hwy"?{yaw:Math.PI/2,cls}:{cls}),c=R.newCar("falcon",lp.x,lp.z,lp.yaw);c.v=R.ms(v0||0);return c;};
const drive=(c,mode,sec,carry)=>{let max=0,worst=0;const X=c.x,Z=c.z,Y=c.yaw;for(let t=0;t<sec;t+=dt){const v=c.v;R.carStep(W,c,inp(mode,carry?0:2),dt);if(carry){c.x=X;c.z=Z;c.yaw=Y;}worst=Math.max(worst,(v-c.v)/dt);max=Math.max(max,mph(c.v));W.ev=[];}return{max,worst};};
// speed on the Ring Road
const top={};for(const m of["street","sport","track"]){const c=on("hwy",m),r=drive(c,m,30,1);top[m]=Math.round(r.max);}
ok(top.street>=199&&top.street<=201,"Ring Road, Street: 200",top);ok(top.sport>=229&&top.sport<=231,"Ring Road, Sport: 230",top);ok(top.track>=300,"Ring Road, Track: the car's own speed",top);
// job 1229-1518: every street in the city runs 135 in the everyday mode, and it gets there with a hard shove
{const inS=(id,v)=>R.capMph(R.RW_CARS[id],v,"street"),ids=R.RW_CAR_ORDER.slice(0,6);for(const id of ids)ok(inS(id,"street")>=134.5&&inS(id,"sport")>=inS(id,"street"),"side street top: "+id,[inS(id,"street"),inS(id,"sport")]);
 for(const id of ids)for(const m of["street","sport"])for(const cls of["street","art"]){const c=on(cls,m),X=c.x,Z=c.z,Y=c.yaw;c.id=c.id;const q=R.newCar(id,X,Z,Y);let t60=null,t135=null;for(let i=1;i<=60*12;i++){R.carStep(W,q,inp(m,0),dt);q.x=X;q.z=Z;q.yaw=Y;const v=mph(q.v);if(t60===null&&v>=60)t60=i/60;if(t135===null&&v>=134.5)t135=i/60;}W.ev=[];
  ok(t60!==null&&t60<=2.3,id+" "+m+" "+cls+": 0 to 60 in about 2 s",t60);ok(t135!==null&&t135<=6,id+" "+m+" "+cls+": reaches 135",t135);}
 // the traffic keeps its own speeds
 ok(R.LIMIT.street===25&&R.LIMIT.art===35&&R.LIMIT.hwy===70,"the signs, and so the traffic, are as they were",R.LIMIT);}
// leaving the Ring Road at speed in Track: the car eases down, it is not snatched
{const c=on("art","track",180),r=drive(c,"track",4);ok(r.worst<6,"leaving the Ring Road: slowing stays gentle (m/s2)",r.worst.toFixed(1));ok(mph(c.v)<180&&mph(c.v)>85,"and it is on its way down",Math.round(mph(c.v)));}
// switching down on the move is gentle too
{const c=on("hwy","track",200),r=drive(c,"street",3);ok(r.worst<6,"Track to Street at 200: gentle",r.worst.toFixed(1));}
// the over-the-limit note: quiet (ok) at what the mode allows, said above it
for(const[m,v,want]of[["street",200,"none"],["sport",230,"quiet"],["track",250,"quiet"],["street",250,"loud"],["sport",280,"loud"]]){const c=on("hwy",m,v),ev=[],L=R.lifeInit(W);for(let t=0;t<6;t+=dt){R.carStep(W,c,inp(m,0),dt);R.lifeStep(W,L,c,dt,true);for(const e of W.ev)if(e.k==="speed")ev.push({...e,mph:Math.round(mph(c.v))});W.ev=[];}
 const got=!ev.length?"none":ev.every(e=>e.ok)?"quiet":"loud";ok(got===want,m+" at "+v+" on a 70 road: note "+want,[got,ev.slice(0,2)]);}
console.log(passes+" passed, "+fails+" failed",JSON.stringify(top));process.exit(fails?1:0);
