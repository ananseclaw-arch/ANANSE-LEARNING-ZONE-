"""vehicles.py - everyday traffic (own design, no real make): smooth lofted bodies + one painted atlas. Units metres, +z = nose, +x = left side in game space."""
import numpy as np,math,json,os
from PIL import Image,ImageDraw,ImageFilter
OUT=os.path.expanduser("~/staging/gfgp-cityreal-1223/build/")
def pchip(xs,ys,x):
    xs=np.array(xs,float);ys=np.array(ys,float);h=np.diff(xs);d=np.diff(ys)/h;m=np.zeros_like(ys);m[0]=d[0];m[-1]=d[-1]
    for i in range(1,len(xs)-1):m[i]=0 if d[i-1]*d[i]<=0 else 2*d[i-1]*d[i]/(d[i-1]+d[i])
    i=np.clip(np.searchsorted(xs,x)-1,0,len(h)-1);t=np.clip((x-xs[i])/h[i],0,1);a=h[i]
    return (2*t**3-3*t**2+1)*ys[i]+(t**3-2*t**2+t)*a*m[i]+(-2*t**3+3*t**2)*ys[i+1]+(t**3-t**2)*a*m[i+1]
def smooth(z,y,s):
    d=np.abs(z[:,None]-z[None,:]);w=np.exp(-(d/s)**2);return (w*y[None,:]).sum(1)/w.sum(1)
# top = roofline from tail to nose; ws = windscreen (base z, top z); rs = rear screen (top z, base z); dlo = side-glass z range
SP={
 "sedan":dict(L=4.6,W=1.80,top=[(-2.3,.84),(-2.22,1.00),(-1.62,1.075),(-.95,1.36),(-.35,1.445),(.25,1.43),(.62,1.33),(1.18,1.015),(1.75,.945),(2.05,.875),(2.20,.80),(2.27,.70),(2.3,.52)],belt=[(-2.3,.80),(-1.6,.965),(0,.93),(1.2,.90),(2.1,.80),(2.3,.62)],roofw=.575,ws=(1.16,.36),rs=(-.72,-1.56),dlo=(-1.38,.98),doors=(.86,-.12,-1.04),wb=(1.38,-1.36),r=.325,tail="bar"),
 "hatch":dict(L=4.0,W=1.75,top=[(-2.0,.62),(-1.97,.98),(-1.86,1.12),(-1.52,1.42),(-1.1,1.485),(-.1,1.50),(.32,1.45),(.62,1.33),(1.12,1.02),(1.55,.955),(1.78,.89),(1.91,.81),(1.97,.70),(2.0,.52)],belt=[(-2.0,.90),(-1.4,.985),(0,.93),(1.1,.905),(1.8,.81),(2.0,.62)],roofw=.58,ws=(1.10,.40),rs=(-1.52,-1.90),dlo=(-1.52,.92),doors=(.80,-.18,-1.0),wb=(1.24,-1.22),r=.315,tail="stack"),
 "suv":dict(L=4.6,W=1.86,top=[(-2.3,.70),(-2.27,1.02),(-2.16,1.20),(-1.86,1.56),(-1.4,1.655),(-.2,1.68),(.28,1.63),(.62,1.49),(1.12,1.15),(1.65,1.09),(2.02,1.03),(2.19,.95),(2.27,.82),(2.3,.58)],belt=[(-2.3,1.00),(-1.5,1.09),(0,1.045),(1.1,1.02),(2.1,.94),(2.3,.74)],roofw=.62,ws=(1.10,.38),rs=(-1.86,-2.18),dlo=(-1.80,.94),doors=(.84,-.16,-1.10),wb=(1.38,-1.34),r=.365,tail="stack",clad=1),
 "van":dict(L=5.0,W=1.95,top=[(-2.5,.70),(-2.48,1.8),(-2.40,2.05),(-2.0,2.13),(.6,2.13),(1.05,2.02),(1.35,1.78),(1.90,1.20),(2.18,1.09),(2.38,1.0),(2.47,.86),(2.5,.60)],belt=[(-2.5,1.16),(0,1.16),(1.7,1.12),(2.5,.78)],roofw=.80,ws=(1.88,1.14),rs=(-2.44,-2.47),dlo=(.55,1.60),doors=(1.46,.42,-1.05),wb=(1.62,-1.50),r=.345,tail="stack",van=1),
 "bus":dict(L=10.5,W=2.5,top=[(-5.25,.80),(-5.23,2.6),(-5.1,2.98),(-4.6,3.10),(4.5,3.10),(4.95,3.0),(5.12,2.75),(5.2,1.5),(5.25,.75)],belt=[(-5.25,1.28),(5.25,1.28)],roofw=1.10,ws=(5.2,5.05),rs=(-5.2,-5.23),dlo=(-4.7,4.75),doors=(4.6,3.4,.2),wb=(2.75,-3.05),r=.48,tail="stack",bus=1),
}
SP["taxi"]=dict(SP["sedan"],taxi=1)
ORDER=["sedan","taxi","hatch","suv","van","bus"]
def prof(s):
    L=s["L"]/2;z=np.linspace(-L,L,400);t=pchip([p[0] for p in s["top"]],[p[1] for p in s["top"]],z);b=pchip([p[0] for p in s["belt"]],[p[1] for p in s["belt"]],z)
    return z,smooth(z,t,.055),b
