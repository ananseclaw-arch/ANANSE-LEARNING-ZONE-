"""facades.py - the facade kit. Bays and floors are whole numbers per tile so buildings can repeat them exactly."""
import sys,os
from comp import *
OUT=os.environ.get("RW_OUT",os.path.expanduser("~/staging/gfgp-cityreal-1223/build/tiles"))
KIT={}   # name -> (bays, floors, bay width m, floor height m)
def reg(n,b,f,bw,fh):KIT[n]=(b,f,bw,fh)
def win(t,x0,y0,x1,y1,fr=.06,rev=-.16,frame=(.16,.17,.18),cols=1,rows=1,mull=.045,gc=(.10,.12,.14)):
    """a window: frame set back in the wall, panes behind it, glazing bars"""
    t.box(x0,y0,x1,y1,rev+.05,c=frame,rough=.42)
    w=(x1-x0-2*fr-(cols-1)*mull)/cols;h=(y1-y0-2*fr-(rows-1)*mull)/rows
    for i in range(cols):
        for j in range(rows):
            a=x0+fr+i*(w+mull);b=y0+fr+j*(h+mull);t.glass(a,b,a+w,b+h,rev,gc)
def joints(t,step,row,h=-.012,w=.012,mask=None,c=.72,stag=True):
    y=0;k=0
    while y<t.H-1e-6:
        m=t.m(0,y,t.W,y+w);m=m if mask is None else m&mask;t.h[m]+=h;t.alb[m]*=c
        x=(step/2 if (k%2 and stag) else 0)
        while x<t.W:
            m=t.m(x,y,x+w,y+row);m=m if mask is None else m&mask;t.h[m]+=h;t.alb[m]*=c;x+=step
        y+=row;k+=1
def tone(t,step,row,amt,seed,stag=True):   # block-to-block colour change
    r=np.random.RandomState(seed);j=np.floor(t.y/row).astype(int);i=np.floor((t.x-(step/2)*(j%2)*(1 if stag else 0))/step).astype(int)
    nx=int(round(t.W/step));ny=int(round(t.H/row));q=r.rand(ny,nx)*2-1;t.alb*=(1+amt*q[j%ny,i%nx])[...,None]
def glassA():   # modern curtain wall: clear band + dark spandrel, slim aluminium mullions
    t=Tile(6.0,7.6,seed=1);b=1.5;f=3.8;t.glass(0,0,6,7.6,-.05,(.09,.12,.145))
    for j in range(2):
        y=j*f;t.box(0,y,6,y+.95,-.045,c=(.20,.235,.26),rough=.16);t.g[t.m(0,y,6,y+.95)]=.0
        t.box(0,y+.93,6,y+1.0,.03,c=(.50,.52,.54),rough=.32);t.box(0,y-.0,6,y+.05,.03,c=(.50,.52,.54),rough=.32);t.box(0,y+2.95,6,y+2.99,.0,c=(.42,.44,.46),rough=.34)
    for i in range(4):t.box(i*b-.0,0,i*b+.055,7.6,.10,c=(.56,.58,.60),rough=.30)
    reg("glassA",4,2,1.5,3.8);return t
def glassB():   # dark bronze tower: deep vertical fins
    t=Tile(6.0,7.6,seed=2);t.glass(0,0,6,7.6,-.08,(.05,.06,.07))
    for j in range(2):
        y=j*3.8;t.box(0,y,6,y+.8,-.06,c=(.085,.085,.09),rough=.30);t.box(0,y+.78,6,y+.84,.0,c=(.13,.12,.115),rough=.35)
    for i in range(4):
        t.box(i*1.5,0,i*1.5+.10,7.6,.18,c=(.17,.155,.14),rough=.34);t.box(i*1.5+.75,0,i*1.5+.78,7.6,.02,c=(.12,.115,.11),rough=.35)
    reg("glassB",4,2,1.5,3.8);return t
