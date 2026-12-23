import re
import subprocess
subprocess.run(["git","-C","/Users/ananseclaw/staging/gfgp-damage-1223/gp-src","checkout","assets/realworld/rw_sim.js"],check=True)
F="/Users/ananseclaw/staging/gfgp-damage-1223/gp-src/assets/realworld/rw_sim.js"
s=open(F).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
r("collisions (soft bumps, no damage), traffic","collisions (solid things stop the car, dents build up, always drivable), traffic")
# ---- world: life layer
r("""  W.sideH=new Hash(64);W.side.forEach""","""  if(opt.life!==false)lifeWorld(W);
  W.sideH=new Hash(64);W.side.forEach""")
r("""W.furn.push({k:fr()<0.5?"bench":"bin",x:bx,z:bz,yaw:Math.atan2(nx,nz),d:E.d});addCirc(bx,bz,0.5,"prop");""",
  """const bf={k:fr()<0.5?"bench":"bin",x:bx,z:bz,yaw:Math.atan2(nx,nz),d:E.d};W.furn.push(bf);const bo=addCirc(bx,bz,0.5,"prop");if(bf.k==="bin")bo.soft=bf;""")
r("""function pushOut(W,x,z,r,acc){""","""function pushOut(W,x,z,r,acc,car){""")
r("""for(const o of a){const p=penCircle(o,x+px,z+pz,r);if(p){px+=""","""for(const o of a){if(o.soft&&(car||o.soft.kd))continue;const p=penCircle(o,x+px,z+pz,r);if(p){px+=""")
r("""r=spec.w/2,o=Math.max(0,spec.len/2-r);return[[car.x+f[0]*o,car.z+f[1]*o,r],[car.x,car.z,r],[car.x-f[0]*o,car.z-f[1]*o,r]];}""",
  """r=spec.w/2,o=Math.max(0,spec.len/2-r),D=car.dmg,a=o-(D?D.crF:0),b=o-(D?D.crB:0);return[[car.x+f[0]*a,car.z+f[1]*a,r],[car.x,car.z,r],[car.x-f[0]*b,car.z-f[1]*b,r]];}""")