def funcs(s):
    zz,tt,bb=prof(s);L=s["L"]/2;W=s["W"]/2;bus=s.get("bus")
    top=lambda z:np.interp(z,zz,tt);belt=lambda z:np.minimum(np.interp(z,zz,bb),top(z)-.015)
    R1=.55 if bus else .95;R2=.35 if bus else .70;p=3.2 if bus else 2.6
    def hw(z):
        a=np.clip((z-(L-R1))/R1,0,1);b=np.clip((-(L-R2)-z)/R2,0,1);k=(.30 if bus else .36)
        return W*(1-k*(1-(1-a**p)**(1/p)))*(1-(k-.08)*(1-(1-b**p)**(1/p)))
    def rw(z):
        c=np.clip((top(z)-belt(z))/(.42 if not bus else .8),0,1);c=c*c*(3-2*c);return hw(z)*.90*(1-c)+np.minimum(s["roofw"]*(hw(z)/W)**.5,hw(z)*.92)*c
    return top,belt,hw,rw
def loft(s,nz,nv):
    top,belt,hw,rw=funcs(s);L=s["L"]/2;u=np.linspace(-1,1,nz);z=L*np.sign(u)*(1-(1-np.abs(u))**1.45)
    for wz in s["wb"]:   # stations on the arch edges
        for k in(-1,1):i=np.abs(z-(wz+k*(s["r"]+.075))).argmin();z[i]=wz+k*(s["r"]+.075)
    z=np.sort(z);g0=.20 if not s.get("bus") else .32;P=np.zeros((nz,nv,3));cut=np.zeros((nz,nv),bool)
    for i,zz in enumerate(z):
        h,b,t,r=hw(zz),belt(zz),top(zz),rw(zz);end=max(0,(abs(zz)-(L-.35))/.35);g=g0+.07*end;a=0
        for wz in s["wb"]:
            q=(s["r"]+.075)**2-(zz-wz)**2
            if q>0:a=max(a,s["r"]+math.sqrt(q)*1.0)
        lo=max(g,a);cab=np.clip((t-b)/.4,0,1);mid=min(max(.56*b/.93,lo+.03),b-.05)
        C=[(h*(.955 if a<g else .985),lo),(h*.985,min(lo+.09,mid-.01)),(h,mid),(h*.992,b-.07),(h*.978,b-.012),(h*.955,b+.012)]
        e=.13*cab+.02;C+=[(r+(h*.955-r)*.25,t-e-.18*cab*.9),(r+.005,t-e*.72),(r-.075,t-e*.20),(r*.62,t-.012*cab-.004),(0,t)]
        C=np.array(C);d=np.r_[0,np.cumsum(np.hypot(*np.diff(C,axis=0).T)+1e-6)];key=np.linspace(0,1,len(C));v=np.linspace(0,1,nv)
        P[i,:,0]=pchip(key,C[:,0],v);P[i,:,1]=pchip(key,C[:,1],v);P[i,:,2]=zz
    # lean the nose and tail a little so they are not flat walls
    for sgn in(1,-1):
        k=np.clip((sgn*P[...,2]-(L-.30))/.30,0,1);y=P[...,1];P[...,2]-=sgn*k*(.10*np.clip((y-.55)/.5,0,1)**1.3+.05*np.clip((.42-y)/.2,0,1))*(0 if s.get("bus") else 1)
    return z,P
