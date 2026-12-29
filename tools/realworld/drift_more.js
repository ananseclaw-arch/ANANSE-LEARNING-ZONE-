// drift_more.js: the second half of test_gp_rwdrift.js: the score, the save, the drift lot and the 60 second try
module.exports=function({R,M,ok,dt,D:dir}){const K=require(dir+"rw_drift_sim.js"),D=K.SITE,TAU=Math.PI*2;
 const near=(a,b,q)=>Math.abs(a-b)<=q*Math.max(Math.abs(a),Math.abs(b));
 // f(t) -> {b, v, surf, hit, x, z}; drives straight along z unless told otherwise
 const go=(f,T,h=1/60)=>{const r=K.newRun();let z=0;for(let t=0;t<T-1e-9;t+=h){const q=Object.assign({b:0.5,v:15,surf:"road"},f(t));z+=q.v*h;K.step(r,Object.assign({x:0,z},q),h);}return r;};
 {const a=go(()=>({}),4,1/30).p,b=go(()=>({}),4).p,c=go(()=>({}),4,1/120).p;ok(b>200&&near(a,b,.03)&&near(c,b,.03),"the same points at 30, 60 and 120 frames",[a,b,c]);}
 ok(go(()=>({b:.7}),3).p>go(()=>({b:.3}),3).p,"more angle, more points");ok(go(()=>({v:25}),3).p>go(()=>({v:12}),3).p*2,"faster, more points");
 ok(go(()=>({b:.1}),3).p===0,"under 9 degrees nothing");ok(go(()=>({v:5}),3).p===0,"slow: nothing");for(const s of["grass","walk"])ok(go(()=>({surf:s}),3).p===0,"nothing on "+s);ok(go(()=>({v:-15}),3).p===0,"nothing in reverse");
 // linking: change sides after 8 m or more
 ok(go(t=>({b:Math.floor(t)%2?.5:-.5}),2.9).k===2,"two changes, x2");ok(go(t=>({b:Math.floor(t)%2?.5:-.5}),20).k===3,"never above x3");ok(go(t=>({b:Math.floor(t*4)%2?.5:-.5}),4).k===1,"quick wiggles do not count");
 {const r=go(t=>({b:t<1?.5:t<2?-.5:t<3?.5:0,hit:t>2.5&&t<2.55}),3.2);ok(r.k===1&&r.p>100,"a crash: back to x1, points stay",[r.k,r.p]);}
 {const f=g=>go(t=>({b:t<1?.5:t<1+g?0:-.5}),3+g).k;ok(f(1.5)===1.5&&f(2.5)===1,"1.5 s straight keeps the chain, 2.5 s ends it",[f(1.5),f(2.5)]);}
 // circles on one spot: the second and third round pay (almost) nothing
 {const c=(T,rad)=>{const r=K.newRun();for(let t=0;t<T;t+=dt){const a=t*12/rad;K.step(r,{x:500+Math.cos(a)*rad,z:Math.sin(a)*rad,v:12,b:.5,surf:"road"},dt);}return r.p;};const one=c(TAU*9/12,9),many=c(60,9);ok(many<one*1.35,"60 s of small circles pay like one round",[one,many]);}
 {const r=K.newRun();for(const q of[{x:NaN},{v:NaN},{b:Infinity},{z:undefined}])ok(K.step(r,Object.assign({x:0,z:0,v:15,b:.5,surf:"road"},q),dt)===0,"nonsense gives nothing");K.step(r,{x:0,z:0,v:15,b:.5,surf:"road"},dt);const p=r.p;K.step(r,{x:400,z:0,v:15,b:.5,surf:"road"},dt);ok(r.p-p<1,"a teleport gives nothing");ok(K.step(r,{x:0,z:0,v:15,b:.5,surf:"road"},0)===0&&Number.isFinite(r.p),"standing time");}
 // the save
 const z0=JSON.stringify({v:1,b:0,t:0,m:0,n:0});for(const o of[null,undefined,5,"x",[],{},{b:"9",t:NaN,m:-4,n:null}])ok(JSON.stringify(K.cleanSave(o))===z0,"a bad save becomes a fresh one",o);ok(K.cleanSave({b:1e99,m:9,t:12.7,n:3}).m===3&&K.cleanSave({t:12.7}).t===12,"limits");
 {const s=K.cleanSave();let q=K.finish(s,{p:D.MEDAL[1]+.5});ok(q.m===2&&q.best&&q.up&&s.m===2&&s.n===1,"silver",q);q=K.finish(s,{p:10});ok(!q.best&&q.m===0&&s.m===2&&s.t===D.MEDAL[1]&&s.n===2,"a bad try takes nothing away",s);ok(K.medal(D.MEDAL[0]-1)===0&&K.medal(D.MEDAL[2])===3,"medal limits");}
 // the lot in the city
 R.LOTS.push(K.plots);const Q=require(dir+"rw_quest_sim.js"),W=R.world(M,{lots:1,wash:1});Q.world(W);R.LOTS.splice(R.LOTS.indexOf(K.plots),1);
 ok(W.dz===D,"it is there");ok(!W.statics.some(o=>o.tag!=="dz"&&(o.t?D.inLot(o.x,o.z,o.r)||D.inWay(o.x,o.z,o.r):Math.abs(o.cx-D.x)<50+o.hx&&Math.abs(o.cz-D.z)<75+o.hz)),"nothing else stands on it");
 ok(!W.edges.some(E=>E.pts.some((p,i)=>{const n=E.pts[i+1];if(!n)return false;for(let k=0;k<=40;k++)if(D.inLot(p[0]+(n[0]-p[0])*k/40,p[1]+(n[1]-p[1])*k/40,E.hw))return true;return false;})),"no road crosses it, so traffic never enters");
 ok(D.lot[2]<W.wall[2]&&D.lot[1]>W.wall[1],"inside the old city limits");ok(W.extraF.filter(f=>f.d==="drift").length===18,"18 cones");
 const I=o=>Object.assign({easy:1,feel:0,hold:1,real:1,mode:"street",gas:1,brake:0,rev:0,steer:0,dhk:.75,dh:2,hw:.6,str:.75,aid:null,tr:null},o);
 // from both directions along the avenue, turn in, all the way to the middle, with and without help
 for(const from of[-1,1])for(const h of[0,.75,1]){const c=R.newCar("suv",from<0?1201.85:1198.15,D.lane[1]+from*70,from<0?0:Math.PI);let in1=0,t=0;for(;t<40&&!in1;t+=dt){const past=from<0?c.z>-196.5:c.z<-183.5,x=past||c.x>1204?1240:c.x,z=past||c.x>1204?-190:c.z-from*20,e=R.angWrap(Math.atan2(x-c.x,z-c.z)-c.yaw);R.carStep(W,c,I({dhk:h,dh:h>=.75?2:0,hw:h*.8,gas:past&&c.v>5||c.v>9?0:1,steer:past||c.x>1204?Math.max(-1,Math.min(1,e*3)):Math.max(-1,Math.min(1,e*2)),dest:{x:1201,z:-190}}),dt);if(c.x>1235)in1=1;}ok(in1&&!c.dmg.n,"drives in from "+(from<0?"the south":"the north"),[h,c.x,c.z,c.dmg.n]);
  let mx=0;for(let i=0;i<360;i++){R.carStep(W,c,I({dhk:h,dh:h>=.75?2:0}),dt);mx=Math.max(mx,c.v);}ok(mx*R.MPH<56,"55 mph at most",mx*R.MPH);}
// the big ramp north of the lot: whoever jumps it rolls out over the open side, as over the grass before
 for(const q of W.ramps||[]){if(!(q.x>1216&&q.x<1316&&q.cz>.9))continue;for(const h of[0,1]){const c=R.newCar("falcon",q.x,q.z-60,0);c.v=15;for(let i=0;i<840&&c.z<-180;i++)R.carStep(W,c,I({mode:"track",dhk:h,dh:h?2:0,hw:h}),dt);ok(c.z>=-180&&!c.dmg.n&&c.v>8,"off the ramp and on into the lot",[c.x,c.z,c.v]);}}
 // cones fall over and never stop the car; walls hold
 {const c=R.newCar("falcon",1240,-185,Math.PI/2);c.v=15;let v0=99;for(let i=0;i<180;i++){R.carStep(W,c,I({mode:"street"}),dt);if(R.knockStep)R.knockStep(W,dt,c.x,c.z);v0=Math.min(v0,c.v);}ok(v0>11&&W.knocked.length>0,"cones fall and the car goes on",[v0,W.knocked.length]);}
 {let out=0,stuck=0;for(let k=0;k<80;k++){const r=R.rng(k+1),c=R.newCar(R.RW_CAR_ORDER[k%6],D.x+(r()-.5)*60,D.z+(r()-.5)*100,r()*TAU);c.v=15;let plx=c.x,plz=c.z,st=0,dr=0,lx=c.x,lz=c.z,still=0;for(let i=0;i<60*30;i++){if(i%30===0){st=r()<.5?(r()<.5?-1:1):r()*2-1;}const back=c.pin?(c.pin.dir>0?1:0):still>30?1:0;R.carStep(W,c,I({steer:st,ad:back?0:1,gas:back?0:1,rev:back,dhk:(k%4)/3,dh:0}),dt);still=Math.hypot(c.x-lx,c.z-lz)<.01?still+1:back&&still>0?still-0.3:0;lx=c.x;lz=c.z;for(const b of D.walls){const A=b[2]<b[3],p0=A?plx:plz,p1=A?c.x:c.z,q=A?c.z:c.x,m=A?b[0]:b[1],e=A?b[1]:b[0],h=A?b[3]:b[2];if((p0-m)*(p1-m)<0&&Math.abs(q-e)<h)out++;}plx=c.x;plz=c.z;if(still>400)stuck++;if(!D.inLot(c.x,c.z,3))break;}}ok(!out,"nobody goes through a wall",out);ok(!stuck,"nobody stays stuck",stuck);}
 // the try
 {const y=K.newTry(),o={x:D.x,z:D.z,v:0,b:0,surf:"road"};for(let i=0;i<600;i++)K.tryStep(y,o,dt);ok(y.st==="ready"&&y.t===60,"the clock waits for him");o.v=15;let n=0;while(y.st!=="over"&&n<9999){K.tryStep(y,o,dt);n++;}ok(Math.abs(n*dt-60)<.1,"60 seconds",n*dt);const u=K.newTry();K.tryStep(u,Object.assign({},o,{x:900}),dt);ok(u.st==="off","leaving ends it");}
};
