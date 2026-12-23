/* quest_run.js - Node harness: the real city simulation (traffic, people, lights) with the test driver at the wheel. Fixed seeds, no chance. */
module.exports=function(M,R,Q){const mk=require("./quest_bot.js"),dt=1/60;
 function fresh(seed,saved,car){const W=R.world(M,{wash:1});Q.world(W);const S={W,TR:R.trafficInit(W,{seed:seed||11,n:36}),PD:R.pedInit(W,{seed:(seed||11)+3}),L:R.lifeInit(W,{wx:"sun"}),q:Q.init(W,saved),car:R.newCar(car||"falcon",M.spawn.x,M.spawn.z,M.spawn.yaw),ev:[],minFig:1e9,T:0,life:[]};S.B=mk(R,Q,W);return S;}
 function place(S,id){const p=S.W.q.marks[id].p;Object.assign(S.car,{x:p.x,z:p.z,yaw:p.yaw,v:0});}
 function tick(S,inp){const W=S.W,c=S.car,q=S.q;R.carStep(W,c,inp,dt);R.carVsTraffic(W,c,S.TR,dt);const rs=q.state==="active"&&q.cur&&q.cur.type==="rescue";S.TR.yield=rs?c:null;R.trafficStep(S.TR,W,dt,{player:c});R.pedStep(S.PD,W,dt,{car:c,cx:c.x,cz:c.z});R.lifeStep(W,S.L,c,dt,true);if(W.ev.length){if(S.life.length<4000)S.life.push(...W.ev);W.ev=[];}
  Q.step(W,q,c,dt);S.T+=dt;if(q.ev.length)S.ev.push(...q.ev.splice(0));
  // the nearest a DRAWN pet or friend ever is to a moving car (body to body)
  if(q.state==="active"&&Math.abs(c.v)*R.MPH>5){const g=q.spot?q.spot:q.st&&q.st.fig?q.goal:null;if(g&&Q.shown(c,g.fx,g.fz)){const s=R.RW_CARS[c.id];S.minFig=Math.min(S.minFig,R.boxDist(c.x,c.z,c.yaw,s.len/2,s.w/2,g.fx,g.fz));}}}
 function until(S,done,max,f){const n=max*60;for(let i=0;i<n;i++){if(done())return true;tick(S,f?f(S):S.B.play(S));}return done();}
 /* drive to a place and stand there (or pass it) */
 function driveTo(S,x,z,o,max){o=o||{};S.B.reset();return until(S,()=>Math.hypot(S.car.x-x,S.car.z-z)<(o.near||6)&&(o.pass||Math.abs(S.car.v)<1.2),max||400,()=>S.B.goto(S,x,z,Object.assign({stop:0.5},o)));}
 return{fresh,place,tick,until,driveTo,dt};};
