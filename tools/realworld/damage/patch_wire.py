#!/usr/bin/env python3
"""Rebuilds rw.js, rw_ui.js and the loader line from the cityreal versions + this job's changes (each edit must match exactly once)."""
import subprocess,os
G="/Users/ananseclaw/staging/gfgp-damage-1223/gp-src/";R=G+"assets/realworld/"
def orig(p): return subprocess.check_output(["git","-C",G,"show","HEAD0:"+p] if False else ["git","-C",G,"show","61ce957:"+p]).decode()
def ap(s,L,n):
    for a,b in L:
        assert s.count(a)==1,(n,s.count(a),a[:90]); s=s.replace(a,b)
    return s
rw=ap(orig("assets/realworld/rw.js"),[
("   Kid-safety: no damage, nobody can be hit,","   Dents, weather, yards and signs are drawn by rw_life.js (RWL).\n   Kid-safety: a crash only dents the car (no fire, no injuries), nobody can be hit,"),
('D.position.set(f.x,0,f.z);D.rotation.set(0,f.yaw||0,0);const s=f.s||1;','D.position.set(f.x,0,f.z);D.rotation.set(0,f.yaw||0,0);if(f.kd){D.position.set(f.kd.x,f.kd.y+0.12,f.kd.z);D.rotation.set(f.kd.a,f.kd.dir,0,"YXZ");}const s=f.s||1;'),
('const m=gpBuildGlbCar(T,def,src,','const own=window.RWL;const m=gpBuildGlbCar(T,def,src,'),
('S.shared);if(S.X)try{','S.shared);if(own)own.own(m,src);if(S.X)try{'),
('{key:"car",car:1,so:"0.5"});});}});m.id=id;','{key:"car",car:1,so:"0.5"});});}});m.id=id;m.carId=mid;if(own)own.car(S,m);'),
('if(S.cm){S.scene.remove(S.cm.g);disposeObj','if(S.cm){if(window.RWL)RWL.drop(S.cm);S.scene.remove(S.cm.g);disposeObj'),
('S.M=RW_MAP;S.W=RWS.world(RW_MAP);\n','S.M=RW_MAP;S.W=RWS.world(RW_MAP);if(window.RWL)RWL.init(S);\n'),
('buildSignals(S);buildRingPosts(S);\n','buildSignals(S);buildRingPosts(S);if(window.RWL)RWL.build(S);\n'),
('  try{Object.values(s.dist).forEach(d=>{if(d.group)','  try{if(window.RWL)RWL.stop(s);}catch(e){}\n  try{Object.values(s.dist).forEach(d=>{if(d.group)'),
('  if(S.X){S.RT.value=S.t;}','  if(S.life&&window.RWL)RWL.frame(S,dt);\n  if(S.X){S.RT.value=S.t;}'),
('if(e>3){S.shake=','if(e>3&&!S.life){S.shake='),
('RWUI.stuck(S,false);}}\n','RWUI.stuck(S,false);}if(S.stuckShown&&!S.car.stuck&&!S.car.pin&&Math.abs(S.car.v)>1){S.stuckShown=false;RWUI.stuck(S,false);}}\n'),
('S.walkerHits=S.TR.walkerHits;\n','S.walkerHits=S.TR.walkerHits;if(S.life&&window.RWL)RWL.step(S,dt);\n'),
('S.car.v=0;S.car.y=RWS.heightAt(S.W,lp.x,lp.z);return true;};','S.car.v=0;S.car.y=RWS.heightAt(S.W,lp.x,lp.z);S.car.pin=null;return true;};'),
('rev:false,stuck:false,stuckT:0});S.cy=yaw;','rev:false,stuck:false,stuckT:0,pin:null,stuckX:null});S.cy=yaw;'),
('v:0,stuck:false,stuckT:0,rev:false});RWS.trafficClear(S.TR,S.W,lp.x,lp.z,25);','v:0,stuck:false,stuckT:0,rev:false,pin:null,stuckX:null});RWS.trafficClear(S.TR,S.W,lp.x,lp.z,25);'),
('const top=RWS.RW_CARS[id].top/2.237;S.car.id=id;','const top=RWS.RW_CARS[id].top/2.237;if(S.dmgBy){S.dmgBy[S.car.id]=S.car.dmg;S.car.dmg=S.dmgBy[id]||RWS.newDamage();}S.car.pin=null;S.car.id=id;'),
('const m=buildCarModel(S,id,src);setCarModel(S,m);const top','const m=buildCarModel(S,id,src);const top'),
('S.car.v=Math.min(S.car.v,top);saveRw({car:id});return true;}','S.car.v=Math.min(S.car.v,top);setCarModel(S,m);saveRw({car:id});return true;}'),
('RW.setCam=function(m){if(S)S.camMode=m;};','RW.setCam=function(m){if(S)S.camMode=m;};\n/* free and always available: no coins, no waiting */\nRW.fixCar=function(){return!!(S&&S.life&&window.RWL&&RWL.fix(S));};\nRW.setWeather=function(w){if(S&&S.life)S.life.wx=w;};'),
('resume(){if(S){cancel','get life(){return S&&S.life&&window.RWL?RWL.info(S):null;},fixCar(){return RW.fixCar();},weather(w){RW.setWeather(w);},resume(){if(S){cancel'),
],"rw")
open(R+"rw.js","w").write(rw)

