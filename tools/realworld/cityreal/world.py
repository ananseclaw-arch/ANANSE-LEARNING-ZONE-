"""world.py - bakes from the unchanged map: raised kerb/lot outlines, building sun-shadow height map, open-sky map; and the sky photo (matched sun)."""
import json,math,sys,os
import numpy as np
from PIL import Image
from shapely.geometry import LineString,box,Polygon
from shapely.ops import unary_union
R=os.path.expanduser("~/staging/gfgp-cityreal-1223/");OUT=R+"gp-src/assets/realworld/city/";os.makedirs(OUT,exist_ok=True)
Image.MAX_IMAGE_PIXELS=None
def rgbe(p):
    b=open(p,"rb").read();i=b.index(b"\n\n")+2;j=b.index(b"\n",i);d=b[i:j].split();h,w=int(d[1]),int(d[3]);k=j+1;o=np.zeros((h,w,4),np.uint8);a=np.frombuffer(b,np.uint8)
    for y in range(h):
        assert a[k]==2 and a[k+1]==2;k+=4
        for c in range(4):
            x=0
            while x<w:
                n=int(a[k]);k+=1
                if n>128:n-=128;o[y,x:x+n,c]=a[k];k+=1
                else:o[y,x:x+n,c]=a[k:k+n];k+=n
                x+=n
    return o[...,:3].astype(np.float32)*np.exp2(o[...,3:].astype(np.float32)-136)
