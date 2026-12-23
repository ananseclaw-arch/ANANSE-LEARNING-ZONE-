"""ktxin.py - final texture list for the game: resizes the tiles, packs normals as x->RGB, y->A, builds grass + bark, writes build/ktxin/."""
import numpy as np,os,glob
from PIL import Image
R=os.path.expanduser("~/staging/gfgp-cityreal-1223/");T=R+"build/tiles/";O=R+"build/ktxin/";X=R+"dl/tex/"
def res(im,s):return Image.merge(im.mode,[c.resize((s,s) if isinstance(s,int) else s,Image.LANCZOS) for c in im.split()])
def nrm(im,s):
    im=im.convert("RGB");im=res(im,s) if im.size!=(s,s) else im;r,g,_=im.split();Image.merge("RGBA",[r,r,r,g]).save(O+OUT)
for n in "brick conc panel stone tan white glassA glassB roadA roadB walk plaza".split():
    a=Image.open(T+n+"_a.png");s=512 if n in("glassA","glassB","plaza") else 1024;(res(a,s) if a.width!=s else a).save(O+n+"_a.png")
    OUT=n+"_n.png";nrm(Image.open(T+n+"_n.png"),512)
Image.open(T+"street_a.png").save(O+"street_a.png");OUT="street_n.png";nrm(Image.open(T+"street_n.png"),1024)
Image.open(T+"leaf_a.png").save(O+"leaf_a.png");Image.open(T+"veh_a.png").save(O+"veh_a.png")
m=Image.open(T+"veh_m.png").convert("RGB");r,g,b=m.split();res(Image.merge("RGBA",[r,g,b,b]),1024).save(O+"veh_m.png")
def tone(p,mean,con,sat):
    a=np.asarray(Image.open(p).convert("RGB"),np.float32);l=a.mean(2,keepdims=True);a=l+(a-l)*sat;mu=a.mean((0,1));a=(a-mu)*con+np.array(mean);return Image.fromarray(np.clip(a,0,255).astype(np.uint8))
g=[X+"leafy_grass__Diffuse.jpg"][0];res(tone(g,(92,103,58),.8,.8),1024 if 0 else 512).save(O+"grass_a.png")
res(tone(X+"bark_platanus__Diffuse.jpg",(112,104,92),.8,.7),256).save(O+"bark_a.png")