FUEL='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V5h9v15M3 20h13M7 8h5v4H7z M14 11h2.5v5.5a1.6 1.6 0 0 0 3.2 0V9l-3-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>'
ui=ap(orig("assets/realworld/rw_ui.js"),[
('getOutSlow:"Slow down to get out",','''getOutSlow:"Slow down to get out",
  fix:"Fix car",reverse:"Reverse",revHint:"Reverse!",fwdHint:"Drive forward!",limit:"Limit",services:{garage:"Garage",fuel:"Petrol station",garage2:"Garage",fuel2:"Petrol station"},svcLine:{garage:"Stop in the yellow box and your car is fixed. It is free.",fuel:"Stop beside the pumps and the tank fills up. It is free."},
  weather:{auto:"Weather changes by itself",sun:"Sunny day",rain:"Rain: brake earlier",dusk:"Evening: headlights on"},
  life:{fixed:"Good as new",full:"Tank full",low:"Fuel is low. Look for the red P on the map.",empty:"Tank empty. The car still rolls slowly, so head for a petrol station.",speed:"The limit here is #. Ease off a little.",red:"That light was red. Wait for green next time.",goodstop:"Nice stop at the red light",park:"Neat parking",hole:"Pothole! Steer round the next one."},'''),
("  cam:'<svg","  wx:{auto:'<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"8.5\" cy=\"8.5\" r=\"3.4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"/><path d=\"M8.5 1.8v1.4M1.8 8.5h1.4M3.8 3.8l1 1M13.2 3.8l-1 1M9 19h9a3.6 3.6 0 0 0 .3-7.2 5 5 0 0 0-9.3 1.4A3 3 0 0 0 9 19z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>',sun:'<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"4.4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"/><path d=\"M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3L7 7M17 17l1.7 1.7M18.7 5.3L17 7M7 17l-1.7 1.7\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/></svg>',rain:'<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M7 14h10a3.8 3.8 0 0 0 .4-7.6A5.4 5.4 0 0 0 7.2 7.6 3.2 3.2 0 0 0 7 14zM8.5 17l-1.2 3.4M12.5 17l-1.2 3.4M16.5 17l-1.2 3.4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>',dusk:'<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M19.5 14.2A8 8 0 1 1 9.8 4.5a6.4 6.4 0 0 0 9.7 9.7z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"/></svg>'},\n  fuel:'"+FUEL+"',\n  cam:'<svg"),
("@media (min-width:900px){.rw-sheet{",""".rw-stat{position:absolute;top:calc(176px + var(--st));left:calc(12px + var(--sl));width:104px;pointer-events:none;z-index:3}
.rw-gauge{display:flex;align-items:center;gap:8px;height:52px;padding:0 9px;border-radius:12px;background:var(--g);border:1px solid var(--ln);box-sizing:border-box}
.rw-gauge>svg{width:22px;height:40px;flex:none}.rw-gauge .z{fill:#5b6270}.rw-gauge .z[data-l="1"]{fill:#e8c15a}.rw-gauge .z[data-l="2"]{fill:#ff8c00}.rw-gauge .z[data-l="3"]{fill:#e5383b}
.rw-fuel{flex:1;min-width:0}.rw-fuel svg{width:15px;height:15px;display:block;margin-bottom:5px;color:#c9cdd8}.rw-seg{display:flex;gap:2px}.rw-seg i{flex:1;height:8px;border-radius:2px;background:rgba(255,255,255,.18)}.rw-seg i.on{background:#f4f1ea}
.rw-stat.low .rw-seg i.on{background:#ff8c00}.rw-stat.low .rw-fuel svg{color:#ff8c00}
#rwFix{display:none;pointer-events:auto;width:100%;height:44px;margin-top:8px;border-radius:12px;border:1px solid var(--ac);background:var(--g);font-size:15px;font-weight:600;touch-action:manipulation}.rw-stat.hurt #rwFix{display:block}
.rw-lim{position:absolute;right:calc(12px + var(--sr));bottom:calc(284px + var(--sb));width:46px;height:58px;box-sizing:border-box;border-radius:6px;background:#f6f6f2;border:2px solid #15171a;box-shadow:0 0 0 2px #f6f6f2;color:#15171a;display:none;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;line-height:1}
.rw-lim.on{display:flex}.rw-lim small{font-size:12px;font-weight:700}.rw-lim b{font-size:25px;font-weight:800;margin-top:2px}.rw-lim.over{background:#ff8c00;box-shadow:0 0 0 2px #ff8c00}
.rw-hint{position:absolute;left:50%;bottom:calc(212px + var(--sb));transform:translateX(-50%);padding:10px 20px;border-radius:12px;background:#ff8c00;color:#1a1206;font-size:21px;font-weight:700;white-space:nowrap;display:none;pointer-events:none;z-index:3}.rw-hint.on{display:block}
.rw-k.want{background:#ff8c00;border-color:#fff;color:#1a1206!important}.rw-k#rwKB small{font-size:14px}
.rw-note{position:absolute;left:50%;top:calc(170px + var(--st));transform:translate(-50%,-6px);max-width:min(340px,46vw);padding:10px 16px;border-radius:12px;background:#171a22;border:1px solid var(--ln);border-left:4px solid #ff8c00;font-size:16px;font-weight:600;line-height:1.35;opacity:0;transition:opacity .25s,transform .25s;pointer-events:none;z-index:3;box-sizing:border-box}
.rw-note.good{border-left-color:#35c46a}.rw-note.on{opacity:1;transform:translate(-50%,0)}
.rw-wipe{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none}.rw-wipe.on{display:block}
.rw-pin[data-svc] i{width:22px;height:22px;border-radius:6px;transform:none;display:grid;place-items:center;font-style:normal;font-size:13px;font-weight:800;color:#fff;background:#1f5f6b;margin-bottom:-4px}.rw-pin[data-svc=fuel] i,.rw-pin[data-svc=fuel2] i{background:#a5382a}.rw-pin[data-svc].sel i{transform:scale(1.2)}.rw-pin[data-svc^=garage]{margin-left:16px;margin-top:12px}.rw-pin[data-svc^=fuel]{margin-left:-16px;margin-top:12px}.rw-places .sv{border-color:#4c8f9b}.rw-places .sv.p{border-color:#c4604f}
@media (max-width:430px){.rw-hint,.rw-pill{left:calc(50% - 41px)}.rw-note{left:calc(50% + 32px);max-width:200px;font-size:15px}}
@media (max-height:500px){.rw-stat{top:calc(154px + var(--st));width:84px}.rw-gauge{padding:0 7px;gap:6px}.rw-gauge>svg{width:18px}.rw-note{top:calc(62px + var(--st))}.rw-lim{right:calc(259px + var(--sr));bottom:calc(124px + var(--sb))}.rw-pin[data-svc]{display:none}.rw-hint{bottom:calc(96px + var(--sb))}}
@media (min-width:900px){.rw-stat{top:calc(222px + var(--st));width:150px}.rw-lim{bottom:calc(320px + var(--sb));width:54px;height:66px}.rw-lim b{font-size:29px}.rw-sheet{"""),
("@media (prefers-reduced-motion:reduce){","@media (prefers-reduced-motion:reduce){.rw-note{transition:none}"),
("""aria-label="Change camera view">'+IC.cam+'</button></div>'""","""aria-label="Change camera view">'+IC.cam+'</button><button class="rw-ib" id="rwWx" aria-label="Change the weather">'+IC.wx.auto+'</button></div>'
 +'<svg class="rw-wipe drive-only" id="rwWipe" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true"><g><path d="M28 62L4 30" stroke="#14161a" stroke-width="1.1"/></g><g><path d="M66 62L42 30" stroke="#14161a" stroke-width="1.1"/></g></svg>'
 +'<div class="rw-stat drive-only" id="rwStat"><div class="rw-gauge"><svg viewBox="0 0 22 40" aria-hidden="true"><path class="z" data-z="f" d="M4 9c0-5 2-7.500 7-7.500S18 4 18 9l-1 1.500H5z"/><path class="z" data-z="b" d="M5 31h12l1 1.500c0 4-2 6-7 6s-7-2-7-6z"/><path class="z" data-z="r" d="M18 12.500v15.500l-4-1V14z"/><path class="z" data-z="l" d="M4 12.500v15.500l4-1V14z"/></svg><div class="rw-fuel">'+IC.fuel+'<div class="rw-seg" id="rwSeg" role="img"><i></i><i></i><i></i><i></i><i></i></div></div></div><button id="rwFix">'+T.fix+'</button></div>'
 +'<div class="rw-lim drive-only" id="rwLim"><small>'+T.limit+'</small><b id="rwLimN"></b></div><div class="rw-hint drive-only" id="rwHint" role="status"></div><div class="rw-note" id="rwNote" role="status"></div>'"""),
('  tap("rwStuck",','''  tap("rwFix",()=>RW.fixCar());tap("rwWx",()=>{if(!S.life)return;const o=["auto","sun","rain","dusk"],w=o[(o.indexOf(S.life.wx)+1)%4];RW.setWeather(w);$$("rwWx").innerHTML=IC.wx[w];RWUI.toast(S,T.weather[w]);});
  tap("rwStuck",'''),
("/* ---------- per frame HUD ---------- */","""/* a friendly note: one at a time, never blocks a button */
RWUI.note=function(S,msg,good){const t=$$("rwNote");if(!t)return;t.textContent=msg;t.classList.toggle("good",!!good);t.classList.add("on");S.notes=(S.notes||[]).concat(msg).slice(-20);clearTimeout(S.noteT);S.noteT=setTimeout(()=>{const e=$$("rwNote");if(e)e.classList.remove("on");},good?2600:4200);};
function lifeHud(S,mph){const L=S.life,c=S.car,D=c.dmg;if(!L)return;const drv=S.mode==="drive",ft=Math.max(0,Math.min(5,Math.ceil(c.fuel*5-1e-6))),lv=RWS.dmgLevel(D),k=[ft,D.ver,c.id,c.fuel<0.22].join();
  if(S.statK!==k){S.statK=k;const el=$$("rwStat");if(!el)return;el.classList.toggle("low",c.fuel<0.22);el.classList.toggle("hurt",lv>0);const sg=$$("rwSeg");for(let i=0;i<5;i++)sg.children[i].classList.toggle("on",i<ft);sg.setAttribute("aria-label","Fuel "+ft+" of 5");el.querySelectorAll(".z").forEach(z=>{const v=D[z.dataset.z];z.dataset.l=v<=0?0:v<0.3?1:v<0.75?2:3;});}
  const li=drv&&L.limit?L.limit:0,ov=li&&mph>li+(L.cls==="hwy"?15:9)?1:0,lk=li*2+ov;if(S.limK!==lk){S.limK=lk;const e=$$("rwLim");e.classList.toggle("on",!!li);e.classList.toggle("over",!!ov);if(li)$$("rwLimN").textContent=li;}
  const pin=drv&&c.pin&&Math.abs(c.v)<1.5?c.pin.dir:0;if(S.pinK!==pin){S.pinK=pin;const h=$$("rwHint"),b=$$("rwKB"),g=$$("rwKG");h.classList.toggle("on",!!pin);if(pin)h.textContent=pin>0?RW_TEXT.revHint:RW_TEXT.fwdHint;b.classList.toggle("want",pin>0);g.classList.toggle("want",pin<0);b.firstChild.textContent=pin>0?RW_TEXT.reverse:RW_TEXT.brake;}
  const w=$$("rwWipe"),on=drv&&S.camMode==="hood"&&L.rain>0.15;if(S.wipeK!==on){S.wipeK=on;w.classList.toggle("on",on);}if(on){const a=(0.5-0.5*Math.cos(S.t*(S.rm?1.2:4.2)))*92;w.children[0].setAttribute("transform","rotate("+a.toFixed(1)+" 28 62)");w.children[1].setAttribute("transform","rotate("+a.toFixed(1)+" 66 62)");}}

/* ---------- per frame HUD ---------- */"""),
("signalHud(S);speedLines(S,mph,dt);","signalHud(S);lifeHud(S,mph);speedLines(S,mph,dt);"),
("  x.restore();x.fillStyle=S.mode===\"walk\"?\"#ffffff\":\"#ff8c00\";","""  // garage (G) and petrol (P): in range as a square; the nearest one waits at the edge when it is needed
  for(const kd of["garage","fuel"]){let b=null,bd=1e9;for(const Y of S.W.svc||[])if(Y.kind===kd){const d=Math.hypot(Y.x-px,Y.z-pz);if(d<bd){bd=d;b=Y;}}if(!b)continue;const need=kd==="fuel"?S.car.fuel<0.25:RWS.dmgLevel(S.car.dmg)>1;if(bd>R*0.86&&!need)continue;const k=bd>R*0.86?R*0.86/bd:1,a=yaw+Math.PI,ux=(b.x-px)*k*K*sc,uz=(b.z-pz)*k*K*sc,qx=ux*Math.cos(a)-uz*Math.sin(a),qy=ux*Math.sin(a)+uz*Math.cos(a);
    x.setTransform(1,0,0,1,c+qx,c+qy);x.fillStyle=kd==="fuel"?"#a5382a":"#1f5f6b";x.strokeStyle="#fff";x.lineWidth=2;x.fillRect(-12,-12,24,24);x.strokeRect(-12,-12,24,24);x.fillStyle="#fff";x.font="700 18px system-ui,-apple-system,Helvetica";x.textAlign="center";x.textBaseline="middle";x.fillText(kd==="fuel"?"P":"G",0,1);x.setTransform(1,0,0,1,0,0);}
  x.restore();x.fillStyle=S.mode==="walk"?"#ffffff":"#ff8c00";"""),
("  pins.querySelectorAll(\"[data-poi]\")","""  if(S.W.svc)pins.insertAdjacentHTML("beforeend",S.W.svc.map(Y=>{const q=P2(Y.x,Y.z),n=RW_TEXT.services[Y.kind];return'<button class="rw-pin" data-svc="'+Y.kind+'" data-sid="'+Y.id+'" style="left:'+q[0].toFixed(1)+'px;top:'+q[1].toFixed(1)+'px" aria-label="'+n+'"><i>'+(Y.kind==="fuel"?"P":"G")+'</i></button>';}).join(""));
  pins.querySelectorAll("[data-svc]").forEach(b=>b.onclick=()=>RWUI.pinCard(S,b.dataset.sid));
  pins.querySelectorAll("[data-poi]")"""),
('RWUI.pinCard=function(S,id){const p=S.M.pois.find(q=>q.id===id),T=RW_TEXT;document.querySelectorAll(".rw-pin").forEach(b=>b.classList.toggle("sel",b.dataset.poi===id));',
'RWUI.svcPlace=function(S,id){const Y=(S.W.svc||[]).find(q=>q.id===id);if(!Y)return null;const q=Y.lane,s=Y.side,a=-20*s,o=S.W.edges[Y.E].hw-2;return{id,name:RW_TEXT.services[Y.kind],line:RW_TEXT.svcLine[Y.kind],x:q.x+q.dx*a+q.nx*o,z:q.z+q.dz*a+q.nz*o,yaw:q.yaw+(s<0?Math.PI:0)};};\nRWUI.pinCard=function(S,id){const p=S.M.pois.find(q=>q.id===id)||RWUI.svcPlace(S,id),T=RW_TEXT;if(!p)return;document.querySelectorAll(".rw-pin").forEach(b=>b.classList.toggle("sel",(b.dataset.poi||b.dataset.sid)===id));'),
("(r.width<600?170:90)","(r.width<600?222:r.width<1000?142:90)"),
('pl.querySelectorAll("[data-place]").forEach(b=>b.onclick=()=>RWUI.pinCard(S,b.dataset.place));','pl.querySelectorAll("[data-place]").forEach(b=>b.onclick=()=>RWUI.pinCard(S,b.dataset.place));\n  for(const kd of["garage","fuel"]){let n=null,nd=1e9;for(const Y of S.W.svc||[]){const d=Math.hypot(Y.x-me.x,Y.z-me.z);if(Y.kind===kd&&d<nd){nd=d;n=Y;}}if(!n)continue;const b=document.createElement("button");b.className="sv"+(kd==="fuel"?" p":"");b.dataset.near=n.id;b.textContent=RW_TEXT.services[kd];b.onclick=()=>RWUI.pinCard(S,n.id);pl.appendChild(b);}'),
],"ui")
open(R+"rw_ui.js","w").write(ui.replace(".500","5e-1").replace("5e-1",".5"))
import re
p=G+"race3d.js";s=orig("race3d.js")
s=ap(s,[('const GP_RW={v:2,','const GP_RW={v:3,'),('.then(()=>ld("rw_city.js"));','.then(()=>ld("rw_city.js")).then(()=>ld("rw_life.js"));')],"r3")
open(p,"w").write(s)
p=G+"index.html";s=orig("index.html")
s=ap(s,[('const GP_RW={v:2,','const GP_RW={v:3,'),('.then(()=>ld("rw_city.js"));','.then(()=>ld("rw_city.js")).then(()=>ld("rw_life.js"));')],"ix")
open(p,"w").write(s)
