"""street.py - street-level atlas (6 fronts, 8 m x 4.8 m each) and the ground tiles."""
from facades import *
def blank(seed):t=Tile(8,4.8,1024,682,seed);return t
def door(t,x0,x1,z,fr,h=2.35,dbl=True,push=(.62,.60,.55)):
    t.box(x0,0.02,x1,h,z,c=fr,rough=.4);n=2 if dbl else 1;w=(x1-x0)/n
    for i in range(n):
        a=x0+i*w;t.glass(a+.09,.28,a+w-.09,h-.10,z-.03);hx=a+w-.16 if (i==0 and dbl) else a+.10
        t.box(hx,.85,hx+.045,1.55,z+.07,c=push,rough=.25)
    t.box(x0,h,x1,h+.05,z+.03,c=fr,rough=.4)
def shop1():
    t=blank(21);t.mat(np.ones_like(t.x,bool),"white_stucco",(.86,.84,.80),.80,.7,1,nk=1.0)
    fr=(.115,.135,.125)
    t.box(.35,0,7.65,3.75,.04,c=fr,rough=.45)
    for x0,x1 in((.55,3.05),(4.95,7.45)):
        t.box(x0,.12,x1,.62,.07,c=(.13,.15,.14),rough=.45)
        for q in range(3):w=(x1-x0)/3;t.box(x0+q*w+.10,.20,x0+(q+1)*w-.10,.54,.045,c=(.105,.125,.115),rough=.45)
        t.glass(x0,.70,x1,2.62,-.05);t.box((x0+x1)/2-.025,.70,(x0+x1)/2+.025,2.62,-.01,c=fr,rough=.4)
        for q in range(4):w=(x1-x0)/4;t.glass(x0+q*w+.03,2.72,x0+(q+1)*w-.03,3.12,-.05)
    t.box(3.15,0,4.85,3.12,-.55,c=(.08,.09,.085),rough=.6);door(t,3.30,4.70,-.60,fr);t.glass(3.30,2.48,4.70,3.05,-.62)
    t.box(.35,3.18,7.65,3.72,.10,c=(.15,.17,.16),rough=.5);t.box(.28,3.72,7.72,3.86,.22,c=(.17,.19,.18),rough=.5)
    for x in(.35,7.45):t.box(x,0,x+.2,3.72,.10,c=(.13,.15,.14),rough=.5)
    return t
def shop2():
    t=blank(22);t.mat(np.ones_like(t.x,bool),"concrete_wall_008",(.92,.91,.89),1.02,.4,1,nk=1.0);fr=(.055,.057,.06)
    t.box(.30,0,7.70,3.60,-.06,c=fr,rough=.35)
    for i in range(4):
        x=.38+i*1.82
        if i==2:door(t,x,x+1.74,-.10,fr,2.45);t.glass(x+.02,2.56,x+1.72,3.50,-.12)
        else:t.glass(x,.16,x+1.76,2.50,-.12);t.glass(x,2.56,x+1.76,3.50,-.12)
    t.box(.10,3.66,7.90,3.80,.10,c=(.10,.10,.105),rough=.4)
    return t
def cafe():
    t=blank(23);t.mat(np.ones_like(t.x,bool),"red_brick_03",(1,.95,.92),1.0,.75,.8,nk=1.5);fr=(.17,.115,.075)
    for i in range(3):
        x=.55+i*2.45
        t.box(x-.06,.0,x+2.06,3.52,-.10,c=fr,rough=.5)
        if i==1:door(t,x,x+2.0,-.16,fr,2.4);t.glass(x+.05,2.5,x+1.95,3.42,-.18)
        else:
            t.box(x,.10,x+2.0,.72,-.12,c=(.15,.10,.065),rough=.5)
            for q in range(4):t.glass(x+q*.5+.03,.80,x+q*.5+.47,2.60,-.18)
            for q in range(4):t.glass(x+q*.5+.03,2.70,x+q*.5+.47,3.42,-.18)
        k=t.box(x-.18,3.52,x+2.18,3.78,.05);t.mat(k,"white_stucco",(.80,.77,.70),.82,.6)
    k=t.box(0,0,8,.0001,.0);return t
def lobbyS():
    t=blank(24);t.mat(np.ones_like(t.x,bool),"beige_wall_001",(.97,.95,.92),.98,.5,1,nk=1.4);tone(t,1.0,.6,.04,5);joints(t,1.0,.6,c=.66)
    k=t.m(0,0,8,.75);t.mat(k,"granite_tile_04",(.62,.61,.60),.75,.3,1,nk=.4);t.h[k]=.05
    br=(.30,.225,.12)
    for i in range(3):
        x=.60+i*2.40;t.box(x-.10,0,x+2.10,4.05,-.12);t.box(x,0,x+2.0,3.95,-.40,c=(.11,.10,.09),rough=.4)
        if i==1:door(t,x+.05,x+1.95,-.45,br,2.6,push=(.72,.60,.36));t.glass(x+.08,2.75,x+1.92,3.85,-.48);t.box(x+.05,2.62,x+1.95,2.73,-.36,c=br,rough=.3)
        else:
            for q in range(2):t.glass(x+.05+q*.98,.35,x+.97+q*.98,3.85,-.48)
            t.box(x,.0,x+2,.33,-.40,c=br,rough=.35);t.box(x,2.62,x+2,2.70,-.40,c=br,rough=.35)
    k=t.box(0,4.30,8,4.62,.10);t.mat(k,"beige_wall_001",(.98,.96,.92),1.02,.5);k=t.box(0,4.62,8,4.80,.18);t.mat(k,"beige_wall_001",(.98,.96,.92),1.04,.5)
    return t
