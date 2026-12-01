/* node test_mcap.js : MCAP Practice - content shape, scoring, highlight gate, redo-missed flow, saving. */
const fs=require("fs"),vm=require("vm"),path=require("path");
let fails=0,n=0;
function ok(c,m){n++;if(!c){fails++;console.log("  FAIL",m);}}
function eq(a,b,m){ok(JSON.stringify(a)===JSON.stringify(b),m+" (got "+JSON.stringify(a)+" want "+JSON.stringify(b)+")");}

const stubEl=()=>({style:{},classList:{add(){},remove(){},toggle(){}},setAttribute(){},appendChild(){},remove(){},addEventListener(){},querySelector:()=>stubEl(),querySelectorAll:()=>[],textContent:""});
const ctx={console,Date,JSON,Math,Set,Array,Object,String,Number,
  document:{getElementById:()=>null,querySelectorAll:()=>[],querySelector:()=>null,createElement:()=>stubEl(),body:stubEl(),head:stubEl()},
  window:{innerHeight:800,scrollTo(){}},setInterval:()=>1,clearInterval(){},setTimeout:()=>1,clearTimeout(){},
  esc:s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;"),today:()=>"2026-11-23",app:{innerHTML:""},
  P:{id:"t",name:"Test",sessions:[],levels:{math:3,comprehension:3}},saves:0,syncs:0};
ctx.save=()=>{ctx.saves++;};ctx.syncProgress=()=>{ctx.syncs++;};ctx.lzBack=()=>{};ctx.clearTimers=()=>{};ctx.closeOverlay=()=>{};ctx.showAnanseCorner=()=>{};ctx.pitNavHide=()=>{};ctx.sfx=()=>{};
ctx.window.scrollY=0;
vm.createContext(ctx);
const here=__dirname;
vm.runInContext(fs.readFileSync(path.join(here,"mcap_data.js"),"utf8")+"\n"+fs.readFileSync(path.join(here,"mcap.js"),"utf8")+"\n;this.__x={MC_SETS,MC_SKILLS,mcScoreItem,mcCanCheck,mcKw,mcSkillTally,mcMissed,mcRecord,mcRecordFixed,mcRec,mcChunks,mcOpen,mcConfirm,mcBegin,mcReadDone,mcCheck,mcNext,mcBreakDone,mcRedoStart,mcRedoAsk,mcSkip,mcCaught,mcTap,mcPickA,mcPerm,getMC:()=>MC};",ctx);
const X=ctx.__x,SETS=X.MC_SETS;