def stone():    # limestone office block: cut-stone joints, tall windows with metal spandrels between piers
    t=Tile(6.4,7.6,seed=3);al=np.ones_like(t.x,bool);t.mat(al,"beige_wall_001",(1.0,.965,.90),1.02,.55,1.0,nk=1.4)
    d=sam(scan("concrete_wall_008","Diffuse"),t.x/3.2,t.y/3.8).mean(-1);t.alb*=(d/d.mean())[...,None]**.9
    tone(t,.8,.475,.045,7);joints(t,.8,.475,c=.70)
    for i in range(2):
        cx=1.6+i*3.2
        t.box(cx-.98,0,cx+.98,7.6,-.10);
        for j in range(2):
            y=j*3.8;t.box(cx-.90,y,cx+.90,y+1.0,-.20,c=(.22,.225,.21),rough=.5)
            for q in range(3):t.box(cx-.80+q*.56,y+.14,cx-.32+q*.56,y+.86,-.24,c=(.19,.195,.185),rough=.5)
            win(t,cx-.90,y+1.0,cx+.90,y+3.55,.06,-.30,(.20,.205,.20),2,1);t.box(cx-.90,y+2.75,cx+.90,y+2.80,-.25,c=(.20,.205,.20))
            k=t.box(cx-1.02,y+.96,cx+1.02,y+1.08,.05);t.mat(k,"beige_wall_001",(1,.96,.89),1.06,.5)
            k=t.box(cx-.98,y+3.55,cx+.98,y+3.8,-.06);t.mat(k,"beige_wall_001",(1,.96,.89),.95,.5)
    reg("stone",2,2,3.2,3.8);return t
def brickbase(t,n,tint,gain,sat,k=1):t.mat(np.ones_like(t.x,bool),n,tint,gain,sat,k,nk=1.5)
def brick():    # red-brown brick walk-up: sash windows, stone lintel and sill
    t=Tile(6.0,7.0,seed=4);brickbase(t,"red_brick_03",(1.0,.93,.88),1.02,.82,.8)
    for i in range(2):
        cx=1.5+i*3
        for j in range(2):
            y=j*3.5+.95;win(t,cx-.56,y,cx+.56,y+1.85,.07,-.20,(.72,.70,.65),1,2,.06)
            k=t.box(cx-.72,y+1.85,cx+.72,y+2.10,.035);t.mat(k,"white_stucco",(.80,.76,.69),.82,.6);k=t.box(cx-.70,y-.13,cx+.70,y,.09);t.mat(k,"white_stucco",(.80,.76,.69),.86,.6)
    k=t.box(0,6.72,6,6.9,.05);t.mat(k,"red_brick_03",(1,.92,.86),.86,.8,.8)
    reg("brick",2,2,3.0,3.5);return t
def tan():      # buff brick loft: big steel-sash factory windows
    t=Tile(8.0,8.0,seed=5);brickbase(t,"factory_brick",(1.10,1.04,.92),1.35,.42,.8)
    for i in range(2):
        cx=2+i*4
        for j in range(2):
            y=j*4+.9;win(t,cx-1.35,y,cx+1.35,y+2.45,.06,-.24,(.10,.115,.11),5,4,.035)
            k=t.box(cx-1.5,y-.14,cx+1.5,y,.08);t.mat(k,"concrete_wall_008",(1,.98,.93),1.0,.6);k=t.box(cx-1.5,y+2.45,cx+1.5,y+2.75,.03);t.mat(k,"concrete_wall_008",(1,.97,.92),.95,.6)
        t.h[t.m(i*4-.0,0,i*4+.30,8)]+=.08;t.h[t.m(i*4+3.7,0,i*4+4.0,8)]+=.08
    reg("tan",2,2,4.0,4.0);return t