i=s.index("/* the car's body vs the world"); j=s.index("/* ---------- the driving model")
s=s[:i]+r'''/* ---------- damage (job 1223-0935): how hard the car went INTO the thing (mph along the surface normal) decides the mark ---------- */
const CRASH={light:4,med:18,hard:55};   // scuff | dent, cracked lamp or glass, loose bumper | crumpled panel, smoke
function crashLevel(m){return m<CRASH.light?0:m<CRASH.med?1:m<CRASH.hard?2:3;}
function newDamage(){return{f:0,b:0,l:0,r:0,hits:[],n:0,ver:0,pull:0,crF:0,crB:0};}
function dmgLevel(D){if(!D)return 0;const m=Math.max(D.f,D.b,D.l,D.r);return m<=0?0:m<0.3?1:m<0.75?2:3;}
function dmgHeavy(D){return D?clamp((D.f+D.b+D.l+D.r-0.6)/1.2,0,1):0;}   // 0..1: how much slower the car gets
/* px,pz = world contact point, nx,nz = world push direction (away from the thing) */
function addDamage(car,px,pz,nx,nz,imp,kind){const lv=crashLevel(imp);if(!lv)return 0;const D=car.dmg||(car.dmg=newDamage()),s=Math.sin(car.yaw),c=Math.cos(car.yaw),dx=px-car.x,dz=pz-car.z;
  const x=dx*c-dz*s,z=dx*s+dz*c,lx=nx*c-nz*s,lz=nx*s+nz*c,side=Math.abs(lz)>=Math.abs(lx)?(lz<0?"f":"b"):(lx<0?"l":"r");
  const sev=lv===1?0.10+0.10*(imp-CRASH.light)/(CRASH.med-CRASH.light):lv===2?0.36+0.26*(imp-CRASH.med)/(CRASH.hard-CRASH.med):0.80+0.20*Math.min(1,(imp-CRASH.hard)/70);
  D[side]=Math.min(1,D[side]+sev);let near=null,nd=1e9;for(const h of D.hits){const d=Math.hypot(h.x-x,h.z-z);if(d<nd){nd=d;near=h;}}
  if(near&&(nd<0.5||D.hits.length>=6)){near.s=Math.min(1,near.s+sev);near.nx=lx;near.nz=lz;if(kind==="tree"||kind==="pole")near.k=kind;}else D.hits.push({x,z,nx:lx,nz:lz,s:sev,k:kind||"wall"});
  if(D[side]>0.5&&Math.abs(x)>0.12)D.pull=Math.sign(x);else if(!D.pull)D.pull=x<0?-1:1;
  D.crF=Math.max(0,D.f-0.5)*0.6;D.crB=Math.max(0,D.b-0.5)*0.4;D.n++;D.ver++;car.lastCrash={lv,imp,side,t:car.simT||0};return lv;}
function repairCar(car){const v=car.dmg?car.dmg.ver:0;car.dmg=newDamage();car.dmg.ver=v+1;}
function emit(W,e){const a=W.ev||(W.ev=[]);if(a.length<40)a.push(e);}
/* the car's body vs the world. Going into something solid STOPS the car and it stays stopped until the driver backs out (car.pin, for the hint).
   A shallow touch (under 30 degrees) scrapes along: small speed loss, heading eased toward the wall. The car can always still drive. */
const HEAD_ON=0.5;
function collide(W,car,spec,dt){const cs=circlesOf(car,spec),f=[Math.sin(car.yaw),Math.cos(car.yaw)],dir=car.v>=0?1:-1;let tx=0,tz=0,B=null;
  for(const c of cs){const hitL=[];const p=pushOut(W,c[0]+tx,c[1]+tz,c[2],hitL,car);if(hitL.length){const o=hitL[0];car.hitObj=o.tag+"@"+(o.t?o.x.toFixed(0)+","+o.z.toFixed(0):o.cx.toFixed(0)+","+o.cz.toFixed(0));}const w=wallPush(W,c[0]+tx+p.px,c[1]+tz+p.pz,c[2]);const dx=p.px+w.px,dz=p.pz+w.pz;
    if(dx||dz){tx+=dx;tz+=dz;const L=Math.hypot(dx,dz),n=[dx/L,dz/L],into=-(f[0]*n[0]+f[1]*n[1])*dir;if(!B||into>B.into)B={n,into,o:hitL[0]||null,px:c[0]+tx-n[0]*c[2],pz:c[1]+tz-n[1]*c[2]};}}
  car.hitCool=Math.max(0,(car.hitCool||0)-dt);
  if(car.pin&&Math.hypot(car.x-car.pin.x,car.z-car.pin.z)>0.9)car.pin=null;
  if(!B)return 0;
  car.x+=tx;car.z+=tz;const nn=B.n;
  const vx=f[0]*car.v,vz=f[1]*car.v,vn=vx*nn[0]+vz*nn[1];
  if(vn>=0)return 0;   // already moving away
  const sp=Math.abs(car.v),imp=-vn*MPH,tag=B.o?B.o.tag:"wall";
  if(-vn/sp>HEAD_ON){   // head-on: a dead stop, no bounce, no sliding round
    const fresh=!car.pin||car.pin.dir!==dir;
    if(imp>=CRASH.light){const c0=car.dmg?car.dmg.crF:0,b0=car.dmg?car.dmg.crB:0,lv=addDamage(car,B.px,B.pz,nn[0],nn[1],imp,tag);car.x+=f[0]*(car.dmg.crF-c0-(car.dmg.crB-b0));car.z+=f[1]*(car.dmg.crF-c0-(car.dmg.crB-b0));
      emit(W,{k:"crash",lv,imp,tag,x:B.px,z:B.pz,nx:nn[0],nz:nn[1]});if(B.o&&B.o.pk){B.o.pk.dv=Math.min(0.99,(B.o.pk.dv||0)+0.25*lv);B.o.pk.dz=sideOf(B.o.pk,B.px,B.pz);}}
    car.v=0;car.yawRate=0;car.hitWhat="static";
    if(fresh){car.pin={x:car.x,z:car.z,dir,tag,t:0};car.bumps=(car.bumps||0)+1;car.lastHit={sp,keep:0,t:W.t,stop:true};}else{car.pin.x=car.x;car.pin.z=car.z;}
    return fresh?sp:0;}
  let ev=0;const tgx=vx-vn*nn[0],tgz=vz-vn*nn[1],tl=Math.hypot(tgx,tgz);
  if(car.hitCool<=0){car.hitWhat="static";const keep=Math.max(0.65,Math.min(1,tl/Math.max(1e-6,sp)*0.9));car.v*=keep;car.hitCool=0.25;car.bumps=(car.bumps||0)+1;car.lastHit={sp:sp,keep,t:W.t};ev=sp;
    if(imp>=CRASH.light){const lv=addDamage(car,B.px,B.pz,nn[0],nn[1],imp,tag);emit(W,{k:"scrape",lv,imp,tag,x:B.px,z:B.pz,nx:nn[0],nz:nn[1]});if(B.o&&B.o.pk){B.o.pk.dv=Math.min(0.99,(B.o.pk.dv||0)+0.2*lv);B.o.pk.dz=sideOf(B.o.pk,B.px,B.pz);}}}
  // turn toward the tangent so the car slides along instead of re-hitting (reverse: keep heading)
  if(car.v>0.5&&tl>0.3){const da=angWrap(Math.atan2(tgx,tgz)-car.yaw);car.yaw+=da*0.5;car.yawRate=0;}
  return ev;}
/* which side of a traffic / parked car was touched: 1 front, 2 back, 3 left, 4 right */
function sideOf(c,x,z){const s=Math.sin(c.yaw),o=Math.cos(c.yaw),dx=x-c.x,dz=z-c.z,lf=(dx*s+dz*o)/((c.len||4.6)/2),ll=(dx*o-dz*s)/((c.w||1.8)/2);return Math.abs(lf)>=Math.abs(ll)?(lf>0?1:2):(ll>0?3:4);}
/* small things (bins, cones, small signs, meters...) fall over instead of stopping the car */
function addSoft(W,f,r){f.kr=r;W.softs.push(f);W.fh.add(f,f.x-r,f.z-r,f.x+r,f.z+r);return f;}
function knock(W,car,spec){if(!W.fh||Math.abs(car.v)<0.6)return 0;const R=spec.len/2+1;let n=0;for(const f of W.fh.query(car.x-R,car.z-R,car.x+R,car.z+R,[],++QS)){if(f.kd)continue;if(boxDist(car.x,car.z,car.yaw,spec.len/2,spec.w/2,f.x,f.z)>=f.kr)continue;
    const s=Math.sin(car.yaw),c=Math.cos(car.yaw),dx=f.x-car.x,dz=f.z-car.z,ll=dx*c-dz*s,v=car.v,sp=Math.min(13,Math.abs(v)*0.62+1.2)*Math.sign(v),out=clamp(ll/(spec.w/2),-1,1)*Math.min(5,1+Math.abs(v)*0.22);
    f.kd={x:f.x,z:f.z,y:0,vx:s*sp+c*out,vz:c*sp-s*out,vy:Math.min(4.2,0.8+Math.abs(v)*0.13),a:0,va:4+Math.abs(v)*0.12,dir:0,t:0,on:true};f.kd.dir=Math.atan2(f.kd.vx,f.kd.vz);W.knocked.push(f);W.knockV=(W.knockV||0)+1;n++;car.v*=0.97;emit(W,{k:"knock",kind:f.k,x:f.x,z:f.z,v:Math.abs(v)});
    if(W.knocked.length>60){const o=W.knocked.shift();o.kd=null;}}
  return n;}
function knockStep(W,dt,px,pz){if(!W.knocked)return;for(let i=W.knocked.length-1;i>=0;i--){const f=W.knocked[i],k=f.kd;k.t+=dt;if(k.on){k.x+=k.vx*dt;k.z+=k.vz*dt;k.y+=k.vy*dt;k.vy-=GRAV*dt;const o=pushOut(W,k.x,k.z,0.2);k.x+=o.px;k.z+=o.pz;if(o.px||o.pz){k.vx*=0.3;k.vz*=0.3;}
      k.a=Math.min(Math.PI/2,k.a+k.va*dt);if(k.y<=0){k.y=0;if(k.vy<-1.2)k.vy*=-0.3;else k.vy=0;const g=Math.max(0,1-dt*3.2);k.vx*=g;k.vz*=g;}
      if(k.a>=Math.PI/2&&k.y===0&&Math.hypot(k.vx,k.vz)<0.12){k.on=false;W.knockV++;}}
    else if(k.t>40&&Math.hypot(k.x-px,k.z-pz)>90&&Math.hypot(f.x-px,f.z-pz)>90){f.kd=null;W.knocked.splice(i,1);W.knockV++;}}}   // tidied up while nobody is looking

'''+s[j:]
# driving model
r("""latA:0,brakeOn:false,dist:0,maxMph:0};}""","""latA:0,brakeOn:false,dist:0,maxMph:0,dmg:newDamage(),fuel:1,pin:null,trapT:0};}""")
r("""  const top=spec.top/MPH,vt=top*1.02;let a=0;car.brakeOn=false;""","""  const hv=dmgHeavy(car.dmg),wet=W.wet||0,dry=car.fuel!=null&&car.fuel<=0;let top=spec.top/MPH*(1-0.20*hv);if(dry)top=Math.min(top,ms(25));const vt=top*1.02,slip=1-0.30*wet,a0=spec.a0*(1-0.22*hv);let a=0;car.brakeOn=false;car.simT=(car.simT||0)+dt;
  if(car.fuel!=null)car.fuel=Math.max(0,car.fuel-dt*(Math.abs(car.v)>0.3?0.00022:0.00004)-dt*gas*0.0010);   // about 13 minutes flat out; empty = slow (25 mph), never stopped
  if(hv>0.25&&car.v>4)car.steer=clamp(car.steer+car.dmg.pull*(hv-0.15)*0.045*Math.min(1,dt*8),-1,1);   // a bent car pulls a little to one side""")