DEN={"bus":85,"van":155}
def dens(n):return DEN.get(n,178)
ATLAS=2048
def layout():
    o={};y=0;x=0
    for n in ORDER:
        s=SP[n];d=dens(n);H=max(p[1] for p in s["top"])+.06;L=s["L"]+.06;W=s["W"]+.06;w=int(L*d)+4;hs=int(H*d)+4;ht=int(W/2*d)+4;fw=int(W/2*d)+4
        o[n]=dict(d=d,L=L,H=H,W=W,side=(x+2,y+2),top=(x+2,y+2+hs),front=(x+2+w,y+2),rear=(x+2+w,y+2+hs),w=w,hs=hs,ht=ht,fw=fw)
        if x==0:x=w+fw+4;y0=y;hh=hs+max(ht,hs)+6
        else:x=0;y=y0+max(hh,hs+max(ht,hs)+6)
    return o,y
LAY,LH=layout()
def uvof(n,view,p):
    q=LAY[n];d=q["d"];x0,y0=q[view];x,y,z=p[...,0],p[...,1],p[...,2]
    if view=="side":a,b=(z+q["L"]/2)*d,(q["H"]-.03-y)*d
    elif view=="top":a,b=(z+q["L"]/2)*d,np.abs(x)*d
    else:a,b=np.abs(x)*d,(q["H"]-.03-y)*d
    return np.stack([(x0+a+1)/ATLAS,(y0+b+1)/ATLAS],-1)
class Paint:
    K=3
    def __init__(s):
        s.K=2;n=ATLAS*s.K;s.c=Image.new("RGBA",(n,n),(24,25,28,255));s.m=Image.new("RGB",(n,n),(0,0,80));s.dc=ImageDraw.Draw(s.c);s.dm=ImageDraw.Draw(s.m)
    def px(s,n,view,pts):
        q=LAY[n];x0,y0=q[view];d=q["d"];o=[]
        for a,b in pts:
            if view=='top' and b==0:b=-.012
            if view in('front','rear') and a in(0,-1):a=-.012
            if view=="side":X,Y=(a+q["L"]/2)*d,(q["H"]-.03-b)*d
            elif view=="top":X,Y=(a+q["L"]/2)*d,b*d
            else:X,Y=a*d,(q["H"]-.03-b)*d
            o.append(((x0+X+1)*s.K,(y0+Y+1)*s.K))
        return o
    def poly(s,n,v,pts,col,glass=0,lamp=0,rough=.4):   # alpha 0 = this colour, not body paint. m: r glass, g lamp (1 tail, .5 head), b roughness
        p=s.px(n,v,pts);s.dc.polygon(p,fill=tuple(int(k) for k in col)+(0,));s.dm.polygon(p,fill=(int(glass*255),int(lamp*255),int(rough*255)))
    def line(s,n,v,pts,w=.008,col=(20,20,22),a=70):
        s.dc.line(s.px(n,v,pts),fill=col+(a,),width=max(1,int(w*LAY[n]["d"]*s.K)),joint="curve")
    def rrect(s,n,v,x0,y0,x1,y1,col,r=.02,**k):
        r=min(r,(x1-x0)/2,(y1-y0)/2);P=[]
        for cx,cy,a0 in((x1-r,y1-r,0),(x0+r,y1-r,90),(x0+r,y0+r,180),(x1-r,y0+r,270)):
            for t in range(0,91,15):P.append((cx+r*math.cos(math.radians(a0+t)),cy+r*math.sin(math.radians(a0+t))))
        s.poly(n,v,P,col,**k)