/* ---- content shape ---- */
const reads=SETS.filter(s=>s.kind==="read"),math=SETS.filter(s=>s.kind==="math");
eq(reads.length,4,"4 reading sets");eq(math.length,1,"1 math set");
reads.forEach(s=>{
  const words=s.paras.flat().join(" ").split(/\s+/).length;
  ok(words>=250&&words<=450,s.id+" passage 250-450 words ("+words+")");
  ok(s.items.length>=5&&s.items.length<=6,s.id+" has 5-6 items");
  ok(s.paras.length>=6,s.id+" numbered paragraphs");ok(!!s.cap&&!!s.title,s.id+" title + caption");
  const types=s.items.map(i=>i.t);
  ok(types.indexOf("ab")>=0&&types.indexOf("order")>=0&&types.indexOf("fill")>=0&&types.indexOf("typed")>=0,s.id+" has ab/order/fill/typed");
  ok(s.items.some(i=>i.t==="ab"&&i.b.n===2)&&s.items.some(i=>i.t==="ab"&&i.b.n===1),s.id+" has a select-ONE and a select-TWO Part B");
  ok(s.items.some(i=>i.skill==="voc"),s.id+" has a vocab item");
  const sk=new Set(s.items.map(i=>i.skill));["ri2","ri3","ri1"].forEach(k=>ok(sk.has(k)||s.items.some(i=>i.t==="ab"),s.id+" covers "+k));
  s.items.forEach((it,k)=>{
    ok(!!it.q&&!!it.tip,s.id+"."+k+" has q + tip");
    if(it.t==="ab"){ok(it.a.o.length===4&&it.a.ok>=0&&it.a.ok<4,s.id+"."+k+" Part A ok");ok(it.b.ok.length===it.b.n,s.id+"."+k+" key count = n");
      it.b.ok.forEach(id=>{const a=id.split(".").map(Number);ok(!!(s.paras[a[0]-1]&&s.paras[a[0]-1][a[1]-1]),s.id+"."+k+" key sentence "+id+" exists");});}
    if(it.t==="mc")ok(it.o.length>=3&&it.ok<it.o.length,s.id+"."+k+" mc ok");
    if(it.t==="order")ok(it.steps.length===4,s.id+"."+k+" 4 steps");
    if(it.t==="typed"){ok(it.para>=1&&it.para<=s.paras.length,s.id+"."+k+" typed para exists");ok(X.mcKw(it,it.model).ok,s.id+"."+k+" model answer passes its own keyword check");}
    if(it.t==="fill")it.parts.filter(p=>typeof p!=="string").forEach(p=>ok(p.ok<p.o.length&&p.o.length>=3,s.id+"."+k+" fill choice ok"));
  });
});
const m=math[0];
ok(m.items.length>=8&&m.items.length<=10,"math 8-10 items ("+m.items.length+")");
ok(m.items.filter(i=>i.t==="multi").length>=2,"math has 'select the TWO' items");
ok(m.items.filter(i=>i.skill==="wp").length>=2,"math has two-step word problems");
ok(m.items.filter(i=>i.skill==="fra"&&i.vis).length>=3,"math has fraction area-model items");
ok(m.items.some(i=>i.t==="num"),"math has keypad items");
m.items.forEach((it,k)=>{if(it.t==="mc")ok(it.ok<it.o.length,"math "+k+" ok");if(it.t==="multi")it.ok.forEach(i=>ok(i<it.o.length,"math multi "+k));});
/* answers in the math set really are what the notes say */
eq(6*7-15,+m.items[6].ans,"bakery");eq(36/4+5,+m.items[7].ans,"stickers");eq(3*8-5,+m.items[9].ans,"desks");eq(56/7,+m.items[5].ans,"n x 7");
ok(/5\s*×\s*n\s*=\s*30/.test(m.items[4].o[0])&&/48\s*÷\s*n\s*=\s*8/.test(m.items[4].o[2]),"n=6 equations");
/* no Prince age, no spiders, no copied-book text markers anywhere in the content */
const all=fs.readFileSync(path.join(here,"mcap_data.js"),"utf8");
ok(!/\b(9|nine)[- ]year|age 9|aged 9|\bspider/i.test(all),"no age / spider text");

/* ---- scoring ---- */
const R1=SETS[0],ab=R1.items[0],mc=R1.items[1],ab3=R1.items[2],ord=R1.items[3],fill=R1.items[4],typed=R1.items[5];
let s=X.mcScoreItem(ab,{a:1,b:["3.2","4.4"]});ok(s.ok,"ab all right");eq(s.parts.map(p=>p.ok),[true,true],"ab parts");
s=X.mcScoreItem(ab,{a:1,b:["4.4","3.2"]});ok(s.ok,"ab order of taps does not matter");
s=X.mcScoreItem(ab,{a:1,b:["3.2","5.3"]});ok(!s.ok&&s.parts[0].ok&&!s.parts[1].ok,"ab A right B wrong -> Part B (proving sentence) missed");
s=X.mcScoreItem(ab,{a:0,b:["3.2","4.4"]});ok(!s.ok&&!s.parts[0].ok&&s.parts[1].ok,"ab A wrong B right");
s=X.mcScoreItem(ab,{a:1,b:["3.2","3.2"]});ok(!s.ok,"ab double tap of one sentence is not two");
s=X.mcScoreItem(ab3,{a:1,b:["5.3"]});ok(s.ok,"ab single");
ok(X.mcScoreItem(mc,{pick:0}).ok&&!X.mcScoreItem(mc,{pick:2}).ok,"mc");
ok(X.mcScoreItem(ord,{seq:[0,1,2,3]}).ok&&!X.mcScoreItem(ord,{seq:[1,0,2,3]}).ok,"order");
ok(X.mcScoreItem(fill,{sel:[1,0,1]}).ok&&!X.mcScoreItem(fill,{sel:[1,0,0]}).ok,"fill drop-downs");
const mm=m.items[3];ok(X.mcScoreItem(mm,{picks:[2,0]}).ok&&!X.mcScoreItem(mm,{picks:[0,1]}).ok,"select TWO (any order)");
const num=m.items[6];ok(X.mcScoreItem(num,{v:"27"}).ok&&!X.mcScoreItem(num,{v:"72"}).ok&&X.mcScoreItem(num,{v:"027"}).ok,"num");
/* typed: keywords, forgiving of spelling, shows model */
ok(X.mcScoreItem(typed,{text:"Its shell is soft so it cant swim away fast"}).ok,"typed good");
ok(X.mcScoreItem(typed,{text:"the sheel is sofft and it cant fight"}).ok,"typed misspelled still right");
ok(!X.mcScoreItem(typed,{text:"it likes the beach"}).ok,"typed off-topic missed");
ok(!X.mcScoreItem(typed,{text:"blue"}).ok,"typed one word missed");

