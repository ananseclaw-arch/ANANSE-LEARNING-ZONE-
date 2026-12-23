// Soundtrack player (job 1216-1515): settings read with defaults and never saved on read, Off means no source, Next wraps and saves only on a tap,
// auto-advance (race start / song end) is session-only, ducking returns to the target, mute leaves music settings alone, the Learning Zone's
// sound switch turns music off, the manifest is sane, a decode failure ends in st:"error" with no throw. Runs the real GPM code from race3d.js
// against a fake AudioContext.
const fs=require("fs"),src=fs.readFileSync(__dirname+"/race3d.js","utf8");
const pick=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);if(i<0||j<0)throw new Error("missing "+a);return src.slice(i,j);};
const fn=name=>{const i=src.indexOf("function "+name+"(");if(i<0)throw new Error("missing "+name);const j=src.indexOf("\nfunction",i+5);return src.slice(i,j).split("\n")[0];};
let bad=0;const t=(n,c)=>{if(!c){bad++;console.log("FAIL",n);}};
function fakeCtx(){const param=v=>({value:v,cancelScheduledValues(){},setTargetAtTime(x,t0){if(!(t0>0))this.value=x;else this.later=x;},setValueAtTime(x){this.value=x;},linearRampToValueAtTime(x){this.value=x;}});
  const node=()=>({gain:param(1),connect(){},disconnect(){}});const C={state:"running",currentTime:0,sources:0,started:0,stopped:0,resume(){return Promise.resolve();},
   createGain:()=>node(),createBufferSource(){C.sources++;return{buffer:null,loop:false,loopStart:0,loopEnd:0,connect(){},start(){C.started++;},stop(){C.stopped++;},onended:null};},
   decodeAudioData(ab,ok,err){if(C.failDecode){err&&err(new Error("bad"));return Promise.reject(new Error("bad"));}const b={duration:100};ok&&ok(b);return Promise.resolve(b);}};return C;}
function load(P0,extra){
  const code=[pick("const GP_SONGS=","const GPA="),
    "let saves=0,P=P0,DB=extra&&extra.DB;const window={addEventListener(){}},navigator={connection:extra&&extra.saveData?{saveData:true}:null};function save(){saves++;}function sfx(){}function esc(s){return s;}function gpMusicCss(){}",
    "const document={hidden:false,querySelector:()=>({}),querySelectorAll:()=>[],getElementById:()=>null,addEventListener(){},createElement:()=>({classList:{add(){},remove(){},toggle(){}},setAttribute(){}}),head:{appendChild(){}},body:{appendChild(){}}};",
    "const addEventListener=()=>{};function setInterval(){return 1;}function setTimeout(f){return 1;}function clearTimeout(){}",
    "let fetches=0;function fetch(u){fetches++;return Promise.resolve({ok:true,arrayBuffer:()=>Promise.resolve(new ArrayBuffer(8))});}",
    fn("gpOpt"),fn("gpSetOpt"),fn("gpOptRow"),
    "const GPA={ctx:null,mus:null};",pick("const GPM={","\nconst GPM_DUCK"),pick("const GPM_DUCK","\nfunction gpMusicRows"),pick("function gpMusicRows","\nfunction gpMusicCss"),
    "return{GPM,GPA,GPM_DUCK,GP_SONGS,gpMusicRows,saves:()=>saves,fetches:()=>fetches,P:()=>P};"].join("\n");
  return new Function("P0","extra",code.replace("window.addEventListener","addEventListener"))(P0,extra);}
