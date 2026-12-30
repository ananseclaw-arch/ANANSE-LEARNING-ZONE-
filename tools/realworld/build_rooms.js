/* build_rooms.js - makes the six home rooms of stage 3 (job 1227-0330) and bakes their light.
     node tools/realworld/build_rooms.js [room ...]      -> assets/realworld/rooms/<room>.bin
   Same idea as build_house.js: everything is drawn here in code from simple solids, and two light sets (day, lamps) are ray cast into the corners.
   Colours are NOT baked in: each corner keeps the name of its paint, so one file serves every look of the room (rw_home.js has the paint pots).
   Walls and ceiling face inwards only, so the camera can stand outside a wall and look in. */
const fs=require("fs"),path=require("path"),DIR=__dirname+"/../../assets/realworld/";const M=require(DIR+"rw_home_sim.js"),IN=require(DIR+"rw_in_sim.js"),RM=require(DIR+"rw_rooms_sim.js");
const TAU=Math.PI*2;
// surface kinds, read by the shader
const PLAIN=0,PLANK=1,GRAIN=2,FABRIC=3,MARBLE=4,TILE=5,SLAB=6,RUG=7,GLOSS=8,LAMP=9,LEAF=13,CARPET=14;
let parts,occ,cur,lamps,blocks,keys,seed;
function part(name){cur=parts.find(p=>p.name===name);if(!cur){cur={name,q:[]};parts.push(cur);}return cur;}
const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
/* col = "paint" or ["paint",brightness] */
const paint=c=>{const[k,b]=Array.isArray(c)?c:[c,1];let i=keys.indexOf(k);if(i<0){i=keys.length;keys.push(k);}return[i,b];};
function push(P,n,col,mat,st,N){const[i,b]=paint(col);cur.q.push({P,n,N,pi:i,br:b,mat:mat||0,st:st||9});}
const nm=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l);},add=(a,b,k)=>a.map((v,i)=>v+b[i]*(k==null?1:k)),sub=(a,b)=>a.map((v,i)=>v-b[i]),cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const face=(P,n,col,mat,st)=>push(P,n,col,mat,st);
function box(x0,y0,z0,x1,y1,z1,col,o){o=o||{};if(x0>x1)[x0,x1]=[x1,x0];if(y0>y1)[y0,y1]=[y1,y0];if(z0>z1)[z0,z1]=[z1,z0];const no=o.no||"",m=o.mat,s=o.st||1.2;
  if(!no.includes("Z"))face([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1],col,m,s);if(!no.includes("z"))face([[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],[0,0,-1],col,m,s);
  if(!no.includes("X"))face([[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],[1,0,0],col,m,s);if(!no.includes("x"))face([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],[-1,0,0],col,m,s);
  if(!no.includes("Y"))face([[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],[0,1,0],o.top||col,o.topm==null?m:o.topm,s);if(!no.includes("y")&&y0>0.07)face([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,-1,0],col,m,s);
  if(o.oc!==0&&!cur.noOcc)occ.push([x0,y0,z0,x1,y1,z1]);}
const cb=(x,y,z,w,h,d,col,o)=>box(x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,col,o);
const block=(x,z,hx,hz)=>blocks.push([+x.toFixed(2),+z.toFixed(2),+hx.toFixed(2),+hz.toFixed(2)]);
function soft(x,y,z,w,h,d,col,o){o=o||{};const r=Math.min(o.r||0.07,w/2,h/2,d/2),n=o.n||5,m=o.mat==null?FABRIC:o.mat,hx=w/2,hy=h/2,hz=d/2,cy=y+hy,ry=o.yaw||0,c=Math.cos(ry),s=Math.sin(ry);
  const pt=(a)=>{const q=[a[0]*hx,a[1]*hy,a[2]*hz],k=[Math.max(-hx+r,Math.min(hx-r,q[0])),Math.max(-hy+r,Math.min(hy-r,q[1])),Math.max(-hz+r,Math.min(hz-r,q[2]))],e=nm(sub(q,k)),p=add(k,e,r);const b=o.puff?1+o.puff*(1-a[0]*a[0])*(1-a[2]*a[2])*(a[1]>0?1:0):1;p[1]*=b;const g=v=>[v[0]*c+v[2]*s,v[1],-v[0]*s+v[2]*c],P=g(p),N=g(e);return[[x+P[0],cy+P[1],z+P[2]],N];};
  const T=[];for(let i=0;i<=n;i++){const t=-1+2*i/n;T.push(Math.sign(t)*Math.pow(Math.abs(t),0.6));}
  for(const[ax,sg]of[[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]){if(ax===1&&sg<0&&!o.under)continue;const G=[];for(let i=0;i<=n;i++){G.push([]);for(let j=0;j<=n;j++){const a=[0,0,0];a[ax]=sg;a[(ax+1)%3]=T[i]*sg;a[(ax+2)%3]=T[j];G[i].push(pt(a));}}
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){const q=[G[i][j],G[i+1][j],G[i+1][j+1],G[i][j+1]];push(q.map(v=>v[0]),null,col,m,9,q.map(v=>v[1]));}}
  if(o.oc!==0&&!cur.noOcc)occ.push([x-hx,y,z-hz,x+hx,y+h,z+hz]);}
function lathe(x,y,z,rows,col,o){o=o||{};const n=o.n||14,m=o.mat||0;for(let k=0;k<rows.length-1;k++){const[a,h0]=rows[k],[b,h1]=rows[k+1],sl=nm([h1-h0,a-b,0]);for(let i=0;i<n;i++){const p=j=>{const t=j/n*TAU;return[Math.cos(t),Math.sin(t)];},A=p(i),B=p(i+1),v=(q,r,h)=>[x+q[0]*r,y+h,z+q[1]*r],N=q=>[q[0]*sl[0],sl[1],q[1]*sl[0]];
    push([v(B,a,h0),v(A,a,h0),v(A,b,h1),v(B,b,h1)],null,col,m,9,[N(B),N(A),N(A),N(B)]);}}}
const rod=(x,y,z,r,h,col,o)=>lathe(x,y,z,[[r,0],[r,h],[0.001,h]],col,Object.assign({n:8},o));
function tube(a,b,r,col,o){const d=nm(sub(b,a)),u=nm(cr(d,Math.abs(d[1])<0.9?[0,1,0]:[1,0,0])),w=cr(d,u),n=(o&&o.n)||7;for(let i=0;i<n;i++){const p=j=>{const t=j/n*TAU;return add(u.map(v=>v*Math.cos(t)),w,Math.sin(t));},A=p(i),B=p(i+1);push([add(a,A,r),add(a,B,r),add(b,B,r),add(b,A,r)],null,col,(o&&o.mat)||0,9,[A,B,B,A]);}}
function ball(x,y,z,r,col,o){const n=(o&&o.n)||10,rows=[];for(let i=0;i<=n/2;i++){const a=-Math.PI/2+Math.PI*i/(n/2);rows.push([Math.max(0.001,Math.cos(a)*r),Math.sin(a)*r*((o&&o.sy)||1)]);}lathe(x,y,z,rows,col,Object.assign({n},o));}
function plant(x,z,h,r,o){o=o||{};const y=o.y||0;lathe(x,y,z,[[r*0.42,0],[r*0.52,r*0.75],[r*0.46,r*0.75],[r*0.44,r*0.68],[0.001,r*0.68]],"pot",{n:16});const y0=y+r*0.7;for(let i=0;i<(o.n||26);i++){const a=rnd()*TAU,t=0.35+rnd()*0.75,L=(h-r*0.7)*(0.6+rnd()*0.4),w=0.05+0.05*rnd()+(o.w||0),d=[Math.cos(a)*t,0,Math.sin(a)*t],sd=[-Math.sin(a)*w,0,Math.cos(a)*w],q=k=>[x+d[0]*r*1.5*k*k,y0+L*(k*1.25-0.42*k*k*(0.6+t*0.6)),z+d[2]*r*1.5*k*k],g=["leaf",0.6+rnd()*0.7];let p0=q(0);for(let k=1;k<=4;k++){const p1=q(k/4),w0=Math.sin(Math.PI*Math.min(1,(k-1)/4*0.9+0.1)),w1=k===4?0.05:Math.sin(Math.PI*(k/4*0.9+0.1)),N=nm(cr(sd,sub(p1,p0))),n2=N[1]<0?N.map(v=>-v):N;
    push([add(p0,sd,-w0),add(p0,sd,w0),add(p1,sd,w1),add(p1,sd,-w1)],n2,g,LEAF,9);push([add(p0,sd,w0),add(p0,sd,-w0),add(p1,sd,-w1),add(p1,sd,w1)],n2.map(v=>-v),g,LEAF,9);p0=p1;}}}
function lamp(x,y,z,d,n,c){lamps.push({p:[x,y,z],d,n,c:c||[1.0,0.8,0.56]});}
const DAY=[0.93,0.96,1.0],WARM=[1.0,0.74,0.46];
/* floor, ceiling and the four walls of a room, seen from inside only */
function shell(hw,hd,h,o){o=o||{};const f=o.floor||["floor",PLANK,0.34];
  face([[-hw,0,hd],[hw,0,hd],[hw,0,-hd],[-hw,0,-hd]],[0,1,0],f[0],f[1],f[2]);
  if(!o.open)face([[-hw,0,hd+3.6],[hw,0,hd+3.6],[hw,0,hd],[-hw,0,hd]],[0,1,0],f[0],f[1],f[2]);   // floor under a camera that stands just outside
  if(!o.open&&!o.noApron){const z=hd+3.6,q=(a,b,n,col)=>face([[a[0],0,a[1]],[b[0],0,b[1]],[b[0],h,b[1]],[a[0],h,a[1]]],n,col,o.wallMat||0,0.5);q([hw,hd],[hw,z],[-1,0,0],o.east||"wall");q([-hw,z],[-hw,hd],[1,0,0],o.west||"wall");face([[-hw,h,hd],[hw,h,hd],[hw,h,z],[-hw,h,z]],[0,-1,0],"ceil",0,0.7);}   // and the side walls and ceiling carry on round it: no black edge on a wide screen
  if(!o.open)face([[-hw,h,-hd],[hw,h,-hd],[hw,h,hd],[-hw,h,hd]],[0,-1,0],"ceil",0,0.7);
  const w=(a,b,n,col,mat)=>face([[a[0],0,a[1]],[b[0],0,b[1]],[b[0],h,b[1]],[a[0],h,a[1]]],n,col,mat,0.5);
  const wm=o.wallMat||0;w([-hw,-hd],[hw,-hd],[0,0,1],o.north||"wall",wm);w([hw,-hd],[hw,hd],[-1,0,0],o.east||"wall",wm);w([-hw,hd],[-hw,-hd],[1,0,0],o.west||"wall",wm);w([hw,hd],[-hw,hd],[0,0,-1],o.south||"wall",wm);
  if(!o.noTrim){// skirting and cornice, facing in
   const t=(y0,y1,c)=>{face([[-hw,y0,-hd+0.02],[hw,y0,-hd+0.02],[hw,y1,-hd+0.02],[-hw,y1,-hd+0.02]],[0,0,1],c,0,0.6);face([[hw-0.02,y0,-hd],[hw-0.02,y0,hd],[hw-0.02,y1,hd],[hw-0.02,y1,-hd]],[-1,0,0],c,0,0.6);face([[-hw+0.02,y0,hd],[-hw+0.02,y0,-hd],[-hw+0.02,y1,-hd],[-hw+0.02,y1,hd]],[1,0,0],c,0,0.6);face([[hw,y0,hd-0.02],[-hw,y0,hd-0.02],[-hw,y1,hd-0.02],[hw,y1,hd-0.02]],[0,0,-1],c,0,0.6);};
   t(0,0.14,"trim");t(h-0.12,h,"trim");}}
/* the way out, on the south wall */
function door(hd,x){x=x||0;const z=hd-0.04;face([[x+0.65,0,z],[x-0.65,0,z],[x-0.65,2.35,z],[x+0.65,2.35,z]],[0,0,-1],"door",GRAIN,0.4);const fq=(a,b,y0,y1,c,m,zz)=>face([[b,y0,zz],[a,y0,zz],[a,y1,zz],[b,y1,zz]],[0,0,-1],c,m,0.6);for(const s of[-0.71,0.71])fq(x+s-0.06,x+s+0.06,0,2.42,"trim",0,hd-0.06);fq(x-0.77,x+0.77,2.35,2.45,"trim",0,hd-0.065);fq(x-0.49,x-0.39,1.0,1.1,"brass",GLOSS,hd-0.07);}   // flat: a camera behind the wall sees nothing of the door
function downlight(x,z,h,d,n,c){lathe(x,h-0.03,z,[[0.001,0],[0.09,0],[0.11,0.028]],"glow",{n:14,mat:LAMP});lamp(x,h-0.3,z,d,n,c);}
function sofa(x,z,w,ry,o){o=o||{};const c=Math.cos(ry),s=Math.sin(ry),sw=Math.abs(s)>0.5,p=(a,b)=>[x+a*c+b*s,z-a*s+b*c],col=o.col||"sofa",n=Math.max(1,Math.round(w/0.8)),y=o.y||0;
  const q=(a,b,yy,ww,h,d,cc,oo)=>{const t=p(a,b);soft(t[0],y+yy,t[1],sw?d:ww,h,sw?ww:d,cc,oo);};q(0,0,0.08,w,0.26,0.96,col,{r:0.06});q(0,-0.38,0.26,w,0.54,0.22,col,{r:0.1});for(const e of[-1,1])q(e*(w/2-0.11),0,0.26,0.22,0.36,0.96,col,{r:0.1});
  for(let i=0;i<n;i++)q(-w/2+0.24+(w-0.48)*(i+0.5)/n,0.07,0.33,(w-0.52)/n,0.17,0.74,col,{r:0.07,puff:0.14});q(-w/2+0.48,-0.14,0.5,0.42,0.38,0.17,"cush",{r:0.08});q(w/2-0.5,-0.14,0.5,0.4,0.36,0.17,"linen",{r:0.08});
  for(const e of[-1,1])for(const f of[-0.4,0.4]){const t=p(e*(w/2-0.12),f);rod(t[0],y,t[1],0.022,0.08,"black");}
  if(!o.free)block(x,z,sw?0.5:w/2,sw?w/2:0.5);}
function floorLamp(x,z,d,n){lathe(x,0,z,[[0.17,0],[0.17,0.02],[0.001,0.025]],"black",{n:16});rod(x,0,z,0.014,1.55,"black");lathe(x,1.55,z,[[0.22,0],[0.16,0.3]],"glow",{n:16,mat:LAMP});lamp(x,1.68,z,d,n,WARM);block(x,z,0.18,0.18);}
function lowTable(x,z,w,d,top){box(x-w/2,0.34,z-d/2,x+w/2,0.4,z+d/2,top||"wood",{mat:GRAIN,st:0.4});for(const a of[-w/2+0.08,w/2-0.08])for(const b of[-d/2+0.08,d/2-0.08])rod(x+a,0,z+b,0.022,0.34,"black");block(x,z,w/2,d/2);}

/* =================================================================== the rooms */
const ROOMS={};
ROOMS.theater=(hw,hd,h)=>{const spots={};
 shell(hw,hd,h,{floor:["carpet",CARPET,0.45],wallMat:FABRIC,noTrim:false});door(hd,3.4);
 // the screen wall: black surround, the screen itself is put there by rw_home.js
 box(-3.55,0.55,-hd,3.55,3.45,-hd+0.08,"black",{oc:0,no:"z",st:0.6});box(-3.2,0,-hd,3.2,0.42,-hd+0.7,"panel",{mat:GRAIN,st:0.5});block(0,-hd+0.35,3.2,0.35);
 for(const s of[-1,1]){for(let i=0;i<6;i++)soft(s*(3.75+i*0.19),0,-hd+0.2+(i%2)*0.07,0.22,h-0.25,0.2,"curtain",{r:0.09,n:4});box(s*3.6-0.12,0,-hd+0.05,s*3.6+0.12,1.25,-hd+0.45,"black",{st:0.4});ball(s*3.6,0.45,-hd+0.47,0.08,"panel");ball(s*3.6,0.9,-hd+0.47,0.05,"panel");}
 box(-hw,h-0.45,-hd,hw,h-0.12,-hd+0.5,"curtain",{mat:FABRIC,st:0.5,oc:0,no:"Yz"});
 // wall panels with warm strips
 for(const s of[-1,1])for(const z of[-3.2,-0.6,2.0,4.6]){box(s*hw-s*0.09,0.35,z-0.9,s*hw,2.75,z+0.9,"panel",{mat:FABRIC,st:0.45,oc:0,no:s>0?"X":"x"});box(s*hw-s*0.13,1.5,z+1.14,s*hw-s*0.02,2.3,z+1.22,"glow",{mat:LAMP,oc:0});lamp(s*(hw-0.35),1.9,z+1.18,0.55,1.3,WARM);}
 // two rows of big seats; the back row stands on a step
 box(-hw+0.02,0,1.75,hw-1.9,0.22,4.55,"carpet",{mat:CARPET,st:0.45,no:"y"});box(-hw+0.02,0.19,1.72,hw-1.9,0.24,1.82,"brass",{mat:GLOSS,oc:0});for(let x=-4.6;x<2.9;x+=0.5){box(x,0.24,1.83,x+0.09,0.246,1.9,"glow",{mat:LAMP,oc:0});}
 const seat=(x,z,y)=>{soft(x,y+0.1,z,0.9,0.36,0.92,"seat",{r:0.12,puff:0.1});soft(x,y+0.4,z+0.4,0.82,0.85,0.26,"seat",{r:0.13});soft(x,y+1.08,z+0.34,0.6,0.26,0.2,"seat",{r:0.1});for(const e of[-0.52,0.52]){soft(x+e,y+0.1,z,0.18,0.56,0.95,"panel",{r:0.07});lathe(x+e,y+0.66,z-0.34,[[0.065,0],[0.06,0.012],[0.04,0.005],[0.001,0.005]],"steel",{n:12,mat:GLOSS});}rod(x,y,z,0.2,0.1,"black");};
 spots.seats=[];for(const x of[-2.55,-1.0,0.55]){seat(x,0.3,0);spots.seats.push([x,0.3,0.46]);seat(x,3.2,0.22);spots.seats.push([x,3.2,0.68]);block(x,0.35,0.62,0.5);block(x,3.25,0.62,0.5);}
 // popcorn cart and a small bar shelf by the door side
 box(4.0,0,1.9,4.75,0.95,2.7,"accent",{st:0.4});box(3.98,0.95,1.88,4.77,1.0,2.72,"brass",{mat:GLOSS});for(const a of[4.04,4.71])for(const b of[1.94,2.66])rod(a,1.0,b,0.015,0.6,"brass");box(3.98,1.6,1.88,4.77,1.74,2.72,"accent");box(4.1,1.74,2.0,4.65,1.82,2.6,"glow",{mat:LAMP,oc:0});for(let i=0;i<34;i++)ball(4.12+rnd()*0.52,1.03+rnd()*0.13,2.02+rnd()*0.56,0.04,["corn",0.9+rnd()*0.3],{n:6});lamp(4.35,1.5,2.3,0.4,0.6,WARM);block(4.38,2.3,0.4,0.42);
 // projector and a starry ceiling
 box(-0.28,h-0.42,4.9,0.28,h-0.2,5.4,"steel");rod(0,h-0.2,5.15,0.03,0.2,"steel");box(-0.07,h-0.36,4.87,0.07,h-0.26,4.9,"glow",{mat:LAMP,oc:0});
 for(let i=0;i<150;i++){const x=(rnd()-0.5)*(hw*2-0.8),z=(rnd()-0.5)*(hd*2-1.4),r=0.008+rnd()*0.014;face([[x-r,h-0.006,z-r],[x+r,h-0.006,z-r],[x+r,h-0.006,z+r],[x-r,h-0.006,z+r]],[0,-1,0],"star",LAMP,9);}
 for(const[x,z]of[[-3.6,-3.4],[0,-3.4],[3.6,-3.4],[-3.6,0],[3.6,0],[-3.6,3.6],[0,4.9],[3.6,3.6]])downlight(x,z,h,2.4,1.0,WARM);lamp(0,2.3,-hd+1.4,1.6,1.1,[0.6,0.7,1.0]);
 spots.screen=[0,2.0,-hd+0.1,6.6,2.75];spots.posters=[[-hw+0.11,1.7,-0.6,1],[hw-0.11,1.7,-3.2,-1],[hw-0.11,1.7,-0.6,-1],[-hw+0.11,1.7,-3.2,1]];spots.start=[3.4,hd-1.2];spots.door=[3.4,hd-0.5];
 return spots;};

ROOMS.studio=(hw,hd,h)=>{const spots={};
 shell(hw,hd,h,{floor:["floor",PLANK,0.3]});door(hd,2.8);
 // sound panels: wooden slats on the back wall, foam squares on the sides
 for(let x=-hw+0.2;x<hw-0.15;x+=0.17)box(x,0.3,-hd,x+0.09,h-0.3,-hd+0.07,["wood",0.85+rnd()*0.3],{mat:GRAIN,st:1,no:"z",oc:0});
 for(const s of[-1,1])for(let i=0;i<6;i++)for(let j=0;j<3;j++){const z=-3.4+i*0.66,y=0.9+j*0.66;if(s>0&&i>2)continue;const k=(i+j)%2;for(let t=0;t<4;t++)box(s*hw-s*(0.05+(k?0:0.04)),y+t*0.15,z,s*hw,y+t*0.15+(k?0.11:0.07),z+0.6,(i+j)%3?"foam":"foam2",{mat:FABRIC,st:1,oc:0,no:s>0?"X":"x"});}
 box(-2.1,0.02,-3.5,2.1,0.035,-0.4,"rug",{mat:RUG,st:0.35,oc:0,no:"y"});
 // the desk with the mixing board, two screens and speakers
 box(-1.6,0.72,-3.55,1.6,0.8,-2.55,"desk",{mat:GRAIN,st:0.4});for(const x of[-1.55,1.45]){box(x,0,-3.5,x+0.1,0.72,-2.6,"black");}box(-0.95,0.8,-3.1,0.95,0.86,-2.62,"black",{st:0.3});
 for(let i=0;i<12;i++){const x=-0.86+i*0.156;box(x,0.86,-3.0,x+0.012,0.863,-2.75,"steel",{oc:0});box(x-0.025,0.863,-2.98+rnd()*0.18,x+0.037,0.888,-2.94+rnd()*0.18+0.0,i%4?"white":"accent",{oc:0,st:1});ball(x+0.006,0.875,-3.06,0.022,i%3?"accent":"glow2",{n:8,mat:LAMP});}
 for(const x of[-0.5,0.5]){box(x-0.42,1.08,-3.48,x+0.42,1.6,-3.44,"black",{st:0.5});face([[x-0.39,1.11,-3.435],[x+0.39,1.11,-3.435],[x+0.39,1.57,-3.435],[x-0.39,1.57,-3.435]],[0,0,1],"screen",LAMP,1);rod(x,0.8,-3.46,0.025,0.3,"black");
   for(let k=0;k<22;k++){const bx=x-0.34+k*0.031,bh=0.03+rnd()*0.16;face([[bx,1.3-bh/2,-3.432],[bx+0.018,1.3-bh/2,-3.432],[bx+0.018,1.3+bh/2,-3.432],[bx,1.3+bh/2,-3.432]],[0,0,1],x<0?"wave":"glow2",LAMP,1);}}
 for(const x of[-1.42,1.42]){box(x-0.16,0.8,-3.5,x+0.16,1.28,-3.18,"black");for(const[y,r]of[[0.94,0.09],[1.14,0.05]]){for(let i=0;i<16;i++){const a=i/16*TAU,b=(i+1)/16*TAU;face([[x,y,-3.178],[x+Math.cos(a)*r,y+Math.sin(a)*r,-3.178],[x+Math.cos(b)*r,y+Math.sin(b)*r,-3.178],[x,y,-3.178]],[0,0,1],r>0.07?"cone":"steel",GLOSS,9);}}}
 block(0,-3.05,1.62,0.55);
 soft(0,0.45,-1.9,0.6,0.12,0.58,"black",{r:0.05});soft(0,0.6,-1.62,0.56,0.7,0.12,"black",{r:0.06});rod(0,0.05,-1.9,0.04,0.4,"steel");lathe(0,0,-1.9,[[0.32,0.02],[0.32,0.06],[0.05,0.09]],"black",{n:5});block(0,-1.85,0.32,0.34);spots.desk=[0,-1.3];
 // microphone on its stand with a pop screen, headphones on a hook
 rod(-2.9,0,-1.2,0.022,1.45,"steel");lathe(-2.9,0,-1.2,[[0.2,0],[0.2,0.025],[0.001,0.03]],"black",{n:16});tube([-2.9,1.45,-1.2],[-2.62,1.52,-1.2],0.016,"steel");lathe(-2.6,1.4,-1.2,[[0.001,0],[0.07,0.03],[0.075,0.19],[0.045,0.24],[0.001,0.245]],"brass",{n:16,mat:GLOSS});for(let i=0;i<20;i++){const a=i/20*TAU,b=(i+1)/20*TAU;tube([-2.4,1.52+Math.sin(a)*0.11,-1.2+Math.cos(a)*0.11],[-2.4,1.52+Math.sin(b)*0.11,-1.2+Math.cos(b)*0.11],0.007,"black",{n:5});}block(-2.75,-1.2,0.32,0.25);spots.mic=[-2.0,-1.0];
 // keyboard on an X stand
 box(2.55,0.82,-1.75,3.05,0.92,-0.25,"black",{st:0.4});box(2.58,0.92,-1.68,2.92,0.935,-0.32,"white",{oc:0,st:0.4});for(let i=0;i<22;i++)if(![2,6].includes(i%7))box(2.72,0.935,-1.65+i*0.06+0.038,2.92,0.95,-1.65+i*0.06+0.068,"black",{oc:0});for(const z of[-1.55,-0.45]){tube([2.55,0,z],[3.05,0.82,z],0.022,"steel");tube([3.05,0,z],[2.55,0.82,z],0.022,"steel");}block(2.8,-1.0,0.32,0.78);
 // drum pads
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)soft(3.05+i*0.19,0.86,0.75+j*0.19,0.16,0.05,0.16,(i+j)%2?"accent":"glow2",{r:0.02,n:2,mat:PLAIN});box(2.93,0.78,0.63,3.55,0.87,1.25,"black");for(const x of[3.0,3.48])for(const z of[0.7,1.18])rod(x,0,z,0.022,0.78,"steel");block(3.24,0.94,0.34,0.34);
 // two guitars on the west wall
 for(const[z,col]of[[1.3,"accent"],[2.2,"brass"]]){const x=-hw+0.09;for(const[y,r]of[[1.25,0.21],[1.52,0.15]])for(let i=0;i<22;i++){const a=i/22*TAU,b=(i+1)/22*TAU;face([[x,y,z],[x,y+Math.sin(b)*r,z+Math.cos(b)*r],[x,y+Math.sin(a)*r,z+Math.cos(a)*r],[x,y,z]],[1,0,0],col,GLOSS,9);}box(-hw,1.65,z-0.035,-hw+0.1,2.38,z+0.035,"wood",{mat:GRAIN,oc:0});box(-hw,2.36,z-0.06,-hw+0.11,2.52,z+0.06,"black",{oc:0});ball(x+0.01,1.3,z,0.05,"black");}
 sofa(-2.2,3.3,2.1,Math.PI);lowTable(-2.2,2.0,0.8,0.55);ball(-2.3,0.5,2.0,0.09,"accent",{n:12});
 plant(-hw+0.5,-hd+0.55,1.7,0.34);block(-hw+0.5,-hd+0.55,0.3,0.3);floorLamp(hw-0.45,-hd+0.45,1.6,2.6);
 for(const[x,z]of[[-2.4,-2.6],[0,-2.2],[2.4,-2.6],[-2.4,0.8],[2.4,0.8],[0,2.4],[-2.2,3.2]])downlight(x,z,h,3.0,1.5);
 for(const s of[-1,1]){box(s*hw-s*0.05,h-0.26,-hd+0.1,s*hw-s*0.01,h-0.2,hd-0.1,"strip",{mat:LAMP,oc:0});lamp(s*(hw-0.4),h-0.45,-1.5,0.5,1.4,[0.9,0.35,0.85]);lamp(s*(hw-0.4),h-0.45,2.0,0.4,1.2,[0.25,0.75,1.0]);}
 spots.sign=[0,2.55,-hd+0.12];spots.start=[2.8,hd-1.2];spots.door=[2.8,hd-0.5];return spots;};

ROOMS.gallery=(hw,hd,h)=>{const spots={cups:[],jerseys:[]};
 shell(hw,hd,h,{floor:["floor",MARBLE,0.7]});door(hd,0);
 box(-3.2,0.015,-1.6,3.2,0.03,1.9,"rug",{mat:RUG,st:0.4,oc:0,no:"y"});
 // six plinths along the back wall and four glass shelves' worth down the sides
 const plinth=(x,z)=>{box(x-0.3,0,z-0.3,x+0.3,0.92,z+0.3,"plinth",{st:0.35});box(x-0.33,0.92,z-0.33,x+0.33,0.97,z+0.33,"brass",{mat:GLOSS,st:0.4});box(x-0.27,0.971,z-0.27,x+0.27,0.99,z+0.27,"velvet",{mat:FABRIC});block(x,z,0.34,0.34);spots.cups.push([x,0.99,z]);};
 for(let i=0;i<6;i++){plinth(-4.25+i*1.7,-hd+0.55);downlight(-4.25+i*1.7,-hd+1.05,h,3.0,2.6,[1,0.93,0.82]);}
 for(const s of[-1,1])for(const z of[-1.7,0.0,1.7]){plinth(s*(hw-0.55),z);downlight(s*(hw-1.0),z,h,2.4,2.0,[1,0.93,0.82]);}
 // jersey frames on the back wall (the shirts are hung by rw_home.js): dark boxes with a lit ledge
 for(let i=0;i<8;i++){const x=-4.55+i*1.3;box(x-0.55,1.75,-hd,x+0.55,3.15,-hd+0.06,"frame",{mat:GRAIN,st:0.4,oc:0,no:"z"});box(x-0.48,1.82,-hd+0.06,x+0.48,3.08,-hd+0.07,"velvet",{mat:FABRIC,st:0.4,oc:0,no:"z"});box(x-0.4,3.17,-hd,x+0.4,3.22,-hd+0.16,"glow",{mat:LAMP,oc:0});lamp(x,3.1,-hd+0.45,0.9,1.0,[1,0.95,0.85]);spots.jerseys.push([x,2.45,-hd+0.09]);}
 // a bench in the middle to sit and look
 soft(0,0.34,0.4,2.0,0.16,0.6,"velvet",{r:0.07,n:6});for(const x of[-0.85,0.85])box(x-0.06,0,0.2,x+0.06,0.34,0.6,"brass",{mat:GLOSS});block(0,0.4,1.02,0.32);spots.seats=[[-0.45,0.4,0.5],[0.45,0.4,0.5]];
 for(const s of[-1,1]){plant(s*(hw-0.55),hd-0.65,1.9,0.34);block(s*(hw-0.55),hd-0.65,0.3,0.3);}
 for(const[x,z]of[[-2.6,0],[2.6,0],[0,1.8],[-2.6,3],[2.6,3]])downlight(x,z,h,3.6,2.2);
 // a long skylight by day
 box(-3.6,h-0.02,-1.2,3.6,h-0.008,0.6,"sky",{mat:LAMP,oc:0,no:"Yx X z Z"});for(const x of[-2.4,0,2.4])lamp(x,h-0.5,-0.3,3.0,0.0,DAY);
 spots.sign=[0,3.55,-hd+0.08];spots.start=[0,hd-1.3];spots.door=[0,hd-0.5];return spots;};

ROOMS.guest=(hw,hd,h)=>{const spots={};
 shell(hw,hd,h,{floor:["floor",PLANK,0.3]});door(hd,-3.0);
 // a wide window on the back wall: frame here, the view is painted by rw_home.js
 for(const x of[-2.9,-0.97,0.97,2.9])box(x-0.05,0.75,-hd,x+0.05,2.75,-hd+0.09,"trim",{oc:0});for(const y of[0.72,2.72])box(-2.96,y,-hd,2.96,y+0.07,-hd+0.14,"trim",{oc:0});for(const s of[-1,1])for(let i=0;i<4;i++)soft(s*(3.08+i*0.14),0.05,-hd+0.14+(i%2)*0.06,0.17,2.85,0.14,"curtain",{r:0.06,n:4});
 lamp(-1.6,2.0,-hd+0.7,3.6,0.0,DAY);lamp(1.6,2.0,-hd+0.7,3.6,0.0,DAY);
 // two beds
 for(const s of[-1,1]){const x=s*(hw-1.15),z=-2.6;box(x-0.72,0,z-1.1,x+0.72,0.32,z+1.1,"wood",{mat:GRAIN,st:0.5});box(x-0.8,0.1,z-1.24,x+0.8,1.2,z-1.1,"sofa",{mat:FABRIC,st:0.4});soft(x,0.3,z,1.38,0.24,2.1,"linen",{r:0.1,n:7});soft(x,0.46,z+0.35,1.44,0.14,1.45,"blanket",{r:0.06,n:7,puff:0.1});soft(x,0.52,z-0.72,0.8,0.19,0.42,"white",{r:0.09,puff:0.22});soft(x,0.56,z-0.45,0.5,0.15,0.3,"cush",{r:0.07,puff:0.2});block(x,z,0.82,1.24);
   cb(s*(hw-0.3),0,z-0.95,0.46,0.5,0.46,"wood",{mat:GRAIN,st:0.3});lathe(s*(hw-0.3),0.5,z-0.95,[[0.07,0],[0.03,0.12],[0.02,0.2]],"brass",{n:12});lathe(s*(hw-0.3),0.7,z-0.95,[[0.16,0],[0.11,0.2]],"glow",{n:16,mat:LAMP});lamp(s*(hw-0.4),0.95,z-0.85,0.5,2.0,WARM);}
 // the sitting corner
 box(-2.2,0.015,0.2,2.2,0.03,3.2,"rug",{mat:RUG,st:0.4,oc:0,no:"y"});sofa(0,3.0,2.6,Math.PI);sofa(-2.3,1.5,1.7,Math.PI/2);lowTable(0,1.55,1.1,0.65);
 lathe(0.25,0.4,1.55,[[0.05,0],[0.11,0.07],[0.1,0.075],[0.05,0.02]],"pot",{n:14});for(let i=0;i<4;i++)ball(0.25+Math.cos(i*1.6)*0.05,0.49,1.55+Math.sin(i*1.6)*0.05,0.042,i%2?"accent":"corn",{n:8});cb(-0.25,0.4,1.55,0.3,0.035,0.22,"blanket");
 // a small kitchen counter and a fridge
 box(hw-0.65,0,0.2,hw,0.92,2.6,"panel",{st:0.45});box(hw-0.7,0.92,0.15,hw,0.97,2.65,"stone",{mat:MARBLE,st:0.4});box(hw-0.66,0,2.65,hw,1.95,3.4,"steel",{mat:GLOSS,st:0.5});box(hw-0.68,0.9,2.72,hw-0.66,1.6,2.75,"black",{oc:0});
 lathe(hw-0.35,0.97,0.8,[[0.09,0],[0.1,0.22],[0.04,0.3]],"steel",{n:14,mat:GLOSS});for(let i=0;i<3;i++)lathe(hw-0.35,0.97,1.4+i*0.22,[[0.04,0],[0.055,0.12]],["white",1],{n:12});for(const y of[1.55,1.95])box(hw-0.32,y,0.25,hw,y+0.04,2.55,"wood",{mat:GRAIN,oc:0});for(let i=0;i<9;i++)lathe(hw-0.17,1.59+(i%2)*0.4,0.4+i*0.24,[[0.05,0],[0.08,0.1],[0.03,0.2]],i%3?"pot":"accent",{n:12});block(hw-0.34,1.8,0.38,1.65);
 plant(-hw+0.5,hd-1.9,1.8,0.34);block(-hw+0.5,hd-1.9,0.3,0.3);floorLamp(hw-0.5,hd-0.5,1.2,2.4);
 for(const[x,z]of[[-2.6,-2.4],[2.6,-2.4],[0,-0.6],[-2.6,2.2],[2.6,2.2],[0,3.4]])downlight(x,z,h,2.6,1.5);
 spots.window=[0,1.75,-hd+0.02,5.8,2.0];spots.art=[[-hw+0.03,1.8,0.1,1]];spots.places=[[-0.55,2.95,0,Math.PI,0.47],[0.55,2.95,0,Math.PI,0.47],[-2.28,1.5,0,Math.PI/2,0.47]];spots.stand=[[1.4,0.5,-0.9],[-1.2,-0.5,0.6],[1.9,2.2,-1.9]];spots.start=[-3.0,hd-1.2];spots.door=[-3.0,hd-0.5];return spots;};

ROOMS.bay=(hw,hd,h)=>{const spots={slots:[],chargers:[]};
 shell(hw,hd,h,{floor:["floor",GLOSS,0.9]});
 // the roller door on the south side and the way back into the house
 for(let i=0;i<13;i++){const y=i*0.23;face([[5.9,y,hd-0.05],[0.1,y,hd-0.05],[0.1,y+0.21,hd-0.05],[5.9,y+0.21,hd-0.05]],[0,0,-1],"steel",GLOSS,0.6);}for(const x of[0.0,6.0])box(x-0.08,0,hd-0.16,x+0.08,3.1,hd-0.01,"black",{oc:0,no:"Z"});box(-0.08,3.0,hd-0.16,6.08,3.2,hd-0.01,"black",{oc:0,no:"Z"});
 door(hd,-5.6);
 // floor lines and three bays with charging posts along the back wall
 for(let i=0;i<=3;i++){const x=-6.9+i*4.6;box(x-0.04,0.004,-hd+0.3,x+0.04,0.012,-2.2,"line",{no:"xXzZy",oc:0});}
 for(let i=0;i<3;i++){const x=-4.6+i*4.6;spots.slots.push([x,-4.9,0.0]);box(x-1.2,0,-hd+0.55,x+1.2,0.12,-hd+0.85,"stripe",{st:0.5});
   box(x+1.55,0,-hd+0.15,x+2.0,1.45,-hd+0.55,"post",{st:0.35});box(x+1.6,1.45,-hd+0.18,x+1.95,1.52,-hd+0.52,"accent");box(x+1.64,1.0,-hd+0.551,x+1.91,1.3,-hd+0.556,"black",{oc:0});box(x+1.66,0.82,-hd+0.551,x+1.89,0.86,-hd+0.556,"glow2",{mat:LAMP,oc:0});
   for(let k=0;k<14;k++){const a=k/14*Math.PI,b=(k+1)/14*Math.PI;tube([x+2.02,0.95-Math.sin(a)*0.75,-hd+0.3+(1-Math.cos(a))*0.14],[x+2.02,0.95-Math.sin(b)*0.75,-hd+0.3+(1-Math.cos(b))*0.14],0.022,"black",{n:6});}block(x+1.78,-hd+0.35,0.26,0.24);spots.chargers.push([x+1.77,1.15,-hd+0.56]);
   box(x-1.7,h-0.5,-hd,x+1.7,h-0.44,-hd+0.06,"strip",{mat:LAMP,oc:0});lamp(x,h-0.8,-hd+0.6,1.6,1.8,[0.75,0.85,1.0]);}
 // turntable in the middle, for the car you have picked
 lathe(0,0,1.6,[[2.75,0],[2.75,0.06],[2.62,0.085],[0.001,0.085]],"turn",{n:48,mat:GLOSS});for(let i=0;i<48;i++){const a=i/48*TAU,b=(i+0.62)/48*TAU,p=(t,r)=>[Math.cos(t)*r,0.092,1.6+Math.sin(t)*r];face([p(b,2.56),p(a,2.56),p(a,2.48),p(b,2.48)],[0,1,0],"ring",LAMP,9);}spots.turn=[0,1.6,0.09];
 // tool wall, red chests, tyres, a lounge corner behind glass rail
 box(-hw,0,-2.6,-hw+0.65,0.95,1.2,"tool",{st:0.5});box(-hw,0.95,-2.65,-hw+0.7,1.0,1.25,"wood",{mat:GRAIN,st:0.6});for(let i=0;i<9;i++)box(-hw+0.66,0.12,-2.55+i*0.42,-hw+0.665,0.86,-2.55+i*0.42+0.36,"black",{oc:0});box(-hw,1.35,-2.4,-hw+0.05,2.55,1.0,"black",{oc:0});for(let i=0;i<12;i++){const z=-2.2+i*0.26,l=0.35+(i%4)*0.12;box(-hw+0.05,1.55,z,-hw+0.1,1.55+l,z+0.07,"steel",{mat:GLOSS,oc:0});ball(-hw+0.08,1.55+l+0.05,z+0.035,0.07,"steel",{mat:GLOSS,n:8});}block(-hw+0.36,-0.7,0.36,1.95);
 for(let i=0;i<4;i++)for(let k=0;k<12;k++){const a=k/12*TAU,b=(k+1)/12*TAU,p=t=>[hw-0.6+Math.cos(t)*0.36,0.13+i*0.24,-1.9+Math.sin(t)*0.36];tube(p(a),p(b),0.12,"rubber",{n:8});}block(hw-0.6,-1.9,0.5,0.5);
 sofa(hw-0.7,2.4,2.4,-Math.PI/2,{col:"sofa"});lowTable(hw-1.9,2.4,0.6,1.0,"steel");
 // wall stripe and the long light strips
 box(-hw,1.05,-hd,hw,1.4,-hd+0.012,"stripe",{no:"z",oc:0,st:0.7});box(hw-0.012,1.05,-hd,hw,1.4,hd,"stripe",{no:"X",oc:0,st:0.7});
 for(const x of[-5,-1.7,1.7,5]){for(const z of[-4.4,0.2,4.6]){box(x-0.07,h-0.05,z-1.6,x+0.07,h-0.02,z+1.6,"glow",{mat:LAMP,oc:0,st:2});lamp(x,h-0.35,z-0.8,3.0,2.2,[1,0.96,0.9]);lamp(x,h-0.35,z+0.8,3.0,2.2,[1,0.96,0.9]);}}
 spots.sign=[0,h-1.05,-hd+0.09];spots.out=[3.0,hd-0.9];spots.start=[-5.6,hd-1.3];spots.door=[-5.6,hd-0.5];return spots;};

/* the rooftop: open sky, on top of the house. y = 0 is the deck. */
ROOMS.roof=(hw,hd,h)=>{const spots={seats:[]};
 face([[-hw,0,hd],[hw,0,hd],[hw,0,-hd],[-hw,0,-hd]],[0,1,0],"deck",PLANK,0.36);
 for(const q of[[-hw,-hd,hw,-hd+0.08,"z"],[-hw,hd-0.08,hw,hd,"Z"],[-hw,-hd,-hw+0.08,hd,"x"],[hw-0.08,-hd,hw,hd,"X"]])box(q[0],-0.62,q[1],q[2],0.04,q[3],"edge",{mat:SLAB,st:1.4,oc:0});
 // glass rail: posts and a handrail (the glass is drawn by rw_home.js)
 for(let x=-hw+0.05;x<=hw;x+=(hw*2-0.1)/8)for(const z of[-hd+0.05,hd-0.05])rod(x,0,z,0.028,1.05,"steel",{mat:GLOSS});for(let z=-hd+0.05;z<=hd;z+=(hd*2-0.1)/10)for(const x of[-hw+0.05,hw-0.05])rod(x,0,z,0.028,1.05,"steel",{mat:GLOSS});
 for(const z of[-hd+0.05,hd-0.05])tube([-hw,1.07,z],[hw,1.07,z],0.038,"wood");for(const x of[-hw+0.05,hw-0.05])tube([x,1.07,-hd],[x,1.07,hd],0.038,"wood");
 // lounge around a fire table (grown-ups) or a picnic table (children): the fire / food is its own part
 sofa(0,-6.6,3.6,0,{col:"sofa"});sofa(-3.0,-4.4,2.4,Math.PI/2);sofa(3.0,-4.4,2.4,-Math.PI/2);
 cb(0,0,-4.4,1.7,0.42,1.1,"stone",{mat:MARBLE,st:0.4});block(0,-4.4,0.88,0.58);spots.fire=[0,0.43,-4.4];
 spots.seats.push([-0.85,-6.55,0.47,0],[0,-6.55,0.47,0],[0.85,-6.55,0.47,0],[-2.95,-4.8,0.47,Math.PI/2],[-2.95,-4.0,0.47,Math.PI/2],[2.95,-4.8,0.47,-Math.PI/2],[2.95,-4.0,0.47,-Math.PI/2]);
 // two sun beds facing the view, an umbrella between them
 for(const x of[-6.6,-4.9]){soft(x,0.18,3.4,0.75,0.14,1.9,"linen",{r:0.06});soft(x,0.3,2.66,0.66,0.14,0.42,"cush",{r:0.07,puff:0.2});box(x-0.4,0,2.45,x+0.4,0.18,4.35,"wood",{mat:GRAIN,st:0.5});block(x,3.4,0.42,0.98);}
 rod(-5.75,0,2.5,0.035,2.45,"steel");lathe(-5.75,2.1,2.5,[[1.55,0],[0.85,0.32],[0.05,0.55]],"umbrella",{n:10,mat:FABRIC});lathe(-5.75,2.09,2.5,[[0.05,0.52],[0.85,0.29],[1.55,-0.03]],"umbrella",{n:10,mat:FABRIC});
 // a high table with two stools looking out, and the telescope corner
 box(5.6,0.98,2.6,7.9,1.05,3.3,"wood",{mat:GRAIN,st:0.5});for(const x of[5.8,7.7])rod(x,0,2.95,0.04,0.98,"black");block(6.75,2.95,1.18,0.36);for(const x of[6.2,7.2]){lathe(x,0.68,2.1,[[0.18,0],[0.19,0.05],[0.001,0.06]],"cush",{n:16});rod(x,0,2.1,0.028,0.68,"black");lathe(x,0,2.1,[[0.2,0],[0.2,0.015],[0.001,0.02]],"black",{n:16});}
 for(let i=0;i<3;i++){const a=i*2.1+0.4;tube([7.3+Math.cos(a)*0.34,0,-8.6+Math.sin(a)*0.34],[7.3,1.1,-8.6],0.018,"wood");}tube([6.95,1.05,-8.52],[7.72,1.5,-8.7],0.075,"white",{n:14});tube([7.72,1.5,-8.7],[7.82,1.56,-8.72],0.09,"black",{n:14});block(7.35,-8.6,0.4,0.4);spots.scope=[6.6,-7.9];
 // planters all round
 const planter=(x,z,w,d)=>{box(x-w/2,0,z-d/2,x+w/2,0.5,z+d/2,"planter",{st:0.5});const n=Math.round(Math.max(w,d)/0.55);for(let i=0;i<n;i++){const px=w>d?x-w/2+w*(i+0.5)/n:x,pz=w>d?z:z-d/2+d*(i+0.5)/n;plant(px,pz,0.75+rnd()*0.35,0.22,{y:0.3,n:18});}block(x,z,w/2,d/2);};
 planter(-hw+0.55,-7.5,0.6,3.2);planter(hw-0.55,-2.5,0.6,3.2);planter(-hw+0.55,7.2,0.6,3.4);planter(-3.0,hd-0.55,3.4,0.6);planter(hw-0.55,7.8,0.6,3.0);
 // the hatch down to the house
 box(3.9,0,hd-1.25,5.7,0.04,hd-0.25,"steel",{st:1});for(let i=0;i<6;i++)box(4.0+i*0.28,0.04,hd-1.17,4.14+i*0.28,0.05,hd-0.33,["steel",0.4+i*0.09],{st:1,oc:0});   // the stair head: treads going downfor(const x of[3.95,5.65])rod(x,0,hd-0.3,0.028,1.0,"steel");tube([3.95,1.0,hd-0.3],[5.65,1.0,hd-0.3],0.03,"steel");
 // string lights on four poles
 const P=[[-hw+0.3,-hd+0.3],[hw-0.3,-hd+0.3],[hw-0.3,1.0],[-hw+0.3,1.0]];for(const[x,z]of P)rod(x,0,z,0.04,2.8,"black");
 for(const[a,b]of[[0,1],[1,2],[2,3],[3,0],[0,2]]){const A=P[a],B=P[b],N=Math.round(Math.hypot(B[0]-A[0],B[1]-A[1])/0.8);let prev=null;for(let i=0;i<=N;i++){const t=i/N,p=[A[0]+(B[0]-A[0])*t,2.8-Math.sin(Math.PI*t)*0.42,A[1]+(B[1]-A[1])*t];if(prev)tube(prev,p,0.004,"steel",{n:4});if(i&&i<N){ball(p[0],p[1]-0.07,p[2],0.042,"bulb",{n:8,mat:LAMP});if(i%3===1)lamp(p[0],p[1]-0.2,p[2],0,1.5,WARM);}prev=p;}}
 lamp(0,0.9,-4.4,0,2.2,[1,0.55,0.2]);
 part("kid");lathe(0,0.43,-4.4,[[0.2,0],[0.34,0.1],[0.32,0.1],[0.18,0.03]],"pot",{n:20});for(let i=0;i<9;i++)ball(Math.cos(i*1.4)*0.16,0.55+(i%3)*0.03,-4.4+Math.sin(i*1.4)*0.16,0.07,i%3===0?"accent":i%3===1?"corn":"leaf",{n:10});for(const x of[-0.55,0.55])lathe(x,0.43,-4.4,[[0.045,0],[0.06,0.14]],"glow2",{n:12});
 part("adult");box(-0.6,0.42,-4.66,0.6,0.47,-4.14,"black",{oc:0});for(let i=0;i<16;i++){const x=-0.5+i*0.066;lathe(x,0.47,-4.4+(i%2?0.08:-0.08),[[0.04,0],[0.028,0.08+rnd()*0.1],[0.001,0.2+rnd()*0.1]],i%3?"flame":"flame2",{n:6,mat:LAMP});}
 part("base");spots.start=[4.8,hd-2.0];spots.door=[4.8,hd-0.9];return spots;};


/* ============================================================ stage 4: the walk-in buildings (job 1227-0716) */
const disc=(x,y,z,r,col,mat,n)=>{for(let i=0;i<(n||24);i++){const a=i/(n||24)*TAU,b=(i+1)/(n||24)*TAU;face([[x,y,z],[x+Math.cos(a)*r,y+Math.sin(a)*r,z],[x+Math.cos(b)*r,y+Math.sin(b)*r,z],[x,y,z]],[0,0,1],col,mat||0,9);}};
function chair(x,z,ry,col,spots){const c=Math.cos(ry),s=Math.sin(ry),p=(a,b)=>[x+a*c+b*s,z-a*s+b*c];soft(x,0.42,z,0.46,0.08,0.46,col,{r:0.03,n:3,yaw:ry});const bk=p(0,-0.2);soft(bk[0],0.5,bk[1],0.44,0.48,0.07,col,{r:0.03,n:3,yaw:ry});for(const a of[-0.18,0.18])for(const b of[-0.18,0.18]){const t=p(a,b);rod(t[0],0,t[1],0.018,0.42,"black");}
  if(spots)spots.push([+x.toFixed(2),+z.toFixed(2),0.47,ry]);block(x,z,0.24,0.24);}
function table(x,z,r){lathe(x,0.72,z,[[0.001,0],[r,0],[r,0.04],[0.001,0.045]],"wood",{n:24,mat:GRAIN});rod(x,0,z,0.035,0.72,"black");lathe(x,0,z,[[0.17,0],[0.17,0.02],[0.04,0.05]],"black",{n:16});block(x,z,r*0.8,r*0.8);}
function counter(x0,z0,x1,z1,col,top){box(x0,0,z0,x1,1.02,z1,col,{mat:GRAIN,st:0.4});box(x0-0.06,1.02,z0-0.06,x1+0.06,1.09,z1+0.06,top||"stone",{mat:MARBLE,st:0.4});block((x0+x1)/2,(z0+z1)/2,(x1-x0)/2+0.02,(z1-z0)/2+0.02);}
function window_(x0,x1,y0,y1,z){face([[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],[0,0,1],"sky",LAMP,1);const n=Math.round((x1-x0)/1.4);for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n;box(x-0.04,y0,z-0.01,x+0.04,y1,z+0.06,"trim",{oc:0});}for(const y of[y0-0.04,y1-0.04])box(x0-0.06,y,z-0.01,x1+0.06,y+0.08,z+0.09,"trim",{oc:0});}

ROOMS.in_bank=(hw,hd,h)=>{const spots={};
 shell(hw,hd,h,{floor:["floor",MARBLE,0.7]});door(hd,0);
 for(const x of[-5.4,-2.9,2.9,5.4]){lathe(x,0,-hd+0.28,[[0.26,0],[0.26,0.18],[0.19,0.22],[0.17,h-0.3],[0.25,h-0.22],[0.25,h-0.12]],"stone",{n:18,mat:MARBLE});block(x,-hd+0.28,0.26,0.26);}
 // the teller counter with a brass screen, and the round door of the strong room behind it
 counter(-3.4,-3.8,3.4,-3.1,"panel");for(let x=-3.3;x<=3.31;x+=1.1)rod(x,1.09,-3.45,0.02,0.9,"brass",{mat:GLOSS});tube([-3.3,1.99,-3.45],[3.3,1.99,-3.45],0.025,"brass",{mat:GLOSS});
 for(const x of[-1.7,1.7]){box(x-0.28,1.09,-3.75,x+0.28,1.5,-3.68,"black");box(x-0.4,1.09,-3.35,x+0.4,1.105,-3.14,"linen",{oc:0});chair(x,-4.55,0,"cush");}
 disc(0,1.95,-hd+0.02,1.25,"steel",GLOSS,40);disc(0,1.95,-hd+0.035,1.02,"trim",GLOSS,40);disc(0,1.95,-hd+0.05,0.86,"steel",GLOSS,40);for(let i=0;i<12;i++){const a=i/12*TAU;ball(Math.cos(a)*1.13,1.95+Math.sin(a)*1.13,-hd+0.08,0.06,"brass",{mat:GLOSS,n:6});}for(let i=0;i<3;i++){const a=i/3*Math.PI;tube([Math.cos(a)*0.5,1.95+Math.sin(a)*0.5,-hd+0.14],[-Math.cos(a)*0.5,1.95-Math.sin(a)*0.5,-hd+0.14],0.035,"brass",{mat:GLOSS});}ball(0,1.95,-hd+0.14,0.13,"brass",{mat:GLOSS});
 // two money machines on the east wall
 for(const z of[-0.6,1.0]){box(hw-0.55,0,z-0.45,hw,1.75,z+0.45,"accent",{st:0.4});face([[hw-0.556,1.12,z+0.28],[hw-0.556,1.12,z-0.28],[hw-0.556,1.55,z-0.28],[hw-0.556,1.55,z+0.28]],[-1,0,0],"screen",LAMP,1);box(hw-0.72,0.92,z-0.32,hw-0.55,0.98,z+0.32,"steel",{mat:GLOSS});box(hw-0.57,1.62,z-0.3,hw-0.55,1.7,z+0.3,"glow",{mat:LAMP,oc:0});block(hw-0.32,z,0.34,0.47);}
 // a rug, rope posts for the line, chairs to wait on, plants
 box(-1.3,0.012,-2.9,1.3,0.025,3.8,"rug",{mat:RUG,st:0.4,oc:0,no:"y"});
 for(const s of[-1,1]){for(const z of[-1.7,-0.3,1.1]){rod(s*1.55,0,z,0.03,1.0,"brass",{mat:GLOSS});lathe(s*1.55,0,z,[[0.17,0],[0.17,0.03],[0.04,0.06]],"brass",{n:14,mat:GLOSS});ball(s*1.55,1.02,z,0.05,"brass",{mat:GLOSS});block(s*1.55,z,0.12,0.12);}for(const[a,b]of[[-1.7,-0.3],[-0.3,1.1]])tube([s*1.55,0.9,a],[s*1.55,0.9,b],0.025,"velvet",{mat:FABRIC});}
 spots.seats=[];for(const z of[-0.6,0.3,1.2])chair(-hw+0.5,z,Math.PI/2,"velvet",spots.seats);lowTable(-hw+0.55,2.2,0.6,0.6,"stone");
 for(const[x,z]of[[-hw+0.55,hd-0.6],[hw-0.55,hd-0.6],[-hw+0.55,-2.6],[hw-0.55,-2.6]]){plant(x,z,1.7,0.32);block(x,z,0.3,0.3);}
 for(const[x,z]of[[-3,-3],[0,-3],[3,-3],[-3,0.5],[3,0.5],[0,1.5],[-3,3.8],[3,3.8]])downlight(x,z,h,3.2,2.4);lamp(0,3.2,-5.2,1.2,1.2,WARM);
 spots.counter=[0,-2.5];spots.tellers=[[-1.7,-4.45],[1.7,-4.45]];spots.queue=[[0.2,0.4],[-0.1,1.7]];spots.sign=[0,h-0.55,-hd+0.08];spots.board=[-hw+0.03,2.0,-2.0,1];spots.start=[0,hd-1.2];spots.door=[0,hd-0.5];return spots;};

ROOMS.in_motors=(hw,hd,h)=>{const spots={cars:[]};
 shell(hw,hd,h,{floor:["floor",GLOSS,0.9]});door(hd,0);
 window_(-hw+0.5,hw-0.5,0.5,2.9,-hd+0.015);
 for(const[i,x]of[-5.6,0,5.6].entries()){lathe(x,0,-2.2,[[2.55,0],[2.55,0.05],[2.42,0.075],[0.001,0.075]],"turn",{n:44,mat:GLOSS});for(let k=0;k<44;k++){const a=k/44*TAU,b=(k+0.6)/44*TAU,p=(t,r)=>[x+Math.cos(t)*r,0.082,-2.2+Math.sin(t)*r];face([p(a,2.6),p(b,2.6),p(b,2.68),p(a,2.68)],[0,1,0],"ring",LAMP,9);}spots.cars.push([x,0.08,-2.2,[0.55,0.25,-0.55][i]]);block(x,-2.2,1.4,2.35);lamp(x,h-0.6,-1.4,2.6,2.6,[1,0.97,0.92]);}
 counter(hw-2.9,3.4,hw-0.7,4.2,"panel");box(hw-2.2,1.09,3.55,hw-1.6,1.5,3.62,"black");
 sofa(-hw+0.75,4.2,2.6,Math.PI/2);lowTable(-hw+2.0,4.2,0.7,1.0,"stone");for(const i of[0,1,2])box(-hw+1.9+i*0.05,0.4,3.9+i*0.22,-hw+2.15+i*0.05,0.415,4.1+i*0.22,i%2?"accent":"linen",{oc:0});
 for(const s of[-1,1]){for(const z of[-5,-1.5,2])box(s*hw-s*0.05,0.6,z-0.06,s*hw,2.9,z+0.06,"strip",{mat:LAMP,oc:0});plant(s*(hw-0.6),hd-0.7,2.0,0.36);block(s*(hw-0.6),hd-0.7,0.32,0.32);}
 box(-hw,3.05,-hd,hw,3.35,-hd+0.02,"stripe",{oc:0,no:"z",st:0.8});
 for(const x of[-6,-2,2,6])for(const z of[-4.5,0.5,4.5]){box(x-0.07,h-0.05,z-1.2,x+0.07,h-0.02,z+1.2,"glow",{mat:LAMP,oc:0,st:2});lamp(x,h-0.4,z,3.0,2.2,[1,0.96,0.9]);}
 spots.staff=[[hw-1.8,2.7],[-2.8,2.2]];spots.sign=[0,h-0.5,-hd+0.08];spots.start=[0,hd-1.3];spots.door=[0,hd-0.5];return spots;};

ROOMS.in_tunnel=(hw,hd,h)=>{const spots={art:[]};const W=2.3,END=-2.5,k2=i=>i%4?"panel":"blanket";
 // floor: rubber mat down the corridor, grass outside
 face([[-hw,0,END],[hw,0,END],[hw,0,-hd],[-hw,0,-hd]],[0,1,0],"grass",CARPET,0.5);face([[-W,0,hd+3.6],[W,0,hd+3.6],[W,0,END],[-W,0,END]],[0,1,0],"mat",CARPET,0.5);
 // corridor walls (the camera may stand behind them and look through) and its roof
 for(const s of[-1,1]){const x=s*W;face(s<0?[[x,0,hd],[x,0,END],[x,3.1,END],[x,3.1,hd]]:[[x,0,END],[x,0,hd],[x,3.1,hd],[x,3.1,END]],[-s,0,0],"wall",0,0.5);
  const f=(z0,z1,y0,y1,c,m)=>face(s<0?[[x+0.012,y0,z1],[x+0.012,y0,z0],[x+0.012,y1,z0],[x+0.012,y1,z1]]:[[x-0.012,y0,z0],[x-0.012,y0,z1],[x-0.012,y1,z1],[x-0.012,y1,z0]],[-s,0,0],c,m||0,0.6);
  f(END,hd,1.05,1.3,"stripe");for(let z=END+1.4;z<hd-1;z+=2.4){f(z-0.24,z+1.24,1.33,2.47,"trim");f(z+1.3,z+1.38,0.4,2.7,"glow",LAMP);lamp(s*(W-0.4),2.4,z+1.34,0.8,1.0,WARM);}
  block(s*(W+hw)/2,(hd+END)/2,(hw-W)/2,(hd-END)/2);
  /* benches with towels and bottles under the pictures */
  let i=0;for(let z=END+1.4;z<hd-1;z+=2.4,i++){spots.art.push([s*(W-0.03),1.9,z+0.5,-s,(i*2+(s>0?1:0))%8]);if(s>0?(i===1||i===2):(i===4))continue;
   box(Math.min(s*(W-0.44),s*W),0.42,z-0.05,Math.max(s*(W-0.44),s*W),0.5,z+1.05,"wood",{mat:GRAIN,st:0.5});for(const zz of[z+0.05,z+0.95])rod(s*(W-0.22),0,zz,0.03,0.42,"steel");
   if(i%2){box(s*(W-0.24)-0.17,0.5,z+0.18,s*(W-0.24)+0.17,0.57,z+0.48,"white",{st:0.5});box(s*(W-0.24)-0.17,0.57,z+0.2,s*(W-0.24)+0.17,0.62,z+0.46,"accent",{oc:0});}else{for(const k of[0,1,2]){rod(s*(W-0.2),0.5,z+0.2+k*0.13,0.035,0.2,k===1?"accent":"white");}box(s*(W-0.26)-0.16,0.5,z+0.62,s*(W-0.26)+0.16,0.76,z+0.98,k2(i),{st:0.4});}
   block(s*(W-0.22),z+0.5,0.24,0.56);}}
 /* the ball rack */
 {const x=-W+0.26,z=END+1.4+2.4*4+0.5;for(const zz of[z-0.6,z+0.6])for(const dx of[-0.2,0.2])rod(x+dx,0,zz,0.022,0.95,"steel");for(const y of[0.32,0.72]){for(const dx of[-0.2,0.2])box(x+dx-0.02,y,z-0.6,x+dx+0.02,y+0.03,z+0.6,"steel",{oc:0});for(let k=0;k<4;k++)ball(x,y+0.17,z-0.42+k*0.28,0.135,k%2?"white":"ring",{n:14});}block(x,z,0.28,0.66);spots.rack=[x,z];}
 spots.badge=[W-0.05,END+1.4+2.4*2+0.5];
 face([[-W,3.1,END],[W,3.1,END],[W,3.1,hd],[-W,3.1,hd]],[0,-1,0],"ceil",0,0.7);door(hd,0);face([[W,0,hd-0.01],[-W,0,hd-0.01],[-W,3.1,hd-0.01],[W,3.1,hd-0.01]],[0,0,-1],"wall",0,0.6);door(hd-0.03,0);
 for(let z=END+1;z<hd;z+=3){box(-0.5,3.07,z,0.5,3.09,z+0.5,"glow",{mat:LAMP,oc:0});lamp(0,2.7,z+0.25,2.0,2.2);}
 // the mouth of the tunnel
 for(const s of[-1,1])box(s*W-0.14,0,END-0.2,s*W+0.14,3.25,END+0.05,"stripe",{st:0.5});box(-W-0.14,3.1,END-0.2,W+0.14,3.55,END+0.05,"stripe",{st:0.5});
 // the field: white lines, stands on three sides (the crowd is painted on by rw_in.js), floodlights, open sky
 for(const[x0,z0,x1,z1]of[[-5,-13,5,-12.92],[-5,-4.4,5,-4.32],[-5,-13,-4.92,-4.32],[4.92,-13,5,-4.32],[-1.6,-13,-1.52,-9.6],[1.52,-13,1.6,-9.6],[-1.6,-9.68,1.6,-9.6]])box(x0,0.004,z0,x1,0.012,z1,"line",{no:"xXzZy",oc:0});
 for(let k=0;k<3;k++){const y=0.45+k*0.42,d=k*0.45;box(-hw+0.02,0,-hd+1.4-d,hw-0.02,y,-hd+1.85-d,"seat",{st:0.8});for(const s of[-1,1])box(s*(hw-1.85+d),0,-hd+1.85,s*(hw-1.4+d),y,END-0.6,"seat",{st:0.8});}
 block(0,-hd+0.9,hw,0.95);for(const s of[-1,1])block(s*(hw-0.9),(-hd+END)/2,0.95,(END+hd)/2-0.2);
 for(const x of[-hw+0.3,hw-0.3]){rod(x,0,END-0.6,0.06,3.9,"steel");box(x-0.35,3.9,END-0.75,x+0.35,4.35,END-0.6,"glow",{mat:LAMP,oc:0});}
 face([[-hw,0,-hd],[hw,0,-hd],[hw,h,-hd],[-hw,h,-hd]],[0,0,1],"sky",LAMP,1);for(const s of[-1,1])face(s<0?[[-hw,0,END],[-hw,0,-hd],[-hw,h,-hd],[-hw,h,END]]:[[hw,0,-hd],[hw,0,END],[hw,h,END],[hw,h,-hd]],[-s,0,0],"sky",LAMP,1);
 face([[-hw,h,-hd],[hw,h,-hd],[hw,h,END],[-hw,h,END]],[0,-1,0],"sky",LAMP,1);for(const s of[-1,1])face(s<0?[[-hw,0,END],[-W,0,END],[-W,h,END],[-hw,h,END]]:[[W,0,END],[hw,0,END],[hw,h,END],[W,h,END]],[0,0,-1],"wall",0,0.6);face([[-W,3.5,END-0.01],[W,3.5,END-0.01],[W,h,END-0.01],[-W,h,END-0.01]],[0,0,-1],"wall",0,0.6);
 for(const[x,z]of[[-4,-5],[4,-5],[0,-7],[-4,-10],[4,-10],[0,-12]])lamp(x,4.2,z,3.2,3.4,[1,0.97,0.92]);
 // a hoop to shoot at
 rod(0,0,-12.7,0.07,3.0,"steel");box(-0.9,2.7,-12.68,0.9,3.75,-12.6,"white",{st:0.6});box(-0.3,2.95,-12.6,0.3,3.0,-12.59,"accent",{oc:0});for(let i=0;i<20;i++){const a=i/20*TAU,b=(i+1)/20*TAU;tube([Math.cos(a)*0.24,3.02,-12.33+Math.sin(a)*0.24],[Math.cos(b)*0.24,3.02,-12.33+Math.sin(b)*0.24],0.018,"accent");if(i%2===0)tube([Math.cos(a)*0.24,3.0,-12.33+Math.sin(a)*0.24],[Math.cos(a)*0.15,2.65,-12.33+Math.sin(a)*0.15],0.006,"white",{n:4});}block(0,-12.7,0.2,0.2);
 spots.hoop=[0,3.02,-12.33];spots.line=[0,-8.4];spots.crowd=[[0,1.95,-hd+0.62,hw*2-0.4,1.6,0],[-hw+0.62,1.95,(-hd+END)/2,END+hd-2.6,1.6,1],[hw-0.62,1.95,(-hd+END)/2,END+hd-2.6,1.6,-1]];
 spots.field=[[-4.2,-11],[4.2,-11],[-4.3,-6]];spots.sign=[0,2.82,END+0.12];spots.start=[0,hd-1.4];spots.door=[0,hd-0.5];return spots;};

ROOMS.in_cafe=(hw,hd,h)=>{const spots={seats:[],tables:[]};
 shell(hw,hd,h,{floor:["floor",PLANK,0.3]});door(hd,2.6);
 for(let x=-hw+0.12;x<hw-0.1;x+=0.22)box(x,0,-hd,x+0.13,1.15,-hd+0.035,["wood",0.85+rnd()*0.3],{mat:GRAIN,st:1,oc:0,no:"z"});
 counter(-3.6,-3.6,1.6,-2.9,"panel");
 // coffee machine, cups, a glass case of cakes, shelves of jars
 box(-3.2,1.09,-3.55,-2.35,1.55,-3.05,"steel",{mat:GLOSS,st:0.4});box(-3.1,1.55,-3.5,-2.45,1.62,-3.1,"black");for(const x of[-2.98,-2.6]){rod(x,1.09,-2.98,0.035,0.08,"white");}for(let i=0;i<5;i++)lathe(-1.9+i*0.16,1.09,-3.35,[[0.04,0],[0.052,0.1],[0.048,0.1],[0.035,0.012]],"white",{n:12});
 box(-0.6,1.09,-3.5,1.3,1.12,-3.0,"brass",{mat:GLOSS});for(const x of[-0.58,1.26])for(const z of[-3.48,-3.04])rod(x,1.12,z,0.012,0.36,"brass");box(-0.6,1.48,-3.5,1.3,1.5,-3.0,"brass",{mat:GLOSS,oc:0});for(let i=0;i<6;i++){const x=-0.35+i*0.3;lathe(x,1.12,-3.25,[[0.09,0],[0.1,0.08],[0.06,0.13],[0.001,0.14]],i%3===0?"accent":i%3===1?"corn":"wood",{n:12});ball(x,1.28,-3.25,0.025,"accent",{n:6});}
 for(const y of[1.55,2.05]){box(-hw+0.6,y,-hd+0.04,0.0,y+0.05,-hd+0.36,"wood",{mat:GRAIN});for(let i=0;i<13;i++)lathe(-hw+0.85+i*0.36,y+0.05,-hd+0.2,[[0.08,0],[0.09,0.2],[0.05,0.26],[0.001,0.265]],i%3?"pot":"accent",{n:10});}
 for(const x of[-3,-1,1]){tube([x,h,-3.25],[x,2.4,-3.25],0.008,"black",{n:4});lathe(x,2.2,-3.25,[[0.2,0],[0.06,0.2],[0.03,0.22]],"accent",{n:16});ball(x,2.21,-3.25,0.07,"glow",{mat:LAMP,n:8});lamp(x,2.0,-3.1,1.4,2.0,WARM);}
 // tables, and a window seat wall
 for(const[x,z]of[[-3,0.2],[0.4,0.6],[-3,3.0],[0.2,3.3]]){table(x,z,0.44);spots.tables.push([x,0.765,z]);chair(x-0.78,z,Math.PI/2,"cush",spots.seats);chair(x+0.78,z,-Math.PI/2,"cush",spots.seats);tube([x,h,z],[x,2.45,z],0.006,"black",{n:4});lathe(x,2.28,z,[[0.17,0],[0.05,0.17]],"brass",{n:14,mat:GLOSS});ball(x,2.29,z,0.055,"glow",{mat:LAMP,n:8});lamp(x,2.1,z,1.2,1.8,WARM);}
 sofa(hw-0.6,0.2,2.6,-Math.PI/2,{col:"sofa"});lowTable(hw-1.7,0.2,0.6,1.1,"wood");
 face([[hw-0.015,0.9,2.3],[hw-0.015,0.9,-2.1],[hw-0.015,2.6,-2.1],[hw-0.015,2.6,2.3]],[-1,0,0],"sky",LAMP,1);for(const z of[-2.1,-0.65,0.8,2.3])box(hw-0.07,0.9,z-0.04,hw,2.6,z+0.04,"trim",{oc:0});for(const y of[0.86,2.58])box(hw-0.1,y,-2.16,hw,y+0.08,2.36,"trim",{oc:0});lamp(hw-0.6,1.9,0,2.4,0.2,DAY);
 plant(-hw+0.45,hd-0.55,1.7,0.3);block(-hw+0.45,hd-0.55,0.28,0.28);plant(hw-0.45,-hd+0.55,1.5,0.3);block(hw-0.45,-hd+0.55,0.28,0.28);
 for(const[x,z]of[[-2.5,1.7],[2.5,1.7],[2.8,-2],[2.5,4.2]])downlight(x,z,h,2.4,1.4,WARM);
 spots.counter=[-0.9,-2.3];spots.barista=[-1.0,-4.3];spots.board=[3.4,2.15,-hd+0.02,0];spots.sign=[-1.0,h-0.45,-hd+0.08];spots.start=[2.6,hd-1.2];spots.door=[2.6,hd-0.5];return spots;};

ROOMS.in_flats=(hw,hd,h)=>{const spots={places:[],nums:[]};const P=2.2,F=P+0.08;
 shell(hw,hd,h,{floor:["floor",PLANK,0.3]});door(hd,0);
 // the wall between the hall and the home, with an open doorway
 for(const[x0,x1]of[[-hw,-0.85],[0.85,hw]]){box(x0,0,P-0.08,x1,h,F,"wall",{st:0.5,oc:0,no:"Yy"});block((x0+x1)/2,P,(x1-x0)/2,0.09);}box(-0.85,2.45,P-0.08,0.85,h,F,"wall",{st:0.5,oc:0});for(const x of[-0.9,0.82])box(x,0,P-0.11,x+0.08,2.5,P+0.11,"trim",{oc:0});box(-0.9,2.42,P-0.11,0.9,2.52,P+0.11,"trim",{oc:0});
 // a picture: a frame on a wall that faces +z, with hills and a sun
 const art=(x,y,w,ht,z,c)=>{box(x-w/2-0.05,y-ht/2-0.05,z,x+w/2+0.05,y+ht/2+0.05,z+0.03,"wood",{mat:GRAIN,oc:0,no:"z"});box(x-w/2,y-ht/2,z+0.03,x+w/2,y+ht/2,z+0.034,"linen",{oc:0,no:"z"});box(x-w/2+0.04,y-ht/2+0.04,z+0.034,x+w/2-0.04,y-ht*0.06,z+0.037,c,{oc:0,no:"z"});box(x-w/2+0.04,y-ht/2+0.04,z+0.037,x,y-ht*0.26,z+0.04,"accent",{oc:0,no:"z"});disc(x+w*0.2,y+ht*0.2,z+0.038,Math.min(w,ht)*0.13,"cush",0,20);};
 // skirting and a panelled lower half on both faces of that wall
 for(const[x0,x1]of[[-hw,-0.93],[0.93,hw]]){box(x0,0,F,x1,0.14,F+0.025,"trim",{oc:0,no:"z",st:1});box(x0,0,P-0.105,x1,0.14,P-0.08,"trim",{oc:0,no:"Z",st:1});box(x0,0.14,F,x1,0.95,F+0.012,"panel",{oc:0,no:"z",st:0.6});box(x0,0.95,F,x1,1.02,F+0.035,"trim",{oc:0,no:"z",st:1});}
 // the other flats' doors, one each side of yours
 for(const[n,x]of[[1,-2.15],[3,2.15]]){box(x-0.56,0,F,x+0.56,2.42,F+0.05,"trim",{oc:0,no:"z"});box(x-0.47,0,F+0.05,x+0.47,2.33,F+0.07,"door",{mat:GRAIN,oc:0,no:"z",st:0.6});for(const[y0,y1]of[[0.18,1.0],[1.2,2.14]])box(x-0.33,y0,F+0.07,x+0.33,y1,F+0.082,["door",0.82],{mat:GRAIN,oc:0,no:"z"});ball(x+(n===1?0.34:-0.34),1.1,F+0.11,0.035,"brass",{mat:GLOSS,n:8});box(x-0.14,1.62,F+0.082,x+0.14,1.9,F+0.092,"brass",{mat:GLOSS,oc:0,no:"z"});spots.nums.push([x,1.76,F+0.096,n]);
   box(x-0.18,2.56,F,x+0.18,2.66,F+0.07,"glow",{mat:LAMP,oc:0});lamp(x,2.45,F+0.35,0.9,1.3,WARM);box(x-0.45,0.008,F+0.1,x+0.45,0.022,F+0.6,"blanket",{mat:RUG,oc:0,no:"y"});}
 // post boxes beside your doorway, a picture over them and one on the other side
 box(0.98,0.98,F,1.52,1.9,F+0.05,"wood",{mat:GRAIN,oc:0,no:"z"});for(let i=0;i<2;i++)for(let j=0;j<4;j++){const x=1.0+i*0.255,y=1.0+j*0.22;box(x,y,F+0.05,x+0.24,y+0.2,F+0.075,"brass",{mat:GLOSS,oc:0,no:"z"});box(x+0.05,y+0.13,F+0.075,x+0.19,y+0.145,F+0.078,"black",{oc:0,no:"z"});ball(x+0.12,y+0.06,F+0.082,0.014,"black",{n:6});}
 art(1.25,2.25,0.46,0.4,F,"blanket");art(-1.22,1.72,0.42,0.6,F,"panel");
 // the desk, clerk's side by your door
 counter(-2.45,4.05,-1.15,4.6,"panel");box(-2.05,1.09,4.12,-1.65,1.36,4.16,"black");lathe(-1.35,1.09,4.3,[[0.07,0],[0.065,0.02],[0.02,0.07],[0.001,0.075]],"brass",{n:14,mat:GLOSS});
 lathe(-2.28,1.09,4.3,[[0.07,0],[0.02,0.02],[0.014,0.24]],"brass",{n:10});lathe(-2.28,1.33,4.3,[[0.13,0],[0.08,0.13]],"glow",{n:14,mat:LAMP});lamp(-2.28,1.45,4.4,0.6,1.2,WARM);
 // somewhere to wait: a bench seat, a little table and a lamp
 sofa(2.15,4.55,1.5,-Math.PI/2);lowTable(1.35,5.55,0.42,0.42);lathe(1.35,0.4,5.55,[[0.07,0],[0.09,0.14],[0.04,0.2]],"accent",{n:12});floorLamp(2.45,3.45,0.8,2.0);
 for(const z of[3.6,5.2]){box(hw-0.06,0,z-0.55,hw,2.3,z+0.55,"steel",{mat:GLOSS,st:0.5,oc:0,no:"X"});box(hw-0.075,0,z-0.008,hw-0.06,2.3,z+0.008,"black",{oc:0});box(hw-0.09,2.4,z-0.2,hw-0.06,2.55,z+0.2,"glow",{mat:LAMP,oc:0});}
 plant(-2.75,5.25,1.5,0.3);block(-2.75,5.25,0.28,0.28);plant(2.85,2.75,1.8,0.3);block(2.85,2.75,0.28,0.28);box(-0.8,0.012,2.5,0.8,0.025,6.4,"rug",{mat:RUG,st:0.4,oc:0,no:"y"});
 // the home: a lounge that faces you as you walk in, with a wall of its own; the bed and kitchen to the sides
 window_(-3.6,3.6,0.8,2.6,-hd+0.015);
 {const x=-hw+1.15,z=-4.4;box(x-0.9,0,z-1.15,x+0.9,0.32,z+1.15,"wood",{mat:GRAIN,st:0.5});box(x-0.95,0.1,z-1.3,x+0.95,1.15,z-1.15,"sofa",{mat:FABRIC,st:0.4});soft(x,0.3,z,1.74,0.24,2.2,"linen",{r:0.09});soft(x,0.42,z+0.4,1.8,0.14,1.4,"blanket",{r:0.06});for(const e of[-0.42,0.42])soft(x+e,0.52,z-0.75,0.66,0.16,0.42,"white",{r:0.08,puff:0.2});block(x,z,0.95,1.25);
  cb(x+1.3,0,z-0.95,0.46,0.5,0.46,"wood",{mat:GRAIN,st:0.3});lathe(x+1.3,0.5,z-0.95,[[0.07,0],[0.03,0.12],[0.02,0.2]],"brass",{n:12});lathe(x+1.3,0.7,z-0.95,[[0.16,0],[0.11,0.2]],"glow",{n:14,mat:LAMP});lamp(x+1.3,0.85,z-0.9,1.0,1.4,WARM);spots.bed=[x+1.35,z+0.3];}
 const W=-3.75;box(-2.3,0,W-0.14,2.3,2.62,W,"panel",{st:0.4,oc:0,no:"y"});box(-2.34,2.62,W-0.16,2.34,2.7,W+0.02,"trim",{oc:0});box(-2.3,0,W,2.3,0.14,W+0.025,"trim",{oc:0,no:"z"});block(0,W-0.07,2.32,0.09);
 art(0,1.82,0.95,0.68,W,"blanket");art(-0.86,1.7,0.44,0.56,W,"velvet");art(0.86,1.98,0.44,0.44,W,"sofa");
 // shelves with books and small things, right of the sofa
 {const x0=1.5,x1=2.22,z0=W,z1=W+0.34;for(const x of[x0,x1-0.04])box(x,0,z0,x+0.04,2.1,z1,"wood",{mat:GRAIN,st:0.6});for(const y of[0.08,0.55,1.02,1.49,1.96])box(x0,y,z0,x1,y+0.04,z1,"wood",{mat:GRAIN,oc:0});
  for(const y of[0.59,1.06,1.53]){let x=x0+0.07;while(x<x1-0.3){const w=0.045+rnd()*0.035,t=0.24+rnd()*0.14;box(x,y,z0+0.04,x+w-0.008,y+t,z0+0.26,["accent","cush","blanket","linen","sofa"][Math.floor(rnd()*5)],{oc:0});x+=w;}ball(x1-0.17,y+0.08,z0+0.18,0.075,"accent",{n:10});}
  plant((x0+x1)/2,z0+0.17,0.42,0.14,{y:2.0,n:14});cb((x0+x1)/2,0.12,z0+0.17,0.56,0.3,0.26,"cush",{mat:FABRIC});block((x0+x1)/2,z0+0.17,0.37,0.18);}
 sofa(-0.05,W+0.55,2.3,0);floorLamp(-1.72,W+0.3,1.4,2.4);
 box(-1.95,0.015,W+0.1,1.95,0.03,0.7,"rug",{mat:RUG,st:0.4,oc:0,no:"y"});
 // two armchairs turned in toward the table, so the way in is furnished too
 sofa(-1.48,-1.45,0.98,Math.PI/2,{col:"cush"});sofa(1.48,-1.45,0.98,-Math.PI/2,{col:"cush"});lowTable(0,-1.85,1.0,0.5);box(-0.3,0.4,-1.98,0.05,0.43,-1.74,"accent",{oc:0});lathe(0.27,0.4,-1.85,[[0.05,0],[0.08,0.1],[0.03,0.16]],"pot",{n:12});
 box(1.3,0,-hd+0.06,3.7,0.45,-hd+0.55,"wood",{mat:GRAIN,st:0.4});box(1.55,0.55,-hd+0.2,3.45,1.62,-hd+0.26,"black");face([[1.6,0.6,-hd+0.265],[3.4,0.6,-hd+0.265],[3.4,1.57,-hd+0.265],[1.6,1.57,-hd+0.265]],[0,0,1],"screen",LAMP,1);block(2.5,-hd+0.3,1.2,0.3);
 counter(hw-0.65,-3.4,hw-0.02,-0.6,"panel");box(hw-0.66,0,-0.55,hw,1.95,0.25,"steel",{mat:GLOSS,st:0.5});block(hw-0.33,-0.15,0.34,0.42);for(const y of[1.6,2.05])box(hw-0.3,y,-3.3,hw,y+0.04,-0.7,"wood",{mat:GRAIN});for(let i=0;i<7;i++)lathe(hw-0.16,1.64,-3.1+i*0.36,[[0.05,0],[0.07,0.14],[0.03,0.2]],i%2?"accent":"white",{n:10});
 plant(-2.75,-1.5,1.5,0.3);block(-2.75,-1.5,0.28,0.28);plant(2.7,-1.1,1.2,0.26);block(2.7,-1.1,0.26,0.26);floorLamp(hw-0.45,1.5,1.2,2.2);
 for(const[x,z]of[[-3,-3],[0,-2.4],[3,-3],[-3,0.4],[1.2,0.4],[-3,4.6],[0,4.2],[3,4.6]])downlight(x,z,h,2.6,1.6,WARM);lamp(0,1.8,-hd+0.8,3.0,0.0,DAY);
 spots.places=[[-0.5,W+0.58,0,0,0.47],[0.45,W+0.58,0,0,0.47]];spots.desk=[-1.5,5.35];spots.clerk=[-1.8,3.6];spots.sign=[0,h-0.4,P+0.12];spots.doorway=[0,P];spots.start=[0,hd-1.2];spots.door=[0,hd-0.5];return spots;};

ROOMS.in_hall=(hw,hd,h)=>{const spots={cabs:[],seats:[],tiles:[]};
 shell(hw,hd,h,{floor:["floor",PLANK,0.3]});door(hd,0);
 // the dance floor: squares of light
 for(let i=0;i<5;i++)for(let j=0;j<5;j++){const x=-2.5+i*1.0,z=-2.4+j*1.0;box(x+0.03,0.004,z+0.03,x+0.97,0.02,z+0.97,["tile1","tile2","tile3"][(i+j*2)%3],{mat:GLOSS,oc:0,no:"y"});spots.tiles.push([x+0.5,z+0.5]);}
 // the stage with the beat desk, speakers and a ring of lights
 box(-3.6,0,-hd,3.6,0.45,-hd+2.6,"stage",{mat:GRAIN,st:0.5});box(-3.6,0.4,-hd+2.56,3.6,0.45,-hd+2.62,"glow2",{mat:LAMP,oc:0});block(0,-hd+1.3,3.6,1.32);
 box(-1.2,0.45,-hd+1.2,1.2,1.25,-hd+1.9,"panel",{st:0.4});for(let i=0;i<9;i++){ball(-0.9+i*0.22,1.29,-hd+1.55,0.055,i%3===0?"accent":i%3===1?"glow2":"corn",{mat:LAMP,n:8});}
 for(const s of[-1,1]){box(s*3.0-0.45,0.45,-hd+0.5,s*3.0+0.45,2.4,-hd+1.2,"black");for(const[y,r]of[[1.05,0.3],[1.85,0.18]]){disc(s*3.0,y,-hd+1.215,r,"steel",GLOSS,20);disc(s*3.0,y,-hd+1.22,r*0.7,"black",0,20);}}
 for(let i=0;i<24;i++){const a=i/23*Math.PI;ball(Math.cos(a)*3.1,1.0+Math.sin(a)*2.7,-hd+0.06,0.09,i%3===0?"accent":i%3===1?"glow2":"corn",{mat:LAMP,n:6});}
 // the mirror ball
 tube([0,h,0.1],[0,h-0.45,0.1],0.01,"steel",{n:4});ball(0,h-0.72,0.1,0.28,"steel",{mat:GLOSS,n:18});lamp(0,h-1.2,0.1,1.2,1.6,[0.8,0.6,1.0]);
 // arcade machines along the west wall
 for(const[i,z]of[-2.6,-0.6,1.4].entries()){const x=-hw+0.55,c=["accent","glow2","corn"][i];box(x-0.5,0,z-0.55,x+0.25,1.9,z+0.55,"cab",{st:0.4});box(x+0.25,0.9,z-0.55,x+0.55,1.0,z+0.55,"black");face([[x+0.256,1.08,z+0.45],[x+0.256,1.08,z-0.45],[x+0.256,1.66,z-0.45],[x+0.256,1.66,z+0.45]],[1,0,0],"screen",LAMP,1);box(x+0.25,1.72,z-0.5,x+0.32,1.9,z+0.5,c,{mat:LAMP,oc:0});rod(x+0.4,1.0,z-0.2,0.015,0.1,"steel");ball(x+0.4,1.12,z-0.2,0.04,"accent",{n:8});for(const k of[0.1,0.25])ball(x+0.4,1.02,z+k,0.035,c,{n:8,mat:LAMP});block(x,z,0.55,0.58);spots.cabs.push([x+0.256,1.37,z,0.9,0.58]);lamp(x+0.9,1.4,z,0.5,1.0,[0.5,0.7,1.0]);}
 // the juice bar on the east wall
 counter(hw-2.0,-3.0,hw-1.35,2.0,"juicewood","stone");for(const z of[-2.4,-1.2,0.0,1.2]){lathe(hw-2.55,0.7,z,[[0.001,0],[0.2,0.01],[0.2,0.07],[0.001,0.09]],"cush",{n:16,mat:FABRIC});rod(hw-2.55,0,z,0.03,0.7,"steel",{mat:GLOSS});lathe(hw-2.55,0,z,[[0.22,0],[0.04,0.04]],"steel",{n:14,mat:GLOSS});block(hw-2.55,z,0.2,0.2);spots.seats.push([hw-2.55,z,0.78,Math.PI/2]);}
 for(const[i,z]of[-2.6,-1.9].entries()){lathe(hw-1.68,1.09,z,[[0.11,0],[0.11,0.04],[0.05,0.1],[0.13,0.14],[0.14,0.45],[0.04,0.5]],i?"accent":"corn",{n:16,mat:GLOSS});}
 for(let i=0;i<9;i++)ball(hw-1.68+(rnd()-0.5)*0.2,1.14+(i%2)*0.07,0.9+(rnd()-0.5)*0.35,0.07,["accent","corn","leaf"][i%3],{n:8});
 for(const y of[1.5,2.05]){box(hw-0.34,y,-3.0,hw,y+0.05,2.0,"wood",{mat:GRAIN});for(let i=0;i<13;i++)lathe(hw-0.18,y+0.05,-2.8+i*0.39,[[0.07,0],[0.08,0.18],[0.035,0.25],[0.001,0.255]],["accent","corn","glow2"][i%3],{n:10});}
 for(const x of[hw-1.7])for(const z of[-2,0,1.6]){lathe(x,2.7,z,[[0.18,0],[0.05,0.18]],"glow2",{n:14,mat:LAMP});tube([x,h,z],[x,2.88,z],0.006,"black",{n:4});lamp(x,2.5,z,1.0,1.6,WARM);}
 sofa(-4.6,hd-0.8,2.4,Math.PI);sofa(4.6,hd-0.8,2.4,Math.PI);lowTable(-4.6,hd-2.0,0.9,0.55);lowTable(4.6,hd-2.0,0.9,0.55);
 for(const[x,z,c]of[[-4,-3,[1,0.35,0.6]],[4,-3,[0.3,0.75,1]],[-4,3,[0.4,1,0.6]],[4,3,[1,0.8,0.3]],[0,-4,[0.7,0.45,1]]]){downlight(x,z,h,2.2,1.6,c);}for(const x of[-2.5,2.5])downlight(x,3.6,h,2.6,1.4,WARM);downlight(0,-0.4,h,2.4,1.0);
 spots.counter=[hw-3.0,0.6];spots.barista=[hw-0.85,-0.6];spots.dj=[0,-hd+0.75];spots.djy=0.45;spots.front=[0,-hd+3.3];spots.dancers=[[-1.8,-1.4],[1.7,-0.8],[-0.9,1.6],[1.9,1.8]];spots.sign=[0,h-0.5,-hd+0.08];spots.start=[0,hd-1.3];spots.door=[0,hd-0.5];return spots;};

/* =================================================================== the four shells every other building shares (rw_rooms_sim.js, job 1230-0905)
   Kept plain and small on purpose: the kind of shop, its things and its people are put in at run time by rw_rooms.js.
   spots: start, sign [x,y,z], counter (where you stand to be served), things [x,z,y of the top] where the things go, seats [x,z,h,yaw], staff and folk [x,z,yaw] */
const shelfRun=(x0,z0,x1,z1,ys,col)=>{for(const y of ys)box(x0,y,z0,x1,y+0.035,z1,col||"wood",{mat:GRAIN,st:0.8});const ax=Math.abs(x1-x0)>Math.abs(z1-z0);for(const t of[0,1]){const x=ax?(t?x1-0.03:x0+0.03):(x0+x1)/2,z=ax?(z0+z1)/2:(t?z1-0.03:z0+0.03);box(x-0.03,0,z-(ax?Math.abs(z1-z0)/2:0.03),x+0.03,ys[ys.length-1]+0.3,z+(ax?Math.abs(z1-z0)/2:0.03),"trim",{oc:0});}block((x0+x1)/2,(z0+z1)/2,Math.abs(x1-x0)/2,Math.abs(z1-z0)/2);};
ROOMS.rm_shop=(hw,hd,h)=>{const spots={things:[],seats:[],staff:[],folk:[]};shell(hw,hd,h,{floor:["floor",TILE,0.5]});door(hd,0);
 window_(0.6,hw-0.5,1.0,2.5,-hd+0.02);lamp(1.8,1.9,-hd+0.4,3.0,0.3,DAY);
 counter(1.2,-1.5,hw-0.4,-0.9,"panel","stone");spots.counter=[2.3,-0.4];spots.staff.push([2.3,-2.3,0]);
 shelfRun(-hw+0.02,-2.5,-hw+0.42,2.0,[0.35,0.95,1.55]);shelfRun(-3.6,-hd+0.02,-0.4,-hd+0.42,[0.4,1.0,1.6]);
 for(const[x,z,y]of[[-3.0,-2.6,1.03],[-1.4,-2.6,1.03],[-3.5,-1.4,0.985],[-3.5,0.2,0.985],[-3.5,1.5,0.985],[2.3,-1.2,1.09]])spots.things.push([x,z,y]);
 cb(hw-0.5,0,1.4,0.5,0.46,1.4,"cush",{mat:FABRIC});block(hw-0.5,1.4,0.25,0.7);spots.seats.push([hw-0.5,1.4,0.46,-Math.PI/2]);
 plant(-hw+0.5,hd-0.5,1.4,0.26);block(-hw+0.5,hd-0.5,0.26,0.26);
 for(const[x,z]of[[-2.0,-1.0],[1.6,0.8],[-1.6,1.8]])downlight(x,z,h,2.4,1.4,WARM);
 spots.folk.push([-1.6,0.2,-Math.PI/2],[0.6,-1.8,Math.PI],[-2.6,1.4,0.5]);spots.sign=[0,h-0.45,-hd+0.08];spots.start=[0,hd-1.1];return spots;};
ROOMS.rm_hall=(hw,hd,h)=>{const spots={things:[],seats:[],staff:[],folk:[]};shell(hw,hd,h,{floor:["floor",MARBLE,0.5]});door(hd,0);
 window_(-hw+0.5,-2.0,1.0,2.8,-hd+0.02);window_(2.0,hw-0.5,1.0,2.8,-hd+0.02);lamp(-3.1,2.0,-hd+0.5,3.2,0.3,DAY);lamp(3.1,2.0,-hd+0.5,3.2,0.3,DAY);
 counter(-1.4,-3.1,1.4,-2.4,"panel","stone");spots.counter=[0,-1.9];spots.staff.push([0,-3.35,0]);
 for(const[x,z,y]of[[-0.8,-2.75,1.09],[0.8,-2.75,1.09]])spots.things.push([x,z,y]);
 lowTable(-3.4,-1.0,0.7,0.7,"wood");spots.things.push([-3.4,-1.0,0.4]);
 shelfRun(hw-0.42,-2.8,hw-0.02,-0.2,[0.9,1.5]);for(const[x,z,y]of[[hw-0.22,-2.2,0.935],[hw-0.22,-1.0,0.935],[hw-0.22,-1.6,1.535]])spots.things.push([x,z,y]);
 for(const z of[0.6,1.8])chair(-hw+0.5,z,Math.PI/2,"cush",spots.seats);
 table(3.0,1.2,0.44);chair(2.22,1.2,Math.PI/2,"cush",spots.seats);chair(3.78,1.2,-Math.PI/2,"cush",spots.seats);
 plant(hw-0.5,hd-0.5,1.7,0.3);block(hw-0.5,hd-0.5,0.28,0.28);plant(-hw+0.5,hd-0.5,1.7,0.3);block(-hw+0.5,hd-0.5,0.28,0.28);
 for(const[x,z]of[[-2.4,-1.4],[2.4,-1.4],[-2.4,1.6],[2.4,1.6]])downlight(x,z,h,2.6,1.4,WARM);
 spots.folk.push([-2.4,0.0,Math.PI/2],[1.4,-1.2,Math.PI],[-2.8,1.8,0.5]);spots.sign=[0,h-0.5,-hd+0.08];spots.start=[0,hd-1.1];return spots;};
ROOMS.rm_flat=(hw,hd,h)=>{const spots={things:[],seats:[],staff:[],folk:[]};shell(hw,hd,h,{floor:["floor",PLANK,0.34]});door(hd,1.4);
 window_(-hw+0.4,-0.6,1.0,2.4,-hd+0.02);lamp(-2.0,1.8,-hd+0.4,3.0,0.3,DAY);
 sofa(-hw+0.6,-0.2,2.2,Math.PI/2,{col:"sofa"});spots.seats.push([-hw+0.55,-0.2,0.5,Math.PI/2]);lowTable(-1.5,-0.2,0.6,1.0,"wood");spots.things.push([-1.5,-0.2,0.4]);
 counter(0.4,-hd,hw-0.2,-hd+0.6,"wood","stone");for(const x of[1.0,2.2,3.0])spots.things.push([x,-hd+0.3,1.09]);spots.counter=[1.8,-hd+1.2];
 cb(hw-0.45,0,0.6,0.5,0.5,1.2,"wood",{mat:GRAIN});cb(hw-0.45,0.5,0.6,0.1,0.7,1.1,"black",{mat:GLOSS});block(hw-0.45,0.6,0.25,0.6);spots.things.push([hw-0.45,0.6,0.5]);
 cb(-2.6,0,2.3,1.2,0.9,0.4,"wood",{mat:GRAIN});block(-2.6,2.3,0.6,0.2);spots.things.push([-2.6,2.3,0.9]);
 plant(hw-0.5,hd-0.5,1.3,0.24);block(hw-0.5,hd-0.5,0.24,0.24);
 for(const[x,z]of[[-1.6,-0.8],[1.6,1.0]])downlight(x,z,h,2.4,1.3,WARM);
 spots.staff.push([0.4,0.4,2.4]);spots.folk.push([-0.8,0.9,Math.PI/2],[2.4,-1.6,-0.6],[0.4,-1.4,Math.PI]);spots.sign=[0,h-0.4,-hd+0.08];spots.start=[1.4,hd-1.1];return spots;};
ROOMS.rm_gym=(hw,hd,h)=>{const spots={things:[],seats:[],staff:[],folk:[]};shell(hw,hd,h,{floor:["rubber",RUG,0.5]});door(hd,0);
 face([[-hw+0.3,0.9,-hd+0.03],[hw-0.3,0.9,-hd+0.03],[hw-0.3,2.6,-hd+0.03],[-hw+0.3,2.6,-hd+0.03]],[0,0,1],"steel",GLOSS,0.8);
 counter(3.0,-2.9,hw-0.3,-2.2,"panel","stone");spots.counter=[3.7,-1.7];spots.staff.push([3.7,-3.25,0]);spots.things.push([3.7,-2.55,1.09]);
 shelfRun(-hw+0.02,-2.2,-hw+0.42,1.4,[0.3,0.8]);for(const[x,z,y]of[[-hw+0.22,-1.6,0.835],[-hw+0.22,0.4,0.835]])spots.things.push([x,z,y]);
 cb(-2.6,0,-1.2,1.3,0.45,0.5,"cush",{mat:FABRIC});block(-2.6,-1.2,0.65,0.25);spots.seats.push([-2.6,-1.2,0.45,0]);
 rod(2.4,0,-0.6,0.03,0.9,"black");cb(2.4,0.86,-0.6,0.3,0.1,0.5,"black");cb(2.4,0.3,-0.9,0.1,0.6,0.6,"steel",{mat:GLOSS});block(2.4,-0.7,0.3,0.5);spots.seats.push([2.4,-0.6,0.95,Math.PI]);
 cb(0.4,0,1.2,1.8,0.04,0.7,"accent",{mat:RUG});spots.things.push([0.4,1.2,0.04]);cb(-2.2,0,1.6,1.8,0.04,0.7,"corn",{mat:RUG});
 shelfRun(hw-0.42,0.2,hw-0.02,2.2,[0.9]);spots.things.push([hw-0.22,0.8,0.935],[hw-0.22,1.7,0.935]);
 for(const[x,z]of[[-2.2,-1.6],[2.2,-1.6],[-2.2,1.6],[2.2,1.6]])downlight(x,z,h,2.6,1.5,DAY);
 spots.folk.push([-1.4,0.0,Math.PI/2],[1.2,-1.8,Math.PI],[-3.2,1.6,0.4]);spots.sign=[0,h-0.45,-hd+0.08];spots.start=[0,hd-1.1];return spots;};

/* =================================================================== light and writing */
const NR=+process.env.RAYS||48,DIRS=[];for(let i=0;i<NR;i++){const u=(i+0.5)/NR,r=Math.sqrt(u),a=i*2.399963;DIRS.push([r*Math.cos(a),r*Math.sin(a),Math.sqrt(1-u)]);}
function hit(p,d,max){for(const b of occ){let a=1e-3,e=max;for(let k=0;k<3;k++){const q=1/(d[k]||1e-9);let u=(b[k]-p[k])*q,w=(b[k+3]-p[k])*q;if(u>w){const t=u;u=w;w=t;}if(u>a)a=u;if(w<e)e=w;if(a>e)break;}if(a<=e&&a>2e-3)return true;}return false;}
function light(p,n,mat,half,h,open){const u=nm(cr(n,Math.abs(n[1])<0.9?[0,1,0]:[1,0,0])),w=cr(n,u),q=add(p,n,0.02);
  // how open the corner is: short rays against furniture and the shell
  let near=0;const T=16;for(let i=0;i<T;i++){const d=DIRS[i*3%NR],v=[0,1,2].map(k=>u[k]*d[0]+w[k]*d[1]+n[k]*d[2]);let blocked=hit(q,v,0.9);if(!blocked&&!open){const e=add(q,v,0.6);blocked=Math.abs(e[0])>half[0]||Math.abs(e[2])>half[1]||e[1]<0||e[1]>h;}if(!blocked)near++;}
  const ao=0.3+0.7*near/T;let day,nt;
  if(open){let sky=0;for(const d of DIRS){const v=[0,1,2].map(k=>u[k]*d[0]+w[k]*d[1]+n[k]*d[2]);if(v[1]>-0.05&&!hit(q,v,14))sky++;}const s=Math.min(1,sky/NR*(n[1]>0.5?1.0:1.5));day=[0.35+0.65*s,0.35+0.65*s,0.35+0.65*s];nt=[0.022*ao,0.028*ao,0.045*ao];}
  else{day=[0.34*ao,0.345*ao,0.36*ao];nt=[0.2*ao,0.175*ao,0.16*ao];}
  for(const L of lamps){const d=sub(L.p,p),r=Math.hypot(...d);if(r>9.5)continue;if(open&&!L.n)continue;const v=d.map(k=>k/r),c=mat===LEAF?Math.abs(dot(n,v))*0.6+0.3:dot(n,v)*0.85+0.15;if(c<=0.15)continue;if(r>0.3&&hit(q,v,r-0.25))continue;
    const f=c/(1.0+r*r*0.9)*Math.max(0,1-r/9.5);if(!open)for(let k=0;k<3;k++)day[k]+=L.c[k]*L.d*f*0.62;for(let k=0;k<3;k++)nt[k]+=L.c[k]*L.n*f*0.62;}
  // soft knee: bright spots stay bright without washing out
  const knee=v=>v<0.85?v:0.85+(v-0.85)*0.35;return{day:open?day:day.map(knee),nt:nt.map(knee)};}
const enc=v=>Math.round(255*Math.pow(Math.min(1,Math.max(0,v/2)),1/2.2));
function build(id,edition){const R=M.room(id)||IN.room(id)||RM.shell(id),[hw,hd,h]=R.size,open=id==="roof";parts=[];occ=[];lamps=[];blocks=[];keys=[];seed=11+id.length*97;part("base");const spots=ROOMS[id](hw,hd,h);
  // a room with things for one edition only is written twice, so grown-up models are never in the children's download
  const two=parts.some(p=>p.name==="adult");if(two)parts=parts.filter(p=>p.name!==(edition==="adult"?"kid":"adult"));
  const V={p:[],n:[],m:[],c:[]},idx=[],info=[],t0=Date.now();
  for(const pt of parts){const start=idx.length,v0=V.p.length/3,cache=new Map();
    const vert=(p,n,q)=>{const k=p.map(v=>v.toFixed(3)).join()+n.map(v=>v.toFixed(2)).join()+q.pi+","+q.br.toFixed(2)+","+q.mat;let i=cache.get(k);if(i!=null)return i;i=V.p.length/3;cache.set(k,i);V.p.push(...p);V.n.push(...n);V.m.push(q.mat);
      const L=q.mat===LAMP?{day:[1,1,1],nt:[1,1,1]}:light(p,n,q.mat,[hw,hd],h,open);V.c.push(q.pi,enc(L.day[0]),enc(L.day[1]),enc(L.day[2]),enc(L.nt[0]),enc(L.nt[1]),enc(L.nt[2]),Math.min(255,Math.round(q.br*128)));return i;};
    for(const q of pt.q){const P=q.P,l0=Math.max(Math.hypot(...sub(P[1],P[0])),Math.hypot(...sub(P[2],P[3]))),l1=Math.max(Math.hypot(...sub(P[3],P[0])),Math.hypot(...sub(P[2],P[1]))),a=Math.max(1,Math.ceil(l0/q.st)),b=Math.max(1,Math.ceil(l1/q.st)),at=(i,j)=>{const u=i/a,v=j/b;return[0,1,2].map(k=>(P[0][k]*(1-u)+P[1][k]*u)*(1-v)+(P[3][k]*(1-u)+P[2][k]*u)*v);},nr=(i,j)=>q.N?nm([0,1,2].map(k=>(q.N[0][k]*(1-i/a)+q.N[1][k]*i/a)*(1-j/b)+(q.N[3][k]*(1-i/a)+q.N[2][k]*i/a)*j/b)):q.n;
      const g=[];for(let j=0;j<=b;j++)for(let i=0;i<=a;i++)g.push(vert(at(i,j),nr(i,j),q));
      for(let j=0;j<b;j++)for(let i=0;i<a;i++){const A=g[j*(a+1)+i],B=g[j*(a+1)+i+1],C=g[(j+1)*(a+1)+i+1],D=g[(j+1)*(a+1)+i],pa=k=>V.p.slice(k*3,k*3+3);
        for(const t of[[A,B,C],[A,C,D]]){const fn=cr(sub(pa(t[1]),pa(t[0])),sub(pa(t[2]),pa(t[0])));if(Math.hypot(...fn)<1e-9)continue;const vn=V.n.slice(t[0]*3,t[0]*3+3).map((v,k)=>v+V.n[t[1]*3+k]+V.n[t[2]*3+k]);idx.push(...(dot(fn,vn)>=0?t:[t[0],t[2],t[1]]));}}}
    info.push({name:pt.name,v0,v1:V.p.length/3,start,count:idx.length-start});}
  const nv=V.p.length/3,U=1/1000,hd0=Buffer.from(JSON.stringify({v:1,id,size:[hw,hd,h],nv,ni:idx.length,u:U,keys,parts:info,blocks,spots})),pad=(4-hd0.length%4)%4;
  const bp=Buffer.alloc(nv*8),bc=Buffer.from(V.c),bn=Buffer.alloc(nv*4),bi=Buffer.alloc(idx.length*2);
  for(let i=0;i<nv;i++){for(let k=0;k<3;k++){bp.writeInt16LE(Math.round(V.p[i*3+k]/U),i*8+k*2);bn.writeInt8(Math.round(V.n[i*3+k]*127),i*4+k);}bn.writeInt8(V.m[i],i*4+3);}
  for(const pt of info){if(pt.v1-pt.v0>65535)throw new Error(id+" part too big "+pt.name+" "+(pt.v1-pt.v0));for(let i=pt.start;i<pt.start+pt.count;i++)bi.writeUInt16LE(idx[i]-pt.v0,i*2);}
  const h4=Buffer.alloc(4);h4.writeUInt32LE(hd0.length+pad);const out=edition==="adult"?__dirname+"/../../../adult-app/own/rooms/"+id+".bin":DIR+"rooms/"+id+".bin";fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,Buffer.concat([h4,hd0,Buffer.alloc(pad,32),bp,bc,bn,bi]));
  console.log(id,nv,"corners",idx.length/3,"tris",(fs.statSync(out).size/1024|0)+" KB",((Date.now()-t0)/1000).toFixed(1)+" s",keys.length,"paints",edition||"");if(two&&!edition)build(id,"adult");}
for(const id of process.argv.slice(2).length?process.argv.slice(2):M.ROOMS.concat(IN.ROOMS,RM.SHELLS).map(r=>r.id))build(id);
