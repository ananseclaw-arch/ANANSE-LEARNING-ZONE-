/* build_house.js - makes the house and the car showroom of the Real World (job 1224-2139) and bakes their light.
     node tools/realworld/build_house.js modern OUT.bin      (Adult Real World)
     node tools/realworld/build_house.js family OUT.bin      (Kids Real World)
   Everything is drawn here in code from simple solids (no downloaded models). Two light sets are baked into the corners of the mesh with ray casting:
   day (sky and sun through the windows) and night (the lamps). rw_more.js only blends the two, so the rooms cost one draw call and no lamps.
   The room plan (walls, furniture you bump into) comes from HOME in rw_more_sim.js. */
const fs=require("fs"),path=require("path"),RW=__dirname+"/../../assets/realworld/";const R=require(RW+"rw_sim.js");globalThis.RWS=R;const M=require(RW+"rw_more_sim.js"),H=M.HOME,S=M.SHOW;
const STYLE=process.argv[2]||"modern",OUT=process.argv[3],KID=STYLE==="family",TAU=Math.PI*2;
const lin=h=>{const n=parseInt(h.slice(1),16),f=v=>{v/=255;return v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return[f(n>>16),f(n>>8&255),f(n&255)];};
const C=o=>{const r={};for(const k in o)r[k]=lin(o[k]);return r;};
const K=C({white:"#ece8df",plaster:"#ddd6c9",stone:"#a59a89",dark:"#2d2c2b",black:"#161616",oak:"#b08a5c",walnut:"#5e4129",floor:"#a98458",brass:"#b08d4c",steel:"#a7abae",sofa:KID?"#3f7f86":"#7c7f80",cush:KID?"#e2a53a":"#b4552f",rug:KID?"#d9cfbd":"#c9beac",linen:"#e9e4da",blanket:KID?"#2f6f8f":"#54605a",green:"#3c5a33",leaf:"#4a6a3a",pot:"#c9c2b5",marble:"#e4e0d8",tile:"#c3bcaf",drive:"#8f8b84",conc:"#b9b4aa",wood:"#8f6b45",screen:"#0d1014",red:"#a8382c",yellow:"#d9a531",blue:"#2e5f93",cream:"#efe6d2",water:"#2f8fa3",lawn:"#4f6f35",paper:"#f4efe4",garage:"#c9c7c2",epoxy:"#8b8d8e",rubber:"#222325"});
// surface kinds, read by the shader
const PLAIN=0,PLANK=1,GRAIN=2,FABRIC=3,MARBLE=4,TILE=5,SLAB=6,RUG=7,GLOSS=8,LAMP=9,SCREEN=10,GRASS=11,PLASTER=12,LEAF=13;
const parts=[],occ=[];let cur=null;
function part(name,kind){cur={name,kind,q:[]};parts.push(cur);return cur;}
/* a flat four-cornered face, cut into pieces no longer than `st` metres */
function face(P,n,col,mat,st){cur.q.push({P,n,col,mat:mat||0,st:st||9});}
const nm=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l);},add=(a,b,k)=>a.map((v,i)=>v+b[i]*(k==null?1:k)),sub=(a,b)=>a.map((v,i)=>v-b[i]),cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
/* box from corner to corner. o: mat, st (cut size), no (faces left out: string of xXyYzZ), oc 0 = casts no baked shadow */
function box(x0,y0,z0,x1,y1,z1,col,o){o=o||{};if(x0>x1)[x0,x1]=[x1,x0];if(y0>y1)[y0,y1]=[y1,y0];if(z0>z1)[z0,z1]=[z1,z0];const no=o.no||"",m=o.mat,s=o.st;
  if(!no.includes("Z"))face([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1],col,m,s);if(!no.includes("z"))face([[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],[0,0,-1],col,m,s);
  if(!no.includes("X"))face([[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],[1,0,0],col,m,s);if(!no.includes("x"))face([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],[-1,0,0],col,m,s);
  if(!no.includes("Y"))face([[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],[0,1,0],o.top||col,o.topm==null?m:o.topm,s);if(!no.includes("y")&&y0>0.07)face([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,-1,0],col,m,s);
  if(o.oc!==0)occ.push([x0,y0,z0,x1,y1,z1,part.on]);}
const cb=(x,y,z,w,h,d,col,o)=>box(x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,col,o);   // middle x,z and bottom y
/* a soft cushion: a cube with rounded edges */
function soft(x,y,z,w,h,d,col,o){o=o||{};const r=Math.min(o.r||0.07,w/2,h/2,d/2),n=o.n||5,m=o.mat==null?FABRIC:o.mat,hx=w/2,hy=h/2,hz=d/2,cy=y+hy,ry=o.yaw||0,c=Math.cos(ry),s=Math.sin(ry);
  const pt=(a)=>{const q=[a[0]*hx,a[1]*hy,a[2]*hz],k=[Math.max(-hx+r,Math.min(hx-r,q[0])),Math.max(-hy+r,Math.min(hy-r,q[1])),Math.max(-hz+r,Math.min(hz-r,q[2]))],e=nm(sub(q,k)),p=add(k,e,r);const b=o.puff?1+o.puff*(1-a[0]*a[0])*(1-a[2]*a[2])*(a[1]>0?1:0):1;p[1]*=b;const g=v=>[v[0]*c+v[2]*s,v[1],-v[0]*s+v[2]*c],P=g(p),N=g(e);return[[x+P[0],cy+P[1],z+P[2]],N];};
  const T=[];for(let i=0;i<=n;i++){const t=-1+2*i/n;T.push(Math.sign(t)*Math.pow(Math.abs(t),0.6));}
  for(const[ax,sg]of[[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]){if(ax===1&&sg<0&&!o.under)continue;const G=[];for(let i=0;i<=n;i++){G.push([]);for(let j=0;j<=n;j++){const a=[0,0,0];a[ax]=sg;a[(ax+1)%3]=T[i]*sg;a[(ax+2)%3]=T[j];G[i].push(pt(a));}}
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){const q=[G[i][j],G[i+1][j],G[i+1][j+1],G[i][j+1]];cur.q.push({P:q.map(v=>v[0]),N:q.map(v=>v[1]),col,mat:m,st:9});}}
  if(o.oc!==0)occ.push([x-hx,y,z-hz,x+hx,y+h,z+hz,part.on]);}
/* turned shape: rows of [radius,height] */
function lathe(x,y,z,rows,col,o){o=o||{};const n=o.n||14,m=o.mat||0;for(let k=0;k<rows.length-1;k++){const[a,h0]=rows[k],[b,h1]=rows[k+1],sl=nm([h1-h0,a-b,0]);for(let i=0;i<n;i++){const p=j=>{const t=j/n*TAU;return[Math.cos(t),Math.sin(t)];},A=p(i),B=p(i+1),v=(q,r,h)=>[x+q[0]*r,y+h,z+q[1]*r],N=q=>[q[0]*sl[0],sl[1],q[1]*sl[0]];
    cur.q.push({P:[v(B,a,h0),v(A,a,h0),v(A,b,h1),v(B,b,h1)],N:[N(B),N(A),N(A),N(B)],col,mat:m,st:9});}}if(o.oc){const r=Math.max(...rows.map(q=>q[0]))*0.75;occ.push([x-r,y+rows[0][1],z-r,x+r,y+rows[rows.length-1][1],z+r,part.on]);}}
const rod=(x,y,z,r,h,col,o)=>lathe(x,y,z,[[r,0],[r,h],[0.001,h]],col,Object.assign({n:8},o));
function tube(a,b,r,col,o){const d=nm(sub(b,a)),u=nm(cr(d,Math.abs(d[1])<0.9?[0,1,0]:[1,0,0])),w=cr(d,u),n=(o&&o.n)||7;for(let i=0;i<n;i++){const p=j=>{const t=j/n*TAU;return add(u.map(v=>v*Math.cos(t)),w,Math.sin(t));},A=p(i),B=p(i+1);cur.q.push({P:[add(a,A,r),add(a,B,r),add(b,B,r),add(b,A,r)],N:[A,B,B,A],col,mat:(o&&o.mat)||0,st:9});}}
function ball(x,y,z,r,col,o){const n=(o&&o.n)||10,rows=[];for(let i=0;i<=n/2;i++){const a=-Math.PI/2+Math.PI*i/(n/2);rows.push([Math.max(0.001,Math.cos(a)*r),Math.sin(a)*r*((o&&o.sy)||1)]);}lathe(x,y,z,rows,col,Object.assign({n},o));}
/* leaves: many small bent blades */
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
function plant(x,z,h,r,o){o=o||{};const y=o.y||0.06;lathe(x,y,z,[[r*0.42,0],[r*0.52,r*0.75],[r*0.46,r*0.75],[r*0.44,r*0.68],[0.001,r*0.68]],K.pot,{n:16,oc:1});const y0=y+r*0.7;for(let i=0;i<(o.n||26);i++){const a=rnd()*TAU,t=0.35+rnd()*0.75,L=(h-r*0.7)*(0.6+rnd()*0.4),w=0.05+0.05*rnd()+(o.w||0),d=[Math.cos(a)*t,0,Math.sin(a)*t],sd=[-Math.sin(a)*w,0,Math.cos(a)*w],q=k=>[x+d[0]*r*1.5*k*k,y0+L*(k*1.25-0.42*k*k*(0.6+t*0.6)),z+d[2]*r*1.5*k*k],g=K.leaf.map(v=>v*(0.6+rnd()*0.7));let p0=q(0);for(let k=1;k<=4;k++){const p1=q(k/4),w0=Math.sin(Math.PI*Math.min(1,(k-1)/4*0.9+0.1)),w1=k===4?0.05:Math.sin(Math.PI*(k/4*0.9+0.1)),N=nm(cr(sd,sub(p1,p0))),n2=N[1]<0?N.map(v=>-v):N;cur.q.push({P:[add(p0,sd,-w0),add(p0,sd,w0),add(p1,sd,w1),add(p1,sd,-w1)],N:[n2,n2,n2,n2],col:g,mat:LEAF,st:9,two:1});p0=p1;}}}
/* a wall along u or v with openings [from,to,sill,head]; t = thickness. a = inside colour side is decided by the part: both faces are drawn */
function wall(ax,c,a,b,h,t,col,holes,o){o=o||{};const y0=o.y0==null?0.06:o.y0,put=(s,e,l,u)=>{if(e-s<0.01||u-l<0.01)return;ax==="u"?box(s,l,c-t/2,e,u,c+t/2,col,o):box(c-t/2,l,s,c+t/2,u,e,col,o);};let p=a;for(const q of(holes||[]).slice().sort((m,n)=>m[0]-n[0])){put(p,q[0],y0,h);put(q[0],q[1],y0,q[2]);put(q[0],q[1],q[3],h);p=q[1];}put(p,b,y0,h);}
const lamps=[],LW=[1.0,0.78,0.52];function lamp(x,y,z,k,c){lamps.push({p:[x,y,z],k,c:c||LW});}
/* a picture: frame + abstract shapes painted as flat pieces */
function frame(x,y,z,w,h,n,cols,o){const ax=n[0]?2:0,d=0.03,P=(a,b,k)=>{const q=[x,y+b,z];q[ax]+=a*(n[0]?-n[0]:n[2]);q[n[0]?0:2]+=(n[0]||n[2])*k;return q;},R4=(a0,b0,a1,b1,k,c,m)=>face([P(a0,b0,k),P(a1,b0,k),P(a1,b1,k),P(a0,b1,k)],n,c,m||0,0.5);R4(-w/2-0.03,-h/2-0.03,w/2+0.03,h/2+0.03,d*0.6,(o&&o.f)||K.black);R4(-w/2,-h/2,w/2,h/2,d,cols[0]);let k=d+0.003;for(const q of cols.slice(1)){R4(q[0]*w-w/2,q[1]*h-h/2,q[2]*w-w/2,q[3]*h-h/2,k,q[4]);k+=0.003;}}

/* ================= outside of the house ================= */
part.on="";
const X=part("ext","ext");const g=0.06,LH=5.0,BH=3.5,GH=3.6;
{// ground: drive, forecourt, patio, paths (lawn is the city's own grass)
 box(-93,-0.02,-4,-34,g,4,K.drive,{mat:SLAB,st:4,no:"y"});box(-34,-0.02,-7,-9,g,51.4,K.drive,{mat:SLAB,st:3,no:"y"});{const q=H.pool;for(const[a,b,c,d]of[[9,-16,q[0],14],[q[2],-16,30,14],[q[0],-16,q[2],q[1]],[q[0],q[3],q[2],14]])box(a,-0.02,b,c,g,d,K.tile,{mat:TILE,st:1.6,no:"y"});}box(-14,-0.02,-19,-9,g,-7,K.tile,{mat:TILE,st:2,no:"y"});
 // garden wall, gate posts, open steel gate
 const W=(a,b,c,d)=>{box(a,0,b,c,1.75,d,K.plaster,{mat:PLASTER,st:4});box(a-0.06,1.75,b-0.06,c+0.06,1.85,d+0.06,K.stone,{st:6});};
 W(-70.2,-30.2,-69.8,-5.1);W(-70.2,5.1,-69.8,60.2);W(-70,-30.2,40.2,-29.8);W(-70,59.8,40.2,60.2);W(39.8,-30,40.2,60);
 for(const s of[-1,1]){box(-70.45,0,s*4.9-0.4,-69.55,2.3,s*4.9+0.4,K.stone,{mat:SLAB,st:1});cb(-70,2.3,s*4.9,1.0,0.1,0.95,K.dark);box(-70.12,2.4,s*4.9-0.12,-69.88,2.72,s*4.9+0.12,K.cream,{mat:LAMP,oc:0});lamp(-70,2.9,s*4.9,3.2);
  for(let i=0;i<9;i++)box(-69.4+i*0.5,0.12,s*4.55-0.02,-69.36+i*0.5,1.9,s*4.55+0.02,K.dark,{oc:0});box(-69.4,1.86,s*4.55-0.03,-65.3,1.94,s*4.55+0.03,K.dark,{oc:0});box(-69.4,0.12,s*4.55-0.03,-65.3,0.2,s*4.55+0.03,K.dark,{oc:0});}
 // house number wall and low planting along the drive
 for(let i=0;i<7;i++)for(const s of[-1,1]){const x=-62+i*4.4,z=s*5.3;rod(x,0,z,0.05,0.62,K.dark);lathe(x,0.62,z,[[0.09,0],[0.09,0.1],[0.001,0.12]],K.cream,{n:10,mat:LAMP});if(i%2===0)lamp(x,0.75,z,0.9);}
 const hedge=(a,b,c,d,h)=>box(a,0,b,c,h,d,K.green,{mat:LEAF,st:0.8});hedge(-34.9,-18,-34.1,-7.4,0.9);hedge(-34.9,7,-34.1,51,0.9);hedge(-13.8,-20.4,8,-19.7,1.1);hedge(9.6,14.4,30,15.2,1.0);hedge(30.4,-16,31.2,14,1.0);
 // the walls seen from outside: stone body, plaster volumes, timber
 const EX={mat:PLASTER,st:1.6},ST={mat:SLAB,st:1.2};const t=0.16;
 wall("v",-9.09,-19.1,-7,BH,t,K.stone,[[-17,-9,0.75,2.75]],ST);wall("v",-9.09,-7,17,LH,t,K.white,[[-6.4,-0.95,0.12,4.2],[-0.95,0.95,0.06,2.6],[0.95,6.4,0.12,4.2],[9,15,1.0,3.2]],EX);
 wall("v",9.09,-19.1,-7,BH,t,K.stone,[[-16.5,-9.5,0.35,2.75]],ST);wall("v",9.09,-7,17,LH,t,K.white,[[-6.5,-1.05,0.12,4.2],[-1.05,1.05,0.06,2.6],[1.05,6.5,0.12,4.2],[10,15,1.15,3.0]],EX);
 wall("u",-19.09,-9.17,9.17,BH,t,K.stone,[],ST);wall("v",9.09,17,51,GH,t,K.white,[[22,46,2.5,3.1]],EX);wall("u",51.09,-9.17,9.17,GH,t,K.white,[],EX);
 wall("u",-7.1,-9.17,9.17,LH,t,K.white,[],{mat:PLASTER,st:2,y0:BH-0.1});wall("u",17.1,-9.17,9.17,LH,t,K.white,[],{mat:PLASTER,st:2,y0:GH-0.1});
 // garage piers and lintel, rolled-up doors
 for(const v of H.piers)box(-9.25,g,v-0.2,-8.85,2.75,v+0.2,K.stone,{mat:SLAB,st:1});box(-9.25,2.75,17.1,-8.85,GH,51.17,K.walnut,{mat:PLANK,st:2});
 // roofs: thin slabs with a deep edge and a timber underside
 const roof=(a,b,c,d,y,o)=>{box(a,y,b,c,y+0.34,d,K.white,{mat:PLASTER,st:1.6,no:"y",top:K.conc});box(a+0.02,y-0.05,b+0.02,c-0.02,y,d-0.02,K.wood,{mat:PLANK,st:1.4,no:"xXYzZ"});face([[a+0.02,y-0.01,b+0.02],[c-0.02,y-0.01,b+0.02],[c-0.02,y-0.01,d-0.02],[a+0.02,y-0.01,d-0.02]],[0,-1,0],K.wood,PLANK,1.4);};
 roof(-10.6,-20.4,10.4,-6.95,BH);roof(-11.8,-7.9,12.8,17.9,LH);roof(-10.8,17.0,9.9,52,GH);
 box(-4,LH+0.34,2,4,LH+0.9,10,K.dark,{st:3});box(-6,GH+0.34,24,4,GH+0.44,44,K.screen,{mat:GLOSS,st:4});box(-7,BH+0.34,-17,-3,BH+0.9,-13,K.conc,{st:3});
 // slim columns under the deep roof, entrance canopy lights
 for(const[x,z]of[[-11.4,-7.4],[-11.4,17.4],[12.4,-7.4],[12.4,17.4]])rod(x,g,z,0.09,LH-g,K.dark,{oc:1});
 for(const[x,z]of[[-10.5,-4],[-10.5,4],[-10.5,12],[11,-4],[11,4],[11,12]]){box(x-0.09,LH-0.06,z-0.09,x+0.09,LH-0.02,z+0.09,K.cream,{mat:LAMP,oc:0});lamp(x,LH-0.3,z,5);}for(const v of[20,28,36,44,50]){box(-10.2,GH-0.06,v-0.09,-10.02,GH-0.02,v+0.09,K.cream,{mat:LAMP,oc:0});lamp(-10.1,GH-0.3,v,4);}
 // front door frame in walnut, step
 box(-9.3,g,-1.25,-8.95,2.9,-0.95,K.walnut,{mat:PLANK,st:1});box(-9.3,g,0.95,-8.95,2.9,1.25,K.walnut,{mat:PLANK,st:1});box(-9.3,2.6,-1.25,-8.95,2.9,1.25,K.walnut,{mat:PLANK,st:1});box(-10.6,g,-1.4,-9.3,0.1,1.4,K.conc,{mat:SLAB,st:1});
 // window frames (dark steel mullions)
 const mul=(ax,c,a,b,l,u,n)=>{for(let i=0;i<=n;i++){const p=a+(b-a)*i/n;ax==="v"?box(c-0.04,l,p-0.03,c+0.04,u,p+0.03,K.dark,{oc:0}):box(p-0.03,l,c-0.04,p+0.03,u,c+0.04,K.dark,{oc:0});}for(const y of[l,u-0.05])ax==="v"?box(c-0.04,y,a,c+0.04,y+0.05,b,K.dark,{oc:0}):0;};
 mul("v",-9.09,-17,-9,0.75,2.75,4);mul("v",-9.09,-6.4,-0.95,0.12,4.2,3);mul("v",-9.09,0.95,6.4,0.12,4.2,3);mul("v",-9.09,9,15,1,3.2,4);mul("v",9.09,-16.5,-9.5,0.35,2.75,4);mul("v",9.09,-6.5,-1.05,0.12,4.2,3);mul("v",9.09,1.05,6.5,0.12,4.2,3);mul("v",9.09,10,15,1.15,3,3);box(-9.13,2.6,-0.95,-9.05,2.66,0.95,K.dark,{oc:0});box(9.05,2.6,-1.05,9.13,2.66,1.05,K.dark,{oc:0});
 // pool: raised lip, tiles, loungers, parasol, table
 const P=H.pool;for(const q of[[P[0]-0.4,P[1]-0.4,P[2]+0.4,P[1]],[P[0]-0.4,P[3],P[2]+0.4,P[3]+0.4],[P[0]-0.4,P[1],P[0],P[3]],[P[2],P[1],P[2]+0.4,P[3]]])box(q[0],g,q[1],q[2],0.2,q[3],K.marble,{mat:MARBLE,st:1.5});
 for(let i=0;i<4;i++){const z=-7+i*2.5,x=27.4;cb(x,g,z,1.9,0.28,0.72,K.wood,{mat:GRAIN,st:1});soft(x+0.1,0.34,z,1.7,0.12,0.68,K.linen);soft(x+0.75,0.44,z,0.42,0.14,0.6,i%2?K.cush:K.linen);}
 rod(27.6,g,5.6,0.04,2.6,K.dark);lathe(27.6,2.2,5.6,[[1.7,0],[0.9,0.35],[0.05,0.62]],K.cream,{n:10,mat:FABRIC});lathe(27.6,g,5.6,[[0.5,0.7],[0.5,0.75],[0.001,0.75]],K.wood,{n:16});rod(27.6,g,5.6,0.06,0.7,K.dark);for(const a of[0.6,2.7,4.8])soft(27.6+Math.cos(a)*0.95,0.3,5.6+Math.sin(a)*0.95,0.5,0.45,0.5,K.cush,{r:0.1});
 plant(10.4,-15,1.7,0.42);plant(10.4,13,1.6,0.42);plant(-9.9,-2.1,1.5,0.4);plant(-9.9,2.1,1.5,0.4);
 if(KID){// swings and a sandpit for the family garden
  const x=18,z=30;for(const s of[-1.8,1.8]){tube([x+s,0,z-0.9],[x+s,2.4,z],0.05,K.red);tube([x+s,0,z+0.9],[x+s,2.4,z],0.05,K.red);}tube([x-1.8,2.4,z],[x+1.8,2.4,z],0.05,K.red);for(const s of[-0.8,0.8]){tube([x+s-0.2,2.4,z],[x+s-0.2,0.55,z],0.012,K.steel);tube([x+s+0.2,2.4,z],[x+s+0.2,0.55,z],0.012,K.steel);cb(x+s,0.5,z,0.5,0.05,0.22,K.yellow);}
  for(const q of[[24,27,27,27.2],[24,29.8,27,30],[24,27,24.2,30],[26.8,27,27,30]])box(q[0],0,q[1],q[2],0.3,q[3],K.wood,{mat:GRAIN,st:1});box(24.2,0,27.2,26.8,0.2,29.8,K.yellow.map((v,i)=>v*0.7+[0.2,0.18,0.12][i]),{st:0.6});ball(25,0.3,28.4,0.16,K.red);cb(26,0.2,28.8,0.24,0.26,0.24,K.blue);}
 else{box(15,g,-14.6,19,0.5,-13.8,K.stone,{mat:SLAB,st:1});box(16.3,0.5,-14.5,17.7,0.62,-13.9,K.black);}
}
/* the glass of the house: its own see-through piece */
const GL=part("glass","glass");{const v=(c,a,b,l,u)=>face([[c,l,a],[c,l,b],[c,u,b],[c,u,a]],[c<0?-1:1,0,0],K.white,0,9);v(-9.09,-17,-9,0.75,2.75);v(-9.09,-6.4,-0.95,0.12,4.2);v(-9.09,0.95,6.4,0.12,4.2);v(-9.09,-0.95,0.95,2.66,4.2);v(-9.09,9,15,1,3.2);v(9.09,-16.5,-9.5,0.35,2.75);v(9.09,-6.5,-1.05,0.12,4.2);v(9.09,1.05,6.5,0.12,4.2);v(9.09,-1.05,1.05,2.66,4.2);v(9.09,10,15,1.15,3);v(9.09,22,46,2.5,3.1);}
// the water, the basin and the steps are drawn live by rw_home_pool.js

/* ================= inside ================= */
const I=part("int","int");
{const F=0.075,wl={mat:PLASTER,st:0.55};
 // floors and ceilings
 const flr=(a,b,c,d,col,m,s)=>face([[a,F,d],[c,F,d],[c,F,b],[a,F,b]],[0,1,0],col,m,s),ceil=(a,b,c,d,y,col,m)=>face([[a,y,b],[c,y,b],[c,y,d],[a,y,d]],[0,-1,0],col,m||0,0.8);
 flr(-9.0,-7,9.0,17,K.floor,PLANK,0.32);flr(-9.0,-19,9.0,-7,K.floor,PLANK,0.36);flr(-9,17,9,51,K.epoxy,GLOSS,0.7);
 ceil(-9,-7,9,17,LH-0.06,K.white);ceil(-9,-19,9,-7,BH-0.06,K.white);ceil(-9,17,9,51,GH-0.06,K.garage);
 // inside faces of the outside walls
 const iw=(c,s,a,b,h,holes)=>wall("v",c,a,b,h,0.02,K.plaster,holes,Object.assign({no:(s>0?"x":"X")+"yYzZ"},wl));
 iw(-8.99,1,-19,-7,BH,[[-17,-9,0.75,2.75]]);iw(-8.99,1,-7,17,LH,[[-6.4,-0.95,0.12,4.2],[-0.95,0.95,0.06,4.2],[0.95,6.4,0.12,4.2],[9,15,1,3.2]]);iw(8.99,-1,-19,-7,BH,[[-16.5,-9.5,0.35,2.75]]);iw(8.99,-1,-7,17,LH,[[-6.5,-1.05,0.12,4.2],[-1.05,1.05,0.06,4.2],[1.05,6.5,0.12,4.2],[10,15,1.15,3.0]]);iw(8.99,-1,17,51,GH,[[22,46,2.5,3.1]]);
 const gw=K.garage;wall("u",-18.99,-9,9,BH,0.02,K.plaster,[],Object.assign({no:"zxXyY"},wl));wall("u",50.99,-9,9,GH,0.02,gw,[],Object.assign({no:"ZxXyY"},wl));
 // window reveals: the thickness of the wall, so the openings look solid
 for(const[c,a,b,l,u]of[[-9.09,-17,-9,0.75,2.75],[-9.09,9,15,1,3.2],[9.09,-16.5,-9.5,0.35,2.75],[9.09,10,15,1.15,3]])box(Math.min(c,c-Math.sign(c)*0.14),l-0.04,a,Math.max(c,c-Math.sign(c)*0.14),l,b,K.marble,{mat:MARBLE,st:0.6,oc:0});
 // walls between rooms with their door openings
 wall("u",-7,-9,9,LH,0.24,K.plaster,[[-5.25,-3.75,0.06,2.3],[3.75,5.25,0.06,2.3]],wl);wall("v",0,-19,-7.1,BH,0.24,K.plaster,[],wl);wall("u",17,-9,9,LH,0.24,K.plaster,[[-0.75,0.75,0.06,2.25]],wl);
 for(const[z,a,b]of[[-7,-5.25,-3.75],[-7,3.75,5.25],[17,-0.75,0.75]]){for(const x of[a,b])box(x-0.06,g,z-0.15,x+0.06,2.36,z+0.15,K.oak,{mat:GRAIN,oc:0});box(a-0.06,2.27,z-0.15,b+0.06,2.36,z+0.15,K.oak,{mat:GRAIN,oc:0});}
 // skirting
 for(const q of[[-9,-6.87,-5.3,-6.85],[-3.7,-6.87,3.7,-6.85],[5.3,-6.87,9,-6.85]])box(q[0],g,q[1],q[2],0.2,q[3]+0.01,K.white,{oc:0});
 // living room: fireplace wall with the TV
 box(-7.6,g,6.82,-1.4,LH-0.4,7.18,K.stone,{mat:SLAB,st:0.45});box(-6.6,0.35,6.7,-2.4,0.9,6.83,K.black,{oc:0});box(-6.45,0.42,6.69,-2.55,0.5,6.71,lin("#ff8a3a"),{mat:LAMP,oc:0});lamp(-4.5,0.8,6.2,1.6,[1,0.5,0.2]);box(-7.3,0.12,6.45,-1.7,0.3,6.82,K.marble,{mat:MARBLE,st:0.6});
 box(-5.9,1.45,6.74,-3.1,3.02,6.81,K.black,{oc:0});face([[-3.14,1.5,6.735],[-5.86,1.5,6.735],[-5.86,2.98,6.735],[-3.14,2.98,6.735]],[0,0,-1],K.screen,SCREEN,0.7);
 box(-7.9,F,1.2,-1.5,F+0.012,5.9,K.rug,{mat:RUG,st:0.35,oc:0});
 // sofa (long) with its back to the way through, a side sofa, coffee table
 const sofa=(x,z,w,ry,n)=>{const c=Math.cos(ry),s=Math.sin(ry),p=(a,b)=>[x+a*c+b*s,z-a*s+b*c];const q=(a,b,y,ww,h,d,col,o)=>{const t=p(a,b),sw=Math.abs(s)>0.5;soft(t[0],y,t[1],sw?d:ww,h,sw?ww:d,col,o);};q(0,0,0.14,w,0.24,0.96,K.sofa,{r:0.05});q(0,-0.38,0.3,w,0.5,0.22,K.sofa,{r:0.09});for(const e of[-1,1])q(e*(w/2-0.11),0,0.3,0.22,0.34,0.96,K.sofa,{r:0.09});for(let i=0;i<n;i++)q(-w/2+0.24+(w-0.48)*(i+0.5)/n,0.07,0.36,(w-0.52)/n,0.17,0.74,K.sofa,{r:0.06,puff:0.12});q(-w/2+0.5,-0.12,0.52,0.44,0.4,0.18,K.cush,{r:0.08});q(w/2-0.52,-0.12,0.52,0.42,0.38,0.18,K.linen,{r:0.08});for(const e of[-1,1])for(const f of[-0.4,0.4]){const t=p(e*(w/2-0.12),f);rod(t[0],g,t[1],0.022,0.1,K.black);}};
 sofa(-4.5,2.45,3.1,0,3);sofa(-6.95+0.35,3.6+0.0,1.9,Math.PI/2,2);
 box(-4.95,0.34,4.13,-3.65,0.4,4.97,K.walnut,{mat:GRAIN,st:0.4});for(const a of[-4.85,-3.75])for(const b of[4.22,4.88])rod(a,g,b,0.02,0.29,K.black);cb(-4.5,0.4,4.5,0.34,0.035,0.24,K.paper);cb(-4.5,0.435,4.5,0.28,0.03,0.2,K.blue);lathe(-3.95,0.4,4.65,[[0.06,0],[0.11,0.08],[0.1,0.085],[0.05,0.02]],K.pot,{n:14});
 const floorLamp=(x,z)=>{lathe(x,F,z,[[0.16,0],[0.16,0.02],[0.001,0.025]],K.black,{n:16});rod(x,F,z,0.014,1.5,K.black);lathe(x,1.5,z,[[0.2,0],[0.15,0.28]],K.cream,{n:16,mat:LAMP});lamp(x,1.62,z,3.4);};floorLamp(-7.9,5.7);floorLamp(-1.0,5.9);
 // dining table and chairs, two pendant lamps
 box(3.25,0.72,3.85,5.95,0.77,4.95,K.oak,{mat:GRAIN,st:0.45});for(const a of[3.6,5.6])box(a-0.05,g,4.0,a+0.05,0.72,4.8,K.black);
 const chair=(x,z,a,col)=>{const c=Math.cos(a),s=Math.sin(a),p=(u,v)=>[x+u*c+v*s,z-u*s+v*c];soft(x,0.42,z,0.46,0.07,0.46,col||K.sofa,{r:0.03,n:3});const b=p(0,-0.22);soft(b[0],0.5,b[1],Math.abs(c)>0.5?0.44:0.06,0.42,Math.abs(c)>0.5?0.06:0.44,col||K.sofa,{r:0.03,n:3});for(const u of[-0.19,0.19])for(const v of[-0.19,0.19]){const q=p(u,v);rod(q[0],F,q[1],0.015,0.36,K.black);}};
 for(const a of[3.7,4.6,5.5]){chair(a,3.5,0,KID?K.yellow:null);chair(a,5.3,Math.PI,KID?K.blue:null);}
 for(const a of[4.0,5.2]){rod(a,2.05,4.4,0.006,LH-2.1,K.black);lathe(a,1.72,4.4,[[0.2,0],[0.17,0.12],[0.05,0.3],[0.02,0.33]],K.black,{n:18});lathe(a,1.74,4.4,[[0.001,0.03],[0.17,0.03]],K.cream,{n:14,mat:LAMP});lamp(a,1.6,4.4,2.6);}lathe(4.6,0.77,4.4,[[0.13,0],[0.2,0.09],[0.19,0.095],[0.11,0.02]],K.marble,{n:18});for(let i=0;i<5;i++)ball(4.6+Math.cos(i*1.3)*0.08,0.87,4.4+Math.sin(i*1.3)*0.08,0.045,i%2?K.red:K.yellow,{n:8});
 // long shelf on the north wall of the living room, with books
 box(-2.6,0.3,-6.86,2.6,0.42,-6.45,K.walnut,{mat:GRAIN,st:0.5});box(-2.6,0.42,-6.86,2.6,0.8,-6.47,K.oak,{mat:GRAIN,st:0.5});for(let i=1;i<4;i++)box(-2.6+i*1.3-0.004,0.44,-6.465,-2.6+i*1.3+0.004,0.78,-6.462,K.black,{oc:0});
 {let x=-2.4;const cs=[K.blue,K.red,K.cream,K.green,K.yellow,K.dark,K.linen,K.cush];while(x<-1.2){const w=0.025+rnd()*0.035,h=0.2+rnd()*0.1;box(x,0.8,-6.78,x+w,0.8+h,-6.6,cs[Math.floor(rnd()*8)].map(v=>v*0.8),{oc:0});x+=w+0.004;}}lathe(1.9,0.8,-6.65,[[0.05,0],[0.11,0.12],[0.06,0.26],[0.08,0.3]],KID?K.yellow:K.stone,{n:16});
 // kitchen: run along the east wall, island with stools, tall units
 box(8.22,g,8.6,8.95,0.88,16.6,KID?K.cream:K.dark,{mat:PLAIN,st:0.5});for(let i=1;i<10;i++)box(8.21,0.12,8.6+i*0.8-0.004,8.222,0.84,8.6+i*0.8+0.004,K.black,{oc:0});box(8.17,0.88,8.6,8.97,0.93,16.6,K.marble,{mat:MARBLE,st:0.4});box(8.25,g,7.35,8.95,2.45,8.6,K.steel,{mat:GLOSS,st:0.5});box(8.235,0.9,7.95,8.25,2.3,7.97,K.black,{oc:0});for(const z of[7.88,8.04])box(8.2,1.1,z-0.01,8.23,1.7,z+0.01,K.steel,{oc:0});
 box(8.45,3.02,8.7,8.95,3.72,16.5,KID?K.cream:K.dark,{st:0.6});cb(8.55,0.931,11,0.5,0.012,0.58,K.black,{oc:0});box(8.4,0.935,13.1,8.8,0.94,13.9,K.steel,{mat:GLOSS,oc:0});tube([8.82,0.93,13.5],[8.82,1.25,13.5],0.014,K.steel);tube([8.82,1.25,13.5],[8.6,1.25,13.5],0.014,K.steel);
 box(2.7,g,10.55,3.7,0.88,14.25,K.oak,{mat:PLANK,st:0.5});box(2.6,0.88,10.45,3.8,0.94,14.35,K.marble,{mat:MARBLE,st:0.4});for(const z of[11,12.4,13.8]){lathe(1.9,0.68,z,[[0.17,0],[0.18,0.05],[0.001,0.06]],K.cush,{n:16});rod(1.9,F,z,0.025,0.62,K.black);lathe(1.9,F,z,[[0.2,0],[0.2,0.015],[0.001,0.02]],K.black,{n:16});}
 for(const z of[11.3,13.5]){rod(3.2,2.0,z,0.006,LH-2.06,K.black);ball(3.2,1.92,z,0.13,K.cream,{n:14,mat:LAMP});lamp(3.2,1.72,z,2.6);}lathe(3.3,0.94,10.95,[[0.09,0],[0.15,0.1],[0.14,0.1],[0.07,0.02]],K.wood,{n:16});for(let i=0;i<4;i++)ball(3.3+Math.cos(i*1.6)*0.06,1.03,10.95+Math.sin(i*1.6)*0.06,0.04,K.leaf,{n:8});
 // breakfast table by the street window
 lathe(-5.6,0.7,12,[[0.72,0],[0.74,0.03],[0.72,0.05],[0.001,0.05]],K.marble,{n:28,mat:MARBLE,oc:1});lathe(-5.6,F,12,[[0.3,0],[0.05,0.08],[0.05,0.64]],K.black,{n:16});for(const a of[0,1.57,3.14,4.71])chair(-5.6+Math.sin(a)*1.05,12+Math.cos(a)*1.05,a+Math.PI,KID&&a>1&&a<2?K.red:K.cream);rod(-5.6,2.1,12,0.006,LH-2.15,K.black);lathe(-5.6,1.8,12,[[0.3,0],[0.26,0.16],[0.04,0.3]],K.brass,{n:20,mat:GLOSS});lathe(-5.6,1.82,12,[[0.001,0.02],[0.27,0.02]],K.cream,{n:14,mat:LAMP});lamp(-5.6,1.68,12,2.8);
 plant(-8.2,8.3,1.9,0.4,{y:F});plant(8.0,16.0-9.6,1.5,0.36,{y:F});
 // bedroom
 box(1.9,F,-17.8,7.5,F+0.014,-13.6,K.rug,{mat:RUG,st:0.35,oc:0});box(3.65,g,-18.75,5.75,0.32,-16.3,K.walnut,{mat:GRAIN,st:0.5});box(3.45,0.1,-18.92,5.95,1.35,-18.76,K.sofa,{mat:FABRIC,st:0.4});soft(4.7,0.3,-17.5,2.0,0.26,2.35,K.linen,{r:0.1,n:7});soft(4.7,0.46,-17.05,2.08,0.16,1.55,K.blanket,{r:0.07,n:8,puff:0.1});for(const s of[-0.5,0.5]){soft(4.7+s,0.52,-18.35,0.72,0.2,0.42,K.white,{r:0.09,puff:0.2});soft(4.7+s,0.56,-18.05,0.5,0.17,0.3,K.cush,{r:0.08,puff:0.2});}
 for(const x of[2.95,6.45]){cb(x,g,-18.45,0.58,0.46,0.5,K.oak,{mat:GRAIN,st:0.3});lathe(x,0.52,-18.5,[[0.07,0],[0.05,0.1],[0.02,0.2]],K.brass,{n:12});lathe(x,0.72,-18.5,[[0.16,0],[0.12,0.2]],K.cream,{n:16,mat:LAMP});lamp(x,0.95,-18.3,2.4);}
 box(0.14,g,-14.7,0.78,2.5,-10.1,KID?K.cream:K.oak,{mat:KID?0:GRAIN,st:0.6});for(let i=1;i<5;i++)box(0.78,0.12,-14.7+i*0.92-0.005,0.785,2.44,-14.7+i*0.92+0.005,K.black,{oc:0});soft(4.7,0.1,-15.3,1.5,0.38,0.46,K.sofa,{r:0.06});frame(4.7,2.1,-18.97,1.7,0.9,[0,0,1],[K.cream,[0.05,0.1,0.5,0.6,K.blue],[0.4,0.35,0.95,0.9,K.cush],[0.3,0.08,0.7,0.3,K.yellow]]);
 // office
 box(-7.35,0.7,-14.1,-6.45,0.75,-11.9,K.walnut,{mat:GRAIN,st:0.4});for(const z of[-14,-12])box(-7.3,g,z-0.03,-6.5,0.7,z+0.03,K.black);box(-7.2,0.95,-13.55,-7.17,1.45,-12.65,K.black,{oc:0});face([[-7.165,0.98,-12.68],[-7.165,0.98,-13.52],[-7.165,1.42,-13.52],[-7.165,1.42,-12.68]],[1,0,0],K.screen,SCREEN,0.5);rod(-7.18,0.75,-13.1,0.02,0.22,K.black);cb(-6.8,0.75,-13.1,0.16,0.02,0.44,K.black);lathe(-6.9,0.75,-12.2,[[0.07,0],[0.02,0.03],[0.02,0.32]],K.brass,{n:12});lathe(-6.9,1.05,-12.2,[[0.13,0],[0.06,0.13]],K.cream,{n:14,mat:LAMP});lamp(-6.8,1.0,-12.2,2.2);
 soft(-5.95,0.44,-13.1,0.52,0.1,0.52,K.black,{r:0.04});soft(-5.7,0.6,-13.1,0.1,0.62,0.5,K.black,{r:0.04});rod(-5.95,F,-13.1,0.03,0.38,K.steel);lathe(-5.95,F,-13.1,[[0.3,0],[0.3,0.04],[0.04,0.07]],K.black,{n:5});
 box(-7.3,g,-18.9,-1.7,2.5,-18.86,K.oak,{mat:GRAIN,st:0.5});for(let i=0;i<=4;i++)box(-7.3+i*1.4-0.02,g,-18.9,-7.3+i*1.4+0.02,2.5,-18.5,K.oak,{mat:GRAIN,st:0.6});const bc=[K.blue,K.red,K.cream,K.green,K.yellow,K.dark,K.linen,K.cush,K.stone];for(let r=0;r<6;r++){const y=0.1+r*0.4;box(-7.3,y-0.02,-18.9,-1.7,y+0.015,-18.5,K.oak,{mat:GRAIN,st:0.6});if(r<5)for(let i=0;i<4;i++){let x=-7.22+i*1.4,e=x+0.4+rnd()*0.8;while(x<e){const w=0.025+rnd()*0.04,h=0.2+rnd()*0.13;box(x,y+0.015,-18.82,x+w,y+0.015+h,-18.62,bc[Math.floor(rnd()*9)].map(v=>v*0.75),{oc:0});x+=w+0.003;}if(rnd()<0.5&&e<-7.22+i*1.4+0.95)lathe(e+0.2,y+0.015,-18.68,[[0.05,0],[0.09,0.1],[0.04,0.2]],rnd()<0.5?K.stone:K.brass,{n:12});}}
 soft(-1.6,0.12,-8.7,0.86,0.3,0.86,K.cush,{r:0.09});soft(-1.6,0.3,-8.38,0.86,0.5,0.2,K.cush,{r:0.09});soft(-1.98,0.3,-8.7,0.16,0.3,0.8,K.cush,{r:0.07});soft(-1.22,0.3,-8.7,0.16,0.3,0.8,K.cush,{r:0.07});floorLamp(-0.6,-8.0);box(-8.4,F,-15.4,-4.4,F+0.012,-10.6,K.rug,{mat:RUG,st:0.4,oc:0});frame(-0.14,1.8,-14,1.5,1.0,[-1,0,0],[K.linen,[0.1,0.1,0.45,0.85,K.green],[0.5,0.2,0.9,0.55,K.cush]]);
 // garage: light strips, tool wall, floor lines, wall stripe
 for(let i=0;i<6;i++){const v=20.2+i*5.4;for(const x of[-4.5,4]){box(x-0.75,GH-0.14,v-0.05,x+0.75,GH-0.08,v+0.05,K.white,{mat:LAMP,oc:0});lamp(x,GH-0.35,v,4.6,[1,0.95,0.88]);}}
 for(let i=1;i<7;i++)box(-8.6,F+0.004,H.bays[i]-2.34,2.2,F+0.008,H.bays[i]-2.26,K.white,{no:"xXzZ",oc:0});box(8.9,1.0,17.2,8.975,1.5,50.8,K.red,{oc:0,st:2,no:"XyzZ"});box(8.1,g,44.6,8.95,0.92,49.6,K.red.map(v=>v*0.8),{st:0.7});box(8.05,0.92,44.5,8.95,0.97,49.7,K.oak,{mat:GRAIN,st:0.6});box(8.93,1.6,45,8.97,2.7,49.2,K.dark,{oc:0});for(let i=0;i<9;i++)box(8.88,1.8+0.1*(i%3),45.3+i*0.42,8.93,2.45,45.36+i*0.42,i%2?K.steel:K.cush,{oc:0});for(const v of[18.6,19.5])for(let i=0;i<3;i++)lathe(8.3,F+i*0.24,v,[[0.2,0],[0.33,0.02],[0.33,0.2],[0.2,0.22]],K.rubber,{n:18});
 if(KID){// the children's corner: play mat, blocks, drawings on the wall, a little tent in the bedroom, a train under the shelf
  const cs=[K.red,K.yellow,K.blue,K.leaf,K.cush];for(let i=0;i<14;i++){const x=1.4+rnd()*1.7,z=-1.9+rnd()*1.0-0.9;cb(x,F+(i>10?0.12:0),z,0.12,0.12,0.12,cs[i%5],{oc:0});}for(let i=0;i<5;i++)frame(-1.0+i*0.62,1.7+(i%2)*0.06,-6.87,0.4,0.5,[0,0,1],[K.paper,[0.1,0.1,0.55,0.45,cs[i]],[0.45,0.4,0.9,0.85,cs[(i+2)%5]]],{f:K.oak});
  lathe(8.0,F,-8.6,[[0.8,0],[0.42,0.9],[0.02,1.75]],K.cream,{n:7,mat:FABRIC});face([[7.45,F+0.01,-8.98],[7.2,F+0.01,-8.5],[7.72,1.2,-8.7],[7.72,1.2,-8.72]],nm([-0.9,0.3,-0.4]),K.blue,FABRIC);soft(6.6,0.08,-8.1,0.7,0.36,0.7,K.yellow,{r:0.17,puff:0.3});}
 else{frame(-6.7,2.4,-6.87,1.2,1.5,[0,0,1],[K.linen,[0.1,0.08,0.9,0.4,K.dark],[0.25,0.3,0.75,0.8,K.cush],[0.55,0.55,0.95,0.9,K.stone]]);}
}
/* things you can buy: each is its own small piece, switched on when it is owned */
const item=(id,f)=>{const it=H.items.find(q=>q.id===id);part("item_"+id,id==="tub"?"int":"int");part.on=id;f(it.u,it.v);part.on="";};
const F=0.075;
item("piano",(x,z)=>{box(x-0.75,0.72,z-0.2,x+0.75,1.0,z+0.45,K.black,{mat:GLOSS,st:0.4});soft(x-0.12,0.72,z-0.55,1.25,0.28,1.0,K.black,{r:0.06,mat:GLOSS});box(x-0.7,0.7,z+0.4,x+0.7,0.74,z+0.68,K.black,{mat:GLOSS});box(x-0.62,0.74,z+0.45,x+0.62,0.765,z+0.66,K.paper);for(let i=0;i<34;i++)if(![2,6].includes(i%7))box(x-0.6+i*0.0353+0.022,0.765,z+0.45,x-0.6+i*0.0353+0.036,0.778,z+0.58,K.black,{oc:0});tube([x-0.6,1.0,z-0.9],[x+0.45,1.75,z-0.85],0.012,K.black);{const n=nm([0.55,-0.75,0]);face([[x-0.72,1.0,z+0.2],[x+0.52,1.78,z+0.1],[x+0.45,1.75,z-0.95],[x-0.72,1.0,z-1.0]],nm([-0.55,0.8,0]),K.black,GLOSS,0.5);face([[x-0.72,0.99,z-1.0],[x+0.45,1.74,z-0.95],[x+0.52,1.77,z+0.1],[x-0.72,0.99,z+0.2]],n,K.oak,GRAIN,0.5);}for(const[a,b]of[[-0.62,0.35],[0.62,0.35],[-0.1,-0.85]])rod(x+a,F,z+b,0.045,0.65,K.black);soft(x,0.42,z+1.05,0.9,0.09,0.36,K.dark,{r:0.03});for(const a of[-0.38,0.38])rod(x+a,F,z+1.05,0.02,0.36,K.black);});
item("tank",(x,z)=>{box(x-0.95,F,z-0.28,x+0.95,0.7,z+0.28,K.walnut,{mat:GRAIN,st:0.5});box(x-0.93,0.7,z-0.26,x+0.93,1.42,z+0.26,lin("#1f8ea6"),{mat:LAMP,st:0.3});box(x-0.95,1.42,z-0.28,x+0.95,1.5,z+0.28,K.black);for(let i=0;i<9;i++){const a=x-0.8+rnd()*1.6,b=0.85+rnd()*0.45;ball(a,b,z+0.268,0.05,i%3?K.yellow:K.cush,{n:8,sy:0.55,mat:LAMP});}for(let i=0;i<8;i++)box(x-0.85+i*0.22,0.72,z+0.262,x-0.82+i*0.22,0.85+rnd()*0.35,z+0.268,K.leaf,{oc:0});lamp(x,1.2,z+0.6,1.2,[0.3,0.8,1]);});
item("arcade",(x,z)=>{box(x-0.4,F,z-0.38,x+0.35,0.95,z+0.38,K.blue,{st:0.4});box(x-0.4,0.95,z-0.38,x+0.05,1.85,z+0.38,K.blue,{st:0.4});box(x-0.4,1.85,z-0.4,x+0.3,2.05,z+0.4,K.yellow,{mat:LAMP});face([[x+0.06,1.1,z+0.32],[x+0.06,1.1,z-0.32],[x+0.055,1.72,z-0.32],[x+0.055,1.72,z+0.32]],[1,0,0],K.screen,SCREEN,0.3);box(x+0.0,0.95,z-0.38,x+0.42,1.0,z+0.38,K.dark);ball(x+0.22,1.08,z+0.15,0.035,K.red,{n:8});for(let i=0;i<4;i++)ball(x+0.24,1.01,z-0.05-i*0.07,0.02,i%2?K.yellow:K.red,{n:8});});
item("scope",(x,z)=>{for(let i=0;i<3;i++){const a=i*2.1+0.4;tube([x+Math.cos(a)*0.34,F,z+Math.sin(a)*0.34],[x,1.1,z],0.018,K.oak);}tube([x-0.35,1.05,z+0.08],[x+0.42,1.5,z-0.1],0.07,K.white,{n:14});tube([x+0.42,1.5,z-0.1],[x+0.52,1.56,z-0.12],0.085,K.black,{n:14});tube([x-0.35,1.05,z+0.08],[x-0.47,0.98,z+0.1],0.03,K.brass,{n:10});});
item("plants",(x,z)=>{plant(x,z,2.4,0.5,{y:F,n:40,w:0.03});plant(-1.2,16.2,2.0,0.42,{y:F,n:34});plant(8.3,-8.0+16.0-14.4+0.0,1.9,0.4,{y:F,n:34});plant(8.3,-18.3,1.6,0.4,{y:F,n:30});});
item("art",()=>{frame(0,3.3,-6.87,2.9,1.5,[0,0,1],[K.cream,[0.02,0.05,0.36,0.9,K.blue],[0.3,0.12,0.62,0.62,K.yellow],[0.5,0.35,0.97,0.95,K.cush],[0.66,0.06,0.94,0.4,K.dark],[0.42,0.62,0.56,0.86,K.cream]]);frame(-8.96,2.4,16,1.0,1.3,[1,0,0],[K.linen,[0.1,0.1,0.9,0.5,K.green],[0.3,0.4,0.7,0.85,K.red]]);});
item("tub",(x,z)=>{for(let i=0;i<16;i++){const a=i/16*TAU,b=(i+1)/16*TAU,r=1.2,p=(t,q,y)=>[x+Math.cos(t)*q,y,z+Math.sin(t)*q];cur.q.push({P:[p(b,r,g),p(a,r,g),p(a,r,0.95),p(b,r,0.95)],N:[a,b,b,a].map((_,k)=>{const t=[b,a,a,b][k];return[Math.cos(t),0,Math.sin(t)];}),col:K.wood,mat:PLANK,st:9});cur.q.push({P:[p(b,r,0.95),p(a,r,0.95),p(a,r-0.16,0.95),p(b,r-0.16,0.95)],N:Array(4).fill([0,1,0]),col:K.oak,mat:GRAIN,st:9});cur.q.push({P:[p(b,r-0.16,0.86),p(a,r-0.16,0.86),p(a,0.001,0.86),p(b,0.001,0.86)],N:Array(4).fill([0,1,0]),col:K.water,mat:LAMP,st:9});}});
item("gym",(x,z)=>{box(x-0.9,F,z-0.4,x+0.75,0.25,z+0.4,K.dark,{st:0.4});box(x-0.75,0.25,z-0.27,x+0.72,0.262,z+0.27,K.rubber);for(const s of[-0.36,0.36]){tube([x-0.65,0.22,z+s],[x-0.8,1.3,z+s],0.03,K.steel);tube([x-0.8,1.05,z+s],[x-0.2,1.0,z+s],0.022,K.steel);}box(x-0.95,1.2,z-0.38,x-0.75,1.5,z+0.38,K.black);});

/* ================= the showroom ================= (its own middle) */
const SX=S.x-H.x,SZ=S.z-H.z;part.on="";
const X2=part("show_ext","ext");{const b=(x0,y0,z0,x1,y1,z1,c,o)=>box(SX+x0,y0,SZ+z0,SX+x1,y1,SZ+z1,c,o);b(-21,-0.02,-13,-9,g,13,K.drive,{mat:SLAB,st:3,no:"y"});
 b(-10.6,4.6,-16.2,10,5.3,16.2,K.white,{mat:PLASTER,st:2.5});b(-10.4,4.59,-16,9.8,4.6,16,K.wood,{mat:PLANK,st:2,no:"xXYzZ"});face([[SX-10.4,4.58,SZ-16],[SX+9.8,4.58,SZ-16],[SX+9.8,4.58,SZ+16],[SX-10.4,4.58,SZ+16]],[0,-1,0],K.wood,PLANK,2);b(8.9,g,-15.1,9.1,4.6,15.1,K.stone,{mat:SLAB,st:1.5});
 for(let i=0;i<=6;i++){const z=-15+i*5;if(Math.abs(z)<0.1)continue;b(-9.06,g,z-0.05,-8.94,4.6,z+0.05,K.dark,{oc:0});}for(const z of[-2.2,2.2])b(-9.08,g,z-0.07,-8.92,4.6,z+0.07,K.dark,{oc:0});for(const z of[-15,15])for(const x of[-9,-3,3,9])b(x-0.05,g,z-0.05,x+0.05,4.6,z+0.05,K.dark,{oc:0});b(-9.1,2.7,-2.2,-8.9,2.8,2.2,K.dark,{oc:0});
 for(const z of[-12,-6,0,6,12]){b(-10.0,4.53,z-0.1,-9.8,4.57,z+0.1,K.cream,{mat:LAMP,oc:0});lamp(SX-9.9,4.3,SZ+z,4.5);}b(-10.75,4.72,-5.2,-10.6,5.2,5.2,K.dark,{oc:0});}
const G2=part("show_glass","glass");{const v=(x,a,b,l,u)=>face([[SX+x,l,SZ+a],[SX+x,l,SZ+b],[SX+x,u,SZ+b],[SX+x,u,SZ+a]],[-1,0,0],K.white,0,9);v(-9,-15,-2.2,g,4.6);v(-9,2.2,15,g,4.6);v(-9,-2.2,2.2,2.8,4.6);for(const z of[-15,15])face([[SX-9,g,SZ+z],[SX+9,g,SZ+z],[SX+9,4.6,SZ+z],[SX-9,4.6,SZ+z]],[0,0,Math.sign(z)],K.white,0,9);}
const I2=part("show_int","int");{const b=(x0,y0,z0,x1,y1,z1,c,o)=>box(SX+x0,y0,SZ+z0,SX+x1,y1,SZ+z1,c,o);face([[SX-9,F,SZ+15],[SX+9,F,SZ+15],[SX+9,F,SZ-15],[SX-9,F,SZ-15]],[0,1,0],K.marble,TILE,0.6);face([[SX-9,4.55,SZ-15],[SX+9,4.55,SZ-15],[SX+9,4.55,SZ+15],[SX-9,4.55,SZ+15]],[0,-1,0],K.white,0,1);b(8.8,g,-15,8.9,4.56,15,K.plaster,{mat:PLASTER,st:0.8});
 for(const z of[-10,-5,5,10])b(1.1,g,z-1.15,5.9,0.2,z+1.15,K.dark,{mat:GLOSS,st:0.6});b(-1.0,g,-1.6,0.2,1.0,1.6,K.walnut,{mat:PLANK,st:0.4});b(-1.1,1.0,-1.7,0.3,1.05,1.7,K.marble,{mat:MARBLE});for(const z of[-12,-6,0,6,12])for(const x of[-5,3.5]){b(x-0.9,4.42,z-0.06,x+0.9,4.48,z+0.06,K.white,{mat:LAMP,oc:0});lamp(SX+x,4.2,SZ+z,6,[1,0.95,0.88]);}}

/* ================= cutting, light, writing ================= */
const SUN=nm([0.42,0.62,0.55]),isInt=p=>p.kind==="int";   // afternoon sun for the rooms: in through the street side glass (only for the baked rooms)
const sunIn=nm([-0.78,0.52,-0.12]);
/* ray against all boxes; lists are cut by a coarse floor grid */
const GRD=new Map(),CELL=6;occ.forEach(b=>{for(let i=Math.floor(b[0]/CELL);i<=Math.floor(b[3]/CELL);i++)for(let j=Math.floor(b[2]/CELL);j<=Math.floor(b[5]/CELL);j++){const k=i+","+j;(GRD.get(k)||GRD.set(k,[]).get(k)).push(b);}});
// roofs and thick walls are the shell; add solid shell boxes for the ceilings
let stamp=0;function hit(p,d,max,on){let x=p[0],z=p[2],t=0;stamp++;const hz=Math.hypot(d[0],d[2]);for(;;){const L=GRD.get(Math.floor(x/CELL)+","+Math.floor(z/CELL));if(L)for(const b of L){if(b.s===stamp)continue;b.s=stamp;if(b[6]&&b[6]!==on)continue;let a=1e-3,e=max;for(let k=0;k<3;k++){const q=1/(d[k]||1e-9);let u=(b[k]-p[k])*q,w=(b[k+3]-p[k])*q;if(u>w)[u,w]=[w,u];if(u>a)a=u;if(w<e)e=w;if(a>e)break;}if(a<=e&&a>2e-3)return true;}
  if(hz<1e-4)return false;const nx=d[0]>0?(Math.floor(x/CELL)+1)*CELL:(Math.ceil(x/CELL)-1)*CELL,nz=d[2]>0?(Math.floor(z/CELL)+1)*CELL:(Math.ceil(z/CELL)-1)*CELL,s=Math.min(d[0]?(nx-x)/d[0]:1e9,d[2]?(nz-z)/d[2]:1e9)+1e-4;t+=s;if(t>max||t>60)return false;x+=d[0]*s;z+=d[2]*s;if(p[1]+d[1]*t>8)return false;}}
const NR=+process.env.RAYS||56,DIR=[];for(let i=0;i<NR;i++){const u=(i+0.5)/NR,r=Math.sqrt(u),a=i*2.399963;DIR.push([r*Math.cos(a),r*Math.sin(a),Math.sqrt(1-u)]);}
function light(p,n,int,on,mat){const u=nm(cr(n,Math.abs(n[1])<0.9?[0,1,0]:[1,0,0])),w=cr(n,u),q=add(p,n,0.03);let sky=0,op=0;for(const d of DIR){const v=[0,1,2].map(k=>u[k]*d[0]+w[k]*d[1]+n[k]*d[2]);if(!hit(q,v,60,on)){op++;sky+=v[1]>0?0.75+0.45*v[1]:0.42;}}
  const near=[0,0];for(let i=0;i<14;i++){const d=DIR[i*4%NR],v=[0,1,2].map(k=>u[k]*d[0]+w[k]*d[1]+n[k]*d[2]);if(!hit(q,v,1.1,on))near[0]++;}const ao=0.45+0.55*near[0]/14;
  const day=int?(()=>{const s=sky/NR;let l=[0.30*ao+s*2.3,0.305*ao+s*2.35,0.31*ao+s*2.45];const c=dot(n,sunIn);if(c>0&&!hit(add(p,n,0.05),sunIn,60,on))l=add(l,[1.9*c,1.65*c,1.25*c]);return l;})():[op/NR,op/NR,op/NR];
  const nt=int?[0.16*ao,0.125*ao,0.09*ao]:[0,0,0];for(const L of lamps){const d=sub(L.p,p),r=Math.hypot(...d);if(r>(int?13:11))continue;const v=d.map(k=>k/r),c=mat===LEAF?Math.abs(dot(n,v))*0.6+0.3:dot(n,v);if(c<=0)continue;if(hit(q,v,r-0.22,on))continue;const k=L.k*c/(0.55+r*r)*1.0;nt[0]+=L.c[0]*k;nt[1]+=L.c[1]*k;nt[2]+=L.c[2]*k;}
  return{day,nt};}
const V={p:[],n:[],m:[],a:[],b:[]},idx=[],info=[];const t0=Date.now();
const enc=v=>Math.round(255*Math.pow(Math.min(1,Math.max(0,v/4)),1/2.2));   // 0..4 with a square-root-like curve
for(const pt of parts){const start=idx.length,v0=V.p.length/3,int=isInt(pt),on=pt.name.startsWith("item_")?pt.name.slice(5):"";const cache=new Map();
  const vert=(p,n,col,mat)=>{const k=p.map(v=>v.toFixed(3)).join()+n.map(v=>v.toFixed(2)).join()+col[0].toFixed(3)+col[1].toFixed(3)+mat;let i=cache.get(k);if(i!=null)return i;i=V.p.length/3;cache.set(k,i);V.p.push(...p);V.n.push(...n);V.m.push(mat);
    if(pt.kind==="glass"||pt.kind==="water"){V.a.push(255,255,255);V.b.push(0,0,0);return i;}const L=mat===LAMP||mat===SCREEN?{day:[1,1,1],nt:[1,1,1]}:light(p,n,int,on,mat);
    // rooms: finished colour for day and for night. outside: plain colour x how open the place is; the city's own sun does the rest
    if(int)V.a.push(...col.map((c,k)=>enc(c*L.day[k])));else V.a.push(...col.map((c,k)=>enc(c*(mat===LAMP?1:0.35+0.65*L.day[k]))));V.b.push(...col.map((c,k)=>enc(c*L.nt[k])));return i;};
  for(const q of pt.q){const P=q.P,l0=Math.max(Math.hypot(...sub(P[1],P[0])),Math.hypot(...sub(P[2],P[3]))),l1=Math.max(Math.hypot(...sub(P[3],P[0])),Math.hypot(...sub(P[2],P[1]))),a=Math.max(1,Math.ceil(l0/q.st)),b=Math.max(1,Math.ceil(l1/q.st)),at=(i,j)=>{const u=i/a,v=j/b;return[0,1,2].map(k=>(P[0][k]*(1-u)+P[1][k]*u)*(1-v)+(P[3][k]*(1-u)+P[2][k]*u)*v);},nr=(i,j)=>q.N?nm([0,1,2].map(k=>(q.N[0][k]*(1-i/a)+q.N[1][k]*i/a)*(1-j/b)+(q.N[3][k]*(1-i/a)+q.N[2][k]*i/a)*j/b)):q.n;
    const g0=[];for(let j=0;j<=b;j++)for(let i=0;i<=a;i++)g0.push(vert(at(i,j),nr(i,j),q.col,q.mat));
    for(let j=0;j<b;j++)for(let i=0;i<a;i++){const A=g0[j*(a+1)+i],B=g0[j*(a+1)+i+1],Cc=g0[(j+1)*(a+1)+i+1],D=g0[(j+1)*(a+1)+i];/* cut along the diagonal with the smaller jump in light, no star patterns */const la=i=>V.a[i*3+1]+V.b[i*3+1],s=Math.abs(la(A)-la(Cc))<=Math.abs(la(B)-la(D));
      // keep the corner order that matches the normal
      const pa=k=>V.p.slice(k*3,k*3+3),fn=cr(sub(pa(B),pa(A)),sub(pa(D),pa(A))),ok=dot(fn,V.n.slice(A*3,A*3+3))>=0||Math.hypot(...fn)<1e-9;const T=s?[[A,B,Cc],[A,Cc,D]]:[[A,B,D],[B,Cc,D]];for(const t of T)idx.push(...(ok?t:[t[0],t[2],t[1]]));}}
  info.push({name:pt.name,kind:pt.kind,o:pt.name.startsWith("show")?[SX,SZ]:[0,0],v0,v1:V.p.length/3,start,count:idx.length-start});}
const nv=V.p.length/3,U=1/340,hd=Buffer.from(JSON.stringify({v:1,style:STYLE,o:[H.x,H.z],nv,ni:idx.length,u:U,parts:info})),pad=(4-hd.length%4)%4,len=4+hd.length+pad;
const bp=Buffer.alloc(nv*8),bc=Buffer.alloc(nv*8),bn=Buffer.alloc(nv*4),bi=Buffer.alloc(idx.length*2);
for(const pt of info)for(let i=pt.v0;i<pt.v1;i++){for(let k=0;k<3;k++){const q=Math.round((V.p[i*3+k]-(k===0?pt.o[0]:k===2?pt.o[1]:0))/U);if(Math.abs(q)>32767)throw new Error("out of range "+V.p.slice(i*3,i*3+3));bp.writeInt16LE(q,i*8+k*2);bn.writeInt8(Math.round(V.n[i*3+k]*127),i*4+k);bc[i*8+k]=V.a[i*3+k];bc[i*8+4+k]=V.b[i*3+k];}bc[i*8+3]=V.m[i];}
for(const pt of info){if(pt.v1-pt.v0>65535)throw new Error("part too big "+pt.name);for(let i=pt.start;i<pt.start+pt.count;i++)bi.writeUInt16LE(idx[i]-pt.v0,i*2);}const h4=Buffer.alloc(4);h4.writeUInt32LE(hd.length+pad);
fs.mkdirSync(path.dirname(OUT),{recursive:true});fs.writeFileSync(OUT,Buffer.concat([h4,hd,Buffer.alloc(pad,32),bp,bc,bn,bi]));
console.log(STYLE,nv,"corners",idx.length/3,"triangles",(fs.statSync(OUT).size/1024|0)+" KB",((Date.now()-t0)/1000).toFixed(1)+" s",info.map(i=>i.name+":"+i.count/3).join(" "));
