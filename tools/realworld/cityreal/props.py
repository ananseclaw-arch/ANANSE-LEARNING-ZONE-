"""props.py - street furniture + people, all own geometry. per-vertex x: props = linear r,g,b,rough ; people = part,pivotY,region,ao"""
import numpy as np,math,pickle,os
R=os.path.expanduser("~/staging/gfgp-cityreal-1223/")
def lin(h):h=h.lstrip("#");return[((int(h[i:i+2],16)/255))**2.2 for i in(0,2,4)]
class M:
    def __init__(s):s.p=[];s.n=[];s.u=[];s.x=[];s.i=[]
    def v(s,p,n,x,u=(0,0)):s.p.append(list(p));s.n.append(list(n));s.u.append(u);s.x.append(list(x));return len(s.p)-1
    def out(s):return s.p,s.n,s.u,s.x,s.i
def C(c,r=.6):return lin(c)+[r]
def box(m,c,h,col,b=.0,ry=0):
    c=np.array(c,float);h=np.array(h,float);cr,sr=math.cos(ry),math.sin(ry);rot=lambda q:np.array([q[0]*cr+q[2]*sr,q[1],-q[0]*sr+q[2]*cr])
    for a in range(3):
        for s in(1,-1):
            n=np.zeros(3);n[a]=s;u=np.zeros(3);w=np.zeros(3);u[(a+1)%3]=1;w[(a+2)%3]=1;k=[]
            for(i,j)in((-1,-1),(1,-1),(1,1),(-1,1)):
                q=n*h+u*h*i+w*h*j-(u*i+w*j)*b*1.0;x=list(col);y=c[1]+q[1]
                if a==1 and s==-1:x=[v*.45 for v in col[:3]]+[col[3]]
                k.append(m.v(c+rot(q),rot(n),x))
            m.i+=[k[0],k[1],k[2],k[0],k[2],k[3]] if s>0 else[k[0],k[2],k[1],k[0],k[3],k[2]]
def lathe(m,pr,col,seg=10,o=(0,0,0),cap=True,axis=None,cols=None):   # pr=[(r,y)...]
    pr=[(r,y) for r,y in pr];o=np.array(o,float);L=[]
    f=(lambda q:q) if axis is None else axis
    for k in range(len(pr)-1):
        (r0,y0),(r1,y1)=pr[k],pr[k+1];d=math.hypot(r1-r0,y1-y0) or 1;ny=(r0-r1)/d;nr=(y1-y0)/d;c=cols[k] if cols else col;a=[]
        for j in range(seg+1):
            t=2*math.pi*j/seg;cs,sn=math.cos(t),math.sin(t);n=np.array([cs*nr,ny,sn*nr])
            a+=[m.v(o+f(np.array([cs*r0,y0,sn*r0])),f(n),c),m.v(o+f(np.array([cs*r1,y1,sn*r1])),f(n),c)]
        for j in range(seg):q=a[0]+j*2;m.i+=[q,q+1,q+3,q,q+3,q+2]
def seg(m,a,b,r,col,s=6):
    a=np.array(a,float);b=np.array(b,float);d=b-a;L=np.linalg.norm(d);d/=L;u=np.cross(d,[.31,.2,.93]);u/=np.linalg.norm(u);w=np.cross(u,d)
    lathe(m,[(r,0),(r,L)],col,s,a,axis=lambda q:u*q[0]+d*q[1]+w*q[2]);
