/* ============================================================
   MCAP PRACTICE - engine + screens (own file; inlined into index.html together with mcap_data.js)
   Why: spring MCAP (Grade 3) asks for Part A/Part B, tap-the-evidence, order-the-steps, drop-down and typed answers.
   Prince's gaps (conference 2026-11-23): RI.3.1 proving sentence, RI.3.2 main idea, RI.3.3 order/cause, and starting + staying on task alone.
   Flow per set:  3-step check-in -> (reading: read the passage, timed) -> sprints of 2 questions, each timed, with a 1-minute stretch
                  -> results by skill -> redo ONLY the missed ones (tip first) -> saved to P.mcap + P.sessions (parent report).
   Pure helpers (mcScoreItem, mcCanCheck, mcKw, mcRecord, mcChunks...) have no DOM so test_mcap.js can run them in node.
   Edit this file / mcap_data.js, then run: python3 inline_lessons.py
   ============================================================ */
const MC_CFG={readSec:300,sprintSec:360,breakSec:60,mathSprintSec:420};
let MC=null,MC_INT=null,MC_TOAST=null;
function mcNow(){return Date.now();}
function mcSet(id){return MC_SETS.find(s=>s.id===id)||null;}
function mcRec(){
  if(typeof P==="undefined"||!P)return{done:{},skills:{},hist:[],tally:{total:0,days:{},sets:{}}};
  if(!P.mcap||typeof P.mcap!=="object")P.mcap={};
  const r=P.mcap;
  if(!r.done||typeof r.done!=="object")r.done={};
  if(!r.skills||typeof r.skills!=="object")r.skills={};
  if(!Array.isArray(r.hist))r.hist=[];
  if(!r.tally||typeof r.tally!=="object")r.tally={};
  if(typeof r.tally.total!=="number")r.tally.total=0;
  if(!r.tally.days)r.tally.days={};
  if(!r.tally.sets)r.tally.sets={};
  return r;
}
function mcChunks(set){
  const n=set.items.length,out=[];
  if(set.kind==="read")out.push({k:"read"});
  for(let i=0;i<n;i+=2)out.push({k:"q",items:i+1<n?[i,i+1]:[i]});
  return out;
}
function mcPerm(n){const base=[];for(let i=0;i<n;i++)base.push((i+2)%n);return n<3?base.reverse():base;}
function mcNewResp(item){
  switch(item.t){
    case"ab":return{a:null,b:[]};
    case"mc":return{pick:null};
    case"multi":return{picks:[]};
    case"order":return{seq:[]};
    case"fill":return{sel:item.parts.filter(p=>typeof p!=="string").map(()=>null)};
    case"typed":return{text:""};
    case"num":return{v:""};
  }
  return{};
}
function mcNeed(item){return item.t==="ab"?item.b.n:(item.t==="multi"?item.n:0);}
/* the highlight gate: Part B needs Part A answered AND exactly n sentences tapped in the passage before Check unlocks */
function mcCanCheck(item,resp){
  if(!item||!resp)return false;
  switch(item.t){
    case"ab":return resp.a!==null&&resp.b.length===item.b.n;
    case"mc":return resp.pick!==null;
    case"multi":return resp.picks.length===item.n;
    case"order":return resp.seq.length===item.steps.length;
    case"fill":return resp.sel.every(x=>x!==null);
    case"typed":return String(resp.text||"").trim().length>=3;
    case"num":return String(resp.v||"")!=="";
  }
  return false;
}
function mcLev(a,b){const m=a.length,n=b.length;if(!m)return n;if(!n)return m;let p=[];for(let j=0;j<=n;j++)p[j]=j;for(let i=1;i<=m;i++){let c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c;}return p[n];}
/* typed answers: keyword groups; a word matches a stem if it starts with it or is one letter off (spelling is never marked wrong) */
function mcKw(item,text){
  const words=String(text||"").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  let hits=0;
  (item.kw||[]).forEach(group=>{
    const hit=group.some(k=>words.some(w=>w===k||(k.length>=3&&w.length>=3&&w.indexOf(k)===0)||(k.length>=3&&w.length>=3&&k.indexOf(w)===0&&w.length>=k.length-1)||(k.length>=4&&w.length>=4&&mcLev(w,k)<=1)));
    if(hit)hits++;
  });
  return{hits,ok:hits>=(item.need||(item.kw||[]).length)};
}
function mcScoreItem(item,resp){
  let ok=false,parts=[];
  switch(item.t){
    case"ab":{
      const aOk=resp.a===item.a.ok;
      const bs=resp.b||[];
      const bOk=bs.length===item.b.n&&new Set(bs).size===bs.length&&bs.every(x=>item.b.ok.indexOf(x)>=0);
      parts=[{skill:item.skill,ok:aOk},{skill:"ri1",ok:bOk}];ok=aOk&&bOk;break;}
    case"mc":ok=resp.pick===item.ok;parts=[{skill:item.skill,ok}];break;
    case"multi":{const p=(resp.picks||[]).slice().sort().join(","),k=item.ok.slice().sort().join(",");ok=p===k;parts=[{skill:item.skill,ok}];break;}
    case"order":ok=(resp.seq||[]).join(",")===item.steps.map((_,i)=>i).join(",");parts=[{skill:item.skill,ok}];break;
    case"fill":{let k=0;ok=item.parts.every(p=>{if(typeof p==="string")return true;return resp.sel[k++]===p.ok;});parts=[{skill:item.skill,ok}];break;}
    case"typed":ok=mcKw(item,resp.text).ok;parts=[{skill:item.skill,ok}];break;
    case"num":ok=String(resp.v||"").replace(/^0+(?=\d)/,"")===String(item.ans);parts=[{skill:item.skill,ok}];break;
  }
  return{ok,parts};
}
function mcSkillTally(results){
  const sk={};
  results.forEach(r=>{if(!r)return;r.parts.forEach(p=>{const s=sk[p.skill]||(sk[p.skill]={c:0,t:0});s.t++;if(p.ok)s.c++;});});
  return sk;
}
function mcMissed(results){const out=[];results.forEach((r,i)=>{if(!r||!r.ok)out.push(i);});return out;}
function mcAnswerText(item,set){
  const sent=id=>{const a=id.split(".");return set&&set.paras?'"'+set.paras[+a[0]-1][+a[1]-1]+'"':id;};
  switch(item.t){
    case"ab":return"Part A: "+item.a.o[item.a.ok]+"  Part B: "+item.b.ok.map(sent).join(" ");
    case"mc":return item.o[item.ok];
    case"multi":return item.ok.map(i=>item.o[i]).join("  and  ");
    case"order":return item.steps.map((s,i)=>(i+1)+". "+s).join("  ");
    case"fill":{let k=0;return item.parts.map(p=>typeof p==="string"?p:p.o[p.ok]).join("");}
    case"typed":return item.model;
    case"num":return item.ans;
  }
  return"";
}
/* ---------- saving: P.mcap (additive) + a P.sessions row so the parent report and progress sync see it ---------- */
function mcRecord(set,results,extra){
  extra=extra||{};
  const rec=mcRec(),sk=mcSkillTally(results),total=results.length,correct=results.filter(r=>r&&r.ok).length;
  const prev=rec.done[set.id],day=typeof today==="function"?today():"";
  rec.done[set.id]={date:day,best:Math.max(prev?prev.best:0,correct),last:correct,total,tries:(prev?prev.tries:0)+1,fixed:0,missed:total-correct,skills:sk};
  Object.keys(sk).forEach(k=>{const s=rec.skills[k]||(rec.skills[k]={c:0,t:0});s.c+=sk[k].c;s.t+=sk[k].t;});
  const flat={};Object.keys(sk).forEach(k=>{flat[k]=[sk[k].c,sk[k].t];});
  rec.hist.push({date:day,set:set.id,c:correct,t:total,skills:flat,min:Math.round((extra.durMs||0)/60000),tally:extra.tally||0,fixed:0,at:mcNow()});
  rec.hist=rec.hist.slice(-80);rec.last=set.id;
  if(typeof P!=="undefined"&&P&&Array.isArray(P.sessions)){
    P.sessions.push({date:day,subject:set.kind==="math"?"math":"comprehension",correct,total,lvlAvg:(P.levels&&P.levels[set.kind==="math"?"math":"comprehension"])||1,xp:0,t:mcNow(),durMs:extra.durMs||0,
      wpC:0,wpT:0,recallC:correct,recallT:total,reviewC:0,reviewT:0,mfC:0,mfT:0,lesson:null,warmup:false,mcap:set.id,mcapSkills:flat});
    P.sessions=P.sessions.slice(-3000);
  }
  if(typeof save==="function")save();
  if(typeof syncProgress==="function")syncProgress("finish");
  return rec.done[set.id];
}
function mcRecordFixed(set,fixed){
  const rec=mcRec(),d=rec.done[set.id];if(d)d.fixed=fixed;
  for(let i=rec.hist.length-1;i>=0;i--)if(rec.hist[i].set===set.id){rec.hist[i].fixed=fixed;break;}
  if(typeof save==="function")save();
  if(typeof syncProgress==="function")syncProgress("finish");
}
function mcTallyAdd(setId){
  const t=mcRec().tally,day=typeof today==="function"?today():"";
  t.total++;t.days[day]=(t.days[day]||0)+1;t.sets[setId]=(t.sets[setId]||0)+1;
  if(typeof save==="function")save();
  return t.total;
}

