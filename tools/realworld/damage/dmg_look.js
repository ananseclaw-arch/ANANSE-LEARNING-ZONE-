// dmg_look.js <out> <cars> [q] [fx]: each car, three damage levels against a tree, pictures of the nose. One muted browser.
const l=require("./lib.js"),fs=require("fs");const out=process.argv[2],cars=(process.argv[3]||"falcon").split(","),q=process.argv[4]||"";
(async()=>{fs.mkdirSync(out,{recursive:true});const srv={url:process.env.RW_URL,stop(){}},b=await l.launch();try{const p=await l.enter(b,srv.url,{viewport:{width:1100,height:760},deviceScaleFactor:1},{q});console.log("errs0",p.errs,await p.evaluate(()=>__rw.errors));
 await p.evaluate(()=>{const s=document.createElement("style");s.textContent="#rw>*:not(#rwC){display:none!important}";document.head.append(s);__rw.weather("sun")});
 for(const id of cars){if(!(await p.evaluate(i=>__rw.switchCar(i),id))||(await p.evaluate(()=>__rw.model.id))!==id)throw new Error("car not switched "+id);await p.waitForTimeout(500);
  for(const [nm,mph] of [["1light",12],["2medium",38],["3hard",85]]){
   const r=await p.evaluate(async mph=>{const S=__rw.S();RWS.repairCar(S.car);__rw.teleport("lm"in{}?"":S.M.pois[0].id);
     // the nearest tree with a clear run-up
     const c=S.car,sp=RWS.RW_CARS[c.id];const T=S.W.statics.filter(o=>o.tag==="tree"&&o.t===1).sort((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)-Math.hypot(b.x-c.x,b.z-c.z));let t=null,yaw=0;
     for(const o of T){for(let k=0;k<16;k++){const y=k*Math.PI/8;let ok=true;for(let d=o.r+sp.len/2+0.6;d<22&&ok;d+=1)if(RWS.blockedAt(S.W,o.x-Math.sin(y)*d,o.z-Math.cos(y)*d,1.3))ok=false;if(ok){t=o;yaw=y;break;}}if(t)break;}
     const D=o=>o.r+sp.len/2+4;S.TR.cars.length=0;S.W.pieces.forEach(p=>p.cars.length=0);S.TR.n=0;S.PD.list.length=0;S.PD.n=0;
     Object.assign(c,{x:t.x-Math.sin(yaw)*D(t)+Math.cos(yaw)*0.45,z:t.z-Math.cos(yaw)*D(t)-Math.sin(yaw)*0.45,yaw,v:mph/2.237,steer:0,yawRate:0,rev:false,pin:null});S.cy=yaw;__rw.input({steer:0,gas:0,brake:0});
     __rw.stepSim(60,1/60);await new Promise(r=>setTimeout(r,900));
     Object.assign(c,{x:c.x-Math.sin(yaw)*3,z:c.z-Math.cos(yaw)*3});await new Promise(r=>setTimeout(r,500));
     S.camLock=true;const f=[Math.sin(c.yaw),Math.cos(c.yaw)];S.cam.position.set(c.x+f[0]*4.6+f[1]*2.6,c.y+1.7,c.z+f[1]*4.6-f[0]*2.6);S.cam.fov=42;S.cam.updateProjectionMatrix();S.cam.lookAt(c.x+f[0]*0.9,c.y+0.55,c.z+f[1]*0.9);await new Promise(r=>setTimeout(r,500));return __rw.life;},mph);
   await p.screenshot({path:`${out}/${id}_${nm}.png`});await p.evaluate(()=>{__rw.S().camLock=false});console.log(id,nm,JSON.stringify(r));}}
 console.log("errs",p.errs,await p.evaluate(()=>__rw.errors));}finally{await b.close();srv.stop();}})().catch(e=>{console.error(e);process.exit(1)});