P={}
def prop(n):m=M();P[n]=m;return m
steel=C("#4a4f55",.45);iron=C("#2b2e31",.55);alu=C("#9a9ea2",.4);conc=C("#a39f97",.85);wood=C("#7a5b3f",.7);wood2=C("#6c4f36",.7)
m=prop("lamp");lathe(m,[(.17,0),(.17,.35),(.11,.42),(.095,3),(.06,7.2),(0,7.25)],steel,8);seg(m,(0,6.85,0),(0,7.45,1.2),.045,steel);seg(m,(0,7.45,1.2),(0,7.5,2.2),.04,steel);box(m,(0,7.49,2.25),(.16,.045,.42),steel,.02);box(m,(0,7.435,2.28),(.12,.012,.32),C("#e9e7dd",.3));box(m,(0,1.0,.115),(.06,.16,.02),C("#3c4045"))
m=prop("bench");
for i in range(4):box(m,(0,.45,-.2+i*.135),(.9,.02,.055),[wood,wood2][i%2],.006)
for i in range(3):box(m,(0,.60+i*.125,-.27-i*.035),(.9,.05,.018),[wood2,wood][i%2],.006)
for x in(-.72,.72):box(m,(x,.21,.18),(.03,.21,.03),iron);box(m,(x,.42,-.03),(.03,.02,.26),iron);seg(m,(x,0,-.2),(x,.92,-.36),.028,iron);seg(m,(x,.43,.2),(x,.66,.2),.02,iron);seg(m,(x,.66,.22),(x,.66,-.28),.022,iron)
m=prop("bin");lathe(m,[(.24,0),(.27,.04),(.30,.85),(.31,.9),(.27,.93)],C("#33413a",.5),12);lathe(m,[(.27,.93),(.2,1.06),(.09,1.1)],C("#26302b",.5),12);lathe(m,[(.285,.88),(.12,.88)],C("#0c0d0d",.9),12)
m=prop("hydrant");red=C("#8e2a22",.5);lathe(m,[(.17,0),(.17,.06),(.115,.08),(.11,.5),(.15,.52),(.15,.57),(.12,.6),(.10,.70),(.03,.76),(.03,.80),(0,.80)],red,10)
for d in((.2,0,0),(-.2,0,0),(0,0,.22)):seg(m,(0,.42,0),(d[0],.42,d[2]),.06,red,8);seg(m,(d[0]*.9,.42,d[2]*.9),(d[0]*1.12,.42,d[2]*1.12),.075,C("#a9a59c",.4),6)
m=prop("bollard");lathe(m,[(.09,0),(.08,.85),(.095,.87),(.09,.95),(0,.98)],iron,8)
m=prop("planter");box(m,(0,.27,0),(.9,.27,.42),conc,.02);box(m,(0,.55,0),(.95,.035,.47),C("#b0aca3",.85),.01);box(m,(0,.575,0),(.84,.012,.36),C("#3a2c20",.95))
m=prop("meter");lathe(m,[(.035,0),(.03,1.1)],alu,6);box(m,(0,1.24,0),(.09,.15,.07),C("#3d4247",.4),.02);box(m,(0,1.29,.072),(.055,.05,.004),C("#9fb1b5",.2))
m=prop("newsbox");box(m,(0,.62,0),(.24,.36,.21),C("#2c5580",.45),.015);box(m,(0,.73,.212),(.18,.17,.005),C("#c9c6ba",.3));box(m,(0,.13,0),(.05,.13,.05),iron);box(m,(0,.02,0),(.2,.02,.18),iron)
m=prop("postbox");box(m,(0,.72,0),(.27,.46,.27),C("#27473a",.45),.02);lathe(m,[(0,-.265),(.27,-.265),(.27,.265),(0,.265)],C("#27473a",.45),14,(0,1.18,0),axis=lambda q:np.array([q[0],q[2],-q[1]]))
for x in(-.2,.2):
    for z in(-.2,.2):box(m,(x,.13,z),(.03,.13,.03),iron)
m=prop("shelter");gl=C("#7f969b",.08)
for x in(-1.9,1.9):
    for z in(-.6,.6):box(m,(x,1.25,z),(.04,1.25,.04),steel)
box(m,(0,2.56,0),(2.1,.05,.85),steel,.02);box(m,(0,1.25,-.62),(1.86,1.0,.008),gl);box(m,(1.9,1.25,0),(.008,1.0,.54),gl);box(m,(-.2,.48,-.35),(1.3,.03,.17),wood);box(m,(-1.2,.23,-.35),(.03,.23,.12),iron);box(m,(.8,.23,-.35),(.03,.23,.12),iron)
m=prop("table");lathe(m,[(.36,.72),(.36,.745),(0,.746)],alu,14);lathe(m,[(.24,0),(.03,.04),(.025,.72)],iron,8);seg(m,(0,.7,0),(0,2.45,0),.022,alu)
for j in range(8):
    a,b=j*math.pi/4,(j+1)*math.pi/4;c=C("#b9ab92",.85) if 1 else 0;n=np.array([math.cos((a+b)/2)*.35,.93,math.sin((a+b)/2)*.35]);k=[m.v((0,2.5,0),n,c),m.v((math.cos(a)*1.35,2.08,math.sin(a)*1.35),n,c),m.v((math.cos(b)*1.35,2.08,math.sin(b)*1.35),n,c)];m.i+=[k[0],k[2],k[1]];d=[v*.5 for v in c[:3]]+[.9];k=[m.v((0,2.49,0),-n,d),m.v((math.cos(a)*1.35,2.07,math.sin(a)*1.35),-n,d),m.v((math.cos(b)*1.35,2.07,math.sin(b)*1.35),-n,d)];m.i+=k