BLK=(17,18,20);GL=(20,25,29);TR=(30,31,34);CH=(150,153,157)
def paint_car(P,n):
    s=SP[n];top,belt,hw,rw=funcs(s);L=s["L"]/2;W=s["W"]/2;bus=s.get("bus");van=s.get("van");z0,z1=s["dlo"]
    # --- side glass: black surround, panes, pillars
    def band(a,b,lo,hi,k=24):
        zz=np.linspace(a,b,k);return [(z,belt(z)+lo) for z in zz]+[(z,top(z)-hi) for z in zz[::-1]]
    if bus:
        P.poly(n,"side",[(-4.75,1.42),(4.85,1.42),(4.85,2.72),(-4.75,2.72)],BLK,rough=.2)
        for i in range(8):
            a=-4.70+i*1.02
            if a+1<3.42:P.rrect(n,"side",a+.02,1.46,a+1.0,2.68,GL,.05,glass=1,rough=.06)
        for a in(3.46,4.02):P.rrect(n,"side",a+.02,.42,a+.54,2.70,GL,.04,glass=1,rough=.06);P.line(n,"side",[(a,.40),(a,2.72)],.02,a=0)
        P.rrect(n,"side",4.62,1.30,4.95,2.68,GL,.05,glass=1,rough=.06)
        P.poly(n,"side",[(-5.25,.32),(5.25,.32),(5.25,.50),(-5.25,.50)],TR,rough=.6)
        P.line(n,"side",[(-5.2,1.22),(5.2,1.22)],.02);P.line(n,"side",[(-5.2,2.86),(5.2,2.86)],.02)
        for a in(-4.2,-2.0,-.4,1.2):P.line(n,"side",[(a,.5),(a,1.22)],.015)
    else:
        P.poly(n,"side",band(z0,z1,.012,.085),BLK,rough=.22)
        cuts=[z1-.10,s["doors"][1]] if van else [z1-.12,s["doors"][1]+.02,s["doors"][2]-.02 if n!="hatch" else s["doors"][2],z0+.06]
        if van:cuts=[z1-.05,z0+.05]
        for a,b in zip(cuts[1:],cuts[:-1]):
            if b-a>.12:P.poly(n,"side",band(a+.03,b-.03,.04,.125),GL,glass=1,rough=.06)
        P.line(n,"side",[(z,belt(z)+.006) for z in np.linspace(z0,z1,20)],.014,CH if not van else (30,30,32),0)
        # door gaps, handles, sill
        d0,d1,d2=s["doors"];bot=.30
        for d in(d0,d1,d2):
            t=belt(d)+(.0 if d!=d1 else .0);P.line(n,"side",[(d-(.10 if d==d0 else -.02),bot),(d-(.02 if d==d0 else 0),belt(d)*.62),(d,t)],.011,a=30)
        P.line(n,"side",[(d2,bot),(d0-.1,bot)],.011,a=30)
        if van:P.line(n,"side",[(d1-.0,1.16),(d1,2.0)],.012,a=30);P.line(n,"side",[(d2,1.1),(d2,2.0),(d1,2.0)],.012,a=30);P.line(n,"side",[(-2.4,1.02),(d2,1.02)],.02,a=60)
        for d in(d1,d2):P.rrect(n,"side",d+.07,belt(d)-.135,d+.27,belt(d)-.10,(40,41,44) if van else CH,.015,rough=.3)
        c=.40 if s.get("clad") else .27
        P.poly(n,"side",[(-L,.05),(L,.05),(L,c),(-L,c)],TR,rough=.65)
        P.line(n,"side",[(z,belt(z)*.80) for z in np.linspace(-L+.25,L-.4,20)],.03,(60,62,66),200)
        for wz in s["wb"]:   # arch lip
            R=s["r"]+(.14 if s.get("clad") else .088);A=[(wz+R*math.cos(t),s["r"]+R*math.sin(t)) for t in np.linspace(-.25,math.pi+.25,30)];P.poly(n,"side",A+[(wz-.2,0),(wz+.2,0)],TR if s.get("clad") else (24,25,27),rough=.65)
        P.rrect(n,"side",-L+.62,belt(-L+.7)-.30,-L+.78,belt(-L+.7)-.16,(255,255,255),.02,rough=.3) if 0 else None
    # --- windscreen, rear screen, sunroof in the top view
    for a,b in((s["ws"][1],s["ws"][0]),(s["rs"][1],s["rs"][0])):
        if bus:break
        zz=np.linspace(a,b,14);f=lambda e:[(z,0) for z in(zz[0]-e,)]+[(z,rw(z)-.055+e*.6) for z in np.r_[zz[0]-e,zz[1:-1],zz[-1]+e]]+[(zz[-1]+e,0)]
        if abs(a-b)>.15:P.poly(n,"top",f(.035),BLK,rough=.2);P.poly(n,"top",f(0),GL,glass=1,rough=.05)
    if not bus:
        c=s["ws"][0]+.05;P.poly(n,"top",[(c,0),(c,hw(c)*.80),(c+.07,hw(c)*.78),(c+.09,0)],TR,rough=.7);P.line(n,"top",[(c+.09,0),(c+.12,hw(c)*.82),(L-.42,hw(L-.4)*.80),(L-.30,0)],.012,a=30)
        if not van:P.line(n,"top",[(s["rs"][1]-.05,0),(s["rs"][1]-.05,hw(-L+.5)*.78),(-L+.1,hw(-L+.3)*.80)],.012,a=30)
        if n in("suv","hatch"):P.rrect(n,"top",-.85,-.012,.15,.40,GL,.05,glass=1,rough=.08)
        for x in(rw(-.4)-.045,):P.line(n,"top",[(s["ws"][1]-.05,x),(s["rs"][0]+.05,x)],.015,a=60)
        if s.get("clad"):P.line(n,"top",[(.2,rw(-.4)-.02),(-1.7,rw(-.4)-.02)],.035,TR,0)
    else:
        for a in(-3.6,-.6,2.4):P.rrect(n,"top",a,-.012,a+1.2,.6,(190,192,195),.1,rough=.6)
    # --- front
    F="front";Hh=belt(L-.3)+.05;w=W*.98
    if bus:
        P.rrect(n,F,-1,1.30,1.12,2.62,BLK,.12,rough=.2);P.rrect(n,F,-1,1.36,1.07,2.56,GL,.10,glass=1,rough=.05);P.rrect(n,F,-1,2.66,.82,2.92,(12,12,13),.03,rough=.3);P.rrect(n,F,-1,2.71,.60,2.87,(255,168,40),.02,lamp=.35,rough=.5)
        P.rrect(n,F,.70,.72,1.06,.92,(225,230,235),.06,lamp=.5,rough=.08);P.poly(n,F,[(0,.3),(1.25,.3),(1.25,.55),(0,.55)],TR,rough=.6);P.rrect(n,F,-1,.68,.5,.86,(28,29,31),.03,rough=.5)
    else:
        y=(Hh+.60)/2+(.03 if not van else .02);lw=.40 if not van else .26
        P.poly(n,F,[(0,.20),(W,.20),(W,.32),(0,.32)],TR,rough=.65)
        P.poly(n,F,[(0,.36),(W*.60,.36),(W*.66,.44),(W*.62,.50),(0,.50)],(14,14,15),rough=.6)
        for k in range(3):P.line(n,F,[(0,.39+k*.04),(W*.6,.39+k*.04)],.008,(60,61,64),0)
        g1=y+.045;g0=y-.075;P.poly(n,F,[(0,g0),(W*.42,g0+.015),(W*.46,g1),(0,g1+.01)],(12,12,13),rough=.45)
        for k in range(3):P.line(n,F,[(0,g0+.025+k*.035),(W*.44,g0+.03+k*.035)],.010,(95,97,101),0)
        P.line(n,F,[(0,g1+.012),(W*.47,g1+.002)],.016,CH,0)
        hx0,hx1=W-.12-lw,W+.02;P.poly(n,F,[(hx0,y-.045),(hx1,y-.03),(hx1,y+.10),(hx0+.03,y+.055)],(26,28,31),glass=.6,rough=.06)
        for k in(0,1):cx=hx0+.11+k*.14;P.rrect(n,F,cx-.045,y-.03,cx+.045,y+.045,(235,240,246),.03,lamp=.5,rough=.08)
        P.line(n,F,[(hx0+.02,y-.04),(hx1,y-.026)],.014,(240,244,250),0)
        P.rrect(n,F,-.012,.545,.26,.655,(205,207,209),.012,rough=.5);P.rrect(n,F,W*.70,.39,W*.84,.45,(215,220,226),.02,lamp=.5,rough=.1)
        if van:
            zb,zt=s["ws"][0],s["ws"][1];P.poly(n,F,[(0,top(zb)+.0),(rw(zb)-.05,top(zb)),(rw(zt)-.06,top(zt)),(0,top(zt)+.02)],GL,glass=1,rough=.05)
    # light on the side of the car for the same lamps
    ys=(Hh+.60)/2+.02
    if not bus:
        P.poly(n,"side",[(L-.34,ys+.01),(L-.05,ys-.05),(L,ys-.03),(L,ys+.09),(L-.10,ys+.09)],(70,75,81),glass=.6,lamp=.05,rough=.07)
        P.line(n,"side",[(L-.26,.32),(L-.30,ys-.06)],.010,a=60);P.line(n,"side",[(-L+.42,.32),(-L+.40,belt(-L+.4)*.72)],.010,a=60)
    # --- rear
    R="rear";tb=min(belt(-L+.25),1.05);red=(120,8,10)
    if bus:
        P.rrect(n,R,-1,1.62,1.0,2.60,BLK,.08,rough=.2);P.rrect(n,R,-1,1.68,.95,2.54,GL,.08,glass=1,rough=.06)
        for k in range(7):P.line(n,R,[(0,.75+k*.09),(.75,.75+k*.09)],.03,(28,29,31),0)
        for y in(.80,1.05,2.75):P.rrect(n,R,.98,y,1.16,y+.18,red,.04,lamp=1,rough=.1)
        P.poly(n,R,[(0,.3),(1.25,.3),(1.25,.52),(0,.52)],TR,rough=.6)
    else:
        P.poly(n,R,[(0,.15),(W,.15),(W,.40 if s.get("clad") else .34),(0,.40 if s.get("clad") else .34)],TR,rough=.65)
        if not van and n not in("sedan","taxi"):
            zt,zb=s["rs"];P.poly(n,R,[(0,top(zb)-.03),(rw(zb)-.02,top(zb)-.03),(rw(zt)-.02,top(zt)-.03),(0,top(zt)-.0)],BLK,rough=.2);P.poly(n,R,[(0,top(zb)+.01),(rw(zb)-.07,top(zb)+.01),(rw(zt)-.08,top(zt)-.07),(0,top(zt)-.06)],GL,glass=1,rough=.06)
        if van:
            P.poly(n,R,[(.05,1.25),(W*.72,1.25),(W*.70,1.88),(.05,1.88)],GL,glass=1,rough=.06);P.line(n,R,[(.0,.40),(0,2.05)],.02,a=0)
        if s["tail"]=="bar":
            P.poly(n,R,[(W*.44,tb-.20),(W+.02,tb-.24),(W+.02,tb-.09),(W*.44,tb-.105)],red,lamp=1,rough=.08);P.line(n,R,[(0,tb-.115),(W*.46,tb-.115)],.022,(95,8,10),0)
            P.poly(n,"side",[(-L,tb-.24),(-L+.20,tb-.20),(-L+.16,tb-.10),(-L,tb-.09)],red,lamp=1,rough=.08);P.rrect(n,R,W*.50,tb-.185,W*.62,tb-.13,(235,235,232),.01,rough=.1)
        else:
            y0=tb-.30 if not van else .95;y1=tb+(.02 if not van else .30);P.poly(n,R,[(W*.70,y0),(W+.02,y0+.02),(W+.02,y1),(W*.78,y1)],red,lamp=1,rough=.08);P.rrect(n,R,W*.77,y0+.05,W*.93,y0+.10,(235,235,232),.01,rough=.1)
            P.poly(n,"side",[(-L,y0+.02),(-L+.13,y0+.05),(-L+.10,y1),(-L,y1)],red,lamp=1,rough=.08)
        yp=tb-.36 if n!="van" else .62;P.rrect(n,R,-.012,yp,.26,yp+.11,(205,207,209),.012,rough=.5);P.line(n,R,[(0,.44),(W,.46)],.010,a=60);P.line(n,R,[(0,yp+.16),(.34,yp+.16)],.015,CH,0)
        P.rrect(n,R,W*.60,.24,W*.74,.29,(120,122,126),.02,rough=.25) if n!="van" else None
    if s.get("taxi"):
        P.line(n,"side",[(z,.62) for z in np.linspace(-1.55,1.55,3)],.05,(18,18,19),0)