r("a=-10.8*brk*(g<1?0.8:1);","a=-10.8*brk*(g<1?0.8:1)*slip;")
r("{a=spec.a0*gas*(1-Math.pow(Math.max(0,car.v)/vt,6));}","{a=a0*gas*(1-Math.pow(Math.max(0,car.v)/vt,6));}")
r("if(car.v>top)car.v=top;\n","if(car.v>top)car.v=dry||hv?Math.max(top,car.v-7*dt):top;\n")
r("amax=gripG(m)*GRAV*g*spec.grip","amax=gripG(m)*GRAV*g*spec.grip*(1-0.18*wet)")
r("""  // stuck helper: gas held, barely moving for 2.5 s
  if(gas>0.5&&Math.abs(car.v)<0.45)car.stuckT+=dt;else car.stuckT=0;car.stuck=car.stuckT>2.5;""","""  knock(W,car,spec);
  // last resort (put me back on the road): 8 s of trying either pedal without getting 1.5 m away
  if(car.stuckX==null||Math.hypot(car.x-car.stuckX,car.z-car.stuckZ)>1.5){car.stuckX=car.x;car.stuckZ=car.z;car.stuckT=0;}
  if((gas>0.5||brk>0.5)&&Math.abs(car.v)<0.6&&(car.pin||gas>0.5))car.stuckT+=dt;car.stuck=car.stuckT>8;if(car.pin)car.pin.t+=dt;""")