for a in(.6,2.7,4.8):x,z=math.cos(a)*.75,math.sin(a)*.75;box(m,(x,.45,z),(.2,.018,.2),wood,.01,-a);box(m,(x+math.cos(a)*.2,.68,z+math.sin(a)*.2),(.015,.16,.19),wood,.005,-a);[seg(m,(x+q*.16,0,z+w*.16),(x+q*.15,.44,z+w*.15),.014,iron,4) for q in(1,-1) for w in(1,-1)]
m=prop("ac");g=C("#a7a8a5",.6);box(m,(0,.75,0),(1.1,.65,.8),g,.02);box(m,(0,.08,0),(1.0,.08,.7),iron)
for x in(-.5,.5):lathe(m,[(.42,1.40),(.42,1.52),(.36,1.52),(.36,1.43),(0,1.43)],C("#7d7f7e",.6),12,(x,0,0))
for k in range(5):box(m,(0,.4+k*.17,.803),(.95,.03,.006),C("#5c5e5d",.7))
m=prop("vent");lathe(m,[(.18,0),(.18,.8),(.34,.86),(.34,1.05),(0,1.18)],alu,10)
m=prop("tank");[box(m,(x*.95,1.0,z*.95),(.07,1.0,.07),iron) for x in(1,-1) for z in(1,-1)];lathe(m,[(0,2.0),(1.45,2.0),(1.45,2.05),(1.5,4.3)],C("#5d4a39",.85),14);lathe(m,[(1.6,4.3),(0,5.25)],C("#4a4540",.8),14);[lathe(m,[(1.485+y*.004,2.2+y*.6),(1.485+y*.004,2.24+y*.6)],iron,14) for y in range(4)]
m=prop("grate");box(m,(0,.006,0),(.75,.006,.75),C("#2a221b",.95));[box(m,(0,.012,-.7+k*.28),(.75,.008,.04),C("#55504a",.6)) for k in range(6)]
pickle.dump({k:v.out() for k,v in P.items()},open(R+"build/props.pkl","wb"))
# ---- people: lofted ellipses; x=(part,pivotY,region,ao). part 0 body 1 legL 2 legR 3 armL 4 armR ; region 0 skin 1 top 2 trousers 3 shoe 4 hair
def loft(m,rs,part,piv,seg,reg,cx=0):   # rs=[(y,cx,cz,rx,rz,region,ao)]
    a=[]
    for y,ox,oz,rx,rz,rg,ao in rs:
        row=[]
        for j in range(seg):t=2*math.pi*j/seg;row.append([ox+math.cos(t)*rx,y,oz+math.sin(t)*rz])
        a.append(np.array(row))
    for k in range(len(rs)-1):
        for j in range(seg):
            q=[a[k][j],a[k+1][j],a[k+1][(j+1)%seg],a[k][(j+1)%seg]];ids=[]
            for w,(kk,jj) in enumerate(((k,j),(k+1,j),(k+1,(j+1)%seg),(k,(j+1)%seg))):
                t=2*math.pi*jj/seg;rx,rz=max(rs[kk][3],.01),max(rs[kk][4],.01);n=np.array([math.cos(t)/rx,0,math.sin(t)/rz]);n/=np.linalg.norm(n);k0,k1=max(0,kk-1),min(len(rs)-1,kk+1);dy=rs[k1][0]-rs[k0][0];dr=(rs[k1][3]+rs[k1][4]-rs[k0][3]-rs[k0][4])/2;n=n*abs(dy)+np.array([0,-dr*np.sign(dy) if dy else 0,0]);n/=np.linalg.norm(n)+1e-9
                ids.append(m.v(q[w],n,(part,piv,rs[k][5] if rs[k][5]==rs[k+1][5] else rs[k][5],rs[kk][6])))
            up=rs[k+1][0]>rs[k][0];m.i+=[ids[0],ids[1],ids[2],ids[0],ids[2],ids[3]] if up else [ids[0],ids[2],ids[1],ids[0],ids[3],ids[2]]
