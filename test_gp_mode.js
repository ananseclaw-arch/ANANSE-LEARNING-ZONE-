// Race / Free drive mode (job 1216-1322, LIVE bug "I don't see other opponents"): a Free drive saved by an older version reads as Race until the
// player taps a mode on the new showroom switch; a mode tapped there (gpModeV 2) sticks; nothing but gpMode/gpModeV is ever written; the showroom
// start button says what will start. Runs the real code from race3d.js.
const fs=require("fs"),src=fs.readFileSync(__dirname+"/race3d.js","utf8");
const pick=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);if(i<0||j<0)throw new Error("missing "+a);return src.slice(i,j);};
const fn=name=>{const i=src.indexOf("function "+name+"(");if(i<0)throw new Error("missing "+name);const j=src.indexOf("\nfunction",i+5);return src.slice(i,j).split("\n")[0];};
let saves=0;const els=[];
const code=[pick("const GP_A2=","const GP_GEARS="),
 "const window={};let P=null,GPN=null;function save(){saves++;}function sfx(){}",
 "const document={querySelectorAll:()=>els,getElementById:id=>id==='fzs2Race'?btn:null};",
 fn("gpMode"),fn("gpPickMode"),src.includes("function gpShowMode(")?fn("gpShowMode"):"function gpShowMode(){}",
 "return{gpMode,gpPickMode,setP:v=>{P=v;},setN:v=>{GPN=v;},win:window,saves:()=>saves};"].join("\n");
const btn={innerHTML:""};
const L=new Function("els","btn","saves",code.replace("let saves=0;",""))(els,btn,0);
let bad=0;const t=(n,c)=>{if(!c){bad++;console.log("FAIL",n);}};
const mk=v=>({classList:{toggle(c,on){if(c==="on")this.on=on;}},dataset:{v},setAttribute(){}});els.push(mk("race"),mk("free"));
// old saves
let p={gpMode:"free",gpCar:"bike",gpPace:"gentle",xp:345,race:{hakone:{place:2}}};let before=JSON.stringify(p);L.setP(p);
t("v1 free save reads as race",L.gpMode()==="race");t("read-only",JSON.stringify(p)===before);
L.setP({gpMode:"race"});t("race save = race",L.gpMode()==="race");
L.setP({});t("no save = race",L.gpMode()==="race");
L.setP({gpMode:"free",gpModeV:2});t("free chosen on the new switch stays free",L.gpMode()==="free");
// tapping writes only gpMode + gpModeV
p={gpMode:"free",gpCar:"bike",gpPace:"gentle",xp:345,race:{hakone:{place:2}}};L.setP(p);L.gpPickMode("free");
t("tap free -> free",L.gpMode()==="free");t("tap writes gpModeV 2",p.gpModeV===2&&p.gpMode==="free");
const keys=Object.keys(p).sort().join();t("only gpMode/gpModeV added",keys==="gpCar,gpMode,gpModeV,gpPace,race,xp");
t("button says Free drive",/^Free drive/.test(btn.innerHTML));t("switch shows free",els[1].classList.on===true&&els[0].classList.on===false);
L.gpPickMode("race");t("tap race -> race",L.gpMode()==="race"&&p.gpMode==="race");t("button says Race",/^Race/.test(btn.innerHTML));
// no profile (window path)
L.setP(null);L.win._gpMode="free";t("no profile, old free -> race",L.gpMode()==="race");L.gpPickMode("free");t("no profile, tapped free sticks",L.gpMode()==="free");
// online room is always a race
L.setN({race:{}});t("online = race",L.gpMode()==="race");
console.log(bad?bad+" failed":"gp mode: all passed");process.exit(bad?1:0);
