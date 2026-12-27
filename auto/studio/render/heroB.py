import sys,subprocess;from lib import *
def ez(a,b,t): t=np.clip((t-a)/(b-a),0,1);return t*t*t*(t*(6*t-15)+10)
def lp(a,b,t): return a+(b-a)*t
MT=['deck','side','dark','back','lid','floor','key'];mt={k:i for i,k in enumerate(MT)}
def head(P,W,H,spp,bounces=4,floor=True,envmul=(.60,.60,.62),prods=('book5',)):
    s=f'size {W} {H} {spp}\nbounces {bounces}\ntex {R}grain.tex\ntex {R}pud.tex\ngrain 0\npud 1\n';ti=2
    F=Mesh();a=30.;F.tri(np.float32([[[-a,0,-a],[-a,0,a],[a,0,a]],[[-a,0,-a],[a,0,a],[a,0,-a]]]),np.tile(np.float32([0,1,0]),(2,3,1)),np.zeros((2,3,2),np.float32),5);F.save(R+'floor.msh')
    s+=f'mesh {R}floor.msh\n';out={};mats=''
    base=0
    for k in prods:
        m={q:base+i for q,i in mt.items()};L=laptop(k,None,m);b=L['body'];met={'book5':.55,'gram':.12,'pen9':.5,'rog':.05}[k];ro={'book5':.30,'gram':.36,'pen9':.30,'rog':.42}[k]
        s+=f'tex {R}{k}-deck.tex\ntex {R}{k}-lid.tex\ntex {R}{k}-scr.tex\n'
        c=np.clip(b*1.25,0,.8)
        mats+=mat((1.1,)*3,ro,met,.045,tex=ti)+mat(c,.24,.85,.05)+mat((.012,)*3,.4)+mat(c,ro,met,.05)+mat((1,)*3,.10,0,.045,tex=ti+1)+mat((.020,.022,.025),.40,0,.045,bump=.0030,kind=1,p0=1.15,p1=4.6)+mat((1.0,)*3,.42,0,.045,tex=ti)
        L['scrtex']=ti+2;L['mesh']=(len(out)*2+1,len(out)*2+2);s+=f'mesh {R}{k}-base.msh\nmesh {R}{k}-lid.msh\n';out[k]=L;ti+=3;base+=len(MT)
    s+=mats+f'env {R}env.tex {v3(envmul)} -.05 .80\nzen .003 .005 .009\n';return s,out
def shot(L,t,port):
    """hero film: the lid opens and the screen lights the wet street while the camera swings round"""
    op=ez(.03,.54,t);phi=lp(1.2,112,op);on=ez(.05,.30,t);yaw=np.radians(lp(-46,24,ez(-.12,1.10,t)));s='clear\n'
    M=mat4((0,0,-.115),0);s+=inst(0,np.eye(4))+inst(L['mesh'][0],M);Ml=M@lidm(L,phi);s+=inst(L['mesh'][1],Ml)
    fl=1+.05*np.sin(t*70)*(on<.98)
    s+=screen(L,Ml,L['scrtex'],np.float32((1,1.02,1.08))*(1.75*on*fl+.004))
    sw=lp(-1.,1.,ez(.0,1.,t))
    s+=light((-.1+sw*.25,1.15,-.55),(.85,0,0),(0,.09,.05),np.float32((.62,.9,1.0))*5.2,4)          # overhead strip, runs along the metal
    s+=light((.15,.62,-1.05),(.75,0,0),(0,.05,.05),np.float32((.16,.72,.95))*6,4)                  # back rim
    s+=light((1.05,.40,-.75),(.0,.40,0),(-.010,0,-.013),np.float32((.04,.85,1.))*46,4)                 # teal side neon
    s+=light((-1.35,.30,-.35),(0,.26,0),(-.03,0,.12),np.float32((1.,.30,.05))*19)               # orange kicker
    d=lp(1.10,.86,ez(0,1,t));h=lp(.135,.150,ez(.05,.95,t));tgt=np.float32((0,lp(.050,.112,op),-.01));f=22.;sx,sy=-.125,.035
    if port: f=44.;sx,sy=0,-.13;h+=.03
    eye=tgt+np.float32((np.sin(yaw)*d,h,np.cos(yaw)*d))
    fc=d*1.0-.02;s+=f'time {t*6}\ncam {v3(eye)} {v3(tgt)} {f} {fc} .0042 {sx} {sy}\n';return s
if __name__=='__main__':
    W,H,spp=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]);port=H>W;s,O=head(None,W,H,spp);print(O['book5']['tris'],O['book5']['scr'])
    for i,t in enumerate(map(float,sys.argv[4].split(','))): s+=shot(O['book5'],t,port)+f'fog .006 .013 .017 .10 .30\nwet .62\nrender {ROOT}out/b{i}.bin\n'
    open(R+'b.txt','w').write(s);subprocess.run([R+'pt',R+'b.txt'],check=True)
    I=[]
    for i,_ in enumerate(sys.argv[4].split(',')):
        a=readout(f'{ROOT}out/b{i}.bin')[...,:3].copy();g=cv2.resize(cv2.GaussianBlur(cv2.resize(a,(W//4,H//4),interpolation=cv2.INTER_AREA),(0,0),9),(W,H));a=a+g*.12;a=a*1.30;x=(a*(2.51*a+.03))/(a*(2.43*a+.59)+.14);I.append((srgb(x)*255).astype(np.uint8)[...,::-1])
    cv2.imwrite(ROOT+'out/b.jpg',np.vstack(I) if W>H else np.hstack(I))
