// test_gp_rwdrift.js - job 1229-0928: the car drifts by itself (no button): DRIVE held, fast, and a quick firm turn. The slide layer in rw_sim.js,
// then the score, the drift lot and the save (tools/realworld/drift_more.js). Node only.
const D=__dirname+"/assets/realworld/",M=require(D+"rw_map.js"),R=require(D+"rw_sim.js"),fs=require("fs"),dt=1/60;let n=0,bad=0;
const ok=(c,m,v)=>{n++;if(!c){bad++;if(bad<40)console.log("FAIL "+m+(v!==undefined?" :: "+JSON.stringify(v).slice(0,300):""));}};
const open=()=>{const W=R.world({...M,districts:M.districts.map(d=>({...d,blds:[]})),statics:[]},{life:false});W.yard=()=>"road";W.sh.m.clear();if(W.fh)W.fh.m.clear();W.lh.m.clear();W.wall=[-1e6,-1e6,1e6,1e6];W.nodes=[];return W;};
const I=o=>Object.assign({easy:1,feel:1,hold:1,real:1,mode:"track",gas:1,brake:0,rev:0,steer:0,dh:0,hw:0,str:0,aid:null,dhk:0.5,ad:1},o),W=open(),MPH=R.MPH,DEG=180/Math.PI;
/* f(t,car) -> inputs. hold: keep this speed (mph) until a slide starts */
const run=(o,f,sec,h=0.5)=>{const c=R.newCar(o.id||"falcon",5000,5000,0),v=R.ms(o.mph==null?45:o.mph);c.v=v;const r={c,mx:0,on:0,first:null,end:null,jump:0};let pb=0,py=0;
  for(let i=0;i<sec*60;i++){const t=i*dt,q=f(t,c);if(o.hold&&!c.slN)c.v=v;c.ck="hwy";c.cT=1;R.carStep(o.W||W,c,I(Object.assign({dhk:h,str:h},q)),dt);const b=c.sl?c.sl.b:0;r.jump=Math.max(r.jump,Math.abs(b-pb),Math.abs(R.angWrap(c.yaw-py)));pb=b;py=c.yaw;
    if(c.sl){r.on++;r.mx=Math.max(r.mx,Math.abs(b));if(r.first==null){r.first=t;r.sg=Math.sign(b);}}else if(r.first!=null&&r.end==null)r.end=t;}return r;};
/* arrows: full on at once. wheel: the hand turns it from straight to full in about a quarter second */
const flick=(how,side=1,on=0.3,off=1.9)=>{let w=0;return t=>{const to=t>on&&t<off?side:0;w=how==="wheel"?w+Math.max(-4*dt,Math.min(4*dt,to-w)):to;return{steer:w};};};
for(const id of R.RW_CAR_ORDER)for(const m of[40,50,80,110,160,240])for(const h of[0,0.5,0.75,1])for(const how of["arrows","wheel"]){const r=run({id,mph:m,hold:1},flick(how),7,h),k=[id,m,h,how];
  ok(r.c.slN===1&&r.mx*DEG>18,"a quick firm turn slides",[k,r.c.slN,r.mx*DEG]);ok(r.mx*DEG<52,"the angle is capped: no spin",[k,r.mx*DEG]);ok(r.end!=null&&r.end-1.9<1.8&&r.c.slLast.why==="caught"&&!r.c.slLast.spin,"and it straightens by itself",[k,r.end,r.c.slLast]);
  ok(r.jump<0.07,"no snap at the start or the end (rad in one frame)",[k,r.jump]);ok(r.first>0.55&&r.first<1.1,"it starts a moment after the turn",[k,r.first]);}
