/* ---------- everyday driving (job 1223-0935): garage + petrol stations, speed limits, red lights, fuel, weather grip, roadworks, potholes, parking ---------- */
const LIMIT={street:25,art:35,hwy:70};
/* service yards: [kind, id, name, edge, side, metres along the edge]. Placed on empty plazas behind the pavement; nothing about the map file changes. */
const YARDS=[["garage","garage","Garage",53,1,91],["fuel","fuel1","Petrol station",11,-1,37],["fuel","fuel2","Petrol station",162,1,94],["garage","garage2","Garage",105,-1,37]];
const WORKS=[[52,1,60],[13,-1,55]];   // edge, direction, metres: the kerb lane is closed for 34 m
function rmStatic(W,o){W.statics.splice(W.statics.indexOf(o),1);for(const a of W.sh.m.values()){const i=a.indexOf(o);if(i>=0)a.splice(i,1);}}
function lifeWorld(W){W.softs=[];W.fh=new Hash(16);W.knocked=[];W.knockV=0;W.svc=[];W.extraF=[];W.reserve=[];W.works=[];W.holes=[];W.closed=[];W.bays=[];W.ev=[];W.wet=0;
  if(!W.furn.length)return;
  const at=(E,s,side)=>{const q=pathAt(E.path,s);return{x:q.x,z:q.z,dx:q.dx,dz:q.dz,nx:-q.dz*side,nz:q.dx*side,yaw:Math.atan2(q.dx,q.dz)};};
  // yards
  for(const[kind,id,name,ei,side,s]of YARDS){const E=W.edges[ei];if(!E)continue;const q=at(E,s,side),o0=E.hw+E.sw,P=(a,d)=>[q.x+q.dx*a+q.nx*(o0+d),q.z+q.dz*a+q.nz*(o0+d)];
    // the kerb in front stays open: trees, lamps and bins there are left out
    const inY=(x,z,m)=>{const dx=x-q.x,dz=z-q.z,a=dx*q.dx+dz*q.dz,d=dx*q.nx+dz*q.nz-o0;return Math.abs(a)<10+m&&d>-E.sw-0.3-m&&d<14+m;};
    for(const o of W.statics.slice())if((o.tag==="tree"||o.tag==="pole"||o.tag==="prop")&&o.t===1&&inY(o.x,o.z,0)&&!W.sigHeads.some(h=>h.px===o.x&&h.pz===o.z))rmStatic(W,o);
    W.furn=W.furn.filter(f=>f.far||!inY(f.x,f.z,0));
    const yin=Math.atan2(q.nx,q.nz),c=P(0,6.5);W.reserve.push(inY);
    const Y={id,kind,name,x:c[0],z:c[1],yaw:yin,E:ei,side,q,o0,P,lane:at(E,s,side)};
    if(kind==="garage"){const b=P(0,11);W.addBox(b[0],b[1],7,2.6,yin,"lm");Y.zone={x:P(0,4.6)[0],z:P(0,4.6)[1],a:3.2,d:4.0};}
    else{for(const a of[-2.6,2.6]){const p=P(a,6.5);W.addBox(p[0],p[1],0.7,0.45,yin,"lm");}for(const a of[-6,6]){const p=P(a,6.5);W.addCirc(p[0],p[1],0.24,"pole");}Y.zone={x:c[0],z:c[1],a:7,d:5.4};}
    W.svc.push(Y);}
  const near=(x,z,r)=>blockedAt(W,x,z,r)||W.reserve.some(f=>f(x,z,1));
  // speed limit signs: right-hand kerb, a little after each junction
  for(const E of W.edges)for(const dir of[1,-1]){const n=dir>0?E.a:E.b,sb=W.sb[n+":"+E.i]||0,L=E.path.len;if(L<sb+60)continue;if(E.cls==="hwy"?L<150:(E.i*2+(dir>0?0:1))%(E.cls==="art"?2:3))continue;   // not at every corner
    for(let k=0;k<6;k++){const u=sb+9+k*2.7,q=at(E,dir>0?u:L-u,dir),o=E.hw+(E.cls==="hwy"?1.5:0.7),x=q.x+q.nx*o,z=q.z+q.nz*o;if(heightAt(W,x,z)>0.02||inWaterXZ(W,x,z)||near(x,z,E.cls==="hwy"?0.05:1.1))continue;
      const f={k:"lim"+LIMIT[E.cls],x,z,yaw:Math.atan2(-q.dx*dir,-q.dz*dir),d:E.d};W.extraF.push(f);if(E.cls!=="hwy")addSoft(W,f,0.18);break;}}
  // roadworks: kerb lane closed, cones in a taper, boards, a warning sign on the pavement
  for(const[ei,dir,s0]of WORKS){const E=W.edges[ei],Ls=E&&E.lanes[dir],L=Ls&&Ls[E.nl-1];if(!L||E.nl<2||E.path.len<s0+45)continue;L.closed=true;W.closed.push(L);const T=34,R={e:ei,dir,s0,len:T,E,at:(a,o)=>{const u=dir>0?s0+a:E.path.len-s0-a,q=at(E,u,dir);return{x:q.x+q.nx*o,z:q.z+q.nz*o,yaw:Math.atan2(q.dx*dir,q.dz*dir)};}};
    const put=(k,a,o,r,yaw)=>{const p=R.at(a,o),f={k,x:p.x,z:p.z,yaw:p.yaw+(yaw||0),d:E.d,wk:1};W.extraF.push(f);addSoft(W,f,r);};
    const in0=3.98,out=E.hw-0.35;for(let i=0;i<=5;i++)put("cone",i*1.8,out+(in0-out)*i/5,0.2);for(let a=12.5;a<T;a+=3.6)put("cone",a,in0,0.2);for(let i=1;i<=2;i++)put("cone",T+i*1.6-1,in0+(out-in0)*i/2.4,0.2);
    put("board",11.4,(in0+out)/2+0.2,0.75,Math.PI);put("board",T-1.5,(in0+out)/2+0.2,0.75);
    for(let a=-16;a>-30;a-=2){const p=R.at(a,E.hw+0.75);if(!near(p.x,p.z,0.7)){const f={k:"works",x:p.x,z:p.z,yaw:p.yaw+Math.PI,d:E.d};W.extraF.push(f);addSoft(W,f,0.2);break;}}W.works.push(R);}
  // potholes: one wheel track of a side street
  const hr=rng(501);for(let t=0;t<400&&W.holes.length<7;t++){const E=W.edges[Math.floor(hr()*W.edges.length)];if(E.cls!=="street"||E.path.len<90||Math.hypot(E.pts[0][0],E.pts[0][1]+60)>900)continue;const dir=hr()<0.5?1:-1,q=at(E,30+hr()*(E.path.len-60),dir),x=q.x+q.nx*2.8,z=q.z+q.nz*2.8;if(W.holes.some(h=>Math.hypot(h.x-x,h.z-z)<160))continue;W.holes.push({x,z,r:0.42+hr()*0.18,seed:hr()});}
  for(const o of W.statics)if(o.soft)addSoft(W,o.soft,0.34);}