WX=1536   # wheel art sits at the bottom right of the atlas
def paint_wheel(P):
    K=P.K;x0,y0,S=(ATLAS-266)*K,(ATLAS-266)*K,256*K;c=(x0+S/2,y0+S/2);R=S/2
    def disc(r,col,ro):b=[c[0]-r*R,c[1]-r*R,c[0]+r*R,c[1]+r*R];P.dc.ellipse(b,fill=col+(0,));P.dm.ellipse(b,fill=(0,0,int(ro*255)))
    P.dc.rectangle([x0-8,y0-8,x0+S+8,y0+S+8],fill=(20,20,21,0));P.dm.rectangle([x0-8,y0-8,x0+S+8,y0+S+8],fill=(0,0,220));disc(1,(23,23,24),.86);disc(.84,(17,17,18),.8);disc(.70,(120,123,127),.3);disc(.655,(19,20,21),.6);disc(.44,(60,61,63),.4)
    for i in range(10):
        a=i/10*2*math.pi;q=[(c[0]+R*r*math.cos(a+w),c[1]+R*r*math.sin(a+w)) for r,w in((.12,-.38),(.67,-.085),(.67,.085),(.12,.38))];P.dc.polygon(q,fill=(142,145,149,0));P.dm.polygon(q,fill=(0,0,70))
    disc(.17,(126,129,133),.3);disc(.10,(40,41,43),.4)
    P.dc.rectangle([(ATLAS-330)*K,(ATLAS-266)*K,(ATLAS-280)*K,ATLAS*K],fill=(24,24,25,0));P.dm.rectangle([(ATLAS-330)*K,(ATLAS-266)*K,(ATLAS-280)*K,ATLAS*K],fill=(0,0,225))
