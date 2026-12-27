import numpy as np,cv2,json,struct,os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';T=ROOT+'tex/';R=ROOT+'render/';os.makedirs(ROOT+'out',exist_ok=True)
Q=json.load(open(T+'quads.json'))
SCR={'gram':(.0145,.0333,.9855,.919),'book5':(.0130,.0355,.983,.905),'pen9':(.021,.067,.978,.919),'rog':(.013,.031,.982,.881)}
def lin(a): a=a.astype(np.float32)/255;return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
def srgb(a): a=np.clip(a,0,1);return np.where(a<=.0031308,a*12.92,1.055*a**(1/2.4)-.055)
def wtex(p,a,wrap=True):   # float32 linear RGB or 1 channel
    a=np.asarray(a,np.float32);a=a[...,None] if a.ndim==2 else a
    with open(p,'wb') as f: f.write(struct.pack('4i',a.shape[1],a.shape[0],a.shape[2],(1 if wrap else 0)|2));f.write(np.ascontiguousarray(a).tobytes())
class Mesh:
    def __init__(s): s.r=[]
    def tri(s,p,n,uv,m):  # arrays (N,3,3),(N,3,3),(N,3,2)
        N=len(p);s.r.append(np.concatenate([p.reshape(N,9),n.reshape(N,9),uv.reshape(N,6),np.full((N,1),m)],1).astype(np.float32))
    def grid(s,P,Nn,UV,m,closed=True): # rings (R,S,3) -> triangles
        R_,S=P.shape[:2];j=np.arange(S if closed else S-1);k=(j+1)%S
        for i in range(R_-1):
            for a in(((i,j),(i,k),(i+1,j)),((i,k),(i+1,k),(i+1,j))):
                s.tri(np.stack([P[q[0],q[1]] for q in a],1),np.stack([Nn[q[0],q[1]] for q in a],1),np.stack([UV[q[0],q[1]] for q in a],1),m)
    def fan(s,P,n,UV,m):
        c=P.mean(0);uc=UV.mean(0);S=len(P);j=np.arange(S);k=(j+1)%S
        s.tri(np.stack([np.repeat(c[None],S,0),P[j],P[k]],1),np.repeat(np.repeat(np.float32(n)[None,None],3,1),S,0),np.stack([np.repeat(uc[None],S,0),UV[j],UV[k]],1),m)
    def slab(s,x0,z0,x1,z1,yb,yt,rc,ft,fb,uvf,mt,ms,mb,seg=8,fs=4,bi=None):
        """rounded box; ft/fb = top/bottom edge radius; uvf(x,z)->uv; bi=extra inset at the bottom"""
        rc=min(rc,(x1-x0)/2-1e-6,(z1-z0)/2-1e-6);cs=[(x1-rc,z1-rc,0),(x0+rc,z1-rc,90),(x0+rc,z0+rc,180),(x1-rc,z0+rc,270)]
        d=[];c=[]
        for cx,cz,a in cs:
            t=np.radians(a+np.linspace(0,90,seg+1));d.append(np.stack([np.cos(t),np.sin(t)],1));c.append(np.repeat([[cx,cz]],seg+1,0))
        d=np.concatenate(d);c=np.concatenate(c)
        prof=[]
        for q in np.radians(np.linspace(90,0,fs+1)): prof.append((ft*(1-np.cos(q)),yt-ft*(1-np.sin(q)),np.cos(q),np.sin(q)))
        bx=bi if bi else fb
        for q in np.radians(np.linspace(0,-90,fs+1)): prof.append((bx*(1-np.cos(q)),yb+fb*(1+np.sin(q)),np.cos(q),np.sin(q)))
        P=[];N=[];U=[]
        for ins,y,nh,nv in prof:
            r=np.maximum(rc-ins,0);xz=c+d*r[...,None] if np.ndim(r) else c+d*(rc-ins)
            P.append(np.stack([xz[:,0],np.full(len(xz),y),xz[:,1]],1));N.append(np.stack([d[:,0]*nh,np.full(len(xz),nv),d[:,1]*nh],1));U.append(uvf(xz[:,0],xz[:,1]))
        P=np.array(P);N=np.array(N);U=np.array(U);s.grid(P,N,U,ms);s.fan(P[0],(0,1,0),U[0],mt);s.fan(P[-1],(0,-1,0),U[-1],mb)
    def save(s,p):
        a=np.concatenate(s.r)
        with open(p,'wb') as f: f.write(struct.pack('i',len(a)));f.write(a.tobytes())
        return len(a)
