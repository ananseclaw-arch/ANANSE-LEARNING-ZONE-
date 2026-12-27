// node test_gp_rwhome.js : the rules of the home rooms and the pool (job 1227-0330)
const M=require("./assets/realworld/rw_home_sim.js"),PK=require("./assets/realworld/rw_pack.js"),P=M.POOL;
let n=0,bad=0;const ok=(c,m,v)=>{n++;if(!c){bad++;console.log("FAIL",m,v===undefined?"":JSON.stringify(v).slice(0,300));}};
// six rooms, 2 or 3 looks each, a price and words for every one
ok(M.ROOMS.length===6,"six rooms");for(const r of M.ROOMS){ok(r.looks.length>=2&&r.looks.length<=3,"looks "+r.id);ok(PK.home.price[r.id]>0,"price "+r.id);ok(!!PK.home.words.about[r.id],"about "+r.id);}
// money: nothing without enough, never twice, exact price
{const hm=M.load(),w={c:10};ok(M.buy(hm,w,PK.home.price,"theater")==="short"&&w.c===10&&!hm.own.length,"too poor");w.c=1000;ok(M.buy(hm,w,PK.home.price,"theater")==="ok"&&w.c===1000-PK.home.price.theater,"bought");const c=w.c;ok(M.buy(hm,w,PK.home.price,"theater")==="have"&&w.c===c,"not twice");ok(M.buy(hm,w,PK.home.price,"castle")==="no","no such room");
 ok(M.fitEv(hm,w,PK.home.price,"sport")==="ok"&&M.fitEv(hm,w,PK.home.price,"sport")==="have","electric kit once");
 ok(M.setLook(hm,"theater",2)&&M.look(hm,"theater")===2&&!M.setLook(hm,"theater",3)&&!M.setLook(hm,"bay",1),"looks only in owned rooms");
 const back=M.load(JSON.parse(JSON.stringify(hm)));ok(back.own.join()==="theater"&&back.look.theater===2&&back.ev.join()==="sport","save round trip",back);}
// an old save or a broken one loads as "nothing bought", never a crash
for(const junk of[undefined,null,0,"x",[],{own:"all"},{own:["x",1,null]},{look:{theater:9}},{beat:{p:["1"]}},{rp:[1,{}]},{ev:[{},5]},{car:1}]){const h=M.load(junk);ok(h.own.length===0&&h.rp.length===0&&h.ev.length===0&&h.car===0&&h.beat===null,"junk",junk);}
// the gallery shows exactly what the save says was won
{const tracks={a:"Harbour",b:"Ring",c:"Hill"},heroes=[{id:"h1",name:"Ato",col:"#f00",act:"hoops"},{id:"h2",name:"Esi",col:"#0f0",act:"beat"}],goals={h1:[{n:1,name:"One"},{n:2,name:"Two"},{n:3,name:"Three"}]};
 const e=M.gallery({tracks,heroes,goals});ok(!e.cups.length&&!e.jerseys.length,"new player: empty");
 const G=M.gallery({tracks,heroes,goals,tk:{best:{a:{p:1},b:{p:3},c:{p:4}}},hs:{by:{h1:{g:2},h2:{g:6}}},race:{a:{place:2},zz:{place:1}},troph:[{type:"t",label:"Spelling"},{type:"t",label:"Spelling"},{}]});
 ok(G.cups.map(q=>q.key).join()==="tk:a,tk:b,gp:a,path:h2,lz:t:Spelling","cups",G.cups.map(q=>q.key));ok(G.jerseys.map(q=>q.key).join()==="j:tk:a,j:h11,j:h12","shirts",G.jerseys.map(q=>q.key));}
// beat
{const b=M.newBeat();ok(M.beatOk(b),"new beat ok");ok(M.toggle(b,3,2)&&b.p[3][2]==="1"&&!M.toggle(b,4,0)&&!M.toggle(b,0,8),"toggle");ok(M.hits(b,0).includes(0),"kick on the first step");ok(M.stepSec(b)>0.2&&M.stepSec(b)<0.5,"tempo");}
// replays: two are kept, the newest first
{const line=Array.from({length:32},(_,i)=>i),r=c=>({v:1,cid:c,laps:1,dt:0.4,len:500,line,k:[{me:1,d:[0,100,200,300]}]}),hm=M.load();M.addReplay(hm,r("a"));M.addReplay(hm,r("b"));M.addReplay(hm,r("c"));ok(hm.rp.map(q=>q.cid).join()==="c,b","two kept");ok(!M.addReplay(hm,{}),"bad one refused");ok(Math.abs(M.replayAt(r("a"),0.6)[0].d-0.15)<1e-9,"between two points");}
// random walking in a room never leaves it and never stands inside furniture
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
{const half=[5,6],blocks=[[0,0,1,1],[3,-4,0.5,2],[-4.6,5,0.4,1]];let out=0,inside=0,pos={x:2,z:3};for(let i=0;i<60000;i++){M.move(pos,(rnd()-0.5)*0.24,(rnd()-0.5)*0.24,half,blocks);if(Math.abs(pos.x)>half[0]||Math.abs(pos.z)>half[1])out++;for(const b of blocks)if(Math.abs(pos.x-b[0])<b[2]+0.25&&Math.abs(pos.z-b[1])<b[3]+0.25)inside++;}ok(!out,"stays in the room",out);ok(inside<30,"walks round the furniture",inside);}
// the pool: from every spot, "swim to the steps" gets him out; random paddling never leaves the basin; nobody stays under
let slow=0,stuck=0,leak=0,longest=0;
for(let u=P.u0+0.4;u<=P.u1-0.4;u+=0.6)for(let v=P.v0+0.4;v<=P.v1-0.3;v+=0.6)for(const h of[1.2,1.8]){const s=M.newSwim(u,v,rnd()*6.3);s.auto=1;let t=0;for(;t<60&&!s.out;t+=1/30)M.swimStep(s,{},1/30,h);if(!s.out)stuck++;else{if(t>30)slow++;if(!(s.v>P.v1&&s.u>=P.u0&&s.u<=P.u1))leak++;}}
ok(!stuck,"out from everywhere",stuck);ok(!slow,"out within 30 s",slow);ok(!leak,"always on the deck at the steps end",leak);
{let s=M.newSwim(20,0,0),outside=0,dir={mx:0,mz:0};for(let i=0;i<200000;i++){if(i%45===0)dir={mx:rnd()*2-1,mz:rnd()*2-1};if(i%700===0)M.dive(s);if(i%1900===0)M.float(s);M.swimStep(s,dir,1/30,1.7);if(s.out){s=M.newSwim(15+rnd()*10,-9+rnd()*18,rnd()*6);continue;}if(!(s.u>P.u0&&s.u<P.u1&&s.v>P.v0&&s.v<P.v1))outside++;if(s.mode==="under")longest=Math.max(longest,s.air);}
 ok(!outside,"never through a wall",outside);ok(longest<=9.1,"comes up by himself",longest);}
for(const[u,v]of M.LOUNGERS)ok(!M.inPool(u,v)&&M.lounger(u,v)>=0,"lounger on dry land",[u,v]);
// the children's words carry nothing grown-up
ok(!/beer|wine|cocktail|champagne|whisk|vodka|drunk|club|casino|bet\b|date\b|girlfriend|police|gun/i.test(JSON.stringify(PK.home.words)),"kids words are clean");
console.log("rwhome:",n-bad,"of",n,"passed");process.exit(bad?1:0);
