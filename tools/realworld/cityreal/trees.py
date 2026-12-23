"""trees.py - street trees: grown branches + leaf cards made from scanned CC0 leaves (Poly Haven island_tree_01, jacaranda_tree)."""
import numpy as np,math,os,pickle
from PIL import Image,ImageEnhance,ImageFilter
R=os.path.expanduser("~/staging/gfgp-cityreal-1223/");T=R+"build/tiles/";D=R+"dl/tex/"
import glob
def rgba(n):
    a=Image.open(glob.glob(D+n+"__leaves_diff*")[0]).convert("RGB");m=Image.open(glob.glob(D+n+"__leaves_alpha*")[0]).convert("L").resize(a.size);a=a.copy();a.putalpha(m);return a
def crop(im,b):k=im.width/500;return im.crop([int(v*k) for v in b])
def tint(im,mul,sat):
    a=im.getchannel("A");c=ImageEnhance.Color(im.convert("RGB")).enhance(sat);x=np.asarray(c,np.float32)*np.array(mul);c=Image.fromarray(np.clip(x,0,255).astype(np.uint8));c.putalpha(a);return c
def paste(cv,sp,x,y,ang,ln,shade,ax=0,piv=(.5,1.0)):   # stem point at (x,y), pointing along ang (deg, 90=up)
    w,h=sp.size;k=ln/max(w,h);s=sp.resize((max(2,int(w*k)),max(2,int(h*k))),Image.LANCZOS)
    if shade!=1:a=s.getchannel("A");s=Image.fromarray(np.clip(np.asarray(s.convert("RGB"),np.float32)*shade,0,255).astype(np.uint8));s.putalpha(a)
    S=int(ln*2.3)+4;b=Image.new("RGBA",(S,S),(0,0,0,0));b.paste(s,(int(S/2-s.width*piv[0]),int(S/2-s.height*piv[1])));b=b.rotate(ang-ax,Image.BICUBIC);cv.alpha_composite(b,(int(x-S/2)+600,int(y-S/2)+600))