H={}
for name,(sh,hip,skirt,hair) in {"manA":(.205,.155,0,0),"womanA":(.175,.165,0,1),"womanB":(.17,.165,1,1)}.items():
    m=M();S=8
    loft(m,[(.80,0,-.008,.05,.05,2,.5),(.84,0,-.01,hip*.80,.10,2,.55),(.90,0,-.01,hip,.115,2,.7),(1.0,0,-.01,hip*.98,.11,2,.9),(1.0,0,0,hip*.99,.118,1,.8),(1.12,0,.0,(sh+hip)*.42,.105,1,.95),(1.30,0,.005,sh*.86,.122,1,1),(1.42,0,-.005,sh*.92,.11,1,1),(1.485,0,-.01,sh*.55,.075,1,1),(1.50,0,-.01,.058,.058,0,.75),(1.565,0,.005,.055,.058,0,.75)],0,0,10,1)
    loft(m,[(1.545,0,.03,.03,.04,0,.7),(1.58,0,.022,.066,.075,0,.85),(1.64,0,.012,.077,.092,0,1),(1.70,0,.004,.079,.098,0,1),(1.75,0,0,.070,.088,0,1),(1.785,0,-.003,.035,.045,0,1),(1.79,0,-.003,.001,.001,0,1)],0,0,10,0)
    hr=[(1.655,0,-.040,.078,.070,4,.8),(1.70,0,-.018,.086,.093,4,.9),(1.755,0,-.012,.079,.092,4,1),(1.795,0,-.008,.045,.055,4,1),(1.805,0,-.008,.001,.001,4,1)]
    if hair:hr=[(1.44,0,-.082,.06,.028,4,.6),(1.52,0,-.075,.076,.040,4,.75)]+hr
    loft(m,hr,0,0,10,4)
    for s,p in((1,1),(-1,2)):
        x=s*.085;L=[(.055,x,.0,.042,.05,2,.7),(.10,x,-.01,.048,.055,2,.8),(.30,x,-.012,.056,.064,2,.9),(.50,x,.0,.062,.068,2,.95),(.72,x*.98,.0,.078,.085,2,.9),(.94,x*.9,-.005,.084,.10,2,.65),(1.0,x*.7,-.005,.05,.07,2,.6),(1.01,x*.7,-.005,.001,.001,2,.6)]
        if skirt:L=[(.055,x,.0,.036,.042,0,.75),(.12,x,-.008,.038,.042,0,.85),(.30,x,-.016,.05,.055,0,.95),(.50,x,.0,.052,.056,0,.8),(.50,x,.0,.085,.10,2,.6),(.72,x*.95,.0,.092,.108,2,.9),(.94,x*.8,-.005,.09,.105,2,.8),(1.0,x*.7,-.005,.05,.07,2,.6),(1.01,x*.7,-.005,.001,.001,2,.6)]
        loft(m,L,p,.90,S,2);loft(m,[(.0,x,.045,.042,.125,3,.5),(.045,x,.045,.047,.13,3,.8),(.075,x,.025,.042,.095,3,.9),(.10,x,-.01,.035,.05,3,.9)],p,.90,S,3)
        q=5 if s<0 else 3;pa=3 if s>0 else 4;X=s*(sh-.008);short=1 if name=="manA" else 0
        loft(m,[(.765,X+s*.03,.045,.020,.035,0,.8),(.82,X+s*.03,.03,.034,.042,0,.9),(.88,X+s*.028,.015,.027,.031,0,.9),(1.14,X+s*.02,-.005,.038,.042,0 if short else 1,.95),(1.16,X+s*.02,-.005,.042,.047,1,.9),(1.30,X+s*.008,.0,.046,.052,1,.95),(1.41,X-s*.012,-.003,.052,.058,1,1),(1.455,X-s*.045,-.005,.03,.04,1,1)],pa,1.41,S,1)
    H[name]=m.out()
pickle.dump(H,open(R+"build/people.pkl","wb"))