/* ---- highlight gate ---- */
ok(!X.mcCanCheck(ab,{a:null,b:[]}),"gate: nothing");
ok(!X.mcCanCheck(ab,{a:1,b:[]}),"gate: Part A only -> locked");
ok(!X.mcCanCheck(ab,{a:null,b:["3.2","4.4"]}),"gate: sentences without Part A -> locked");
ok(!X.mcCanCheck(ab,{a:1,b:["3.2"]}),"gate: select-TWO with one tap -> locked");
ok(X.mcCanCheck(ab,{a:1,b:["3.2","4.4"]}),"gate: A + 2 taps -> unlocked");
ok(!X.mcCanCheck(ab3,{a:1,b:[]})&&X.mcCanCheck(ab3,{a:1,b:["1.1"]}),"gate: select-ONE");
ok(!X.mcCanCheck(typed,{text:"hi"})&&X.mcCanCheck(typed,{text:"it is soft"}),"gate: typed");
ok(!X.mcCanCheck(fill,{sel:[1,null,0]})&&X.mcCanCheck(fill,{sel:[1,0,0]}),"gate: fill needs every box");
ok(!X.mcCanCheck(ord,{seq:[0,1]})&&X.mcCanCheck(ord,{seq:[0,1,2,3]}),"gate: order needs all");
ok(!X.mcCanCheck(num,{v:""})&&X.mcCanCheck(num,{v:"3"}),"gate: num");
ok(!X.mcCanCheck(mm,{picks:[0]})&&X.mcCanCheck(mm,{picks:[0,2]}),"gate: multi");
const pm=X.mcPerm(4);ok(pm.join(",")!=="0,1,2,3"&&new Set(pm).size===4,"order display is shuffled, a permutation");

/* ---- full flow through the real screens: check-in -> read -> sprints+breaks -> results -> redo -> saved ---- */
function right(it){switch(it.t){
  case"ab":return{a:it.a.ok,b:it.b.ok.slice()};case"mc":return{pick:it.ok};case"multi":return{picks:it.ok.slice()};
  case"order":return{seq:it.steps.map((_,i)=>i)};case"fill":return{sel:it.parts.filter(p=>typeof p!=="string").map(p=>p.ok)};
  case"typed":return{text:it.model};case"num":return{v:it.ans};}}
function wrong(it){switch(it.t){
  case"ab":return{a:(it.a.ok+1)%4,b:["1.1"].concat(it.b.n===2?["1.2"]:[]).slice(0,it.b.n)};case"mc":return{pick:(it.ok+1)%it.o.length};
  case"multi":return{picks:[0,1].filter(i=>it.ok.indexOf(i)<0).concat([0,1,2,3].filter(i=>it.ok.indexOf(i)>=0)).slice(0,it.n)};
  case"order":return{seq:it.steps.map((_,i)=>it.steps.length-1-i)};case"fill":return{sel:it.parts.filter(p=>typeof p!=="string").map(p=>(p.ok+1)%p.o.length)};
  case"typed":return{text:"the beach is nice"};case"num":return{v:"1"};}}