for(const h of[0,0.75,1])for(const how of["arrows","wheel"])for(const m of[10,20,30,35,37])ok(!run({mph:m,hold:1},flick(how),4,h).c.slN,"under 38 mph: never",[m,h,how]);
/* what must not slide */
for(const m of[40,60,90,130,200])for(const h of[0,0.75,1]){const k=[m,h];
  ok(!run({mph:m},t=>({steer:t>0.3&&t<3?0.6:0}),4,h).c.slN,"a gentle turn",k);
  ok(!run({mph:m},t=>({steer:t>0.3&&t<0.55?1:t>0.8&&t<1.05?-1:0}),4,h).c.slN,"a lane change with the arrows",k);
  ok(!run({mph:m},t=>({steer:t>0.3&&t<0.5?1:t>0.9&&t<1.1?1:t>1.5&&t<1.7?1:0}),4,h).c.slN,"taps through a bend",k);
  ok(!run({mph:m},t=>({steer:Math.min(1,Math.max(0,(t-0.3)/1.8))}),4,h).c.slN,"the wheel turned slowly all the way",k);
  ok(!run({mph:m},t=>({gas:0,steer:t>0.3?1:0}),3,h).c.slN,"not without DRIVE",k);
  ok(!run({mph:m},t=>({gas:0,brake:1,steer:t>0.3?1:0}),3,h).c.slN,"not while braking",k);
  ok(!run({mph:m},t=>({ad:0,steer:t>0.3?1:0}),3,h).c.slN,"switched off",k);}
{const r=run({mph:0},t=>({gas:0,steer:1}),5);ok(!r.c.slN&&Math.hypot(r.c.x-5000,r.c.z-5000)===0,"the car never moves off without DRIVE",[r.c.x,r.c.z]);}
{const r=run({mph:-10},t=>({gas:0,rev:1,steer:1}),3);ok(!r.c.slN&&r.c.v<0,"never in reverse");}
{R.BIKES.length||require(D+"rw_more_sim.js").on(()=>1);for(const id of R.BIKES)ok(!run({id,mph:70},flick("arrows"),4).c.slN,"never on a bike",id);}
/* one flick = one slide, three flicks = three, left then right swaps sides inside the slide */
{const r=run({mph:60},t=>({steer:t>0.3?1:0}),9);ok(r.c.slN===1&&r.first!=null,"held and held, it starts once",r.c.slN);
 ok(run({mph:60},t=>({steer:t%4>0.3&&t%4<1.6?1:0}),12).c.slN===3,"three turns, three slides");
 let sides=new Set();const q=run({mph:70},(t,c)=>{if(c.sl&&Math.abs(c.sl.b)>0.15)sides.add(Math.sign(c.sl.b));return{steer:t>0.3&&t<1.5?1:t>=1.5&&t<2.9?-1:0};},6);ok(sides.size===2&&q.c.slN===2&&q.jump<0.07,"a flick the other way swings it over, smoothly",[sides.size,q.c.slN,q.jump]);}
/* the side: the nose turns in where he steers */
for(const s of[1,-1]){const r=run({mph:50},flick("arrows",s),1.6);ok(r.c.sl&&Math.sign(r.c.sl.b)===s&&r.c.yaw*s>0,"the nose turns in on the side he steers",[s,r.sg,r.c.yaw]);}
/* easing off or steering back straightens; speed is mostly kept */
{const t1=run({mph:60},flick("arrows",1,0.3,1.6),6),t2=run({mph:60},t=>({steer:t>0.3&&t<1.6?1:t>=1.6&&t<2?-0.6:0}),6);ok(t2.end<=t1.end+0.05,"steering back is no slower than easing off",[t1.end,t2.end]);
 for(const m of[45,80,140])for(const h of[0,0.75,1]){const a=run({mph:m},flick("arrows"),4,h),b=run({mph:m},t=>({ad:0,steer:t>0.3&&t<1.9?1:0}),4,h);ok(a.c.v>b.c.v*0.82,"most of the speed is kept through the slide",[m,h,a.c.v*MPH,b.c.v*MPH]);}}
