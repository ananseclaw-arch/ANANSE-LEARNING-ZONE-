// job 1219-1955: Frostline Pass (theme "frost"). The track exists with its flags, closes, 4.0-4.8 km, every bend R >= 100, exactly two
// route jump crests (no hill / mega kickers), all seven zones, gentle climbs; boost pads obey every gpPadPlan rule and no other track gets
// pads; picker tag / order / poster / rival-pace rows exist; frost is never a mega / re-profiled / props track; hidden from online rooms.
// Runs the real code from race3d.js.
const fs=require("fs"),src=fs.readFileSync(__dirname+"/race3d.js","utf8");
const pick=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);if(i<0||j<0)throw new Error("missing "+a);return src.slice(i,j);};
const line=a=>{const i=src.indexOf(a);if(i<0)throw new Error("missing "+a);return src.slice(i,src.indexOf("\n",i));};
let bad=0;const t=(n,c)=>{if(!c){bad++;console.log("FAIL",n);}};
const warns=[];const cons={warn:(...a)=>warns.push(a.join(" ")),log:()=>{}};
const E=new Function("gpLaps","console",pick("const GP_CIRCUITS=[","const GP_GRIP=")+";\n"+line("const GP_BOOST=")+"\n"+line("const GP_PAD=")+"\n"+pick("function gpPadPlan(","function gpPropPlan(")+
  ";return{GP_CIRCUITS,GP_MEGA,GP_REPRO,GP_BOOST,GP_PAD,gpPadPlan,gpSegLen};")(()=>2,cons);
const C=E.GP_CIRCUITS.find(c=>c.id==="frost");t("frost exists",!!C);if(!C){console.log("1 FAILED");process.exit(1);}
const walk=segs=>{let x=0,z=0,h=0;for(const s of segs){if(s[0]==="S"){x+=Math.sin(h)*s[1];z-=Math.cos(h)*s[1];}else{const R=s[1],a=s[2]*Math.PI/180,sg=s[0]==="R"?1:-1;x+=R*sg*(Math.cos(h)-Math.cos(h+sg*a));z-=R*sg*(Math.sin(h+sg*a)-Math.sin(h));h+=sg*a;}}return Math.hypot(x,z);};
t("name Frostline Pass",C.name==="Frostline Pass");t("theme frost",C.theme==="frost");
["intl","noOnline","noKick","noJet","overcast","neon"].forEach(f=>t("flag "+f,C[f]===1));["traffic","night2","boat","noAir","chase","lapK"].forEach(f=>t("no "+f,C[f]===undefined));
t("2 laps",C.laps===2);t("closes < 0.5 m ("+walk(C.segs).toFixed(3)+")",walk(C.segs)<0.5);t("lap 4.0-4.8 km ("+C.lapM.toFixed(0)+")",C.lapM>=4000&&C.lapM<=4800);
t("every bend R >= 100",C.segs.filter(s=>s[0]!=="S").every(s=>s[1]>=100));
t("exactly 2 jumps, route crests only",C.jumps.length===2&&C.jumps.every(j=>j[2]===undefined));
["lodge","pines","cut","cliff","arch","ridge","lake"].forEach(z=>t("zone "+z,!!(C.zones&&C.zones[z])));
{let d=0,h=0,ok=true;C.segs.forEach(s=>{const L=E.gpSegLen(s),o=s.find(v=>v&&typeof v==="object")||{};if(typeof o.h==="number"){if(Math.abs(o.h-h)/L*100>8)ok=false;h=o.h;}d+=L;});t("climbs <= 8 m per 100 m",ok&&Math.abs(h)/C.segs[C.segs.length-1][1]*100<=8);}
// room after each ramp lip before the next bend
C.jumps.forEach((j,k)=>{let d=0,room=0;for(const s of C.segs){const L=E.gpSegLen(s);if(d<=j[0]&&j[0]<d+L){room=d+L-j[0];break;}d+=L;}t("ramp "+(k+1)+" has >= 150 m of straight after the lip ("+room.toFixed(0)+")",room>=150);});
// pads
const P=E.gpPadPlan(C);t("7 pads ("+P.length+")",P.length===7);t("no pad warnings",!warns.length);
const L=C.lapM,segAt=d=>{let a=0;for(let i=0;i<C.segs.length;i++){const l=E.gpSegLen(C.segs[i]);if(d>=a&&d<a+l)return{i,a,b:a+l};a+=l;}return null;};
P.forEach((p,k)=>{const s=segAt(p.d);t("pad "+k+" on a straight",s&&C.segs[s.i][0]==="S"&&p.d-s.a>=E.GP_PAD.hd&&s.b-p.d>=E.GP_PAD.hd);t("pad "+k+" >= 150 m from the start",p.d>=150&&L-p.d>=60);
  t("pad "+k+" inside the road",Math.abs(p.x)<=C.W-1.2-E.GP_PAD.hw);t("pad "+k+" not in a landing zone",!C.jumps.some(j=>{let u=p.d-j[0];if(u<-L/2)u+=L;return u>=-E.GP_PAD.hd&&u<=140;}));
  const nx=P[(k+1)%P.length];let g=Math.abs(nx.d-p.d);g=Math.min(g,L-g);t("pad "+k+" >= 120 m from the next",g>=120);});
// the rule really drops bad pads
{const w0=warns.length,bad1=Object.assign({},C,{pads:[[1,0.5,0],[2,0.01,0],[2,0.5,6],[8,0.6,0],[2,0.5,0],[2,0.55,0]]});const q=E.gpPadPlan(bad1);t("rules drop arc/edge/off-road/landing/too-close pads ("+q.length+")",q.length===1&&warns.length-w0===5);}
t("pad burst short (<= 2 s) at the BOOST speed",E.GP_PAD.burst<=2&&E.GP_PAD.mul===E.GP_BOOST.mul);
E.GP_CIRCUITS.filter(c=>c.id!=="frost").forEach(c=>t(c.id+" has no pads",E.gpPadPlan(c).length===0&&!c.pads&&!c.neon&&!c.overcast&&c.theme!=="frost"));
// lists
t("not a mega track",!E.GP_MEGA.frost);t("not re-profiled",!E.GP_REPRO.includes("frost"));t("no props row",!/GP_PROPS=\{[^\n]*frost:/.test(src));
t("rival pace row has 3 numbers",/const GP_RIVK=\{frost:\[[0-9.]+,[0-9.]+,[0-9.]+\]/.test(src));
t("tag NEW · SNOW",/GP_TAG=\{frost:\["NEW · SNOW"/.test(src));t("first in the picker",/const first=\["frost","river",/.test(src));
t("loading line",/frost:"Heading up the mountain…"/.test(src));t("gantry sign",/frost:\["FROSTLINE PASS"/.test(src));
t("online list hides noOnline tracks",/filter\(i=>!GP_CIRCUITS\[i\]\.noOnline\)/.test(src));
t("poster flag",/GP_POSTERS=\{[^\n]*frost:1/.test(src));
["assets/tracks/frost.webp","assets/tracks/posters/frost.webp"].forEach(f=>{const p=__dirname+"/"+f,ok=fs.existsSync(p);t(f+" exists",ok);if(ok)t(f+" < 200 KB",fs.statSync(p).size<200*1024);});
// the frame code of the new world must not use Math.random (it would shift the seeded rival AI)
t("no Math.random in gpFrostWorld / pads",!/Math\.random/.test(pick("function gpFrostHash(","/* ---------- Japan Countryside")));
console.log(bad?bad+" FAILED":"test_gp_frost OK");process.exit(bad?1:0);
