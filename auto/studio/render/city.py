from lib import *
import sys,subprocess
S=64.;rng=np.random.default_rng(49)
def spline(P,n=1400):
    P=np.float64(P);P=np.concatenate([[2*P[0]-P[1]],P,[2*P[-1]-P[-2]]]);o=[]
    for i in range(1,len(P)-2):
        t=np.linspace(0,1,n//(len(P)-3),endpoint=False)[:,None];a,b,c,d=P[i-1:i+3];o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return np.concatenate(o)
def off(p,d): t=np.gradient(p,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True);return p+np.stack([-t[:,1],t[:,0]],1)*d
MAIN=spline([(-34,27),(-14,17.5),(3,11.5),(9.2,3.5),(6.5,-5),(1.5,-12),(-1.5,-20),(.5,-33)])
WEB=[spline(q) for q in([(6,34),(9,22),(15,13),(24,7),(34,5)],[(12,34),(13.5,23),(19,15),(27,11),(34,10)],[(-34,8),(-22,6),(-15,-1),(-13,-10),(-7,-16),(-1.4,-19)],[(-34,11.5),(-21,9),(-13,1.5),(-10.5,-8),(-5.5,-14.5),(0,-17)],[(9,3),(16,-3),(25,-5),(34,-10)],[(0,34),(3,24),(4,16),(3.4,11.4)])]
def build():
    N1,N2,N3=6144,4096,2048
    def px(p,N): return np.round((p/S+.5)*N*16).astype(np.int32)
    A=np.full((N1,N1),0,np.uint8);M=np.zeros((N2,N2,3),np.uint8);arc=np.zeros((N3,N3),np.float32);lane=np.zeros((N3,N3),np.float32);hit=np.zeros((N3,N3),np.uint8)
    # fine copper routing: bundles that run straight, then turn 45 degrees
    for _ in range(620):
        p=rng.uniform(-31,31,2);k=rng.integers(2,9);d=rng.integers(0,8);w=rng.choice([.05,.05,.07,.10]);gap=w*2.2;pts=[p.copy()]
        for _ in range(rng.integers(2,6)): p=p+np.float64([np.cos(d*np.pi/4),np.sin(d*np.pi/4)])*rng.uniform(1.2,7);pts.append(p.copy());d=(d+rng.choice([-1,1]))%8
        base=np.array(pts)
        for i in range(k):
            q=np.array([base[j]+ (lambda a:np.float64([-a[1],a[0]]))(((base[min(j+1,len(base)-1)]-base[max(j-1,0)])/ (np.linalg.norm(base[min(j+1,len(base)-1)]-base[max(j-1,0)])+1e-6)))*gap*i for j in range(len(base))])
            cv2.polylines(A,[px(q,N1)],False,112,max(1,int(w/S*N1)),cv2.LINE_AA,4)
            for e in(q[0],q[-1]): cv2.circle(A,tuple(px(e,N1)),int(.085/S*N1*16),190,-1,cv2.LINE_AA,4)
    for _ in range(5200): c=rng.uniform(-31,31,2);cv2.circle(A,tuple(px(c,N1)),int(rng.uniform(.03,.06)/S*N1*16),int(rng.choice([150,200])),-1,cv2.LINE_AA,4)
    F=cv2.FONT_HERSHEY_SIMPLEX
    for _ in range(900): c=px(rng.uniform(-31,31,2),N1)//16;cv2.putText(A,rng.choice(['C','R','U','L','Q'])+str(rng.integers(10,999)),tuple(int(v) for v in c),F,.32,225,1,cv2.LINE_AA)
    # the highway: a band of parallel traces
    cv2.polylines(A,[px(MAIN,N1)],False,18,int(3.7/S*N1),cv2.LINE_AA,4)
    def tr(p,ch,w,ln):
        cv2.polylines(M,[px(p,N2)],False,tuple(255 if i==ch else 0 for i in range(3)),max(1,int(round(w/S*N2))),cv2.LINE_AA,4)
        s=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]);q=(p/S+.5)*N3
        for i in range(0,len(p)-1):
            a=tuple(int(v) for v in np.round(q[i]));b=tuple(int(v) for v in np.round(q[i+1]));cv2.line(arc,a,b,float(s[i]/100+.001),1);cv2.line(lane,a,b,float(ln),1);cv2.line(hit,a,b,255,1)
    for i in range(5): tr(off(MAIN,-.28-.33*i),0,.115,(i+.5)/16)
    for i in range(5): tr(off(MAIN,.28+.33*i),1,.105,(i+5.5)/16)
    for j,p in enumerate(WEB):
        for i in range(3): tr(off(p,(i-1)*.36),2,.10,(10.5+(j*3+i)%6)/16)
    A=np.maximum(A,cv2.resize(M.max(-1),(N1,N1))//3)
    _,lab=cv2.distanceTransformWithLabels(255-hit,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);ys,xs=np.nonzero(hit);lut=np.zeros(lab.max()+1,np.int64);lut[lab[ys,xs]]=ys*N3+xs;ix=lut[lab];arc=arc.reshape(-1)[ix];lane=lane.reshape(-1)[ix]
    Mf=M.astype(np.float32)/255;g=cv2.resize(Mf,(1024,1024),interpolation=cv2.INTER_AREA);col=np.float32([[.62,.9,1.05],[1.15,.055,.035],[1.05,.27,.035]]);g=g@np.float32(np.diag([1.25,.85,1.05]))@col;G=cv2.GaussianBlur(g,(0,0),5)*3.2+cv2.GaussianBlur(g,(0,0),18)*5
    wtex(R+'pA.tex',A.astype(np.float32)/255,True);wtex(R+'pM.tex',Mf,True);wtex(R+'pS.tex',np.stack([arc,lane,lane*0],-1),True);wtex(R+'pG.tex',G,True)
    st=np.zeros((16*16,2048),np.float32)     # one row per lane: long streaks with a sharp head
    for l in range(16):
        r=np.zeros(2048,np.float32)
        for _ in range(9):
            h=rng.integers(0,2048);L=int(rng.uniform(60,260));a=rng.uniform(.35,1.);x=np.arange(L);r[(h-x)%2048]+=a*(1-x/L)**1.6
        st[l*16:(l+1)*16]=np.minimum(r,1.3)
    wtex(R+'pW.tex',st)
    # towers and parts. materials: 0 board 1 epoxy 2 metal 3 windows 4 ceramic 5 marked top 6 gold 7 led
    B=Mesh();u0=lambda x,z:np.stack([x*0,z*0],1)
    near=lambda p,c:np.min(np.hypot(c[::12,0]-p[0],c[::12,1]-p[1]))
    curves=[MAIN]+WEB;occ=[]
    def free(p,r):
        if near(p,MAIN)<2.1+r or min(near(p,w) for w in WEB)<.7+r: return False
        return all(max(abs(p[0]-q[0]),abs(p[1]-q[1]))>r+q[2]+.06 for q in occ)
    def box(p,w,d,h,mt,ms,rc=.03,tile=None,y=0):
        def uv(x,z): return np.stack([x,z],1)
        if tile is None: B.slab(p[0]-w/2,p[1]-d/2,p[0]+w/2,p[1]+d/2,y,y+h,rc,min(.03,h*.2),.005,uv,mt,ms,ms,seg=1,fs=1)
        else:           # four window walls and a roof
            x0,x1,z0,z1=p[0]-w/2,p[0]+w/2,p[1]-d/2,p[1]+d/2;k=1/5.2;o=rng.uniform(0,1,2)
            for a,b,nn in(((x0,z1),(x1,z1),(0,0,1)),((x1,z1),(x1,z0),(1,0,0)),((x1,z0),(x0,z0),(0,0,-1)),((x0,z0),(x0,z1),(-1,0,0))):
                L=np.hypot(b[0]-a[0],b[1]-a[1]);P=np.float32([[a[0],y,a[1]],[b[0],y,b[1]],[b[0],y+h,b[1]],[a[0],y+h,a[1]]]);U=np.float32([[0,0],[L*k,0],[L*k,h*k],[0,h*k]])+o.astype(np.float32);o=o+.37
                B.tri(np.stack([P[[0,1,2]],P[[0,2,3]]]),np.tile(np.float32(nn),(2,3,1)),np.stack([U[[0,1,2]],U[[0,2,3]]]),ms)
            P=np.float32([[x0,y+h,z1],[x1,y+h,z1],[x1,y+h,z0],[x0,y+h,z0]]);B.tri(np.stack([P[[0,1,2]],P[[0,2,3]]]),np.tile(np.float32([0,1,0]),(2,3,1)),np.zeros((2,3,2),np.float32),mt)
    def cyl(p,r,h,mt,ms,y=0): B.slab(p[0]-r,p[1]-r,p[0]+r,p[1]+r,y,y+h,r,.04,.01,u0,mt,ms,ms,seg=6,fs=2)
    n=0
    for _ in range(9000):                    # downtown
        a=rng.normal(0,1,2)*[8.5,5.2]+[4.5,-23.5] if rng.random()<.62 else np.float64([rng.uniform(-31,31),rng.uniform(-31.5,-24)]);w,d=rng.uniform(.35,1.15,2)
        if abs(a[0])>31 or a[1]<-31.6 or a[1]>-11: continue
        if not free(a,max(w,d)/2): continue
        c=np.exp(-((a[0]-5)/7)**2-((a[1]+24)/6)**2);h=rng.uniform(.5,1.6)+c*rng.gamma(2.4,1.25);h=min(h,8.2);occ.append((a[0],a[1],max(w,d)/2));box(a,w,d,h,2 if rng.random()<.3 else 1,3,tile=1);n+=1
        if h>3 and rng.random()<.6: box(a,w*.62,d*.62,h*.22,1,3,tile=1,y=h)
        if h>4.4: cyl(a,.035,h*.30,2,2,y=h*1.2)
        if n>620: break
    cyl((3.1,-22.4),.42,7.2,2,3);cyl((3.1,-22.4),.20,2.6,2,2,y=7.2);cyl((3.1,-22.4),.05,2.6,7,7,y=9.8)    # the landmark spire
    def chip(p,w,d,h,pins):
        occ.append((p[0],p[1],max(w,d)/2+.28));box(p,w,d,h,5,1,.04,y=.05);pit=.17
        for s in(-1,1):
            for q in np.arange(-w/2+.15,w/2-.1,pit): box((p[0]+q,p[1]+s*(d/2+.13)),.07,.30,.09,6,6,.01)
            if pins>2:
                for q in np.arange(-d/2+.15,d/2-.1,pit): box((p[0]+s*(w/2+.13),p[1]+q),.30,.07,.09,6,6,.01)
    for _ in range(2600):
        a=rng.uniform(-30,30,2);
        if a[1]<-14 and abs(a[0]-4)<14: continue
        if a[0]<4 and a[0]>-20 and -9<a[1]<9 and rng.random()<.86: continue      # the dark water
        w,d=rng.uniform(.9,2.9,2)
        if free(a,max(w,d)/2+.28): chip(a,w,d,rng.uniform(.18,.42),4 if rng.random()<.6 else 2)
        if len(occ)>n+95: break
    for _ in range(9000):
        a=rng.uniform(-30,30,2);t=rng.random()
        if a[0]<3 and a[0]>-19 and -8<a[1]<8 and rng.random()<.93: continue
        if t<.62:
            w,d=(.34,.17) if rng.random()<.5 else(.17,.34)
            if not free(a,.18): continue
            occ.append((a[0],a[1],.17));box(a,w,d,.15,4,4,.01);e=.09
            for s in(-1,1): box((a[0]+(s*w/2 if w>d else 0),a[1]+(s*d/2 if d>w else 0)),e if w>d else d+.01,e if d>w else w+.01,.16,2,2,.01)
        elif t<.80:
            r=rng.uniform(.28,.62)
            if not free(a,r): continue
            occ.append((a[0],a[1],r));cyl(a,r,rng.uniform(.6,1.7),2,2 if rng.random()<.5 else 1)
        elif t<.93:
            w=rng.uniform(.6,1.3)
            if not free(a,w/2): continue
            occ.append((a[0],a[1],w/2));box(a,w,w,w*.55,4,4,.12)
        else:
            if not free(a,.1): continue
            occ.append((a[0],a[1],.1));box(a,.14,.09,.07,7,7,.01)
        if len(occ)>n+2300: break
    print('parts',n,len(occ),B.save(R+'city.msh'))
    F=Mesh();a=S/2;F.tri(np.float32([[[-a,0,-a],[-a,0,a],[a,0,a]],[[-a,0,-a],[a,0,a],[a,0,-a]]]),np.tile(np.float32([0,1,0]),(2,3,1)),np.zeros((2,3,2),np.float32),0);F.save(R+'board.msh')
    W=np.zeros((1024,1024,3),np.float32);k=16        # lit windows
    for y in range(0,1024,k):
        t=rng.choice(3,p=[.55,.25,.20]);dens=rng.choice([.03,.08,.16,.30,.55],p=[.34,.30,.22,.10,.04])
        for x in range(0,1024,k):
            if rng.random()<dens: c=[(.35,.72,1.),(1.,.62,.26),(.80,.93,1.)][t if rng.random()<.8 else rng.integers(3)];W[y+4:y+12,x+3:x+14]=np.float32(c)*rng.uniform(.25,1.)**1.5
    wtex(R+'win.tex',W)
if __name__=='__main__': build()