def cells():
    r=np.random.RandomState(3);isl=rgba("island_tree_01");jac=rgba("jacaranda_tree")
    L=[crop(isl,b) for b in((8,10,73,200),(83,10,168,196),(180,16,242,180),(258,24,325,180),(108,290,178,500),(212,300,281,500))]
    J=[(crop(jac,(80,10,495,235)),(0.0,.47),0),(crop(jac,(120,295,500,498)),(1.0,.52),180)]
    out=[]
    for c in range(4):
        cv=Image.new("RGBA",(512+1200,512+1200),(0,0,0,0));from PIL import ImageDraw
        if c<2:
            sp=[tint(l,(.80,.98,.92) if c==0 else (.98,1.02,.70),.62) for l in L]
            for layer in range(5):
                sh=.42+.15*layer
                for t in range(9 if layer<4 else 7):
                    a0=r.uniform(15,165);x,y=256+r.uniform(-40,40),500-r.uniform(0,90);n=r.randint(6,10);st=r.uniform(26,34);d=ImageDraw.Draw(cv)
                    for i in range(n):
                        a0+=r.uniform(-14,14)+(90-a0)*.03;x2=x+math.cos(math.radians(a0))*st;y2=y-math.sin(math.radians(a0))*st;d.line([(x+600,y+600),(x2+600,y2+600)],fill=(int(70*sh),int(60*sh),int(42*sh),255),width=3);x,y=x2,y2
                        if i>0:
                            for q in(-1,1):
                                if 24<x<488 and 34<y<480:paste(cv,sp[r.randint(len(sp))],x,y,a0+q*r.uniform(30,75),r.uniform(44,66) if c==0 else r.uniform(36,54),sh*r.uniform(.86,1.14),90)
        else:
            sp=[(tint(j,(1.0,1.02,.80) if c==2 else (.86,.98,.80),.80),p,ax) for j,p,ax in J]
            for layer in range(5):
                for t in range(6):
                    j,p,ax=sp[r.randint(2)];paste(cv,j,256+r.uniform(-60,60),470-r.uniform(0,230),r.uniform(0,180) if t%2 else r.choice([r.uniform(-15,50),r.uniform(130,195)]),r.uniform(190,260),(.45+.14*layer)*r.uniform(.9,1.1),ax,p)
        out.append(cv.crop((600,600,1112,1112)))
    A=Image.new("RGBA",(1024,1024))
    for i,o in enumerate(out):
        a=np.asarray(o,np.float32).copy();al=a[...,3]/255.;e=np.minimum.reduce([np.arange(512)[None,:].repeat(512,0),511-np.arange(512)[None,:].repeat(512,0),np.arange(512)[:,None].repeat(512,1)]);al*=np.clip(e/6,0,1)
        # colour bleeds into the clear parts so far-away mips do not go dark
        rgb=a[...,:3];w=al[...,None];br=rgb*w;bw=w.copy()
        im=lambda z,k:np.asarray(Image.fromarray(np.clip(z,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(k)),np.float32)
        n=im(br,18);dn=im((bw*255).repeat(3,2),18)/255+1e-3;mean=(rgb*w).sum((0,1))/w.sum();f=n/dn;f=np.where(dn>.02,f,mean);rgb=rgb*w+f*(1-w);print("cell",i,"cover",(al>.5).mean().round(2),"mean",mean.round())
        A.paste(Image.fromarray(np.clip(np.dstack([rgb,al*255]),0,255).astype(np.uint8),"RGBA"),(i%2*512,i//2*512))
    A.save(T+"leaf_a.png");bg=Image.new("RGB",(1024,1024),(150,170,190));bg.paste(A,(0,0),A);bg.save(T+"_leaf.png")
def tree(seed,H,clear,rad,shape,cell,cards,lod):
    r=np.random.RandomState(seed);W=[];tips=[];sg=7 if lod==0 else 4
    def limb(p,d,l,r0,r1,lev):
        n=5 if lev==0 else 4 if lev==1 else 3;pts=[p];dirs=[d];q=p.copy();dd=d.copy()
        for i in range(n):
            dd=dd+r.normal(0,.05 if lev==0 else .16,3);dd[1]+=.10 if lev else 0;dd/=np.linalg.norm(dd);q=q+dd*l/n;pts.append(q.copy());dirs.append(dd.copy())
        if lev<2 or lod==0:W.append((pts,np.linspace(r0,r1,n+1),lev))
        return pts,dirs
    pts,_=limb(np.zeros(3),np.array([0,1.,0]),clear+.4,.17,.115,0);base=pts[-1];nb=6
    trunk2,_=limb(base,np.array([r.normal(0,.12),1,r.normal(0,.12)]),(H-clear)*.62,.10,.03,1);starts=[(base,.0)]+[(trunk2[k],k/4) for k in(1,2,3)]
    for i in range(nb+5):
        b,t=starts[min(3,i//3)];a=i*2.4+r.uniform(-.4,.4);el=shape["el"]+t*.35+r.uniform(-.1,.15);d=np.array([math.cos(a)*math.cos(el),math.sin(el),math.sin(a)*math.cos(el)]);l=rad*shape["l"](t)*r.uniform(.85,1.1)
        pp,dd=limb(b,d,l,.065*(1-t*.5),.02,1)
        for k in(2,3,4):
            for q in range(2):
                a2=r.normal(0,.75,3);e=dd[k]+a2;e[1]+=.25;e/=np.linalg.norm(e);p2,d2=limb(pp[k],e,l*.42*r.uniform(.7,1.2),.022,.008,2);tips+=[(p2[-1],d2[-1]),(p2[1],d2[1])]
        tips.append((pp[-1],dd[-1]))
    tips.append((trunk2[-1],np.array([0,1.,0])));C=np.array([0,clear+(H-clear)*.50,0]);S=np.array([rad,(H-clear)*.55,rad])
    P=[];N=[];U=[];X=[];I=[]
    for pts,rs,lev in W:
        s=max(3,sg-lev*2);o=len(P);vv=0
        for k,(p,rr) in enumerate(zip(pts,rs)):
            if k:vv+=np.linalg.norm(p-pts[k-1])
            d=pts[min(k+1,len(pts)-1)]-pts[max(0,k-1)];d/=np.linalg.norm(d);a=np.cross(d,[.3,.1,1.]);a/=np.linalg.norm(a);b=np.cross(d,a);fl=1.55 if(lev==0 and k==0) else 1
            for j in range(s+1):t=2*math.pi*j/s;n=a*math.cos(t)+b*math.sin(t);P.append(p+n*rr*fl);N.append(n);U.append((j/s*(1 if lev==0 else .5),(vv*.45)%.98));X.append((.55 if lev else .9,0,0,0))
            if k:
                for j in range(s):a0=o+(k-1)*(s+1)+j;b0=a0+s+1;I+=[a0,b0,b0+1,a0,b0+1,a0+1]
    wood=(P,N,U,X,I);P=[];N=[];U=[];X=[];I=[];r.shuffle(tips);n=cards if lod==0 else int(cards*.34);sz=shape["card"]*(1 if lod==0 else 1.55)
    for k in range(n):
        p,d=tips[k%len(tips)];p=p+r.normal(0,.22,3);d=d+r.normal(0,.45,3);d/=np.linalg.norm(d);w=np.cross(d,r.normal(0,1,3));w/=np.linalg.norm(w);nn=np.cross(w,d);s=sz*r.uniform(.8,1.2);b=p-d*s*.42;cl=cell[r.randint(len(cell))];u0,v0=(cl%2)*.5,(cl//2)*.5;o=len(P)
        for vi in range(2):
            for ui in range(3):
                q=b+w*(ui/2-.5)*s+d*vi*s+nn*(.0 if ui==1 else -.16)*s;q[1]=max(q[1],clear*.93);e=(q-C)/S;m=np.linalg.norm(e);nv=(q-C)/(S*S);nv/=np.linalg.norm(nv)+1e-6;nv=nv+np.array([0,.25,0]);nv/=np.linalg.norm(nv)
                ao=np.clip(.34+.66*np.clip(m,0,1.05)**1.6*(.80+.2*np.clip(e[1]+.6,0,1)),.25,1);P.append(q);N.append(nv);U.append((u0+.004+ui/2*.492,v0+.004+(1-vi)*.492));X.append((ao,r.rand()*6.28,vi,0))
        for ui in range(2):a0=o+ui;I+=[a0,a0+1,a0+4,a0,a0+4,a0+3]
    return wood,(P,N,U,X,I)
def merge(ms):
    P,N,U,X,I=[],[],[],[],[]
    for m in ms:o=len(P);P+=list(m[0]);N+=list(m[1]);U+=list(m[2]);X+=list(m[3]);I+=[i+o for i in m[4]]
    return P,N,U,X,I
if __name__=="__main__":
    cells();D2={};SH=[dict(H=8.8,clear=3.5,rad=3.1,shape=dict(el=.62,l=lambda t:1-.25*t,card=1.35),cell=[0,0,1],cards=250),dict(H=7.9,clear=3.4,rad=3.0,shape=dict(el=.45,l=lambda t:1-.35*t,card=1.4),cell=[2,3],cards=215),dict(H=9.6,clear=3.4,rad=2.5,shape=dict(el=.80,l=lambda t:1-.30*t,card=1.25),cell=[1,1,0],cards=250)]
    for i,s in enumerate(SH):
        for lod in(0,1):
            w,l=tree(11+i*7,s["H"],s["clear"],s["rad"],s["shape"],s["cell"],s["cards"],lod);D2[f"tree{i}w{lod}"]=w;D2[f"tree{i}l{lod}"]=l
    # hedge / shrub block 1 m: leaf cards over a dark core
    r=np.random.RandomState(9);P=[];N=[];U=[];X=[];I=[]
    for k in range(34):
        d=r.normal(0,1,3);d[1]=abs(d[1]);d/=np.abs(d).max();q=np.array([d[0]*.40,.08+d[1]*.62,d[2]*.40]);n=q-np.array([0,.3,0]);n/=np.linalg.norm(n);w=np.cross(n,r.normal(0,1,3));w/=np.linalg.norm(w);h=np.cross(w,n)*.8+n*.3;s=.62;cl=r.choice([0,1]);u0,v0=(cl%2)*.5,(cl//2)*.5;o=len(P)
        for vi in range(2):
            for ui in range(2):p=q+w*(ui-.5)*s+h*(vi-.5)*s;p[1]=max(p[1],.0);P.append(p);N.append(n);U.append((u0+.004+ui*.492,v0+.004+(1-vi)*.492));X.append((float(np.clip(.35+p[1]*.8,.3,1)),0,0,0))
        I+=[o,o+1,o+3,o,o+3,o+2]
    D2["shrub"]=(P,N,U,X,I);pickle.dump(D2,open(R+"build/tree.pkl","wb"))
