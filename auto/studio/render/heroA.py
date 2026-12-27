import sys,subprocess;from lib import *
from heroB import ez,lp
def head(W,H,spp,bounces=2):
    s=f'size {W} {H} {spp}\nbounces {bounces}\n'+''.join(f'tex {R}{n}.tex\n' for n in('pA','pM','pS','pG','pW','win'))+f'env {R}envA.tex .10 .14 .18 -.05 .80\nboard 0 1 2 3 4 64\nmesh {R}board.msh\nmesh {R}city.msh\n'
    s+=mat((0,)*3,.2,0,.045,bump=.35,kind=2,p0=1.7,p1=1.9)+mat((.012,.013,.016),.34,0,.045)+mat((.62,.64,.66),.26,1)+mat((.020,.026,.036),.22,0,.05,em=(1.9,)*3,etex=5)+mat((.20,.145,.10),.38,0,.045)+mat((.018,.019,.022),.42,0,.045)+mat((.95,.62,.28),.24,1)+mat((0,)*3,.4,em=(6,1.6,.4))
    return s
def shot(t,port):
    e=ez(-.10,1.12,t);s='clear\n'+inst(0,np.diag([14.,1,14,1]))+''.join(inst(1,mat4((x,0,z),0)) for x,z in((0,0),(-64,0),(64,0),(-64,-64),(0,-64),(64,-64),(0,-128)))
    s+=light((-26,30,-30),(16,0,0),(0,7,10),np.float32((.10,.38,.54))*5.5)+light((30,20,14),(0,8,0),(6,0,-8),np.float32((1.,.42,.12))*1.5)+light((0,46,10),(22,0,0),(0,0,16),np.float32((.10,.22,.32))*.45)
    eye=lp(np.float32((-9.5,17.0,35.)),np.float32((-5.4,6.4,18.5)),e);tgt=lp(np.float32((2.2,.6,-3.)),np.float32((3.4,2.2,-9.)),e);f=lp(40.,38.,e)
    if port: eye=lp(np.float32((-3.0,20.,40.)),np.float32((-2.,8.6,22.)),e);tgt=lp(np.float32((3.2,-1.2,-3.)),np.float32((3.6,.6,-9.)),e);f=lp(56.,54.,e)
    fd=np.linalg.norm(eye-np.float32((4.5,1,-11.)));s+=f'time {2.0+t*3.4}\ncam {v3(eye)} {v3(tgt)} {f} {fd} .075 0 0\nfog .011 .040 .060 .013 3.6\nzen .010 .022 .036\n';return s
if __name__=='__main__':
    W,H,spp=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]);port=H>W;ts=sys.argv[4].split(',');s=head(W,H,spp)
    for i,t in enumerate(map(float,ts)): s+=shot(t,port)+f'render {ROOT}out/a{i}.bin\n'
    open(R+'a.txt','w').write(s);subprocess.run([R+'pt',R+'a.txt'],check=True);I=[]
    for i,_ in enumerate(ts):
        a=readout(f'{ROOT}out/a{i}.bin')[...,:3].copy();q=cv2.resize(a,(W//4,H//4),interpolation=cv2.INTER_AREA);g=cv2.resize(cv2.GaussianBlur(q,(0,0),2.5)*.5+cv2.GaussianBlur(q,(0,0),12)*.5,(W,H));a=(a+g*.30)*1.25;x=(a*(2.51*a+.03))/(a*(2.43*a+.59)+.14);I.append((srgb(x)*255).astype(np.uint8)[...,::-1])
    cv2.imwrite(ROOT+'out/a.jpg',np.vstack(I) if W>H else np.hstack(I))
