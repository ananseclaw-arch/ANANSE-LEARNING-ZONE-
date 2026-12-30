// node test_gp_rwrooms.js : a door in every building (job 1230-0905). Every door can be reached on foot, its step is free, the room behind it can be walked,
// every kind of room has things and people, errands can be finished, and old or broken saves load. Same move rule as the phone (rw_home_sim.js).
const RM=require("./assets/realworld/rw_rooms_sim.js"),RWS=require("./assets/realworld/rw_sim.js"),MAP=require("./assets/realworld/rw_map.js"),IN=require("./assets/realworld/rw_in_sim.js"),H=require("./assets/realworld/rw_home_sim.js"),fs=require("fs");
let n=0,bad=0;const ok=(c,m,v)=>{n++;if(!c){bad++;console.log("FAIL",m,v===undefined?"":JSON.stringify(v).slice(0,300));}};
const KIDWORDS=/beer|wine|cocktail|champagne|whisk|vodka|drunk|club|casino|bet\b|date\b|girlfriend|police|gun|knife|blood/i;
/* the kinds of room */
const types=Object.keys(RM.TYPES);ok(types.length>=10,"at least ten kinds of room",types.length);
for(const k of types){const t=RM.TYPES[k];ok(RM.shell(t.shell),k+" has a shell",t.shell);ok(t.items.length>=4,k+" has four things",t.items.length);ok(new Set(t.items.map(i=>i.id)).size===t.items.length,k+" things are different");
 ok(t.items.every(i=>["look","take","buy","sit","use"].includes(i.kind)&&i.name&&i.line),k+" things are complete");ok(t.items.filter(i=>i.kind==="buy").every(i=>i.price>0&&i.price<20),k+" prices");
 ok(t.ans.length>=2&&t.ans.length<=3&&t.line&&t.job,k+" has a line and answers");ok(!KIDWORDS.test(JSON.stringify(t)),k+" is for children",JSON.stringify(t).match(KIDWORDS));}
/* the doors, from the same world the game builds */
const W=RWS.world(MAP,{life:false});const L=RM.doors(MAP,W,true,IN);
ok(L.length>1000,"a door at most buildings",L.length);ok(new Set(L.map(d=>d.id)).size===L.length,"door ids are unique");
const byD={};for(const d of L)byD[d.dist]=(byD[d.dist]||0)+1;for(const D of MAP.districts)if(D.blds.length)ok(byD[D.id]>0,"doors in "+D.id,byD);
const byT={};for(const d of L)byT[d.type]=(byT[d.type]||0)+1;for(const k of types)ok(byT[k]>0,"some building is a "+k,byT);
const old=IN.doors(true);let stepBad=0,farBad=0,unitBad=0,nameBad=0,oldBad=0;
for(const d of L){const s=RM.spot(d),s2=RM.spot(d,2.6);const sf=RWS.surfaceAt(W,s[0],s[1]),sf2=RWS.surfaceAt(W,s2[0],s2[1]);
 if(RWS.blockedAt(W,s[0],s[1],0.32)||RWS.blockedAt(W,s2[0],s2[1],0.32)||sf==="water"||sf2==="water")stepBad++;
 const q=RWS.nearestEdge(W,s2[0],s2[1]);if(!q.E||q.d-q.E.hw>26)farBad++;
 if(Math.abs(Math.hypot(d.n[0],d.n[1])-1)>1e-9)unitBad++;if(!d.name||d.name.length<4)nameBad++;if(old.some(o=>Math.hypot(o.x-d.x,o.z-d.z)<14))oldBad++;}
