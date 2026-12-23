/* quest_bot.js - a simulated driver for the Real World tasks (job 1223-1201). It has what a child has: the arrows, Gas, Brake, the arrow on the road
   and the warmer/colder bar. Used by test_gp_rwquest.js (Node) and by the browser tests. It never reads where the puppy is. */
(function(G){"use strict";
const make=function(R,Q,W){const ms=R.ms,MPH=R.MPH;
 /* follow a line of points; returns the pedals and the wheel. o: {v: target m/s, stop: distance left at which to stand still, rev} */
 function Line(pts){const P=R.makePath(pts);return{P,s:0};}
 function wheel(car,tx,tz,rev){const spec=R.RW_CARS[car.id],h=rev?car.yaw+Math.PI:car.yaw,dx=tx-car.x,dz=tz-car.z,L=Math.max(1.5,Math.hypot(dx,dz)),e=R.angWrap(Math.atan2(dx,dz)-h),v=Math.max(1,Math.abs(car.v)),m=v*MPH;
  const lock=0.6*R.steerLock(m),cap=R.gripG(m)*9.81/v,full=Math.min(v*Math.tan(lock)/spec.wb,cap*(0.92-0.22*R.clamp((m-25)/75,0,1)),1.2);
  let yr=2*Math.sin(R.clamp(e,-1.57,1.57))/L*v;if(Math.abs(e)>1.57)yr=Math.sign(e)*full;const k=R.clamp(Math.abs(yr)/full,0,1);return(yr<0?-1:1)*(rev?-1:1)*Math.pow(k,1/1.3);}
 function advance(L,car,back){const n=L.P;let bd=1e9,bs=L.s;for(let s=Math.max(0,L.s-3);s<=Math.min(n.len,L.s+14);s+=0.5){const q=R.pathAt(n,s),d=Math.hypot(q.x-car.x,q.z-car.z);if(d<bd){bd=d;bs=s;}}L.s=bs;return bd;}
 function follow(L,car,vmax,o){o=o||{};const off=advance(L,car),v=Math.abs(car.v),left=L.P.len-L.s,la=o.look||R.clamp(4+v*0.55,5,26),q=R.pathAt(L.P,Math.min(L.P.len,L.s+la));let tx=q.x,tz=q.z;if(L.s+la>L.P.len){const over=L.s+la-L.P.len;tx+=q.dx*over;tz+=q.dz*over;}
  // slow for the sharpest bend within braking distance
  let vt=vmax;const far=v*v/(2*5)+14,a0=R.pathAt(L.P,L.s);let px=a0.dx,pz=a0.dz;for(let d=4;d<=far;d+=4){const s=L.s+d;if(s>L.P.len)break;const w=R.pathAt(L.P,s),t=Math.acos(R.clamp(px*w.dx+pz*w.dz,-1,1));px=w.dx;pz=w.dz;if(t>0.12){const vb=t>0.9?5.2:t>0.4?8:Math.max(9,Math.sqrt(6*4/t));vt=Math.min(vt,Math.sqrt(vb*vb+2*4.5*Math.max(0,d-7)));}}
  if(o.stop!=null)vt=Math.min(vt,Math.sqrt(2*4*Math.max(0,left-o.stop)));if(off>4)vt=Math.min(vt,7);
  return{steer:wheel(car,tx,tz),vt,left,off};}
 function pedals(car,vt){const v=car.v;if(car.rev)return{gas:1,brake:0};if(vt<0.4)return{gas:0,brake:v>0.05?1:0};if(v>vt+1.2)return{gas:0,brake:R.clamp((v-vt)/6,0.15,0.6)};return{gas:v<vt?R.clamp((vt-v)*0.5,0.1,0.8):0,brake:0};}
 /* anything on the way in the next metres? -> speed limit */
 function look(L,car,TR,PD){const v=car.v,far=6+v*1.3+v*v/10;let g=1e9;const pts=[];for(let d=3;d<=far;d+=2){if(L.s+d>L.P.len)break;const q=R.pathAt(L.P,L.s+d,{});pts.push([d,q.x,q.z]);}
  for(const c of TR.cars){if(Math.hypot(c.x-car.x,c.z-car.z)>far+8)continue;const same=Math.cos(c.yaw-car.yaw)>0.7;for(const p of pts){let hit=R.boxDist(c.x,c.z,c.yaw,c.len/2,c.w/2,p[1],p[2])<1.25;if(!hit&&!same&&c.v>1&&Math.abs(Math.cos(c.yaw-car.yaw))<0.8)for(const t of[0.6,1.2])if(R.boxDist(c.x+Math.sin(c.yaw)*c.v*t,c.z+Math.cos(c.yaw)*c.v*t,c.yaw,c.len/2,c.w/2,p[1],p[2])<1.2)hit=true;if(hit){g=Math.min(g,p[0]);break;}}}
  if(PD)for(const p of PD.list){if(Math.hypot(p.x-car.x,p.z-car.z)>far)continue;for(const q of pts)if(Math.hypot(p.x-q[1],p.z-q[2])<1.9){g=Math.min(g,q[0]);break;}}
  return g>1e8?99:Math.sqrt(2*4.5*Math.max(0,g-6.5));}
 const B={W,mode:"",L:null,key:"",wait:0,stuckT:0,resets:0,phase:0,log:[]};
 const lineTo=(car,x,z,o)=>{const r=Q.path(W,car.x,car.z,x,z,Object.assign({yaw:car.yaw,turn:600},o));if(!r)return null;return r;};
 /* build the line for a goal on the road: lanes, then straight to the kerb spot */
 function roadLine(car,g,o){const r=lineTo(car,g.x,g.z,o);let p=(r?r.right:[]).slice();if(!r||p.length<2)p=[[car.x,car.z]];p=p.filter((q,i)=>i<p.length-1&&Math.hypot(q[0]-g.x,q[1]-g.z)>9);
  // sharp corners get a rounder line
  const out=[[car.x,car.z]];const f=[Math.sin(car.yaw),Math.cos(car.yaw)];while(p.length>1&&((p[0][0]-car.x)*f[0]+(p[0][1]-car.z)*f[1]<2&&Math.hypot(p[0][0]-car.x,p[0][1]-car.z)<14))p.shift();for(const q of p)out.push(q);out.push([g.x,g.z]);
  if(o&&o.past){const a=out[out.length-2],L=Math.hypot(g.x-a[0],g.z-a[1])||1;out.push([g.x+(g.x-a[0])/L*o.past,g.z+(g.z-a[1])/L*o.past]);}
  const c=[];for(const q of out)if(!c.length||Math.hypot(q[0]-c[c.length-1][0],q[1]-c[c.length-1][1])>1.2)c.push(q);if(c.length<2)c.push([g.x+0.1+f[0]*2,g.z+f[1]*2]);return round(c);}
 function round(p){const o=[p[0]];for(let i=1;i<p.length-1;i++){const a=p[i-1],b=p[i],c=p[i+1],la=Math.hypot(a[0]-b[0],a[1]-b[1]),lc=Math.hypot(c[0]-b[0],c[1]-b[1]),t=Math.acos(R.clamp(((b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]))/(la*lc),-1,1));if(t<0.3){o.push(b);continue;}const k=Math.min(5.5,la*0.45,lc*0.45),A=[b[0]+(a[0]-b[0])/la*k,b[1]+(a[1]-b[1])/la*k],C=[b[0]+(c[0]-b[0])/lc*k,b[1]+(c[1]-b[1])/lc*k];for(let j=0;j<=4;j++){const u=j/4,w=1-u;o.push([w*w*A[0]+2*w*u*b[0]+u*u*C[0],w*w*A[1]+2*w*u*b[1]+u*u*C[1]]);}}o.push(p[p.length-1]);return o;}
 const speedOn=(car,cap)=>{const n=R.nearestEdge(W,car.x,car.z),l=n.E&&n.d<=n.E.hw+1?R.LIMIT[n.E.cls]:22;return ms(Math.min(cap||99,l+(l<30?5:3)));};
 B.setLine=(key,pts)=>{if(B.key!==key){B.key=key;B.L=Line(pts());B.wait=0;}};
 B.reset=()=>{B.key="";B.L=null;B.phase=0;B.srch=null;B.wait=0;};
 function red(car){const a=R.signalAhead(W,car.x,car.z,car.yaw,car.v);if(!a||a.state==="g")return 99;const d=a.dist-R.RW_CARS[car.id].len/2-1.2;if(a.state==="y"&&d<car.v*car.v/9)return 99;return d<-1?99:Math.sqrt(2*4*Math.max(0,d));}
 /* one decision, 60 times a second. S = {car, TR, PD, q (RWQ state)} */
 B.drive=function(S,goal,o){o=o||{};const car=S.car;B.setLine(goal.key,()=>o.pts?o.pts():roadLine(car,goal,o));
  // no progress for 22 s: a child taps "Back on the road" (it is always in the menu)
  B.pt=(B.pt||0)+1/60;if(B.px==null||Math.hypot(car.x-B.px,car.z-B.pz)>7){B.px=car.x;B.pz=car.z;B.pt=0;}if(B.pt>22){car.stuck=true;B.pt=0;B.back=1;}
  if(car.pin||car.stuck||B.back>0){B.back=B.back>0?B.back-1/60:1.6;if(B.back<=0||car.stuck){B.key="";if(car.stuck){B.resets++;const lp=R.nearestLanePoint(W,car.x,car.z);Object.assign(car,{x:lp.x,z:lp.z,yaw:lp.yaw,v:0,stuck:false,stuckT:0,rev:false,pin:null,stuckX:null});R.trafficClear(S.TR,W,lp.x,lp.z,25);B.back=0;B.srch=null;B.phase=0;}}return{steer:0,gas:0,brake:1,easy:1};}
  const f=follow(B.L,car,Math.min(o.fast?ms(o.fast):speedOn(car,o.cap),o.v||99),{stop:o.noStop?null:o.stop||0,look:o.look});let vt=f.vt;
  if(!o.free){const vr=o.fast?99:red(car),vl=look(B.L,car,S.TR,o.fast?null:S.PD);let v2=Math.min(vr,vl);if(v2<1&&vr>1){B.wait+=1/60;if(B.wait>7)v2=2.2;if(B.wait>10)B.wait=0;}else if(v2>3)B.wait=0;vt=Math.min(vt,v2);}
  if(f.off>12||f.left<1&&!o.stop&&Math.hypot(goal.x-car.x,goal.z-car.z)>12)B.key="";
  if(car.surf==="grass"&&vt>2)vt+=1.5;return Object.assign({steer:f.steer,easy:1},pedals(car,vt));};
 /* park in one of the task bays */
 B.park=function(S,b){const car=S.car,f=Q.bayFit(b,car),A=(a,d)=>[b.lane.x+Math.sin(b.along)*a+b.nx*d,b.lane.z+Math.cos(b.along)*a+b.nz*d],D=Math.hypot(b.x-b.lane.x,b.z-b.lane.z),dirL=b.lane;
  if(f.ok)return{steer:0,easy:1,gas:car.v<-0.05?1:0,brake:car.v>0.05?1:0};
  const rt=R.nearestLanePoint(W,b.lane.x,b.lane.z,{}),t=Math.cos(rt.yaw-b.along)>0?1:-1;   // which way the near lane runs
  if(!B.phase){const p=A(-22*t,0);if(Math.hypot(p[0]-car.x,p[1]-car.z)<5&&Math.abs(R.angWrap(car.yaw-rt.yaw))<0.5||B.near){B.phase=1;B.near=0;B.key="";}else return B.drive(S,{key:"pre"+b.id,x:p[0],z:p[1]},{past:4,noStop:1,cap:18});}
  if(b.k==="in"&&B.phase===1)return B.drive(S,{key:"in",x:b.x,z:b.z},{free:1,v:3.6,look:3.6,stop:0.4,pts:()=>round([[car.x,car.z],A(-7*t,0),A(-1.2*t,3),A(0,D-3.5),A(0,D+0.1)])});
  if(b.k==="side"&&B.phase===1)return B.drive(S,{key:"side",x:b.x,z:b.z},{free:1,v:3.8,look:4,stop:0.3,pts:()=>[[car.x,car.z],A(-18*t,1),A(-9.5*t,D),A(-5*t,D),A(0.1*t,D)]});
  if(b.k==="back"){if(B.phase===1){const p=A(9.5*t,-0.5);if(Math.hypot(p[0]-car.x,p[1]-car.z)<1.3||B.L&&B.key==="pass"&&B.L.P.len-B.L.s<0.6){B.phase=2;B.key="";}else return B.drive(S,{key:"pass",x:p[0],z:p[1]},{free:1,v:4,look:4.5,stop:0.2,pts:()=>[[car.x,car.z],A(-10*t,-0.3),p]});}
   if(B.phase===2){if(car.v>0.1&&!car.rev)return{steer:0,gas:0,brake:1,easy:1};B.setLine("rev",()=>round([[car.x,car.z],A(4.5*t,0.2),A(0,3.4),A(0,D-3),A(0,D+0.05)]));advance(B.L,car);const left=B.L.P.len-B.L.s,s=B.L.s+3.4,q=R.pathAt(B.L.P,Math.min(B.L.P.len,s));let tx=q.x,tz=q.z;if(s>B.L.P.len){tx+=q.dx*(s-B.L.P.len);tz+=q.dz*(s-B.L.P.len);}
    const st=wheel(car,tx,tz,true);if(left<0.25||car.pin){B.phase=1;B.key="";B.try=(B.try||0)+1;return{steer:0,gas:1,brake:0,easy:1};}const want=Math.min(2.2,0.5+left*0.6);return{steer:st,easy:1,gas:car.v<-want-0.4?0.5:0,brake:car.v>-want?0.8:0};}}
  return{steer:0,gas:0,brake:1,easy:1};};
 /* find a pet with the warmer/colder bar only: at each corner try a road, keep it when it gets warmer, else turn back and try the next */
 B.search=function(S){const car=S.car,h=Q.heat(S.q,car),X=B.srch||(B.srch={node:null,tried:new Set(),h0:h,go:null});
  if(!X.go){// drive to the better end of this road
   if(X.node==null){const n=R.nearestEdge(W,car.x,car.z).E||W.edges[R.nearestLanePoint(W,car.x,car.z).L.e];const f=[Math.sin(car.yaw),Math.cos(car.yaw)],a=W.nodes[n.a],b=W.nodes[n.b],pick=(b.x-car.x)*f[0]+(b.z-car.z)*f[1]>0?b:a;X.go={n:pick.i,from:null,e:n.i,h:h,x0:car.x,z0:car.z};}
   else{const N=W.nodes[X.node];let best=null;const f=[Math.sin(car.yaw),Math.cos(car.yaw)];for(const ei of N.edges){const E=W.edges[ei];if(E.cls==="hwy"||X.tried.has(ei+":"+N.i))continue;const o=W.nodes[E.a===N.i?E.b:E.a],c=((o.x-N.x)*f[0]+(o.z-N.z)*f[1])/Math.hypot(o.x-N.x,o.z-N.z)-(ei===X.last?1.5:0);if(!best||c>best.c)best={c,n:o.i,e:ei};}
    if(!best){X.tried.clear();return{steer:0,gas:0,brake:1,easy:1};}X.go={n:best.n,from:N.i,e:best.e,h,x0:car.x,z0:car.z};X.tried.add(best.e+":"+N.i);}}
  const T=W.nodes[X.go.n],d0=Math.hypot(car.x-X.go.x0,car.z-X.go.z0);
  if(X.go.from!=null&&!X.go.ok&&d0>30){if(h>X.go.h+0.03)X.go.ok=1;else{const back=X.go.from;X.tried.add(X.go.e+":"+back);X.go={n:back,from:null,e:X.go.e,h,x0:car.x,z0:car.z,ret:1};B.key="";}}
  if(Math.hypot(T.x-car.x,T.z-car.z)<13){X.last=X.go.e;if(!X.go.ret)X.tried.clear(),X.tried.add(X.go.e+":"+X.go.n);X.node=X.go.n;X.go=null;B.key="";return{steer:0,gas:0,brake:0.3,easy:1};}
  return B.drive(S,{key:"s"+X.go.n+":"+(X.go.ret?1:0)+X.go.e,x:T.x,z:T.z},{noStop:1,past:6,cap:24});};
 /* the whole thing: what would a driver do now? */
 B.play=function(S){const q=S.q,c=q.cur;if(q.state!=="active")return{steer:0,gas:0,brake:Math.abs(S.car.v)>0.2&&!S.car.rev?1:0,easy:1};const id=c.id+q.stage+"#"+q.tries[c.id];if(B.stage!==id){B.stage=id;B.reset();}
  if(q.count>0)return{steer:0,gas:0,brake:0,easy:1};const s=q.st,g=q.goal;
  if(s.k==="stop")return B.drive(S,{key:"stop",x:g.x,z:g.z},{stop:0.5,cap:c.type==="rescue"?36:33});
  if(s.k==="gate"){const st=W.q.marks[c.id].st,k=q.stage,n=st[Math.min(k+1,st.length-1)],hw=s.ring!=null;const sh=hw?3.7:0;return B.drive(S,{key:"g",x:(g.lx||g.x)+Math.cos(g.yaw)*sh,z:(g.lz||g.z)-Math.sin(g.yaw)*sh},{noStop:1,past:n===g?25:12,hwy:hw,fast:hw?70:38,off:hw?2.85:1.85});}
  if(s.k==="park")return B.park(S,g);if(g)return B.drive(S,{key:"hint",x:g.x,z:g.z},{stop:0.5,cap:28});return B.search(S);};
 B.goto=(S,x,z,o)=>B.drive(S,Object.assign({key:"to"+x.toFixed(1)+","+z.toFixed(1),x,z}),o||{});
 return B;};
G.RWBOT=make;if(typeof module!=="undefined")module.exports=make;
})(typeof window!=="undefined"?window:globalThis);