def lobbyG():
    t=blank(25);t.box(0,0,8,4.8,0,c=(.42,.44,.46),rough=.3)
    for i in range(5):
        x=i*1.6
        if i==2:door(t,x+.07,x+1.55,-.12,(.30,.31,.32),2.5);t.glass(x+.05,2.6,x+1.55,4.25,-.14)
        else:t.glass(x+.05,.10,x+1.55,2.56,-.14);t.glass(x+.05,2.62,x+1.55,4.25,-.14)
        t.box(x-.0,0,x+.05,4.30,.08,c=(.55,.57,.59),rough=.28)
    t.box(0,4.30,8,4.80,.06,c=(.30,.32,.335),rough=.35)
    return t
def service():
    t=blank(26);t.mat(np.ones_like(t.x,bool),"concrete_wall_008",(.92,.90,.86),.98,.5,1,nk=1.4)
    t.box(.7,0,4.0,3.3,-.14,c=(.20,.21,.215),rough=.5);y=.05
    while y<3.2:t.box(.8,y,3.9,y+.105,-.10,c=(.40,.41,.415),rough=.42);y+=.13
    t.box(.6,3.3,4.1,3.6,.06,c=(.30,.31,.315),rough=.5)
    t.box(4.9,0,6.0,2.25,-.06,c=(.22,.255,.28),rough=.5);t.box(5.85,1.0,5.90,1.2,.03,c=(.6,.6,.6),rough=.3);y=2.7
    while y<3.7:t.box(4.9,y,7.4,y+.07,-.02,c=(.33,.34,.35),rough=.45);t.box(4.9,y+.07,7.4,y+.10,-.12,c=(.06,.06,.06),rough=.7);y+=.10
    t.box(6.6,.3,7.2,1.5,.12,c=(.36,.38,.37),rough=.5)
    return t
def ground():
    T={}
    # asphalt A: weathered, cracked, tar-sealed; B: newer and smoother
    t=Tile(4,4,seed=31);al=np.ones_like(t.x,bool);t.mat(al,"asphalt_04",(1,1,1),.80,.25,1,nk=1.0);c=sam(scan("asphalt_02","Diffuse"),t.x/4,t.y/4).mean(-1);t.alb*=np.clip(c/blur(c,40),.45,1.25)[...,None]
    n=sam(scan("asphalt_02","nor_gl"),t.x/4,t.y/4)[...,:2]*2-1;t.n=t.n*.6+n*.9;t.r=np.clip(t.r*.15+.74,0,1);T["roadA"]=(t,dict(ao=0,grime=0))
    t=Tile(3,3,seed=32);t.mat(al,"clean_asphalt",(1,1,1.0),1.0,.3,1,nk=.9);l=t.alb.mean();t.alb*=.115/l if l>.2 else 1;t.r=np.clip(t.r*.3+.52,0,1);T["roadB"]=(t,dict(ao=0,grime=0))
    # sidewalk: 1.5 m broom-finished slabs with tooled joints
    t=Tile(3,3,seed=33);t.mat(al,"concrete_wall_008",(1.0,.985,.955),.86,.45,1,nk=1.2);g=sam(scan("asphalt_04","Diffuse"),t.x/1.5,t.y/1.5).mean(-1);t.alb*=(1+.35*(g/blur(g,30)-1))[...,None];tone(t,1.5,1.5,.055,9,False)
    j=(np.minimum(t.x%1.5,1.5-t.x%1.5)<.007)|(np.minimum(t.y%1.5,1.5-t.y%1.5)<.007);t.h[blur(j.astype(np.float32),2)>.08]=-.004;t.h[j]=-.014;t.alb[j]*=.42;t.r=np.clip(t.r*.2+.72,0,1);T["walk"]=(t,dict(ao=1.2,grime=.12))
    t=Tile(3.2,3.2,seed=34);t.mat(al,"granite_tile_04",(1.0,.99,.975),1.08,.45,1,nk=.8,);T["plaza"]=(t,dict(ao=.5,grime=.10))
    return T
if __name__=="__main__":
    F6=[shop1,shop2,cafe,lobbyS,lobbyG,service];A=Image.new("RGBA",(2048,2048));N=Image.new("RGB",(2048,2048))
    for i,f in enumerate(F6):
        t=f();save("tmp",t,OUT,grime=.22);p=(i%2*1024,i//2*682);A.paste(Image.open(OUT+"/tmp_a.png"),p);N.paste(Image.open(OUT+"/tmp_n.png"),p)
    A.save(OUT+"/street_a.png");N.save(OUT+"/street_n.png");os.remove(OUT+"/tmp_a.png");os.remove(OUT+"/tmp_n.png")
    G=ground();S=Image.new("RGB",(1600,1600));S.paste(A.convert("RGB").resize((1200,1200)),(0,0))
    for i,(k,(t,o)) in enumerate(G.items()):
        save(k,t,OUT,**o);im=Image.open(f"{OUT}/{k}_a.png").convert("RGB");print(k,np.asarray(im).mean((0,1)));S.paste(im.resize((396,396)),(i*400,1200))
    S.save(OUT+"/_street.png")