ok(!stepBad,"every doorstep is free ground",stepBad);ok(!farBad,"every door is a short walk from a street",farBad);ok(!unitBad,"every way in is a unit",unitBad);ok(!nameBad,"every door has a sign",nameBad);ok(!oldBad,"no new door on top of an old walk-in place",oldBad);
/* on foot from the street to the door: the walker rule from the sim, step by step */
{let stuck=0;for(let i=0;i<L.length;i+=7){const d=L[i],s=RM.spot(d),from=RM.spot(d,2.6),w=RWS.newWalker(from[0],from[1],0);let got=false;for(let k=0;k<60&&!got;k++){const dx=s[0]-w.x,dz=s[1]-w.z,m=Math.hypot(dx,dz);if(m<0.25){got=true;break;}RWS.walkerStep(W,w,{mx:dx/m,mz:dz/m},1/30);}if(!got)stuck++;}ok(!stuck,"you can walk from the street to every door",stuck);}
ok(RM.doors(MAP,RWS.world(MAP,{life:false}),true,IN).map(d=>d.id+d.type+d.v).join()===L.map(d=>d.id+d.type+d.v).join(),"the same city gives the same doors");
/* the four shells: walkable, nothing you need cut off, and the file is small */
for(const sh of RM.SHELLS){const f=fs.readFileSync(__dirname+"/assets/realworld/rooms/"+sh.id+".bin"),len=f.readUInt32LE(0),head=JSON.parse(f.slice(4,4+len).toString()),half=[head.size[0],head.size[1]],sp=head.spots,G=0.1;
 ok(f.length<200*1024,"small file "+sh.id,f.length);ok(head.parts.every(p=>p.name==="base"),"no version-only shapes in "+sh.id);ok(head.size.join()===sh.size.join(),"size of "+sh.id,[head.size,sh.size]);
 const seen=new Set(),key=p=>Math.round(p.x/G)+","+Math.round(p.z/G),q=[{x:sp.start[0],z:sp.start[1]}],open=[q[0]];seen.add(key(q[0]));
 while(q.length){const c=q.pop();for(const[dx,dz]of[[G,0],[-G,0],[0,G],[0,-G]]){const p={x:c.x,z:c.z};H.move(p,dx,dz,half,head.blocks);const k=key(p);if(!seen.has(k)&&Math.hypot(p.x-c.x,p.z-c.z)>G*0.5){seen.add(k);q.push(p);open.push(p);}}}
 ok(open.length>300,sh.id+" has floor",open.length);const reach=(p,rad,what)=>ok(open.some(o=>Math.hypot(o.x-p[0],o.z-p[1])<=rad),sh.id+": "+what+" within "+rad,p);
 const s0={x:sp.start[0],z:sp.start[1]};H.move(s0,0,0,half,head.blocks);ok(Math.hypot(s0.x-sp.start[0],s0.z-sp.start[1])<0.01,sh.id+": you do not start inside something");
 ok(sp.things.length>=5&&sp.seats.length>=1&&sp.staff.length>=1&&sp.folk.length>=3,sh.id+" has spots for things, a seat and people",[sp.things.length,sp.seats.length,sp.staff.length,sp.folk.length]);
 sp.things.forEach((p,i)=>reach(p,1.5,"thing "+i));sp.seats.forEach((p,i)=>reach(p,1.25,"seat "+i));sp.folk.forEach((p,i)=>reach(p,1.7,"visitor "+i));sp.staff.forEach((p,i)=>reach(p,2.6,"staff "+i));reach(sp.counter,0.4,"the counter");
 let stuck=0;for(let i=0;i<open.length;i+=17){const c=open[i];let free=0;for(const[dx,dz]of[[0.3,0],[-0.3,0],[0,0.3],[0,-0.3]]){const p={x:c.x,z:c.z};H.move(p,dx,dz,half,head.blocks);if(Math.hypot(p.x-c.x,p.z-c.z)>0.15)free++;}if(!free)stuck++;}ok(!stuck,sh.id+": no spot you cannot move from",stuck);
 /* the way out: from anywhere you reached, back to the mat */
 ok(open.some(o=>Math.hypot(o.x-sp.start[0],o.z-sp.start[1])<0.2),sh.id+": the mat is on the floor you walk");}
/* people: one to four, staff first, always the same */
{let bad2=0;for(const d of L){const p=RM.people(d);if(p.length<1||p.length>4||!p[0].staff||p.some(q=>!q.name||!q.job||!q.line||q.ans.length<2))bad2++;if(JSON.stringify(RM.people(d))!==JSON.stringify(p))bad2++;}ok(!bad2,"people in every room",bad2);
 const counts=L.map(d=>RM.people(d).length);ok(counts.includes(1)&&counts.includes(4),"rooms differ in how many you meet");}
/* errands: a third of the rooms offer one; every one can be finished at a real door of another kind, not too far */
{let n2=0,bad2=0;for(const d of L){const e=RM.errandOf(L,d);if(!e)continue;n2++;const to=RM.byId(L,e.to);if(!to||to.type===d.type||e.pay<1||e.pay>12||Math.hypot(to.x-d.x,to.z-d.z)>230||e.from!==d.id)bad2++;}ok(n2>L.length/6&&!bad2,"errands go to real doors",[n2,bad2]);
 const d=L.find(d=>RM.errandOf(L,d)),e=RM.errandOf(L,d),s=RM.load(),w={c:0};ok(RM.startErrand(s,e)&&!RM.startErrand(s,e),"one errand at a time");ok(RM.finishErrand(s,w,d)===0&&w.c===0,"not at the wrong door");
 ok(RM.finishErrand(s,w,RM.byId(L,e.to))===e.pay&&w.c===e.pay&&s.err===null&&s.errs===1,"paid at the right door",[w.c,e.pay]);
 const back=RM.load(JSON.parse(JSON.stringify(RM.dump(Object.assign(RM.load(),{err:e})))));ok(back.err&&back.err.to===e.to&&back.err.pay===e.pay,"an errand survives a save");}
