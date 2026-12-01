/* node test_progress_practice.js
   Proves the progress upload carries workbook / flashcard / times-table practice (job 1120), stays small, and that an old
   profile without those fields still produces a valid payload. Reads the real function out of index.html. */
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const html=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
const a=html.indexOf("function lzPracticeForSync("),b=html.indexOf("let _progressSyncBusy=",a);
if(a<0||b<0){console.log("FAIL could not find lzPracticeForSync in index.html");process.exit(1);}
const ctx={};vm.createContext(ctx);
vm.runInContext(html.slice(a,b)+";this.f=lzPracticeForSync;",ctx);
vm.runInContext("var WB_LESSONS={'3-1':{title:'Understand Equal Groups'}};",ctx);
const f=ctx.f;let fails=0;const ok=(c,m)=>{console.log((c?"PASS ":"FAIL ")+m);if(!c)fails++;};
const decks=[{id:"d1",title:"Spelling week 5",cards:new Array(10).fill({})}];
const full={id:"p1",name:"Prince",
  workbook:{best:{"3-1":7},log:[{lesson:"3-1",q:"SECRET QUESTION TEXT",correct:true,at:"2026-11-19T10:00:00Z",answer:"x",built:{big:"y".repeat(500)}},{lesson:"3-1",correct:false,at:"2026-11-20T09:00:00Z"}]},
  flash:{d1:{plays:2,last:8,best:9,at:"2026-11-20T08:00:00Z"}},
  tt:{facts:{"3x4":{state:"mastered",ms:1500},"6x7":{state:"learning",ms:9000},"7x8":{state:"learning",ms:7000}},
      sessions:[{date:"2026-11-20",correct:13,total:15,table:3,durMs:240000,answers:new Array(40).fill({q:"big"})}]}};
let p=f(full,decks);
ok(p.workbook.best["3-1"]===7,"workbook best score is sent");
ok(p.workbook.lessons["3-1"].answered===2&&p.workbook.lessons["3-1"].right===1&&p.workbook.lessons["3-1"].title==="Understand Equal Groups"&&p.workbook.lessons["3-1"].last.startsWith("2026-11-20"),"workbook lesson counts, title and last date");
ok(p.workbook.recent.length===2&&p.workbook.recent[1].ok===false,"recent workbook attempts are sent");
ok(p.flash.d1.title==="Spelling week 5"&&p.flash.d1.cards===10&&p.flash.d1.best===9&&p.flash.d1.last===8&&p.flash.d1.plays===2,"flashcard deck result with title");
ok(p.tt.factsSeen===3&&p.tt.mastered===1&&p.tt.stillLearning[0]==="6x7","times-table facts: seen, mastered, trickiest first");
ok(p.tt.sessions.length===1&&p.tt.sessions[0].correct===13&&!("answers" in p.tt.sessions[0]),"times-table rounds sent without the bulky answer list");
ok(JSON.stringify(p).indexOf("SECRET QUESTION TEXT")<0,"no question text is uploaded");
// bounded
const big={workbook:{best:{},log:Array.from({length:2000},(_,i)=>({lesson:"L"+(i%300),correct:i%2==0,at:"2026-11-20T09:00:00Z",q:"q".repeat(400)}))},flash:{},tt:{facts:{},sessions:Array.from({length:180},()=>({date:"2026-11-20",correct:1,total:15,answers:[1,2,3]}))}};
p=f(big,[]);const sz=JSON.stringify(p).length;
ok(p.workbook.recent.length===40&&p.tt.sessions.length===30&&Object.keys(p.workbook.lessons).length<=80,"recent/rounds/lessons are sliced");
ok(sz<40000,"worst-case practice block stays small ("+sz+" bytes; server limit 600000)");
// old profiles
for(const [n,old] of [["bare old profile",{id:"o1",name:"Old",sessions:[]}],["null fields",{id:"o2",workbook:null,flash:null,tt:null}],["junk fields",{id:"o3",workbook:{best:5,log:"x"},flash:{a:3},tt:{facts:7,sessions:"z"}}]]){
  let r,err=null;try{r=f(old,undefined);}catch(e){err=e;}
  ok(!err&&r&&typeof r.workbook==="object"&&typeof r.flash==="object"&&typeof r.tt==="object"&&JSON.parse(JSON.stringify(r)),n+" -> valid empty practice block, no throw");
}
ok(JSON.stringify(f({id:"o1"},[]).tt)==="{}","profile without times tables sends empty tt");
ok(JSON.stringify(f(null,[]).flash)==="{}","null profile does not throw");
const fp=JSON.stringify(full);f(full,decks);ok(JSON.stringify(full)===fp,"profile is never modified");
console.log(fails?"FAILED "+fails:"ALL PASS");process.exit(fails?1:0);
