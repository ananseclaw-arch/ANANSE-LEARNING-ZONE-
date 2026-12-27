// node test_gp_rwin.js : the walk-in buildings (job 1227-0716): money rules, old saves, and that every room can be walked (nothing you need is cut off)
const M=require("./assets/realworld/rw_in_sim.js"),H=require("./assets/realworld/rw_home_sim.js"),fs=require("fs");
let n=0,bad=0;const ok=(c,m,v)=>{n++;if(!c){bad++;console.log("FAIL",m,v===undefined?"":JSON.stringify(v).slice(0,300));}};
for(const junk of[undefined,null,0,"x",[],{sav:-5,goal:"yacht",flat:"yes",look:{in_flats:9},hi:{stars:"9"},now:-1},{done:["bike","bike",7]}]){const s=M.load(junk);ok(s.sav===0&&s.goal===null&&s.flat===null&&s.now===0&&s.gd===1,"junk save",[junk,s]);}
{const s=M.load(),w={c:100};ok(M.move(s,w,50,1)===50&&w.c===50&&s.sav===50,"save");ok(M.move(s,w,60,1)===0&&M.move(s,w,60,-1)===0&&M.move(s,w,-5,1)===0&&M.move(s,w,NaN,1)===0,"never more than you have");ok(M.move(s,w,"all",-1)===50&&w.c===100&&s.sav===0,"all out");
 s.goal="bike";s.sav=99;ok(!M.reached(s,true),"not yet");s.sav=100;ok(M.reached(s,true)&&!M.reached(s,true),"goal once");ok(!M.reached(Object.assign(M.load({goal:"bike",sav:100})),false),"adult goal is higher");
 const back=M.load(JSON.parse(JSON.stringify(s)));ok(back.sav===100&&back.goal==="bike"&&back.done.join()==="bike","round trip",back);}
{let total=0;const s=M.load(),w={c:30};for(let i=0;i<300;i++){const before=w.c+s.sav;M.move(s,w,(i*7)%23,i%2?1:-1);if(w.c+s.sav!==before||w.c<0||s.sav<0)total++;}ok(!total,"money is never made or lost at the counter");}
{const w={c:4};ok(M.order("cafe","cocoa",w,true).id==="cocoa"&&w.c===0,"cocoa");ok(M.order("cafe","cocoa",w,true).short===4,"short");ok(M.order("cafe","beer",w,true)===null,"not on the menu");for(const m of Object.values(M.MENU))for(const q of m)ok(q.kid>0&&q.adult>0,"price "+q.id);}
{const s=M.load(),w={c:20};ok(M.rent(s,w,true,3)==="ok"&&w.c===14&&s.flat==="rent","rent");ok(M.rent(s,w,true,3)==="have","once");ok(M.due(s,w,true,3)===0&&M.due(s,w,true,4)===6&&w.c===8,"a day");s.sav=10;ok(M.due(s,w,true,6)===12&&w.c===2&&s.sav===4,"then the bank",[w.c,s.sav]);ok(M.due(s,w,true,7)===-1&&s.flat===null&&w.c===2&&s.sav===4,"short: the lease ends, nothing owed");
 const r=M.load({flat:"rent",day:1}),p={c:1000};ok(M.due(r,p,true,500)===42&&r.day===500,"at most a week");ok(M.leaveFlat(r)&&!M.leaveFlat(r),"leave");const o=M.load(),q={c:200};ok(M.buyFlat(o,q,true)==="ok"&&q.c===0&&M.buyFlat(o,q,true)==="have"&&M.due(o,q,true,99)===0&&!M.leaveFlat(o),"owned for good");}