WUV=((ATLAS-266)/ATLAS,(ATLAS-266)/ATLAS,256/ATLAS);TUV=((ATLAS-305)/ATLAS,(ATLAS-120)/ATLAS)
class Mesh:
    def __init__(s):s.p=[];s.n=[];s.uv=[];s.h=[];s.i=[]
    def add(s,p,n,uv,idx,hub=(0,0,0)):
        o=len(s.p);s.p+=[tuple(v) for v in p];s.n+=[tuple(v) for v in n];s.uv+=[tuple(v) for v in uv];s.h+=[hub]*len(p);s.i+=[o+k for k in idx]
def build(n,nz,nv,seg):
    s=SP[n];z,P=loft(s,nz,nv);M=Mesh();du=np.gradient(P,axis=0);dv=np.gradient(P,axis=1);N=np.cross(dv,du);N/=np.linalg.norm(N,axis=-1,keepdims=True)+1e-9
    N[N[...,0]<-.001]*=1;flip=np.sign((N*np.array([1,.2,0])).sum(-1).mean());N*=flip;N[:,-1,0]=0;N/=np.linalg.norm(N,axis=-1,keepdims=True)+1e-9
    L=s["L"]/2
    for i in range(nz-1):
        for j in range(nv-1):
            c=N[i:i+2,j:j+2].mean((0,1));m=P[i:i+2,j:j+2].mean((0,1));up=j>=(nv-1)*.72
            nose=abs(m[2])>L-.42;glz=s["dlo"][0]-.1<m[2]<s["dlo"][1]+.1
            if up or (c[1]>.75 and not glz):view="front" if c[2]>(.55 if nose else .80) else "rear" if c[2]<-(.55 if nose else .72) else "top"
            else:view="front" if c[2]>.62 else "rear" if c[2]<-.62 else "side"
            q=np.array([P[i,j],P[i+1,j],P[i+1,j+1],P[i,j+1]]);nn=np.array([N[i,j],N[i+1,j],N[i+1,j+1],N[i,j+1]]);uv=uvof(n,view,q)
            for sx in(1,-1):
                f=np.array([sx,1,1]);M.add(q*f,nn*f,uv,(0,2,1,0,3,2) if sx>0 else (0,1,2,0,2,3))
    for i,sg,view in((0,-1,"rear"),(nz-1,1,"front")):   # close nose and tail
        e=P[i];cy=np.array([0,e[:,1].mean(),e[:,2].mean()+sg*.015])
        for j in range(nv-1):
            for sx in(1,-1):
                q=np.array([e[j],e[j+1],[0,e[j+1][1],e[j+1][2]],[0,e[j][1],e[j][2]]])*np.array([sx,1,1]);nn=np.tile([0,0,sg],(4,1));a=(0,2,1,0,3,2) if sx*sg<0 else (0,1,2,0,2,3);M.add(q,nn,uvof(n,view,q),a)
    dk=(TUV[0],TUV[1])   # dark underside + arch liners
    W=s["W"]/2;g=.21 if not s.get("bus") else .33;q=[(-W*.9,g,-L*.93),(W*.9,g,-L*.93),(W*.9,g,L*.93),(-W*.9,g,L*.93)];M.add(q,[(0,-1,0)]*4,[dk]*4,(0,1,2,0,2,3))
    r=s["r"]
    for wz in s["wb"]:
        for sx in(1,-1):
            R=r+.07;k=8;pp=[];nn=[];ii=[]
            for t in range(k+1):
                a=math.pi*t/k;pp+=[(sx*W*.965,r+R*math.sin(a),wz+R*math.cos(a)),(sx*W*.55,r+R*math.sin(a),wz+R*math.cos(a))];nn+=[(0,-math.sin(a),-math.cos(a))]*2
                if t<k:b=2*t;ii+=[b,b+1,b+3,b,b+3,b+2] if sx>0 else [b,b+3,b+1,b,b+2,b+3]
            M.add(pp,nn,[dk]*len(pp),ii);x1=sx*(W-.035);x0=sx*(W-.255 if not s.get("bus") else W-.32);pp=[];nn=[];uv=[];ii=[]
            for t in range(seg+1):
                a=2*math.pi*t/seg;c,q=math.cos(a),math.sin(a);pp+=[(x1-sx*.02,r+r*q,wz+r*c),(x0,r+r*q,wz+r*c)];nn+=[(0,q,c)]*2;uv+=[dk]*2
                if t<seg:b=2*t;ii+=[b,b+1,b+3,b,b+3,b+2] if sx<0 else [b,b+3,b+1,b,b+2,b+3]
            M.add(pp,nn,uv,ii,(1,r,wz));pp=[(x1-sx*.045,r,wz)];nn=[(sx,0,0)];uv=[(WUV[0]+WUV[2]/2,WUV[1]+WUV[2]/2)];ii=[]
            for ring,(rr,xo) in enumerate(((.68,-.03),(.90,.0),(1.0,-.02))):
                for t in range(seg+1):
                    a=2*math.pi*t/seg;c,q=math.cos(a),math.sin(a);pp.append((x1+sx*xo,r+r*rr*q,wz+r*rr*c));nn.append((sx*(.98 if ring<2 else .7),q*(.1 if ring<2 else .7),c*(.1 if ring<2 else .7)));uv.append((WUV[0]+WUV[2]*(.5+.5*rr*c),WUV[1]+WUV[2]*(.5-.5*rr*q)))
            for t in range(seg):ii+=[0,1+t,2+t] if sx<0 else [0,2+t,1+t]
            for ring in(0,1):
                for t in range(seg):a=1+ring*(seg+1)+t;b=a+seg+1;ii+=[a,b,b+1,a,b+1,a+1] if sx<0 else [a,b+1,b,a,a+1,b+1]
            M.add(pp,nn,uv,ii,(1,r,wz))
    # mirrors, roof sign
    def blob(c,rad,uvp,k=8,sq=2.6):
        pp=[];nn=[];ii=[];f=lambda v:math.copysign(abs(v)**(2/sq),v)
        for a in range(5):
            t=math.pi*a/4-math.pi/2
            for b in range(k):p=2*math.pi*b/k;d=(math.cos(t)*math.cos(p),math.sin(t),math.cos(t)*math.sin(p));pp.append(tuple(c[q]+rad[q]*f(d[q]) for q in range(3)));nn.append(d)
        for a in range(4):
            for b in range(k):i=a*k+b;j=a*k+(b+1)%k;ii+=[i,i+k,j+k,i,j+k,j]
        M.add(pp,nn,[uvp]*len(pp),ii)
    top,belt,hw,rw=funcs(s);pu=uvof(n,"side",np.array([0,belt(0)-.22 if not s.get("bus") else .9,-.35 if not s.get("bus") else 0]))
    zc=s["ws"][0]-.32 if not s.get("bus") else 5.2
    for sx in(1,-1):blob((sx*(hw(zc)+.045),belt(zc)+.10,zc),(.115,.07,.055),tuple(pu)) if not s.get("bus") else blob((sx*1.38,2.3,5.2),(.09,.2,.07),dk)
    if s.get("taxi"):blob((0,top(-.1)+.055,-.1),(.17,.06,.065),(uvof(n,"front",np.array([0,.60,0]))[0],uvof(n,"front",np.array([0,.60,0]))[1]),sq=5)
    return M
if __name__=="__main__":
    print("atlas height",LH);P=Paint();[paint_car(P,n) for n in ORDER];paint_wheel(P)
    c=Image.merge('RGBA',[q.resize((ATLAS,ATLAS),Image.LANCZOS) for q in P.c.split()]);m=P.m.resize((ATLAS,ATLAS),Image.LANCZOS);os.makedirs(OUT+"tiles",exist_ok=True);c.save(OUT+"tiles/veh_a.png");m.save(OUT+"tiles/veh_m.png")
    a=np.asarray(c,np.float32);v=a[...,:3]*(1-a[...,3:]/255)+np.array([190,40,40])*(a[...,3:]/255);Image.fromarray(v.astype(np.uint8)).resize((1024,1024)).save(OUT+"tiles/_veh.png")
    D={}
    for n in ORDER:
        for lod,(nz,nv,sg) in enumerate(((46,20,20),(20,10,8))):
            M=build(n,nz+(10 if n=="bus" else 0),nv,sg);D[f"{n}{lod}"]=M;print(n,lod,"verts",len(M.p),"tris",len(M.i)//3)
    import pickle;pickle.dump({k:(m.p,m.n,m.uv,m.h,m.i) for k,m in D.items()},open(OUT+"veh.pkl","wb"))