def conc():     # precast concrete grid: deep square openings
    t=Tile(6.4,7.2,seed=6);t.mat(np.ones_like(t.x,bool),"concrete_wall_008",(1.0,.985,.95),1.10,.6,1,nk=1.6)
    for i in range(2):
        for j in range(2):
            x=i*3.2;y=j*3.6;k=t.m(x,y,x+3.2,y+3.6);t.alb[k]*=1+.05*(t.rs.rand()-.5)
            for s in range(6):   # splayed reveal
                e=.34+s*.03;t.h[t.m(x+e,y+.62+s*.03,x+3.2-e,y+3.3-s*.02)]=-.05-s*.05
            win(t,x+.52,y+.80,x+2.68,y+3.18,.05,-.40,(.14,.145,.15),2,1)
            for a in((x,y,x+.018,y+3.6),(x,y,x+3.2,y+.018)):q=t.m(*a);t.h[q]=-.03;t.alb[q]*=.55
    reg("conc",2,2,3.2,3.6);return t
def white():    # painted stucco town house: tall shuttered-style windows with mouldings
    t=Tile(5.6,7.0,seed=7);t.mat(np.ones_like(t.x,bool),"white_stucco",(1.0,.99,.96),.93,.8,1,nk=1.2)
    for i in range(2):
        cx=1.4+i*2.8
        for j in range(2):
            y=j*3.5+.75;k=t.box(cx-.72,y-.10,cx+.72,y+2.30,.05);t.mat(k,"white_stucco",(1,1,.98),1.02,.7);win(t,cx-.55,y,cx+.55,y+2.05,.07,-.16,(.80,.79,.75),2,3,.035)
            k=t.box(cx-.82,y+2.28,cx+.82,y+2.42,.13);t.mat(k,"white_stucco",(1,1,.98),1.03,.7);k=t.box(cx-.80,y-.17,cx+.80,y-.05,.12);t.mat(k,"white_stucco",(1,1,.98),1.0,.7)
    k=t.box(0,3.34,5.6,3.46,.04);t.mat(k,"white_stucco",(1,1,.98),1.0,.7)
    reg("white",2,2,2.8,3.5);return t
def panel():    # contemporary apartments: grey fibre-cement panels, staggered floor-to-ceiling windows, warm panel accents
    t=Tile(7.2,7.2,seed=8);t.mat(np.ones_like(t.x,bool),"concrete_wall_008",(.62,.64,.67),.92,.3,1,nk=.7);tone(t,1.2,.9,.10,11,False);joints(t,1.2,.9,-.02,.014,None,.5,False)
    for i in range(2):
        for j in range(2):
            x=i*3.6+(.35 if j==0 else 1.15);y=j*3.6
            win(t,x,y+.22,x+1.9,y+2.95,.05,-.18,(.09,.095,.10),2,1);q=t.m(x+1.93,y+.22,x+2.3,y+2.95) if j==0 else t.m(x-.40,y+.22,x-.03,y+2.95)
            t.col(q,(.36,.235,.145),.6,.05);t.h[q]=-.02
            for s in range(3):t.h[t.m(x+1.93+s*.12,y+.22,x+1.945+s*.12,y+2.95)]-=.02 if j==0 else 0
        t.box(0,i*3.6+3.38,7.2,i*3.6+3.6,.05,c=(.47,.48,.49),rough=.55)
    reg("panel",2,2,3.6,3.6);return t
F=dict(glassA=glassA,glassB=glassB,stone=stone,brick=brick,tan=tan,conc=conc,white=white,panel=panel)
if __name__=="__main__":
    from concurrent.futures import ProcessPoolExecutor
    sel=sys.argv[1:] or list(F)
    for n in sel:
        a,N,r,g=save(n,F[n](),OUT,grime=.30 if n not in("glassA","glassB") else .12)
    if len(sel)==len(F):json.dump(KIT,open(OUT+"/kit.json","w"))
    S=Image.new("RGB",(4*400,((len(sel)+3)//4)*400))
    for i,n in enumerate(sel):S.paste(Image.open(f"{OUT}/{n}_a.png").convert("RGB").resize((396,396)),(i%4*400,i//4*400))
    S.save(OUT+"/_sheet.png")