def snap(k):   # settle the screen rectangle on the strongest straight edges
    t=cv2.cvtColor(cv2.imread(T+k+'-lid.png'),cv2.COLOR_BGR2GRAY).astype(np.float32);H,W=t.shape;x0,y0,x1,y1=[a*b for a,b in zip(SCR[k],(W,H,W,H))]
    gx=np.abs(np.median(np.diff(cv2.GaussianBlur(t,(0,0),1),axis=1)[int(.15*H):int(.8*H)],0));gy=np.abs(np.median(np.diff(cv2.GaussianBlur(t,(0,0),1),axis=0)[:,int(.1*W):int(.9*W)],1))
    def f(g,c): a=int(c)-16;return max(0,a)+int(np.argmax(g[max(0,a):a+32]))+1
    r=(f(gx,x0),f(gy,y0),f(gx,x1),f(gy,y1));return r if k=='pen9' else (int(x0),int(y0),int(x1),int(y1))
def keyrects(k): return json.load(open(T+k+'-keys.json')) if os.path.exists(T+k+'-keys.json') else []
def laptop(k,base,mt):
    """textures + meshes for one product; returns dict with text for the scene file"""
    d=Q[k]['dim'];w,D=d[0]/1000,d[1]/1000;th={'gram':.0135,'book5':.0098,'pen9':.0120,'rog':.0205}[k];lt={'gram':.0046,'book5':.0042,'pen9':.0046,'rog':.0068}[k];rc={'gram':.0085,'book5':.0100,'pen9':.0125,'rog':.0050}[k]
    deck=lin(cv2.imread(T+k+'-deck.png')[...,::-1]);lid=lin(cv2.imread(T+k+'-lid.png')[...,::-1]);H,W=deck.shape[:2]
    l=deck@np.float32([.21,.72,.07]);b=cv2.GaussianBlur(np.log(l+.01),(0,0),170);deck=deck*np.exp(-.55*(b-np.median(b)))[...,None]*1.12
    m=.006;fr=deck[int(.86*H):int(.95*H),int(.1*W):int(.3*W)].reshape(-1,3);body=np.median(fr,0)
    # paint out the backdrop that shows at the rounded corners
    Y,X=np.mgrid[0:H,0:W];
    for t,hh in((deck,H),(lid,lid.shape[0])):
        yy,xx=np.mgrid[0:hh,0:W];r=int(rc/w*W*1.15);dx=np.maximum(0,np.maximum(r-xx,xx-(W-1-r)));dy=np.maximum(0,np.maximum(r-yy,yy-(hh-1-r)));o=np.hypot(dx,dy)>r*.93;t[o]=body if t is deck else np.median(lid[8:20,200:500].reshape(-1,3),0)
    wtex(f'{R}{k}-deck.tex',deck,False);wtex(f'{R}{k}-lid.tex',lid*.8,False)
    x0,y0,x1,y1=snap(k);s=lid[y0:y1,x0:x1];s=np.maximum(0,s-np.quantile(s,.01,axis=(0,1))*.9);g=s@np.float32([.3,.6,.1]);s=np.maximum(0,g[...,None]+(s-g[...,None])*1.12);s=s/np.quantile(s,.995)
    s=cv2.GaussianBlur(s,(0,0),.6);wtex(f'{R}{k}-scr.tex',np.minimum(s,1.3),False)
    uv=lambda x,z:np.stack([m+(1-2*m)*(x/w+.5),m+(1-2*m)*(z/D)],1)
    B=Mesh();gm=.0026 if k!='rog' else .004
    B.slab(-w/2,0,w/2,D,gm,gm+th,rc,.0011,th*.62,uv,mt['deck'],mt['side'],mt['dark'],bi=.0075)
    for fx in(-.42,.42):
        for fz in(.09,.9): B.slab(w*fx-.012,D*fz-.004,w*fx+.012,D*fz+.004,0,gm+.004,.003,.0005,.0008,uv,mt['dark'],mt['dark'],mt['dark'],seg=3,fs=1)
    for a,b_,c,e in keyrects(k): B.slab((a-.5)*w,b_*D,(c-.5)*w,e*D,gm+th-.0008,gm+th+.0007,.0011,.0003,.0002,uv,mt['key'],mt['key'],mt['key'],seg=2,fs=2)
    # ports on both sides
    for sx in(-1,1):
        for z,l_ in((.10,.009),(.155,.0135),(.215,.009)): B.slab(sx*(w/2-.0012)-.0014,D*z-l_/2+.012,sx*(w/2-.0012)+.0014,D*z+l_/2+.012,gm+th*.42,gm+th*.42+.0032,.0009,.0004,.0004,uv,mt['dark'],mt['dark'],mt['dark'],seg=2,fs=1)
    L=Mesh();uvl=lambda x,z:np.stack([m+(1-2*m)*(x/w+.5),1-m-(1-2*m)*(z/D)],1)
    L.slab(-w/2,0,w/2,D,0,lt,rc,.0012,.0007,uvl,mt['back'],mt['side'],mt['lid'])
    hw=w*.36;L.slab(-hw,-.004,hw,.004,-.0015,lt-.0012,.0025,.001,.001,uvl,mt['side'],mt['side'],mt['side'],seg=3,fs=2)
    nb=B.save(f'{R}{k}-base.msh');nl=L.save(f'{R}{k}-lid.msh')
    lh=lid.shape[0];sc=dict(cx=((x0+x1)/2/W-.5)*w,cz=(1-(y0+y1)/2/lh)*D,hx=(x1-x0)/2/W*w,hz=(y1-y0)/2/lh*D)
    return dict(k=k,w=w,D=D,top=gm+th,lt=lt,body=body,scr=sc,tris=(nb,nl))