/* ============================ screens ============================ */
function mcCss(){
  if(typeof document==="undefined"||document.getElementById("mcCss"))return;
  const st=document.createElement("style");st.id="mcCss";
  st.textContent=[
  "html:has(.mc-wrap),html:has(.mc-big),body:has(.mc-wrap),body:has(.mc-big){background:#16264a!important}",
  ".mc-wrap{max-width:620px;margin:0 auto;padding:6px 14px 150px;font-family:'Fredoka','Nunito',ui-rounded,system-ui,-apple-system,'Segoe UI',sans-serif;color:#2d221c}",
  ".mc-top{display:flex;align-items:center;gap:8px;margin:0 0 10px}",
  ".mc-timer{flex:1;min-width:0;background:#fff;border:2.5px solid #2d221c;border-radius:14px;padding:5px 10px 6px;box-shadow:0 3px 0 #2d221c}",
  ".mc-timer .row{display:flex;justify-content:space-between;gap:8px;font-size:13px;font-weight:700;color:#5b4a3d}",
  ".mc-timer .row b{font-size:17px;color:#2d221c;font-variant-numeric:tabular-nums}",
  ".mc-bar-t{height:7px;border-radius:5px;background:#e8e0d2;overflow:hidden;margin-top:3px}.mc-bar-t u{display:block;height:100%;width:100%;background:#4361ee;border-radius:5px;transition:width .9s linear}",
  ".mc-timer.late .mc-bar-t u{background:#ff9f1c}.mc-timer.late .row b{color:#a05a00}",
  ".mc-tally{flex:0 0 auto;min-height:44px;padding:4px 12px;border:2.5px solid #2d221c;border-radius:14px;background:#d8f3dc;font:inherit;font-size:14px;font-weight:800;color:#2d221c;box-shadow:0 3px 0 #2d221c;cursor:pointer;line-height:1.1;text-align:center}",
  ".mc-tally b{display:block;font-size:18px}.mc-tally:active{transform:translateY(3px);box-shadow:none}",
  ".mc-card{background:#fff;border:3px solid #2d221c;border-radius:18px;padding:14px 16px;box-shadow:0 5px 0 #2d221c;margin-bottom:14px;color:#2d221c}",
  ".mc-q{background:#fff3d6}.mc-kick{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#a05a00}",
  ".mc-qtext{font-size:19px;font-weight:600;line-height:1.35;margin:4px 0 0}",
  ".mc-ctx{margin:8px 0 0;padding:8px 10px;border-left:5px solid #ff9f1c;background:#fffdf5;font-size:16px;line-height:1.5;border-radius:6px}",
  ".mc-vis{margin:6px 0 4px}.mc-bar{margin:4px 0}.mc-bar svg{width:100%;max-width:330px;height:auto;display:block}.mc-bar small{display:block;font-weight:700;font-size:14px}",
  ".mc-tools{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}",
  ".mc-chip{display:inline-flex;align-items:center;gap:6px;padding:8px 13px;min-height:40px;border:2.5px solid #2d221c;border-radius:999px;background:#fff;font:inherit;font-weight:700;font-size:14px;cursor:pointer;color:#2d221c}",
  ".mc-chip.on{background:#ffd60a}",
  ".mc-skip{display:block;margin:2px auto 10px;background:none;border:0;font:inherit;font-size:14px;font-weight:600;color:#7b6a5c;text-decoration:underline;cursor:pointer;padding:8px}",
  ".mc-opts{display:flex;flex-direction:column;gap:10px;margin-bottom:12px}",
  ".mc-opt{display:flex;align-items:center;gap:12px;text-align:left;padding:12px 14px;min-height:54px;border:3px solid #2d221c;border-radius:16px;background:#fff;font:inherit;font-size:17px;font-weight:600;color:#2d221c;cursor:pointer;box-shadow:0 3px 0 #2d221c}",
  ".mc-opt .ltr{flex:0 0 30px;height:30px;border-radius:50%;background:#fff3d6;border:2.5px solid #2d221c;display:grid;place-items:center;font-size:14px;font-weight:800}",
  ".mc-opt.pick{background:#ffd60a}.mc-opt:disabled{cursor:default}.mc-opt.pick:disabled{background:#ffe9a8}",
  ".mc-step{display:flex;align-items:center;gap:12px}.mc-step .ltr{background:#fff}.mc-step.pick .ltr{background:#2d221c;color:#fff}",
  ".mc-fillbox{font-size:19px;line-height:2.3;font-weight:600}.mc-fillbox select{font:inherit;font-weight:700;font-size:17px;padding:8px 10px;margin:2px 3px;min-height:44px;border:3px solid #2d221c;border-radius:12px;background:#fff8e1;color:#2d221c;max-width:100%}",
  ".mc-fillbox select.set{background:#ffd60a}",
  ".mc-typed{width:100%;min-height:110px;font:inherit;font-size:18px;padding:12px;border:3px solid #2d221c;border-radius:14px;background:#fff;color:#2d221c;box-sizing:border-box;resize:vertical}",
  ".mc-num{width:130px;font:inherit;font-weight:800;font-size:30px;text-align:center;padding:10px;border:3px solid #2d221c;border-radius:14px;background:#fff;color:#2d221c}",
  ".mc-pass{font-family:'Lexend','Atkinson Hyperlegible',system-ui,-apple-system,'Segoe UI',sans-serif;font-size:17px;line-height:1.95;background:#fffdf5;position:relative}",
  ".mc-pass h2{margin:0 0 2px;font-size:22px;line-height:1.2;color:#7a4a00!important;font-family:inherit}.mc-cap{margin:0 0 10px;font-size:14px;font-style:italic;color:#6b5848}",
  ".mc-para{display:flex;gap:8px;align-items:flex-start;margin:0 0 8px;padding:2px 4px;border-radius:10px}",
  ".mc-para.focus{background:#fff0b3;outline:3px solid #ff9f1c}",
  ".mc-pn{flex:0 0 auto;min-width:44px;min-height:44px;margin-top:2px;border:2.5px solid #2d221c;border-radius:12px;background:#fff3d6;font:inherit;font-size:14px;font-weight:800;color:#2d221c;cursor:pointer;line-height:1.15;padding:2px 4px}",
  ".mc-pn.seen{background:#d8f3dc}",
  ".mc-para p{margin:0;flex:1;min-width:0}",
  ".mc-sen{padding:2px 3px;border-radius:6px;-webkit-box-decoration-break:clone;box-decoration-break:clone}",
  ".mc-tap .mc-sen{cursor:pointer;border-bottom:2px dashed rgba(45,34,28,.28)}.mc-tap .mc-sen:active{background:rgba(67,97,238,.14)}",
  ".mc-sen.pick{background:#ffd60a;border-bottom:2px solid #2d221c;box-shadow:2px 2px 0 #2d221c}",
  ".mc-lock{opacity:.55;pointer-events:none}",
  ".mc-bsticky{position:sticky;top:58px;z-index:25;background:#16264a;padding:8px 2px 8px;margin:0 -2px 6px;border-bottom:2px solid rgba(255,255,255,.18)}.mc-bhint{margin:0 0 8px;font-weight:800;font-size:16px;color:#ffe3a8}",
  ".mc-msg{border:3px solid #2d221c;border-radius:16px;padding:12px 14px;margin-bottom:14px;font-weight:600;line-height:1.4;font-size:16px;scroll-margin-bottom:120px}",
  ".mc-msg.ok{background:#d8f3dc}.mc-msg.no{background:#ffe9d6}.mc-msg b{display:block;font-size:17px;margin-bottom:2px}.mc-msg small{display:block;margin-top:6px;font-weight:600;font-size:15px}",
  ".mc-foot{position:fixed!important;left:0;right:0;bottom:0;z-index:30;margin:0!important;padding:10px 14px calc(10px + env(safe-area-inset-bottom,0px))!important;border-radius:0!important;background:rgba(255,253,245,.97)!important;border-top:3px solid #2d221c!important;display:flex;justify-content:center;gap:10px}",
  ".mc-foot button{display:block;width:100%;max-width:560px;min-height:54px;border:3px solid #2d221c;border-radius:16px;background:#ff9f1c;color:#2d221c!important;font:inherit;font-size:19px;font-weight:800;box-shadow:0 4px 0 #2d221c;cursor:pointer}",
  ".mc-foot button:disabled{background:#e8e0d2;color:#8a7b6c!important;box-shadow:none;cursor:default}.mc-foot button.next{background:#2f9e5b;color:#fff!important}",
  ".mc-sheet-back{position:fixed;inset:0;z-index:40;background:rgba(15,20,40,.55)}",
  ".mc-sheet{position:fixed;left:0;right:0;bottom:0;z-index:41;max-height:72vh;max-height:72dvh;display:flex;flex-direction:column;background:#fffdf5;color:#2d221c;border:3px solid #2d221c;border-bottom:0;border-radius:22px 22px 0 0;box-shadow:0 -8px 30px rgba(0,0,0,.35);max-width:640px;margin:0 auto}",
  ".mc-sheet-body{overflow:auto;padding:10px 14px 6px;-webkit-overflow-scrolling:touch}",
  ".mc-sheet-done{margin:8px 14px calc(12px + env(safe-area-inset-bottom,0px));min-height:50px;border:3px solid #2d221c;border-radius:16px;background:#ff9f1c;font:inherit;font-size:17px;font-weight:800;color:#2d221c;box-shadow:0 4px 0 #2d221c;cursor:pointer}",
  ".mc-line{position:fixed;left:8px;right:8px;z-index:60;height:0;pointer-events:none;max-width:640px;margin:0 auto}",
  ".mc-line-bar{position:absolute;left:0;right:56px;top:-4px;height:8px;border-radius:5px;background:#ff3d71;box-shadow:0 0 0 2px #fff,0 2px 6px rgba(0,0,0,.3)}",
  ".mc-line-h{position:absolute;right:0;top:-24px;width:52px;height:48px;border-radius:16px;border:3px solid #2d221c;background:#ffd60a;font-size:22px;font-weight:800;pointer-events:auto;touch-action:none;cursor:grab;color:#2d221c;box-shadow:0 3px 0 #2d221c}",
  ".mc-big{text-align:center;max-width:520px;margin:0 auto;padding:10px 14px 40px;font-family:'Fredoka','Nunito',ui-rounded,system-ui,sans-serif;color:#2d221c}",
  ".mc-big h1{font-size:26px;margin:6px 0;color:#fff!important}.mc-big p{margin:6px 0}",
  ".mc-step3{text-align:left;margin-bottom:12px}.mc-step3.lock{opacity:.45}.mc-step3 .qq{font-size:13px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#a05a00}",
  ".mc-step3 .aa{font-size:19px;font-weight:700;line-height:1.35;margin:4px 0 10px}",
  ".mc-step3 button{width:100%;min-height:50px;border:3px solid #2d221c;border-radius:14px;background:#ff9f1c;font:inherit;font-size:17px;font-weight:800;color:#2d221c;box-shadow:0 3px 0 #2d221c;cursor:pointer}",
  ".mc-step3.done button{background:#d8f3dc;box-shadow:none}",
  ".mc-bigbtn{display:block;width:100%;min-height:56px;margin-top:10px;border:3px solid #2d221c;border-radius:16px;background:#ff9f1c;font:inherit;font-size:19px;font-weight:800;color:#2d221c;box-shadow:0 4px 0 #2d221c;cursor:pointer}",
  ".mc-bigbtn.alt{background:#fff}.mc-bigbtn:disabled{background:#e8e0d2;color:#8a7b6c;box-shadow:none}",
  ".mc-clock{font-size:54px;font-weight:800;font-variant-numeric:tabular-nums;color:#4361ee;margin:6px 0}",
  ".mc-skillrow{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 0;border-bottom:2px dashed rgba(45,34,28,.2);text-align:left}",
  ".mc-skillrow b{font-size:17px;display:block}.mc-skillrow small{font-weight:600;font-size:14px;color:#6b5848}",
  ".mc-dots{font-size:20px;letter-spacing:2px;white-space:nowrap}",
  ".mc-setcard{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:12px 14px;margin:0 0 10px;border:3px solid #2d221c;border-radius:18px;background:#fff;font:inherit;color:#2d221c;cursor:pointer;box-shadow:0 4px 0 #2d221c}",
  ".mc-setcard em{font-style:normal;font-size:34px}.mc-setcard b{display:block;font-size:18px;line-height:1.2}.mc-setcard small{display:block;font-weight:600;font-size:14px;color:#6b5848;margin-top:2px}",
  ".mc-home{background:#fff3d6;border:3px solid #2d221c;border-radius:20px;padding:14px 16px;margin:12px 0;box-shadow:0 5px 0 #2d221c;color:#2d221c}.mc-home h2{margin:2px 0;font-size:22px;color:#2d221c!important}.mc-home p{margin:0 0 10px;font-size:15px;font-weight:600}",
  ".mc-home button{width:100%;min-height:52px;border:3px solid #2d221c;border-radius:16px;background:#ff9f1c;font:inherit;font-size:18px;font-weight:800;color:#2d221c;box-shadow:0 4px 0 #2d221c;cursor:pointer}",
  ".mc-toast{position:fixed;left:50%;top:70px;transform:translateX(-50%);z-index:70;background:#2f9e5b;color:#fff;border:3px solid #2d221c;border-radius:999px;padding:8px 18px;font-weight:800;font-size:16px}",
  "@media(min-width:700px){.mc-wrap{max-width:760px;padding-top:16px}.mc-qtext{font-size:22px}.mc-pass{font-size:19px}.mc-opt{font-size:19px}}"
  ].join("\n");
  document.head.appendChild(st);
}
function mcEnter(){
  mcCss();
  if(typeof clearTimers==="function")clearTimers();
  if(typeof closeOverlay==="function")closeOverlay();
  if(document.body&&document.body.classList)document.body.classList.add("focus");
  if(typeof showAnanseCorner==="function")showAnanseCorner(false);
  if(typeof pitNavHide==="function")pitNavHide();
}
function mcBackTo(fn,label,confirm){
  if(typeof lzBack==="function")lzBack(fn,label,confirm?{exit:true,confirm}:undefined);
}
function mcStop(){
  if(MC_INT){clearInterval(MC_INT);MC_INT=null;}
  const l=typeof document!=="undefined"&&document.getElementById("mcLine");if(l)l.remove();
  if(typeof lzkClose==="function")try{lzkClose();}catch(e){}
  MC=null;
}
function mcLeave(){mcStop();if(typeof renderHome==="function")renderHome();}
function mcPaceSec(kind){return kind==="read"?MC_CFG.readSec:(MC&&MC.set.kind==="math"?MC_CFG.mathSprintSec:MC_CFG.sprintSec);}
function mcTimerStart(sec){
  const n=mcNow();MC.t={dur:sec,start:n,end:n+sec*1000};
  if(!MC_INT)MC_INT=setInterval(mcTick,500);
  mcTick();
}
function mcFmt(s){s=Math.max(0,Math.round(s));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");}
function mcTick(){
  if(!MC||typeof document==="undefined"){if(MC_INT){clearInterval(MC_INT);MC_INT=null;}return;}
  if(!document.getElementById("mcRoot")&&!document.getElementById("mcBreak")){if(MC_INT){clearInterval(MC_INT);MC_INT=null;}const l=document.getElementById("mcLine");if(l&&!document.getElementById("mcResults")&&!document.getElementById("mcTip"))l.remove();return;}
  if(!MC.t)return;
  const left=(MC.t.end-mcNow())/1000,tm=document.getElementById("mcTime"),fill=document.getElementById("mcFill"),box=document.getElementById("mcTimer");
  const late=left<=0;
  if(tm)tm.textContent=late?(MC.screen==="break"?"0:00":"+"+mcFmt(-left)):mcFmt(left);
  if(fill)fill.style.width=Math.max(0,Math.min(100,left/MC.t.dur*100))+"%";
  if(box)box.classList.toggle("late",late&&MC.screen!=="break");
  const lab=document.getElementById("mcTLab");if(lab)lab.textContent=late&&MC.screen!=="break"?"Take your time. Finish this one.":MC.tlabel||"";
  if(MC.screen==="break"){const b=document.getElementById("mcBreakGo");if(b)b.disabled=!late;const c=document.getElementById("mcClock");if(c)c.textContent=mcFmt(left);}
}
function mcToast(msg){
  if(typeof document==="undefined")return;
  let t=document.getElementById("mcToast");if(!t){t=document.createElement("div");t.id="mcToast";t.className="mc-toast";t.setAttribute("role","status");document.body.appendChild(t);}
  t.textContent=msg;t.hidden=false;clearTimeout(MC_TOAST);MC_TOAST=setTimeout(()=>{t.hidden=true;},1400);
}
function mcCaught(){
  if(!MC)return;
  const n=mcTallyAdd(MC.set.id);MC.tally++;
  const el=document.getElementById("mcTal");if(el)el.textContent=MC.tally;
  mcToast("Nice catch! You got back on track ✋");
  return n;
}
function mcTopBar(label,noTimer){
  const tally='<button class="mc-tally" onclick="mcCaught()" aria-label="I caught myself and got back on track. Count so far this set: '+MC.tally+'">✋ Caught myself<b id="mcTal">'+MC.tally+'</b></button>';
  if(noTimer)return '<div class="mc-top"><div class="mc-timer" style="box-shadow:0 3px 0 #2d221c"><div class="row"><span id="mcTLab">'+esc(label||"")+'</span></div></div>'+tally+'</div>';
  return '<div class="mc-top"><div class="mc-timer" id="mcTimer" aria-label="Quiet timer"><div class="row"><span id="mcTLab">'+esc(label||"")+'</span><span>⏱ <b id="mcTime">0:00</b></span></div><div class="mc-bar-t"><u id="mcFill"></u></div></div>'+tally+'</div>';
}

/* ---------- entry: the sets list ---------- */
function mcHomeCardHTML(){
  if(typeof P==="undefined"||!P)return"";
  mcCss();
  const done=Object.keys(mcRec().done).length;
  return '<section class="mc-home" aria-label="MCAP practice"><div class="mc-kick">🎯 MCAP PRACTICE</div><h2>Get ready for the test</h2>'
   +'<p>Read a passage, find the proof, then do maths. One question at a time'+(done?' · '+done+' of '+MC_SETS.length+' sets done':'')+'</p>'
   +'<button onclick="mcHome()">Open MCAP Practice ▶</button></section>';
}
function mcHome(){
  if(typeof P==="undefined"||!P)return;
  mcStop();mcEnter();
  const card=s=>{
    const d=mcRec().done[s.id];
    const sub=d?'Last: '+d.last+' of '+d.total+' · best '+d.best+(d.fixed?' · fixed '+d.fixed:''):(s.kind==="read"?s.topic+' · '+s.items.length+' questions':s.items.length+' questions');
    return '<button class="mc-setcard" onclick="mcOpen(\''+s.id+'\')"><em aria-hidden="true">'+s.icon+'</em><span><b>'+esc(s.title)+'</b><small>'+esc(sub)+'</small></span></button>';
  };
  const h2='<h2 style="color:#fff;font-size:18px;margin:12px 2px 6px">';
  app.innerHTML='<div class="mc-wrap fadein" id="mcHome"><h1 style="color:#fff;font-size:26px;margin:0 0 4px">🎯 MCAP Practice</h1>'
   +'<p style="color:#fff;font-weight:600;margin:0 0 14px">Practice like the real test. Short sprints, a stretch break, and a tip for every one you miss.</p>'
   +h2+'Reading · true stories and science</h2>'+MC_SETS.filter(s=>s.kind==="read").map(card).join("")
   +h2+'Maths</h2>'+MC_SETS.filter(s=>s.kind==="math").map(card).join("")+'</div>';
  mcBackTo(()=>{mcStop();renderHome();},"Home");
  window.scrollTo&&window.scrollTo(0,0);
}
function mcOpen(id){
  const set=mcSet(id);if(!set||typeof P==="undefined"||!P)return;
  mcStop();mcEnter();
  const chunks=mcChunks(set);
  MC={set,screen:"checkin",ci:[false,false,false],chunks,ch:0,pos:0,results:new Array(set.items.length).fill(null),resp:null,fb:false,t:null,tlabel:"",
    tally:0,start:mcNow(),spentMs:0,redo:null,sheet:false,line:{on:false,top:Math.round((window.innerHeight||800)*.55)},seen:{},focusPara:0,perms:{}};
  mcRenderCheckin();
}
function mcRenderCheckin(){
  const s=MC.set,n=s.items.length,read=s.kind==="read";
  const steps=[
   ["What passage am I on?",read?'"'+s.title+'"':"The maths set: "+s.title.replace("Maths: ","")],
   ["What is my first step?",read?"Read the whole passage once. Put my finger on each paragraph number.":"Read question 1 and say it in my own words."],
   ["How will I know I'm done?","When I have answered all "+n+" questions"+(read?" and the stretch breaks are finished.":" and finished every stretch break.")]];
  const all=MC.ci.every(Boolean);
  let html='<div class="mc-big fadein" id="mcCheckin"><div style="font-size:46px" aria-hidden="true">'+s.icon+'</div><h1>Check-in</h1><p style="color:#fff;font-weight:600">Say each answer out loud, then tap.</p><div style="height:10px"></div>';
  steps.forEach((st,i)=>{
    const open=i===0||MC.ci[i-1],done=MC.ci[i];
    html+='<div class="mc-card mc-step3'+(done?' done':'')+(open?'':' lock')+'" id="mcStep'+i+'"><div class="qq">'+(i+1)+' of 3 · '+esc(st[0])+'</div><div class="aa">'+esc(st[1])+'</div>'
     +'<button '+((!open||done)?'disabled ':'')+'onclick="mcConfirm('+i+')">'+(done?'✓ I said it':'I said it ✓')+'</button></div>';
  });
  html+='<button class="mc-bigbtn" id="mcGo" '+(all?'':'disabled ')+'onclick="mcBegin()">'+(read?'Start reading ▶':'Start the first sprint ▶')+'</button></div>';
  app.innerHTML=html;
  mcBackTo(mcHome,"Sets");
  window.scrollTo&&window.scrollTo(0,0);
}
function mcConfirm(i){
  if(!MC||MC.screen!=="checkin")return;
  if(i>0&&!MC.ci[i-1])return;
  MC.ci[i]=true;if(typeof sfx==="function")sfx("tick");
  mcRenderCheckin();
}
function mcBegin(){
  if(!MC||!MC.ci.every(Boolean))return;
  MC.ch=0;mcStartChunk();
}
function mcChunkLabel(){
  const qc=MC.chunks.filter(c=>c.k==="q"),cur=MC.chunks[MC.ch];
  if(cur.k==="read")return"Read the passage";
  const si=qc.indexOf(cur)+1;return"Sprint "+si+" of "+qc.length;
}
function mcStartChunk(){
  const c=MC.chunks[MC.ch];MC.pos=0;MC.fb=false;MC.sheet=false;MC.chunkStart=mcNow();
  MC.tlabel=mcChunkLabel();
  if(c.k==="read"){MC.screen="read";mcTimerStart(MC_CFG.readSec);mcRenderRead();}
  else{MC.screen="q";mcTimerStart(mcPaceSec("q"));mcLoadItem();}
}

/* ---------- passage ---------- */
function mcParaHTML(set,opts){
  opts=opts||{};
  return set.paras.map((sents,pi)=>{
    const p=pi+1;
    const body=sents.map((t,si)=>{const id=p+"."+(si+1),on=opts.picks&&opts.picks.indexOf(id)>=0;
      return '<span class="mc-sen'+(on?' pick':'')+'" data-s="'+id+'"'+(opts.tap?' role="button" tabindex="0" onclick="mcTap(\''+id+'\')"':'')+'>'+esc(t)+'</span>';}).join(" ");
    return '<div class="mc-para'+(opts.focus===p?' focus':'')+'" id="mcPara'+p+'"><button class="mc-pn'+(MC&&MC.seen[p]?' seen':'')+'" onclick="mcReadPara('+p+')" aria-label="Paragraph '+p+'. Tap to hear it read aloud and mark it with your finger.">'+p+'<br>🔊</button><p>'+body+'</p></div>';
  }).join("");
}
function mcReadPara(p){
  if(!MC)return;MC.seen[p]=true;
  const b=document.querySelectorAll('#mcPara'+p+' .mc-pn');b.forEach(x=>x.classList.add("seen"));
  const txt=MC.set.paras[p-1].join(" ");
  try{if(typeof say==="function")say(txt);}catch(e){}
}
function mcPassageCard(opts){
  const s=MC.set;
  return '<div class="mc-card mc-pass'+(opts&&opts.tap?' mc-tap':'')+(opts&&opts.locked?' mc-lock':'')+'" id="mcPass"><h2>'+esc(s.icon+" "+s.title)+'</h2><p class="mc-cap">'+esc(s.cap)+'</p>'+mcParaHTML(s,opts)+'</div>';
}
function mcRenderRead(){
  const s=MC.set;
  app.innerHTML='<div class="mc-wrap fadein" id="mcRoot">'+mcTopBar(MC.tlabel)
   +'<div class="mc-card mc-q"><div class="mc-kick">Step 1 · Read</div><p class="mc-qtext">Read the whole passage once. Put your finger on each paragraph number as you go.</p></div>'
   +'<div class="mc-tools"><button class="mc-chip'+(MC.line.on?' on':'')+'" onclick="mcLineToggle()">📏 Line guide</button></div>'
   +mcPassageCard({})
   +'</div><div class="mc-foot lzq-bar"><button class="next" onclick="mcReadDone()">I finished reading ✓</button></div>';
  mcAfterRender();
  mcBackTo(()=>mcLeave(),"Sets",{title:"Leave this set?",body:"Your 'caught myself' taps are saved. You can start the set again."});
}
function mcReadDone(){
  if(!MC||MC.screen!=="read")return;
  MC.spentMs+=mcNow()-MC.chunkStart;
  MC.ch++;mcStartChunk();
}

/* ---------- questions ---------- */
function mcItem(){const c=MC.chunks[MC.ch];return MC.set.items[c.items[MC.pos]];}
function mcItemIdx(){return MC.chunks[MC.ch].items[MC.pos];}
function mcLoadItem(){
  MC.resp=mcNewResp(mcItem());MC.fb=false;MC.sheet=false;MC.focusPara=0;
  mcRenderQ();window.scrollTo&&window.scrollTo(0,0);
}
function mcOptsBtns(item,list,pickFn,isPicked,locked){
  const L=["A","B","C","D"];
  return '<div class="mc-opts" role="group" aria-label="Answer choices">'+list.map((t,i)=>'<button class="mc-opt'+(isPicked(i)?' pick':'')+'" '+(locked?'disabled ':'')+'onclick="'+pickFn+'('+i+')"><span class="ltr">'+L[i]+'</span><span>'+esc(t)+'</span></button>').join("")+'</div>';
}
function mcBody(item,locked){
  const r=MC.resp,set=MC.set;
  switch(item.t){
    case"ab":{
      const aDone=r.a!==null;
      const partA='<div class="mc-bhint">Part A</div>'+mcOptsBtns(item,item.a.o,"mcPickA",i=>r.a===i,locked);
      const need=item.b.n;
      const partB='<div class="mc-bhint mc-bsticky" id="mcBhint">'+(aDone?esc(item.b.q)+' ('+r.b.length+' of '+need+' tapped)':'Part B opens after you pick your Part A answer.')+'</div>'
        +mcPassageCard({tap:aDone&&!locked,picks:r.b,locked:!aDone||locked});
      return partA+partB;}
    case"mc":return mcOptsBtns(item,item.o,"mcPickMc",i=>r.pick===i,locked);
    case"multi":return '<div class="mc-bhint">Pick '+item.n+' ('+r.picks.length+' of '+item.n+')</div>'+mcOptsBtns(item,item.o,"mcPickMulti",i=>r.picks.indexOf(i)>=0,locked);
    case"order":{
      const perm=MC.perms[mcItemIdx()]||(MC.perms[mcItemIdx()]=mcPerm(item.steps.length));
      return '<div class="mc-bhint">Tap the steps in order. Tap a number again to take it back.</div><div class="mc-opts">'+perm.map(oi=>{const pos=r.seq.indexOf(oi);
        return '<button class="mc-opt mc-step'+(pos>=0?' pick':'')+'" '+(locked?'disabled ':'')+'onclick="mcPickOrder('+oi+')"><span class="ltr">'+(pos>=0?pos+1:"·")+'</span><span>'+esc(item.steps[oi])+'</span></button>';}).join("")+'</div>'
        +(r.seq.length&&!locked?'<button class="mc-skip" onclick="mcOrderReset()">Start over</button>':'');}
    case"fill":{
      let k=0;
      const html=item.parts.map(p=>{if(typeof p==="string")return esc(p);const i=k++;
        return '<select class="'+(r.sel[i]!==null?'set':'')+'" '+(locked?'disabled ':'')+'aria-label="Choice '+(i+1)+'" onchange="mcFillSel('+i+',this.value)"><option value="">tap to choose ▾</option>'+p.o.map((o,j)=>'<option value="'+j+'"'+(r.sel[i]===j?' selected':'')+'>'+esc(o)+'</option>').join("")+'</select>';}).join("");
      return '<div class="mc-card mc-fillbox">'+html+'</div>';}
    case"typed":return '<textarea class="mc-typed" id="mcTyped" '+(locked?'readonly ':'')+'aria-label="Type your answer" placeholder="Type your answer here. Use words from the passage." oninput="mcTyped(this.value)" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false">'+esc(r.text||"")+'</textarea>';
    case"num":return '<div style="text-align:center;margin:8px 0 14px"><input class="mc-num" id="mcNum" '+'readonly inputmode="none" data-lzpad="num" maxlength="4" aria-label="Your answer" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="?" value="'+esc(r.v||"")+'" oninput="mcNumIn(this.value)"></div>';
  }
  return"";
}
function mcQuestionHead(item){
  const idx=mcItemIdx()+1,total=MC.set.items.length;
  const ctx=item.ctx?'<div class="mc-ctx">“'+esc(item.ctx)+'”</div>':'';
  const redo=MC.redo?'Redo · ':'';
  return '<div class="mc-card mc-q"><div class="mc-kick">'+redo+'Question '+idx+' of '+total+(item.t==="ab"?' · Part A and Part B':'')+(item.t==="multi"?' · Select '+item.n:'')+'</div><p class="mc-qtext">'+esc(item.q)+'</p>'+ctx+(item.vis?'<div class="mc-vis">'+item.vis+'</div>':'')+'</div>';
}
function mcRenderQ(){
  const item=mcItem(),set=MC.set,locked=MC.fb;
  const passTools=set.kind==="read"&&item.t!=="ab";
  const lookBtn=passTools?'<button class="mc-chip" onclick="mcLook(true)">📖 '+(item.t==="typed"?'Open paragraph '+item.para:'Look at the passage')+'</button>':'';
  const tools='<div class="mc-tools"><button class="mc-chip" onclick="mcSayQ()">🔊 Read the question</button>'+lookBtn+(set.kind==="read"?'<button class="mc-chip'+(MC.line.on?' on':'')+'" onclick="mcLineToggle()">📏 Line guide</button>':'')+'</div>';
  let msg="";
  if(MC.fb){
    const r=MC.lastScore;
    if(MC.redo){
      msg='<div class="mc-msg '+(r.ok?'ok':'no')+'" id="mcMsg" role="status"><b>'+(r.ok?'Fixed it! Great job.':'Not yet. Here is the answer.')+'</b>'+(r.ok?'':'<small>'+esc(mcAnswerText(item,set))+'</small>')+'<small>'+esc(item.why||"")+'</small></div>';
    }else if(item.t==="typed"){
      msg='<div class="mc-msg '+(r.ok?'ok':'no')+'" id="mcMsg" role="status"><b>'+(r.ok?'Good: you used a detail.':'Compare with the model answer.')+'</b><small>Model answer: '+esc(item.model)+'</small></div>';
    }else{
      msg='<div class="mc-msg ok" id="mcMsg" role="status"><b>Answer saved.</b>'+(r.ok?'Nice work.':'We will come back to this one with a tip.')+'</div>';
    }
  }
  const can=mcCanCheck(item,MC.resp);
  const c=MC.chunks[MC.ch],last=MC.pos>=c.items.length-1;
  const foot=MC.fb?'<button class="next" onclick="mcNext()">'+(MC.redo?(MC.redo.pos>=MC.redo.list.length-1?'Finish ▶':'Next ▶'):(last?'Finish sprint ▶':'Next question ▶'))+'</button>'
    :'<button id="mcCheck" '+(can?'':'disabled ')+'onclick="mcCheck()">Check ✓</button>';
  const skip=(!MC.fb&&!MC.redo)?'<button class="mc-skip" onclick="mcSkip()">Skip for now</button>':'';
  const sheet=(MC.sheet&&set.kind==="read")?'<div class="mc-sheet-back" onclick="mcLook(false)"></div><div class="mc-sheet" id="mcSheet" role="dialog" aria-modal="true" aria-label="The passage"><div class="mc-sheet-body">'+mcPassageCard({focus:MC.focusPara}).replace('class="mc-card mc-pass"','class="mc-pass"')+'</div><button class="mc-sheet-done" onclick="mcLook(false)">Back to the question</button></div>':'';
  const label=MC.redo?"Redo the missed ones":MC.tlabel;
  app.innerHTML='<div class="mc-wrap fadein" id="mcRoot">'+mcTopBar(label,!!MC.redo)+mcQuestionHead(item)+tools+msg+mcBody(item,MC.fb)+skip+'</div><div class="mc-foot lzq-bar">'+foot+'</div>'+sheet;
  mcAfterRender();
  mcBackTo(()=>mcLeave(),"Sets",{title:"Leave this set?",body:"Your 'caught myself' taps are saved. You can start the set again."});
  if(MC.fb&&window.scrollTo){window.scrollTo(0,0);setTimeout(()=>window.scrollTo(0,0),60);}
  if(MC.sheet&&MC.focusPara){const p=document.querySelector("#mcSheet .mc-para.focus");if(p&&p.scrollIntoView)try{p.scrollIntoView({block:"center"});}catch(e){}}
}
function mcAfterRender(){
  mcTick();mcLineSync();
  if(typeof lzHardenInputs==="function")try{lzHardenInputs(document.getElementById("app"));}catch(e){}
}
function mcSayQ(){const it=MC&&MC.screen==="q"?mcItem():null;if(it)try{say(it.q+(it.ctx?" "+it.ctx:""));}catch(e){}}
function mcLook(on){if(!MC)return;MC.sheet=!!on;const it=mcItem();MC.focusPara=on&&it.t==="typed"?it.para:0;mcRenderQ();}
function mcRefreshCheck(){
  const b=document.getElementById("mcCheck");if(b)b.disabled=!mcCanCheck(mcItem(),MC.resp);
}
function mcPickA(i){if(!MC||MC.fb)return;MC.resp.a=i;if(typeof sfx==="function")sfx("tick");mcRenderQ();}
function mcTap(id){
  if(!MC||MC.fb)return;const it=mcItem();if(it.t!=="ab"||MC.resp.a===null)return;
  const b=MC.resp.b,at=b.indexOf(id);
  if(at>=0)b.splice(at,1);else{b.push(id);if(b.length>it.b.n)b.shift();}
  if(typeof sfx==="function")sfx("tick");
  const y=window.scrollY;mcRenderQ();window.scrollTo&&window.scrollTo(0,y);
}
function mcPickMc(i){if(!MC||MC.fb)return;MC.resp.pick=i;if(typeof sfx==="function")sfx("tick");mcRenderQ();}
function mcPickMulti(i){if(!MC||MC.fb)return;const p=MC.resp.picks,at=p.indexOf(i),n=mcItem().n;if(at>=0)p.splice(at,1);else{p.push(i);if(p.length>n)p.shift();}mcRenderQ();}
function mcPickOrder(oi){if(!MC||MC.fb)return;const s=MC.resp.seq,at=s.indexOf(oi);if(at>=0)s.splice(at);else s.push(oi);mcRenderQ();}
function mcOrderReset(){if(!MC||MC.fb)return;MC.resp.seq=[];mcRenderQ();}
function mcFillSel(i,v){if(!MC||MC.fb)return;MC.resp.sel[i]=v===""?null:+v;const sels=document.querySelectorAll(".mc-fillbox select");if(sels[i])sels[i].classList.toggle("set",v!=="");mcRefreshCheck();}
function mcTyped(v){if(!MC||MC.fb)return;MC.resp.text=v;mcRefreshCheck();}
function mcNumIn(v){if(!MC||MC.fb)return;MC.resp.v=v;mcRefreshCheck();}
function mcCheck(){
  if(!MC||MC.fb)return;const item=mcItem();
  if(!mcCanCheck(item,MC.resp))return;
  if(typeof lzkClose==="function")try{lzkClose();}catch(e){}
  const sc=mcScoreItem(item,MC.resp);MC.lastScore=sc;
  const entry={ok:sc.ok,parts:sc.parts,resp:JSON.parse(JSON.stringify(MC.resp)),skipped:false};
  if(MC.redo){MC.redo.res[MC.redo.list[MC.redo.pos]]=entry;}
  else MC.results[mcItemIdx()]=entry;
  MC.fb=true;mcRenderQ();
}
function mcSkip(){
  if(!MC||MC.fb||MC.redo)return;const item=mcItem();
  MC.results[mcItemIdx()]={ok:false,parts:(item.t==="ab"?[{skill:item.skill,ok:false},{skill:"ri1",ok:false}]:[{skill:item.skill,ok:false}]),resp:null,skipped:true};
  MC.lastScore={ok:false};MC.fb=true;
  mcNext();
}
function mcNext(){
  if(!MC)return;
  if(MC.redo){mcRedoAdvance();return;}
  const c=MC.chunks[MC.ch];
  if(MC.pos<c.items.length-1){MC.pos++;mcLoadItem();return;}
  MC.spentMs+=mcNow()-MC.chunkStart;
  const lastChunk=MC.ch>=MC.chunks.length-1;
  if(lastChunk){mcShowResults();return;}
  MC.ch++;
  // after a question sprint comes the 1-minute stretch; after the passage read there is none (read -> first sprint)
  mcRenderBreak();
}

/* ---------- stretch break ---------- */
function mcRenderBreak(){
  MC.screen="break";MC.tlabel="";mcLineHide();
  const tip=MC_STRETCH[(MC.ch+MC.set.id.length)%MC_STRETCH.length];
  MC.t=null;const n=mcNow();MC.t={dur:MC_CFG.breakSec,start:n,end:n+MC_CFG.breakSec*1000};
  if(!MC_INT)MC_INT=setInterval(mcTick,500);
  app.innerHTML='<div class="mc-big fadein" id="mcBreak"><div style="font-size:52px" aria-hidden="true">🧘</div><h1>Stretch break</h1><p style="color:#fff;font-weight:600">Great sprint! Rest your eyes and your brain.</p>'
   +'<div class="mc-card" style="margin-top:14px"><div class="mc-kick">Try this</div><p class="mc-qtext" style="font-size:20px">'+esc(tip)+'</p><div class="mc-clock" id="mcClock" aria-live="off">'+mcFmt(MC_CFG.breakSec)+'</div>'
   +'<div class="mc-bar-t"><u id="mcFill"></u></div></div>'
   +'<button class="mc-bigbtn" id="mcBreakGo" disabled onclick="mcBreakDone()">I am ready for the next sprint ▶</button>'
   +'<button class="mc-skip" onclick="mcBreakDone()">Skip the break</button></div>';
  mcBackTo(()=>mcLeave(),"Sets",{title:"Leave this set?",body:"Your 'caught myself' taps are saved. You can start the set again."});
  mcTick();window.scrollTo&&window.scrollTo(0,0);
}
function mcBreakDone(){if(!MC||MC.screen!=="break")return;mcStartChunk();}

/* ---------- results + redo ---------- */
function mcShowResults(){
  MC.screen="results";MC.t=null;mcLineHide();
  const set=MC.set,total=set.items.length,correct=MC.results.filter(r=>r&&r.ok).length;
  mcRecord(set,MC.results,{durMs:MC.spentMs,tally:MC.tally});MC.saved=true;
  if(correct>=total-1&&typeof confetti==="function")try{confetti();}catch(e){}
  mcRenderResults();
}
function mcRenderResults(){
  const set=MC.set,total=set.items.length,fin=MC.results,sk=mcSkillTally(fin),missed=mcMissed(fin),correct=total-missed.length;
  const rows=Object.keys(sk).map(k=>{const s=sk[k],m=MC_SKILLS[k];
    const dots=[];for(let i=0;i<s.t;i++)dots.push(i<s.c?"✅":"⬜");
    return '<div class="mc-skillrow"><span><b>'+esc(m.name)+'</b><small>'+esc(m.std+" · "+m.plain)+'</small></span><span class="mc-dots" aria-label="'+s.c+' of '+s.t+'">'+dots.join("")+'</span></div>';}).join("");
  const weak=Object.keys(sk).filter(k=>sk[k].c<sk[k].t).map(k=>MC_SKILLS[k].name.toLowerCase());
  const line=missed.length?('Let\'s practice: '+weak.join(", ")+'.'):'You got every one! Brilliant.';
  app.innerHTML='<div class="mc-big fadein" id="mcResults"><div style="font-size:46px" aria-hidden="true">'+(missed.length?'💪':'🌟')+'</div><h1>'+correct+' of '+total+'</h1><p style="color:#fff;font-weight:600">'+esc(line)+'</p>'
   +''+(missed.length?'<button class="mc-bigbtn" id="mcRedoGo" onclick="mcRedoStart()">Redo the '+missed.length+' I missed ▶</button>':'')+'<div class="mc-card" style="text-align:left;margin-top:12px"><div class="mc-kick">Your skills</div>'+rows+'</div>'
   +'<div class="mc-card" style="text-align:left"><div class="mc-kick">✋ Caught myself</div><p style="margin:2px 0;font-weight:700;font-size:17px">'+MC.tally+' time'+(MC.tally===1?'':'s')+' this set</p></div>'
   +'<button class="mc-bigbtn alt" onclick="mcHome()">Back to MCAP sets</button></div>';
  mcBackTo(mcHome,"Sets");
  window.scrollTo&&window.scrollTo(0,0);
}
function mcRedoStart(){
  if(!MC)return;
  const list=mcMissed(MC.results);if(!list.length)return;
  MC.redo={list,pos:0,res:{},stage:"tip"};MC.screen="redo";MC.t=null;mcRenderTip();
}
function mcRenderTip(){
  mcLineHide();
  const idx=MC.redo.list[MC.redo.pos],item=MC.set.items[idx],r=MC.results[idx];
  const sk=r.parts.filter(p=>!p.ok).map(p=>p.skill)[0]||item.skill,m=MC_SKILLS[sk];
  app.innerHTML='<div class="mc-big fadein" id="mcTip"><div style="font-size:46px" aria-hidden="true">💡</div><h1>Tip first</h1><p style="color:#fff;font-weight:600">Question '+(idx+1)+' · '+(MC.redo.pos+1)+' of '+MC.redo.list.length+' to redo</p>'
   +'<div class="mc-card" style="text-align:left"><div class="mc-kick">'+esc(m.name+" · "+m.std)+'</div><p class="mc-qtext" style="font-size:18px">'+esc(MC_TIPS[sk])+'</p>'+(item.tip&&item.tip!==MC_TIPS[sk]?'<p style="margin:10px 0 0;font-weight:700;color:#7a4a00">'+esc(item.tip)+'</p>':'')+'</div>'
   +'<button class="mc-bigbtn" id="mcTipGo" onclick="mcRedoAsk()">Got it. Show me the question ▶</button></div>';
  mcBackTo(()=>mcLeave(),"Sets",{title:"Leave the redo?",body:"Your first-try score is already saved."});
  window.scrollTo&&window.scrollTo(0,0);
}
function mcRedoAsk(){
  if(!MC||!MC.redo)return;
  const idx=MC.redo.list[MC.redo.pos];
  const c=MC.chunks.findIndex(ch=>ch.k==="q"&&ch.items.indexOf(idx)>=0);
  MC.ch=c;MC.pos=MC.chunks[c].items.indexOf(idx);MC.screen="redoq";
  MC.tlabel="Redo";MC.resp=mcNewResp(MC.set.items[idx]);MC.fb=false;MC.sheet=false;MC.focusPara=0;
  mcRenderQ();window.scrollTo&&window.scrollTo(0,0);
}
function mcRedoAdvance(){
  const R=MC.redo;
  if(R.pos<R.list.length-1){R.pos++;mcRenderTip();return;}
  const fixed=R.list.filter(i=>R.res[i]&&R.res[i].ok).length;
  mcRecordFixed(MC.set,fixed);MC.fixedN=fixed;
  const left=R.list.length-fixed;
  MC.screen="done";mcLineHide();
  app.innerHTML='<div class="mc-big fadein" id="mcDone"><div style="font-size:46px" aria-hidden="true">'+(left?'👍':'🎉')+'</div><h1>'+(left?'You fixed '+fixed+' of '+R.list.length:'You fixed them all!')+'</h1>'
   +'<p style="color:#fff;font-weight:600">'+(left?'The ones left are good to try again another day.':'Every question is right now.')+'</p>'
   +'<button class="mc-bigbtn" onclick="mcHome()">Back to MCAP sets</button><button class="mc-bigbtn alt" onclick="mcOpen(\''+MC.set.id+'\')">Do this set again</button></div>';
  mcBackTo(mcHome,"Sets");
  window.scrollTo&&window.scrollTo(0,0);
  if(typeof confetti==="function"&&!left)try{confetti();}catch(e){}
}

/* ---------- line guide: a coloured strip he drags under the line he is reading ---------- */
function mcLineToggle(){if(!MC)return;MC.line.on=!MC.line.on;mcLineSync();document.querySelectorAll(".mc-chip").forEach(b=>{if(/Line guide/.test(b.textContent))b.classList.toggle("on",MC.line.on);});}
function mcLineHide(){const old=typeof document!=="undefined"&&document.getElementById("mcLine");if(old)old.remove();}
function mcLineSync(){
  const old=document.getElementById("mcLine");if(old)old.remove();
  if(!MC||!MC.line.on)return;
  const el=document.createElement("div");el.id="mcLine";el.className="mc-line";
  const lo=70,hi=()=>(window.innerHeight||800)-90;
  MC.line.top=Math.max(lo,Math.min(hi(),MC.line.top));
  el.style.top=MC.line.top+"px";
  el.innerHTML='<span class="mc-line-bar"></span><button class="mc-line-h" aria-label="Line guide. Drag it up or down to sit under the line you are reading.">⇕</button>';
  document.body.appendChild(el);
  const h=el.querySelector(".mc-line-h");let drag=false;
  h.addEventListener("pointerdown",e=>{drag=true;try{h.setPointerCapture(e.pointerId);}catch(x){}e.preventDefault();});
  h.addEventListener("pointermove",e=>{if(!drag)return;MC.line.top=Math.max(lo,Math.min(hi(),e.clientY));el.style.top=MC.line.top+"px";});
  const end=()=>{drag=false;};h.addEventListener("pointerup",end);h.addEventListener("pointercancel",end);
}

/* ---------- parent view ---------- */
function mcParentHTML(){
  const rec=mcRec();let rows="";
  Object.keys(MC_SKILLS).forEach(k=>{const s=rec.skills[k];if(!s||!s.t)return;const pct=Math.round(s.c/s.t*100);
    rows+='<div class="statline"><span><b>'+esc(MC_SKILLS[k].name)+'</b> <span class="muted" style="font-size:14px">'+esc(MC_SKILLS[k].std)+'</span></span><b style="color:'+(pct>=80?"#2f9e5b":pct>=60?"#a05a00":"#e0512f")+'">'+s.c+' of '+s.t+' ('+pct+'%)</b></div>';});
  const sets=MC_SETS.map(st=>{const d=rec.done[st.id];return '<div class="statline"><span>'+esc(st.icon+" "+st.title)+'</span><span class="muted" style="font-size:15px">'+(d?(d.last+' of '+d.total+' last · best '+d.best+' · fixed '+(d.fixed||0)+' · '+esc(d.date)):'not started')+'</span></div>';}).join("");
  const days=Object.keys(rec.tally.days).sort().slice(-7).map(d=>esc(d)+': '+rec.tally.days[d]).join(" · ");
  return '<div class="card" style="margin-top:14px;padding:16px"><h3>🎯 MCAP practice</h3><p class="muted" style="margin:4px 0 8px">Scores are first tries, by skill. Redo is not counted.</p>'
   +(rows||'<p class="muted">No sets finished yet.</p>')+'<h4 style="margin:14px 0 4px">Sets</h4>'+sets
   +'<h4 style="margin:14px 0 4px">✋ Caught myself</h4><p style="margin:0;font-size:16px"><b>'+rec.tally.total+'</b> total'+(days?' · '+days:'')+'</p></div>';
}
function renderParentMcap(){
  if(typeof clearTimers==="function")clearTimers();if(typeof showAnanseCorner==="function")showAnanseCorner(false);
  document.body.classList.remove("learningworld","storyworld","focus");
  app.innerHTML='<div class="fadein" style="max-width:680px;margin:0 auto"><div class="btn-row" style="justify-content:flex-start;margin-bottom:6px"><button class="btn secondary" onclick="renderParent()">⟵ Parent dashboard</button></div><h1>🎯 MCAP practice</h1>'+mcParentHTML()
   +'<div class="btn-row" style="margin-top:16px"><button class="btn" onclick="renderParent()">Done ⟵</button></div><div class="spacer"></div></div>';
  try{window.scrollTo(0,0);}catch(e){}
}