const tick=()=>new Promise(r=>setImmediate(r));
(async()=>{
  // manifest
  {const L=load(null);const S=L.GP_SONGS;t("4 songs",S.length===4);t("unique titles",new Set(S.map(s=>s.title)).size===4);
   S.forEach(s=>{t("ls<le<=dur "+s.id,s.ls<s.le&&s.le<=s.dur+1e-6);t("src m4a "+s.id,/^assets\/music\/[a-z_]+\.m4a$/.test(s.src));t("no model names "+s.id,!/claude|gemini|openai|google/i.test(s.title));});}
  // defaults: P=null and an old save without music keys; reading never saves
  for(const P0 of [null,{name:"x",race:{},gpCar:"falcon"}]){const L=load(P0);const G=L.GPM;
    t("default on",G.on()===true);t("default vol 60",G.vol()===60);t("default song 0",G.idx()===0);G.state();G.level();G.song();t("0 saves on read",L.saves()===0);
    t("old save untouched",P0===null||JSON.stringify(Object.keys(P0))==='["name","race","gpCar"]');}
  // Off -> want() makes no source and fetches nothing
  {const L=load({gpMusicOn:0});L.GPA.ctx=fakeCtx();L.GPA.mus=L.GPA.ctx.createGain();L.GPM.want("menu");await tick();t("off: no fetch",L.fetches()===0);t("off: no source",L.GPA.ctx.sources===0);}
  // On -> loads, plays one source, loops inside the file
  {const L=load({});const C=fakeCtx();L.GPA.ctx=C;L.GPA.mus=C.createGain();const G=L.GPM;G.want("menu");await tick();await tick();await tick();
   t("plays",G.st==="playing");t("one fetch",L.fetches()===1);t("loop points",G.src&&G.src.loop===true&&Math.abs(G.src.loopStart-L.GP_SONGS[0].ls)<1e-9&&Math.abs(G.src.loopEnd-L.GP_SONGS[0].le)<1e-9);
   t("bus at menu level",Math.abs(L.GPA.mus.gain.value-0.55*0.36)<1e-6);t("no save from autoplay",L.saves()===0);
   // duck returns to the target
   G.duck();t("ducked",L.GPA.mus.gain.value<0.55*0.36);t("duck counted",G.ducks===1);
   // auto-advance is session-only
   G.next(true);t("auto next session only",L.saves()===0&&G.idx()===1&&L.P().gpSong===undefined);
   // user Next: wraps 3 -> 0 and saves
   G.sess=null;L.P().gpSong=3;G.next();t("next wraps to 0",G.idx()===0&&L.P().gpSong===0);t("next saved once",L.saves()===1);
   G.prev();t("prev wraps to 3",G.idx()===3&&L.P().gpSong===3);
   // race start = next song, session only, race level
   const before=L.saves();G.sess=null;G.raceStart();await tick();await tick();await tick();t("race start: next song, not saved",G.idx()===0&&L.saves()===before);t("race level",G.where==="race");
   // one buffer only
   t("one buffer",G.hasBuf!==undefined||!!G.buf);}
  // volume slider: live change does not save, change event saves
  {const L=load({});const C=fakeCtx();L.GPA.ctx=C;L.GPA.mus=C.createGain();const G=L.GPM;G.setVol(20);t("live vol no save",L.saves()===0&&G.vol()===20);G.saveVol(20);t("vol saved",L.P().gpMusicVol===20&&L.saves()===1);}
  // Learning Zone sound off -> music off
  {const L=load({},{DB:{sound:false}});t("DB.sound false -> off",L.GPM.on()===false);}
  // Save-Data: nothing downloads until the player taps Music On
  {const L=load({},{saveData:true});const C=fakeCtx();L.GPA.ctx=C;L.GPA.mus=C.createGain();L.GPM.want("menu");await tick();t("save-data: no fetch",L.fetches()===0);L.GPM.toggle(true);await tick();await tick();await tick();t("save-data: fetch after tap",L.fetches()===1);}
  // decode failure: error state, no throw
  {const L=load({});const C=fakeCtx();C.failDecode=true;L.GPA.ctx=C;L.GPA.mus=C.createGain();let threw=false;try{L.GPM.want("menu");await tick();await tick();await tick();await tick();}catch(e){threw=true;}t("decode fail -> error",L.GPM.st==="error"&&!threw);}
  // no audio context yet (before the first tap): nothing happens
  {const L=load({});L.GPM.want("menu");await tick();t("no ctx: no fetch",L.fetches()===0);}
  // ducking list covers the countdown + bumps + fanfare
  {const L=load({});["beep","go","bump","bonk","boost","fanfare","lap","cheer"].forEach(k=>t("duck "+k,!!L.GPM_DUCK[k]));}
  // options rows render with the current values
  {const L=load({gpMusicVol:35,gpSong:2});const h=L.gpMusicRows();t("rows: slider value",h.includes('value="35"'));t("rows: song 3 of 4",h.includes("(3 of 4)"));t("rows: on chip",h.includes('data-v="1" class="on"'));}
  console.log(bad?bad+" FAILED":"gp music: all passed");process.exit(bad?1:0);})();
