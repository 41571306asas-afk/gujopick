import sys,subprocess,os;from lib import *
from heroB import ez,lp
SW,SH=960,540
def base_screen():
    with open(R+'gram-scr.tex','rb') as f: w,h,c,_=struct.unpack('4i',f.read(16));a=np.frombuffer(f.read(),np.float32).reshape(h,w,c)
    return cv2.resize(a,(SW,SH),interpolation=cv2.INTER_AREA)
def panel(t,B):
    """display check: the real desktop photo, then full red, green, blue, white, a line grid, and back"""
    Y,X=np.mgrid[0:SH,0:SW].astype(np.float32);x=X/SW;y=Y/SH
    def full(c): return np.ones((SH,SW,3),np.float32)*np.float32(c)
    g=full((.015,.02,.024));m=((X%60<1.6)|(Y%60<1.6));g[m]=np.float32((.10,.62,.74));r=np.hypot((X-SW/2),(Y-SH/2));
    for q in(90,180,260): g[np.abs(r-q)<1.4]=np.float32((.95,.30,.06))
    s=3.80*ez(.05,.93,t);U=x+s;out=np.empty((SH,SW,3),np.float32);bands=[(1.0,B),(.45,(.92,.018,.012)),(.45,(.02,.62,.07)),(.45,(.02,.07,.95)),(.45,(.70,.75,.80)),(.90,g),(9,B)];a=0
    for w,c in bands:
        m=(U>=a)&(U<a+w);out[m]=c[m] if isinstance(c,np.ndarray) else np.float32(c);e=np.exp(-((U-a)/.004)**2)[...,None]*(a>0);out+=e*np.float32((.7,.85,.9));a+=w
    return out
def head(W,H,spp,bounces=4):
    s=f'size {W} {H} {spp}\nbounces {bounces}\ntex {R}gram-deck.tex\ntex {R}gram-lid.tex\ntex {R}gram-scr.tex\nenv {R}env.tex .05 .055 .065 -.05 .80\nzen .002 .003 .005\n'
    m={k:i for i,k in enumerate(('deck','side','dark','back','lid','desk','key'))};L=laptop('gram',None,m);c=np.clip(L['body']*1.25,0,.8)
    s+=mat((1.5,)*3,.36,.10,.045,tex=0)+mat(c,.26,.8,.05)+mat((.012,)*3,.4)+mat(c,.36,.1,.05)+mat((1.1,)*3,.09,0,.045,tex=1)+mat((.010,.011,.013),.20,0,.045)+mat((1.9,)*3,.38,0,.045,tex=0)
    F=Mesh();a=4.;F.tri(np.float32([[[-a,0,-a],[-a,0,a],[a,0,a]],[[-a,0,-a],[a,0,a],[a,0,-a]]]),np.tile(np.float32([0,1,0]),(2,3,1)),np.zeros((2,3,2),np.float32),5);F.save(R+'desk.msh')
    return s+f'mesh {R}desk.msh\nmesh {R}gram-base.msh\nmesh {R}gram-lid.msh\n',L
def shot(L,t,port,B,i):
    p=f'{R}scr/{"p" if port else "l"}{i}.tex';os.makedirs(R+'scr',exist_ok=True);wtex(p,panel(t,B),False)
    e=ez(-.10,1.05,t);M=mat4((0,0,0),0);Ml=M@lidm(L,113);s=f'retex 2 {p}\nclear\n'+inst(0,np.eye(4))+inst(1,M)+inst(2,Ml)+screen(L,Ml,2,np.float32((1,1.02,1.06))*1.25)
    s+=light((.55,.34,-.10),(0,.20,0),(-.02,0,-.16),np.float32((.04,.8,1.))*.9)+light((-.62,.26,.10),(0,.16,0),(-.02,0,.14),np.float32((1.,.30,.05))*2.6)+light((0,.95,.30),(.55,0,0),(0,-.02,.06),np.float32((.75,.88,1.))*5.0)
    eye=lp(np.float32((-.190,.112,.330)),np.float32((-.030,.270,.500)),e);tgt=lp(np.float32((.020,.040,.075)),np.float32((-.030,.066,.040)),e);f=lp(36.,38.,e);fd=lp(.235,.47,e);sx=lp(0,-.0,e)
    if port: eye=lp(np.float32((-.150,.115,.360)),np.float32((0,.330,.560)),e);tgt=lp(np.float32((.0,.040,.05)),np.float32((0,.052,.055)),e);f=lp(54,56.,e);fd=lp(.30,.52,e)
    s+=f'cam {v3(eye)} {v3(tgt)} {f} {fd} {lp(.0019,.0012,e)} {sx} 0\n';return s
if __name__=='__main__':
    W,H,spp=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]);port=H>W;ts=sys.argv[4].split(',');s,L=head(W,H,spp);B=base_screen()
    for i,t in enumerate(map(float,ts)): s+=shot(L,t,port,B,900+i)+f'render {ROOT}out/c{i}.bin\n'
    open(R+'c.txt','w').write(s);subprocess.run([R+'pt',R+'c.txt'],check=True);I=[]
    for i,_ in enumerate(ts):
        a=readout(f'{ROOT}out/c{i}.bin')[...,:3].copy();q=cv2.resize(a,(W//4,H//4),interpolation=cv2.INTER_AREA);g=cv2.resize(cv2.GaussianBlur(q,(0,0),2.5)*.5+cv2.GaussianBlur(q,(0,0),12)*.5,(W,H));a=(a+g*.22)*1.3;x=(a*(2.51*a+.03))/(a*(2.43*a+.59)+.14);I.append((srgb(x)*255).astype(np.uint8)[...,::-1])
    cv2.imwrite(ROOT+'out/c.jpg',np.vstack(I) if W>H else np.hstack(I))