def sky():
    h=rgbe(R+"dl/sky/sunflowers_puresky_1k.hdr");H,W=h.shape[:2];l=h.mean(-1);y,x=np.unravel_index(l.argmax(),l.shape);el=90-(y+.5)/H*180;az=(x+.5)/W
    top=h[:H//2];w=np.cos((.5-(np.arange(H//2)+.5)/H)*math.pi)[:,None]
    print("sun elev",el,"u",az,"max",l.max(),"median sky",np.median(top),"mean",(top*w[...,None]).sum((0,1))/w.sum()/W)
    # horizon colours toward / away from the sun
    r=h[int(H*.46):int(H*.495)].mean(0);k=int(az*W);n=W//8;tw=np.take(r,range(k-n,k+n),0,mode="wrap").mean(0);aw=np.take(r,range(k+W//2-n,k+W//2+n),0,mode="wrap").mean(0);print("horizon sun side",tw,"away",aw)
    j=Image.open(R+"dl/sky/sunflowers_puresky.jpg").convert("RGB");J=j.crop((0,0,j.width,j.height//2)).resize((4096,1024),Image.LANCZOS);J.save(OUT+"sky.webp",quality=84,method=6)
    # small HDR for light and reflections: 256x128 RGBE bytes; the sun disc is capped (the game has its own sun lamp)
    e=h.reshape(H//4,4,W//4,4,3).mean((1,3));m=e.max(-1,keepdims=True);e=e*np.minimum(1,14/np.maximum(m,1e-6));m=np.maximum(e.max(-1),1e-8);ex=np.ceil(np.log2(m));o=np.dstack([np.clip(e/np.exp2(ex)[...,None]*255,0,255),ex+128]).astype(np.uint8);o.tofile(OUT+"env.rgbe")
    s=np.asarray(J.crop((0,960,4096,1015)),np.float32).mean((0,1));print("ldr horizon",s);return el,az
w=json.load(open(R+"shots/world.json"));M=w["M"];el,azu=sky()
A=math.atan2(-.62,.66);SD=(math.sin(A)*math.cos(math.radians(el)),math.sin(math.radians(el)),math.cos(A)*math.cos(math.radians(el)))
X0,Z0,X1,Z1=-1300,-1090,1300,1090;C=1.25;nx=int((X1-X0)/C);nz=int((Z1-Z0)/C);hf=np.zeros((nz,nx),np.float32)
def put(cx,cz,hx,hz,h):
    a,b=int(round((cx-hx-X0)/C)),int(round((cx+hx-X0)/C));c,d=int(round((cz-hz-Z0)/C)),int(round((cz+hz-Z0)/C));s=hf[max(0,c):d,max(0,a):b];np.maximum(s,h,out=s)
for D in M["districts"]:
    for cx,cz,bw,bd,h,st,ti in D["blds"]:
        if not ti:put(cx,cz,bw/2,bd/2,h)
        elif ti==1:put(cx,cz,bw/2,bd/2,h*.6);put(cx,cz,bw*.38,bd*.38,h)
        else:put(cx,cz,bw/2,bd/2,h*.45);put(cx,cz,bw*.4,bd*.4,h*.78);put(cx,cz,bw*.3,bd*.3,h)
for hx,h in((24,150),(19,240),(14,285),(10,297),(7,307)):put(100,-195,hx,hx,h)
put(-100,-88,42,26,19.8);put(-100,-88,13,13,38);put(-300,195,7,7,48)
S=M["stadium"]
for i in range(72):
    a=i/72*2*math.pi;put(S["x"]+math.cos(a)*(S["rx"]+8.5),S["z"]+math.sin(a)*(S["rz"]+8.5),5,5,22)
t=math.tan(math.radians(el));L=math.hypot(SD[0],SD[2]);ux,uz=SD[0]/L,SD[2]/L;sh=np.zeros_like(hf)
for k in range(1,int(310/t/C)+1):
    dx,dz=int(round(ux*k)),int(round(uz*k));q=np.zeros_like(hf)
    q[max(0,-dz):nz-max(0,dz),max(0,-dx):nx-max(0,dx)]=hf[max(0,dz):nz+min(0,dz),max(0,dx):nx+min(0,dx)];np.maximum(sh,q-k*C*t,out=sh)
Image.fromarray((np.sqrt(np.clip(sh/320,0,1))*255+.5).astype(np.uint8)).save(OUT+"shade.png",optimize=True)
G=4;hv=hf[:nz//4*4,:nx//4*4]
hs=np.asarray(Image.fromarray(hf).resize((nx*5//16,nz*5//16),Image.BOX));mz,mx=hs.shape;vis=np.zeros_like(hs);nd=20
for i in range(nd):
    a=(i+.5)/nd*2*math.pi;tn=np.zeros_like(hs)
    for r in(1,2,3,4,6,8,11,15,20,27,36,50):
        dx,dz=int(round(math.cos(a)*r)),int(round(math.sin(a)*r));q=np.zeros_like(hs);q[max(0,-dz):mz-max(0,dz),max(0,-dx):mx-max(0,dx)]=hs[max(0,dz):mz+min(0,dz),max(0,dx):mx+min(0,dx)]
        np.maximum(tn,q/(r*4.0),out=tn)
    vis+=1/(1+tn*tn)
vis/=nd;Image.fromarray((np.clip(vis,0,1)*255).astype(np.uint8)).save(OUT+"open.png",optimize=True);print("vis",vis.min(),vis.mean(),hs.shape,"shade",hf.shape)
# raised lots: everything that is not road, with rounded kerb corners
E=w["edges"];road=[];walk=[];kb=M["koraBridge"]
for e in E:
    l=LineString(e["pts"]);road.append(l.buffer(e["hw"],cap_style=1,join_style=1,quad_segs=8))
    if e["sw"]>0 and e["cls"]!="hwy":walk.append(l.buffer(e["hw"]+e["sw"],cap_style=2,join_style=2))
P=M["parks"][0];park=box(min(p[0] for p in P),min(p[1] for p in P),max(p[0] for p in P),max(p[1] for p in P));rv=M["river"]
roads=unary_union(road);city=unary_union([box(-1225,-935,1225,rv[1]-1),park]+walk).difference(roads)
river=box(-3000,rv[1]-.5,3000,rv[3]+.5);city=city.difference(river)
city=city.buffer(-3.2,quad_segs=6).buffer(3.2,quad_segs=6).simplify(.02);pk=park.buffer(-.0)
def polys(g):return [g] if g.geom_type=="Polygon" else [p for p in g.geoms if p.geom_type=="Polygon"]
sw=unary_union([LineString(e["pts"]).buffer(e["hw"]+e["sw"],cap_style=3,join_style=2) for e in E if e["cls"]!="hwy" and e["sw"]>0])
out=[]
for p in polys(city):
    if p.area<12:continue
    w0=p.intersection(sw);inn=p.difference(sw).buffer(-.01).buffer(.01)
    rr=lambda c:[round(v,2) for q in list(c.coords)[:-1] for v in q]
    out.append(dict(kerb=[rr(p.exterior)]+[rr(i) for i in p.interiors],
      walk=[[rr(q.exterior)]+[rr(i) for i in q.interiors] for q in polys(w0) if q.area>.5],
      lot=[[int(park.contains(q.representative_point())),rr(q.exterior)]+[rr(i) for i in q.interiors] for q in polys(inn) if q.area>4]))
js=json.dumps(dict(sun=[round(v,5) for v in SD],skyU=round(azu,5),box=[X0,Z0,X1,Z1],lots=out),separators=(",",":"));open(OUT+"lots.json","w").write(js);print("sunDir",SD,"lots",len(out),len(js))
os.system("ls -la "+OUT)
