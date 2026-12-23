// City Chase (job 1216-1515): prop placement rules from the real track, the chase on/off truth table (track tag x mode x saved flag x online x
// no profile), gpMode() unchanged for every old case, picking Race / Chase on City Chase writes only gpMode / gpModeV / gpChase, and the lap
// rounding (City Chase = one long lap). Runs the real code from race3d.js.
const fs=require("fs"),src=fs.readFileSync(__dirname+"/race3d.js","utf8");
const pick=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);if(i<0||j<0)throw new Error("missing "+a);return src.slice(i,j);};
const fn=name=>{const i=src.indexOf("function "+name+"(");if(i<0)throw new Error("missing "+name);const j=src.indexOf("\nfunction",i+5);return src.slice(i,j).split("\n")[0];};
let bad=0;const t=(n,c)=>{if(!c){bad++;console.log("FAIL",n);}};
// track data
const trk=new Function("gpLaps",pick("const GP_CIRCUITS=[","const GP_GRIP=")+";return{GP_CIRCUITS,gpLapsFor,GP_INDOOR};")(()=>2);
const C=trk.GP_CIRCUITS.find(c=>c.id==="chase");
t("chase exists",!!C);t("lap 6.4-7.4 km",C.lapM>6400&&C.lapM<7400);t("2 ramps only",C.jumps.length===2);
["mall","atrium","garage","rooftop","underpass","tunnel","bridge"].forEach(z=>t("zone "+z,!!(C.zones&&C.zones[z])));
t("min radius >= 70",C.segs.filter(s=>s[0]!=="S").every(s=>s[1]>=70));t("W 9.5",C.W===9.5);t("no online",!!C.noOnline);t("no jet",!!C.noJet);
{const L=n=>new Function("gpLaps",pick("const GP_CIRCUITS=[","const GP_GRIP=")+";return gpLapsFor;")(()=>n);
 t("laps 1/2/3 -> 1/1/2",[1,2,3].map(n=>L(n)(C)).join()==="1,1,2");t("speedway still 2/4/6",[1,2,3].map(n=>L(n)(trk.GP_CIRCUITS.find(c=>c.id==="speedway"))).join()==="2,4,6");
 t("city still 1/2/3",[1,2,3].map(n=>L(n)(trk.GP_CIRCUITS.find(c=>c.id==="city"))).join()==="1,2,3");}
t("old tracks keep their jumps",trk.GP_CIRCUITS.find(c=>c.id==="city").jumps.length===4);
// props
{const pr=new Function(pick("const GP_PROPS=","function gpPropsBuild")+";return{gpPropPlan,GP_PROP_KIND};")();const plan=pr.gpPropPlan(C,C.W);
 t("prop count 50-110 ("+plan.length+")",plan.length>=50&&plan.length<=110);
 t("spacing >= 14 m",plan.every((p,i)=>i===0||p.d-plan[i-1].d>=14));t("none in the first 150 m",plan.every(p=>p.d>150));
 const L=C.lapM;t("none on a ramp / landing",plan.every(p=>C.jumps.every(j=>{let u=p.d-j[0];if(u>L/2)u-=L;if(u<-L/2)u+=L;return!(u>-60&&u<220);})));
 t("free lane >= 55%",plan.every(p=>pr.GP_PROP_KIND[p.kind].hw*2<=C.W*2*0.45));t("inside the road",plan.every(p=>Math.abs(p.x)+pr.GP_PROP_KIND[p.kind].hw<=C.W-0.5));
 t("every kind used",["boxes","cones","banner","barrels","balloons","crates"].every(k=>plan.some(p=>p.kind===k)));
 t("no props on other tracks",pr.gpPropPlan(trk.GP_CIRCUITS.find(c=>c.id==="city"),7.6).length===0);}
// chase switch
const mk=()=>{const code=["let saves=0;const window={};let P=null,GPN=null;const GP_A2={roster:1,field:5};function save(){saves++;}function sfx(){}","const document={querySelectorAll:()=>[],getElementById:()=>null};",
  fn("gpOpt"),fn("gpSetOpt"),fn("gpMode"),fn("gpPickMode"),fn("gpShowMode"),pick("const GP_CHASE=","function gpChaseGrid"),
  "let TRK=null;function gpShowTrack(){return TRK;}","return{gpMode,gpChaseOn,gpMode3,gpPickMode3,gpModeBtns,gpModeLabel,setP:v=>{P=v;},setN:v=>{GPN=v;},setT:v=>{TRK=v;},saves:()=>saves,P:()=>P};"].join("\n");return new Function(code)();};
{const L=mk(),city=trk.GP_CIRCUITS.find(c=>c.id==="city");
 const cases=[[null,null,C,true],[{},null,C,true],[{gpMode:"race",gpModeV:2},null,C,true],[{gpMode:"free",gpModeV:2},null,C,false],[{gpMode:"free"},null,C,true],[{gpChase:0},null,C,false],[{gpChase:"0"},null,C,false],
  [{gpChase:1},null,city,false],[{},{race:{laps:2}},C,false],[{},null,null,false]];
 cases.forEach(([p,n,c,want],i)=>{L.setP(p);L.setN(n);t("truth table "+i,L.gpChaseOn(c)===want);});
 // gpMode() unchanged for the old cases
 L.setN(null);[[null,"race"],[{},"race"],[{gpMode:"free"},"race"],[{gpMode:"free",gpModeV:2},"free"],[{gpMode:"race",gpModeV:2},"race"]].forEach(([p,m],i)=>{L.setP(p);t("gpMode old case "+i,L.gpMode()===m);});
 // picking on the City Chase showroom writes only gpMode / gpModeV / gpChase
 const P0={name:"Kid",race:{city:{place:2}},gpCar:"falcon",gpMode:"free",gpUp:{a:1}};L.setP(P0);L.setT(C);L.gpPickMode3("race");t("pick Race: gpChase 0",P0.gpChase===0&&P0.gpMode==="race"&&P0.gpModeV===2&&L.gpMode3(C)==="race");
 L.gpPickMode3("chase");t("pick Chase",P0.gpChase===1&&L.gpMode3(C)==="chase"&&L.gpModeLabel(C)==="Chase");L.gpPickMode3("free");t("pick Free",P0.gpMode==="free"&&L.gpMode3(C)==="free");
 t("only those keys written",JSON.stringify(Object.keys(P0).sort())===JSON.stringify(["gpCar","gpChase","gpMode","gpModeV","gpUp","name","race"]));t("other fields untouched",P0.race.city.place===2&&P0.gpUp.a===1);
 L.setT(city);L.gpPickMode3("race");t("other track: gpChase not touched",P0.gpChase===1&&P0.gpMode==="race");
 t("3 buttons on City Chase",(L.gpModeBtns(C).match(/<button/g)||[]).length===3);t("2 buttons elsewhere",(L.gpModeBtns(city).match(/<button/g)||[]).length===2);
 L.setP(null);t("no profile: works",L.gpModeLabel(C)==="Chase");}
console.log(bad?bad+" FAILED":"gp chase: all passed");process.exit(bad?1:0);
