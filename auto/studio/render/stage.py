import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+('/render' if os.path.isdir(os.path.dirname(os.path.abspath(__file__))+'/render') else ''))
from lib import *
# shared textures: asphalt grain, puddles, night backdrop
def disc(img,r):
    k=2*int(np.ceil(r))+1;y,x=np.mgrid[:k,:k]-k//2;d=np.hypot(x,y);m=np.clip(r+.5-d,0,1)*(.75+.25*(d/r)**2);m/=m.sum();return cv2.filter2D(img,-1,m.astype(np.float32),borderType=cv2.BORDER_WRAP if False else cv2.BORDER_REFLECT)
def backdrop(path,seed=3,neon=1.,W=8192,H=1536,lo=-.05,hi=.80):
    a=lin(cv2.imread(ROOT+'photo/night.webp')[...,::-1]);a=a[90:560];l=a.max(-1,keepdims=True);a=a*(1+26*np.clip(l,0,1)**2.2)
    ppr=W/(2*np.pi);strip=[]
    h=int(.36*ppr);b=cv2.resize(a,(int(a.shape[1]*h/a.shape[0]*1.25),h),interpolation=cv2.INTER_AREA);n=int(np.ceil(W/b.shape[1]/2))*2
    s=np.concatenate([b if i%2==0 else b[:,::-1] for i in range(n)],1);s=cv2.resize(s,(W,h),interpolation=cv2.INTER_AREA)
    E=np.zeros((H,W,3),np.float32);y0=int((hi-.30)/(hi-lo)*H);y1=min(H,y0+h);f=np.clip(np.arange(y1-y0)/ (h*.35),0,1)[:,None,None];E[y0:y1]=s[:y1-y0]*f*np.float32((.13,.19,.24))
    g=np.random.default_rng(seed);P=np.zeros_like(E)      # street lamps and windows as points, blurred into discs
    for _ in range(300):
        x=g.integers(0,W);y=int(np.clip((hi-abs(g.normal(.02,.09)))/(hi-lo),0,.999)*H);c=[(1.,.42,.12),(1.,.62,.30),(.15,.75,.95),(.75,.9,1.),(1.,.12,.10)][g.choice(5,p=[.34,.2,.26,.12,.08])];P[y,x]+=np.float32(c)*g.uniform(60,640)
    E=disc(E,27)+disc(P,27)
    Nn=np.zeros_like(E)
    def px(az,el): return (az/(2*np.pi)+.5)*W,(hi-el)/(hi-lo)*H
    def ln(a0,e0,a1,e1,c,t=5):
        p,q=px(a0,e0),px(a1,e1);m=np.zeros((H,W),np.float32);cv2.line(m,(int(p[0]*16),int(p[1]*16)),(int(q[0]*16),int(q[1]*16)),1.,t,cv2.LINE_AA,4);Nn[:]+=m[...,None]*np.float32(c)
    te=np.float32((.05,.85,1.))*9*neon
    ln(-.62,.155,.95,.50,te,8)
    for a_,e_ in((-.42,.199),(-.05,.281),(.24,.345),(.50,.402),(.78,.462)): ln(a_,.0,a_,e_,te*.8,7)
    ln(-1.5,.12,-.72,.10,np.float32((1.,.33,.07))*7*neon,6);ln(1.25,.30,2.3,.16,np.float32((1.,.30,.06))*5*neon,6);ln(-2.6,.34,-1.7,.22,te*.7,6)
    Nn=disc(Nn,8.5);glow=cv2.resize(cv2.GaussianBlur(cv2.resize(Nn,(W//8,H//8),interpolation=cv2.INTER_AREA),(0,0),10),(W,H))
    E=cv2.GaussianBlur(E+Nn,(0,0),2.2)+glow*.30;E+=np.float32((.006,.012,.018))*np.exp(-np.linspace(0,1,H)[::-1]*2.2)[:,None,None]
    wtex(path,E);return E
def backdropA(path,W=4096,H=768,lo=-.05,hi=.80):
    a=lin(cv2.imread(ROOT+'photo/night.webp')[...,::-1])[60:560];l=a.max(-1,keepdims=True);a=a*(1+14*np.clip(l,0,1)**2)
    h=int(.30/(hi-lo)*H);b=cv2.resize(a,(1024,h),interpolation=cv2.INTER_AREA);s=np.concatenate([b,b[:,::-1]]*2,1);E=np.zeros((H,W,3),np.float32);y0=int((hi-.245)/(hi-lo)*H);y1=min(H,y0+h);f=np.clip(np.arange(y1-y0)/(h*.45),0,1)[:,None,None]**1.3;E[y0:y1]=s[:y1-y0]*f;wtex(path,disc(E,3.0))
if __name__=='__main__':
    backdropA(R+'envA.tex')
    wtex(R+'grain.tex',np.clip(noise(1024,96,4,5,.62)*.62+.5,0,1));wtex(R+'pud.tex',np.clip(noise(1024,5,6,11,.52)*.62+.5,0,1))
    E=backdrop(R+'env.tex');cv2.imwrite(ROOT+'out/env.jpg',cv2.resize((srgb(1-np.exp(-E*1.2))*255)[...,::-1].astype(np.uint8),(2048,384),interpolation=cv2.INTER_AREA))
