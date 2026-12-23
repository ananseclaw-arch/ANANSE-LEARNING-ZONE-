"""pack.py - all kit geometry -> one binary + index. pos f32, normal i8x4, uv f32 -> u16 pairs when 0..1, extra per-vertex vec4 i8/f32, index u16."""
import numpy as np,json,os,pickle,sys
R=os.path.expanduser("~/staging/gfgp-cityreal-1223/");OUT=R+"gp-src/assets/realworld/city/"
buf=bytearray();IX={}
def put(a):
    while len(buf)%4:buf.append(0)
    o=len(buf);buf.extend(a.tobytes());return o
def weld(p,n,uv,x,i):
    a=np.round(np.concatenate([p*2000,n*60,uv*8192,x*200],1)).astype(np.int64);u,f,inv=np.unique(a,axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1)
    # keep first-use order for the vertex cache
    ii=inv[i];sn,pos=np.unique(ii,return_index=True);order=sn[np.argsort(pos)];re=np.zeros(len(u),int);re[order]=np.arange(len(order));return f[order],re[ii]
def add(name,p,n,uv,x,i):
    p=np.array(p,np.float32);n=np.array(n,np.float32);uv=np.array(uv,np.float32);x=np.array(x,np.float32).reshape(len(p),-1);i=np.array(i,int)
    k,i=weld(p,n,uv,x,i);p,n,uv,x=p[k],n[k],uv[k],x[k];t=i.reshape(-1,3);g=(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2]);i=t[g].reshape(-1)
    n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;s=max(1e-6,np.abs(p).max());assert len(p)<65536,name;assert uv.min()>-.01 and uv.max()<1.01,(name,uv.min(),uv.max())
    P=np.zeros((len(p),4),np.int16);P[:,:3]=np.round(p/s*32767);N=np.zeros((len(p),4),np.int8);N[:,:3]=np.round(n*127)
    IX[name]=dict(n=len(p),t=len(i),s=float(s),p=put(P),nr=put(N),uv=put(np.clip(np.round(uv*65535),0,65535).astype(np.uint16)),x=put(x.astype(np.float32)),xs=x.shape[1],i=put(i.astype(np.uint16)));print(name,len(p),len(i)//3)
if __name__=="__main__":
    for f in("veh.pkl","tree.pkl","props.pkl","people.pkl"):
        if os.path.exists(R+"build/"+f):
            for k,(p,n,uv,x,i) in pickle.load(open(R+"build/"+f,"rb")).items():add(k,p,n,uv,x,i)
    open(OUT+"kit.bin","wb").write(buf);json.dump(IX,open(OUT+"kit.json","w"),separators=(",",":"));print("kit.bin",len(buf))