function inZone(Y,x,z){const dx=x-Y.zone.x,dz=z-Y.zone.z,s=Math.sin(Y.yaw),c=Math.cos(Y.yaw);return Math.abs(dx*c-dz*s)<=Y.zone.a&&Math.abs(dx*s+dz*c)<=Y.zone.d;}
function svcAt(W,x,z){for(const Y of W.svc||[])if(inZone(Y,x,z))return Y;return null;}
/* ---------- what the driver is told; the weather. Pure state, the HUD and the picture read it ---------- */
function lifeInit(W,opt){opt=opt||{};W.wet=0;W.ev=[];return{t:0,rain:0,dusk:0,wx:opt.wx||"auto",limit:0,over:0,tSpeed:-99,hwyNote:0,sig:null,tRed:-99,tStop:-99,stopNode:-1,svc:null,svcT:0,bay:null,near:null,parked:null,tHole:-9,lowNote:0,emptyNote:0,k:0,reds:0,parks:0};}
/* the clock of a visit: sunny, a shower, sunny, evening, back to day */
function wxAuto(t){t=t%720;const up=(a,b)=>clamp((t-a)/(b-a),0,1),bell=(a,b,c,d)=>Math.min(up(a,b),1-up(c,d));return{rain:bell(170,190,300,325),dusk:bell(410,450,610,650)};}
function lifeStep(W,L,car,dt,on){L.t+=dt;const spec=RW_CARS[car.id]||RW_CARS.suv,m=Math.abs(car.v)*MPH,want=L.wx==="auto"?wxAuto(L.t):{rain:L.wx==="rain"?1:0,dusk:L.wx==="dusk"?1:0},e=Math.min(1,dt/3.5);
  L.rain+=(want.rain-L.rain)*e;L.dusk+=(want.dusk-L.dusk)*e;if(L.rain<0.004)L.rain=0;if(L.dusk<0.004)L.dusk=0;W.wet=clamp(W.wet+(L.rain>0.3?dt/6:-dt/25),0,1);
  knockStep(W,dt,car.x,car.z);if(!on)return;
  // potholes
  for(const h of W.holes||[])if(Math.abs(h.x-car.x)<4&&Math.abs(h.z-car.z)<4&&L.t-L.tHole>0.8&&m>6&&boxDist(car.x,car.z,car.yaw,spec.len/2,spec.w/2,h.x,h.z)<0.1){L.tHole=L.t;car.v*=0.96;emit(W,{k:"hole",v:Math.abs(car.v)});}
  // garage + petrol: stop inside the painted yard
  const Y=svcAt(W,car.x,car.z);L.svc=Y;if(Y&&m<2){if(Y.kind==="fuel"){if(car.fuel<1){const f0=car.fuel;car.fuel=Math.min(1,car.fuel+dt/3.5);if(f0<1&&car.fuel>=1)emit(W,{k:"full"});}}
      else if(dmgLevel(car.dmg)){L.svcT+=dt;if(L.svcT>1.6){L.svcT=0;repairCar(car);emit(W,{k:"fixed",at:"garage"});}}else L.svcT=0;}else L.svcT=0;
  if(car.fuel<0.18&&!L.lowNote){L.lowNote=1;emit(W,{k:"lowfuel"});}if(car.fuel<=0&&!L.emptyNote){L.emptyNote=1;emit(W,{k:"nofuel"});}if(car.fuel>0.5)L.lowNote=L.emptyNote=0;
  if(L.k++%6)return;const h=dt*6;   // the rest 10 times a second
  const n=nearestEdge(W,car.x,car.z),onRd=n.E&&n.d<=n.E.hw+0.5;L.limit=onRd?LIMIT[n.E.cls]:0;L.cls=onRd?n.E.cls:null;
  if(L.limit&&!car.rev&&m>L.limit+(n.E.cls==="hwy"?15:9)){L.over+=h;if(L.over>2.5&&L.t-L.tSpeed>50&&!(n.E.cls==="hwy"&&L.hwyNote)){L.tSpeed=L.t;if(n.E.cls==="hwy")L.hwyNote=1;emit(W,{k:"speed",limit:L.limit});}}else L.over=0;
  const a=car.rev?null:signalAhead(W,car.x+Math.sin(car.yaw)*spec.len/2,car.z+Math.cos(car.yaw)*spec.len/2,car.yaw,car.v),p=L.sig;
  if(p&&p.dist>0&&p.state==="r"&&m>4&&(a?a.node===p.node&&a.dist<=0:p.dist<Math.abs(car.v)*0.2+1)&&L.t-L.tRed>8){L.tRed=L.t;L.reds++;emit(W,{k:"red"});}
  if(a&&a.state==="r"&&a.dist>0&&a.dist<9&&m<0.8&&L.stopNode!==a.node){L.stopNode=a.node;if(L.t-L.tStop>75){L.tStop=L.t;emit(W,{k:"goodstop"});}}else if(!a)L.stopNode=-1;L.sig=a;
  // parking: the nearest free bay; straight and inside the lines = a good park
  let b=null,bd=26;for(const q of W.bays)if(Math.abs(q.x-car.x)<26&&Math.abs(q.z-car.z)<26){const d=Math.hypot(q.x-car.x,q.z-car.z);if(d<bd){bd=d;b=q;}}L.near=m<16?b:null;
  if(b){const s=Math.sin(b.yaw),c=Math.cos(b.yaw),dx=car.x-b.x,dz=car.z-b.z,ll=Math.abs(dx*c-dz*s),lf=Math.abs(dx*s+dz*c),an=Math.abs(Math.sin(car.yaw-b.yaw));if(ll<0.45&&lf<0.9&&an<0.17&&m<0.6){if(L.parked!==b){L.parked=b;L.parks++;emit(W,{k:"park"});}}else if(L.parked&&bd>4)L.parked=null;}else L.parked=null;}