/* the bag, taking and buying */
{const d=L.find(d=>RM.TYPES[d.type].items.some(i=>i.kind==="take")&&RM.TYPES[d.type].items.some(i=>i.kind==="buy")),T=RM.TYPES[d.type],ti=T.items.findIndex(i=>i.kind==="take"),bi=T.items.findIndex(i=>i.kind==="buy"),s=RM.load(),w={c:T.items[bi].price};
 ok(RM.take(s,d,ti)==="ok"&&RM.take(s,d,ti)==="have"&&s.bag.length===1,"a free thing once per door");ok(RM.take(s,d,bi)==="no","you cannot take what is for sale");
 ok(RM.buy(s,w,d,bi)==="ok"&&w.c===0&&RM.buy(s,w,d,bi)==="short"&&s.bag.length===2,"buying costs what it says");ok(RM.buy(s,null,d,bi)==="no","no wallet, no sale");
 for(let i=0;i<40;i++)RM.addBag(s,"x"+i);ok(s.bag.length===RM.BAG,"the bag has a bottom",s.bag.length);
 ok(RM.meet(s,d,0)===false&&RM.meet(s,d,0)===true,"people remember you");
 const back=RM.load(JSON.parse(JSON.stringify(RM.dump(s))));ok(back.bag.length===2&&back.bag[0].id===T.items[ti].id&&back.got[d.id]===(1<<ti)&&back.met[d.id]===1,"a save round trip",back.bag);}
/* junk saves and old saves load clean */
for(const junk of[undefined,null,0,"x",[],{bag:"no"},{bag:[{id:"gold",n:5},{id:"apple",n:"9"},{id:"apple",n:2},{id:"bread",n:1e9}],got:{"../x":3,m1:"7",m2:-1},met:{m3:99,m4:3},err:{from:"a"},errs:-4,vis:"x"}]){const s=RM.load(junk);
 ok(Array.isArray(s.bag)&&s.bag.every(b=>RM.ITEMS.has(b.id)&&b.n>=1&&b.n<=99)&&s.err===null&&s.errs===0&&s.vis===0&&!("../x" in s.got)&&!("m2" in s.got)&&!("m3" in s.met),"junk save",[junk,s]);}
{const s=RM.load({bag:[{id:"apple",n:"9"},{id:"apple",n:2}],got:{m1:"7"},met:{m4:3}});ok(s.bag.length===1&&s.bag[0].n===9&&s.got.m1===7&&s.met.m4===3,"numbers written as words still count",s);}
ok(RM.load({bag:[{id:"apple",n:2}],v:1}).bag[0].n===2,"a good save keeps its things");
/* the adult game picks from a different list only through the hook, and gets the same doors with it off */
{const A=RM.ADULT;RM.ADULT={pick:(st,r)=>st===2&&r<0.09?"bar":null,pay:dist=>Math.min(200,60+Math.round(dist/40)*20)};RM.TYPES.bar={name:"Bar",shell:"rm_hall",sub:"",noun:["Bar"],job:"Bartender",line:"",ans:[],items:[]};
 const W2=RWS.world(MAP,{life:false}),LA=RM.doors(MAP,W2,false,IN);ok(LA.some(d=>d.type==="bar"),"the grown-up hook adds a bar");ok(!RM.doors(MAP,W2,true,IN).some(d=>d.type==="bar"),"never in the children's game");
 ok(LA.length===L.length&&LA.every((d,i)=>d.id===L[i].id&&d.x===L[i].x),"same doors in both games, only the rooms differ",[LA.length,L.length]);
 {let lo=1e9,hi=0,n2=0;for(const d of LA){const e=RM.errandOf(LA,d);if(!e)continue;n2++;lo=Math.min(lo,e.pay);hi=Math.max(hi,e.pay);}ok(n2>0&&lo>=60&&hi<=200,"a grown-up errand pays like a small job",[lo,hi]);
  const e=RM.errandOf(LA,LA.find(d=>RM.errandOf(LA,d))),s=RM.load(JSON.parse(JSON.stringify(RM.dump(Object.assign(RM.load(),{err:e})))));ok(s.err&&s.err.pay===e.pay,"the bigger pay survives a save",[s.err,e]);}
 delete RM.TYPES.bar;RM.ADULT=A;}
{let lo=1e9,hi=0;for(const d of L){const e=RM.errandOf(L,d);if(e){lo=Math.min(lo,e.pay);hi=Math.max(hi,e.pay);}}ok(lo>=3&&hi<=12,"a children's errand still pays 3 to 12",[lo,hi]);}
console.log("test_gp_rwrooms: "+(n-bad)+" of "+n+" passed"+(bad?" ("+bad+" FAILED)":""));process.exit(bad?1:0);
