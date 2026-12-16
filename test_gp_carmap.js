// Showroom car map (job 1216-0927): every retired car id READS as one of the six showroom cars, junk ids fall back, the six map to themselves,
// and GP_CARS keeps its order (other code uses its indexes). Runs the real code from race3d.js.
const fs=require("fs"),src=fs.readFileSync(__dirname+"/race3d.js","utf8");
const pick=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);if(i<0||j<0)throw new Error("missing "+a);return src.slice(i,j);};
const code=[pick("const GP_CARS=[","/* body shapes"),pick("const GP_A2=","const GP_GEARS="),pick("const GP_SHOW=","function gpCar()"),
 "const window={};let P=null,GPN=null;function gpStory(){return false;}",pick("function gpCar()","function gpPaint()"),
 "return{GP_CARS,GP_SHOW,GP_CAR_MAP,gpCarMapId,gpShowCars,gpCar,setP:v=>{P=v;}};"].join("\n");
const L=new Function(code)();
let bad=0;const t=(n,c)=>{if(!c){bad++;console.log("FAIL",n);}};
const ORDER="falcon,arrow,viper,formula,shogun,kente,kumasi,rally,retro,kei,ridge,razor,aurora,comet,breeze,monster,trophy,semi,bike,ember,tide,zest";
t("GP_CARS order unchanged",L.GP_CARS.map(c=>c.id).join(",")===ORDER);
const show=L.GP_CARS.filter(c=>c.show).map(c=>c.id).sort();
t("exactly six show cars",show.length===6);t("GP_SHOW = show flags",L.GP_SHOW.slice().sort().join()===show.join());
L.GP_SHOW.forEach(id=>{const c=L.GP_CARS.find(x=>x.id===id);t("top "+id,c.top>=255&&c.top<=285);t("bst "+id,c.bst&&c.bst.burst>0&&c.bst.fill>0);t("maps to itself "+id,L.gpCarMapId(id)===id);});
L.GP_CARS.filter(c=>!c.show).forEach(c=>{const m=L.gpCarMapId(c.id);t("retired "+c.id+" -> "+m,L.GP_SHOW.includes(m));t("map entry "+c.id,!!L.GP_CAR_MAP[c.id]);});
["zzz","",null,undefined,"__proto__","constructor",5].forEach(v=>t("junk "+String(v),L.GP_SHOW.includes(L.gpCarMapId(v))));
// gpCar() reads, never writes
const p={gpCar:"monster",race:{tokyo:{time:1}}};const before=JSON.stringify(p);L.setP(p);t("gpCar monster -> shogun",L.gpCar().id==="shogun");t("read-only",JSON.stringify(p)===before);
L.setP({});t("no saved car -> falcon",L.gpCar().id==="falcon");L.setP({gpCar:"zzz"});t("junk saved -> formula",L.gpCar().id==="formula");
console.log(bad?bad+" failed":"gp car map: all passed");process.exit(bad?1:0);