# traffic
r("""const pool=outs.length?outs:L.outs;if(!pool.length)return null;""","""let pool=outs.length?outs:L.outs;if(!pool.length)return null;if(W.closed&&W.closed.length){const q=pool.filter(c=>!c.to.closed);if(q.length)pool=q;}""")
r("(p.L.cls!==\"hwy\"||TR.hwyLanes.includes(p.L.i)));if(!a.length)continue;","(p.L.cls!==\"hwy\"||TR.hwyLanes.includes(p.L.i))&&!p.L.closed);if(!a.length)continue;")
r("const near=obs.filter(o=>Math.abs(o.x-c.x)<look+12&&Math.abs(o.z-c.z)<look+12);","const near=obs.filter(o=>Math.abs(o.x-c.x)<look+12&&Math.abs(o.z-c.z)<look+12&&!(c.hitN&&!o.walker&&(o.x-c.x)*Math.sin(c.yaw)+(o.z-c.z)*Math.cos(c.yaw)<c.len*0.35));   // after a bump, a car beside or behind no longer blocks the way on")
r("acc=clamp(acc,-9,a);\n","""acc=clamp(acc,-9,a);
    if(c.hitT>0){c.hitT-=dt;acc=Math.min(acc,-6.5);}c.haz=c.hitT>-1.5;if(c.hitT>-1.5&&!(c.hitT>0))c.hitT-=dt;   // bumped: brake, stop with the hazard lights on, look, then drive on
    if(pl&&c.v<0.3&&A.gap<4&&Math.abs(pl.v||0)<1&&Math.hypot(pl.x-c.x,pl.z-c.z)<c.len/2+7&&(pl.x-c.x)*Math.sin(c.yaw)+(pl.z-c.z)*Math.cos(c.yaw)>1){c.waitT=(c.waitT||0)+dt;if(c.waitT>3.5&&(c.hk||0)<2){c.hk=(c.hk||0)+1;c.waitT=-5;emit(W,{k:"honk",x:c.x,z:c.z});}}else if(c.waitT){c.waitT=0;c.hk=0;}
""")
i=s.index("/* the player's car vs traffic: soft bumps both ways */"); j=s.index("function trafficClear(")
s=s[:i]+r'''/* the player's car vs traffic: the closing speed is lost, both cars show it, the other driver brakes, honks, waits a moment and drives on */
function carVsTraffic(W,car,TR,dt){const spec=RW_CARS[car.id]||RW_CARS.suv;let ev=0;
  for(const c of TR.cars){if(Math.abs(c.x-car.x)>14||Math.abs(c.z-car.z)>14)continue;
    for(const q of circlesOf(car,spec)){const d=boxDist(c.x,c.z,c.yaw,c.len/2,c.w/2,q[0],q[1]);if(d>=q[2])continue;
      // push the player out along the line between centres (box normal approx)
      const s=Math.sin(c.yaw),co=Math.cos(c.yaw),dx=q[0]-c.x,dz=q[1]-c.z,lf=dx*s+dz*co,ll=dx*co-dz*s;let nx,nz;
      if(Math.abs(ll)-c.w/2>Math.abs(lf)-c.len/2){const sg=Math.sign(ll)||1;nx=co*sg;nz=-s*sg;}else{const sg=Math.sign(lf)||1;nx=s*sg;nz=co*sg;}
      const pen=q[2]-d+0.02,b=pushOut(W,car.x+nx*pen,car.z+nz*pen,0.2,null,car);if(!b.hit){car.x+=nx*pen;car.z+=nz*pen;}else c.v=0;
      const f=[Math.sin(car.yaw),Math.cos(car.yaw)],fn=f[0]*nx+f[1]*nz,vn=fn*car.v-(s*nx+co*nz)*c.v;
      if(vn<0){const sp=Math.abs(car.v),mine=fn*car.v<0,imp=-vn*MPH;
        if(mine){const v1=car.v-vn*fn;car.v=car.v>0?Math.max(0,Math.min(car.v,v1)):Math.min(0,Math.max(car.v,v1));}
        if((car.tCool||0)<=0){car.tCool=0.5;car.bumps=(car.bumps||0)+1;ev=Math.max(ev,Math.max(sp,2));const px=q[0]-nx*q[2],pz=q[1]-nz*q[2];
          let lv=0;if(sp>1&&mine)lv=addDamage(car,px,pz,nx,nz,imp,"traffic");c.dv=Math.min(0.99,(c.dv||0)+0.12*(1+crashLevel(imp)*1.2));c.dz=sideOf(c,px,pz);
          c.hitT=2.6+Math.min(2,imp/40);c.hitN=(c.hitN||0)+1;c.offV+=(ll>0?-1:1)*Math.min(1.6,0.4+imp*0.03)*(Math.abs(ll)-c.w/2>Math.abs(lf)-c.len/2?1:0.2);TR.hits++;car.hitWhat="traffic "+c.type+" lane "+(c.piece.i)+" "+c.piece.cls+" kind"+c.piece.kind+" v"+c.v.toFixed(1);
          emit(W,{k:"traffic",lv,imp,x:px,z:pz,nx,nz});emit(W,{k:"honk",x:c.x,z:c.z,d:0.5});}
        if(mine&&-fn>HEAD_ON*1.2&&sp>0.02&&Math.abs(c.v)<1){if(!car.pin||car.pin.dyn!==c)car.pin={x:car.x,z:car.z,dir:car.v>=0&&!car.rev?1:-1,tag:"traffic",dyn:c,t:0};}}
      break;}}
  if(car.pin&&car.pin.dyn&&(!TR.cars.includes(car.pin.dyn)||boxDist(car.pin.dyn.x,car.pin.dyn.z,car.pin.dyn.yaw,car.pin.dyn.len/2,car.pin.dyn.w/2,car.x,car.z)>spec.len/2+0.9))car.pin=null;
  car.tCool=Math.max(0,(car.tCool||0)-dt);return ev;}
'''+s[j:]
# people
r("""spec.w/2,p.x,p.z);if(d2<0.05)PD.hits++;}}}""","""spec.w/2,p.x,p.z);if(d2<0.3){PD.list.splice(PD.list.indexOf(p),1);PD.clear=(PD.clear||0)+1;}}}}   // squeezed between the car and a wall: they are simply out of the way""")
r("  for(const p of PD.list){\n    if(car&&cv>3.6)","  for(const p of PD.list.slice()){\n    if(car&&cv>3.6)")
# life layer
i=s.index("/* ---------- Ring Road loop (centre line")
s=s[:i]+open("/Users/ananseclaw/staging/gfgp-damage-1223/tools/life_sim.js").read()+"\n"+s[i:]
r("route,reachable,districtAt};","route,reachable,districtAt,CRASH,crashLevel,dmgLevel,dmgHeavy,newDamage,addDamage,repairCar,addSoft,knockStep,sideOf,LIMIT,svcAt,lifeInit,lifeStep,emit};")
open(F,"w").write(s)
