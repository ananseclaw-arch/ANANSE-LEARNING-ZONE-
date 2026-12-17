// job 1216-1532: Palm River Rush (boats). Route closes, ~4.1 km, river flags (boat, noAir, noJet, noKick, noOnline), no jumps at all, every zone
// the world uses exists, one long lap (Options 1/2/3 -> 1/1/2), six boats (one per showroom car, three hulls, made-up names), the river is
// first in the picker and hidden from online rooms, cars stay cars elsewhere. Runs the real code from race3d.js.
const fs=require("fs"),src=fs.readFileSync(__dirname+"/race3d.js","utf8");
const pick=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);if(i<0||j<0)throw new Error("missing "+a);return src.slice(i,j);};
let bad=0;const t=(n,c)=>{if(!c){bad++;console.log("FAIL",n);}};
const L=n=>new Function("gpLaps",pick("const GP_CIRCUITS=[","const GP_GRIP=")+";return{GP_CIRCUITS,gpLapsFor};")(()=>n);
const trk=L(2),C=trk.GP_CIRCUITS.find(c=>c.id==="river");
t("river exists",!!C);
const walk=segs=>{let x=0,z=0,h=0;for(const s of segs){if(s[0]==="S"){x+=Math.sin(h)*s[1];z-=Math.cos(h)*s[1];}else{const R=s[1],a=s[2]*Math.PI/180,sg=s[0]==="R"?1:-1;x+=R*sg*(Math.cos(h)-Math.cos(h+sg*a));z-=R*sg*(Math.sin(h+sg*a)-Math.sin(h));h+=sg*a;}}return Math.hypot(x,z);};
t("route closes < 0.5 m",walk(C.segs)<0.5);t("lap 3.9-4.3 km ("+Math.round(C.lapM)+")",C.lapM>3900&&C.lapM<4300);
t("flags",C.boat&&C.noAir&&C.noJet&&C.noKick&&C.noOnline&&C.theme==="river"&&C.W===13);
t("no jumps at all",C.jumps.length===0);t("no j/dn/leap tags",C.segs.every(s=>{const o=s.find(v=>v&&typeof v==="object")||{};return o.j==null&&o.dn==null&&o.leap==null;}));
["rtown","jungle","span","mangrove","stilt","lagoon","rapids"].forEach(z=>t("zone "+z,!!(C.zones&&C.zones[z])));
t("two bridges",C.zones.span.length===2);t("min radius >= 70",C.segs.filter(s=>s[0]!=="S").every(s=>s[1]>=70));
t("laps 1/2/3 -> 1/1/2",[1,2,3].map(n=>L(n).gpLapsFor(L(n).GP_CIRCUITS.find(c=>c.id==="river"))).join()==="1,1,2");
// boats
const B=new Function("gpCarMapId","gpStory","gpKenteTex","gpCanvasTex","gpMerge",pick("const GP_BOATS=","function gpBoatLoft")+";return{GP_BOATS,GP_BOAT_HULL,gpBoatFor};")(id=>id,()=>false);
const SHOW=new Function(pick("const GP_SHOW=","const GP_CAR_MAP=")+";return GP_SHOW;")();
t("a boat for every showroom car",SHOW.every(id=>!!B.GP_BOATS[id]));t("three hulls",new Set(Object.values(B.GP_BOATS).map(b=>b.hull)).size===3&&["vee","cat","jet"].every(h=>!!B.GP_BOAT_HULL[h]));
t("numbers 1-6 unique",new Set(Object.values(B.GP_BOATS).map(b=>b.no)).size===6);t("fallback boat",B.gpBoatFor({id:"nosuchcar"})===B.GP_BOATS.formula);
const BRAND=/yamaha|mercury|evinrude|sea-?doo|bayliner|riva\b|cigarette|donzi|chris-?craft|mastercraft|malibu|whaler|sunseeker|zodiac|kawasaki|honda|suzuki|volvo|red ?bull|rolex|coca|pepsi|shell\b|total\b|mtn\b|vodafone|ferrari|lamborghini|porsche|mclaren|bugatti|toyota|nissan|ford\b|bmw|audi|mercedes|nike|adidas|mcdonald|kfc|shoprite|melcom|starbucks/i;
const names=Object.values(B.GP_BOATS).map(b=>b.n+" "+b.bio).concat(["Palm River Rush","Nsuo Landing","Mama Esi Fish","Volta Fruit","River Kenkey","RIVER RUSH",C.blurb]);
t("no real brands in boat / river names",names.every(n=>!BRAND.test(n)));
// boat handling numbers: no spin-outs on Easy/Normal, slower top speed than a car, never sets air
const GB=new Function(pick("const GP_BOAT=","function gpBrk(")+";return GP_BOAT;")();
t("no spin-outs on Easy/Normal",GB.spin.gentle>=9&&GB.spin.normal>=9);t("boat top below a car",GB.vk<1&&GB.topMph<275);t("wave hop is visual only",!/\.air\s*=\s*true/.test(pick("function gpBoatHop(","function gpBoatPose(")));
// picker + online
t("river first in the picker",/const first=\["river",/.test(src));t("tag NEW · BOATS",/river:\["NEW · BOATS"/.test(src));
t("online host list hides noOnline tracks",/filter\(i=>!GP_CIRCUITS\[i\]\.noOnline\)/.test(src));
t("boats only when C.boat",/const m=C\.boat\?gpBuildBoat\(/.test(src));
console.log(bad?bad+" FAILED":"test_gp_river OK");process.exit(bad?1:0);