for(const h of[0,0.5,1]){const r=run({mph:80},t=>({steer:1}),12,h);ok(!r.c.sl||r.mx*DEG<52,"held 12 s",[r.mx*DEG,r.c.v]);ok(Number.isFinite(r.c.x+r.c.yaw),"numbers");}
/* wild hands, any frame rate: never a spin */
{const q=R.rng(4);let o={},worst=0,spins=0;for(let k=0;k<60;k++){const r=run({mph:30+q()*220,id:R.RW_CAR_ORDER[k%6]},t=>{if(q()<0.06)o={steer:q()<0.6?(q()<0.5?-1:1):q()*2-1,gas:q()<.8?1:0,brake:q()<.1?1:0,rev:q()<.06?1:0};return o;},20,q());worst=Math.max(worst,r.mx*DEG);spins+=r.c.slLast&&r.c.slLast.spin?1:0;ok(Number.isFinite(r.c.x+r.c.yaw+r.c.v),"wild hands: numbers");}
 ok(worst<60&&!spins,"wild hands: no spin",[worst,spins]);}
{const f=H=>{const c=R.newCar("falcon",5000,5000,0);c.v=R.ms(60);for(let i=0;i<3*H;i++){const t=i/H;c.ck="hwy";c.cT=1;R.carStep(W,c,I({steer:t<1.6?1:0}),1/H);}return[c.x,c.z,c.slN];},a=f(30),b=f(60),c=f(120);ok(a[2]===1&&b[2]===1&&c[2]===1&&Math.hypot(a[0]-c[0],a[1]-c[1])<4&&Math.hypot(b[0]-c[0],b[1]-c[1])<2.5,"the same slide at 30, 60 and 120 frames",[a,b,c]);}
/* in the real city: walls, bends, ramp, teleport, traffic. BASE: the same hard turn at the same spots with the slide switched off */
const Q=require(D+"rw_quest_sim.js"),C=R.world(M,{wash:1});Q.world(C);
{let hits=0,base=0,jump=0,snap=0,nan=0,slid=0,why={};const r=R.rng(12),L=C.lanes.filter(l=>!l.closed&&l.path.len>80);
 for(let k=0;k<500;k++){const l=L[Math.floor(r()*L.length)],p=R.pathAt(l.path,l.path.len*(0.2+r()*0.5)),c=R.newCar(R.RW_CAR_ORDER[k%6],p.x,p.z,Math.atan2(p.dx,p.dz));c.v=R.ms(36+r()*40);c.slv=c.v;c.ck=l.cls;const h=[0,.5,.75,1][k%4],s=r()<.5?1:-1,T=0.8+r()*1.5;let py=c.yaw,px=c.x,pz=c.z;
  for(let i=0;i<360;i++){const t=i*dt,a=!!c.sl;R.carStep(C,c,I({dhk:h,str:h,dh:h>=.75?2:h?1:0,hw:h*2,steer:t>0.1&&t<T?s:0}),dt);const dy=Math.abs(R.angWrap(c.yaw-py));if((a||c.sl)&&dy>0.2)snap++;if(Math.hypot(c.x-px,c.z-pz)>4)jump++;py=c.yaw;px=c.x;pz=c.z;if(![c.x,c.z,c.yaw,c.v].every(Number.isFinite))nan++;}
  {const d=R.newCar(R.RW_CAR_ORDER[k%6],p.x,p.z,Math.atan2(p.dx,p.dz));d.v=R.ms(36+((k*7)%40));d.v=c.slv||d.v;d.ck=l.cls;for(let i=0;i<360;i++){const t=i*dt;R.carStep(C,d,I({ad:0,dhk:h,str:h,dh:h>=.75?2:h?1:0,hw:h*2,steer:t>0.1&&t<T?s:0}),dt);}if(d.dmg.n)base++;}if(c.slN){slid++;why[c.slLast&&c.slLast.why]=(why[c.slLast&&c.slLast.why]||0)+1;}if(c.dmg.n)hits++;}
 ok(slid>250,"slides happen on real streets",[slid,why]);ok(why.caught>100,"plenty are caught",why);console.log("    hard turns mid-block: with a scuff",hits,"sliding,",base,"without the slide; ended",JSON.stringify(why));
ok(snap===0,"the nose never snaps round",snap);ok(jump===0,"the car never jumps",jump);ok(!nan,"numbers in the city");}
/* at a junction: a flick towards a side street gets him round it more often than turning without the slide */
{const r=R.rng(12),L=C.lanes.filter(l=>!l.closed&&l.path.len>90&&l.cls!=="hwy"&&R.exitsOf(C,l).some(x=>x.turn!=="s")),made=[0,0],scuff=[0,0];
 for(let k=0;k<200;k++){const l=L[Math.floor(r()*L.length)],X=R.exitsOf(C,l).filter(x=>x.turn!=="s"),o=X[Math.floor(r()*X.length)],h=[0,.5,.75,1][k%4],side=o.turn==="r"?-1:1,v=36+r()*30,d0=20+r()*40,p=R.pathAt(l.path,Math.max(5,l.path.len-d0-25)),y0=Math.atan2(p.dx,p.dz),end=R.pathAt(l.path,l.path.len);
  for(const ad of[1,0]){const c=R.newCar(R.RW_CAR_ORDER[k%6],p.x,p.z,y0);c.v=R.ms(v);c.ck=l.cls;let done=0;for(let i=0;i<360;i++){const dist=(end.x-c.x)*p.dx+(end.z-c.z)*p.dz;if(Math.abs(R.angWrap((c.sl?c.yaw-c.sl.b:c.yaw)-y0))>1.25)done=1;R.carStep(C,c,I({mode:"street",ad,dhk:h,str:h,dh:h>=.75?2:h?1:0,hw:h*2,steer:!done&&dist<d0-10?side:0}),dt);}made[ad?0:1]+=done;if(c.dmg.n)scuff[ad?0:1]++;}}
 ok(made[0]>made[1]*2&&scuff[0]<=scuff[1]*1.3,"a side street at speed is easier with the slide",[made,scuff]);console.log("    200 side-street turns: made sliding",made[0],"without",made[1],"; with a scuff",scuff[0],"and",scuff[1]);}