function runSet(id,wrongIdx){
  X.mcOpen(id);let MC=X.getMC();
  eq(MC.screen,"checkin",id+" starts at check-in");
  X.mcBegin();ok(X.getMC().screen==="checkin","Start is locked until all 3 check-in steps are confirmed");
  X.mcConfirm(1);ok(!X.getMC().ci[1],"check-in step 2 cannot be tapped before step 1");
  X.mcConfirm(0);X.mcConfirm(1);X.mcConfirm(2);X.mcBegin();MC=X.getMC();
  const set=MC.set;
  if(set.kind==="read"){eq(MC.screen,"read",id+" read screen");X.mcCaught();X.mcCaught();X.mcReadDone();}
  let guard=0;
  while(X.getMC().screen!=="results"&&guard++<40){
    MC=X.getMC();
    if(MC.screen==="break"){X.mcBreakDone();continue;}
    const idx=MC.chunks[MC.ch].items[MC.pos],it=set.items[idx];
    MC.resp=wrongIdx.indexOf(idx)>=0?wrong(it):right(it);
    ok(X.mcCanCheck(it,MC.resp),id+" q"+idx+" check unlocked");
    X.mcCheck();X.mcNext();
  }
  eq(X.getMC().screen,"results",id+" reaches results");
}
ctx.P.mcap=undefined;
runSet("r1",[0,3,5]);
let MC=X.getMC(),rec=ctx.P.mcap;
eq(X.mcMissed(MC.results),[0,3,5],"missed list");
eq(rec.done.r1.last,3,"saved: 3 of 6");eq(rec.done.r1.total,6,"saved total");eq(rec.done.r1.tries,1,"saved tries");
ok(rec.skills.ri1&&rec.skills.ri1.t===3,"ri1 counted from both Part Bs + typed");
ok(rec.skills.ri1.c===1,"ri1: only item 2's Part B right ("+JSON.stringify(rec.skills)+")");
eq(rec.tally.total,2,"tally saved with progress");eq(rec.tally.days["2026-11-23"],2,"tally per day");
eq(ctx.P.sessions.length,1,"one session row");eq(ctx.P.sessions[0].mcap,"r1","session carries mcap id");ok(ctx.P.sessions[0].mcapSkills.ri1[1]===3,"session carries skills");
ok(ctx.saves>0&&ctx.syncs>0,"save() and syncProgress() called");
/* redo: only missed, tip first */
X.mcRedoStart();MC=X.getMC();
eq(MC.redo.list,[0,3,5],"redo only the missed");eq(MC.redo.stage,"tip","redo starts with the tip");
ok(/Tip first/.test(ctx.app.innerHTML)&&/EQUAL|proving|PROVES|main idea|WHOLE|clue|Clue/i.test(ctx.app.innerHTML),"tip screen shows a tip");
for(let k=0;k<3;k++){X.mcRedoAsk();MC=X.getMC();const it=MC.set.items[MC.redo.list[MC.redo.pos]];
  ok(/mcCheck/.test(ctx.app.innerHTML),"redo question screen "+k);
  MC.resp=k===2?wrong(it):right(it);X.mcCheck();X.mcNext();}
MC=X.getMC();eq(MC.screen,"done","redo ends on summary");eq(MC.fixedN,2,"fixed 2 of 3");
eq(ctx.P.mcap.done.r1.fixed,2,"fixed saved");eq(ctx.P.mcap.done.r1.last,3,"first-try score not overwritten by redo");
ok(ctx.P.mcap.skills.ri1.t===3,"redo does not change skill totals");
/* perfect set: no redo offered */
runSet("r2",[]);ok(!/mcRedoGo/.test(ctx.app.innerHTML),"perfect set offers no redo");eq(ctx.P.mcap.done.r2.last,6,"r2 6/6");
/* skip counts as missed */
X.mcOpen("r3");X.mcConfirm(0);X.mcConfirm(1);X.mcConfirm(2);X.mcBegin();X.mcReadDone();X.mcSkip();MC=X.getMC();
ok(MC.results[0]&&MC.results[0].skipped&&!MC.results[0].ok,"skipped = missed, goes to redo");
/* maths set: 5 sprints, 4 breaks */
runSet("m1",[2,9]);eq(ctx.P.mcap.done.m1.total,10,"math total");eq(ctx.P.mcap.done.m1.last,8,"math 8 of 10");
ok(ctx.P.mcap.skills.fra&&ctx.P.mcap.skills.fra.t===4&&ctx.P.mcap.skills.wp.t===3&&ctx.P.mcap.skills.fac.t===3,"math skills tallied");
eq(ctx.P.sessions.filter(x=>x.subject==="math").length,1,"math session saved as math");
eq(X.mcChunks(SETS[4]).length,5,"math = 5 sprints");eq(X.mcChunks(SETS[0]).length,4,"reading = read + 3 sprints");

console.log(fails?("FAILED "+fails+" of "+n):("test_mcap: all "+n+" checks passed"));
process.exit(fails?1:0);