def mat4(pos,yaw,scale=1.):
    c,s=np.cos(yaw),np.sin(yaw);M=np.eye(4);M[:3,:3]=np.float32([[c,0,s],[0,1,0],[-s,0,c]])*scale;M[:3,3]=pos;return M
def lidm(L,phi):
    a=np.radians(phi);c,s=np.cos(a),np.sin(a);M=np.eye(4);M[1,1]=c;M[1,2]=s;M[2,1]=-s;M[2,2]=c;M[1,3]=L['top']+.0004;M[2,3]=.004;return M
def inst(i,M): return f'inst {i} '+' '.join('%.7g'%v for v in M[:3].reshape(-1))+'\n'
def v3(a): return '%.6g %.6g %.6g'%tuple(a)
def screen(L,M,tex,e,vis=1):
    s=L['scr'];c=M@np.float32([s['cx'],-.00025,s['cz'],1]);u=M[:3,:3]@np.float32([s['hx'],0,0]);v=M[:3,:3]@np.float32([0,0,s['hz']]);return f'light {v3(c[:3])} {v3(u)} {v3(v)} {v3(e)} {tex} {vis}\n'
def light(c,u,v,e,vis=0,tex=-1): return f'light {v3(c)} {v3(u)} {v3(v)} {v3(e)} {tex} {vis}\n'
def mat(alb,rough,metal=0,f0=.04,em=(0,0,0),tex=-1,etex=-1,btex=-1,bump=0,kind=0,p0=0,p1=0): return f'mat {v3(alb)} {rough} {metal} {f0} {v3(em)} {tex} {etex} {btex} {bump} {kind} {p0} {p1}\n'
def noise(n,oct0,octs,seed,gain=.5):
    g=np.random.default_rng(seed);o=np.zeros((n,n),np.float32);a=1.
    for i in range(octs):
        f=min(n,oct0*2**i);r=g.random((f,f),np.float32);r=np.pad(r,3,mode='wrap');z=cv2.resize(r,None,fx=n/f,fy=n/f,interpolation=cv2.INTER_CUBIC);p=int(round(3*n/f));o+=a*(z[p:p+n,p:p+n]-.5);a*=gain
    return o
def readout(p):
    with open(p,'rb') as f: w,h=struct.unpack('2i',f.read(8));return np.frombuffer(f.read(),np.float32).reshape(h,w,4)
