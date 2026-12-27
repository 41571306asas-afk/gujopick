"""python3 film.py A|B|C l|p first count total  -> renders frames, finishes them and stores jpg"""
import sys,os,subprocess,importlib;from lib import *
K,o=sys.argv[1],sys.argv[2];port=o=='p';N=int(sys.argv[3]);step=int(sys.argv[4]) if len(sys.argv)>4 else 1
W,H=(810,1440) if port else (1440,810);O=f'{R}f/{K}{o}/';os.makedirs(O,exist_ok=True)
m=importlib.import_module('hero'+K);spp={'A':9,'B':18,'C':18}[K]
if K=='A': s=m.head(W,H,spp);sh=lambda t,i:m.shot(t,port)
if K=='B': s,L=m.head(None,W,H,spp);sh=lambda t,i:m.shot(L['book5'],t,port)+'fog .006 .013 .017 .10 .30\nwet .62\n'
if K=='C': s,L=m.head(W,H,spp);B=m.base_screen();sh=lambda t,i:m.shot(L,t,port,B,i)
ids=[i for i in range(0,N,step) if not os.path.exists(f'{O}{i:03d}.jpg')]
g=np.random.default_rng(1);sm=[noise(512,4,5,s_) for s_ in(21,22)]
def finish(i):
    p=f'{O}{i}.bin';a=readout(p);z=a[...,3];a=a[...,:3].copy();t=i/(N-1)
    if K=='B':     # drifting steam behind the product
        Y,X=np.mgrid[0:H,0:W].astype(np.float32);u=(X/H*300+t*150)%512;v=(Y/H*300+t*60)%512;n1=cv2.remap(sm[0],u,v,1,borderMode=cv2.BORDER_WRAP);n2=cv2.remap(sm[1],(X/H*520-t*210)%512,(Y/H*430+t*120)%512,1,borderMode=cv2.BORDER_WRAP)
        k=np.clip((n1*.8+n2*.5)+.12,0,1)**1.3;hz=np.exp(-((Y/H-(.27 if port else .30))/(.10 if port else .16))**2);beh=np.clip((1/1.02-z)*9+.0,0,1);a+=(k*hz*beh)[...,None]*np.float32((.030,.095,.115))*1.15
    q=cv2.resize(a,(W//4,H//4),interpolation=cv2.INTER_AREA);b=cv2.resize(cv2.GaussianBlur(q,(0,0),H/360)*.45+cv2.GaussianBlur(q,(0,0),H/70)*.35+cv2.GaussianBlur(q,(0,0),H/28)*.20,(W,H),interpolation=cv2.INTER_CUBIC)
    a=(a+b*{'A':.30,'B':.16,'C':.20}[K])*{'A':1.22,'B':1.25,'C':1.25}[K]
    x=(a*(2.51*a+.03))/(a*(2.43*a+.59)+.14);x=np.clip(srgb(x),0,1);l=x@np.float32((.3,.6,.1));x=np.clip(l[...,None]+(x-l[...,None])*1.06,0,1);x=x*x*(3-2*x)*.22+x*.78
    D=(1080,1920) if port else (1920,1080);y=cv2.resize((x*255).astype(np.float32),D,interpolation=cv2.INTER_LANCZOS4);y=y+(y-cv2.GaussianBlur(y,(0,0),1.3))*.35;y+=np.random.default_rng(i).normal(0,.7,y.shape[:2]).astype(np.float32)[...,None];cv2.imwrite(f'{O}{i:03d}.jpg',y.clip(0,255).astype(np.uint8)[...,::-1],[1,96]);os.remove(p)
P=subprocess.Popen(['nice','-n','5',R+'pt','/dev/stdin'],stdin=subprocess.PIPE,stderr=subprocess.PIPE,text=True);P.stdin.write(s);
for n,i in enumerate(ids): P.stdin.write(sh(i/(N-1),i)+f'render {O}{i}.bin\n')
P.stdin.close()
for l in P.stderr:
    if '.bin' in l: finish(int(l.split('/')[-1].split('.')[0]));print(l.strip()[-22:],flush=True)
