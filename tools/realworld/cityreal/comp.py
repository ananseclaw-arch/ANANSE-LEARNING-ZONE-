"""comp.py - facade / ground tile compositor (job 1223-0821). Real CC0 scans (Poly Haven) + modelled depth -> albedo, normal, roughness, glass.
A tile is W x H metres. Boxes set a depth in metres; normals and contact shade come from that depth, so ledges, reveals and joints are real shapes."""
import json,glob,os,sys
import numpy as np
from PIL import Image,ImageFilter
DL=os.environ.get("RW_DL",os.path.expanduser("~/staging/gfgp-cityreal-1223/dl"))
DIM={k:v.get("dimensions",[2000,2000]) for k,v in json.load(open(DL+"/meta/textures.json")).items()}
_c={}
def scan(n,ch):
    k=(n,ch)
    if k not in _c:
        f=glob.glob(f"{DL}/tex/{n}__{ch}.*")[0];im=Image.open(f);im=im.convert("RGB")
        _c[k]=np.asarray(im,np.float32)/255.
    return _c[k]
def sam(a,u,v):   # bilinear, wrapped; u,v in 0..1 tiles
    h,w=a.shape[:2];x=(u%1)*w-.5;y=(v%1)*h-.5;x0=np.floor(x).astype(int);y0=np.floor(y).astype(int);fx=(x-x0)[...,None];fy=(y-y0)[...,None]
    g=lambda yy,xx:a[yy%h,xx%w]
    return (g(y0,x0)*(1-fx)+g(y0,x0+1)*fx)*(1-fy)+(g(y0+1,x0)*(1-fx)+g(y0+1,x0+1)*fx)*fy
def blur(a,r):   # wrapped gaussian (box x3)
    if r<1:return a
    n=int(r);k=2*n+1;o=a
    for _ in range(3):
        for ax in(0,1):
            p=np.concatenate([np.take(o,range(-n-1,0),ax),o,np.take(o,range(0,n),ax)],ax);c=np.cumsum(p,ax,dtype=np.float64);m=o.shape[ax]
            o=((np.take(c,range(k,k+m),ax)-np.take(c,range(0,m),ax))/k).astype(np.float32)
    return o
def noise(h,w,cell,seed,oct=4):
    r=np.random.RandomState(seed);o=np.zeros((h,w),np.float32);a=1;t=0
    for i in range(oct):
        n=max(2,int(round(w/cell*2**i)));m=max(2,int(round(h/cell*2**i)));g=r.rand(m,n,1).astype(np.float32)
        u,v=np.meshgrid((np.arange(w)+.5)/w,(np.arange(h)+.5)/h);o+=a*sam(g,u,v)[...,0];t+=a;a*=.55
    return o/t
class Tile:
    def __init__(s,W,H,px=1024,py=1024,seed=1):
        s.W,s.H,s.px,s.py=W,H,px,py;s.x,s.y=np.meshgrid((np.arange(px)+.5)/px*W,H-(np.arange(py)+.5)/py*H)
        s.alb=np.full((py,px,3),.5,np.float32);s.h=np.zeros((py,px),np.float32);s.r=np.full((py,px),.8,np.float32);s.g=np.zeros((py,px),np.float32);s.n=np.zeros((py,px,2),np.float32);s.rs=np.random.RandomState(seed)
    def m(s,x0,y0,x1,y1):return (s.x>=x0)&(s.x<x1)&(s.y>=y0)&(s.y<y1)
    def mat(s,mask,n,tint=(1,1,1),gain=1,sat=1,k=1,rough=None,nk=1,rot=False,off=(0,0),fit=True):
        d=[v/1000. for v in DIM.get(n,[2000,2000])];d=[max(.3,v)*k for v in d]
        if fit:d=[s.W/max(1,round(s.W/d[0])),s.H/max(1,round(s.H/d[1]))]   # wraps with the tile
        u,v=s.x/d[0]+off[0],-s.y/d[1]+off[1]
        if rot:u,v=v,u
        c=sam(scan(n,"Diffuse"),u,v);
        if sat!=1:l=c.mean(-1,keepdims=True);c=l+(c-l)*sat
        s.alb[mask]=(c*np.array(tint,np.float32)*gain)[mask]
        q=(sam(scan(n,"nor_gl"),u,v)[...,:2]*2-1)*nk;s.n[mask]=q[mask]
        rr=sam(scan(n,"Rough"),u,v)[...,0] if rough is None else np.full_like(s.r,rough);s.r[mask]=rr[mask];s.g[mask]=0
    def col(s,mask,c,rough=.5,noise_=.03,glass=0):
        c=np.array(c,np.float32);s.alb[mask]=(c*(1+noise_*(s.rs.rand(s.py,s.px,1)-.5)))[mask];s.r[mask]=rough;s.g[mask]=glass;s.n[mask]=0
    def z(s,mask,h):s.h[mask]=h
    def box(s,x0,y0,x1,y1,h,**kw):
        k=s.m(x0,y0,x1,y1);s.h[k]=h
        if "c" in kw:s.col(k,kw["c"],kw.get("rough",.5),kw.get("noise",.03),kw.get("glass",0))
        return k
    def glass(s,x0,y0,x1,y1,h,c=(.10,.12,.14)):return s.box(x0,y0,x1,y1,h,c=c,rough=.06,glass=1,noise=0)
    def out(s,nk=1.0,ao=1.0,grime=.25,seed=5):
        pm=s.px/s.W;hx=(np.roll(s.h,-1,1)-np.roll(s.h,1,1))*.5*pm;hy=(np.roll(s.h,1,0)-np.roll(s.h,-1,0))*.5*s.py/s.H
        hx=np.clip(hx,-2.2,2.2);hy=np.clip(hy,-2.2,2.2);nx=-hx*nk+s.n[...,0];ny=-hy*nk+s.n[...,1]
        occ=np.zeros_like(s.h)
        for r,k in((3,.9),(9,1.0),(26,.8)):occ+=k*np.clip(blur(s.h,r)-s.h,0,.5)/(r/pm*2.2)
        A=np.clip(1-ao*.55*occ,.25,1)
        # rain streaks: dirt runs down below ledges
        led=np.clip(s.h-np.roll(s.h,6,0),0,.2)>.03;st=led.astype(np.float32)*noise(s.py,s.px,14,seed,2);acc=np.zeros_like(st);c=st.copy()
        for i in range(7):c=np.roll(c,2**i,0)*.72+c*.5;acc=np.maximum(acc,blur(c,1))
        gm=1-grime*np.clip(acc,0,1)*(1-s.g)-grime*.5*(noise(s.py,s.px,s.px/3,seed+1,4)-.45)*(1-s.g)
        a=np.clip(s.alb*(A*gm)[...,None],0,1);l=np.sqrt(nx*nx+ny*ny+1)
        N=np.stack([nx/l*.5+.5,ny/l*.5+.5],-1)
        return a,N,np.clip(s.r+.08*(1-A),.04,1),s.g,A
def save(name,t,out,preview=None,**k):
    a,N,r,g,A=t.out(**k);os.makedirs(out,exist_ok=True)
    # file A: colour + glass mask. file B: normal x,y,(rough) ; roughness goes in B's blue
    q=lambda v:(np.clip(v,0,1)*255+.5).astype(np.uint8)
    Image.fromarray(np.dstack([q(a),q(1-g)]),"RGBA").save(f"{out}/{name}_a.png");Image.fromarray(np.dstack([q(N),q(r)]),"RGB").save(f"{out}/{name}_n.png")
    return a,N,r,g
