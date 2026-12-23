// job 1216-1532: re-profiled old tracks. Every circuit closes; the old tracks keep their segment list (count, kinds, arc angles, tags) from
// pre-river-1216 (tools/tracks/segs_base.json) - only lengths/radii changed; mega-ramp straights are never shorter; no arc under R30 and at most
// 3 under R36 on an old track; the new tracks' segs are byte-identical; every tagged jump still exists. Runs the real track code from race3d.js.
const fs=require("fs"),src=fs.readFileSync(__dirname+"/race3d.js","utf8"),base=JSON.parse(fs.readFileSync(__dirname+"/tools/tracks/segs_base.json","utf8"));
const pick=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);if(i<0||j<0)throw new Error("missing "+a);return src.slice(i,j);};
let bad=0;const t=(n,c)=>{if(!c){bad++;console.log("FAIL",n);}};
const trk=new Function("gpLaps",pick("const GP_CIRCUITS=[","const GP_GRIP=")+";return{GP_CIRCUITS,GP_MEGA};")(()=>2);
const OLD=["kawaguchi","hakone","tokyo","city","accra","coast","desert","inaka","dakar","deep"],NEW=["gpcircuit","speedway","chase","frost"];
const walk=segs=>{let x=0,z=0,h=0;for(const s of segs){if(s[0]==="S"){x+=Math.sin(h)*s[1];z-=Math.cos(h)*s[1];}else{const R=s[1],a=s[2]*Math.PI/180,sg=s[0]==="R"?1:-1;x+=R*sg*(Math.cos(h)-Math.cos(h+sg*a));z-=R*sg*(Math.sin(h+sg*a)-Math.sin(h));h+=sg*a;}}return Math.hypot(x,z);};
const opt=s=>s.find(v=>v&&typeof v==="object")||{};
for(const c of trk.GP_CIRCUITS){t(c.id+" closes < 0.5 m ("+walk(c.segs).toFixed(3)+")",walk(c.segs)<0.5);}
for(const id of OLD){const c=trk.GP_CIRCUITS.find(q=>q.id===id),b=base[id];t(id+" exists",!!c);if(!c)continue;
  t(id+" same segment count",c.segs.length===b.length);
  t(id+" same kinds/angles/tags",c.segs.every((s,i)=>s[0]===b[i][0]&&(s[0]==="S"||s[2]===b[i][2])&&JSON.stringify(opt(s))===JSON.stringify(opt(b[i]))));
  (trk.GP_MEGA[id]||[]).forEach(([si])=>t(id+" mega seg "+si+" is a straight >= base",c.segs[si][0]==="S"&&c.segs[si][1]>=b[si][1]-0.02));
  const arcs=c.segs.filter(s=>s[0]!=="S");t(id+" no arc under R30",arcs.every(s=>s[1]>=30));t(id+" <= 3 arcs under R36",arcs.filter(s=>s[1]<36).length<=3);
  t(id+" lap length -5..+25 %",c.lapM>=0.95*b.reduce((d,s)=>d+(s[0]==="S"?s[1]:s[1]*s[2]*Math.PI/180),0)&&c.lapM<=1.25*b.reduce((d,s)=>d+(s[0]==="S"?s[1]:s[1]*s[2]*Math.PI/180),0));
  const tagged=b.filter(s=>{const o=opt(s);return s[0]==="S"&&(typeof o.j==="number"||typeof o.dn==="number"||typeof o.leap==="number");}).length;
  t(id+" every tagged jump/dune/leap still there",c.segs.filter(s=>{const o=opt(s);return s[0]==="S"&&(typeof o.j==="number"||typeof o.dn==="number"||typeof o.leap==="number");}).length===tagged);}
for(const id of NEW){const c=trk.GP_CIRCUITS.find(q=>q.id===id);t(id+" segs byte-identical",JSON.stringify(c.segs)===JSON.stringify(base[id]));}
t("GP_MEGA unchanged",JSON.stringify(trk.GP_MEGA)===JSON.stringify(base._mega));
console.log(bad?bad+" FAILED":"test_gp_tracks OK");process.exit(bad?1:0);