ok(M.score(M.load(),"stars",3)&&!M.score(M.load({hi:{stars:5}}),"stars",5),"best score only when beaten");
/* doors: the two games have their own lists, and only the children's has the arcade */
ok(M.doors(true).map(d=>d.id).join()==="bank,cafe1,cafe2,motors,flats,hall,tunnel","kids doors",M.doors(true).map(d=>d.id));ok(M.doors(false).map(d=>d.id).join()==="cafe1,cafe2,motorsA,flats,tunnel","adult doors",M.doors(false).map(d=>d.id));
for(const d of M.DOORS){ok(M.room(d.room),"room of "+d.id);ok(Math.abs(Math.hypot(d.n[0],d.n[1])-1)<1e-9,"way in "+d.id);}
/* every room: from the mat, every thing you use can be reached, with the same move rule the phone runs */
for(const r of M.ROOMS){const f=fs.readFileSync(__dirname+"/assets/realworld/rooms/"+r.id+".bin"),len=f.readUInt32LE(0),head=JSON.parse(f.slice(4,4+len).toString()),half=[head.size[0],head.size[1]],sp=head.spots,G=0.1;
 ok(f.length<600*1024,"small file "+r.id,f.length);ok(head.parts.every(p=>p.name==="base"),"no version-only shapes in "+r.id,head.parts.map(p=>p.name));
 const flood=blocks=>{const seen=new Set(),key=p=>Math.round(p.x/G)+","+Math.round(p.z/G),q=[{x:sp.start[0],z:sp.start[1]}],all=[q[0]];seen.add(key(q[0]));
  while(q.length){const c=q.pop();for(const[dx,dz]of[[G,0],[-G,0],[0,G],[0,-G]]){const p={x:c.x,z:c.z};H.move(p,dx,dz,half,blocks);const k=key(p);if(!seen.has(k)&&Math.hypot(p.x-c.x,p.z-c.z)>G*0.5){seen.add(k);q.push(p);all.push(p);}}}return all;};
 const open=flood(head.blocks),reach=(p,rad,what,list)=>ok((list||open).some(q=>Math.hypot(q.x-p[0],q.z-p[1])<=rad),r.id+": "+what+" within "+rad,p);
 ok(open.length>300,r.id+" has floor",open.length);
 const s0={x:sp.start[0],z:sp.start[1]};H.move(s0,0,0,half,head.blocks);ok(Math.hypot(s0.x-sp.start[0],s0.z-sp.start[1])<0.01,r.id+": you do not start inside something",[s0,sp.start]);
 /* nowhere to be stuck: from any spot you reached, the way back to the mat is open (walking is the same both ways) */
 let stuck=0;for(let i=0;i<open.length;i+=17){const c=open[i];let free=0;for(const[dx,dz]of[[0.3,0],[-0.3,0],[0,0.3],[0,-0.3]]){const p={x:c.x,z:c.z};H.move(p,dx,dz,half,head.blocks);if(Math.hypot(p.x-c.x,p.z-c.z)>0.15)free++;}if(!free)stuck++;}ok(!stuck,r.id+": no spot you cannot move from",stuck);
 if(r.id==="in_bank"){reach(sp.counter,0.3,"the counter");sp.seats.forEach((s,i)=>reach(s,1.25,"seat "+i));}
 if(r.id==="in_cafe"){reach(sp.counter,0.5,"the counter");sp.seats.forEach((s,i)=>i!==5&&i!==6&&reach(s,1.25,"seat "+i));}
 if(r.id==="in_motors")sp.cars.forEach((c,i)=>reach([c[0],c[2]],3.0,"car "+i,flood(head.blocks.concat(sp.cars.map(c=>[c[0],c[2],Math.abs(Math.cos(c[3]))*1.05+Math.abs(Math.sin(c[3]))*2.25,Math.abs(Math.sin(c[3]))*1.05+Math.abs(Math.cos(c[3]))*2.25])))));
 if(r.id==="in_tunnel"){reach(sp.line,0.4,"the throwing line");reach([0,-3.6],0.4,"out on the field");}
 if(r.id==="in_flats"){const shut=flood(head.blocks.concat([[0,2.2,0.9,0.14]]));reach(sp.desk,1.2,"the desk",shut);ok(!shut.some(q=>q.z<2.0),"the shut door keeps you out of the flat");sp.places.forEach((s,i)=>reach(s,1.3,"sofa "+i));reach(sp.bed,1.0,"the bed");}
 if(r.id==="in_hall"){sp.cabs.forEach((c,i)=>reach([c[0]+0.6,c[2]],0.9,"game "+i));reach(sp.counter,0.6,"the juice bar");sp.seats.forEach((s,i)=>reach(s,1.25,"stool "+i));reach([0,0],0.3,"the dance floor");}}
/* in the city: each doorstep is clear ground, and the shopfront behind it is solid */
{const R=require("./assets/realworld/rw_sim.js"),MAP=require("./assets/realworld/rw_map.js");globalThis.RWS=R;for(const kid of[true,false]){const W=R.world(MAP,{wash:1});M.plots(kid)(W);
 for(const d of M.doors(kid)){const[x,z]=M.spot(d);ok(!R.blockedAt(W,x,z,0.3),(kid?"kids ":"adult ")+d.id+": the doorstep is clear",[x,z]);if(d.build)ok(R.blockedAt(W,d.x+d.n[0]*2,d.z+d.n[1]*2,0.3),d.id+": the building is solid");}
 const L=M.doors(kid);for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)ok(Math.hypot(L[i].x-L[j].x,L[i].z-L[j].z)>M.BW+2,"doors apart "+L[i].id+" "+L[j].id);}}
console.log("rwin: "+(n-bad)+" of "+n+" passed");process.exit(bad?1:0);