/* following a real bend with the arrows held is steering, not a drift */
{let tried=0,drifted=0;const r=R.rng(3);for(const l of C.lanes){if(l.closed||l.path.len<120)continue;for(let s=10;s<l.path.len-90;s+=30){const a=R.pathAt(l.path,s),b=R.pathAt(l.path,s+50),turn=R.angWrap(Math.atan2(b.dx,b.dz)-Math.atan2(a.dx,a.dz));if(Math.abs(turn)<0.09||Math.abs(turn)>0.9)continue;const c=R.newCar("falcon",a.x,a.z,Math.atan2(a.dx,a.dz));c.v=R.ms(55);c.ck=l.cls;for(let i=0;i<30;i++)R.carStep(C,c,I({steer:Math.sign(turn)}),dt);tried++;if(c.slN)drifted++;break;}}
 ok(tried>10&&drifted===0,"following a bend does not drift",[tried,drifted]);}
{const c=R.newCar("falcon",0,-860,0);c.v=25;c.ck="hwy";for(let i=0;i<40;i++){c.cT=1;R.carStep(C,c,I({steer:1}),dt);}ok(!!c.sl,"sliding on the Ring Road");c.x+=300;R.carStep(C,c,I({}),dt);ok(!c.sl,"put somewhere else: no slide left");}
for(const q of C.ramps||[]){const c=R.newCar("falcon",q.x-q.sx*30,q.z-q.cz*30,Math.atan2(q.sx,q.cz));c.v=22;let b1=0;for(let i=0;i<240;i++){R.carStep(C,c,I({gas:1,steer:i>20&&i<60?1:0}),dt);if(c.air&&c.sl)b1++;}ok(!b1,"no slide in the air",q.id);}
{let e=0;for(let k=0;k<60;k++){const TR=R.trafficInit(C,{seed:k+1,n:36});for(let i=0;i<60;i++)R.trafficStep(TR,C,dt,{player:{x:0,z:0,yaw:0,v:0}});const t=TR.cars[k%TR.cars.length]||{x:0,z:0},c=R.newCar("falcon",t.x-24,t.z-3+k%6,Math.PI/2);c.v=22;for(let i=0;i<200;i++){R.carStep(C,c,I({steer:i>5&&i<90?1:0,aid:TR,tr:TR}),dt);R.carVsTraffic(C,c,TR,dt);R.trafficStep(TR,C,dt,{player:c});if(!Number.isFinite(c.x+c.v))e++;}}ok(!e,"into traffic sideways: numbers");}
if(fs.existsSync(D+"rw_drift_sim.js"))require("./tools/realworld/drift_more.js")({R,M,ok,dt,D});
console.log(bad?bad+" FAILED of "+n:"ALL OK "+n);process.exit(bad?1:0);
